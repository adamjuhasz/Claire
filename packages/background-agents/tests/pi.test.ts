/**
 * The terminal bridge, with a stand-in for Pi's extension API.
 *
 * The harness under the bridge, its tasks and its files are the real ones,
 * and so is Pi's own code for reading a session's messages. Pi itself is a
 * stand-in: it keeps the handlers and tools the extension registers, and a
 * list of session entries that a sent message is added to, as Pi adds it. A
 * scripted model answers in place of a real one.
 *
 * So these tests show what the extension does with Pi's API. They do not
 * show that Pi calls the extension as the stand-in does. A run in a real Pi
 * shows that.
 */
import { fauxAssistantMessage, fauxProvider, fauxToolCall, type AssistantMessage, type FauxResponseStep } from "@earendil-works/pi-ai";
import { createModels } from "@earendil-works/pi-ai/models";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { TOOLS } from "../src/index.ts";
import extension, { growth, MESSAGE, NOTICE, readSettings, USAGE_KIND, widgetLines } from "../src/pi/index.ts";
import { loadAgentTypes, readAgentType } from "../src/pi/types.ts";

const textOf = (content: unknown): string =>
  typeof content === "string" ? content : Array.isArray(content) ? content.flatMap((part: { type?: string; text?: string }) => (part?.type === "text" && part.text ? [part.text] : [])).join("") : "";
const answer = (text: string): AssistantMessage => fauxAssistantMessage(text);
const call = (name: string, input: Record<string, unknown>): AssistantMessage => fauxAssistantMessage([fauxToolCall(name, input as never)], { stopReason: "toolUse" });

function gate() {
  let open!: () => void;
  const wait = new Promise<void>((resolve) => (open = resolve));
  return { wait, open };
}

interface Asked {
  who: string;
  last: string;
  history: string[];
  tools: string[];
  instructions: string;
  hold: (name: string) => Promise<void>;
}
type Script = (asked: Asked) => AssistantMessage | Promise<AssistantMessage>;

type Entry = Record<string, unknown> & { type: string };
const closers: Array<() => Promise<void>> = [];
afterEach(async () => {
  for (const close of closers.splice(0)) await close().catch(() => undefined);
});

/** A Pi that keeps what the extension registers and sends. `keep: false` drops sent messages, as an Escape drops queued ones. */
function pi(script: Script, setup: { agentDir?: string; cwd?: string; sessionFile?: boolean; settings?: Record<string, unknown>; entries?: Entry[] } = {}) {
  const agentDir = setup.agentDir ?? mkdtempSync(join(tmpdir(), "pba-agent-"));
  const cwd = setup.cwd ?? mkdtempSync(join(tmpdir(), "pba-cwd-"));
  process.env.PI_CODING_AGENT_DIR = agentDir;
  const gates: Record<string, ReturnType<typeof gate>> = {};
  const held = (name: string) => (gates[name] ??= gate());
  const seen: Asked[] = [];
  const step: FauxResponseStep = async (request, streamOptions) => {
    const system = request.messages.filter((m) => m.role === "system") as unknown as Array<{ sections?: Record<string, string>; toolsAdded?: Array<{ name: string }> }>;
    const instructions = system.map((m) => m.sections?.instructions ?? "").join("\n");
    const who = /You are the background agent "([^"]+)"/.exec(instructions)?.[1] ?? "?";
    const signal = streamOptions?.signal;
    const hold = (name: string): Promise<void> => Promise.race([held(name).wait, new Promise<void>((_, reject) => signal?.addEventListener("abort", () => reject(new Error("The request was aborted.")), { once: true }))]);
    const rest = request.messages.filter((m) => m.role !== "system");
    const asked: Asked = { who, last: textOf(rest.at(-1)?.content), history: rest.map((m) => textOf(m.content)), tools: system.flatMap((m) => m.toolsAdded ?? []).map((tool) => tool.name), instructions, hold };
    seen.push(asked);
    return script(asked);
  };
  const faux = fauxProvider();
  faux.setResponses(Array.from({ length: 200 }, () => step));
  const models = createModels();
  models.setProvider(faux.provider);
  const model = faux.getModel();

  const handlers: Record<string, Array<(event: unknown, ctx: unknown) => unknown>> = {};
  const tools = new Map<string, { execute: (callId: string, params: unknown, signal: AbortSignal | undefined, onUpdate: undefined, ctx: unknown) => Promise<{ content: Array<{ text: string }> }> }>();
  const commands = new Map<string, { handler: (args: string, ctx: unknown) => Promise<void> }>();
  const entries: Entry[] = [...(setup.entries ?? [])];
  const sent: Array<{ content: string; customType: string; details?: unknown; options?: { triggerTurn?: boolean } }> = [];
  const events: Array<[string, unknown]> = [];
  const notes: string[] = [];
  const state = { keep: true, widget: undefined as string[] | undefined, widgets: [] as string[][] };
  const emit = async (event: string, payload: Record<string, unknown> = {}) => {
    for (const handler of handlers[event] ?? []) await handler({ type: event, ...payload }, ctx);
  };
  const api = {
    on: (event: string, handler: (event: unknown, ctx: unknown) => unknown) => ((handlers[event] ??= []).push(handler), () => undefined),
    registerTool: (tool: { name: string }) => tools.set(tool.name, tool as never),
    registerCommand: (name: string, options: never) => commands.set(name, options),
    registerMessageRenderer: () => undefined,
    registerEntryRenderer: () => undefined,
    sendMessage: (message: { customType: string; content: string; details?: unknown }, options?: { triggerTurn?: boolean }) => {
      sent.push({ ...message, ...(options ? { options } : {}) });
      if (!state.keep) return;
      entries.push({ type: "custom_message", id: `e${entries.length}`, parentId: null, ...message });
      void emit("message_end");
    },
    appendEntry: (customType: string, data: unknown) => entries.push({ type: "custom", customType, data }),
    appendUsage: (record: Record<string, unknown>) => entries.push({ type: "usage", ...record }),
    getSettings: () => (setup.settings ? { backgroundAgents: setup.settings } : {}),
    getActiveTools: () => ["read", "bash", "edit", "write", ...Object.values(TOOLS)],
    getThinkingLevel: () => "off",
    events: { emit: (name: string, data: unknown) => events.push([name, data]), on: () => () => undefined },
  };
  const ctx = {
    ui: {
      notify: (message: string) => notes.push(message),
      setWidget: (_key: string, lines: string[] | undefined) => {
        state.widget = lines;
        if (lines) state.widgets.push(lines);
      },
      select: async () => undefined,
    },
    mode: "print",
    hasUI: true,
    cwd,
    sessionManager: {
      getSessionId: () => "0123abcd-session",
      getSessionFile: () => (setup.sessionFile ? join(agentDir, "session.jsonl") : undefined),
      getEntries: () => [...entries],
      getLeafId: () => (entries.findLast((entry) => typeof entry.id === "string")?.id as string | undefined) ?? null,
    },
    modelRegistry: { runtime: models, find: () => undefined, getAvailable: () => [model] },
    model,
    isProjectTrusted: () => true,
    isIdle: () => true,
    hasPendingMessages: () => false,
  };
  extension(api as never);
  let calls = 0;
  /** Calls one of the six tools as Pi's model would, and gives back its words. A refusal throws, as in Pi. */
  const use = async (name: string, params: Record<string, unknown>, signal?: AbortSignal): Promise<string> => {
    const result = await tools.get(name)!.execute(`call-${++calls}`, params, signal, undefined, ctx);
    return result.content.map((part) => part.text).join("");
  };
  const until = async (check: () => boolean | Promise<boolean>, what: string): Promise<void> => {
    for (let tries = 0; tries < 1000; tries++) {
      if (await check()) return;
      await new Promise((resolve) => setTimeout(resolve, 10));
    }
    throw new Error(`Timed out waiting until ${what}`);
  };
  const startSession = () => emit("session_start", { reason: "startup" });
  const endSession = (reason = "quit") => emit("session_shutdown", { reason });
  closers.push(() => endSession());
  /** What agents sent to Pi's session, as the model reads it. */
  const arrived = (): string[] => sent.filter((each) => each.customType === MESSAGE).map((each) => each.content);
  return { agentDir, cwd, api, ctx, emit, use, until, startSession, endSession, sent, arrived, entries, events, notes, state, held, seen, commands, tools };
}

describe("agent type files", () => {
  it("reads a type, and says why a file is not one", () => {
    const type = readAgentType("/x/scout.md", "---\ndescription: Finds code.\ntools: read, bash\nmodel: fast/small\nthinking: low\ncontext: fork\ncolor: blue\n---\nYou find code.\n");
    expect(type).toEqual({ name: "scout", description: "Finds code.", instructions: "You find code.", tools: ["read", "bash"], model: "fast/small", thinking: "low", context: "fork", path: "/x/scout.md" });
    // An empty list of tools is no tools. Left out, the type gets what its spawner has.
    for (const none of ["tools: []", "tools:", 'tools: ""']) expect(readAgentType("/x/thinker.md", `---\ndescription: Thinks.\n${none}\n---\nYou think.\n`)).toMatchObject({ name: "thinker", tools: [] });
    expect(readAgentType("/x/thinker.md", "---\ndescription: Thinks.\n---\nYou think.\n")).not.toHaveProperty("tools");
    expect(readAgentType("/x/thinker.md", "---\ndescription: Thinks.\ntools: 3\n---\nYou think.\n")).toBe("/x/thinker.md: tools is a list of tool names.");
    // Tools a type never gets. A list that cannot be read stops the type from loading.
    expect(readAgentType("/x/reader.md", "---\ndescription: Reads.\ndenyTools: write, edit\n---\nYou read.\n")).toMatchObject({ name: "reader", denyTools: ["write", "edit"] });
    expect(readAgentType("/x/reader.md", "---\ndescription: Reads.\ndenyTools:\n  - bash\n---\nYou read.\n")).toMatchObject({ denyTools: ["bash"] });
    expect(readAgentType("/x/reader.md", "---\ndescription: Reads.\ndenyTools: []\n---\nYou read.\n")).not.toHaveProperty("denyTools");
    expect(readAgentType("/x/reader.md", "---\ndescription: Reads.\ndenyTools: 3\n---\nYou read.\n")).toBe("/x/reader.md: denyTools is a list of tool names.");
    expect(readAgentType("/x/a.md", "---\nname: a\n---\nBody")).toMatch(/needs a description/);
    expect(readAgentType("/x/a.md", "---\ndescription: d\n---\n")).toMatch(/needs instructions/);
    expect(readAgentType("/x/Bad Name.md", "---\ndescription: d\n---\nBody")).toMatch(/cannot be a type's name/);
    expect(readAgentType("/x/a.md", "---\ndescription: d\nthinking: huge\n---\nBody")).toMatch(/thinking is one of/);
    expect(readAgentType("/x/a.md", "---\ndescription: d\ncontext: shared\n---\nBody")).toMatch(/context is fresh or fork/);
  });

  it("lets a project's type replace a user's type of the same name", () => {
    const user = mkdtempSync(join(tmpdir(), "pba-types-"));
    const project = mkdtempSync(join(tmpdir(), "pba-types-"));
    writeFileSync(join(user, "scout.md"), "---\ndescription: The user's.\n---\nUser body");
    writeFileSync(join(user, "writer.md"), "---\ndescription: Writes.\n---\nWrite well");
    writeFileSync(join(user, "broken.md"), "No frontmatter here");
    writeFileSync(join(project, "scout.md"), "---\ndescription: The project's.\n---\nProject body");
    const { types, ignored } = loadAgentTypes([user, project, join(user, "missing")]);
    expect(types.map((type) => `${type.name}: ${type.description}`).sort()).toEqual(["scout: The project's.", "writer: Writes."]);
    expect(ignored).toHaveLength(1);
    expect(ignored[0]).toMatch(/broken\.md: a type needs a description/);
  });
});

describe("settings, widget and usage", () => {
  it("reads settings, and keeps the default for a value it cannot use", () => {
    expect(readSettings({}).settings).toEqual({ maxWorking: 8, maxAgents: 32, drainMinutes: 5, reportChars: 32000, denyTools: [] });
    const read = readSettings({ backgroundAgents: { maxWorking: 2, drainMinutes: 0, maxAgents: "many", reportChars: 0.5, denyTools: ["bash", " write "] } });
    expect(read.settings).toEqual({ maxWorking: 2, maxAgents: 32, drainMinutes: 0, reportChars: 32000, denyTools: ["bash", "write"] });
    expect(read.problems).toHaveLength(2);
    // A deny list with an entry that is no name still denies the names it has, and says what is wrong.
    const odd = readSettings({ backgroundAgents: { denyTools: ["bash", 3] } });
    expect(odd.settings.denyTools).toEqual(["bash"]);
    expect(odd.problems).toEqual(['backgroundAgents.denyTools must be a list of tool names, not ["bash",3].']);
    expect(readSettings({ backgroundAgents: { denyTools: "bash" } })).toMatchObject({ settings: { denyTools: [] }, problems: ['backgroundAgents.denyTools must be a list of tool names, not "bash".'] });
    // One read does not change what the next one starts from.
    expect(readSettings({}).settings.denyTools).toEqual([]);
    expect(readSettings({ backgroundAgents: [] }).problems).toEqual(["backgroundAgents must be an object."]);
  });

  it("shows who is busy, and nothing when nobody is", () => {
    const base = { conversationId: 1 as never, waiting: 0, questions: [], answers: 0 };
    expect(widgetLines([{ ...base, name: "a", state: "idle" }])).toBeUndefined();
    expect(
      widgetLines([
        { ...base, name: "a", state: "idle" },
        { ...base, name: "b", type: "scout", state: "working", rounds: 2, tools: ["bash (running)"] },
        { ...base, name: "c", state: "asking", questions: [{ id: "q1", question: "Which file?" }] },
        { ...base, name: "d", state: "queued" },
      ]),
    ).toEqual(["Background agents (1 more idle)", "  ● b (scout)  working · 2 tool rounds · bash", "  ? c  asks q1: Which file?", "  … d  waiting its turn"]);
  });

  it("counts only what grew", () => {
    const usage = (tokens: number, cost: number) => ({ input: tokens, output: 0, cacheRead: 0, cacheWrite: 0, totalTokens: tokens, cost: { input: cost, output: 0, cacheRead: 0, cacheWrite: 0, total: cost } }) as never;
    expect(growth(usage(10, 1), undefined)).toMatchObject({ totalTokens: 10, cost: { total: 1 } });
    expect(growth(usage(25, 3), usage(10, 1))).toMatchObject({ input: 15, totalTokens: 15, cost: { total: 2 } });
    expect(growth(usage(10, 1), usage(10, 1))).toBeUndefined();
  });
});

describe("in Pi's terminal agent", () => {
  it("hands each agent's answer to Pi's session, wakes Pi with the last, and counts the spend", async () => {
    const p = pi(async ({ who, hold }) => {
      await hold(who);
      return answer(`${who} is done`);
    });
    await p.startSession();
    expect(await p.use(TOOLS.spawn, { name: "one", task: "Do one." })).toMatch(/^Started one\./);
    expect(await p.use(TOOLS.spawn, { name: "two", task: "Do two." })).toMatch(/^Started two\./);
    await p.until(() => p.seen.length === 2, "both agents are at work");
    await p.until(() => p.state.widget?.length === 3, "the widget shows both");
    expect(p.state.widget![0]).toBe("Background agents");
    expect(await p.use(TOOLS.status, {})).toMatch(/one: working[\s\S]*two: working/);
    expect(p.arrived()).toEqual([]);

    p.held("one").open();
    await p.until(() => p.arrived().length === 1, "the first answer arrived");
    expect(p.arrived()[0]).toBe("[background agent one done] one is done");
    expect(p.sent[0]!.options).toEqual({ triggerTurn: true, deliverAs: "steer" });
    expect(p.sent[0]!.details).toMatchObject({ agent: "one", kind: "done" });
    p.held("two").open();
    await p.until(() => p.arrived().length === 2, "the second answer arrived");
    await p.until(() => p.state.widget === undefined, "the widget is gone");
    // Each agent got its task, the folder it works in, and Pi Durable's own tools that are on in Pi, plus its two.
    const one = p.seen.find((asked) => asked.who === "one")!;
    expect(one.last).toBe("Do one.");
    expect(one.instructions).toContain(`You work in the folder ${p.cwd}.`);
    expect(one.tools.sort()).toEqual([TOOLS.ask, TOOLS.note, "bash", "edit", "read", "write"].sort());
    expect(p.events.map(([name]) => name)).toEqual(["background-agents:spawned", "background-agents:spawned", "background-agents:done", "background-agents:done"]);
    // Pi's session holds both messages, so the outbox is empty and nothing is sent twice.
    await p.until(async () => (await p.use(TOOLS.wait, { seconds: 1 })) === "No background agent is working, and nothing is on its way to you.", "the outbox is empty");
    expect(p.arrived()).toHaveLength(2);
    const usage = p.entries.filter((entry) => entry.type === "usage");
    expect(usage.map((entry) => entry.note).sort()).toEqual(["one@0123abcd", "two@0123abcd"]);
    expect(usage.every((entry) => entry.kind === USAGE_KIND)).toBe(true);
  });

  it("carries a question to Pi and the answer back, and a later message starts a new loop on the same history", async () => {
    const p = pi(async ({ last, history }) => {
      if (last === "Plan the trip.") return call(TOOLS.ask, { question: "Which city?" });
      if (last === "Lisbon") return answer("A plan for Lisbon.");
      if (last === "Add a day.") return answer(`Added a day. I remember: ${history.filter((text) => text).join(" | ")}`);
      return answer("?");
    });
    await p.startSession();
    await p.use(TOOLS.spawn, { name: "planner", task: "Plan the trip." });
    await p.until(() => p.arrived().length === 1, "the question arrived");
    expect(p.arrived()[0]).toBe("[background agent planner asks q1] Which city?");
    expect(await p.use(TOOLS.wait, { seconds: 1 })).toMatch(/^Nobody can go on without you\. planner waits for your answer to q1\.$/);
    expect(await p.use(TOOLS.send, { name: "planner", message: "Lisbon", reply_to: "q1" })).toBe("Answered q1. planner carries on.");
    await p.until(() => p.arrived().length === 2, "the plan arrived");
    expect(p.arrived()[1]).toBe("[background agent planner done] A plan for Lisbon.");

    expect(await p.use(TOOLS.send, { name: "planner", message: "Add a day." })).toBe("Sent to planner.");
    await p.until(() => p.arrived().length === 3, "the second answer arrived");
    expect(p.arrived()[2]).toContain("I remember: Plan the trip. | Lisbon | A plan for Lisbon. | Add a day.");
    await expect(p.use(TOOLS.send, { name: "nobody", message: "Hi" })).rejects.toThrow("There is no background agent named nobody.");
  });

  it("starts a type from its file: its tools, its instructions, and a copy of Pi's conversation when it forks", async () => {
    const agentDir = mkdtempSync(join(tmpdir(), "pba-agent-"));
    mkdirSync(join(agentDir, "agents"));
    writeFileSync(join(agentDir, "agents", "reviewer.md"), "---\ndescription: Reviews what was just discussed.\ntools: read\ncontext: fork\n---\nYou review. Be exact.");
    const message = (id: string, parentId: string | null, body: Record<string, unknown>): Entry => ({ type: "message", id, parentId, timestamp: "2026-01-01T00:00:00Z", message: { timestamp: 1, ...body } });
    const p = pi(async ({ history }) => answer(`I was shown: ${history.join(" | ")}`), {
      agentDir,
      entries: [
        message("m1", null, { role: "user", content: "We chose the blue design." }),
        message("m2", "m1", { role: "assistant", content: [{ type: "text", text: "Blue it is." }], api: "faux", provider: "faux", model: "faux", usage: {}, stopReason: "stop" }),
        // The step that holds the spawn call itself. It is not part of the copy.
        message("m3", "m2", { role: "assistant", content: [{ type: "toolCall", id: "call-1", name: TOOLS.spawn, arguments: {} }], api: "faux", provider: "faux", model: "faux", usage: {}, stopReason: "toolUse" }),
      ],
    });
    await p.startSession();
    // The system prompt names the type.
    const event = { systemPromptOptions: { sections: {} as Record<string, string> } };
    await p.emit("before_agent_start", event);
    expect(event.systemPromptOptions.sections["pi-background-agents"]).toContain("- reviewer: Reviews what was just discussed. Tools: read. Starts with a copy of this conversation.");
    expect(event.systemPromptOptions.sections["pi-background-agents"]).toContain(`Before you answer, call ${TOOLS.wait}`);

    await expect(p.use(TOOLS.spawn, { name: "x", task: "Go.", type: "nope" })).rejects.toThrow("There is no agent type named nope. The types are: reviewer.");
    // That refusal was call-1, so the next call takes the id the session's last step holds.
    const spawn = p.tools.get(TOOLS.spawn)!;
    await spawn.execute("call-1", { name: "rev", task: "Review the choice.", type: "reviewer" }, undefined, undefined, p.ctx);
    await p.until(() => p.arrived().length === 1, "the review arrived");
    expect(p.arrived()[0]).toBe("[background agent rev done] I was shown: We chose the blue design. | Blue it is. | Review the choice.");
    const rev = p.seen.find((asked) => asked.who === "rev")!;
    expect(rev.tools.sort()).toEqual([TOOLS.ask, TOOLS.note, "read"].sort());
    expect(rev.instructions).toContain("You review. Be exact.");
  });

  it("keeps the tools the settings deny from every agent, and those a type's file denies from that type", async () => {
    const agentDir = mkdtempSync(join(tmpdir(), "pba-agent-"));
    mkdirSync(join(agentDir, "agents"));
    writeFileSync(join(agentDir, "agents", "reader.md"), "---\ndescription: Reads, and changes nothing.\ndenyTools: write, edit\n---\nYou read.");
    const p = pi(async () => answer("Done."), { agentDir, settings: { denyTools: ["bash"] } });
    await p.startSession();
    const event = { systemPromptOptions: { sections: {} as Record<string, string> } };
    await p.emit("before_agent_start", event);
    expect(event.systemPromptOptions.sections["pi-background-agents"]).toContain("- reader: Reads, and changes nothing. Never: write, edit.");

    await p.use(TOOLS.spawn, { name: "plain", task: "Go." });
    expect(await p.use(TOOLS.spawn, { name: "typed", task: "Go.", type: "reader" })).toMatch(/^Started typed\./);
    expect(await p.use(TOOLS.spawn, { name: "asked", task: "Go.", tools: ["bash", "read"] })).toMatch(/Background agents may not have: bash\.$/);
    await p.until(() => p.arrived().length === 3, "all three answered");
    const tools = (who: string) => p.seen.find((asked) => asked.who === who)!.tools.sort();
    expect(tools("plain")).toEqual([TOOLS.ask, TOOLS.note, "edit", "read", "write"].sort());
    expect(tools("typed")).toEqual([TOOLS.ask, TOOLS.note, "read"].sort());
    expect(tools("asked")).toEqual([TOOLS.ask, TOOLS.note, "read"].sort());
  });

  it("sends a message again that Pi dropped, and after an Escape without waking Pi", async () => {
    const p = pi(async () => answer("Done."));
    await p.startSession();
    p.state.keep = false;
    await p.use(TOOLS.spawn, { name: "a", task: "Go." });
    await p.until(() => p.sent.length === 1, "the answer was sent");
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(p.sent).toHaveLength(1);
    // The run ends by Escape with the message in no entry. It is sent again, and Pi stays idle.
    p.state.keep = true;
    await p.emit("agent_settled", { aborted: true });
    await p.until(() => p.sent.length === 2, "the answer was sent again");
    expect(p.sent[1]!.content).toBe("[background agent a done] Done.");
    expect(p.sent[1]!.options).toBeUndefined();
    await new Promise((resolve) => setTimeout(resolve, 50));
    await p.emit("agent_settled", { aborted: false });
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(p.sent).toHaveLength(2);
  });

  it("ends a wait when an answer comes, and when the person steers", async () => {
    const p = pi(async ({ who, hold }) => {
      await hold(who);
      return answer("Done.");
    });
    await p.startSession();
    await p.use(TOOLS.spawn, { name: "a", task: "Go." });
    const steered = p.use(TOOLS.wait, { seconds: 30 });
    await new Promise((resolve) => setTimeout(resolve, 150));
    await p.emit("input", { text: "Stop waiting", streamingBehavior: "steer" });
    expect(await steered).toBe("The wait was ended. Still working: a.");
    const waiting = p.use(TOOLS.wait, { seconds: 30 });
    p.held("a").open();
    expect(await waiting).toBe("Something is waiting for you. It follows this result.");
  });

  it("keeps a session's agents on disk: a resumed session finds them, with what they know", async () => {
    const agentDir = mkdtempSync(join(tmpdir(), "pba-agent-"));
    const script: Script = async ({ last, history, hold }) => {
      if (last === "Wait here.") {
        await hold("slow");
        return answer("Never said.");
      }
      return answer(`History: ${history.join(" | ")}`);
    };
    const first = pi(script, { agentDir, sessionFile: true, settings: { drainMinutes: 0 } });
    await first.startSession();
    await first.use(TOOLS.spawn, { name: "keeper", task: "Remember 42." });
    await first.until(() => first.arrived().length === 1, "the first answer arrived");
    await first.use(TOOLS.spawn, { name: "slow", task: "Wait here." });
    await first.until(() => first.seen.some((asked) => asked.who === "slow"), "slow is at work");
    // The session ends with one agent at work. With no time to finish it is paused.
    await first.endSession();
    expect(first.notes.some((note) => note.startsWith("Paused: slow."))).toBe(true);

    const second = pi(script, { agentDir, sessionFile: true, settings: { drainMinutes: 0 }, entries: first.entries });
    await second.startSession();
    expect(second.sent.filter((each) => each.customType === NOTICE).map((each) => each.content)).toEqual([
      `[background agents] Paused when the last session ended: slow. Each keeps what it knows. Send one a message with ${TOOLS.send} to carry on.`,
    ]);
    expect(await second.use(TOOLS.status, {})).toMatch(/keeper: idle, 1 answer reported\nslow: paused/);
    await second.use(TOOLS.send, { name: "keeper", message: "What number?" });
    await second.until(() => second.arrived().length === 1, "keeper answered");
    expect(second.arrived()[0]).toContain("History: Remember 42. | History: Remember 42. | What number?");
    // What the first session counted is not counted again.
    const notes = second.entries.filter((entry) => entry.type === "usage" && entry.note === "keeper@0123abcd");
    expect(notes).toHaveLength(2);
  });

  it("notes which session its agents belong to, and deletes the agents of a session that is gone", async () => {
    const agentDir = mkdtempSync(join(tmpdir(), "pba-agent-"));
    const root = join(agentDir, "pi-background-agents", "sessions");
    const longAgo = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000);
    // Two folders from sessions of two days ago: one whose session file is still there, and one whose file was deleted.
    for (const name of ["kept", "gone"]) {
      mkdirSync(join(root, name, "storage"), { recursive: true });
      writeFileSync(join(root, name, "session.json"), JSON.stringify({ sessionFile: join(agentDir, `${name}.jsonl`) }));
      utimesSync(join(root, name, "session.json"), longAgo, longAgo);
    }
    writeFileSync(join(agentDir, "kept.jsonl"), "{}\n");

    const session = pi(async () => answer("Done."), { agentDir, sessionFile: true });
    await session.startSession();
    await session.until(() => !existsSync(join(root, "gone")), "the folder of the deleted session is gone");
    expect(existsSync(join(root, "kept", "storage"))).toBe(true);
    expect(JSON.parse(readFileSync(join(root, "0123abcd-session", "session.json"), "utf8"))).toEqual({ sessionFile: join(agentDir, "session.jsonl") });
    expect(existsSync(join(root, "0123abcd-session", "storage"))).toBe(true);
    await session.endSession();
  });

  it("does not wait on a reload: the work carries on in the store when it opens again", async () => {
    const agentDir = mkdtempSync(join(tmpdir(), "pba-agent-"));
    let asked = 0;
    const script: Script = async ({ hold }) => {
      // The first request is cut off by the reload. The second one, after it, answers.
      if (++asked === 1) await hold("never");
      return answer("Done after the reload.");
    };
    const first = pi(script, { agentDir, sessionFile: true });
    await first.startSession();
    await first.use(TOOLS.spawn, { name: "a", task: "Go." });
    await first.until(() => first.seen.length === 1, "the agent is at work");
    const before = Date.now();
    await first.endSession("reload");
    expect(Date.now() - before).toBeLessThan(2000);
    expect(first.notes.filter((note) => note.startsWith("Waiting for") || note.startsWith("Paused"))).toEqual([]);

    const second = pi(script, { agentDir, sessionFile: true, entries: first.entries });
    await second.startSession();
    await second.until(() => second.arrived().length === 1, "the answer arrived after the reload");
    expect(second.arrived()[0]).toBe("[background agent a done] Done after the reload.");
  });

  it("lists, reads and stops through the command", async () => {
    const p = pi(async ({ who, hold }) => {
      if (who === "b") await hold("b");
      return answer("The answer of a.");
    });
    await p.startSession();
    await p.use(TOOLS.spawn, { name: "a", task: "Go." });
    await p.use(TOOLS.spawn, { name: "b", task: "Go." });
    await p.until(() => p.arrived().length === 1, "a answered");
    const command = p.commands.get("background-agents")!;
    await command.handler("list", p.ctx);
    expect(p.notes.at(-1)).toBe("a: idle, 1 answer\nb: working · 0 tool rounds");
    await command.handler("read a", p.ctx);
    expect(p.notes.at(-1)).toContain("The answer of a.");
    await command.handler("stop b", p.ctx);
    expect(p.notes.at(-1)).toBe("Stopped b.");
    await p.until(async () => /b: idle/.test(await p.use(TOOLS.status, {})), "b is idle");
    await command.handler("fly a", p.ctx);
    expect(p.notes.at(-1)).toMatch(/^Use \/background-agents/);
  });
});

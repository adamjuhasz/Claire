/**
 * Background agents on a real Pi Durable harness, with a scripted model in
 * place of a real one. The harness, its tasks, its inboxes, its signals and
 * its commits are the real ones. So these tests show what the machinery
 * does: that agents work at the same time, that messages reach one mid-work
 * and come back from it mid-work, that a question holds an agent until it is
 * answered, and that a later message starts a new loop on the same history.
 *
 * What a real model does with these tools is not shown here. A scripted
 * model does as it is told.
 */
import { BACKGROUND_CONTEXT } from "@earendil-works/chord/context";
import { fauxAssistantMessage, fauxProvider, fauxToolCall, type AssistantMessage, type FauxResponseStep } from "@earendil-works/pi-ai";
import { createModels } from "@earendil-works/pi-ai/models";
import { AssistantEntry, createRegistry, defineExtension, defineTool, Harness, InboxDoc, LiveDoc, MemoryStorage } from "@earendil-works/pi-durable";
import { openNodeJsonlStorage } from "@earendil-works/pi-durable/storage/jsonl/node";
import { obj } from "@earendil-works/pi-schema";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { Agents, backgroundAgents, drain, statusOf, TOOLS, usageOf, type BackgroundAgentOptions } from "../src/index.ts";

const context = BACKGROUND_CONTEXT;

/** Something a test opens by hand, to hold an agent in the middle of its work. */
function gate() {
  let open!: () => void;
  const wait = new Promise<void>((resolve) => (open = resolve));
  return { wait, open };
}

const textOf = (content: unknown): string =>
  typeof content === "string" ? content : Array.isArray(content) ? content.flatMap((part: { type?: string; text?: string }) => (part?.type === "text" && part.text ? [part.text] : [])).join("") : "";

const answer = (text: string): AssistantMessage => fauxAssistantMessage(text);
const call = (name: string, ...inputs: Record<string, unknown>[]): AssistantMessage => fauxAssistantMessage(inputs.map((input) => fauxToolCall(name, input as never)), { stopReason: "toolUse" });

interface Asked {
  /** `spawner`, or the agent's name. */
  who: string;
  /** The message the request ends on: what the model is answering. */
  last: string;
  /** Whether that message is a tool's result. */
  fromTool: boolean;
  /** Every message of the request that is not a system message, oldest first. */
  history: string[];
  /** Hold this request until the test opens the gate of that name, or the request is aborted, as a stop does. */
  hold: (name: string) => Promise<void>;
}
/** The script. Undefined leaves the request to the default. */
type Script = (asked: Asked) => AssistantMessage | undefined | Promise<AssistantMessage | undefined>;

const open: Harness[] = [];
afterEach(async () => {
  for (const harness of open.splice(0)) await harness.close(context).catch(() => undefined);
});

async function world(script: Script, options: BackgroundAgentOptions = {}, setup: { forSpawner?: boolean; dir?: string } = {}) {
  /** What each model was shown, request by request, and what each answered in words. */
  const shown: Record<string, string[]> = {};
  const said: Record<string, string[]> = {};
  /** The tools each model was offered, by name. */
  const offered: Record<string, Set<string>> = {};
  const instructions: Record<string, string> = {};
  const gates: Record<string, ReturnType<typeof gate>> = {};
  const held = (name: string) => (gates[name] ??= gate());
  const step: FauxResponseStep = async (request, streamOptions) => {
    // The harness puts an agent's instructions and the tools it is offered in system messages.
    const system = request.messages.filter((m) => m.role === "system") as unknown as Array<{ sections?: Record<string, string>; toolsAdded?: Array<{ name: string }> }>;
    const who = /You are the background agent "([^"]+)"/.exec(system.map((m) => m.sections?.instructions ?? "").join("\n"))?.[1] ?? "spawner";
    for (const tool of system.flatMap((m) => m.toolsAdded ?? [])) (offered[who] ??= new Set()).add(tool.name);
    const final = request.messages.findLast((m) => m.role !== "system")!;
    const signal = streamOptions?.signal;
    const hold = (name: string): Promise<void> => Promise.race([held(name).wait, new Promise<void>((_, reject) => signal?.addEventListener("abort", () => reject(new Error("The request was aborted.")), { once: true }))]);
    const history = request.messages.filter((m) => m.role !== "system").map((m) => textOf(m.content));
    const asked: Asked = { who, last: textOf(final.content), fromTool: final.role === "toolResult", history, hold };
    (instructions[who] ??= system.map((m) => m.sections?.instructions ?? "").join("\n"));
    (shown[who] ??= []).push(asked.last);
    let reply = await script(asked);
    if (reply === undefined) {
      // The spawner does what a test tells it in so many words, then repeats what the tool said.
      const told = /^CALL (\w+) (.*)$/s.exec(asked.last);
      if (told) reply = call(told[1]!, ...(JSON.parse(told[2]!) as Record<string, unknown>[]));
      else if (asked.fromTool) reply = answer(`RESULT ${asked.last}`);
      else reply = answer("Noted.");
    }
    if (reply.stopReason === "stop") (said[who] ??= []).push(textOf(reply.content));
    return reply;
  };
  const faux = fauxProvider();
  faux.setResponses(Array.from({ length: 200 }, () => step));
  const models = createModels();
  models.setProvider(faux.provider);
  const model = faux.getModel();

  /** A tool an agent can be in the middle of: it returns when the test opens its gate. */
  const work = defineTool({
    name: "work",
    description: "Do a piece of work.",
    parameters: obj({}),
    execute: async () => {
      await held("work").wait;
      return { output: [{ type: "text" as const, text: "worked" }] };
    },
  });

  const { extension, spawnerTools } = backgroundAgents(options);
  const registry = createRegistry();
  registry.install(extension);
  /** A second tool, so a test can give an agent some of the spawner's tools and not others. */
  const look = defineTool({ name: "look", description: "Look at something.", parameters: obj({}), execute: async () => ({ output: [{ type: "text" as const, text: "looked" }] }) });
  registry.install(defineExtension({ name: "test.work", tools: [work, look] }));
  // A folder of files outlives the harness that wrote it, as a restart needs. Memory does not.
  const storage = setup.dir ? await openNodeJsonlStorage(setup.dir, context) : new MemoryStorage();
  const harness = await Harness.open(storage, { models, registry }, context);
  open.push(harness);
  const root = await harness.root(context, { agent: { model: { provider: model.provider, modelId: model.id }, ...(setup.forSpawner === false ? {} : { tools: spawnerTools }) } });

  /** Say something to the spawner and wait for its answer. */
  const say = async (text: string): Promise<string> => {
    // Reports from agents start turns of their own, so the answer is read from this message's own outcome.
    const settled = await (await root.submit({ type: "input", content: text }, context)).wait(context);
    if (settled.status !== "done" || settled.type !== "input") throw new Error(`The spawner did not answer: ${JSON.stringify(settled)}`);
    const entry = await harness.commit((tx) => tx.entry(AssistantEntry, settled.answer), context);
    return textOf((entry?.model?.[0] as { content?: unknown } | undefined)?.content);
  };
  const tell = (tool: string, ...inputs: Record<string, unknown>[]): Promise<string> => say(`CALL ${tool} ${JSON.stringify(inputs)}`);
  const agents = async () => (await harness.snapshot(Agents, root.id, context))?.agents ?? {};
  const live = async (name: string) => {
    const agent = (await agents())[name];
    return agent ? await harness.snapshot(LiveDoc, agent.conversationId, context) : undefined;
  };
  const working = async (name: string): Promise<boolean> => (await live(name))?.run !== undefined;
  const queued = async (name: string) => (await harness.snapshot(InboxDoc, (await agents())[name]!.conversationId, context))?.items ?? [];
  /** Poll for up to 10 seconds. */
  const until = async (check: () => boolean | Promise<boolean>, what: string): Promise<void> => {
    for (let tries = 0; tries < 1000; tries++) {
      if (await check()) return;
      await new Promise((resolve) => setTimeout(resolve, 10));
    }
    throw new Error(`Timed out waiting until ${what}`);
  };
  /** Wait until every message to an agent was answered and reported, and the spawner has reacted. */
  const settle = async (): Promise<void> => {
    const carriers = (await harness.snapshot(Agents, root.id, context))?.carriers ?? {};
    for (const each of Object.values(carriers)) await harness.waitForTask(each.task, context);
    await root.waitForIdle(context);
    await new Promise((resolve) => setTimeout(resolve, 30));
  };
  const state = async (name: string) => (await statusOf(harness, root.id, context, [name]))[0]?.state;
  /** What reached the spawner from its agents, in order. */
  const reports = (): string[] => shown.spawner?.filter((text) => text.startsWith("[background agent")) ?? [];
  return { harness, root, say, tell, shown, said, offered, instructions, held, working, live, queued, until, settle, agents, state, reports };
}


const T = TOOLS;

describe("background agents", () => {
  it("work at the same time, and each reports when it is done", async () => {
    const w = await world(async ({ who, last, hold }) => {
      if (who === "spawner") return undefined;
      if (last.startsWith("Find ")) {
        await hold(who);
        return answer(`${who}: found.`);
      }
      return undefined;
    });
    // One tool round starts all three.
    const started = await w.tell(T.spawn, { name: "forms", task: "Find the forms." }, { name: "fees", task: "Find the fees." }, { name: "dates", task: "Find the dates." });
    expect(started).toContain("Started dates. It works in the background.");

    // The spawner has answered and is free, and all three are at work at once.
    await w.until(async () => (await Promise.all(["forms", "fees", "dates"].map(w.working))).every(Boolean), "all three are working");
    expect(await w.tell(T.status, {})).toMatch(/forms: working[^\n]*\nfees: working[^\n]*\ndates: working/);

    // They finish in another order than they started in. Each report arrives as its own message.
    w.held("dates").open();
    await w.until(() => w.reports().includes("[background agent dates done] dates: found."), "the first report arrived");
    expect(await w.working("forms")).toBe(true);
    w.held("forms").open();
    w.held("fees").open();
    await w.settle();
    expect(w.reports()[0]).toBe("[background agent dates done] dates: found.");
    expect([...w.reports()].sort()).toEqual(["[background agent dates done] dates: found.", "[background agent fees done] fees: found.", "[background agent forms done] forms: found."]);
    expect(await w.tell(T.status, {})).toBe("RESULT forms: idle, 1 answer reported\nfees: idle, 1 answer reported\ndates: idle, 1 answer reported");
    // What each spent is counted on its own conversation.
    expect(Object.keys(await usageOf(w.harness, w.root.id, context)).sort()).toEqual(["dates", "fees", "forms"]);
  });

  it("starts a new loop on the same history when a message comes after it is done", async () => {
    const w = await world(({ who, last }) => {
      if (who !== "clerk") return undefined;
      if (last === "Count the forms.") return answer("There are 5 forms.");
      if (last === "And how many were signed?") return answer("3 of the 5 were signed.");
      return undefined;
    });
    await w.tell(T.spawn, { name: "clerk", task: "Count the forms." });
    await w.settle();
    expect(await w.state("clerk")).toBe("idle");

    // Much later, as far as the agent can tell. It takes the message as a person's next line in the same conversation.
    expect(await w.tell(T.send, { name: "clerk", message: "And how many were signed?" })).toBe("RESULT Sent to clerk.");
    await w.settle();
    expect(w.reports()).toEqual(["[background agent clerk done] There are 5 forms.", "[background agent clerk done] 3 of the 5 were signed."]);
    expect(await w.tell(T.status, { name: "clerk" })).toBe("RESULT clerk: idle, 2 answers reported");
  });

  it("can be looked at, redirected and heard from while one is in the middle of its work", async () => {
    const afterNote = gate();
    const w = await world(async ({ who, last, fromTool }) => {
      if (who !== "counter") return undefined;
      if (last === "Count the forms.") return call("work", {});
      // The steer is the message its next request ends on. It says so to the spawner, then turns to the new task.
      if (last.includes("Look at the fees")) return call(T.note, { message: "Leaving the forms at 3. Starting on the fees." });
      if (fromTool && last === "Told.") {
        await afterNote.wait;
        return answer("The fee is $10.");
      }
      // Only reached if the redirect did not arrive in time.
      return answer("There are 5 forms.");
    });
    await w.tell(T.spawn, { name: "counter", task: "Count the forms." });
    await w.until(async () => (await w.live("counter"))?.tools?.some((slot) => slot.name === "work" && slot.status === "running") ?? false, "the agent is inside its tool");

    // A look at it, which asks it nothing.
    expect(await w.tell(T.status, { name: "counter" })).toBe("RESULT counter: working, 1 tool round so far; now in work (running)");

    // A redirect. The agent is mid-tool, so the message waits at its door as a steer.
    expect(await w.tell(T.send, { name: "counter", message: "Leave the forms. Look at the fees." })).toBe("RESULT Sent to counter.");
    await w.until(async () => (await w.queued("counter")).length === 1, "the steer is queued");
    expect((await w.queued("counter"))[0]).toMatchObject({ mode: "steer" });
    expect(await w.tell(T.status, { name: "counter" })).toContain("1 message waiting for it");

    // Its tool returns. It gets the steer next, not a chance to finish the old task.
    w.held("work").open();
    await w.until(() => w.reports().includes("[background agent counter note] Leaving the forms at 3. Starting on the fees."), "the agent's note arrived");
    // The note reached the spawner while the agent was still at work.
    expect(await w.working("counter")).toBe(true);
    expect(w.reports().some((text) => text.includes(" done]"))).toBe(false);

    afterNote.open();
    await w.settle();
    expect(w.shown.counter).toEqual(["Count the forms.", "Leave the forms. Look at the fees.", "Told."]);
    // Two messages went to it and one answer came of them. It is reported once.
    expect(w.reports()).toEqual(["[background agent counter note] Leaving the forms at 3. Starting on the fees.", "[background agent counter done] The fee is $10."]);
  });

  it("holds a message for after the answer, or stops the work for it, as the mode says", async () => {
    const w = await world(async ({ who, last, hold }) => {
      if (who !== "reader") return undefined;
      if (last === "Read chapter 1.") return call("work", {});
      if (last === "worked") return answer("Chapter 1 is about filing.");
      if (last === "Then read chapter 2.") {
        await hold("chapter-2");
        return answer("Chapter 2 is about appeals.");
      }
      if (last === "Stop reading. What is the title?") return answer("The title is Claims.");
      return undefined;
    });
    await w.tell(T.spawn, { name: "reader", task: "Read chapter 1." });
    await w.until(async () => (await w.live("reader"))?.tools?.some((slot) => slot.name === "work" && slot.status === "running") ?? false, "the agent is inside its tool");

    // A follow-up does not cut in: it waits for the answer the agent is working on.
    await w.tell(T.send, { name: "reader", message: "Then read chapter 2.", mode: "follow_up" });
    await w.until(async () => (await w.queued("reader")).length === 1, "the follow-up is queued");
    expect((await w.queued("reader"))[0]).toMatchObject({ mode: "followUp" });
    w.held("work").open();
    await w.until(() => w.reports().includes("[background agent reader done] Chapter 1 is about filing."), "the first answer was reported");
    await w.until(() => w.shown.reader!.includes("Then read chapter 2."), "the follow-up started a new loop");

    // An interrupt stops that loop, which reports nothing, and the agent starts on the message at once.
    expect(await w.tell(T.send, { name: "reader", message: "Stop reading. What is the title?", mode: "interrupt" })).toBe("RESULT Stopped what reader was doing and sent it the message.");
    await w.settle();
    expect(w.reports()).toEqual(["[background agent reader done] Chapter 1 is about filing.", "[background agent reader done] The title is Claims."]);
  });

  it("asks its spawner a question and waits until it is answered", async () => {
    const w = await world(({ who, last, fromTool }) => {
      if (who !== "filer") return undefined;
      if (last === "File the claim.") return call(T.ask, { question: "Which year is the claim for?" });
      if (fromTool) return answer(`Filed for ${last}.`);
      return undefined;
    });
    await w.tell(T.spawn, { name: "filer", task: "File the claim." });
    await w.until(() => w.reports().length === 1, "the question arrived");
    await w.root.waitForIdle(context);
    expect(w.reports()).toEqual(["[background agent filer asks q1] Which year is the claim for?"]);

    // The agent is held, and its spawner can see why.
    expect(await w.state("filer")).toBe("asking");
    expect(await w.tell(T.status, { name: "filer" })).toBe('RESULT filer: waiting for your answer to q1: "Which year is the claim for?"');
    expect(await w.tell(T.wait, { seconds: 20 })).toBe("RESULT Nobody can go on without you. filer waits for your answer to q1.");
    expect(await w.tell(T.send, { name: "filer", message: "x", reply_to: "q9" })).toBe("RESULT filer asked no question with the id q9.");

    // The answer is the result of the agent's own tool call, and it goes on from there.
    expect(await w.tell(T.send, { name: "filer", message: "2026", reply_to: "q1" })).toBe("RESULT Answered q1. filer carries on.");
    await w.settle();
    expect(w.shown.filer).toEqual(["File the claim.", "2026"]);
    expect(w.reports().at(-1)).toBe("[background agent filer done] Filed for 2026.");
    expect(await w.tell(T.send, { name: "filer", message: "2027", reply_to: "q1" })).toBe("RESULT q1 is no longer open. Send the message without reply_to.");
  });

  it("takes a plain message to a waiting agent as the answer, and withdraws the question on an interrupt", async () => {
    const w = await world(({ who, last, fromTool }) => {
      if (who === "spawner") return undefined;
      if (last === "File the claim.") return call(T.ask, { question: "Which year?" });
      if (last === "Never mind the claim. Say hello.") return answer("Hello.");
      if (fromTool) return answer(`Filed for ${last}.`);
      return undefined;
    });
    await w.tell(T.spawn, { name: "one", task: "File the claim." }, { name: "two", task: "File the claim." });
    await w.until(() => w.reports().length === 2, "both questions arrived");
    await w.root.waitForIdle(context);

    // No reply_to: the agent waits on one question, so the message answers it.
    expect(await w.tell(T.send, { name: "one", message: "2025" })).toBe("RESULT Answered q1. one carries on.");
    await w.until(() => w.reports().length === 3, "the first agent reported");
    await w.root.waitForIdle(context);
    // An interrupt drops the question and the work that waited on it.
    expect(await w.tell(T.send, { name: "two", message: "Never mind the claim. Say hello.", mode: "interrupt" })).toBe("RESULT Stopped what two was doing and sent it the message.");
    await w.settle();
    expect(w.reports().slice(2).sort()).toEqual(["[background agent one done] Filed for 2025.", "[background agent two done] Hello."]);
    expect(await w.tell(T.send, { name: "two", message: "2026", reply_to: "q2" })).toBe("RESULT q2 is no longer open. Send the message without reply_to.");
  });

  it("keeps a question open across a restart", async () => {
    const script: Script = ({ who, last, fromTool }) => {
      if (who !== "filer") return undefined;
      if (last === "File the claim.") return call(T.ask, { question: "Which year?" });
      if (fromTool) return answer(`Filed for ${last}.`);
      return undefined;
    };
    const dir = mkdtempSync(join(tmpdir(), "pi-background-agents-"));
    const first = await world(script, {}, { dir });
    await first.tell(T.spawn, { name: "filer", task: "File the claim." });
    await first.until(() => first.reports().length === 1, "the question arrived");
    await first.root.waitForIdle(context);
    await first.harness.close(context);

    // A new process on the same storage. The question still waits, and the answer still lands.
    const second = await world(script, {}, { dir });
    expect(await second.state("filer")).toBe("asking");
    expect(await second.tell(T.send, { name: "filer", message: "2026", reply_to: "q1" })).toBe("RESULT Answered q1. filer carries on.");
    await second.settle();
    expect(second.reports()).toEqual(["[background agent filer done] Filed for 2026."]);
  });

  it("lets a spawner wait, and gives it the report inside the same turn", async () => {
    const w = await world(async ({ who, last, fromTool, hold }) => {
      if (who === "reader") {
        await hold("reader");
        return answer("The page says 7 days.");
      }
      if (last === "Have the page read and tell me what it says.") return call(T.spawn, { name: "reader", task: "Read the page." });
      if (fromTool && last.startsWith("Started reader")) return call(T.wait, { seconds: 20 });
      // The wait returned. The report was placed behind its result, so the request ends on the report.
      if (last.startsWith("[background agent reader done]")) return answer(`It says: ${last.replace("[background agent reader done] ", "")}`);
      return undefined;
    });
    const submission = await w.root.submit({ type: "input", content: "Have the page read and tell me what it says." }, context);
    await w.until(() => w.working("reader"), "the agent is working");
    await w.until(async () => (await w.harness.snapshot(LiveDoc, w.root.id, context))?.tools?.some((slot) => slot.name === T.wait && slot.status === "running") ?? false, "the spawner is waiting");
    w.held("reader").open();
    expect(await submission.wait(context)).toMatchObject({ status: "done", type: "input" });
    // One message from the person, one answer, with the agent's work in it.
    expect(w.said.spawner).toEqual(["It says: The page says 7 days."]);
    expect(w.shown.spawner).toEqual(["Have the page read and tell me what it says.", "Started reader. It works in the background. Its answer will arrive as a message.", "[background agent reader done] The page says 7 days."]);

    // With nothing going on, a wait says so at once.
    expect(await w.tell(T.wait, { seconds: 20 })).toBe("RESULT No background agent is working, and nothing is on its way to you.");
  });

  it("starts an agent of a type with that type's tools and instructions, and from a copy of the conversation when the type says so", async () => {
    const seen: Record<string, string[]> = {};
    const w = await world(
      ({ who, history }) => {
        if (who !== "spawner") seen[who] ??= history;
        return undefined;
      },
      {
        types: [
          { name: "looker", description: "Looks, and changes nothing", instructions: "You only look. You change nothing.", tools: ["look", "missing-tool"] },
          { name: "second-pair", description: "Carries on from where you are", instructions: "You know what was said so far.", context: "fork" },
        ],
      },
    );
    await w.say("The claim number is 4471.");
    expect(await w.tell(T.spawn, { name: "eyes", task: "Look at the form.", type: "looker" })).toBe("RESULT Started eyes. It works in the background. Its answer will arrive as a message. Not available to it: missing-tool.");
    await w.settle();
    await w.tell(T.spawn, { name: "plain", task: "Look at the form." });
    await w.settle();
    expect(await w.tell(T.spawn, { name: "twin", task: "Carry on with the claim.", type: "second-pair" })).toBe("RESULT Started twin. It works in the background. Its answer will arrive as a message.");
    await w.settle();
    await w.tell(T.spawn, { name: "narrow", task: "Look at the form.", tools: ["work"] });
    await w.settle();

    // A type names the only tools its agents get. Without a type an agent gets the spawner's. A spawn can narrow them.
    expect([...w.offered.eyes!].sort()).toEqual([T.ask, T.note, "look"]);
    expect([...w.offered.plain!].sort()).toEqual([T.ask, T.note, "look", "work"]);
    expect([...w.offered.narrow!].sort()).toEqual([T.ask, T.note, "work"]);
    expect(w.instructions.eyes).toContain('You are the background agent "eyes".');
    expect(w.instructions.eyes).toContain("You only look. You change nothing.");
    expect(w.instructions.plain).not.toContain("You only look.");

    // A fresh agent sees its task and nothing else. A forked one starts with what the spawner had seen.
    expect(seen.plain).toEqual(["Look at the form."]);
    expect(seen.twin!.at(-1)).toBe("Carry on with the claim.");
    expect(seen.twin).toContain("The claim number is 4471.");
    expect(await w.tell(T.status, { name: "eyes" })).toBe("RESULT eyes (looker): idle, 1 answer reported");
    // The types are named where the spawner chooses one, and a spawn can name no other.
    expect(await w.tell(T.spawn, { name: "odd", task: "x", type: "nobody" })).not.toContain("Started odd");
  });

  it("keeps a denied tool from every agent, and a type's denied tool from that type, whatever a spawn asks for", async () => {
    const w = await world(() => undefined, {
      denyTools: ["work", "no-such-tool"],
      types: [
        { name: "blind", description: "Does not look", instructions: "You do not look.", denyTools: ["look"] },
        // A deny list wins over the same type's allow list.
        { name: "torn", description: "Is given a tool and refused it", instructions: "You have nothing.", tools: ["look", "work"], denyTools: ["look"] },
      ],
    });
    // The spawner keeps the tool: the list is about its agents.
    expect(await w.tell(T.spawn, { name: "plain", task: "Look at the form." })).toBe("RESULT Started plain. It works in the background. Its answer will arrive as a message.");
    await w.settle();
    expect([...w.offered.spawner!]).toContain("work");
    expect([...w.offered.plain!].sort()).toEqual([T.ask, T.note, "look"]);

    await w.tell(T.spawn, { name: "typed", task: "Do not look.", type: "blind" });
    await w.settle();
    expect([...w.offered.typed!].sort()).toEqual([T.ask, T.note]);
    await w.tell(T.spawn, { name: "both", task: "Have nothing.", type: "torn" });
    await w.settle();
    expect([...w.offered.both!].sort()).toEqual([T.ask, T.note]);

    // A spawn that names a denied tool is told so, and the agent starts without it.
    expect(await w.tell(T.spawn, { name: "asked", task: "Work.", tools: ["work", "look", "gone"] })).toBe(
      "RESULT Started asked. It works in the background. Its answer will arrive as a message. Not available to it: gone. Background agents may not have: work.",
    );
    await w.settle();
    expect([...w.offered.asked!].sort()).toEqual([T.ask, T.note, "look"]);

    // A list that is not names is refused when the extension is made. Read as "nothing denied", it would hand a tool out.
    expect(() => backgroundAgents({ denyTools: "work" as never })).toThrow("denyTools must be a list of tool names.");
    expect(() => backgroundAgents({ types: [{ name: "odd", description: "x", instructions: "x", denyTools: [1] as never }] })).toThrow('denyTools of the type "odd" must be a list of tool names.');
  });

  it("lets only so many work at once, and the rest wait their turn", async () => {
    const w = await world(
      async ({ who, hold }) => {
        if (who === "spawner") return undefined;
        await hold(who);
        return answer(`${who} is done.`);
      },
      { maxWorking: 1 },
    );
    await w.tell(T.spawn, { name: "first", task: "Go." }, { name: "second", task: "Go." });
    await w.until(() => w.working("first"), "the first is working");
    await new Promise((resolve) => setTimeout(resolve, 400));
    expect(await w.working("second")).toBe(false);
    expect(await w.tell(T.status, { name: "second" })).toBe("RESULT second: waiting its turn to work");
    // A wait counts the one in line as work still to come.
    expect(await w.tell(T.wait, { seconds: 1 })).toBe("RESULT Nothing arrived in 1 seconds. Still working: first, second.");

    w.held("first").open();
    await w.until(() => w.working("second"), "the second got its turn");
    w.held("second").open();
    await w.settle();
    expect(w.reports()).toEqual(["[background agent first done] first is done.", "[background agent second done] second is done."]);
  });

  it("drops the message of an agent that is stopped, interrupted or paused while it waits its turn", async () => {
    const w = await world(
      async ({ who, hold }) => {
        if (who === "spawner") return undefined;
        await hold(who);
        return answer(`${who} is done.`);
      },
      { maxWorking: 1 },
    );
    await w.tell(T.spawn, { name: "first", task: "Go." }, { name: "second", task: "Go." }, { name: "third", task: "Go." });
    await w.until(() => w.working("first"), "the first is working");
    expect(await w.state("second")).toBe("queued");

    // Stopped in line, the second never gets its task, also once a place to work is free.
    expect(await w.tell(T.stop, { name: "second" })).toBe("RESULT Stopped second.");
    expect(await w.state("second")).toBe("idle");
    // Interrupted in line, the third gets the new message in place of its task.
    await w.tell(T.send, { name: "third", message: "Do this instead.", mode: "interrupt" });

    w.held("first").open();
    await w.until(() => w.working("third"), "the third got its turn");
    expect(w.shown.second).toBeUndefined();
    expect(w.shown.third).toEqual(["Do this instead."]);

    await w.tell(T.spawn, { name: "fourth", task: "Go." });
    expect(await w.state("fourth")).toBe("queued");
    // The session ends with the fourth still in line. It is paused, and its task is dropped with it.
    expect(await drain(w.harness, w.root.id, context, { minutes: 0 })).toEqual({ finished: [], paused: ["third", "fourth"] });
    await w.settle();
    await new Promise((resolve) => setTimeout(resolve, 600));
    expect(await w.working("fourth")).toBe(false);
    expect(w.shown.second).toBeUndefined();
    expect(w.shown.fourth).toBeUndefined();
    expect(w.reports()).toEqual(["[background agent first done] first is done."]);

    // Each can still be given work.
    w.held("second").open();
    await w.tell(T.send, { name: "second", message: "Go after all." });
    await w.settle();
    expect(w.shown.second).toEqual(["Go after all."]);
    expect(w.reports().at(-1)).toBe("[background agent second done] second is done.");
  });

  it("cuts a long report and lets the rest be read in pages", async () => {
    const long = Array.from({ length: 30 }, (_, n) => `Line ${n + 1} of the report.`).join(" ");
    const w = await world(({ who }) => (who === "writer" ? answer(long) : undefined), { reportChars: 100 });
    expect(await w.tell(T.read, { name: "nobody" })).toBe("RESULT There is no background agent named nobody.");
    await w.tell(T.spawn, { name: "writer", task: "Write the report." });
    await w.settle();
    expect(w.reports()[0]).toBe(`[background agent writer done] ${long.slice(0, 100)}\n[Cut here: 100 of ${long.length} characters. Read the rest with ${T.read}, offset 100.]`);
    expect(await w.tell(T.read, { name: "writer", offset: 100, limit: 50 })).toBe(`RESULT [writer, characters 100 to 150 of ${long.length}. More from offset 150.]\n${long.slice(100, 150)}`);
    expect(await w.tell(T.read, { name: "writer", offset: 150 })).toBe(`RESULT [writer, characters 150 to ${long.length} of ${long.length}]\n${long.slice(150)}`);
  });

  it("at the end of a session lets a loop finish, pauses what is still working, and carries it on later", async () => {
    const w = await world(async ({ who, last, hold }) => {
      if (who === "spawner") return undefined;
      if (last === "Carry on.") return answer(`${who} carried on.`);
      await hold(who);
      return answer(`${who} is done.`);
    });
    await w.tell(T.spawn, { name: "quick", task: "Go." }, { name: "slow", task: "Go." });
    await w.until(async () => (await w.working("quick")) && (await w.working("slow")), "both are working");

    // The session ends. One finishes inside the time allowed. The other does not.
    setTimeout(() => w.held("quick").open(), 50);
    expect(await drain(w.harness, w.root.id, context, { minutes: 1 / 60, pollMs: 20 })).toEqual({ finished: ["quick"], paused: ["slow"] });
    expect(w.reports()).toEqual(["[background agent quick done] quick is done."]);
    expect(await w.state("slow")).toBe("paused");
    expect(await w.tell(T.status, { name: "slow" })).toBe("RESULT slow: paused when the session ended. Send it a message to carry on.");

    // It kept its history, and a message carries it on.
    await w.tell(T.send, { name: "slow", message: "Carry on." });
    await w.settle();
    expect(w.reports().at(-1)).toBe("[background agent slow done] slow carried on.");
    expect(w.shown.slow).toEqual(["Go.", "Carry on."]);
    expect(await w.state("slow")).toBe("idle");
  });

  it("stops one, and refuses what it should", async () => {
    const w = await world(
      async ({ who, last, hold }) => {
        if (who === "spawner") return undefined;
        if (last === "Try to start one of your own.") return call(T.spawn, { name: "grandchild", task: "Hello." });
        if (last === "Sleep.") {
          await hold(who);
          return answer("Woke up.");
        }
        return undefined;
      },
      { maxAgents: 2 },
    );
    expect(await w.tell(T.spawn, { name: "Bad Name", task: "x" })).toContain('"Bad Name" cannot be an agent\'s name');
    expect(await w.tell(T.spawn, { name: "sleeper", task: " " })).toBe("RESULT A background agent needs a task.");
    expect(await w.tell(T.send, { name: "nobody", message: "x" })).toBe("RESULT There is no background agent named nobody.");
    expect(await w.tell(T.status, {})).toBe("RESULT There are no background agents.");

    await w.tell(T.spawn, { name: "sleeper", task: "Sleep." });
    expect(await w.tell(T.spawn, { name: "sleeper", task: "Sleep." })).toBe(`RESULT sleeper already exists. Send it the task with ${T.send}.`);
    await w.until(() => w.working("sleeper"), "the sleeper is working");

    // A wait with a limit comes back when the limit is up, and names who is still at work.
    expect(await w.tell(T.wait, { seconds: 1 })).toBe("RESULT Nothing arrived in 1 seconds. Still working: sleeper.");

    // A stopped agent reports nothing, and can be used again.
    expect(await w.tell(T.stop, { name: "sleeper" })).toBe("RESULT Stopped sleeper.");
    expect(await w.working("sleeper")).toBe(false);
    w.held("sleeper").open();
    await w.settle();
    expect(w.reports()).toEqual([]);

    // An agent is not offered the tools that start and direct agents, and the spawner is not offered an agent's own.
    expect([...w.offered.spawner!].sort()).toEqual([T.read, T.send, T.spawn, T.status, T.stop, T.wait, "look", "work"].sort());
    expect([...w.offered.sleeper!].sort()).toEqual([T.ask, T.note, "look", "work"]);
    // One that calls a spawner's tool all the same starts nothing.
    await w.tell(T.spawn, { name: "parent", task: "Try to start one of your own." });
    await w.settle();
    expect(Object.keys(await w.agents())).toEqual(["sleeper", "parent"]);
    expect(w.shown.parent!.at(-1)).not.toContain("Started grandchild");

    // Two is the most this spawner may have.
    expect(await w.tell(T.spawn, { name: "third", task: "x" })).toContain("There are already 2 background agents, which is the most allowed.");
  });

  it("tells a conversation nobody started that it has no one to tell or ask", async () => {
    const w = await world(
      ({ who, last }) => {
        if (who !== "spawner") return undefined;
        if (last === "Tell your spawner.") return call(T.note, { message: "Hello?" });
        if (last === "Ask your spawner.") return call(T.ask, { question: "Hello?" });
        return undefined;
      },
      {},
      { forSpawner: false },
    );
    expect(await w.say("Tell your spawner.")).toBe("RESULT Nobody started this conversation, so there is no one to tell.");
    expect(await w.say("Ask your spawner.")).toBe("RESULT Nobody started this conversation, so there is no one to ask.");
  });
});

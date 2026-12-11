/**
 * Subagents on a real Pi Durable harness, with a scripted model in place of
 * a real one. The harness, its tasks, its inboxes and its commits are the
 * real ones. So these tests show what the machinery does: that subagents work
 * at the same time, that a message reaches one mid-work, that a subagent's
 * own message reaches its spawner mid-work, and that a waiting spawner gets
 * the answer inside the same turn.
 *
 * What a real model does with these tools is not shown here. A scripted
 * model does as it is told.
 */
import { BACKGROUND_CONTEXT } from "@earendil-works/chord/context";
import { fauxAssistantMessage, fauxProvider, fauxToolCall, type AssistantMessage, type FauxResponseStep } from "@earendil-works/pi-ai";
import { createModels } from "@earendil-works/pi-ai/models";
import { createRegistry, defineExtension, defineTool, Harness, InboxDoc, LiveDoc, MemoryStorage } from "@earendil-works/pi-durable";
import { obj } from "@earendil-works/pi-schema";
import { afterEach, describe, expect, it } from "vitest";
import { Subagents, subagents, type SubagentOptions } from "../src/index.ts";

const context = BACKGROUND_CONTEXT;

/** Something a test opens by hand, to hold a subagent in the middle of its work. */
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
  /** `spawner`, or the subagent's name. */
  who: string;
  /** The message the request ends on: what the model is answering. */
  last: string;
  /** Whether that message is a tool's result. */
  fromTool: boolean;
  /** Hold this request until the test opens the gate of that name, or the request is aborted, as a stop does. */
  hold: (name: string) => Promise<void>;
}
/** A subagent's part of the script. Undefined leaves the request to the default. */
type Script = (asked: Asked) => AssistantMessage | undefined | Promise<AssistantMessage | undefined>;

const open: Harness[] = [];
afterEach(async () => {
  for (const harness of open.splice(0)) await harness.close(context).catch(() => undefined);
});

async function world(script: Script, options: SubagentOptions = {}, setup: { forSpawner?: boolean } = {}) {
  /** What each model was shown, request by request, and what each answered in words. */
  const shown: Record<string, string[]> = {};
  const said: Record<string, string[]> = {};
  /** The tools each model was offered, by name. */
  const offered: Record<string, Set<string>> = {};
  const gates: Record<string, ReturnType<typeof gate>> = {};
  const held = (name: string) => (gates[name] ??= gate());
  const step: FauxResponseStep = async (request, streamOptions) => {
    // The harness puts an agent's instructions and the tools it is offered in system messages.
    const system = request.messages.filter((m) => m.role === "system") as unknown as Array<{ sections?: Record<string, string>; toolsAdded?: Array<{ name: string }> }>;
    const who = /You are the subagent "([^"]+)"/.exec(system.map((m) => m.sections?.instructions ?? "").join("\n"))?.[1] ?? "spawner";
    for (const tool of system.flatMap((m) => m.toolsAdded ?? [])) (offered[who] ??= new Set()).add(tool.name);
    const final = request.messages.findLast((m) => m.role !== "system")!;
    const signal = streamOptions?.signal;
    const hold = (name: string): Promise<void> => Promise.race([held(name).wait, new Promise<void>((_, reject) => signal?.addEventListener("abort", () => reject(new Error("The request was aborted.")), { once: true }))]);
    const asked: Asked = { who, last: textOf(final.content), fromTool: final.role === "toolResult", hold };
    (shown[who] ??= []).push(asked.last);
    let reply = await script(asked);
    if (reply === undefined) {
      // The spawner does what a test tells it in so many words, then repeats what the tool said.
      if (asked.last.startsWith("CALL ")) reply = call("subagent", ...(JSON.parse(asked.last.slice(5)) as Record<string, unknown>[]));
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

  /** A tool a subagent can be in the middle of: it returns when the test opens its gate. */
  const work = defineTool({
    name: "work",
    description: "Do a piece of work.",
    parameters: obj({}),
    execute: async () => {
      await held("work").wait;
      return { output: [{ type: "text" as const, text: "worked" }] };
    },
  });

  const { extension, spawnerTools } = subagents(options);
  const registry = createRegistry();
  registry.install(extension);
  registry.install(defineExtension({ name: "test.work", tools: [work] }));
  const harness = await Harness.open(new MemoryStorage(), { models, registry }, context);
  open.push(harness);
  const root = await harness.root(context, { agent: { model: { provider: model.provider, modelId: model.id }, ...(setup.forSpawner === false ? {} : { tools: spawnerTools }) } });

  /** Say something to the spawner and wait for its answer. */
  const say = async (text: string): Promise<string> => {
    await (await root.submit({ type: "input", content: text }, context)).wait(context);
    return said.spawner!.at(-1)!;
  };
  const tell = (...inputs: Record<string, unknown>[]): Promise<string> => say(`CALL ${JSON.stringify(inputs)}`);
  const agents = async () => (await harness.snapshot(Subagents, root.id, context))?.agents ?? {};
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
  /** Wait until every message to a subagent was answered and reported, and the spawner has reacted. */
  const settle = async (): Promise<void> => {
    const reporters = (await harness.snapshot(Subagents, root.id, context))?.reporters ?? {};
    for (const id of Object.values(reporters)) await harness.waitForTask(id, context);
    await root.waitForIdle(context);
    await new Promise((resolve) => setTimeout(resolve, 30));
  };
  return { harness, root, say, tell, shown, said, offered, held, working, live, queued, until, settle, agents };
}

describe("subagents", () => {
  it("work at the same time, and each answer comes back to the spawner", async () => {
    const w = await world(async ({ who, last, hold }) => {
      if (who === "spawner") return undefined;
      if (last.startsWith("Find ")) {
        await hold(who);
        return answer(`${who}: found.`);
      }
      return undefined;
    });
    // One tool round starts all three.
    const started = await w.tell(
      { action: "spawn", name: "forms", message: "Find the forms." },
      { action: "spawn", name: "fees", message: "Find the fees." },
      { action: "spawn", name: "dates", message: "Find the dates." },
    );
    expect(started).toContain("Started dates. It works in the background.");

    // The spawner has answered and is free, and all three are at work at once.
    await w.until(async () => (await Promise.all(["forms", "fees", "dates"].map(w.working))).every(Boolean), "all three are working");
    expect(await w.tell({ action: "status" })).toMatch(/forms: working[^\n]*\nfees: working[^\n]*\ndates: working/);

    // They finish in another order than they started in. Each answer arrives as its own message.
    w.held("dates").open();
    await w.until(() => w.shown.spawner!.includes("[subagent dates answered] dates: found."), "the first answer arrived");
    expect(await w.working("forms")).toBe(true);
    w.held("forms").open();
    w.held("fees").open();
    await w.settle();
    const reports = w.shown.spawner!.filter((text) => text.startsWith("[subagent"));
    expect(reports[0]).toBe("[subagent dates answered] dates: found.");
    expect([...reports].sort()).toEqual(["[subagent dates answered] dates: found.", "[subagent fees answered] fees: found.", "[subagent forms answered] forms: found."]);
    expect(await w.tell({ action: "status" })).toBe("RESULT forms: idle, 1 answer reported\nfees: idle, 1 answer reported\ndates: idle, 1 answer reported");
  });

  it("can be looked at, redirected and heard from while one is in the middle of its work", async () => {
    const afterTell = gate();
    const w = await world(async ({ who, last, fromTool }) => {
      if (who !== "counter") return undefined;
      if (last === "Count the forms.") return call("work", {});
      // The steer is the message its next request ends on. It says so to the spawner, then turns to the new task.
      if (last.includes("Look at the fees")) return call("tell_spawner", { message: "Leaving the forms at 3. Starting on the fees." });
      if (fromTool && last === "Told.") {
        await afterTell.wait;
        return answer("The fee is $10.");
      }
      // Only reached if the redirect did not arrive in time.
      return answer("There are 5 forms.");
    });
    await w.tell({ action: "spawn", name: "counter", message: "Count the forms." });
    await w.until(async () => (await w.live("counter"))?.tools?.some((slot) => slot.name === "work" && slot.status === "running") ?? false, "the subagent is inside its tool");

    // A look at it, which asks it nothing.
    expect(await w.tell({ action: "status", name: "counter" })).toBe("RESULT counter: working, 1 tool round so far; now in work (running)");

    // A redirect. The subagent is mid-tool, so the message waits at its door as a steer.
    expect(await w.tell({ action: "send", name: "counter", message: "Leave the forms. Look at the fees." })).toBe("RESULT Sent to counter.");
    await w.until(async () => (await w.queued("counter")).length === 1, "the steer is queued");
    expect((await w.queued("counter"))[0]).toMatchObject({ mode: "steer" });
    expect(await w.tell({ action: "status", name: "counter" })).toContain("1 message waiting for it");

    // Its tool returns. It gets the steer next, not a chance to finish the old task.
    w.held("work").open();
    await w.until(() => w.shown.spawner!.includes("[subagent counter says] Leaving the forms at 3. Starting on the fees."), "the subagent's own message arrived");
    // That message reached the spawner while the subagent was still at work.
    expect(await w.working("counter")).toBe(true);
    expect(w.shown.spawner!.some((text) => text.includes("answered"))).toBe(false);

    afterTell.open();
    await w.settle();
    expect(w.shown.counter).toEqual(["Count the forms.", "Leave the forms. Look at the fees.", "Told."]);
    expect(w.said.counter).toEqual(["The fee is $10."]);
    // Two messages went to it and one answer came of them. It is reported once.
    expect(w.shown.spawner!.filter((text) => text.startsWith("[subagent counter"))).toEqual(["[subagent counter says] Leaving the forms at 3. Starting on the fees.", "[subagent counter answered] The fee is $10."]);
  });

  it("lets a spawner wait, and gives it the answer inside the same turn", async () => {
    const w = await world(async ({ who, last, fromTool, hold }) => {
      if (who === "reader") {
        await hold("reader");
        return answer("The page says 7 days.");
      }
      if (last === "Have the page read and tell me what it says.") return call("subagent", { action: "spawn", name: "reader", message: "Read the page." });
      if (fromTool && last.startsWith("Started reader")) return call("subagent", { action: "wait", seconds: 20 });
      // The wait returned. The report was placed behind its result, so the request ends on the report.
      if (last.startsWith("[subagent reader answered]")) return answer(`It says: ${last.replace("[subagent reader answered] ", "")}`);
      return undefined;
    });
    const submission = await w.root.submit({ type: "input", content: "Have the page read and tell me what it says." }, context);
    await w.until(() => w.working("reader"), "the subagent is working");
    await w.until(async () => (await w.harness.snapshot(LiveDoc, w.root.id, context))?.tools?.some((slot) => slot.name === "subagent" && slot.status === "running") ?? false, "the spawner is waiting");
    w.held("reader").open();
    expect(await submission.wait(context)).toMatchObject({ status: "done", type: "input" });
    // One message from the person, one answer, with the subagent's work in it.
    expect(w.said.spawner).toEqual(["It says: The page says 7 days."]);
    expect(w.shown.spawner).toEqual(["Have the page read and tell me what it says.", "Started reader. It works in the background. Its answer will arrive as a message.", "[subagent reader answered] The page says 7 days."]);

    // With nothing going on, a wait says so at once.
    expect(await w.tell({ action: "wait", seconds: 20 })).toBe("RESULT No subagent is working, and nothing is on its way to you.");
  });

  it("stops one, and refuses what it should", async () => {
    const w = await world(
      async ({ who, last, hold }) => {
        if (who === "spawner") return undefined;
        if (last === "Try to start one of your own.") return call("subagent", { action: "spawn", name: "grandchild", message: "Hello." });
        if (last === "Sleep.") {
          await hold(who);
          return answer("Woke up.");
        }
        return undefined;
      },
      { most: 2 },
    );
    expect(await w.tell({ action: "spawn", name: "Bad Name", message: "x" })).toContain('"Bad Name" cannot be a subagent\'s name');
    expect(await w.tell({ action: "spawn", name: "sleeper" })).toBe("RESULT spawn needs a message.");
    expect(await w.tell({ action: "send", name: "nobody", message: "x" })).toBe("RESULT There is no subagent named nobody.");
    expect(await w.tell({ action: "wait", seconds: 5 })).toBe("RESULT No subagent is working, and nothing is on its way to you.");

    await w.tell({ action: "spawn", name: "sleeper", message: "Sleep." });
    expect(await w.tell({ action: "spawn", name: "sleeper", message: "Sleep." })).toBe("RESULT sleeper already exists. Use send to give it more to do.");
    await w.until(() => w.working("sleeper"), "the sleeper is working");

    // A wait with a limit comes back when the limit is up, and names who is still at work.
    expect(await w.tell({ action: "wait", seconds: 1 })).toBe("RESULT Nothing arrived in 1 seconds. Still working: sleeper.");

    // A stopped subagent reports nothing, and can be used again.
    expect(await w.tell({ action: "stop", name: "sleeper" })).toBe("RESULT Stopped sleeper.");
    expect(await w.working("sleeper")).toBe(false);
    w.held("sleeper").open();
    await w.settle();
    expect(w.shown.spawner!.some((text) => text.startsWith("[subagent sleeper"))).toBe(false);

    // A subagent is not offered the tool that starts subagents, and the spawner is not offered the subagent's own.
    expect([...w.offered.spawner!].sort()).toEqual(["subagent", "work"]);
    expect([...w.offered.sleeper!].sort()).toEqual(["tell_spawner", "work"]);
    // One that calls it all the same starts nothing.
    await w.tell({ action: "spawn", name: "parent", message: "Try to start one of your own." });
    await w.settle();
    expect(Object.keys(await w.agents())).toEqual(["sleeper", "parent"]);
    expect(w.shown.parent!.at(-1)).not.toContain("Started grandchild");

    // Two is the most this conversation may have.
    expect(await w.tell({ action: "spawn", name: "third", message: "x" })).toContain("There are already 2 subagents, which is the most allowed.");
  });

  it("tells a conversation nobody started that it has no one to tell", async () => {
    const w = await world(({ who, last }) => (who === "spawner" && last === "Tell your spawner." ? call("tell_spawner", { message: "Hello?" }) : undefined), {}, { forSpawner: false });
    expect(await w.say("Tell your spawner.")).toBe("RESULT Nobody started this conversation, so there is no one to tell.");
  });
});

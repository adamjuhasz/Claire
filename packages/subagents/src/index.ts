/**
 * Background subagents for a Pi Durable agent.
 *
 * One agent, the spawner, starts others with a task each. They work at the
 * same time, in conversations of their own, while the spawner goes on. Both
 * sides can reach the other while the work is going on:
 *
 * - The spawner sends a subagent a message. By default it is a steer: it
 *   reaches the subagent after the tool round it is in, so the subagent can
 *   be turned to something else without being stopped.
 * - The spawner can look at what a subagent is doing right now (`status`),
 *   which asks the subagent nothing and costs it nothing.
 * - A subagent can tell its spawner something mid-work (`tell_spawner`): a
 *   part of the answer, or a question.
 * - Every answer a subagent gives is reported to the spawner as a message.
 *
 * What reaches the spawner arrives as a steer too, so a spawner that is
 * busy sees it at its next step, and one that is idle starts a turn on it.
 * A spawner with nothing else to do calls `wait`, which returns as soon as
 * something from a subagent is waiting for it.
 *
 * The shape follows Pi's own example of persistent subagents
 * (`packages/durable/test/examples/22-subagent-background.ts`): a subagent's
 * conversation is owned by a background task of the spawner's conversation,
 * so it outlives the spawner's turns, and one more background task per
 * message delivers it and reports the answer. All of it is durable state, so
 * it survives a restart. Added here: the subagent's own line to its spawner,
 * the live look, the wait, and a limit on how many there may be.
 */
import {
  AssistantEntry,
  configure,
  defineDoc,
  defineExtension,
  defineTask,
  defineTool,
  InboxDoc,
  LiveDoc,
  type ConversationId,
  type EntryId,
  type Extension,
  type TaskId,
  type ToolRegistration,
} from "@earendil-works/pi-durable";
import { bool, num, obj, oneOf, opt, str } from "@earendil-works/pi-schema";

export const SUBAGENT_TOOL = "subagent";
export const TELL_TOOL = "tell_spawner";

/** How a message from a subagent opens, so the spawner, a test or a UI can tell it from a person's. */
export const reportLine = (name: string, what: "answered" | "says" | `failed: ${string}`, text = ""): string => `[subagent ${name} ${what}]${text ? ` ${text}` : ""}`;

// A type, not an interface: a document's state has to fit JSON, and only a type alias is checked against that.
type SubagentRecord = {
  conversationId: ConversationId;
  /** Answers already reported to the spawner: several messages can end in one answer, reported once. */
  reported: EntryId[];
};

/** On the spawner's conversation: its subagents by name, and the tasks that carry messages to them. */
export const Subagents = defineDoc<{ agents: Record<string, SubagentRecord>; reporters: Record<string, TaskId> }>({
  checkpointWhen: () => false,
  kind: "claire.subagents",
  version: 1,
  scope: "conversation",
  history: "latest",
  // A fork of the spawner's conversation starts without subagents.
  fork: "initial",
  initial: () => ({ agents: {}, reporters: {} }),
});

/** On a subagent's conversation: who started it, and under what name. */
export const Spawner = defineDoc<{ conversationId?: ConversationId; name?: string }>({
  checkpointWhen: () => false,
  kind: "claire.subagent-spawner",
  version: 1,
  scope: "conversation",
  history: "latest",
  fork: "initial",
  initial: () => ({}),
});

/**
 * What owns a subagent's conversation: a background task that ends at once.
 * A background task is a boundary. The spawner's own abort and its waits for
 * idle stop there, so the subagent outlives the spawner's turns. A host can
 * still reach past it with `abort({ background: true })`.
 */
const Anchor = defineTask<null, { phase: "done" }, null>({
  name: "claire.subagent-anchor",
  version: 1,
  initial: () => ({ phase: "done" }),
  phases: {
    done: (_anchor, runtime, context) => runtime.commit(() => ({ status: "terminal", outcome: { status: "completed", result: null } }), context),
  },
  abort: (_anchor, runtime, context) => runtime.commit(() => ({ status: "terminal", outcome: { status: "aborted" } }), context),
});

type ReporterInput = { name: string; conversationId: ConversationId; message: string; followUp: boolean };
type ReporterState = { phase: "deliver" } | { phase: "report"; report?: string };

const textOf = (message: unknown): string => {
  const content = (message as { content?: unknown } | undefined)?.content;
  if (!Array.isArray(content)) return "";
  return content.flatMap((part: { type?: string; text?: string }) => (part?.type === "text" && typeof part.text === "string" ? [part.text] : [])).join("");
};

/**
 * Carries one message to a subagent and reports the answer to the spawner.
 * A task is durable: each phase ends in a saved checkpoint, and request ids
 * make a repeated submission the first one again. So after a restart the
 * subagent still gets the message once and the spawner the report once.
 */
const Reporter = defineTask<ReporterInput, ReporterState, null>({
  name: "claire.subagent-reporter",
  version: 1,
  initial: () => ({ phase: "deliver" }),
  phases: {
    deliver: async (reporter, runtime, context) => {
      const { name, conversationId, message, followUp } = reporter.input;
      const subagent = (await runtime.conversation(conversationId, context))!;
      // A busy subagent gets a steer after its current tool round, and a follow-up after its current answer.
      const submission = await subagent.submit({ type: "input", content: message, whenBusy: followUp ? "followUp" : "steer", requestId: `subagent:${reporter.id}` }, context);
      const settled = await submission.wait(context);
      // One commit decides the report and marks the answer as reported, so a restart does not decide again.
      await runtime.commit(async (tx) => {
        const next = (report?: string) => ({ status: "running", checkpoint: { phase: "report", report } }) as const;
        // Aborted: stopped, or withdrawn while it was queued. There is nothing to report.
        if (settled.status === "unanswered") return next(settled.reason === "aborted" ? undefined : reportLine(name, `failed: ${settled.reason}`));
        if (settled.type !== "input") return next();
        const agent = (await tx.doc(Subagents, runtime.conversationId)).agents[name];
        if (!agent || agent.reported.includes(settled.answer)) return next();
        agent.reported.push(settled.answer);
        const answer = (await tx.entry(AssistantEntry, settled.answer))?.model?.[0];
        return next(reportLine(name, "answered", textOf(answer)));
      }, context);
    },
    report: async (reporter, runtime, context) => {
      const report = reporter.state.checkpoint.report;
      if (report !== undefined) {
        const spawner = (await runtime.conversation(runtime.conversationId, context))!;
        // A steer: a spawner at work sees the report after its current tool round, and an idle one starts a turn on it.
        await spawner.submit({ type: "input", content: report, whenBusy: "steer", requestId: `subagent-report:${reporter.id}` }, context);
      }
      await runtime.commit(() => ({ status: "terminal", outcome: { status: "completed", result: null } }), context);
    },
  },
  abort: (_reporter, runtime, context) => runtime.commit(() => ({ status: "terminal", outcome: { status: "aborted" } }), context),
});

export interface SubagentOptions {
  /** The most subagents one conversation may have. Default 8. A spawn past it is refused, and the model is told. */
  most?: number;
  /** What a subagent is told about itself. Default: its name, whose requests it answers, and how to reach its spawner. */
  instructions?: (name: string) => string;
  /** The model subagents run on. Default: the spawner's. */
  model?: { provider: string; modelId: string };
  /** The longest one `wait` may last, in seconds. Default 600. */
  maxWaitSeconds?: number;
}

const NAME = /^[a-z][a-z0-9-]{0,30}$/;
const say = (text: string, isError = false) => ({ output: [{ type: "text" as const, text }], ...(isError ? { isError: true } : {}) });
const pause = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

const defaultInstructions = (name: string): string =>
  `You are the subagent "${name}". Another agent started you and gave you a task. Do the task and answer with the result. Your answer is delivered to that agent, so make it complete and plain. A later message is from that agent too: it may change the task or ask how far you are. While you work you can call ${TELL_TOOL} to pass on something worth knowing now, or to ask a question you cannot go on without.`;

/**
 * The extension that gives an agent subagents. Install it once in the
 * registry. Both tools are in it: `subagent` for the spawner and
 * `tell_spawner` for a subagent. A subagent's conversation is set up without
 * `subagent`, so subagents do not start their own. Give the spawner's agent
 * `tools: spawnerTools` so it is not offered `tell_spawner`.
 */
export function subagents(options: SubagentOptions = {}): { extension: Extension; spawnerTools: { remove: ToolRegistration[] } } {
  const most = options.most ?? 8;
  const maxWait = options.maxWaitSeconds ?? 600;
  const instructions = options.instructions ?? defaultInstructions;
  // The tool names itself when it sets up a subagent without it, so it is reached through this holder.
  const own: { subagent?: ToolRegistration } = {};

  const subagent = defineTool({
    name: SUBAGENT_TOOL,
    description:
      "Start and direct subagents: other agents that work in the background, several at once, while you go on. " +
      "Actions: spawn (name, message: the whole task, since the subagent knows nothing else). " +
      "send (name, message): reaches a working subagent at its next step, to redirect it or ask how far it is; followUp: true holds it until the subagent has answered. " +
      "status (name, or all without one): what each is doing right now, without disturbing it. " +
      "wait (seconds): pause until something from a subagent is waiting for you. " +
      "stop (name): end its current work. " +
      "Each answer, and anything a subagent tells you mid-work, arrives as a message that starts with [subagent <name> ...].",
    parameters: obj({
      action: oneOf(["spawn", "send", "status", "wait", "stop"]),
      name: opt(str({ description: "The subagent's name: lower-case letters, digits and hyphens." })),
      message: opt(str()),
      followUp: opt(bool()),
      seconds: opt(num({ description: "For wait: the longest to pause. Default 120." })),
    }),
    // A call cut off by a crash is not run again: repeating `stop` could stop newer work. The model sees the call was cut off and can check with `status`.
    replay: "unsafe",
    execute: async (args, api, context) => {
      const { action, name, message } = args;
      const reply = (text: string, conversationId?: ConversationId, isError = false) => ({
        ...say(text, isError),
        // A UI can attach to the subagent's conversation through the call's details.
        ...(conversationId === undefined || name === undefined ? {} : { details: { name, conversationId } }),
      });
      const registry = (await api.snapshot(Subagents, api.conversationId, context)) ?? { agents: {}, reporters: {} };
      const working = async (id: ConversationId): Promise<boolean> => (await api.snapshot(LiveDoc, id, context))?.run !== undefined;

      if (action === "status") {
        const names = name === undefined ? Object.keys(registry.agents) : [name];
        const lines: string[] = [];
        for (const each of names) {
          const found = Object.hasOwn(registry.agents, each) ? registry.agents[each] : undefined;
          if (found === undefined) continue;
          const live = await api.snapshot(LiveDoc, found.conversationId, context);
          if (live?.run === undefined) {
            lines.push(`${each}: idle, ${found.reported.length} answer${found.reported.length === 1 ? "" : "s"} reported`);
            continue;
          }
          const tools = (live.tools ?? []).filter((slot) => slot.status !== "done").map((slot) => `${slot.name} (${slot.status})`);
          const writing = textOf(live.generation?.message).replace(/\s+/g, " ").trim();
          const queued = (await api.snapshot(InboxDoc, found.conversationId, context))?.items.length ?? 0;
          lines.push(
            `${each}: working, ${live.run.turns} tool round${live.run.turns === 1 ? "" : "s"} so far` +
              (tools.length > 0 ? `; now in ${tools.join(", ")}` : "") +
              (writing ? `; writing: "…${writing.slice(-160)}"` : "") +
              (queued > 0 ? `; ${queued} message${queued === 1 ? "" : "s"} waiting for it` : ""),
          );
        }
        return reply(lines.length === 0 ? (name === undefined ? "There are no subagents." : `There is no subagent named ${name}.`) : lines.join("\n"));
      }

      if (action === "wait") {
        const limit = Math.min(Math.max(args.seconds ?? 120, 1), maxWait);
        const until = Date.now() + limit * 1000;
        for (;;) {
          // Whatever a subagent sends this conversation is queued for it until this tool round ends.
          if (((await api.snapshot(InboxDoc, api.conversationId, context))?.items.length ?? 0) > 0) return reply("Something is waiting for you. It follows this result.");
          const current = (await api.snapshot(Subagents, api.conversationId, context)) ?? registry;
          const busy: string[] = [];
          for (const [each, agent] of Object.entries(current.agents)) if (await working(agent.conversationId)) busy.push(each);
          let carrying = false;
          for (const task of Object.values(current.reporters)) if ((await api.getTask(task, context))?.state.status !== "terminal") carrying = true;
          if (busy.length === 0 && !carrying) return reply("No subagent is working, and nothing is on its way to you.");
          if (Date.now() >= until) return reply(`Nothing arrived in ${limit} seconds. Still working: ${busy.join(", ") || "none"}.`);
          await pause(100);
        }
      }

      if (name === undefined) return reply(`${action} needs a name.`, undefined, true);
      const agent = Object.hasOwn(registry.agents, name) ? registry.agents[name] : undefined;
      if (action !== "spawn" && agent === undefined) return reply(`There is no subagent named ${name}.`, undefined, true);

      if (action === "stop") {
        // Ends the subagent's current answer and tools and drops its queued messages. It can be sent to again.
        await (await api.conversation(agent!.conversationId, context))!.abort(context);
        return reply(`Stopped ${name}.`, agent!.conversationId);
      }
      if (message === undefined || !message.trim()) return reply(`${action} needs a message.`, undefined, true);
      if (action === "spawn" && !NAME.test(name)) return reply(`"${name}" cannot be a subagent's name. Use lower-case letters, digits and hyphens, starting with a letter.`, undefined, true);

      // spawn and send: one commit starts the task that carries the message.
      const result = await api.commit(async (tx) => {
        const state = await tx.doc(Subagents, api.conversationId);
        // Both tasks belong to the spawner's conversation and are background: its abort and its waits for idle leave them alone.
        const background = { ownership: { kind: "conversation" }, background: true } as const;
        if (action === "spawn") {
          if (Object.hasOwn(state.agents, name)) return { error: `${name} already exists. Use send to give it more to do.` };
          if (Object.keys(state.agents).length >= most) return { error: `There are already ${most} subagents, which is the most allowed. Send one of them the task, or do it yourself.` };
          const anchor = await tx.createTask(Anchor, null, background);
          // Owned by a task of the spawner's conversation, and a copy of its agent to start with.
          const child = await tx.createConversation({ ownership: { kind: "task", taskId: anchor } });
          await configure(tx, child.id, { tools: { remove: [own.subagent!] }, instructions: instructions(name), ...(options.model ? { model: options.model } : {}) });
          const self = await tx.doc(Spawner, child.id);
          self.conversationId = api.conversationId;
          self.name = name;
          state.agents[name] = { conversationId: child.id, reported: [] };
        }
        const conversationId = state.agents[name]!.conversationId;
        state.reporters[api.taskId] = await tx.createTask(Reporter, { name, conversationId, message, followUp: action === "send" && args.followUp === true }, background);
        return { text: action === "send" ? `Sent to ${name}.` : `Started ${name}. It works in the background. Its answer will arrive as a message.` };
      }, context);
      if ("error" in result) return reply(result.error!, undefined, true);
      return reply(result.text, (await api.snapshot(Subagents, api.conversationId, context))?.agents[name]?.conversationId);
    },
  });

  const tell = defineTool({
    name: TELL_TOOL,
    description:
      "Tell the agent that started you something while you are still working: a result it should have now, or a question you cannot go on without. " +
      "It reaches that agent at once. If you asked a question, its reply will arrive as a message; until then, go on with what does not depend on the answer.",
    parameters: obj({ message: str({ description: "What to tell it, complete in itself." }) }),
    // The request id makes a repeat the same message again, so a rerun after a crash does not send it twice.
    replay: "safe",
    execute: async (args, api, context) => {
      const self = await api.snapshot(Spawner, api.conversationId, context);
      if (!self?.conversationId || !self.name) return say("Nobody started this conversation, so there is no one to tell.", true);
      const spawner = await api.conversation(self.conversationId, context);
      if (!spawner) return say("The agent that started you is gone.", true);
      await spawner.submit({ type: "input", content: reportLine(self.name, "says", args.message), whenBusy: "steer", requestId: `subagent-tell:${api.taskId}` }, context);
      return say("Told.");
    },
  });

  own.subagent = subagent as ToolRegistration;
  return {
    // The task definitions come with the extension, so messages on their way go on after a restart once the host installs it again.
    extension: defineExtension({ name: "claire.subagents", tasks: [Anchor, Reporter], tools: [subagent, tell] }),
    // For the spawner's agent (`tools`): every tool but the one that is a subagent's.
    spawnerTools: { remove: [tell as ToolRegistration] },
  };
}

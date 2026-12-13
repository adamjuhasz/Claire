/**
 * Background agents for an agent built on Pi Durable.
 *
 * A background agent is a conversation of its own that another agent, its
 * spawner, starts and talks to.
 *
 * - It works in the background, and the spawner goes on. Many work at once.
 * - Messages go both ways while it works. The spawner redirects it or asks
 *   how far it is. The agent sends a note, or asks a question and waits for
 *   the answer.
 * - When a loop ends it reports "done" to its spawner and goes idle. It keeps
 *   its history. A later message starts a new loop on that history, the same
 *   as a person typing into a normal agent loop.
 *
 * The shape follows Pi's own examples of persistent subagents and of a tool
 * that waits for a person (`packages/durable/test/examples`, 22 and 43): an
 * agent's conversation is owned by a background task of the spawner's
 * conversation, one more background task carries each message and brings the
 * answer back, and a question parks its tool call on a signal. All of it is
 * durable state.
 */
import type { Context } from "@earendil-works/chord/context";
import {
  AssistantEntry,
  configure,
  defineExtension,
  defineTool,
  InboxDoc,
  LiveDoc,
  UsageDoc,
  type Conversation,
  type ConversationId,
  type EntryId,
  type Extension,
  type Harness,
  type ToolExecutionApi,
  type ToolRegistration,
  type Tx,
  type UsageState,
} from "@earendil-works/pi-durable";
import { arr, num, obj, oneOf, opt, str } from "@earendil-works/pi-schema";
import { Anchor, Carrier, textOf, type CarrierInput } from "./carry.ts";
import { ABOUT, Agents, Answer, dropCarriers, emptyState, line, openQuestions, Origin, post, TOOLS, withdrawQuestions, type AgentsState, type OutboxItem } from "./state.ts";

export { capped } from "./carry.ts";
export { ABOUT, Agents, line, Origin, readLine, TOOLS, type AgentRecord, type AgentsState, type LineKind, type OutboxItem, type Question } from "./state.ts";

type AgentChange = Parameters<typeof configure>[2];

/** A kind of background agent: a role, and optionally its tools, its model and how it starts. */
export interface AgentType {
  /** Lower-case letters, digits and hyphens. */
  name: string;
  /** What the spawner reads when it chooses a type. */
  description: string;
  /** What the agent is told, after what every background agent is told. */
  instructions: string;
  /** The only tools it gets, by name. Left out: the spawner's tools. */
  tools?: string[];
  /** Tools it never gets, by name, whatever `tools` or a spawn names. A name no tool has is not an error. */
  denyTools?: string[];
  /** Left out: the spawner's model. */
  model?: { provider: string; modelId: string };
  /** Left out: the spawner's. */
  thinking?: NonNullable<AgentChange["thinkingLevel"]>;
  /** `fork` starts the agent with a copy of the spawner's conversation so far. Default `fresh`: it sees only its task. */
  context?: "fresh" | "fork";
  /** The most tool rounds one loop of it takes. Left out: the spawner's limit. A loop that reaches it reports "failed: turn_limit" and keeps its history. */
  maxTurns?: number;
}

export interface BackgroundAgentOptions {
  /** How many agents may work at once. Default 8. More work waits its turn. */
  maxWorking?: number;
  /** The most agents one spawner may have. Default 32. A spawn past it is refused, and the model is told. */
  maxAgents?: number;
  /** The longest one wait may last, in seconds. Default 600. */
  maxWaitSeconds?: number;
  /** The most characters of an answer a "done" report carries. Default 32,000. The rest is read in pages. */
  reportChars?: number;
  /** The kinds of agent a spawner can start by name. */
  types?: AgentType[];
  /** Tools no background agent gets, by name, whatever its type or its spawn names. A name no tool has is not an error. */
  denyTools?: string[];
  /** What every background agent is told about itself. Default: its name, whose requests it answers, and how to reach its spawner. */
  instructions?: (name: string) => string;
}

const NAME = /^[a-z][a-z0-9-]{0,30}$/;
const say = (text: string, isError = false) => ({ output: [{ type: "text" as const, text }], ...(isError ? { isError: true } : {}) });
const pause = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));
const own = <T>(record: Record<string, T>, key: string): T | undefined => (Object.hasOwn(record, key) ? record[key] : undefined);
/** A deny list as a host gave it. A list that is not names is refused aloud: read as "nothing denied", it would hand out a tool. */
const notNames = (list: unknown, what: string): string[] => {
  if (list === undefined) return [];
  if (!Array.isArray(list) || list.some((name) => typeof name !== "string")) throw new TypeError(`${what} must be a list of tool names.`);
  return list as string[];
};
const plural = (count: number, one: string): string => `${count} ${one}${count === 1 ? "" : "s"}`;

/** What every background agent is told about itself, unless a host says otherwise. */
export const agentInstructions = (name: string): string =>
  `You are the background agent "${name}". Another agent, your spawner, started you and gave you a task. Work on it and answer with the result. Your answer is delivered to your spawner, so make it complete and plain. ` +
  `A later message is from your spawner too: it may change the task, ask how far you are, or give you new work on what you already know. ` +
  `While you work, ${TOOLS.note} tells your spawner something without stopping you, and ${TOOLS.ask} asks it a question and waits for the answer. Ask only when you cannot go on without the answer.`;

/** What a tool call and a host can both do: read documents, commit, and reach a conversation. */
export type Reach = Pick<ToolExecutionApi, "snapshot" | "commit" | "conversation">;

/**
 * For a host that stands in for the spawner: its reach into the harness.
 * Commits go through the spawner's conversation, so the tasks they create
 * belong to it.
 */
export const hostReach = (harness: Harness, spawner: Conversation): Reach => ({
  snapshot: harness.snapshot.bind(harness) as Reach["snapshot"],
  commit: (change, context, options) => spawner.commit(change, context, options),
  conversation: harness.conversation.bind(harness) as Reach["conversation"],
});

/** Where an action takes place: whose agents, and a key no other action of that spawner has. */
export interface Place {
  reach: Reach;
  spawner: ConversationId;
  /** Unique per call: the tool call's task in a harness, the tool call's id in a host. */
  key: string;
}

/** What an action answers: words for the model, and details for a UI. */
export interface Said {
  text: string;
  isError?: true;
  details?: { name: string; conversationId: ConversationId };
}

/** How a new agent can start with its spawner's conversation so far. */
export interface History<Found> {
  /** Runs first in the commit, before anything is written. Undefined: there is nothing to copy. */
  find(tx: Tx): Promise<Found | undefined>;
  /** Creates the agent's conversation from what was found. */
  start(tx: Tx, found: Found, ownership: { ownership: { kind: "task"; taskId: Parameters<Tx["signal"]>[0] } }): Promise<{ id: ConversationId }>;
}

/** The six things a spawner can do, for a host that offers them through tools of its own. */
export interface SpawnerActions {
  spawn(
    place: Place,
    args: {
      name: string;
      task: string;
      type?: AgentType;
      /** Give it only these of the tools it would get. */
      tools?: string[];
      model?: { provider: string; modelId: string };
      thinking?: AgentType["thinking"];
      /** The folder it works in. Left out: the harness's. */
      cwd?: string;
      /** The tools the spawner has, which the agent's are chosen from. */
      offered: readonly ToolRegistration[];
      /** Used when the type asks for a fork. */
      history?: History<unknown>;
    },
    context: Context,
  ): Promise<Said>;
  send(place: Place, args: { name: string; message: string; mode?: "steer" | "follow_up" | "interrupt"; reply_to?: string }, context: Context): Promise<Said>;
  wait(place: Place, args: { names?: string[]; seconds?: number; signal?: AbortSignal }, context: Context): Promise<Said>;
  status(place: Omit<Place, "key">, args: { name?: string }, context: Context): Promise<Said>;
  read(place: Omit<Place, "key">, args: { name: string; offset?: number; limit?: number }, context: Context): Promise<Said>;
  stop(place: Omit<Place, "key">, args: { name: string }, context: Context): Promise<Said>;
}

/**
 * For a host that stands in for the spawner. After this, agents' messages
 * wait in the outbox instead of starting a turn of the spawner's
 * conversation, which a host never runs.
 */
export async function asHost(reach: Reach, spawner: ConversationId, context: Context): Promise<void> {
  await reach.commit(async (tx) => {
    (await tx.doc(Agents, spawner)).host = true;
  }, context);
}

/** What agents have sent that the host has not confirmed yet, oldest first. */
export async function outbox(reach: Reach, spawner: ConversationId, context: Context): Promise<OutboxItem[]> {
  return [...((await reach.snapshot(Agents, spawner, context))?.outbox ?? [])];
}

/** The host confirms that its spawner holds these messages. They leave the outbox. */
export async function confirm(reach: Reach, spawner: ConversationId, ids: string[], context: Context): Promise<void> {
  if (ids.length === 0) return;
  await reach.commit(async (tx) => {
    const state = await tx.doc(Agents, spawner);
    state.outbox = state.outbox.filter((item) => !ids.includes(item.id));
  }, context);
}

/** One agent as `status` and a UI show it. */
export interface AgentStatus {
  name: string;
  type?: string;
  conversationId: ConversationId;
  state: "working" | "asking" | "queued" | "idle" | "paused";
  /** Tool rounds of the current loop. */
  rounds?: number;
  /** Tools it is in right now. */
  tools?: string[];
  /** The end of what it is writing. */
  writing?: string;
  /** Messages waiting at its door. */
  waiting: number;
  /** Open questions to the spawner. */
  questions: Array<{ id: string; question: string }>;
  answers: number;
}

/** What each of a spawner's background agents is doing right now. It asks the agents nothing. */
export async function statusOf(reach: Reach, spawner: ConversationId, context: Context, only?: string[]): Promise<AgentStatus[]> {
  const state = (await reach.snapshot(Agents, spawner, context)) ?? emptyState();
  const carried = new Set(Object.values(state.carriers).filter((each) => !each.dropped).map((each) => each.agent));
  const all: AgentStatus[] = [];
  for (const [name, record] of Object.entries(state.agents)) {
    if (only && !only.includes(name)) continue;
    const live = await reach.snapshot(LiveDoc, record.conversationId, context);
    const questions = openQuestions(state, name).map(([id, question]) => ({ id, question: question.question }));
    const waiting = (await reach.snapshot(InboxDoc, record.conversationId, context))?.items.length ?? 0;
    const base = { name, ...(record.type ? { type: record.type } : {}), conversationId: record.conversationId, waiting, questions, answers: record.reported.length };
    if (live?.run === undefined) {
      all.push({ ...base, state: record.paused ? "paused" : carried.has(name) && !Object.hasOwn(state.working, name) ? "queued" : "idle" });
      continue;
    }
    const tools = (live.tools ?? []).filter((slot) => slot.status !== "done").map((slot) => `${slot.name} (${slot.status})`);
    const writing = textOf(live.generation?.message).replace(/\s+/g, " ").trim();
    all.push({ ...base, state: questions.length > 0 ? "asking" : "working", rounds: live.run.turns, tools, ...(writing ? { writing: writing.slice(-160) } : {}) });
  }
  return all;
}

const statusLine = (agent: AgentStatus): string => {
  const kind = agent.type ? ` (${agent.type})` : "";
  const door = agent.waiting > 0 ? `; ${plural(agent.waiting, "message")} waiting for it` : "";
  if (agent.state === "idle") return `${agent.name}${kind}: idle, ${plural(agent.answers, "answer")} reported`;
  if (agent.state === "paused") return `${agent.name}${kind}: paused when the session ended. Send it a message to carry on.`;
  if (agent.state === "queued") return `${agent.name}${kind}: waiting its turn to work`;
  if (agent.state === "asking") return `${agent.name}${kind}: waiting for your answer to ${agent.questions.map((q) => `${q.id}: "${q.question}"`).join("; ")}${door}`;
  return (
    `${agent.name}${kind}: working, ${plural(agent.rounds ?? 0, "tool round")} so far` +
    (agent.tools && agent.tools.length > 0 ? `; now in ${agent.tools.join(", ")}` : "") +
    (agent.writing ? `; writing: "…${agent.writing}"` : "") +
    door
  );
};

/** What each of a spawner's background agents has spent, as Pi Durable counts it for the agent's conversation. */
export async function usageOf(reach: Reach, spawner: ConversationId, context: Context): Promise<Record<string, UsageState>> {
  const state = (await reach.snapshot(Agents, spawner, context)) ?? emptyState();
  const usage: Record<string, UsageState> = {};
  for (const [name, record] of Object.entries(state.agents)) usage[name] = (await reach.snapshot(UsageDoc, record.conversationId, context)) ?? { models: {}, tools: {} };
  return usage;
}

/**
 * For a host, when the spawner's session ends: wait for the agents that are
 * working to finish their loop and report, up to `minutes`. What is still
 * working then is paused: its work stops and its history stays. A message
 * carries a paused agent on.
 */
export async function drain(reach: Reach, spawner: ConversationId, context: Context, options: { minutes?: number; pollMs?: number } = {}): Promise<{ finished: string[]; paused: string[] }> {
  const until = Date.now() + (options.minutes ?? 5) * 60_000;
  const started = (await statusOf(reach, spawner, context)).filter((agent) => agent.state !== "idle" && agent.state !== "paused").map((agent) => agent.name);
  for (;;) {
    const state = (await reach.snapshot(Agents, spawner, context)) ?? emptyState();
    const busy = (await statusOf(reach, spawner, context)).filter((agent) => agent.state !== "idle" && agent.state !== "paused");
    if (busy.length === 0 && Object.keys(state.carriers).length === 0) return { finished: started, paused: [] };
    if (Date.now() >= until) {
      const paused = busy.map((agent) => agent.name);
      // First give up what still waits in line, so a place that the abort frees is not taken by it.
      await reach.commit(async (tx) => {
        const now = await tx.doc(Agents, spawner);
        for (const name of paused) dropCarriers(now, name);
      }, context);
      for (const agent of busy) await (await reach.conversation(agent.conversationId, context))?.abort(context);
      await reach.commit(async (tx) => {
        const now = await tx.doc(Agents, spawner);
        for (const name of paused) {
          const record = own(now.agents, name);
          if (record) record.paused = true;
          withdrawQuestions(now, name);
        }
      }, context);
      return { finished: started.filter((name) => !paused.includes(name)), paused };
    }
    await pause(options.pollMs ?? 250);
  }
}

/**
 * The extension that gives an agent background agents. Install it once in the
 * registry. All eight tools are in it: six for the spawner and two for a
 * background agent. An agent's conversation is set up without the six, so
 * agents do not start their own. Give the spawner's agent
 * `tools: spawnerTools` so it is not offered the two.
 */
export function backgroundAgents(options: BackgroundAgentOptions = {}): { extension: Extension; spawnerTools: { remove: ToolRegistration[] }; actions: SpawnerActions } {
  const maxWorking = options.maxWorking ?? 8;
  const maxAgents = options.maxAgents ?? 32;
  const maxWait = options.maxWaitSeconds ?? 600;
  const reportChars = options.reportChars ?? 32_000;
  const instructions = options.instructions ?? agentInstructions;
  const types = new Map((options.types ?? []).map((type) => [type.name, type]));
  for (const type of types.values()) if (!NAME.test(type.name)) throw new TypeError(`"${type.name}" cannot be an agent type's name. Use lower-case letters, digits and hyphens, starting with a letter.`);
  const names = new Set<string>(Object.values(TOOLS));
  const denied = notNames(options.denyTools, "denyTools");
  for (const type of types.values()) notNames(type.denyTools, `denyTools of the type "${type.name}"`);
  // The agent's two tools are defined after the spawner's six, which set an agent up with them.
  const agentTools: ToolRegistration[] = [];


  const actions: SpawnerActions = {
    spawn: async ({ reach, spawner, key }, args, context) => {
      const { name, task, type } = args;
      if (!NAME.test(name)) return { text: `"${name}" cannot be an agent's name. Use lower-case letters, digits and hyphens, starting with a letter.`, isError: true };
      if (!task.trim()) return { text: "A background agent needs a task.", isError: true };
      const model = args.model ?? type?.model;
      const thinking = args.thinking ?? type?.thinking;
      // What the agent gets: the spawner's tools without the eight, narrowed by its type and by this call,
      // and then without the denied ones. A deny list wins over every allow list.
      const mine = args.offered.filter((tool) => !names.has(tool.name));
      const allow = [type?.tools, args.tools].filter((list): list is string[] => list !== undefined);
      const deny = new Set([...denied, ...(type?.denyTools ?? [])]);
      const given = mine.filter((tool) => !deny.has(tool.name) && allow.every((list) => list.includes(tool.name)));
      const wanted = [...new Set(allow.flat())];
      const missing = wanted.filter((each) => !deny.has(each) && !mine.some((tool) => tool.name === each));
      // Only what this call asked for by name: a type's own lists are not the model's doing.
      const refused = [...new Set(args.tools ?? [])].filter((each) => deny.has(each));
      const wantsFork = type?.context === "fork" && args.history !== undefined;

      const result = await reach.commit(async (tx) => {
        // Read first: a commit reads its tables before it writes any.
        const found = wantsFork ? await args.history!.find(tx) : undefined;
        const state = await tx.doc(Agents, spawner);
        if (Object.hasOwn(state.agents, name)) return { error: `${name} already exists. Send it the task with ${TOOLS.send}.` };
        if (Object.keys(state.agents).length >= maxAgents) return { error: `There are already ${maxAgents} background agents, which is the most allowed. Send one of them the task, or do it yourself.` };
        // Both tasks belong to the spawner's conversation and are background: its abort and its waits for idle leave them alone.
        const background = { ownership: { kind: "conversation" }, background: true } as const;
        const anchor = await tx.createTask(Anchor, null, background);
        const ownership = { ownership: { kind: "task", taskId: anchor } } as const;
        const forked = found !== undefined;
        const child = forked ? await args.history!.start(tx, found, ownership) : await tx.createConversation(ownership);
        await configure(tx, child.id, {
          tools: [...given, ...agentTools],
          instructions: type ? `${instructions(name)}\n\n${type.instructions}` : instructions(name),
          ...(model ? { model } : {}),
          ...(thinking ? { thinkingLevel: thinking } : {}),
          ...(type?.maxTurns ? { maxTurns: type.maxTurns } : {}),
          ...(args.cwd ? { cwd: args.cwd } : {}),
        });
        const origin = await tx.doc(Origin, child.id);
        origin.spawner = spawner;
        origin.name = name;
        state.agents[name] = { conversationId: child.id, ...(type ? { type: type.name } : {}), reported: [] };
        const input: CarrierInput = { key, name, conversationId: child.id, message: task, whenBusy: "steer", maxWorking, reportChars };
        state.carriers[key] = { task: await tx.createTask(Carrier, input, background), agent: name };
        return { conversationId: child.id, forked };
      }, context);
      if ("error" in result) return { text: result.error!, isError: true };
      return {
        text:
          `Started ${name}. It works in the background. Its answer will arrive as a message.` +
          (type?.context === "fork" && !result.forked ? " It started without a copy of this conversation: there was nothing to copy yet." : "") +
          (missing.length > 0 ? ` Not available to it: ${missing.join(", ")}.` : "") +
          (refused.length > 0 ? ` Background agents may not have: ${refused.join(", ")}.` : ""),
        // A UI can attach to the agent's conversation through the call's details.
        details: { name, conversationId: result.conversationId },
      };
    },

    send: async ({ reach, spawner, key }, args, context) => {
      const { name, message } = args;
      const mode = args.mode ?? "steer";
      if (!message.trim()) return { text: "There is no message to send.", isError: true };
      const before = (await reach.snapshot(Agents, spawner, context)) ?? emptyState();
      const record = own(before.agents, name);
      if (!record) return { text: `There is no background agent named ${name}.`, isError: true };
      const details = { name, conversationId: record.conversationId };
      if (mode === "interrupt") {
        // What still waits in line for the agent is given up with the work it stops: this message takes its place.
        await reach.commit(async (tx) => dropCarriers(await tx.doc(Agents, spawner), name), context);
        await (await reach.conversation(record.conversationId, context))?.abort(context);
      }

      const result = await reach.commit(async (tx) => {
        const state = await tx.doc(Agents, spawner);
        const open = openQuestions(state, name);
        if (mode === "interrupt") withdrawQuestions(state, name);
        else if (args.reply_to !== undefined || open.length > 0) {
          // An agent that waits on a question can take nothing else in, so a plain message to it is the answer.
          const id = args.reply_to ?? open[0]![0];
          const question = own(state.questions, id);
          if (!question || question.agent !== name) return { error: `${name} asked no question with the id ${id}.` };
          if (question.state !== "open") return { error: `${id} is no longer open. Send the message without reply_to.` };
          const delivered = await tx.signal(question.taskId, Answer, "answer", { text: message });
          if (delivered !== "delivered" && delivered !== "duplicate") {
            question.state = "withdrawn";
            return { error: `${name} no longer waits for an answer to ${id}. Send the message without reply_to.` };
          }
          question.state = "answered";
          return { text: `Answered ${id}. ${name} carries on.` };
        }
        const agent = own(state.agents, name)!;
        delete agent.paused;
        const background = { ownership: { kind: "conversation" }, background: true } as const;
        const input: CarrierInput = { key, name, conversationId: agent.conversationId, message, whenBusy: mode === "follow_up" ? "followUp" : "steer", maxWorking, reportChars };
        state.carriers[key] = { task: await tx.createTask(Carrier, input, background), agent: name };
        return { text: mode === "interrupt" ? `Stopped what ${name} was doing and sent it the message.` : `Sent to ${name}.` };
      }, context);
      return "error" in result ? { text: result.error!, isError: true } : { text: result.text, details };
    },

    status: async ({ reach, spawner }, args, context) => {
      const all = await statusOf(reach, spawner, context, args.name === undefined ? undefined : [args.name]);
      if (all.length === 0) return { text: args.name === undefined ? "There are no background agents." : `There is no background agent named ${args.name}.` };
      return { text: all.map(statusLine).join("\n") };
    },

    wait: async ({ reach, spawner }, args, context) => {
      const limit = Math.min(Math.max(args.seconds ?? 120, 1), maxWait);
      const until = Date.now() + limit * 1000;
      // Answers and questions so far. A host may take a message out of its outbox between two looks, and the count still shows it came.
      const count = (state: AgentsState): number => state.asked + Object.values(state.agents).reduce((sum, agent) => sum + agent.reported.length, 0);
      const before = count((await reach.snapshot(Agents, spawner, context)) ?? emptyState());
      for (;;) {
        const state = (await reach.snapshot(Agents, spawner, context)) ?? emptyState();
        // Whatever an agent sends the spawner is held for it until this tool round ends: in its inbox, or in a host's outbox.
        const arrived = state.host ? state.outbox.length > 0 || count(state) > before : ((await reach.snapshot(InboxDoc, spawner, context))?.items.length ?? 0) > 0;
        if (arrived) return { text: "Something is waiting for you. It follows this result." };
        const all = await statusOf(reach, spawner, context, args.names);
        const asking = all.filter((agent) => agent.state === "asking");
        const busy = all.filter((agent) => agent.state === "working" || agent.state === "queued").map((agent) => agent.name);
        // A report between an agent's answer and the spawner.
        const carrying = Object.values(state.carriers).some((each) => (!args.names || args.names.includes(each.agent)) && !all.some((agent) => agent.name === each.agent && agent.state === "asking"));
        if (busy.length === 0 && !carrying) {
          if (asking.length > 0) return { text: `Nobody can go on without you. ${asking.map((agent) => `${agent.name} waits for your answer to ${agent.questions.map((q) => q.id).join(", ")}`).join(". ")}.` };
          return { text: "No background agent is working, and nothing is on its way to you." };
        }
        if (args.signal?.aborted) return { text: `The wait was ended. Still working: ${busy.join(", ") || "none"}.` };
        if (Date.now() >= until) return { text: `Nothing arrived in ${limit} seconds. Still working: ${busy.join(", ") || "none"}.` };
        await pause(100);
      }
    },

    read: async ({ reach, spawner }, args, context) => {
      const record = own(((await reach.snapshot(Agents, spawner, context)) ?? emptyState()).agents, args.name);
      if (!record) return { text: `There is no background agent named ${args.name}.`, isError: true };
      if (record.last === undefined) return { text: `${args.name} has not answered yet.` };
      const last = record.last;
      const answer = textOf((await reach.commit((tx) => tx.entry(AssistantEntry, last), context))?.model?.[0]);
      const from = Math.min(Math.max(Math.floor(args.offset ?? 0), 0), answer.length);
      const to = Math.min(from + Math.min(Math.max(Math.floor(args.limit ?? 16_000), 1), 64_000), answer.length);
      return { text: `[${args.name}, characters ${from} to ${to} of ${answer.length}${to < answer.length ? `. More from offset ${to}.` : ""}]\n${answer.slice(from, to)}` };
    },

    stop: async ({ reach, spawner }, args, context) => {
      const record = own(((await reach.snapshot(Agents, spawner, context)) ?? emptyState()).agents, args.name);
      if (!record) return { text: `There is no background agent named ${args.name}.`, isError: true };
      // An agent that waits its turn has nothing to abort: its message is still in line, and would start it once a place is free. So the message is given up first.
      await reach.commit(async (tx) => dropCarriers(await tx.doc(Agents, spawner), args.name), context);
      await (await reach.conversation(record.conversationId, context))?.abort(context);
      await reach.commit(async (tx) => withdrawQuestions(await tx.doc(Agents, spawner), args.name), context);
      return { text: `Stopped ${args.name}.`, details: { name: args.name, conversationId: record.conversationId } };
    },
  };
  const placeOf = (api: ToolExecutionApi): Place => ({ reach: api, spawner: api.conversationId, key: `${api.taskId}` });
  const said = (result: Said) => ({ ...say(result.text, result.isError === true), ...(result.details ? { details: result.details } : {}) });

  const spawn = defineTool({
    name: TOOLS.spawn,
    description:
      ABOUT.spawn +
      (types.size > 0 ? ` Types: ${[...types.values()].map((type) => `${type.name} (${type.description})`).join("; ")}.` : ""),
    parameters: obj({
      name: str({ description: "A name for the agent: lower-case letters, digits and hyphens." }),
      task: str({ description: "The whole task." }),
      ...(types.size > 0 ? { type: opt(oneOf([...types.keys()] as [string, ...string[]], { description: "A kind of agent. Left out: a general one with your tools." })) } : {}),
      tools: opt(arr(str(), { description: "Give it only these of the tools it would get." })),
      model: opt(str({ description: "provider/model. Left out: the type's model, or yours." })),
    }),
    // A call cut off by a crash is not run again. The model sees that it was cut off and can look with the status tool.
    replay: "unsafe",
    execute: async (args, api, context) => {
      const typeName = (args as { type?: string }).type;
      const type = typeName === undefined ? undefined : types.get(typeName);
      if (typeName !== undefined && !type) return said({ text: `There is no agent type named ${typeName}.`, isError: true });
      let model: { provider: string; modelId: string } | undefined;
      if (args.model !== undefined) {
        const cut = args.model.indexOf("/");
        if (cut < 1 || cut === args.model.length - 1) return said({ text: `Write the model as provider/model, not "${args.model}".`, isError: true });
        model = { provider: args.model.slice(0, cut), modelId: args.model.slice(cut + 1) };
      }
      // The spawner's conversation up to the step that holds this call. The call itself is not part of the copy.
      const history: History<EntryId> = {
        find: (tx) => entryBefore(tx, api.conversationId, api.callId),
        start: (tx, at, ownership) => tx.forkConversation(api.conversationId, at, ownership),
      };
      const offered = (await api.agent(context)).tools;
      return said(await actions.spawn(placeOf(api), { name: args.name, task: args.task, ...(type ? { type } : {}), ...(args.tools ? { tools: args.tools } : {}), ...(model ? { model } : {}), offered, history: history as History<unknown> }, context));
    },
  });

  const send = defineTool({
    name: TOOLS.send,
    description: ABOUT.send,
    parameters: obj({
      name: str(),
      message: str(),
      mode: opt(oneOf(["steer", "follow_up", "interrupt"])),
      reply_to: opt(str({ description: "The id of the question this answers, such as q1." })),
    }),
    replay: "unsafe",
    execute: async (args, api, context) => said(await actions.send(placeOf(api), args, context)),
  });

  const status = defineTool({
    name: TOOLS.status,
    description: ABOUT.status,
    parameters: obj({ name: opt(str({ description: "One agent. Left out: all of them." })) }),
    replay: "safe",
    execute: async (args, api, context) => said(await actions.status(placeOf(api), args, context)),
  });

  const wait = defineTool({
    name: TOOLS.wait,
    description: ABOUT.wait,
    parameters: obj({
      names: opt(arr(str(), { description: "Wait on these agents only. Left out: all of them." })),
      seconds: opt(num({ description: "The longest to pause. Default 120." })),
    }),
    replay: "unsafe",
    execute: async (args, api, context) => said(await actions.wait(placeOf(api), args, context)),
  });

  const read = defineTool({
    name: TOOLS.read,
    description: ABOUT.read,
    parameters: obj({
      name: str(),
      offset: opt(num({ description: "The character to start at. Default 0." })),
      limit: opt(num({ description: "How many characters. Default 16000." })),
    }),
    replay: "safe",
    execute: async (args, api, context) => said(await actions.read(placeOf(api), args, context)),
  });

  const stop = defineTool({
    name: TOOLS.stop,
    description: ABOUT.stop,
    parameters: obj({ name: str() }),
    replay: "unsafe",
    execute: async (args, api, context) => said(await actions.stop(placeOf(api), args, context)),
  });

  const note = defineTool({
    name: TOOLS.note,
    description: "Tell your spawner something while you are still working: a part of the result it should have now, or how far you are. It reaches your spawner at once and you carry on. For a question you need answered, use " + TOOLS.ask + ".",
    parameters: obj({ message: str({ description: "What to tell it, complete in itself." }) }),
    // The request id makes a repeat the same message again, so a rerun after a crash does not send it twice.
    replay: "safe",
    execute: async (args, api, context) => {
      const origin = await api.snapshot(Origin, api.conversationId, context);
      if (!origin?.spawner || !origin.name) return say("Nobody started this conversation, so there is no one to tell.", true);
      const spawner = await api.conversation(origin.spawner, context);
      if (!spawner) return say("The agent that started you is gone.", true);
      const { spawner: spawnerId, name } = origin;
      // A host takes the note from the outbox. A conversation gets it as a message.
      const toHost = await api.commit(async (tx) => {
        const state = await tx.doc(Agents, spawnerId);
        if (state.host) post(state, { id: `note:${api.taskId}`, agent: name, kind: "note", text: args.message });
        return state.host === true;
      }, context);
      if (!toHost) await spawner.submit({ type: "input", content: line(name, "note", args.message), whenBusy: "steer", requestId: `pi-background-agents-note:${api.taskId}` }, context);
      return say("Told.");
    },
  });

  const ask = defineTool({
    name: TOOLS.ask,
    description: "Ask your spawner a question you cannot go on without, and wait for the answer. The answer is this tool's result. Your work stops until it comes, so ask only when you must, and ask everything you need in one question.",
    parameters: obj({ question: str({ description: "The question, complete in itself." }) }),
    // Safe to run again: the question is recorded and sent once, and a run after the answer came returns the answer.
    replay: "safe",
    execute: async (args, api, context) => {
      const answered = await api.readSignal(Answer, "answer", context);
      if (answered?.kind === "value") return say(answered.value.text);
      const origin = await api.snapshot(Origin, api.conversationId, context);
      if (!origin?.spawner || !origin.name) return say("Nobody started this conversation, so there is no one to ask.", true);
      const spawner = await api.conversation(origin.spawner, context);
      if (!spawner) return say("The agent that started you is gone.", true);
      const { spawner: spawnerId, name } = origin;
      const { id, toHost } = await api.commit(async (tx) => {
        const state = await tx.doc(Agents, spawnerId);
        const toHost = state.host === true;
        const mine = Object.entries(state.questions).find(([, question]) => question.taskId === api.taskId);
        if (mine) return { id: mine[0], toHost };
        state.asked += 1;
        const id = `q${state.asked}`;
        state.questions[id] = { agent: name, taskId: api.taskId, question: args.question, state: "open" };
        if (toHost) post(state, { id: `ask:${api.taskId}`, agent: name, kind: `asks ${id}`, text: args.question });
        return { id, toHost };
      }, context);
      if (!toHost) await spawner.submit({ type: "input", content: line(name, `asks ${id}`, args.question), whenBusy: "steer", requestId: `pi-background-agents-ask:${api.taskId}` }, context);
      // Park until the answer is delivered. Nothing runs meanwhile, and a restart changes nothing.
      return { kind: "sleep", signals: [Answer.key("answer")] };
    },
  });

  agentTools.push(note as ToolRegistration, ask as ToolRegistration);
  return {
    // The task definitions come with the extension, so messages on their way go on after a restart once the host installs it again.
    extension: defineExtension({ name: "pi-background-agents", tasks: [Anchor, Carrier], tools: [spawn, send, wait, status, read, stop, note, ask] }),
    // For the spawner's agent (`tools`): every tool but the two that are a background agent's.
    spawnerTools: { remove: [...agentTools] },
    actions,
  };
}

/** The newest entry of a conversation that is older than the step holding the tool call `callId`. */
async function entryBefore(tx: Tx, conversationId: ConversationId, callId: string): Promise<EntryId | undefined> {
  const page = await tx.scanEntries({ conversationId }, 50);
  let passed = false;
  for (const entry of page.items) {
    if (passed) return entry.id;
    if (!AssistantEntry.is(entry)) continue;
    const content = (entry.model?.[0] as { content?: unknown } | undefined)?.content;
    if (Array.isArray(content) && content.some((part: { type?: string; id?: string }) => part?.type === "toolCall" && part.id === callId)) passed = true;
  }
  return undefined;
}

export type { AgentsState as BackgroundAgentsState };

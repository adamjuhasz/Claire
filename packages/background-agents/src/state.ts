/**
 * What is kept about background agents. All of it is Pi Durable state, so a
 * crash or a restart loses none of it.
 */
import { defineDoc, defineSignal, type ConversationId, type EntryId, type TaskId } from "@earendil-works/pi-durable";
import { obj, str } from "@earendil-works/pi-schema";

export const TOOLS = {
  spawn: "background_agent_spawn",
  send: "background_agent_send",
  wait: "background_agent_wait",
  status: "background_agent_status",
  read: "background_agent_read",
  stop: "background_agent_stop",
  note: "background_agent_note",
  ask: "background_agent_ask",
} as const;

/** What the spawner's six tools say of themselves, the same in a harness and in Pi's terminal. */
export const ABOUT = {
  spawn:
    "Start a background agent: another agent that works on a task while you go on. Start several, in one step, for work that can be done at the same time. " +
    "It returns at once. The agent's answer arrives later as a message that starts with [background agent <name> done], so do not poll for it. " +
    "The task is all the agent knows, so make it complete in itself. The agent stays after it answers and keeps what it learned: send it more work by name.",
  send:
    "Send a background agent a message. If it is idle, the message starts new work on what it already knows. If it is working, mode decides when the message lands: " +
    "steer (default) after the step it is in, to redirect it or ask how far it is; follow_up after its current answer; interrupt now, stopping its current work first. " +
    "To answer a question an agent asked, send the answer with reply_to set to the question's id.",
  status: "What each background agent is doing right now: working (and in which tool), waiting for your answer, waiting its turn, idle or paused. It asks the agent nothing and costs it nothing.",
  wait:
    "Pause until something from a background agent is waiting for you: an answer, a note or a question. Use it when you have nothing else to do until then. " +
    "It also returns when nobody is working, or when the time is up. Time running out stops no agent.",
  read: "Read a background agent's latest answer in pages. Use it when a report was cut, with the offset the report names.",
  stop: "End a background agent's current work and drop the messages waiting for it. It reports nothing for that work. It keeps what it knows and can be sent to again.",
} as const;

/** What a message from a background agent can be. */
export type LineKind = "done" | "note" | `asks ${string}` | `failed: ${string}`;

/** How a message from a background agent opens, so a model, a test and a UI can each tell it from a person's. */
export const line = (name: string, kind: LineKind, text = ""): string => `[background agent ${name} ${kind}]${text ? ` ${text}` : ""}`;

/** Reads the opening line back. Undefined for any other message. */
export function readLine(message: string): { name: string; kind: LineKind; text: string } | undefined {
  const found = /^\[background agent ([a-z][a-z0-9-]*) (done|note|asks [a-z0-9]+|failed: [^\]]*)\] ?([\s\S]*)$/.exec(message);
  return found ? { name: found[1]!, kind: found[2] as LineKind, text: found[3]! } : undefined;
}

// Types, not interfaces: a document's state has to fit JSON, and only a type alias is checked against that.
export type AgentRecord = {
  conversationId: ConversationId;
  /** The type it was started as, if any. */
  type?: string;
  /** Answers already reported to the spawner: several messages can end in one answer, reported once. */
  reported: EntryId[];
  /** Its latest answer, for reading in pages. */
  last?: EntryId;
  /** Set when the session ended while it worked. Cleared by the next message. */
  paused?: true;
};

export type Question = {
  agent: string;
  /** The agent's tool call that waits for the answer. */
  taskId: TaskId;
  question: string;
  state: "open" | "answered" | "withdrawn";
};

export type Carrying = {
  task: TaskId;
  agent: string;
  /** Set when the agent was stopped or paused. A message that has not yet got a place to work is then given up, not delivered. */
  dropped?: true;
};

/** One message from an agent that waits for a host to hand it to its spawner. */
export type OutboxItem = { id: string; agent: string; kind: LineKind; text: string };

export type AgentsState = {
  agents: Record<string, AgentRecord>;
  /** Messages on their way to an agent, each with the task that carries it and reports the answer. */
  carriers: Record<string, Carrying>;
  /** Agents that hold a place to work, with how many messages each is working through. */
  working: Record<string, number>;
  questions: Record<string, Question>;
  asked: number;
  /**
   * Set when the spawner is not a conversation that runs, but a host that
   * stands in for one, such as a Pi terminal session. Agents' messages then
   * wait in `outbox` for the host instead of going to the spawner's inbox.
   */
  host?: true;
  outbox: OutboxItem[];
};

export const emptyState = (): AgentsState => ({ agents: {}, carriers: {}, working: {}, questions: {}, asked: 0, outbox: [] });

/** Puts a message in the host's outbox, once. */
export function post(state: AgentsState, item: OutboxItem): void {
  if (!state.outbox.some((each) => each.id === item.id)) state.outbox.push(item);
}

/** On the spawner's conversation: its background agents by name. */
export const Agents = defineDoc<AgentsState>({
  checkpointWhen: () => false,
  kind: "pi-background-agents.agents",
  version: 1,
  scope: "conversation",
  history: "latest",
  // A fork of the spawner's conversation starts without background agents. So does an agent that starts as a fork.
  fork: "initial",
  initial: emptyState,
});

/** On a background agent's conversation: who started it, and under what name. */
export const Origin = defineDoc<{ spawner?: ConversationId; name?: string }>({
  checkpointWhen: () => false,
  kind: "pi-background-agents.origin",
  version: 1,
  scope: "conversation",
  history: "latest",
  fork: "initial",
  initial: () => ({}),
});

/** The spawner's answer to a question, delivered to the tool call that waits for it. */
export const Answer = defineSignal({ name: "pi-background-agents.answer", version: 1, schema: obj({ text: str() }) });

/** The questions of one agent that still wait for an answer, oldest first. */
export const openQuestions = (state: AgentsState, agent: string): Array<[string, Question]> =>
  Object.entries(state.questions).filter(([, question]) => question.agent === agent && question.state === "open");

/** Gives up the messages on their way to an agent that have not yet got a place to work: the agent was stopped, so it must not start on them later. */
export function dropCarriers(state: AgentsState, agent: string): void {
  for (const each of Object.values(state.carriers)) if (each.agent === agent) each.dropped = true;
}

/** Marks an agent's open questions as withdrawn: its work was stopped, so nothing waits for the answer. */
export function withdrawQuestions(state: AgentsState, agent: string): void {
  for (const [, question] of openQuestions(state, agent)) question.state = "withdrawn";
}

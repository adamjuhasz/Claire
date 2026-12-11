/**
 * The two tasks behind a background agent.
 *
 * `Anchor` owns the agent's conversation. `Carrier` takes one message to the
 * agent and brings the answer back to the spawner. Both are background tasks
 * of the spawner's conversation, so the spawner's own turns, its aborts and
 * its waits for idle leave them alone, and the agent outlives the turn that
 * started it.
 */
import { AssistantEntry, defineTask, type ConversationId } from "@earendil-works/pi-durable";
import { Agents, line, post, TOOLS, type LineKind } from "./state.ts";

/**
 * What owns a background agent's conversation: a background task that ends at
 * once. A background task is a boundary. A host can still reach past it with
 * `abort({ background: true })`.
 */
export const Anchor = defineTask<null, { phase: "done" }, null>({
  name: "pi-background-agents.anchor",
  version: 1,
  initial: () => ({ phase: "done" }),
  phases: {
    done: (_anchor, runtime, context) => runtime.commit(() => ({ status: "terminal", outcome: { status: "completed", result: null } }), context),
  },
  abort: (_anchor, runtime, context) => runtime.commit(() => ({ status: "terminal", outcome: { status: "aborted" } }), context),
});

export type CarrierInput = {
  /** Its key among the spawner's carriers. */
  key: string;
  name: string;
  conversationId: ConversationId;
  message: string;
  /** How it reaches an agent that is working: after its tool round, or after its answer. */
  whenBusy: "steer" | "followUp";
  /** How many agents may work at once. */
  maxWorking: number;
  /** The most characters of an answer a report carries. */
  reportChars: number;
};
type CarrierState = { phase: "queue" } | { phase: "deliver" } | { phase: "report"; report?: string };

const textOf = (message: unknown): string => {
  const content = (message as { content?: unknown } | undefined)?.content;
  if (!Array.isArray(content)) return "";
  return content.flatMap((part: { type?: string; text?: string }) => (part?.type === "text" && typeof part.text === "string" ? [part.text] : [])).join("");
};

/** An answer as a report carries it: whole, or cut with a line that says how to read the rest. */
export function capped(answer: string, most: number): string {
  if (answer.length <= most) return answer;
  return `${answer.slice(0, most)}\n[Cut here: ${most} of ${answer.length} characters. Read the rest with ${TOOLS.read}, offset ${most}.]`;
}

/** How long a message waits before it looks again for a free place to work. */
const QUEUE_POLL_MS = 250;

/**
 * Carries one message to a background agent and reports the answer to the
 * spawner. A task is durable: each phase ends in a saved checkpoint, and
 * request ids make a repeated submission the first one again. So after a
 * restart the agent still gets the message once and the spawner the report
 * once.
 */
export const Carrier = defineTask<CarrierInput, CarrierState, null>({
  name: "pi-background-agents.carrier",
  version: 1,
  initial: () => ({ phase: "queue" }),
  phases: {
    // Take a place to work, or wait for one. An agent already at work shares the place it has.
    queue: (carrier, runtime, context) =>
      runtime.commit(async (tx) => {
        const { key, name, maxWorking } = carrier.input;
        const state = await tx.doc(Agents, runtime.conversationId);
        // The agent was stopped while this message waited in line. It is not delivered, and there is nothing to report.
        if (Object.hasOwn(state.carriers, key) && state.carriers[key]!.dropped) {
          delete state.carriers[key];
          return { status: "terminal", outcome: { status: "aborted" } } as const;
        }
        const held = Object.hasOwn(state.working, name) ? state.working[name]! : 0;
        if (held === 0 && Object.keys(state.working).length >= maxWorking) return { status: "sleeping", until: runtime.now() + QUEUE_POLL_MS, checkpoint: { phase: "queue" } } as const;
        state.working[name] = held + 1;
        return { status: "running", checkpoint: { phase: "deliver" } } as const;
      }, context),
    deliver: async (carrier, runtime, context) => {
      const { name, conversationId, message, whenBusy, reportChars } = carrier.input;
      const agent = (await runtime.conversation(conversationId, context))!;
      const submission = await agent.submit({ type: "input", content: message, whenBusy, requestId: `pi-background-agents:${carrier.id}` }, context);
      const settled = await submission.wait(context);
      // One commit gives up the place, decides the report and marks the answer as reported, so a restart does not decide again.
      await runtime.commit(async (tx) => {
        const state = await tx.doc(Agents, runtime.conversationId);
        release(state.working, name);
        const go = (report?: string) => ({ status: "running", checkpoint: { phase: "report", report } }) as const;
        // A host takes its messages from the outbox. A conversation gets them in the next phase.
        const next = (kind?: LineKind, text = "") => {
          if (kind === undefined) return go();
          if (!state.host) return go(line(name, kind, text));
          post(state, { id: `report:${carrier.id}`, agent: name, kind, text });
          return go();
        };
        // Aborted: stopped, or withdrawn while it was queued. There is nothing to report.
        if (settled.status === "unanswered") return settled.reason === "aborted" ? next() : next(`failed: ${settled.reason}`);
        if (settled.type !== "input") return next();
        const record = Object.hasOwn(state.agents, name) ? state.agents[name] : undefined;
        if (!record || record.reported.includes(settled.answer)) return next();
        record.reported.push(settled.answer);
        record.last = settled.answer;
        const answer = (await tx.entry(AssistantEntry, settled.answer))?.model?.[0];
        return next("done", capped(textOf(answer), reportChars));
      }, context);
    },
    report: async (carrier, runtime, context) => {
      const report = carrier.state.checkpoint.report;
      if (report !== undefined) {
        const spawner = (await runtime.conversation(runtime.conversationId, context))!;
        // A steer: a spawner at work sees the report after its current tool round, and an idle one starts a turn on it.
        await spawner.submit({ type: "input", content: report, whenBusy: "steer", requestId: `pi-background-agents-report:${carrier.id}` }, context);
      }
      await runtime.commit(async (tx) => {
        delete (await tx.doc(Agents, runtime.conversationId)).carriers[carrier.input.key];
        return { status: "terminal", outcome: { status: "completed", result: null } } as const;
      }, context);
    },
  },
  abort: (carrier, runtime, context) =>
    runtime.commit(async (tx) => {
      const state = await tx.doc(Agents, runtime.conversationId);
      if (carrier.state.checkpoint.phase === "deliver") release(state.working, carrier.input.name);
      delete state.carriers[carrier.input.key];
      return { status: "terminal", outcome: { status: "aborted" } } as const;
    }, context),
});

function release(working: Record<string, number>, name: string): void {
  const held = Object.hasOwn(working, name) ? working[name]! : 0;
  if (held <= 1) delete working[name];
  else working[name] = held - 1;
}

export { textOf };

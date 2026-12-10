/**
 * One person's workflows as a thing the world can hand mail and messages to.
 *
 * A harness that plays an episode, or a service that receives real mail, does
 * not need to know the engine. It needs to deliver what arrived for a person,
 * let the engine do what is due, and see what the engine asks that person.
 */
import type { WorkflowEngine } from "@claire/workflow";
import { mailEvent, userMessageEvent } from "./events.ts";

type Mail = Parameters<typeof mailEvent>[1];

export interface PersonPort {
  mail(message: Mail): Promise<void>;
  userMessage(message: { id?: string; text: string; at?: string }): Promise<void>;
  /** Run timers and retries that are due, then wait until nothing is in flight. */
  settle(): Promise<void>;
  /** Open questions for the person (not the ones for an operator). */
  questions(): Array<{ id: string; question: string; kind: string }>;
  answer(id: string, answer: string): Promise<void>;
  nextWakeAt(): Date | undefined;
  /** True when the person has at least one workflow and none of them is still running. */
  done(): boolean;
}

export function personPort(engine: WorkflowEngine, subject: string): PersonPort {
  const mine = () => new Set(engine.runs({ subject }).map((run) => run.id));
  return {
    async mail(message) {
      await engine.ingest(mailEvent(subject, message));
    },
    async userMessage(message) {
      await engine.ingest(userMessageEvent(subject, message));
    },
    async settle() {
      await engine.tick();
      await engine.idle();
    },
    questions() {
      const runs = mine();
      return engine
        .humanRequests({ status: "open" })
        .filter((request) => runs.has(request.runId) && (request.data as { audience?: string } | undefined)?.audience === "person")
        .map((request) => ({ id: request.id, question: request.question, kind: request.kind }));
    },
    async answer(id, answer) {
      await engine.answer(id, answer, "person");
    },
    nextWakeAt: () => engine.nextWakeAt(),
    done() {
      const runs = engine.runs({ subject });
      return runs.length > 0 && runs.every((run) => run.status !== "running");
    },
  };
}

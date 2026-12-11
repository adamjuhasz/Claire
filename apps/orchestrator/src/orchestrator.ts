/**
 * The engine with the EDD workflows and the four things they need done:
 * browser tasks, messages to the person, triage, and a model's turn in a
 * loop step.
 */
import { EDD_WORKFLOWS, type EddActivities, type Notice } from "@claire/edd-process";
import { WorkflowEngine, type ActivityHandlers, type Clock, type EngineEvent } from "@claire/workflow";
import { agentTurnActivity, type AgentTurnOptions } from "./agent.ts";
import { triageActivity, type TriageOptions } from "./triage.ts";
import { browserTaskActivity, type WorkerOptions } from "./worker.ts";

export interface SentNotice extends Notice {
  subject: string;
  runId: string;
  at: string;
}

export interface OrchestratorOptions {
  /** Path of the SQLite file that holds every run, or `:memory:`. */
  store: string;
  /** The clock the workflows go by. Defaults to the real one. */
  clock?: Clock;
  worker: WorkerOptions;
  triage: TriageOptions;
  /** The model that takes the turns of a loop step. Default: the triage model. It decides what happens next in a case, so it should be a strong one. */
  agent?: AgentTurnOptions;
  /** Delivers a message to the person. It may throw; the engine then tries again. */
  notify: (notice: SentNotice) => void | Promise<void>;
  onEvent?: (event: EngineEvent) => void;
}

export function createOrchestrator(options: OrchestratorOptions): WorkflowEngine {
  const activities: ActivityHandlers<EddActivities> = {
    "browser.task": browserTaskActivity(options.worker),
    "user.notify": async (notice, actx) => {
      await options.notify({ ...notice, subject: actx.subject, runId: actx.runId, at: (await actx.now()).toISOString() });
      return { delivered: true };
    },
    triage: triageActivity(options.triage),
    "agent.turn": agentTurnActivity(options.agent ?? { model: options.triage.model, models: options.triage.models }),
  };
  return new WorkflowEngine({ store: options.store, clock: options.clock, workflows: EDD_WORKFLOWS, activities, onEvent: options.onEvent });
}

/** One line for a log, for the engine events worth reading as they happen. */
export function describeEvent(event: EngineEvent): string | undefined {
  switch (event.type) {
    case "run.started":
      return `run ${event.runId} started`;
    case "run.completed":
      return `run ${event.runId} completed`;
    case "run.failed":
      return `run ${event.runId} failed: ${event.error}`;
    case "activity.started":
      return `  ${event.name}${event.attempt > 1 ? ` (try ${event.attempt})` : ""}`;
    case "activity.failed":
      return `  ${event.name} failed: ${event.error}`;
    case "activity.retry":
      return `  ${event.name} will be tried again at ${event.at}: ${event.error}`;
    case "human.requested":
      return `  question (${event.request.kind}): ${event.request.question}`;
    case "human.answered":
      return `  answer: ${String(event.request.answer ?? "(none in time)")}`;
    case "log":
      return `  ${event.message}`;
    case "step":
      return event.turn ? undefined : `  step: ${event.name}`;
    default:
      return undefined;
  }
}

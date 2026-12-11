/**
 * The engine with the EDD workflows and the things they need done: browser
 * tasks, messages to the person, triage, a model's turn in a loop step, and
 * the knowledge store.
 *
 * The knowledge store is fed here, at the edge: what the engine ingests (the
 * intake file, messages, answers, mail) is kept as a record as it comes in,
 * and what a browser session captured from the site is kept when it ends.
 */
import { capturing, eddKnowledge, EDD_WORKFLOWS, engineSeedOptions, knowledgeActivities, reconcileRecords, recordIngested, type EddActivities, type Notice, type ProcessSeed } from "@claire/edd-process";
import type { Knowledge } from "@claire/knowledge";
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
  /** What is known about each person. Default: a store in a file next to `store`, or in memory when `store` is. */
  knowledge?: Knowledge;
  /**
   * For a test or an eval: what to begin from. Its number makes the engine's
   * event ids repeat, its engine state goes into the (empty) store, and its
   * records and facts go into the knowledge store. Call `recover()` on an
   * engine that was given a state, as after a restart.
   */
  seed?: ProcessSeed;
  /** Delivers a message to the person. It may throw; the engine then tries again. */
  notify: (notice: SentNotice) => void | Promise<void>;
  onEvent?: (event: EngineEvent) => void;
}

export function createOrchestrator(options: OrchestratorOptions): WorkflowEngine {
  const knowledge = options.knowledge ?? eddKnowledge({ store: options.store === ":memory:" ? ":memory:" : `${options.store.replace(/\.sqlite$/, "")}.knowledge.sqlite` });
  if (options.seed?.knowledge) knowledge.seed(options.seed.knowledge);
  const activities: ActivityHandlers<EddActivities> = {
    ...knowledgeActivities(knowledge),
    "browser.task": capturing(knowledge, browserTaskActivity(options.worker)),
    "user.notify": async (notice, actx) => {
      await options.notify({ ...notice, subject: actx.subject, runId: actx.runId, at: (await actx.now()).toISOString() });
      return { delivered: true };
    },
    triage: triageActivity(options.triage),
    "agent.turn": agentTurnActivity(options.agent ?? { model: options.triage.model, models: options.triage.models }),
  };
  const keep = recordIngested(knowledge, (runId) => engine.run(runId)?.subject);
  const engine: WorkflowEngine = new WorkflowEngine({
    store: options.store,
    clock: options.clock,
    ...engineSeedOptions(options.seed),
    workflows: EDD_WORKFLOWS,
    activities,
    onEvent: (event) => {
      keep(event);
      options.onEvent?.(event);
    },
  });
  // The engine holds every event and answer it took in. A record the knowledge store missed when one came is written now.
  reconcileRecords(knowledge, engine);
  return engine;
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

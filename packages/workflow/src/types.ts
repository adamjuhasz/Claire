/**
 * The public types of the workflow engine.
 *
 * A workflow is a TypeScript function. It asks the engine to do things through
 * its context (`ctx`): run an activity, sleep, wait for a signal, ask a person.
 * Every such request and its result is written to the run's history. When the
 * run is picked up again (a result came in, a timer fired, the process was
 * restarted) the function runs again from the top and the engine answers its
 * requests from the history, so it arrives where it left off.
 *
 * That only works when the function is deterministic: given the same history
 * it must make the same requests in the same order. So workflow code must not
 * read the clock, draw random numbers, or do I/O of its own. It uses
 * `ctx.now()` and `ctx.id()`, and puts everything else in an activity.
 */

/** An activity: the place for anything with side effects. Input and result must survive JSON. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type ActivityMap = Record<string, (input: any) => any>;

export interface ActivityOptions {
  /** How often a failed attempt is tried again. Default 2 (three attempts in all). */
  retries?: number;
  /** Wait before the first retry, in milliseconds. It doubles with every further retry. Default one minute. */
  backoffMs?: number;
  /** Give up on one attempt after this much real time. No limit by default. */
  timeoutMs?: number;
}

export interface WaitOptions {
  /** Stop waiting at this time. */
  until?: Date | string;
  /** Stop waiting after this long. */
  forMs?: number;
}

export type WaitResult<S extends string = string> = { kind: "signal"; name: S; payload: unknown; at: string } | { kind: "timeout" };

/** A question for a person. The run (or the activity that asked) stays paused until someone answers. */
export interface HumanAsk {
  /** What sort of question this is, for whoever routes it: `sign_in_code`, `missing_fact`, `decision`. */
  kind: string;
  question: string;
  /** Anything that helps the person answer, or helps a screen show the question. */
  data?: unknown;
}

export interface WorkflowContext<A extends ActivityMap = ActivityMap> {
  readonly runId: string;
  /** Which time through this is: 1, and one more each time the run is restarted. A retry of a failed run keeps its number. Stable across replays. */
  readonly execution: number;
  /** What the run is about (a person, a case). Events with this subject reach the run. */
  readonly subject: string;
  /** The workflow's clock: the time of the last thing that happened to the run. Stable across replays. */
  now(): Date;
  /** An id that is the same on every replay. */
  id(): string;
  activity<K extends keyof A & string>(name: K, input: Parameters<A[K]>[0], options?: ActivityOptions): Promise<Awaited<ReturnType<A[K]>>>;
  sleep(ms: number): Promise<void>;
  sleepUntil(at: Date | string): Promise<void>;
  /**
   * The next of the named signals, or a timeout. A signal that arrived while
   * the workflow was busy with something else was kept, and is handed out here
   * in the order it came.
   */
  waitFor<S extends string>(signals: readonly S[], options?: WaitOptions): Promise<WaitResult<S>>;
  /** Pause until a person answers. With `until` or `forMs`, gives `undefined` when nobody answered in time. */
  askHuman<T = string>(request: HumanAsk, options?: WaitOptions): Promise<T | undefined>;
  /** A line for the run's record. Written once, not again on replay. */
  log(message: string, data?: unknown): void;
  /**
   * Say which step of the process the run is in. It is written to the history
   * once and kept on the run, so anyone who reads the run sees where it is.
   * `turn` counts the turns of a step that loops; a step that runs straight
   * through leaves it out.
   */
  step(name: string, turn?: number): void;
}

/** Something that happened outside: mail arrived, the user wrote, a form was sent in. */
export interface IngestEvent {
  /** Names this event. An event whose id was seen before is dropped, so a source may send it twice. */
  id?: string;
  type: string;
  /** Who or what it is about. It is matched against the subject of runs. */
  subject: string;
  payload?: unknown;
  /** When it happened, ISO 8601. Default: when it was ingested. */
  at?: string;
}

export interface StoredEvent {
  seq: number;
  id: string;
  type: string;
  subject: string;
  payload: unknown;
  at: string;
  receivedAt: string;
}

export interface StartTrigger<I> {
  /** The event type that starts a run. */
  event: string;
  when?: (event: StoredEvent) => boolean;
  input: (event: StoredEvent) => I;
  /** The run's id. Default `<workflow>:<subject>`, so one run per subject. */
  runId?: (event: StoredEvent) => string;
  /** A run with that id is under way. Default `ignore`. */
  ifRunning?: "ignore" | "restart";
  /** A run with that id has ended. Default `restart`: begin again with the new input. */
  ifEnded?: "restart" | "ignore";
}

export interface SignalRoute {
  signal: string;
  when?: (event: StoredEvent) => boolean;
}

export interface WorkflowDefinition<I = unknown, O = unknown, A extends ActivityMap = ActivityMap> {
  name: string;
  /** Stored with each run, to tell which code a history was written by. */
  version?: number;
  /** Events that start a run of this workflow. */
  startOn?: StartTrigger<I>[];
  /**
   * Events that reach a run that is under way, as signals: event type to
   * signal name. Only runs with the event's subject get it.
   */
  signals?: Record<string, string | SignalRoute>;
  /** Event types that pick a failed run up again from where it failed. */
  retryOn?: string[];
  run(ctx: WorkflowContext<A>, input: I): Promise<O>;
}

export function defineWorkflow<I, O, A extends ActivityMap = ActivityMap>(definition: WorkflowDefinition<I, O, A>): WorkflowDefinition<I, O, A> {
  return definition;
}

export type RunStatus = "running" | "completed" | "failed" | "cancelled";

/** What a paused run is waiting for. */
export type Waiting =
  | { on: "activity"; cmd: number; name: string }
  | { on: "timer"; cmd: number; until: string }
  | { on: "signal"; cmd: number; signals: string[]; until?: string }
  | { on: "human"; cmd: number; requestId: string; kind: string; question: string; until?: string };

/** The step a run is in: the last one its workflow named with `ctx.step`. */
export interface RunStep {
  name: string;
  /** When the run came into this step. */
  enteredAt: string;
  /** Turns taken in it so far. 0 for a step that does not loop. */
  turn: number;
}

export interface RunInfo {
  id: string;
  workflow: string;
  version: number;
  subject: string;
  status: RunStatus;
  /** Counts restarts: 1 for the first time through. */
  execution: number;
  input: unknown;
  result?: unknown;
  error?: string;
  waiting: Waiting[];
  /** Where in its process the run is, when the workflow says. */
  step?: RunStep;
  createdAt: string;
  updatedAt: string;
}

export type HistoryType =
  | "started"
  | "activity_scheduled"
  | "activity_completed"
  | "activity_failed"
  | "timer_started"
  | "timer_fired"
  | "wait_started"
  | "wait_timed_out"
  | "signal"
  | "human_requested"
  | "human_answered"
  | "human_timed_out"
  | "log"
  | "step"
  | "completed"
  | "failed"
  | "cancelled";

export interface HistoryEvent {
  seq: number;
  type: HistoryType;
  /** The request this belongs to, counted from 1 in the order the workflow made them. */
  cmd?: number;
  data: Record<string, unknown>;
  at: string;
}

export interface HumanRequest {
  id: string;
  runId: string;
  kind: string;
  question: string;
  data?: unknown;
  status: "open" | "answered" | "expired" | "cancelled";
  answer?: unknown;
  answeredBy?: string;
  createdAt: string;
  answeredAt?: string;
}

/** What an activity gets besides its input. */
export interface ActivityContext {
  runId: string;
  subject: string;
  workflow: string;
  activity: string;
  /** Names this call of the activity within its run. The same for every attempt, and after a restart of the process, so it can key work that must not be done twice. */
  callId: string;
  /** 1 for the first try. */
  attempt: number;
  now(): Promise<Date>;
  /** Ingested events, oldest first. For an activity that needs what came in while it ran, such as a sign-in code. */
  events(filter: { type?: string; subject?: string; after?: string }): StoredEvent[];
  /** Pause this activity until a person answers. Gives `undefined` when `timeoutMs` passes first. */
  askHuman<T = string>(request: HumanAsk, options?: { timeoutMs?: number }): Promise<T | undefined>;
  log(message: string, data?: unknown): void;
}

export type ActivityHandlers<A extends ActivityMap = ActivityMap> = {
  [K in keyof A]: (input: Parameters<A[K]>[0], ctx: ActivityContext) => ReturnType<A[K]> | Promise<Awaited<ReturnType<A[K]>>>;
};

/** An activity failed for good: every attempt was used up, or it said not to try again. */
export class ActivityError extends Error {
  constructor(
    readonly activity: string,
    message: string,
    readonly attempts: number,
  ) {
    super(message);
    this.name = "ActivityError";
  }
}

/** Throw this from an activity to fail it without further attempts. */
export class NonRetryableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "NonRetryableError";
  }
}

/** The workflow code asked for something else than its history says it asked for. */
export class NonDeterminismError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "NonDeterminismError";
  }
}

/** What the engine reports as it works. For logs and for tests. */
export type EngineEvent =
  | { type: "event.ingested"; event: StoredEvent; duplicate: boolean }
  | { type: "run.started"; runId: string; workflow: string; subject: string; execution: number }
  | { type: "run.completed"; runId: string; result: unknown }
  | { type: "run.failed"; runId: string; error: string }
  | { type: "run.cancelled"; runId: string }
  | { type: "activity.started"; runId: string; cmd: number; name: string; attempt: number }
  | { type: "activity.completed"; runId: string; cmd: number; name: string }
  | { type: "activity.retry"; runId: string; cmd: number; name: string; attempt: number; error: string; at: string }
  | { type: "activity.failed"; runId: string; cmd: number; name: string; error: string }
  | { type: "timer.fired"; runId: string; cmd: number }
  | { type: "signal.delivered"; runId: string; name: string }
  | { type: "human.requested"; request: HumanRequest }
  | { type: "human.answered"; request: HumanRequest }
  | { type: "log"; runId: string; message: string; data?: unknown }
  | { type: "step"; runId: string; name: string; turn: number };

export interface Clock {
  now(): Date | Promise<Date>;
}

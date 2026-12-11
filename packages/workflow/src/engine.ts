/**
 * The engine: starts runs, moves them forward, and keeps their state.
 *
 * It is driven from outside by four things:
 *
 * - `ingest(event)`: something happened. It may start a run, restart one, or
 *   reach a run that is under way as a signal.
 * - `tick()`: look at the clock. Timers that are due fire, and activities
 *   waiting for another try are started.
 * - `answer(requestId, value)`: a person answered a question.
 * - an activity finishing, which the engine notices itself.
 *
 * After any of these the affected run is stepped: its workflow function is
 * replayed against its history and whatever it asks for next is carried out.
 *
 * The clock is passed in. In production it is the real one and `runLoop` calls
 * `tick` every second. In a simulation, the harness moves a simulated clock to
 * `nextWakeAt()` and calls `tick` itself, so weeks pass in moments.
 */
import { randomUUID } from "node:crypto";
import { replay, waitingOn, type Command } from "./replay.ts";
import type { EngineSeed } from "./seed.ts";
import { Store, type ActivityRow } from "./store.ts";
import {
  NonRetryableError,
  type ActivityContext,
  type ActivityHandlers,
  type ActivityMap,
  type Clock,
  type EngineEvent,
  type HistoryEvent,
  type HumanAsk,
  type HumanRequest,
  type IngestEvent,
  type RunInfo,
  type RunStatus,
  type SignalRoute,
  type StoredEvent,
  type WorkflowDefinition,
} from "./types.ts";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyDefinition = WorkflowDefinition<any, any, any>;

export interface EngineOptions {
  /** Path of the SQLite file, or `:memory:`. */
  store: string;
  clock?: Clock;
  workflows?: AnyDefinition[];
  /** Activity handlers by name. Typed loosely here; `ActivityHandlers<A>` checks a set of them against a workflow's activity map. */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  activities?: Record<string, (input: any, ctx: ActivityContext) => unknown>;
  onEvent?: (event: EngineEvent) => void;
  /**
   * A state to begin from, as another engine's `snapshot()` gave it. The store
   * must be empty. Call `recover()` afterwards, as after a restart.
   */
  seed?: EngineSeed;
  /** Makes the id of an event that came without one. Default: a random UUID. `seededIds(n)` makes them repeat. */
  ids?: () => string;
}

export interface IngestResult {
  event: StoredEvent | undefined;
  /** True when an event with this id was ingested before; nothing was done. */
  duplicate: boolean;
  started: string[];
  restarted: string[];
  signalled: string[];
  retried: string[];
}

const DEFAULT_RETRIES = 2;
const DEFAULT_BACKOFF_MS = 60_000;

function describe(error: unknown): string {
  if (error instanceof Error) return error.name && error.name !== "Error" ? `${error.name}: ${error.message}` : error.message;
  return String(error);
}

/** What follows a change once it is safely in the store: telling listeners, waking runs. */
type After = Array<() => void>;

/** A value as it will be after a trip through the store. */
const plain = <T>(value: T): T => (value === undefined ? value : (JSON.parse(JSON.stringify(value)) as T));

export class WorkflowEngine {
  private readonly store: Store;
  private readonly clock: Clock;
  private readonly workflows = new Map<string, AnyDefinition>();
  private readonly handlers = new Map<string, (input: unknown, ctx: ActivityContext) => unknown>();
  private readonly onEvent?: (event: EngineEvent) => void;
  private readonly makeId: () => string;
  /** Ids made so far, counting those the engine this one was seeded from had made. */
  private idsMade = 0;

  /** Runs that have something new in their history. */
  private readonly dirty = new Set<string>();
  private pumping: Promise<void> | undefined;
  /** Activities running now, by `run:execution:cmd`. */
  private readonly inFlight = new Set<string>();
  /** Of those, how many are paused on a question for a person. */
  private parked = 0;
  private readonly humanWaiters = new Map<string, (answer: unknown) => void>();
  private watchers: Array<() => void> = [];
  /** The event being taken in, and those waiting behind it. */
  private ingesting: Promise<void> = Promise.resolve();
  private loop: NodeJS.Timeout | undefined;
  private closed = false;

  constructor(options: EngineOptions) {
    this.store = new Store(options.store);
    this.clock = options.clock ?? { now: () => new Date() };
    this.onEvent = options.onEvent;
    this.makeId = options.ids ?? randomUUID;
    if (options.seed) {
      if (options.seed.format !== 1) throw new Error(`This engine reads seeds of format 1, not ${String(options.seed.format)}.`);
      this.store.load(options.seed.tables);
      // Go on in the source of ids from where the seed's engine stopped, so a seeded source does not give an id the store holds.
      for (let made = 0; made < (options.seed.idsMade ?? 0); made++) this.newId();
    }
    for (const workflow of options.workflows ?? []) this.register(workflow);
    for (const [name, handler] of Object.entries(options.activities ?? {})) if (handler) this.registerActivity(name, handler as (input: unknown, ctx: ActivityContext) => unknown);
  }

  register(definition: AnyDefinition): void {
    this.workflows.set(definition.name, definition);
  }

  registerActivity<A extends ActivityMap, K extends keyof A & string>(name: K, handler: ActivityHandlers<A>[K]): void;
  registerActivity(name: string, handler: (input: unknown, ctx: ActivityContext) => unknown): void;
  registerActivity(name: string, handler: (input: never, ctx: ActivityContext) => unknown): void {
    this.handlers.set(name, handler as (input: unknown, ctx: ActivityContext) => unknown);
  }

  private async now(): Promise<Date> {
    return this.clock.now();
  }

  private emit(event: EngineEvent): void {
    try {
      this.onEvent?.(event);
    } catch {
      // a listener must not break the engine
    }
  }

  /* ------------------------------------------------------------------ */
  /* Starting, restarting, ending                                        */
  /* ------------------------------------------------------------------ */

  /** Start a run. With an id that already names a run under way, nothing happens and that run is returned. */
  async start<I>(workflow: string, options: { subject: string; input: I; runId?: string }): Promise<RunInfo> {
    if (!this.workflows.has(workflow)) throw new Error(`no workflow named "${workflow}" is registered`);
    const at = (await this.now()).toISOString();
    const after: After = [];
    const id = this.store.transaction(() => this.startIn(workflow, options, at, after));
    for (const act of after) act();
    return this.store.getRun(id)!;
  }

  /*
   * `startIn`, `restartIn` and `retryIn` hold the writes of `start`, `restart`
   * and `retry`, for a transaction the caller has open. They take the time as
   * given and wait for nothing, so several of them, and the event that caused
   * them, can go into the store as one change. What must follow once the
   * change is in (telling listeners, waking the run) they add to `after`.
   */

  private startIn(workflow: string, options: { subject: string; input: unknown; runId?: string }, at: string, after: After): string {
    const definition = this.workflows.get(workflow);
    if (!definition) throw new Error(`no workflow named "${workflow}" is registered`);
    const id = options.runId ?? `${workflow}:${options.subject}`;
    const existing = this.store.getRun(id);
    if (existing?.status === "running") return id;
    if (existing) {
      this.restartIn(id, { input: options.input }, at, after);
      return id;
    }
    const input = plain(options.input);
    this.store.insertRun({ id, workflow, version: definition.version ?? 1, subject: options.subject, input, at });
    this.store.append(id, 1, { type: "started", data: { input }, at });
    after.push(() => {
      this.emit({ type: "run.started", runId: id, workflow, subject: options.subject, execution: 1 });
      this.enqueue(id);
    });
    return id;
  }

  /** Begin a run again from the top, with a fresh history. The old history is kept under its execution number. */
  async restart(runId: string, options: { input?: unknown } = {}): Promise<RunInfo> {
    if (!this.store.getRun(runId)) throw new Error(`no run "${runId}"`);
    const at = (await this.now()).toISOString();
    const after: After = [];
    this.store.transaction(() => this.restartIn(runId, options, at, after));
    for (const act of after) act();
    return this.store.getRun(runId)!;
  }

  private restartIn(runId: string, options: { input?: unknown }, at: string, after: After): void {
    const run = this.store.getRun(runId);
    if (!run) throw new Error(`no run "${runId}"`);
    const definition = this.workflows.get(run.workflow);
    const execution = run.execution + 1;
    const input = plain("input" in options && options.input !== undefined ? options.input : run.input);
    this.endOpenWork(runId, "cancelled", at);
    this.store.updateRun(runId, { status: "running", execution, input, version: definition?.version ?? run.version, result: undefined, error: null, waiting: [], step: null, at });
    this.store.append(runId, execution, { type: "started", data: { input }, at });
    after.push(() => {
      this.emit({ type: "run.started", runId, workflow: run.workflow, subject: run.subject, execution });
      this.enqueue(runId);
    });
  }

  /**
   * Pick a failed run up from where it failed. The failure is taken out of the
   * history; if an activity that ran out of attempts caused it, that activity
   * is run again.
   */
  async retry(runId: string): Promise<RunInfo> {
    const run = this.store.getRun(runId);
    if (!run) throw new Error(`no run "${runId}"`);
    if (run.status !== "failed") return run;
    const at = (await this.now()).toISOString();
    const after: After = [];
    this.store.transaction(() => this.retryIn(runId, at, after));
    for (const act of after) act();
    return this.store.getRun(runId)!;
  }

  private retryIn(runId: string, at: string, after: After): void {
    const run = this.store.getRun(runId);
    if (!run || run.status !== "failed") return;
    const history = this.store.history(runId, run.execution);
    const real = history.filter((event) => event.type !== "log" && event.type !== "step");
    const last = real.at(-1);
    const cause = real.at(-2);
    if (last?.type === "failed") this.store.truncateHistory(runId, run.execution, last.seq);
    if (last?.type === "failed" && cause?.type === "activity_failed" && cause.cmd !== undefined) {
      const scheduled = history.find((event) => event.type === "activity_scheduled" && event.cmd === cause.cmd);
      if (scheduled) {
        this.store.truncateHistory(runId, run.execution, cause.seq);
        this.store.putActivity({ runId, execution: run.execution, cmd: cause.cmd, name: String(scheduled.data.name), input: scheduled.data.input, options: (scheduled.data.options ?? {}) as ActivityRow["options"], attempt: 0 });
      }
    }
    this.store.updateRun(runId, { status: "running", error: null, at });
    after.push(() => {
      this.emit({ type: "run.started", runId, workflow: run.workflow, subject: run.subject, execution: run.execution });
      this.launchReady(Date.parse(at));
      this.enqueue(runId);
    });
  }

  async cancel(runId: string): Promise<void> {
    const run = this.store.getRun(runId);
    if (!run || run.status !== "running") return;
    const at = (await this.now()).toISOString();
    this.store.transaction(() => {
      this.store.append(runId, run.execution, { type: "cancelled", at });
      this.endOpenWork(runId, "cancelled", at);
      this.store.updateRun(runId, { status: "cancelled", waiting: [], at });
    });
    this.emit({ type: "run.cancelled", runId });
    this.wake();
  }

  /** Drop a run's timers, activities and open questions. Call inside a transaction. */
  private endOpenWork(runId: string, questions: "expired" | "cancelled", at: string): void {
    this.store.deleteTimers(runId);
    this.store.deleteActivities(runId);
    for (const request of this.store.listHuman({ runId, status: "open" })) this.humanWaiters.get(request.id)?.(undefined);
    this.store.closeOpenHuman(runId, questions, at);
  }

  /* ------------------------------------------------------------------ */
  /* What comes in from outside                                          */
  /* ------------------------------------------------------------------ */

  /**
   * Take in an outside event: store it, and start, restart, wake or retry the
   * runs it concerns.
   *
   * Events are taken in one at a time, in the order they were handed in, so an
   * event that starts a run is done before the next one looks for runs to
   * wake. And the event goes into the store together with everything it sets
   * off, as one change. A process that stops part-way leaves no trace of the
   * event, and the sender's second try is taken as the first. Were the event
   * stored before its effects, that second try would be dropped as a duplicate
   * and the effects would never come.
   */
  ingest(input: IngestEvent): Promise<IngestResult> {
    const turn = this.ingesting.then(() => this.ingestOne(input));
    this.ingesting = turn.then(
      () => undefined,
      () => undefined,
    );
    return turn;
  }

  private async ingestOne(input: IngestEvent): Promise<IngestResult> {
    const receivedAt = (await this.now()).toISOString();
    const after: After = [];
    const result = this.store.transaction((): IngestResult => {
      const stored = this.store.insertEvent({ id: input.id ?? this.newId(), type: input.type, subject: input.subject, payload: plain(input.payload ?? null), at: input.at ?? receivedAt, receivedAt });
      const result: IngestResult = { event: stored, duplicate: !stored, started: [], restarted: [], signalled: [], retried: [] };
      if (!stored) return result;

      // Runs under way hear of it first, so an event that starts a run is not also handed to that run.
      for (const run of this.store.listRuns({ subject: stored.subject, status: "running" })) {
        const route: string | SignalRoute | undefined = this.workflows.get(run.workflow)?.signals?.[stored.type];
        if (!route) continue;
        const signal: SignalRoute = typeof route === "string" ? { signal: route } : route;
        if (signal.when && !signal.when(stored)) continue;
        this.store.append(run.id, run.execution, { type: "signal", data: { name: signal.signal, payload: { eventId: stored.id, type: stored.type, at: stored.at, payload: stored.payload } }, at: receivedAt });
        after.push(() => {
          this.emit({ type: "signal.delivered", runId: run.id, name: signal.signal });
          this.enqueue(run.id);
        });
        result.signalled.push(run.id);
      }

      for (const run of this.store.listRuns({ subject: stored.subject, status: "failed" })) {
        if (!this.workflows.get(run.workflow)?.retryOn?.includes(stored.type)) continue;
        this.retryIn(run.id, receivedAt, after);
        result.retried.push(run.id);
      }

      for (const definition of this.workflows.values()) {
        for (const trigger of definition.startOn ?? []) {
          if (trigger.event !== stored.type || (trigger.when && !trigger.when(stored))) continue;
          const runId = trigger.runId?.(stored) ?? `${definition.name}:${stored.subject}`;
          const existing = this.store.getRun(runId);
          if (!existing) {
            this.startIn(definition.name, { subject: stored.subject, input: trigger.input(stored), runId }, receivedAt, after);
            result.started.push(runId);
          } else if (existing.status === "running" ? trigger.ifRunning === "restart" : (trigger.ifEnded ?? "restart") === "restart") {
            this.restartIn(runId, { input: trigger.input(stored) }, receivedAt, after);
            result.restarted.push(runId);
          }
        }
      }
      return result;
    });

    if (result.event) {
      this.emit({ type: "event.ingested", event: result.event, duplicate: false });
      for (const act of after) act();
    } else {
      const earlier = this.store.events({ type: input.type, subject: input.subject }).find((event) => event.id === input.id);
      if (earlier) this.emit({ type: "event.ingested", event: earlier, duplicate: true });
    }
    return result;
  }

  /** Send a signal straight to one run. */
  async signal(runId: string, name: string, payload?: unknown): Promise<void> {
    const run = this.store.getRun(runId);
    if (!run || run.status !== "running") throw new Error(`run "${runId}" is not under way`);
    this.appendSignal(run, name, plain(payload ?? null), (await this.now()).toISOString());
  }

  private appendSignal(run: RunInfo, name: string, payload: unknown, at: string): void {
    this.store.append(run.id, run.execution, { type: "signal", data: { name, payload }, at });
    this.emit({ type: "signal.delivered", runId: run.id, name });
    this.enqueue(run.id);
  }

  /** A person's answer to an open question. */
  async answer(requestId: string, answer: unknown, by?: string): Promise<void> {
    const request = this.store.getHuman(requestId);
    if (!request) throw new Error(`no question "${requestId}"`);
    if (request.status !== "open") throw new Error(`question "${requestId}" is ${request.status}, not open`);
    const at = (await this.now()).toISOString();
    const value = plain(answer ?? null);
    this.store.transaction(() => {
      this.store.closeHuman(requestId, { status: "answered", answer: value, by, at });
      if (request.cmd !== undefined) {
        const run = this.store.getRun(request.runId);
        if (run?.status === "running" && run.execution === request.execution) {
          this.store.append(run.id, run.execution, { type: "human_answered", cmd: request.cmd, data: { answer: value, by }, at });
          this.store.deleteTimer(run.id, run.execution, request.cmd);
        }
      }
    });
    this.emit({ type: "human.answered", request: this.publicHuman(this.store.getHuman(requestId)!) });
    if (request.cmd !== undefined) this.enqueue(request.runId);
    else this.humanWaiters.get(requestId)?.(value);
  }

  /* ------------------------------------------------------------------ */
  /* The clock                                                           */
  /* ------------------------------------------------------------------ */

  /** Fire the timers that are due and start the activities whose next try is due. */
  async tick(): Promise<void> {
    const nowDate = await this.now();
    const now = nowDate.getTime();
    const at = nowDate.toISOString();
    for (const timer of this.store.dueTimers(now)) {
      const run = this.store.getRun(timer.runId);
      this.store.transaction(() => {
        this.store.deleteTimer(timer.runId, timer.execution, timer.cmd);
        if (!run || run.status !== "running" || run.execution !== timer.execution) return;
        const type = timer.kind === "timer" ? "timer_fired" : timer.kind === "wait" ? "wait_timed_out" : "human_timed_out";
        this.store.append(run.id, run.execution, { type, cmd: timer.cmd, at });
        if (timer.kind === "human") this.store.closeHuman(`${run.id}:${run.execution}:${timer.cmd}`, { status: "expired", at });
      });
      this.emit({ type: "timer.fired", runId: timer.runId, cmd: timer.cmd });
      this.enqueue(timer.runId);
    }
    this.launchReady(now);
  }

  /** The earliest time at which `tick` will have something to do. */
  nextWakeAt(): Date | undefined {
    const times = [this.store.nextTimerAt(), this.store.nextRetryAt()].filter((value): value is number => value !== undefined);
    return times.length ? new Date(Math.min(...times)) : undefined;
  }

  /** Call `tick` on a real-time interval. For a clock that runs by itself. */
  runLoop(everyMs = 1000): void {
    if (this.loop) return;
    this.loop = setInterval(() => void this.tick().catch(() => undefined), everyMs);
    this.loop.unref?.();
  }

  stopLoop(): void {
    if (this.loop) clearInterval(this.loop);
    this.loop = undefined;
  }

  /**
   * After opening a store that an earlier process left behind: step every run
   * under way and start the activities that were running when it stopped. An
   * activity may so run twice; activities must be safe to repeat.
   */
  async recover(): Promise<void> {
    for (const run of this.store.listRuns({ status: "running" })) this.enqueue(run.id);
    await this.tick();
  }

  /**
   * Resolves once nothing more will happen without the clock moving or
   * something coming in: no run is being stepped and no activity is running,
   * other than activities paused on a question for a person.
   */
  async idle(): Promise<void> {
    for (;;) {
      if (this.pumping) await this.pumping;
      else if (this.dirty.size === 0 && this.inFlight.size === this.parked) return;
      else await new Promise<void>((resolve) => this.watchers.push(resolve));
    }
  }

  private wake(): void {
    const waiting = this.watchers;
    this.watchers = [];
    for (const resolve of waiting) resolve();
  }

  /* ------------------------------------------------------------------ */
  /* Reading                                                             */
  /* ------------------------------------------------------------------ */

  run(runId: string): RunInfo | undefined {
    return this.store.getRun(runId);
  }

  runs(filter: { subject?: string; status?: RunStatus; workflow?: string } = {}): RunInfo[] {
    return this.store.listRuns(filter);
  }

  history(runId: string, execution?: number): HistoryEvent[] {
    const run = this.store.getRun(runId);
    return run ? this.store.history(runId, execution ?? run.execution) : [];
  }

  events(filter: { type?: string; subject?: string; after?: string } = {}): StoredEvent[] {
    return this.store.events(filter);
  }

  humanRequests(filter: { status?: HumanRequest["status"]; runId?: string } = {}): HumanRequest[] {
    return this.store.listHuman(filter).map((row) => this.publicHuman(row));
  }

  private publicHuman(row: HumanRequest & { execution?: number; cmd?: number }): HumanRequest {
    const { execution: _execution, cmd: _cmd, ...request } = row;
    return request;
  }

  /**
   * The engine's whole state as plain data: a new engine given it as `seed`
   * begins where this one stands. Take it when the engine is at rest
   * (`await idle()`): an activity that is running now is not in it as done,
   * and the seeded engine runs it again.
   */
  async snapshot(): Promise<EngineSeed> {
    return { format: 1, takenAt: (await this.now()).toISOString(), idsMade: this.idsMade, tables: this.store.dump() };
  }

  private newId(): string {
    this.idsMade += 1;
    return this.makeId();
  }

  async close(): Promise<void> {
    this.stopLoop();
    this.closed = true;
    for (const resolve of this.humanWaiters.values()) resolve(undefined);
    this.dirty.clear();
    if (this.pumping) await this.pumping.catch(() => undefined);
    this.store.close();
  }

  /* ------------------------------------------------------------------ */
  /* Stepping runs                                                       */
  /* ------------------------------------------------------------------ */

  private enqueue(runId: string): void {
    if (this.closed) return;
    this.dirty.add(runId);
    if (this.pumping) return;
    this.pumping = this.pump().finally(() => {
      this.pumping = undefined;
      if (this.dirty.size > 0 && !this.closed) this.enqueue(this.dirty.values().next().value as string);
      else this.wake();
    });
  }

  private async pump(): Promise<void> {
    while (this.dirty.size > 0 && !this.closed) {
      const runId = this.dirty.values().next().value as string;
      this.dirty.delete(runId);
      try {
        await this.step(runId);
      } catch (error) {
        // A step that cannot be taken (a broken store, an unknown workflow) fails the run where it can.
        await this.failRun(runId, describe(error)).catch(() => undefined);
      }
    }
  }

  private async failRun(runId: string, error: string): Promise<void> {
    const run = this.store.getRun(runId);
    if (!run || run.status !== "running") return;
    const at = (await this.now()).toISOString();
    this.store.transaction(() => {
      this.store.append(runId, run.execution, { type: "failed", data: { error }, at });
      this.endOpenWork(runId, "expired", at);
      this.store.updateRun(runId, { status: "failed", error, waiting: [], at });
    });
    this.emit({ type: "run.failed", runId, error });
  }

  private async step(runId: string): Promise<void> {
    const run = this.store.getRun(runId);
    if (!run || run.status !== "running") return;
    const definition = this.workflows.get(run.workflow);
    if (!definition) throw new Error(`no workflow named "${run.workflow}" is registered`);
    const history = this.store.history(runId, run.execution);
    const seen = history.at(-1)?.seq ?? 0;
    const result = await replay(definition, { id: run.id, subject: run.subject, execution: run.execution, input: run.input }, history);
    if (this.closed) return;
    const now = await this.now();
    const at = now.toISOString();

    // Something else may have come in while the function ran. It is handled by the next step; a run that restarted meanwhile is left alone.
    const current = this.store.getRun(runId);
    if (!current || current.status !== "running" || current.execution !== run.execution) return;
    const grew = (this.store.history(runId, run.execution).at(-1)?.seq ?? 0) > seen;

    const asked: HumanRequest[] = [];
    this.store.transaction(() => {
      for (const line of result.logs) this.store.append(runId, run.execution, { type: "log", data: { message: line.message, data: plain(line.data) }, at });
      let step = current.step;
      for (const mark of result.steps) {
        this.store.append(runId, run.execution, { type: "step", data: { name: mark.name, turn: mark.turn }, at });
        step = { name: mark.name, enteredAt: step?.name === mark.name ? step.enteredAt : at, turn: mark.turn };
      }
      if (result.steps.length) this.store.updateRun(runId, { step, at });
      for (const command of result.newCommands) this.record(run, command, at);
      if (result.outcome && !grew) {
        if (result.outcome.status === "completed") {
          const value = plain(result.outcome.result);
          this.store.append(runId, run.execution, { type: "completed", data: { result: value ?? null }, at });
          this.endOpenWork(runId, "expired", at);
          this.store.updateRun(runId, { status: "completed", result: value ?? null, waiting: [], at });
        } else {
          this.store.append(runId, run.execution, { type: "failed", data: { error: result.outcome.error }, at });
          this.endOpenWork(runId, "expired", at);
          this.store.updateRun(runId, { status: "failed", error: result.outcome.error, waiting: [], at });
        }
        return;
      }
      // Timers follow what is still open: a wait that a signal ended needs its timeout no more.
      const open = new Map(result.pending.map((command) => [command.cmd, command]));
      for (const timer of this.store.timersOf(runId, run.execution)) if (!open.has(timer.cmd)) this.store.deleteTimer(runId, run.execution, timer.cmd);
      for (const command of result.newCommands) {
        if (!open.has(command.cmd)) continue;
        if (command.type === "timer") this.store.putTimer({ runId, execution: run.execution, cmd: command.cmd, kind: "timer", fireAt: command.fireAt });
        else if (command.type !== "activity" && command.until !== undefined) this.store.putTimer({ runId, execution: run.execution, cmd: command.cmd, kind: command.type, fireAt: command.until });
        if (command.type === "human") {
          this.store.putHuman({ id: command.requestId, runId, execution: run.execution, cmd: command.cmd, kind: command.request.kind, question: command.request.question, data: plain(command.request.data), at });
          const row = this.store.getHuman(command.requestId);
          if (row) asked.push(this.publicHuman(row));
        }
      }
      this.store.updateRun(runId, { waiting: waitingOn(result.pending), at });
    });

    for (const line of result.logs) this.emit({ type: "log", runId, message: line.message, data: line.data });
    for (const mark of result.steps) this.emit({ type: "step", runId, name: mark.name, turn: mark.turn });
    for (const request of asked) this.emit({ type: "human.requested", request });
    if (grew) {
      this.dirty.add(runId);
    } else if (result.outcome?.status === "completed") {
      this.emit({ type: "run.completed", runId, result: result.outcome.result });
    } else if (result.outcome) {
      this.emit({ type: "run.failed", runId, error: result.outcome.error });
    }
    this.launchReady(now.getTime());
  }

  /** Write a new request into the history, and queue its work. */
  private record(run: RunInfo, command: Command, at: string): void {
    switch (command.type) {
      case "activity":
        this.store.append(run.id, run.execution, { type: "activity_scheduled", cmd: command.cmd, data: { name: command.name, input: plain(command.input), options: command.options }, at });
        this.store.putActivity({ runId: run.id, execution: run.execution, cmd: command.cmd, name: command.name, input: plain(command.input), options: command.options, attempt: 0 });
        break;
      case "timer":
        this.store.append(run.id, run.execution, { type: "timer_started", cmd: command.cmd, data: { fireAt: new Date(command.fireAt).toISOString() }, at });
        break;
      case "wait":
        this.store.append(run.id, run.execution, { type: "wait_started", cmd: command.cmd, data: { signals: command.signals, until: command.until === undefined ? undefined : new Date(command.until).toISOString() }, at });
        break;
      case "human":
        this.store.append(run.id, run.execution, { type: "human_requested", cmd: command.cmd, data: { requestId: command.requestId, request: plain(command.request), until: command.until === undefined ? undefined : new Date(command.until).toISOString() }, at });
        break;
    }
  }

  /* ------------------------------------------------------------------ */
  /* Activities                                                          */
  /* ------------------------------------------------------------------ */

  private launchReady(now: number): void {
    if (this.closed) return;
    for (const row of this.store.readyActivities(now)) this.launch(row);
  }

  private launch(row: ActivityRow): void {
    const key = `${row.runId}:${row.execution}:${row.cmd}`;
    if (this.inFlight.has(key)) return;
    const run = this.store.getRun(row.runId);
    if (!run || run.status !== "running" || run.execution !== row.execution) {
      this.store.deleteActivity(row.runId, row.execution, row.cmd);
      return;
    }
    this.inFlight.add(key);
    const attempt = row.attempt + 1;
    this.emit({ type: "activity.started", runId: row.runId, cmd: row.cmd, name: row.name, attempt });

    let asks = 0;
    const ctx: ActivityContext = {
      runId: run.id,
      subject: run.subject,
      workflow: run.workflow,
      activity: row.name,
      callId: `${row.execution}.${row.cmd}`,
      attempt,
      now: () => this.now(),
      events: (filter) => this.store.events(filter),
      log: (message, data) => this.emit({ type: "log", runId: run.id, message, data }),
      askHuman: <T>(request: HumanAsk, options?: { timeoutMs?: number }) => this.askFromActivity<T>(run, `${key}:${attempt}:${++asks}`, request, options?.timeoutMs),
    };

    void (async () => {
      let timer: NodeJS.Timeout | undefined;
      try {
        const handler = this.handlers.get(row.name);
        if (!handler) throw new NonRetryableError(`no activity named "${row.name}" is registered`);
        const work = Promise.resolve().then(() => handler(row.input, ctx));
        const result = row.options.timeoutMs
          ? await Promise.race([
              work,
              new Promise<never>((_, reject) => {
                timer = setTimeout(() => reject(new Error(`the activity took longer than ${row.options.timeoutMs} ms`)), row.options.timeoutMs);
              }),
            ])
          : await work;
        await this.finish(row, { ok: true, result });
      } catch (error) {
        await this.finish(row, { ok: false, error }).catch(() => undefined);
      } finally {
        if (timer) clearTimeout(timer);
        this.inFlight.delete(key);
        this.wake();
      }
    })();
  }

  private async finish(row: ActivityRow, end: { ok: true; result: unknown } | { ok: false; error: unknown }): Promise<void> {
    if (this.closed) return;
    const run = this.store.getRun(row.runId);
    const live = run?.status === "running" && run.execution === row.execution && this.store.getActivity(row.runId, row.execution, row.cmd) !== undefined;
    if (!live) return; // the run ended or started over while the activity ran
    const nowDate = await this.now();
    const at = nowDate.toISOString();
    const attempt = row.attempt + 1;
    if (end.ok) {
      const result = plain(end.result);
      this.store.transaction(() => {
        this.store.append(row.runId, row.execution, { type: "activity_completed", cmd: row.cmd, data: { name: row.name, result: result ?? null }, at });
        this.store.deleteActivity(row.runId, row.execution, row.cmd);
      });
      this.emit({ type: "activity.completed", runId: row.runId, cmd: row.cmd, name: row.name });
      this.enqueue(row.runId);
      return;
    }
    const error = describe(end.error);
    const attempts = (row.options.retries ?? DEFAULT_RETRIES) + 1;
    if (!(end.error instanceof NonRetryableError) && attempt < attempts) {
      const nextAt = nowDate.getTime() + (row.options.backoffMs ?? DEFAULT_BACKOFF_MS) * 2 ** (attempt - 1);
      this.store.putActivity({ ...row, attempt, nextAt });
      this.emit({ type: "activity.retry", runId: row.runId, cmd: row.cmd, name: row.name, attempt, error, at: new Date(nextAt).toISOString() });
      return;
    }
    this.store.transaction(() => {
      this.store.append(row.runId, row.execution, { type: "activity_failed", cmd: row.cmd, data: { name: row.name, error, attempts: attempt }, at });
      this.store.deleteActivity(row.runId, row.execution, row.cmd);
    });
    this.emit({ type: "activity.failed", runId: row.runId, cmd: row.cmd, name: row.name, error });
    this.enqueue(row.runId);
  }

  private async askFromActivity<T>(run: RunInfo, id: string, request: HumanAsk, timeoutMs: number | undefined): Promise<T | undefined> {
    const at = (await this.now()).toISOString();
    this.store.putHuman({ id, runId: run.id, execution: run.execution, kind: request.kind, question: request.question, data: plain(request.data), at });
    const stored = this.store.getHuman(id)!;
    // The same question from the same attempt was settled before: the process stopped after the answer came
    // and before the activity ended, and the activity now runs again. Hand back what was settled then.
    // Waiting again would never end, since a settled question takes no second answer.
    if (stored.status !== "open") return stored.status === "answered" ? (stored.answer as T) : undefined;
    this.emit({ type: "human.requested", request: this.publicHuman(stored) });
    this.parked += 1;
    this.wake();
    let timer: NodeJS.Timeout | undefined;
    try {
      return await new Promise<T | undefined>((resolve) => {
        this.humanWaiters.set(id, resolve as (answer: unknown) => void);
        if (timeoutMs !== undefined) timer = setTimeout(() => resolve(undefined), timeoutMs);
      });
    } finally {
      if (timer) clearTimeout(timer);
      this.humanWaiters.delete(id);
      this.parked -= 1;
      if (!this.closed && this.store.getHuman(id)?.status === "open") this.store.closeHuman(id, { status: "expired", at: (await this.now()).toISOString() });
    }
  }
}

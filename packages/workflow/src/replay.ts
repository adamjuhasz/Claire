/**
 * Runs a workflow function against its history.
 *
 * The function is started from the top. Each request it makes through `ctx`
 * gets the next number. A request the history already holds is checked against
 * it; a request the history does not hold is new, and is handed back to the
 * engine to carry out. The results in the history are then fed to the function
 * one at a time, in the order they happened, with the function left to run
 * between each. So two things the function waits for at once resolve in the
 * order they really came in, on every replay.
 *
 * Nothing here touches the store or the clock. It takes a history and gives
 * back what the function wants next.
 */
import {
  ActivityError,
  NonDeterminismError,
  type ActivityMap,
  type ActivityOptions,
  type HistoryEvent,
  type HumanAsk,
  type WaitOptions,
  type WaitResult,
  type Waiting,
  type WorkflowContext,
  type WorkflowDefinition,
} from "./types.ts";

export type Command =
  | { cmd: number; type: "activity"; name: string; input: unknown; options: ActivityOptions }
  | { cmd: number; type: "timer"; fireAt: number }
  | { cmd: number; type: "wait"; signals: string[]; until?: number }
  | { cmd: number; type: "human"; requestId: string; request: HumanAsk; until?: number };

export interface ReplayResult {
  /** Requests the function made that the history does not hold yet. */
  newCommands: Command[];
  /** Requests still open when the function could go no further. */
  pending: Command[];
  logs: Array<{ message: string; data?: unknown }>;
  /** Step marks the function made that the history does not hold yet. */
  steps: Array<{ name: string; turn: number }>;
  outcome?: { status: "completed"; result: unknown } | { status: "failed"; error: string };
}

interface Open {
  command: Command;
  resolve: (value: unknown) => void;
  reject: (error: Error) => void;
}

const SCHEDULED_BY: Record<Command["type"], HistoryEvent["type"]> = { activity: "activity_scheduled", timer: "timer_started", wait: "wait_started", human: "human_requested" };

/** Let every promise callback that can run, run. Workflow code only awaits `ctx`, so after this it is finished or stuck on an open request. */
const settle = (): Promise<void> => new Promise((resolve) => setImmediate(resolve));

const toMs = (at: Date | string): number => (at instanceof Date ? at.getTime() : new Date(at).getTime());

function describe(error: unknown): string {
  if (error instanceof Error) return error.name && error.name !== "Error" ? `${error.name}: ${error.message}` : error.message;
  return String(error);
}

export async function replay<I, O, A extends ActivityMap>(
  definition: WorkflowDefinition<I, O, A>,
  run: { id: string; subject: string; execution: number; input: I },
  history: HistoryEvent[],
): Promise<ReplayResult> {
  const scheduled = new Map<number, HistoryEvent>();
  let highest = 0;
  for (const event of history) {
    if (event.cmd === undefined) continue;
    if (Object.values(SCHEDULED_BY).includes(event.type)) {
      scheduled.set(event.cmd, event);
      highest = Math.max(highest, event.cmd);
    }
  }

  let counter = 0;
  let ids = 0;
  let time = history[0]?.at ?? new Date(0).toISOString();
  /** Log lines already in the history. The function writes them again on replay; only later ones are new. */
  const logged = history.filter((event) => event.type === "log").length;
  let logCalls = 0;
  /** Step marks work the same way. */
  const stepped = history.filter((event) => event.type === "step").length;
  let stepCalls = 0;
  const steps: ReplayResult["steps"] = [];
  let broken: NonDeterminismError | undefined;
  const open = new Map<number, Open>();
  const buffer: Array<{ name: string; payload: unknown; at: string }> = [];
  const newCommands: Command[] = [];
  const logs: ReplayResult["logs"] = [];

  const diverged = (message: string): NonDeterminismError => {
    broken ??= new NonDeterminismError(`${message} The workflow code no longer matches the history of run ${run.id}.`);
    return broken;
  };

  function issue<T>(build: (cmd: number) => Command, same: (known: HistoryEvent) => boolean): Promise<T> {
    const cmd = ++counter;
    const command = build(cmd);
    const known = scheduled.get(cmd);
    if (known) {
      if (known.type !== SCHEDULED_BY[command.type] || !same(known)) throw diverged(`Request ${cmd} is now ${command.type}${command.type === "activity" ? ` "${command.name}"` : ""}, but the history has ${known.type}${known.data.name ? ` "${String(known.data.name)}"` : ""}.`);
    } else {
      newCommands.push(command);
    }
    const promise = new Promise<T>((resolve, reject) => open.set(cmd, { command, resolve: resolve as (value: unknown) => void, reject }));
    // A request the workflow does not await must not take the process down when it fails.
    promise.catch(() => undefined);
    return promise;
  }

  function close(cmd: number, how: "resolve" | "reject", value: unknown): boolean {
    const entry = open.get(cmd);
    if (!entry) return false;
    open.delete(cmd);
    if (how === "resolve") entry.resolve(value);
    else entry.reject(value as Error);
    return true;
  }

  /** Hand a buffered signal to the oldest wait that listens for it. */
  function matchWaits(): void {
    for (const entry of [...open.values()].sort((a, b) => a.command.cmd - b.command.cmd)) {
      if (entry.command.type !== "wait") continue;
      const signals = entry.command.signals;
      const at = buffer.findIndex((signal) => signals.includes(signal.name));
      if (at < 0) continue;
      const [signal] = buffer.splice(at, 1);
      close(entry.command.cmd, "resolve", { kind: "signal", name: signal!.name, payload: signal!.payload, at: signal!.at } satisfies WaitResult);
    }
  }

  const deadline = (options: WaitOptions | undefined): number | undefined => {
    if (options?.until !== undefined) return toMs(options.until);
    if (options?.forMs !== undefined) return new Date(time).getTime() + options.forMs;
    return undefined;
  };

  const ctx: WorkflowContext<A> = {
    runId: run.id,
    execution: run.execution,
    subject: run.subject,
    now: () => new Date(time),
    id: () => `${run.id}:${run.execution}:${++ids}`,
    activity: (name, input, options) =>
      issue(
        (cmd) => ({ cmd, type: "activity", name, input: input as unknown, options: options ?? {} }),
        (known) => known.data.name === name,
      ),
    sleep: (ms) =>
      issue(
        (cmd) => ({ cmd, type: "timer", fireAt: new Date(time).getTime() + Math.max(0, ms) }),
        () => true,
      ),
    sleepUntil: (at) =>
      issue(
        (cmd) => ({ cmd, type: "timer", fireAt: toMs(at) }),
        () => true,
      ),
    waitFor: (signals, options) => {
      const names = [...signals] as string[];
      const promise = issue<WaitResult<(typeof signals)[number]>>(
        (cmd) => ({ cmd, type: "wait", signals: names, until: deadline(options) }),
        (known) => JSON.stringify(known.data.signals) === JSON.stringify(names),
      );
      matchWaits();
      return promise;
    },
    askHuman: (request, options) =>
      issue(
        (cmd) => ({ cmd, type: "human", requestId: `${run.id}:${run.execution}:${cmd}`, request, until: deadline(options) }),
        (known) => (known.data.request as HumanAsk | undefined)?.kind === request.kind,
      ),
    log: (message, data) => {
      if (++logCalls > logged) logs.push({ message, data });
    },
    step: (name, turn = 0) => {
      if (++stepCalls > stepped) steps.push({ name, turn });
    },
  };

  let outcome: ReplayResult["outcome"];
  void (async () => definition.run(ctx, run.input))().then(
    (result) => {
      outcome = { status: "completed", result };
    },
    (error) => {
      outcome = { status: "failed", error: describe(error) };
    },
  );
  await settle();

  const rest = history.slice(1);
  for (let i = 0; i < rest.length; i++) {
    const event = rest[i]!;
    time = event.at;
    switch (event.type) {
      case "activity_completed":
        if (!close(event.cmd!, "resolve", event.data.result)) diverged(`The history has a result for request ${event.cmd}, which the workflow did not make.`);
        break;
      case "activity_failed":
        if (!close(event.cmd!, "reject", new ActivityError(String(event.data.name ?? ""), String(event.data.error ?? "the activity failed"), Number(event.data.attempts ?? 1))))
          diverged(`The history has a failure for request ${event.cmd}, which the workflow did not make.`);
        break;
      case "timer_fired":
        if (!close(event.cmd!, "resolve", undefined)) diverged(`The history has a timer for request ${event.cmd}, which the workflow did not make.`);
        break;
      case "wait_timed_out":
        // A signal may have got there first; then the timeout means nothing.
        close(event.cmd!, "resolve", { kind: "timeout" } satisfies WaitResult);
        break;
      case "signal":
        buffer.push({ name: String(event.data.name), payload: event.data.payload, at: event.at });
        matchWaits();
        break;
      case "human_answered":
        if (!close(event.cmd!, "resolve", event.data.answer)) diverged(`The history has an answer for request ${event.cmd}, which the workflow did not make.`);
        break;
      case "human_timed_out":
        close(event.cmd!, "resolve", undefined);
        break;
      default:
        continue; // nothing the function is waiting on
    }
    await settle();
    if (broken) break;
  }

  if (!broken && counter < highest) diverged(`The history has ${highest} requests, but the workflow made only ${counter}.`);
  if (broken) return { newCommands: [], pending: [], logs, steps, outcome: { status: "failed", error: describe(broken) } };
  return { newCommands, pending: [...open.values()].map((entry) => entry.command).sort((a, b) => a.cmd - b.cmd), logs, steps, outcome };
}

/** What a run is waiting for, in the form kept on the run for people to read. */
export function waitingOn(pending: Command[]): Waiting[] {
  const iso = (ms: number | undefined): string | undefined => (ms === undefined ? undefined : new Date(ms).toISOString());
  return pending.map((command): Waiting => {
    switch (command.type) {
      case "activity":
        return { on: "activity", cmd: command.cmd, name: command.name };
      case "timer":
        return { on: "timer", cmd: command.cmd, until: iso(command.fireAt)! };
      case "wait":
        return { on: "signal", cmd: command.cmd, signals: command.signals, until: iso(command.until) };
      case "human":
        return { on: "human", cmd: command.cmd, requestId: command.requestId, kind: command.request.kind, question: command.request.question, until: iso(command.until) };
    }
  });
}

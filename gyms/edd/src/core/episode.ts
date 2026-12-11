import { pacificDate, type CalDate } from "@claire/edd-rules";
import type { FaultConfig, GymEvent, GymEventKind } from "@claire/gym-protocol";
import type { EddState, Job, ScheduledJob } from "../domain/types.ts";
import { SimClock } from "./clock.ts";
import { Rng } from "./rng.ts";

export const DEFAULT_FAULTS: FaultConfig = {
  sessionTimeoutMinutes: 30,
  sessionWarningMinutes: 5,
  submitSystemErrors: 0,
  pageSystemErrors: 0,
  maintenance: false,
  latencyMs: 0,
  mfa: true,
  uploadErrors: 0,
  addressSuggestion: true,
  strictNavigation: false,
  enforceHours: true,
};

/** The myEDD sign-in page, where a visitor to the site begins. */
export const DEFAULT_START_PATH = "/myedd/s/login";

/** A browser session on the simulated sites. One per cookie. */
export interface WebSession {
  id: string;
  /** myEDD account, once the password step passed. */
  accountId?: string;
  /** True once the login verification code was accepted. */
  verified: boolean;
  /** Counts password logins on this cookie; unsaved applications die with their login. */
  loginSeq: number;
  /** Simulated ms of the last request. */
  lastSeen: number;
  createdAt: number;
  /** Shown once on the next page render, then cleared. */
  flash?: { kind: "success" | "error" | "info"; title?: string; text: string };
  /** Free-form per-session scratch (multi-page flows that are not drafts). */
  data: Record<string, unknown>;
  /** Why the previous session ended, for the login page banner. */
  endedReason?: "timeout" | "logout";
}

export type JobHandler = (episode: EpisodeRuntime, job: Job) => void;

/**
 * Everything that belongs to one episode: the back-end records, the clock, the
 * random stream, the event log, browser sessions, and the queue of
 * back-office work.
 */
export class EpisodeRuntime {
  readonly createdAt = new Date();
  readonly events: GymEvent[] = [];
  readonly sessions = new Map<string, WebSession>();
  readonly rng: Rng;
  faults: FaultConfig;
  private seq = 0;
  private running = false;

  constructor(
    readonly id: string,
    readonly seed: number,
    readonly clock: SimClock,
    public state: EddState,
    faults: Partial<FaultConfig>,
    private readonly jobHandler: JobHandler,
    /** Simulated time the episode began at. */
    readonly startedAt: Date = clock.now(),
    /** Site path a browser is sent to when it enters the episode. */
    readonly startPath: string = DEFAULT_START_PATH,
    /** Where the seed's number stream stands, for an episode that goes on from another's state. */
    random?: number,
  ) {
    this.rng = new Rng(seed, random);
    this.faults = { ...DEFAULT_FAULTS, ...faults };
  }

  now(): Date {
    return this.clock.now();
  }

  nowMs(): number {
    return this.clock.nowMs();
  }

  nowIso(): string {
    return this.clock.now().toISOString();
  }

  /** Today's date in California, which is what the site's date rules use. */
  today(): CalDate {
    return pacificDate(this.clock.now());
  }

  log(kind: GymEventKind, data: Record<string, unknown> = {}): GymEvent {
    const event: GymEvent = {
      seq: ++this.seq,
      at: new Date().toISOString(),
      simAt: this.nowIso(),
      kind,
      data,
    };
    this.events.push(event);
    return event;
  }

  nextId(prefix: string): string {
    const n = (this.state.counters[prefix] ?? 0) + 1;
    this.state.counters[prefix] = n;
    return `${prefix}_${n}`;
  }

  /** Queue back-office work for a simulated time in the future. */
  schedule(afterMs: number, job: Job): ScheduledJob {
    const scheduled: ScheduledJob = { id: this.nextId("job"), at: this.nowMs() + afterMs, job };
    this.state.jobs.push(scheduled);
    this.state.jobs.sort((a, b) => a.at - b.at);
    return scheduled;
  }

  /**
   * Run every job that has come due. Jobs can queue more jobs; those run too if
   * they are already due. Called on each request and after a clock jump.
   */
  runDueJobs(): number {
    if (this.running) return 0;
    this.running = true;
    let ran = 0;
    try {
      for (;;) {
        const next = this.state.jobs[0];
        if (!next || next.at > this.nowMs()) break;
        this.state.jobs.shift();
        this.jobHandler(this, next.job);
        ran += 1;
        if (ran > 10_000) throw new Error("back-office job loop did not settle");
      }
    } finally {
      this.running = false;
    }
    return ran;
  }

  /**
   * Jump the clock forward, stopping at each queued job on the way so that
   * work scheduled by one job (a payment two weeks after approval) fires at its
   * own time and sees the right date.
   *
   * With `stopWhen`, the jump ends early: the clock stays at the first job
   * after which `stopWhen()` is true. Returns true when that happened.
   */
  advanceTo(target: Date, stopWhen?: () => boolean): boolean {
    const targetMs = target.getTime();
    if (targetMs < this.nowMs()) throw new RangeError("the simulated clock cannot go backwards");
    for (;;) {
      const next = this.state.jobs[0];
      if (!next || next.at > targetMs) break;
      if (next.at > this.nowMs()) this.clock.advanceTo(new Date(next.at));
      // One job at a time, so the clock can stop right after the one that matters.
      this.state.jobs.shift();
      this.runJob(next.job);
      if (stopWhen?.()) return true;
    }
    if (targetMs > this.nowMs()) this.clock.advanceTo(target);
    this.runDueJobs();
    return false;
  }

  private runJob(job: Job): void {
    if (this.running) return;
    this.running = true;
    try {
      this.jobHandler(this, job);
    } finally {
      this.running = false;
    }
  }

  newSession(): WebSession {
    const now = this.nowMs();
    const session: WebSession = {
      id: this.rng.token(32),
      verified: false,
      loginSeq: 0,
      lastSeen: now,
      createdAt: now,
      data: {},
    };
    this.sessions.set(session.id, session);
    return session;
  }
}

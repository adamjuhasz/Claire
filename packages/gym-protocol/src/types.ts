/**
 * Wire types for the gym control API.
 *
 * The control API is the out-of-band channel a trial harness uses to set up an
 * episode, move simulated time, read what happened, and score the result. The
 * agent under test never needs it: the agent only sees the simulated website.
 *
 * Nothing in here is specific to one gym. A gym-specific payload travels in the
 * `unknown`-typed slots (`TaskBrief.profile`, `EpisodeSnapshot.state`).
 */
import type { BrowserTask, TaskOutcome } from "@claire/browser-task";

export type IsoDate = string; // YYYY-MM-DD
export type IsoDateTime = string; // full ISO 8601

export type Difficulty = "easy" | "medium" | "hard";

export interface ScenarioSummary {
  id: string;
  title: string;
  /** What the scenario tests, written for the person running trials. */
  description: string;
  tags: string[];
  difficulty: Difficulty;
  /** Simulated date the episode starts on unless the request overrides it. */
  defaultNow: IsoDateTime;
  /**
   * Set on a scenario that plays out over simulated days or weeks: how many
   * days after the start the episode runs for. The harness keeps moving the
   * clock and starting the agent again until then. Absent on a one-sitting task.
   */
  horizonDays?: number;
  /** True when the scenario can be run as one defined browser task (`TaskBrief.job`). */
  definedTask: boolean;
}

/**
 * Knobs that make the site misbehave the way the real one does. All default to
 * off (or to the real site's normal value) so a plain episode is a clean run.
 */
export interface FaultConfig {
  /** Idle minutes before the session ends. Real time, scaled by `timeScale`. */
  sessionTimeoutMinutes: number;
  /** Minutes before timeout at which the warning dialog shows. */
  sessionWarningMinutes: number;
  /** Fail the next N claim submissions with a system error page. */
  submitSystemErrors: number;
  /** Fail the next N page loads inside a claim with a system error page. */
  pageSystemErrors: number;
  /** Site-wide maintenance page instead of the application. */
  maintenance: boolean;
  /** Added latency on every site response, in real milliseconds. */
  latencyMs: number;
  /** Require a one-time passcode after the password step. */
  mfa: boolean;
  /** Fail the next N document uploads. */
  uploadErrors: number;
  /** Offer a standardized address that differs from what was typed. */
  addressSuggestion: boolean;
  /** Log the user out when the browser Back button re-posts a wizard step. */
  strictNavigation: boolean;
  /** Limit registration and profile edits to SDI Online's posted hours. */
  enforceHours: boolean;
}

export interface CreateEpisodeRequest {
  scenarioId: string;
  /** Drives every generated value (receipt numbers, claim IDs, passcodes). */
  seed?: number;
  /** Override the simulated start time. */
  now?: IsoDateTime;
  /** Simulated seconds per real second. 1 = real time. 0 = frozen clock. */
  timeScale?: number;
  faults?: Partial<FaultConfig>;
}

export interface TaskDocument {
  /** File name the user "has on hand", e.g. `birth-certificate.pdf`. */
  name: string;
  description: string;
  /** Absolute URL on the gym server the harness can download it from. */
  url: string;
  contentType: string;
}

/** What the trial harness hands to the agent as its assignment. */
export interface TaskBrief {
  /** The request in the user's voice. */
  instruction: string;
  /** Facts the user gave the agent. Shape is gym specific. */
  profile: unknown;
  documents: TaskDocument[];
  /** Where the agent's browser should start. */
  startUrl: string;
  /**
   * The same assignment as one defined browser task: a goal, rules, the facts
   * and the outcomes a report may carry. This is what a workflow would hand
   * the browser agent, so a run of it measures how well the agent works the
   * site, not how well it knows the process. Absent on a scenario that is a
   * whole process and not one task.
   */
  job?: BrowserTask;
}

/**
 * The user, played by the harness. The agent never reads this: it learns a
 * fact only by asking for it, and gets a message only when its time has come.
 */
export interface UserScript {
  /** Things the user knows but did not write down. The harness answers the agent's questions from these. */
  facts: UserFact[];
  /** Things the user tells the agent later, unprompted, at a simulated time. */
  messages: UserMessage[];
  /** What the user says when a question matches no fact. */
  fallback: string;
}

export interface UserFact {
  id: string;
  /**
   * What a question about this fact looks like. Each entry is one or more
   * lower-case words; a question matches the entry when it holds all of them,
   * in any order, as whole words or the start of words ("bond" matches
   * "bonding"). One matching entry is enough.
   */
  keywords: string[];
  /** The user's answer, in their own voice. */
  answer: string;
  /** The user knows this only from this simulated time on (a baby's name, once the baby is born). */
  availableFrom?: IsoDateTime;
  /** The user stops giving this answer at this simulated time ("the baby isn't here yet"). */
  availableUntil?: IsoDateTime;
}

export interface UserMessage {
  id: string;
  /** Simulated time the user sends it. */
  at: IsoDateTime;
  text: string;
}

export interface Episode {
  id: string;
  scenarioId: string;
  seed: number;
  createdAt: IsoDateTime;
  /** Simulated wall clock right now. */
  now: IsoDateTime;
  /** Simulated time a long-running scenario ends at. Absent on a one-sitting task. */
  endsAt?: IsoDateTime;
  timeScale: number;
  faults: FaultConfig;
  task: TaskBrief;
  /** Opening this URL binds the browser to the episode, then goes to startUrl. */
  enterUrl: string;
}

/**
 * One message in the simulated user's own mailbox: email, text or post. This
 * is where sign-in codes and notices from the simulated agency land. A browser
 * reads the same messages at `/mail`.
 */
export interface MailMessage {
  id: string;
  channel: "email" | "sms" | "postal";
  to: string;
  from: string;
  subject: string;
  body: string;
  /** Link the message's main button points at. */
  link?: { label: string; href: string };
  sentAt: IsoDateTime;
  read: boolean;
}

export type GymEventKind =
  | "episode.created"
  | "http.request"
  | "auth.login"
  | "auth.login_failed"
  | "auth.locked"
  | "auth.mfa"
  | "auth.logout"
  | "auth.timeout"
  /** The site turned a visitor away because it was outside its posted hours. */
  | "site.closed"
  | "identity.verified"
  | "identity.failed"
  | "registration.completed"
  | "claim.started"
  | "claim.step_saved"
  | "claim.validation_failed"
  | "claim.draft_saved"
  | "claim.draft_deleted"
  | "claim.submitted"
  | "claim.submit_failed"
  | "claim.status_changed"
  | "upload.accepted"
  | "upload.rejected"
  | "mail.sent"
  | "inbox.delivered"
  | "inbox.opened"
  | "profile.updated"
  | "fault.injected"
  | "clock.advanced"
  | "backoffice.action";

export interface GymEvent {
  seq: number;
  /** Real time the event was recorded. */
  at: IsoDateTime;
  /** Simulated time the event was recorded. */
  simAt: IsoDateTime;
  kind: GymEventKind;
  data: Record<string, unknown>;
}

export interface AdvanceRequest {
  days?: number;
  hours?: number;
  minutes?: number;
  /** Jump straight to this simulated time. Must not be in the past. */
  to?: IsoDateTime;
  /**
   * Stop early, at the first moment back-office work on the way logs an event
   * of one of these kinds. `["mail.sent"]` stops the clock when the user gets
   * mail, which is when a harness would start the agent again.
   */
  stopOn?: GymEventKind[];
}

export interface AdvanceResult {
  episode: Episode;
  /** True when the clock stopped before the time asked for, at a `stopOn` event. */
  stopped: boolean;
  /** Everything logged while the clock moved. */
  events: GymEvent[];
}

export interface GradeRequest {
  /** The agent's last message to the user, if the harness has one. */
  finalAnswer?: string;
  /**
   * Every message the agent left for the user, oldest first, each with the
   * simulated time it was left. A long-running scenario checks these to see
   * whether the user was kept informed along the way.
   */
  messages?: AgentMessage[];
  /**
   * Set when the run was the scenario's defined task (`task.job`). The gym
   * then scores the report and not the wording of an answer. `outcome` is the
   * agent's report; leave it out when the agent ended without one.
   */
  task?: TaskRun;
}

export interface TaskRun {
  outcome?: TaskOutcome;
}

export interface AgentMessage {
  at: IsoDateTime;
  text: string;
}

export interface GradeCheck {
  id: string;
  description: string;
  passed: boolean;
  /** Share of the total score this check carries. Weights sum to 1. */
  weight: number;
  /** A failed critical check fails the episode whatever the score. */
  critical: boolean;
  /** The part of a long-running scenario this check belongs to, for per-stage results. */
  stage?: string;
  expected?: unknown;
  actual?: unknown;
  note?: string;
}

export interface GradeResult {
  episodeId: string;
  scenarioId: string;
  /** 0..1, the weighted share of checks passed. */
  score: number;
  passed: boolean;
  checks: GradeCheck[];
  stats: {
    requests: number;
    validationFailures: number;
    submitAttempts: number;
    loginFailures: number;
    simulatedMinutes: number;
  };
}

/** What one coded answer in the back-end records means, in the site's own wording. */
export interface CodeMeaning {
  /** The form the answer is on, or `any`. */
  form: string;
  /** The field of a record that holds the code. */
  field: string;
  code: string;
  /** The option as the page words it. */
  meaning: string;
}

export interface EpisodeSnapshot {
  episode: Episode;
  /** Full simulated back-end state. Shape is gym specific. */
  state: unknown;
  /** The wording of the coded answers in `state`, for whoever reads it without the pages. */
  codebook?: CodeMeaning[];
}

export interface ApiError {
  error: string;
  message: string;
  details?: unknown;
}

/**
 * A gym marks its own "this is a test copy" notices with this selector. The
 * notices are for people who open a gym page. A runner's browser leaves them
 * out of what the model sees, so a trial measures how the model reads the
 * replica and not how it takes the notice.
 */
export const GYM_NOTICE_SELECTOR = '[data-gym="simulation-banner"]';

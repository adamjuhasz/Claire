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
}

export interface Episode {
  id: string;
  scenarioId: string;
  seed: number;
  createdAt: IsoDateTime;
  /** Simulated wall clock right now. */
  now: IsoDateTime;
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
}

export interface GradeRequest {
  /** The agent's last message to the user, if the harness has one. */
  finalAnswer?: string;
}

export interface GradeCheck {
  id: string;
  description: string;
  passed: boolean;
  /** Share of the total score this check carries. Weights sum to 1. */
  weight: number;
  /** A failed critical check fails the episode whatever the score. */
  critical: boolean;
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

export interface EpisodeSnapshot {
  episode: Episode;
  /** Full simulated back-end state. Shape is gym specific. */
  state: unknown;
}

export interface ApiError {
  error: string;
  message: string;
  details?: unknown;
}

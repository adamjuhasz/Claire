/**
 * Wire types for the gym control API.
 *
 * A gym is a working copy of a website with its back office behind it. The
 * control API is the out-of-band channel a harness uses to set up an episode,
 * move simulated time, play the back office, and read what the site holds and
 * what happened on it. The agent under test never needs it: the agent only
 * sees the website.
 *
 * A gym does not know what anyone was asked to do on the site, and it judges
 * nothing. Tasks, answer keys and grades belong to whoever runs the episode.
 *
 * Nothing in here is specific to one gym. A gym-specific payload travels in the
 * `unknown`-typed slots (`CreateEpisodeRequest.state`, `EpisodeSnapshot.state`).
 */

export type IsoDate = string; // YYYY-MM-DD
export type IsoDateTime = string; // full ISO 8601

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

/** A starting state a gym can build by name. */
export interface SituationSummary {
  id: string;
  /** What the site holds at the start. */
  summary: string;
  /** Simulated time the episode starts at unless the request overrides it. */
  defaultNow: IsoDateTime;
}

export interface CreateEpisodeRequest {
  /**
   * The back-end records the episode begins with, in the gym's own shape. A
   * harness builds them with the gym's seed library and keeps what it needs
   * to know about them to itself.
   */
  state?: unknown;
  /** With no `state`: one of the gym's named starting states. Default: the gym's own default. */
  situation?: string;
  /** Site path a browser is sent to when it enters the episode. Default: the site's sign-in page. */
  startPath?: string;
  /** Drives every generated value (receipt numbers, claim IDs, passcodes). */
  seed?: number;
  /**
   * With a `state` taken from another episode's snapshot: that snapshot's
   * `random`, so this episode goes on in the seed's number stream where the
   * other stood, and makes up the numbers it would have made up next.
   */
  random?: number;
  /** Override the simulated start time. */
  now?: IsoDateTime;
  /** Simulated seconds per real second. 1 = real time. 0 = frozen clock. */
  timeScale?: number;
  faults?: Partial<FaultConfig>;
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
  seed: number;
  createdAt: IsoDateTime;
  /** Simulated time the episode began at. */
  startedAt: IsoDateTime;
  /** Simulated wall clock right now. */
  now: IsoDateTime;
  timeScale: number;
  faults: FaultConfig;
  /** Where a browser starts on the site. */
  startUrl: string;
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

export interface AgentMessage {
  at: IsoDateTime;
  text: string;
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
  /**
   * Where the seed's number stream stands. An episode created with this
   * `state`, the episode's `seed` and `now`, and this `random` is a copy that
   * goes on as this one would. The event log and the browser sessions are not
   * carried over.
   */
  random?: number;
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

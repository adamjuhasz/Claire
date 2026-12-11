/**
 * A profile: what kind of work a session does.
 *
 * `runSession` is the same for every kind: the model loop, the browser, the
 * trimming of old page views, the retries, the trace. A profile adds what
 * differs: who the model is told it is, the tools it has besides the browser,
 * and the one tool that ends the session.
 *
 * Two profiles exist. The task profile (`taskProfile`, in `tools/control.ts`)
 * does one task on a site for one person and ends with a report. A research
 * profile, built by whoever runs research, reads public pages and ends with
 * what it found. A profile holds no state of its own between sessions.
 */
import type { BrowserDriver, BrowserToolName } from "@claire/browser";
import type { Extension } from "@earendil-works/pi-durable";

/** What a profile's tools may reach in the session that hosts them. */
export interface ProfileHost {
  /** The session's browser. A tool may read the page the model is on. */
  driver: BrowserDriver;
  /** The session's own folder. */
  stateDir: string;
  sessionId: string;
  now: () => Date | Promise<Date>;
  timeZone: string;
  /** Add a line to the session's trace, for the run's records. */
  note: (name: string, data?: unknown) => void;
}

export interface Profile {
  /** A short name for records: `task`, `research`. */
  name: string;
  /** The role section of the system prompt. */
  role: string;
  /** The profile's own tools. One of them is `closingTool`. */
  tools: (host: ProfileHost) => Extension;
  /** The tool that ends the session. A call of it that was refused did not end it. */
  closingTool: string;
  /** Said to a model that stops in plain words without ending the session. */
  nudge: string;
  /** The browser tools the model gets. Default: all of them. */
  browserTools?: readonly BrowserToolName[];
}

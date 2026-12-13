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
 *
 * A profile may let its agent start helpers (`helpers`): background agents
 * that work beside it, each in a conversation and a browser of its own. A
 * helper has the profile's tools, narrowed by its type, and never the closing
 * tool's power to end the session: only the session's own agent ends it.
 *
 * A profile may give its agent code mode (`codemode`): the agent writes a
 * script that calls its tools, and only what the script prints comes back to
 * it. That suits an agent that controls: it starts helpers, waits for them,
 * and reads much to keep little. A helper never has code mode, and a script
 * cannot call the closing tool.
 */
import type { BrowserDriver, BrowserToolName } from "@claire/browser";
import type { Extension } from "@earendil-works/pi-durable";
import type { AgentType } from "pi-background-agents";

/** What a profile's tools may reach in the session that hosts them. */
export interface ProfileHost {
  /** The session's browser. A tool may read the page the model is on. */
  driver: BrowserDriver;
  /** The browser of the conversation a tool call came from: the session's own, or a helper's. */
  driverOf: (conversationId: string) => BrowserDriver;
  /** The name of the helper a conversation is. Undefined for the session's own agent. */
  helperOf: (conversationId: string) => Promise<string | undefined>;
  /** The helpers that have not finished: at work, waiting their turn, or with an answer on its way. */
  working: () => Promise<string[]>;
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
  /**
   * Code mode for the session's own agent: a `codemode` tool that runs a script the model wrote, in a sandbox whose
   * only reach is the agent's tools. Left out: off. The closing tool stays the model's own call, so a script cannot end
   * the session, and helpers do not get the tool.
   */
  codemode?: boolean;
  /** Left out: the session's agent works alone. */
  helpers?: Helpers;
}

/** The helpers a session's agent may start. */
export interface Helpers {
  /** Helpers working at once. Each holds a browser of its own. */
  maxWorking: number;
  /** Helpers in one session. */
  maxAgents: number;
  /** The role section of a helper's system prompt, in place of the profile's. */
  role: string;
  /** The kinds of helper the agent can start by name. A type's `tools` should leave out the closing tool. */
  types: AgentType[];
  /** Tools no helper gets, by name, whatever its type or the call that starts it names. The session adds `codemode` to them. */
  denyTools?: string[];
}

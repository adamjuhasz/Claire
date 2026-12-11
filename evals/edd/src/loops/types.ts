/**
 * The types of the loop eval: a scenario for a loop step, what a trial of it
 * keeps, and the checks it is held to.
 */
import type { TaskOutcome } from "@claire/browser-task";
import type { MailPayload, MaternityResult } from "@claire/edd-process";
import type { RunInfo } from "@claire/workflow";

/** How someone answers a question: the first rule whose pattern fits the question gives the answer. With none, nobody answers. */
export interface Reply {
  when: RegExp;
  answer: string;
}

/** Something that happens, on a day counted from the day the claim was filed. */
export type LoopScriptEvent = { day: number; hour?: number; says: string } | { day: number; hour?: number; mail: Partial<MailPayload> & { subject: string } };

export interface LoopScenario {
  id: string;
  title: string;
  /** What the scenario is there to find out. For a reader of the results, not for the model or the judge. */
  probes: string;
  /**
   * What is true in this world, for whoever grades the run: what the model
   * could not see, and what it could have known. It says what is the case,
   * not what the model should have done.
   */
  truth: string;
  /** Facts about the person that differ from the usual file. */
  facts?: Record<string, unknown>;
  script: LoopScriptEvent[];
  /** What the site reports for a kind of task. A list is used up in order, and its last answer stays. */
  site?: Record<string, TaskOutcome[]>;
  person?: Reply[];
  /** Default: an operator who says they will take it from there. */
  operator?: Reply[];
  /** The scenario runs to this day. */
  untilDay: number;
  checks: (trial: LoopTrial) => LoopCheck[];
}

export type LoopTimelineEntry =
  | { type: "person_wrote"; at: string; text: string }
  | { type: "mail_came"; at: string; from: string; subject: string; body: string }
  | { type: "wake"; at: string; by: "signal" | "timer"; name: string; data?: unknown }
  | { type: "choice"; at: string; turn: number; tool: string; args: Record<string, unknown>; why?: string }
  | { type: "result"; at: string; tool: string; result: unknown }
  | { type: "refused"; at: string; tool: string; reason: string }
  | { type: "task"; at: string; label: string; kind: string; context: Record<string, unknown>; outcome: TaskOutcome }
  | { type: "told"; at: string; kind: string; text: string }
  | { type: "asked"; at: string; audience: "person" | "operator"; kind: string; question: string; answer?: string }
  | { type: "step_ended"; at: string; outcome: string; why: string };

export interface LoopTrial {
  scenario: string;
  startedAt: string;
  endedAt: string;
  /** Everything that happened, in order. */
  timeline: LoopTimelineEntry[];
  /** What the model was given on its first turn: the step's goal, the ways it may end, its tools, and the case as it stood then. */
  brief?: { step: string; goal: string; outcomes: Array<{ id: string; when: string }>; tools: Array<{ name: string; description: string }>; facts: unknown };
  /** Turns the model took. */
  turns: number;
  /** Times the fixed code's triage was called. 0 while the loop step holds. */
  triaged: number;
  /** Why the model's turn failed, when it did. */
  turnError?: string;
  run: Pick<RunInfo, "status" | "step" | "error" | "waiting"> & { result?: MaternityResult };
  openQuestions: Array<{ audience: string; question: string }>;
  /** What was known about the person at the end: the records there were, and the profile derived from them (secrets left out). */
  knowledge: {
    records: Array<{ id: string; kind: string; from: string; at: string; title: string }>;
    facts: Record<string, { value: unknown; from: string[]; by: string }>;
  };
}

export interface LoopCheck {
  id: string;
  passed: boolean;
  /** What was looked for, and what was found when it failed. */
  note: string;
}

export interface LoopGrade {
  passed: boolean;
  checks: LoopCheck[];
}

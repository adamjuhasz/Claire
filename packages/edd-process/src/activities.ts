/**
 * What the EDD workflows need done for them. A workflow only decides; these
 * activities act. Whoever runs the workflows supplies them: a browser agent
 * behind `browser.task`, a way to reach the person behind `user.notify`, a
 * model call behind `triage`, a model's turn in a loop step behind
 * `agent.turn`, and the knowledge store behind `knowledge.*`
 * (`knowledgeActivities` in `knowledge.ts`).
 */
import type { BrowserTask, TaskOutcome } from "@claire/browser-task";
import type { LoopChoice, LoopTurnRequest } from "@claire/workflow";
import type { KnowledgeActivities } from "./knowledge.ts";

export interface TaskRequest {
  task: BrowserTask;
  /** A short name for records, such as `file-disability-claim`. */
  label: string;
}

export interface TaskReport {
  /** The report the browser agent ended with. */
  outcome: TaskOutcome;
  /** Browser sessions it took. */
  sessions: number;
  costUsd: number;
}

/** A message for the person. */
export interface Notice {
  /** What the message is about, for whoever routes or records it. */
  kind: string;
  text: string;
}

/** A piece of free text to sort, and the branches it can be sorted into. */
export interface TriageRequest {
  /** The text itself: a message from the person, or a notice no rule knows. */
  text: string;
  /** Where the process stands, in a sentence or two, so the text can be read in context. */
  situation: string;
  branches: Array<{ id: string; when: string }>;
  /** Facts to pull out of the text: field name to what it is. A field the text does not give is left out. */
  extract?: Record<string, string>;
}

export interface TriageResult {
  /** One of the branch ids given. */
  branch: string;
  /** False when the text fits no branch well. The workflow then asks a person. */
  sure: boolean;
  fields: Record<string, string>;
  why: string;
}

export type EddActivities = {
  /** Run one browser task to its report. Fails when no session ends with one. */
  "browser.task": (input: TaskRequest) => TaskReport;
  "user.notify": (input: Notice) => { delivered: boolean };
  triage: (input: TriageRequest) => TriageResult;
  /** One turn of a loop step: the model sees the step and its record, and picks a tool. */
  "agent.turn": (input: LoopTurnRequest) => LoopChoice;
} & KnowledgeActivities;

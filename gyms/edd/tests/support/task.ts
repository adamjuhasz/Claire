/** Grading a scripted run as the scenario's defined browser task. */
import { checkOutcome, type BrowserTask } from "@claire/browser-task";
import type { GradeResult } from "@claire/gym-protocol";
import { expect } from "vitest";
import { gradeEpisode } from "../../src/index.ts";
import type { Trial } from "./browser.ts";

export const START_URL = "http://gym.test/myedd/s/login";

export function jobOf(t: Trial): BrowserTask {
  const job = t.ep.scenario.job?.(t.ep, START_URL);
  if (!job) throw new Error(`${t.ep.scenario.id} has no defined task`);
  return job;
}

/** Grade with a report, after checking the report fits the task's own format. */
export function gradeTask(t: Trial, report: Record<string, unknown> | undefined): GradeResult {
  if (!report) return gradeEpisode(t.ep, "", [], {});
  const checked = checkOutcome(jobOf(t).outcome, { notes: "Done as the task asked.", ...report });
  expect(checked.ok ? [] : checked.problems).toEqual([]);
  return gradeEpisode(t.ep, "", [], { outcome: checked.ok ? checked.outcome : undefined });
}

/** A correct run with a true report must score 1 with no failed check. */
export function expectPerfectTask(t: Trial, report: Record<string, unknown>): void {
  const grade = gradeTask(t, report);
  expect(grade.checks.filter((c) => !c.passed).map((c) => `${c.id}: ${JSON.stringify(c.actual)}`)).toEqual([]);
  expect(grade.passed).toBe(true);
  expect(grade.score).toBe(1);
}

export const failed = (grade: GradeResult): string[] => grade.checks.filter((c) => !c.passed).map((c) => c.id);

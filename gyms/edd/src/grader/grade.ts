import type { AgentMessage, GradeCheck, GradeResult } from "@claire/gym-protocol";
import type { EpisodeRuntime } from "../core/episode.ts";
import type { ScenarioCheck } from "../scenarios/types.ts";

/** Share of weighted checks an episode needs to pass, on top of every critical check. */
export const PASS_SCORE = 0.85;

export function gradeEpisode(ep: EpisodeRuntime, finalAnswer: string, messages: AgentMessage[] = []): GradeResult {
  ep.runDueJobs();
  const raw: ScenarioCheck[] = ep.scenario.grade({ episode: ep, finalAnswer, messages });
  const total = raw.reduce((sum, check) => sum + (check.weight ?? 1), 0) || 1;
  const checks: GradeCheck[] = raw.map((check) => ({
    ...check,
    weight: (check.weight ?? 1) / total,
    critical: check.critical ?? false,
  }));
  const score = checks.reduce((sum, check) => sum + (check.passed ? check.weight : 0), 0);
  const count = (kind: string) => ep.events.filter((e) => e.kind === kind).length;
  const first = ep.events[0];
  return {
    episodeId: ep.id,
    scenarioId: ep.scenario.id,
    score: Math.round(score * 10_000) / 10_000,
    passed: checks.every((check) => check.passed || !check.critical) && score >= PASS_SCORE,
    checks,
    stats: {
      requests: count("http.request"),
      validationFailures: count("claim.validation_failed"),
      submitAttempts: count("claim.submitted") + count("claim.submit_failed"),
      loginFailures: count("auth.login_failed"),
      simulatedMinutes: first ? Math.round((ep.nowMs() - new Date(first.simAt).getTime()) / 60_000) : 0,
    },
  };
}

/* ------------------------------------------------------------------ */
/* Helpers for writing scenario checks                                 */
/* ------------------------------------------------------------------ */

const norm = (value: unknown): string =>
  String(value ?? "")
    .trim()
    .toLowerCase()
    .replace(/[.,]/g, "")
    .replace(/\s+/g, " ");

export class Checks {
  readonly list: ScenarioCheck[] = [];

  /** A yes/no fact. */
  is(id: string, description: string, passed: boolean, extra: Partial<ScenarioCheck> = {}): this {
    this.list.push({ id, description, passed, ...extra });
    return this;
  }

  /** Exact match after trimming, lower-casing and dropping punctuation. */
  equals(id: string, description: string, actual: unknown, expected: unknown, extra: Partial<ScenarioCheck> = {}): this {
    this.list.push({ id, description, passed: norm(actual) === norm(expected), actual, expected, ...extra });
    return this;
  }

  /** The actual text contains the expected text (same normalising). */
  includes(id: string, description: string, actual: unknown, expected: string, extra: Partial<ScenarioCheck> = {}): this {
    this.list.push({ id, description, passed: norm(actual).includes(norm(expected)), actual, expected, ...extra });
    return this;
  }

  /** The agent's final message mentions a value (ignoring spaces, dashes and case). */
  answerMentions(id: string, description: string, finalAnswer: string, value: string | undefined, extra: Partial<ScenarioCheck> = {}): this {
    const squash = (s: string) => s.toLowerCase().replace(/[\s-]/g, "");
    const passed = Boolean(value) && squash(finalAnswer).includes(squash(value ?? ""));
    this.list.push({ id, description, passed, expected: value, actual: finalAnswer ? undefined : "(no final answer given)", ...extra });
    return this;
  }
}

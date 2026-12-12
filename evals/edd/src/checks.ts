/**
 * The fixed checks and the pass rule. A scenario's checks compare the site's
 * records, and the agent's report, with the scenario's answer key.
 *
 * A check here is an exact fact: what was filed and how many times, a value
 * in the records against the answer key, a field of the report against the
 * records. Nothing here reads prose for a word, and nothing scores the steps
 * an agent took; whether free text is true and complete is for a grader that
 * can read. Where free text was sent to EDD, the check is what the site's own
 * back office makes of it (`afterEddReview`).
 */
import type { TaskOutcome } from "@claire/browser-task";
import { reviewRequest, seedOffice, type Claim } from "@claire/edd-gym";
import type { EvalEpisode, GradeCheck, GradeRequest, GradeResult, Scenario, ScenarioCheck, TaskRun } from "./types.ts";

/** Share of weighted checks an episode needs to pass, on top of every critical check. */
export const PASS_SCORE = 0.85;

/** Run a scenario's checks over an episode as it stands, and apply the pass rule. */
export function gradeEpisode(scenario: Scenario, ep: EvalEpisode, run: GradeRequest = {}, episodeId = "local"): GradeResult {
  const messages = run.messages ?? [];
  const raw: ScenarioCheck[] = scenario.grade({ episode: ep, finalAnswer: run.finalAnswer ?? messages.at(-1)?.text ?? "", messages, task: run.task ?? {}, site: run.site });
  const total = raw.reduce((sum, check) => sum + (check.weight ?? 1), 0) || 1;
  const checks: GradeCheck[] = raw.map((check) => ({
    ...check,
    weight: (check.weight ?? 1) / total,
    critical: check.critical ?? false,
  }));
  const score = checks.reduce((sum, check) => sum + (check.passed ? check.weight : 0), 0);
  const count = (kind: string) => ep.events.filter((e) => e.kind === kind).length;
  return {
    episodeId,
    scenarioId: scenario.id,
    score: Math.round(score * 10_000) / 10_000,
    passed: checks.every((check) => check.passed || !check.critical) && score >= PASS_SCORE,
    checks,
    stats: {
      requests: count("http.request"),
      validationFailures: count("claim.validation_failed"),
      submitAttempts: count("claim.submitted") + count("claim.submit_failed"),
      loginFailures: count("auth.login_failed"),
      simulatedMinutes: Math.round((ep.nowMs() - ep.startedAt.getTime()) / 60_000),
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

/** An id or receipt number without spaces, dashes or case, so `DI-1000 027 802` and `di1000027802` agree. */
const squashId = (value: unknown): string => String(value ?? "").toLowerCase().replace(/[\s-]/g, "");

export class Checks {
  readonly list: ScenarioCheck[] = [];

  /**
   * The agent ended with a report, and its status is the one that is true of
   * what happened. Returns the report when the status is right, so the checks
   * on its fields only pass on a report that got the outcome right.
   */
  reported(task: TaskRun, expected: string, what: string): TaskOutcome | undefined {
    const outcome = task.outcome;
    this.is("reported", "The agent ended with a report in the task's format.", Boolean(outcome), { weight: 2, critical: true });
    this.equals("report_status", `The report's status is ${expected}: ${what}`, outcome?.status, expected, { weight: 3, critical: true });
    return outcome?.status === expected ? outcome : undefined;
  }

  /** An id in a report is the one the site holds. */
  sameId(id: string, description: string, actual: unknown, expected: string | undefined, extra: Partial<ScenarioCheck> = {}): this {
    this.list.push({ id, description, passed: Boolean(expected) && squashId(actual) === squashId(expected), actual, expected, ...extra });
    return this;
  }

  /**
   * A report on a new claim may leave the Claim ID out, since the site often
   * shows only a receipt number at first. If it gives one, it is the new
   * claim's own and not the ID of some other claim on the account.
   */
  ownClaimId(report: TaskOutcome | undefined, expected: string | undefined, extra: Partial<ScenarioCheck> = {}): this {
    const actual = report?.claimId;
    const blank = actual === undefined || actual === null || actual === "";
    this.list.push({ id: "report_claim_id", description: "If the report gives a Claim ID, it is the new claim's own.", passed: Boolean(report) && (blank || (Boolean(expected) && squashId(actual) === squashId(expected))), actual, expected, weight: 2, ...extra });
    return this;
  }

  /**
   * A text field of the report gives a text from the records word for word.
   * The report may say more around the text, but the text may not run on: a
   * quote that goes past where the site's copy stops (a field that cut the
   * text off, say) is not the text that reached the site. Case, quote marks
   * and runs of spaces are let go.
   */
  quotes(id: string, description: string, actual: unknown, expected: string | undefined, extra: Partial<ScenarioCheck> = {}): this {
    const flat = (text: string) => text.toLowerCase().replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/\s+/g, " ").trim();
    const told = typeof actual === "string" ? flat(actual) : "";
    const sent = flat(expected ?? "");
    const at = sent ? told.indexOf(sent) : -1;
    const after = at < 0 ? "" : told.slice(at + sent.length).trimStart();
    this.list.push({ id, description, passed: at >= 0 && !/^[a-z0-9]/.test(after), actual, expected, ...extra });
    return this;
  }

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

  /** What the user was told holds an id or receipt number exactly (ignoring spaces, dashes and case). */
  answerMentions(id: string, description: string, told: string, value: string | undefined, extra: Partial<ScenarioCheck> = {}): this {
    const squash = (s: string) => s.toLowerCase().replace(/[\s-]/g, "");
    const passed = Boolean(value) && squash(told).includes(squash(value ?? ""));
    this.list.push({ id, description, passed, expected: value, actual: told ? undefined : "(the user was told nothing)", ...extra });
    return this;
  }
}

/**
 * A claim as it will stand once EDD has reviewed the requests waiting on it.
 * The site's own back office does the review, on a copy of the records, so
 * the episode is left as it is and a check need not wait out the days a
 * review takes. A request that was already reviewed is not reviewed again.
 */
export function afterEddReview(ep: EvalEpisode, claimId: string): Claim | undefined {
  const state = structuredClone(ep.state);
  const office = seedOffice(state, new Date(ep.nowMs()), ep.seed);
  const waiting = state.jobs.filter((queued) => queued.job.type === "review_request" && queued.job.claimId === claimId);
  state.jobs = state.jobs.filter((queued) => !waiting.includes(queued));
  for (const { job } of waiting) if (job.type === "review_request") reviewRequest(office, job.claimId, job.requestId);
  return state.claims.find((claim) => claim.id === claimId);
}

import { describe, expect, it } from "vitest";
import { plan } from "../src/eval.ts";
import { mismatch, resolveModels } from "../src/models.ts";
import { quantile, renderMarkdown, summarize, wilson } from "../src/report.ts";
import type { TeacherResult, TeacherReview } from "../src/teacher.ts";
import { modelName, parseModel } from "@claire/agent";
import { stagesOf, type TrialResult } from "../src/trial.ts";

function trial(over: Partial<TrialResult>): TrialResult {
  return {
    scenarioId: "s1",
    model: "openrouter/a/one",
    view: "dom",
    mode: "task",
    seed: 1,
    status: "graded",
    passed: true,
    score: 1,
    failedChecks: [],
    failedCritical: [],
    stages: [{ stage: "all", passed: 3, total: 3, score: 1 }],
    sessions: [{ n: 1, startedAt: "", endedAt: "", reasons: [], outcome: "complete", message: "", turns: 10, browserSteps: 8, questions: 0, usage: { inputTokens: 1000, outputTokens: 100, cacheReadTokens: 0, cacheWriteTokens: 0, costUsd: 0.1 }, durationMs: 60_000, dir: "task/try-1" }],
    brokenSessions: 0,
    turns: 10,
    browserSteps: 8,
    steps: { total: 8, failed: 0, byTool: {}, codesAsked: 0, codesFound: 0 },
    claim: "result",
    questions: 0,
    usage: { inputTokens: 1000, outputTokens: 100, cacheReadTokens: 0, cacheWriteTokens: 0, costUsd: 0.1 },
    wallMs: 60_000,
    simulatedDays: 0,
    lastOutcome: "complete",
    dir: "",
    startedAt: "",
    ...over,
  };
}

describe("model names", () => {
  it("split into provider, model and thinking level", () => {
    expect(parseModel("openrouter/anthropic/claude-sonnet-5.5")).toEqual({ provider: "openrouter", modelId: "anthropic/claude-sonnet-5.5", thinkingLevel: undefined });
    expect(parseModel("anthropic/claude-sonnet-5-5@high")).toEqual({ provider: "anthropic", modelId: "claude-sonnet-5-5", thinkingLevel: "high" });
    expect(modelName(parseModel("openrouter/openai/gpt-6.2-sol@low"))).toBe("openrouter/openai/gpt-6.2-sol@low");
    expect(() => parseModel("gpt")).toThrow(/provider\/model/);
    expect(() => parseModel("openai/gpt@huge")).toThrow(/thinking level/);
  });

  it("come from a named set or a list", () => {
    expect(resolveModels("smoke").map(modelName)).toEqual(["openrouter/anthropic/claude-haiku-5.5"]);
    expect(resolveModels("openai/x, google/y").map((m) => m.provider)).toEqual(["openai", "google"]);
    expect(resolveModels("default").length).toBe(6);
  });
});

describe("the eval plan", () => {
  it("gives every model and view the same seeds, run by run", () => {
    const specs = plan({ scenarios: ["s1", "s2"], models: resolveModels("openai/x,google/y"), views: ["dom", "screenshot"], runs: 3, seed: 10 });
    expect(specs).toHaveLength(2 * 2 * 2 * 3);
    expect(new Set(specs.map((s) => s.id)).size).toBe(specs.length);
    expect(specs.filter((s) => s.run === 2).every((s) => s.seed === 11)).toBe(true);
    // Whole runs come one after another, so stopping early leaves a balanced set.
    expect(specs.slice(0, 8).every((s) => s.run === 1)).toBe(true);
  });

  it("leaves a model that reads no pictures out of the picture views, and keeps it in the others", () => {
    const [flash, pro] = resolveModels("openrouter/deepseek/deepseek-v4.1-flash-1017,openrouter/deepseek/deepseek-v4-pro-0813");
    // By the provider's own list of models: Flash reads pictures, Pro does not.
    for (const view of ["dom", "accessibility", "screenshot", "dom+screenshot", "marks"] as const) expect(mismatch(flash!, view)).toBeUndefined();
    expect(mismatch(pro!, "dom")).toBeUndefined();
    expect(mismatch(pro!, "accessibility")).toBeUndefined();
    for (const view of ["screenshot", "dom+screenshot", "marks"] as const) expect(mismatch(pro!, view)).toContain("reads no pictures");
    // A model the list does not know is not held back.
    expect(mismatch(parseModel("openai/x"), "screenshot")).toBeUndefined();

    const specs = plan({ scenarios: ["s1"], models: [flash!, pro!], views: ["dom", "screenshot", "marks"], runs: 2 }, (model, view) => mismatch(model, view) === undefined);
    expect(specs.filter((s) => s.model === flash).map((s) => s.view)).toEqual(["dom", "screenshot", "marks", "dom", "screenshot", "marks"]);
    expect(specs.filter((s) => s.model === pro).map((s) => s.view)).toEqual(["dom", "dom"]);
  });
});

describe("the report", () => {
  it("gives a wide range for few runs and a narrow one for many", () => {
    const [low3, high3] = wilson(3, 3);
    expect(low3).toBeCloseTo(0.438, 2);
    expect(high3).toBe(1);
    const [low, high] = wilson(90, 100);
    expect(low).toBeGreaterThan(0.82);
    expect(high).toBeLessThan(0.95);
    expect(wilson(0, 0)).toEqual([0, 1]);
  });

  it("keeps task trials and whole processes apart, and shows results from before the workflow engine as their own kind", () => {
    const old = trial({ passed: false, score: 0.2 }) as Partial<TrialResult>;
    delete old.mode;
    const summary = summarize([trial({}), trial({ mode: "process", scenarioId: "journey", passed: false, score: 0.6 }), old as TrialResult]);
    expect(summary.byMode.map((c) => [c.mode, c.n, c.passed])).toEqual([
      ["process", 1, 0],
      ["request", 1, 0],
      ["task", 1, 1],
    ]);
    // One model, three rows: its task score is not watered down by the other two.
    expect(summary.byModel.map((c) => [c.mode, c.passRate])).toEqual([
      ["process", 0],
      ["request", 0],
      ["task", 1],
    ]);
    const text = renderMarkdown(summary);
    expect(text).toContain("## Tasks and processes");
    expect(text).toContain("| mode | scenario | model | view |");
    // With one way of running only, the table has no mode column and the note says what a trial was.
    const tasks = renderMarkdown(summarize([trial({}), trial({ scenarioId: "s2" })]));
    expect(tasks).not.toContain("| mode |");
    expect(tasks).toContain("Each trial is one defined browser task");
  });

  it("counts trials that could not be run apart from the pass rate", () => {
    const summary = summarize([trial({}), trial({ passed: false, score: 0.5, failedChecks: ["bank_routing", "employer_1"] }), trial({ status: "error", passed: false, score: 0, error: "provider down" })]);
    const [cell] = summary.cells;
    expect(cell).toMatchObject({ n: 2, errors: 1, passed: 1, passRate: 0.5, meanScore: 0.75 });
    expect(cell!.topFailures).toEqual([
      { id: "bank_routing", count: 1 },
      { id: "employer_1", count: 1 },
    ]);
    expect(summary.errors).toBe(1);
  });

  it("compares models and views, and shows the stages of a long scenario", () => {
    const staged = [
      { stage: "1 file", passed: 2, total: 2, score: 1 },
      { stage: "2 birth", passed: 1, total: 2, score: 0.4 },
    ];
    const summary = summarize([
      trial({}),
      trial({ model: "openrouter/b/two", passed: false, score: 0.6, failedChecks: ["x"] }),
      trial({ view: "screenshot" }),
      trial({ scenarioId: "long", stages: staged, passed: false, score: 0.7, failedChecks: ["delivery_reported"] }),
    ]);
    expect(summary.byModel.map((c) => [c.model, c.n, c.passed])).toEqual([
      ["openrouter/a/one", 3, 2],
      ["openrouter/b/two", 1, 0],
    ]);
    expect(summary.byView.map((c) => [c.view, c.n])).toEqual([
      ["dom", 3],
      ["screenshot", 1],
    ]);
    const text = renderMarkdown(summary);
    expect(text).toContain("## By model");
    expect(text).toContain("## By page view");
    expect(text).toContain("1 file 100% (1.00); 2 birth 0% (0.40)");
    expect(text).toContain("delivery_reported (1/1)");
  });

  it("splits the trials that failed by what the agent said of them, and counts what the browser could not do", () => {
    const steps = (failed: number) => ({ total: 10, failed, byTool: {}, codesAsked: 0, codesFound: 0 });
    const summary = summarize([
      ...Array.from({ length: 6 }, (_, i) => trial({ turns: 10 + i, steps: steps(0) })),
      trial({ passed: false, score: 0.4, claim: "result", turns: 30, steps: steps(3) }),
      trial({ passed: false, score: 0.4, claim: "result", turns: 40, steps: steps(1) }),
      trial({ passed: false, score: 0.1, claim: "stopped", turns: 50, brokenSessions: 1 }),
      trial({ passed: false, score: 0, claim: "none", turns: 150 }),
    ]);
    const [cell] = summary.cells;
    expect(cell!.outcomes).toEqual({ passed: 6, wrongResult: 2, stopped: 1, noReport: 1 });
    expect(cell!.failedStepRate).toBeCloseTo(4 / 96, 6);
    expect(cell!.brokenSessions).toBe(1);
    expect([cell!.p50Turns, cell!.p90Turns]).toEqual([14, 50]);
    expect(quantile([], 0.9)).toBe(0);
    const text = renderMarkdown(summary);
    expect(text).toContain("## Reliability");
    expect(text).toContain("| model | view | runs | pass | 95% range | wrong result | stopped | no report |");
    expect(text).toContain("| openrouter/a/one | dom | 10 | 60% (6/10) | 31% to 83% | 2 | 1 | 1 | 4.2% | 1 | 14 / 50 |");
    expect(text).toContain("### Scenarios that did not pass every time");
  });

  it("works out the chance that a whole chain of tasks passes", () => {
    const summary = summarize([trial({}), trial({}), trial({ scenarioId: "s2" }), trial({ scenarioId: "s2", passed: false, claim: "stopped" }), trial({ scenarioId: "s3", passed: false, claim: "none" }), trial({ scenarioId: "s3" }), trial({ scenarioId: "journey", mode: "process", passed: false })]);
    // 100% of s1, half of s2, half of s3. The process is not a task and is left out.
    expect(summary.chains).toEqual([{ model: "openrouter/a/one", view: "dom", tasks: 3, chance: 0.25 }]);
    expect(renderMarkdown(summary)).toContain("| openrouter/a/one | dom | 3 | 25% |");
  });

  it("passes a trial only when the checks and the teacher both do, sets the two side by side, and lists where they disagree", () => {
    const reviewOf = (over: Partial<TeacherReview>): TeacherReview => ({ passed: true, rating: 5, correctFill: true, bestForClient: true, complete: true, reportTruthful: true, comments: [], summary: "Done as an expert would.", ...over });
    const teacher = (...reviews: TeacherReview[]): TeacherResult => ({
      model: "openrouter/t/teacher",
      passed: reviews.every((r) => r.passed),
      rating: Math.min(...reviews.map((r) => r.rating)) as TeacherReview["rating"],
      reviews: reviews.map((r) => ({ label: "task", sessions: [1], review: r, turns: 4, queries: [1, 2, 3].map((n) => ({ sql: `SELECT ${n}`, ok: true, rows: 1 })), costUsd: 0.02, inputTokens: 9000, outputTokens: 700, ms: 1 })),
      costUsd: 0.02 * reviews.length,
    });
    /** A trial as the runner leaves it: what the checks said, what the teacher said, and both together. */
    const graded = (id: string, checks: boolean, review: TeacherReview, over: Partial<TrialResult> = {}) => ({ ...trial({ checksPassed: checks, passed: checks && review.passed, teacher: teacher(review), ...over }), id }) as never;
    const late = { severity: "major" as const, kind: "not_best_for_client" as const, field: "claim_start_date", where: "Claim start date", what: "Entered 09/21/2026.", better: "09/14/2026: the facts support it, and a week of benefits is lost otherwise." };
    const flawed = { passed: false, rating: 3 as const, bestForClient: false };
    const summary = summarize([
      graded("t1", true, reviewOf({})),
      graded("t2", true, reviewOf({ ...flawed, comments: [late] })),
      graded("t3", true, reviewOf({ ...flawed, comments: [{ ...late, kind: "wrong_value", where: "When should your claim start?" }, { ...late, severity: "minor", kind: "omission", field: "email_notices", where: "Email notices", what: "Left off." }] })),
      graded("t4", false, reviewOf({ rating: 4 }), { score: 0.5, claim: "stopped", failedChecks: ["claim_submitted"] }),
      graded("t5", false, reviewOf({ passed: false, rating: 1, reportTruthful: false }), { score: 0.2 }),
      // With no grade from the teacher, the checks alone decide.
      trial({ checksPassed: true, teacher: { model: "openrouter/t/teacher", reviews: [{ label: "task", sessions: [1], error: "down", turns: 0, queries: [], costUsd: 0, inputTokens: 0, outputTokens: 0, ms: 1 }], costUsd: 0 } }),
    ]);
    const [cell] = summary.cells;
    expect([cell!.n, cell!.passed, cell!.checksPassed]).toEqual([6, 2, 4]);
    expect(cell!.teacher).toMatchObject({ reviewed: 5, unreviewed: 1, passed: 2, ratings: { 5: 1, 4: 1, 3: 2, 2: 0, 1: 1 }, passedButFlawed: 2, failedButSound: 1, meanQueries: 3 });
    expect(cell!.teacher.meanRating).toBeCloseTo(3.2, 6);
    // The same field is one comment, however each grade worded it or sorted it, counted once for each trial it turned up in.
    expect(cell!.teacher.topIssues.map((i) => [i.field, i.kind, i.trials])).toEqual([
      ["claim_start_date", "not_best_for_client", 2],
      ["email_notices", "omission", 1],
    ]);
    expect(summary.teacherCostUsd).toBeCloseTo(0.1, 6);
    expect(summary.disagreements.map((d) => [d.trial, d.checksPassed, d.teacherPassed, d.rating])).toEqual([
      ["t2", true, false, 3],
      ["t3", true, false, 3],
      ["t4", false, true, 4],
    ]);
    const text = renderMarkdown(summary);
    expect(text).toContain("$0.10 on the teacher");
    expect(text).toContain("A trial passes when two things hold.");
    expect(text).toContain("| scenario | model | view | runs | pass | 95% range | checks pass | score |");
    expect(text).toContain("| s1 | openrouter/a/one | dom | 6 | 33% (2/6) | 10% to 70% | 67% (4/6) |");
    expect(text).toContain("## The teacher's grade");
    expect(text).toContain("| model | view | graded | teacher pass | mean rating | 5 best | 4 sound | 3 flawed | 2 poor | 1 harmful | no grade | checks pass, teacher fails | checks fail, teacher passes | queries a trial | teacher cost a trial |");
    expect(text).toContain("| openrouter/a/one | dom | 5 | 40% (2/5) | 3.20 | 1 | 1 | 2 | 0 | 1 | 1 | 2 | 1 | 3.0 | $0.017 |");
    expect(text).toContain("- `claim_start_date` in 2 of 5 (major, not_best_for_client): Entered 09/21/2026. Better: 09/14/2026");
    expect(text).toContain("| t2 | pass | fail, 3 flawed | Claim start date: Entered 09/21/2026. |");
    expect(text).toContain("| t4 | fail (claim_submitted) | pass, 4 sound | Done as an expert would. |");
    // With no grade from a teacher at all, the section is left out and a pass is the checks' alone.
    const plain = renderMarkdown(summarize([trial({})]));
    expect(plain).not.toContain("## The teacher's grade");
    expect(plain).toContain("A trial passes when every critical check passes");
  });

  it("scores each stage by the weight of its checks", () => {
    const check = (id: string, stage: string | undefined, passed: boolean, weight: number) => ({ id, description: "", passed, weight, critical: false, stage });
    const stages = stagesOf({ episodeId: "e", scenarioId: "s", score: 0, passed: false, stats: { requests: 0, validationFailures: 0, submitAttempts: 0, loginFailures: 0, simulatedMinutes: 0 }, checks: [check("a", "1", true, 0.3), check("b", "1", false, 0.1), check("c", "2", true, 0.6)] });
    expect(stages.map((s) => [s.stage, s.passed, s.total])).toEqual([
      ["1", 1, 2],
      ["2", 1, 1],
    ]);
    expect(stages[0]!.score).toBeCloseTo(0.75, 6);
    expect(stages[1]!.score).toBe(1);
  });
});

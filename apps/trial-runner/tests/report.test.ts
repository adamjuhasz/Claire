import { describe, expect, it } from "vitest";
import { plan } from "../src/eval.ts";
import { resolveModels } from "../src/models.ts";
import { renderMarkdown, summarize, wilson } from "../src/report.ts";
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
    sessions: [{ n: 1, startedAt: "", endedAt: "", reasons: [], outcome: "complete", message: "", turns: 10, browserSteps: 8, questions: 0, usage: { inputTokens: 1000, outputTokens: 100, cacheReadTokens: 0, cacheWriteTokens: 0, costUsd: 0.1 }, durationMs: 60_000 }],
    turns: 10,
    browserSteps: 8,
    questions: 0,
    usage: { inputTokens: 1000, outputTokens: 100, cacheReadTokens: 0, cacheWriteTokens: 0, costUsd: 0.1 },
    wallMs: 60_000,
    simulatedDays: 0,
    sessionCapHit: false,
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

  it("keeps task trials, whole processes and free requests apart, and counts old results as requests", () => {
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
    expect(text).toContain("## By way of running");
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

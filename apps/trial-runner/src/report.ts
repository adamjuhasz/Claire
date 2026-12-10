/** Turns a pile of trial results into tables a person can compare models and page views with. */
import type { TrialResult } from "./trial.ts";

export interface Cell {
  scenarioId: string;
  model: string;
  view: string;
  /** Trials that ran and were scored. */
  n: number;
  /** Trials that could not be run to the end (provider down, browser would not start). Not in `n`. */
  errors: number;
  passed: number;
  passRate: number;
  /** 95% Wilson interval for the pass rate. */
  passLow: number;
  passHigh: number;
  meanScore: number;
  meanTurns: number;
  meanBrowserSteps: number;
  meanQuestions: number;
  meanSessions: number;
  meanCostUsd: number;
  meanInputTokens: number;
  meanOutputTokens: number;
  meanWallMinutes: number;
  /** Share of scored trials in which each stage passed all its checks, for long scenarios. */
  stages: Array<{ stage: string; cleanRate: number; meanScore: number }>;
  /** The checks that failed most often, with the number of trials they failed in. */
  topFailures: Array<{ id: string; count: number }>;
}

/** The Wilson score interval: a fair range for a pass rate from few runs. */
export function wilson(passed: number, n: number, z = 1.96): [number, number] {
  if (n === 0) return [0, 1];
  const p = passed / n;
  const denom = 1 + (z * z) / n;
  const centre = (p + (z * z) / (2 * n)) / denom;
  const half = (z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / denom;
  return [Math.max(0, centre - half), Math.min(1, centre + half)];
}

const mean = (values: number[]): number => (values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0);

function cell(key: { scenarioId: string; model: string; view: string }, trials: TrialResult[]): Cell {
  const scored = trials.filter((t) => t.status === "graded");
  const passed = scored.filter((t) => t.passed).length;
  const [low, high] = wilson(passed, scored.length);
  const failures = new Map<string, number>();
  for (const trial of scored) for (const id of trial.failedChecks) failures.set(id, (failures.get(id) ?? 0) + 1);
  const stageNames = [...new Set(scored.flatMap((t) => t.stages.map((s) => s.stage)))];
  return {
    ...key,
    n: scored.length,
    errors: trials.length - scored.length,
    passed,
    passRate: scored.length ? passed / scored.length : 0,
    passLow: low,
    passHigh: high,
    meanScore: mean(scored.map((t) => t.score)),
    meanTurns: mean(scored.map((t) => t.turns)),
    meanBrowserSteps: mean(scored.map((t) => t.browserSteps)),
    meanQuestions: mean(scored.map((t) => t.questions)),
    meanSessions: mean(scored.map((t) => t.sessions.length)),
    meanCostUsd: mean(scored.map((t) => t.usage.costUsd)),
    meanInputTokens: mean(scored.map((t) => t.usage.inputTokens + t.usage.cacheReadTokens + t.usage.cacheWriteTokens)),
    meanOutputTokens: mean(scored.map((t) => t.usage.outputTokens)),
    meanWallMinutes: mean(scored.map((t) => t.wallMs / 60_000)),
    stages:
      stageNames.length > 1
        ? stageNames.map((stage) => {
            const of = scored.map((t) => t.stages.find((s) => s.stage === stage)).filter((s) => s !== undefined);
            return { stage, cleanRate: mean(of.map((s) => (s.passed === s.total ? 1 : 0))), meanScore: mean(of.map((s) => s.score)) };
          })
        : [],
    topFailures: [...failures.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([id, count]) => ({ id, count })),
  };
}

function group(trials: TrialResult[], by: (t: TrialResult) => { scenarioId: string; model: string; view: string }): Cell[] {
  const groups = new Map<string, { key: { scenarioId: string; model: string; view: string }; trials: TrialResult[] }>();
  for (const trial of trials) {
    const key = by(trial);
    const name = `${key.scenarioId}\u0000${key.model}\u0000${key.view}`;
    const found = groups.get(name) ?? { key, trials: [] };
    found.trials.push(trial);
    groups.set(name, found);
  }
  return [...groups.values()].map((g) => cell(g.key, g.trials)).sort((a, b) => a.scenarioId.localeCompare(b.scenarioId) || a.model.localeCompare(b.model) || a.view.localeCompare(b.view));
}

export interface Summary {
  trials: number;
  errors: number;
  totalCostUsd: number;
  /** One row for each scenario, model and page view. */
  cells: Cell[];
  /** Each model over every scenario and view it ran. */
  byModel: Cell[];
  /** Each page view over every scenario and model it ran. */
  byView: Cell[];
  /** Each model with each page view, over every scenario. */
  byModelAndView: Cell[];
}

export function summarize(trials: TrialResult[]): Summary {
  return {
    trials: trials.length,
    errors: trials.filter((t) => t.status === "error").length,
    totalCostUsd: trials.reduce((sum, t) => sum + t.usage.costUsd, 0),
    cells: group(trials, (t) => ({ scenarioId: t.scenarioId, model: t.model, view: t.view })),
    byModel: group(trials, (t) => ({ scenarioId: "(all)", model: t.model, view: "(all)" })),
    byView: group(trials, (t) => ({ scenarioId: "(all)", model: "(all)", view: t.view })),
    byModelAndView: group(trials, (t) => ({ scenarioId: "(all)", model: t.model, view: t.view })),
  };
}

const pct = (x: number): string => `${Math.round(x * 100)}%`;
const k = (x: number): string => (x >= 1000 ? `${(x / 1000).toFixed(1)}k` : String(Math.round(x)));

function table(cells: Cell[], columns: Array<"scenario" | "model" | "view">): string {
  const head = [...columns, "runs", "pass", "95% range", "score", "turns", "steps", "asks", "sessions", "tokens in", "tokens out", "cost", "minutes", "errors"];
  const rows = cells.map((c) => [
    ...columns.map((col) => (col === "scenario" ? c.scenarioId : col === "model" ? c.model : c.view)),
    String(c.n),
    c.n ? `${pct(c.passRate)} (${c.passed}/${c.n})` : "-",
    c.n ? `${pct(c.passLow)} to ${pct(c.passHigh)}` : "-",
    c.meanScore.toFixed(2),
    c.meanTurns.toFixed(0),
    c.meanBrowserSteps.toFixed(0),
    c.meanQuestions.toFixed(1),
    c.meanSessions.toFixed(1),
    k(c.meanInputTokens),
    k(c.meanOutputTokens),
    `$${c.meanCostUsd.toFixed(3)}`,
    c.meanWallMinutes.toFixed(1),
    String(c.errors),
  ]);
  return [`| ${head.join(" | ")} |`, `| ${head.map(() => "---").join(" | ")} |`, ...rows.map((r) => `| ${r.join(" | ")} |`)].join("\n");
}

export function renderMarkdown(summary: Summary, title = "Eval results"): string {
  const parts = [
    `# ${title}`,
    `${summary.trials} trials, ${summary.errors} could not be run, $${summary.totalCostUsd.toFixed(2)} spent on models.`,
    "A trial passes when every critical check passes and the weighted score is 0.85 or more. The range is the 95% Wilson interval: with few runs it is wide, and two rows whose ranges overlap are not shown to differ. Figures other than pass and range are means over the trials that ran.",
  ];
  if (summary.byModel.length > 1) parts.push("## By model", table(summary.byModel, ["model"]));
  if (summary.byView.length > 1) parts.push("## By page view", table(summary.byView, ["view"]));
  if (summary.byModel.length > 1 && summary.byView.length > 1) parts.push("## By model and page view", table(summary.byModelAndView, ["model", "view"]));
  parts.push("## By scenario, model and page view", table(summary.cells, ["scenario", "model", "view"]));
  const staged = summary.cells.filter((c) => c.stages.length > 0);
  if (staged.length) {
    parts.push(
      "## Long scenarios, stage by stage",
      "The share of trials in which every check of the stage passed, then the mean score of the stage.",
      ...staged.map((c) => `- ${c.scenarioId}, ${c.model}, ${c.view}: ${c.stages.map((s) => `${s.stage} ${pct(s.cleanRate)} (${s.meanScore.toFixed(2)})`).join("; ")}`),
    );
  }
  const failing = summary.cells.filter((c) => c.topFailures.length > 0);
  if (failing.length) {
    parts.push("## Checks that failed most", ...failing.map((c) => `- ${c.scenarioId}, ${c.model}, ${c.view}: ${c.topFailures.map((f) => `${f.id} (${f.count}/${c.n})`).join(", ")}`));
  }
  return `${parts.join("\n\n")}\n`;
}

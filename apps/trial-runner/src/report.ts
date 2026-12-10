/** Turns a pile of trial results into tables a person can compare models and page views with. */
import { basename } from "node:path";
import { fieldKey, VERDICTS, type IssueKind, type Verdict } from "./teacher.ts";
import type { TrialResult } from "./trial.ts";

/** How the scored trials of a cell came out. The four add up to the cell's `n`. */
export interface Outcomes {
  passed: number;
  /** Failed, and the agent reported one of the task's own outcomes: it said the task had come to an end, and the grade says otherwise. The dangerous kind. */
  wrongResult: number;
  /** Failed, and the agent said it could not go on (`blocked`, `missing_information`). */
  stopped: number;
  /** Failed with no report, or failed a process, where there is no one report. */
  noReport: number;
}

/** What the teacher made of a cell's trials. */
export interface TeacherCell {
  /** Trials with a verdict. */
  reviewed: number;
  /** Scored trials with no verdict: no teacher was set, or its call failed. */
  unreviewed: number;
  verdicts: Record<Verdict, number>;
  /** Trials that passed the grade and that the teacher called flawed or harmful. */
  passedButFlawed: number;
  /** Trials that failed the grade and that the teacher called best or acceptable. */
  failedButSound: number;
  costUsd: number;
  /** The issues found in the most trials. */
  topIssues: Array<{ field: string; kind: IssueKind; where: string; severity: string; trials: number; what: string; better: string }>;
}

export interface Cell {
  scenarioId: string;
  model: string;
  view: string;
  /** What the trials were: `task`, `process`, or `(all)` in a row over both. Results from before trials ran through the workflow engine read `request`. */
  mode: string;
  /** Trials that ran and were scored. */
  n: number;
  /** Trials that could not be run to the end (provider down, browser would not start). Not in `n`. */
  errors: number;
  passed: number;
  passRate: number;
  /** 95% Wilson interval for the pass rate. */
  passLow: number;
  passHigh: number;
  outcomes: Outcomes;
  meanScore: number;
  meanTurns: number;
  meanBrowserSteps: number;
  meanQuestions: number;
  meanSessions: number;
  meanCostUsd: number;
  meanInputTokens: number;
  meanOutputTokens: number;
  meanWallMinutes: number;
  /** The middle trial and the one nine in ten stay under. */
  p50Turns: number;
  p90Turns: number;
  p90CostUsd: number;
  p90WallMinutes: number;
  /** Share of browser actions the browser could not carry out, over all scored trials. */
  failedStepRate: number;
  /** Sessions that broke and were run again, over all trials. */
  brokenSessions: number;
  teacher: TeacherCell;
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

/** The value a share `q` of the values stay at or under. */
export function quantile(values: number[], q: number): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.max(0, Math.ceil(q * sorted.length) - 1))]!;
}

type Key = Pick<Cell, "scenarioId" | "model" | "view" | "mode">;

/** Results written before trials ran through the workflow engine have no mode: the agent had the person's request and decided everything. */
const modeOf = (trial: TrialResult): string => trial.mode ?? "request";

const RANK = { minor: 0, major: 1, critical: 2 } as const;

function teacherCell(scored: TrialResult[]): TeacherCell {
  const verdicts = Object.fromEntries(VERDICTS.map((verdict) => [verdict, 0])) as Record<Verdict, number>;
  const out: TeacherCell = { reviewed: 0, unreviewed: 0, verdicts, passedButFlawed: 0, failedButSound: 0, costUsd: 0, topIssues: [] };
  const issues = new Map<string, TeacherCell["topIssues"][number]>();
  for (const trial of scored) {
    out.costUsd += trial.teacher?.costUsd ?? 0;
    const verdict = trial.teacher?.verdict;
    if (!verdict) {
      out.unreviewed += 1;
      continue;
    }
    out.reviewed += 1;
    verdicts[verdict] += 1;
    const sound = verdict === "best" || verdict === "acceptable";
    if (trial.passed && !sound) out.passedButFlawed += 1;
    if (!trial.passed && sound) out.failedButSound += 1;
    // An issue counts once for a trial, however many of its tasks it turned up in.
    const seen = new Set<string>();
    for (const call of trial.teacher?.reviews ?? []) {
      for (const issue of call.review?.issues ?? []) {
        // The teacher's own key for the field. Reviews from before there was one are counted by the field's name.
        const name = issue.field || fieldKey(issue.where);
        const found = issues.get(name) ?? { field: name, kind: issue.kind, where: issue.where, severity: issue.severity, trials: 0, what: issue.what, better: issue.better };
        // The worst case of an issue is the one shown.
        if (RANK[issue.severity] > RANK[found.severity as keyof typeof RANK]) Object.assign(found, { kind: issue.kind, where: issue.where, severity: issue.severity, what: issue.what, better: issue.better });
        if (!seen.has(name)) found.trials += 1;
        seen.add(name);
        issues.set(name, found);
      }
    }
  }
  out.topIssues = [...issues.values()].sort((a, b) => b.trials - a.trials || RANK[b.severity as keyof typeof RANK] - RANK[a.severity as keyof typeof RANK]).slice(0, 6);
  return out;
}

function cell(key: Key, trials: TrialResult[]): Cell {
  const scored = trials.filter((t) => t.status === "graded");
  const passed = scored.filter((t) => t.passed).length;
  const [low, high] = wilson(passed, scored.length);
  const failures = new Map<string, number>();
  for (const trial of scored) for (const id of trial.failedChecks) failures.set(id, (failures.get(id) ?? 0) + 1);
  const stageNames = [...new Set(scored.flatMap((t) => t.stages.map((s) => s.stage)))];
  const failed = scored.filter((t) => !t.passed);
  const steps = scored.reduce((sum, t) => sum + (t.steps?.total ?? 0), 0);
  return {
    ...key,
    n: scored.length,
    errors: trials.length - scored.length,
    passed,
    passRate: scored.length ? passed / scored.length : 0,
    passLow: low,
    passHigh: high,
    outcomes: {
      passed,
      wrongResult: failed.filter((t) => t.claim === "result").length,
      stopped: failed.filter((t) => t.claim === "stopped").length,
      noReport: failed.filter((t) => t.claim !== "result" && t.claim !== "stopped").length,
    },
    meanScore: mean(scored.map((t) => t.score)),
    meanTurns: mean(scored.map((t) => t.turns)),
    meanBrowserSteps: mean(scored.map((t) => t.browserSteps)),
    meanQuestions: mean(scored.map((t) => t.questions)),
    meanSessions: mean(scored.map((t) => t.sessions.length)),
    meanCostUsd: mean(scored.map((t) => t.usage.costUsd)),
    meanInputTokens: mean(scored.map((t) => t.usage.inputTokens + t.usage.cacheReadTokens + t.usage.cacheWriteTokens)),
    meanOutputTokens: mean(scored.map((t) => t.usage.outputTokens)),
    meanWallMinutes: mean(scored.map((t) => t.wallMs / 60_000)),
    p50Turns: quantile(scored.map((t) => t.turns), 0.5),
    p90Turns: quantile(scored.map((t) => t.turns), 0.9),
    p90CostUsd: quantile(scored.map((t) => t.usage.costUsd), 0.9),
    p90WallMinutes: quantile(scored.map((t) => t.wallMs / 60_000), 0.9),
    failedStepRate: steps ? scored.reduce((sum, t) => sum + (t.steps?.failed ?? 0), 0) / steps : 0,
    brokenSessions: trials.reduce((sum, t) => sum + (t.brokenSessions ?? 0), 0),
    teacher: teacherCell(scored),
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

function group(trials: TrialResult[], by: (t: TrialResult) => Key): Cell[] {
  const groups = new Map<string, { key: Key; trials: TrialResult[] }>();
  for (const trial of trials) {
    const key = by(trial);
    const name = `${key.scenarioId}\u0000${key.model}\u0000${key.view}\u0000${key.mode}`;
    const found = groups.get(name) ?? { key, trials: [] };
    found.trials.push(trial);
    groups.set(name, found);
  }
  return [...groups.values()].map((g) => cell(g.key, g.trials)).sort((a, b) => a.mode.localeCompare(b.mode) || a.scenarioId.localeCompare(b.scenarioId) || a.model.localeCompare(b.model) || a.view.localeCompare(b.view));
}

/** A trial the grade and the teacher read differently. */
export interface Disagreement {
  trial: string;
  scenarioId: string;
  model: string;
  view: string;
  passed: boolean;
  verdict: Verdict;
  /** The teacher's worst issue, or its summary when it named none. */
  why: string;
}

export interface Summary {
  trials: number;
  errors: number;
  totalCostUsd: number;
  /** What the teacher's reviews cost. Not part of `totalCostUsd`. */
  teacherCostUsd: number;
  /** One row for each scenario, model and page view, and each way it was run. */
  cells: Cell[];
  /** Task trials and processes, each over everything. */
  byMode: Cell[];
  /** Each model over every scenario and view it ran, task trials and processes apart. */
  byModel: Cell[];
  /** Each page view over every scenario and model it ran. */
  byView: Cell[];
  /** Each model with each page view, over every scenario. */
  byModelAndView: Cell[];
  /**
   * For each model and page view: the chance that every task passes when each
   * is done once, taken from the pass rate of each. This is what a person
   * meets, whose whole claim is a chain of tasks.
   */
  chains: Array<{ model: string; view: string; tasks: number; chance: number }>;
  disagreements: Disagreement[];
}

export function summarize(trials: TrialResult[]): Summary {
  const cells = group(trials, (t) => ({ scenarioId: t.scenarioId, model: t.model, view: t.view, mode: modeOf(t) }));
  const chains = new Map<string, { model: string; view: string; tasks: number; chance: number }>();
  for (const c of cells.filter((c) => c.mode === "task" && c.n > 0)) {
    const chain = chains.get(`${c.model}\u0000${c.view}`) ?? { model: c.model, view: c.view, tasks: 0, chance: 1 };
    chain.tasks += 1;
    chain.chance *= c.passRate;
    chains.set(`${c.model}\u0000${c.view}`, chain);
  }
  const disagreements: Disagreement[] = [];
  for (const trial of trials) {
    const verdict = trial.teacher?.verdict;
    if (trial.status !== "graded" || !verdict) continue;
    const sound = verdict === "best" || verdict === "acceptable";
    if (trial.passed === sound) continue;
    const reviews = trial.teacher!.reviews.flatMap((call) => (call.review ? [call.review] : []));
    const issue = reviews.flatMap((r) => r.issues).sort((a, b) => RANK[b.severity] - RANK[a.severity])[0];
    disagreements.push({
      trial: (trial as TrialResult & { id?: string }).id ?? basename(trial.dir),
      scenarioId: trial.scenarioId,
      model: trial.model,
      view: trial.view,
      passed: trial.passed,
      verdict,
      why: issue ? `${issue.where}: ${issue.what}` : (reviews[0]?.summary ?? ""),
    });
  }
  return {
    trials: trials.length,
    errors: trials.filter((t) => t.status === "error").length,
    totalCostUsd: trials.reduce((sum, t) => sum + t.usage.costUsd, 0),
    teacherCostUsd: trials.reduce((sum, t) => sum + (t.teacher?.costUsd ?? 0), 0),
    cells,
    byMode: group(trials, (t) => ({ scenarioId: "(all)", model: "(all)", view: "(all)", mode: modeOf(t) })),
    // A task trial and a whole process are different measures, so a model's row never mixes them.
    byModel: group(trials, (t) => ({ scenarioId: "(all)", model: t.model, view: "(all)", mode: modeOf(t) })),
    byView: group(trials, (t) => ({ scenarioId: "(all)", model: "(all)", view: t.view, mode: modeOf(t) })),
    byModelAndView: group(trials, (t) => ({ scenarioId: "(all)", model: t.model, view: t.view, mode: modeOf(t) })),
    chains: [...chains.values()],
    disagreements,
  };
}

const MODE_NOTES: Record<string, string> = {
  task: "Each trial is one defined browser task, handed straight to the browser agent: it gets the person's whole file and what to do, works the site in one session, and ends with a report. No workflow is involved. The grade reads the report and the state of the site.",
  process: "Each trial is a whole leave process over weeks, driven by the workflow engine, which hands the browser agent one defined task at a time. The grade reads the state of the site and what the person was told.",
  request: "Results from before trials ran through the workflow engine: the agent had the person's request in their own words and decided what to do, and when. Trials are no longer run this way.",
};

const pct = (x: number): string => `${Math.round(x * 100)}%`;
/** A share that must not round to a clean 0% or 100% when it is not one. */
const fine = (x: number): string => (x === 0 ? "0%" : x === 1 ? "100%" : x < 0.005 ? "<0.5%" : x > 0.995 ? ">99.5%" : `${(x * 100).toFixed(x < 0.1 || x > 0.9 ? 1 : 0)}%`);
const k = (x: number): string => (x >= 1000 ? `${(x / 1000).toFixed(1)}k` : String(Math.round(x)));
const one = (text: string, most = 220): string => {
  const flat = text.replace(/\s+/g, " ").replace(/\|/g, "/").trim();
  return flat.length > most ? `${flat.slice(0, most)}...` : flat;
};

type Column = "mode" | "scenario" | "model" | "view";
const lead = (c: Cell, columns: Column[]): string[] => columns.map((col) => (col === "mode" ? c.mode : col === "scenario" ? c.scenarioId : col === "model" ? c.model : c.view));
const grid = (head: string[], rows: string[][]): string => [`| ${head.join(" | ")} |`, `| ${head.map(() => "---").join(" | ")} |`, ...rows.map((r) => `| ${r.join(" | ")} |`)].join("\n");

function table(cells: Cell[], columns: Column[]): string {
  const head = [...columns, "runs", "pass", "95% range", "score", "turns", "steps", "asks", "sessions", "tokens in", "tokens out", "cost", "minutes", "errors"];
  const rows = cells.map((c) => [
    ...lead(c, columns),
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
  return grid(head, rows);
}

function reliabilityTable(cells: Cell[], columns: Column[]): string {
  const head = [...columns, "runs", "pass", "95% range", "wrong result", "stopped", "no report", "failed steps", "broken sessions", "turns p50 / p90", "cost p90", "minutes p90"];
  const rows = cells.map((c) => [
    ...lead(c, columns),
    String(c.n),
    c.n ? `${fine(c.passRate)} (${c.passed}/${c.n})` : "-",
    c.n ? `${pct(c.passLow)} to ${pct(c.passHigh)}` : "-",
    String(c.outcomes.wrongResult),
    String(c.outcomes.stopped),
    String(c.outcomes.noReport),
    fine(c.failedStepRate),
    String(c.brokenSessions),
    `${c.p50Turns} / ${c.p90Turns}`,
    `$${c.p90CostUsd.toFixed(3)}`,
    c.p90WallMinutes.toFixed(1),
  ]);
  return grid(head, rows);
}

function teacherTable(cells: Cell[], columns: Column[]): string {
  const head = [...columns, "reviewed", ...VERDICTS, "no review", "passed but flawed", "failed but sound", "teacher cost a trial"];
  const rows = cells.map((c) => [
    ...lead(c, columns),
    String(c.teacher.reviewed),
    ...VERDICTS.map((verdict) => String(c.teacher.verdicts[verdict])),
    String(c.teacher.unreviewed),
    String(c.teacher.passedButFlawed),
    String(c.teacher.failedButSound),
    c.n ? `$${(c.teacher.costUsd / c.n).toFixed(3)}` : "-",
  ]);
  return grid(head, rows);
}

export function renderMarkdown(summary: Summary, title = "Eval results"): string {
  const reviewed = summary.cells.some((c) => c.teacher.reviewed > 0);
  const parts = [
    `# ${title}`,
    `${summary.trials} trials, ${summary.errors} could not be run, $${summary.totalCostUsd.toFixed(2)} spent on the models under test${summary.teacherCostUsd > 0 ? `, $${summary.teacherCostUsd.toFixed(2)} on the teacher` : ""}.`,
    "A trial passes when every critical check passes and the weighted score is 0.85 or more. The range is the 95% Wilson interval: with few runs it is wide, and two rows whose ranges overlap are not shown to differ. Figures other than pass and range are means over the trials that ran.",
  ];
  const modes = summary.byMode.length > 1;
  const first: Array<"mode"> = modes ? ["mode"] : [];
  if (summary.byMode.length === 1) parts.push(MODE_NOTES[summary.byMode[0]!.mode] ?? "");
  else parts.push("## Tasks and processes", Object.entries(MODE_NOTES).filter(([mode]) => summary.byMode.some((c) => c.mode === mode)).map(([mode, note]) => `- \`${mode}\`: ${note}`).join("\n"), table(summary.byMode, ["mode"]));
  if (summary.byModel.length > 1) parts.push("## By model", table(summary.byModel, [...first, "model"]));
  if (summary.byView.length > 1) parts.push("## By page view", table(summary.byView, [...first, "view"]));
  if (new Set(summary.byModel.map((c) => c.model)).size > 1 && new Set(summary.byView.map((c) => c.view)).size > 1) parts.push("## By model and page view", table(summary.byModelAndView, [...first, "model", "view"]));
  parts.push("## By scenario, model and page view", table(summary.cells, [...first, "scenario", "model", "view"]));

  parts.push(
    "## Reliability",
    [
      "How the same work comes out when it is done again and again. With few runs these figures say little: the range tells how little.",
      "- `wrong result`: the trial failed, and the agent reported that the task had come to an end. Nobody would know to look. This is the figure to drive to zero.",
      "- `stopped`: the trial failed, and the agent said it could not go on. A person can pick that up.",
      "- `no report`: the trial failed and the agent gave no report at all (it ran out of turns or time, or stopped in plain words). For a process: the trial failed.",
      "- `failed steps`: the share of browser actions the browser could not carry out, such as a click on something from an older view of the page.",
      "- `broken sessions`: sessions that broke for a reason that is not the model's (the provider could not be reached) and were run again.",
    ].join("\n"),
    reliabilityTable(summary.byModelAndView, [...first, "model", "view"]),
  );
  if (summary.chains.some((c) => c.tasks > 1)) {
    parts.push(
      "A person's claim is a chain of tasks, and it holds only if every one does. The chance that every task passes when each is done once, from the pass rate of each:",
      grid(["model", "view", "tasks", "all pass"], summary.chains.filter((c) => c.tasks > 1).map((c) => [c.model, c.view, String(c.tasks), fine(c.chance)])),
    );
  }
  const shaky = summary.cells.filter((c) => c.n > 0 && c.passed < c.n);
  if (shaky.length) parts.push("### Scenarios that did not pass every time", reliabilityTable(shaky, [...first, "scenario", "model", "view"]));

  if (reviewed) {
    parts.push(
      "## Teacher review",
      [
        "A teacher model read each task's work when it was done: the task as the agent got it, every browser action, the site's back-end records before and after, and the agent's report. It was not shown the grade. It judged as an expert who puts the person asking for benefits first: is every value right, was the best truthful answer given, is the report true.",
        "- `best`: an expert would have done the same. `acceptable`: correct, and short of the best in a way that costs the person little. `flawed`: something wrong, missing or against the person's interest. `harmful`: a false statement filed, harm that is hard to undo, or a report of a success that did not happen.",
        "- A process trial has a review for each task; its verdict is the worst of them.",
        "- `passed but flawed` and `failed but sound` are where the grade and the teacher part ways. Each is worth a person's look: the grade may lack a check, or the teacher may be wrong.",
      ].join("\n"),
      teacherTable(summary.byModelAndView, [...first, "model", "view"]),
    );
    const found = summary.cells.filter((c) => c.teacher.topIssues.length > 0);
    if (found.length) {
      parts.push(
        "### What the teacher found most",
        ...found.map(
          (c) =>
            `**${c.scenarioId}, ${c.model}, ${c.view}${modes ? `, ${c.mode}` : ""}** (${VERDICTS.map((verdict) => `${c.teacher.verdicts[verdict]} ${verdict}`).join(", ")})\n${c.teacher.topIssues
              .map((issue) => `- \`${issue.field}\` in ${issue.trials} of ${c.teacher.reviewed} (${issue.severity}, ${issue.kind}): ${one(issue.what)}${issue.better ? ` Better: ${one(issue.better)}` : ""}`)
              .join("\n")}`,
        ),
      );
    }
    if (summary.disagreements.length) {
      parts.push(
        "### Where the grade and the teacher disagree",
        grid(["trial", "grade", "teacher", "why"], summary.disagreements.slice(0, 40).map((d) => [d.trial, d.passed ? "pass" : "fail", d.verdict, one(d.why)])),
        ...(summary.disagreements.length > 40 ? [`${summary.disagreements.length - 40} more are in summary.json.`] : []),
      );
    }
  }

  const staged = summary.cells.filter((c) => c.stages.length > 0);
  if (staged.length) {
    parts.push(
      "## Long scenarios, stage by stage",
      "The share of trials in which every check of the stage passed, then the mean score of the stage.",
      ...staged.map((c) => `- ${c.scenarioId}, ${c.model}, ${c.view}${modes ? `, ${c.mode}` : ""}: ${c.stages.map((s) => `${s.stage} ${pct(s.cleanRate)} (${s.meanScore.toFixed(2)})`).join("; ")}`),
    );
  }
  const failing = summary.cells.filter((c) => c.topFailures.length > 0);
  if (failing.length) {
    parts.push("## Checks that failed most", ...failing.map((c) => `- ${c.scenarioId}, ${c.model}, ${c.view}${modes ? `, ${c.mode}` : ""}: ${c.topFailures.map((f) => `${f.id} (${f.count}/${c.n})`).join(", ")}`));
  }
  return `${parts.join("\n\n")}\n`;
}

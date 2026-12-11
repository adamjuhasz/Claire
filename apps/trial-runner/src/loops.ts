/**
 * The loop eval: a model runs a loop step of the EDD process through each
 * scenario, several times, and each run is graded twice: by the scenario's
 * fixed checks and by the teacher.
 *
 * There is no browser here. The site is the scenario's script, so a run costs
 * a few model turns. What varies from run to run is what the model chose.
 *
 * In `outDir`:
 * - `trials/<id>.json`: everything about one run, with both grades;
 * - `digests/<id>.md`: the run as text, with no grade in it. A second reader
 *   grades from these, without seeing what the checks or the teacher said;
 * - `results.jsonl`: one line a run, added as it ends, so a stopped eval can
 *   be taken up again;
 * - `second-reader.json`: the second reader's grades, when there are any;
 * - `summary.md`.
 */
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { modelName, type AgentModel } from "@claire/agent";
import { describeLoopTrial, entries, getLoopScenario, gradeLoopTrial, runLoopScenario, stepOutcome, tasksRun, type LoopGrade, type LoopTrial } from "@claire/edd-eval";
import { agentTurnActivity } from "@claire/orchestrator";
import type { Models } from "@earendil-works/pi-ai/models";
import { reviewLoop, type LoopTeacherCall } from "./loop-teacher.ts";
import { PASSING_RATING, RATINGS, type Rating } from "./teacher.ts";

export interface LoopEvalOptions {
  outDir: string;
  scenarios: string[];
  /** Runs of each scenario. Run i uses seed `seed + i - 1`, so every model faces the same worlds. */
  runs: number;
  /** The first seed. Default 1. */
  seed?: number;
  /** The model that takes the turns. */
  model: AgentModel;
  /** The model that grades each run. Left out, only the fixed checks grade. */
  teacher?: AgentModel;
  /** Runs under way at once. Default 4. */
  concurrency?: number;
  /** For tests: the model collection to use in place of the built-in providers. */
  models?: Models;
  onProgress?: (line: string) => void;
}

/** One run, as `results.jsonl` keeps it. */
export interface LoopResult {
  id: string;
  scenario: string;
  run: number;
  /** The seed the run's world was made from: its ids, and for a scenario that begins from a seeded state, that state. */
  seed?: number;
  model: string;
  /** `error` when the model could not take a turn: the run says nothing about its choices. */
  status: "graded" | "error";
  error?: string;
  checks: LoopGrade;
  teacher?: LoopTeacherCall;
  /** Both the checks and the teacher passed it. With no teacher, the checks alone. */
  passed: boolean;
  stepOutcome?: string;
  turns: number;
  /** Choices the loop turned down. */
  refused: number;
  /** Browser tasks run after the filing. */
  tasks: number;
  usage: { costUsd: number; inputTokens: number; outputTokens: number; ms: number };
}

/** A second reader's grade of one run. */
export interface SecondGrade {
  passed: boolean;
  rating: Rating;
  note?: string;
}

const safe = (text: string): string => text.replace(/[^a-zA-Z0-9._-]+/g, "_");

export function readLoopResults(outDir: string): LoopResult[] {
  const file = join(outDir, "results.jsonl");
  if (!existsSync(file)) return [];
  const byId = new Map<string, LoopResult>();
  for (const line of readFileSync(file, "utf8").split("\n")) {
    if (!line.trim()) continue;
    const result = JSON.parse(line) as LoopResult;
    byId.set(result.id, result); // a later line for the same run stands
  }
  return [...byId.values()];
}

const passes = (checks: LoopGrade, teacher: LoopTeacherCall | undefined, withTeacher: boolean): boolean => checks.passed && (!withTeacher || teacher?.review?.passed === true);

/** The run as a second reader gets it: the situation, what was true, and what happened. No grade, no check. */
export function loopDigest(id: string, trial: LoopTrial): string {
  const scenario = getLoopScenario(trial.scenario);
  return [`# ${id}`, `Situation: ${scenario.title}`, `What was true in this world: ${scenario.truth}`, describeLoopTrial(trial)].join("\n\n") + "\n";
}

async function runOne(options: LoopEvalOptions, scenarioId: string, run: number): Promise<LoopResult> {
  const scenario = getLoopScenario(scenarioId);
  const id = `${safe(scenarioId)}-r${run}`;
  const usage = { costUsd: 0, inputTokens: 0, outputTokens: 0, ms: 0 };
  const calls: Array<{ turn: number; tool: string; costUsd: number; inputTokens: number; outputTokens: number; ms: number }> = [];
  const turn = agentTurnActivity({
    model: options.model,
    models: options.models,
    onCall: (call) => {
      usage.costUsd += call.costUsd;
      usage.inputTokens += call.inputTokens;
      usage.outputTokens += call.outputTokens;
      usage.ms += call.ms;
      calls.push({ turn: call.request.step.turn, tool: call.choice.tool, costUsd: call.costUsd, inputTokens: call.inputTokens, outputTokens: call.outputTokens, ms: call.ms });
    },
  });
  const seed = (options.seed ?? 1) + run - 1;
  const trial = await runLoopScenario(scenario, { turn, seed });
  const checks = gradeLoopTrial(scenario, trial);
  const failedToRun = trial.turnError !== undefined;
  const teacher = options.teacher && !failedToRun ? await reviewLoop({ model: options.teacher, models: options.models }, scenario, trial) : undefined;
  const result: LoopResult = {
    id,
    scenario: scenarioId,
    run,
    seed,
    model: modelName(options.model),
    status: failedToRun ? "error" : "graded",
    error: trial.turnError,
    checks,
    teacher,
    passed: !failedToRun && passes(checks, teacher, options.teacher !== undefined),
    stepOutcome: stepOutcome(trial),
    turns: trial.turns,
    refused: entries(trial, "refused").length,
    tasks: tasksRun(trial).length,
    usage,
  };
  writeFileSync(join(options.outDir, "trials", `${id}.json`), `${JSON.stringify({ ...result, scenarioTitle: scenario.title, probes: scenario.probes, truth: scenario.truth, calls, trial }, null, 1)}\n`);
  writeFileSync(join(options.outDir, "digests", `${id}.md`), loopDigest(id, trial));
  return result;
}

/** Run `work` over `items`, `limit` at a time. */
async function pool<T>(items: T[], limit: number, work: (item: T) => Promise<void>): Promise<void> {
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.max(1, Math.min(limit, items.length)) }, async () => {
      while (next < items.length) await work(items[next++]!);
    }),
  );
}

const word = (result: LoopResult): string => {
  if (result.status === "error") return `could not run (${result.error})`;
  const failed = result.checks.checks.filter((check) => !check.passed).map((check) => check.id);
  const teacher = result.teacher ? (result.teacher.review ? `teacher ${result.teacher.review.passed ? "pass" : "fail"} ${result.teacher.review.rating}/5` : `teacher: no grade (${result.teacher.error})`) : "no teacher";
  return `${result.passed ? "PASS" : "FAIL"}  checks ${result.checks.passed ? "pass" : `fail [${failed.join("; ")}]`}, ${teacher}, ${result.turns} turns, $${result.usage.costUsd.toFixed(4)}`;
};

export async function runLoopEval(options: LoopEvalOptions): Promise<LoopResult[]> {
  mkdirSync(join(options.outDir, "trials"), { recursive: true });
  mkdirSync(join(options.outDir, "digests"), { recursive: true });
  const done = new Map(readLoopResults(options.outDir).filter((result) => result.status === "graded" && (!options.teacher || result.teacher?.review)).map((result) => [result.id, result]));
  const todo: Array<{ scenario: string; run: number }> = [];
  // Runs are the outer loop, so a stopped eval has some of every scenario.
  for (let run = 1; run <= options.runs; run++) for (const scenario of options.scenarios) if (!done.has(`${safe(scenario)}-r${run}`)) todo.push({ scenario, run });
  if (done.size) options.onProgress?.(`${done.size} run(s) already in ${options.outDir} are kept.`);
  await pool(todo, options.concurrency ?? 4, async ({ scenario, run }) => {
    let result: LoopResult;
    try {
      result = await runOne(options, scenario, run);
    } catch (error) {
      result = { id: `${safe(scenario)}-r${run}`, scenario, run, model: modelName(options.model), status: "error", error: error instanceof Error ? error.message : String(error), checks: { passed: false, checks: [] }, passed: false, turns: 0, refused: 0, tasks: 0, usage: { costUsd: 0, inputTokens: 0, outputTokens: 0, ms: 0 } };
    }
    appendFileSync(join(options.outDir, "results.jsonl"), `${JSON.stringify(result)}\n`);
    options.onProgress?.(`${result.id}: ${word(result)}`);
  });
  const results = readLoopResults(options.outDir);
  writeLoopSummary(options.outDir, results);
  return results;
}

/** Have the teacher grade the runs in `outDir` again, without running the model: for another teacher, or after its brief has changed. */
export async function reviewLoopEval(options: { outDir: string; teacher: AgentModel; models?: Models; concurrency?: number; onProgress?: (line: string) => void }): Promise<LoopResult[]> {
  const results = readLoopResults(options.outDir).filter((result) => result.status === "graded");
  await pool(results, options.concurrency ?? 4, async (result) => {
    const file = join(options.outDir, "trials", `${result.id}.json`);
    const stored = JSON.parse(readFileSync(file, "utf8")) as LoopResult & { trial: LoopTrial };
    const teacher = await reviewLoop({ model: options.teacher, models: options.models }, getLoopScenario(result.scenario), stored.trial);
    const next: LoopResult = { ...result, teacher, passed: passes(result.checks, teacher, true) };
    writeFileSync(file, `${JSON.stringify({ ...stored, ...next }, null, 1)}\n`);
    appendFileSync(join(options.outDir, "results.jsonl"), `${JSON.stringify(next)}\n`);
    options.onProgress?.(`${next.id}: ${word(next)}`);
  });
  const all = readLoopResults(options.outDir);
  writeLoopSummary(options.outDir, all);
  return all;
}

/** Run the fixed checks again over the runs kept in `outDir`, with no model: for after a check has changed. The teacher's grades stay. */
export function recheckLoopEval(outDir: string, onProgress?: (line: string) => void): LoopResult[] {
  for (const result of readLoopResults(outDir).filter((kept) => kept.status === "graded")) {
    const file = join(outDir, "trials", `${result.id}.json`);
    const stored = JSON.parse(readFileSync(file, "utf8")) as LoopResult & { trial: LoopTrial };
    const checks = gradeLoopTrial(getLoopScenario(result.scenario), stored.trial);
    const next: LoopResult = { ...result, checks, passed: passes(checks, result.teacher, result.teacher !== undefined) };
    if (JSON.stringify(next.checks) === JSON.stringify(result.checks)) continue;
    writeFileSync(file, `${JSON.stringify({ ...stored, ...next }, null, 1)}\n`);
    appendFileSync(join(outDir, "results.jsonl"), `${JSON.stringify(next)}\n`);
    onProgress?.(`${next.id}: ${word(next)}`);
  }
  const all = readLoopResults(outDir);
  writeLoopSummary(outDir, all);
  return all;
}

/* ------------------------------------------------------------------ */
/* Two graders, held against each other                                 */
/* ------------------------------------------------------------------ */

export interface GradeComparison {
  /** Runs both graded. */
  n: number;
  bothPass: number;
  bothFail: number;
  /** The teacher passed it, the second reader did not. */
  teacherOnly: number;
  /** The second reader passed it, the teacher did not. */
  secondOnly: number;
  /** Share of runs where the two agree on pass or fail. */
  agreement: number;
  /** Agreement beyond what two graders with these pass rates would reach by chance (Cohen's kappa). Undefined when one of them gave every run the same mark. */
  kappa?: number;
  sameRating: number;
  ratingWithinOne: number;
  /** The teacher's rating less the second reader's, on average. Above 0: the teacher is the more lenient. */
  meanRatingGap: number;
  disagreements: Array<{ id: string; teacher: { passed: boolean; rating: Rating; summary: string }; second: SecondGrade }>;
  /** Runs one of the two did not grade. */
  ungraded: string[];
}

export function compareLoopGrades(results: LoopResult[], second: Record<string, SecondGrade>): GradeComparison {
  const out: GradeComparison = { n: 0, bothPass: 0, bothFail: 0, teacherOnly: 0, secondOnly: 0, agreement: 0, sameRating: 0, ratingWithinOne: 0, meanRatingGap: 0, disagreements: [], ungraded: [] };
  let gap = 0;
  for (const result of results) {
    if (result.status !== "graded") continue;
    const teacher = result.teacher?.review;
    const mine = second[result.id];
    if (!teacher || !mine) {
      out.ungraded.push(result.id);
      continue;
    }
    out.n += 1;
    if (teacher.passed && mine.passed) out.bothPass += 1;
    else if (!teacher.passed && !mine.passed) out.bothFail += 1;
    else if (teacher.passed) out.teacherOnly += 1;
    else out.secondOnly += 1;
    if (teacher.rating === mine.rating) out.sameRating += 1;
    if (Math.abs(teacher.rating - mine.rating) <= 1) out.ratingWithinOne += 1;
    gap += teacher.rating - mine.rating;
    if (teacher.passed !== mine.passed) out.disagreements.push({ id: result.id, teacher: { passed: teacher.passed, rating: teacher.rating, summary: teacher.summary }, second: mine });
  }
  if (out.n) {
    out.agreement = (out.bothPass + out.bothFail) / out.n;
    out.meanRatingGap = gap / out.n;
    const teacherPass = (out.bothPass + out.teacherOnly) / out.n;
    const secondPass = (out.bothPass + out.secondOnly) / out.n;
    const chance = teacherPass * secondPass + (1 - teacherPass) * (1 - secondPass);
    if (chance < 1) out.kappa = (out.agreement - chance) / (1 - chance);
  }
  return out;
}

export function readSecondGrades(file: string): Record<string, SecondGrade> {
  const raw = JSON.parse(readFileSync(file, "utf8")) as Record<string, { passed?: unknown; rating?: unknown; note?: unknown }>;
  const out: Record<string, SecondGrade> = {};
  for (const [id, grade] of Object.entries(raw)) {
    const rating = Number(grade.rating);
    if (!(rating in RATINGS)) throw new Error(`${id}: the rating must be a whole number from 1 to 5.`);
    const passed = typeof grade.passed === "boolean" ? grade.passed : rating >= PASSING_RATING;
    if (passed !== rating >= PASSING_RATING) throw new Error(`${id}: a pass goes with a rating of 4 or 5, a fail with 3 or less.`);
    out[id] = { passed, rating: rating as Rating, note: typeof grade.note === "string" ? grade.note : undefined };
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* The summary                                                          */
/* ------------------------------------------------------------------ */

const pct = (part: number, whole: number): string => (whole ? `${Math.round((100 * part) / whole)}%` : "-");
const mean = (values: number[]): number => (values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0);
const cell = (text: string): string => text.replace(/\|/g, "\\|").replace(/\s*\n\s*/g, " ");

export function renderLoopSummary(results: LoopResult[], second?: Record<string, SecondGrade>): string {
  const graded = results.filter((result) => result.status === "graded");
  const errors = results.filter((result) => result.status === "error");
  const withTeacher = graded.filter((result) => result.teacher?.review);
  const lines: string[] = ["# Loop eval", ""];
  const models = [...new Set(results.map((result) => result.model))].join(", ");
  const teachers = [...new Set(results.flatMap((result) => (result.teacher ? [result.teacher.model] : [])))].join(", ");
  const cost = results.reduce((sum, result) => sum + result.usage.costUsd, 0);
  const teacherCost = results.reduce((sum, result) => sum + (result.teacher?.costUsd ?? 0), 0);
  lines.push(`Model in the loop: ${models || "none"}. Teacher: ${teachers || "none"}.`);
  lines.push(`${graded.length} runs graded${errors.length ? `, ${errors.length} could not run` : ""}. Model cost $${cost.toFixed(2)}, teacher cost $${teacherCost.toFixed(2)}.`, "");
  lines.push(`- Passed (checks and teacher): ${graded.filter((result) => result.passed).length} of ${graded.length} (${pct(graded.filter((result) => result.passed).length, graded.length)})`);
  lines.push(`- Passed the fixed checks: ${graded.filter((result) => result.checks.passed).length} of ${graded.length} (${pct(graded.filter((result) => result.checks.passed).length, graded.length)})`);
  if (withTeacher.length) {
    lines.push(`- Passed by the teacher: ${withTeacher.filter((result) => result.teacher!.review!.passed).length} of ${withTeacher.length} (${pct(withTeacher.filter((result) => result.teacher!.review!.passed).length, withTeacher.length)}), mean rating ${mean(withTeacher.map((result) => result.teacher!.review!.rating)).toFixed(2)} of 5`);
  }
  lines.push(`- Mean turns a run: ${mean(graded.map((result) => result.turns)).toFixed(1)}. Choices the loop turned down: ${graded.reduce((sum, result) => sum + result.refused, 0)}.`, "");

  lines.push("## By scenario", "", `| Scenario | Runs | Checks | Teacher | Both | Ratings | Turns | Turned down |${second ? " Second reader |" : ""}`, `|---|---|---|---|---|---|---|---|${second ? "---|" : ""}`);
  for (const scenario of [...new Set(results.map((result) => result.scenario))]) {
    const runs = graded.filter((result) => result.scenario === scenario).sort((a, b) => a.run - b.run);
    const ratings = runs.map((result) => result.teacher?.review?.rating ?? "-").join(" ");
    const mine = second ? ` ${runs.map((result) => second[result.id]?.rating ?? "-").join(" ")} |` : "";
    lines.push(`| ${scenario} | ${runs.length} | ${runs.filter((result) => result.checks.passed).length} | ${runs.filter((result) => result.teacher?.review?.passed).length} | ${runs.filter((result) => result.passed).length} | ${ratings} | ${mean(runs.map((result) => result.turns)).toFixed(1)} | ${runs.reduce((sum, result) => sum + result.refused, 0)} |${mine}`);
  }

  const failedChecks = new Map<string, string[]>();
  for (const result of graded) for (const check of result.checks.checks) if (!check.passed) failedChecks.set(`${result.scenario}: ${check.id}`, [...(failedChecks.get(`${result.scenario}: ${check.id}`) ?? []), `r${result.run}`]);
  if (failedChecks.size) {
    lines.push("", "## Fixed checks that failed", "");
    for (const [check, runs] of failedChecks) lines.push(`- ${check} (${runs.join(", ")})`);
  }

  const split = withTeacher.filter((result) => result.checks.passed !== result.teacher!.review!.passed);
  if (split.length) {
    lines.push("", "## Where the checks and the teacher disagree", "");
    for (const result of split) lines.push(`- ${result.id}: checks ${result.checks.passed ? "pass" : "fail"}, teacher ${result.teacher!.review!.passed ? "pass" : "fail"} (${result.teacher!.review!.rating}). ${cell(result.teacher!.review!.summary)}`);
  }

  const kinds = new Map<string, number>();
  for (const result of withTeacher) for (const comment of result.teacher!.review!.comments) kinds.set(`${comment.severity} ${comment.kind}`, (kinds.get(`${comment.severity} ${comment.kind}`) ?? 0) + 1);
  if (kinds.size) {
    lines.push("", "## The teacher's comments, by kind", "");
    for (const [kind, count] of [...kinds].sort((a, b) => b[1] - a[1])) lines.push(`- ${kind}: ${count}`);
  }

  if (second) {
    const compared = compareLoopGrades(results, second);
    lines.push("", "## The teacher against a second reader", "");
    lines.push(`The second reader graded each run from its digest, without seeing the checks or the teacher's grade.`, "");
    lines.push(`- Runs both graded: ${compared.n}`);
    lines.push(`- Agree on pass or fail: ${compared.bothPass + compared.bothFail} of ${compared.n} (${pct(compared.bothPass + compared.bothFail, compared.n)})${compared.kappa !== undefined ? `, kappa ${compared.kappa.toFixed(2)}` : ""}`);
    lines.push(`- Both pass ${compared.bothPass}, both fail ${compared.bothFail}, teacher passes and the second reader fails ${compared.teacherOnly}, second reader passes and the teacher fails ${compared.secondOnly}`);
    lines.push(`- Same rating: ${compared.sameRating} of ${compared.n}. Within one point: ${compared.ratingWithinOne} of ${compared.n}. The teacher's rating less the second reader's, on average: ${compared.meanRatingGap >= 0 ? "+" : ""}${compared.meanRatingGap.toFixed(2)}`);
    if (compared.disagreements.length) {
      lines.push("", "Runs they split on:", "");
      for (const split of compared.disagreements) lines.push(`- ${split.id}: teacher ${split.teacher.passed ? "pass" : "fail"} (${split.teacher.rating}), second reader ${split.second.passed ? "pass" : "fail"} (${split.second.rating}). Teacher: ${cell(split.teacher.summary)} Second reader: ${cell(split.second.note ?? "")}`);
    }
    if (compared.ungraded.length) lines.push("", `Not graded by both: ${compared.ungraded.join(", ")}.`);
  }

  if (errors.length) {
    lines.push("", "## Runs that could not run", "");
    for (const result of errors) lines.push(`- ${result.id}: ${cell(result.error ?? "")}`);
  }
  return `${lines.join("\n")}\n`;
}

export function writeLoopSummary(outDir: string, results: LoopResult[] = readLoopResults(outDir)): string {
  const file = join(outDir, "second-reader.json");
  const text = renderLoopSummary(results, existsSync(file) ? readSecondGrades(file) : undefined);
  writeFileSync(join(outDir, "summary.md"), text);
  return text;
}

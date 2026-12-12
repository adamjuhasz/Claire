/**
 * An eval: every scenario with every model and every page view, a number of
 * runs each. Each finished trial is added to `results.jsonl` at once, so a run
 * that is stopped half way can be taken up again without paying twice.
 */
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { AgentModel, PageView, SessionOptions } from "@claire/agent";
import type { CodeMeaning, GymClient } from "@claire/gym-protocol";
import { renderMarkdown, summarize, type Summary } from "./report.ts";
import { modelName } from "@claire/agent";
import { mismatch } from "./models.ts";
import { teacherWord } from "./teacher.ts";
import { reviewTrial, runTrial, withGrade, type TrialOptions, type TrialResult } from "./trial.ts";

export interface EvalOptions {
  gym: GymClient;
  outDir: string;
  scenarios: string[];
  models: AgentModel[];
  views: PageView[];
  /** Runs of each scenario, model and view. Run i uses seed `seed + i` for every model and view, so they face the same episodes. */
  runs: number;
  seed?: number;
  /** Trials under way at once. Each has its own browser. Default 2. */
  concurrency?: number;
  trial?: Pick<TrialOptions, "triageModel" | "agentModel" | "extractModel" | "siteMail" | "teacher" | "maxCostUsd" | "maxTurns" | "sessionTimeoutMs" | "keepViews" | "timeZone" | "headless" | "showGymNotice" | "recordShots" | "video" | "videoSpeed" | "keepShots" | "faults">;
  onProgress?: (line: string) => void;
}

export interface TrialSpec {
  id: string;
  scenarioId: string;
  model: AgentModel;
  view: PageView;
  run: number;
  seed: number;
}

export type StoredTrial = TrialResult & { id: string; run: number };

const safe = (text: string): string => text.replace(/[^a-zA-Z0-9._-]+/g, "_");

/**
 * Every trial of the eval. A model is left out of a page view it cannot work
 * with (`fits` says no): a picture view with a model that reads no pictures.
 */
export function plan(options: Pick<EvalOptions, "scenarios" | "models" | "views" | "runs" | "seed">, fits: (model: AgentModel, view: PageView) => boolean = () => true): TrialSpec[] {
  const out: TrialSpec[] = [];
  // Runs are the outer loop, so a stopped eval has some of everything, not all of one model.
  for (let run = 0; run < options.runs; run++) {
    for (const scenarioId of options.scenarios) {
      for (const model of options.models) {
        for (const view of options.views) {
          if (!fits(model, view)) continue;
          out.push({ id: `${safe(scenarioId)}__${safe(modelName(model))}__${safe(view)}__r${run + 1}`, scenarioId, model, view, run: run + 1, seed: (options.seed ?? 1) + run });
        }
      }
    }
  }
  return out;
}

export function readResults(outDir: string): StoredTrial[] {
  const path = join(outDir, "results.jsonl");
  if (!existsSync(path)) return [];
  const byId = new Map<string, StoredTrial>();
  for (const line of readFileSync(path, "utf8").split("\n")) {
    if (!line.trim()) continue;
    const trial = JSON.parse(line) as StoredTrial;
    byId.set(trial.id, trial); // a later line for the same trial replaces the earlier one
  }
  return [...byId.values()];
}

export function writeSummary(outDir: string, title?: string): Summary {
  const summary = summarize(readResults(outDir));
  writeFileSync(join(outDir, "summary.json"), JSON.stringify(summary, null, 1));
  writeFileSync(join(outDir, "summary.md"), renderMarkdown(summary, title));
  return summary;
}

/**
 * Have a teacher review every trial of an eval again, without running any
 * agent: for another teacher model, or after the teacher's brief has changed.
 * Each trial's line in `results.jsonl` is written anew with the new reviews.
 */
export async function reviewEval(options: {
  outDir: string;
  teacher: AgentModel;
  models?: SessionOptions["models"];
  /** For trials kept before the gym handed out its codebook. */
  codebook?: CodeMeaning[];
  /** Grade again only the trials this picks. The rest keep the grade they have. */
  only?: (trial: StoredTrial) => boolean;
  concurrency?: number;
  onProgress?: (line: string) => void;
}): Promise<Summary> {
  const say = options.onProgress ?? (() => undefined);
  const queue = readResults(options.outDir).filter((trial) => !options.only || options.only(trial));
  const total = queue.length;
  let done = 0;
  const worker = async (): Promise<void> => {
    for (;;) {
      const trial = queue.shift();
      if (!trial) return;
      // The folder is found by the trial's id: the path in its record may be from another machine.
      const teacher = await reviewTrial(join(options.outDir, "trials", trial.id), { model: options.teacher, models: options.models, codebook: options.codebook });
      done += 1;
      if (!teacher) {
        say(`[${done}/${total}] ${trial.id}: nothing kept to grade`);
        continue;
      }
      const graded = withGrade({ ...trial }, teacher);
      appendFileSync(join(options.outDir, "results.jsonl"), `${JSON.stringify(graded)}\n`);
      say(`[${done}/${total}] ${trial.id}: ${graded.status === "graded" ? (graded.passed ? "pass" : "fail") : "error"}, ${teacherWord(teacher)}, $${teacher.costUsd.toFixed(3)}`);
    }
  };
  await Promise.all(Array.from({ length: Math.max(1, Math.min(options.concurrency ?? 4, queue.length)) }, worker));
  return writeSummary(options.outDir);
}

export async function runEval(options: EvalOptions): Promise<Summary> {
  mkdirSync(options.outDir, { recursive: true });
  const say = options.onProgress ?? (() => undefined);
  // A model that reads no pictures is left out of the picture views, and the run says so.
  const left = options.models.flatMap((model) => options.views.map((view) => mismatch(model, view)).filter((why): why is string => why !== undefined));
  for (const why of left) say(`Left out: ${why}`);
  const specs = plan(options, (model, view) => mismatch(model, view) === undefined);
  if (specs.length === 0) throw new Error(`Nothing to run.${left.length ? ` ${left.join(" ")}` : ""}`);
  // Trials that ran and were scored are kept. Ones that could not be run are tried again.
  const done = new Set(readResults(options.outDir).filter((t) => t.status === "graded").map((t) => t.id));
  const queue = specs.filter((spec) => !done.has(spec.id));
  say(`${specs.length} trials planned, ${specs.length - queue.length} already done, ${queue.length} to run`);
  writeFileSync(
    join(options.outDir, "eval.json"),
    JSON.stringify(
      { scenarios: options.scenarios, models: options.models.map(modelName), views: options.views, runs: options.runs, seed: options.seed ?? 1, teacher: options.trial?.teacher ? modelName(options.trial.teacher) : null, faults: options.trial?.faults ?? null, startedAt: new Date().toISOString() },
      null,
      1,
    ),
  );

  let finished = 0;
  const worker = async (): Promise<void> => {
    for (;;) {
      const spec = queue.shift();
      if (!spec) return;
      const result = await runTrial({
        ...options.trial,
        gym: options.gym,
        scenarioId: spec.scenarioId,
        model: spec.model,
        view: spec.view,
        seed: spec.seed,
        outDir: join(options.outDir, "trials", spec.id),
      });
      const stored: StoredTrial = { ...result, id: spec.id, run: spec.run };
      appendFileSync(join(options.outDir, "results.jsonl"), `${JSON.stringify(stored)}\n`);
      finished += 1;
      const mark = result.status === "error" ? "ERROR" : result.passed ? "pass" : "fail";
      const teacher = result.teacher ? `, ${teacherWord(result.teacher)}` : "";
      say(`[${finished + done.size}/${specs.length}] ${mark} ${spec.id} score ${result.score.toFixed(2)}${teacher}, ${result.turns} turns, $${result.usage.costUsd.toFixed(3)}, ${(result.wallMs / 60_000).toFixed(1)} min${result.error ? ` (${result.error.split("\n")[0]})` : ""}`);
      writeSummary(options.outDir);
    }
  };
  await Promise.all(Array.from({ length: Math.max(1, Math.min(options.concurrency ?? 2, queue.length)) }, worker));
  return writeSummary(options.outDir);
}

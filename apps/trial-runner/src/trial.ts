/**
 * One trial: one scenario, one model, one page view, from the start to the
 * grade. Every trial runs through the workflow engine, in one of two ways.
 *
 * - `task`: the scenario's defined browser task, run once through the
 *   engine's own worker: a fresh session, the person's whole file in the
 *   task, sign-in codes fetched from mail, a report in a fixed format at the
 *   end. The gym grades the report and the state of the site. This measures
 *   how well a model works the website; what to do and when is not its to
 *   decide.
 * - `process`: a scenario that runs over weeks, driven by the leave workflow.
 *   The workflow decides what happens when and hands the browser agent one
 *   task at a time. The gym grades the site and what the person was told.
 *
 * Which one is not a choice: a scenario over weeks is a process, any other
 * is its defined task.
 */
import { existsSync, mkdirSync, renameSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { modelName, type AgentModel, type PageView, type SessionOptions, type SessionResult, type UsageTotals } from "@claire/agent";
import type { TaskOutcome } from "@claire/browser-task";
import type { Episode, FaultConfig, GradeRequest, GradeResult, GymClient } from "@claire/gym-protocol";
import { runGymProcess, runGymTask, type SessionRecord as WorkerSession } from "@claire/orchestrator";

export type TrialMode = "task" | "process";

export interface TrialOptions {
  gym: GymClient;
  scenarioId: string;
  model: AgentModel;
  view: PageView;
  /** In `process` mode, the model that sorts free text for the workflow. Default: the same as `model`. */
  triageModel?: AgentModel;
  /** Folder for everything this trial writes. */
  outDir: string;
  seed?: number;
  faults?: Partial<FaultConfig>;
  /** Start nothing further once the trial's model spend has reached this many dollars. No limit by default. */
  maxCostUsd?: number;
  /** Most rounds of tool calls in one session. Default 150. */
  maxTurns?: number;
  /** Real-time limit of one session. Default 30 minutes. */
  sessionTimeoutMs?: number;
  /** How many of the newest page views stay in the model's context. */
  keepViews?: number;
  timeZone?: string;
  headless?: boolean;
  /** Let the model see the gym's own "this is a test copy" notice. Default false: the agent's browser leaves it out. */
  showGymNotice?: boolean;
  /** Save a picture after every browser action. Default true. */
  recordShots?: boolean;
  /** The model providers to use, in place of the built-in ones. Tests pass a scripted model here. */
  models?: SessionOptions["models"];
  onProgress?: (line: string) => void;
}

export interface SessionRecord {
  n: number;
  /** Simulated time the session began and ended. */
  startedAt: string;
  endedAt: string;
  /** The task it was for, and which try when it was not the first. */
  reasons: string[];
  outcome: SessionResult["outcome"];
  /** The status it reported, if it reported. */
  reported?: string;
  /** The notes of its report. */
  message: string;
  turns: number;
  browserSteps: number;
  questions: number;
  usage: UsageTotals;
  durationMs: number;
  error?: string;
}

export interface StageScore {
  stage: string;
  passed: number;
  total: number;
  /** Weighted share of the stage's checks that passed, 0..1. */
  score: number;
}

export interface TrialResult {
  scenarioId: string;
  model: string;
  view: PageView;
  mode: TrialMode;
  seed: number;
  /** In `task` mode: the agent's report, if a session ended with one. */
  report?: TaskOutcome;
  /**
   * - `graded`: the trial ran and was scored.
   * - `error`: the trial could not be run to the end for a reason that is not
   *   the model's doing (the provider was down, the browser would not start).
   *   Left out of pass rates and counted on its own.
   */
  status: "graded" | "error";
  passed: boolean;
  score: number;
  failedChecks: string[];
  failedCritical: string[];
  stages: StageScore[];
  sessions: SessionRecord[];
  turns: number;
  browserSteps: number;
  questions: number;
  usage: UsageTotals;
  wallMs: number;
  simulatedDays: number;
  /** The trial stopped starting sessions because of `maxCostUsd`. */
  costCapHit?: boolean;
  /** How the last session ended. */
  lastOutcome: SessionResult["outcome"] | "none";
  error?: string;
  dir: string;
  startedAt: string;
}

const ZERO: UsageTotals = { inputTokens: 0, outputTokens: 0, cacheReadTokens: 0, cacheWriteTokens: 0, costUsd: 0 };

function add(a: UsageTotals, b: UsageTotals): UsageTotals {
  return {
    inputTokens: a.inputTokens + b.inputTokens,
    outputTokens: a.outputTokens + b.outputTokens,
    cacheReadTokens: a.cacheReadTokens + b.cacheReadTokens,
    cacheWriteTokens: a.cacheWriteTokens + b.cacheWriteTokens,
    costUsd: a.costUsd + b.costUsd,
  };
}

export function stagesOf(grade: GradeResult): StageScore[] {
  const names = [...new Set(grade.checks.map((c) => c.stage ?? "all"))];
  return names.map((stage) => {
    const checks = grade.checks.filter((c) => (c.stage ?? "all") === stage);
    const weight = checks.reduce((sum, c) => sum + c.weight, 0) || 1;
    return { stage, passed: checks.filter((c) => c.passed).length, total: checks.length, score: checks.reduce((sum, c) => sum + (c.passed ? c.weight : 0), 0) / weight };
  });
}

export async function runTrial(options: TrialOptions): Promise<TrialResult> {
  const { gym } = options;
  const began = Date.now();
  const say = options.onProgress ?? (() => undefined);
  mkdirSync(options.outDir, { recursive: true });
  // A trial that was cut off (a killed process, a restarted machine) leaves the engine's store and its sessions behind.
  // Its episode is gone, so that state must not be picked up: the old run would only be found again as it ended.
  // The old state is set aside, not deleted, so a broken run can still be read.
  if (existsSync(join(options.outDir, "engine"))) renameSync(join(options.outDir, "engine"), join(options.outDir, `engine-cut-off-${began}`));

  const result: TrialResult = {
    scenarioId: options.scenarioId,
    model: modelName(options.model),
    view: options.view,
    mode: "task",
    seed: options.seed ?? 1,
    status: "error",
    passed: false,
    score: 0,
    failedChecks: [],
    failedCritical: [],
    stages: [],
    sessions: [],
    turns: 0,
    browserSteps: 0,
    questions: 0,
    usage: ZERO,
    wallMs: 0,
    simulatedDays: 0,
    lastOutcome: "none",
    dir: options.outDir,
    startedAt: new Date(began).toISOString(),
  };

  let episode: Episode | undefined;
  try {
    // Time runs at its real pace while a session is under way, and jumps between sessions.
    episode = await gym.createEpisode({ scenarioId: options.scenarioId, seed: options.seed, timeScale: 1, faults: options.faults });
    const id = episode.id;
    const startMs = new Date(episode.now).getTime();
    const mode: TrialMode = episode.endsAt !== undefined ? "process" : "task";
    result.mode = mode;
    say(`${options.scenarioId}: ${mode === "task" ? "one task" : "a process"}`);
    const toGrade = mode === "task" ? await taskTrial(options, episode, result, say) : await processTrial(options, episode, result, say);

    // Let the rest of the scenario's time pass, so the grade sees how things stood at the end.
    if (episode.endsAt !== undefined && new Date((await gym.getEpisode(id)).now).getTime() < new Date(episode.endsAt).getTime()) await gym.advanceUntil(id, { to: episode.endsAt });

    const grade = await gym.grade(id, toGrade);
    writeFileSync(join(options.outDir, "grade.json"), JSON.stringify(grade, null, 1));
    writeFileSync(join(options.outDir, "gym-events.json"), JSON.stringify((await gym.events(id)).filter((e) => e.kind !== "http.request"), null, 1));
    result.simulatedDays = Math.round(((new Date((await gym.getEpisode(id)).now).getTime() - startMs) / 86_400_000) * 100) / 100;
    if (!result.error) {
      result.status = "graded";
      result.passed = grade.passed;
      result.score = grade.score;
    }
    result.failedChecks = grade.checks.filter((c) => !c.passed).map((c) => c.id);
    result.failedCritical = grade.checks.filter((c) => !c.passed && c.critical).map((c) => c.id);
    result.stages = stagesOf(grade);
  } catch (error) {
    result.status = "error";
    result.error = error instanceof Error ? (error.stack ?? error.message) : String(error);
  } finally {
    if (episode) await gym.deleteEpisode(episode.id).catch(() => undefined);
  }
  result.wallMs = Date.now() - began;
  writeFileSync(join(options.outDir, "result.json"), JSON.stringify(result, null, 1));
  return result;
}

/** One session of the workflow engine's worker, as a row of this trial's record. */
function sessionRow(n: number, session: WorkerSession): SessionRecord {
  const r = session.result;
  return {
    n,
    startedAt: session.startedAt,
    endedAt: session.endedAt,
    reasons: [session.attempt > 1 ? `${session.label} (try ${session.attempt})` : session.label],
    outcome: r.outcome,
    reported: r.taskOutcome?.status,
    message: r.message,
    turns: r.turns,
    browserSteps: r.browserSteps,
    questions: r.questions,
    usage: r.usage,
    durationMs: r.durationMs,
    error: r.error,
  };
}

function addSessions(result: TrialResult, sessions: WorkerSession[]): void {
  sessions.forEach((session, i) => {
    const row = sessionRow(i + 1, session);
    result.sessions.push(row);
    result.turns += row.turns;
    result.browserSteps += row.browserSteps;
    result.usage = add(result.usage, row.usage);
    result.lastOutcome = row.outcome;
  });
}

/** What both engine-driven modes hand to the orchestrator. */
function hostOptions(options: TrialOptions, episode: Episode, say: (line: string) => void) {
  return {
    gym: options.gym,
    episode,
    outDir: join(options.outDir, "engine"),
    model: options.model,
    view: options.view,
    triageModel: options.triageModel,
    timeZone: options.timeZone,
    maxTurns: options.maxTurns,
    sessionTimeoutMs: options.sessionTimeoutMs,
    keepViews: options.keepViews,
    recordShots: options.recordShots,
    headless: options.headless,
    showGymNotice: options.showGymNotice,
    maxCostUsd: options.maxCostUsd,
    models: options.models,
    onProgress: say,
  };
}

/** The scenario's defined task, run once. The grade reads the report and the site. */
async function taskTrial(options: TrialOptions, episode: Episode, result: TrialResult, say: (line: string) => void): Promise<GradeRequest> {
  if (!episode.task.job) throw new Error(`Scenario ${options.scenarioId} has no defined task.`);
  const run = await runGymTask(hostOptions(options, episode, say));
  addSessions(result, run.sessions);
  result.questions = run.play.questions.length;
  result.report = run.outcome;
  if (run.costCapHit) result.costCapHit = true;
  // A session that broke twice says nothing about the model. One the model ended without a report does: it is graded as it stands.
  if (!run.outcome && run.broke) result.error = run.error ?? "the session failed";
  if (!run.outcome) say(`  no report: ${run.error ?? "no reason given"}`);
  return { finalAnswer: run.outcome?.notes ?? "", task: { outcome: run.outcome } };
}

/** A scenario over weeks, driven by the leave workflow. The grade reads the site and what the person was told. */
async function processTrial(options: TrialOptions, episode: Episode, result: TrialResult, say: (line: string) => void): Promise<GradeRequest> {
  const run = await runGymProcess(hostOptions(options, episode, say));
  addSessions(result, run.sessions);
  result.questions = run.play.questions.length;
  result.usage = { ...result.usage, costUsd: run.costUsd };
  if (run.costCapHit) result.costCapHit = true;
  // The last try of a step broke (the model could not be reached, say): what followed was not the model's doing.
  const lastOfStep = new Map<string, WorkerSession>();
  for (const session of run.sessions) lastOfStep.set(dirname(session.dir), session);
  const broke = [...lastOfStep.values()].find((session) => session.result.outcome === "failed");
  if (broke) result.error = `${broke.label}: ${broke.result.error ?? "the session failed"}`;
  for (const failed of run.runs.filter((r) => r.status === "failed")) say(`  run ${failed.id} failed: ${failed.error}`);
  return { finalAnswer: run.messages.at(-1)?.text ?? "", messages: run.messages };
}

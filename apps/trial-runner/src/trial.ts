/**
 * One trial: one scenario, one model, one page view, from the start to the
 * grade. A trial runs in one of three ways.
 *
 * - `task`: the scenario's defined browser task, run once through the
 *   workflow engine's own worker: a fresh session, the person's whole file in
 *   the task, sign-in codes fetched from mail, a report in a fixed format at
 *   the end. The gym grades the report and the state of the site. This
 *   measures how well a model works the website; what to do and when is not
 *   its to decide.
 * - `process`: a scenario that runs over weeks, driven by the leave workflow.
 *   The workflow decides what happens when and hands the browser agent one
 *   task at a time. The gym grades the site and what the person was told.
 * - `request`: the older way. The agent gets the person's request in their
 *   own words and decides everything itself; the loop in this file starts it
 *   again on new mail, a message from the user, or the time it asked for.
 */
import { existsSync, mkdirSync, renameSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { firstMessage, modelName, runSession, wakeMessage, type AgentModel, type PageView, type SessionOptions, type SessionResult, type UsageTotals, type WakeReason } from "@claire/agent";
import type { TaskOutcome } from "@claire/browser-task";
import { enterCookies, GYM_NOTICE_SELECTOR, type AgentMessage, type Episode, type FaultConfig, type GradeRequest, type GradeResult, type GymClient, type UserScript } from "@claire/gym-protocol";
import { runGymProcess, runGymTask, saveDocuments, type SessionRecord as WorkerSession } from "@claire/orchestrator";
import { answerFrom } from "./user.ts";

export type TrialMode = "task" | "process" | "request";

export interface TrialOptions {
  gym: GymClient;
  scenarioId: string;
  model: AgentModel;
  view: PageView;
  /**
   * How the trial is run. Default: `process` for a scenario that runs over
   * days, `task` for one with a defined task, `request` for the rest.
   */
  mode?: TrialMode;
  /** In `process` mode, the model that sorts free text for the workflow. Default: the same as `model`. */
  triageModel?: AgentModel;
  /** Folder for everything this trial writes. */
  outDir: string;
  seed?: number;
  faults?: Partial<FaultConfig>;
  /**
   * Most sessions in one trial. Default: 16 for a one-sitting scenario; for a
   * long one, its length in days plus 16, so an agent that checks every day
   * still reaches the end.
   */
  maxSessions?: number;
  /** Start no further session once the trial's model spend has reached this many dollars. No limit by default. */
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
  /** Why it was started. For a task session: the task's name. */
  reasons: string[];
  outcome: SessionResult["outcome"];
  /** For a task session: the status it reported, if it reported. */
  reported?: string;
  message: string;
  checkBackAt?: string;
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
  /** True when a long scenario ran out of sessions before its end. */
  sessionCapHit: boolean;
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

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
/** How long a one-sitting scenario lasts for the purpose of check-backs. */
const SITTING_MS = 4 * 60 * MINUTE;
/** How often in one trial a session that ran out of turns or time is started again. */
const MOST_CUT_OFFS = 2;

export async function runTrial(options: TrialOptions): Promise<TrialResult> {
  const { gym } = options;
  const began = Date.now();
  const timeZone = options.timeZone ?? "America/Los_Angeles";
  const say = options.onProgress ?? (() => undefined);
  mkdirSync(options.outDir, { recursive: true });
  // A trial that was cut off (a killed process, a restarted machine) leaves the agent's stored conversation behind.
  // Its episode is gone, so the conversation must not be picked up: a session named s1 would only return the old s1.
  // The old state is set aside, not deleted, so a broken run can still be read.
  for (const name of ["agent", "engine"]) if (existsSync(join(options.outDir, name))) renameSync(join(options.outDir, name), join(options.outDir, `${name}-cut-off-${began}`));

  const result: TrialResult = {
    scenarioId: options.scenarioId,
    model: modelName(options.model),
    view: options.view,
    mode: options.mode ?? "request",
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
    sessionCapHit: false,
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
    const mode: TrialMode = options.mode ?? (episode.endsAt !== undefined ? "process" : episode.task.job ? "task" : "request");
    result.mode = mode;
    say(`${options.scenarioId}: ${mode} mode`);
    const toGrade = mode === "task" ? await taskTrial(options, episode, result, say) : mode === "process" ? await processTrial(options, episode, result, say) : await requestTrial(options, episode, result, say);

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

/** The older way: the agent has the person's request and decides everything; this loop starts it again when something calls for it. */
async function requestTrial(options: TrialOptions, episode: Episode, result: TrialResult, say: (line: string) => void): Promise<GradeRequest> {
  const { gym } = options;
  const timeZone = options.timeZone ?? "America/Los_Angeles";
  const id = episode.id;
  const startMs = new Date(episode.now).getTime();
  const long = episode.endsAt !== undefined;
  // A one-sitting scenario still gets a few hours, so an agent that says "back in five minutes" is started again.
  const endsAt = episode.endsAt !== undefined ? new Date(episode.endsAt).getTime() : startMs + SITTING_MS;
  const maxSessions = options.maxSessions ?? (long ? Math.ceil((endsAt - startMs) / DAY) + 16 : 16);
  let cutOffs = 0;
  const user: UserScript = await gym.user(id);
  const filesDir = join(options.outDir, "files");
  await saveDocuments(episode, filesDir);
  const cookies = await enterCookies(episode);
  const origin = new URL(episode.enterUrl).origin;
  const now = async (): Promise<Date> => new Date((await gym.getEpisode(id)).now);

  const messages: AgentMessage[] = [];
  const delivered = new Set<string>();
  let input = firstMessage({ task: episode.task, mailUrl: `${origin}/mail`, now: new Date(episode.now), timeZone });
  let reasons: string[] = ["first request"];

  for (let n = 1; n <= maxSessions; n++) {
    const startedAt = (await now()).toISOString();
    say(`session ${n} (${reasons.join("; ")}) at ${startedAt}`);
    const session = (attempt: number): Promise<SessionResult> =>
      runSession({
        stateDir: join(options.outDir, "agent"),
        // The second try gets its own name: a run that ended in a fault is settled, and its name would only return that result.
        sessionId: attempt ? `s${n}-again` : `s${n}`,
        input: attempt ? `(The session before this one was cut off by a technical fault. This one carries on from it.)\n\n${input}` : input,
        model: options.model,
        view: options.view,
        browser: { filesDir, cookies, headless: options.headless ?? true, hide: options.showGymNotice ? [] : [GYM_NOTICE_SELECTOR] },
        askUser: async (question) => answerFrom(user, question, await now()).answer,
        now,
        timeZone,
        maxTurns: options.maxTurns,
        timeoutMs: options.sessionTimeoutMs,
        keepViews: options.keepViews,
        recordShots: options.recordShots,
        models: options.models,
        onEvent: (event) => {
          if (event.type === "browser.step") say(`  s${n}${attempt ? " (again)" : ""} #${event.n} ${event.tool} ${JSON.stringify(event.args).slice(0, 120)}${event.ok ? "" : "  -> error"}`);
        },
      });
    let outcome = await session(0);
    // A session that broke is tried once more. The stored conversation holds what it had done.
    if (outcome.outcome === "failed") {
      say(`  session ${n} failed (${outcome.error ?? "no reason given"}); trying once more`);
      const again = await session(1);
      outcome = { ...again, turns: outcome.turns + again.turns, usage: add(outcome.usage, again.usage), browserSteps: outcome.browserSteps + again.browserSteps, questions: outcome.questions + again.questions, durationMs: outcome.durationMs + again.durationMs };
    }
    const endedAt = (await now()).toISOString();
    result.sessions.push({
      n,
      startedAt,
      endedAt,
      reasons,
      outcome: outcome.outcome,
      message: outcome.message,
      checkBackAt: outcome.checkBackAt,
      turns: outcome.turns,
      browserSteps: outcome.browserSteps,
      questions: outcome.questions,
      usage: outcome.usage,
      durationMs: outcome.durationMs,
      error: outcome.error,
    });
    result.turns += outcome.turns;
    result.browserSteps += outcome.browserSteps;
    result.questions += outcome.questions;
    result.usage = add(result.usage, outcome.usage);
    result.lastOutcome = outcome.outcome;
    if (outcome.message) messages.push({ at: endedAt, text: outcome.message });
    say(`  ended: ${outcome.outcome}${outcome.checkBackAt ? `, check back ${outcome.checkBackAt}` : ""}, ${outcome.turns} turns, $${outcome.usage.costUsd.toFixed(3)}`);
    if (outcome.outcome === "failed") {
      result.error = outcome.error ?? "the session failed";
      break;
    }

    if (options.maxCostUsd !== undefined && result.usage.costUsd >= options.maxCostUsd) {
      result.costCapHit = true;
      say(`  the trial has spent $${result.usage.costUsd.toFixed(2)}, at or over its limit of $${options.maxCostUsd}: no more sessions`);
      break;
    }

    // Find what starts the agent next, and move the clock there.
    const wake: WakeReason[] = [];
    reasons = [];
    const at = new Date(endedAt).getTime();
    const pendingUser = user.messages.filter((m) => !delivered.has(m.id)).sort((a, b) => new Date(a.at).getTime() - new Date(b.at).getTime());
    // A check-back in the past, or a minute away, would spin; hold it to at least a quarter of an hour.
    const checkBack = outcome.outcome === "waiting" && outcome.checkBackAt ? Math.max(new Date(outcome.checkBackAt).getTime(), at + 15 * MINUTE) : undefined;
    // In a long scenario, a session that ran out of turns or time is started again an hour later, as a workflow engine would. A one-sitting scenario keeps its budget.
    const resume = long && outcome.outcome === "stopped" && cutOffs < MOST_CUT_OFFS ? at + 60 * MINUTE : undefined;
    if (resume !== undefined) cutOffs += 1;
    const target = Math.min(endsAt, checkBack ?? Infinity, resume ?? Infinity, pendingUser[0] ? Math.max(new Date(pendingUser[0].at).getTime(), at) : Infinity);
    let nowMs = at;
    if (target > at) {
      const step = await gym.advanceUntil(id, { to: new Date(target).toISOString(), stopOn: ["mail.sent"] });
      nowMs = new Date(step.episode.now).getTime();
      const sent = new Set(step.events.filter((e) => e.kind === "mail.sent").map((e) => String(e.data.mailId)));
      if (sent.size > 0) {
        for (const mail of (await gym.mail(id)).filter((m) => sent.has(m.id))) {
          wake.push({ kind: "mail", channel: mail.channel, from: mail.from, subject: mail.subject });
          reasons.push(`${mail.channel}: ${mail.subject}`);
        }
      }
    }
    for (const message of pendingUser) {
      if (new Date(message.at).getTime() > nowMs) continue;
      delivered.add(message.id);
      wake.push({ kind: "user_message", text: message.text });
      reasons.push(`user message ${message.id}`);
    }
    if (checkBack !== undefined && checkBack <= nowMs) {
      wake.push({ kind: "check_back" });
      reasons.push("check back");
    }
    if (resume !== undefined && resume <= nowMs) {
      wake.push({ kind: "cut_off" });
      reasons.push("cut off, started again");
    }
    if (wake.length === 0) break; // the end of the scenario, with nothing new
    if (n === maxSessions) {
      result.sessionCapHit = true;
      break;
    }
    input = wakeMessage({ now: new Date(nowMs), timeZone, reasons: wake });
  }
  return { finalAnswer: messages.at(-1)?.text ?? "", messages };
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
  if (!episode.task.job) throw new Error(`Scenario ${options.scenarioId} has no defined task. Run it with mode "request".`);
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

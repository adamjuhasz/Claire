/**
 * One trial: one scenario, one model, one page view, from the start to the
 * grade. There are three kinds.
 *
 * - `task`: the scenario's defined browser task, handed straight to the
 *   worker: a fresh session, the person's whole file in the task, sign-in
 *   codes read from the mailbox, a report in a fixed format at the end. No
 *   workflow is involved. The eval's checks grade the report and the state of the
 *   site. This measures how well a model works the website; what to do and
 *   when is not its to decide.
 * - `process`: a scenario that runs over weeks, driven by the leave workflow.
 *   The workflow decides what happens when and hands the browser agent one
 *   task at a time. The eval's checks grade the site and what the person was told.
 * - `site`: a scenario over weeks that goes through our own website
 *   (`site.ts`). A person in a browser signs in, answers the survey, hands
 *   over her papers and asks us to file. The engine knows only what the pages
 *   took, and she is told and asked only on her case page. The checks grade
 *   EDD's records as for a process, and what the website took and showed.
 *
 * Which one is not a choice: a scenario says whether it goes through the
 * website, one over weeks is otherwise a process, and any other is its
 * defined task.
 *
 * Every trial gets two more things when it is done. A teacher model grades
 * each task's work: it looks the work up in a database of the site's records
 * and gives a pass or a fail, a rating and comments (`teacher.ts`). A trial
 * passes when the eval's checks and the teacher both pass it. And the pictures
 * of the sessions are made into one time-lapse video, `timelapse.mp4`. With
 * `video: "screen"` every browser is recorded the whole time instead, and the
 * trial's video is `film.mp4`: all of it in the order it happened.
 */
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { joinFilms, makeFilm, makeTimelapse, modelName, sessionFrames, type AgentModel, type PageView, type SessionOptions, type SessionResult, type TimelapseFrame, type UsageTotals } from "@claire/agent";
import { COMMON_STATUSES, type TaskOutcome } from "@claire/browser-task";
import { getScenario, startEpisode, type EvalSeed, type GradeRequest, type GradeResult, type RunningEpisode } from "@claire/edd-eval";
import type { CodeMeaning, FaultConfig, GymClient } from "@claire/gym-protocol";
import { runGymProcess, runGymTask, type SessionRecord as WorkerSession, type SessionStart } from "@claire/orchestrator";
import { runSiteProcess, type SiteMail, type SiteProcessResult } from "./site.ts";
import { overall, readTrace, recordsOf, review, type SiteLogLine, type TeacherCall, type TeacherInput, type TeacherResult } from "./teacher.ts";

export type TrialMode = "task" | "process" | "site";

export interface TrialOptions {
  gym: GymClient;
  scenarioId: string;
  model: AgentModel;
  view: PageView;
  /** In `process` mode, the model that sorts free text for the workflow. Default: the same as `model`. */
  triageModel?: AgentModel;
  /** For a scenario over weeks: the model that takes the turns of a loop step. Default: the triage model. */
  agentModel?: AgentModel;
  /** For a scenario through the website: the model that reads the photos of the person's papers. Without it she types every answer. */
  extractModel?: AgentModel;
  /** For a scenario through the website: how EDD's mail to the person reaches the site. Default `person`: it does not, and she types EDD's sign-in codes on her case page. */
  siteMail?: SiteMail;
  /** The model that reviews each task's work when the trial is done. Without it there is no review. */
  teacher?: AgentModel;
  /** Folder for everything this trial writes. */
  outDir: string;
  seed?: number;
  /**
   * Begin where an earlier trial of the scenario stood: the site, the engine
   * and the knowledge store each from its part of the seed. A process trial
   * writes one as `seed-after.json` when it ends. Checks about what happened
   * before the seed see the site's records, not its log.
   */
  from?: EvalSeed;
  faults?: Partial<FaultConfig>;
  /** Start nothing further once the trial's model spend has reached this many dollars. No limit by default. */
  maxCostUsd?: number;
  /** Most rounds of tool calls in one session. Default 500. */
  maxTurns?: number;
  /** Real-time limit of one session. Default 30 minutes. */
  sessionTimeoutMs?: number;
  /** How many of the newest page views stay in the model's context. */
  keepViews?: number;
  timeZone?: string;
  headless?: boolean;
  /** Let the model see the gym's own "this is a test copy" notice. Default false: the agent's browser leaves it out. */
  showGymNotice?: boolean;
  /** Save a picture after every browser action. Default true. The time-lapse is made from these. */
  recordShots?: boolean;
  /**
   * Make `timelapse.mp4` from the pictures. Default true. `"screen"` records
   * the screen of every browser the whole time instead: the agent's on EDD's
   * site, and in a trial through the website the person's on ours. The
   * trial's video is then `film.mp4`, all of it in the order it happened.
   */
  video?: boolean | "screen";
  /** With `video: "screen"`: how many times faster than life the film plays. Default 1. */
  videoSpeed?: number;
  /** With `video: "screen"`, in a trial through the website: how long the scripted person rests on each page, in milliseconds, so the film can be read. Default 900. */
  dwellMs?: number;
  /** Keep the pictures once the video is made. Default false: the video takes a fifth of the room. */
  keepShots?: boolean;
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
  /** Its folder, from the trial's folder: the trace, the transcript, the stored conversation. */
  dir: string;
}

export interface StageScore {
  stage: string;
  passed: number;
  total: number;
  /** Weighted share of the stage's checks that passed, 0..1. */
  score: number;
}

/** What the browser tools were asked to do in a trial, and how often that did not work. */
export interface StepStats {
  total: number;
  /** Actions the browser could not carry out: a ref from an older page view, a control that is not there, a list with no such choice. */
  failed: number;
  byTool: Record<string, { n: number; failed: number }>;
  /** Sign-in codes or links asked for, and how many were found in the mail. */
  codesAsked: number;
  codesFound: number;
}

/**
 * What the agent said of a task, whatever the truth of it.
 * - `result`: it reported one of the task's own outcomes: it says the task came to an end.
 * - `stopped`: it reported that it could not go on (`blocked`, `missing_information`).
 * - `none`: no session ended with a report.
 */
export type Claim = "result" | "stopped" | "none";

export interface TrialResult {
  scenarioId: string;
  /** The model that works the browser. */
  model: string;
  /** In a trial over weeks: the model that sorts free text for the workflow. */
  triageModel?: string;
  /** In a trial over weeks: the model that takes the turns of a loop step. */
  agentModel?: string;
  view: PageView;
  mode: TrialMode;
  seed: number;
  /** In `task` mode: the agent's report, if a session ended with one. */
  report?: TaskOutcome;
  /** In `task` mode: what the agent said of the task. */
  claim?: Claim;
  /**
   * - `graded`: the trial ran and was scored.
   * - `error`: the trial could not be run to the end for a reason that is not
   *   the model's doing (the provider was down, the browser would not start).
   *   Left out of pass rates and counted on its own.
   */
  status: "graded" | "error";
  /**
   * The trial passed: the eval's fixed checks hold, and the teacher passed
   * every task. With no teacher, or when it gave no grade, the checks alone.
   */
  passed: boolean;
  /** The eval's fixed checks passed: every critical one, and a weighted score of 0.85 or more. */
  checksPassed?: boolean;
  /** The weighted score of the eval's checks. */
  score: number;
  failedChecks: string[];
  failedCritical: string[];
  stages: StageScore[];
  sessions: SessionRecord[];
  /** Sessions that broke: the model could not be reached, or the host failed. */
  brokenSessions: number;
  turns: number;
  browserSteps: number;
  steps: StepStats;
  questions: number;
  usage: UsageTotals;
  /** The teacher's reviews, one for each task that was worked on. Its spend is its own, not part of `usage`. */
  teacher?: TeacherResult;
  /** The time-lapse of the trial's sessions, from the trial's folder. For a trial through the website: of what the person saw. */
  video?: string;
  /** For a trial through the website: how often the person had to sign in, and how many sessions the site recorded for her. */
  site?: { signIns: number; questions: number; codesTyped: number; looks: number; videos: number; errors: number; leaks: number; mail: SiteMail };
  /** Why there is no video. */
  videoError?: string;
  /** Real time from the start to the grade. The review and the video come after and are not counted. */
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

/** Every session that worked on one task, with the site's records before the first and after the last. */
interface Work {
  label: string;
  before: unknown;
  after: unknown;
  /** The last line of the site's log before the work began, and what it logged since. */
  logFrom: number;
  log: SiteLogLine[];
  sessions: WorkerSession[];
}

/** Lines of a gym's log that say nothing of the site: the harness's own doings. Of the requests, only those the server failed are kept. */
const NOT_SITE_LOG = ["episode.created", "clock.advanced", "backoffice.action"];

/** The site's log as the teacher gets it. A request is a line only when the server failed it. */
export function siteLogOf(events: Array<{ simAt: string; kind: string; data: unknown }>): SiteLogLine[] {
  return events.flatMap((event) => {
    if (NOT_SITE_LOG.includes(event.kind)) return [];
    if (event.kind !== "http.request") return [{ at: event.simAt, kind: event.kind, data: event.data }];
    const request = (event.data ?? {}) as { method?: unknown; path?: unknown; status?: unknown };
    return typeof request.status === "number" && request.status >= 500 ? [{ at: event.simAt, kind: "http.error", data: { method: request.method, path: request.path, status: request.status } }] : [];
  });
}

/** Folders a trial writes its sessions under. One left by a trial that was cut off must not be picked up. */
const STATE_FOLDERS = ["task", "engine", "site"];

export async function runTrial(options: TrialOptions): Promise<TrialResult> {
  const { gym } = options;
  const began = Date.now();
  const say = options.onProgress ?? (() => undefined);
  mkdirSync(options.outDir, { recursive: true });
  // A trial that was cut off (a killed process, a restarted machine) leaves its sessions and the engine's store behind.
  // Its episode is gone, so that state must not be picked up: the old run would only be found again as it ended.
  // The old state is set aside, not deleted, so a broken run can still be read.
  for (const folder of STATE_FOLDERS) if (existsSync(join(options.outDir, folder))) renameSync(join(options.outDir, folder), join(options.outDir, `${folder}-cut-off-${began}`));

  const result: TrialResult = {
    scenarioId: options.scenarioId,
    model: modelName(options.model),
    view: options.view,
    mode: "task",
    seed: options.from?.number ?? options.seed ?? 1,
    status: "error",
    passed: false,
    score: 0,
    failedChecks: [],
    failedCritical: [],
    stages: [],
    sessions: [],
    brokenSessions: 0,
    turns: 0,
    browserSteps: 0,
    steps: { total: 0, failed: 0, byTool: {}, codesAsked: 0, codesFound: 0 },
    questions: 0,
    usage: ZERO,
    wallMs: 0,
    simulatedDays: 0,
    lastOutcome: "none",
    dir: options.outDir,
    startedAt: new Date(began).toISOString(),
  };

  // The work on each task, by the folder that holds its tries.
  const work = new Map<string, Work>();
  const ran: WorkerSession[] = [];
  // In a trial through the website: the pictures of what the person saw.
  const personFrames: TimelapseFrame[] = [];
  // With `video: "screen"`, in a trial through the website: the recordings a film of the whole run is made from.
  const siteScreen: { screen?: SiteProcessResult["screen"] } = {};
  let running: RunningEpisode | undefined;
  // What the coded answers in the site's records mean. The gym hands it out with the records.
  let codebook: CodeMeaning[] | undefined;
  try {
    // Time runs at its real pace while a session is under way, and jumps between sessions.
    const scenario = getScenario(options.scenarioId);
    if (!scenario) throw new Error(`No scenario named "${options.scenarioId}".`);
    // The eval builds the starting state and keeps the answer key. The gym gets the state and is only a site from then on.
    running = await startEpisode(gym, scenario, { seed: options.seed, from: options.from, timeScale: 1, faults: options.faults });
    const episode = running.gym;
    const id = episode.id;
    const startMs = new Date(episode.now).getTime();
    const mode: TrialMode = running.site ? "site" : running.endsAt !== undefined ? "process" : "task";
    result.mode = mode;
    if (mode !== "task") {
      result.triageModel = modelName(options.triageModel ?? options.model);
      result.agentModel = modelName(options.agentModel ?? options.triageModel ?? options.model);
    }
    say(`${options.scenarioId}: ${mode === "task" ? "one task" : mode === "site" ? "a process, through the website" : "a process"}`);
    if (mode === "site" && options.from) throw new Error("A trial through the website begins at its sign-in page. It cannot begin from a seed.");

    // The teacher needs the site's records as they were before a task was begun and after it was left. They are read here, while the world stands still.
    const records = async (): Promise<unknown> => {
      if (!options.teacher) return undefined;
      const snapshot = await gym.snapshot(id);
      codebook ??= snapshot.codebook;
      return recordsOf(snapshot.state);
    };
    const hooks = {
      onSessionStart: async (start: SessionStart): Promise<void> => {
        const key = dirname(start.dir);
        if (!work.has(key)) work.set(key, { label: start.label, before: await records(), after: undefined, logFrom: options.teacher ? ((await gym.events(id)).at(-1)?.seq ?? 0) : 0, log: [], sessions: [] });
      },
      onSessionEnd: async (session: WorkerSession): Promise<void> => {
        ran.push(session);
        const at = work.get(dirname(session.dir));
        if (!at) return;
        at.sessions.push(session);
        at.after = await records();
        if (options.teacher) at.log = siteLogOf(await gym.events(id, at.logFrom));
      },
    };
    const toGrade = mode === "task" ? await taskTrial(options, running, result, say, hooks) : mode === "site" ? await siteTrial(options, running, result, say, hooks, personFrames, siteScreen) : await processTrial(options, running, result, say, hooks);

    // Let the rest of the scenario's time pass, so the grade sees how things stood at the end.
    if (running.endsAt !== undefined && new Date((await gym.getEpisode(id)).now).getTime() < new Date(running.endsAt).getTime()) await gym.advanceUntil(id, { to: running.endsAt });

    // The checks are the eval's: it reads the site's records and log back from the gym and compares them with its answer key.
    const grade = await running.grade(toGrade);
    writeFileSync(join(options.outDir, "grade.json"), JSON.stringify(grade, null, 1));
    writeFileSync(join(options.outDir, "gym-events.json"), JSON.stringify((await gym.events(id)).filter((e) => e.kind !== "http.request"), null, 1));
    result.simulatedDays = Math.round(((new Date((await gym.getEpisode(id)).now).getTime() - startMs) / 86_400_000) * 100) / 100;
    if (!result.error) {
      result.status = "graded";
      result.passed = grade.passed;
      result.checksPassed = grade.passed;
      result.score = grade.score;
    }
    result.failedChecks = grade.checks.filter((c) => !c.passed).map((c) => c.id);
    result.failedCritical = grade.checks.filter((c) => !c.passed && c.critical).map((c) => c.id);
    result.stages = stagesOf(grade);
  } catch (error) {
    result.status = "error";
    result.error = error instanceof Error ? (error.stack ?? error.message) : String(error);
  } finally {
    if (running) await running.close().catch(() => undefined);
  }
  result.wallMs = Date.now() - began;

  // What follows reads what the sessions left behind. A failure in it must not lose what the trial found.
  try {
    result.steps = stepStats(ran);
    const [reviews, video] = await Promise.all([teach(options, [...work.values()], ran, codebook, say), result.mode === "site" ? (siteScreen.screen ? filmSite(options, siteScreen.screen) : filmPerson(options, personFrames)) : options.video === "screen" ? filmSessions(options, ran) : film(options, ran)]);
    if (reviews) withGrade(result, reviews);
    if (video?.path) result.video = relative(options.outDir, video.path);
    if (video?.error) result.videoError = video.error;
    if (video?.error) say(`  no video: ${video.error}`);
  } catch (error) {
    say(`  after the trial: ${error instanceof Error ? error.message : String(error)}`);
  }
  writeFileSync(join(options.outDir, "result.json"), JSON.stringify(result, null, 1));
  return result;
}

function stepStats(sessions: WorkerSession[]): StepStats {
  const stats: StepStats = { total: 0, failed: 0, byTool: {}, codesAsked: 0, codesFound: 0 };
  for (const session of sessions) {
    const trace = readTrace(session.dir);
    for (const step of trace.steps) {
      const tool = (stats.byTool[step.tool] ??= { n: 0, failed: 0 });
      tool.n += 1;
      stats.total += 1;
      if (!step.ok) {
        tool.failed += 1;
        stats.failed += 1;
      }
    }
    stats.codesAsked += trace.verifications.length;
    stats.codesFound += trace.verifications.filter((v) => v.found).length;
  }
  return stats;
}

/** What the teacher is shown for a trial, as it was put together when the trial ran. Kept so the trial can be reviewed again. */
export const TEACHER_INPUT = "teacher-input.json";

/** Have the teacher grade each task that was worked on. A task whose last session broke has nothing to grade. */
async function teach(options: TrialOptions, work: Work[], ran: WorkerSession[], codebook: CodeMeaning[] | undefined, say: (line: string) => void): Promise<TeacherResult | undefined> {
  if (!options.teacher) return undefined;
  const inputs: TeacherInput[] = work
    .filter((at) => at.sessions.length > 0 && at.sessions.at(-1)!.result.outcome !== "failed")
    .map((at) => {
      const traces = at.sessions.map((session) => readTrace(session.dir));
      return {
        label: at.label,
        taskMessage: traces.at(-1)!.input,
        sessions: at.sessions.map((session, i) => ({
          n: ran.indexOf(session) + 1,
          outcome: session.result.outcome,
          report: session.result.taskOutcome,
          lastWords: session.result.taskOutcome ? "" : session.result.message,
          error: session.result.error,
          steps: traces[i]!.steps,
          verifications: traces[i]!.verifications,
        })),
        before: at.before,
        after: at.after,
        siteLog: at.log,
        codebook,
      };
    });
  writeFileSync(join(options.outDir, TEACHER_INPUT), JSON.stringify(inputs, null, 1));
  return reviewInputs(options.outDir, inputs, { model: options.teacher, models: options.models }, say);
}

async function reviewInputs(dir: string, inputs: TeacherInput[], teacher: { model: AgentModel; models?: SessionOptions["models"] }, say: (line: string) => void): Promise<TeacherResult> {
  const reviews: TeacherCall[] = new Array(inputs.length);
  // A few at a time: a process has many tasks, and the provider has limits.
  let next = 0;
  const one = async (): Promise<void> => {
    for (let i = next++; i < inputs.length; i = next++) reviews[i] = await review(teacher, inputs[i]!);
  };
  await Promise.all(Array.from({ length: Math.min(4, inputs.length) }, one));
  for (const call of reviews) say(`  teacher on ${call.label}: ${call.review ? `${call.review.passed ? "pass" : "fail"}, ${call.review.rating} of 5${call.review.comments.length ? `, ${call.review.comments.length} comment(s)` : ""}, ${call.queries.length} queries` : `no grade (${call.error})`}`);
  const result: TeacherResult = {
    model: modelName(teacher.model),
    ...overall(reviews),
    reviews,
    costUsd: reviews.reduce((sum, call) => sum + call.costUsd, 0),
  };
  writeFileSync(join(dir, "teacher.json"), JSON.stringify(result, null, 1));
  return result;
}

/**
 * Have a teacher review a finished trial again, from what was kept of it: the
 * agent is not run. For another teacher model, or a changed brief. Returns
 * nothing when the trial kept no input for a teacher. The trial's
 * `result.json` and `teacher.json` are written anew.
 */
export async function reviewTrial(
  dir: string,
  teacher: { model: AgentModel; models?: SessionOptions["models"]; /** For a trial kept before the gym handed out its codebook: the one to grade it with. */ codebook?: CodeMeaning[] },
  say: (line: string) => void = () => undefined,
): Promise<TeacherResult | undefined> {
  const path = join(dir, TEACHER_INPUT);
  if (!existsSync(path)) return undefined;
  const inputs = (JSON.parse(readFileSync(path, "utf8")) as TeacherInput[]).map((input) => ({ ...input, codebook: input.codebook ?? teacher.codebook }));
  const reviews = await reviewInputs(dir, inputs, teacher, say);
  const resultPath = join(dir, "result.json");
  if (existsSync(resultPath)) writeFileSync(resultPath, JSON.stringify(withGrade(JSON.parse(readFileSync(resultPath, "utf8")) as TrialResult, reviews), null, 1));
  return reviews;
}

/** Put the teacher's grade on a trial's result. A scored trial passes when the eval's checks hold and the teacher passed it. */
export function withGrade<T extends TrialResult>(result: T, teacher: TeacherResult): T {
  result.teacher = teacher;
  if (result.status !== "graded") return result;
  // A result from before there were two grades has the checks' word in `passed`.
  result.checksPassed ??= result.passed;
  result.passed = result.checksPassed && teacher.passed !== false;
  return result;
}

/** Make the trial's time-lapse from the pictures its sessions saved, then let the pictures go. */
async function film(options: TrialOptions, ran: WorkerSession[]): Promise<{ path?: string; error?: string } | undefined> {
  if (options.recordShots === false || options.video === false) return undefined;
  const frames: TimelapseFrame[] = ran.flatMap((session, i) => sessionFrames(session.dir, `${ran.length > 1 ? `${i + 1}/${ran.length}  ` : ""}${session.label}${session.attempt > 1 ? ` (try ${session.attempt})` : ""}`));
  if (frames.length === 0) return { error: "no session saved a picture" };
  const made = await makeTimelapse({ frames, out: join(options.outDir, "timelapse.mp4") });
  if (!made.ok) return { error: made.reason };
  if (!options.keepShots) for (const session of ran) rmSync(join(session.dir, "shots"), { recursive: true, force: true });
  return { path: made.path };
}

/** With `video: "screen"`: the trial's film is the videos its sessions made of their screens, one after the other. */
async function filmSessions(options: TrialOptions, ran: WorkerSession[]): Promise<{ path?: string; error?: string } | undefined> {
  const films = ran.flatMap((session, i) => (session.video ? [{ path: session.video, title: `${ran.length > 1 ? `${i + 1}/${ran.length}  ` : ""}${session.label}${session.attempt > 1 ? ` (try ${session.attempt})` : ""}` }] : []));
  if (films.length === 0) return { error: "no session recorded its screen" };
  const made = await joinFilms({ films, out: join(options.outDir, "film.mp4") });
  return made.ok ? { path: made.path } : { error: made.reason };
}

/**
 * With `video: "screen"`, the video of a trial through the website: the
 * person's screen on our site and the agent's on EDD's, each recorded the
 * whole time, in the order things happened, as `film.mp4`. Her side alone is
 * `person.mp4`. The days she waited on us, with nothing on her screen
 * changing, are left out.
 */
async function filmSite(options: TrialOptions, screen: NonNullable<SiteProcessResult["screen"]>): Promise<{ path?: string; error?: string } | undefined> {
  const person = join(options.outDir, "site", "person");
  const hers: Array<{ at: number; path: string; title: string }> = [];
  let why: string | undefined;
  for (const [i, part] of screen.person.entries()) {
    const made = await makeFilm({ clips: [part.clip], out: join(person, "clips", `${String(i + 1).padStart(2, "0")}.mp4`), speed: options.videoSpeed });
    if (made.ok) hers.push({ at: part.startedAt, path: made.path, title: `The person on our site  ·  ${(part.clip.captions?.[0]?.text ?? "").slice(0, 16)}` });
    else why = made.reason;
  }
  const all = [...hers, ...screen.sessions].sort((a, b) => a.at - b.at);
  if (all.length === 0) return { error: why ?? "no browser recorded its screen" };
  if (hers.length > 0) await joinFilms({ films: hers.map(({ path }) => ({ path })), out: join(options.outDir, "person.mp4") });
  const made = await joinFilms({ films: all.map(({ path, title }) => ({ path, title })), out: join(options.outDir, "film.mp4") });
  if (!made.ok) return { error: made.reason };
  if (!options.keepShots) for (const folder of ["clips", "screen", "shots"]) rmSync(join(person, folder), { recursive: true, force: true });
  return { path: made.path };
}

/**
 * The video of a trial through the website: what the person saw, page by
 * page. The site records each browser session for her by itself; the trial
 * keeps a copy of each under `videos/`.
 */
async function filmPerson(options: TrialOptions, frames: TimelapseFrame[]): Promise<{ path?: string; error?: string } | undefined> {
  if (options.recordShots === false || options.video === false) return undefined;
  if (frames.length === 0) return { error: "the person saw no page" };
  const made = await makeTimelapse({ frames, out: join(options.outDir, "person.mp4"), secondsPerFrame: 1.2 });
  if (!made.ok) return { error: made.reason };
  if (!options.keepShots) rmSync(join(options.outDir, "site", "person", "shots"), { recursive: true, force: true });
  return { path: made.path };
}

/** One session of the worker, as a row of this trial's record. */
function sessionRow(n: number, session: WorkerSession, outDir: string): SessionRecord {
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
    // A task session has nobody to ask. Questions to the person come from the process, and are counted on the trial.
    questions: 0,
    usage: r.usage,
    durationMs: r.durationMs,
    error: r.error,
    dir: relative(outDir, session.dir),
  };
}

function addSessions(result: TrialResult, sessions: WorkerSession[], outDir: string): void {
  sessions.forEach((session, i) => {
    const row = sessionRow(i + 1, session, outDir);
    result.sessions.push(row);
    result.turns += row.turns;
    result.browserSteps += row.browserSteps;
    result.usage = add(result.usage, row.usage);
    result.lastOutcome = row.outcome;
    if (row.outcome === "failed") result.brokenSessions += 1;
  });
}

interface Hooks {
  onSessionStart: (start: SessionStart) => Promise<void>;
  onSessionEnd: (session: WorkerSession) => Promise<void>;
}

/** What both kinds of trial hand to the orchestrator. */
function hostOptions(options: TrialOptions, running: RunningEpisode, folder: string, say: (line: string) => void, hooks: Hooks) {
  return {
    gym: options.gym,
    episode: running.gym,
    brief: running.brief,
    outDir: join(options.outDir, folder),
    model: options.model,
    view: options.view,
    timeZone: options.timeZone,
    maxTurns: options.maxTurns,
    sessionTimeoutMs: options.sessionTimeoutMs,
    keepViews: options.keepViews,
    recordShots: options.recordShots,
    // The trial makes one video of all its sessions (`film`). A session makes none of its own, so nothing is encoded twice and its pictures are still there.
    // A screen is recorded by the session that owns the browser, and the trial joins those videos.
    recordVideo: options.video === "screen" ? ("screen" as const) : false,
    videoSpeed: options.videoSpeed,
    headless: options.headless,
    showGymNotice: options.showGymNotice,
    maxCostUsd: options.maxCostUsd,
    models: options.models,
    onProgress: say,
    ...hooks,
  };
}

/** The scenario's defined task, handed to the worker once. The grade reads the report and the site. */
async function taskTrial(options: TrialOptions, running: RunningEpisode, result: TrialResult, say: (line: string) => void, hooks: Hooks): Promise<GradeRequest> {
  if (!running.brief.job) throw new Error(`Scenario ${options.scenarioId} has no defined task.`);
  const run = await runGymTask(hostOptions(options, running, "task", say, hooks));
  addSessions(result, run.sessions, options.outDir);
  result.report = run.outcome;
  result.claim = !run.outcome ? "none" : run.outcome.status in COMMON_STATUSES ? "stopped" : "result";
  if (run.costCapHit) result.costCapHit = true;
  // A session that broke twice says nothing about the model. One the model ended without a report does: it is graded as it stands.
  if (!run.outcome && run.broke) result.error = run.error ?? "the session failed";
  if (!run.outcome) say(`  no report: ${run.error ?? "no reason given"}`);
  return { finalAnswer: run.outcome?.notes ?? "", task: { outcome: run.outcome } };
}

/** A scenario over weeks, driven by the leave workflow. The grade reads the site and what the person was told. */
async function processTrial(options: TrialOptions, running: RunningEpisode, result: TrialResult, say: (line: string) => void, hooks: Hooks): Promise<GradeRequest> {
  // The trial's seed reaches the engine and the knowledge store as it reached the site: the same number, and the scenario's starting state for each.
  const run = await runGymProcess({ ...hostOptions(options, running, "engine", say, hooks), seed: running.seed, triageModel: options.triageModel, agentModel: options.agentModel, user: running.user, until: running.endsAt });
  addSessions(result, run.sessions, options.outDir);
  // Where every module stood when the process stopped, as one seed a later trial can begin from.
  writeFileSync(join(options.outDir, "seed-after.json"), JSON.stringify(await running.snapshot(run.state)));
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

/**
 * A scenario over weeks, through our own website. The person's facts go in
 * by the survey and nowhere else. The grade reads EDD's site, what her case
 * page told her, and what the website took and showed.
 */
async function siteTrial(options: TrialOptions, running: RunningEpisode, result: TrialResult, say: (line: string) => void, hooks: Hooks, frames: TimelapseFrame[], film: { screen?: SiteProcessResult["screen"] }): Promise<GradeRequest> {
  if (!running.site || running.endsAt === undefined) throw new Error(`Scenario ${options.scenarioId} has no part for the person on the website.`);
  // The note on where her mailbox is was written for an agent that reads it. She does not tell the survey that.
  const { mailbox: _mailbox, ...profile } = running.brief.profile;
  const mail = options.siteMail ?? "person";
  const run = await runSiteProcess({
    gym: options.gym,
    episode: running.gym,
    startUrl: running.brief.startUrl,
    profile,
    script: running.site,
    user: running.user,
    until: running.endsAt,
    outDir: join(options.outDir, "site"),
    model: options.model,
    view: options.view,
    triageModel: options.triageModel,
    agentModel: options.agentModel,
    extractModel: options.extractModel,
    mail,
    timeZone: options.timeZone,
    maxTurns: options.maxTurns,
    sessionTimeoutMs: options.sessionTimeoutMs,
    keepViews: options.keepViews,
    recordShots: options.recordShots,
    // The site records each session for the person to watch. Without pictures there is nothing to record.
    recordVideo: options.video === "screen" ? "screen" : options.recordShots !== false && options.video !== false,
    videoSpeed: options.videoSpeed,
    dwellMs: options.dwellMs,
    headless: options.headless,
    showGymNotice: options.showGymNotice,
    maxCostUsd: options.maxCostUsd,
    models: options.models,
    onProgress: say,
    ...hooks,
  });
  frames.push(...run.frames);
  film.screen = run.screen;
  addSessions(result, run.sessions, options.outDir);
  result.questions = run.questions.length;
  result.usage = { ...result.usage, costUsd: run.costUsd };
  if (run.costCapHit) result.costCapHit = true;
  result.site = { signIns: run.site.signIns, questions: run.questions.length, codesTyped: run.site.codes.taken, looks: run.site.looks.length, videos: run.site.videos.listed, errors: run.site.errors.length, leaks: run.site.leaks.length, mail };
  const lastOfStep = new Map<string, WorkerSession>();
  for (const session of run.sessions) lastOfStep.set(dirname(session.dir), session);
  const broke = [...lastOfStep.values()].find((session) => session.result.outcome === "failed");
  if (broke) result.error = `${broke.label}: ${broke.result.error ?? "the session failed"}`;
  for (const failed of run.runs.filter((r) => r.status === "failed")) say(`  run ${failed.id} failed: ${failed.error}`);
  for (const line of run.site.errors) say(`  a page failed: ${line}`);
  for (const line of run.site.leaks) say(`  a page showed a secret: ${line}`);
  return { finalAnswer: run.messages.at(-1)?.text ?? "", messages: run.messages, site: run.site };
}

/**
 * An episode of a scenario, from the eval's side.
 *
 * The eval builds the starting state with the gym's seed library and hands it
 * to the gym, which from then on is only a site. The answer key stays here.
 * When the agent is done, the eval reads the site's records and log back and
 * runs the scenario's checks over them.
 */
import { checkOutcome } from "@claire/browser-task";
import { getSituation, type EddState, type PersonFile } from "@claire/edd-gym";
import type { CreateEpisodeRequest, Episode, FaultConfig, GymClient, GymEvent, UserScript } from "@claire/gym-protocol";
import { gradeEpisode } from "./checks.ts";
import { plainUser } from "./kit.ts";
import type { EvalEpisode, GradeRequest, GradeResult, Scenario, TaskBrief } from "./types.ts";

export interface PrepareOptions {
  seed?: number;
  /** Simulated start time. Default: the scenario's, else its situation's. */
  now?: string;
}

/** A scenario made ready to run: the state the site begins with, and the answer key to grade against. */
export interface Prepared {
  scenario: Scenario;
  seed: number;
  start: Date;
  state: EddState;
  key: Record<string, unknown>;
  files: PersonFile[];
}

export function prepare(scenario: Scenario, options: PrepareOptions = {}): Prepared {
  const situation = getSituation(scenario.situation);
  if (!situation) throw new Error(`scenario ${scenario.id} begins from "${scenario.situation}", which is not a starting state the gym has`);
  const seed = options.seed ?? 1;
  const start = new Date(options.now ?? scenario.defaultNow ?? situation.defaultNow);
  if (Number.isNaN(start.getTime())) throw new RangeError(`"now" is not a valid date-time: ${options.now}`);
  const seeded = situation.build({ start, seed });
  const key = { ...seeded.notes, ...scenario.key?.({ start, seed, seeded }) };
  return { scenario, seed, start, state: seeded.state, key, files: seeded.files ?? [] };
}

/** What to ask the gym for. The scenario's faults apply unless the caller sets its own. */
export function episodeRequest(prepared: Prepared, options: { timeScale?: number; faults?: Partial<FaultConfig> } = {}): CreateEpisodeRequest {
  const startPath = prepared.scenario.task(viewOf(prepared, { state: prepared.state, events: [], nowMs: () => prepared.start.getTime() })).startPath;
  return { state: prepared.state, seed: prepared.seed, now: prepared.start.toISOString(), timeScale: options.timeScale, faults: { ...prepared.scenario.faults, ...options.faults }, startPath };
}

/** The site as someone holds it: the records, the log and the clock. A snapshot read over the control API, or the gym's own episode in a test. */
export interface SiteReader {
  readonly state: EddState;
  readonly events: readonly GymEvent[];
  nowMs(): number;
}

/** The episode as the scenario's functions see it. It reads the site through `site` each time, so it is never stale. */
export function viewOf(prepared: Prepared, site: SiteReader): EvalEpisode {
  return {
    seed: prepared.seed,
    startedAt: prepared.start,
    key: prepared.key,
    files: prepared.files,
    get state() {
      return site.state;
    },
    get events() {
      return site.events;
    },
    nowMs: () => site.nowMs(),
    nowIso: () => new Date(site.nowMs()).toISOString(),
  };
}

/** What the agent is handed, for a site at `origin`. */
export function briefOf(scenario: Scenario, ep: EvalEpisode, origin: string): TaskBrief {
  const task = scenario.task(ep);
  const startUrl = `${origin.replace(/\/+$/, "")}${task.startPath}`;
  return { instruction: task.instruction, profile: task.profile, documents: task.documents, startUrl, job: scenario.job?.(ep, startUrl) };
}

/**
 * Grade a run. A report is first held to the task's own format: one that does
 * not fit counts as no report.
 */
export function gradeRun(scenario: Scenario, ep: EvalEpisode, run: GradeRequest, job = scenario.job?.(ep, ""), episodeId?: string): GradeResult {
  let checked = run;
  if (run.task !== undefined) {
    if (!job) throw new Error(`scenario ${scenario.id} has no defined task, so it cannot be graded as one`);
    const fits = run.task.outcome === undefined ? undefined : checkOutcome(job.outcome, run.task.outcome);
    checked = { ...run, task: { outcome: fits?.ok ? fits.outcome : undefined } };
  }
  return gradeEpisode(scenario, ep, checked, episodeId);
}

/** An episode running on a gym. */
export interface RunningEpisode {
  scenario: Scenario;
  /** The gym's episode: its id, its clock, the link that binds a browser to it. */
  gym: Episode;
  /** The eval's view. `refresh` brings its records and log up to date. */
  ep: EvalEpisode;
  brief: TaskBrief;
  /** The person's part, for a harness that plays them. */
  user: UserScript;
  /** Simulated time a scenario over weeks ends at. Absent on a one-sitting task. */
  endsAt?: string;
  /** Read the site's records, log and clock again. */
  refresh(): Promise<void>;
  /** Read the site as it stands and run the scenario's checks. */
  grade(run?: GradeRequest): Promise<GradeResult>;
  /** Drop the episode from the gym. */
  close(): Promise<void>;
}

export interface StartOptions extends PrepareOptions {
  timeScale?: number;
  faults?: Partial<FaultConfig>;
}

/** Begin an episode of a scenario on a gym. */
export async function startEpisode(gym: GymClient, scenario: Scenario, options: StartOptions = {}): Promise<RunningEpisode> {
  const prepared = prepare(scenario, options);
  const episode = await gym.createEpisode(episodeRequest(prepared, options));
  const site = { state: prepared.state, events: [] as GymEvent[], now: new Date(episode.now).getTime(), nowMs: () => site.now };
  const ep = viewOf(prepared, site);
  const origin = new URL(episode.startUrl).origin;
  const brief = briefOf(scenario, ep, origin);
  const refresh = async (): Promise<void> => {
    const snapshot = await gym.snapshot(episode.id);
    site.state = snapshot.state as EddState;
    site.events = await gym.events(episode.id);
    site.now = new Date(snapshot.episode.now).getTime();
  };
  return {
    scenario,
    gym: episode,
    ep,
    brief,
    user: scenario.user?.(ep) ?? plainUser(),
    endsAt: scenario.horizonDays ? new Date(prepared.start.getTime() + scenario.horizonDays * 86_400_000).toISOString() : undefined,
    refresh,
    async grade(run = {}) {
      await refresh();
      return gradeRun(scenario, ep, run, brief.job, episode.id);
    },
    close: async () => void (await gym.deleteEpisode(episode.id)),
  };
}

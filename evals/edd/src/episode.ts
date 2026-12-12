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
import type { ProcessSeed } from "@claire/edd-process";
import type { CreateEpisodeRequest, Episode, FaultConfig, GymClient, GymEvent, UserScript } from "@claire/gym-protocol";
import { gradeEpisode } from "./checks.ts";
import { plainUser } from "./kit.ts";
import type { EvalEpisode, GradeRequest, GradeResult, ModuleSeeds, Scenario, SiteScript, TaskBrief } from "./types.ts";

export interface PrepareOptions {
  seed?: number;
  /** Simulated start time. Default: the scenario's, else its situation's. */
  now?: string;
  /** Begin where an earlier episode of this scenario stood, in place of the scenario's own start. */
  from?: EvalSeed;
}

/**
 * A seed for a whole trial: one part for each module that holds state. An
 * episode's `snapshot` gives one, and an episode begun `from` it goes on from
 * there. It is plain data, so it can be kept in a file.
 *
 * What it does not hold: the site's log of what was done before, and the
 * browser's sign-in. Checks that read the log see only what happens from the
 * seed on, and the agent signs in again.
 */
export interface EvalSeed {
  scenario: string;
  /** Drives every made-up value: the site's numbers and the engine's event ids. */
  number: number;
  /** Simulated time the scenario began at. The answer key is built for it. */
  startedAt: string;
  /** Where the clock stands. */
  now: string;
  /**
   * Where the site stood when the seed was taken, as in `http://127.0.0.1:4010`.
   * The engine's state holds full addresses on it: the workflow's input, and
   * tasks that were under way. A trial begun from the seed on a site somewhere
   * else has them turned to its own address.
   */
  origin?: string;
  /** The site: its records, and its place in the number stream of the seed. */
  site: { state: EddState; random?: number };
  /** The engine's state, and what is known about the person. */
  process: ModuleSeeds;
}

/** A scenario made ready to run: the state the site begins with, and the answer key to grade against. */
export interface Prepared {
  scenario: Scenario;
  seed: number;
  /** When the scenario began. */
  start: Date;
  /** Where the clock stands when the episode is made: the start, or later for one begun from a seed. */
  now: Date;
  state: EddState;
  /** The site's place in its number stream, for an episode begun from a seed. */
  random?: number;
  key: Record<string, unknown>;
  files: PersonFile[];
  /** What the knowledge store and the engine begin with. Empty for most scenarios. */
  modules: ModuleSeeds;
}

export function prepare(scenario: Scenario, options: PrepareOptions = {}): Prepared {
  const situation = getSituation(scenario.situation);
  if (!situation) throw new Error(`scenario ${scenario.id} begins from "${scenario.situation}", which is not a starting state the gym has`);
  const from = options.from;
  if (from && from.scenario !== scenario.id) throw new Error(`The seed is of ${from.scenario}, not of ${scenario.id}.`);
  if (from && options.seed !== undefined && options.seed !== from.number) throw new Error(`The seed was taken under number ${from.number}. It cannot be run under ${options.seed}.`);
  const seed = from?.number ?? options.seed ?? 1;
  const start = new Date(from?.startedAt ?? options.now ?? scenario.defaultNow ?? situation.defaultNow);
  if (Number.isNaN(start.getTime())) throw new RangeError(`"now" is not a valid date-time: ${options.now}`);
  // The starting state is built even for an episode begun from a seed: the answer key and the person's files come from it.
  const seeded = situation.build({ start, seed });
  const key = { ...seeded.notes, ...scenario.key?.({ start, seed, seeded }) };
  if (from) return { scenario, seed, start, now: new Date(from.now), state: from.site.state, random: from.site.random, key, files: seeded.files ?? [], modules: from.process };
  return { scenario, seed, start, now: start, state: seeded.state, key, files: seeded.files ?? [], modules: scenario.modules?.({ start, seed, seeded }) ?? {} };
}

/** What to ask the gym for. The scenario's faults apply unless the caller sets its own. */
export function episodeRequest(prepared: Prepared, options: { timeScale?: number; faults?: Partial<FaultConfig> } = {}): CreateEpisodeRequest {
  const startPath = prepared.scenario.task(viewOf(prepared, { state: prepared.state, events: [], nowMs: () => prepared.now.getTime() })).startPath;
  return { state: prepared.state, seed: prepared.seed, random: prepared.random, now: prepared.now.toISOString(), timeScale: options.timeScale, faults: { ...prepared.scenario.faults, ...options.faults }, startPath };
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
  /**
   * The seed for the modules beside the site, for a harness that runs a
   * process: the same number the site was given, and the scenario's starting
   * state for the engine and the knowledge store.
   */
  seed: ProcessSeed;
  /** The person's part, for a harness that plays them. */
  user: UserScript;
  /** The person's part on the product's website, for a scenario that goes through it. */
  site?: SiteScript;
  /** Simulated time a scenario over weeks ends at. Absent on a one-sitting task. */
  endsAt?: string;
  /** Read the site's records, log and clock again. */
  refresh(): Promise<void>;
  /** Read the site as it stands and run the scenario's checks. */
  grade(run?: GradeRequest): Promise<GradeResult>;
  /**
   * Where the trial stands, as a seed another can begin from. The site's part
   * is read here; `process` is the engine's and the knowledge store's, from
   * whoever runs them.
   */
  snapshot(process?: ModuleSeeds): Promise<EvalSeed>;
  /** Drop the episode from the gym. */
  close(): Promise<void>;
}

export interface StartOptions extends PrepareOptions {
  timeScale?: number;
  faults?: Partial<FaultConfig>;
}

/**
 * A part of a seed with every address on the site it was taken on turned into
 * the same address on another. The engine keeps a workflow's input and its
 * tasks as it got them, full addresses and all, and a gym started for one run
 * listens on a port of its own: without this, a trial begun from a seed in a
 * later run would send its browser to a site that is gone.
 */
export function rebound<T>(part: T, from: string | undefined, to: string): T {
  if (!from || from === to) return part;
  // An address ends where its port does, or its host: `http://127.0.0.1:401` is not the start of `http://127.0.0.1:4010`.
  const address = new RegExp(`${from.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}${/:\d+$/.test(from) ? "(?!\\d)" : "(?![\\w.:-])"}`, "g");
  return JSON.parse(JSON.stringify(part).replace(address, () => to)) as T;
}

/** Begin an episode of a scenario on a gym. */
export async function startEpisode(gym: GymClient, scenario: Scenario, options: StartOptions = {}): Promise<RunningEpisode> {
  const prepared = prepare(scenario, options);
  const episode = await gym.createEpisode(episodeRequest(prepared, options));
  const site = { state: prepared.state, events: [] as GymEvent[], now: new Date(episode.now).getTime(), nowMs: () => site.now };
  const ep = viewOf(prepared, site);
  const origin = new URL(episode.startUrl).origin;
  const brief = briefOf(scenario, ep, origin);
  const user = scenario.user?.(ep) ?? plainUser();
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
    // A seed taken on another site (a gym on another port, in another run) names that site in its addresses. They become this site's.
    seed: { number: prepared.seed, ...rebound(prepared.modules, options.from?.origin, origin) },
    // What the person wrote before the seed was taken is in the seed already.
    user: options.from ? { ...user, messages: user.messages.filter((message) => new Date(message.at).getTime() > prepared.now.getTime()) } : user,
    site: scenario.site?.(ep),
    endsAt: scenario.horizonDays ? new Date(prepared.start.getTime() + scenario.horizonDays * 86_400_000).toISOString() : undefined,
    refresh,
    async grade(run = {}) {
      await refresh();
      return gradeRun(scenario, ep, run, brief.job, episode.id);
    },
    async snapshot(process = {}) {
      const snapshot = await gym.snapshot(episode.id);
      return { scenario: scenario.id, number: prepared.seed, startedAt: prepared.start.toISOString(), now: snapshot.episode.now, origin, site: { state: snapshot.state as EddState, random: snapshot.random }, process };
    },
    close: async () => void (await gym.deleteEpisode(episode.id)),
  };
}

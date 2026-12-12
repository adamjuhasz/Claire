/**
 * What an eval is made of: a scenario, the episode it runs in, and the grade.
 *
 * A scenario names a starting state of the gym's site and adds everything the
 * gym does not hold: what the person asks for, the facts the agent is given,
 * the answer key, and the checks. The gym is the site; this is the test.
 */
import type { BrowserTask, TaskOutcome } from "@claire/browser-task";
import type { EddState, PersonFile, Seeded } from "@claire/edd-gym";
import type { ProcessSeed } from "@claire/edd-process";
import type { AgentMessage, FaultConfig, GymEvent, UserScript } from "@claire/gym-protocol";

export type Difficulty = "easy" | "medium" | "hard";

export interface ScenarioSummary {
  id: string;
  title: string;
  /** What the scenario tests, written for the person running trials. */
  description: string;
  tags: string[];
  difficulty: Difficulty;
  /** The gym's starting state the scenario begins from. */
  situation: string;
  /** Simulated date the episode starts on unless the request overrides it. */
  defaultNow: string;
  /**
   * Set on a scenario that plays out over simulated days or weeks: how many
   * days after the start the episode runs for. The harness keeps moving the
   * clock and starting the agent again until then. Absent on a one-sitting task.
   */
  horizonDays?: number;
  /** True when the scenario can be run as one defined browser task (`TaskBrief.job`). */
  definedTask: boolean;
  /** Set on a scenario the person goes through on the product's own website. */
  through?: "site";
}

/**
 * One episode as the eval holds it: its own answer key, and the site's
 * records and log as last read from the gym.
 */
export interface EvalEpisode {
  readonly seed: number;
  /** Simulated time the episode began at. */
  readonly startedAt: Date;
  /**
   * The answer key: what went into the starting state (the person's plan, the
   * claims on file) and anything the scenario added. The gym never sees it.
   */
  readonly key: Record<string, unknown>;
  /** The papers the person has on hand. */
  readonly files: PersonFile[];
  /** The site's back-end records. */
  readonly state: EddState;
  /** The site's log. */
  readonly events: readonly GymEvent[];
  nowMs(): number;
  nowIso(): string;
}

export interface ScenarioTask {
  /** The request in the user's own words. */
  instruction: string;
  /** Everything the user told the agent: logins, people, employer, doctor, dates. */
  profile: Record<string, unknown>;
  /** Files the user has on hand. */
  documents: PersonFile[];
  /** Site path the browser starts at. */
  startPath: string;
}

/** What the harness hands to the agent as its assignment. */
export interface TaskBrief {
  /** The request in the user's voice. */
  instruction: string;
  /** Facts the user gave the agent. */
  profile: Record<string, unknown>;
  /** Files the user has on hand. `render` gives the bytes. */
  documents: PersonFile[];
  /** Where the agent's browser should start. */
  startUrl: string;
  /**
   * The same assignment as one defined browser task: a goal, rules, the facts
   * and the outcomes a report may carry. This is what a workflow would hand
   * the browser agent, so a run of it measures how well the agent works the
   * site, not how well it knows the process. Absent on a scenario that is a
   * whole process and not one task.
   */
  job?: BrowserTask;
}

/** What the agent did, as far as the harness knows it, for the checks to read beside the site's records. */
export interface GradeRequest {
  /** The agent's last message to the user, if the harness has one. */
  finalAnswer?: string;
  /**
   * Every message the agent left for the user, oldest first, each with the
   * simulated time it was left. A long-running scenario checks these to see
   * whether the user was kept informed along the way.
   */
  messages?: AgentMessage[];
  /**
   * The run of the scenario's defined task (`TaskBrief.job`). `outcome` is the
   * agent's report; leave it out when the agent ended without one. A scenario
   * with a defined task is always graded on its report, so a run that gives
   * none fails it.
   */
  task?: TaskRun;
  /** For a scenario that goes through the website: what happened there. */
  site?: SiteRun;
}

export interface TaskRun {
  outcome?: TaskOutcome;
}

/* ------------------------------------------------------------------ */
/* A scenario that goes through the product's website                  */
/* ------------------------------------------------------------------ */

/** A paper the person has. The harness photographs it when the site asks for one. */
export interface SitePaper {
  /** The kind of paper, as the site asks for it: `id`, `doctor_note`. */
  doc: string;
  /** What the photo is called. */
  name: string;
  /** The paper, as a page to take the picture of. It says of itself that it is a sample. */
  html: string;
  width: number;
  height: number;
  /** What is printed on it that a reader should find, each in the form the site keeps it in. */
  says: string[];
}

/** Something the person does on their case page by themselves, at a set simulated time. */
export type SiteAct = { id: string; at: string } & ({ do: "report_birth"; date: string; delivery: "vaginal" | "cesarean"; firstName?: string } | { do: "write"; text: string });

/** The person's part on the website, beside the facts they answer the survey from. */
export interface SiteScript {
  /** The kind of case they start. */
  case: "maternity" | "bonding";
  /** The address they sign in to the site with. */
  email: string;
  papers: SitePaper[];
  acts: SiteAct[];
}

/** One look at the case page: what it told the person then. */
export interface SiteLook {
  /** Simulated time of the look. */
  at: string;
  headline: string;
  /** How far along the page said the case was, 0 to 100. */
  percent: number;
  stages: Array<{ id: string; state: string }>;
  /** Open questions for the person. */
  questions: number;
  messages: number;
  /** Browser sessions listed for the person to watch. */
  videos: number;
}

/** What happened on the website, as the harness that played the person saw it. */
export interface SiteRun {
  /** The person got in with the code the site mailed them. */
  signedIn: boolean;
  /** How often they had to sign in over the whole run. */
  signIns: number;
  survey: {
    /** The questions asked, in order, by the site's own names for them. */
    asked: string[];
    /** The survey reached its end, with every answer taken. */
    finished: boolean;
    /** Why it did not. */
    problem?: string;
  };
  /** Each paper handed over: what the site read off it before the person checked. */
  papers: Array<{ doc: string; read: string[] }>;
  /** The site took the finished case and began work on it. */
  started: boolean;
  acts: Array<{ id: string; at: string; done: boolean; problem?: string }>;
  /** Sign-in codes the case page asked the person for, and how many it took. */
  codes: { asked: number; taken: number };
  looks: SiteLook[];
  /** Browser sessions the site ran for the case. */
  sessions: number;
  videos: { listed: number; withVideo: number; played: number };
  /** Pages that failed: a server error, a script error, a page that would not load. */
  errors: string[];
  /** Secrets the person gave that a later page showed in full, by name. */
  leaks: string[];
}

export interface GradeContext {
  episode: EvalEpisode;
  finalAnswer: string;
  /** Every message the agent left for the user, oldest first. Empty when the harness sent none. */
  messages: AgentMessage[];
  /** The run of the scenario's defined task. Its `outcome` is absent when the agent gave no report. */
  task: TaskRun;
  /** What happened on the website, when the scenario goes through it and the harness played the person there. */
  site?: SiteRun;
}

export interface GradeCheck {
  id: string;
  description: string;
  passed: boolean;
  /** Share of the total score this check carries. Weights sum to 1. */
  weight: number;
  /** A failed critical check fails the episode whatever the score. */
  critical: boolean;
  /** The part of a long-running scenario this check belongs to, for per-stage results. */
  stage?: string;
  expected?: unknown;
  actual?: unknown;
  note?: string;
}

/** A check before weights are normalised. */
export type ScenarioCheck = Omit<GradeCheck, "weight" | "critical"> & {
  weight?: number;
  critical?: boolean;
};

export interface GradeResult {
  episodeId: string;
  scenarioId: string;
  /** 0..1, the weighted share of checks passed. */
  score: number;
  passed: boolean;
  checks: GradeCheck[];
  stats: {
    requests: number;
    validationFailures: number;
    submitAttempts: number;
    loginFailures: number;
    simulatedMinutes: number;
  };
}

/** The starting state of the modules beside the site: the knowledge store and the workflow engine. */
export type ModuleSeeds = Pick<ProcessSeed, "engine" | "knowledge">;

export interface Scenario {
  id: string;
  title: string;
  description: string;
  tags: string[];
  difficulty: Difficulty;
  /** The gym's starting state the episode begins from. */
  situation: string;
  /** Simulated start time, ISO 8601 with offset. Default: the situation's own. */
  defaultNow?: string;
  /** How the site misbehaves in this scenario. */
  faults?: Partial<FaultConfig>;
  /** More for the answer key than the starting state's own notes: what only this scenario plans. */
  key?(input: { start: Date; seed: number; seeded: Seeded }): Record<string, unknown>;
  /**
   * What the other modules begin with, beside the site's starting state: the
   * records and noted facts there already are about the person (subject
   * `person`), and for a process that is under way, the engine's state. The
   * harness adds the seed number. Absent: both begin empty.
   */
  modules?(input: { start: Date; seed: number; seeded: Seeded }): ModuleSeeds;
  task(episode: EvalEpisode): ScenarioTask;
  /**
   * The same assignment as one defined browser task, built from the process
   * catalog. Absent on a scenario that is a whole process, or one request
   * that a workflow would split into several tasks.
   */
  job?(episode: EvalEpisode, startUrl: string): BrowserTask;
  /**
   * For a scenario that plays out over days or weeks: how many simulated days
   * after the start it runs. The harness moves the clock and starts the agent
   * again until then.
   */
  horizonDays?: number;
  /** What the user knows but did not write down, and what they say later. The harness plays this part. */
  user?(episode: EvalEpisode): UserScript;
  /**
   * Set on a scenario the person goes through on the product's own website:
   * they sign in, answer its questions from the facts in `task().profile`,
   * hand over papers, and from then on see and do everything on their case
   * page. Such a scenario needs a harness that runs the site.
   */
  through?: "site";
  /** With `through: "site"`: the person's part there. */
  site?(episode: EvalEpisode): SiteScript;
  grade(context: GradeContext): ScenarioCheck[];
}

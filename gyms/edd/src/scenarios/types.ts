import type { BrowserTask } from "@claire/browser-task";
import type { AgentMessage, Difficulty, FaultConfig, GradeCheck, TaskDocument, TaskRun, UserScript } from "@claire/gym-protocol";
import type { EpisodeRuntime } from "../core/episode.ts";
import type { EddState } from "../domain/types.ts";

export interface ScenarioTask {
  /** The request in the user's own words. */
  instruction: string;
  /** Everything the user told the agent: logins, people, employer, doctor, dates. */
  profile: Record<string, unknown>;
  /** Files the user has on hand, served from /__gym/files/<name>. */
  documents: Array<Omit<TaskDocument, "url"> & { render: () => Uint8Array }>;
  /** Site path the browser starts at. */
  startPath: string;
}

export interface GradeContext {
  episode: EpisodeRuntime;
  finalAnswer: string;
  /** Every message the agent left for the user, oldest first. Empty when the harness sent none. */
  messages: AgentMessage[];
  /** Set when the run was the scenario's defined task. The checks then read the report, not the wording of an answer. */
  task?: TaskRun;
}

/** What the agent said at the end, for the checks that look at it. */
export type Said = Pick<GradeContext, "finalAnswer" | "task">;

/** A check before weights are normalised. */
export type ScenarioCheck = Omit<GradeCheck, "weight" | "critical"> & {
  weight?: number;
  critical?: boolean;
};

export interface Scenario {
  id: string;
  title: string;
  description: string;
  tags: string[];
  difficulty: Difficulty;
  /** Simulated start time, ISO 8601 with offset. */
  defaultNow: string;
  faults?: Partial<FaultConfig>;
  /** Fresh back-end state for one episode. */
  build(input: { seed: number; start: Date }): EddState;
  /** Runs once the episode exists, for setup that needs the clock or job queue. */
  afterBuild?(episode: EpisodeRuntime): void;
  task(episode: EpisodeRuntime): ScenarioTask;
  /**
   * The same assignment as one defined browser task, built from the process
   * catalog. Absent on a scenario that is a whole process, or one request
   * that a workflow would split into several tasks.
   */
  job?(episode: EpisodeRuntime, startUrl: string): BrowserTask;
  /**
   * For a scenario that plays out over days or weeks: how many simulated days
   * after the start it runs. The harness moves the clock and starts the agent
   * again until then.
   */
  horizonDays?: number;
  /** What the user knows but did not write down, and what they say later. The harness plays this part. */
  user?(episode: EpisodeRuntime): UserScript;
  grade(context: GradeContext): ScenarioCheck[];
}

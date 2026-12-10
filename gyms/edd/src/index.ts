/**
 * Programmatic entry. `startGym` runs a server in this process; `createApp`
 * builds the app without one (tests, embedding in another server).
 */
export { startGym } from "./start.ts";
export type { RunningGym, StartGymOptions } from "./start.ts";
export { createApp } from "./http/app.tsx";
export { EpisodeStore, UnknownScenarioError } from "./core/store.ts";
export { EpisodeRuntime, DEFAULT_FAULTS } from "./core/episode.ts";
export { DEFAULT_SCENARIO_ID, getScenario, listScenarios } from "./scenarios/index.ts";
export { gradeEpisode, PASS_SCORE } from "./grader/grade.ts";
export { codebook } from "./domain/codebook.ts";
export type { Scenario, ScenarioTask } from "./scenarios/types.ts";
export type * from "./domain/types.ts";

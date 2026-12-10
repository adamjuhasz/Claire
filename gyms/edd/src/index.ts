/** Programmatic entry: build the gym app without starting a server (tests, embedding). */
export { createApp } from "./http/app.tsx";
export { EpisodeStore, UnknownScenarioError } from "./core/store.ts";
export { EpisodeRuntime, DEFAULT_FAULTS } from "./core/episode.ts";
export { DEFAULT_SCENARIO_ID, getScenario, listScenarios } from "./scenarios/index.ts";
export { gradeEpisode, PASS_SCORE } from "./grader/grade.ts";
export type { Scenario, ScenarioTask } from "./scenarios/types.ts";
export type * from "./domain/types.ts";

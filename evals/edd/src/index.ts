/**
 * The EDD eval: scenarios for the EDD gym, their answer keys and their checks.
 *
 * The gym (`@claire/edd-gym`) is a working copy of the sites and knows nothing
 * of this. A scenario names one of the gym's starting states and adds what the
 * agent is asked, the facts it is given, and how the result is judged.
 */
export { getScenario, listScenarios, summaryOf } from "./scenarios/index.ts";
export { Checks, gradeEpisode, PASS_SCORE } from "./checks.ts";
export { briefOf, episodeRequest, gradeRun, prepare, rebound, startEpisode, viewOf } from "./episode.ts";
export type { EvalSeed, Prepared, PrepareOptions, RunningEpisode, SiteReader, StartOptions } from "./episode.ts";
export { COMMON_USER_FACTS, factsOf, plainUser, USER_FALLBACK } from "./kit.ts";
export type * from "./types.ts";
export * from "./loops/index.ts";

/**
 * Programmatic entry. `startGym` runs a server in this process; `createApp`
 * builds the app without one (tests, embedding in another server).
 *
 * The gym is the site and its back office. It holds no tasks and grades
 * nothing. What it offers besides the site: the seed library for building a
 * starting state, and the readers a harness needs to make sense of the
 * records it gets back.
 */
export { startGym } from "./start.ts";
export type { RunningGym, StartGymOptions } from "./start.ts";
export { createApp } from "./http/app.tsx";
export { EpisodeStore, UnknownSituationError } from "./core/store.ts";
export { EpisodeRuntime, DEFAULT_FAULTS, DEFAULT_START_PATH } from "./core/episode.ts";
export * from "./seed/index.ts";
export { adjudicate, assessDocument, certify, reviewRequest } from "./domain/backoffice.ts";
export { claimsFor, matchEmployerByName, standardizeAddress, type Records } from "./domain/claims.ts";
export { codebook } from "./domain/codebook.ts";
export type * from "./domain/types.ts";

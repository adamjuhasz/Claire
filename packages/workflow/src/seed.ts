/**
 * Starting an engine from a known state, and making its ids repeat.
 *
 * Two things a test or an eval wants from an engine, and production does not:
 *
 * - **A starting state.** `engine.snapshot()` gives the engine's whole state
 *   as plain data: its events, its runs with their histories, their timers,
 *   the activities waiting for another try, the questions open for a person.
 *   A new engine given that as `seed` begins where the first one stood. Call
 *   `recover()` on it, as after any restart: each run is replayed against its
 *   history and goes on from there. So a run can be brought to a point once
 *   (the claim filed, the delivery reported) and many trials started from it.
 *   The workflow code must be the code that wrote the history, as for any
 *   replay.
 * - **Ids that repeat.** The one value the engine makes up is the id of an
 *   event that came without one. `seededIds(n)` makes those from a number, so
 *   two engines given the same events under the same seed hold the same ids.
 */
import type { StoreDump } from "./store.ts";

/** An engine's whole state, as plain data. */
export interface EngineSeed {
  format: 1;
  /** The engine's clock when it was taken. A seeded engine's clock should start here or later. */
  takenAt: string;
  /** Ids the engine had made up. An engine seeded from this skips that many in its own source of ids, so a seeded source goes on where it stopped. */
  idsMade?: number;
  tables: StoreDump;
}

/**
 * A source of ids that gives the same ids, in the same order, for the same
 * seed. An engine seeded from a snapshot goes on in the sequence from where
 * the snapshot's engine stopped. On a store reopened from a file it would
 * start the sequence again, and the engine drops an event whose id it has
 * seen: use it with a fresh store or a seed.
 */
export function seededIds(seed: number): () => string {
  // mulberry32
  let state = seed >>> 0 || 0x9e3779b9;
  const next = (): number => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return (t ^ (t >>> 14)) >>> 0;
  };
  const hex = (): string => next().toString(16).padStart(8, "0");
  let count = 0;
  // The count keeps two ids apart even if the generator ever repeated itself.
  return () => `${hex()}${hex()}-${(++count).toString(36)}`;
}

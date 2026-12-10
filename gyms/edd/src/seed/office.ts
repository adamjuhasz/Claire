/**
 * The back office with no site in front of it. A starting state often begins
 * in the middle of things: a claim certified and decided, a request already
 * handled. This runs that back-office work on a state before any episode
 * exists, at the time the episode will begin.
 */
import { SimClock } from "../core/clock.ts";
import { EpisodeRuntime } from "../core/episode.ts";
import { reviewRequest, runJob } from "../domain/backoffice.ts";
import type { Claim, EddState } from "../domain/types.ts";

const DAY_MS = 86_400_000;

/** Kept apart from the episode's own random stream, so an id made here cannot turn up again in the episode. */
const SEED_STREAM = 0x5eed0ff1;

export function seedOffice(state: EddState, start: Date, seed = 1): EpisodeRuntime {
  return new EpisodeRuntime("seed", (seed ^ SEED_STREAM) >>> 0, new SimClock(start, 0), state, {}, runJob, start);
}

/** A request the claimant sent before the start, already handled by EDD, with its Inbox messages dated as they would be. */
export function earlierRequest(office: EpisodeRuntime, claim: Claim, type: string, explanation: string, sentDaysAgo: number, handledDaysAgo: number): void {
  const startMs = office.startedAt.getTime();
  const request = { id: `U${office.rng.digits(11)}`, type, explanation, submittedAt: new Date(startMs - sentDaysAgo * DAY_MS).toISOString() };
  claim.requests.push(request);
  const before = new Set(office.state.inbox.map((m) => m.id));
  reviewRequest(office, claim.id, request.id);
  office.runDueJobs();
  backdate(office, before, handledDaysAgo);
}

/** Inbox messages delivered while seeding carry the start time. Give the new ones the day they would have come. */
export function backdate(office: EpisodeRuntime, before: Set<string>, daysAgoReceived: number): void {
  const at = new Date(office.startedAt.getTime() - daysAgoReceived * DAY_MS).toISOString();
  for (const message of office.state.inbox) if (!before.has(message.id)) message.receivedAt = at;
}

import type { CreateEpisodeRequest } from "@claire/gym-protocol";
import { runJob } from "../domain/backoffice.ts";
import type { EddState } from "../domain/types.ts";
import { NOW } from "../seed/cases.ts";
import { DEFAULT_SITUATION_ID, getSituation } from "../seed/situations.ts";
import { SimClock } from "./clock.ts";
import { DEFAULT_START_PATH, EpisodeRuntime } from "./episode.ts";
import { Rng } from "./rng.ts";

export class UnknownSituationError extends Error {}

const LISTS = ["identities", "accounts", "employers", "wages", "drafts", "claims", "inbox", "mail", "jobs"] as const;
const MAPS = ["policy", "knownFiles", "counters"] as const;

/** A state handed in from outside has every part the back end reads. What is in the parts is the sender's business. */
function checkState(state: unknown): EddState {
  const held = state as Record<string, unknown> | null;
  if (!held || typeof held !== "object" || Array.isArray(held)) throw new RangeError('"state" must be an object.');
  for (const key of LISTS) if (!Array.isArray(held[key])) throw new RangeError(`"state.${key}" must be a list.`);
  for (const key of MAPS) if (!held[key] || typeof held[key] !== "object" || Array.isArray(held[key])) throw new RangeError(`"state.${key}" must be an object.`);
  return structuredClone(held) as unknown as EddState;
}

/** Holds every live episode in memory. Episodes share nothing. */
export class EpisodeStore {
  private readonly episodes = new Map<string, EpisodeRuntime>();
  private readonly idRng = new Rng(Date.now() & 0xffffffff);

  constructor(readonly defaultSituationId: string = DEFAULT_SITUATION_ID) {}

  /**
   * Begin an episode from records handed in (`state`), or from one of the
   * gym's named starting states. Either way the site then runs by its own
   * rules from the start time on.
   */
  create(request: CreateEpisodeRequest = {}, id?: string): EpisodeRuntime {
    const seed = request.seed ?? 1;
    const situation = request.state === undefined ? getSituation(request.situation ?? this.defaultSituationId) : undefined;
    if (request.state === undefined && !situation) throw new UnknownSituationError(`no situation named "${request.situation ?? this.defaultSituationId}"`);
    const start = new Date(request.now ?? situation?.defaultNow ?? NOW);
    if (Number.isNaN(start.getTime())) throw new RangeError(`"now" is not a valid date-time: ${request.now}`);
    const startPath = request.startPath ?? DEFAULT_START_PATH;
    if (typeof startPath !== "string" || !startPath.startsWith("/") || startPath.startsWith("//")) throw new RangeError('"startPath" must be a path on the site, beginning with "/".');
    if (request.random !== undefined && (!Number.isInteger(request.random) || request.random < 0 || request.random > 0xffffffff)) throw new RangeError('"random" must be a whole number as a snapshot gave it.');
    if (request.random !== undefined && request.state === undefined) throw new RangeError('"random" goes with a "state": it is where that state\'s number stream stood.');
    const state = situation ? situation.build({ start, seed }).state : checkState(request.state);
    const clock = new SimClock(start, request.timeScale ?? 1);
    const episodeId = id ?? this.newId();
    const episode = new EpisodeRuntime(episodeId, seed, clock, state, { ...request.faults }, runJob, start, startPath, request.random);
    episode.log("episode.created", { situation: situation?.id, seed, now: start.toISOString() });
    this.episodes.set(episodeId, episode);
    return episode;
  }

  get(id: string): EpisodeRuntime | undefined {
    return this.episodes.get(id);
  }

  /** The episode a bare browser lands in when it was never bound to one. */
  default(): EpisodeRuntime {
    return this.episodes.get("default") ?? this.create({ situation: this.defaultSituationId }, "default");
  }

  list(): EpisodeRuntime[] {
    return [...this.episodes.values()];
  }

  delete(id: string): boolean {
    return this.episodes.delete(id);
  }

  private newId(): string {
    for (;;) {
      const id = `ep-${this.idRng.token(10)}`;
      if (!this.episodes.has(id)) return id;
    }
  }
}

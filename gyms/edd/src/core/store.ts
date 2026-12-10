import type { CreateEpisodeRequest } from "@claire/gym-protocol";
import { runJob } from "../domain/backoffice.ts";
import { getScenario } from "../scenarios/index.ts";
import { SimClock } from "./clock.ts";
import { EpisodeRuntime } from "./episode.ts";
import { Rng } from "./rng.ts";

export class UnknownScenarioError extends Error {}

/** Holds every live episode in memory. Episodes share nothing. */
export class EpisodeStore {
  private readonly episodes = new Map<string, EpisodeRuntime>();
  private readonly idRng = new Rng(Date.now() & 0xffffffff);

  constructor(readonly defaultScenarioId: string) {}

  create(request: CreateEpisodeRequest, id?: string): EpisodeRuntime {
    const scenario = getScenario(request.scenarioId);
    if (!scenario) throw new UnknownScenarioError(`no scenario named "${request.scenarioId}"`);
    const seed = request.seed ?? 1;
    const start = new Date(request.now ?? scenario.defaultNow);
    if (Number.isNaN(start.getTime())) throw new RangeError(`"now" is not a valid date-time: ${request.now}`);
    const clock = new SimClock(start, request.timeScale ?? 1);
    const episodeId = id ?? this.newId();
    const episode = new EpisodeRuntime(
      episodeId,
      scenario,
      seed,
      clock,
      scenario.build({ seed, start }),
      { ...scenario.faults, ...request.faults },
      runJob,
      start,
    );
    scenario.afterBuild?.(episode);
    episode.log("episode.created", { scenarioId: scenario.id, seed, now: start.toISOString() });
    this.episodes.set(episodeId, episode);
    return episode;
  }

  get(id: string): EpisodeRuntime | undefined {
    return this.episodes.get(id);
  }

  /** The episode a bare browser lands in when it was never bound to one. */
  default(): EpisodeRuntime {
    return this.episodes.get("default") ?? this.create({ scenarioId: this.defaultScenarioId }, "default");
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

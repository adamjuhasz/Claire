import type { AddressInfo } from "node:net";
import { serve } from "@hono/node-server";
import { EpisodeStore, UnknownScenarioError } from "./core/store.ts";
import { createApp } from "./http/app.tsx";
import { DEFAULT_SCENARIO_ID, getScenario } from "./scenarios/index.ts";

export interface StartGymOptions {
  /** Port to listen on. 0 (the default) picks a free one. */
  port?: number;
  /** Address to bind. Defaults to this machine only. */
  hostname?: string;
  /** Scenario behind the default episode, the one a browser gets with no episode cookie. */
  scenario?: string;
}

export interface RunningGym {
  /** Base URL for a browser and for `GymClient`, e.g. `http://127.0.0.1:41873`. */
  origin: string;
  port: number;
  hostname: string;
  store: EpisodeStore;
  /** Stop listening and drop open connections. */
  close(): Promise<void>;
}

/**
 * Start a gym server in this process. A trial runner calls this once, then
 * talks to the gym through `GymClient` at `origin`, the same way it would talk
 * to a gym started from the command line.
 *
 * Throws `UnknownScenarioError` when `scenario` is not a known scenario id.
 */
export async function startGym(options: StartGymOptions = {}): Promise<RunningGym> {
  const hostname = options.hostname ?? "127.0.0.1";
  const scenario = options.scenario ?? DEFAULT_SCENARIO_ID;
  if (!getScenario(scenario)) throw new UnknownScenarioError(`no scenario named "${scenario}"`);
  const store = new EpisodeStore(scenario);
  const app = createApp(store);

  return new Promise((resolve, reject) => {
    const server = serve({ fetch: app.fetch, port: options.port ?? 0, hostname }, (info: AddressInfo) => {
      server.off("error", reject);
      const reachable = hostname === "0.0.0.0" || hostname === "::" ? "127.0.0.1" : hostname;
      resolve({
        origin: `http://${reachable}:${info.port}`,
        port: info.port,
        hostname,
        store,
        close: () =>
          new Promise<void>((done, fail) => {
            server.close((error) => (error ? fail(error) : done()));
            if ("closeAllConnections" in server) server.closeAllConnections();
          }),
      });
    });
    server.once("error", reject);
  });
}

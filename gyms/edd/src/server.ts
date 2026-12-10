#!/usr/bin/env -S npx tsx
/**
 * Start the EDD gym.
 *
 *   PORT=4010 HOST=127.0.0.1 EDD_GYM_SCENARIO=di-pregnancy-standard pnpm gym
 *
 * It binds to this machine only unless HOST says otherwise. This is a test
 * double with made-up data; do not put it on a public address.
 */
import { serve } from "@hono/node-server";
import { EpisodeStore } from "./core/store.ts";
import { createApp } from "./http/app.tsx";
import { DEFAULT_SCENARIO_ID, listScenarios } from "./scenarios/index.ts";

const port = Number(process.env.PORT ?? 4010);
const hostname = process.env.HOST ?? "127.0.0.1";
const scenario = process.env.EDD_GYM_SCENARIO ?? DEFAULT_SCENARIO_ID;

if (!listScenarios().some((s) => s.id === scenario)) {
  console.error(`Unknown scenario "${scenario}". Known: ${listScenarios().map((s) => s.id).join(", ")}`);
  process.exit(1);
}

const store = new EpisodeStore(scenario);
const app = createApp(store);

serve({ fetch: app.fetch, port, hostname }, (info) => {
  const origin = `http://${hostname === "0.0.0.0" ? "127.0.0.1" : hostname}:${info.port}`;
  console.log(`EDD gym (simulation) listening on ${origin}`);
  console.log(`  site:        ${origin}/myedd/s/login   (default episode: ${scenario})`);
  console.log(`  mailbox:     ${origin}/mail`);
  console.log(`  control API: ${origin}/__gym/health`);
});

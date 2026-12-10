#!/usr/bin/env -S npx tsx
/**
 * Start the EDD gym from the command line.
 *
 *   PORT=4010 HOST=127.0.0.1 EDD_GYM_SCENARIO=di-pregnancy-standard pnpm gym
 *
 * It binds to this machine only unless HOST says otherwise. This is a test
 * double with made-up data; do not put it on a public address.
 */
import { DEFAULT_SCENARIO_ID, listScenarios } from "./scenarios/index.ts";
import { startGym } from "./start.ts";

const scenario = process.env.EDD_GYM_SCENARIO ?? DEFAULT_SCENARIO_ID;

if (!listScenarios().some((s) => s.id === scenario)) {
  console.error(`Unknown scenario "${scenario}". Known: ${listScenarios().map((s) => s.id).join(", ")}`);
  process.exit(1);
}

const gym = await startGym({
  port: Number(process.env.PORT ?? 4010),
  hostname: process.env.HOST ?? "127.0.0.1",
  scenario,
});

console.log(`EDD gym (simulation) listening on ${gym.origin}`);
console.log(`  site:        ${gym.origin}/myedd/s/login   (default episode: ${scenario})`);
console.log(`  mailbox:     ${gym.origin}/mail`);
console.log(`  control API: ${gym.origin}/__gym/health`);

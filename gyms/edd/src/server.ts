#!/usr/bin/env -S npx tsx
/**
 * Start the EDD gym from the command line.
 *
 *   PORT=4010 HOST=127.0.0.1 EDD_GYM_SITUATION=claimant pnpm gym
 *
 * It binds to this machine only unless HOST says otherwise. This is a test
 * double with made-up data; do not put it on a public address.
 */
import { MAYA } from "./seed/people.ts";
import { DEFAULT_SITUATION_ID, listSituations } from "./seed/situations.ts";
import { startGym } from "./start.ts";

const situation = process.env.EDD_GYM_SITUATION ?? DEFAULT_SITUATION_ID;

if (!listSituations().some((s) => s.id === situation)) {
  console.error(`Unknown situation "${situation}". Known:\n${listSituations().map((s) => `  ${s.id}: ${s.summary}`).join("\n")}`);
  process.exit(1);
}

const gym = await startGym({
  port: Number(process.env.PORT ?? 4010),
  hostname: process.env.HOST ?? "127.0.0.1",
  situation,
});

console.log(`EDD gym (simulation) listening on ${gym.origin}`);
console.log(`  site:        ${gym.origin}/myedd/s/login   (default episode: ${situation})`);
if (situation === DEFAULT_SITUATION_ID) console.log(`  sign in as:  ${MAYA.email} / ${MAYA.password} (made-up person; her sign-in codes come to the mailbox)`);
console.log(`  mailbox:     ${gym.origin}/mail`);
console.log(`  control API: ${gym.origin}/__gym/health`);

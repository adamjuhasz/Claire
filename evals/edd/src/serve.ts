#!/usr/bin/env -S npx tsx
/**
 * Try a scenario by hand: start a gym in this process, put one scenario's
 * starting state on it, and print what the person asks for and the facts an
 * agent would be given. Ctrl-C runs the scenario's checks over the site as
 * you left it.
 *
 *   pnpm --filter @claire/edd-eval serve                    list the scenarios
 *   pnpm --filter @claire/edd-eval serve di-two-employers   start one
 *
 * PORT and HOST pick the address. It binds to this machine only by default.
 */
import { startGym } from "@claire/edd-gym";
import { GymClient } from "@claire/gym-protocol";
import { getScenario, listScenarios, startEpisode } from "./index.ts";

const id = process.argv[2];
const scenario = id ? getScenario(id) : undefined;
if (!scenario) {
  if (id) console.error(`No scenario named "${id}".\n`);
  for (const s of listScenarios()) console.log(`${s.id.padEnd(30)} ${s.difficulty.padEnd(7)} ${s.title}`);
  process.exit(id ? 1 : 0);
}

const server = await startGym({ port: Number(process.env.PORT ?? 4010), hostname: process.env.HOST ?? "127.0.0.1" });
const running = await startEpisode(new GymClient({ baseUrl: server.origin }), scenario, { timeScale: 1 });

console.log(`${scenario.id}: ${scenario.title}\n`);
console.log(`The request:\n${running.brief.instruction}\n`);
console.log(`What the person told the agent:\n${JSON.stringify(running.brief.profile, null, 2)}\n`);
if (running.brief.documents.length) console.log(`Files on hand: ${running.brief.documents.map((d) => d.name).join(", ")}\n`);
console.log(`Open ${running.gym.enterUrl}`);
console.log(`Mailbox (sign-in codes land here): ${server.origin}/mail`);
console.log("\nCtrl-C to stop and see how the site stands against the scenario's checks.");

process.on("SIGINT", async () => {
  // No report is given here, so the checks on a report fail. The rest read the site as it was left.
  const grade = await running.grade(scenario.job ? { task: {} } : {});
  console.log("");
  for (const check of grade.checks) console.log(`${check.passed ? "pass" : "FAIL"}  ${check.critical ? "*" : " "} ${check.id.padEnd(28)} ${check.description}`);
  console.log(`\nscore ${grade.score}  (* = critical)`);
  await server.close();
  process.exit(0);
});

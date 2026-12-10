#!/usr/bin/env -S npx tsx
/**
 * Small command line for a running gym. Handy when wiring up an agent by hand.
 *
 *   pnpm --filter @claire/edd-gym episode scenarios
 *   pnpm --filter @claire/edd-gym episode new di-pregnancy-standard [--seed 7] [--frozen]
 *   pnpm --filter @claire/edd-gym episode mail <episodeId>
 *   pnpm --filter @claire/edd-gym episode advance <episodeId> <days>
 *   pnpm --filter @claire/edd-gym episode grade <episodeId> [final answer...]
 *
 * GYM_URL picks the server. Default: http://127.0.0.1:4010
 */
import { GymApiError, GymClient } from "@claire/gym-protocol";

const baseUrl = process.env.GYM_URL ?? "http://127.0.0.1:4010";
const client = new GymClient({ baseUrl });
const [command, ...args] = process.argv.slice(2);

function need(value: string | undefined, what: string): string {
  if (!value) {
    console.error(`Missing ${what}. Run with no arguments to see usage.`);
    process.exit(2);
  }
  return value;
}

async function main(): Promise<void> {
  switch (command) {
    case "scenarios": {
      for (const s of await client.listScenarios()) console.log(`${s.id.padEnd(30)} ${s.difficulty.padEnd(7)} ${s.title}`);
      return;
    }
    case "new": {
      const scenarioId = need(args[0], "scenario id");
      const seedAt = args.indexOf("--seed");
      const episode = await client.createEpisode({
        scenarioId,
        seed: seedAt === -1 ? undefined : Number(args[seedAt + 1]),
        timeScale: args.includes("--frozen") ? 0 : 1,
      });
      console.log(JSON.stringify(episode, null, 2));
      console.error(`\nOpen ${episode.enterUrl} in the agent's browser. Mailbox: ${baseUrl}/mail`);
      return;
    }
    case "mail": {
      const id = need(args[0], "episode id");
      const response = await fetch(`${baseUrl}/__gym/episodes/${id}/mail`);
      console.log(JSON.stringify(await response.json(), null, 2));
      return;
    }
    case "advance": {
      const id = need(args[0], "episode id");
      const days = Number(need(args[1], "number of days"));
      const episode = await client.advance(id, { days });
      console.log(`Simulated time is now ${episode.now}`);
      return;
    }
    case "grade": {
      const id = need(args[0], "episode id");
      const result = await client.grade(id, { finalAnswer: args.slice(1).join(" ") });
      for (const check of result.checks) console.log(`${check.passed ? "pass" : "FAIL"}  ${check.critical ? "*" : " "} ${check.id.padEnd(28)} ${check.description}`);
      console.log(`\nscore ${result.score}  ${result.passed ? "PASSED" : "FAILED"}  (* = critical)`);
      console.log(JSON.stringify(result.stats));
      return;
    }
    default:
      console.log("Usage: episode <scenarios | new <scenario> [--seed N] [--frozen] | mail <id> | advance <id> <days> | grade <id> [answer...]>");
  }
}

main().catch((error) => {
  if (error instanceof GymApiError) console.error(error.message);
  else if (error instanceof TypeError) console.error(`Could not reach the gym at ${baseUrl}. Is it running? (pnpm gym)`);
  else console.error(error);
  process.exit(1);
});

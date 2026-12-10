#!/usr/bin/env -S npx tsx
/**
 * Small command line for a running gym. Handy when wiring up an agent by hand.
 *
 *   pnpm --filter @claire/edd-gym episode situations
 *   pnpm --filter @claire/edd-gym episode new claim-paying [--seed 7] [--frozen]
 *   pnpm --filter @claire/edd-gym episode mail <episodeId>
 *   pnpm --filter @claire/edd-gym episode advance <episodeId> <days>
 *
 * A situation is a starting state of the site. The gym holds no tasks and
 * grades nothing; for that, see evals/edd.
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
    case "situations": {
      for (const s of await client.listSituations()) console.log(`${s.id.padEnd(30)} ${s.summary}`);
      return;
    }
    case "new": {
      const situation = need(args[0], "situation id");
      const seedAt = args.indexOf("--seed");
      const episode = await client.createEpisode({
        situation,
        seed: seedAt === -1 ? undefined : Number(args[seedAt + 1]),
        timeScale: args.includes("--frozen") ? 0 : 1,
      });
      console.log(JSON.stringify(episode, null, 2));
      console.error(`\nOpen ${episode.enterUrl} in the agent's browser. Mailbox: ${baseUrl}/mail`);
      return;
    }
    case "mail": {
      const id = need(args[0], "episode id");
      console.log(JSON.stringify(await client.mail(id), null, 2));
      return;
    }
    case "advance": {
      const id = need(args[0], "episode id");
      const days = Number(need(args[1], "number of days"));
      const episode = await client.advance(id, { days });
      console.log(`Simulated time is now ${episode.now}`);
      return;
    }
    default:
      console.log("Usage: episode <situations | new <situation> [--seed N] [--frozen] | mail <id> | advance <id> <days>>");
  }
}

main().catch((error) => {
  if (error instanceof GymApiError) console.error(error.message);
  else if (error instanceof TypeError) console.error(`Could not reach the gym at ${baseUrl}. Is it running? (pnpm gym)`);
  else console.error(error);
  process.exit(1);
});

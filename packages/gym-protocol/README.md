# @claire/gym-protocol

The contract between a gym and whatever drives it: types for the control API, and `GymClient`, a typed client for it. Nothing here knows about EDD.

A gym is a working copy of a website and the office behind it. It holds no tasks and grades nothing, so this contract has no task and no grade in it either. An eval keeps those and uses this package to start episodes and read what happened. A second gym (another state, another agency) would serve the same API.

```ts
import { GymClient } from "@claire/gym-protocol";

const gym = new GymClient({ baseUrl: "http://127.0.0.1:4010" });

await gym.listSituations();                  // the gym's named starting states
const episode = await gym.createEpisode({ situation: "claim-paying", timeScale: 0, seed: 1 });
episode.enterUrl;                            // open this in the agent's browser

await gym.mail(episode.id);                  // the user's email, texts and post
await gym.advance(episode.id, { days: 14 }); // move simulated time; back-office work runs on the way
await gym.events(episode.id);                // what happened, in order
await gym.snapshot(episode.id);              // the site's records
```

`createEpisode` takes `{ situation }`, or `{ state }`: a whole set of records to begin from. An eval posts records, so the gym never learns what the eval is about to ask.

`seed` drives every value the gym makes up. `snapshot` gives back the records and `random`, the episode's place in the seed's number stream. Post both to `createEpisode` with the same `seed`, and a new episode goes on from there.

`playEpisode` is the loop for a process that runs by itself, such as a workflow engine. It hands the process the mail that arrived and what the user wrote, answers its questions from a scripted user, and moves the simulated clock to whatever comes next.

## Changing it

This package is the seam between the gym and everything else, so change it with care. Add fields rather than rename them. A gym-specific action goes through `backoffice(id, action, params)`, not a new method here.

# @claire/gym-protocol

The contract between a gym and whatever drives it. Types for the control API, and `GymClient`, a typed client for it. Nothing here knows about EDD.

A gym is a working copy of a website and the office behind it. It holds no tasks and grades nothing, so this contract has no task and no grade in it either: an eval keeps those and uses this package to start episodes and read what happened. A second gym (another state, another agency) would serve the same API.

```ts
import { GymClient } from "@claire/gym-protocol";

const gym = new GymClient({ baseUrl: "http://127.0.0.1:4010" });

await gym.listSituations();                  // the gym's named starting states
const episode = await gym.createEpisode({ situation: "claim-paying", timeScale: 0, seed: 1 });
episode.enterUrl;  // open this in the agent's browser

await gym.mail(episode.id);                  // the user's email, texts and post
await gym.advance(episode.id, { days: 14 }); // move simulated time; back-office work runs on the way
await gym.events(episode.id);                // what happened, in order
await gym.snapshot(episode.id);              // the site's records, and what each coded answer in them means
```

`createEpisode` takes `{ situation }`, or `{ state }`: a whole set of records to begin from. An eval posts records, so the gym never learns what the eval is about to ask.

## What is in it

| File | Holds |
| --- | --- |
| `src/types.ts` | `Episode`, `CreateEpisodeRequest`, `SituationSummary`, `FaultConfig`, `GymEvent`, `MailMessage`, `EpisodeSnapshot`, `CodeMeaning` and the request bodies |
| `src/client.ts` | `GymClient` and `GymApiError` |
| `src/enter.ts` | `enterCookies`: the cookies that put a browser inside an episode |
| `src/user.ts` | `UserScript` and `answerFrom`: a scripted user's answer to a question, from a fact sheet |
| `src/play.ts` | `playEpisode`: the world around a process that runs by itself |

A failed call throws `GymApiError` with the HTTP status and the gym's `{ error, message }` body.

## Playing an episode with a process

`playEpisode(gym, episodeId, process, { user, until })` is the loop for anything that is not a chat: a workflow engine, say. It hands the process the mail that arrived and what the user wrote, lets it do what is due, answers its questions to the person from the `user` script, and moves the simulated clock to whatever comes next (new mail, the user's next message, the process's own next timer, the end). The process is anything with `mail`, `userMessage`, `settle`, `questions`, `answer`, `nextWakeAt` and `done`. The user script comes from the caller, since the gym has no user of its own.

## Changing it

This package is the seam between the gym and everything else, so change it with care. Add fields rather than rename them. A gym-specific action goes through `backoffice(id, action, params)`, not a new method here.

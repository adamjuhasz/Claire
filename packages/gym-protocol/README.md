# @claire/gym-protocol

The contract between a gym and whatever runs trials against it. Types for the control API, and `GymClient`, a typed client for it. No dependencies, and nothing here knows about EDD.

An agent or trial runner imports this package and never imports a gym's source. A second gym (another state, another agency) would serve the same API and work with the same runner.

```ts
import { GymClient } from "@claire/gym-protocol";

const gym = new GymClient({ baseUrl: "http://127.0.0.1:4010" });

const episode = await gym.createEpisode({ scenarioId: "di-pregnancy-standard", timeScale: 0, seed: 1 });
episode.task;      // what the user asked for, their details, their files
episode.enterUrl;  // open this in the agent's browser

await gym.mail(episode.id);                  // the user's email, texts and post
await gym.advance(episode.id, { days: 14 }); // move simulated time; back-office work runs on the way
await gym.events(episode.id);                // what happened, in order
const result = await gym.grade(episode.id, { finalAnswer: "..." });
```

## What is in it

| File | Holds |
| --- | --- |
| `src/types.ts` | `ScenarioSummary`, `Episode`, `TaskBrief`, `FaultConfig`, `GymEvent`, `MailMessage`, `GradeResult` and the request bodies |
| `src/client.ts` | `GymClient` and `GymApiError` |

A failed call throws `GymApiError` with the HTTP status and the gym's `{ error, message }` body.

## Changing it

This package is the seam between the agent side and the gym side, so change it with care. Add fields rather than rename them. A gym-specific action goes through `backoffice(id, action, params)`, not a new method here.

# @claire/gym-protocol

The contract between a gym and whatever runs trials against it. Types for the control API, and `GymClient`, a typed client for it. It depends only on `@claire/browser-task`, for the shape of a task, and nothing here knows about EDD.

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
| `src/enter.ts` | `enterCookies` (the cookies that put a browser inside an episode) and `fetchDocuments` (the files the person has on hand) |
| `src/user.ts` | `answerFrom`: the scripted user's answer to a question, from the scenario's fact sheet |
| `src/play.ts` | `playEpisode`: the world around a process that runs by itself |

A failed call throws `GymApiError` with the HTTP status and the gym's `{ error, message }` body.

## A scenario's defined task

Besides the request in the person's words, a scenario can carry a **defined task**: `episode.task.job`, a [`BrowserTask`](../browser-task) with a goal, rules, the facts, and the outcomes the agent may report. `ScenarioSummary.definedTask` says whether it has one. A harness that ran the task sends the agent's report with the grade request, and the gym scores the report against the state of the site:

```ts
const result = await gym.grade(episode.id, { task: { outcome: report } });   // leave `outcome` out when the agent ended without a report
```

## Playing an episode with a process

`playEpisode(gym, episodeId, process, options)` is the loop for anything that is not a chat: a workflow engine, say. It hands the process the mail that arrived and what the user wrote, lets it do what is due, answers its questions to the person from the scenario's script, and moves the simulated clock to whatever comes next (new mail, the user's next message, the process's own next timer, the end). The process is anything with `mail`, `userMessage`, `settle`, `questions`, `answer`, `nextWakeAt` and `done`.

## Changing it

This package is the seam between the agent side and the gym side, so change it with care. Add fields rather than rename them. A gym-specific action goes through `backoffice(id, action, params)`, not a new method here.

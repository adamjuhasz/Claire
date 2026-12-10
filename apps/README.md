# apps

The agent and its trial runner go here, one folder per app. The workspace file already includes `apps/*`.

## Rules

- The **agent** depends on `@claire/gym-protocol` at most (for the task brief types) and may use `@claire/edd-rules` for SDI rules. It must not depend on `@claire/edd-gym`: the gym holds scenario answers and grader code, and the agent has to work the same against the real site, where neither exists.
- The **trial runner** depends on `@claire/gym-protocol` and the agent. It may depend on `@claire/edd-gym` for one thing: `startGym`, to bring a gym up in its own process. Everything after that goes over HTTP through `GymClient`, so the runner works the same against a gym started from a shell or on another machine.
- No app imports another package by relative path. `pnpm check:boundaries` fails if one does.

A suggested split, so the agent stays free of anything gym-shaped:

```
apps/
  agent/          The browser agent. Input: a task brief and a start URL. Output: a final message.
  trial-runner/   Starts a gym, creates episodes, runs the agent, grades, writes results.
```

## A trial, in outline

```ts
import { GymClient } from "@claire/gym-protocol";
import { startGym } from "@claire/edd-gym";

const server = await startGym();                       // free port on 127.0.0.1
const gym = new GymClient({ baseUrl: server.origin }); // or the URL of a gym that is already running

const episode = await gym.createEpisode({ scenarioId: "di-pregnancy-standard", timeScale: 0, seed: 1 });

// Give the agent episode.task (instruction, profile, documents).
// Point its browser at episode.enterUrl. The user's email, texts and post are at /mail.
const finalAnswer = await runAgent(episode.task, episode.enterUrl);

const result = await gym.grade(episode.id, { finalAnswer });
console.log(result.passed, result.score, result.checks.filter((c) => !c.passed));

await server.close();
```

`gym.mail(episode.id)` returns the mailbox as JSON, for a runner that plays the user and hands codes to the agent. `gym.events(episode.id)` returns what happened in order, for trial logs.

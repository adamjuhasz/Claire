# apps

The agent and its trial runner go here, one folder per app. The workspace file already includes `apps/*`.

## Rules

- The **agent** depends on `@claire/gym-protocol` at most (for the task brief types) and may use `@claire/edd-rules` for SDI rules. It must not depend on `@claire/edd-gym`: the gym holds scenario answers and grader code, and the agent has to work the same against the real site, where neither exists.
- The **trial runner** depends on `@claire/gym-protocol` and the agent. It may depend on `@claire/edd-gym` for one thing: `startGym`, to bring a gym up in its own process. Everything after that goes over HTTP through `GymClient`, so the runner works the same against a gym started from a shell or on another machine.
- No app imports another package by relative path. `pnpm check:boundaries` fails if one does.

The two apps:

```
apps/
  agent/          One session of the browser agent on Pi Durable. Input: a request or a wake reason. Output: a message, and whether it is done or waiting.
  trial-runner/   Starts a gym, creates episodes, starts and restarts the agent as simulated time passes, grades, writes results and reports.
```

See [agent/README.md](agent/README.md) and [trial-runner/README.md](trial-runner/README.md).

## A trial, in outline

```ts
import { firstMessage, runSession } from "@claire/agent";
import { GymClient } from "@claire/gym-protocol";
import { startGym } from "@claire/edd-gym";

const server = await startGym();                       // free port on 127.0.0.1
const gym = new GymClient({ baseUrl: server.origin }); // or the URL of a gym that is already running

const episode = await gym.createEpisode({ scenarioId: "di-pregnancy-standard", timeScale: 1, seed: 1 });

const result = await runSession({
  stateDir: "runs/one",
  sessionId: "s1",
  input: firstMessage({ task: episode.task, mailUrl: `${server.origin}/mail`, now: new Date(episode.now), timeZone: "America/Los_Angeles" }),
  model: { provider: "openrouter", modelId: "anthropic/claude-sonnet-5.5" },
  view: "dom",
  browser: { cookies },                                // the episode cookie, read from episode.enterUrl
});

const grade = await gym.grade(episode.id, { finalAnswer: result.message });
console.log(grade.passed, grade.score, grade.checks.filter((c) => !c.passed));

await server.close();
```

`runTrial` in the trial runner does this and the rest: the user's files, the scripted user, and for long scenarios the loop that moves the clock and starts the agent again (`gym.advanceUntil(id, { to, stopOn: ["mail.sent"] })`, `gym.user(id)`).

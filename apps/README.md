# apps

The agent and its trial runner go here, one folder per app. The workspace file already includes `apps/*`.

An app talks to a gym over HTTP only. It should depend on `@claire/gym-protocol` for the control API, and may use `@claire/edd-rules` for SDI rules. It should not import from `gyms/`.

A trial, in outline:

```ts
import { GymClient } from "@claire/gym-protocol";

const gym = new GymClient({ baseUrl: "http://127.0.0.1:4010" });
const episode = await gym.createEpisode({ scenarioId: "di-pregnancy-standard", timeScale: 0 });

// Give the agent episode.task (instruction, profile, documents).
// Point its browser at episode.enterUrl. The user's email, texts and post are at /mail.
const finalAnswer = await runAgent(episode);

const result = await gym.grade(episode.id, { finalAnswer });
console.log(result.passed, result.score, result.checks.filter((c) => !c.passed));
```

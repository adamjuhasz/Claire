# apps

What runs. One folder per app.

| App | Does |
| --- | --- |
| [agent](agent) | One session of the browser agent: one task in, one report out |
| [orchestrator](orchestrator) | Runs the EDD workflows and gives the agent its tasks |
| [trial-runner](trial-runner) | Scores models on the EDD eval: one browser task, a whole leave through the orchestrator, or the loop step alone |
| [web](web) | The site people use: sign in, open a case, answer the survey, follow the case and watch what was done |

The agent imports only `packages/*`. It has to work the same on the real site, where there is no gym and no answer key, so it must not be able to see either. The other apps may import anything. `pnpm check:boundaries` enforces this.

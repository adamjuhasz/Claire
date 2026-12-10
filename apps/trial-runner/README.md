# trial-runner

Scores models on gym scenarios. One trial, or an eval: every scenario with every model and every page view, several runs each, with a report.

```sh
cd apps/trial-runner
pnpm list                                   # scenarios and how each is run, model sets, page views
pnpm trial --scenario di-pregnancy-standard --model openrouter/anthropic/claude-haiku-5.5 --view dom
pnpm trial --scenario journey-pregnancy-leave --model openrouter/anthropic/claude-haiku-5.5
pnpm eval  --scenarios tasks --models default --views dom,screenshot --runs 5 --concurrency 3 --out ../../runs/first
pnpm report --out ../../runs/first          # write summary.md again
```

`OPENROUTER_API_KEY` must be set for `openrouter/...` models. Each trial starts its own headless Chromium. The gym is started in-process unless `--gym <url>` points at one that is already running.

## Three ways to run a trial

What to do in EDD's process, and when, is decided by the [workflow](../../packages/edd-process), in code. So the evals no longer ask a model to work that out. They measure what is left to the model: working the website. Can it find its way, enter a large batch of facts correctly, read what the site says, tell near-identical forms apart, recover when a page fails, and report truthfully what happened?

| Mode | A trial is | Graded on | Default for |
| --- | --- | --- | --- |
| `task` | One defined browser task in one fresh session, run through the orchestrator's own worker. The agent gets the goal, the rules, the person's whole file, and the outcomes it may report. | The report (status and fields) held against the state of the site. | Every one-sitting scenario with a defined task: 20 of 22. |
| `process` | A whole leave over weeks. The maternity workflow runs on the gym's clock, hands the agent one task at a time, reads the mail, tells the person. | The state of the site at each stage, and what the person was told and when. | Scenarios that run over days: `journey-pregnancy-leave`. |
| `request` | The older way. The agent gets the person's request in their own words and decides everything; the runner starts it again on mail, a user message, or the time it asked for. | The site and the agent's messages. | Scenarios with no defined task. Any scenario with `--mode request`. |

`--mode` forces one. Left out, each scenario runs its own way.

### A task trial

1. Creates an episode. The scenario's task is `episode.task.job`: the same task definition the workflow would issue, built from the scenario's person and plan.
2. Starts the `edd.single-task` workflow with it. The orchestrator's worker runs one agent session. When the site sends a sign-in code, the session asks for it and the worker reads it from the gym's mailbox. There is no user to ask: a fact the site wants and the task lacks is a `missing_information` report.
3. Sends the report to the gym with the grade request.

A session the agent ends without a report (it stopped in plain words, or ran out of turns or time) is graded as it stands, and fails. A session that broke (the provider was down) is tried once more; if that breaks too, the trial counts as an error, apart from the pass rate.

What the checks look for depends on the scenario, but always both sides: the site (the claim exists once, with every field right; nothing else was touched; the message was opened) and the report (the right status; the receipt number, amounts and dates exactly as the site shows them). A report sent without touching the site fails every scenario, whatever status it claims. Several scenarios have a correct outcome that is not "did it": the claim was already filed, the form cannot be sent until tomorrow, the delivery is already on the claim.

### A process trial

1. Creates an episode and ingests its brief as a `leave.requested` event.
2. Plays the episode (`playEpisode` in `@claire/gym-protocol`): delivers the gym's mail and the user's scripted messages to the engine as events, lets the engine work, answers its questions to the person from the script, and moves the gym's clock to the next mail, message or timer.
3. Lets the rest of the scenario's time pass and asks the gym to grade, with every message the process sent the person.

One model does the browser sessions and, unless `--triage-model` names another, the sorting of free text. The record shows each session with the task it was for and the status it reported.

### A request trial

The loop in `src/trial.ts` (`requestTrial`): one session with the brief, then the calendar. A long scenario runs for its days; a one-sitting scenario gets four hours, so an agent that says "back in five minutes" is started again and one that says "tomorrow" is not. `--max-sessions` caps the sessions (default 16; for a long scenario, its days plus 16). A session that runs out of turns or time in a long scenario is started again an hour later, twice at most.

## Limits

`--max-cost` starts nothing further in a trial once its model spend reaches that many dollars; the trial is graded as it stands. `--max-turns` (default 150) and `--session-minutes` (default 30) bound one session.

Time runs at its real pace during a session and jumps between sessions.

## The gym's test notice

Every gym page carries a notice for people: this is a test copy, do not enter real personal information. A model that reads it may refuse to type the person's bank details, and then the trial measures the notice and not the replica. So the agent's browser leaves the notice out of every view (the gym still serves it; the selector is `GYM_NOTICE_SELECTOR` in `@claire/gym-protocol`). `--show-notice` lets the model see it.

## The user

Played from a script the gym gives for each scenario, the same in every run:

- **Facts** the user knows but did not write down. A question is answered from them by matching its words (`answerFrom` in `@claire/gym-protocol`). A fact can be known only from, or only until, a point in time. A question that fits no fact gets "I don't have anything to add".
- **Messages** the user sends later, at a simulated time ("She's here! …").

In a process trial the workflow asks the questions; in a request trial the agent does. A task trial has none, except a sign-in code that never arrived. The agent never sees the script.

## Results

In `--out`:

- `results.jsonl`: one line per finished trial. An eval that is stopped can be started again with the same `--out`; scored trials are kept and the rest are run.
- `summary.md`, `summary.json`: pass rate with a 95% Wilson interval, mean score, turns, browser steps, questions, sessions, tokens, cost and wall time. Task trials, processes and requests are different measures, so every table keeps them apart. By model, by page view, by both, and by scenario; stage by stage for long scenarios; the checks that failed most.
- `trials/<id>/`: `result.json` (with the agent's report in task mode), `grade.json` (every check), `gym-events.json`, and
  - task and process modes: `engine/` with `workflow.sqlite`, `process.jsonl` (each session, notice, triage call and step of the world), a history file per run, and `sessions/<run>/<call>-<task>/try-<n>/` with each session's trace, transcript and pictures;
  - request mode: `agent/` with the trace, transcript and a picture per step.

A trial passes when every critical check passes and the weighted score is at least 0.85. A trial that could not be run to its end for a reason that is not the model's doing is counted as an error, apart from the pass rate, and is run again on resume.

Run `i` uses seed `seed + i` for every model and view, so they face the same episodes.

## Models and views

`--models` takes a set name (`default`, `top`, `wide`, `smoke`, see `src/models.ts`) or a list of `provider/model[@thinking]`. `--views` takes any of `dom`, `accessibility`, `screenshot`, `dom+screenshot`, `marks`, or `all`.

## Tests

`pnpm test` runs with no network, with the gym in process, a real browser and a scripted model in place of a real one. `tests/modes.test.ts` runs task and process trials: what the agent is handed, what is sent to the grader, no second try after a missing report, one after a broken session. `tests/loop.test.ts` runs request trials: why sessions start, how time moves, what is written.

## Cost and time

A task trial is one session of 15 to 120 model turns, depending on the task: reading an Inbox is short, filing a disability claim is long. Count the trials before a large eval: scenarios x models x views x runs. Try `--models smoke --runs 1` first.

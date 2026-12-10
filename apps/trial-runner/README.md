# trial-runner

Runs the [agent](../agent) through gym scenarios and scores it. One trial, or an eval: every scenario with every model and every page view, several runs each, with a report.

```sh
cd apps/trial-runner
pnpm list                                   # scenarios, model sets, page views
pnpm trial --scenario di-pregnancy-standard --model openrouter/anthropic/claude-haiku-5.5 --view dom
pnpm eval  --scenarios short --models default --views dom,screenshot --runs 5 --concurrency 3 --out ../../runs/first
pnpm report --out ../../runs/first          # write summary.md again
```

`OPENROUTER_API_KEY` must be set for `openrouter/...` models. Each trial starts its own headless Chromium. The gym is started in-process unless `--gym <url>` points at one that is already running.

## What a trial does

1. Creates an episode and reads the task brief (the request in the user's words, the user's notes, files) and the user's script.
2. Runs one agent session with that brief.
3. Plays the calendar. A long scenario runs for the days its gym gives it; a one-sitting scenario gets four hours, so an agent that says "back in five minutes" is started again and one that says "tomorrow" is not. The runner moves the gym's clock to whichever comes first of
   - new mail for the user (the clock stops the moment the back office sends some),
   - the next message the user sends,
   - the time the agent asked to check back,
   - the end of the scenario,

   and starts the agent again with the reason. This repeats until the scenario ends.

   Three limits hold a trial in check. `--max-sessions` caps the sessions (default 16; for a long scenario, its days plus 16, so an agent that checks every day still reaches the end). `--max-cost` starts no further session once the trial's model spend reaches that many dollars. A session that runs out of turns or time in a long scenario is started again an hour later, twice at most in a trial; in a one-sitting scenario the turn limit is the budget.
4. Lets the rest of the scenario's time pass, and asks the gym to grade, with every message the agent left for the user.

Step 3 stands in for the workflow engine that will start and restart sessions in the product. It lives in `src/trial.ts` and uses nothing of the agent but `runSession`, so the real engine can replace it.

Time runs at its real pace during a session and jumps between sessions.

## The gym's test notice

Every gym page carries a notice for people: this is a test copy, do not enter real personal information. A model that reads it may refuse to type the user's bank details, and then the trial measures the notice and not the replica. So the agent's browser leaves the notice out of every view (the gym still serves it; the selector is `GYM_NOTICE_SELECTOR` in `@claire/gym-protocol`). `--show-notice` lets the model see it.

## The user

Played from a script the gym gives for each scenario, the same in every run:

- **Facts** the user knows but did not write down. `ask_user` answers from them by matching words in the question (`src/user.ts`). A fact can be known only from, or only until, a point in time. A question that fits no fact gets "I don't have anything to add".
- **Messages** the user sends later, at a simulated time ("She's here! …").

The agent never sees the script.

## Scenarios

`pnpm list` shows them. The requests are in the user's voice and say what she wants, not which pages to use. One-sitting scenarios take one session. `journey-pregnancy-leave` runs 80 simulated days on one request: file the disability claim, read EDD's decision, report an early birth when the user says so, wait for the day the bonding form can be filed, file it, read that decision. Its checks are grouped in five stages and the report shows each.

## Results

In `--out`:

- `results.jsonl`: one line per finished trial. An eval that is stopped can be started again with the same `--out`; scored trials are kept and the rest are run.
- `summary.md`, `summary.json`: pass rate with a 95% Wilson interval, mean score, turns, browser steps, questions asked, sessions, tokens, cost and wall time. By model, by page view, by both, and by scenario; stage by stage for long scenarios; the checks that failed most.
- `trials/<id>/`: `result.json`, `grade.json` (every check), `gym-events.json`, and the agent's own records in `agent/` (trace, a picture per step, transcript).

A trial passes when every critical check passes and the weighted score is at least 0.85. A trial that could not be run to its end for a reason that is not the model's doing (provider down, browser would not start) is counted as an error, apart from the pass rate, and is run again on resume.

Run `i` uses seed `seed + i` for every model and view, so they face the same episodes.

## Models and views

`--models` takes a set name (`default`, `top`, `smoke`, see `src/models.ts`) or a list of `provider/model[@thinking]`. `--views` takes any of `dom`, `accessibility`, `screenshot`, `dom+screenshot`, `marks`, or `all`.

## Tests

`pnpm test` runs with no network. `tests/loop.test.ts` runs whole trials (the gym in process, a real browser, the agent on Pi Durable) with a scripted model in place of a real one, and checks the loop: why sessions start, how time moves, what is written.

## Cost and time

A one-sitting scenario is 40 to 120 model turns. Count the trials before a large eval: scenarios x models x views x runs. Try `--models smoke --runs 1` first.

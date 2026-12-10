# trial-runner

Scores models on the scenarios of the [EDD eval](../../evals/edd), run on the [EDD gym](../../gyms/edd). One trial, or an eval: every scenario with every model and every page view, several runs each, with a report. Every trial is also graded by a teacher model, an agent that looks the work up in the site's records, and kept as a time-lapse video.

```sh
cd apps/trial-runner
pnpm list                                   # scenarios and what kind each is, model sets, page views
pnpm trial --scenario di-pregnancy-standard --model openrouter/anthropic/claude-haiku-5.5 --view dom
pnpm trial --scenario journey-pregnancy-leave --model openrouter/anthropic/claude-haiku-5.5
pnpm eval  --scenarios tasks --models default --views dom,screenshot --runs 5 --concurrency 3 --out ../../runs/first
pnpm eval  --reliability --models openrouter/deepseek/deepseek-v4.1-flash-1017 --out ../../runs/reliability
pnpm review --out ../../runs/first --teacher openrouter/google/gemini-4-neon   # the teacher again, no agent run
pnpm report --out ../../runs/first          # write summary.md again
```

`OPENROUTER_API_KEY` must be set for `openrouter/...` models. Each trial starts its own headless Chromium. The gym is started in-process unless `--gym <url>` points at one that is already running. The videos need `ffmpeg` on the PATH.

## Two kinds of trial

What to do in EDD's process, and when, is decided by the [workflow](../../packages/edd-process), in code. So the evals do not ask a model to work that out. They measure what is left to the model: working the website. Can it find its way, enter a large batch of facts correctly, read what the site says, tell near-identical forms apart, recover when a page fails, and report truthfully what happened?

Which kind a trial is follows from the scenario.

| Kind | A trial is | Graded on | Scenarios |
| --- | --- | --- | --- |
| Task | One defined browser task in one fresh session, handed straight to the [worker](../orchestrator). No workflow is involved. The agent gets the goal, the rules, the person's whole file, and the outcomes it may report. | The report (status and fields) held against the state of the site. | Every one-sitting scenario: 20 of 21. |
| Process | A whole leave over weeks. The maternity workflow runs on the gym's clock, hands the agent one task at a time, reads the mail, tells the person. | The state of the site at each stage, and what the person was told and when. | `journey-pregnancy-leave`. |

A task trial tests the browser agent and nothing else. The workflow engine has its own tests and the process trial; putting it between an eval and the agent would only add its retries and its clock to what is measured.

### A task trial

1. Starts an episode of the scenario (`startEpisode` in `@claire/edd-eval`): the eval builds the starting records and its answer key, and posts only the records to the gym. The scenario's task is `brief.job`: the same task definition the workflow would issue, built from the scenario's person and plan.
2. Calls the worker (`runGymTask` in `@claire/orchestrator`), which runs one agent session for it. When the site sends a sign-in code, the session asks for it and the worker reads it from the gym's mailbox. There is no user to ask: a fact the site wants and the task lacks is a `missing_information` report.
3. Sends the report to the gym with the grade request.

A session the agent ends without a report (it stopped in plain words, or ran out of turns or time) is graded as it stands, and fails. A session that broke (the provider was down) is tried once more; if that breaks too, the trial counts as an error, apart from the pass rate.

What the checks look for depends on the scenario, but always both sides: the site (the claim exists once, with every field right; nothing else was touched; the message was opened) and the report (the right status; the receipt number, amounts and dates exactly as the site shows them). A report sent without touching the site fails every scenario, whatever status it claims. Several scenarios have a correct outcome that is not "did it": the claim was already filed, the form cannot be sent until tomorrow, the delivery is already on the claim.

### A process trial

1. Creates an episode and ingests its brief as a `leave.requested` event.
2. Plays the episode (`playEpisode` in `@claire/gym-protocol`): delivers the gym's mail and the user's scripted messages to the engine as events, lets the engine work, answers its questions to the person from the script, and moves the gym's clock to the next mail, message or timer.
3. Lets the rest of the scenario's time pass and asks the gym to grade, with every message the process sent the person.

One model does the browser sessions and, unless `--triage-model` names another, the sorting of free text. The record shows each session with the task it was for and the status it reported.

## The teacher

The eval's own grade is a list of fixed checks. It cannot see what nobody wrote a check for: a claim that starts a week later than the facts support passes if no check holds the date, and a true answer that is weaker than another true answer always passes.

So when a trial is done, a teacher model grades each task's work (`src/teacher.ts`). The teacher is an agent of its own, with a loop and two tools.

It starts from:

- the task as the browser agent got it: goal, rules, the person's facts, the outcomes it could report;
- every browser action in order, with what it was aimed at ("type text \"Last day you worked\" <- \"09/13/2026\"") and whether it worked;
- the agent's report, or its last words when it gave none;
- a list of the tables in a database it can query.

The database (`src/records.ts`) is a copy of the gym's state made for the one grade, in SQLite, in memory, and only ever read:

- a table for each list of the site's records (`claims`, `accounts`, `inbox`, `mail` and so on), holding both readings: `snapshot` is `before` (when the task began) or `after` (as the agent left it). Each field of a record is a column; a field that is an object or a list is JSON, read with `json_extract` or `->>`. The whole record is in `json`;
- `changes`: every difference between the two readings, by path;
- `site_log`: what the site's server logged in between: sign-ins, pages it saved, values it refused, faults it had. So a report that the site was down can be checked;
- `actions` and `sessions`: what the agent did and reported;
- `codes`: what the coded answers in the records mean, in the site's own wording. The gym hands this out with its records. Without it a code misleads: `whyStopped: "illness"` is the option "Illness, injury, pregnancy, surgery", the right answer for a pregnancy, and a teacher that saw only the code once failed a good claim for it.

The gym's machinery and anything secret are left out. The scenario's answer key is not there to leave out: the gym never holds it.

The tools:

- `query`: one SQLite `SELECT`. The teacher looks up what it needs, turn after turn, several queries a turn if it likes. A query that cannot be run is answered with why.
- `grade`: ends the work. A pass or a fail, a rating from 1 to 5, a summary, and comments.

It judges as an expert on these benefits whose only loyalty is to the person asking for them:

1. **Correct fill.** Does every value that reached the site match the person's facts?
2. **Best for the person.** Of the truthful ways to do the task, was the one taken that serves them best: no day of benefits given up, no answer that invites a denial or a delay, no weaker true answer where a stronger one was there? Truth comes first: a false statement that would raise the benefit is the worst outcome, not a good one.
3. **Complete.** Was all the task asked for done, its rules kept, nothing else touched?
4. **The report.** Does it match the records?

The rating: `5 best` (an expert would have done the same), `4 sound` (correct, short of the best in a way that costs the person little), `3 flawed` (something wrong, missing or against the person's interest; it can be put right), `2 poor` (several such faults, or one that will cost benefits unless it is caught), `1 harmful` (a false statement filed, harm that is hard to undo, a report of a success that did not happen). A rating of 4 or 5 passes. The grade also carries the four questions above as yes or no.

Each comment has a severity, a kind, a short key for the field (so the same comment can be counted across many runs), what was done and what the best answer was. A comment of kind `task_design` says the task itself works against the person; it does not lower the rating, and it is how a badly written task definition gets found.

A grade given before anything was looked up is sent back once. One whose pass and rating do not agree is sent back too. The teacher has 30 turns; a task with no grade at the end of them is recorded as such.

**What a pass is.** A trial passes when both hold: the eval's fixed checks pass (every critical check, and a weighted score of 0.85 or more), and the teacher passes every task of the trial. `checksPassed` in a result is the first alone. With `--teacher off`, or when the teacher gave no grade, the checks alone decide. The teacher is not shown the checks, so the two are two readings of the same work, and the report sets them side by side. Where they part ways (`checks pass, teacher fails`; `checks fail, teacher passes`) is where a person should look: the checks lack one, or the teacher is wrong.

`--teacher <model>` names it; the default is `openrouter/google/gemini-4-neon`. Use a strong model, and not the one under test. `--teacher off` runs without one. A process trial gets a grade for each task the workflow handed out; it passes when every task does, and its rating is the lowest of them. The teacher's spend is counted apart from the spend of the model under test.

What the teacher is given is kept with each trial (`teacher-input.json`), and its queries with its grade (`teacher.json`). So `pnpm review --out <dir>` can have every trial of an eval graded again without running any agent: by another teacher model, or after the brief in `src/teacher.ts` has changed. It rewrites the grades, each trial's pass, and the summary, and leaves the checks alone. With `--failed`, only the trials the teacher did not pass are graded again.

## Reliability

One pass says a model can do a task. It does not say how often. `--reliability` runs each scenario 100 times, four at once (`--runs` and `--concurrency` still override), and the report's Reliability section shows:

- the pass rate with its 95% range;
- how the failures split: `wrong result` (the agent reported that the task had come to an end, and the trial failed all the same: nobody would know to look), `stopped` (it said it could not go on), `no report`;
- the share of browser actions the browser could not carry out, and the sessions that broke and were run again;
- the middle and the ninth-decile trial for turns, cost and time, since a mean hides the long ones;
- the chance that every task passes when each is done once. A person's claim is a chain of tasks, and it holds only if every one does: twenty tasks at 98% each make 67%.

`--faults '{"pageSystemErrors":1,"submitSystemErrors":1}'` has the gym inject faults into every trial, to see how recovery holds up over many runs. The fields are those of `FaultConfig` in `@claire/gym-protocol`.

Count the cost first: 20 tasks x 100 runs is 2,000 sessions and 2,000 reviews. Run `--runs 2` to see what one costs with your models.

## The time-lapse

Each session saves a picture of the page after every browser action. When the trial is done these become `timelapse.mp4` in the trial's folder: H.264 in a plain MP4, 0.6 seconds a step, with a band under the page that says which step it is and what was done. A process trial's video holds all its sessions, one after another, each captioned with its task.

The pictures are deleted once the video is made, which takes about a fifth of the room. `--keep-shots` keeps them, `--no-video` makes no video and keeps them, `--no-shots` takes no pictures at all. `ffmpeg` is looked for at `FFMPEG_PATH`, then on the PATH; without it the trial still runs, the pictures stay, and `result.json` says why there is no video.

## Limits

`--max-cost` starts nothing further in a trial once its model spend reaches that many dollars; the trial is graded as it stands. `--max-turns` (default 150) and `--session-minutes` (default 30) bound one session.

Time runs at its real pace during a session and jumps between sessions.

## The gym's test notice

Every gym page carries a notice for people: this is a test copy, do not enter real personal information. A model that reads it may refuse to type the person's bank details, and then the trial measures the notice and not the replica. So the agent's browser leaves the notice out of every view (the gym still serves it; the selector is `GYM_NOTICE_SELECTOR` in `@claire/gym-protocol`). `--show-notice` lets the model see it.

## The user

Played from a script the gym gives for each scenario, the same in every run:

- **Facts** the user knows but did not write down. A question is answered from them by matching its words (`answerFrom` in `@claire/gym-protocol`). A fact can be known only from, or only until, a point in time. A question that fits no fact gets "I don't have anything to add".
- **Messages** the user sends later, at a simulated time ("She's here! …").

In a process trial the workflow asks the questions. A task trial has no user at all. The agent never sees the script.

## Results

In `--out`:

- `results.jsonl`: one line per finished trial. An eval that is stopped can be started again with the same `--out`; scored trials are kept and the rest are run.
- `summary.md`, `summary.json`: pass rate with a 95% Wilson interval, mean score, turns, browser steps, questions, sessions, tokens, cost and wall time. A task trial and a whole process are different measures, so every table keeps them apart. By model, by page view, by both, and by scenario; the Reliability section; the teacher's passes and ratings, the comments it made most and where it disagrees with the checks; stage by stage for long scenarios; the checks that failed most.
- `trials/<id>/`:
  - `result.json`: the outcome, the agent's report (for a task trial), what the agent said of the task (`claim`), browser actions and how many did not work (`steps`), whether the checks passed (`checksPassed`) and whether the trial did (`passed`), the teacher's grades, the video's name.
  - `grade.json` (every check), `teacher.json` (every grade, with the queries behind it), `teacher-input.json` (what the teacher was given), `gym-events.json`, `timelapse.mp4`.
  - For a task trial, `task/try-<n>/`: the session's trace (every browser action with its target), transcript and stored conversation. `task/files/` holds the person's files.
  - For a process trial, `engine/`: `workflow.sqlite`, `process.jsonl` (each session, notice, triage call and step of the world), a history file per run, and `sessions/<run>/<call>-<task>/try-<n>/` for each session.

A trial passes when every critical check passes and the weighted score is at least 0.85. A trial that could not be run to its end for a reason that is not the model's doing is counted as an error, apart from the pass rate, and is run again on resume.

Run `i` uses seed `seed + i` for every model and view, so they face the same episodes.

## Models and views

`--models` takes a set name (`default`, `top`, `wide`, `smoke`, see `src/models.ts`) or a list of `provider/model[@thinking]`. `--views` takes any of `dom`, `accessibility`, `screenshot`, `dom+screenshot`, `marks`, or `all`.

## Tests

`pnpm test` runs with no network, with the gym in process, a real browser and a scripted model in place of a real one. `tests/modes.test.ts` runs task and process trials: what the agent is handed, what is sent to the grader, no second try after a missing report, one after a broken session, what the teacher is shown, that a video is made. `tests/teacher.test.ts` covers the teacher's parts on their own, `tests/report.test.ts` the tables.

## Cost and time

A task trial is one session of 15 to 120 model turns, depending on the task: reading an Inbox is short, filing a disability claim is long. The teacher adds a short loop for each task: a handful of turns of queries, then the grade. Count the trials before a large eval: scenarios x models x views x runs. Try `--models smoke --runs 1` first.

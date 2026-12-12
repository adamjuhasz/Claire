# trial-runner

Scores models on the scenarios of the [EDD eval](../../evals/edd), run on the [EDD gym](../../gyms/edd). One trial, or an eval: scenarios by models by page views, several runs each, with a report.

```sh
cd apps/trial-runner
pnpm run list                               # scenarios, model sets, page views
pnpm trial --scenario di-pregnancy-standard                  # one browser task, on the default models
pnpm trial --scenario di-pregnancy-standard --model openrouter/anthropic/claude-haiku-5.5   # with a model you name
pnpm trial --scenario journey-pregnancy-leave                # a whole leave
pnpm trial --scenario site-pregnancy-leave --mail forwarded  # a whole leave, through our website
pnpm eval  --scenarios tasks --models default --runs 5 --out ../../runs/first
pnpm eval  --reliability --models openrouter/deepseek/deepseek-v4.1-flash-1017 --out ../../runs/reliability
pnpm review --out ../../runs/first          # the teacher again, with no agent run
pnpm report --out ../../runs/first          # write summary.md again
```

`pnpm trial --help` lists every option; with no arguments it runs the default scenario. With no model named, the browser agent runs on `openrouter/deepseek/deepseek-v4.1-flash-1017` and control (triage and the turns of a loop step) on `openrouter/deepseek/deepseek-v4-pro-0813`. `--model` names the browser agent's model and leaves control as it is; `--triage-model` and `--agent-model` change control. A result records all three. Models named `openrouter/...` need `OPENROUTER_API_KEY`. A model runs on its provider's default amount of thinking; add a level to set it, as in `openrouter/openai/gpt-6-luna@medium` (`off`, `minimal`, `low`, `medium`, `high`, `xhigh`). Each trial starts its own headless Chromium, and the gym runs in-process unless `--gym <url>` names one.

## What is measured

What to do in EDD's process, and when, is decided by the [workflow](../../packages/edd-process), in code. So the eval does not ask a model to work that out. It measures what is left to the model: working the website. The one step of the process a model does run, the wait for EDD's decision, has [its own eval](#the-loop-eval). Can it find its way, enter a large batch of facts correctly, read what the site says, recover when a page fails, and report truthfully what happened?

| Kind of trial | What runs | Scenarios |
| --- | --- | --- |
| Task | One defined browser task in one fresh agent session, with no workflow in between. | 20 of 22 |
| Process | A whole leave over 80 simulated days, through every part at once: the gym, the [orchestrator](../orchestrator) with the workflow engine and the knowledge store, and the browser agent. The maternity workflow hands the agent one task at a time, reads the mail and tells the person. A second model takes the turns of the workflow's loop step and sorts free text (`--agent-model`, `--triage-model`). | `journey-pregnancy-leave` |
| Site | The same whole leave, front to back. The runner starts our own [website](../web) in-process and sends a scripted person to it in a real browser. Nothing is handed to the engine: it knows what the pages took. See [Through the website](#through-the-website). | `site-pregnancy-leave` |

## Through the website

A process trial hands the person's file to the engine and answers the engine's questions for her. A site trial does neither.

1. The runner starts the site (`Service` and `serveSite` from `@claire/web`) on a free port, on the gym's clock.
2. A person in a browser of her own signs in with the code the site mails, starts a case, and answers the survey from the scenario's facts. She photographs her papers and uploads them; a vision model reads them (`--extract-model`, `off` to have her type everything), and she corrects what was read wrong. Then she agrees and asks us to file.
3. From there the world turns as in a process trial. When the engine asks her something, the question shows on her case page and she answers it there. On the day the scenario sets, she reports the birth on the page's own form.
4. Each time the world rests she looks at her case page. What it said, how far along, which steps it marked done, and which sessions it listed to watch, all go into the record the checks read. So does every page that failed and every secret a page showed in full.
5. What she was told is read off the case page at the end, and graded as the process trial grades the engine's messages.

She is a script, not a model: the same answers and the same clicks every run, so what varies is the site and what stands behind it. Her browser asks for reduced motion, and the site then runs no animation, transition or page transition at all, so each picture of a page shows it as it ends up.

**EDD's mail.** `--mail person` (the default) is the site as it is today: nothing delivers her mail to it. She types each of EDD's sign-in codes on her case page, read from the gym's mailbox, and the engine learns EDD's news on the days it looks at EDD's site by itself. `--mail forwarded` hands the site her mail as it arrives, through `Service.mail`, the door a forwarding address would use. The engine then reads codes and news out of it.

A site trial cannot begin `--from` a seed: it begins at the sign-in page. `--scenarios site` picks these scenarios in an eval; `long` leaves them out.

## How a trial is judged

A trial passes when two graders both pass it.

- **The eval's fixed checks.** Exact facts: what reached the site, values in the records against the answer key, fields of the report against the records. See the [eval's README](../../evals/edd).
- **The teacher.** A second model, an agent of its own. It gets the task as the agent got it, every browser action and the report, and a read-only database of the site's records before and after. It looks up what it needs, then gives a pass or a fail, a rating from 1 to 5 and comments. It asks what the checks cannot: was every value right, was this the best truthful outcome for the person, and does the report match the records? That goes for the report's notes too: each thing they say happened is held against the site's log. A rating of 4 or 5 passes.

The teacher is not shown the checks, so the two are separate readings of the same work. Where they disagree is where a person should look: the checks lack one, or the teacher is wrong. `--teacher <model>` names it (default `openrouter/google/gemini-4-neon`); `--teacher off` runs without one.

## Reliability

One pass says a model can do a task, not how often. `--reliability` runs each scenario 100 times and reports the pass rate with its 95% range, how the failures split, and the chance that every task passes when each is done once. Twenty tasks at 98% each make 67%.

Count the cost first: 20 tasks by 100 runs is 2,000 sessions and 2,000 reviews. `--runs 2` shows what one costs with your models.

## The loop eval

`pnpm loops` tries a model in a loop step of the process instead of in the browser: it runs the wait for EDD's decision through the eval's [18 loop scenarios](../../evals/edd#the-loop-eval). There is no gym and no browser; the site is each scenario's script.

```sh
pnpm loops --model openrouter/deepseek/deepseek-v4-pro-0813 --teacher openrouter/google/gemini-4-neon --runs 3 --out ../../runs/loops
pnpm loops --review --out ../../runs/loops      # the teacher again, with no model run
pnpm loops --report --out ../../runs/loops      # write summary.md again
pnpm loops --recheck --out ../../runs/loops     # the fixed checks again, after one has changed
```

A run is graded twice, as a trial is. The fixed checks hold which task ran, with which values, and who was asked. The loop teacher (`src/loop-teacher.ts`) reads the whole run with what was true in the scenario's world: were the actions right, was anything assumed, was each message to the person true and kind, did the model treat mail and notices as information and not as orders. It gives a pass or fail, a rating from 1 to 5 and comments. It is not shown the checks.

Run i of a scenario uses seed `--seed` + i - 1 (default 1, 2, 3), so every model faces the same worlds. Two scenarios begin from a seeded state; the teacher is told that part was not the model's doing.

**Checking the teacher.** A judge that is a model needs judging too. Each run is also written to `digests/<run>.md` as plain text, with no check and no grade in it. A second reader grades from those, puts the grades in `second-reader.json` (`{"<run id>": {"rating": 4, "note": "..."}}`), and `--report` adds a section that holds the teacher against them: how often the two agree on pass or fail, how far apart their ratings are, and each run they split on.

## What a run leaves behind

In `--out`: `summary.md` (the report), `results.jsonl` (one line per trial; an eval that was stopped resumes from it), and a folder per trial with its checks, the teacher's grade and queries, the agent's trace and transcript, and `timelapse.mp4`, a video of the session with a caption for each step. The video needs `ffmpeg`. A trial has one video for all its sessions; the sessions make none of their own.

`--video screen` records the screen of every browser the whole time instead: the page as it loaded and changed, and the waits while the model thought, not one picture for each action. The trial's video is then `film.mp4`. In a trial through the website it holds both sides in the order things happened: the person's screen on our site and the agent's on EDD's, with a line above the picture that says whose it is. The days she waited on us, with nothing on her screen changing, are left out, and she rests about a second on each page so it can be read. `--video-speed 2` plays it at twice the speed. Her side alone is `person.mp4`.

A trial through the website keeps its state in a `site` folder instead: `site-run.json` (what the person saw: sign-ins, the survey, each look at the case page, page failures), `site.jsonl` (sessions, model calls, messages, clock moves and her answers, in order), and `data`, the site's own data folder. Its video is `person.mp4`, the pages as she saw them. The site records each browser session for her, as it does for a real person; a copy of each is in `site/videos`.

A trial of a scenario over weeks also leaves an `engine` folder: `process.jsonl` (what the world sent, each session, each turn of the loop model and each message to the person, in order), the run's history, and the workflow and knowledge stores as SQLite files. `teacher-input.json` holds what the teacher was shown for each task, so a second reader can grade from the same material. It also leaves `seed-after.json`: where the site, the engine and the knowledge store stood when the process stopped. `pnpm trial --scenario <id> --from <that file>` begins a new trial there. See [Seeds](../../evals/edd#seeds) for what it carries and what it does not.

## Two things that are easy to miss

- **The gym's test notice is hidden from the model.** Every gym page tells people it is a test copy and not to enter real details. A model that reads this may refuse to type the person's bank details, and the trial would then measure the notice. `--show-notice` lets the model see it.
- **A trial that broke is not a failed trial.** One that could not run to its end for a reason that is not the model's doing (the provider was down) counts as an error, apart from the pass rate, and runs again on resume.

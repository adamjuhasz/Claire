# One task, ten models, 20 runs each, 10 and 11 December 2026

The `di-new-user-registration` scenario, the longest single task in the eval, run 20 times with each of ten models. The task: create a myEDD login, register with SDI Online (identity questions, phone code), then file a first disability claim.

| | |
| --- | --- |
| Models under test | the `wide` set, `dom` page view, no thinking level set (see "Thinking was not level" below) |
| Teacher | `openrouter/google/gemini-4-neon` |
| Trials | 200, ten at a time |
| Code | commits `d78eb9a` to `1865b1f`. The prompts and the teacher are the ones from before `2a891c4` |
| Command | `pnpm eval --scenarios di-new-user-registration --models wide --views dom --runs 20 --concurrency 10` in `apps/trial-runner` |

## Result, all 20 runs

| Model | Passed | 95% range | Teacher, mean of 5 | Turns | Cost a trial | Minutes |
| --- | --- | --- | --- | --- | --- | --- |
| GLM 5.3 Flash | 20 of 20 | 84% to 100% | 5.00 | 89 | $0.11 | 3.3 |
| DeepSeek V4.1 Flash | 20 of 20 | 84% to 100% | 4.80 | 101 | $0.20 | 4.2 |
| GPT-6.1 Terra | 19 of 20 | 76% to 99% | 4.90 | 113 | $0.84 | 5.5 |
| DeepSeek V4 Pro | 20 of 20 | 84% to 100% | 5.00 | 90 | $0.89 | 4.1 |
| Muse Spark 1.3 | 20 of 20 | 84% to 100% | 5.00 | 110 | $0.92 | 3.8 |
| Gemini 4 Hydrogen | 20 of 20 | 84% to 100% | 5.00 | 99 | $1.36 | 5.8 |
| GPT-6.2 Sol | 17 of 20 | 64% to 95% | 4.70 | 110 | $1.65 | 4.3 |
| Kimi K3.1 Pro | 20 of 20 | 84% to 100% | 5.00 | 108 | $1.99 | 7.1 |
| Gemini 4 Neon | 20 of 20 | 84% to 100% | 5.00 | 68 | $2.58 | 7.1 |
| GPT-6 Luna | 0 of 20 | 0% to 16% | 2.15 | 58 | $0.03 | 1.9 |

Cost: $211.19 for the models under test and $28.97 for the teacher.

- **Seven models passed all 20.** The two cheapest of them, GLM 5.3 Flash and DeepSeek V4.1 Flash, cost a twentieth of the dearest.
- **No model reported a success that had not happened.** Every failed trial ended with the agent saying it could not go on.
- **Sol failed three times the same way.** It sent the claim, then stopped at the survey the site shows after the declaration, because the task let it answer "optional surveys" and the site marks this one required. It reported that no receipt was issued. One had been.
- **Terra failed once.** It stopped on the first claim page and called two answers missing that the facts settle: whether the claim should start on another date, and whether a workers' compensation claim is intended.
- **Luna failed every time, and the cause is the thinking setting.** It ran with reasoning switched off, and gave up after a few answers on the long Eligibility page with no failed action. On this same task afterwards it passed 5 of 5 at medium thinking and 3 of 3 on its provider's default, each rated 5, at about $0.10 a trial. So this row says Luna cannot do the task with reasoning off, not that Luna cannot do it.
- **The untrue employer note again.** The teacher marked the notes of four DeepSeek V4.1 Flash reports: they said the employer was added by hand because the search did not list it, when the agent had picked it from the search. Those trials were rated 4 and passed.

The faults of Sol and Terra and the untrue note led to changes in what the models are told (commit `2a891c4` and the ones after it). This run was done before them.

## Thinking was not level

No thinking level was set for any model. At the time, the harness turned that into an explicit "no reasoning" wherever the model's catalog entry allowed it, and sent nothing where it did not. So the ten models did not run alike:

| | Models | What they did |
| --- | --- | --- |
| Ran on the provider's default | Sol, GLM 5.3 Flash, Neon, Hydrogen, Muse Spark | Neon, Hydrogen and GLM reasoned on most or all turns, Muse Spark on a third, Sol on almost none |
| Ran with reasoning switched off | Terra, Luna, both DeepSeek models, Kimi | No reasoning. All but Luna wrote themselves plain notes between actions. Luna wrote nothing |

Commit `40ad2aa` changes this: a model named without a level now runs on its provider's default, and `@off` turns reasoning off. A check after that change, three runs of each of the five models in the second row on this task, with the new prompts: all 15 passed, each rated 5. Cost a trial barely moved for Terra and the two DeepSeek models. It rose for Kimi (from $1.99 to about $2.47) and for Luna (from $0.03 to $0.10, since it now does the whole task).

The table above is a fair reading of each model as it was run. It is not a fair comparison of the models at their best.

## The first five runs

The run was done in two steps, as asked: five runs each, then fifteen more. `summary-5-runs.md` is the report of the first step as the runner wrote it, with eight models. Terra and DeepSeek V4 Pro were added for the second step and did all 20 of their runs there.

In the first step the eight models that passed above passed 5 of 5, Luna 0 of 5, and Muse Spark shows 4 of 5. That one Muse Spark failure was the provider's error, not the model's (see below).

## What to know before trusting it

- **Twenty runs is few.** A model that passed 20 of 20 has a 95% range of 84% to 100%. The run tells models that work from models that do not. It does not rank the seven that passed.
- **One scenario, one page view.** It says nothing about the other tasks.
- **Neon grades Neon.** The teacher is the same model as one of those under test.
- **Two Muse Spark trials were done again.** In run 5 and run 16 the provider answered "The request contains invalid encrypted reasoning." In run 5 the runner filed that as the model stopping and graded it a failure; commit `4e4d4ed` fixed the runner, the row was removed, and the trial was run again. In run 16 the session broke twice on the same error, so the trial had no grade; it was run again on commit `9d6aaa1`. Both passed. No other trial was touched.
- **The run was stopped once** by a restart of the machine and resumed. A resume keeps graded trials and runs the rest. `eval.json` carries the time of the last resume; the first trial started at 23:25 UTC on 10 December.
- **Three fixes to the runner landed while it ran** (`4e4d4ed`, `1865b1f`, and the model set). None changes what a model is told or how work is graded.
- The check `report_account_created` failed in 19 of 20 Muse Spark reports and 14 of 20 from GLM. Both left out an optional field of the report. It is not a critical check. The field is required now where the task sets up the account.

## Files

- `summary.md`, `summary.json`: the full report of all 200 trials, as the trial runner wrote it.
- `results.jsonl`: one line per trial, with its checks, the agent's report, the teacher's grade and comments, and token counts.
- `summary-5-runs.md`, `summary-5-runs.json`, `results-5-runs.jsonl`: the same for the first step.
- `eval.json`: what was asked for.

The folders of each trial (traces, transcripts, videos) are not kept here.

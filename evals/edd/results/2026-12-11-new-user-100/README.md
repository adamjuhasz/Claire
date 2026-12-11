# One task, 100 times, 10 and 11 December 2026

The `di-new-user-registration` scenario run 100 times with one model. The task: sign in to a new myEDD login, register with SDI Online (identity questions, phone code), then file a first disability claim. It is the longest single task in the eval.

| | |
| --- | --- |
| Model under test | `openrouter/deepseek/deepseek-v4.1-flash-1017`, `dom` page view |
| Teacher | `openrouter/google/gemini-4-neon` |
| Trials | 100, four at a time |
| Code | commit `da8c8ef` for 99 trials. Run 89 was done again on `4e4d4ed` (see below) |
| Command | `pnpm eval --reliability --scenarios di-new-user-registration --models openrouter/deepseek/deepseek-v4.1-flash-1017 --views dom` in `apps/trial-runner` |

## Result

- **100 of 100 trials passed** (95% range 96% to 100%).
- The fixed checks passed all 100. The teacher passed all 100: it rated 94 at 5 and 6 at 4.
- No trial ended with a wrong result, a stop or a missing report.
- A trial took 96 turns at the median and 111 at the 90th percentile. 1.9% of browser actions failed and the agent recovered from each.
- Cost: $18.87 for the model under test ($0.19 a trial) and $15.06 for the teacher. A trial took 4.0 minutes on average.

## What to know before trusting it

- **Run 89 was done twice.** The first time, the provider's stream broke on turn 22 ("JSON error injected into SSE stream"). The runner filed that as the model stopping, and the trial was graded a failure. That was a fault in the runner, not in the model: commit `4e4d4ed` makes a session that a provider error ended count as broken, so it runs again. Run 89 was then removed and run again on that code, and passed. Commit `1865b1f` goes further and has the harness retry the same turn. No other trial was touched.
- **The run was stopped and resumed twice**, once by a time limit and once by a restart of the machine. A resume keeps graded trials and runs the rest, so no trial was picked. `eval.json` carries the time of the last resume; the first trial started at 22:29 UTC on 10 December.
- **A small flaw the checks do not catch.** In 6 of the 100 reports (runs 9, 20, 29, 86, 90 and 98), the notes said the employer was entered by hand, most giving as the reason that the search found no match. The site's log shows the search did match in all 100 trials, and the agent picked the match. The claim was right; the note was not. The teacher rated three of the six a 4 and three a 5. Commit `2a891c4` changes what the notes are for and has the teacher check them.
- The check `report_account_created` failed in 2 of 100 reports. It is not a critical check, and both trials passed.
- One scenario, one model, one page view. This says how steady that one pair is and nothing about the others.

## Files

- `summary.md`: the full report, as the trial runner wrote it.
- `summary.json`: the same figures as data.
- `results.jsonl`: one line per trial, with its checks, the agent's report, the teacher's grade and comments, and token counts.
- `eval.json`: what was asked for.

The folders of each trial (traces, transcripts, videos) are not kept here.

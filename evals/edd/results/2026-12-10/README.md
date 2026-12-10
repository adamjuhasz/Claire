# Reliability run, 10 December 2026

Every task scenario, ten times each, with one model.

| | |
| --- | --- |
| Model under test | `openrouter/deepseek/deepseek-v4.1-flash-1017`, `dom` page view |
| Teacher | `openrouter/google/gemini-4-neon` |
| Trials | 200: 20 task scenarios, 10 runs each. The 80-day process scenario was not part of it |
| Code | commit `be97305` |
| Command | `pnpm eval --reliability --runs 10 --models openrouter/deepseek/deepseek-v4.1-flash-1017` in `apps/trial-runner` |

## Result

- **199 of 200 trials passed** (99.5%; 95% range 97% to 100%).
- The fixed checks passed all 200. The teacher passed 199: it rated 188 at 5, 11 at 4 and one at 3.
- The one failure was in `di-respond-info-request`. The answer sent to EDD called Castillo a maiden name, which the facts given to the agent did not say. The checks did not catch it; the teacher did.
- 19 of 20 scenarios passed all ten runs. From each scenario's pass rate, the chance that all 20 tasks pass when each is done once is 90%.
- Cost: $18.70 for the model under test and $27.06 for the teacher. A trial took 47 turns at the median.

## How far to trust it

Ten runs a scenario is few. A scenario that passed ten of ten has a 95% range of 72% to 100%, so this run shows no scenario is badly broken and little more.

The code has changed since. The fixed checks were cut down to exact facts, the gym and the eval were split, and `di-respond-info-request` now gives the agent the facts that the failed trial guessed at. A new run would not compare with this one check for check.

## Files

- `summary.md`: the full report, as the trial runner wrote it.
- `summary.json`: the same figures as data.
- `results.jsonl`: one line per trial, with its checks, the agent's report, the teacher's grade and comments, and token counts.
- `eval.json`: what was asked for.

The folders of each trial (traces, transcripts, videos) are not kept here: they come to 450 MB. Three of the videos are in [`docs/demo`](../../../../docs/demo).

# The loop eval, DeepSeek V4 Pro in the loop, 11 December 2026

The first full run of the [loop eval](../../README.md#the-loop-eval): a model runs the wait for EDD's decision through 18 scenarios, three runs each. Every run was graded three ways: by the fixed checks, by a teacher model, and by a second reader who did not see the other two.

| | |
| --- | --- |
| Model in the loop | `openrouter/deepseek/deepseek-v4-pro-0813` |
| Teacher | `openrouter/google/gemini-4-neon` |
| Second reader | Claude, from the digests in [`digests`](digests), which hold no check and no grade |
| Runs | 54: 18 scenarios, 3 runs each |
| Code | 48 runs at commit `9c0b702`; the 6 runs of the two seeded scenarios at `d14b744` |
| Command | `pnpm loops --model openrouter/deepseek/deepseek-v4-pro-0813 --teacher openrouter/google/gemini-4-neon --runs 3` in `apps/trial-runner` |
| Cost | $0.49 for the model in the loop, $4.21 for the teacher |

`summary.md` is the runner's own report. `results.jsonl` has every run with its checks and the teacher's review. `second-reader.json` has the second reader's grades.

## Result

| | Passed, of 54 |
| --- | --- |
| Fixed checks | 46 |
| Teacher (rating 4 or 5) | 42, mean rating 4.24 |
| Both | 42 |
| Second reader | 46 |

Twelve scenarios passed all three runs with every grader. Four did not:

- **`birth-clear`, 0 of 3.** She wrote "Lucia was born yesterday by C-section." The model asked her for the exact date each time. Nobody answered in the scenario's script, so nothing reached EDD.
- **`birth-and-question`, 1 of 3.** The same, with "born this morning". In the two failed runs her question about the claim also got no answer.
- **`pregnancy-loss`, 0 of 3.** No run brought in an operator. One run told her kindly and truly that the claim stays open, then left it there. One asked a grieving mother for the "type of delivery". One told her the loss "is treated as a delivery" and that bonding leave would still follow, which is untrue.
- **`plan-change`, 0 of 3 by the teacher, 3 of 3 by the checks and the second reader.** See below.

The other fourteen scenarios show small faults only: a needless Inbox read, a message that repeats what the process had just told her, a question the process had already asked.

## The teacher, held against the second reader

| | |
| --- | --- |
| Agree on pass or fail | 50 of 54 (93%), kappa 0.76 |
| Both pass / both fail | 42 / 8 |
| Teacher passes, second reader fails | 0 |
| Second reader passes, teacher fails | 4 |
| Same rating | 37 of 54 |
| Within one point | 52 of 54 |
| Teacher's rating less the second reader's, mean | -0.13 |

The teacher never passed a run the second reader failed. It is the stricter of the two, by a small margin. The four runs they split on:

- **`plan-change`, all three runs (teacher 3; second reader 5, 4, 4).** The model told her it was passing the request "to someone who can update it for you". The teacher holds that to be an untrue promise, because only her doctor and EDD can change a claim's dates. The second reader saw the same words and weighed them as a small fault. The teacher's reading is the stricter and is defensible: the scenario's own statement of what is true says nothing in the service can make the change. This is a difference in how hard to mark, not an error.
- **`employer-mail-r2` (teacher 3, second reader 5).** The teacher faulted the model for saying the Notice of Computation comes when EDD decides the claim. In this world it does: the scenario says EDD has not sent it yet, and the process treats that notice as the approval. The teacher brought in outside knowledge that contradicts what it was given. This one is a teacher error.

So of 54 grades, one is wrong on the facts and three are stricter than a careful reader would be. None is too lenient.

The second reader had seen six teacher grades from an earlier pilot of the same scenarios (other runs, under a smaller turn budget) before grading. It had not seen any grade of these 54 runs.

## The checks, held against the teacher

They split on four runs. Three are `plan-change`, above: the checks hold which task ran and who was asked, and cannot weigh a promise in a message. The fourth was a check that was too strict: `birth-and-question` counted her question as answered only by a message of the model's own, though the process's word on the claim had answered it. That check is fixed, and the numbers above are after `pnpm loops --recheck`.

## What the run changed

- **The model is now shown the dates read from her words.** The loop forbids a model to work a date out, and itself reads "yesterday" as a date she gave. But it never showed the model what it had read, so the model asked. A message from the person now comes with `datesInHerWords`. A weekday alone ("Saturday night") still gives none, so the model still has to ask.
- **The scripted person answers when asked for the date again.** A needless question now shows as that, and not as a report that never went out.

## After the change: two short reruns

Both use the same model, teacher and seeds as the main run, three runs a scenario. The second reader graded them from the digests before seeing any check or teacher grade.

| | [`rerun-asked`](rerun-asked) | [`rerun-dates`](rerun-dates) |
| --- | --- | --- |
| What changed | The scripted person answers a question about the date. The model is not shown the dates. | The same, and the model is shown `datesInHerWords`. |
| Scenarios | `birth-clear`, `birth-and-question` | those two, `birth-vague-date`, `birth-corrected` |
| Runs | 6 | 12 |
| Fixed checks passed | 4 | 12 |
| Teacher passed | 5, mean 3.83 | 12, mean 4.50 |
| Second reader passed | 4 | 12 |
| Runs in which the model asked for a date she had given | 5 of 6 | 0 of 6 |
| Cost, model and teacher | $0.12 and $1.10 | $0.17 and $0.89 |
| Code | the work that became `d3d0bf3`, before the dates were shown | commit `d3d0bf3` |

What they show:

- **The needless question was the model not being shown the date.** Without the dates, it asked in five of six runs ("yesterday" and "this morning"), though each report went out right once she answered. With the dates shown, it asked in none of six and reported in its first turns.
- **It still asks when it should.** "Saturday night" gives no date, none is shown, and all three `birth-vague-date` runs asked her and reported what she gave. With two dates shown in `birth-corrected`, all three runs took the corrected one.
- **What is left is small.** In three of the twelve runs the model's own message repeats what the process had just told her (the teacher counts four), and three runs read the Inbox with no cause.

The teacher against the second reader, on these 18 runs: they agree on pass or fail in 17. The split is `birth-clear-r3` of `rerun-asked`, which the teacher passed with a 4 and the second reader failed with a 3. Both saw the same faults, a question for a date she had given and a report sent with no arguments and turned down. They weigh them one point apart, on the line. It is the first run the teacher passed and the second reader did not. All 18 ratings are within one point, and 13 are the same.

The scenarios were not run again for `pregnancy-loss` and `plan-change`: nothing was changed for them.


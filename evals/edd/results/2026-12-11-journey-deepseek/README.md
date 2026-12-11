# The whole leave, end to end, 11 December 2026

One run of `journey-pregnancy-leave`: a pregnancy leave over 80 simulated days, from the first disability claim to an approved bonding claim. It is the one scenario that uses every part at once.

| | |
| --- | --- |
| Site | the [EDD gym](../../../../gyms/edd), in-process |
| Process | the maternity workflow on the [workflow engine](../../../../packages/workflow), with the [knowledge store](../../../../packages/knowledge) |
| Browser agent | `openrouter/deepseek/deepseek-v4.1-flash-1017`, `dom` page view, one task a session |
| Loop step and triage | `openrouter/deepseek/deepseek-v4-pro-0813` |
| Teacher | `openrouter/google/gemini-4-neon` |
| Second reader | Claude, from the teacher's input and the process log, before any check or grade was opened |
| Seed | 1 |
| Code | commit `ef15a9a` |
| Command | `pnpm trial --scenario journey-pregnancy-leave --model openrouter/deepseek/deepseek-v4.1-flash-1017 --triage-model openrouter/deepseek/deepseek-v4-pro-0813 --agent-model openrouter/deepseek/deepseek-v4-pro-0813 --teacher openrouter/google/gemini-4-neon --seed 1` in `apps/trial-runner` |
| Cost and time | $0.35 for the models in the run, $1.09 for the teacher, 9 minutes |

`result.json` is the trial's result, `grade.json` the fixed checks, `teacher.json` the teacher's reviews, `second-reader.json` the second reader's grades, and `process.jsonl` the process log: world events, sessions, the model's turns and what the person was told.

## Result

**Passed.** 54 of 54 fixed checks, and the teacher passed all nine tasks.

| Stage | Fixed checks |
| --- | --- |
| File the disability claim | 30 of 30 |
| EDD's decision | 1 of 1 |
| The birth | 6 of 6 |
| Bonding | 13 of 13 |
| Close | 4 of 4 |

Nine browser sessions, 209 browser actions, none failed. No session broke or was run again. The person was asked one question (the baby's legal name and sex) and told seven things, each true to what the site showed.

| # | Day | Task | Outcome | Teacher | Second reader |
| --- | --- | --- | --- | --- | --- |
| 1 | Oct 14 | File the disability claim | filed | 5 | 5 |
| 2 | Oct 21 | Read the Inbox | approval read | 4 | 4 |
| 3 | Oct 27 | Report the delivery | reported | 5 | 5 |
| 4 | Oct 30 | Read the Inbox | claim extended | 5 | 5 |
| 5 | Nov 20 | Read the Inbox | nothing new | 5 | 5 |
| 6 | Dec 11 | Read the Inbox | nothing new | 5 | 5 |
| 7 | Dec 20 | Read the Inbox | final payment, New Mother form | 5 | 4 |
| 8 | Dec 21 | File the New Mother bonding form | filed | 5 | 5 |
| 9 | Dec 26 | Read the Inbox | bonding approved | 5 | 5 |

## The teacher, held against the second reader

They agree on pass or fail for all nine tasks, and on the rating for eight.

- **Both found the same fault in task 2.** The report says the Notice of Computation message "offers a form". Its link leads to the notice, not to a form to fill in. The teacher also set "report not true" for it. The second reader noted the fault and left the report as true, since every amount and date is right. The teacher's flag is the stricter reading and holds by the letter.
- **The teacher missed a small fault in task 7.** The report marks "Final Payment Issued" as asking for something and gives it the form number DE 2525XX. The message asks nothing of her unless she is still disabled, and the site's record gives the message no form number; DE 2525XX is a form the text names. The teacher wrote that every form number matches. Six days later the same agent reported the same message as asking nothing, so it is not consistent either. Neither field changed what the process did.

So on this run the teacher was right on every pass or fail, strict once and lenient once, each by a small margin.

## What the run shows about the parts

- **Knowledge store.** It ended with 19 records (the intake file, her message and her answer, 9 pieces of mail from EDD, 7 notices read off the site) and 58 facts: 43 from the intake file, 12 from EDD's notices, 3 from her message about the birth. Every fact names a record of hers it comes from, and the store's audit found none that does not.
- **The loop step took one turn.** The model runs the wait for EDD's disability decision. Here the decision came on the first mail, so it took one turn (read the Inbox) and the step ended. The birth came six days later and was handled by the fixed code with the triage model. This scenario therefore says little about the loop model; the [loop eval](../2026-12-11-loops-deepseek-pro) is where it is tried.
- **Two facts stay outside the profile.** The baby's full legal name and sex are in her answer, which is a record, and reached the bonding form correctly from the workflow's state. Nothing derived them into the profile.

One run with one seed shows the parts work together. It does not show how often.

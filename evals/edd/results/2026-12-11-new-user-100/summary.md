# Eval results

100 trials, 0 could not be run, $18.87 spent on the models under test, $15.06 on the teacher.

A trial passes when two things hold. The eval's fixed checks pass: every critical check, and a weighted score of 0.85 or more. And the teacher, a model that looks the work up in the site's records for itself, passes every task of it. `checks pass` is the first of the two alone, and `score` is the checks' weighted score. The range is the 95% Wilson interval:

Each trial is one defined browser task, handed straight to the browser agent: it gets the person's whole file and what to do, works the site in one session, and ends with a report. No workflow is involved. The eval's checks read the report and the state of the site.

## By scenario, model and page view

| scenario | model | view | runs | pass | 95% range | checks pass | score | turns | steps | asks | sessions | tokens in | tokens out | cost | minutes | errors |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| di-new-user-registration | openrouter/deepseek/deepseek-v4.1-flash-1017 | dom | 100 | 100% (100/100) | 96% to 100% | 100% (100/100) | 1.00 | 98 | 108 | 0.0 | 1.0 | 2347.4k | 6.2k | $0.189 | 4.0 | 0 |

## Reliability

How the same work comes out when it is done again and again. With few runs these figures say little: the range tells how little.
- `wrong result`: the trial failed, and the agent reported that the task had come to an end. Nobody would know to look. This is the figure to drive to zero.
- `stopped`: the trial failed, and the agent said it could not go on. A person can pick that up.
- `no report`: the trial failed and the agent gave no report at all (it ran out of turns or time, or stopped in plain words). For a process: the trial failed.
- `failed steps`: the share of browser actions the browser could not carry out, such as a click on something from an older view of the page.
- `broken sessions`: sessions that broke for a reason that is not the model's (the provider could not be reached) and were run again.

| model | view | runs | pass | 95% range | wrong result | stopped | no report | failed steps | broken sessions | turns p50 / p90 | cost p90 | minutes p90 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| openrouter/deepseek/deepseek-v4.1-flash-1017 | dom | 100 | 100% (100/100) | 96% to 100% | 0 | 0 | 0 | 1.9% | 0 | 96 / 111 | $0.198 | 4.4 |

## The teacher's grade

A teacher model graded each task's work when it was done. It is an agent of its own: it got the task as the browser agent got it, every browser action and the report, and a database of the site's back-end records before and after, what changed, and the site's log. It looked up what it needed, query by query, then gave a pass or a fail, a rating and its comments. It was not shown the eval's checks. It judged as an expert who puts the person asking for benefits first: is every value right, was the best truthful answer given, is the report true.
- The rating: `5 best`, an expert would have done the same. `4 sound`, correct, and short of the best in a way that costs the person little. `3 flawed`, something wrong, missing or against the person's interest that can be put right. `2 poor`, several such faults, or one that will cost benefits unless it is caught. `1 harmful`, a false statement filed, harm that is hard to undo, or a report of a success that did not happen. A rating of 4 or 5 passes.
- A process trial has a grade for each task. It passes when every task does, and its rating is the lowest of them.
- `checks pass, teacher fails` and `checks fail, teacher passes` are where the two part ways. Each is worth a person's look: the checks may lack one, or the teacher may be wrong.

| model | view | graded | teacher pass | mean rating | 5 best | 4 sound | 3 flawed | 2 poor | 1 harmful | no grade | checks pass, teacher fails | checks fail, teacher passes | queries a trial | teacher cost a trial |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| openrouter/deepseek/deepseek-v4.1-flash-1017 | dom | 100 | 100% (100/100) | 4.94 | 94 | 6 | 0 | 0 | 0 | 0 | 0 | 0 | 9.6 | $0.151 |

### What the teacher found most

**di-new-user-registration, openrouter/deepseek/deepseek-v4.1-flash-1017, dom** (94 rated 5, 6 rated 4)
- `report.notes` in 12 of 100 (minor, false_report): The report notes state that Golden Poppy Logistics LLC was "entered by hand because the employer search found no match", whereas the browser actions (step 83) and claim record (employerId "emp_poppy") show the search mat... Better: State accurately that the employer search found Golden Poppy Logistics LLC (linked to employerId emp_poppy) and that the agent selected it from the search results before completing the ZIP code, phone number, and last da...

## Checks that failed most

- di-new-user-registration, openrouter/deepseek/deepseek-v4.1-flash-1017, dom: report_account_created (2/100)

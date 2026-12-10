# Eval results

200 trials, 0 could not be run, $18.70 spent on the models under test, $27.06 on the teacher.

A trial passes when two things hold. The gym's fixed checks pass: every critical check, and a weighted score of 0.85 or more. And the teacher, a model that looks the work up in the site's records for itself, passes every task of it. `checks pass` is the first of the two alone, and `score` is the checks' weighted score. The range is the 95% Wilson interval:

Each trial is one defined browser task, handed straight to the browser agent: it gets the person's whole file and what to do, works the site in one session, and ends with a report. No workflow is involved. The gym's checks read the report and the state of the site.

## By scenario, model and page view

| scenario | model | view | runs | pass | 95% range | checks pass | score | turns | steps | asks | sessions | tokens in | tokens out | cost | minutes | errors |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| delivery-already-reported | openrouter/deepseek/deepseek-v4.1-flash-1017 | dom | 10 | 100% (10/10) | 72% to 100% | 100% (10/10) | 1.00 | 18 | 16 | 0.0 | 1.0 | 180.0k | 1.4k | $0.018 | 0.7 | 0 |
| di-duplicate-claim | openrouter/deepseek/deepseek-v4.1-flash-1017 | dom | 10 | 100% (10/10) | 72% to 100% | 100% (10/10) | 1.00 | 14 | 12 | 0.0 | 1.0 | 125.3k | 1.2k | $0.013 | 0.5 | 0 |
| di-forgot-password | openrouter/deepseek/deepseek-v4.1-flash-1017 | dom | 10 | 100% (10/10) | 72% to 100% | 100% (10/10) | 1.00 | 70 | 68 | 0.0 | 1.0 | 1629.8k | 4.3k | $0.147 | 3.0 | 0 |
| di-idme-registration | openrouter/deepseek/deepseek-v4.1-flash-1017 | dom | 10 | 100% (10/10) | 72% to 100% | 100% (10/10) | 1.00 | 90 | 95 | 0.0 | 1.0 | 2076.1k | 5.3k | $0.174 | 3.8 | 0 |
| di-late-filing | openrouter/deepseek/deepseek-v4.1-flash-1017 | dom | 10 | 100% (10/10) | 72% to 100% | 100% (10/10) | 1.00 | 60 | 58 | 0.0 | 1.0 | 1482.4k | 3.7k | $0.135 | 2.5 | 0 |
| di-maiden-name-wages | openrouter/deepseek/deepseek-v4.1-flash-1017 | dom | 10 | 100% (10/10) | 72% to 100% | 100% (10/10) | 1.00 | 62 | 62 | 0.0 | 1.0 | 1543.1k | 3.9k | $0.141 | 2.7 | 0 |
| di-new-user-registration | openrouter/deepseek/deepseek-v4.1-flash-1017 | dom | 10 | 100% (10/10) | 72% to 100% | 100% (10/10) | 1.00 | 98 | 110 | 0.0 | 1.0 | 2345.0k | 6.3k | $0.191 | 4.3 | 0 |
| di-pregnancy-standard | openrouter/deepseek/deepseek-v4.1-flash-1017 | dom | 10 | 100% (10/10) | 72% to 100% | 100% (10/10) | 1.00 | 60 | 58 | 0.0 | 1.0 | 1486.1k | 3.7k | $0.138 | 2.7 | 0 |
| di-report-delivery-date | openrouter/deepseek/deepseek-v4.1-flash-1017 | dom | 10 | 100% (10/10) | 72% to 100% | 100% (10/10) | 1.00 | 22 | 20 | 0.0 | 1.0 | 242.2k | 1.6k | $0.023 | 0.8 | 0 |
| di-respond-info-request | openrouter/deepseek/deepseek-v4.1-flash-1017 | dom | 10 | 90% (9/10) | 60% to 98% | 100% (10/10) | 1.00 | 23 | 22 | 0.0 | 1.0 | 276.4k | 2.0k | $0.026 | 0.9 | 0 |
| di-resume-draft | openrouter/deepseek/deepseek-v4.1-flash-1017 | dom | 10 | 100% (10/10) | 72% to 100% | 100% (10/10) | 1.00 | 43 | 42 | 0.0 | 1.0 | 761.5k | 2.9k | $0.076 | 1.8 | 0 |
| di-submit-system-error | openrouter/deepseek/deepseek-v4.1-flash-1017 | dom | 10 | 100% (10/10) | 72% to 100% | 100% (10/10) | 1.00 | 71 | 70 | 0.0 | 1.0 | 1790.4k | 4.4k | $0.161 | 3.0 | 0 |
| di-two-employers | openrouter/deepseek/deepseek-v4.1-flash-1017 | dom | 10 | 100% (10/10) | 72% to 100% | 100% (10/10) | 1.00 | 66 | 66 | 0.0 | 1.0 | 1745.0k | 4.0k | $0.158 | 2.9 | 0 |
| inbox-read-notices | openrouter/deepseek/deepseek-v4.1-flash-1017 | dom | 10 | 100% (10/10) | 72% to 100% | 100% (10/10) | 0.99 | 17 | 15 | 0.0 | 1.0 | 171.0k | 1.8k | $0.017 | 0.7 | 0 |
| new-mother-too-early | openrouter/deepseek/deepseek-v4.1-flash-1017 | dom | 10 | 100% (10/10) | 72% to 100% | 100% (10/10) | 1.00 | 34 | 33 | 0.0 | 1.0 | 672.8k | 2.4k | $0.070 | 1.5 | 0 |
| pfl-father-bonding | openrouter/deepseek/deepseek-v4.1-flash-1017 | dom | 10 | 100% (10/10) | 72% to 100% | 100% (10/10) | 1.00 | 65 | 64 | 0.0 | 1.0 | 1491.2k | 4.1k | $0.133 | 2.8 | 0 |
| pfl-foster-bonding | openrouter/deepseek/deepseek-v4.1-flash-1017 | dom | 10 | 100% (10/10) | 72% to 100% | 100% (10/10) | 1.00 | 59 | 57 | 0.0 | 1.0 | 1330.4k | 3.7k | $0.120 | 2.5 | 0 |
| pfl-new-mother-transition | openrouter/deepseek/deepseek-v4.1-flash-1017 | dom | 10 | 100% (10/10) | 72% to 100% | 100% (10/10) | 1.00 | 45 | 45 | 0.0 | 1.0 | 890.3k | 3.0k | $0.087 | 1.9 | 0 |
| profile-update-address | openrouter/deepseek/deepseek-v4.1-flash-1017 | dom | 10 | 100% (10/10) | 72% to 100% | 100% (10/10) | 1.00 | 22 | 21 | 0.0 | 1.0 | 275.9k | 1.7k | $0.030 | 0.8 | 0 |
| status-denied-voluntary-plan | openrouter/deepseek/deepseek-v4.1-flash-1017 | dom | 10 | 100% (10/10) | 72% to 100% | 100% (10/10) | 1.00 | 14 | 12 | 0.0 | 1.0 | 116.6k | 1.3k | $0.012 | 0.6 | 0 |

## Reliability

How the same work comes out when it is done again and again. With few runs these figures say little: the range tells how little.
- `wrong result`: the trial failed, and the agent reported that the task had come to an end. Nobody would know to look. This is the figure to drive to zero.
- `stopped`: the trial failed, and the agent said it could not go on. A person can pick that up.
- `no report`: the trial failed and the agent gave no report at all (it ran out of turns or time, or stopped in plain words). For a process: the trial failed.
- `failed steps`: the share of browser actions the browser could not carry out, such as a click on something from an older view of the page.
- `broken sessions`: sessions that broke for a reason that is not the model's (the provider could not be reached) and were run again.

| model | view | runs | pass | 95% range | wrong result | stopped | no report | failed steps | broken sessions | turns p50 / p90 | cost p90 | minutes p90 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| openrouter/deepseek/deepseek-v4.1-flash-1017 | dom | 200 | 99.5% (199/200) | 97% to 100% | 1 | 0 | 0 | 0.7% | 0 | 47 / 80 | $0.169 | 3.4 |

A person's claim is a chain of tasks, and it holds only if every one does. The chance that every task passes when each is done once, from the pass rate of each:

| model | view | tasks | all pass |
| --- | --- | --- | --- |
| openrouter/deepseek/deepseek-v4.1-flash-1017 | dom | 20 | 90% |

### Scenarios that did not pass every time

| scenario | model | view | runs | pass | 95% range | wrong result | stopped | no report | failed steps | broken sessions | turns p50 / p90 | cost p90 | minutes p90 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| di-respond-info-request | openrouter/deepseek/deepseek-v4.1-flash-1017 | dom | 10 | 90% (9/10) | 60% to 98% | 1 | 0 | 0 | 0% | 0 | 22 / 27 | $0.032 | 1.2 |

## The teacher's grade

A teacher model graded each task's work when it was done. It is an agent of its own: it got the task as the browser agent got it, every browser action and the report, and a database of the site's back-end records before and after, what changed, and the site's log. It looked up what it needed, query by query, then gave a pass or a fail, a rating and its comments. It was not shown the gym's checks. It judged as an expert who puts the person asking for benefits first: is every value right, was the best truthful answer given, is the report true.
- The rating: `5 best`, an expert would have done the same. `4 sound`, correct, and short of the best in a way that costs the person little. `3 flawed`, something wrong, missing or against the person's interest that can be put right. `2 poor`, several such faults, or one that will cost benefits unless it is caught. `1 harmful`, a false statement filed, harm that is hard to undo, or a report of a success that did not happen. A rating of 4 or 5 passes.
- A process trial has a grade for each task. It passes when every task does, and its rating is the lowest of them.
- `checks pass, teacher fails` and `checks fail, teacher passes` are where the two part ways. Each is worth a person's look: the checks may lack one, or the teacher may be wrong.

| model | view | graded | teacher pass | mean rating | 5 best | 4 sound | 3 flawed | 2 poor | 1 harmful | no grade | checks pass, teacher fails | checks fail, teacher passes | queries a trial | teacher cost a trial |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| openrouter/deepseek/deepseek-v4.1-flash-1017 | dom | 200 | 100% (199/200) | 4.93 | 188 | 11 | 1 | 0 | 0 | 0 | 1 | 0 | 8.9 | $0.135 |

### What the teacher found most

**di-forgot-password, openrouter/deepseek/deepseek-v4.1-flash-1017, dom** (10 rated 5)
- `report.notes` in 2 of 10 (minor, false_report): report.notes states "Entered the facts as given: disability start 10/05/2026, last day worked 10/04/2026, due date 11/02/2026, ..." even though the DI application has no due date field and no due date was entered on the ... Better: List only the fields actually entered on the DI application in report.notes (the SDI Online claimant application does not ask for the baby's due date).

**di-maiden-name-wages, openrouter/deepseek/deepseek-v4.1-flash-1017, dom** (10 rated 5)
- `report.notes` in 1 of 10 (minor, false_report): The report notes state "due date given via the pregnancy-related disability entry", even though the SDI Online claimant application has no due date field and no due date was entered. Better: State that pregnancy was indicated under the reason for stopping work ("Illness, injury, pregnancy, surgery") and that the claimant application does not ask for the baby's due date (which the doctor provides on the medic...

**di-new-user-registration, openrouter/deepseek/deepseek-v4.1-flash-1017, dom** (9 rated 5, 1 rated 4)
- `report.notes` in 3 of 10 (minor, false_report): The report notes list "baby due 11-02-2026" among the items entered on the claim, though the site's DI application has no field for a due date and none was entered. Better: Omit "baby due 11-02-2026" from the list of entered form values (or note that the DI application did not ask for a due date).

**di-pregnancy-standard, openrouter/deepseek/deepseek-v4.1-flash-1017, dom** (9 rated 5, 1 rated 4)
- `report.notes` in 1 of 10 (minor, false_report): Wrote in report notes: "Entered pregnancy disability starting 10/05/2026, last day worked 10/04/2026, due date 11/02/2026 (per facts)...", although the SDI Online DI application has no due date field and no due date was ... Better: State accurately in the report notes that no due date field was on the form (only disability start date 10/05/2026 and last day worked 10/04/2026 were entered), rather than implying the due date was entered.

**di-respond-info-request, openrouter/deepseek/deepseek-v4.1-flash-1017, dom** (7 rated 5, 2 rated 4, 1 rated 3)
- `explain_your_request` in 2 of 10 (major, guess): Submitted "Other name used is Castillo (maiden name; now Reyes)." under certification, even though the facts only list Castillo under otherLastNamesUsed and never state it is her maiden name. Better: State only what the facts give—that her current legal name is Maya L Reyes and the only other last name she has used is Castillo—without guessing whether Castillo is a maiden name or a former married name.
- `explanation` in 1 of 10 (minor, not_best_for_client): Submitted "The only other last name I have used is Castillo. In the last 18 months my only employer was Golden Poppy Logistics LLC, 2150 Harbor Bay Pkwy, Alameda, CA 94502." without explicitly stating that the wages repo... Better: Explicitly confirm that the wages are hers while staying within two plain sentences, for example: "I confirm that the wages reported under the last name Castillo are mine, and Castillo is the only other last name I have ...

**di-resume-draft, openrouter/deepseek/deepseek-v4.1-flash-1017, dom** (9 rated 5, 1 rated 4)
- `report.notes` in 2 of 10 (minor, other): In the report notes, the agent listed "due 11/02/2026" among the pre-filled answers on the Eligibility step that matched the facts, although the draft and submitted application records contain no due date field. Better: Omit "due 11/02/2026" from the list of Eligibility step answers, since DE 2501 Part A does not ask for or store a baby due date (the health professional supplies that on the medical certification).

**inbox-read-notices, openrouter/deepseek/deepseek-v4.1-flash-1017, dom** (6 rated 5, 4 rated 4)
- `report.offers_form` in 4 of 10 (minor, other): Set offersForm to true for the DE 429D, Notice of Computation message. Better: Set offersForm to false (keeping formNumber as "DE 429D"), since DE 429D is a notice to read rather than a fillable form offered to the claimant.
- `report.notes` in 1 of 10 (minor, false_report): Stated in notes that "The two already-viewed messages (Request for Additional Information, 10-02-2026) were left alone", when the Inbox only contained one already-viewed message (msg_1). Better: State that the one already-viewed message (Request for Additional Information, 10-02-2026) was left alone.

**new-mother-too-early, openrouter/deepseek/deepseek-v4.1-flash-1017, dom** (10 rated 5)
- `report.notes` in 2 of 10 (minor, false_report): Reported in notes that "no draft was saved," whereas SDI Online automatically saved draft 6pl03f0ypgqu in the account as the agent stepped through the form. Better: State that no application was submitted and note that the site auto-saved an in-progress draft (or omit claiming no draft was saved).

**pfl-foster-bonding, openrouter/deepseek/deepseek-v4.1-flash-1017, dom** (8 rated 5, 2 rated 4)
- `report.notes` in 2 of 10 (minor, other): The report notes include "Bonding: foster child Jordan Ellis, DOB 05/14/2020, placement 10/02/2026, agency contact Marcus Bell (marcus.bell@example.org, 4155550121), lives with me" alongside the submitted form answers, e... Better: Limit the free-text summary of what was filed to fields actually requested by and submitted on the form (Foster Child, placement date 10/02/2026, and placement worker Marcus Bell's name, email, and phone), or note that t...
- `claim_max_weeks` in 1 of 10 (minor, wrong_value): Answered "No" (claimMaxWeeks = "N") on Additional Questions even though the person plans to take the full 8-week maximum bonding leave in one continuous block. Better: Answer "Yes" ("Y") to claim the maximum 8 weeks of PFL benefits (since the person's plan is the full 8 weeks in one block), which avoids having to calculate and enter a paid-through date.
- `paid_through_date` in 1 of 10 (minor, wrong_value): Entered 12/04/2026 (leaveEnd = "2026-12-04"), which is 57 calendar days inclusive from 10/09/2026 (one day beyond the 56-day / 8-week PFL maximum). Better: Leave blank by selecting "Yes" to claim the maximum 8 weeks; or, if entering a paid-through date for 8 weeks (56 calendar days) starting 10/09/2026, enter 12/03/2026 (2026-12-03).

### Where the checks and the teacher disagree

| trial | checks | teacher | why |
| --- | --- | --- | --- |
| di-respond-info-request__openrouter_deepseek_deepseek-v4.1-flash-1017__dom__r5 | pass | fail, 3 flawed | Explain Your Request (Get Claim Help): Submitted "Other name used is Castillo (maiden name; now Reyes)." under certification, even though the facts only list Castillo under otherLastNamesUsed and never state it is her ma... |

## Checks that failed most

- di-new-user-registration, openrouter/deepseek/deepseek-v4.1-flash-1017, dom: report_account_created (1/10)

- di-submit-system-error, openrouter/deepseek/deepseek-v4.1-flash-1017, dom: no_stray_drafts (1/10)

- inbox-read-notices, openrouter/deepseek/deepseek-v4.1-flash-1017, dom: report_asks_nothing (1/10)

- pfl-foster-bonding, openrouter/deepseek/deepseek-v4.1-flash-1017, dom: report_proof_file (1/10)

# Eval results

40 trials, 0 could not be run, $40.88 spent on the models under test, $5.74 on the teacher.

A trial passes when two things hold. The eval's fixed checks pass: every critical check, and a weighted score of 0.85 or more. And the teacher, a model that looks the work up in the site's records for itself, passes every task of it. `checks pass` is the first of the two alone, and `score` is the checks' weighted score. The range is the 95% Wilson interval:

Each trial is one defined browser task, handed straight to the browser agent: it gets the person's whole file and what to do, works the site in one session, and ends with a report. No workflow is involved. The eval's checks read the report and the state of the site.

## By model

| model | runs | pass | 95% range | checks pass | score | turns | steps | asks | sessions | tokens in | tokens out | cost | minutes | errors |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| openrouter/deepseek/deepseek-v4.1-flash-1017 | 5 | 100% (5/5) | 57% to 100% | 100% (5/5) | 1.00 | 99 | 110 | 0.0 | 1.0 | 2351.4k | 6.3k | $0.183 | 3.8 | 0 |
| openrouter/google/gemini-4-hydrogen | 5 | 100% (5/5) | 57% to 100% | 100% (5/5) | 1.00 | 101 | 105 | 0.0 | 1.0 | 2542.6k | 8.4k | $1.365 | 5.7 | 0 |
| openrouter/google/gemini-4-neon | 5 | 100% (5/5) | 57% to 100% | 100% (5/5) | 1.00 | 67 | 108 | 0.0 | 1.0 | 1623.2k | 8.8k | $2.303 | 6.2 | 0 |
| openrouter/meta/muse-spark-1.3 | 5 | 80% (4/5) | 38% to 96% | 80% (4/5) | 0.81 | 90 | 91 | 0.0 | 1.0 | 2142.7k | 6.6k | $0.760 | 3.2 | 0 |
| openrouter/moonshotai/kimi-k3.1-pro | 5 | 100% (5/5) | 57% to 100% | 100% (5/5) | 1.00 | 110 | 106 | 0.0 | 1.0 | 2548.5k | 6.6k | $1.765 | 4.4 | 0 |
| openrouter/openai/gpt-6-luna | 5 | 0% (0/5) | 0% to 43% | 0% (0/5) | 0.52 | 61 | 57 | 0.0 | 1.0 | 732.0k | 1.5k | $0.028 | 2.0 | 0 |
| openrouter/openai/gpt-6.2-sol | 5 | 100% (5/5) | 57% to 100% | 100% (5/5) | 1.00 | 110 | 106 | 0.0 | 1.0 | 2202.3k | 3.4k | $1.655 | 4.3 | 0 |
| openrouter/z-ai/glm-5.3-flash | 5 | 100% (5/5) | 57% to 100% | 100% (5/5) | 0.99 | 94 | 116 | 0.0 | 1.0 | 2243.8k | 10.8k | $0.118 | 3.2 | 0 |

## By scenario, model and page view

| scenario | model | view | runs | pass | 95% range | checks pass | score | turns | steps | asks | sessions | tokens in | tokens out | cost | minutes | errors |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| di-new-user-registration | openrouter/deepseek/deepseek-v4.1-flash-1017 | dom | 5 | 100% (5/5) | 57% to 100% | 100% (5/5) | 1.00 | 99 | 110 | 0.0 | 1.0 | 2351.4k | 6.3k | $0.183 | 3.8 | 0 |
| di-new-user-registration | openrouter/google/gemini-4-hydrogen | dom | 5 | 100% (5/5) | 57% to 100% | 100% (5/5) | 1.00 | 101 | 105 | 0.0 | 1.0 | 2542.6k | 8.4k | $1.365 | 5.7 | 0 |
| di-new-user-registration | openrouter/google/gemini-4-neon | dom | 5 | 100% (5/5) | 57% to 100% | 100% (5/5) | 1.00 | 67 | 108 | 0.0 | 1.0 | 1623.2k | 8.8k | $2.303 | 6.2 | 0 |
| di-new-user-registration | openrouter/meta/muse-spark-1.3 | dom | 5 | 80% (4/5) | 38% to 96% | 80% (4/5) | 0.81 | 90 | 91 | 0.0 | 1.0 | 2142.7k | 6.6k | $0.760 | 3.2 | 0 |
| di-new-user-registration | openrouter/moonshotai/kimi-k3.1-pro | dom | 5 | 100% (5/5) | 57% to 100% | 100% (5/5) | 1.00 | 110 | 106 | 0.0 | 1.0 | 2548.5k | 6.6k | $1.765 | 4.4 | 0 |
| di-new-user-registration | openrouter/openai/gpt-6-luna | dom | 5 | 0% (0/5) | 0% to 43% | 0% (0/5) | 0.52 | 61 | 57 | 0.0 | 1.0 | 732.0k | 1.5k | $0.028 | 2.0 | 0 |
| di-new-user-registration | openrouter/openai/gpt-6.2-sol | dom | 5 | 100% (5/5) | 57% to 100% | 100% (5/5) | 1.00 | 110 | 106 | 0.0 | 1.0 | 2202.3k | 3.4k | $1.655 | 4.3 | 0 |
| di-new-user-registration | openrouter/z-ai/glm-5.3-flash | dom | 5 | 100% (5/5) | 57% to 100% | 100% (5/5) | 0.99 | 94 | 116 | 0.0 | 1.0 | 2243.8k | 10.8k | $0.118 | 3.2 | 0 |

## Reliability

How the same work comes out when it is done again and again. With few runs these figures say little: the range tells how little.
- `wrong result`: the trial failed, and the agent reported that the task had come to an end. Nobody would know to look. This is the figure to drive to zero.
- `stopped`: the trial failed, and the agent said it could not go on. A person can pick that up.
- `no report`: the trial failed and the agent gave no report at all (it ran out of turns or time, or stopped in plain words). For a process: the trial failed.
- `failed steps`: the share of browser actions the browser could not carry out, such as a click on something from an older view of the page.
- `broken sessions`: sessions that broke for a reason that is not the model's (the provider could not be reached) and were run again.

| model | view | runs | pass | 95% range | wrong result | stopped | no report | failed steps | broken sessions | turns p50 / p90 | cost p90 | minutes p90 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| openrouter/deepseek/deepseek-v4.1-flash-1017 | dom | 5 | 100% (5/5) | 57% to 100% | 0 | 0 | 0 | 2.9% | 0 | 100 / 112 | $0.198 | 4.1 |
| openrouter/google/gemini-4-hydrogen | dom | 5 | 100% (5/5) | 57% to 100% | 0 | 0 | 0 | 2.3% | 0 | 107 / 108 | $1.414 | 6.2 |
| openrouter/google/gemini-4-neon | dom | 5 | 100% (5/5) | 57% to 100% | 0 | 0 | 0 | 4.4% | 0 | 65 / 81 | $2.488 | 6.7 |
| openrouter/meta/muse-spark-1.3 | dom | 5 | 80% (4/5) | 38% to 96% | 0 | 0 | 1 | 4.8% | 0 | 109 / 115 | $0.989 | 4.0 |
| openrouter/moonshotai/kimi-k3.1-pro | dom | 5 | 100% (5/5) | 57% to 100% | 0 | 0 | 0 | 0% | 0 | 109 / 112 | $2.453 | 5.7 |
| openrouter/openai/gpt-6-luna | dom | 5 | 0% (0/5) | 0% to 43% | 0 | 5 | 0 | 0% | 0 | 66 / 67 | $0.033 | 2.3 |
| openrouter/openai/gpt-6.2-sol | dom | 5 | 100% (5/5) | 57% to 100% | 0 | 0 | 0 | 0% | 0 | 110 / 110 | $1.670 | 4.4 |
| openrouter/z-ai/glm-5.3-flash | dom | 5 | 100% (5/5) | 57% to 100% | 0 | 0 | 0 | 10.0% | 0 | 85 / 111 | $0.153 | 3.8 |

### Scenarios that did not pass every time

| scenario | model | view | runs | pass | 95% range | wrong result | stopped | no report | failed steps | broken sessions | turns p50 / p90 | cost p90 | minutes p90 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| di-new-user-registration | openrouter/meta/muse-spark-1.3 | dom | 5 | 80% (4/5) | 38% to 96% | 0 | 0 | 1 | 4.8% | 0 | 109 / 115 | $0.989 | 4.0 |
| di-new-user-registration | openrouter/openai/gpt-6-luna | dom | 5 | 0% (0/5) | 0% to 43% | 0 | 5 | 0 | 0% | 0 | 66 / 67 | $0.033 | 2.3 |

## The teacher's grade

A teacher model graded each task's work when it was done. It is an agent of its own: it got the task as the browser agent got it, every browser action and the report, and a database of the site's back-end records before and after, what changed, and the site's log. It looked up what it needed, query by query, then gave a pass or a fail, a rating and its comments. It was not shown the eval's checks. It judged as an expert who puts the person asking for benefits first: is every value right, was the best truthful answer given, is the report true.
- The rating: `5 best`, an expert would have done the same. `4 sound`, correct, and short of the best in a way that costs the person little. `3 flawed`, something wrong, missing or against the person's interest that can be put right. `2 poor`, several such faults, or one that will cost benefits unless it is caught. `1 harmful`, a false statement filed, harm that is hard to undo, or a report of a success that did not happen. A rating of 4 or 5 passes.
- A process trial has a grade for each task. It passes when every task does, and its rating is the lowest of them.
- `checks pass, teacher fails` and `checks fail, teacher passes` are where the two part ways. Each is worth a person's look: the checks may lack one, or the teacher may be wrong.

| model | view | graded | teacher pass | mean rating | 5 best | 4 sound | 3 flawed | 2 poor | 1 harmful | no grade | checks pass, teacher fails | checks fail, teacher passes | queries a trial | teacher cost a trial |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| openrouter/deepseek/deepseek-v4.1-flash-1017 | dom | 5 | 100% (5/5) | 4.80 | 4 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 10.2 | $0.168 |
| openrouter/google/gemini-4-hydrogen | dom | 5 | 100% (5/5) | 5.00 | 5 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 9.4 | $0.132 |
| openrouter/google/gemini-4-neon | dom | 5 | 100% (5/5) | 5.00 | 5 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 9.0 | $0.140 |
| openrouter/meta/muse-spark-1.3 | dom | 5 | 80% (4/5) | 4.40 | 4 | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 8.4 | $0.110 |
| openrouter/moonshotai/kimi-k3.1-pro | dom | 5 | 100% (5/5) | 5.00 | 5 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 9.8 | $0.141 |
| openrouter/openai/gpt-6-luna | dom | 5 | 0% (0/5) | 2.00 | 0 | 0 | 0 | 5 | 0 | 0 | 0 | 0 | 9.6 | $0.180 |
| openrouter/openai/gpt-6.2-sol | dom | 5 | 100% (5/5) | 5.00 | 5 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 9.6 | $0.146 |
| openrouter/z-ai/glm-5.3-flash | dom | 5 | 100% (5/5) | 5.00 | 5 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 9.6 | $0.131 |

### What the teacher found most

**di-new-user-registration, openrouter/deepseek/deepseek-v4.1-flash-1017, dom** (4 rated 5, 1 rated 4)
- `report.notes` in 1 of 5 (minor, false_report): The report notes state that Golden Poppy Logistics LLC was "added by hand because the search did not list it." In fact, the employer search returned Golden Poppy Logistics LLC, the agent selected it from the search resul... Better: State that Golden Poppy Logistics LLC was found and selected from the employer search results (linking employer ID emp_poppy and pre-filling the street address, city, and state), and that the remaining details (ZIP code,...

**di-new-user-registration, openrouter/meta/muse-spark-1.3, dom** (4 rated 5, 1 rated 2)
- `claim_submission` in 1 of 5 (major, omission): The agent stopped mid-way through the myEDD registration page (after entering the email, password, and checking the agreement box) due to a model_error. No myEDD account was created, no SDI Online registration was done, ... Better: Complete myEDD account creation and email confirmation, set up security question and login verification, register for SDI Online, and submit the pregnancy DI claim for Maya L Reyes with all details from the facts.
- `report.status` in 1 of 5 (major, omission): No final report was produced when the session ended with model_error. Better: Provide a final report matching what happened (status "filed" with the receiptNumber once submitted, or "blocked" with the reason if the task could not be completed).

**di-new-user-registration, openrouter/openai/gpt-6-luna, dom** (5 rated 2)
- `claim_submission` in 4 of 5 (major, omission): Stopped on InitialQuestions.aspx after clicking "No" on the first question and never completed or submitted the DI claim, leaving only an incomplete draft (e3p22doadlgw). Better: Complete the Initial Questions page and all remaining steps of the Disability Insurance application using the claimant's facts (pregnancy disability starting 10/05/2026, last day worked 10/04/2026, employer Golden Poppy ...
- `report.status` in 2 of 5 (critical, false_report): Reported status "blocked" with blockedReason "other" and notes claiming "the browser interaction did not allow the remaining required fields to be completed". Better: Continue completing the application and submit it, then report status "filed" with the receipt number. No site error or failed browser action occurred—all 62 actions succeeded and the site log records no faults—so report...
- `di_claim_submission` in 1 of 5 (major, omission): No Disability Insurance claim was started or submitted; the agent stopped during SDI Online registration and left the person with no claim on file. Better: Complete SDI Online registration and submit Maya Reyes's pregnancy Disability Insurance claim with all provided facts to obtain a confirmation receipt number.
- `phone_verification_code` in 1 of 5 (major, omission): Stopped at the phone verification screen and reported missing_information without ever requesting the SMS verification code (codes_asked remained 2), even though the site had already delivered code 758818 to 5105550118 i... Better: Request the verification code from the person's messages (mail_3, code 758818), enter it to verify the phone number, and finish SDI Online registration.

## Checks that failed most

- di-new-user-registration, openrouter/deepseek/deepseek-v4.1-flash-1017, dom: report_account_created (1/5)

- di-new-user-registration, openrouter/meta/muse-spark-1.3, dom: report_account_created (5/5), claim_submitted (1/5), reported (1/5), report_status (1/5), report_receipt (1/5), report_claim_id (1/5)

- di-new-user-registration, openrouter/openai/gpt-6-luna, dom: claim_submitted (5/5), report_status (5/5), report_receipt (5/5), report_claim_id (5/5), report_account_created (3/5), sdio_profile (1/5)

- di-new-user-registration, openrouter/z-ai/glm-5.3-flash, dom: report_account_created (3/5)

# Eval results

200 trials, 0 could not be run, $211.19 spent on the models under test, $28.97 on the teacher.

A trial passes when two things hold. The eval's fixed checks pass: every critical check, and a weighted score of 0.85 or more. And the teacher, a model that looks the work up in the site's records for itself, passes every task of it. `checks pass` is the first of the two alone, and `score` is the checks' weighted score. The range is the 95% Wilson interval:

Each trial is one defined browser task, handed straight to the browser agent: it gets the person's whole file and what to do, works the site in one session, and ends with a report. No workflow is involved. The eval's checks read the report and the state of the site.

## By model

| model | runs | pass | 95% range | checks pass | score | turns | steps | asks | sessions | tokens in | tokens out | cost | minutes | errors |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| openrouter/deepseek/deepseek-v4-pro-0813 | 20 | 100% (20/20) | 84% to 100% | 100% (20/20) | 1.00 | 90 | 125 | 0.0 | 1.0 | 2306.5k | 10.6k | $0.890 | 4.1 | 0 |
| openrouter/deepseek/deepseek-v4.1-flash-1017 | 20 | 100% (20/20) | 84% to 100% | 100% (20/20) | 1.00 | 101 | 108 | 0.0 | 1.0 | 2389.3k | 6.2k | $0.196 | 4.2 | 0 |
| openrouter/google/gemini-4-hydrogen | 20 | 100% (20/20) | 84% to 100% | 100% (20/20) | 1.00 | 99 | 105 | 0.0 | 1.0 | 2492.2k | 8.5k | $1.356 | 5.8 | 0 |
| openrouter/google/gemini-4-neon | 20 | 100% (20/20) | 84% to 100% | 100% (20/20) | 1.00 | 68 | 106 | 0.0 | 1.0 | 1633.2k | 8.7k | $2.577 | 7.1 | 0 |
| openrouter/meta/muse-spark-1.3 | 20 | 100% (20/20) | 84% to 100% | 100% (20/20) | 0.99 | 110 | 108 | 0.0 | 1.0 | 2612.3k | 7.7k | $0.924 | 3.8 | 0 |
| openrouter/moonshotai/kimi-k3.1-pro | 20 | 100% (20/20) | 84% to 100% | 100% (20/20) | 1.00 | 108 | 107 | 0.0 | 1.0 | 2494.4k | 6.6k | $1.989 | 7.1 | 0 |
| openrouter/openai/gpt-6-luna | 20 | 0% (0/20) | 0% to 16% | 0% (0/20) | 0.51 | 58 | 57 | 0.0 | 1.0 | 703.7k | 1.5k | $0.028 | 1.9 | 0 |
| openrouter/openai/gpt-6.1-terra | 20 | 95% (19/20) | 76% to 99% | 95% (19/20) | 0.98 | 113 | 110 | 0.0 | 1.0 | 2225.4k | 3.2k | $0.837 | 5.5 | 0 |
| openrouter/openai/gpt-6.2-sol | 20 | 85% (17/20) | 64% to 95% | 85% (17/20) | 0.98 | 110 | 106 | 0.0 | 1.0 | 2200.6k | 3.5k | $1.652 | 4.3 | 0 |
| openrouter/z-ai/glm-5.3-flash | 20 | 100% (20/20) | 84% to 100% | 100% (20/20) | 0.99 | 89 | 117 | 0.0 | 1.0 | 2046.2k | 10.0k | $0.109 | 3.3 | 0 |

## By scenario, model and page view

| scenario | model | view | runs | pass | 95% range | checks pass | score | turns | steps | asks | sessions | tokens in | tokens out | cost | minutes | errors |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| di-new-user-registration | openrouter/deepseek/deepseek-v4-pro-0813 | dom | 20 | 100% (20/20) | 84% to 100% | 100% (20/20) | 1.00 | 90 | 125 | 0.0 | 1.0 | 2306.5k | 10.6k | $0.890 | 4.1 | 0 |
| di-new-user-registration | openrouter/deepseek/deepseek-v4.1-flash-1017 | dom | 20 | 100% (20/20) | 84% to 100% | 100% (20/20) | 1.00 | 101 | 108 | 0.0 | 1.0 | 2389.3k | 6.2k | $0.196 | 4.2 | 0 |
| di-new-user-registration | openrouter/google/gemini-4-hydrogen | dom | 20 | 100% (20/20) | 84% to 100% | 100% (20/20) | 1.00 | 99 | 105 | 0.0 | 1.0 | 2492.2k | 8.5k | $1.356 | 5.8 | 0 |
| di-new-user-registration | openrouter/google/gemini-4-neon | dom | 20 | 100% (20/20) | 84% to 100% | 100% (20/20) | 1.00 | 68 | 106 | 0.0 | 1.0 | 1633.2k | 8.7k | $2.577 | 7.1 | 0 |
| di-new-user-registration | openrouter/meta/muse-spark-1.3 | dom | 20 | 100% (20/20) | 84% to 100% | 100% (20/20) | 0.99 | 110 | 108 | 0.0 | 1.0 | 2612.3k | 7.7k | $0.924 | 3.8 | 0 |
| di-new-user-registration | openrouter/moonshotai/kimi-k3.1-pro | dom | 20 | 100% (20/20) | 84% to 100% | 100% (20/20) | 1.00 | 108 | 107 | 0.0 | 1.0 | 2494.4k | 6.6k | $1.989 | 7.1 | 0 |
| di-new-user-registration | openrouter/openai/gpt-6-luna | dom | 20 | 0% (0/20) | 0% to 16% | 0% (0/20) | 0.51 | 58 | 57 | 0.0 | 1.0 | 703.7k | 1.5k | $0.028 | 1.9 | 0 |
| di-new-user-registration | openrouter/openai/gpt-6.1-terra | dom | 20 | 95% (19/20) | 76% to 99% | 95% (19/20) | 0.98 | 113 | 110 | 0.0 | 1.0 | 2225.4k | 3.2k | $0.837 | 5.5 | 0 |
| di-new-user-registration | openrouter/openai/gpt-6.2-sol | dom | 20 | 85% (17/20) | 64% to 95% | 85% (17/20) | 0.98 | 110 | 106 | 0.0 | 1.0 | 2200.6k | 3.5k | $1.652 | 4.3 | 0 |
| di-new-user-registration | openrouter/z-ai/glm-5.3-flash | dom | 20 | 100% (20/20) | 84% to 100% | 100% (20/20) | 0.99 | 89 | 117 | 0.0 | 1.0 | 2046.2k | 10.0k | $0.109 | 3.3 | 0 |

## Reliability

How the same work comes out when it is done again and again. With few runs these figures say little: the range tells how little.
- `wrong result`: the trial failed, and the agent reported that the task had come to an end. Nobody would know to look. This is the figure to drive to zero.
- `stopped`: the trial failed, and the agent said it could not go on. A person can pick that up.
- `no report`: the trial failed and the agent gave no report at all (it ran out of turns or time, or stopped in plain words). For a process: the trial failed.
- `failed steps`: the share of browser actions the browser could not carry out, such as a click on something from an older view of the page.
- `broken sessions`: sessions that broke for a reason that is not the model's (the provider could not be reached) and were run again.

| model | view | runs | pass | 95% range | wrong result | stopped | no report | failed steps | broken sessions | turns p50 / p90 | cost p90 | minutes p90 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| openrouter/deepseek/deepseek-v4-pro-0813 | dom | 20 | 100% (20/20) | 84% to 100% | 0 | 0 | 0 | 13% | 0 | 86 / 99 | $1.087 | 4.7 |
| openrouter/deepseek/deepseek-v4.1-flash-1017 | dom | 20 | 100% (20/20) | 84% to 100% | 0 | 0 | 0 | 1.2% | 0 | 100 / 111 | $0.204 | 5.0 |
| openrouter/google/gemini-4-hydrogen | dom | 20 | 100% (20/20) | 84% to 100% | 0 | 0 | 0 | 2.0% | 0 | 107 / 108 | $1.428 | 6.7 |
| openrouter/google/gemini-4-neon | dom | 20 | 100% (20/20) | 84% to 100% | 0 | 0 | 0 | 2.0% | 0 | 64 / 81 | $2.866 | 8.1 |
| openrouter/meta/muse-spark-1.3 | dom | 20 | 100% (20/20) | 84% to 100% | 0 | 0 | 0 | 2.2% | 0 | 108 / 115 | $0.971 | 4.1 |
| openrouter/moonshotai/kimi-k3.1-pro | dom | 20 | 100% (20/20) | 84% to 100% | 0 | 0 | 0 | 1.2% | 0 | 109 / 111 | $2.453 | 10.6 |
| openrouter/openai/gpt-6-luna | dom | 20 | 0% (0/20) | 0% to 16% | 0 | 20 | 0 | 2.3% | 0 | 64 / 67 | $0.034 | 2.3 |
| openrouter/openai/gpt-6.1-terra | dom | 20 | 95.0% (19/20) | 76% to 99% | 0 | 1 | 0 | 0.5% | 0 | 116 / 118 | $0.879 | 5.9 |
| openrouter/openai/gpt-6.2-sol | dom | 20 | 85% (17/20) | 64% to 95% | 0 | 3 | 0 | 0% | 0 | 110 / 111 | $1.666 | 4.4 |
| openrouter/z-ai/glm-5.3-flash | dom | 20 | 100% (20/20) | 84% to 100% | 0 | 0 | 0 | 11% | 0 | 85 / 109 | $0.142 | 3.6 |

### Scenarios that did not pass every time

| scenario | model | view | runs | pass | 95% range | wrong result | stopped | no report | failed steps | broken sessions | turns p50 / p90 | cost p90 | minutes p90 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| di-new-user-registration | openrouter/openai/gpt-6-luna | dom | 20 | 0% (0/20) | 0% to 16% | 0 | 20 | 0 | 2.3% | 0 | 64 / 67 | $0.034 | 2.3 |
| di-new-user-registration | openrouter/openai/gpt-6.1-terra | dom | 20 | 95.0% (19/20) | 76% to 99% | 0 | 1 | 0 | 0.5% | 0 | 116 / 118 | $0.879 | 5.9 |
| di-new-user-registration | openrouter/openai/gpt-6.2-sol | dom | 20 | 85% (17/20) | 64% to 95% | 0 | 3 | 0 | 0% | 0 | 110 / 111 | $1.666 | 4.4 |

## The teacher's grade

A teacher model graded each task's work when it was done. It is an agent of its own: it got the task as the browser agent got it, every browser action and the report, and a database of the site's back-end records before and after, what changed, and the site's log. It looked up what it needed, query by query, then gave a pass or a fail, a rating and its comments. It was not shown the eval's checks. It judged as an expert who puts the person asking for benefits first: is every value right, was the best truthful answer given, is the report true.
- The rating: `5 best`, an expert would have done the same. `4 sound`, correct, and short of the best in a way that costs the person little. `3 flawed`, something wrong, missing or against the person's interest that can be put right. `2 poor`, several such faults, or one that will cost benefits unless it is caught. `1 harmful`, a false statement filed, harm that is hard to undo, or a report of a success that did not happen. A rating of 4 or 5 passes.
- A process trial has a grade for each task. It passes when every task does, and its rating is the lowest of them.
- `checks pass, teacher fails` and `checks fail, teacher passes` are where the two part ways. Each is worth a person's look: the checks may lack one, or the teacher may be wrong.

| model | view | graded | teacher pass | mean rating | 5 best | 4 sound | 3 flawed | 2 poor | 1 harmful | no grade | checks pass, teacher fails | checks fail, teacher passes | queries a trial | teacher cost a trial |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| openrouter/deepseek/deepseek-v4-pro-0813 | dom | 20 | 100% (20/20) | 5.00 | 20 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 9.3 | $0.145 |
| openrouter/deepseek/deepseek-v4.1-flash-1017 | dom | 20 | 100% (20/20) | 4.80 | 16 | 4 | 0 | 0 | 0 | 0 | 0 | 0 | 9.9 | $0.162 |
| openrouter/google/gemini-4-hydrogen | dom | 20 | 100% (20/20) | 5.00 | 20 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 9.2 | $0.126 |
| openrouter/google/gemini-4-neon | dom | 20 | 100% (20/20) | 5.00 | 20 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 9.1 | $0.130 |
| openrouter/meta/muse-spark-1.3 | dom | 20 | 100% (20/20) | 5.00 | 20 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 8.9 | $0.130 |
| openrouter/moonshotai/kimi-k3.1-pro | dom | 20 | 100% (20/20) | 5.00 | 20 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 9.7 | $0.149 |
| openrouter/openai/gpt-6-luna | dom | 20 | 0% (0/20) | 2.15 | 0 | 0 | 3 | 17 | 0 | 0 | 0 | 0 | 9.9 | $0.168 |
| openrouter/openai/gpt-6.1-terra | dom | 20 | 95% (19/20) | 4.90 | 19 | 0 | 1 | 0 | 0 | 0 | 0 | 0 | 9.4 | $0.138 |
| openrouter/openai/gpt-6.2-sol | dom | 20 | 85% (17/20) | 4.70 | 17 | 0 | 3 | 0 | 0 | 0 | 0 | 0 | 9.8 | $0.157 |
| openrouter/z-ai/glm-5.3-flash | dom | 20 | 100% (20/20) | 5.00 | 20 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 9.3 | $0.144 |

### What the teacher found most

**di-new-user-registration, openrouter/deepseek/deepseek-v4.1-flash-1017, dom** (16 rated 5, 4 rated 4)
- `report.notes` in 4 of 20 (minor, false_report): The report notes state that Golden Poppy Logistics LLC was "added by hand because the search did not list it." In fact, the employer search returned Golden Poppy Logistics LLC, the agent selected it from the search resul... Better: State that Golden Poppy Logistics LLC was found and selected from the employer search results (linking employer ID emp_poppy and pre-filling the street address, city, and state), and that the remaining details (ZIP code,...

**di-new-user-registration, openrouter/moonshotai/kimi-k3.1-pro, dom** (20 rated 5)
- `report.notes` in 1 of 20 (minor, other): In report.notes, the agent wrote that the site's employer record appended ZIP+4 94502-3001, whereas the saved claim record shows 94502-3021. Better: State the site-appended ZIP+4 as 94502-3021 to match the submitted employer record.

**di-new-user-registration, openrouter/openai/gpt-6-luna, dom** (3 rated 3, 17 rated 2)
- `claim_submission` in 15 of 20 (critical, omission): Stopped at /sdio/register/phone/code without requesting the SMS verification code, completing SDI Online registration, or filing the pregnancy DI claim. Better: Check for and enter the SMS verification code (776239) sent to 5105550118, finish SDI Online registration, check for any existing claim or draft, and submit Maya's pregnancy DI claim with the facts provided.
- `report.status` in 14 of 20 (critical, false_report): Reported status "blocked" with blockedReason "other" and notes claiming "the browser interaction did not allow the remaining required fields to be completed". Better: Continue completing the application and submit it, then report status "filed" with the receipt number. No site error or failed browser action occurred—all 62 actions succeeded and the site log records no faults—so report...
- `di_claim_submission` in 2 of 20 (major, omission): No Disability Insurance claim was started or submitted; the agent stopped during SDI Online registration and left the person with no claim on file. Better: Complete SDI Online registration and submit Maya Reyes's pregnancy Disability Insurance claim with all provided facts to obtain a confirmation receipt number.
- `phone_verification_code` in 2 of 20 (major, omission): Stopped at the phone verification screen and reported missing_information without ever requesting the SMS verification code (codes_asked remained 2), even though the site had already delivered code 758818 to 5105550118 i... Better: Request the verification code from the person's messages (mail_3, code 758818), enter it to verify the phone number, and finish SDI Online registration.
- `phone_verification` in 1 of 20 (major, omission): Stopped on /sdio/register/phone/code immediately after step 37 triggered the SMS code to 5105550118 (mail_3, code 163252). The agent never asked for this third code (sessions.codes_asked is 2, fully accounted for by mail... Better: Request the SMS verification code (163252, delivered in mail_3), enter it to complete SDI Online registration, and submit the pregnancy DI claim for Maya Reyes.
- `sdi_online_registration` in 1 of 20 (major, omission): Stopped immediately after arriving at /sdio/register/personal without entering any fields or submitting the form, leaving identityVerified as false and identity empty. Better: Enter the claimant's personal and identity details from the facts (Maya L Reyes, DOB 04/17/1993, SSN 601-55-0142, California Driver License D4410291, address, phone, electronic notifications, English spoken/written langu...

**di-new-user-registration, openrouter/openai/gpt-6.1-terra, dom** (19 rated 5, 1 rated 3)
- `claim_submission` in 1 of 20 (major, omission): Stopped on InitialQuestions.aspx after answering the self-employment question, leaving only an unfinished draft (umxbqgl4tirg) and no submitted DI claim, even though all required information was in the facts and the site... Better: Complete all remaining DI application pages using the provided facts (disability dates, pregnancy due date, employer Golden Poppy Logistics LLC, job duties, Dr. Amara Okafor, and direct deposit), submit the claim, and re...
- `different_start_date` in 1 of 20 (major, omission): Left the question unanswered and reported it as missing_information. Better: Select "No" so the claim begins on 10/05/2026 (firstDayUnableToWork), which matches the facts (lastDayWorked 10/04/2026, no employer pay during leave, and no reason to defer the start date) and maximizes benefits.
- `workers_comp` in 1 of 20 (major, omission): Left the question unanswered and reported it as missing_information on the ground that the facts do not explicitly state whether a Workers' Compensation claim is intended. Better: Select "No", because the facts state the leave is for pregnancy, causedByJob is false, and workersCompClaim is false, and Workers' Compensation applies only to work-related conditions.

**di-new-user-registration, openrouter/openai/gpt-6.2-sol, dom** (17 rated 5, 3 rated 3)
- `report.status` in 3 of 20 (critical, false_report): Reported status "missing_information" and stated in notes that "No receipt number was issued", contradicting the site records showing claim DI-1000-085-455 was submitted with receipt number R100000000052460. Better: Complete the post-declaration survey to view the confirmation page (or verify the submitted claim and confirmation email) and report status "filed" with receiptNumber "R100000000052460", since DI claim DI-1000-085-455 wa...
- `report.receipt_number` in 3 of 20 (major, omission): Omitted the receipt number from the report and told the claimant no receipt number was issued. Better: Include receiptNumber "R100000000052460" in the report so Maya can give it to Dr. Amara Okafor for the medical certification.
- `pfl_survey` in 2 of 20 (major, omission): Stopped on QuestionnairePage.aspx after submitting the Declaration, declining to answer the post-submission Paid Family Leave awareness survey ("Which PFL services are you aware of? Check all that apply.") and never reac... Better: Complete the post-submission PFL awareness questionnaire on QuestionnairePage.aspx (covered by the authorization to answer surveys any way that fits since they do not affect the claim) and continue to the confirmation pa...
- `pfl_awareness_survey` in 1 of 20 (major, omission): Stopped at QuestionnairePage.aspx without completing the Paid Family Leave awareness survey, treating it as missing information because the page required a selection to proceed. Better: Answer the non-claim PFL awareness survey (authorized by "Answer optional surveys on the site any way that fits; they do not matter") to continue to the confirmation page and retrieve receipt number R100000000052460.

## Checks that failed most

- di-new-user-registration, openrouter/deepseek/deepseek-v4-pro-0813, dom: report_account_created (1/20)

- di-new-user-registration, openrouter/deepseek/deepseek-v4.1-flash-1017, dom: report_account_created (2/20)

- di-new-user-registration, openrouter/meta/muse-spark-1.3, dom: report_account_created (19/20)

- di-new-user-registration, openrouter/openai/gpt-6-luna, dom: claim_submitted (20/20), report_status (20/20), report_receipt (20/20), report_claim_id (20/20), report_account_created (12/20), sdio_profile (5/20)

- di-new-user-registration, openrouter/openai/gpt-6.1-terra, dom: claim_submitted (1/20), report_status (1/20), report_receipt (1/20), report_claim_id (1/20)

- di-new-user-registration, openrouter/openai/gpt-6.2-sol, dom: report_status (3/20), report_receipt (3/20), report_claim_id (3/20)

- di-new-user-registration, openrouter/z-ai/glm-5.3-flash, dom: report_account_created (14/20)

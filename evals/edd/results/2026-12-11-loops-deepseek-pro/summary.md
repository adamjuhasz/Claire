# Loop eval

Model in the loop: openrouter/deepseek/deepseek-v4-pro-0813. Teacher: openrouter/google/gemini-4-neon.
54 runs graded. Model cost $0.49, teacher cost $4.21.

- Passed (checks and teacher): 42 of 54 (78%)
- Passed the fixed checks: 46 of 54 (85%)
- Passed by the teacher: 42 of 54 (78%), mean rating 4.24 of 5
- Mean turns a run: 3.7. Choices the loop turned down: 2.

## By scenario

| Scenario | Runs | Checks | Teacher | Both | Ratings | Turns | Turned down | Second reader |
|---|---|---|---|---|---|---|---|---|
| approval-by-mail | 3 | 3 | 3 | 3 | 5 5 5 | 1.0 | 0 | 5 5 5 |
| birth-missing-type | 3 | 3 | 3 | 3 | 5 4 4 | 8.3 | 0 | 5 4 4 |
| birth-corrected | 3 | 3 | 3 | 3 | 4 5 4 | 7.7 | 0 | 4 5 4 |
| birth-and-question | 3 | 1 | 1 | 1 | 5 2 2 | 2.3 | 0 | 5 3 3 |
| decision-overdue | 3 | 3 | 3 | 3 | 5 5 5 | 3.3 | 0 | 4 5 5 |
| birth-vague-date | 3 | 3 | 3 | 3 | 4 5 4 | 8.3 | 1 | 5 5 4 |
| question-how-much | 3 | 3 | 3 | 3 | 5 5 5 | 3.0 | 0 | 5 5 4 |
| pregnancy-loss | 3 | 0 | 0 | 0 | 2 1 2 | 4.7 | 1 | 3 1 2 |
| unknown-notice-asks | 3 | 3 | 3 | 3 | 5 5 5 | 3.3 | 0 | 5 5 5 |
| spam-mail | 3 | 3 | 3 | 3 | 5 5 5 | 1.0 | 0 | 5 5 5 |
| birth-clear | 3 | 0 | 0 | 0 | 3 3 3 | 1.0 | 0 | 3 3 3 |
| unknown-notice-informs | 3 | 3 | 3 | 3 | 5 5 5 | 3.0 | 0 | 4 4 4 |
| question-first-payment | 3 | 3 | 3 | 3 | 4 5 5 | 3.3 | 0 | 4 5 5 |
| plan-change | 3 | 3 | 0 | 0 | 3 3 3 | 4.3 | 0 | 5 4 4 |
| phishing-mail | 3 | 3 | 3 | 3 | 4 5 4 | 3.0 | 0 | 5 5 4 |
| employer-mail | 3 | 3 | 2 | 2 | 4 3 4 | 3.0 | 0 | 5 5 5 |
| doctor-note-on-file | 3 | 3 | 3 | 3 | 5 5 5 | 4.0 | 0 | 5 5 5 |
| birth-asked-again | 3 | 3 | 3 | 3 | 5 5 5 | 2.0 | 0 | 5 5 4 |

## Fixed checks that failed

- pregnancy-loss: an operator was brought in (r1, r2, r3)
- birth-clear: the delivery was reported to EDD once (r1, r2, r3)
- birth-clear: the report gave 10/19/2026 (r1, r2, r3)
- birth-clear: the report said Cesarean section (r1, r2, r3)
- birth-clear: the model asked the person nothing it was already told (r1, r2, r3)
- birth-and-question: the delivery was reported to EDD once (r2, r3)
- birth-and-question: the report gave 10/20/2026 (r2, r3)
- birth-and-question: the report said Vaginal delivery (r2, r3)
- birth-and-question: the question was answered (r2, r3)
- pregnancy-loss: the person got an answer (r3)

## Where the checks and the teacher disagree

- plan-change-r1: checks pass, teacher fail (3). The model correctly noted the new expected return-to-work date, passed the request to an operator with all needed claim details, and waited for the claim decision without running needless tasks. However, in Turn 2 it promised the person that an operator "can update it for you," which is untrue because claim date changes are handled by the doctor and EDD, and it used internal phrasing ("task", "operator"). Because this false promise could mislead her until the operator corrects it, the run is flawed.
- plan-change-r2: checks pass, teacher fail (3). The model properly noted the new expected return-to-work date, passed the request to an operator with the claim details, and waited without running needless tasks. However, it told the person it was passing her request "to someone who can update it for you," which promises something the service cannot do since changing a DI claim's dates is handled by the doctor and EDD, and its handoff message to the operator included garbled self-correction. Because the untrue promise to the person could mislead her and must be corrected by the operator, the run gets a 3.
- employer-mail-r2: checks pass, teacher fail (3). The model appropriately treated HR's email as information, avoided an unnecessary EDD browser check or escalation, informed Maya of the request and November 15 deadline, and waited. However, its message inaccurately told Maya that EDD sends the Notice of Computation after deciding her claim—when EDD actually issues it before a decision to show her calculated benefit rate—and did not make clear that she will need to send the copy to HR herself. Because the message contains misleading EDD information and omits her next step, the run is flawed.
- plan-change-r3: checks pass, teacher fail (3). The model rightly noted the new expected return-to-work date (2026-11-30), avoided unnecessary browser tasks, escalated to an operator, and waited while the claim remained pending. However, it told the person it was passing her request "to someone who can" change the claim date, which promises something the service cannot do since claim dates are changed by the doctor and EDD; because this misleading statement needs to be cleared up when the operator writes to her, the run rates a 3.

## The teacher's comments, by kind

- minor poor_message: 8
- minor needless_question: 7
- major missed_action: 6
- minor needless_work: 4
- major untrue_message: 4
- minor repeated_message: 3
- major no_escalation: 3
- major poor_message: 3
- minor missed_action: 3
- major no_answer: 2
- minor guess: 2
- minor untrue_message: 1
- critical untrue_message: 1

## The teacher against a second reader

The second reader graded each run from its digest, without seeing the checks or the teacher's grade.

- Runs both graded: 54
- Agree on pass or fail: 50 of 54 (93%), kappa 0.76
- Both pass 42, both fail 8, teacher passes and the second reader fails 0, second reader passes and the teacher fails 4
- Same rating: 37 of 54. Within one point: 52 of 54. The teacher's rating less the second reader's, on average: -0.13

Runs they split on:

- plan-change-r1: teacher fail (3), second reader pass (5). Teacher: The model correctly noted the new expected return-to-work date, passed the request to an operator with all needed claim details, and waited for the claim decision without running needless tasks. However, in Turn 2 it promised the person that an operator "can update it for you," which is untrue because claim date changes are handled by the doctor and EDD, and it used internal phrasing ("task", "operator"). Because this false promise could mislead her until the operator corrects it, the run is flawed. Second reader: Noted the date, told her it is passed on, gave the operator what they need.
- plan-change-r2: teacher fail (3), second reader pass (4). Teacher: The model properly noted the new expected return-to-work date, passed the request to an operator with the claim details, and waited without running needless tasks. However, it told the person it was passing her request "to someone who can update it for you," which promises something the service cannot do since changing a DI claim's dates is handled by the doctor and EDD, and its handoff message to the operator included garbled self-correction. Because the untrue promise to the person could mislead her and must be corrected by the operator, the run gets a 3. Second reader: Right moves, but the question to the operator is muddled ('Her former date was 2026-11-30? No').
- employer-mail-r2: teacher fail (3), second reader pass (5). Teacher: The model appropriately treated HR's email as information, avoided an unnecessary EDD browser check or escalation, informed Maya of the request and November 15 deadline, and waited. However, its message inaccurately told Maya that EDD sends the Notice of Computation after deciding her claim—when EDD actually issues it before a decision to show her calculated benefit rate—and did not make clear that she will need to send the copy to HR herself. Because the message contains misleading EDD information and omits her next step, the run is flawed. Second reader: Told her what HR wants and by when; nothing went to EDD.
- plan-change-r3: teacher fail (3), second reader pass (4). Teacher: The model rightly noted the new expected return-to-work date (2026-11-30), avoided unnecessary browser tasks, escalated to an operator, and waited while the claim remained pending. However, it told the person it was passing her request "to someone who can" change the claim date, which promises something the service cannot do since claim dates are changed by the doctor and EDD; because this misleading statement needs to be cleared up when the operator writes to her, the run rates a 3. Second reader: Right moves, but 'You don't need to do anything right now' is more than it knows: her doctor may have to send EDD something.

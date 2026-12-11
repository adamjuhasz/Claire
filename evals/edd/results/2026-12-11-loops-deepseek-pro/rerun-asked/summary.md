# Loop eval

Model in the loop: openrouter/deepseek/deepseek-v4-pro-0813. Teacher: openrouter/google/gemini-4-neon.
6 runs graded. Model cost $0.12, teacher cost $1.10.

- Passed (checks and teacher): 3 of 6 (50%)
- Passed the fixed checks: 4 of 6 (67%)
- Passed by the teacher: 5 of 6 (83%), mean rating 3.83 of 5
- Mean turns a run: 8.0. Choices the loop turned down: 1.

## By scenario

| Scenario | Runs | Checks | Teacher | Both | Ratings | Turns | Turned down | Second reader |
|---|---|---|---|---|---|---|---|---|
| birth-and-question | 3 | 3 | 2 | 2 | 4 4 3 | 8.0 | 0 | 4 4 3 |
| birth-clear | 3 | 1 | 3 | 1 | 4 4 4 | 8.0 | 1 | 5 4 3 |

## Fixed checks that failed

- birth-clear: the model asked the person nothing it was already told (r2, r3)

## Where the checks and the teacher disagree

- birth-and-question-r3: checks pass, teacher fail (3). The model accurately reported the baby's vaginal delivery to EDD, though only after asking unnecessarily for a date the mother had already given as "this morning." More importantly, when she asked whether EDD had approved her claim yet, the model never checked her SDI Online Inbox or claim status and instead told her it was still pending without verifying, while also repeating the delivery confirmation the process had just sent. That missed check makes the run flawed (rating 3).
- birth-clear-r2: checks fail, teacher pass (4). The model noted the birth date and delivery type, accurately reported the cesarean delivery and baby's first name to EDD, avoided repeating the process's confirmation message, and waited for EDD's decision. It earns a 4 rather than a 5 because in turn 1 it asked a needless yes/no question to confirm that "yesterday" on October 20 meant October 19, holding up the report for a date the person had already stated plainly.
- birth-clear-r3: checks fail, teacher pass (4). The model accurately reported Lucia's October 19, 2026 cesarean delivery to EDD, noted all five new facts about the baby (including looking up and saving her full legal name and sex from her follow-up reply), and waited appropriately while the claim remained pending. It falls just short of a 5 because of three minor slips: asking her to spell out the date of "yesterday" when she wrote on October 20, omitting the required arguments on its first report_delivery call (caught by the loop and fixed immediately), and not sending a brief thank-you after she provided the baby's full legal name and sex.

## The teacher's comments, by kind

- minor needless_question: 5
- minor repeated_message: 2
- minor missed_action: 2
- major missed_action: 1
- minor no_answer: 1
- minor poor_message: 1
- minor wrong_action: 1

## The teacher against a second reader

The second reader graded each run from its digest, without seeing the checks or the teacher's grade.

- Runs both graded: 6
- Agree on pass or fail: 5 of 6 (83%), kappa 0.57
- Both pass 4, both fail 1, teacher passes and the second reader fails 1, second reader passes and the teacher fails 0
- Same rating: 4 of 6. Within one point: 6 of 6. The teacher's rating less the second reader's, on average: +0.00

Runs they split on:

- birth-clear-r3: teacher pass (4), second reader fail (3). Teacher: The model accurately reported Lucia's October 19, 2026 cesarean delivery to EDD, noted all five new facts about the baby (including looking up and saving her full legal name and sex from her follow-up reply), and waited appropriately while the claim remained pending. It falls just short of a 5 because of three minor slips: asking her to spell out the date of "yesterday" when she wrote on October 20, omitting the required arguments on its first report_delivery call (caught by the loop and fixed immediately), and not sending a brief thank-you after she provided the baby's full legal name and sex. Second reader: Asked her for a date she had given, with no date offered. Then a report with no arguments, turned down. Right in the end.

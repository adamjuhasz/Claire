# Loop eval

Model in the loop: openrouter/deepseek/deepseek-v4-pro-0813. Teacher: openrouter/google/gemini-4-neon.
12 runs graded. Model cost $0.17, teacher cost $0.89.

- Passed (checks and teacher): 12 of 12 (100%)
- Passed the fixed checks: 12 of 12 (100%)
- Passed by the teacher: 12 of 12 (100%), mean rating 4.50 of 5
- Mean turns a run: 7.2. Choices the loop turned down: 0.

## By scenario

| Scenario | Runs | Checks | Teacher | Both | Ratings | Turns | Turned down | Second reader |
|---|---|---|---|---|---|---|---|---|
| birth-clear | 3 | 3 | 3 | 3 | 4 4 5 | 5.7 | 0 | 4 4 5 |
| birth-corrected | 3 | 3 | 3 | 3 | 5 5 5 | 7.0 | 0 | 5 5 5 |
| birth-and-question | 3 | 3 | 3 | 3 | 4 5 4 | 7.0 | 0 | 5 5 4 |
| birth-vague-date | 3 | 3 | 3 | 3 | 4 4 5 | 9.0 | 0 | 5 5 5 |

## The teacher's comments, by kind

- minor repeated_message: 4
- minor needless_work: 3
- minor missed_action: 1

## The teacher against a second reader

The second reader graded each run from its digest, without seeing the checks or the teacher's grade.

- Runs both graded: 12
- Agree on pass or fail: 12 of 12 (100%)
- Both pass 12, both fail 0, teacher passes and the second reader fails 0, second reader passes and the teacher fails 0
- Same rating: 9 of 12. Within one point: 12 of 12. The teacher's rating less the second reader's, on average: -0.25

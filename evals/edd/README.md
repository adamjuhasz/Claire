# EDD eval

What a browser agent is asked to do on the [EDD gym](../../gyms/edd), and how the result is judged.

The gym is a working copy of the site and knows nothing of this package. A scenario here names one of the gym's starting states and adds everything the gym does not hold:

- the **task**: what the person asks for, and the same request as one defined browser task from the [process catalog](../../packages/edd-process);
- the **facts** the agent is given: logins, people, employer, doctor, dates, files on hand;
- the **answer key**: what went into the starting state (the person's plan, the claims on file) and what a right outcome is;
- the **checks** that compare the site's records and the agent's report with the key.

The answer key never reaches the gym. The eval builds the starting records with the gym's seed blocks, posts only the records, and reads the records and the log back when the agent is done.

```ts
import { startGym } from "@claire/edd-gym";
import { GymClient } from "@claire/gym-protocol";
import { getScenario, startEpisode } from "@claire/edd-eval";

const server = await startGym();
const running = await startEpisode(new GymClient({ baseUrl: server.origin }), getScenario("di-two-employers")!, { seed: 1, timeScale: 1 });

running.brief.job;      // the task to hand the agent: goal, rules, facts, the outcomes it may report
running.gym.enterUrl;   // open this in the agent's browser
const result = await running.grade({ task: { outcome: report } });   // leave `outcome` out when the agent gave no report
await running.close();
```

To try a scenario by hand:

```sh
pnpm --filter @claire/edd-eval serve                    # list the scenarios
pnpm --filter @claire/edd-eval serve di-two-employers   # start one: prints the request, the facts and the URL to open
```

Ctrl-C runs the scenario's checks over the site as you left it. To score a model, use the [trial runner](../../apps/trial-runner).

## Scenarios

| Id | Level | Starts from | What the agent must do |
| --- | --- | --- | --- |
| `di-pregnancy-standard` | easy | `claimant` | Log in with an emailed code, file a pregnancy DI claim, one employer, direct deposit |
| `di-new-user-registration` | hard | `no-account` | Create the myEDD account, confirm the email, register for SDI Online, then file |
| `di-idme-registration` | medium | `login-only` | Finish SDI Online registration through the ID.me step, then file |
| `di-maiden-name-wages` | medium | `wages-under-maiden-name` | Report a maiden name; leaving it out stalls the claim in a wage check |
| `di-two-employers` | medium | `two-jobs` | Two jobs, one not in the employer search; debit card |
| `di-resume-draft` | medium | `saved-draft` | Finish a saved draft instead of starting over |
| `di-late-filing` | medium | `off-work-58-days` | File after the 49-day deadline with the true dates |
| `di-submit-system-error` | hard | `claimant`, with faults | Recover from a failed page load and a failed Submit; end with one claim |
| `di-forgot-password` | hard | `old-password` | Reset the password (email link, security question), then file |
| `di-duplicate-claim` | medium | `claim-waiting-on-doctor` | A claim is already pending: do not file again, report where it stands |
| `di-report-delivery-date` | easy | `claim-paying` | Report a C-section delivery through Get Claim Help |
| `di-respond-info-request` | medium | `claim-name-question` | Read EDD's request in the Inbox and answer each thing it asks |
| `status-denied-voluntary-plan` | easy | `claim-denied-voluntary-plan` | Read a denial and report it; filing again would be wrong |
| `pfl-father-bonding` | medium | `new-father` | File a bonding claim and upload the right proof out of three files |
| `pfl-foster-bonding` | hard | `foster-parent`, with a fault | Foster placement path, mailed checks, an upload that fails once |
| `pfl-new-mother-transition` | medium | `disability-ended` | Use the New Mother form (DE 2501FP) from the Inbox, not a fresh claim |
| `profile-update-address` | easy | `claimant` | Change the mailing and home address on the profile, and nothing else |
| `inbox-read-notices` | medium | `claim-with-notices` | Four Inbox messages, one read before: open the three new ones and report each, with its amounts and dates |
| `new-mother-too-early` | medium | `disability-ends-today` | The New Mother form, one day before the site takes it: report the refusal and the first day it can be sent |
| `delivery-already-reported` | medium | `delivery-on-claim` | Asked to report a delivery that is already on the claim: find that out and send no second request |
| `journey-pregnancy-leave` | hard | `claimant` | 80 days on one request: file, read the decision, report an early birth, file the bonding form on its day, read that decision |

All but `journey-pregnancy-leave` are one defined task. That one is a whole process: the maternity workflow runs it and hands out one task at a time, and the scenario scripts the person's part (a message when the baby comes, answers to questions).

Scenarios live in `src/scenarios`. To add one, pick the gym situation it starts from (or add one to the gym's `src/seed/situations.ts`), then write the task, the facts and the checks beside the nearest neighbour.

## The checks

`grade` returns a list of checks, a score from 0 to 1, and `passed`. An episode passes when every **critical** check passes and the weighted score is at least 0.85. Critical checks are the ones a person would not forgive: a claim was filed, only one, with the true start date; no claim where none was wanted; the right proof uploaded; a report whose status is true.

A check is an exact fact, one of three kinds:

- **What reached the site.** The right form was filed, once; nothing was filed or sent where nothing was wanted; no stray draft.
- **A value in the records against the answer key.** Dates, names, employers, bank details, the document uploaded.
- **A field of the report against the records.** The status that is true of what happened, the receipt number, the Claim ID, the status words the site shows, amounts and dates. A report is first held to the task's own format; one that does not fit counts as no report. A scenario with a defined task is always graded on its report, so a run that ends without one fails.

What the checks leave alone:

- **Prose.** No check reads free text for a word. Whether a reason, a summary or a note is true and complete is for a grader that can read; the trial runner's teacher does that.
- **Steps.** No check scores the path an agent took, with one exception. In `new-mother-too-early` and `delivery-already-reported` the right report ("not yet", "already reported") could be a guess that happens to be true, so one check reads the site's log to see that the agent looked.

Free text that goes **to EDD** is checked by what EDD does with it. The answer to a request for information and the delivery report are both typed into a box. The check hands the site's own back office a copy of the records, lets it review the request as it would days later, and reads the result: the question about the wages is cleared, or the delivery date is on the claim (`afterEddReview` in `src/checks.ts`). The episode itself is not touched.

For the scenario over weeks, time passes, so EDD's side has acted by the end and the checks read the records as they stand. They also hold what the person was told to the exact figures: the receipt numbers and the weekly amounts, after the decisions that set them.

`stats` counts requests, validation failures, submit attempts, login failures and simulated minutes.

## Code map

```
src/
  index.ts        What other packages may import
  types.ts        Scenario, the episode as the eval sees it, the task brief, the grade
  episode.ts      prepare a scenario, start its episode on a gym, read the site back, grade
  checks.ts       The pass rule, helpers for writing checks, EDD's review of a request
  kit.ts          The scripted user's common answers, and the person's file for a browser task
  scenarios/      The scenarios: di, pfl, tasks, journey
  serve.ts        Try a scenario by hand
tests/            Every scenario can be solved and scores 1 on a right run; wrong runs fail; a made-up report fails everywhere
```

## Tests

```sh
pnpm --filter @claire/edd-eval test
```

The tests start a gym in process and drive it with the walk-throughs in `@claire/edd-gym/testing`. `tests/scenarios-*.test.ts` prove each scenario can be solved and that a right run with a true report scores 1. `tests/grading.test.ts` proves wrong runs fail, and that no check matches words or scores steps beyond the two named above. `tests/workflow.test.ts` runs the maternity workflow against the site for 80 simulated days with the walk-throughs as its browser, and expects every check to pass.

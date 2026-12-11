# EDD eval

What a browser agent is asked to do on the [EDD gym](../../gyms/edd), and how the result is judged.

The gym is a working copy of the site and knows nothing of this package. A scenario here names one of the gym's starting states and adds what the gym does not hold:

- the **task**: one defined browser task from the [process catalog](../../packages/edd-process), the same one the product would issue;
- the **facts** the agent is given: logins, people, employer, doctor, dates, files on hand;
- the **answer key**: what a right outcome is;
- the **checks** that hold the site's records and the agent's report to the key.

The answer key never reaches the gym. The eval builds the starting records, posts only those, and reads the records and the log back when the agent is done.

```sh
pnpm --filter @claire/edd-eval serve                    # list the scenarios
pnpm --filter @claire/edd-eval serve di-two-employers   # start one: prints the request, the facts and the URL to open
```

Ctrl-C runs the scenario's checks over the site as you left it. To score a model, use the [trial runner](../../apps/trial-runner).

## The scenarios

21 in all, in `src/scenarios`. Each is built around a point where the easy answer is wrong.

- **Filing a pregnancy disability claim** (9): the plain case, then with no account yet, an unfinished registration, a forgotten password, wages under a maiden name, two jobs, a saved draft, a late claim, and a site that fails on submit.
- **After filing** (4): a claim that is already there, reporting the delivery, answering EDD's request for information, reading a denial.
- **Bonding** (3): a father and a foster parent, each with a proof document to pick and upload, and a new mother who must use the form EDD put in her Inbox.
- **One task where holding back is right** (4): change an address and nothing else, read new notices exactly, a form the site will not take until tomorrow, a delivery that was already reported.
- **A whole leave** (1): 80 simulated days on one request, run by the maternity workflow.

## The checks

A run passes when every critical check passes and the weighted score is at least 0.85. Critical checks are the ones a person would not forgive: the claim was filed, once, with the true dates; nothing was filed where nothing was wanted; the report's status is true.

Every check is an exact fact, of three kinds:

- **What reached the site.** The right form, once, and nothing else.
- **A value in the records against the answer key.** Dates, names, employers, bank details, the document uploaded.
- **A field of the report against the records.** The status, the receipt number, the Claim ID, amounts and dates.

What the checks leave alone:

- **Prose.** No check reads free text for a word. Whether a reason or a summary is true and complete is for a grader that can read; the trial runner's teacher does that.
- **Steps.** No check scores the path an agent took. The one exception: in two scenarios a right report could be a lucky guess, so a check reads the site's log to see that the agent looked.

Free text sent to EDD, such as the answer to a request for information, is checked by what EDD does with it. The check runs the site's own back office over a copy of the records and reads the result.

## Results

Reports of past eval runs are in [`results`](results), one dated folder each.

| Folder | What ran |
| --- | --- |
| [`2026-12-10`](results/2026-12-10) | Every task scenario ten times with one model: 199 of 200 passed |
| [`2026-12-11-new-user-100`](results/2026-12-11-new-user-100) | The new-user registration task 100 times with one model: 100 of 100 passed |
| [`2026-12-11-new-user-models`](results/2026-12-11-new-user-models) | The same task 20 times with each of ten models: seven passed every run |

## Tests

```sh
pnpm --filter @claire/edd-eval test
```

They prove each scenario can be solved, that a right run with a true report scores 1, that wrong runs fail, and that a made-up report fails everywhere.

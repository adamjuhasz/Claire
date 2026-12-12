# The whole leave through our website, 12 December 2026

Two runs of `site-pregnancy-leave`: a pregnancy leave over 80 simulated days, from the sign-in page of our own website to an approved bonding claim on EDD's. Nothing was handed to the engine. A scripted person in a browser signed in, answered the survey, uploaded photos of her papers and asked us to file. What the engine knew, a page had taken. What she was told, she read off her case page.

The two runs differ in one thing: whether EDD's mail to her reaches the site.

| | |
| --- | --- |
| EDD's site | the [EDD gym](../../../../gyms/edd), in-process |
| Our site | [`@claire/web`](../../../../apps/web), in-process: pages, knowledge store with sealing, workflow engine |
| The person | a script in Chromium (`apps/trial-runner/src/site-person.ts`), the scenario's Maya |
| Browser agent, loop step and triage | `openrouter/anthropic/claude-sonnet-5.5`, `dom` page view |
| Paper reader | `openrouter/google/gemini-3.8-flash` |
| Teacher | none |
| Seed | 1 |
| Code | commit `05ceff5`, with the fix to the harness's video check that came in with this folder |
| Command | `pnpm trial --scenario site-pregnancy-leave --model openrouter/anthropic/claude-sonnet-5.5 --teacher off` in `apps/trial-runner`, the second run with `--mail forwarded` |

Each folder holds `result.json` (the trial's result), `grade.json` (the fixed checks) and `site-run.json` (what the person saw: sign-ins, the survey, each look at her case page, what the page asked her).

## Result

Both passed.

| | [`person-types-codes`](person-types-codes) | [`mail-forwarded`](mail-forwarded) |
| --- | --- | --- |
| EDD's mail | not delivered to the site, as on the site today | handed to the site as it arrives |
| Fixed checks | 65 of 69, score 0.94 | 69 of 69, score 1.00 |
| The website (`0 site`) | 15 of 15 | 15 of 15 |
| File the disability claim | 30 of 30 | 30 of 30 |
| EDD's decision | 1 of 1 | 1 of 1 |
| The birth | 6 of 6 | 6 of 6 |
| Bonding | 12 of 13 | 13 of 13 |
| Close | 1 of 4 | 4 of 4 |
| Browser sessions | 8 | 9 |
| EDD sign-in codes she typed on her case page | 8 | 0 |
| Times she signed in to our site | 5 | 5 |
| Cost and time | $3.67, 9 minutes | $11.35, 20 minutes |

On the website's side, both runs agree:

- **The survey took everything.** 21 questions and 4 requests for a paper. The reader got her name, birthday, license number and address off the photo of her license, and the doctor, the due date and the first day off work off the doctor's note, so seven questions were never asked. Every value EDD's form needed arrived right: 30 of 30 checks on the filed claim.
- **No secret was shown in full.** Her SSN, license number, bank numbers, myEDD password and security answer were looked for on every page she saw after typing them.
- **The case page told the truth.** Its share of the way only went up, the steps it marked done at the end are the ones EDD's records bear out, and each browser session was listed for her with a video.
- **She reported the birth on the page's own form**, and the delivery reached EDD the same day.
- **Her sign-in ran out four times.** A sign-in lasts 14 days and the leave lasts 80. Each time, she got a new code by mail and went on.

## What the two runs show

**Without her mail, the site is late.** In the first run nothing wakes the engine when EDD writes. It looks at EDD's site on days of its own, three weeks apart once the claim is approved. EDD closed the disability claim on 20 December and put the bonding form in her Inbox. The engine found that on 30 December and filed the same day, ten days late. The claim still asked for bonding to begin on 21 December, so no day of pay was given up, but the 80 days ended before EDD decided. Those are the four checks that failed: filed late (`bonding_filed_soon`), not approved by the end (`bonding_approved`), and two that need the decision (`no_gap`, `told_bonding_amount`). With her mail forwarded, EDD's email woke the engine on the 20th, the form went in on the 21st and was approved on the 26th.

**Without her mail, she is asked for a code every time.** Each browser session signs in to myEDD, and myEDD emails a code. In the first run she typed eight of them on her case page, each within the few minutes it is good for. A real person will not be at the page at four in the afternoon three weeks running. With mail forwarded she typed none.

Both point the same way: wiring her mail into the site (`Service.mail` is the door) is the next thing the product needs. Short of that, the engine could set its own wake-up for the day disability pay is due to end, which it knows from the Notice of Computation.

**One session went round in circles.** In the second run, the last read of her Inbox took 263 turns and $8.13 of the run's $11.35. Seven messages were listed. The agent opened the four newest again and again before it reported, correctly, that bonding was approved. The same task with six messages took 8 to 15 turns. This is the browser agent on EDD's site, not the website, and a process trial would meet it too. It is worth a look on its own: the session keeps only its three newest page views.

Two runs with one seed show that the parts work together, front to back. They do not show how often.

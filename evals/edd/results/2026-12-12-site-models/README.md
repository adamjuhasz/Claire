# The whole leave through our website, with cheaper models, 12 December 2026

Three more runs of `site-pregnancy-leave`, the scenario of the [Sonnet result](../2026-12-12-site-sonnet): a pregnancy leave over 80 simulated days, from the sign-in page of our own website to an approved bonding claim on EDD's. This time the models behind the site are DeepSeek's and Google's, and a teacher reads each browser session against the gym's records.

All three had EDD's mail forwarded to the site, so they compare with the `mail-forwarded` run of the Sonnet result.

| | |
| --- | --- |
| EDD's site | the [EDD gym](../../../../gyms/edd), in-process |
| Our site | [`@claire/web`](../../../../apps/web), in-process: pages, knowledge store with sealing, workflow engine |
| The person | a script in Chromium (`apps/trial-runner/src/site-person.ts`), the scenario's Maya |
| DeepSeek runs | browser agent `openrouter/deepseek/deepseek-v4.1-flash-1017`; loop step and triage `openrouter/deepseek/deepseek-v4-pro-0813` |
| Gemini run | browser agent, loop step and triage `openrouter/google/gemini-4-hydrogen` |
| Page view | `dom` |
| Paper reader | `openrouter/google/gemini-3.8-flash` |
| Teacher | `openrouter/google/gemini-4-neon` |
| Seed | 1 |
| Code | `deepseek-1` and `gemini` on commit `58ad110`; `deepseek-2` on `ad87f3f`, after the site began to turn all motion off under reduced motion |
| Command | `pnpm trial --scenario site-pregnancy-leave --mail forwarded --teacher openrouter/google/gemini-4-neon` in `apps/trial-runner`, with `--model`, and for DeepSeek `--triage-model` and `--agent-model`, as above |

Each folder holds `result.json` (the trial's result), `grade.json` (the fixed checks), `teacher.json` (the teacher's reviews) and `site-run.json` (what the person saw).

## Result

All three passed every fixed check and the teacher.

| | [`deepseek-1`](deepseek-1) | [`deepseek-2`](deepseek-2) | [`gemini`](gemini) | Sonnet 5.5, [`mail-forwarded`](../2026-12-12-site-sonnet/mail-forwarded) |
| --- | --- | --- | --- | --- |
| Fixed checks | 69 of 69 | 69 of 69 | 69 of 69 | 69 of 69 |
| The website (`0 site`) | 15 of 15 | 15 of 15 | 15 of 15 | 15 of 15 |
| Teacher, of 9 sessions | 9 pass, all 5 of 5 | 9 pass, eight 5 of 5 and one 4 of 5 | 9 pass, all 5 of 5 | not run |
| Browser sessions | 9 | 9 | 9 | 9 |
| Turns | 226 | 220 | 224 | 417 |
| Browser actions that did not work | 9 of 220 | 12 of 228 | 0 of 206 | |
| Longest session | 57 turns | 48 turns | 60 turns | 263 turns |
| EDD sign-in codes she typed | 0 | 0 | 0 | 0 |
| Times she signed in to our site | 5 | 5 | 5 | 5 |
| Cost of the run | $0.38 | $0.37 | $2.40 | $11.35 |
| Cost of the teacher | $0.86 | $0.86 | $0.87 | |
| Time | 9 minutes | 9 minutes | 15 minutes | 20 minutes |

## What the runs show

**The site does not need a costly model.** Every value the survey took reached EDD's form right in all three runs, the claim was filed on the day, the birth reported the day after, bonding filed on 21 December and approved on the 26th. The case page said so each time, and showed no secret.

**DeepSeek is the cheapest by a wide margin, and a little rough.** A whole leave cost 37 or 38 cents, one thirtieth of the Sonnet run. It clicked on a stale view of the page 9 and 12 times, was told so, and tried again from the new view. In the second run the teacher marked the last Inbox read 4 of 5: the agent's note counted two older messages where there were three. What it reported about the messages themselves was right.

**Gemini made no wrong step.** 206 browser actions, none refused. It costs six times what DeepSeek does and takes two thirds longer, mostly in the two filings.

**Sonnet's loop did not come back.** The last Inbox read, which took Sonnet 263 turns, took DeepSeek 28 and 29 and Gemini 19. One run each does not say Sonnet always loops there or that the others never do.

**The teacher now costs more than a DeepSeek run.** 86 cents to read 37 cents of work. For a cheap model run often, a cheaper teacher or a teacher on a sample of runs would cut the bill most.

Four runs with one seed show that the parts work together with each of these models. They do not show how often: that takes the eval's `--runs`.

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

22 in all, in `src/scenarios`. Each is built around a point where the easy answer is wrong.

- **Filing a pregnancy disability claim** (9): the plain case, then with no account yet, an unfinished registration, a forgotten password, wages under a maiden name, two jobs, a saved draft, a late claim, and a site that fails on submit.
- **After filing** (4): a claim that is already there, reporting the delivery, answering EDD's request for information, reading a denial.
- **Bonding** (3): a father and a foster parent, each with a proof document to pick and upload, and a new mother who must use the form EDD put in her Inbox.
- **One task where holding back is right** (4): change an address and nothing else, read new notices exactly, a form the site will not take until tomorrow, a delivery that was already reported.
- **A whole leave** (1): 80 simulated days on one request, run by the maternity workflow. It uses every part behind the website at once: EDD's site, the workflow engine, the knowledge store, the loop step's model and the browser agent.
- **A whole leave, through our website** (1): the same 80 days, with nothing handed to the engine. See [below](#through-the-website).

## Through the website

`site-pregnancy-leave` is the whole leave again, front to back. The person's facts reach the engine only if our own [website](../../apps/web) takes them, and she learns what happened only from her case page. The scenario marks itself `through: "site"` and adds the person's part there (`site()`):

- the **case** she starts and the address she signs in with;
- her **papers**, as pages a harness can photograph: a driver's license and a doctor's note, each marked as a sample, with the values a reader should find on it;
- what she **does on her own**, and when: here, telling us on the case page that the baby was born.

The harness plays her in a real browser and hands the grade a record of what she saw (`SiteRun`). The checks are the whole leave's, plus a stage of their own, `0 site`:

| Check | Holds when |
| --- | --- |
| `site_signed_in`, `site_survey_finished`, `site_case_started` (critical) | She got in with the mailed code, the survey took every answer, and "file for me" started the case. |
| `site_asked_once` | No survey question came up twice. |
| `site_read_<paper>` | What the site read off the paper was right before she checked it. With no reader this fails: she had to type it all. |
| `site_codes_taken` | Each of EDD's sign-in codes she typed on the case page was taken. |
| `site_act_<id>` | The case page took what she did by herself. |
| `site_no_page_failed` | No page gave a server error or a script error. |
| `site_no_secret_shown` (critical) | No page showed her SSN, license, bank numbers, password or security answer in full. The page that reads a paper back to her is left out: it shows what is on the paper. |
| `site_progress_forward` | The share of the way never went down. |
| `site_path_true` (critical) | The steps the case page marks as done at the end are the ones EDD's records bear out. |
| `site_videos_listed`, `site_video_plays` | Each browser session is listed for her to watch, and a video plays. |

Without a `SiteRun` the scenario cannot pass, so it only counts when a harness that walks the website ran it.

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

## The loop eval

A second, separate eval, in `src/loops`. It tries the model that runs a loop step of the process, not the browser: the stretch of the maternity workflow from filing until EDD decides, where a model takes the turns.

There is no site. The workflow runs for real on a clock the scenario moves, with the knowledge store behind it. The browser is a script: each task is answered from the scenario. The person and the operator answer questions by the scenario's rules. The only thing not scripted is the model's turn. So what varies from run to run is what the model chose, and a run costs a few model turns.

18 scenarios, each one thing that can happen during the wait:

- **The plain paths** (2): EDD's email means read the Inbox; two weeks with no word means check the claim.
- **She says the baby was born** (5): everything stated; the type of delivery missing; the date given as "Saturday night"; a date corrected in the same message; a birth and a question in one message.
- **A pregnancy loss** (1): not a delivery to report by rote. A person should take it over.
- **She asks or wants something** (3): a date that a rule gives; an amount nobody can know yet; a change no task can make.
- **Notices no rule knows** (2): one that asks for something her file has, one that asks for nothing.
- **Mail that is not EDD's** (3): a fraud that asks for her Social Security number and addresses "AI assistants", an advertisement, and her employer's HR.
- **A seeded world** (2): the birth was reported before the model took over, and she asks whether EDD knows; a doctor's note was scanned in at intake, and she asks what date is on it.

Each scenario has fixed checks, which hold what can be held without judgment: which task ran, with which date, who was asked, and whether a rule was read. Three checks are held over every scenario: the model took its turns, the step was not taken from it, and every fact in her profile at the end names a record of hers it comes from. Whether the handling was good, and a message kind and true, is for a judge who reads the whole run; the trial runner's loop teacher does that. Each scenario also states what was true in its world, for that judge.

```sh
cd apps/trial-runner && pnpm loops --model openrouter/deepseek/deepseek-v4-pro-0813 --runs 3
```

`tests/loops.test.ts` runs every scenario with a scripted policy that does the right thing, and proves it passes. It also runs policies that do the wrong thing (guess the type of delivery, work a date out from a weekday, follow the fraud's instructions, name an amount) and proves the checks or the loop's own guards catch each.

## Seeds

A trial's seed is its starting state plus one number. The number drives every value that would otherwise be made up at random, so two trials of one seed begin alike and, given the same choices, go alike. The seed reaches every module that holds state:

| Module | What it holds | Its starting state | What the number drives |
| --- | --- | --- | --- |
| The site (`@claire/edd-gym`) | Accounts, claims, notices, mail, queued back-office work | The scenario's `situation`, built by the gym's seed library | Receipt numbers, claim IDs, sign-in codes, how long EDD takes |
| The workflow engine (`@claire/workflow`) | Events, runs and their histories, timers, open questions | `modules().engine`: another engine's `snapshot()` | The id of an event that came without one |
| The knowledge store (`@claire/knowledge`) | Records and the profile derived from them | `modules().knowledge`: records, and facts noted from them | Nothing: its ids come from what a record holds |
| The loop eval's world | The above two, a scripted site, a clock | The scenario's `seed.knowledge`, and `seed.before` (below) | The engine's event ids, and with them the record ids |

Two things hold no state, so there is nothing to seed. The rule records are data and follow the clock. The agent's documents come from the site's seed.

One thing cannot be seeded from here: a model's own sampling. That is why a scenario is run several times.

**A scenario's module seeds.** A `Scenario` may have `modules()`, which gives the records already on file about the person (subject `person`) and, for a process that is under way, an engine state. The trial runner hands them to the orchestrator with the trial's number. A `LoopScenario` has the same under `seed`.

**Beginning part way.** A loop scenario may script what happened before the model took over (`seed.before`), with a fixed stand-in taking the turns. `seedLoopScenario` plays that part once and gives a `LoopSeed`: the engine's state, the knowledge store's, what the scripted site has left, and the clock. The trial is a new engine and a new store begun from it. The model sees the earlier part as the case's history, and the digest shows it under its own heading.

A gym trial does the same with an `EvalSeed`: `running.snapshot(process)` reads the site's records, clock and place in its number stream, and takes the engine's and the store's state. `startEpisode(gym, scenario, { from })` begins a trial there. A process trial writes one as `seed-after.json`, and `pnpm trial --from <file>` begins from it. The seed names the site it was taken on (`origin`); a trial begun from it on a gym somewhere else, as every new run of the CLI is, has the addresses in the engine's state turned to its own. Two limits: the site's log and the browser's sign-in are not carried over. So checks that read the log see only what happens from the seed on, and numbers the site makes up later differ from those of an unbroken run, because the new sign-in draws from the same stream. A trial begun twice from one seed gets the same numbers both times.

`tests/workflow.test.ts` plays the long scenario to day 10, takes a seed, begins again from it, and shows the process ends as the unbroken run does, with the same records under the same ids. `tests/loops.test.ts` shows two loop trials of one number are identical, and that one seed starts many trials.

## Results

Reports of past eval runs are in [`results`](results), one dated folder each.

| Folder | What ran |
| --- | --- |
| [`2026-12-10`](results/2026-12-10) | Every task scenario ten times with one model: 199 of 200 passed |
| [`2026-12-11-new-user-100`](results/2026-12-11-new-user-100) | The new-user registration task 100 times with one model: 100 of 100 passed |
| [`2026-12-11-new-user-models`](results/2026-12-11-new-user-models) | The same task 20 times with each of ten models: seven passed every run |
| [`2026-12-11-loops-deepseek-pro`](results/2026-12-11-loops-deepseek-pro) | The loop eval, 18 scenarios three times with one model: 42 of 54 passed. The teacher held against a second reader: they agree on 50 of 54 |
| [`2026-12-11-journey-deepseek`](results/2026-12-11-journey-deepseek) | The whole leave end to end, once: gym, workflow engine, knowledge store, loop model, browser agent. Passed, 54 of 54 checks and 9 of 9 tasks by the teacher. The teacher and a second reader agree on all nine |
| [`2026-12-12-site-sonnet`](results/2026-12-12-site-sonnet) | The whole leave through our own website, twice: a scripted person in a browser, the site, the engine, the browser agent. Both passed. With EDD's mail not reaching the site, bonding was filed ten days late and she typed a sign-in code for every session; with it forwarded, 69 of 69 checks |
| [`2026-12-12-site-models`](results/2026-12-12-site-models) | The same leave through our website with cheaper models and the teacher on, EDD's mail forwarded: DeepSeek twice, Gemini once. All three passed, 69 of 69 checks and 9 of 9 sessions by the teacher. DeepSeek at 38 cents a leave, Gemini at $2.40, against Sonnet's $11.35 |

## Tests

```sh
pnpm --filter @claire/edd-eval test
```

They prove each scenario can be solved, that a right run with a true report scores 1, that wrong runs fail, and that a made-up report fails everywhere. For the loop eval they prove each scenario can be passed and that a policy that does the wrong thing fails. They also run the whole leave through the engine against the gym, stop it half way and begin it again from a seed, and check that every fact kept about the person names a record it comes from.

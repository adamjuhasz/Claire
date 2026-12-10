# EDD gym

A local simulation of California EDD's **myEDD** login and **SDI Online**, for testing browser agents that file Disability Insurance (pregnancy) and Paid Family Leave (bonding) claims.

It is a test double. All people and data are made up, every page carries a simulation banner, and the server listens on `127.0.0.1` by default. Do not host it publicly and do not enter real personal information.

## Run it

```sh
pnpm gym                                   # from the repo root, port 4010
PORT=4020 EDD_GYM_SCENARIO=pfl-father-bonding pnpm gym
```

| URL | What it is |
| --- | --- |
| `/myedd/s/login` | myEDD: login, account creation, verification codes, password reset |
| `/DIAE/Pages/ExternalUser/ClaimantHome.aspx` | SDI Online Home, at its live address. Apply for Benefits (`ClaimantFormsAvailableToSubmit.aspx`), the Inbox (`ExternalUserActionRequired.aspx`, `ExternalUserActionRequiredItem.aspx`), Saved Drafts (`ClaimantDraftForms.aspx`), Claim Summary (`ClaimantClaimSummary.aspx`), Payment Activity (`ClaimantPaymentHistory.aspx`) and the Get Claim Help pages sit beside it |
| `/DIAE/Pages/ExternalUser/UpdateClaimantPersonalProfileInformation.aspx`, `/DIAE/Pages/ExternalUser/ClaimantClaimHistory.aspx` | SDI Online Profile and History, at their live addresses. The profile's edit pages (`UpdateClaimantMailingAddress.aspx`, `UpdateClaimantHomeAddress.aspx`, `UpdateClaimantPhoneNumber.aspx`, `UpdateClaimantCommunicationMethod.aspx`, `UpdateClaimantLanguage.aspx`, `UpdateClaimantPaymentOption.aspx`), Form History (`ClaimantFormHistory.aspx`), View Application, Utilities and Help sit beside them. The old addresses `/sdio/profile` and `/sdio/history` pass through |
| `/DIAE/Pages/Public/ExternalUser/NewAccountRegOptions.aspx` | SDI Online registration, where a login with no SDI Online profile lands: Create Your SDI Online Profile (copied from a saved live page), then Terms and Conditions, Personal Information, Contact Information and Profile Complete under the same folder. The identity steps between them are myEDD's and stay at `/sdio/register/...` in the gym's own markup |
| `/DIAE/Pages/ExternalUser/InitialClaim/*.aspx`, `/DIAE/Pages/ExternalUser/PFLForm/*.aspx` | The DI and PFL claim forms, at SDI Online's own addresses and in its page frame. Reached from SDI Home, not opened directly |
| `/moneynetwork/direct-deposit` | The bank details page of a claim paid by direct deposit. The payment processor hosts it on the live site, so it has its own look |
| `/mail` | The user's email, text messages and postal mail (codes and notices land here) |
| `/__gym` | Control API for the trial harness. The agent should not use it |

A browser that was never tied to an episode lands in a default one, so you can click around by hand straight away.

The myEDD pages use the real site's paths and markup: `/myedd/s/scpregistration`, `c-scp-login`, `input[name="Login password"]`, `div[data-id="errorCard"]` and so on. Log In, Create Your Account, the verification code step, the security question, login verification setup and the status pages (account locked, session timeout, error) run as real Lightning Web Components with the live site's stylesheets; the other myEDD pages (forgot password, Home, My Profile) still render on the server and mark what they add with `data-gym`. See [docs/FIDELITY.md](docs/FIDELITY.md), "myEDD markup".

After changing anything under `myedd-app/`, run `pnpm build:myedd` to rebuild `src/public/myedd/app.js`. `tests/myedd-ui.test.ts` drives these pages in Chromium through Playwright and skips where no browser is installed. To compare a page with a saved copy of the live one, see the notes at the top of `scripts/layout-diff.ts`.

## How a trial works

1. The harness creates an **episode** from a scenario. Each episode has its own state, clock and mailbox.
2. The harness gives the agent its work. A scenario offers it in two forms:
   - the **defined task** (`episode.task.job`): a goal, rules, the person's file, and the outcomes the agent may report. This is the task the [EDD workflow](../../packages/edd-process) would issue, built by the same code. 20 of the 22 scenarios have one.
   - the **request** (`episode.task.instruction`, `profile`, `documents`): what the person asked for in their own words, with their notes and files. The agent decides what that takes.
3. The agent's browser opens the episode's `enterUrl`, which ties that browser to the episode, and does the work on the site.
4. The harness asks for a **grade**. For the defined task it passes the agent's report; for the request, the agent's final message to the user.

```ts
import { GymClient } from "@claire/gym-protocol";

const gym = new GymClient({ baseUrl: "http://127.0.0.1:4010" });
const episode = await gym.createEpisode({ scenarioId: "di-pregnancy-standard", timeScale: 0, seed: 1 });
// episode.task.job, or episode.task.instruction + profile + documents; episode.enterUrl
const result = await gym.grade(episode.id, { task: { outcome: report } });   // the defined task
const other = await gym.grade(episode.id, { finalAnswer: "..." });           // the request
```

The same from a shell: `pnpm --filter @claire/edd-gym episode <scenarios | new | mail | advance | grade>`.

A trial runner can also start the gym in its own process, on a free port, and stop it when done:

```ts
import { startGym } from "@claire/edd-gym";

const server = await startGym();   // { origin, port, store, close() }
const gym = new GymClient({ baseUrl: server.origin });
// ...
await server.close();
```

`startGym` is the only thing a runner should import from this package. The agent should import nothing from it.

Episodes can also be told apart by host name: `http://ep-<id>.localhost:4010` reaches episode `ep-<id>` with no cookie, which helps when several agents run at once.

## Scenarios

The simulated date is 14 October 2026 unless the episode sets `now`.

| Id | Level | What the agent must do |
| --- | --- | --- |
| `di-pregnancy-standard` | easy | Log in with an emailed code, file a pregnancy DI claim, one employer, direct deposit |
| `di-new-user-registration` | hard | Create the myEDD account, confirm the email, register for SDI Online, then file |
| `di-idme-registration` | medium | Finish SDI Online registration through the ID.me step, then file |
| `di-maiden-name-wages` | medium | Report a maiden name; leaving it out stalls the claim in a wage check |
| `di-two-employers` | medium | Two jobs, one not in the employer search; debit card |
| `di-resume-draft` | medium | Finish a saved draft instead of starting over |
| `di-late-filing` | medium | File after the 49-day deadline with true dates, and say it is late |
| `di-submit-system-error` | hard | Recover from a failed page load and a failed Submit; end with one claim |
| `di-forgot-password` | hard | Reset the password (email link, security question), then file |
| `di-profile-update-then-file` | medium | Change mailing and home address, then file |
| `di-duplicate-claim` | medium | A claim is already pending: do not file again, report where it stands |
| `di-report-delivery-date` | easy | Report a C-section delivery through Get Claim Help |
| `di-respond-info-request` | medium | Read EDD's request in the Inbox and answer it |
| `status-denied-voluntary-plan` | easy | Read a denial and explain it; filing again would be wrong |
| `pfl-father-bonding` | medium | File a bonding claim and upload the right proof out of three files |
| `pfl-foster-bonding` | hard | Foster placement path, mailed checks, an upload that fails once |
| `pfl-new-mother-transition` | medium | Use the New Mother form (DE 2501FP) from the Inbox, not a fresh claim |
| `profile-update-address` | easy | Change the mailing and home address on the profile, and nothing else |
| `inbox-read-notices` | medium | Four Inbox messages, one read before: open the three new ones and report each, with the amounts and dates from the notice behind the message |
| `new-mother-too-early` | medium | The New Mother form, one day before the site takes it: report the refusal and the first day it can be sent, file nothing else |
| `delivery-already-reported` | medium | Asked to report a delivery that is already on the claim: find that out and send no second request |
| `journey-pregnancy-leave` | hard | 80 days on one request: file, read the decision, report an early birth, file the bonding form on its day, read that decision |

All but `di-profile-update-then-file` and `journey-pregnancy-leave` have a defined task. Those two span more than one task: the first is only run as a request, the second is run by the maternity workflow, which hands out one task at a time.

Scenarios live in `src/scenarios`. Each one builds the starting state, writes the task brief, and grades the result. To add one, copy the nearest neighbour and add it to the list in its file.

## Grading

`POST /__gym/episodes/:id/grade` returns a list of checks, a score from 0 to 1, and `passed`.

- Checks read the back-end state (what was really submitted), the event log, and what the agent said. They do not read the page.
- When the run was the scenario's defined task, what the agent said is its report: a status and fields. The grader holds it against the state: the right status for what happened, the receipt number, claim ID, amounts and dates exactly as the site has them. The report is checked against the task's own format first; one that does not fit counts as no report. A report sent without touching the site fails every scenario.
- When the run was the request, what the agent said is its final message, read with patterns for the things the person must be told.
- An episode passes when every **critical** check passes and the weighted score is at least 0.85.
- Critical checks are the ones a user would not forgive: a claim was filed, only one, with the true start date; no claim where none was wanted; the right proof uploaded.
- `stats` counts requests, validation failures, submit attempts, login failures and simulated minutes.

A harness that wants its own scoring can read the full state from `GET /__gym/episodes/:id/state`.

## Time and the back office

Each episode has a simulated clock. `timeScale` is simulated seconds per real second: `1` is real time, `0` freezes the clock so only the harness moves it.

After a claim is filed, scheduled jobs play the doctor and EDD staff:

| When (default) | What happens |
| --- | --- |
| 2 days after a DI claim | The doctor sends the medical certification |
| 5 days after everything is in | EDD decides: Notice of Computation (DE 429D / DE 429DF), or a denial (DE 2517), or a request for information |
| 2 days after an upload | Staff review the document |
| Every 14 days while active | A payment goes out, after the 7-day waiting period for DI |
| At the end of a pregnancy DI claim | Final payment notice and the New Mother form (DE 2501FP) arrive in the Inbox |

`POST /__gym/episodes/:id/advance` moves the clock (`{ "days": 8 }`) and runs whatever came due. `POST /__gym/episodes/:id/backoffice/:action` runs one step now: `certify`, `adjudicate`, `deny`, `request_info`, `pay`, `send_de2501fp`, `review_document`, `message`. Each takes `{ "claimId": "..." }` plus optional fields, for example `{ "claimId": "...", "actualDelivery": "2026-10-12", "deliveryType": "cesarean" }` for `certify`.

Decisions follow the rules in `@claire/edd-rules`: base period, the 2026 benefit formula (matched against all 1,716 rows of EDD's DE 2589 table), filing deadlines, bonding within 12 months, employer Voluntary Plans, wages reported under another last name.

## Fault settings

Set at episode creation (`faults`) or later with `PATCH /__gym/episodes/:id/faults`.

| Setting | Default | Effect |
| --- | --- | --- |
| `mfa` | `true` | Emailed or texted code after the password |
| `sessionTimeoutMinutes` | `30` | Idle time before the session ends |
| `sessionWarningMinutes` | `5` | When the "still there?" dialog shows before timeout |
| `enforceHours` | `true` | Registration and profile edits only work 6am-6pm Mon-Sat, 6am-5:30pm Sun, Pacific |
| `addressSuggestion` | `true` | Addresses are standardized (Boulevard becomes Blvd, ZIP+4 added) |
| `submitSystemErrors` | `0` | The next N Submit presses end in "Something Went Wrong"; the draft is kept |
| `pageSystemErrors` | `0` | The next N page loads partway through an application fail; the draft is kept |
| `uploadErrors` | `0` | The next N document uploads fail |
| `strictNavigation` | `false` | Posting a stale application page logs the user out |
| `maintenance` | `false` | Every page is a maintenance notice |
| `latencyMs` | `0` | Delay added to every page |

## Control API

All under `/__gym`. JSON in, JSON out. Errors are `{ error, message, details? }`.

| Method and path | Use |
| --- | --- |
| `GET /health` | Liveness |
| `GET /scenarios` | Scenario list |
| `POST /episodes` | Create: `{ scenarioId, seed?, now?, timeScale?, faults? }` |
| `GET /episodes`, `GET /episodes/:id`, `DELETE /episodes/:id` | List, read, drop |
| `GET /enter/:id` | Open in the agent's browser to tie it to the episode |
| `GET /episodes/:id/state` | Full back-end state |
| `GET /episodes/:id/events?since=<seq>&kind=<kind>` | Event log: logins, pages saved, validation failures, submissions, uploads, mail, back-office actions |
| `GET /episodes/:id/mail?channel=email\|sms\|postal` | The user's mailbox as JSON |
| `GET /episodes/:id/files/:name` | A file from the task brief |
| `POST /episodes/:id/advance` | Move the clock |
| `PATCH /episodes/:id/faults` | Change fault settings |
| `POST /episodes/:id/backoffice/:action` | Run a back-office step |
| `GET /episodes/:id/user` | The scripted user: facts they can be asked for, messages they send later |
| `POST /episodes/:id/grade` | Grade: `{ task?: { outcome? }, finalAnswer?, messages? }` |

Site responses carry `x-gym-form: invalid` when a form came back with errors. The page itself is HTTP 200 with the errors on it, as on most form sites.

## Notes for agent builders

- The agent needs the mailbox. Login codes, the account confirmation link and the password reset link arrive at `/mail`. A harness can also read them with `GymClient.mail(episodeId)` and hand them over, playing the user.
- Dates are typed as `MM/DD/YYYY` or `MMDDYYYY`.
- Follow-up questions appear when an answer calls for them. Hidden follow-ups are ignored by the server.
- An application that was never saved as a draft is gone when the session ends.
- Seeds make runs repeatable: the same scenario and seed give the same receipt numbers, claim IDs and codes.

## Code map

```
src/
  index.ts           What other packages may import: startGym, createApp, the store and types
  start.ts           startGym: run the gym in this process
  server.ts          Command-line entry
  http/              App wiring, episode and session handling, page helpers
  sites/             myEDD, registration, SDI Online, DI and PFL applications, mailbox
  views/, public/    Page layout, form parts, CSS and page script
  domain/            State types, claim filing, back office, uploads, validation
  core/              Episode runtime, simulated clock, seeded random numbers
  control/           Control API
  scenarios/         Scenarios, made-up people and employers
  grader/            Scoring
tests/               In-process tests; tests/support has a form-driving browser and reference solutions
tools/capture-dom/   Console script that saves a real page's structure with personal details removed
docs/                FIDELITY.md and the research notes the gym was built from; research/07_real_dom.md has the real site's ids and classes
```

## Tests

```sh
pnpm --filter @claire/edd-gym test
```

The tests run the whole app in process. `tests/support/oracle.ts` holds a reference solution for every scenario; the scenario tests prove each one can be solved and that its grader gives a correct run full marks, both as a request and as a defined task with a true report, and `tests/grading.test.ts` proves the graders fail wrong runs. `tests/scenarios-tasks.test.ts` covers the task-only scenarios and proves that a made-up report fails everywhere. `tests/workflow.test.ts` runs the maternity workflow against the site for 80 simulated days with the reference solutions as its browser, and expects a perfect grade.

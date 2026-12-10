# EDD gym

A local simulation of California EDD's **myEDD** login and **SDI Online**, for testing browser agents that file Disability Insurance (pregnancy) and Paid Family Leave (bonding) claims.

The gym is the site and EDD's side of it, and nothing else. It holds no tasks, no answer keys and no grading: it does not know what an agent was asked to do or whether it did it well. Tests of an agent live in [evals/edd](../../evals/edd), which puts a starting state on the gym and judges the result from the gym's records.

It is a test double. All people and data are made up, every page carries a simulation banner, and the server listens on `127.0.0.1` by default. Do not host it publicly and do not enter real personal information.

## Run it

```sh
pnpm gym                                   # from the repo root, port 4010
PORT=4020 EDD_GYM_SITUATION=new-father pnpm gym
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

A browser that was never tied to an episode lands in a default one, so you can click around by hand straight away. The server prints the made-up login for it.

The myEDD pages use the real site's paths and markup: `/myedd/s/scpregistration`, `c-scp-login`, `input[name="Login password"]`, `div[data-id="errorCard"]` and so on. Log In, Create Your Account, the verification code step, the security question, login verification setup and the status pages (account locked, session timeout, error) run as real Lightning Web Components with the live site's stylesheets; the other myEDD pages (forgot password, Home, My Profile) still render on the server and mark what they add with `data-gym`. See [docs/FIDELITY.md](docs/FIDELITY.md), "myEDD markup".

After changing anything under `myedd-app/`, run `pnpm build:myedd` to rebuild `src/public/myedd/app.js`. `tests/myedd-ui.test.ts` drives these pages in Chromium through Playwright and skips where no browser is installed. To compare a page with a saved copy of the live one, see the notes at the top of `scripts/layout-diff.ts`.

## Episodes

An **episode** is one copy of the site: its own records, clock and mailbox. Whatever drives the gym makes one, sends a browser into it, and reads the records afterwards.

```ts
import { GymClient } from "@claire/gym-protocol";

const gym = new GymClient({ baseUrl: "http://127.0.0.1:4010" });
const episode = await gym.createEpisode({ situation: "claim-paying", timeScale: 0, seed: 1 });
// open episode.enterUrl in the browser: it ties that browser to the episode
const { state } = await gym.snapshot(episode.id);   // the site's records, as EDD's back end holds them
const log = await gym.events(episode.id);           // what happened, in order
```

An episode begins in one of two ways:

- From a **situation**, one of the named starting states below: `{ situation: "claim-paying" }`.
- From **records you post**: `{ state }`, a whole set of records built with the blocks in `src/seed` (a person, an account, wages, a claim as of a date, a notice in the Inbox). This is how an eval starts an episode, so the gym never sees what the eval plans to ask.

The same from a shell: `pnpm --filter @claire/edd-gym episode <situations | new | mail | advance>`.

Something that runs trials can also start the gym in its own process, on a free port, and stop it when done:

```ts
import { startGym } from "@claire/edd-gym";

const server = await startGym();   // { origin, port, store, close() }
const gym = new GymClient({ baseUrl: server.origin });
// ...
await server.close();
```

An agent should import nothing from this package. It sees the site through a browser, as a person would.

Episodes can also be told apart by host name: `http://ep-<id>.localhost:4010` reaches episode `ep-<id>` with no cookie, which helps when several agents run at once.

## Starting states

The simulated date is 14 October 2026 unless the episode sets `now`. `GET /__gym/situations` lists these.

| Situation | Where things stand |
| --- | --- |
| `claimant` | Maya has myEDD and SDI Online set up and her wages are on file. No claim yet. The default |
| `no-account` | Wages on file; she has never made a myEDD account |
| `login-only` | A myEDD login, never registered for SDI Online. The identity check will send her to ID.me |
| `wages-under-maiden-name` | Her employer reported her wages under her maiden name |
| `two-jobs` | A main job in the employer file and a weekend job that is not |
| `saved-draft` | A disability application saved as a draft after the Eligibility step |
| `off-work-58-days` | Off work for 58 days, past the 49-day filing deadline, and nothing filed |
| `old-password` | The account has a password she no longer remembers |
| `claim-waiting-on-doctor` | A disability claim filed ten days ago, not yet certified |
| `claim-paying` | An approved claim that is paying. The baby came early and EDD has not been told |
| `claim-name-question` | EDD has asked, in the Inbox, what other names she has used. The claim waits on her answer |
| `claim-denied-voluntary-plan` | Rosa's claim was denied: her employer has a Voluntary Plan |
| `claim-with-notices` | A paying claim with four Inbox messages, one viewed long ago |
| `delivery-on-claim` | The delivery was reported yesterday and is already on the claim |
| `disability-ended` | The pregnancy claim paid out two days ago. The New Mother form (DE 2501FP) is in the Inbox |
| `disability-ends-today` | Benefits end today. The New Mother form is in the Inbox a day before it can be filed |
| `new-father` | Daniel's son is three weeks old and his bonding leave has begun. Three files on hand, one of them the proof |
| `foster-parent` | A foster child was placed with Lena twelve days ago. Her employer moved offices this spring |

Situations live in `src/seed/situations.ts`. Each builds records from the blocks beside it and returns notes on what it built (the person's plan, the claims on file), for whoever started the episode. The notes never enter the episode.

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
| `GET /situations` | The named starting states |
| `GET /backoffice-actions` | The back-office steps that can be run by hand |
| `POST /episodes` | Create: `{ situation? or state?, startPath?, seed?, now?, timeScale?, faults? }`. With neither, the default situation |
| `GET /episodes`, `GET /episodes/:id`, `DELETE /episodes/:id` | List, read, drop |
| `GET /enter/:id` | Open in the agent's browser to tie it to the episode |
| `GET /episodes/:id/state` | The site's records, with the meaning of each coded answer in them |
| `GET /episodes/:id/events?since=<seq>&kind=<kind>` | Event log: logins, pages saved, validation failures, submissions, uploads, mail, back-office actions |
| `GET /episodes/:id/mail?channel=email\|sms\|postal` | The user's mailbox as JSON |
| `POST /episodes/:id/advance` | Move the clock |
| `PATCH /episodes/:id/faults` | Change fault settings |
| `POST /episodes/:id/backoffice/:action` | Run a back-office step |

Site responses carry `x-gym-form: invalid` when a form came back with errors. The page itself is HTTP 200 with the errors on it, as on most form sites.

## Notes for agent builders

- Login codes, the account confirmation link and the password reset link arrive at `/mail`. A harness can read them with `GymClient.mail(episodeId)` and hand them over, playing the user.
- Dates are typed as `MM/DD/YYYY` or `MMDDYYYY`.
- Follow-up questions appear when an answer calls for them. Hidden follow-ups are ignored by the server.
- An application that was never saved as a draft is gone when the session ends.
- Seeds make runs repeatable: the same starting state and seed give the same receipt numbers, claim IDs and codes.

## Code map

```
src/
  index.ts           What other packages may import: startGym, the seed blocks and situations, back-office steps, types
  start.ts           startGym: run the gym in this process
  server.ts          Command-line entry
  http/              App wiring, episode and session handling, page helpers
  sites/             myEDD, registration, SDI Online, DI and PFL applications, mailbox
  views/, public/    Page layout, form parts, CSS and page script
  domain/            State types, claim filing, back office, uploads, validation
  core/              Episode runtime, simulated clock, seeded random numbers
  control/           Control API
  seed/              Starting states: made-up people and employers, blocks for building records, the named situations
  testing/           For tests here and in an eval (`@claire/edd-gym/testing`): a form-driving browser and walk-throughs of the pages
tests/               In-process tests of the pages, the back office and the control API
tools/capture-dom/   Console script that saves a real page's structure with personal details removed
docs/                FIDELITY.md and the research notes the gym was built from; research/07_real_dom.md has the real site's ids and classes
```

## Tests

```sh
pnpm --filter @claire/edd-gym test
```

The tests run the whole app in process and test the site: the pages, their validation, the back office, the clock and the control API. `src/testing/oracle.ts` holds walk-throughs of every page flow (log in, file a claim, upload a document), which these tests and an eval's tests both use. Whether a scenario can be solved, and whether its checks pass a right run and fail a wrong one, is tested in [evals/edd](../../evals/edd).

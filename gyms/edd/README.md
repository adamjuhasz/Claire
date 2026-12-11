# EDD gym

A local simulation of California EDD's **myEDD** login and **SDI Online**, for testing browser agents that file Disability Insurance (pregnancy) and Paid Family Leave (bonding) claims.

The gym is the site and EDD's side of it, and nothing else. It holds no tasks, no answer keys and no grading. Tests of an agent live in [evals/edd](../../evals/edd), which puts a starting state on the gym and judges the result from the gym's records.

It is a test double. All people and data are made up, every page carries a simulation banner, and the server listens on `127.0.0.1` by default. Do not host it publicly and do not enter real personal information.

## Run it

```sh
pnpm gym                                          # from the repo root, port 4010
PORT=4020 EDD_GYM_SITUATION=new-father pnpm gym   # another port, another starting state
```

The server prints a made-up login. A browser lands in a default episode, so you can click around by hand straight away.

| Path | What it is |
| --- | --- |
| `/myedd/s/login` | myEDD: login, account creation, verification codes, password reset |
| `/DIAE/Pages/...` | SDI Online at its live addresses: registration, Home, the Inbox, the DI and PFL claim forms, claim summary, payments, profile, history |
| `/mail` | The user's email, texts and post. Sign-in codes and notices land here |
| `/__gym` | The control API, for whatever drives the gym. An agent should not use it |

The pages copy the real site's paths, markup and wording as closely as the saved copies allow. [docs/FIDELITY.md](docs/FIDELITY.md) says what matches, what differs and why.

## Episodes

An **episode** is one copy of the site: its own records, clock and mailbox. Whatever drives the gym makes one, sends a browser into it, and reads the records afterwards.

```ts
import { GymClient } from "@claire/gym-protocol";

const gym = new GymClient({ baseUrl: "http://127.0.0.1:4010" });
const episode = await gym.createEpisode({ situation: "claim-paying", timeScale: 0, seed: 1 });
// open episode.enterUrl in the browser: it ties that browser to the episode
const { state } = await gym.snapshot(episode.id);   // the site's records
const log = await gym.events(episode.id);           // what happened, in order
```

An episode begins from one of two things:

- A **situation**, one of 18 named starting states: no account yet, a saved draft, a claim that is paying, a denied claim, a new father with his documents. `pnpm --filter @claire/edd-gym episode situations` lists them; `src/seed/situations.ts` defines them.
- **Records you post** (`{ state }`), built with the blocks in `src/seed`. An eval starts episodes this way, so the gym never sees what the eval plans to ask.

The same seed and starting state give the same receipt numbers, claim IDs and codes, so runs repeat.

An episode can also go on from another's snapshot. `GET /episodes/<id>/state` gives the records and `random`, the episode's place in the seed's number stream. Post those back as `{ state, random, seed, now }` and the new episode makes up the numbers the first would have made up next. The event log and browser sessions are not carried over.

## Time and the back office

Each episode has a simulated clock. `timeScale: 0` freezes it so only the harness moves it; `gym.advance(id, { days: 8 })` moves it and runs whatever came due.

After a claim is filed, scheduled jobs play the doctor and EDD staff: the medical certification arrives, EDD decides or asks for information, staff review uploads, payments go out every two weeks, and the New Mother form arrives when a pregnancy claim ends. Decisions follow [`@claire/edd-rules`](../../packages/edd-rules). A harness can also run any of these steps by hand through the control API.

## Faults

An episode can make the site harder: system errors on Submit, failed uploads, short session timeouts, limited opening hours, a maintenance page, added latency. `FaultConfig` in [`@claire/gym-protocol`](../../packages/gym-protocol) lists the settings.

## Where things are

```
src/
  sites/      The pages: myEDD, registration, SDI Online, the claim forms, the mailbox
  domain/     Records, claim filing, the back office, validation
  seed/       Made-up people and employers, blocks for building records, the situations
  control/    The control API
  testing/    Helpers for tests here and in an eval (@claire/edd-gym/testing)
myedd-app/    The myEDD pages as Lightning Web Components (rebuild with pnpm build:myedd)
docs/         FIDELITY.md and the research the gym was built from
tools/        capture-dom: saves a real page's structure with personal details removed
```

## Tests

```sh
pnpm --filter @claire/edd-gym test
```

The tests run the whole app in process and cover the pages, their validation, the back office, the clock and the control API. The browser tests need Chromium and skip without it.

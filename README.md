# Claire

A browser agent that helps people file California State Disability Insurance (SDI) claims for pregnancy leave and Paid Family Leave (PFL) bonding claims.

This repo is a pnpm workspace. The first piece built is the **EDD gym**: a local simulation of the myEDD login and SDI Online, for running agent trials without touching the real site.

## Layout

```
packages/         Shared code. Depends on nothing outside packages/.
  gym-protocol/   Types and a typed client for a gym's control API. No gym-specific code.
  edd-rules/      SDI rules as pure functions: base period, benefit amounts, filing windows.
gyms/             One folder per simulated site.
  edd/            The simulated EDD sites, back office, scenarios and graders.
apps/             The agent and what runs it.
  agent/          One session of the browser agent, on Pi Durable, with a browser tool plugin.
  trial-runner/   Runs the agent through scenarios: trials, evals over models and page views, reports.
scripts/          Repo tooling: the boundary check.
```

How the pieces depend on each other:

```
apps/agent ----------> gym-protocol, edd-rules
apps/trial-runner ---> agent, gym-protocol, edd-gym (only to start it)
gyms/edd ------------> gym-protocol, edd-rules
packages/* ----------> nothing
```

- `gym-protocol` depends on nothing. An agent or trial runner imports it to talk to any gym.
- `edd-rules` depends on nothing. The gym uses it to decide claims. The agent can use it too, for example to tell a user what to expect.
- `gyms/edd` depends on both, and on nothing in `apps/`.
- The agent talks to the gym over HTTP only and never imports it, so it cannot see scenario answers or grader code. A trial runner may import `startGym` from `@claire/edd-gym` to bring a gym up in its own process; after that it too uses HTTP.

`pnpm check:boundaries` enforces the layering: `packages/*` may use only `packages/*`, `gyms/*` may use only `packages/*`, `apps/*` may use both and each other, except that the agent may use only `packages/*`, and code names another package by its package name, never by a relative path or a path inside it.

Packages export TypeScript source and run through `tsx`. There is no build step. To add a package, make a folder under `packages/`, `gyms/` or `apps/` with a `package.json` named `@claire/<name>` and a `tsconfig.json` that extends `tsconfig.base.json`.

## Quick start

```sh
pnpm install
pnpm gym            # serves http://127.0.0.1:4010
```

Then, in another shell:

```sh
pnpm --filter @claire/edd-gym episode scenarios
pnpm --filter @claire/edd-gym episode new di-pregnancy-standard --frozen
```

The second command prints a task brief (what the user asked for, their details, their files) and an `enterUrl`. Open that URL in the agent's browser. When the agent is done:

```sh
pnpm --filter @claire/edd-gym episode grade <episodeId> "the agent's final message to the user"
```

See [gyms/edd/README.md](gyms/edd/README.md) for scenarios, the control API, fault settings and grading.

## Checks

```sh
pnpm check              # all three below
pnpm check:boundaries   # package layering
pnpm typecheck          # every package
pnpm test               # every package
```

## What the gym is and is not

The gym is a test double with made-up people and made-up data. Every page says so in a banner, pages carry `noindex`, and the server listens on `127.0.0.1` unless told otherwise. It is not for public hosting and it never talks to the real EDD.

How close it is to the real site, screen by screen, and where the gaps are: [gyms/edd/docs/FIDELITY.md](gyms/edd/docs/FIDELITY.md).

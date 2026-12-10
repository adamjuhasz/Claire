# Claire

A browser agent that helps people file California State Disability Insurance (SDI) claims for pregnancy leave and Paid Family Leave (PFL) bonding claims.

This repo is a pnpm workspace with three layers of the product and a test world for them:

- A **workflow engine** and the **EDD process** written for it. The process knows what a pregnancy leave takes over its months: what to file, when, what each notice from EDD means, what to tell the person. It is code, run deterministically and replayed after a restart.
- A **browser agent** that does one defined task on the website at a time (file this claim, read the Inbox, report the delivery) and reports a defined outcome. It decides nothing about the process.
- An **orchestrator** that runs the workflows, starts a browser session for each task, reads sign-in codes from the person's mail, and asks a person when a rule does not cover something.
- The **EDD gym**: a local simulation of the myEDD login and SDI Online, for running all of it without touching the real site. It is a working site and nothing more.
- The **EDD eval**: what an agent is asked to do on the gym, and how the result is judged. A **trial runner** scores models on it.

## Layout

```
packages/         Shared code. Depends on nothing outside packages/.
  workflow/       The workflow engine: code with replay, events, timers, signals, questions for people.
  browser-task/   The format of one task for the browser agent, and of its report.
  edd-process/    EDD's leave process as workflows: maternity, bonding, one task alone.
  gym-protocol/   Types and a typed client for a gym's control API. No gym-specific code.
  edd-rules/      SDI rules as pure functions: base period, benefit amounts, filing windows.
gyms/             One folder per simulated site.
  edd/            The simulated EDD sites and back office, with named starting states. No tasks, no grading.
evals/            One folder per test of an agent on a gym.
  edd/            Scenarios for the EDD gym: the task, the facts the agent gets, the answer key, the checks.
apps/             The agent and what runs it.
  agent/          One session of the browser agent, on Pi Durable, with a browser tool plugin.
  orchestrator/   Runs the workflows: browser sessions for tasks, triage, messages, an HTTP API.
  trial-runner/   Scores models on the gym: task trials, whole processes, reliability runs, a teacher's grade and a video of each.
scripts/          Repo tooling: the boundary check.
```

How the pieces depend on each other:

```
apps/agent ----------> browser-task
apps/orchestrator ---> agent, workflow, edd-process, browser-task, gym-protocol
apps/trial-runner ---> orchestrator, agent, edd-eval, gym-protocol, edd-gym (only to start it)
evals/edd -----------> edd-gym, gym-protocol, edd-process (for its task definitions), edd-rules, browser-task
gyms/edd ------------> gym-protocol, edd-rules
packages/edd-process -> workflow, browser-task
packages/workflow, browser-task, edd-rules, gym-protocol -> nothing
```

How a leave runs:

```
intake, mail, a message from the person, a timer
        |
        v
  workflow (edd-process on the engine): rules decide the next step
        |                         |                      |
        v                         v                      v
  browser task -> report     message to the person   a question for a person
  (one agent session)                                 (when no rule covers it)
```

- `workflow` knows nothing of EDD or browsers. `edd-process` knows EDD's process and nothing of how a task gets done.

- `gym-protocol` depends on nothing. Anything that drives a gym imports it.
- `edd-rules` depends on nothing. The gym uses it to decide claims. The agent can use it too, for example to tell a user what to expect.
- `gyms/edd` is the site: pages, records, EDD's back office, a clock. It knows nothing of tasks, answers or scores, and depends on packages only.
- `evals/edd` is the test. A scenario names one of the gym's starting states and adds the task, the facts the agent is given, the answer key and the checks. It takes its task definitions from `edd-process`, so an eval runs the same task the product runs. The answer key never reaches the gym: an episode is started from records, and graded from the records read back.
- The agent sees a gym through a browser only and imports neither the gym nor the eval.

`pnpm check:boundaries` enforces the layering: `packages/*` may use only `packages/*`; `gyms/*` may use only `packages/*`; `evals/*` may use packages and gyms; `apps/*` may use all of them and each other, except that the agent may use only `packages/*`. Code names another package by its package name, or by a subpath that package exports, never by a relative path into it.

Packages export TypeScript source and run through `tsx`. There is no build step. To add a package, make a folder under `packages/`, `gyms/`, `evals/` or `apps/` with a `package.json` named `@claire/<name>` and a `tsconfig.json` that extends `tsconfig.base.json`.

## Quick start

```sh
pnpm install
pnpm gym            # serves http://127.0.0.1:4010
```

Then, in another shell:

```sh
pnpm --filter @claire/edd-gym episode situations                 # the gym's starting states
pnpm --filter @claire/edd-gym episode new claim-paying --frozen  # an episode in one of them, and the URL that enters it
```

See [gyms/edd/README.md](gyms/edd/README.md) for the starting states, the control API and fault settings.

To try a scenario of the eval by hand, with the task and the facts an agent would get, and the checks run when you stop:

```sh
pnpm --filter @claire/edd-eval serve di-two-employers
```

See [evals/edd/README.md](evals/edd/README.md) for the scenarios and how a run is judged.

To score a model on the gym:

```sh
cd apps/trial-runner
pnpm list                                                        # scenarios, and whether each is a task or a process
pnpm trial --scenario di-pregnancy-standard --model openrouter/anthropic/claude-haiku-5.5      # one defined task
pnpm trial --scenario journey-pregnancy-leave --model openrouter/anthropic/claude-haiku-5.5    # 80 days, driven by the workflow
pnpm eval  --scenarios tasks --models default --runs 3
pnpm eval  --reliability --models openrouter/deepseek/deepseek-v4.1-flash-1017                 # every task 100 times
```

A task trial hands the task straight to the browser agent, with no workflow in between. Every trial is then graded by a teacher model: an agent of its own that queries a database of the site's records and gives a pass or a fail, a rating and comments on whether the fill-out was correct and the best that could be done for the person. A trial passes when the eval's fixed checks and the teacher both pass it. Each trial is also kept as a time-lapse MP4. See [apps/trial-runner/README.md](apps/trial-runner/README.md).

To run the workflows as a service, see [apps/orchestrator/README.md](apps/orchestrator/README.md).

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

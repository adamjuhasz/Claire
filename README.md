# Claire

A browser agent that helps people file California State Disability Insurance (SDI) claims for pregnancy leave and Paid Family Leave (PFL) bonding claims. The repo holds the agent, the process that directs it, and a simulated EDD website to test them on.

## Demo

The agent files a disability claim on the simulated site. The site fails when the agent submits the application. The agent checks that nothing was filed, reopens the saved draft and files it, once. Each frame is one browser action, with the action named at the bottom.

[![The agent files a claim through a site error](docs/demo/site-error-on-submit.gif)](docs/demo/site-error-on-submit.mp4)

Two more runs from the same eval:

| Run | What it shows | Video |
| --- | --- | --- |
| From no account to a filed claim | Creates the myEDD account, confirms the email, sets up sign-in codes, registers for SDI Online, then files. 107 browser actions in one session | [MP4](docs/demo/new-account-to-filed-claim.mp4), [GIF](docs/demo/new-account-to-filed-claim.gif) |
| A foster parent's bonding claim | Uses the employer's new address, not the old one, uploads the agency's placement letter as proof, and tries again when the first upload fails | [MP4](docs/demo/foster-bonding-with-proof.mp4), [GIF](docs/demo/foster-bonding-with-proof.gif) |

All three passed the eval's checks and the teacher rated each 5 of 5. Every person and every detail in them is made up. The model is DeepSeek V4.1 Flash; a run cost 11 to 18 cents. Results for all 200 trials of that eval: [evals/edd/results/2026-12-10](evals/edd/results/2026-12-10).

## How it fits together

```mermaid
flowchart TB
  subgraph product["Product"]
    world["Intake, mail, messages, timers"]
    orch["Orchestrator<br/>workflow engine + EDD process"]
    agent["Browser agent<br/>one task per session"]
    people["The person, or an operator"]
    know["Knowledge store<br/>records, and a profile derived from them"]
    rules["Rule records<br/>dated figures and rules, each with its source"]
    world -->|events| orch
    orch -->|task| agent
    agent -->|report| orch
    orch -->|"messages, questions"| people
    world -->|"kept as records"| know
    agent -->|"what a session read, as records"| know
    know -->|"profile, records"| orch
    orch -->|"checked facts"| know
    rules -->|"dates, amounts"| orch
  end

  subgraph test["Test world"]
    runner["Trial runner<br/>trials, teacher model, reports"]
    evals["EDD eval<br/>scenarios, answer keys, checks"]
    gym["EDD gym<br/>simulated site, back office, clock"]
    runner -->|"scenario, grade"| evals
    evals -->|"starting records"| gym
    gym -->|"records, log"| evals
  end

  site["EDD website"]
  agent -->|browser| site
  gym -.->|"stands in for"| site
  runner -->|"runs tasks and processes through"| orch
```

- **The process is code.** A workflow decides what to file, when, what each notice from EDD means and what to tell the person. It runs for months and survives a restart by replay.
- **One step of it is a loop a model runs.** While a claim waits on EDD, things happen that no code can list. There a strong model takes turns and picks among a few tools. Code checks every choice: it cannot pass on a date or an amount nobody gave it. Its choices are kept in the run's history, so a replay never asks it again.
- **What is known about a person is kept in two layers.** Records are the primary material, kept as it came: what they entered, their messages, their mail, what a session read off the site. The profile is facts derived from those records, each tied to the records it comes from. The store keeps no fact without one.
- **A date in a fact is absolute.** A record may say "yesterday" or "11/02/2026". A fact holds the day itself as ISO 8601 with the time zone in it (`2026-11-02T00:00:00-08:00`), worked out from when the record was written, with a note of the words it was read from. Words that name no day ("Saturday night") make no fact. The database tables refuse any other form.
- **Dates and amounts come from rule records**, each with its source and the days it held from. A model reads a rule; it never works a date out.
- **The browser agent does one task at a time** on the website (file this claim, read the Inbox, report the delivery) and ends with a defined report. It decides nothing about the process.
- **The orchestrator runs the workflows.** It starts a browser session for each task, reads sign-in codes from the person's mail, and asks a person when no rule covers something.
- **The gym is a working copy of the site**: the myEDD login, SDI Online, EDD's back office and a clock. It holds no tasks and grades nothing.
- **The eval is the test.** A scenario puts a starting state on the gym, hands the agent a task and the person's facts, and checks the site's records against an answer key the gym never sees. The trial runner scores models on it, with a teacher model as a second grader. A second eval tries the model that runs the loop step, with the site scripted. One scenario runs a whole leave over 80 simulated days through every part at once.
- **Every part that holds state starts from a seed**: the site, the engine and the knowledge store. So a trial repeats, and one can begin where another stopped.

## Layout

```
packages/          Shared code
  workflow/        The workflow engine: code with replay, timers, signals, questions for people, loop steps
  knowledge/       What is known about a person: source records, and a profile derived from them
  dates/           Reads the days a text names, and tells an absolute date from a relative one
  leave-rules/     The shape of a leave rule for any state: dated figures, rules, and their sources
  edd-rules/       California's SDI figures and rules in that shape, each with its source
  edd-process/     EDD's leave process as workflows, and the catalog of browser tasks
  browser-task/    The format of one task for the agent, and of its report
  gym-protocol/    The contract for driving a gym: types and a client for its control API
gyms/edd/          The simulated EDD site
evals/edd/         Scenarios, answer keys and checks for the gym
apps/
  agent/           One session of the browser agent
  orchestrator/    Runs the workflows as a service
  trial-runner/    Scores models on the eval
```

Each folder has its own README. Code flows one way: `packages` know nothing of the rest, the gym uses only packages, the eval uses the gym, and apps use all of them. The one exception is the agent, which uses only packages, so it can never read a gym's records or an eval's answers. `pnpm check:boundaries` enforces this.

## Quick start

Needs Node 22.19 or later and pnpm. Model runs need `OPENROUTER_API_KEY`.

```sh
pnpm install
pnpm check                                               # boundaries, types, tests
pnpm gym                                                 # the simulated site, at http://127.0.0.1:4010
pnpm --filter @claire/edd-eval serve di-two-employers    # try one scenario by hand

cd apps/trial-runner
pnpm trial --scenario di-pregnancy-standard --model openrouter/anthropic/claude-haiku-5.5   # one browser task
pnpm trial --scenario journey-pregnancy-leave --model openrouter/anthropic/claude-haiku-5.5 # a whole leave, every part at once
pnpm loops --model openrouter/deepseek/deepseek-v4-pro-0813 --runs 3                        # a model in the loop step
```

Packages export TypeScript source and run through `tsx`. There is no build step.

## What has been measured

Reports of past runs are in [evals/edd/results](evals/edd/results), listed in the [eval's README](evals/edd#results). In short:

- **Browser tasks.** Every task scenario ten times with one model: 199 of 200 passed. The longest task 100 times: 100 of 100.
- **The loop step.** 18 scenarios three times: 42 of 54 passed. What failed is written up, and one cause is fixed and run again.
- **The whole leave, end to end.** One run through the gym, the engine, the knowledge store, the loop model and the browser agent: passed.

Each run is graded by fixed checks and by a teacher model. For the loop eval and the whole leave, a second reader graded blind to check the teacher.

## The gym is a test double

Its people and data are made up. Every page says so in a banner, pages carry `noindex`, and the server listens on `127.0.0.1` unless told otherwise. It is not for public hosting, and it never talks to the real EDD. How close it is to the real site, and where the gaps are: [gyms/edd/docs/FIDELITY.md](gyms/edd/docs/FIDELITY.md).

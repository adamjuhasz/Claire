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

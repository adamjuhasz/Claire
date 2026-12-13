# orchestrator

Runs the workflows as a service. It hosts the [engine](../../packages/workflow) with the [EDD process](../../packages/edd-process) and does the things the workflows need done. It also hosts [rule research](#rule-research), on a second engine.

| Activity | Does |
| --- | --- |
| `browser.task` | Runs one fresh [agent](../agent) session for one task and returns its report. Sign-in codes come from the person's ingested mail; only if none arrives is the person asked. |
| `triage` | One model call that sorts free text (a message, an unknown notice) into the branches the workflow offers. An unsure answer goes to a person. |
| `agent.turn` | One model call that takes one turn of a loop step: it is shown the step, the case and the record so far, and picks one tool. The loop checks and carries out the choice. `--agent-model` names the model; it is the strong one of the two tiers. |
| `user.notify` | Sends the person a message. |
| `knowledge.*` | Reads the [knowledge store](../../packages/knowledge) for a workflow, and notes a fact when its record carries it. |

It also feeds the knowledge store, at the edge: what the engine ingests (the intake file, messages, answers, mail) is kept as a record as it comes in, and what a browser session read off the site is kept when it ends. The store is a file beside the workflow store (`<store>.knowledge.sqlite`).

The workflow holds the knowledge of the process. A browser session gets one task and reports one outcome. It never decides what comes next, and it never sees another session's conversation: what a later task needs from an earlier one, the workflow puts in the task.

## Run it

With no model named, browser sessions run on `openrouter/deepseek/deepseek-v4.1-flash-1017` (`--model`), and `triage` and `agent.turn` on `openrouter/deepseek/deepseek-v4-pro-0813` (`--triage-model`; `--agent-model` gives loop steps a model of their own).

```sh
cd apps/orchestrator
pnpm orchestrator serve --store data/workflows.sqlite

# in another shell
pnpm orchestrator event leave.requested maya --file intake.json   # starts her maternity or bonding run
pnpm orchestrator runs maya
pnpm orchestrator questions                                       # what is waiting for a person
```

`pnpm orchestrator` with no arguments lists every command. `serve` picks up unfinished runs from the store, so it can be stopped and started at any time. Messages for the person go to `outbox.jsonl` beside the store; a real service would hand them to email or text.

The HTTP API behind these commands (`src/http.ts`) listens on `127.0.0.1` only and has no authentication. It is for a process on the same machine.

## Session videos

Every browser task session is recorded. When it ends, however it ends, it leaves a video of itself in its folder:

```
<state>/<run id>/<call id>-<label>/try-<n>/session.mp4
```

`<state>` is `--state`, by default `sessions` beside the store. Any character in a name that is not a letter, a digit, `.`, `_` or `-` becomes `_`. A step that an operator has run again gets `try-<n>-2`. The video shows the page after each browser step, with a caption for the step. The pictures it is made from are deleted once it is made.

`serve --video screen` records the browser's screen the whole time in place of a picture for each step, and `--video-speed 2` plays it at twice the speed. `serve --no-video` turns recording off. In code it is `recordVideo: false` in the worker's options; the default is true. That one flag decides it for task sessions. Research sessions are never recorded: they read public pages.

The video needs `ffmpeg`, at `FFMPEG_PATH` or on the PATH. Without it sessions run as usual, their pictures stay in `shots/`, and each session's result says why it has no video (`videoError`).

`onSession` gets the video's absolute path as `video` on the session's record, next to `dir`. `result.video` on the same record has its length and size.

A host that shows the videos to the people themselves sets `videoCaptions: false` in the worker's options: a caption writes what was typed, a password too, where the page shows dots.

## Secrets in a task

Two hooks on the worker let a host keep private and secret values out of the engine's store. `prepare(task, who)` runs just before a session starts and may open what is sealed in the task. `conceal(value, who)` runs on the session's report, and on the reason when there is none, before either is stored or thrown. The [web app](../web) does this: its knowledge store seals what is private or secret (`eddKnowledge({ sealer })`), the sealed text travels through the engine, and `prepare` opens it with `knowledge.open`.

The orchestrator's own command line gives the knowledge store no sealer, so it seals nothing. It is for the gym and made-up people.

## Rule research

`pnpm orchestrator research` runs [rule research](../../packages/rule-research): it reads official pages, checks the figures the rules hold, and proposes the result on a branch. It runs on an engine of its own (`src/research.ts`, `createResearchEngine`), with its own store, apart from the engine that runs people's cases. That engine has two activities and nothing else:

| Activity | Does |
| --- | --- |
| `research.session` | Runs one [agent](../agent) session with the research profile on one assignment. Its browser only reads, does not open the hosts where a person signs in to EDD, and always runs on the [`firecrawl` engine](../../packages/browser#where-the-browser-runs) (`RESEARCH_ENGINE` in `src/research.ts`). That is fixed in code, not a flag: the law's own sites refuse the local browser. It can also [read PDFs](../../packages/rule-research#pdfs): OpenRouter parses them (`OPENROUTER_API_KEY`), and a PDF whose site refuses the download is read through Firecrawl. `pdf: false` in the options leaves that out. A session may start [helpers](../../packages/rule-research#helpers), one for each body of law, each in a Firecrawl browser of its own: `--no-helpers`, or `helpers: false`, makes it work alone. A session may take 60 minutes and 500 rounds of tool calls. |
| `research.propose` | Brings the sessions' work together, writes the records and the report, checks the folder, and hands it to the proposer. |

It has no knowledge store, no mail, no message to a person and no browser task, so a research session cannot reach a person's data even by mistake.

```sh
pnpm orchestrator research list                                   # the assignments of one cycle
pnpm orchestrator research --model openrouter/deepseek/deepseek-v4-pro-0813
pnpm orchestrator research --model ... --every 30                 # stay running; go again every 30 days
pnpm orchestrator research --model ... --no-helpers               # each session works alone, without helpers
pnpm orchestrator research --model ... --no-codemode              # a session with helpers writes no scripts
```

Research needs `FIRECRAWL_API_KEY` in the environment. The proposal is a commit on a local branch `rules/research-<day>`. Nothing is pushed. Session work is kept under `runs/research/`, outside git.

Asked for again on the same day, a finished run starts anew: its sessions work in a folder of their own (`<day>.run-2`), so they do the research again and do not take up the first run's findings. A run that failed goes on from where it failed, with the sessions it has.

Browser task sessions for people are not touched by this: they run on the local browser, as before.

## Against a gym

`src/gym.ts` runs the same machinery against a gym episode, where the gym's clock is the clock and its mailbox is the person's mail. `runGymProcess` drives a whole leave through the engine. `runGymTask` hands one task straight to the worker with no engine, so it measures the agent alone. The [trial runner](../trial-runner) uses both. Sessions run this way make no video unless `recordVideo: true` is passed: an eval makes one video of the whole trial.

For a test or an eval, `createOrchestrator` and `runGymProcess` take a `seed`: a number that makes the engine's event ids repeat, an engine state to go on from, and records to put in the knowledge store. `runGymProcess` gives back where both stood at the end (`state`, also written to `process-seed.json`), in the same shape.

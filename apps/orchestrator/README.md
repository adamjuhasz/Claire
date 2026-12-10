# orchestrator

Runs the workflows. It hosts the [engine](../../packages/workflow) with the [EDD process](../../packages/edd-process) and supplies what the workflows need done: browser tasks through the [agent](../agent), messages to the person, and a model that sorts free text.

```
event (intake, mail, a message, a retry)
        |
        v
  workflow engine  -- decides what happens next, by rules; waits on timers, mail, people
        |
        |  one task: goal, rules, facts, the outcomes it may report
        v
  browser.task     -- one fresh agent session in a browser
        |
        v
  report: a status and its fields  -->  back into the workflow
```

The workflow holds the knowledge of the process. A browser session gets one defined task and reports a defined outcome. It never decides what to do next, and it never sees another session's conversation: what a later task needs from an earlier one, the workflow puts in the task.

## Run it

```sh
cd apps/orchestrator
pnpm orchestrator serve --store data/workflows.sqlite --model openrouter/anthropic/claude-sonnet-5.5

# in another shell
pnpm orchestrator event leave.requested maya --file intake.json    # starts her maternity or bonding run
pnpm orchestrator event mail.received maya '{"channel":"email","from":"noreply@edd.ca.gov","subject":"You have a new message in SDI Online","body":"…"}' --id mail-812
pnpm orchestrator event user.message maya '{"text":"She is here! Born yesterday, C-section."}'
pnpm orchestrator runs maya
pnpm orchestrator questions
pnpm orchestrator answer <question id> "483920"
pnpm orchestrator retry <run id>          # a failed run, from where it failed
pnpm orchestrator restart <run id>        # from the top
```

`serve` picks up every unfinished run and activity from the store when it starts, so it can be stopped and started at any time. Messages for the person are written to `outbox.jsonl` beside the store; a real service would hand them to email, text or chat. The API listens on `127.0.0.1` only and has no authentication: it is for a process on the same machine.

`intake.json` is a `LeaveRequestPayload`: `{ "kind": "maternity" | "bonding", "site": { "startUrl": "…" }, "facts": { …the person's file… }, "files": [ … ] }`.

## HTTP API

| Call | Does |
| --- | --- |
| `POST /events` `{ id?, type, subject, payload }` | Hands the engine an event. Says what it did: started, signalled, retried, or a duplicate. |
| `GET /runs?subject=&workflow=` | Lists runs. |
| `GET /runs/:id` | One run, what it waits on, and its history. |
| `POST /runs/:id/retry`, `/restart`, `/cancel` | |
| `GET /questions?status=open\|all` | Questions waiting for a person, each with its audience (`person` or `operator`). |
| `POST /questions/:id/answer` `{ answer, by? }` | Answers one. The run goes on. |
| `GET /health` | |

## The three activities

**`browser.task`** (`src/worker.ts`). One agent session for one task, in a folder of its own: `<state>/<run>/<call>-<label>/try-<n>/`. The engine's call id names the folder, so a session cut off by a restart is picked up where it stopped, and a second try starts clean and is told that an earlier try may have left work on the site. A session that ends with a report returns it. One that ends without fails the activity, and the engine decides about another try.

The session itself is `runTaskSession`, which needs no engine: given a task, a folder, a clock and a way to fetch sign-in codes, it runs the session and says how it ended. The activity is that plus the engine's folders, retries and mail. An eval of one task calls it directly.

Sign-in codes come from ingested mail. When the site says it sent a code, the session calls its `get_verification` tool; the worker looks through `mail.received` events that came after the session began, hands out the newest code or link, and never hands the same one out twice. Only if none arrives does it ask the person, and waits ten minutes for the answer.

**`triage`** (`src/triage.ts`). One model call with one tool. The model gets the text, where the process stands, and the branches the workflow offers. It answers with a branch, whether it is sure, why, and any facts it was asked to pull out. An answer outside the offered branches, or no tool call, counts as not sure, and the workflow asks a person.

**`user.notify`**. Whatever `notify` the host passes in.

## Against a gym

`runGymProcess` and `runGymTask` (`src/gym.ts`) run against a gym episode. The gym is the world: its clock is the clock, its mailbox is the person's mail, its scripted user answers the questions put to the person.

- `runGymProcess` drives a whole leave process through the engine to the episode's end.
- `runGymTask` hands one task straight to the worker, with no engine: one session, sign-in codes read from the gym's mailbox as it stands, one more session only if the first broke. What it measures is the agent on the site and nothing else.

Both take `onSessionStart` and `onSessionEnd`, which a caller can use to read the site's state around each session. The [trial runner](../trial-runner) uses both for evals.

## Layout

```
src/orchestrator.ts   the engine with the EDD workflows and the three activities
src/worker.ts         the worker: one session for one task, alone or as the browser.task activity; sign-in codes from mail
src/triage.ts         triage: the prompt, the tool, reading the answer
src/http.ts           the API
src/cli.ts            serve, and the client commands
src/gym.ts            the engine against a gym episode
```

## Tests

`pnpm test` runs with no network: the worker with a scripted model and a real browser (a code from mail, the person asked when no mail comes, a second try told of the first), triage (what the model is shown, answers outside the branches), and the API.

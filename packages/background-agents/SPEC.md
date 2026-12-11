# pi-background-agents: spec

Agreed on 2026-12-11. Where a line says "our call", nobody was asked and it can change.

## What it is

A background agent is a conversation of its own that another agent, its spawner, starts and talks to.

- It works in the background. The spawner goes on with its own work.
- Many can work at once.
- Messages go both ways while it works.
- When a loop ends it sends its spawner a "work done" message and goes idle. It keeps its history.
- A later message starts a new loop on that history, the same as a person typing into a normal agent loop. It does not matter if the message comes a second or a day later.

That last point is the difference from a subagent, which is a task handed off and a result handed back.

## One package, two hosts

| Entry | Host | For |
| --- | --- | --- |
| `pi-background-agents` | A program built on `@earendil-works/pi-durable` | Claire, and anyone who builds an agent on the library |
| `pi-background-agents/pi` | The Pi terminal coding agent (`pi install npm:pi-background-agents`) | Listed on pi.dev |

The core runs on `pi-durable`. The terminal entry is a bridge: it opens a `pi-durable` store for the Pi session and runs the same core in it.

Built in the Claire repo at `packages/background-agents`, with no import from the rest of Claire. MIT. It moves to a public repo of its own before it is published.

## Tools the spawner gets

| Tool | Input | What it does |
| --- | --- | --- |
| `background_agent_spawn` | `name`, `task`, `type?`, `tools?`, `model?` | Starts an agent and returns at once. `tools` can only narrow what it would get. |
| `background_agent_send` | `name`, `message`, `mode?`, `reply_to?` | Sends a message. See modes below. Starts a new loop if the agent is idle. |
| `background_agent_wait` | `names?`, `seconds?` | Returns when something from an agent is waiting, or nobody is working, or time is up. Time running out stops nothing. |
| `background_agent_status` | `name?` | What each agent is doing right now. Asks the agent nothing. |
| `background_agent_read` | `name`, `offset?`, `limit?` | The agent's last answer, in pages. For a report that was cut. |
| `background_agent_stop` | `name` | Ends the agent's current work and drops its queued messages. It can be sent to again. |

Modes of `background_agent_send`, named as Pi names them:

| Mode | Lands |
| --- | --- |
| `steer` (default) | After the tool round the agent is in |
| `follow_up` | After the agent's current answer |
| `interrupt` | Now. The current work is stopped first. |

The types on offer are listed in the description of `background_agent_spawn` (our call: no separate tool).

## Tools a background agent gets

| Tool | Input | What it does |
| --- | --- | --- |
| `background_agent_note` | `message` | Tells the spawner something. The agent carries on. |
| `background_agent_ask` | `question` | Asks the spawner. The call does not return until the spawner answers, and the answer is its result. |

Each question has an id. The spawner answers with `background_agent_send` and `reply_to`. A plain message to an agent that waits on one question is taken as the answer (our call). `interrupt` withdraws the question.

A background agent does not get the spawner's tools for spawning. Agents do not start agents in the first release.

## What reaches the spawner

Every message opens with a line a model, a test and a UI can all read:

```
[background agent <name> done] <the answer>
[background agent <name> note] <text>
[background agent <name> asks <id>] <question>
[background agent <name> failed: <reason>]
```

- It arrives as a steer: a spawner at work sees it after its tool round, an idle one starts a turn on it. The spawner is told not to poll.
- "Done" carries the whole final answer up to 32 KB. A longer one is cut, says so, and names `background_agent_read`.
- Each message is delivered once, across a restart too.

## Agent types

A type is a role: instructions, and optionally tools, a model and how it starts.

| Field | Meaning |
| --- | --- |
| `name`, `description` | Required. The description is what the spawner reads when it chooses. |
| `tools` | Allowlist. Left out: the spawner's tools. |
| `model`, `thinking` | Left out: the spawner's. |
| `context` | `fresh` (default) or `fork`. `fork` starts the agent with a copy of the spawner's conversation. Only a type can ask for it. |
| body | The agent's instructions. |

- In the terminal they are Markdown files with frontmatter, in the folders Pi's other packages use: `~/.pi/agent/agents/*.md` and `.pi/agents/*.md`. Project files load only in a trusted project, and win over personal ones. Fields we do not know are ignored, so files written for other packages load.
- A `pi-durable` host passes the same shape in code.
- A spawn with no type: fresh history, the spawner's tools, the spawner's model.

## Limits (our call)

| Limit | Default | At the limit |
| --- | --- | --- |
| Working at once | 8 | More work waits its turn |
| Agents per spawner | 32 | The spawn is refused, and the model is told |
| One `wait` | 600 s | Returns, stops nothing |

## When the spawner's session ends

The session waits for working agents to finish their loop and report, up to a set time (default 5 minutes). What is still working then is paused. A paused agent keeps its history and any report not yet delivered. When the session is opened again it is listed as paused, and a message carries it on.

## State and cost

- Everything is `pi-durable` state: agents, questions, messages on their way. A crash loses none of it.
- Model use is counted per agent. The terminal bridge reports it with `pi.appendUsage`, so Pi's footer and `/session` include it. A `pi-durable` host reads it from the API.

## The terminal bridge

- One store per Pi session, under `<agent dir>/pi-background-agents/sessions/<session id>/`.
- Reports arrive with `pi.sendMessage(..., { deliverAs: "steer", triggerTurn: true })` and render as cards.
- A widget above the editor lists working and waiting agents.
- One command, `/background-agents`: list, read an agent's last answer, stop.
- Settings under one key, `backgroundAgents`: `maxWorking`, `maxAgents`, `drainMinutes`, `reportBytes`.
- Events for other extensions on `pi.events`: `background-agents:spawned`, `:done`, `:note`, `:asked`, `:stopped`.
- Limit of the first release: an agent gets Pi's built-in tools the spawner has on (`read`, `bash`, `edit`, `write`, `grep`, `find`, `ls`). Tools from other extensions and MCP servers are not passed on. `pi-agents` solves this with a second, headless Pi session, which is a large piece of work.

## Not in the first release

Agents that start agents. Messages between sibling agents. Worktrees and sandboxes. Attaching to an agent to watch or type to it. Workflows, graphs and schedules.

## Build order

1. The core on `pi-durable`, with tests on a real in-memory harness. Claire can use it at once.
2. The terminal bridge.
3. Ready to publish: README, changelog, license, the public repo. Publishing waits for a yes.

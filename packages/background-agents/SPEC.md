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

Built in the Claire repo at `packages/background-agents`, with no import from the rest of Claire. MIT. It is published from that folder.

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
| `denyTools` | Denylist. It wins over every allowlist: the type's and a spawn's. |
| `model`, `thinking` | Left out: the spawner's. |
| `context` | `fresh` (default) or `fork`. `fork` starts the agent with a copy of the spawner's conversation. Only a type can ask for it. |
| body | The agent's instructions. |

- In the terminal they are Markdown files with frontmatter, in the folders Pi's other packages use: `~/.pi/agent/agents/*.md` and `.pi/agents/*.md`. Project files load only in a trusted project, and win over personal ones. Fields we do not know are ignored, so files written for other packages load.
- A `pi-durable` host passes the same shape in code.
- A spawn with no type: fresh history, the spawner's tools, the spawner's model.
- A host can also deny tools to every agent (`denyTools` in the options, `backgroundAgents.denyTools` in Pi's settings). An agent's tools are the spawner's, narrowed by the allowlists, then without the denied ones. A spawn that names a denied tool is told so. A denied name no tool has is not an error.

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

Built. What it does:

- One store per Pi session, under `<agent dir>/pi-background-agents/sessions/<session id>/storage`. A session Pi does not save keeps its agents in memory. A resumed session finds its agents with their histories. A forked Pi session starts with none.
- A store goes when its Pi session does. Each session's folder holds a note, `session.json`, with the path of the session's file. When a session starts, every other folder is looked at, and one whose session file is gone is deleted. A folder stays if it has no note, if its note is less than a day old (Pi writes a session's file only after the first answer), if the folder the session file was in is gone too (a drive that is not plugged in), or if the session file cannot be looked at (no permission).
- The Pi session stands in for the spawner. The store's root conversation owns the agents and never runs. Agents' messages wait in an outbox on it, and the extension hands them to Pi with `pi.sendMessage`. The last message of a batch is sent with `{ triggerTurn: true, deliverAs: "steer" }`: a turn if Pi is idle, a steer if it is working.
- A message leaves the outbox only once an entry of Pi's session carries it. One that Pi dropped (an Escape drops queued steers) is sent again, and after an Escape without waking Pi. What agents reported while no session was open is shown when the session opens, and starts no turn.
- Messages render as cards. A widget above the editor lists working and waiting agents.
- One command, `/background-agents`: list, read an agent's last answer, stop.
- Agent types come from `<agent dir>/agents/*.md` and, in a trusted project, `.pi/agents/*.md`. They are read at each turn and listed in a section of the system prompt, so an edit takes effect at the next turn.
- Settings under one key, `backgroundAgents`: `maxWorking`, `maxAgents`, `drainMinutes`, `reportChars`, `denyTools`.
- Events for other extensions on `pi.events`: `background-agents:spawned`, `:done`, `:note`, `:asked`, `:failed`, `:stopped`.
- Spend is added to Pi's session as usage entries of kind `pi-background-agents:agent`, one per agent and model each time it grew.
- A type with `context: fork` starts with a copy of the messages Pi's model has been shown, up to the step that holds the spawn call.
- Our call: an agent uses the model and thinking level Pi has at the moment it is started, unless its type or the call names another.
- Our call: every agent is told the folder it works in, and in a trusted project it is given the project's instruction files (`AGENTS.md` and the like), up to 24,000 characters.
- In print and JSON mode a run ends with the model's answer, so the system prompt tells the model to wait for the agents it still needs before it answers.

Limit of the first release: an agent gets the tools `pi-durable` itself ships (`read`, `write`, `edit`, `bash`), and of those only the ones that are on in Pi's session. Pi's `grep`, `find` and `ls`, and tools from other extensions and MCP servers, are not passed on. `pi-agents` solves this with a second, headless Pi session, which is a large piece of work.

## Not in the first release

Agents that start agents. Messages between sibling agents. Worktrees and sandboxes. Attaching to an agent to watch or type to it. Workflows, graphs and schedules.

## Build order

1. The core on `pi-durable`, with tests on a real in-memory harness. Claire can use it at once. Done.
2. The terminal bridge. Done.
3. Ready to publish: README, changelog, license, a package that installs, and what Pi's package gallery asks for. Done. Published to npm as 1.0.0 on 2026-12-11.

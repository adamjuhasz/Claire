<p align="center">
  <img src="https://raw.githubusercontent.com/adamjuhasz/Claire/main/packages/background-agents/media/banner.png" alt="pi-background-agents: one agent with four others at work behind it, and messages going both ways" width="900">
</p>

# pi-background-agents

[![npm version](https://img.shields.io/npm/v/pi-background-agents?style=flat-square)](https://www.npmjs.com/package/pi-background-agents)
[![Pi package](https://img.shields.io/badge/Pi-package-6366F1?style=flat-square)](https://pi.dev/packages)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue?style=flat-square)](https://github.com/adamjuhasz/Claire/blob/main/packages/background-agents/LICENSE)

Background agents for [Pi](https://pi.dev). Pi starts other agents that work while you and Pi go on. You can redirect them and ask them things mid-work, and they can tell Pi things and ask it things. When one is done it reports and goes idle with its history. A message an hour later starts a new loop on that history, the same as typing into a normal Pi session.

That is the difference from a subagent, which is a task handed off and a result handed back.

## Install

```bash
pi install npm:pi-background-agents
```

That is the only step. To try it for one session without installing:

```bash
pi -e npm:pi-background-agents
```

Tested with Pi 1.9.0 and 1.10.0. It needs Node 22.19 or newer, as Pi does.

## Try this first

There is nothing to set up. Ask Pi in plain words:

```text
Start two background agents: one reads the README and lists what is out of date, one runs the tests. Carry on with me while they work.
```

```text
Tell the tests agent to run only the failing file again.
```

```text
What is the reader doing right now?
```

```text
Ask the reader which of those it is least sure of.
```

Pi decides when to call the tools. The agents keep what they learned, so the last two prompts work an hour later too.

## What you get

- **Messages as cards.** What an agent sends shows as a card in the transcript. If Pi is idle the message starts a turn. If Pi is working it lands after the current tool round.
- **A widget** above the editor while any agent works, waits its turn or waits for an answer.
- **`/background-agents`** to pick an agent and read its latest answer or stop it. Also `/background-agents list`, `read <name>` and `stop <name>`.
- **Agents that last.** They are kept next to Pi's own files, under `pi-background-agents/sessions` in Pi's agent folder. Resume the session and they are there, with what they know.
- **Their spend in Pi's totals.** The footer and `/session` count it.

When you quit or switch sessions while agents work, Pi waits for them to finish their loop, up to `drainMinutes`. After that they are paused, and the next time the session opens Pi is told. What they reported in the meantime is shown then.

## Tools

Pi's model gets six:

| Tool | Input | What it does |
| --- | --- | --- |
| `background_agent_spawn` | `name`, `task`, `type?`, `tools?`, `model?` | Starts an agent and returns at once. `tools` can only narrow what it would get. |
| `background_agent_send` | `name`, `message`, `mode?`, `reply_to?` | Sends a message. An idle agent starts a new loop on it. |
| `background_agent_wait` | `names?`, `seconds?` | Returns when something from an agent is waiting, or nobody is working, or time is up. Stops nothing. |
| `background_agent_status` | `name?` | What each agent is doing right now. Asks the agent nothing. |
| `background_agent_read` | `name`, `offset?`, `limit?` | The agent's latest answer in pages, for a report that was cut. |
| `background_agent_stop` | `name` | Ends the agent's current work, and drops a message that still waits for a place to work. It keeps what it knows and can be sent to again. |

`mode` is named as Pi names it: `steer` (default) lands after the tool round the agent is in, `follow_up` after its current answer, and `interrupt` now, stopping the current work first and dropping any message that still waits for a place to work.

A background agent gets two:

| Tool | Input | What it does |
| --- | --- | --- |
| `background_agent_note` | `message` | Tells the spawner something. The agent carries on. |
| `background_agent_ask` | `question` | Asks the spawner and waits. The answer is the tool's result. |

A question gets an id (`q1`). The spawner answers with `background_agent_send` and `reply_to`. A plain message to an agent that waits on a question is taken as the answer. An interrupt withdraws the question.

An agent is not offered the spawner's six, so agents do not start their own.

## Agent types

A type is a Markdown file in `~/.pi/agent/agents/`, or in `.pi/agents/` of a project you trust. A project's type replaces a user's type of the same name.

```md
---
name: scout
description: Finds where things are in a codebase. Read-only.
tools: read, bash
model: anthropic/claude-haiku-4-5
thinking: low
context: fresh
---
You find code. Answer with paths and line numbers.
```

| Field | |
| --- | --- |
| `description` | Required. What the model reads when it chooses a type. |
| `name` | Left out: the file's name. |
| `tools` | The only tools it gets. Left out: the session's. Empty (`tools: []`): none. |
| `model` | `provider/model`, or a model id only one provider has. Left out: the session's. |
| `thinking` | `off`, `minimal`, `low`, `medium`, `high` or `xhigh`. Left out: the session's. |
| `context` | `fresh` (default): it sees only its task. `fork`: it starts with a copy of the conversation so far. |

The body is added to what every agent is told. Other fields are ignored, so a file written for another agents package loads too.

## Settings

In Pi's `settings.json`:

```json
{ "backgroundAgents": { "maxWorking": 8, "maxAgents": 32, "drainMinutes": 5, "reportChars": 32000 } }
```

| Setting | Default | |
| --- | --- | --- |
| `maxWorking` | 8 | How many agents work at once. More work waits its turn. |
| `maxAgents` | 32 | The most agents one session may have. A spawn past it is refused. |
| `drainMinutes` | 5 | How long a quit waits for working agents before it pauses them. |
| `reportChars` | 32000 | The most characters of an answer a "done" report carries. |

## Limits

- An agent gets `read`, `write`, `edit` and `bash`, and of those only the ones that are on in the session. It does not get Pi's `grep`, `find` and `ls`, or tools from other extensions or MCP servers.
- Agents do not start agents.
- A forked Pi session starts without the agents of the session it was forked from.
- Open a session in one Pi at a time. Two Pi processes on one session would both run its agents.

## For other extensions

`pi.events` carries `background-agents:spawned`, `:done`, `:note`, `:asked`, `:failed` and `:stopped`, each with the agent's `name`.

What reaches the spawner is one of four lines:

```
[background agent <name> done] <the answer>
[background agent <name> note] <text>
[background agent <name> asks <id>] <question>
[background agent <name> failed: <reason>]
```

Each arrives as a steer: a spawner at work sees it after its tool round, and an idle one starts a turn on it. `readLine` parses the first line for a UI. A "done" report carries the answer up to `reportChars`. A longer one is cut, says so, and names the offset to read from.

## Use as a library

The same agents work in any program built on [`@earendil-works/pi-durable`](https://github.com/earendil-works/pi/tree/main/packages/durable), with no terminal.

```bash
npm install pi-background-agents
```

```ts
import { createRegistry, Harness } from "@earendil-works/pi-durable";
import { backgroundAgents, drain } from "pi-background-agents";

const { extension, spawnerTools } = backgroundAgents({
  types: [{ name: "looker", description: "Reads, and changes nothing", instructions: "You only read.", tools: ["read", "grep"] }],
});
const registry = createRegistry();
registry.install(extension);
const harness = await Harness.open(storage, { models, registry }, context);
// `spawnerTools` keeps an agent's own two tools away from the spawner.
const root = await harness.root(context, { agent: { model, tools: spawnerTools } });

// When the session ends: let working agents finish and report, then pause the rest.
await drain(harness, root.id, context, { minutes: 5 });
```

| Option | Default | |
| --- | --- | --- |
| `maxWorking` | 8 | How many agents work at once. More work waits its turn. |
| `maxAgents` | 32 | The most agents one spawner may have. A spawn past it is refused. |
| `maxWaitSeconds` | 600 | The longest one wait may last. |
| `reportChars` | 32,000 | The most characters of an answer a "done" report carries. |
| `types` | none | The kinds of agent a spawner can start by name. |
| `instructions` | name, whose requests it answers, how to reach its spawner | What every agent is told about itself. |

An agent type:

| Field | |
| --- | --- |
| `name`, `description` | Required. The description is what the spawner reads when it chooses. |
| `instructions` | Added to what every agent is told. |
| `tools` | The only tools it gets. Left out: the spawner's. Empty: none. |
| `model`, `thinking` | Left out: the spawner's. |
| `context` | `fresh` (default): it sees only its task. `fork`: it starts with a copy of the spawner's conversation. Only a type can ask for a fork. |
| `maxTurns` | The most tool rounds one loop of it takes. Left out: the spawner's limit. A loop that reaches it reports `failed: turn_limit` and keeps its history. |

For a host: `statusOf` gives each agent's state as data, `usageOf` what each has spent, and `drain` ends a session.

### A host that stands in for the spawner

The terminal extension is built on this, and another host can be too. When no conversation plays the spawner, the host does: `actions` are the six tools as functions, `asHost` makes agents' messages wait in an outbox, and `outbox` and `confirm` read it and clear it.

```ts
const { extension, actions } = backgroundAgents();
// ...open the harness with the extension installed...
const root = await harness.root(context);
const reach = hostReach(harness, root);
await asHost(reach, root.id, context);
harness.resume(); // nothing here submits to a conversation, so start the harness's tasks by hand

await actions.spawn({ reach, spawner: root.id, key: "a-unique-key" }, { name: "scout", task: "Find the parser.", model, offered: tools }, context);
for (const item of await outbox(reach, root.id, context)) show(item); // { id, agent, kind, text }
await confirm(reach, root.id, shownIds, context);
```

## How it works

It follows two of Pi Durable's own examples (`packages/durable/test/examples`): persistent background subagents (22), and a tool that waits for a person (43).

- An agent's conversation is owned by a background task of the spawner's conversation. A background task is a boundary: the spawner's aborts and its waits for idle stop there, so the agent outlives the spawner's turns.
- One background task per message takes a place to work, carries the message, waits for the answer and reports it. Every submission has a request id, so across a restart the agent gets the message once and the spawner the report once.
- A question parks the agent's tool call on a signal. Nothing runs while it waits, and it waits across a restart. The spawner's answer is delivered to that call.
- The list of agents, the places to work, the questions and who started whom are documents beside the transcripts, changed in the same commits.

The full design is in [SPEC.md](https://github.com/adamjuhasz/Claire/blob/main/packages/background-agents/SPEC.md).

## What is left

- **More tools for agents in the terminal.** Pi's own `grep`, `find` and `ls`, and tools from other extensions and MCP servers.
- **`wait` holds a process.** It looks ten times a second while it waits. Parking it on a signal, as `ask` does, would let a host with no long-lived process sleep.
- **How well a model uses it.** One small model was run through spawning in parallel, waiting, answering a question and sending later work, and did each. That is not a measure across models or of hard tasks.

## Development

The package lives in the [Claire](https://github.com/adamjuhasz/Claire) repository, at `packages/background-agents`, and imports nothing from the rest of it.

```bash
pnpm --filter pi-background-agents test
```

The core's tests run a real Pi Durable harness with a scripted model, and hold agents in the middle of their work to look at what is true at that moment. Among them: three work at once; a steer is the next thing an agent sees after its tool; a note reaches the spawner while the agent still works; a question holds an agent until it is answered, and stays open across a restart on file storage; a later message starts a new loop on the same history; a type narrows tools and can fork the spawner's conversation; work past the limit waits its turn, and is dropped when its agent is stopped; a long report is cut and read in pages; at a session's end one agent finishes and the other is paused and later carried on.

The terminal extension's tests put a stand-in in Pi's place and keep everything under it real. Among them: answers reach Pi's session and the last one wakes it; a question goes to Pi and the answer back; a type from a file narrows tools and forks Pi's conversation; a message Pi dropped is sent again; a wait ends when an answer comes or the person steers; a resumed session finds its agents and does not count their spend twice.

The stand-in does not show that Pi calls the extension the same way. For that the extension was run in Pi 1.9.0 with a real model, in print mode and in the terminal UI: two agents started in one step and their answers summed; a resumed session sent an agent a follow-up it answered from memory; a forking type read a fact from Pi's conversation that was not in its task, asked a question and used the answer; the widget, the cards and the command were looked at on screen; and a quit waited for a working agent, whose report showed when the session was resumed. The packed 1.0.0 package was also run in Pi 1.10.0, in print mode: two agents started, were waited for, and both answers were right. After it was published, Pi 1.10.0 fetched it from npm (`pi -e npm:pi-background-agents@1.0.0`) and ran an agent the same way.

The banner in `media/` was drawn by an image model (`google/gemini-3-pro-image`) from the prompt in `media/banner-prompt.txt`. The words on it were set in code.

### Releases

A push to `main` that changes what the package ships (`src`, `package.json`, `tsconfig.build.json`, the README, the spec or the license) publishes a new version. No one runs a publish by hand, and no npm token is stored: npm trusts the workflow file [`publish-pi-background-agents.yml`](https://github.com/adamjuhasz/Claire/blob/main/.github/workflows/publish-pi-background-agents.yml) by name.

- **A fix** needs nothing from you. The workflow raises the last number: 1.0.0 becomes 1.0.1.
- **A feature or a breaking change**: raise the version in `package.json` yourself, in the same change. A version above the one on npm goes out as written.
- **The changelog entry** lists the subjects of the commits since the last version. To write it yourself, add a `## Unreleased` section to `CHANGELOG.md`; the workflow gives it the version and the date.

After the publish the workflow commits the version and the entry to `main` and tags the commit `pi-background-agents@<version>`. A change to tests or `media/` alone publishes nothing.

Changes are listed in the [changelog](https://github.com/adamjuhasz/Claire/blob/main/packages/background-agents/CHANGELOG.md).

## License

[MIT](https://github.com/adamjuhasz/Claire/blob/main/packages/background-agents/LICENSE)

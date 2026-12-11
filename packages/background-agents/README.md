# pi-background-agents

Background agents for [Pi](https://pi.dev). An agent starts others that work while it goes on. It can redirect them and ask them things mid-work, and they can tell it things and ask it things. When one is done it reports and goes idle with its history. A message an hour later starts a new loop on that history, the same as a person typing into a normal agent loop.

That is the difference from a subagent, which is a task handed off and a result handed back.

The full design is in [SPEC.md](SPEC.md). It is not published yet.

## Where it stands

| Part | State |
| --- | --- |
| The core, on [`@earendil-works/pi-durable`](https://github.com/earendil-works/pi/tree/main/packages/durable) | Built and tested. A program built on the library can use it today. |
| The bridge for the Pi terminal agent (`pi install`) | Not built yet. See [What is left](#what-is-left). |

## Tools

The spawner gets six:

| Tool | Input | What it does |
| --- | --- | --- |
| `background_agent_spawn` | `name`, `task`, `type?`, `tools?`, `model?` | Starts an agent and returns at once. `tools` can only narrow what it would get. |
| `background_agent_send` | `name`, `message`, `mode?`, `reply_to?` | Sends a message. An idle agent starts a new loop on it. |
| `background_agent_wait` | `names?`, `seconds?` | Returns when something from an agent is waiting, or nobody is working, or time is up. Stops nothing. |
| `background_agent_status` | `name?` | What each agent is doing right now. Asks the agent nothing. |
| `background_agent_read` | `name`, `offset?`, `limit?` | The agent's latest answer in pages, for a report that was cut. |
| `background_agent_stop` | `name` | Ends the agent's current work. It keeps what it knows and can be sent to again. |

`mode` is named as Pi names it: `steer` (default) lands after the tool round the agent is in, `follow_up` after its current answer, and `interrupt` now, stopping the current work first.

A background agent gets two:

| Tool | Input | What it does |
| --- | --- | --- |
| `background_agent_note` | `message` | Tells the spawner something. The agent carries on. |
| `background_agent_ask` | `question` | Asks the spawner and waits. The answer is the tool's result. |

A question gets an id (`q1`). The spawner answers with `background_agent_send` and `reply_to`. A plain message to an agent that waits on a question is taken as the answer. An interrupt withdraws the question.

An agent is not offered the spawner's six, so agents do not start their own.

## What reaches the spawner

```
[background agent <name> done] <the answer>
[background agent <name> note] <text>
[background agent <name> asks <id>] <question>
[background agent <name> failed: <reason>]
```

Each arrives as a steer: a spawner at work sees it after its tool round, and an idle one starts a turn on it. `readLine` parses the first line for a UI. A "done" report carries the answer up to `reportChars`. A longer one is cut, says so, and names the offset to read from.

## Use on Pi Durable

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
| `tools` | The only tools it gets. Left out: the spawner's. |
| `model`, `thinking` | Left out: the spawner's. |
| `context` | `fresh` (default): it sees only its task. `fork`: it starts with a copy of the spawner's conversation. Only a type can ask for a fork. |

For a host: `statusOf` gives each agent's state as data, `usageOf` what each has spent, and `drain` ends a session.

## How it holds together

It follows two of Pi Durable's own examples (`packages/durable/test/examples`): persistent background subagents (22), and a tool that waits for a person (43).

- An agent's conversation is owned by a background task of the spawner's conversation. A background task is a boundary: the spawner's aborts and its waits for idle stop there, so the agent outlives the spawner's turns.
- One background task per message takes a place to work, carries the message, waits for the answer and reports it. Every submission has a request id, so across a restart the agent gets the message once and the spawner the report once.
- A question parks the agent's tool call on a signal. Nothing runs while it waits, and it waits across a restart. The spawner's answer is delivered to that call.
- The list of agents, the places to work, the questions and who started whom are documents beside the transcripts, changed in the same commits.

## What is left

- **The terminal bridge.** A Pi extension that opens a store for the Pi session, runs this core in it, and adds a widget, a `/background-agents` command, agent types from Markdown files, and cost reporting. In its first release an agent gets Pi's built-in tools only, not tools from other extensions or MCP servers.
- **`wait` holds a process.** It polls ten times a second while it waits. Parking it on a signal, as `ask` does, would let a host with no long-lived process sleep.
- **What a real model does.** The tests use a scripted model. They show the machinery. Whether a model spawns, waits, asks and redirects well is for a run with a real one.
- **Publishing.** A changelog, a public repository, and a yes.

## Tests

```sh
pnpm --filter pi-background-agents test
```

They run a real Pi Durable harness with a scripted model, and hold agents in the middle of their work to look at what is true at that moment. Among them: three work at once; a steer is the next thing an agent sees after its tool; a note reaches the spawner while the agent still works; a question holds an agent until it is answered, and stays open across a restart on file storage; a later message starts a new loop on the same history; a type narrows tools and can fork the spawner's conversation; work past the limit waits its turn; a long report is cut and read in pages; at a session's end one agent finishes and the other is paused and later carried on.

## License

MIT

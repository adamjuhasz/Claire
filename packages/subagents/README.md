# @claire/subagents

Background subagents for an agent on [Pi Durable](https://github.com/earendil-works/pi/tree/main/packages/durable). One agent, the spawner, starts others with a task each. They work at the same time. Both sides can reach the other while the work is going on, so the spawner can redirect a subagent or ask how far it is without stopping it.

It is one extension with two tools. Nothing here knows the browser, the rules or the product. It is not wired into the agent's sessions yet: see [What is left](#what-is-left).

## What it gives

| Need | How |
| --- | --- |
| Several subagents at once | `subagent` with `action: "spawn"`. Each is a conversation of its own, started as a copy of the spawner's agent. A spawn returns at once and the subagent works in the background. Up to `most` per conversation (default 8). |
| Redirect one mid-work | `action: "send"`. The message is a steer: it reaches the subagent after the tool round it is in, before its next model request. `followUp: true` holds it until the subagent has answered. |
| See what one is doing now | `action: "status"`. It reads the subagent's live state and asks it nothing: tool rounds so far, the tool it is in, the last words it is writing, messages waiting for it. |
| Ask one a question mid-work | `send` the question. The subagent answers through `tell_spawner` and carries on, or answers at the end. |
| Hear from one mid-work | The subagent calls `tell_spawner`. The message reaches the spawner at once. |
| Get the result | Each answer is reported to the spawner as a message. Several messages that end in one answer are reported once. |
| Have nothing else to do | `action: "wait"` returns as soon as something from a subagent is waiting for the spawner, or no subagent is working, or its seconds are up. |
| End one | `action: "stop"` ends its current work and drops its queued messages. It can be sent to again. |

Everything a subagent sends its spawner starts with `[subagent <name> answered]`, `[subagent <name> says]` or `[subagent <name> failed: ...]`, and arrives as a steer. A spawner at work sees it after its current tool round. An idle one starts a turn on it. So a spawner that calls `wait` gets the answer inside the same turn, which is what a session that runs one request to its end needs.

A subagent is not offered `subagent`, so subagents do not start their own.

## Use

```ts
import { createRegistry, Harness } from "@earendil-works/pi-durable";
import { subagents } from "@claire/subagents";

const { extension, spawnerTools } = subagents({ most: 6 });
const registry = createRegistry();
registry.install(extension);
const harness = await Harness.open(storage, { models, registry }, context);
// `spawnerTools` keeps the subagent's own tool away from the spawner.
const root = await harness.root(context, { agent: { model, tools: spawnerTools } });
```

`subagents(options)`:

| Option | Default | |
| --- | --- | --- |
| `most` | 8 | The most subagents one conversation may have. |
| `model` | the spawner's | The model subagents run on. |
| `instructions` | its name, whose requests it answers, how to reach its spawner | What a subagent is told about itself. |
| `maxWaitSeconds` | 600 | The longest one `wait` may last. |

## How it holds together

It follows Pi's own example of persistent subagents (`packages/durable/test/examples/22-subagent-background.ts`), and keeps its guarantees.

- A subagent's conversation is owned by a background task of the spawner's conversation. A background task is a boundary: the spawner's abort and its waits for idle stop there, so a subagent outlives the spawner's turns. A host can still stop everything with `abort({ background: true })`.
- One background task per message carries it to the subagent, waits for the answer and reports it. Tasks are durable and every submission has a request id, so after a restart the subagent gets the message once and the spawner gets the report once.
- The spawner's list of subagents and each subagent's note of who started it are documents beside the transcripts, changed in the same commits.

Added to the example: `tell_spawner`, the live look in `status`, `wait`, the limit, and reports that arrive as steers.

## Why not a package from pi.dev

The [pi packages](https://pi.dev/packages?name=Subagent) for subagents are extensions for the Pi coding agent: each needs `@earendil-works/pi-coding-agent`, and most need its terminal UI. Our agent runs on `@earendil-works/pi-durable`, the library under it, with another extension API. So none installs here. What they show is which designs work, and the ones closest to our need (`@gotgenes/pi-subagents`, `@narumitw/pi-subagents`, `pi-subagent-manager`) all have the same parts as this package: background runs, a limit on how many at once, steering a running one, and a line from the child back.

## What is left

- **The agent's sessions.** `runSession` in `@claire/agent` runs one request to its end and closes. To use subagents it has to install this extension, and it has to stop the subagents when the session ends.
- **A browser each.** The browser tools of a session are bound to one browser. Subagents that browse at the same time each need their own, which the session has to give them. Until then a subagent is good for work that needs no browser.
- **What a real model does.** The tests use a scripted model. They show the machinery. Whether a model spawns, waits and redirects well is for a run with a real one.

## Tests

```sh
pnpm --filter @claire/subagents test
```

They run a real Pi Durable harness in memory with a scripted model, and hold subagents in the middle of their work to look at what is true at that moment: three are working at once; a steer is queued for a subagent inside a tool and is the next thing it sees; a subagent's own message reaches the spawner while the subagent is still working; a waiting spawner answers with the subagent's result in the same turn; a stopped subagent reports nothing.

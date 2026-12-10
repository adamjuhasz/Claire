# @claire/workflow

A small workflow engine: enough of Temporal for a process that runs for weeks, waits on mail and people, and must survive a restart. No server, no dependencies. State is one SQLite file (`node:sqlite`).

Nothing in here knows about EDD or browsers. The EDD process is in [`@claire/edd-process`](../edd-process); [`apps/orchestrator`](../../apps/orchestrator) runs it.

## A workflow is code, replayed

```ts
import { defineWorkflow, WorkflowEngine } from "@claire/workflow";

type Activities = {
  "claim.file": (input: { name: string }) => { claimId: string };
  "person.tell": (input: { text: string }) => void;
};

const leave = defineWorkflow<{ name: string }, { claimId: string }, Activities>({
  name: "leave",
  startOn: [{ event: "leave.requested", input: (event) => event.payload as { name: string } }],
  signals: { "mail.received": "mail" },        // event type -> signal name
  async run(ctx, input) {
    const { claimId } = await ctx.activity("claim.file", { name: input.name }, { retries: 1 });
    const got = await ctx.waitFor(["mail"], { forMs: 14 * 86_400_000 });
    if (got.kind === "timeout") {
      await ctx.askHuman<string>({ kind: "decision", question: "No decision after two weeks. Call EDD?" });
    }
    await ctx.activity("person.tell", { text: `Filed as ${claimId}.` });
    return { claimId };
  },
});

const engine = new WorkflowEngine({ store: "data/workflows.sqlite", workflows: [leave], activities });
await engine.recover();                        // after a process restart
engine.runLoop();                              // fire timers and retries as they come due
await engine.ingest({ type: "leave.requested", subject: "maya", payload: { name: "Maya" } });
```

Every request a workflow makes through `ctx`, and its result, goes into the run's history. When something happens to the run (an activity ends, a timer fires, a signal arrives, the process starts again) the function runs again from the top, and the engine answers its requests from the history until it reaches the first one with no answer yet. So the function always arrives where it left off, with its local variables as they were.

That holds only if the function makes the same requests in the same order each time. Workflow code must not read the clock, draw random numbers or do I/O. It uses `ctx.now()` and `ctx.id()`, and puts everything else in an activity. A replay that asks for something other than what the history holds fails the run.

## The parts

- **Activities** do the side effects. They run at least once and retry with a doubling wait, so they must be safe to repeat.
- **Timers** (`ctx.sleep`, `ctx.sleepUntil`) and **signals** (`ctx.waitFor`) are durable: they survive a restart.
- **Questions to a person** (`ctx.askHuman`) pause the run until someone answers through `engine.answer`.
- **Events** are the one way the world reaches a run. `engine.ingest` stores every event, drops one it has seen before, and uses it to start a run, signal a run, or take a failed run up again.
- **The clock** comes from the caller. A test or a simulated world passes its own and calls `tick()` after moving it, so an 80-day process runs in seconds.

`src/engine.ts` documents the full engine API: `start`, `retry`, `restart`, `cancel`, `humanRequests`, `recover`, `idle` and the read calls.

## What it is not

One process, one SQLite file, no workers on other machines, no versioning of workflow code beyond a number stored with each run. The shape (definitions, activities, signals, history) is Temporal's, so a move to it later would be a port, not a redesign.

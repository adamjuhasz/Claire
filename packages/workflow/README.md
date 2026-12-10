# @claire/workflow

A small workflow engine: enough of Temporal for a process that runs for weeks, waits on mail and people, and must survive a restart. No server, no dependencies. State is one SQLite file (`node:sqlite`).

Nothing in here knows about EDD or browsers. The EDD process is in [`@claire/edd-process`](../edd-process); what runs it is [`apps/orchestrator`](../../apps/orchestrator).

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
  retryOn: ["operator.retry"],
  async run(ctx, input) {
    const { claimId } = await ctx.activity("claim.file", { name: input.name }, { retries: 1 });
    const got = await ctx.waitFor(["mail"], { forMs: 14 * 86_400_000 });
    if (got.kind === "timeout") {
      const answer = await ctx.askHuman<string>({ kind: "decision", question: "No decision after two weeks. Call EDD?" });
      ctx.log("asked about the delay", { answer });
    }
    await ctx.activity("person.tell", { text: `Filed as ${claimId}.` });
    return { claimId };
  },
});

const engine = new WorkflowEngine({
  store: "data/workflows.sqlite",              // or ":memory:"
  workflows: [leave],
  activities: {
    "claim.file": async (input, actx) => ({ claimId: "DI-1" }),
    "person.tell": async (input) => undefined,
  },
});
await engine.recover();                        // after a process restart
engine.runLoop();                              // fire timers and retries as they come due
await engine.ingest({ type: "leave.requested", subject: "maya", payload: { name: "Maya" } });
```

Every request a workflow makes through `ctx`, and its result, goes into the run's history. When something happens to the run (an activity ends, a timer fires, a signal arrives, the process starts again) the function runs again from the top, and the engine answers its requests from the history until it reaches the first one with no answer yet. So the function always arrives where it left off, with its local variables as they were.

That holds only if the function makes the same requests in the same order each time. Workflow code must not read the clock, draw random numbers or do I/O. It uses `ctx.now()` and `ctx.id()`, and puts everything else in an activity. A replay that asks for something other than what the history holds fails the run with a `NonDeterminismError`.

## What a workflow can do

| Call | Does |
| --- | --- |
| `ctx.activity(name, input, { retries, backoffMs, timeoutMs })` | Runs side effects outside the workflow. At least once; retried with a doubling wait. Throws `ActivityError` when every attempt failed. |
| `ctx.sleep(ms)`, `ctx.sleepUntil(at)` | A durable timer. |
| `ctx.waitFor(signals, { until, forMs })` | The next of the named signals, or a timeout. Signals that came while the workflow was busy are kept and handed out in order. |
| `ctx.askHuman(question, { until, forMs })` | Pauses until a person answers through `engine.answer`. |
| `ctx.now()`, `ctx.id()`, `ctx.log()` | Replay-safe clock, ids and records. |

An activity gets a context too: `runId`, `subject`, `attempt`, `callId` (the same for every attempt of one call, and after a restart), `now()`, `events(filter)` to read ingested events, `askHuman` to put a question to a person from inside the activity, and `log`. Throw `NonRetryableError` from an activity to fail it without further attempts.

## Events from outside

`engine.ingest({ id?, type, subject, payload, at? })` is the one way the world reaches a run.

- An event whose `id` was seen before is dropped, so a mail poller or a webhook may send it twice.
- `startOn` on a definition: the event starts a run. One run per subject by default; `runId`, `ifRunning` and `ifEnded` change that.
- `signals`: the event reaches runs with the same subject as a signal.
- `retryOn`: the event takes a failed run up again from where it failed.

Every event is stored, whether or not a run wanted it. An activity can read them later: this is how a browser session finds the sign-in code that was mailed while it worked.

## Running, restarting, people

| Engine call | Does |
| --- | --- |
| `start(workflow, { subject, input, runId? })` | Starts a run directly. |
| `retry(runId)` | Takes a failed run up again where it failed. The failed activity gets a fresh set of attempts. |
| `restart(runId, { input? })` | Begins a run again from the top, as a new execution. The old history stays. |
| `cancel(runId)` | Ends a run and closes its open questions. |
| `signal(runId, name, payload)` | A signal without an event. |
| `humanRequests({ status, runId })`, `answer(id, answer, by?)` | The questions waiting for a person, and how one is answered. |
| `tick()`, `nextWakeAt()`, `runLoop()`, `stopLoop()` | Timers and retries. `tick` does what is due now; `runLoop` calls it on an interval. |
| `recover()` | After a process restart: picks every running run and unfinished activity up again. |
| `idle()` | Resolves when nothing more can happen until time moves, an event arrives or a person answers. |
| `run`, `runs`, `history`, `events` | Read access. |

`onEvent` in the options receives what the engine does as it happens: runs started and ended, activities started, retried and failed, timers, signals, questions and answers.

## Time

The engine takes its clock from `options.clock`. In production that is the real clock. A test, or a simulated world, passes its own and calls `tick()` after moving it: an 80-day process then runs in seconds, with every timer firing in order. `tests/engine.test.ts` does this throughout.

## What it is not

One process, one SQLite file, no workers on other machines, no versioning of workflow code beyond a number stored with each run. Activities run at least once, so they must be safe to repeat or say so in their result. That is the "just enough" for this repo; the shape (definitions, activities, signals, history) is Temporal's, so a move to it later would be a port, not a redesign.

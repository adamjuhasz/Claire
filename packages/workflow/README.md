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

That holds only if the function makes the same requests in the same order each time. Workflow code must not read the clock, draw random numbers or do I/O. It uses `ctx.now()` and `ctx.id()`, and puts everything else in an activity. `ctx.execution` says which time through the run this is: 1, and one more after each restart. A replay that asks for something other than what the history holds fails the run.

## The parts

- **Activities** do the side effects. They run at least once and retry with a doubling wait, so they must be safe to repeat.
- **Timers** (`ctx.sleep`, `ctx.sleepUntil`) and **signals** (`ctx.waitFor`) are durable: they survive a restart.
- **Questions to a person** (`ctx.askHuman`) pause the run until someone answers through `engine.answer`.
- **Events** are the one way the world reaches a run. `engine.ingest` stores every event, drops one it has seen before, and uses it to start a run, signal a run, or take a failed run up again.
- **The clock** comes from the caller. A test or a simulated world passes its own and calls `tick()` after moving it, so an 80-day process runs in seconds.
- **A seed**, for a test or an eval. `engine.snapshot()` gives the engine's whole state as plain data. A new engine given that as `seed` (and then `recover()`) goes on from there: a run can be brought to a point once and many trials started from it. `ids: seededIds(n)` makes the one value the engine makes up, the id of an event that came without one, repeat from a number.

## Steps, and the loop step

A process is an ordered set of steps. `ctx.step("file-claim")` marks where a run is; the run shows it (`run.step`), so a person can see which part of a months-long process a case is in.

Most steps are plain workflow code. A **loop step** is for the stretch where code cannot list what will happen: a person writes something no branch covers, a notice arrives that nobody has seen. There a model takes turns, and the step stays as durable as the rest:

```ts
import { datesAndAmounts, runLoopStep } from "@claire/workflow";

const ended = await runLoopStep(ctx, {
  name: "await-decision",
  goal: "Follow the claim until the agency decides it.",
  outcomes: { approved: { when: "The agency approved it.", allowed: () => state.approved || "No approval is on record." } },
  settled: () => (state.approved ? "approved" : undefined),      // checked in code before every turn
  facts: () => ({ claim: state.claim }),                          // what the model is shown of the case
  rules: { "first-payable-day": firstPayableDay },                // what it may read
  knowledge,                                                      // what is known of the person: look_up, note_fact
  tasks: { read_inbox: { about: "Read the Inbox.", run: () => ctx.activity("browser.task", readInbox) } },
  tell: { kinds: ["status"], send: (kind, text) => ctx.activity("person.tell", { kind, text }) },
  ask: { audiences: ["person", "operator"], put: (audience, question) => ctx.askHuman({ kind: audience, question }) },
  signals: ["mail", "user_message"],
  timers: () => [{ name: "decision_due", at: state.dueAt, fired: () => void (state.dueAt += 14 * DAY) }],
  budget: { turns: 60, turnsPerWake: 8, until: horizon },
  values: datesAndAmounts("America/Los_Angeles"),
});
```

Something wakes the step: a signal, or one of its timers. The model is shown the goal, the case and the record of the step so far, and picks one of eight tools: `read_rule`, `look_up`, `note_fact`, `run_task`, `tell`, `ask`, `wait`, `finish`. The loop checks the choice, carries it out, writes down the result and gives the model its next turn, until it waits or the step ends.

The model's turn is an activity (`agent.turn`), so its choice goes into the history like any other result. A replay reads the choice back and never asks the model again.

What stays in code, whatever the model picks:

- **The tools are fixed**, and the step says what each may reach: which rules, which tasks, which people, which endings.
- **No made-up values.** A date or an amount the model passes on must be one the step has seen: in the case facts, in what woke it, in a rule's answer, a task's report, an answer or a record it looked up. One the model typed by itself is turned down, with the reason, and it picks again.
- **Filings are held higher.** A task marked `filing` takes no value that rests only on a rule answer too weak to file on. A rule's answer is no stronger than what went into it: one read with a weak value is weak too.
- **Words are read as of when they were written.** "Yesterday" in a signal counts from when the signal came, and in a record that is looked up from the record's own time, however long the step took to get to it. A short date in what the model writes ("12/31") is checked like any other; only a plain fraction ("1/2", "3/4") is let be. The reading is done by [`@claire/dates`](../dates), the same reader the knowledge store uses, so the two agree on what a date is.
- **Endings have conditions**, checked in code. When the record already shows how the step ended (`settled`), it ends without a turn.
- **A budget**: turns for the step, turns for one wake-up, and an end time. No turn is taken past the end time, though a question or a task outlasted it. A step that runs out ends as `out_of_turns` or `out_of_time`; one whose model cannot be reached ends as `no_turn`. The workflow decides what happens then.

Nothing here knows which model takes the turn or what the process is about. Whoever runs the engine supplies the turn; the process supplies the step.

`src/engine.ts` documents the full engine API: `start`, `retry`, `restart`, `cancel`, `humanRequests`, `recover`, `idle` and the read calls.

## What it is not

One process, one SQLite file, no workers on other machines, no versioning of workflow code beyond a number stored with each run. The shape (definitions, activities, signals, history) is Temporal's, so a move to it later would be a port, not a redesign.

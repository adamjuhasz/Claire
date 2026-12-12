# @claire/edd-process

California EDD's leave benefits as workflows for [`@claire/workflow`](../workflow): what to do, in which order, when to wait, and what to tell the person. The knowledge of EDD's process lives here. The browser agent gets none of it; it gets one [task](../browser-task) at a time.

```ts
import { EDD_WORKFLOWS, LEAVE_REQUESTED, mailEvent, userMessageEvent } from "@claire/edd-process";

const engine = new WorkflowEngine({ store, workflows: EDD_WORKFLOWS, activities });
await engine.ingest({ type: LEAVE_REQUESTED, subject: "maya", payload: { kind: "maternity", site: { startUrl }, facts } });
await engine.ingest(mailEvent("maya", mail));                       // each piece of her mail
await engine.ingest(userMessageEvent("maya", { text: "She's here!" }));
```

## The workflows

| Workflow | Does |
| --- | --- |
| `edd.maternity-leave` | Pregnancy disability, then bonding, for one mother. Weeks to months. |
| `edd.bonding-leave` | Paid Family Leave bonding alone: a father, an adoptive or foster parent. |
| `edd.single-task` | One browser task to its report, with the engine's retries. |

The maternity workflow, in outline:

1. `file-disability-claim` (code). File the Disability Insurance claim. Tell her the receipt number and what happens next.
2. `await-disability-decision` (a loop step). Until EDD decides, a model runs the wait. Mail, a message from her or a timer wakes it; it reads the Inbox, checks the claim, reports the delivery, answers her, or brings in an operator. The fixed code still acts on every notice it knows, and ends the step when the decision is on record.
3. `follow-claims` (code). Act on each notice: an extension, the final payment, a request for information. When disability ends, file the New Mother bonding form on the first day the site accepts it. The bonding decision ends the run.

With `agent: false` in the request, step 2 runs as fixed code with the triage model for free text. That is also what takes over when the model gives the step up, runs out of turns or cannot be reached: an operator is told, and the code carries on.

The bonding workflow waits for the first day of leave, files with the document that proves the relationship, then follows the claim to its decision the same way.

## Where the judgment is

Four kinds of decision, kept apart:

- **Rules in code**: the order of the steps, every deadline, every message the process sends itself. Deterministic, tested, replayed. Dates and amounts come from the rule records in [`@claire/edd-rules`](../edd-rules), never from a model.
- **A model in a loop step** (the `agent.turn` activity), for the stretch no code can list. It picks among the step's tools; code checks each choice. It cannot send EDD a date of birth or a type of delivery she did not write herself, name an amount nobody gave it, or end the step as approved without an approval on record. With each message of hers it is shown the dates the process read from her words (`datesInHerWords`): "yesterday" is a date she gave, counted from the day she wrote (not the day the process got to her message, which can be days later), so the model need not ask for it again. A weekday alone gives none, and the model has to ask.
- **A model that sorts text** (the `triage` activity), in the fixed code path: it picks one of the branches the workflow offers, or says it is not sure. It cannot invent a branch.
- **A person**, when a model is not sure or a step failed for good. A question goes to the person whose leave it is, or to an operator.

The browser agent decides none of this. The model in the loop decides what happens next in a case; the browser agent it sets to work can be a lighter model.

## What is known about the person

The process keeps a [knowledge store](../knowledge) in two layers (`src/knowledge.ts`):

- **Records** are written at the edge, never by a workflow. What reaches the engine becomes a record as it is ingested: the intake file, each message she writes, each answer to a question, each piece of mail (`recordIngested`). What a browser session read off the site becomes a record when the session ends: each notice in the Inbox, each look at a claim (`capturing`). A sign-in code or sign-in link is not kept, whether it came by mail or someone typed it as an answer. The engine's own store is the durable copy of what came in: `reconcileRecords(knowledge, engine)` writes any record the knowledge store missed (a failed write, a stop between the two), and the orchestrator calls it when it starts.
- **The profile** is derived from them: the fields of the intake file, what EDD's notices state about a claim, what the process read from her words about the birth, and what the loop step's model noted from her words, with the quote to show for it. Every fact names the records it comes from, one or more, and the store keeps none that does not. The facts about the birth name each piece of her writing they were read from: her message, and her answer when she was asked for the date or the type. When the model has already noted one of them with the words it stands in, that fact stays and the process adds no looser one over it.

A date in the profile is always ISO 8601 with California's offset in it (`EDD_TIME_ZONE`), however the record wrote it: the intake file's "11/02/2026" is kept as `2026-11-02T00:00:00-08:00`, the start of that day there. The store does this, for every fact (see [its rules](../knowledge)). The process names the facts it knows to be days (`isDay`: the due date, the last day worked, the date of birth and the like), and those hold a date or are not kept. When the model notes "yesterday" from her message, the fact holds the day counted from when she wrote, with a note of the words it was read from, and the model is told what was kept ("Noted as ..."). Words that name no day ("Saturday night") are turned down, and the model has to ask her.

The loop step reads her profile and the list of records on every turn, can read one record in full (`look_up`), and can add a fact only with a record and words that record holds (`note_fact`). What the step itself does (its turns, its tasks, what it told whom) is activity: it stays in the run's history and is never a record.

Each fact has a level by its name (`eddLevel`): `secret` for passwords, security answers and identity or account numbers, `private` for the rest of the login, `open` for everything else. A model is shown only what is open. With a sealer (`eddKnowledge({ sealer })`) what is private or secret is sealed where it is kept. Browser tasks still build from the request's facts file; moving them onto the profile is the next step.

## What a caller supplies

The workflows need these activities done for them: `browser.task` (run one task to its report), `user.notify` (tell the person something), `triage`, `agent.turn` (a model's turn in a loop step), and the three `knowledge.*` activities over a store (`knowledgeActivities`). `src/activities.ts` has their types; [`apps/orchestrator`](../../apps/orchestrator) supplies all of them, and feeds the store.

A test or an eval can begin both stateful parts from a seed (`src/seed.ts`): `ProcessSeed` holds a number for the engine's event ids, an engine state and the knowledge store's records. `snapshotProcess(engine, knowledge)` takes one.

The world reaches a run through events: `leave.requested` starts one, `mail.received` and `user.message` wake it. `src/events.ts` lists them all.

## Tests

`pnpm test` runs the workflows against scripted activities and a clock the test moves. The loop step is tried with scripted and real models in the [loop eval](../../evals/edd#the-loop-eval). [`evals/edd/tests/workflow.test.ts`](../../evals/edd/tests/workflow.test.ts) runs the maternity workflow against the simulated site for 80 days and grades the result.

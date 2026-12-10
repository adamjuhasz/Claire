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

1. File the Disability Insurance claim. Tell her the receipt number and what happens next.
2. Wait. Mail from EDD, a message from her, or a timer wakes the run, which then reads the SDI Online Inbox or checks the claim.
3. Act on each notice: the benefit amount, a denial, a request for information, a rejected document.
4. When she says the baby is born, report the delivery on the claim.
5. When disability ends, file the New Mother bonding form on the first day the site accepts it.
6. The bonding decision ends the run.

The bonding workflow waits for the first day of leave, files with the document that proves the relationship, then follows the claim to its decision the same way.

## Where the judgment is

Three kinds of decision, kept apart:

- **Rules in code**: every step, deadline and message. Deterministic, tested, replayed.
- **A model inside the engine** (the `triage` activity), for text no rule covers: a message from the person, a notice of an unknown kind. It picks one of the branches the workflow offers, or says it is not sure. It cannot invent a branch.
- **A person**, when the model is not sure or a step failed for good. A question goes to the person whose leave it is, or to an operator.

The browser agent decides none of this.

## What a caller supplies

The workflows need three activities done for them: `browser.task` (run one task to its report), `user.notify` (tell the person something) and `triage`. `src/activities.ts` has their types; [`apps/orchestrator`](../../apps/orchestrator) supplies all three.

The world reaches a run through events: `leave.requested` starts one, `mail.received` and `user.message` wake it. `src/events.ts` lists them all.

## Tests

`pnpm test` runs the workflows against scripted activities and a clock the test moves. [`evals/edd/tests/workflow.test.ts`](../../evals/edd/tests/workflow.test.ts) runs the maternity workflow against the simulated site for 80 days and grades the result.

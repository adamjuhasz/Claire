# @claire/edd-process

California EDD's leave benefits as workflows for [`@claire/workflow`](../workflow): what to do, in which order, when to wait, and what to tell the person. This is where the knowledge of EDD's process lives. The browser agent gets none of it; it gets one [task](../browser-task) at a time.

```ts
import { EDD_WORKFLOWS, LEAVE_REQUESTED, mailEvent, userMessageEvent } from "@claire/edd-process";

const engine = new WorkflowEngine({ store, workflows: EDD_WORKFLOWS, activities });
await engine.ingest({ type: LEAVE_REQUESTED, subject: "maya", payload: { kind: "maternity", site: { startUrl }, facts } });
await engine.ingest(mailEvent("maya", mail));                       // each piece of her mail
await engine.ingest(userMessageEvent("maya", { text: "She's here!" }));
```

## The workflows

| Workflow | Started by | Does |
| --- | --- | --- |
| `edd.maternity-leave` | `leave.requested`, kind `maternity` | Pregnancy disability, then bonding, for one mother. Weeks to months. |
| `edd.bonding-leave` | `leave.requested`, kind `bonding` | Paid Family Leave bonding alone: a father, an adoptive or foster parent. |
| `edd.single-task` | `task.requested` | One browser task to its report, with the engine's retries. For a task asked for by itself. |

### Maternity, step by step

1. **File the Disability Insurance claim** (task `sdi.file_disability_claim`). Tell her the receipt number, that her doctor must now certify, and, if the claim is more than 49 days after her first day off work, that it is late and what follows from that. The site says nothing about lateness at filing; the workflow works it out from the dates.
2. **Wait for EDD.** The run sleeps until mail arrives, she writes, or a timer comes due:
   - Mail from EDD: read the SDI Online Inbox (`sdi.read_inbox`) and act on each message.
   - No decision after 14 days: look at the claim (`sdi.check_claim`) and tell her what it is waiting on, most often the doctor.
   - Nothing for 21 days: read the Inbox anyway.
3. **Act on each notice.** Fixed rules sort Inbox messages by form number and subject (`src/notices.ts`): the Notice of Computation (DE 429D) with the weekly amount, a denial (DE 2517), a request for information, a changed disability period, the final payment, the New Mother form (DE 2501FP), a rejected document. Each has its step and its message to her.
4. **She says the baby is born.** Report the delivery date and type on the claim (`sdi.report_delivery`). If her message leaves out the date or the type, ask her.
5. **Bonding.** When the final disability payment brings the New Mother form, wait for the day after disability ends (the site refuses the form earlier), then file it (`sdi.file_new_mother_bonding`).
6. **The bonding decision** (DE 429DF) ends the run.

The run also ends on a denial, or at a horizon of 300 days.

### Bonding alone

Wait for the first day of leave if it has not come (the site refuses a claim before it), file with the document that proves the relationship (`sdi.file_bonding_claim`), then follow the claim to its decision as above. A rejected document goes to the person with what EDD said was wrong with it.

## Where the judgment is

Three kinds of decision, kept apart:

- **Rules in code**: every step above, every deadline, every message. Deterministic, tested, replayed.
- **A model inside the engine** (`triage` activity) for text no rule covers: a message from the person, an Inbox notice of an unknown kind, mail from someone other than EDD. It gets the text, where the process stands, and the branches the workflow can take. It picks one branch or says it is not sure, and can pull named facts out of the text (a delivery date). It cannot invent a branch.
- **A person**, when the model is not sure or a step failed for good. Questions carry an audience: `person` (the one whose leave it is: a missing fact, a sign-in code that never came) or `operator` (someone who runs the service: a task that failed twice, a notice nobody recognises).

The browser agent decides none of this. `doTask` (`src/steps.ts`) wraps each task: a `missing_information` report becomes a question to the person and a second run with the answer among the facts; a failing site means an hour's wait and one more try; no report at all goes to an operator.

## Activities

The workflows need three things done for them (`src/activities.ts`). Whoever runs them supplies these; [`apps/orchestrator`](../../apps/orchestrator) does.

| Activity | Input | Result |
| --- | --- | --- |
| `browser.task` | `{ task, label }` | `{ outcome, sessions, costUsd }`. Fails when no session ends with a report. |
| `user.notify` | `{ kind, text }` | `{ delivered }` |
| `triage` | `{ text, situation, branches, extract? }` | `{ branch, sure, fields, why }` |

## Events

| Type | Means | Helper |
| --- | --- | --- |
| `leave.requested` | Intake: the person's file and which process. Starts a run. | |
| `mail.received` | Email, text or post that reached the person. | `mailEvent(subject, mail)` |
| `user.message` | The person wrote. | `userMessageEvent(subject, message)` |
| `task.requested` | Run one browser task. | |
| `operator.retry` | Take the person's failed run up again. | |

Mail with a sign-in code or a confirmation link does not wake a workflow. It belongs to the browser session that caused it, which asks for it through `findVerification`.

`personPort(engine, subject)` wraps one person's side of the engine (deliver mail, deliver a message, settle, list and answer their questions) for a harness or a service that should not need to know the engine.

## Tests

`pnpm test` runs both workflows against scripted activities and a clock the test moves: the whole maternity process in order, a late claim, a denial, a request for information, a delivery reported in loose words, a form opened a day early, a failed task, an operator's retry. `gyms/edd/tests/workflow.test.ts` runs the maternity workflow against the simulated site for 80 days and has the gym grade the result.

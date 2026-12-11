# @claire/browser-task

The format of one task for the browser agent, and of the report it ends with. No dependencies.

A task is narrow on purpose. Whatever issues it has already decided what should happen and why. The agent's part is to get it done on the website and say how it went.

```ts
import { checkOutcome, outcomes, type BrowserTask } from "@claire/browser-task";

const task: BrowserTask = {
  kind: "sdi.report_delivery",
  title: "Report the baby's birth on the disability claim",
  goal: "Record the delivery date and type on claim DI-1002003004.",
  rules: ["Change nothing else on the claim."],
  context: { login: { … }, claimId: "DI-1002003004", delivery: { date: "2026-10-26", type: "cesarean" } },
  files: [],
  startUrl: "https://…",
  outcome: outcomes(
    {
      reported: { meaning: "The delivery is now on the claim.", required: ["deliveryDate"] },
      already_reported: { meaning: "The claim already showed a delivery date.", required: ["deliveryDate"] },
    },
    { deliveryDate: { type: "string", format: "date" } },
  ),
};

checkOutcome(task.outcome, { status: "reported", deliveryDate: "2026-10-26", notes: "Saved." });
// { ok: true, outcome } or { ok: false, problems: [...] }
```

## The task

`goal` says what to get done. `rules` say what to hold to. `context` holds the facts to work from: everything the site may ask for should be there, so the agent never has to guess. `files` are on hand for uploads. `outcome` lists the statuses the agent may report and the fields each one needs.

## The report

The report is data, not prose: one status from the task's list, the fields that status calls for, and short notes. A program acts on it; the notes are for a person who reads the record later.

The notes are not a retelling of the work. The agent writes its report long after most pages have left its view, and what it recalls of them is not reliable: in a 100-run eval, six reports said an employer was typed in by hand when the agent had picked it from the site's search. The run keeps an exact record of every action, so the notes are for what that record cannot show: a choice the agent had to make and why, something the site did that was not expected, something left for the person to do, and, when the task was not finished, where it stopped and what the site showed.

Every task has two statuses besides its own:

- `missing_information`: the site asked for something the facts do not give. Nothing was guessed.
- `blocked`: sign-in failed, or the site kept failing or refused.

`checkOutcome` rejects a report that does not fit, and the agent sends a rejected one back to the model. So a session ends with a report that fits, or with none.

## Who uses it

- [`@claire/edd-process`](../edd-process) builds the EDD tasks.
- [`apps/agent`](../../apps/agent) runs a session for a task and returns the report.
- [`evals/edd`](../../evals/edd) grades the report against the site's records.

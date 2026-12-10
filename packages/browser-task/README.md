# @claire/browser-task

The format of one task for the browser agent, and of the report it ends with. No dependencies.

A task is narrow on purpose. Whatever issues it (a workflow, an eval) has already decided what should happen and why. The agent's part is to get it done on the website and say how it went.

```ts
import { checkOutcome, outcomes, type BrowserTask } from "@claire/browser-task";

const task: BrowserTask = {
  kind: "sdi.report_delivery",
  title: "Report the baby's birth on the disability claim",
  goal: "Record the delivery date and type on claim DI-1002003004, so EDD can set the end of the disability period.",
  rules: ["Change nothing else on the claim.", "If the claim already shows a delivery date, change nothing and report that."],
  context: { login: { … }, claimId: "DI-1002003004", delivery: { date: "2026-10-26", type: "cesarean" } },
  files: [],
  startUrl: "https://…",
  outcome: outcomes(
    {
      reported: { meaning: "The delivery is now on the claim.", required: ["deliveryDate"] },
      already_reported: { meaning: "The claim already showed a delivery date. Nothing was changed.", required: ["deliveryDate"] },
    },
    { deliveryDate: { type: "string", format: "date" } },
  ),
};

checkOutcome(task.outcome, { status: "reported", deliveryDate: "2026-10-26", notes: "Saved; the page confirmed it." });
// { ok: true, outcome } or { ok: false, problems: ["deliveryDate is needed with status reported", …] }
```

## The parts of a task

| Field | Holds |
| --- | --- |
| `goal` | What to get done, and what counts as done. |
| `rules` | What to hold to: which form to use, what not to touch, what to do when the site and the facts disagree. |
| `context` | The facts to work from. Everything the site may ask for should be here, so the agent never has to guess or ask. |
| `files` | Files on hand for uploads. |
| `outcome` | The statuses the agent may report, when each applies, and the fields each one needs. |

## The report

The report is data, not prose: one status from the task's list, the fields that status calls for, and a few sentences of notes. A program acts on it; the notes are for a person who reads the record later.

Every task has two statuses besides its own (`outcomes()` adds them):

- `missing_information`: the site asked for something the facts do not give. Nothing was guessed. `missing` names each thing.
- `blocked`: sign-in failed, the site kept failing or refused. `blockedReason` is one of `could_not_sign_in`, `site_error`, `site_refused`, `not_found`, `other`.

`reportSchema(spec)` gives the JSON Schema for a model's tool call. `checkOutcome(spec, value)` checks a report: a known status, the fields that status needs, each field of the right type, dates as `YYYY-MM-DD`. The agent's `report_outcome` tool sends a bad report back to the model with the problems listed, so a task session ends with a report that fits or with none.

## Who uses it

- [`@claire/edd-process`](../edd-process) builds the EDD tasks (`fileDisabilityClaim`, `readInbox`, `reportDelivery`, …).
- [`apps/agent`](../../apps/agent) runs a session for a task and returns the report.
- [`gyms/edd`](../../gyms/edd) serves each scenario's task and grades the report against what the site shows.

/**
 * One browser task as a workflow of its own.
 *
 * The leave workflows hand out tasks as steps of a longer process. This one
 * runs a single task to its report and ends: for a task someone asks for by
 * itself, and for measuring how well a browser agent does a given task. It
 * uses the same `browser.task` activity as the longer workflows, so a task
 * run here is run the way they run it.
 *
 * It asks nobody anything. The report is the result; when no session ends
 * with a report, the run fails, and an operator's retry event picks it up.
 */
import type { BrowserTask } from "@claire/browser-task";
import { defineWorkflow } from "@claire/workflow";
import type { EddActivities, TaskReport } from "./activities.ts";
import { RETRY_REQUESTED } from "./events.ts";

export const TASK_REQUESTED = "task.requested";

export interface SingleTaskInput {
  task: BrowserTask;
  /** A short name for records. Default: the task's kind. */
  label?: string;
  /** Further tries when a session breaks without a report. Default 1. */
  retries?: number;
  /** Wait before the further try, in milliseconds. Default one minute. */
  backoffMs?: number;
}

export const singleTask = defineWorkflow<SingleTaskInput, TaskReport, EddActivities>({
  name: "edd.single-task",
  version: 1,
  startOn: [
    {
      event: TASK_REQUESTED,
      input: (event) => event.payload as SingleTaskInput,
      // Each request is a run of its own: a person can have several tasks asked for.
      runId: (event) => `edd.single-task:${event.subject}:${event.id}`,
    },
  ],
  retryOn: [RETRY_REQUESTED],
  async run(ctx, input) {
    return ctx.activity("browser.task", { task: input.task, label: input.label ?? input.task.kind }, { retries: input.retries ?? 1, backoffMs: input.backoffMs ?? 60_000 });
  },
});

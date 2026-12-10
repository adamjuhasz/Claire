/**
 * Steps both EDD workflows share: run a browser task to an outcome the
 * workflow can act on, tell the person something, ask the person or an
 * operator.
 */
import type { BrowserTask, TaskOutcome } from "@claire/browser-task";
import { ActivityError, type WorkflowContext } from "@claire/workflow";
import type { EddActivities } from "./activities.ts";
import type { Facts } from "./tasks.ts";
import { HOUR_MS } from "./time.ts";

export type Ctx = WorkflowContext<EddActivities>;

/** Who a question is for: the person whose leave it is, or someone who runs the service. */
export type Audience = "person" | "operator";

export function tell(ctx: Ctx, kind: string, text: string): Promise<{ delivered: boolean }> {
  return ctx.activity("user.notify", { kind, text }, { retries: 3, backoffMs: 5 * 60_000 });
}

export function ask(ctx: Ctx, audience: Audience, kind: string, question: string, data: Record<string, unknown> = {}, forMs?: number): Promise<string | undefined> {
  return ctx.askHuman<string>({ kind, question, data: { audience, ...data } }, forMs === undefined ? undefined : { forMs });
}

const yes = (answer: string | undefined): boolean => /\b(retry|again|yes|go ahead|try)\b/i.test(answer ?? "");

/**
 * Run one browser task until it ends in something the workflow can act on.
 *
 * - The agent says a fact is missing: the person is asked, and the task is
 *   run again with the answer among the facts.
 * - The site was failing or sign-in did not work: wait an hour and try once
 *   more.
 * - No session ended with a report at all: an operator is asked whether to
 *   try again.
 *
 * `build` gets the person's answers so far and returns the task. The answers
 * are also put in the task's context here, so a task whose builder passes on
 * only some of the facts still carries them.
 */
export async function doTask(ctx: Ctx, label: string, build: (extra: Facts) => BrowserTask): Promise<TaskOutcome> {
  const answers: Array<{ asked: string; answered: string }> = [];
  let waited = false;
  for (let attempt = 1; ; attempt++) {
    const built = build(answers.length ? { answersFromThePerson: answers } : {});
    const task: BrowserTask = answers.length ? { ...built, context: { ...built.context, answersFromThePerson: answers } } : built;
    let outcome: TaskOutcome;
    try {
      outcome = (await ctx.activity("browser.task", { task, label }, { retries: 1, backoffMs: 10 * 60_000 })).outcome;
    } catch (error) {
      if (!(error instanceof ActivityError)) throw error;
      ctx.log(`${label}: no report`, { error: error.message });
      const answer = attempt <= 2 ? await ask(ctx, "operator", "task_failed", `The browser task "${task.title}" ended without a report, twice: ${error.message} Answer "retry" to run it again, or "stop" to leave this step undone.`, { label }) : undefined;
      if (yes(answer)) continue;
      return { status: "blocked", blockedReason: "other", notes: `No browser session ended with a report: ${error.message}` };
    }
    ctx.log(`${label}: ${outcome.status}`, outcome);
    if (outcome.status === "missing_information" && attempt <= 3) {
      const missing = Array.isArray(outcome.missing) ? (outcome.missing as string[]) : [];
      const asked = missing.join("; ") || outcome.notes;
      const answered = await ask(ctx, "person", "missing_fact", `EDD's website asks for something I don't have from you: ${asked}. What should I enter?`, { label, missing });
      if (answered === undefined) return outcome;
      answers.push({ asked, answered });
      continue;
    }
    if (outcome.status === "blocked" && !waited && (outcome.blockedReason === "site_error" || outcome.blockedReason === "could_not_sign_in")) {
      waited = true;
      await ctx.sleep(HOUR_MS);
      continue;
    }
    return outcome;
  }
}

export const text = (value: unknown): string | undefined => (typeof value === "string" && value.trim() ? value.trim() : undefined);
/**
 * The Claim ID a report gave for one program's claim. An ID that names the
 * other program's claim is dropped: a report on a new bonding claim has come
 * back with the disability claim's ID, and the person must not be told it.
 */
export function claimIdFor(program: "DI" | "PFL", value: unknown): string | undefined {
  const id = text(value);
  if (!id) return undefined;
  return id.toUpperCase().startsWith(program === "DI" ? "PF" : "DI") ? undefined : id;
}
export const number = (value: unknown): number | undefined => (typeof value === "number" && Number.isFinite(value) ? value : undefined);

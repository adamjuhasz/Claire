/**
 * The `browser.task` activity: one browser session per try, for one task.
 *
 * The workflow hands over a task. This starts a fresh agent session for it,
 * with its own folder, so no session sees another's conversation: what a
 * later task needs from an earlier one, the workflow puts in the task. The
 * session ends with a report in the task's format, or the activity fails and
 * the engine decides about another try.
 */
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { runSession, taskMessage, type AgentModel, type BrowserOptions, type PageView, type SessionEvent, type SessionOptions, type SessionResult, type VerificationAnswer, type VerificationRequest } from "@claire/agent";
import { findVerification, MAIL_RECEIVED, type TaskReport, type TaskRequest } from "@claire/edd-process";
import { NonRetryableError, type ActivityContext } from "@claire/workflow";

export interface SessionRecord {
  runId: string;
  subject: string;
  /** The task's short name, such as `file-disability-claim`. */
  label: string;
  kind: string;
  attempt: number;
  /** Where the session's conversation, transcript and pictures are. */
  dir: string;
  startedAt: string;
  endedAt: string;
  result: SessionResult;
}

export interface WorkerOptions {
  model: AgentModel;
  view: PageView;
  /** Folder for session state. Each call of a task gets a sub-folder, each try one below that. */
  stateRoot: string;
  /** Browser settings for one person: cookies, where their files are. */
  browser?: (subject: string) => BrowserOptions | Promise<BrowserOptions>;
  /** Bring in mail that has arrived but is not ingested yet. Called before looking for a sign-in code. */
  syncMail?: (subject: string) => Promise<void>;
  /** How long to look for a code in the person's mail before asking the person, in real milliseconds. Default 20 s. */
  codeWaitMs?: number;
  /** How long the person has to send the code, by the engine's clock. Default 10 minutes. */
  askPersonMs?: number;
  timeZone?: string;
  maxTurns?: number;
  /** Real time one session may take. Default 30 minutes. */
  timeoutMs?: number;
  keepViews?: number;
  recordShots?: boolean;
  /**
   * What to do when the agent itself ends a session with no report (it
   * stopped in plain words, or ran out of turns or time). By default the
   * engine tries the task again, as it does after a technical fault. Set this
   * to count it as the task's final result: for measuring an agent, where a
   * second try would hide the first one's failure.
   */
  noReportIsFinal?: boolean;
  models?: SessionOptions["models"];
  onSession?: (record: SessionRecord) => void;
  onEvent?: (event: SessionEvent, where: { runId: string; label: string; attempt: number }) => void;
}

/** Written into a try's folder when its session has ended, however it ended. */
const ENDED = "ended.json";
const safe = (text: string): string => text.replace(/[^a-zA-Z0-9._-]+/g, "_");
const pause = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Fetches a sign-in code or link for a session from the person's ingested
 * mail. A code that was handed out is not handed out again. If no mail comes,
 * the person is asked for it; that is the only time they are.
 */
export function verificationFromMail(actx: ActivityContext, options: { since: Date; syncMail?: (subject: string) => Promise<void>; waitMs?: number; pollMs?: number; askPersonMs?: number }) {
  const used = new Set<string>();
  const after = options.since.toISOString();
  return async (request: VerificationRequest): Promise<VerificationAnswer> => {
    const deadline = Date.now() + (options.waitMs ?? 20_000);
    for (;;) {
      await options.syncMail?.(actx.subject);
      const found = findVerification(actx.events({ type: MAIL_RECEIVED, subject: actx.subject }), { kind: request.kind, after, used });
      if (found) {
        used.add(found.eventId);
        const by = found.mail.channel === "sms" ? "text message" : found.mail.channel === "postal" ? "post" : "email";
        return { value: found.value, note: `It came by ${by} from ${found.mail.from}.` };
      }
      if (Date.now() >= deadline) break;
      await pause(options.pollMs ?? 1_000);
    }
    actx.log(`no ${request.kind} arrived by mail; asking the person`, request);
    const what = request.kind === "code" ? "a sign-in code" : "a link to confirm";
    const answer = await actx.askHuman<string>(
      {
        kind: request.kind === "code" ? "sign_in_code" : "sign_in_link",
        question: `EDD's website sent ${what}${request.about ? ` (${request.about})` : ""}, and it has not reached me. Please send it to me here as soon as you have it.`,
        data: { audience: "person", kind: request.kind },
      },
      { timeoutMs: options.askPersonMs ?? 10 * 60_000 },
    );
    const value = request.kind === "code" ? /(?<!\d)\d{4,8}(?!\d)/.exec(answer ?? "")?.[0] : /https?:\/\/[^\s"'<>)]+/.exec(answer ?? "")?.[0];
    return value ? { value, note: "The person sent it." } : { note: "It did not arrive by mail, and the person did not send one in time." };
  };
}

export function browserTaskActivity(options: WorkerOptions): (input: TaskRequest, actx: ActivityContext) => Promise<TaskReport> {
  const timeZone = options.timeZone ?? "America/Los_Angeles";
  return async ({ task, label }, actx) => {
    // The call id is the same after a restart of this process, so a session that was cut off is picked up, not begun again.
    const call = join(options.stateRoot, safe(actx.runId), `${safe(actx.callId)}-${safe(label)}`);
    let dir = join(call, `try-${actx.attempt}`);
    // A try that ran to its end is settled. When an operator has the step run again, the engine counts from one once more: that try gets a folder of its own.
    for (let n = 2; existsSync(join(dir, ENDED)); n++) dir = join(call, `try-${actx.attempt}-${n}`);
    const earlierTry = actx.attempt > 1 || existsSync(join(call, "try-1", ENDED));
    mkdirSync(dir, { recursive: true });
    const startedAt = await actx.now();
    const where = { runId: actx.runId, label, attempt: actx.attempt };
    const result = await runSession({
      stateDir: dir,
      sessionId: "task",
      input: taskMessage({ task, now: startedAt, timeZone, earlierTry }),
      task,
      verification: verificationFromMail(actx, { since: startedAt, syncMail: options.syncMail, waitMs: options.codeWaitMs, askPersonMs: options.askPersonMs }),
      model: options.model,
      view: options.view,
      browser: await options.browser?.(actx.subject),
      now: () => actx.now(),
      timeZone,
      maxTurns: options.maxTurns,
      timeoutMs: options.timeoutMs,
      keepViews: options.keepViews,
      recordShots: options.recordShots,
      models: options.models,
      onEvent: (event) => options.onEvent?.(event, where),
    });
    const endedAt = (await actx.now()).toISOString();
    writeFileSync(join(dir, ENDED), JSON.stringify({ endedAt, outcome: result.outcome, reported: result.taskOutcome?.status }, null, 1));
    options.onSession?.({ runId: actx.runId, subject: actx.subject, label, kind: task.kind, attempt: actx.attempt, dir, startedAt: startedAt.toISOString(), endedAt, result });
    if (result.taskOutcome) return { outcome: result.taskOutcome, sessions: actx.attempt, costUsd: result.usage.costUsd };
    const why = result.error ?? `The session ended (${result.outcome}) without a report.${result.message ? ` Its last words: ${result.message.slice(0, 300)}` : ""}`;
    if (options.noReportIsFinal && result.outcome !== "failed") throw new NonRetryableError(why);
    throw new Error(why);
  };
}

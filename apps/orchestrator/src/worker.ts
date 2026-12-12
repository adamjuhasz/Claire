/**
 * The worker: one browser session for one task.
 *
 * Whoever has a task hands it over. This starts a fresh agent session for it,
 * with its own folder, so no session sees another's conversation: what a
 * later task needs from an earlier one is put in the task. The session ends
 * with a report in the task's format, or without one. Every session is
 * recorded: it leaves a video of itself, `session.mp4`, in its folder, unless
 * `recordVideo` is set to false.
 *
 * Two callers use it. A workflow runs it as the `browser.task` activity, and
 * the engine decides about another try when it fails. An eval of one task
 * calls `runTaskSession` itself, with no engine in between.
 */
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { runSession, taskMessage, type AgentModel, type BrowserOptions, type PageView, type SessionEvent, type SessionOptions, type SessionResult, type VerificationAnswer, type VerificationRequest } from "@claire/agent";
import type { BrowserTask } from "@claire/browser-task";
import { findVerification, findVerificationInMail, MAIL_RECEIVED, type MailItem, type TaskReport, type TaskRequest } from "@claire/edd-process";
import { NonRetryableError, type ActivityContext } from "@claire/workflow";

export interface SessionRecord {
  runId: string;
  subject: string;
  /** The task's short name, such as `file-disability-claim`. */
  label: string;
  kind: string;
  attempt: number;
  /** Where the session's conversation, transcript, pictures and video are. */
  dir: string;
  startedAt: string;
  endedAt: string;
  result: SessionResult;
  /**
   * The session's video: the absolute path of `session.mp4` in `dir`. Left
   * out when there is none: the session was not recorded, or the video could
   * not be made, and `result.videoError` then says why. `result.video` has
   * its length and size.
   */
  video?: string;
}

/** Which session this is: the task and the try. */
export interface SessionStart {
  runId: string;
  subject: string;
  label: string;
  kind: string;
  attempt: number;
  dir: string;
}

/** How a session is run, whoever asks for it. */
export interface SessionSettings {
  model: AgentModel;
  view: PageView;
  timeZone?: string;
  maxTurns?: number;
  /** Real time one session may take. Default 30 minutes. */
  timeoutMs?: number;
  keepViews?: number;
  /** Save a picture of the page after every browser action. Default true. A session that is recorded saves them whatever this says. */
  recordShots?: boolean;
  /**
   * Make a video of each session when it ends, however it ends: `session.mp4`
   * in the session's folder. Default true. The pictures it is made from are
   * deleted once it is made. It needs `ffmpeg`; without it the session runs
   * as usual and its pictures stay. `"screen"` records the browser's screen
   * the whole time instead of one picture for each action.
   */
  recordVideo?: boolean | "screen";
  /** With `recordVideo: "screen"`: how many times faster than life the video plays. Default 1. */
  videoSpeed?: number;
  /** Write under each picture of the video what the step did and typed. Default true. False for videos that the people themselves watch: a caption shows a typed password in the clear. */
  videoCaptions?: boolean;
  models?: SessionOptions["models"];
  /** Called before a session begins. The session waits for it. */
  onSessionStart?: (start: SessionStart) => unknown;
  /** Called when a session has ended, however it ended. What follows the session waits for it. */
  onSession?: (record: SessionRecord) => unknown;
  onEvent?: (event: SessionEvent, where: { runId: string; label: string; attempt: number }) => void;
}

export interface WorkerOptions extends SessionSettings {
  /** Folder for session state. Each call of a task gets a sub-folder, each try one below that. */
  stateRoot: string;
  /** Browser settings for one person: cookies, where their files are. */
  browser?: (subject: string) => BrowserOptions | Promise<BrowserOptions>;
  /**
   * Makes a task ready for its session. A caller that keeps secrets out of
   * the engine's store (a password, an identity number) hands tasks over with
   * references in their place, and puts the values back here, the moment
   * before a session needs them. What this returns is what the agent works
   * from. It is not stored by the engine.
   */
  prepare?: (task: BrowserTask, who: { subject: string; runId: string }) => BrowserTask | Promise<BrowserTask>;
  /**
   * The other half of `prepare`: called on what a session hands back (its
   * report, or the reason it has none) before the engine stores it. A caller
   * that put secret values into the task takes them out again here, so a
   * report that repeats one does not carry it into the store.
   */
  conceal?: <T>(value: T, who: { subject: string; runId: string }) => T;
  /** Bring in mail that has arrived but is not ingested yet. Called before looking for a sign-in code. */
  syncMail?: (subject: string) => Promise<void>;
  /** How long to look for a code in the person's mail before asking the person, in real milliseconds. Default 20 s. */
  codeWaitMs?: number;
  /** How long the person has to send the code, by the engine's clock. Default 10 minutes. */
  askPersonMs?: number;
  /**
   * What to do when the agent itself ends a session with no report (it
   * stopped in plain words, or ran out of turns or time). By default the
   * engine tries the task again, as it does after a technical fault. Set this
   * to count it as the task's final result.
   */
  noReportIsFinal?: boolean;
}

export interface TaskSessionOptions extends SessionSettings {
  task: BrowserTask;
  /** The task's short name, for folders and records. */
  label: string;
  /** The session's own folder. A folder that holds a session cut off half way goes on with that session. */
  dir: string;
  runId: string;
  subject: string;
  attempt: number;
  /** A session for this task ran before, so the site may hold work begun. */
  earlierTry?: boolean;
  /** The clock the session goes by. */
  now: () => Date | Promise<Date>;
  browser?: BrowserOptions;
  /** Fetches a sign-in code or link, given when the session began. */
  verification: (since: Date) => (request: VerificationRequest) => Promise<VerificationAnswer>;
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

/**
 * The same from a mailbox read directly, with no engine and no person to
 * ask: when no mail comes in time, the session is told so.
 */
export function verificationFromMailbox(options: { since: Date; mail: () => Promise<MailItem[]>; waitMs?: number; pollMs?: number }) {
  const used = new Set<string>();
  const after = options.since.toISOString();
  return async (request: VerificationRequest): Promise<VerificationAnswer> => {
    const deadline = Date.now() + (options.waitMs ?? 20_000);
    for (;;) {
      const found = findVerificationInMail(await options.mail(), { kind: request.kind, after, used });
      if (found) {
        used.add(found.id);
        const by = found.mail.channel === "sms" ? "text message" : found.mail.channel === "postal" ? "post" : "email";
        return { value: found.value, note: `It came by ${by} from ${found.mail.from}.` };
      }
      if (Date.now() >= deadline) return { note: "Nothing has arrived in the person's mail, and the person cannot be asked." };
      await pause(options.pollMs ?? 1_000);
    }
  };
}

/** Run one session for a task and say how it ended. It does not throw when the session fails: the record says so. */
export async function runTaskSession(options: TaskSessionOptions): Promise<SessionRecord> {
  const timeZone = options.timeZone ?? "America/Los_Angeles";
  const { task, label, dir } = options;
  mkdirSync(dir, { recursive: true });
  const where = { runId: options.runId, label, attempt: options.attempt };
  await options.onSessionStart?.({ ...where, subject: options.subject, kind: task.kind, dir });
  const startedAt = new Date(await options.now());
  const result = await runSession({
    stateDir: dir,
    sessionId: "task",
    input: taskMessage({ task, now: startedAt, timeZone, earlierTry: options.earlierTry ?? false }),
    task,
    verification: options.verification(startedAt),
    model: options.model,
    view: options.view,
    browser: options.browser,
    now: options.now,
    timeZone,
    maxTurns: options.maxTurns,
    timeoutMs: options.timeoutMs,
    keepViews: options.keepViews,
    recordShots: options.recordShots,
    // The product records every task session. Only a caller that says no gets none.
    recordVideo: options.recordVideo ?? true,
    videoSpeed: options.videoSpeed,
    videoCaptions: options.videoCaptions,
    models: options.models,
    onEvent: (event) => options.onEvent?.(event, where),
  });
  const endedAt = new Date(await options.now()).toISOString();
  writeFileSync(join(dir, ENDED), JSON.stringify({ endedAt, outcome: result.outcome, reported: result.taskOutcome?.status }, null, 1));
  const record: SessionRecord = { runId: options.runId, subject: options.subject, label, kind: task.kind, attempt: options.attempt, dir, startedAt: startedAt.toISOString(), endedAt, result, ...(result.video ? { video: result.video.path } : {}) };
  await options.onSession?.(record);
  return record;
}

/** Why a session that ended without a report has none. */
export function noReportReason(result: SessionResult): string {
  return result.error ?? `The session ended (${result.outcome}) without a report.${result.message ? ` Its last words: ${result.message.slice(0, 300)}` : ""}`;
}

/** The `browser.task` activity: one session per try. It fails when a session ends without a report, and the engine decides about another try. */
export function browserTaskActivity(options: WorkerOptions): (input: TaskRequest, actx: ActivityContext) => Promise<TaskReport> {
  return async ({ task, label }, actx) => {
    // The call id is the same after a restart of this process, so a session that was cut off is picked up, not begun again.
    const call = join(options.stateRoot, safe(actx.runId), `${safe(actx.callId)}-${safe(label)}`);
    let dir = join(call, `try-${actx.attempt}`);
    // A try that ran to its end is settled. When an operator has the step run again, the engine counts from one once more: that try gets a folder of its own.
    for (let n = 2; existsSync(join(dir, ENDED)); n++) dir = join(call, `try-${actx.attempt}-${n}`);
    const { result } = await runTaskSession({
      ...options,
      task: options.prepare ? await options.prepare(task, { subject: actx.subject, runId: actx.runId }) : task,
      label,
      dir,
      runId: actx.runId,
      subject: actx.subject,
      attempt: actx.attempt,
      earlierTry: actx.attempt > 1 || existsSync(join(call, "try-1", ENDED)),
      now: () => actx.now(),
      browser: await options.browser?.(actx.subject),
      verification: (since) => verificationFromMail(actx, { since, syncMail: options.syncMail, waitMs: options.codeWaitMs, askPersonMs: options.askPersonMs }),
    });
    const who = { subject: actx.subject, runId: actx.runId };
    const conceal = <T>(value: T): T => (options.conceal ? options.conceal(value, who) : value);
    if (result.taskOutcome) return { outcome: conceal(result.taskOutcome), sessions: actx.attempt, costUsd: result.usage.costUsd };
    const why = conceal(noReportReason(result));
    if (options.noReportIsFinal && result.outcome !== "failed") throw new NonRetryableError(why);
    throw new Error(why);
  };
}

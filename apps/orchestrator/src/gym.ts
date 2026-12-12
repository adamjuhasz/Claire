/**
 * Run a gym episode: a whole leave process through the workflows, or one
 * browser task handed straight to the worker.
 *
 * The gym is the world: its clock is the clock and its mailbox is the
 * person's mail. The browser works the gym's site. What the person asked for
 * and what they answer when asked come from whoever set the episode up (the
 * brief, the user's script): the gym holds neither. Everything a process
 * tells the person is kept, with the simulated time, for the run to be
 * graded on.
 */
import { appendFileSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describeStep, type AgentModel, type PageView, type SessionOptions } from "@claire/agent";
import type { BrowserTask, TaskOutcome } from "@claire/browser-task";
import { eddKnowledge, LEAVE_REQUESTED, mailEvent, personPort, snapshotProcess, type LeaveRequestPayload, type MailItem, type MailPayload, type ProcessSeed } from "@claire/edd-process";
import { enterCookies, GYM_NOTICE_SELECTOR, playEpisode, type AgentMessage, type Episode, type GymClient, type PlayResult, type UserScript } from "@claire/gym-protocol";
import { NonRetryableError, type HumanRequest, type RunInfo, type WorkflowEngine } from "@claire/workflow";
import { createOrchestrator, describeEvent, type SentNotice } from "./orchestrator.ts";
import type { AgentTurnCall } from "./agent.ts";
import type { TriageCall } from "./triage.ts";
import { noReportReason, runTaskSession, verificationFromMailbox, type SessionRecord, type SessionStart } from "./worker.ts";

/** What the person handed over: their facts, their files, where the site is, and the task when there is one defined. */
export interface PersonBrief {
  /** Facts the person gave. A note on where their mailbox is, if any, is left out of what a worker gets. */
  profile: Record<string, unknown>;
  /** Files the person has on hand. `render` gives the bytes. */
  documents: Array<{ name: string; description: string; render(): Uint8Array }>;
  /** Where the browser starts on the site. */
  startUrl: string;
  /** The assignment as one defined browser task. Absent when the assignment is a whole process. */
  job?: BrowserTask;
}

/** Write the files the person has on hand into a folder, for the browser's upload tool. */
export function saveDocuments(brief: PersonBrief, dir: string): void {
  mkdirSync(dir, { recursive: true });
  for (const doc of brief.documents) writeFileSync(join(dir, doc.name), doc.render());
}

/**
 * Intake from a brief. The brief was written for an agent that reads the
 * person's mail itself; here mail is ingested, so the note on where the
 * mailbox is does not go into the person's file.
 */
export function intakeFrom(brief: PersonBrief, kind: LeaveRequestPayload["kind"], timeZone?: string): LeaveRequestPayload {
  const { mailbox: _mailbox, ...facts } = brief.profile;
  return { kind, site: { startUrl: brief.startUrl }, facts, files: brief.documents.map(({ name, description }) => ({ name, description })), timeZone };
}

interface GymHostOptions {
  gym: GymClient;
  episode: Episode;
  /** What the person handed over. */
  brief: PersonBrief;
  /** Folder for the sessions and the records of the run, and for a process the engine's store. */
  outDir: string;
  model: AgentModel;
  view: PageView;
  /** The model that sorts free text. Default: the same as `model`. */
  triageModel?: AgentModel;
  /** The model that takes the turns of a loop step. Default: the triage model. */
  agentModel?: AgentModel;
  timeZone?: string;
  maxTurns?: number;
  sessionTimeoutMs?: number;
  keepViews?: number;
  recordShots?: boolean;
  /** Have each session make a video of itself, `session.mp4` in its folder. Default false: an eval makes its own video, one for the whole trial, from the sessions' pictures. */
  recordVideo?: boolean | "screen";
  /** With `recordVideo: "screen"`: how many times faster than life a session's video plays. Default 1. */
  videoSpeed?: number;
  headless?: boolean;
  /** Let the model see the gym's "this is a simulation" notices. Default false. */
  showGymNotice?: boolean;
  /** Start no more browser sessions once the run has spent this much. */
  maxCostUsd?: number;
  models?: SessionOptions["models"];
  /**
   * What the engine and the knowledge store begin from, beside the site's own
   * seed: the trial's number, a state of the engine, records about the
   * person. The person's subject in both is `person`.
   */
  seed?: ProcessSeed;
  /** Called before each browser session begins. The session waits for it. */
  onSessionStart?: (start: SessionStart) => unknown;
  /** Called when a browser session has ended. The world stands still until it returns. */
  onSessionEnd?: (record: SessionRecord) => unknown;
  onProgress?: (line: string) => void;
}

export interface GymProcessOptions extends GymHostOptions {
  /** Which process the brief asks for. Default maternity. */
  kind?: LeaveRequestPayload["kind"];
  /** The person's part: what they answer when the process asks, and what they say by themselves. */
  user: UserScript;
  /** Simulated time to play until. Default: one sitting at the present time. */
  until?: string;
}

export interface GymProcessResult {
  /** Everything the process told the person, oldest first, with the simulated time. */
  messages: AgentMessage[];
  notices: SentNotice[];
  sessions: SessionRecord[];
  triage: TriageCall[];
  /** Every turn a model took in a loop step. */
  agentTurns: AgentTurnCall[];
  play: PlayResult;
  /** The person's workflow runs as they stood at the end. */
  runs: RunInfo[];
  /** Questions for an operator that nobody answered. */
  operatorQuestions: HumanRequest[];
  /** Where the engine and the knowledge store stood at the end, as a seed another run can begin from. Also written to `process-seed.json`. */
  state: Required<Pick<ProcessSeed, "engine" | "knowledge">>;
  costUsd: number;
  costCapHit: boolean;
}

export interface GymTaskOptions extends Omit<GymHostOptions, "triageModel" | "agentModel"> {
  /** The task to run. Default: the brief's own defined task. */
  task?: BrowserTask;
  /** Sessions to run after one that broke. Default 1. */
  retriesWhenBroken?: number;
  /** How long to look for a sign-in code in the mailbox, in real milliseconds. Default 20 s. */
  codeWaitMs?: number;
}

export interface GymTaskResult {
  task: BrowserTask;
  /** The agent's report. Missing when no session ended with one. */
  outcome?: TaskOutcome;
  /** Why there is no report. */
  error?: string;
  /** True when the last session broke (the model could not be reached, a fault in the host), so the missing report is not the agent's doing. */
  broke: boolean;
  sessions: SessionRecord[];
  costUsd: number;
  costCapHit: boolean;
}

const PERSON = "person";

/** The engine set up for one episode: the gym's clock, the gym's mailbox, the browser on the gym's site. */
async function host(options: GymHostOptions) {
  const { gym, episode } = options;
  const id = episode.id;
  const say = options.onProgress ?? (() => undefined);
  mkdirSync(options.outDir, { recursive: true });
  const filesDir = join(options.outDir, "files");
  saveDocuments(options.brief, filesDir);
  const cookies = await enterCookies(episode);
  const log = join(options.outDir, "process.jsonl");
  // What is recorded has a `kind` of its own (a notice, a step of the world), so the sort of entry goes under another name.
  const record = (entry: string, data: unknown): void => appendFileSync(log, `${JSON.stringify({ entry, ...(data as object) })}\n`);

  const notices: SentNotice[] = [];
  const sessions: SessionRecord[] = [];
  const triage: TriageCall[] = [];
  const agentTurns: AgentTurnCall[] = [];
  const spend = { usd: 0, capHit: false };
  /** Note what was spent, and whether that reaches the cap. */
  const spent = (usd: number): void => {
    spend.usd += usd;
    if (options.maxCostUsd !== undefined && spend.usd >= options.maxCostUsd) spend.capHit = true;
  };
  const now = async (): Promise<Date> => new Date((await gym.getEpisode(id)).now);

  // The knowledge store is opened here, where it would be by default, so that its state can be read at the end.
  const knowledge = eddKnowledge({ store: join(options.outDir, "workflow.knowledge.sqlite") });
  const engine: WorkflowEngine = createOrchestrator({
    store: join(options.outDir, "workflow.sqlite"),
    clock: { now },
    knowledge,
    seed: options.seed,
    worker: {
      model: options.model,
      view: options.view,
      stateRoot: join(options.outDir, "sessions"),
      browser: () => ({ filesDir, cookies, headless: options.headless ?? true, hide: options.showGymNotice ? [] : [GYM_NOTICE_SELECTOR] }),
      // The gym's mailbox is the person's mail. A code a session is waiting for is ingested the moment it is looked for.
      syncMail: async (subject) => {
        for (const mail of await gym.mail(id)) await engine.ingest(mailEvent(subject, mail));
      },
      timeZone: options.timeZone,
      maxTurns: options.maxTurns,
      timeoutMs: options.sessionTimeoutMs,
      keepViews: options.keepViews,
      recordShots: options.recordShots,
      recordVideo: options.recordVideo ?? false,
      videoSpeed: options.videoSpeed,
      models: options.models,
      // The cap is checked here, before each session, and not only between the world's steps: the engine
      // starts sessions by itself while it settles (a retry, a task run again with the person's answer).
      onSessionStart: async (start) => {
        if (spend.capHit) throw new NonRetryableError(`The spending cap of $${options.maxCostUsd} for this run is reached. No further session is started.`);
        await options.onSessionStart?.(start);
      },
      onSession: async (session) => {
        sessions.push(session);
        spent(session.result.usage.costUsd);
        record("session", session);
        say(`  ${session.label}: ${session.result.taskOutcome?.status ?? `no report (${session.result.outcome})`}, ${session.result.turns} turns, $${session.result.usage.costUsd.toFixed(3)}`);
        await options.onSessionEnd?.(session);
      },
      onEvent: (event, where) => {
        if (event.type === "browser.step") say(`    ${where.label} #${event.n} ${describeStep(event).slice(0, 200)}`);
      },
    },
    triage: {
      model: options.triageModel ?? options.model,
      models: options.models,
      onCall: (call) => {
        triage.push(call);
        spent(call.costUsd);
        record("triage", call);
      },
    },
    agent: {
      model: options.agentModel ?? options.triageModel ?? options.model,
      models: options.models,
      // The cap holds for the loop model as for a session: one wake-up can take a dozen turns, and none is paid for once the money is spent.
      before: () => {
        if (spend.capHit) throw new NonRetryableError(`The spending cap of $${options.maxCostUsd} for this run is reached. The loop model is not asked again.`);
      },
      onCall: (call) => {
        agentTurns.push(call);
        spent(call.costUsd);
        // The request repeats the whole record on every turn; the choice and the step are what a reader needs.
        record("agent_turn", { step: call.request.step.name, turn: call.request.step.turn, choice: call.choice, costUsd: call.costUsd, model: call.model, ms: call.ms });
        say(`  ${call.request.step.name} turn ${call.request.step.turn}: ${call.choice.tool || "(no tool)"} ${JSON.stringify(call.choice.args ?? {}).slice(0, 160)}`);
      },
    },
    notify: (notice) => {
      notices.push(notice);
      record("notice", notice);
      say(`  to the person (${notice.kind}): ${notice.text.slice(0, 140)}`);
    },
    onEvent: (event) => {
      const line = describeEvent(event);
      if (line && event.type !== "log") say(line);
    },
  });

  /** Let the world turn around the engine until the person's runs have ended, the time is up, or the money is spent. */
  const play = (user: UserScript, until?: string): Promise<PlayResult> => {
    const port = personPort(engine, PERSON);
    return playEpisode(
      gym,
      id,
      // When the money is spent the run stops where it is, and is graded as it stands.
      { ...port, done: () => port.done() || spend.capHit },
      {
        user,
        until,
        onStep: (step) => {
          record("world", step);
          if (step.kind === "clock") say(`clock ${step.from} -> ${step.to}${step.stoppedForMail ? " (mail)" : ""}`);
          else if (step.kind === "mail") say(`mail: ${step.subject}`);
          else if (step.kind === "user_message") say(`the person wrote: ${step.text.slice(0, 120)}`);
          else say(`asked the person: ${step.question.slice(0, 100)} -> ${step.answer.slice(0, 100)}`);
        },
      },
    );
  };
  const writeHistories = (runs: RunInfo[]): void => {
    for (const run of runs) writeFileSync(join(options.outDir, `history-${run.id.replace(/[^a-zA-Z0-9._-]+/g, "_")}.json`), JSON.stringify(engine.history(run.id), null, 1));
  };
  return { engine, knowledge, notices, sessions, triage, agentTurns, spend, play, writeHistories };
}

/** Run the leave process the brief asks for, until the time given. */
export async function runGymProcess(options: GymProcessOptions): Promise<GymProcessResult> {
  const { episode } = options;
  const { engine, knowledge, notices, sessions, triage, agentTurns, spend, play, writeHistories } = await host(options);
  try {
    // An engine that was given a state goes on from it, as after a restart. The person's process is then under way already, and is not begun again.
    if (options.seed?.engine) await engine.recover();
    if (engine.runs({ subject: PERSON }).length === 0) await engine.ingest({ id: `intake:${episode.id}`, type: LEAVE_REQUESTED, subject: PERSON, payload: intakeFrom(options.brief, options.kind ?? "maternity", options.timeZone), at: episode.now });
    const played = await play(options.user, options.until);
    const runs = engine.runs({ subject: PERSON });
    const mine = new Set(runs.map((run) => run.id));
    const open = engine.humanRequests({}).filter((request) => mine.has(request.runId) && (request.data as { audience?: string } | undefined)?.audience === "operator" && request.status !== "answered");
    writeHistories(runs);
    await engine.idle();
    const state = await snapshotProcess(engine, knowledge);
    writeFileSync(join(options.outDir, "process-seed.json"), JSON.stringify(state));
    return { messages: notices.map((notice) => ({ at: notice.at, text: notice.text })), notices, sessions, triage, agentTurns, play: played, runs, operatorQuestions: open, state, costUsd: spend.usd, costCapHit: spend.capHit };
  } finally {
    await engine.close();
    knowledge.close();
  }
}

/**
 * Run one browser task in the episode, by the worker alone: a fresh session,
 * sign-in codes read from the gym's mailbox, a report at the end. No workflow
 * is involved, so what is measured is the agent on the site and nothing else.
 *
 * A session that breaks (the model could not be reached, a fault in the
 * host) is tried once more. One that the agent ends without a report is the
 * result: a second try would hide the first one's failure.
 */
export async function runGymTask(options: GymTaskOptions): Promise<GymTaskResult> {
  const { gym, episode } = options;
  const id = episode.id;
  const task = options.task ?? options.brief.job;
  if (!task) throw new Error("the brief has no defined task, and none was given");
  const say = options.onProgress ?? (() => undefined);
  mkdirSync(options.outDir, { recursive: true });
  const filesDir = join(options.outDir, "files");
  saveDocuments(options.brief, filesDir);
  const cookies = await enterCookies(episode);
  const now = async (): Promise<Date> => new Date((await gym.getEpisode(id)).now);
  // The gym's mailbox is the person's mail, read as it stands each time a session asks for a code.
  const mail = async (): Promise<MailItem[]> => (await gym.mail(id)).map((message) => ({ id: message.id, at: message.sentAt, mail: mailEvent(PERSON, message).payload as MailPayload }));

  const sessions: SessionRecord[] = [];
  let costUsd = 0;
  let costCapHit = false;
  const tries = 1 + Math.max(0, options.retriesWhenBroken ?? 1);
  for (let attempt = 1; attempt <= tries; attempt++) {
    const session = await runTaskSession({
      task,
      label: task.kind,
      dir: join(options.outDir, `try-${attempt}`),
      runId: `task:${id}`,
      subject: PERSON,
      attempt,
      earlierTry: attempt > 1,
      now,
      browser: { filesDir, cookies, headless: options.headless ?? true, hide: options.showGymNotice ? [] : [GYM_NOTICE_SELECTOR] },
      verification: (since) => verificationFromMailbox({ since, mail, waitMs: options.codeWaitMs }),
      model: options.model,
      view: options.view,
      timeZone: options.timeZone,
      maxTurns: options.maxTurns,
      timeoutMs: options.sessionTimeoutMs,
      keepViews: options.keepViews,
      recordShots: options.recordShots,
      recordVideo: options.recordVideo ?? false,
      videoSpeed: options.videoSpeed,
      models: options.models,
      onSessionStart: options.onSessionStart,
      onSession: options.onSessionEnd,
      onEvent: (event, where) => {
        if (event.type === "browser.step") say(`    ${where.label} #${event.n} ${describeStep(event).slice(0, 200)}`);
      },
    });
    sessions.push(session);
    costUsd += session.result.usage.costUsd;
    say(`  ${session.label}${attempt > 1 ? ` (try ${attempt})` : ""}: ${session.result.taskOutcome?.status ?? `no report (${session.result.outcome})`}, ${session.result.turns} turns, $${session.result.usage.costUsd.toFixed(3)}`);
    if (session.result.outcome !== "failed") break;
    if (options.maxCostUsd !== undefined && costUsd >= options.maxCostUsd) {
      costCapHit = true;
      break;
    }
  }
  const last = sessions.at(-1)!.result;
  return { task, outcome: last.taskOutcome, error: last.taskOutcome ? undefined : noReportReason(last), broke: last.outcome === "failed", sessions, costUsd, costCapHit };
}

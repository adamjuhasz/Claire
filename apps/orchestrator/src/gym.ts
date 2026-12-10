/**
 * Run a gym episode through the workflows: a whole leave process, or one
 * browser task.
 *
 * The gym is the world: its clock is the engine's clock, its mailbox is the
 * person's mail, and its scripted user answers what the process asks. The
 * browser works the gym's site. Everything the process tells the person is
 * kept, with the simulated time, for the gym to grade.
 */
import { appendFileSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { AgentModel, PageView, SessionOptions } from "@claire/agent";
import type { BrowserTask, TaskOutcome } from "@claire/browser-task";
import { LEAVE_REQUESTED, mailEvent, personPort, TASK_REQUESTED, type LeaveRequestPayload, type SingleTaskInput, type TaskReport } from "@claire/edd-process";
import { enterCookies, fetchDocuments, GYM_NOTICE_SELECTOR, playEpisode, type AgentMessage, type Episode, type GymClient, type PlayResult } from "@claire/gym-protocol";
import type { HumanRequest, RunInfo, WorkflowEngine } from "@claire/workflow";
import { createOrchestrator, describeEvent, type SentNotice } from "./orchestrator.ts";
import type { TriageCall } from "./triage.ts";
import type { SessionRecord } from "./worker.ts";

/** Write the files the person has on hand into a folder, for the browser's upload tool. */
export async function saveDocuments(episode: Episode, dir: string): Promise<void> {
  mkdirSync(dir, { recursive: true });
  for (const doc of await fetchDocuments(episode)) writeFileSync(join(dir, doc.name), doc.bytes);
}

/**
 * Intake from a gym's brief. The brief was written for an agent that reads
 * the person's mail itself; here mail is ingested, so the note on where the
 * mailbox is does not go into the person's file.
 */
export function intakeFrom(episode: Episode, kind: LeaveRequestPayload["kind"], timeZone?: string): LeaveRequestPayload {
  const { mailbox: _mailbox, ...facts } = (episode.task.profile ?? {}) as Record<string, unknown>;
  return { kind, site: { startUrl: episode.task.startUrl }, facts, files: episode.task.documents.map(({ name, description }) => ({ name, description })), timeZone };
}

interface GymHostOptions {
  gym: GymClient;
  episode: Episode;
  /** Folder for the engine's store, the sessions and the records of the run. */
  outDir: string;
  model: AgentModel;
  view: PageView;
  /** The model that sorts free text. Default: the same as `model`. */
  triageModel?: AgentModel;
  timeZone?: string;
  maxTurns?: number;
  sessionTimeoutMs?: number;
  keepViews?: number;
  recordShots?: boolean;
  headless?: boolean;
  /** Let the model see the gym's "this is a simulation" notices. Default false. */
  showGymNotice?: boolean;
  /** Start no more browser sessions once the run has spent this much. */
  maxCostUsd?: number;
  models?: SessionOptions["models"];
  onProgress?: (line: string) => void;
}

export interface GymProcessOptions extends GymHostOptions {
  /** Which process the brief asks for. Default maternity. */
  kind?: LeaveRequestPayload["kind"];
}

export interface GymProcessResult {
  /** Everything the process told the person, oldest first, with the simulated time. */
  messages: AgentMessage[];
  notices: SentNotice[];
  sessions: SessionRecord[];
  triage: TriageCall[];
  play: PlayResult;
  /** The person's workflow runs as they stood at the end. */
  runs: RunInfo[];
  /** Questions for an operator that nobody answered. */
  operatorQuestions: HumanRequest[];
  costUsd: number;
  costCapHit: boolean;
}

export interface GymTaskOptions extends GymHostOptions {
  /** The task to run. Default: the scenario's own defined task. */
  task?: BrowserTask;
  /** How long the task may take, in simulated milliseconds. Default four hours. */
  withinMs?: number;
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
  play: PlayResult;
  run?: RunInfo;
  costUsd: number;
  costCapHit: boolean;
}

const PERSON = "person";

/** The engine set up for one episode: the gym's clock, the gym's mailbox, the browser on the gym's site. */
async function host(options: GymHostOptions, worker: { noReportIsFinal?: boolean } = {}) {
  const { gym, episode } = options;
  const id = episode.id;
  const say = options.onProgress ?? (() => undefined);
  mkdirSync(options.outDir, { recursive: true });
  const filesDir = join(options.outDir, "files");
  await saveDocuments(episode, filesDir);
  const cookies = await enterCookies(episode);
  const log = join(options.outDir, "process.jsonl");
  // What is recorded has a `kind` of its own (a notice, a step of the world), so the sort of entry goes under another name.
  const record = (entry: string, data: unknown): void => appendFileSync(log, `${JSON.stringify({ entry, ...(data as object) })}\n`);

  const notices: SentNotice[] = [];
  const sessions: SessionRecord[] = [];
  const triage: TriageCall[] = [];
  const spend = { usd: 0, capHit: false };
  const now = async (): Promise<Date> => new Date((await gym.getEpisode(id)).now);

  const engine: WorkflowEngine = createOrchestrator({
    store: join(options.outDir, "workflow.sqlite"),
    clock: { now },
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
      noReportIsFinal: worker.noReportIsFinal,
      models: options.models,
      onSession: (session) => {
        sessions.push(session);
        spend.usd += session.result.usage.costUsd;
        record("session", session);
        say(`  ${session.label}: ${session.result.taskOutcome?.status ?? `no report (${session.result.outcome})`}, ${session.result.turns} turns, $${session.result.usage.costUsd.toFixed(3)}`);
        if (options.maxCostUsd !== undefined && spend.usd >= options.maxCostUsd) spend.capHit = true;
      },
      onEvent: (event, where) => {
        if (event.type === "browser.step") say(`    ${where.label} #${event.n} ${event.tool} ${JSON.stringify(event.args).slice(0, 120)}${event.ok ? "" : "  -> error"}`);
      },
    },
    triage: {
      model: options.triageModel ?? options.model,
      models: options.models,
      onCall: (call) => {
        triage.push(call);
        spend.usd += call.costUsd;
        record("triage", call);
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
  const play = (until?: string): Promise<PlayResult> => {
    const port = personPort(engine, PERSON);
    return playEpisode(
      gym,
      id,
      // When the money is spent the run stops where it is, and is graded as it stands.
      { ...port, done: () => port.done() || spend.capHit },
      {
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
  return { engine, notices, sessions, triage, spend, play, writeHistories };
}

/** Run the leave process the episode's brief asks for, to the episode's end. */
export async function runGymProcess(options: GymProcessOptions): Promise<GymProcessResult> {
  const { episode } = options;
  const { engine, notices, sessions, triage, spend, play, writeHistories } = await host(options);
  try {
    await engine.ingest({ id: `intake:${episode.id}`, type: LEAVE_REQUESTED, subject: PERSON, payload: intakeFrom(episode, options.kind ?? "maternity", options.timeZone), at: episode.now });
    const played = await play();
    const runs = engine.runs({ subject: PERSON });
    const mine = new Set(runs.map((run) => run.id));
    const open = engine.humanRequests({}).filter((request) => mine.has(request.runId) && (request.data as { audience?: string } | undefined)?.audience === "operator" && request.status !== "answered");
    writeHistories(runs);
    return { messages: notices.map((notice) => ({ at: notice.at, text: notice.text })), notices, sessions, triage, play: played, runs, operatorQuestions: open, costUsd: spend.usd, costCapHit: spend.capHit };
  } finally {
    await engine.close();
  }
}

/**
 * Run one browser task in the episode, the way a workflow runs it: one fresh
 * session, sign-in codes from the mailbox, a report at the end. A session
 * that breaks is tried once more; one that the agent ends without a report is
 * the result.
 */
export async function runGymTask(options: GymTaskOptions): Promise<GymTaskResult> {
  const { episode } = options;
  const task = options.task ?? episode.task.job;
  if (!task) throw new Error(`scenario ${episode.scenarioId} has no defined task`);
  const { engine, sessions, spend, play, writeHistories } = await host(options, { noReportIsFinal: true });
  try {
    const request: SingleTaskInput = { task, label: task.kind, retries: 1, backoffMs: 60_000 };
    await engine.ingest({ id: `task:${episode.id}`, type: TASK_REQUESTED, subject: PERSON, payload: request, at: episode.now });
    const played = await play(new Date(new Date(episode.now).getTime() + (options.withinMs ?? 4 * 60 * 60_000)).toISOString());
    const runs = engine.runs({ subject: PERSON });
    writeHistories(runs);
    const run = runs[0];
    const report = run?.status === "completed" ? (run.result as TaskReport) : undefined;
    return {
      task,
      outcome: report?.outcome,
      error: report ? undefined : (run?.error ?? "the task's run did not end"),
      broke: !report && sessions.at(-1)?.result.outcome === "failed",
      sessions,
      play: played,
      run,
      costUsd: spend.usd,
      costCapHit: spend.capHit,
    };
  } finally {
    await engine.close();
  }
}

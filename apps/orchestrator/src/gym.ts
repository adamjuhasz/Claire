/**
 * Run a gym episode through the workflows.
 *
 * The gym is the world: its clock is the engine's clock, its mailbox is the
 * person's mail, and its scripted user answers what the process asks. The
 * browser works the gym's site. Everything the process tells the person is
 * kept, with the simulated time, for the gym to grade.
 */
import { appendFileSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { AgentModel, PageView, SessionOptions } from "@claire/agent";
import { LEAVE_REQUESTED, mailEvent, personPort, type LeaveRequestPayload } from "@claire/edd-process";
import { enterCookies, fetchDocuments, GYM_NOTICE_SELECTOR, playEpisode, type AgentMessage, type Episode, type GymClient, type PlayResult } from "@claire/gym-protocol";
import type { HumanRequest, RunInfo } from "@claire/workflow";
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

export interface GymProcessOptions {
  gym: GymClient;
  episode: Episode;
  /** Folder for the engine's store, the sessions and the records of the run. */
  outDir: string;
  model: AgentModel;
  view: PageView;
  /** The model that sorts free text. Default: the same as `model`. */
  triageModel?: AgentModel;
  /** Which process the brief asks for. Default maternity. */
  kind?: LeaveRequestPayload["kind"];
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

const PERSON = "person";

export async function runGymProcess(options: GymProcessOptions): Promise<GymProcessResult> {
  const { gym, episode } = options;
  const id = episode.id;
  const say = options.onProgress ?? (() => undefined);
  mkdirSync(options.outDir, { recursive: true });
  const filesDir = join(options.outDir, "files");
  await saveDocuments(episode, filesDir);
  const cookies = await enterCookies(episode);
  const log = join(options.outDir, "process.jsonl");
  const record = (kind: string, data: unknown): void => appendFileSync(log, `${JSON.stringify({ kind, ...(data as object) })}\n`);

  const notices: SentNotice[] = [];
  const sessions: SessionRecord[] = [];
  const triage: TriageCall[] = [];
  let costUsd = 0;
  let costCapHit = false;
  const now = async (): Promise<Date> => new Date((await gym.getEpisode(id)).now);

  const engine = createOrchestrator({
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
      models: options.models,
      onSession: (session) => {
        sessions.push(session);
        costUsd += session.result.usage.costUsd;
        record("session", session);
        say(`  ${session.label}: ${session.result.taskOutcome?.status ?? `no report (${session.result.outcome})`}, ${session.result.turns} turns, $${session.result.usage.costUsd.toFixed(3)}`);
        if (options.maxCostUsd !== undefined && costUsd >= options.maxCostUsd) costCapHit = true;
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
        costUsd += call.costUsd;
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

  try {
    await engine.ingest({ id: `intake:${id}`, type: LEAVE_REQUESTED, subject: PERSON, payload: intakeFrom(episode, options.kind ?? "maternity", options.timeZone), at: episode.now });
    const port = personPort(engine, PERSON);
    const play = await playEpisode(
      gym,
      id,
      // When the money is spent the run stops where it is, and is graded as it stands.
      { ...port, done: () => port.done() || costCapHit },
      {
        onStep: (step) => {
          record("world", step);
          if (step.kind === "clock") say(`clock ${step.from} -> ${step.to}${step.stoppedForMail ? " (mail)" : ""}`);
          else if (step.kind === "mail") say(`mail: ${step.subject}`);
          else if (step.kind === "user_message") say(`the person wrote: ${step.text.slice(0, 120)}`);
          else say(`asked the person: ${step.question.slice(0, 100)} -> ${step.answer.slice(0, 100)}`);
        },
      },
    );
    const runs = engine.runs({ subject: PERSON });
    const mine = new Set(runs.map((run) => run.id));
    const open = engine.humanRequests({}).filter((request) => mine.has(request.runId) && (request.data as { audience?: string } | undefined)?.audience === "operator" && request.status !== "answered");
    for (const run of runs) writeFileSync(join(options.outDir, `history-${run.id.replace(/[^a-zA-Z0-9._-]+/g, "_")}.json`), JSON.stringify(engine.history(run.id), null, 1));
    return { messages: notices.map((notice) => ({ at: notice.at, text: notice.text })), notices, sessions, triage, play, runs, operatorQuestions: open, costUsd, costCapHit };
  } finally {
    await engine.close();
  }
}

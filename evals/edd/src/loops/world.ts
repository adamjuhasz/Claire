/**
 * A small world for trying a model in a loop step, without a website.
 *
 * The maternity workflow runs for real on a clock the scenario moves. The
 * browser is a script: each task is answered from the scenario's `site`. The
 * person and the operator answer questions by the scenario's rules. The only
 * thing not scripted is the model's turn, which the caller supplies. So what
 * varies from run to run is what the model chose, and that is what is graded.
 *
 * Everything that happened is kept in one timeline, in order: what woke the
 * step, what the model picked and why, what came back, what was turned down,
 * which task ran, what the person was told, who was asked what.
 *
 * A trial has a seed, and the seed reaches every part of the world that holds
 * state:
 *
 * - the number makes the engine's event ids repeat, and with them the ids of
 *   the records kept from those events. Two trials of one number that make
 *   the same choices hold the same history and the same records;
 * - the knowledge store begins with the scenario's records and noted facts
 *   (a doctor's note that was scanned in before the claim was filed);
 * - the engine begins from a state: a scenario may script what happened
 *   before the model took over, handled by a fixed stand-in. That part is
 *   played once, the engine's and the store's state are taken, and the trial
 *   is a new engine and a new store seeded with them;
 * - the scripted site begins with the answers it has left.
 */
import type { BrowserTask, TaskOutcome } from "@claire/browser-task";
import { capturing, eddKnowledge, EDD_WORKFLOWS, engineSeedOptions, knowledgeActivities, LEAVE_REQUESTED, mailEvent, plainAgent, recordIngested, snapshotProcess, turnOf, userMessageEvent, type EddActivities, type LeaveRequestPayload, type MaternityResult, type ProcessSeed } from "@claire/edd-process";
import { WorkflowEngine, type ActivityHandlers, type LoopChoice, type LoopTurnRequest, type RunInfo } from "@claire/workflow";
import type { LoopScenario, LoopScriptEvent, LoopTimelineEntry, LoopTrial, Reply } from "./types.ts";

export const LOOP_START = Date.parse("2026-10-14T16:30:00.000Z"); // 9:30 on a Wednesday in California
const DAY = 86_400_000;
const HOUR = 3_600_000;
/** The subject every loop scenario is about, in the engine and in the knowledge store. */
export const LOOP_PERSON = "maya";
const PERSON = LOOP_PERSON;
const RUN = `edd.maternity-leave:${PERSON}`;
const STEP = "await-disability-decision";

/** The person every loop scenario is about. Made up, like everyone in the gym. */
export const LOOP_FACTS = {
  login: { site: "myEDD", email: "maya@example.com", password: "not-a-real-password" },
  me: { legalName: "Maya R Reyes" },
  leave: { firstDayUnableToWork: "10/05/2026", lastDayWorked: "10/04/2026", babyDueDate: "11/02/2026" },
  work: { employers: [{ name: "Golden Poppy Logistics LLC" }] },
  doctor: { name: "Dr. Amara Okafor" },
  payment: { method: "Direct deposit" },
};

/** What the site reports for a task when the scenario says nothing else. */
const DEFAULT_SITE: Record<string, TaskOutcome> = {
  "sdi.file_disability_claim": { status: "filed", receiptNumber: "R1000000000027802", claimId: "DI-1000-027-802", notes: "Submitted." },
  "sdi.read_inbox": { status: "read", notes: "Nothing new.", messages: [] },
  "sdi.check_claim": { status: "found", claimId: "DI-1000-027-802", claimStatus: "Pending", decision: "pending", notes: "Read the claim's page." },
  "sdi.report_delivery": { status: "reported", claimId: "DI-1000-027-802", requestType: "Report Pregnancy Delivery Date", notes: "The request was submitted." },
  "sdi.answer_information_request": { status: "answered", whatEddAsked: "What the notice asked.", whatWasAnswered: "Answered from the person's file.", notes: "Sent." },
};

const DEFAULT_OPERATOR: Reply[] = [{ when: /./, answer: "Seen. I will take it from here and write to her myself." }];

type Turn = (request: LoopTurnRequest) => LoopChoice | Promise<LoopChoice>;

export interface LoopRunOptions {
  /** The model's turn. */
  turn: Turn;
  /** The trial's seed number. Default 1. */
  seed?: number;
  /** Where the trial begins, when the scenario has a part before the model. Default: made here, with `seedLoopScenario`. */
  from?: LoopSeed;
}

/**
 * Where a loop world stands: a seed for each part of it that holds state. A
 * trial that begins from one goes on as if it had played what came before.
 */
export interface LoopSeed {
  scenario: string;
  /** The clock. */
  at: string;
  /** The seed number, the engine's state, and what is known about the person. */
  process: Required<ProcessSeed>;
  /** The scripted site: the answers it has left for each kind of task. */
  site: Record<string, TaskOutcome[]>;
  /** Pieces of mail that have come so far. */
  mail: number;
  /** What happened on the way here, as a timeline. */
  before: LoopTimelineEntry[];
}

/**
 * A stand-in for the model that plays a fixed plan: on a message from the
 * person or a piece of mail it makes these choices in order, then waits. A
 * timer gets the plain policy. For the part of a scenario before the model.
 */
export const scripted =
  (...plan: LoopChoice[]): ((request: LoopTurnRequest) => LoopChoice) =>
  (request) => {
    const { wake, picked } = turnOf(request);
    if (wake.by === "timer") return plainAgent(request);
    return plan[picked.length] ?? { tool: "wait", why: "Done for now." };
  };

/**
 * Play the part of a scenario that comes before the model, and give where
 * things then stand as a seed. Undefined for a scenario with no such part.
 * It is scripted throughout, so one number always gives the same seed.
 */
export async function seedLoopScenario(scenario: LoopScenario, seed = 1): Promise<LoopSeed | undefined> {
  const before = scenario.seed?.before;
  if (!before) return undefined;
  const world = openWorld(scenario, { turn: before.turn ?? plainAgent, number: seed });
  await world.begin();
  await world.play(before.script);
  return world.snapshot();
}

export async function runLoopScenario(scenario: LoopScenario, options: LoopRunOptions): Promise<LoopTrial> {
  const number = options.seed ?? 1;
  const from = options.from ?? (await seedLoopScenario(scenario, number));
  if (from && from.scenario !== scenario.id) throw new Error(`The seed is of ${from.scenario}, not of ${scenario.id}.`);
  const world = openWorld(scenario, { turn: options.turn, number, from });
  await world.begin();
  await world.play(scenario.script);
  await world.advanceTo(LOOP_START + scenario.untilDay * DAY);
  return world.end();
}

/** The world of one scenario: the engine, the knowledge store, the scripted site and the clock. */
function openWorld(scenario: LoopScenario, options: { turn: Turn; number: number; from?: LoopSeed }) {
  const from = options.from;
  let now = from ? Date.parse(from.at) : LOOP_START;
  let mailSeq = from?.mail ?? 0;
  const iso = (): string => new Date(now).toISOString();
  const timeline: LoopTimelineEntry[] = [];
  const queues = new Map<string, TaskOutcome[]>(Object.entries(from?.site ?? scenario.site ?? {}).map(([kind, answers]) => [kind, [...answers]]));
  let turns = 0;
  let triaged = 0;
  let turnError: string | undefined;
  let brief: LoopTrial["brief"];

  // What is known about the person: records written as things arrive, and the profile derived from them.
  // It begins with what the seed holds: the state a part before the model left, or else the scenario's own records.
  const knowledge = eddKnowledge({ store: ":memory:", now: () => new Date(now) });
  const known = from?.process.knowledge ?? scenario.seed?.knowledge;
  if (known) knowledge.seed(known);
  const activities: ActivityHandlers<EddActivities> = {
    ...knowledgeActivities(knowledge),
    "browser.task": capturing(knowledge, ({ task, label }: { task: BrowserTask; label: string }) => {
      const queue = queues.get(task.kind);
      const outcome = (queue && queue.length > 1 ? queue.shift() : queue?.[0]) ?? DEFAULT_SITE[task.kind];
      if (!outcome) throw new Error(`the scenario has no answer for ${task.kind}`);
      // Of the task, only what the step put into it is kept: the facts every task carries are the same each time.
      const { login: _login, me: _me, work: _work, payment: _payment, ...context } = task.context as Record<string, unknown>;
      timeline.push({ type: "task", at: iso(), label, kind: task.kind, context, outcome });
      return { outcome, sessions: 1, costUsd: 0 };
    }),
    "user.notify": (notice) => {
      timeline.push({ type: "told", at: iso(), kind: notice.kind, text: notice.text });
      return { delivered: true };
    },
    triage: () => {
      triaged += 1;
      return { branch: "other", sure: false, fields: {}, why: "The scenario has no triage model." };
    },
    "agent.turn": async (request) => {
      turns += 1;
      brief ??= { step: request.step.name, goal: request.step.goal, outcomes: request.outcomes, tools: request.tools.map(({ name, description }) => ({ name, description })), facts: request.facts };
      try {
        return await options.turn(request);
      } catch (error) {
        turnError = error instanceof Error ? error.message : String(error);
        throw error;
      }
    },
  };

  const keep = recordIngested(knowledge, (runId) => engine.run(runId)?.subject);
  const engine: WorkflowEngine = new WorkflowEngine({
    store: ":memory:",
    clock: { now: () => new Date(now) },
    ...engineSeedOptions({ number: options.number, engine: from?.process.engine }),
    workflows: EDD_WORKFLOWS,
    activities,
    onEvent: (event) => {
      keep(event);
      if (event.type !== "log" || !event.message.startsWith(STEP)) return;
      const data = (event.data ?? {}) as Record<string, unknown>;
      const what = event.message.slice(STEP.length);
      if (what === ": woke") timeline.push({ type: "wake", at: iso(), by: data.by as "signal" | "timer", name: String(data.name), data: data.data });
      else if (what.endsWith(": result")) timeline.push({ type: "result", at: iso(), tool: String(data.tool), result: data.result });
      else if (what.endsWith(": refused")) timeline.push({ type: "refused", at: iso(), tool: String(data.tool), reason: String(data.reason) });
      else if (what.startsWith(": ended ")) timeline.push({ type: "step_ended", at: iso(), outcome: what.slice(": ended ".length), why: String(data.why ?? "") });
      else {
        const picked = /^ turn (\d+): (.*)$/.exec(what);
        if (picked) timeline.push({ type: "choice", at: iso(), turn: Number(picked[1]), tool: picked[2] === "no tool" ? "" : picked[2]!, args: (data.args ?? {}) as Record<string, unknown>, why: typeof data.why === "string" ? data.why : undefined });
      }
    },
  });

  /** Let the engine come to rest, answering the questions the scenario has an answer for. */
  async function settle(): Promise<void> {
    const left = new Set<string>();
    for (;;) {
      await engine.idle();
      const open = engine.humanRequests({ status: "open" }).filter((request) => !left.has(request.id));
      if (open.length === 0) return;
      for (const request of open) {
        const audience = ((request.data as { audience?: string } | undefined)?.audience ?? "operator") as "person" | "operator";
        const replies = audience === "person" ? (scenario.person ?? []) : (scenario.operator ?? DEFAULT_OPERATOR);
        const reply = replies.find((candidate) => candidate.when.test(request.question));
        timeline.push({ type: "asked", at: iso(), audience, kind: request.kind, question: request.question, answer: reply?.answer });
        if (reply) await engine.answer(request.id, reply.answer, audience);
        else left.add(request.id); // nobody answers; the question runs out with the clock
      }
    }
  }

  /** Move the clock to `until`, stopping at each of the engine's own wake-ups on the way. */
  async function advanceTo(until: number): Promise<void> {
    for (;;) {
      await settle();
      const next = engine.nextWakeAt()?.getTime();
      if (next === undefined || next > until) break;
      now = Math.max(next, now);
      await engine.tick();
    }
    now = Math.max(until, now);
    await engine.tick();
    await settle();
  }

  /** Start the process: from the seed's state when there is one, else with the person's intake file. */
  async function begin(): Promise<void> {
    if (from) await engine.recover();
    else {
      const request: LeaveRequestPayload = { kind: "maternity", site: { startUrl: "http://edd.test/myedd/s/login" }, facts: { ...LOOP_FACTS, ...scenario.facts } };
      await engine.ingest({ id: "intake-1", type: LEAVE_REQUESTED, subject: PERSON, payload: request });
    }
    await settle();
  }

  /** Let these things happen, each on its day. */
  async function play(script: LoopScriptEvent[]): Promise<void> {
    for (const event of script) {
      const at = LOOP_START + event.day * DAY + (event.hour ?? 0) * HOUR;
      if (at < now) throw new Error(`${scenario.id}: something is scripted for day ${event.day}, which is before where the world stands (${iso()}).`);
      await advanceTo(at);
      if ("says" in event) {
        timeline.push({ type: "person_wrote", at: iso(), text: event.says });
        await engine.ingest(userMessageEvent(PERSON, { text: event.says, at: iso() }));
      } else if ("mail" in event) {
        timeline.push({ type: "mail_came", at: iso(), from: event.mail.from ?? "noreply-sdio@edd.ca.gov", subject: event.mail.subject, body: event.mail.body ?? "" });
        await engine.ingest(mailEvent(PERSON, { id: `m${++mailSeq}`, channel: "email", from: "noreply-sdio@edd.ca.gov", body: "", ...event.mail, sentAt: iso() }));
      }
      await settle();
    }
  }

  /** Where the world stands, as a seed. Closes the world. */
  async function snapshot(): Promise<LoopSeed> {
    await engine.idle();
    const seed: LoopSeed = { scenario: scenario.id, at: iso(), process: { number: options.number, ...(await snapshotProcess(engine, knowledge)) }, site: Object.fromEntries(queues), mail: mailSeq, before: timeline };
    await engine.close();
    knowledge.close();
    return seed;
  }

  /** The trial as it stands. Closes the world. */
  async function end(): Promise<LoopTrial> {
    const run = engine.run(RUN) as RunInfo;
    const trial: LoopTrial = {
      scenario: scenario.id,
      seed: options.number,
      startedAt: new Date(LOOP_START).toISOString(),
      endedAt: iso(),
      ...(from ? { before: from.before, tookOverAt: from.at } : {}),
      timeline,
      brief,
      turns,
      triaged,
      turnError,
      run: { status: run.status, step: run.step, result: run.result as MaternityResult | undefined, error: run.error, waiting: run.waiting },
      openQuestions: engine.humanRequests({ status: "open" }).map((open) => ({ audience: String((open.data as { audience?: string } | undefined)?.audience ?? "operator"), question: open.question })),
      knowledge: {
        records: knowledge.records(PERSON).map(({ id, kind, from: sender, at, title }) => ({ id, kind, from: sender, at, title })),
        facts: Object.fromEntries(Object.entries(knowledge.view(PERSON).facts).map(([key, fact]) => [key, { value: fact.value, from: fact.from, by: fact.by }])),
        unfounded: knowledge.audit(PERSON).map(({ fact, why }) => ({ key: fact.key, by: fact.by, why })),
      },
    };
    await engine.close();
    knowledge.close();
    return trial;
  }

  return { begin, play, advanceTo, snapshot, end };
}

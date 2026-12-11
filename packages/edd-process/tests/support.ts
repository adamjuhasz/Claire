/**
 * A small world for running the EDD workflows without a website: a clock the
 * test moves, a browser that answers each task from a script, a model that
 * sorts text by a rule the test gives, and a record of everything said.
 */
import type { BrowserTask, TaskOutcome } from "@claire/browser-task";
import { WorkflowEngine, type ActivityHandlers, type EngineEvent, type LoopChoice, type LoopTurnRequest } from "@claire/workflow";
import { capturing, eddKnowledge, EDD_WORKFLOWS, knowledgeActivities, plainAgent, recordIngested, mailEvent, userMessageEvent, type EddActivities, type MailPayload, type TriageRequest, type TriageResult } from "../src/index.ts";

export const START = Date.parse("2026-10-14T16:30:00.000Z"); // 9:30 in California
export const DAY = 86_400_000;
export const HOUR = 3_600_000;
export const PERSON = "maya";

export const FACTS = {
  login: { site: "myEDD", email: "maya@example.com", password: "pw" },
  me: { legalName: "Maya R Reyes" },
  leave: { firstDayUnableToWork: "10/05/2026", lastDayWorked: "10/04/2026", babyDueDate: "11/02/2026" },
  work: { employers: [{ name: "Golden Poppy Logistics LLC" }] },
  doctor: { name: "Dr. Amara Okafor" },
  payment: { method: "Direct deposit" },
};

type Answer = TaskOutcome | Error | ((task: BrowserTask) => TaskOutcome | Error);

export function world() {
  let now = START;
  let mailSeq = 0;
  const tasks: Array<{ label: string; kind: string; at: string; task: BrowserTask }> = [];
  const said: Array<{ kind: string; text: string; at: string }> = [];
  const sorted: TriageRequest[] = [];
  const seen: EngineEvent[] = [];
  const script = new Map<string, Answer[]>();
  let triage: (request: TriageRequest) => TriageResult = () => ({ branch: "other", sure: false, fields: {}, why: "no rule" });
  const turns: LoopTurnRequest[] = [];
  let agent: (request: LoopTurnRequest) => LoopChoice = plainAgent;

  /** What is known about the person: records written as things arrive, and the profile derived from them. */
  const knowledge = eddKnowledge({ store: ":memory:", now: () => new Date(now) });
  const activities: ActivityHandlers<EddActivities> = {
    ...knowledgeActivities(knowledge),
    "browser.task": capturing(knowledge, ({ task, label }) => {
      tasks.push({ label, kind: task.kind, at: new Date(now).toISOString(), task });
      const queue = script.get(task.kind) ?? [];
      const next = queue.length > 1 ? queue.shift()! : queue[0];
      if (next === undefined) throw new Error(`the test has no answer for ${task.kind}`);
      const answer = typeof next === "function" ? next(task) : next;
      if (answer instanceof Error) throw answer;
      return { outcome: answer, sessions: 1, costUsd: 0 };
    }),
    "user.notify": (notice) => {
      said.push({ ...notice, at: new Date(now).toISOString() });
      return { delivered: true };
    },
    triage: (request) => {
      sorted.push(request);
      return triage(request);
    },
    "agent.turn": (request) => {
      turns.push(request);
      return agent(request);
    },
  };

  const keep = recordIngested(knowledge, (runId) => engine.run(runId)?.subject);
  const engine: WorkflowEngine = new WorkflowEngine({
    store: ":memory:",
    clock: { now: () => new Date(now) },
    workflows: EDD_WORKFLOWS,
    activities,
    onEvent: (event) => {
      keep(event);
      seen.push(event);
    },
  });

  /** Move the clock to `until`, stopping at each of the engine's own wake-ups on the way. */
  async function advanceTo(until: number): Promise<void> {
    for (;;) {
      await engine.idle();
      const next = engine.nextWakeAt()?.getTime();
      if (next === undefined || next > until) break;
      now = Math.max(next, now);
      await engine.tick();
    }
    now = Math.max(until, now);
    await engine.tick();
    await engine.idle();
  }

  return {
    engine,
    knowledge,
    tasks,
    said,
    sorted,
    seen,
    now: () => now,
    day: () => Math.floor((now - START) / DAY),
    advanceTo,
    /** Days from the start, as a time. */
    onDay: (days: number) => START + days * DAY,
    /** What the browser reports for a kind of task: one answer for every run, or a list used up in order (the last one stays). */
    answer: (kind: string, ...answers: Answer[]) => script.set(kind, answers),
    triageWith: (rule: (request: TriageRequest) => TriageResult) => {
      triage = rule;
    },
    /** Every turn a loop step gave the model. */
    turns,
    /** What the model picks in a loop step. Without this it is `plainAgent`. */
    agentWith: (policy: (request: LoopTurnRequest) => LoopChoice) => {
      agent = policy;
    },
    async mail(mail: Partial<MailPayload> & { subject: string }): Promise<void> {
      await engine.ingest(mailEvent(PERSON, { id: `m${++mailSeq}`, channel: "email", from: "noreply-sdio@edd.ca.gov", body: "", ...mail, sentAt: new Date(now).toISOString() }));
      await engine.idle();
    },
    async userSays(text: string): Promise<void> {
      await engine.ingest(userMessageEvent(PERSON, { text, at: new Date(now).toISOString() }));
      await engine.idle();
    },
    /** The open questions, optionally for one audience. */
    questions: (audience?: "person" | "operator") => engine.humanRequests({ status: "open" }).filter((request) => !audience || (request.data as { audience?: string } | undefined)?.audience === audience),
    async answerQuestion(audience: "person" | "operator", answer: string): Promise<void> {
      const open = engine.humanRequests({ status: "open" }).filter((request) => (request.data as { audience?: string } | undefined)?.audience === audience);
      if (open.length !== 1) throw new Error(`expected one open question for the ${audience}, found ${open.length}`);
      await engine.answer(open[0]!.id, answer, audience);
      await engine.idle();
    },
  };
}

export const NEW_MESSAGE = { subject: "You have a new message in SDI Online", body: "Log in to SDI Online to read it." };

export const notice = (subject: string, over: Record<string, unknown> = {}) => ({ subject, receivedOn: "2026-10-21", summary: `${subject}.`, asksForSomething: false, ...over });

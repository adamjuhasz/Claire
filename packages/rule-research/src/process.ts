/**
 * The research process, as a workflow on the same engine the EDD work runs on.
 *
 * One cycle:
 *
 *   1. recheck   ask for every figure the pack holds again, values hidden
 *   2. discover  ask what the pack does not answer yet
 *   3. propose   hold the findings against the pack, write the records and
 *                the report, and put them on a branch for a person
 *
 * Steps 1 and 2 are browser sessions, a few at a time. A session that finds
 * little is a result, not a fault: it comes back with what it has. Step 3
 * is code.
 *
 * The run is started by the event `rules.research.requested`, with the pack's
 * id as its subject. With `everyDays` it does not end after one cycle: it
 * sleeps on the engine's timer and goes again, which is the whole of
 * "monthly" for now. A scheduler that sends the event would do as well.
 *
 * The workflow holds no person's data and asks no person anything.
 */
import { defineWorkflow, type WorkflowDefinition } from "@claire/workflow";
import type { IsoDate, RulePack } from "@claire/leave-rules";
import { recheckAssignments, type Assignment } from "./assignment.ts";
import type { Counts } from "./changeset.ts";
import type { ProposalResult } from "./propose.ts";
import type { SessionSummary } from "./report.ts";

export const RESEARCH_REQUESTED = "rules.research.requested";
export const RESEARCH_WORKFLOW = "rules.research";

export interface ResearchInput {
  /** Go again this many days after a cycle ends. Left out: one cycle. */
  everyDays?: number;
  /** With `everyDays`: stop after this many cycles. Left out: go on until cancelled. */
  cycles?: number;
  /** Run only the assignments with these ids. For a trial of one part. */
  only?: string[];
}

export interface SessionRequest {
  /** Names the cycle: its day, and a count when one run has two on a day. */
  cycle: string;
  /**
   * Names the folder the cycle's sessions work in. The same on every try of a
   * session, so a session that was cut off goes on where it stopped. Another
   * for a run started anew on the same day, so that run does its own research
   * and does not take up the sessions of the run before it.
   */
  work: string;
  today: IsoDate;
  assignment: Assignment;
}

export interface ProposeRequest {
  cycle: string;
  /** The folder the cycle's sessions worked in, as each session was given it. */
  work: string;
  date: IsoDate;
  assignments: Assignment[];
  sessions: SessionSummary[];
}

export interface CycleResult {
  cycle: string;
  date: IsoDate;
  counts: Counts;
  proposal: ProposalResult;
  /** What the check of the finished folder found. Empty when it stands. */
  problems: string[];
}

export type ResearchActivities = {
  /** One browser session on one assignment. It gives back how the session went; the findings are in its work folder. */
  "research.session": (input: SessionRequest) => SessionSummary;
  /** Bring the sessions' work together, write the records and the report, and propose them. */
  "research.propose": (input: ProposeRequest) => CycleResult;
};

export interface ResearchWorkflowOptions {
  pack: RulePack;
  /** What to learn beyond the pack's figures. */
  topics?: Assignment[];
  /** Places to start a recheck at. */
  seeds?: string[];
  /** Figures asked for in one recheck session. Default 6. */
  perSession?: number;
  /** Sessions run at once. Default 2: enough to get on, few enough to be a light visitor. */
  atOnce?: number;
  /** The engine's time zone for naming a cycle's day. Default America/Los_Angeles. */
  timeZone?: string;
}

const DAY_MS = 24 * 60 * 60_000;

/** The calendar day of an instant in a time zone. */
export function dayIn(instant: Date, timeZone: string): IsoDate {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(instant);
  const get = (type: string): string => parts.find((part) => part.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

/** Every assignment of one cycle: the pack's figures again, then the topics. */
export function cycleAssignments(options: ResearchWorkflowOptions): Assignment[] {
  return [...recheckAssignments(options.pack, { seeds: options.seeds, perSession: options.perSession }), ...(options.topics ?? [])];
}

export function researchWorkflow(options: ResearchWorkflowOptions): WorkflowDefinition<ResearchInput, CycleResult[], ResearchActivities> {
  const atOnce = Math.max(1, options.atOnce ?? 2);
  return defineWorkflow<ResearchInput, CycleResult[], ResearchActivities>({
    name: RESEARCH_WORKFLOW,
    version: 1,
    startOn: [{ event: RESEARCH_REQUESTED, input: (event) => (event.payload ?? {}) as ResearchInput, ifRunning: "ignore" }],
    // A request that finds a failed run picks that run up where it failed, with the sessions it has paid for. One that finds a finished run starts anew.
    retryOn: [RESEARCH_REQUESTED],
    async run(ctx, input) {
      const results: CycleResult[] = [];
      const all = cycleAssignments(options);
      const assignments = input.only?.length ? all.filter((a) => input.only!.includes(a.id)) : all;
      const cycles = input.everyDays ? (input.cycles ?? Number.POSITIVE_INFINITY) : 1;
      for (let n = 1; n <= cycles; n++) {
        const date = dayIn(ctx.now(), options.timeZone ?? "America/Los_Angeles");
        const cycle = results.some((r) => r.date === date) ? `${date}-${n}` : date;
        const work = ctx.execution === 1 ? cycle : `${cycle}.run-${ctx.execution}`;
        const sessions: SessionSummary[] = [];
        for (const kind of ["recheck", "discover"] as const) {
          const batch = assignments.filter((a) => a.kind === kind);
          if (batch.length === 0) continue;
          ctx.step(kind, n);
          for (let i = 0; i < batch.length; i += atOnce) {
            // One more try when a session breaks (the model could not be reached). It goes on with the same session and the same work folder.
            sessions.push(...(await Promise.all(batch.slice(i, i + atOnce).map((assignment) => ctx.activity("research.session", { cycle, work, today: date, assignment }, { retries: 1, backoffMs: 60_000 })))));
          }
        }
        ctx.step("propose", n);
        const result = await ctx.activity("research.propose", { cycle, work, date, assignments, sessions }, { retries: 1, backoffMs: 60_000 });
        ctx.log(`cycle ${cycle}: ${result.counts.confirmed} confirmed, ${result.counts.differs} differ, ${result.counts.upcoming} upcoming, ${result.counts.notFound} not found; proposed on ${result.proposal.branch}`, result.counts);
        results.push(result);
        if (n < cycles) {
          ctx.step("waiting", n);
          await ctx.sleep((input.everyDays ?? 30) * DAY_MS);
        }
      }
      return results;
    },
  });
}

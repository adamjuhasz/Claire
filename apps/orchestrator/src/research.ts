/**
 * The engine with the rule research workflow and the two things it needs
 * done: a browser session on one assignment, and the proposal.
 *
 * It is an engine of its own, apart from the one that runs people's cases.
 * Research holds no person's data: it has no knowledge store, no mail, no
 * message to anyone, and none of the activities that reach those. Its browser
 * only reads, and is told not to open the hosts where a person signs in.
 * What it finds goes into a folder and onto a branch, and nowhere else.
 */
import { existsSync, rmSync } from "node:fs";
import { join } from "node:path";
import { modelName, runSession, type AgentModel, type BrowserOptions, type PageView, type SessionEvent, type SessionOptions } from "@claire/agent";
import type { RulePack } from "@claire/leave-rules";
import {
  assignmentMessage,
  checkCycle,
  EDD_SIGN_IN_HOSTS,
  firecrawlPdfReader,
  listSources,
  mergeWork,
  openRouterPdfReader,
  readClosing,
  readFindings,
  researchProfile,
  researchWorkflow,
  writeCycle,
  type Assignment,
  type CycleResult,
  type PdfReader,
  type Proposer,
  type ProposeRequest,
  type ResearchActivities,
  type SessionRequest,
  type SessionSummary,
} from "@claire/rule-research";
import { WorkflowEngine, type ActivityContext, type ActivityHandlers, type Clock, type EngineEvent } from "@claire/workflow";

export interface ResearchOptions {
  /** Path of the SQLite file that holds the research runs, or `:memory:`. */
  store: string;
  clock?: Clock;
  /** The rules to keep true. */
  pack: RulePack;
  /** What to learn beyond the pack's figures. */
  topics?: Assignment[];
  model: AgentModel;
  /** What the model is shown of a page. Default `dom`: law is text. */
  view?: PageView;
  /** Folder for each cycle's sessions and work. Not part of the repository. */
  workRoot: string;
  /** Puts a finished cycle in front of a person. */
  proposer: Proposer;
  /** Where a cycle goes in the repository. Default `rules/<jurisdiction>/research/<cycle>`. */
  into?: (cycle: string) => string;
  /** Hosts the research browser does not open. Default: where a person signs in to EDD. */
  blockHosts?: string[];
  /**
   * What turns a PDF into text. Default: OpenRouter's parser, free for a PDF
   * that holds text and paid by the page for a scan. `false` leaves research
   * with no way to read a PDF.
   */
  pdf?: PdfReader | false;
  /** The Firecrawl key and address, when they are not in the environment (`FIRECRAWL_API_KEY`). Which browser research uses is not a setting: see `RESEARCH_ENGINE`. */
  firecrawl?: BrowserOptions["firecrawl"];
  /**
   * Whether a session may start helpers: researchers with a browser of their
   * own, one for each body of law its questions rest on. Default true, with
   * the usual limits (3 at work, 6 in a session). `false`: a session works
   * alone. In a run of the same cycle both ways, helpers found about twice as
   * much, more of it from the law itself, in less time and at more cost.
   */
  helpers?: boolean | { maxWorking?: number; maxAgents?: number };
  /**
   * Whether a session's own agent has code mode: scripts that call its tools, with only their output coming back to
   * it. Left out: on for a session with helpers, off for one that works alone. A helper never has it.
   */
  codemode?: boolean;
  /** Figures asked for in one recheck session. Default 6. */
  perSession?: number;
  /** Sessions run at once. Default 2. */
  atOnce?: number;
  /** Most rounds of tool calls in one session. Default 500. The time limit below is the one a long session meets first. */
  maxTurns?: number;
  /** Real time one session may take. Default 60 minutes, which is also the longest a Firecrawl browser lives. */
  timeoutMs?: number;
  models?: SessionOptions["models"];
  onEvent?: (event: EngineEvent) => void;
  onSessionEvent?: (event: SessionEvent, where: { cycle: string; assignment: string }) => void;
}

/**
 * The browser every research session runs in. It is fixed here and is not an
 * option: the legislature's code site and the regulations site refuse a
 * headless browser on this kind of machine, so a research session in the
 * local browser reaches agency pages and never the law itself. Research holds
 * no person's data, so nothing private passes through the service.
 */
export const RESEARCH_ENGINE = "firecrawl" as const;

const safe = (text: string): string => text.replace(/[^a-zA-Z0-9._-]+/g, "_");

/** `us-ca.sdi` is a pack of `us-ca`. */
const jurisdiction = (pack: RulePack): string => safe(pack.id.split(".")[0] ?? pack.id);

const workDir = (options: ResearchOptions, work: string, assignment: string): string => join(options.workRoot, safe(work), safe(assignment), "work");

/** The `research.session` activity: one browser session on one assignment. It gives back how the session went; the findings are in its work folder. */
export function researchSessionActivity(options: ResearchOptions): (input: SessionRequest, actx: ActivityContext) => Promise<SessionSummary> {
  const blockHosts = options.blockHosts ?? EDD_SIGN_IN_HOSTS;
  // A PDF is fetched under the same limits as a page: the hosts the browser is kept from are kept from this too.
  // A site that refuses this machine the file is read the way its pages are: through Firecrawl.
  const pdf = options.pdf === false ? undefined : { reader: options.pdf ?? openRouterPdfReader(), whenRefused: firecrawlPdfReader(options.firecrawl), blockHosts };
  return async ({ cycle, work, today, assignment }, actx) => {
    const dir = workDir(options, work, assignment.id);
    let refused = 0;
    const result = await runSession({
      // The same folder on every try, so a session that was cut off goes on where it stopped.
      stateDir: join(options.workRoot, safe(work), safe(assignment.id), "session"),
      sessionId: "research",
      input: assignmentMessage(assignment, today),
      profile: researchProfile({ dir, assignment, pdf, helpers: options.helpers ?? true, ...(options.codemode !== undefined ? { codemode: options.codemode } : {}) }),
      model: options.model,
      view: options.view ?? "dom",
      browser: { engine: RESEARCH_ENGINE, firecrawl: options.firecrawl, reading: true, blockHosts },
      now: () => actx.now(),
      maxTurns: options.maxTurns ?? 500,
      timeoutMs: options.timeoutMs ?? 60 * 60_000,
      // Research reads public pages and is not recorded: no pictures, no video.
      recordShots: false,
      recordVideo: false,
      models: options.models,
      onEvent: (event) => {
        if (event.type === "note" && event.name === "finding.refused") refused += 1;
        options.onSessionEvent?.(event, { cycle, assignment: assignment.id });
      },
    });
    // A session that broke (the model could not be reached) gets one more try from the engine. After that, what it has is what there is.
    if (result.outcome === "failed" && actx.attempt === 1) throw new Error(result.error ?? "The research session failed.");
    const closing = readClosing(result.closing);
    const findings = readFindings(dir);
    const answered = new Set(findings.map((f) => f.answers));
    // A session that did not end by itself listed nothing. Every question it left is then not found, and the report says why.
    const unlisted = assignment.questions.filter((q) => !answered.has(q.id) && !closing.notFound.some((item) => item.id === q.id));
    return {
      assignment: assignment.id,
      title: assignment.title,
      kind: assignment.kind,
      outcome: result.outcome,
      questions: assignment.questions.length,
      findings: findings.length,
      refused,
      sources: listSources(dir).length,
      notFound: [...closing.notFound, ...unlisted.map((q) => ({ id: q.id, tried: `The session ended (${result.outcome}) before it reported on this.` }))],
      leads: closing.leads,
      summary: closing.summary || result.message.slice(0, 600),
      turns: result.turns,
      browserSteps: result.browserSteps,
      costUsd: result.totalUsage.costUsd,
      error: result.error,
      ...(result.helpers && result.helpers.length > 0
        ? { helpers: result.helpers.map((h) => ({ name: h.name, answers: h.answers, findings: findings.filter((f) => f.by === h.name).length, browserSteps: h.browserSteps, costUsd: h.usage.costUsd })) }
        : {}),
    };
  };
}

/** The `research.propose` activity: bring the sessions' work together, write the records and the report, check the folder, and propose it. */
export function researchProposeActivity(options: ResearchOptions): (input: ProposeRequest) => Promise<CycleResult> {
  return async ({ cycle, work, date, assignments, sessions }) => {
    const out = join(options.workRoot, safe(work), "result");
    rmSync(out, { recursive: true, force: true });
    mergeWork(assignments.map((a) => workDir(options, work, a.id)).filter((dir) => existsSync(dir)), out);
    const written = writeCycle(out, { pack: options.pack, date, model: modelName(options.model), assignments, sessions });
    const problems = [...checkCycle(out), ...written.packProblems];
    const c = written.counts;
    const proposal = await options.proposer.propose({
      branch: `rules/research-${safe(cycle)}`,
      title: `Rule research, ${date}: ${c.confirmed} of ${c.figures} figures confirmed, ${c.differs} differ`,
      body: [
        `Pack ${options.pack.id}. Confirmed ${c.confirmed}, differs ${c.differs}, upcoming ${c.upcoming}, not found ${c.notFound}.`,
        `New outside the pack: ${c.newFigures} figure findings, ${c.principles} principle findings. Questions left open: ${c.open}.`,
        problems.length === 0 ? "Every quote is in its saved page." : `The check of the folder found ${problems.length} problem(s). See report.md.`,
        "A proposal for review. Nothing here has changed the rules. Start with report.md.",
      ].join("\n"),
      from: out,
      into: options.into?.(cycle) ?? `rules/${jurisdiction(options.pack)}/research/${safe(cycle)}`,
    });
    return { cycle, date, counts: c, proposal, problems };
  };
}

export function createResearchEngine(options: ResearchOptions): WorkflowEngine {
  const activities: ActivityHandlers<ResearchActivities> = {
    "research.session": researchSessionActivity(options),
    "research.propose": researchProposeActivity(options),
  };
  return new WorkflowEngine({
    store: options.store,
    clock: options.clock,
    workflows: [researchWorkflow({ pack: options.pack, topics: options.topics, perSession: options.perSession, atOnce: options.atOnce })],
    activities,
    onEvent: options.onEvent,
  });
}

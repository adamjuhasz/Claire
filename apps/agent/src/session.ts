/**
 * One execution session of the agent, on Pi Durable.
 *
 * A session is one run of the model: it gets an input, works in the browser,
 * and ends by calling its profile's closing tool. What kind of work it does
 * is the profile's business (`profile.ts`): one task for one person, or
 * research on public pages. Everything it says and does is stored in
 * `stateDir`, so a session that was cut off (the process died) can be run
 * again with the same `sessionId` and picks up where it stopped, with a
 * fresh browser.
 *
 * A profile with `helpers` lets the session's agent start background agents
 * (`pi-background-agents`). Each helper is a conversation of its own in the
 * same store, with a browser of its own that is opened when it first acts and
 * closed when its work ends. The session is over when its own agent's run
 * ends: helpers still at work then are stopped.
 *
 * Deciding *when* to start or restart a session is not done here. That is the
 * job of whatever calls `runSession`: a workflow engine in the product, the
 * trial runner in an eval.
 */
import { appendFileSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { BACKGROUND_CONTEXT } from "@earendil-works/chord/context";
import { createModels, type Models } from "@earendil-works/pi-ai/models";
import { anthropicProvider } from "@earendil-works/pi-ai/providers/anthropic";
import { googleProvider } from "@earendil-works/pi-ai/providers/google";
import { openaiProvider } from "@earendil-works/pi-ai/providers/openai";
import { openrouterProvider } from "@earendil-works/pi-ai/providers/openrouter";
import { createRegistry, defineExtension, GenerationTask, Harness, hook, section, type Conversation, type ConversationId } from "@earendil-works/pi-durable";
import { Agents, backgroundAgents, drain, hostReach, Origin, statusOf, TOOLS as HELPER_TOOLS, usageOf, type Reach } from "pi-background-agents";
import { markTransient } from "./transient.ts";
import { leaveThinkingToProvider } from "./thinking.ts";
import { openNodeSqliteStorage } from "@earendil-works/pi-durable/storage/sqlite/node";
import { BrowserDriver, createBrowserExtension, PAGE_VIEW_MARK, type BrowserEngine, type BrowserOptions, type BrowserStep, type PageView } from "@claire/browser";
import { checkOutcome, type BrowserTask, type TaskOutcome } from "@claire/browser-task";
import type { Profile } from "./profile.ts";
import { viewNote } from "./prompt.ts";
import { taskProfile, type VerificationAnswer, type VerificationRequest } from "./tools/control.ts";

export interface AgentModel {
  /** A pi-ai provider name: `openrouter`, `anthropic`, `openai` or `google`. */
  provider: string;
  modelId: string;
  /** How hard the model thinks, where the model has such a setting. Left out, the provider's own default for the model applies; `off` turns thinking off where the model allows it. */
  thinkingLevel?: "off" | "minimal" | "low" | "medium" | "high" | "xhigh";
}

export interface SessionOptions {
  /** Folder that keeps this agent's stored conversation and its records. One folder per user request. */
  stateDir: string;
  /** Names this session. Running the same id again goes on with that session instead of starting a second one. */
  sessionId: string;
  /** What the session starts with. With `task`, `taskMessage(...)`. */
  input: string;
  /**
   * Run the session for this one task. The agent has no user to ask and no
   * session to come back to: it ends with a report, one of the task's
   * outcomes, which comes back as `taskOutcome`. Give this or `profile`.
   */
  task?: BrowserTask;
  /** Run the session with this profile, in place of the task profile. What its closing tool was called with comes back as `closing`. */
  profile?: Profile;
  /** With `task`: fetches the sign-in code or link a site sent to the person. */
  verification?: (request: VerificationRequest) => Promise<VerificationAnswer>;
  model: AgentModel;
  /** What the model is shown of a page. */
  view: PageView;
  browser?: BrowserOptions;
  /** The clock the agent goes by. Defaults to the real one. */
  now?: () => Date | Promise<Date>;
  /** The user's time zone. Default America/Los_Angeles. */
  timeZone?: string;
  /** Most rounds of tool calls in one run of the session. Default 500: a stop for a model that loops, set well past what real work takes. `timeoutMs` is the limit a long session meets first. */
  maxTurns?: number;
  /** Stop the session after this much real time. Default 30 minutes. */
  timeoutMs?: number;
  /** How many of the newest page views stay in the model's context. Default 3 (up to 5 between trims). */
  keepViews?: number;
  /** Save a picture of the page after every browser action, under `stateDir/shots`. Default true. */
  recordShots?: boolean;
  /** For tests: the model collection to use in place of the built-in providers. */
  models?: Models;
  onEvent?: (event: SessionEvent) => void;
}

export type SessionEvent =
  | { type: "session.start"; sessionId: string; at: string; model: AgentModel; view: PageView; /** Where the session's browser runs. */ engine: BrowserEngine; input: string }
  | ({ type: "browser.step"; sessionId: string; at: string; n: number; shot?: string; /** The helper whose browser it was. Left out for the session's own. */ by?: string } & BrowserStep)
  /** A line a profile's own tool wrote for the record. */
  | { type: "note"; sessionId: string; at: string; name: string; data?: unknown }
  | { type: "verification.asked"; sessionId: string; at: string; kind: "code" | "link"; found: boolean }
  | { type: "session.end"; sessionId: string; at: string; result: SessionResult };

export interface UsageTotals {
  inputTokens: number;
  outputTokens: number;
  cacheReadTokens: number;
  cacheWriteTokens: number;
  costUsd: number;
}

export interface SessionResult {
  /**
   * - `complete`: the session ended itself with its closing tool.
   * - `stopped`: the run ended without it (it answered in plain words, or ran out of turns or time).
   * - `failed`: the run broke (the model could not be reached, or an error in the host).
   */
  outcome: "complete" | "stopped" | "failed";
  /** In a task session, the notes of its report. Otherwise the model's last words. */
  message: string;
  /** In a task session that ended with a report: the report. */
  taskOutcome?: TaskOutcome;
  /** What the closing tool was called with, in a session that ended itself. */
  closing?: Record<string, unknown>;
  /** Model responses in this session. */
  turns: number;
  /** Browser tool calls in this session, its helpers' included. */
  browserSteps: number;
  /** The helpers the session's agent started, when its profile allows them. Their spend is part of `usage`. */
  helpers?: HelperSummary[];
  /** Spend of this session. */
  usage: UsageTotals;
  /** Spend of every session stored in `stateDir`, this one included. */
  totalUsage: UsageTotals;
  durationMs: number;
  error?: string;
}

/** How one helper's work went. */
export interface HelperSummary {
  name: string;
  /** Answers it reported to the session's agent. */
  answers: number;
  browserSteps: number;
  usage: UsageTotals;
}

const context = BACKGROUND_CONTEXT;
const DEFAULT_TIME_ZONE = "America/Los_Angeles";

/** A model collection with the providers an eval is likely to name. Keys come from the usual environment variables. */
export function defaultModels(): Models {
  const models = createModels();
  models.setProvider(openrouterProvider());
  models.setProvider(anthropicProvider());
  models.setProvider(openaiProvider());
  models.setProvider(googleProvider());
  return models;
}

/** Whether the model takes pictures, by its provider's list of models. A model the list does not have is taken to. */
export function readsPictures(model: AgentModel, models: Models = defaultModels()): boolean {
  const known = models.getModel(model.provider, model.modelId);
  return known === undefined || known.input.includes("image");
}

type AnyMessage = { role?: string; toolName?: string; content?: unknown };

/**
 * Cut the page views out of all but the newest tool results before a request
 * goes to the model. Old views are large (a picture, or a long outline) and
 * out of date. The cut moves in steps of `keep`, so the start of the context
 * stays the same for a few requests in a row and the provider's cache holds.
 */
export function trimOldViews<M extends AnyMessage>(messages: readonly M[], keep: number): M[] {
  const withView: number[] = [];
  messages.forEach((message, index) => {
    if (message.role !== "toolResult" || !Array.isArray(message.content)) return;
    const holdsView = message.content.some((part: { type?: string; text?: string }) => part.type === "image" || (part.type === "text" && typeof part.text === "string" && part.text.includes(PAGE_VIEW_MARK)));
    if (holdsView) withView.push(index);
  });
  if (withView.length <= keep) return [...messages];
  const cut = Math.floor((withView.length - keep) / keep) * keep;
  if (cut <= 0) return [...messages];
  const drop = new Set(withView.slice(0, cut));
  return messages.map((message, index) => {
    if (!drop.has(index)) return message;
    const content = (message.content as Array<{ type?: string; text?: string }>).flatMap((part) => {
      if (part.type === "image") return [];
      if (part.type !== "text" || typeof part.text !== "string") return [part];
      const at = part.text.indexOf(PAGE_VIEW_MARK);
      if (at < 0) return [part];
      // Keep the note and the page's title and address; drop the body.
      const after = part.text.slice(at + PAGE_VIEW_MARK.length);
      const bodyAt = after.indexOf("\n\n");
      const head = bodyAt < 0 ? after : after.slice(0, bodyAt);
      return [{ ...part, text: `${part.text.slice(0, at)}${head.trim()}\n(An older view of this page was here. It was removed to save space.)` }];
    });
    return { ...message, content };
  });
}

function totals(usage: { models?: Record<string, unknown> } | undefined): UsageTotals {
  const out: UsageTotals = { inputTokens: 0, outputTokens: 0, cacheReadTokens: 0, cacheWriteTokens: 0, costUsd: 0 };
  for (const value of Object.values(usage?.models ?? {})) {
    const u = value as { input?: number; output?: number; cacheRead?: number; cacheWrite?: number; cost?: { total?: number } };
    out.inputTokens += u.input ?? 0;
    out.outputTokens += u.output ?? 0;
    out.cacheReadTokens += u.cacheRead ?? 0;
    out.cacheWriteTokens += u.cacheWrite ?? 0;
    out.costUsd += u.cost?.total ?? 0;
  }
  return out;
}

function minus(a: UsageTotals, b: UsageTotals): UsageTotals {
  return {
    inputTokens: a.inputTokens - b.inputTokens,
    outputTokens: a.outputTokens - b.outputTokens,
    cacheReadTokens: a.cacheReadTokens - b.cacheReadTokens,
    cacheWriteTokens: a.cacheWriteTokens - b.cacheWriteTokens,
    costUsd: a.costUsd - b.costUsd,
  };
}

type Entry = { id: number; kind?: string; model?: ReadonlyArray<{ role?: string; content?: unknown; toolName?: string; isError?: boolean; stopReason?: string; errorMessage?: string }> };

async function entriesAfter(root: Conversation, after: number): Promise<Entry[]> {
  const out: Entry[] = [];
  let cursor: unknown;
  for (;;) {
    const page = (await root.entries({ order: "ascending", minEntryId: after as never } as never, 200, cursor as never, context)) as unknown as { items: Entry[]; next?: unknown };
    out.push(...page.items);
    if (!page.next || page.items.length === 0) break;
    cursor = page.next;
  }
  return out;
}

/** Everything stored for a conversation, with pictures left out. For records and debugging. */
export async function exportTranscript(stateDir: string): Promise<unknown[]> {
  const storage = await openNodeSqliteStorage(join(stateDir, "session.sqlite"));
  const harness = await Harness.open(storage, { models: createModels(), registry: createRegistry(), readOnly: true } as never, context);
  try {
    const root = await harness.root(context);
    return slim(await entriesAfter(root, 0));
  } finally {
    await harness.close(context);
  }
}

function slim(entries: Entry[]): unknown[] {
  return entries.map((entry) => ({
    id: entry.id,
    kind: entry.kind,
    messages: entry.model?.map((message) => ({
      ...message,
      content: Array.isArray(message.content)
        ? message.content.map((part: { type?: string; data?: string }) => (part.type === "image" ? { type: "image", bytes: Math.round(((part.data ?? "").length * 3) / 4) } : part))
        : message.content,
    })),
  }));
}

export async function runSession(options: SessionOptions): Promise<SessionResult> {
  const started = Date.now();
  const timeZone = options.timeZone ?? DEFAULT_TIME_ZONE;
  const now = options.now ?? (() => new Date());
  const keepViews = Math.max(1, options.keepViews ?? 4);
  const recordShots = options.recordShots ?? true;
  mkdirSync(options.stateDir, { recursive: true });
  const shotsDir = join(options.stateDir, "shots");
  if (recordShots) mkdirSync(shotsDir, { recursive: true });
  const tracePath = join(options.stateDir, "trace.jsonl");
  const emit = (event: SessionEvent): void => {
    appendFileSync(tracePath, `${JSON.stringify(event)}\n`);
    options.onEvent?.(event);
  };
  const stamp = (): string => new Date().toISOString();

  let browserSteps = 0;
  let nudges = 0;
  const driver = new BrowserDriver(options.browser);
  if (!options.task && !options.profile) throw new Error("A session needs a task or a profile.");
  let harness: Harness | undefined;
  /** Set once the stored conversation is open. Every conversation but this one is a helper's. */
  let rootId = "";
  let reach: Reach | undefined;
  const helperBrowsers = new Map<string, BrowserDriver>();
  const helperNames = new Map<string, string>();
  const helperSteps = new Map<string, number>();
  /** Helpers' browsers on their way out. Waited for when the session ends. */
  const closing: Array<Promise<void>> = [];
  let waitNudges = 0;
  const profile: Profile =
    options.profile ??
    taskProfile({
      task: options.task!,
      verification: options.verification,
      onVerification: (request, answer) => emit({ type: "verification.asked", sessionId: options.sessionId, at: stamp(), kind: request.kind, found: Boolean(answer.value) }),
    });

  const helpers = profile.helpers ? backgroundAgents({ maxWorking: profile.helpers.maxWorking, maxAgents: profile.helpers.maxAgents, types: profile.helpers.types }) : undefined;
  const isHelper = (conversationId: string): boolean => helpers !== undefined && rootId !== "" && conversationId !== "" && conversationId !== rootId;
  const driverOf = (conversationId: string): BrowserDriver => {
    if (!isHelper(conversationId)) return driver;
    let own = helperBrowsers.get(conversationId);
    if (!own) {
      own = new BrowserDriver(options.browser);
      helperBrowsers.set(conversationId, own);
    }
    return own;
  };
  const helperOf = async (conversationId: string): Promise<string | undefined> => {
    if (!isHelper(conversationId)) return undefined;
    const known = helperNames.get(conversationId);
    if (known) return known;
    const name = (await harness?.snapshot(Origin, Number(conversationId) as ConversationId, context))?.name;
    if (name) helperNames.set(conversationId, name);
    return name;
  };
  const working = async (): Promise<string[]> => {
    if (!reach) return [];
    const busy = (await statusOf(reach, Number(rootId) as ConversationId, context)).filter((agent) => agent.state !== "idle" && agent.state !== "paused").map((agent) => agent.name);
    // An answer between a helper and the session's agent: it would start a turn of its own if the session ended now.
    const carried = Object.values((await reach.snapshot(Agents, Number(rootId) as ConversationId, context))?.carriers ?? {}).filter((each) => !each.dropped).map((each) => each.agent);
    return [...new Set([...busy, ...carried])];
  };

  const registry = createRegistry();
  registry.install(
    defineExtension({
      name: "claire.prompt",
      sections: [section("role", (input) => (isHelper(String(input.conversationId)) ? profile.helpers!.role : profile.role), { tag: false }), section("page_view", () => viewNote(options.view))],
      hooks: [
        hook(GenerationTask, {
          beforeRequest: (request) => ({ messages: trimOldViews(request.messages as never, keepViews) as never }),
          // No thinking level was asked for: say nothing about it, so the provider's default for the model applies.
          beforeProviderRequest: (request) => (options.model.thinkingLevel === undefined ? { payload: leaveThinkingToProvider(request.payload) } : undefined),
          // A provider error that a second try gets past is marked, so the harness tries the same turn again.
          afterResponse: (message) => void markTransient(message as never),
          // A model that stops with plain words has not ended the session. Say so, twice at most.
          // A helper that stops with plain words has answered: that is how its work ends.
          onYield: async (_answer, api) => {
            if (isHelper(String(api.conversationId))) return undefined;
            const still = await working();
            if (still.length > 0 && waitNudges < 3) {
              waitNudges += 1;
              return { kind: "continue", continue: `You stopped while helpers are still at work: ${still.join(", ")}. Their answers reach you only while you work. Go on with your own reading, or call ${HELPER_TOOLS.wait} until they have answered.` };
            }
            if (nudges >= 2) return undefined;
            nudges += 1;
            return { kind: "continue", continue: profile.nudge };
          },
          // A helper's browser is paid by the minute. Its work has ended, so the browser goes. A later message opens a new one.
          // The run does not wait for it: a helper that has answered is done, and the session may end on its answer.
          afterRun: (_run, api) => {
            const id = String(api.conversationId);
            const own = isHelper(id) ? helperBrowsers.get(id) : undefined;
            if (!own) return undefined;
            helperBrowsers.delete(id);
            closing.push(own.close().catch(() => undefined));
            return undefined;
          },
        }),
      ],
    }),
  );
  registry.install(
    createBrowserExtension({
      driver: driverOf,
      view: options.view,
      tools: profile.browserTools,
      onStep: async (step, from) => {
        browserSteps += 1;
        const n = browserSteps;
        const by = await helperOf(from.conversationId);
        if (by) helperSteps.set(by, (helperSteps.get(by) ?? 0) + 1);
        let shot: string | undefined;
        if (recordShots && from.driver.isOpen) {
          shot = `shots/${options.sessionId}-${String(n).padStart(3, "0")}.png`;
          await from.driver.record(join(options.stateDir, shot));
        }
        emit({ type: "browser.step", sessionId: options.sessionId, at: stamp(), n, shot, ...(by ? { by } : {}), ...step });
      },
    }),
  );
  if (helpers) registry.install(helpers.extension);
  registry.install(
    profile.tools({
      driver,
      driverOf,
      helperOf,
      working,
      stateDir: options.stateDir,
      sessionId: options.sessionId,
      now,
      timeZone,
      note: (name, data) => emit({ type: "note", sessionId: options.sessionId, at: stamp(), name, data }),
    }),
  );

  emit({ type: "session.start", sessionId: options.sessionId, at: stamp(), model: options.model, view: options.view, engine: driver.engine, input: options.input });

  const empty: UsageTotals = { inputTokens: 0, outputTokens: 0, cacheReadTokens: 0, cacheWriteTokens: 0, costUsd: 0 };
  let result: SessionResult = { outcome: "failed", message: "", turns: 0, browserSteps: 0, usage: empty, totalUsage: empty, durationMs: 0 };
  try {
    const storage = await openNodeSqliteStorage(join(options.stateDir, "session.sqlite"));
    harness = await Harness.open(storage, { models: options.models ?? defaultModels(), registry, settings: { toolExecution: "sequential", retry: { maxRetries: 4 } } }, context);
    const before = totals((await harness.usage(context)) as never);
    // With helpers, the session's agent gets the six tools that start and reach them, and not the two a helper answers with.
    const agent = { model: { provider: options.model.provider, modelId: options.model.modelId }, thinkingLevel: options.model.thinkingLevel ?? null, maxTurns: options.maxTurns ?? 500, ...(helpers ? { tools: helpers.spawnerTools } : {}) };
    const root = await harness.root(context, { agent } as never);
    await root.configure(agent as never, context);
    rootId = String(root.id);
    if (helpers) reach = hostReach(harness, root);
    harness.resume();

    const submission = await root.submit({ type: "input", content: options.input, requestId: options.sessionId }, context);
    let timer: NodeJS.Timeout | undefined;
    const timedOut = new Promise<"timeout">((resolve) => {
      timer = setTimeout(() => resolve("timeout"), options.timeoutMs ?? 30 * 60_000);
    });
    const settled = await Promise.race([submission.wait(context), timedOut]);
    if (timer) clearTimeout(timer);

    let error: string | undefined;
    let userEntry = 0;
    if (settled === "timeout") {
      await root.abort(context).catch(() => undefined);
      error = "The session ran out of time.";
      userEntry = ((await submission.status(context)) as { entry?: number }).entry ?? 0;
    } else {
      userEntry = (settled as { entry?: number }).entry ?? 0;
      if (settled.status !== "done") error = `The run ended without an answer: ${JSON.stringify((settled as { reason?: unknown }).reason ?? "unknown")}`;
    }
    // The session is over. A helper still at work is stopped: its findings so far are kept, and nobody is left to read its answer.
    let helperList: HelperSummary[] | undefined;
    if (reach) {
      const stopped = await drain(reach, root.id, context, { minutes: 0 }).catch(() => ({ paused: [] as string[] }));
      if (stopped.paused.length > 0) emit({ type: "note", sessionId: options.sessionId, at: stamp(), name: "helpers.stopped", data: { names: stopped.paused } });
      const spent = await usageOf(reach, root.id, context);
      helperList = (await statusOf(reach, root.id, context)).map((each) => ({ name: each.name, answers: each.answers, browserSteps: helperSteps.get(each.name) ?? 0, usage: totals(spent[each.name] as never) }));
    }

    // Read the outcome from what was stored, so a session that was cut off and resumed reports the same way.
    const entries = await entriesAfter(root, userEntry);
    let closing: Record<string, unknown> | undefined;
    let report: TaskOutcome | undefined;
    let lastWords = "";
    let turns = 0;
    let modelError: string | undefined;
    // The last thing the model's side sent was an error, so the session broke off; it did not choose to stop.
    let endedOnError = false;
    for (const entry of entries) {
      for (const message of entry.model ?? []) {
        if (message.role !== "assistant") continue;
        turns += 1;
        endedOnError = message.stopReason === "error";
        if (endedOnError && message.errorMessage) modelError = message.errorMessage;
        const parts = Array.isArray(message.content) ? (message.content as Array<{ type?: string; text?: string; name?: string; arguments?: Record<string, unknown> }>) : [];
        const words = parts
          .filter((p) => p.type === "text" && p.text)
          .map((p) => p.text)
          .join("\n")
          .trim();
        if (words) lastWords = words;
        for (const part of parts) {
          if (part.type !== "toolCall" || part.name !== profile.closingTool) continue;
          closing = part.arguments ?? {};
          if (options.task && !options.profile) {
            const check = checkOutcome(options.task.outcome, closing);
            if (check.ok) report = check.outcome;
          }
        }
      }
    }
    // A closing call the tool refused (a report that does not fit) did not end the session.
    const ended = entries.some((entry) => (entry.model ?? []).some((m) => m.role === "toolResult" && m.toolName === profile.closingTool && m.isError !== true));
    const total = totals((await harness.usage(context)) as never);
    const base = { turns, browserSteps, usage: minus(total, before), totalUsage: total, durationMs: Date.now() - started, ...(helperList ? { helpers: helperList } : {}) };
    if (options.task && !options.profile && report && ended) result = { outcome: "complete", message: report.notes, taskOutcome: report, closing, ...base };
    else if (options.profile && closing && ended) result = { outcome: "complete", message: lastWords, closing, ...base };
    else if (error && turns === 0) result = { outcome: "failed", message: "", error: modelError ?? error, ...base };
    else if (modelError && (endedOnError || !lastWords)) result = { outcome: "failed", message: "", error: modelError, ...base };
    else result = { outcome: "stopped", message: lastWords, error, ...base };

    writeFileSync(join(options.stateDir, "transcript.json"), JSON.stringify(slim(await entriesAfter(root, 0)), null, 1));
  } catch (error) {
    result = { ...result, outcome: "failed", error: error instanceof Error ? error.message : String(error), browserSteps, durationMs: Date.now() - started };
  } finally {
    await driver.close();
    await Promise.all([...closing, ...[...helperBrowsers.values()].map((own) => own.close().catch(() => undefined))]);
    await harness?.close(context).catch(() => undefined);
  }
  emit({ type: "session.end", sessionId: options.sessionId, at: stamp(), result });
  return result;
}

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
 * With `recordVideo` the session ends with a video of itself, `session.mp4`
 * in `stateDir`, made from the pictures of its browser steps.
 *
 * A profile with `helpers` lets the session's agent start background agents
 * (`pi-background-agents`). Each helper is a conversation of its own in the
 * same store, with a browser of its own that is opened when it first acts and
 * closed when its work ends. The session is over when its own agent's run
 * ends: helpers still at work then are stopped.
 *
 * A profile with `codemode` gives the session's own agent Pi Durable's code
 * mode: it writes a script that calls its tools, the script runs in a sandbox
 * (QuickJS, with no network, files or clock of its own), and only what the
 * script prints comes back to the model. Helpers are denied the tool, and the
 * closing tool can be called by the model alone, so no script ends a session.
 *
 * Deciding *when* to start or restart a session is not done here. That is the
 * job of whatever calls `runSession`: a workflow engine in the product, the
 * trial runner in an eval.
 */
import { appendFileSync, existsSync, mkdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { BACKGROUND_CONTEXT } from "@earendil-works/chord/context";
import { createModels, type Models } from "@earendil-works/pi-ai/models";
import { CodemodeSandbox } from "@earendil-works/pi-codemode";
import { anthropicProvider } from "@earendil-works/pi-ai/providers/anthropic";
import { googleProvider } from "@earendil-works/pi-ai/providers/google";
import { openaiProvider } from "@earendil-works/pi-ai/providers/openai";
import { openrouterProvider } from "@earendil-works/pi-ai/providers/openrouter";
import { createRegistry, defineExtension, GenerationTask, Harness, hook, section, type Conversation, type ConversationId } from "@earendil-works/pi-durable";
import { CODEMODE_TOOL_NAME, createCodemodeExtension } from "@earendil-works/pi-durable/codemode";
import { Agents, backgroundAgents, drain, hostReach, Origin, statusOf, TOOLS as HELPER_TOOLS, usageOf, type Reach } from "pi-background-agents";
import { markTransient } from "./transient.ts";
import { leaveThinkingToProvider } from "./thinking.ts";
import { openNodeSqliteStorage } from "@earendil-works/pi-durable/storage/sqlite/node";
import { BrowserDriver, createBrowserExtension, PAGE_VIEW_MARK, type BrowserEngine, type BrowserOptions, type BrowserRecording, type BrowserStep, type PageView } from "@claire/browser";
import { checkOutcome, type BrowserTask, type TaskOutcome } from "@claire/browser-task";
import type { Profile } from "./profile.ts";
import { viewNote } from "./prompt.ts";
import { makeFilm } from "./film.ts";
import { describeStep, makeTimelapse, sessionFrames } from "./timelapse.ts";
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
  /** Save a picture of the page after every browser action, under `stateDir/shots`. Default true. With `recordVideo` the pictures are saved whatever this says. */
  recordShots?: boolean;
  /**
   * Make a video of the session when it ends, however it ends:
   * `stateDir/session.mp4`, the pictures in order with a caption for each
   * step. Default false. The video is made from the pictures, so they are
   * saved whatever `recordShots` says. It needs `ffmpeg`. A video that cannot
   * be made does not fail the session: `videoError` in the result says why,
   * and the pictures stay. A folder holds one video, so a session that is
   * recorded gets a folder of its own.
   *
   * `"screen"` makes the video from a recording of the browser's screen
   * instead: the whole session as it looked, the waits between the actions
   * too, not one picture for each action. A local browser only; a session in
   * a cloud browser gets the pictures.
   */
  recordVideo?: boolean | "screen";
  /** With `recordVideo: "screen"`: how many times faster than life the video plays. Default 1. */
  videoSpeed?: number;
  /**
   * With `recordVideo`: keep the pictures once the video is made. Default
   * false: they are deleted, for the video takes far less room. They are kept
   * anyway when no video could be made, and when the session broke in the
   * host before its run had ended, for that session may be run again and go on.
   */
  keepShots?: boolean;
  /**
   * With `recordVideo`: write under each picture what the step did and what
   * it typed. Default true. Set it to false for a video that people other
   * than operators watch: a caption shows a typed password in the clear,
   * where the page itself hides it.
   */
  videoCaptions?: boolean;
  /** The ffmpeg program that makes the video. Default: the one at `FFMPEG_PATH`, then `ffmpeg` on the PATH. */
  ffmpeg?: string;
  /** For tests: the model collection to use in place of the built-in providers. */
  models?: Models;
  onEvent?: (event: SessionEvent) => void;
}

export type SessionEvent =
  | { type: "session.start"; sessionId: string; at: string; model: AgentModel; view: PageView; /** Where the session's browser runs. */ engine: BrowserEngine; input: string }
  /** `n` numbers the session's browser steps from 1. A session that goes on after it was cut off counts on from the steps in its trace. `shot` is the step's picture, from `stateDir`. */
  | ({ type: "browser.step"; sessionId: string; at: string; n: number; shot?: string; /** The helper whose browser it was. Left out for the session's own. */ by?: string } & BrowserStep)
  /** A line a profile's own tool wrote for the record. */
  | { type: "note"; sessionId: string; at: string; name: string; data?: unknown }
  | { type: "verification.asked"; sessionId: string; at: string; kind: "code" | "link"; found: boolean }
  /** The last line of a session. With `recordVideo` the result names the video, or says why there is none. */
  | { type: "session.end"; sessionId: string; at: string; result: SessionResult };

export interface UsageTotals {
  inputTokens: number;
  outputTokens: number;
  cacheReadTokens: number;
  cacheWriteTokens: number;
  costUsd: number;
}

/** The video of a session. */
export interface SessionVideo {
  /** The absolute path of the MP4. */
  path: string;
  /** Pictures in it: one for each browser step that has one. In a screen recording: the browser steps it shows. */
  frames: number;
  /** `screen` when it is a recording of the browser's screen. Left out for a video made of pictures. */
  kind?: "screen";
  /** In a screen recording: how many times faster than life it plays. */
  speed?: number;
  /** How long it plays. */
  seconds: number;
  bytes: number;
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
  /** The work alone. The time it takes to make the video is not counted. */
  durationMs: number;
  error?: string;
  /** With `recordVideo`: the video that was made. */
  video?: SessionVideo;
  /** With `recordVideo`, when there is no video: why. There is no ffmpeg, the session took no picture, or the encoding failed. */
  videoError?: string;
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
    // What a script printed is what the model chose to keep. A page it echoed is not a view to cut: the cut would take the script's other lines with it.
    if (message.toolName === CODEMODE_TOOL_NAME) return;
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

/** The session's video, in its folder. */
const VIDEO = "session.mp4";

/** What earlier runs of a session left in its folder's trace: the number of its last browser step, and the video made when it ended. */
function earlierRuns(tracePath: string, sessionId: string): { steps: number; video?: SessionVideo } {
  const found: { steps: number; video?: SessionVideo } = { steps: 0 };
  if (!existsSync(tracePath)) return found;
  for (const line of readFileSync(tracePath, "utf8").split("\n")) {
    if (!line.trim()) continue;
    try {
      const event = JSON.parse(line) as { type?: string; sessionId?: string; n?: number; result?: { video?: SessionVideo } };
      if (event.sessionId !== sessionId) continue;
      if (event.type === "browser.step" && typeof event.n === "number") found.steps = Math.max(found.steps, event.n);
      if (event.type === "session.end" && event.result?.video) found.video = event.result.video;
    } catch {
      /* a line cut off by a crash */
    }
  }
  return found;
}

/**
 * Make the video of a session from the pictures in its folder, then let the
 * pictures go. It does not throw: what went wrong comes back as `videoError`.
 *
 * The video shows every browser step in the folder's trace whose picture is
 * still there. So a session that was cut off and went on in a later run gets
 * one video of all its steps: the cut-off run made no video and deleted
 * nothing. Should a session whose pictures were deleted take new ones in a
 * later run all the same, the new video is of the later ones alone and takes
 * the place of the first.
 */
async function film(options: { stateDir: string; ffmpeg?: string; earlier?: SessionVideo; dropShots: boolean; captions: boolean }): Promise<Pick<SessionResult, "video" | "videoError">> {
  const out = resolve(options.stateDir, VIDEO);
  // ffmpeg writes beside the video and the file is moved when it is whole, so a failed encoding leaves an earlier video as it was.
  const draft = resolve(options.stateDir, "session.part.mp4");
  try {
    const frames = sessionFrames(options.stateDir).map((frame) => (options.captions ? frame : { image: frame.image }));
    // A session run again after it ended does nothing new: it took no pictures this time, and those of its first run are gone. The video made then stands.
    if (frames.length === 0 && options.earlier && existsSync(out)) return { video: { ...options.earlier, path: out, bytes: statSync(out).size } };
    const made = await makeTimelapse({ frames, out: draft, ffmpeg: options.ffmpeg });
    if (!made.ok) return { videoError: made.reason };
    renameSync(draft, out);
    if (options.dropShots) rmSync(join(options.stateDir, "shots"), { recursive: true, force: true });
    return { video: { path: out, frames: made.frames, seconds: made.seconds, bytes: made.bytes } };
  } catch (error) {
    return { videoError: error instanceof Error ? error.message : String(error) };
  } finally {
    rmSync(draft, { force: true });
  }
}

/**
 * Make the video of a session from the recordings of its browser's tabs,
 * one after the other in the order the tabs opened, then let the recordings
 * go. Under the page, each browser step is named from the moment it was
 * done until the next. It does not throw.
 */
async function filmScreen(options: { stateDir: string; sessionId: string; tapes: BrowserRecording[]; recordDir: string; speed: number; ffmpeg?: string; earlier?: SessionVideo; captions: boolean }): Promise<Pick<SessionResult, "video" | "videoError">> {
  const out = resolve(options.stateDir, VIDEO);
  const draft = resolve(options.stateDir, "session.part.mp4");
  try {
    if (options.tapes.length === 0 && options.earlier && existsSync(out)) return { video: { ...options.earlier, path: out, bytes: statSync(out).size } };
    // The steps of the session's own browser, by this machine's clock. A helper's steps were in a browser of its own.
    const steps: Array<{ at: number; n: number; text: string }> = [];
    const tracePath = join(options.stateDir, "trace.jsonl");
    for (const line of existsSync(tracePath) ? readFileSync(tracePath, "utf8").split("\n") : []) {
      if (!line.trim()) continue;
      try {
        const event = JSON.parse(line) as { type?: string; sessionId?: string; at?: string; n?: number; by?: string } & Partial<BrowserStep>;
        if (event.type === "browser.step" && event.sessionId === options.sessionId && !event.by && event.at && typeof event.n === "number") steps.push({ at: Date.parse(event.at), n: event.n, text: describeStep(event) });
      } catch {
        /* a line cut off by a crash */
      }
    }
    const total = steps.length;
    const clips = options.tapes.map((tape) => ({
      video: tape.path,
      captions: options.captions
        ? steps
            .map((step, i) => ({ from: (step.at - tape.openedAt) / 1000, to: ((steps[i + 1]?.at ?? tape.closedAt) - tape.openedAt) / 1000, text: `step ${step.n} of ${total}\n${step.text}` }))
            .filter((caption) => caption.to > 0 && caption.from < (tape.closedAt - tape.openedAt) / 1000)
        : undefined,
    }));
    const made = await makeFilm({ clips, out: draft, speed: options.speed, ffmpeg: options.ffmpeg });
    if (!made.ok) return { videoError: made.reason };
    renameSync(draft, out);
    rmSync(options.recordDir, { recursive: true, force: true });
    return { video: { path: out, frames: total, seconds: made.seconds, bytes: made.bytes, kind: "screen", speed: options.speed } };
  } catch (error) {
    return { videoError: error instanceof Error ? error.message : String(error) };
  } finally {
    rmSync(draft, { force: true });
  }
}

export async function runSession(options: SessionOptions): Promise<SessionResult> {
  const started = Date.now();
  const timeZone = options.timeZone ?? DEFAULT_TIME_ZONE;
  const now = options.now ?? (() => new Date());
  const keepViews = Math.max(1, options.keepViews ?? 4);
  // A cloud browser is not recorded as video, so its session is filmed from pictures.
  const recordScreen = options.recordVideo === "screen" && (options.browser?.engine ?? "local") === "local";
  const recordVideo = Boolean(options.recordVideo ?? false);
  // A video made of pictures needs them, so such a session takes them.
  const recordShots = (recordVideo && !recordScreen) || (options.recordShots ?? true);
  const recordDir = join(options.stateDir, "screen");
  mkdirSync(options.stateDir, { recursive: true });
  const shotsDir = join(options.stateDir, "shots");
  if (recordShots) mkdirSync(shotsDir, { recursive: true });
  const tracePath = join(options.stateDir, "trace.jsonl");
  // A session that goes on after it was cut off counts its steps on from those in the trace, so no picture of the earlier run is written over.
  const earlier = earlierRuns(tracePath, options.sessionId);
  const emit = (event: SessionEvent): void => {
    appendFileSync(tracePath, `${JSON.stringify(event)}\n`);
    options.onEvent?.(event);
  };
  const stamp = (): string => new Date().toISOString();

  let browserSteps = 0;
  let nudges = 0;
  // Only the session's own browser is recorded. A helper's browser is not.
  const driver = new BrowserDriver(recordScreen ? { ...options.browser, recordDir } : options.browser);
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

  // A helper never gets code mode, whatever its type says: it is the controlling agent's tool.
  const helpers = profile.helpers
    ? backgroundAgents({ maxWorking: profile.helpers.maxWorking, maxAgents: profile.helpers.maxAgents, types: profile.helpers.types, denyTools: [...new Set([CODEMODE_TOOL_NAME, ...(profile.helpers.denyTools ?? [])])] })
    : undefined;
  // Scripts run in a worker of their own, with a heap of at most 256 MB. Made only for a profile that asks for code mode.
  const sandbox = profile.codemode ? new CodemodeSandbox({ memoryLimitBytes: 256 * 1024 * 1024 }) : undefined;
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
        const n = earlier.steps + browserSteps;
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
  const own = profile.tools({
    driver,
    driverOf,
    helperOf,
    working,
    stateDir: options.stateDir,
    sessionId: options.sessionId,
    now,
    timeZone,
    note: (name, data) => emit({ type: "note", sessionId: options.sessionId, at: stamp(), name, data }),
  });
  // The session ends when the model itself calls the closing tool: that call is what the outcome is read from.
  // So with code mode the tool is the model's alone, and a script that calls it is refused.
  registry.install(sandbox ? { ...own, tools: (own.tools ?? []).map((tool) => (tool.name === profile.closingTool ? { ...tool, callers: ["model"] as const } : tool)) } : own);
  // `models: false`: a script calls the agent's tools and nothing else. It does not reach other models.
  if (sandbox) registry.install(createCodemodeExtension({ sandbox, models: false }));

  emit({ type: "session.start", sessionId: options.sessionId, at: stamp(), model: options.model, view: options.view, engine: driver.engine, input: options.input });

  const empty: UsageTotals = { inputTokens: 0, outputTokens: 0, cacheReadTokens: 0, cacheWriteTokens: 0, costUsd: 0 };
  let result: SessionResult = { outcome: "failed", message: "", turns: 0, browserSteps: 0, usage: empty, totalUsage: empty, durationMs: 0 };
  /** The run came to an end and its outcome is stored. Running the session again adds nothing to it. */
  let settledRun = false;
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
    settledRun = true;
  } catch (error) {
    result = { ...result, outcome: "failed", error: error instanceof Error ? error.message : String(error), browserSteps, durationMs: Date.now() - started };
  } finally {
    await driver.close();
    await Promise.all([...closing, ...[...helperBrowsers.values()].map((own) => own.close().catch(() => undefined))]);
    await harness?.close(context).catch(() => undefined);
    await sandbox?.close().catch(() => undefined);
  }
  // The video is made here, with the transcript written and every browser closed: no picture is still to come, and a session that
  // broke in the host gets its video too. The pictures of such a session stay: its run may not be over, and a later run that goes
  // on with it then makes one video of the whole.
  if (recordScreen) {
    const filmed = await filmScreen({ stateDir: options.stateDir, sessionId: options.sessionId, tapes: driver.recordings, recordDir, speed: options.videoSpeed && options.videoSpeed > 0 ? options.videoSpeed : 1, ffmpeg: options.ffmpeg, earlier: earlier.video, captions: options.videoCaptions ?? true });
    result = { ...result, ...filmed };
    if (filmed.video && settledRun && !options.keepShots) rmSync(shotsDir, { recursive: true, force: true });
  } else if (recordVideo) result = { ...result, ...(await film({ stateDir: options.stateDir, ffmpeg: options.ffmpeg, earlier: earlier.video, dropShots: settledRun && !options.keepShots, captions: options.videoCaptions ?? true })) };
  emit({ type: "session.end", sessionId: options.sessionId, at: stamp(), result });
  return result;
}

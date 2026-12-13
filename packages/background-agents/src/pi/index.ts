/**
 * pi-background-agents in Pi's terminal agent.
 *
 * The model in Pi's session is the spawner. It gets the six
 * `background_agent_*` tools. Each agent it starts runs in this process, on
 * a Pi Durable harness that belongs to the session (see `host.ts`). What an
 * agent sends back (its answer when a loop ends, a note, a question) arrives
 * in Pi's session as a message. If Pi is idle the message starts a turn, and
 * if Pi is working it lands after the current tool round, the same as a
 * steer typed by a person.
 *
 * Besides the tools there is a widget above the editor that shows who is
 * working, a card for each message, and one command, `/background-agents`.
 */
import { basename, dirname, resolve } from "node:path";
import type { Message, Usage } from "@earendil-works/pi-ai";
import { buildSessionContext, convertToLlm, getAgentDir, loadProjectContextFiles, type ExtensionAPI, type ExtensionContext } from "@earendil-works/pi-coding-agent";
import { AssistantEntry, ToolResultEntry, UserEntry } from "@earendil-works/pi-durable";
import { Text } from "@earendil-works/pi-tui";
import { Type, type TSchema } from "typebox";
import { ABOUT, agentInstructions, Agents, confirm, drain, line, outbox, readLine, statusOf, TOOLS, usageOf, type AgentStatus, type AgentType, type History, type LineKind, type Said } from "../index.ts";
import { CONTEXT, modelsOf, openSessionAgents, storeDir, type SessionAgents } from "./host.ts";
import { noteSession, sweep } from "./cleanup.ts";
import { loadAgentTypes, typeDirs, type FileType } from "./types.ts";

/** The custom type of a message from a background agent in Pi's session. */
export const MESSAGE = "pi-background-agents";
/** A notice from this extension to the model, such as agents a past session paused. */
export const NOTICE = "pi-background-agents:notice";
/** An answer a person opened with the command. It is shown and is not part of the model's context. */
export const VIEW = "pi-background-agents:view";
/** The kind of the usage entries that count agents' spend in Pi's session totals. */
export const USAGE_KIND = "pi-background-agents:agent";
const WIDGET = "pi-background-agents";
const SETTINGS_KEY = "backgroundAgents";

export interface MessageDetails {
  /** The outbox item this message carries. Pi's session holds the item once an entry carries this id. */
  delivery: string;
  agent: string;
  kind: LineKind;
}

export interface Settings {
  /** How many agents may work at once. More work waits its turn. */
  maxWorking: number;
  /** The most agents one session may have. */
  maxAgents: number;
  /** How long a session that ends waits for working agents to finish, in minutes. 0 pauses them at once. */
  drainMinutes: number;
  /** The most characters of an answer a "done" message carries. The rest is read in pages. */
  reportChars: number;
  /** Tools no background agent gets, by name. */
  denyTools: string[];
}
type Limit = Exclude<keyof Settings, "denyTools">;
const LIMITS: Record<Limit, number> = { maxWorking: 8, maxAgents: 32, drainMinutes: 5, reportChars: 32_000 };
export const DEFAULTS: Settings = { ...LIMITS, denyTools: [] };

/** Reads `backgroundAgents` from Pi's settings. A value that cannot be used is named and the default stays. */
export function readSettings(all: unknown): { settings: Settings; problems: string[] } {
  const settings: Settings = { ...DEFAULTS, denyTools: [] };
  const problems: string[] = [];
  const section = typeof all === "object" && all !== null ? (all as Record<string, unknown>)[SETTINGS_KEY] : undefined;
  if (section === undefined) return { settings, problems };
  if (typeof section !== "object" || section === null || Array.isArray(section)) return { settings, problems: [`${SETTINGS_KEY} must be an object.`] };
  for (const key of Object.keys(LIMITS) as Limit[]) {
    const value = (section as Record<string, unknown>)[key];
    if (value === undefined) continue;
    const least = key === "drainMinutes" ? 0 : 1;
    if (typeof value !== "number" || !Number.isFinite(value) || value < least || (key !== "drainMinutes" && !Number.isInteger(value))) problems.push(`${SETTINGS_KEY}.${key} must be a number of at least ${least}, not ${JSON.stringify(value)}.`);
    else settings[key] = value;
  }
  const deny = (section as Record<string, unknown>).denyTools;
  if (deny !== undefined) {
    // Names that can be read are still denied when another entry cannot be: the list is there to keep tools back.
    const names = Array.isArray(deny) ? deny.flatMap((name) => (typeof name === "string" && name.trim() ? [name.trim()] : [])) : [];
    if (!Array.isArray(deny) || names.length !== deny.length) problems.push(`${SETTINGS_KEY}.denyTools must be a list of tool names, not ${JSON.stringify(deny)}.`);
    settings.denyTools = names;
  }
  return { settings, problems };
}

const BUSY = new Set<AgentStatus["state"]>(["working", "asking", "queued"]);
const plural = (count: number, one: string): string => `${count} ${one}${count === 1 ? "" : "s"}`;
const words = (error: unknown): string => (error instanceof Error ? error.message : String(error));

/** One line of the widget for one agent. */
export function widgetLine(agent: AgentStatus): string {
  const kind = agent.type ? ` (${agent.type})` : "";
  if (agent.state === "asking") return `? ${agent.name}${kind}  asks ${agent.questions.map((q) => `${q.id}: ${q.question}`).join("; ")}`;
  if (agent.state === "queued") return `… ${agent.name}${kind}  waiting its turn`;
  const now = agent.tools && agent.tools.length > 0 ? ` · ${agent.tools.map((tool) => tool.replace(/ \(.*\)$/, "")).join(", ")}` : "";
  return `● ${agent.name}${kind}  working · ${plural(agent.rounds ?? 0, "tool round")}${now}`;
}

/** The widget: the agents that are busy, and a count of the rest. Undefined when nobody is busy. */
export function widgetLines(all: AgentStatus[]): string[] | undefined {
  const busy = all.filter((agent) => BUSY.has(agent.state));
  if (busy.length === 0) return undefined;
  const rest = all.length - busy.length;
  return [`Background agents${rest > 0 ? ` (${rest} more idle)` : ""}`, ...busy.map((agent) => `  ${widgetLine(agent)}`)];
}

/** What a person reads at the top of a message card. */
const heading = (kind: LineKind): string => (kind === "done" ? "done" : kind === "note" ? "note" : kind.startsWith("asks ") ? `question ${kind.slice(5)}` : kind);

const numbers = (usage: Record<string, unknown> | undefined): Record<string, number> =>
  Object.fromEntries(Object.entries(usage ?? {}).flatMap(([key, value]) => (typeof value === "number" && Number.isFinite(value) ? [[key, value]] : [])));

/** `total` less `recorded`, counter by counter. Undefined when nothing grew. */
export function growth(total: Usage, recorded: Usage | undefined): Usage | undefined {
  const less = (a: Record<string, number>, b: Record<string, number>) => Object.fromEntries(Object.entries(a).map(([key, value]) => [key, Math.max(0, value - (b[key] ?? 0))]));
  const tokens = less(numbers(total as unknown as Record<string, unknown>), numbers(recorded as unknown as Record<string, unknown>));
  const cost = less(numbers(total.cost as unknown as Record<string, unknown>), numbers(recorded?.cost as unknown as Record<string, unknown>));
  if ((tokens.totalTokens ?? 0) <= 0 && (cost.total ?? 0) <= 1e-9) return undefined;
  return { ...tokens, cost } as unknown as Usage;
}

const add = (a: Usage | undefined, b: Usage): Usage => {
  const sum = (x: Record<string, number>, y: Record<string, number>) => Object.fromEntries([...new Set([...Object.keys(x), ...Object.keys(y)])].map((key) => [key, (x[key] ?? 0) + (y[key] ?? 0)]));
  return { ...sum(numbers(a as unknown as Record<string, unknown>), numbers(b as unknown as Record<string, unknown>)), cost: sum(numbers(a?.cost as unknown as Record<string, unknown>), numbers(b.cost as unknown as Record<string, unknown>)) } as unknown as Usage;
};

/**
 * Pi's conversation so far, as the messages its model is shown, without the
 * step that holds the tool call `callId` and anything after it. An agent
 * that starts as a fork starts with these.
 */
export function forkMessages(ctx: ExtensionContext, callId: string): Message[] {
  const { messages } = buildSessionContext(ctx.sessionManager.getEntries(), ctx.sessionManager.getLeafId());
  const all = convertToLlm(messages);
  const calls = (message: Message): string[] => (message.role === "assistant" ? message.content.flatMap((part) => (part.type === "toolCall" ? [part.id] : [])) : []);
  let cut = all.findIndex((message) => calls(message).includes(callId));
  if (cut === -1) {
    // The step with the call is not saved yet. Drop a last step whose calls have no results, so the copy ends on a whole step.
    const last = all.findLastIndex((message) => calls(message).length > 0);
    const answered = new Set(all.slice(last + 1).flatMap((message) => (message.role === "toolResult" ? [message.toolCallId] : [])));
    cut = last !== -1 && calls(all[last]!).some((id) => !answered.has(id)) ? last : all.length;
  }
  return all.slice(0, cut);
}

export default function backgroundAgentsExtension(pi: ExtensionAPI): void {
  let agents: SessionAgents | undefined;
  let opening: Promise<void> | undefined;
  let unavailable = "the session has not started";
  let ctxNow: ExtensionContext | undefined;
  let settings = DEFAULTS;
  let sessionKey = "";
  let context = "";
  let timer: ReturnType<typeof setInterval> | undefined;
  let stopWatching: (() => void) | undefined;
  /** Outbox items sent to Pi that its session does not hold yet. */
  const posted = new Set<string>();
  /** Waits a steer from the person ends. */
  const waits = new Set<AbortController>();
  /** What Pi's session already counts of each agent's spend, by agent and model. */
  const counted = new Map<string, Usage>();
  const told = new Set<string>();
  let quiet = false;

  const tell = (ctx: ExtensionContext | undefined, message: string, level: "info" | "warning" | "error" = "info"): void => {
    try {
      if (ctx?.hasUI) ctx.ui.notify(message, level);
      else if (level !== "info") console.error(`pi-background-agents: ${message}`);
    } catch {
      // A context from a session that has ended.
    }
  };

  const ready = async (): Promise<SessionAgents> => {
    await opening;
    if (!agents) throw new Error(`Background agents are not available: ${unavailable}.`);
    return agents;
  };

  const loadTypes = (ctx: ExtensionContext): FileType[] => {
    const { types, ignored } = loadAgentTypes(typeDirs(getAgentDir(), ctx.cwd, ctx.isProjectTrusted()));
    const fresh = ignored.filter((reason) => !told.has(reason));
    for (const reason of fresh) told.add(reason);
    if (fresh.length > 0) tell(ctx, `Background agent types that were not loaded:\n${fresh.join("\n")}`, "warning");
    return types;
  };

  /** The ids of the outbox items Pi's session holds, on any branch. */
  const heldIn = (ctx: ExtensionContext): Set<string> => {
    const held = new Set<string>();
    try {
      for (const entry of ctx.sessionManager.getEntries()) {
        if (entry.type !== "custom_message" || entry.customType !== MESSAGE) continue;
        const id = (entry.details as Partial<MessageDetails> | undefined)?.delivery;
        if (typeof id === "string") held.add(id);
      }
    } catch {
      // A context from a session that has ended holds nothing.
    }
    return held;
  };

  /** Counts in Pi's session what agents spent since the last count. An entry per agent and model, so nothing counts twice. */
  const countUsage = async (session: SessionAgents): Promise<void> => {
    const usage = await usageOf(session.reach, session.root.id, CONTEXT);
    for (const [name, state] of Object.entries(usage)) {
      for (const [key, total] of Object.entries(state.models)) {
        const cut = key.indexOf("/");
        if (cut < 1) continue;
        const note = `${name}@${sessionKey}`;
        const slot = `${note}|${key}`;
        const grown = growth(total as unknown as Usage, counted.get(slot));
        if (!grown) continue;
        try {
          pi.appendUsage({ kind: USAGE_KIND, provider: key.slice(0, cut), model: key.slice(cut + 1), usage: grown, note });
          counted.set(slot, add(counted.get(slot), grown));
        } catch {
          // Pi could not save it. The next count tries again.
        }
      }
    }
  };

  /** Hands the outbox to Pi's session, and takes out what the session holds. */
  const pump = async (session: SessionAgents, ctx: ExtensionContext): Promise<void> => {
    // Quiet holds for one look only: the one at a session's start, or the one after an Escape.
    const wake = !quiet;
    quiet = false;
    const items = await outbox(session.reach, session.root.id, CONTEXT);
    if (items.length === 0) {
      posted.clear();
      return;
    }
    const held = heldIn(ctx);
    await confirm(session.reach, session.root.id, items.filter((item) => held.has(item.id)).map((item) => item.id), CONTEXT);
    const fresh = items.filter((item) => !held.has(item.id) && !posted.has(item.id));
    if (fresh.length === 0) return;
    if (fresh.some((item) => item.kind !== "note" && !item.kind.startsWith("asks "))) await countUsage(session);
    fresh.forEach((item, index) => {
      posted.add(item.id);
      const details: MessageDetails = { delivery: item.id, agent: item.agent, kind: item.kind };
      const event = item.kind === "done" ? "done" : item.kind === "note" ? "note" : item.kind.startsWith("asks ") ? "asked" : "failed";
      pi.events.emit(`background-agents:${event}`, { name: item.agent, kind: item.kind, text: item.text });
      // All but the last are added as they are. The last one wakes Pi: a turn if it is idle, a steer if it is working.
      pi.sendMessage({ customType: MESSAGE, content: line(item.agent, item.kind, item.text), display: true, details }, wake && index === fresh.length - 1 ? { triggerTurn: true, deliverAs: "steer" } : undefined);
    });
  };

  let running = false;
  let again = false;
  /** Brings the widget and Pi's session up to date. Calls made meanwhile fold into one more run. */
  const refresh = async (): Promise<void> => {
    if (running) {
      again = true;
      return;
    }
    running = true;
    try {
      do {
        again = false;
        const session = agents;
        const ctx = ctxNow;
        if (!session || !ctx) return;
        const all = await statusOf(session.reach, session.root.id, CONTEXT);
        try {
          if (ctx.hasUI) ctx.ui.setWidget(WIDGET, widgetLines(all), { placement: "aboveEditor" });
        } catch {
          // A context from a session that has ended.
        }
        await pump(session, ctx);
        const busy = all.some((agent) => BUSY.has(agent.state));
        if (busy && !timer) {
          timer = setInterval(kick, 1000);
          timer.unref?.();
        } else if (!busy && timer) {
          clearInterval(timer);
          timer = undefined;
        }
      } while (again);
    } catch (error) {
      // A harness that is closing reads nothing. The next session starts fresh.
      if (agents) tell(ctxNow, `Background agents: ${words(error)}`, "warning");
    } finally {
      running = false;
    }
  };
  const kick = (): void => {
    setTimeout(() => void refresh(), 0);
  };

  /** What every agent of this session is told: what it is, where it works, and the project's own instructions. */
  const instructions = (name: string): string => `${agentInstructions(name)}\n\nYou work in the folder ${ctxNow?.cwd ?? process.cwd()}.${context}`;

  const start = async (ctx: ExtensionContext): Promise<void> => {
    ctxNow = ctx;
    posted.clear();
    counted.clear();
    // What agents reported while no session was open is shown when one opens. It does not start a turn: the person just arrived.
    quiet = true;
    const read = readSettings(pi.getSettings());
    settings = read.settings;
    if (read.problems.length > 0) tell(ctx, read.problems.join("\n"), "warning");
    const sessionId = ctx.sessionManager.getSessionId();
    sessionKey = sessionId.slice(0, 8);
    try {
      const files = ctx.isProjectTrusted() ? loadProjectContextFiles({ cwd: ctx.cwd, agentDir: getAgentDir() }) : [];
      const text = files.map((file) => `## ${file.path}\n\n${file.content.trim()}`).join("\n\n");
      context = text ? `\n\n# Project instructions\n\n${text.length > 24_000 ? `${text.slice(0, 24_000)}\n[Cut here.]` : text}` : "";
    } catch {
      context = "";
    }
    // What the session already counts, so a resumed session does not count it again.
    for (const entry of ctx.sessionManager.getEntries()) {
      if (entry.type !== "usage" || entry.kind !== USAGE_KIND || !entry.note) continue;
      const slot = `${entry.note}|${entry.provider}/${entry.model}`;
      counted.set(slot, add(counted.get(slot), entry.usage));
    }
    // A session Pi does not save keeps its agents in memory.
    const sessionFile = ctx.sessionManager.getSessionFile();
    const dir = sessionFile ? storeDir(getAgentDir(), sessionId) : undefined;
    try {
      const session = await openSessionAgents({
        ...(dir ? { dir } : {}),
        models: await modelsOf(ctx.modelRegistry),
        cwd: ctx.cwd,
        limits: { maxWorking: settings.maxWorking, maxAgents: settings.maxAgents, reportChars: settings.reportChars, denyTools: settings.denyTools, instructions },
      });
      agents = session;
      if (dir && sessionFile) {
        // Agents of sessions that were deleted in Pi go too. Not waited for, and a failure costs nothing but disk.
        const folder = dirname(dir);
        void noteSession(folder, resolve(sessionFile))
          .then(() => sweep(dirname(folder), basename(folder)))
          .catch(() => undefined);
      }
      // The outbox and the agents' states live in one document. A change to it is something to show or to hand over.
      const watch = await session.harness.observeDoc(Agents, session.root.id, { advance: () => kick(), end: () => undefined }, CONTEXT);
      stopWatching = () => watch?.detach();
      const paused = (await statusOf(session.reach, session.root.id, CONTEXT)).filter((agent) => agent.state === "paused").map((agent) => agent.name);
      if (paused.length > 0) {
        const content = `[background agents] Paused when the last session ended: ${paused.join(", ")}. Each keeps what it knows. Send one a message with ${TOOLS.send} to carry on.`;
        const known = ctx.sessionManager.getEntries().some((entry) => entry.type === "custom_message" && entry.customType === NOTICE && entry.content === content);
        if (!known) pi.sendMessage({ customType: NOTICE, content, display: true });
      }
      kick();
    } catch (error) {
      agents = undefined;
      unavailable = words(error);
      tell(ctx, `Background agents could not start: ${unavailable}`, "error");
    }
  };

  const stop = async (ctx: ExtensionContext, reason: string): Promise<void> => {
    await opening?.catch(() => undefined);
    const session = agents;
    agents = undefined;
    unavailable = "the session has ended";
    stopWatching?.();
    stopWatching = undefined;
    if (timer) clearInterval(timer);
    timer = undefined;
    for (const wait of waits) wait.abort();
    if (!session) return;
    try {
      // A reload opens the same store again at once, and the work carries on there. So there is nothing to wait for.
      if (reason !== "reload") {
        const busy = (await statusOf(session.reach, session.root.id, CONTEXT)).filter((agent) => BUSY.has(agent.state));
        if (busy.length > 0 && settings.drainMinutes > 0) {
          const waiting = `Waiting for ${plural(busy.length, "background agent")} to finish: ${busy.map((agent) => agent.name).join(", ")}. After ${plural(settings.drainMinutes, "minute")} the rest are paused. Set ${SETTINGS_KEY}.drainMinutes to change this.`;
          // When Pi quits it stops painting its screen, so in the terminal the reason for the wait goes on a line of its own.
          if (ctx.mode === "tui" && reason === "quit") process.stderr.write(`\n${waiting}\n`);
          else tell(ctx, waiting, "warning");
        }
        // A loop that is running finishes first. What it reports waits in the outbox for the session's next start.
        const { paused } = await drain(session.reach, session.root.id, CONTEXT, { minutes: settings.drainMinutes });
        if (paused.length > 0) tell(ctx, `Paused: ${paused.join(", ")}. A message carries one on when this session is resumed.`, "warning");
      }
      await countUsage(session);
    } catch (error) {
      tell(ctx, `Background agents: ${words(error)}`, "warning");
    } finally {
      try {
        if (ctx.hasUI) ctx.ui.setWidget(WIDGET, undefined);
      } catch {
        // The UI is gone already.
      }
      await session.close().catch(() => undefined);
    }
  };

  pi.on("session_start", async (_event, ctx) => {
    opening = start(ctx);
    await opening;
  });
  pi.on("session_shutdown", async (event, ctx) => {
    await stop(ctx, event.reason);
  });
  pi.on("agent_start", (_event, ctx) => {
    ctxNow = ctx;
  });
  pi.on("message_end", () => kick());
  pi.on("agent_settled", (event, ctx) => {
    ctxNow = ctx;
    // What was sent and is in no entry by now was dropped, as an Escape drops queued steers. It is sent again,
    // and after an Escape without waking Pi: the person just stopped it.
    setTimeout(() => {
      try {
        if (!ctx.hasPendingMessages()) posted.clear();
      } catch {
        return;
      }
      quiet = event.aborted;
      kick();
    }, 0);
  });
  // A steer from the person lands only after the current tool round. So it ends a wait for agents.
  pi.on("input", (event) => {
    if (event.streamingBehavior === "steer") for (const wait of waits) wait.abort();
    return { action: "continue" };
  });

  pi.on("before_agent_start", (event, ctx) => {
    ctxNow = ctx;
    const types = loadTypes(ctx);
    const once = ctx.mode === "print" || ctx.mode === "json";
    const lines = [
      `You can start background agents with ${TOOLS.spawn}. They work while you go on. What one sends you arrives as a message that starts with [background agent <name> ...]: its answer (done), a note, or a question to answer with ${TOOLS.send} and reply_to.`,
      ...(types.length > 0
        ? [
            "Agent types:",
            ...types.map((type) => `- ${type.name}: ${type.description}${type.tools ? ` Tools: ${type.tools.join(", ")}.` : ""}${type.denyTools ? ` Never: ${type.denyTools.join(", ")}.` : ""}${type.context === "fork" ? " Starts with a copy of this conversation." : ""}`),
          ]
        : []),
      ...(once ? [`This run ends with your answer. Before you answer, call ${TOOLS.wait} until every agent you still need has reported.`] : []),
    ];
    // A section keeps the rest of the prompt as it is, and so its cache.
    event.systemPromptOptions.sections["pi-background-agents"] = lines.join("\n");
  });

  /** Registers one of the six tools. The action's words are the result, and an error is thrown, as Pi expects. */
  const tool = <P extends TSchema>(
    name: string,
    label: string,
    description: string,
    parameters: P,
    act: (session: SessionAgents, params: never, callId: string, ctx: ExtensionContext, signal: AbortSignal | undefined) => Promise<Said>,
    promptSnippet?: string,
  ): void =>
    pi.registerTool({
      name,
      label,
      description,
      parameters,
      ...(promptSnippet ? { promptSnippet } : {}),
      execute: async (callId, params, signal, _onUpdate, ctx) => {
        ctxNow = ctx;
        const session = await ready();
        const result = await act(session, params as never, callId, ctx, signal);
        kick();
        if (result.isError) throw new Error(result.text);
        return { content: [{ type: "text" as const, text: result.text }], details: result.details ?? {} };
      },
    });
  const place = (session: SessionAgents, key: string) => ({ reach: session.reach, spawner: session.root.id, key });

  /** A model by `provider/model`, or by a model id that only one provider has. */
  const findModel = (ctx: ExtensionContext, wanted: string): { provider: string; modelId: string } | undefined => {
    const cut = wanted.indexOf("/");
    const exact = cut > 0 ? ctx.modelRegistry.find(wanted.slice(0, cut), wanted.slice(cut + 1)) : undefined;
    if (exact) return { provider: exact.provider, modelId: exact.id };
    const same = ctx.modelRegistry.getAvailable().filter((model) => model.id === wanted);
    return same.length === 1 ? { provider: same[0]!.provider, modelId: same[0]!.id } : undefined;
  };

  tool(
    TOOLS.spawn,
    "Start background agent",
    ABOUT.spawn,
    Type.Object({
      name: Type.String({ description: "A name for the agent: lower-case letters, digits and hyphens." }),
      task: Type.String({ description: "The whole task." }),
      type: Type.Optional(Type.String({ description: "A kind of agent, from the agent types you were told of. Left out: a general one with your tools." })),
      tools: Type.Optional(Type.Array(Type.String(), { description: "Give it only these of the tools it would get." })),
      model: Type.Optional(Type.String({ description: "provider/model. Left out: the type's model, or yours." })),
    }),
    async (session, params: { name: string; task: string; type?: string; tools?: string[]; model?: string }, callId, ctx) => {
      const types = loadTypes(ctx);
      const type = params.type === undefined ? undefined : types.find((each) => each.name === params.type);
      if (params.type !== undefined && !type) return { text: `There is no agent type named ${params.type}.${types.length > 0 ? ` The types are: ${types.map((each) => each.name).join(", ")}.` : " No types are set up."}`, isError: true };
      let model = ctx.model ? { provider: ctx.model.provider, modelId: ctx.model.id } : undefined;
      let aside = "";
      if (params.model !== undefined) {
        const found = findModel(ctx, params.model);
        if (!found) return { text: `Pi has no model "${params.model}". Write it as provider/model, or leave it out.`, isError: true };
        model = found;
      } else if (type?.model !== undefined) {
        const found = findModel(ctx, type.model);
        if (found) model = found;
        else aside = ` Pi has no model "${type.model}", which the type names, so it uses yours.`;
      }
      if (!model) return { text: "Pi has no model selected, so a background agent has none either.", isError: true };
      // An agent gets the tools this package has for it that are also on in Pi's session.
      const on = new Set(pi.getActiveTools());
      const core: AgentType | undefined = type
        ? { name: type.name, description: type.description, instructions: type.instructions, ...(type.tools ? { tools: type.tools } : {}), ...(type.denyTools ? { denyTools: type.denyTools } : {}), ...(type.context ? { context: type.context } : {}) }
        : undefined;
      const history: History<Message[]> = {
        find: async () => {
          const messages = forkMessages(ctx, callId);
          return messages.length > 0 ? messages : undefined;
        },
        start: async (tx, messages, ownership) => {
          const child = await tx.createConversation(ownership);
          for (const message of messages) {
            const model = [message] as never;
            if (message.role === "toolResult") await tx.appendEntry(ToolResultEntry, child.id, { model, data: { diagnostics: [] } });
            else await tx.appendEntry(message.role === "assistant" ? AssistantEntry : UserEntry, child.id, { model });
          }
          return child;
        },
      };
      const result = await session.actions.spawn(
        place(session, callId),
        {
          name: params.name,
          task: params.task,
          ...(core ? { type: core } : {}),
          ...(params.tools ? { tools: params.tools } : {}),
          model,
          thinking: type?.thinking ?? pi.getThinkingLevel(),
          cwd: ctx.cwd,
          offered: session.tools.filter((each) => on.has(each.name)),
          history: history as History<unknown>,
        },
        CONTEXT,
      );
      if (!result.isError) pi.events.emit("background-agents:spawned", { name: params.name, ...(type ? { type: type.name } : {}) });
      return { ...result, text: result.text + (result.isError ? "" : aside) };
    },
    "Start a background agent that works on a task while you go on",
  );

  tool(
    TOOLS.send,
    "Message background agent",
    ABOUT.send,
    Type.Object({
      name: Type.String(),
      message: Type.String(),
      mode: Type.Optional(Type.Union([Type.Literal("steer"), Type.Literal("follow_up"), Type.Literal("interrupt")])),
      reply_to: Type.Optional(Type.String({ description: "The id of the question this answers, such as q1." })),
    }),
    (session, params: { name: string; message: string; mode?: "steer" | "follow_up" | "interrupt"; reply_to?: string }, callId) => session.actions.send(place(session, callId), params, CONTEXT),
  );

  tool(
    TOOLS.wait,
    "Wait for background agents",
    ABOUT.wait,
    Type.Object({
      names: Type.Optional(Type.Array(Type.String(), { description: "Wait on these agents only. Left out: all of them." })),
      seconds: Type.Optional(Type.Number({ description: "The longest to pause. Default 120." })),
    }),
    async (session, params: { names?: string[]; seconds?: number }, callId, _ctx, signal) => {
      // Ends on Escape, and on a steer from the person.
      const ended = new AbortController();
      const onAbort = () => ended.abort();
      signal?.addEventListener("abort", onAbort, { once: true });
      waits.add(ended);
      try {
        return await session.actions.wait(place(session, callId), { ...params, signal: ended.signal }, CONTEXT);
      } finally {
        waits.delete(ended);
        signal?.removeEventListener("abort", onAbort);
      }
    },
  );

  tool(TOOLS.status, "Background agent status", ABOUT.status, Type.Object({ name: Type.Optional(Type.String({ description: "One agent. Left out: all of them." })) }), (session, params: { name?: string }, callId) =>
    session.actions.status(place(session, callId), params, CONTEXT),
  );

  tool(
    TOOLS.read,
    "Read background agent answer",
    ABOUT.read,
    Type.Object({
      name: Type.String(),
      offset: Type.Optional(Type.Number({ description: "The character to start at. Default 0." })),
      limit: Type.Optional(Type.Number({ description: "How many characters. Default 16000." })),
    }),
    (session, params: { name: string; offset?: number; limit?: number }, callId) => session.actions.read(place(session, callId), params, CONTEXT),
  );

  tool(TOOLS.stop, "Stop background agent", ABOUT.stop, Type.Object({ name: Type.String() }), async (session, params: { name: string }, callId) => {
    const result = await session.actions.stop(place(session, callId), params, CONTEXT);
    if (!result.isError) pi.events.emit("background-agents:stopped", { name: params.name });
    return result;
  });

  // A message from an agent, as a card: who and what on the first line, then what it said.
  pi.registerMessageRenderer<MessageDetails>(MESSAGE, (message, options, theme) => {
    const text = typeof message.content === "string" ? message.content : message.content.flatMap((part) => (part.type === "text" ? [part.text] : [])).join("");
    const parsed = readLine(text);
    if (!parsed) return undefined;
    const failed = parsed.kind.startsWith("failed");
    const top = `${theme.fg(failed ? "error" : "accent", theme.bold(`◆ ${parsed.name}`))} ${theme.fg("muted", heading(parsed.kind))}`;
    const body = parsed.text.split("\n");
    const shown = options.expanded || body.length <= 8 ? body : [...body.slice(0, 8), theme.fg("dim", `… ${plural(body.length - 8, "more line")}`)];
    return new Text([top, ...shown].join("\n"), options.outputPad, 0);
  });
  pi.registerMessageRenderer(NOTICE, (message, _options, theme) => new Text(theme.fg("warning", typeof message.content === "string" ? message.content : ""), 1, 0));
  pi.registerEntryRenderer<{ name: string; text: string }>(VIEW, (entry, options, theme) => {
    const data = entry.data;
    if (!data || typeof data.text !== "string") return undefined;
    const body = data.text.split("\n");
    const shown = options.expanded || body.length <= 24 ? body : [...body.slice(0, 24), theme.fg("dim", `… ${plural(body.length - 24, "more line")}`)];
    return new Text([`${theme.fg("accent", theme.bold(`◆ ${data.name}`))} ${theme.fg("muted", "latest answer")}`, ...shown].join("\n"), 1, 0);
  });

  const listText = (all: AgentStatus[]): string =>
    all.length === 0
      ? "There are no background agents in this session."
      : all
          .map((agent) => {
            const kind = agent.type ? ` (${agent.type})` : "";
            if (agent.state === "idle") return `${agent.name}${kind}: idle, ${plural(agent.answers, "answer")}`;
            if (agent.state === "paused") return `${agent.name}${kind}: paused`;
            return widgetLine(agent).replace(/^\S+ /, "").replace("  ", ": ");
          })
          .join("\n");

  pi.registerCommand("background-agents", {
    description: "List this session's background agents, read one's latest answer, or stop one",
    getArgumentCompletions: (prefix) => ["list", "read ", "stop "].filter((each) => each.startsWith(prefix)).map((each) => ({ value: each, label: each.trim() })),
    handler: async (args, ctx) => {
      ctxNow = ctx;
      let session: SessionAgents;
      try {
        session = await ready();
      } catch (error) {
        tell(ctx, words(error), "error");
        return;
      }
      const at = { reach: session.reach, spawner: session.root.id };
      let [verb, name] = args.trim().split(/\s+/, 2);
      const all = await statusOf(session.reach, session.root.id, CONTEXT);
      // With no words and a UI: choose an agent, then what to do with it.
      if (!verb && ctx.hasUI && all.length > 0) {
        const chosen = await ctx.ui.select("Background agents", all.map((agent) => `${agent.name}  ${agent.state}`));
        if (!chosen) return;
        name = chosen.split("  ")[0];
        const action = await ctx.ui.select(name!, ["Read latest answer", "Stop", "Cancel"]);
        verb = action === "Read latest answer" ? "read" : action === "Stop" ? "stop" : "cancel";
      }
      if (verb === "cancel") return;
      if (!verb || verb === "list") {
        tell(ctx, listText(all));
        return;
      }
      if ((verb !== "read" && verb !== "stop") || !name) {
        tell(ctx, "Use /background-agents, /background-agents read <name> or /background-agents stop <name>.", "warning");
        return;
      }
      if (verb === "stop") {
        const result = await session.actions.stop(at, { name }, CONTEXT);
        if (!result.isError) pi.events.emit("background-agents:stopped", { name });
        tell(ctx, result.text, result.isError ? "warning" : "info");
        kick();
        return;
      }
      const result = await session.actions.read(at, { name, limit: 64_000 }, CONTEXT);
      // An entry of its own: the person sees it, and the model's context does not grow.
      if (!result.isError && ctx.mode === "tui") pi.appendEntry(VIEW, { name, text: result.text.replace(/^\[[^\]]*\]\n/, "") });
      else tell(ctx, result.text, result.isError ? "warning" : "info");
    },
  });
}

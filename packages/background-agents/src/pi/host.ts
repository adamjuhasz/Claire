/**
 * The background agents of one Pi session.
 *
 * Pi's terminal agent does not run on Pi Durable, so each Pi session gets a
 * Pi Durable harness of its own, in Pi's process, that only its background
 * agents run on. The harness's root conversation stands in for the spawner:
 * it owns the agents and never runs. Agents' messages wait in its outbox,
 * and the extension hands them to Pi's session.
 *
 * The harness keeps its state in files next to Pi's own, so a session that
 * is resumed finds its agents again, with their histories.
 */
import { join } from "node:path";
import { BACKGROUND_CONTEXT } from "@earendil-works/chord/context";
import { type ClientIdentity, type Models, PI_ATTRIBUTION } from "@earendil-works/pi-ai";
import { type ModelRegistry, ModelRuntime, VERSION } from "@earendil-works/pi-coding-agent";
import { createRegistry, Harness, MemoryStorage, type Conversation, type EnvTarget, type ToolRegistration } from "@earendil-works/pi-durable";
import { NodeExecutionEnv } from "@earendil-works/pi-durable/env/node";
import { openNodeJsonlStorage } from "@earendil-works/pi-durable/storage/jsonl/node";
import { createCodingTools } from "@earendil-works/pi-durable/tools";
import { asHost, backgroundAgents, hostReach, type BackgroundAgentOptions, type Reach, type SpawnerActions } from "../index.ts";

export const CONTEXT = BACKGROUND_CONTEXT;

export interface SessionAgents {
  harness: Harness;
  /** The conversation that stands in for Pi's session. */
  root: Conversation;
  reach: Reach;
  actions: SpawnerActions;
  /** The tools an agent can be given: Pi Durable's own `read`, `write`, `edit` and `bash`. */
  tools: readonly ToolRegistration[];
  close(): Promise<void>;
}

/**
 * Pi's model access. Agents share the session's, so its logins and the
 * providers its extensions registered work for them too. Pi keeps it in a
 * private field of the registry. Without it, a fresh one still reads Pi's
 * stored logins.
 */
export async function modelsOf(registry: ModelRegistry): Promise<Models> {
  const runtime = (registry as unknown as { runtime?: unknown }).runtime as Partial<Models> | undefined;
  if (runtime && typeof runtime.getModel === "function" && typeof runtime.getProvider === "function" && typeof runtime.getProviders === "function") return runtime as Models;
  return ModelRuntime.create();
}

/** How agents' model requests identify themselves: as Pi's own do. */
const identity = (): ClientIdentity => ({ userAgent: "detailed", version: VERSION, attribution: PI_ATTRIBUTION });

/** Where a session's agents are kept. */
export const storeDir = (agentDir: string, sessionId: string): string => join(agentDir, "pi-background-agents", "sessions", sessionId.replace(/[^A-Za-z0-9._-]/g, "_"), "storage");

export async function openSessionAgents(options: {
  /** Where to keep the agents. Left out: in memory, for a session Pi does not save either. */
  dir?: string;
  models: Models;
  cwd: string;
  limits: BackgroundAgentOptions;
}): Promise<SessionAgents> {
  const { extension, actions } = backgroundAgents(options.limits);
  const coding = createCodingTools();
  const registry = createRegistry();
  registry.install(coding);
  registry.install(extension);
  // One environment per folder, shared by every agent that works in it.
  const envs = new Map<string, NodeExecutionEnv>();
  const env = ({ cwd = options.cwd }: EnvTarget): NodeExecutionEnv => {
    let found = envs.get(cwd);
    if (!found) envs.set(cwd, (found = new NodeExecutionEnv({ cwd })));
    return found;
  };
  const storage = options.dir ? await openNodeJsonlStorage(options.dir, CONTEXT) : new MemoryStorage();
  const harness = await Harness.open(storage, { models: options.models, identity: identity(), registry, env }, CONTEXT);
  try {
    const root = await harness.root(CONTEXT);
    const reach = hostReach(harness, root);
    await asHost(reach, root.id, CONTEXT);
    // Nothing here submits to a conversation or waits on one, which is what starts a harness's tasks. So start them:
    // new agents get to work, and work a past session left unfinished carries on.
    harness.resume();
    return {
      harness,
      root,
      reach,
      actions,
      tools: coding.tools ?? [],
      close: async () => {
        try {
          await harness.close(CONTEXT);
        } finally {
          for (const each of envs.values()) await each.cleanup(CONTEXT).catch(() => undefined);
        }
      },
    };
  } catch (error) {
    await harness.close(CONTEXT).catch(() => undefined);
    throw error;
  }
}

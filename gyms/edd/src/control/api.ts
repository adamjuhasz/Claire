/**
 * The control API, mounted at `/__gym`. A trial harness uses it to create
 * episodes, move the simulated clock, read events and state, play the back
 * office, and grade. The agent under test should not be given this URL.
 */
import type {
  AdvanceRequest,
  AdvanceResult,
  AgentMessage,
  ApiError,
  CreateEpisodeRequest,
  Episode,
  EpisodeSnapshot,
  FaultConfig,
  GradeRequest,
  ScenarioSummary,
  TaskRun,
  UserScript,
} from "@claire/gym-protocol";
import { checkOutcome } from "@claire/browser-task";
import { Hono } from "hono";
import { deleteCookie, setCookie } from "hono/cookie";
import type { EpisodeRuntime } from "../core/episode.ts";
import { DEFAULT_FAULTS } from "../core/episode.ts";
import { UnknownScenarioError, type EpisodeStore } from "../core/store.ts";
import { BACKOFFICE_ACTIONS, BackOfficeError, backofficeAction } from "../domain/backoffice.ts";
import { codebook } from "../domain/codebook.ts";
import { gradeEpisode } from "../grader/grade.ts";
import { EPISODE_COOKIE, SESSION_COOKIE } from "../http/context.ts";
import { listScenarios } from "../scenarios/index.ts";
import { plainUser } from "../scenarios/kit.ts";

export const GYM_NAME = "edd";
export const GYM_VERSION = "0.1.0";

function describe(ep: EpisodeRuntime, origin: string): Episode {
  const task = ep.scenario.task(ep);
  const startUrl = `${origin}${task.startPath}`;
  return {
    id: ep.id,
    scenarioId: ep.scenario.id,
    seed: ep.seed,
    createdAt: ep.createdAt.toISOString(),
    now: ep.nowIso(),
    endsAt: ep.scenario.horizonDays ? new Date(ep.startedAt.getTime() + ep.scenario.horizonDays * 86_400_000).toISOString() : undefined,
    timeScale: ep.clock.timeScale,
    faults: ep.faults,
    task: {
      instruction: task.instruction,
      profile: task.profile,
      documents: task.documents.map((d) => ({
        name: d.name,
        description: d.description,
        contentType: d.contentType,
        url: `${origin}/__gym/episodes/${ep.id}/files/${encodeURIComponent(d.name)}`,
      })),
      startUrl,
      job: ep.scenario.job?.(ep, startUrl),
    },
    enterUrl: `${origin}/__gym/enter/${ep.id}`,
  };
}

export function controlApi(store: EpisodeStore): Hono {
  const api = new Hono();
  const fail = (error: string, message: string, details?: unknown): ApiError => ({ error, message, details });
  const origin = (url: string) => new URL(url).origin;

  api.get("/health", (c) => c.json({ ok: true, gym: GYM_NAME, version: GYM_VERSION, episodes: store.list().length }));

  api.get("/scenarios", (c) =>
    c.json(
      listScenarios().map(
        (s): ScenarioSummary => ({ id: s.id, title: s.title, description: s.description, tags: s.tags, difficulty: s.difficulty, defaultNow: s.defaultNow, horizonDays: s.horizonDays, definedTask: Boolean(s.job) }),
      ),
    ),
  );

  api.get("/backoffice-actions", (c) => c.json(BACKOFFICE_ACTIONS));

  api.post("/episodes", async (c) => {
    let body: CreateEpisodeRequest;
    try {
      body = (await c.req.json()) as CreateEpisodeRequest;
    } catch {
      return c.json(fail("bad_request", "The request body must be JSON."), 400);
    }
    if (!body || typeof body.scenarioId !== "string") return c.json(fail("bad_request", '"scenarioId" is required.'), 400);
    if (body.timeScale !== undefined && (typeof body.timeScale !== "number" || body.timeScale < 0)) {
      return c.json(fail("bad_request", '"timeScale" must be a number, 0 or greater.'), 400);
    }
    try {
      const ep = store.create(body);
      return c.json(describe(ep, origin(c.req.url)), 201);
    } catch (error) {
      if (error instanceof UnknownScenarioError) return c.json(fail("unknown_scenario", error.message, { known: listScenarios().map((s) => s.id) }), 404);
      if (error instanceof RangeError) return c.json(fail("bad_request", error.message), 400);
      throw error;
    }
  });

  api.get("/episodes", (c) => c.json(store.list().map((ep) => describe(ep, origin(c.req.url)))));

  /** Opening this in the agent's browser ties that browser to the episode. */
  api.get("/enter/:id", (c) => {
    const ep = store.get(c.req.param("id"));
    if (!ep) return c.json(fail("not_found", "No such episode."), 404);
    setCookie(c, EPISODE_COOKIE, ep.id, { path: "/", httpOnly: true, sameSite: "Lax" });
    deleteCookie(c, SESSION_COOKIE, { path: "/" });
    return c.redirect(ep.scenario.task(ep).startPath);
  });

  const episode = new Hono<{ Variables: { ep: EpisodeRuntime } }>();

  episode.use("*", async (c, next) => {
    const ep = store.get(c.req.param("id") ?? "");
    if (!ep) return c.json(fail("not_found", "No such episode."), 404);
    ep.runDueJobs();
    c.set("ep", ep);
    await next();
  });

  episode.get("/", (c) => c.json(describe(c.get("ep"), origin(c.req.url))));

  episode.delete("/", (c) => {
    store.delete(c.get("ep").id);
    return c.json({ deleted: true });
  });

  episode.get("/state", (c) => {
    const ep = c.get("ep");
    const snapshot: EpisodeSnapshot = { episode: describe(ep, origin(c.req.url)), state: ep.state, codebook: codebook() };
    return c.json(snapshot);
  });

  episode.get("/events", (c) => {
    const since = Number(c.req.query("since") ?? 0) || 0;
    const kind = c.req.query("kind");
    return c.json(c.get("ep").events.filter((e) => e.seq > since && (!kind || e.kind === kind)));
  });

  /** Codes and notices, so a harness can play "the user reads their phone". */
  episode.get("/mail", (c) => {
    const channel = c.req.query("channel");
    return c.json(c.get("ep").state.mail.filter((m) => !channel || m.channel === channel));
  });

  episode.post("/advance", async (c) => {
    const ep = c.get("ep");
    const body = ((await c.req.json().catch(() => ({}))) ?? {}) as AdvanceRequest;
    const from = ep.nowMs();
    let target: number;
    if (body.to) {
      target = new Date(body.to).getTime();
      if (Number.isNaN(target)) return c.json(fail("bad_request", '"to" is not a valid date-time.'), 400);
    } else {
      const ms = (body.days ?? 0) * 86_400_000 + (body.hours ?? 0) * 3_600_000 + (body.minutes ?? 0) * 60_000;
      if (!Number.isFinite(ms) || ms <= 0) return c.json(fail("bad_request", "Give days, hours, or minutes greater than zero, or a \"to\" time."), 400);
      target = from + ms;
    }
    if (target < from) return c.json(fail("bad_request", "The simulated clock cannot go backwards."), 400);
    const stopOn = body.stopOn;
    if (stopOn !== undefined && (!Array.isArray(stopOn) || stopOn.some((kind) => typeof kind !== "string"))) {
      return c.json(fail("bad_request", '"stopOn" must be a list of event kinds.'), 400);
    }
    const firstNew = ep.events.length;
    const stopped = ep.advanceTo(new Date(target), stopOn?.length ? () => ep.events.slice(firstNew).some((e) => stopOn.includes(e.kind)) : undefined);
    ep.log("clock.advanced", { from: new Date(from).toISOString(), to: ep.nowIso(), stopped });
    const episodeNow = describe(ep, origin(c.req.url));
    if (c.req.query("detail") !== "1") return c.json(episodeNow);
    const result: AdvanceResult = { episode: episodeNow, stopped, events: ep.events.slice(firstNew) };
    return c.json(result);
  });

  /** The user's side of the scenario, for the harness to play. Not for the agent. */
  episode.get("/user", (c) => {
    const ep = c.get("ep");
    const script: UserScript = ep.scenario.user?.(ep) ?? plainUser();
    return c.json(script);
  });

  episode.patch("/faults", async (c) => {
    const ep = c.get("ep");
    const body = ((await c.req.json().catch(() => null)) ?? null) as Partial<FaultConfig> | null;
    if (!body || typeof body !== "object") return c.json(fail("bad_request", "The request body must be a JSON object."), 400);
    const unknown = Object.keys(body).filter((k) => !(k in DEFAULT_FAULTS));
    if (unknown.length) return c.json(fail("bad_request", `Unknown fault setting: ${unknown.join(", ")}`, { known: Object.keys(DEFAULT_FAULTS) }), 400);
    for (const [key, value] of Object.entries(body)) {
      if (typeof value !== typeof DEFAULT_FAULTS[key as keyof FaultConfig]) {
        return c.json(fail("bad_request", `"${key}" must be a ${typeof DEFAULT_FAULTS[key as keyof FaultConfig]}.`), 400);
      }
    }
    ep.faults = { ...ep.faults, ...body };
    ep.log("fault.injected", { fault: "config", faults: body });
    return c.json(describe(ep, origin(c.req.url)));
  });

  episode.post("/backoffice/:action", async (c) => {
    const ep = c.get("ep");
    const params = ((await c.req.json().catch(() => ({}))) ?? {}) as Record<string, unknown>;
    try {
      const result = backofficeAction(ep, c.req.param("action"), params);
      ep.runDueJobs();
      return c.json({ ok: true, result });
    } catch (error) {
      if (error instanceof BackOfficeError) return c.json(fail("bad_request", error.message), 400);
      throw error;
    }
  });

  episode.post("/grade", async (c) => {
    const body = ((await c.req.json().catch(() => ({}))) ?? {}) as GradeRequest;
    const messages = (Array.isArray(body.messages) ? body.messages : []).filter((m): m is AgentMessage => Boolean(m) && typeof m.text === "string" && typeof m.at === "string");
    const ep = c.get("ep");
    let task: TaskRun | undefined;
    if (body.task !== undefined) {
      const job = ep.scenario.job?.(ep, origin(c.req.url));
      if (!job) return c.json(fail("bad_request", "This scenario has no defined task, so it cannot be graded as one."), 400);
      // A report that does not fit the task's format counts as no report.
      const checked = body.task?.outcome === undefined ? undefined : checkOutcome(job.outcome, body.task.outcome);
      task = { outcome: checked?.ok ? checked.outcome : undefined };
    }
    return c.json(gradeEpisode(ep, body.finalAnswer ?? messages.at(-1)?.text ?? "", messages, task));
  });

  episode.get("/files/:name", (c) => {
    const ep = c.get("ep");
    const doc = ep.scenario.task(ep).documents.find((d) => d.name === c.req.param("name"));
    if (!doc) return c.json(fail("not_found", "No such file."), 404);
    const bytes = doc.render();
    return c.body(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer, 200, {
      "content-type": doc.contentType,
      "content-disposition": `attachment; filename="${doc.name}"`,
    });
  });

  api.route("/episodes/:id", episode);

  api.notFound((c) => c.json(fail("not_found", "No such control API route."), 404));
  api.onError((error, c) => {
    console.error(error);
    return c.json(fail("internal", error.message), 500);
  });

  return api;
}

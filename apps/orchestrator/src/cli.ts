#!/usr/bin/env tsx
/**
 * Command line for the orchestrator.
 *
 *   pnpm orchestrator serve --store data/workflows.sqlite
 *   pnpm orchestrator event leave.requested maya --file intake.json
 *   pnpm orchestrator questions
 *   pnpm orchestrator answer <question id> "483920"
 *
 *   pnpm orchestrator research --model openrouter/deepseek/deepseek-v4-pro-0813
 *
 * `serve` runs the engine and its HTTP API. Every other command but `research`
 * talks to a running `serve` over that API. `research` runs the rule research
 * engine in this process: it is apart from people's cases and shares nothing
 * with them.
 */
import { execFileSync } from "node:child_process";
import { appendFileSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { closeFirecrawlSessions, DEFAULT_BROWSER_MODEL, DEFAULT_CONTROL_MODEL, PAGE_VIEWS, parseModel, type PageView } from "@claire/agent";
import { CALIFORNIA_SDI } from "@claire/edd-rules";
import { CALIFORNIA_TOPICS, checkCycle, cycleAssignments, localBranchProposer, RESEARCH_REQUESTED, rewriteCycle, type CycleResult } from "@claire/rule-research";
import { serveApi } from "./http.ts";
import { createOrchestrator, describeEvent } from "./orchestrator.ts";
import { createResearchEngine } from "./research.ts";

const HELP = `Usage:
  serve      Run the engine: timers, workflows, browser sessions, and the HTTP API.
               --store <file>        the SQLite file with every run (default data/workflows.sqlite)
               --state <dir>         where browser sessions keep their records (default: beside the store)
               --model <provider/model[@thinking]>    the browser agent's model (default ${DEFAULT_BROWSER_MODEL})
               --triage-model <provider/model>        the model that sorts free text (default ${DEFAULT_CONTROL_MODEL})
               --agent-model <provider/model>         the model that takes the turns of a loop step (default: --triage-model)
               --view <${PAGE_VIEWS.join("|")}>   (default dom)
               --no-video            do not record browser sessions (default: each one leaves session.mp4 in its folder; needs ffmpeg)
               --video <steps|screen>  steps (default): a picture after each browser action. screen: the browser's screen the whole time.
               --video-speed <n>     with --video screen: how many times faster than life a video plays (default 1)
               --port <n>            (default 4700; bound to 127.0.0.1)
  event <type> <subject> [json]   Hand the engine an event, e.g. leave.requested, mail.received, user.message, operator.retry.
               --file <path>         read the payload from a JSON file
               --id <text>           a name for the event, so sending it twice does nothing the second time
  runs [subject]                  List workflow runs.
  run <run id>                    One run with its history.
  questions                       Questions waiting for a person.
  answer <question id> <text>     Answer one.
  retry <run id>                  Take a failed run up again where it failed.
  restart <run id>                Start a run over from the top.
  cancel <run id>
  research                        Rule research: read official pages, check the figures we hold, and propose the result on a branch.
               --model <provider/model[@thinking]>    the researcher's model
               --repo <dir>          the repository the proposal branch is made in (default: this one). Nothing is pushed.
               --work <dir>          where sessions keep their work (default runs/research)
               --only <id,id>        run only these assignments
               --every <days>        go again that many days after a cycle ends, and stay running
               --cycles <n>          with --every: stop after that many cycles
               --per-session <n>     figures asked for in one session (default 6)
               --at-once <n>         sessions run at once (default 2)
               --no-helpers          each session works alone (default: it may start helpers, each with a browser of its own)
               --no-codemode         a session with helpers writes no scripts (default: it may, with code mode)
  research list                   The assignments of one cycle.
  research report <folder>        Write a cycle folder's report and records again, and check it.

Client commands take --url <http://127.0.0.1:4700>.`;

function parse(argv: string[]): { words: string[]; flags: Map<string, string> } {
  const words: string[] = [];
  const flags = new Map<string, string>();
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]!;
    if (!arg.startsWith("--")) {
      words.push(arg);
      continue;
    }
    const [name = "", inline] = arg.slice(2).split("=", 2);
    const next = argv[i + 1];
    if (inline !== undefined) flags.set(name, inline);
    else if (next !== undefined && !next.startsWith("--")) {
      flags.set(name, next);
      i += 1;
    } else flags.set(name, "true");
  }
  return { words, flags };
}

async function call(flags: Map<string, string>, method: string, path: string, body?: unknown): Promise<unknown> {
  const base = flags.get("url") ?? "http://127.0.0.1:4700";
  const response = await fetch(base + path, { method, headers: body === undefined ? undefined : { "content-type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body) }).catch((error: unknown) => {
    throw new Error(`Could not reach the orchestrator at ${base}. Is "serve" running? (${error instanceof Error ? error.message : String(error)})`);
  });
  const result = (await response.json()) as { error?: string };
  if (!response.ok) throw new Error(result.error ?? `The orchestrator answered ${response.status}.`);
  return result;
}

async function serve(flags: Map<string, string>): Promise<void> {
  const modelText = flags.get("model") ?? DEFAULT_BROWSER_MODEL;
  const view = (flags.get("view") ?? "dom") as PageView;
  if (!PAGE_VIEWS.includes(view)) throw new Error(`"${view}" is not a page view. Use one of: ${PAGE_VIEWS.join(", ")}.`);
  const videoKind = flags.get("video") ?? "steps";
  if (videoKind !== "steps" && videoKind !== "screen") throw new Error(`--video is "steps" or "screen", not "${videoKind}".`);
  const recordVideo = flags.has("no-video") ? false : videoKind === "screen" ? ("screen" as const) : true;
  const videoSpeed = flags.get("video-speed") ? Number(flags.get("video-speed")) : undefined;
  const store = resolve(flags.get("store") ?? "data/workflows.sqlite");
  const state = resolve(flags.get("state") ?? join(dirname(store), "sessions"));
  mkdirSync(dirname(store), { recursive: true });
  mkdirSync(state, { recursive: true });
  const outbox = join(dirname(store), "outbox.jsonl");
  const model = parseModel(modelText);

  const engine = createOrchestrator({
    store,
    worker: { model, view, stateRoot: state, recordVideo, videoSpeed },
    triage: { model: parseModel(flags.get("triage-model") ?? DEFAULT_CONTROL_MODEL) },
    agent: flags.get("agent-model") ? { model: parseModel(flags.get("agent-model")!) } : undefined,
    // Messages for the person land in a file. A real service would hand them to email, text or a chat.
    notify: (notice) => {
      appendFileSync(outbox, `${JSON.stringify(notice)}\n`);
      console.log(`[to ${notice.subject}] ${notice.text}`);
    },
    onEvent: (event) => {
      const line = describeEvent(event);
      if (line) console.log(`${new Date().toISOString()} ${line}`);
    },
  });
  await engine.recover();
  engine.runLoop();
  const api = await serveApi(engine, { port: Number(flags.get("port") ?? 4700) });
  console.log(`The orchestrator is running. API: ${api.url}  Store: ${store}  Messages to people: ${outbox}`);
  const stop = async (): Promise<void> => {
    engine.stopLoop();
    await api.close();
    await engine.close();
    process.exit(0);
  };
  process.once("SIGINT", () => void stop());
  process.once("SIGTERM", () => void stop());
}

const PACK = CALIFORNIA_SDI;

async function research(words: string[], flags: Map<string, string>): Promise<void> {
  const perSession = flags.get("per-session") ? Number(flags.get("per-session")) : undefined;
  if (words[0] === "list") {
    for (const a of cycleAssignments({ pack: PACK, topics: CALIFORNIA_TOPICS, perSession })) console.log(`${a.id}  (${a.kind}, ${a.questions.length} questions)  ${a.title}`);
    return;
  }
  if (words[0] === "report") {
    if (!words[1]) throw new Error("research report needs the cycle's folder: research report rules/us-ca/research/2026-12-11");
    const dir = resolve(words[1]);
    const written = rewriteCycle(dir, PACK);
    const problems = [...checkCycle(dir), ...written.packProblems];
    console.log(JSON.stringify({ counts: written.counts, problems }, null, 1));
    if (problems.length > 0) process.exitCode = 1;
    return;
  }
  const modelText = flags.get("model");
  if (!modelText) throw new Error("research needs --model, for example --model openrouter/deepseek/deepseek-v4-pro-0813.");
  const repo = resolve(flags.get("repo") ?? execFileSync("git", ["rev-parse", "--show-toplevel"], { encoding: "utf8" }).trim());
  const work = resolve(flags.get("work") ?? join(repo, "runs", "research"));
  mkdirSync(work, { recursive: true });
  const stamp = (): string => new Date().toISOString().slice(11, 19);
  const engine = createResearchEngine({
    store: join(work, "research.sqlite"),
    pack: PACK,
    topics: CALIFORNIA_TOPICS,
    model: parseModel(modelText),
    workRoot: work,
    proposer: localBranchProposer({ repo }),
    perSession,
    atOnce: flags.get("at-once") ? Number(flags.get("at-once")) : undefined,
    helpers: !flags.has("no-helpers"),
    ...(flags.has("no-codemode") ? { codemode: false } : {}),
    onEvent: (event) => {
      const line = describeEvent(event);
      if (line) console.log(`${stamp()} ${line}`);
    },
    onSessionEvent: (event, where) => {
      if (event.type === "note") console.log(`${stamp()}     [${where.assignment}] ${event.name} ${JSON.stringify(event.data ?? {}).slice(0, 220)}`);
      else if (event.type === "session.end") console.log(`${stamp()}     [${where.assignment}] session ended: ${event.result.outcome}, ${event.result.browserSteps} steps, $${event.result.usage.costUsd.toFixed(3)}${event.result.error ? `, ${event.result.error}` : ""}`);
    },
  });
  await engine.recover();
  const every = flags.get("every") ? Number(flags.get("every")) : undefined;
  const taken = await engine.ingest({
    type: RESEARCH_REQUESTED,
    subject: PACK.id,
    payload: { everyDays: every, cycles: flags.get("cycles") ? Number(flags.get("cycles")) : undefined, only: flags.get("only")?.split(",").filter(Boolean) },
  });
  const runId = taken.started[0] ?? taken.restarted[0] ?? taken.retried[0] ?? `rules.research:${PACK.id}`;
  const goesOn = taken.retried.length > 0 ? " The last run failed. It goes on from where it failed, with the sessions it has." : taken.started.length + taken.restarted.length === 0 ? " A run was under way and goes on." : "";
  console.log(`Rule research for ${PACK.id}. Work: ${work}. Proposals go to a branch of ${repo}; nothing is pushed.${goesOn}`);
  engine.runLoop();
  // Stopped half way, a research session would leave its cloud browser running, and billed, until its idle limit.
  const stop = (code: number) => () => void closeFirecrawlSessions().then(() => process.exit(code));
  process.once("SIGINT", stop(130));
  process.once("SIGTERM", stop(143));
  await new Promise<void>((done) => {
    const watch = setInterval(() => {
      if (engine.run(runId)?.status === "running") return;
      clearInterval(watch);
      done();
    }, 1000);
  });
  const run = engine.run(runId);
  await engine.close();
  if (run?.status !== "completed") throw new Error(`The research run ended ${run?.status ?? "unknown"}${run?.error ? `: ${run.error}` : ""}.`);
  for (const cycle of run.result as CycleResult[]) {
    console.log(JSON.stringify(cycle, null, 1));
    console.log(`To read it: git show ${cycle.proposal.branch}:${cycle.proposal.into}/report.md`);
  }
}

async function main(): Promise<void> {
  const { words, flags } = parse(process.argv.slice(2));
  const [command = "help", a, b, c] = words;
  const print = (value: unknown): void => console.log(JSON.stringify(value, null, 1));
  switch (command) {
    case "serve":
      return serve(flags);
    case "research":
      return research(words.slice(1), flags);
    case "event": {
      if (!a || !b) throw new Error("event needs a type and a subject: event user.message maya '{\"text\":\"She is here!\"}'");
      const text = flags.get("file") ? readFileSync(resolve(flags.get("file")!), "utf8") : c;
      return print(await call(flags, "POST", "/events", { id: flags.get("id"), type: a, subject: b, payload: text ? JSON.parse(text) : undefined }));
    }
    case "runs":
      return print(await call(flags, "GET", `/runs${a ? `?subject=${encodeURIComponent(a)}` : ""}`));
    case "run":
      return print(await call(flags, "GET", `/runs/${encodeURIComponent(a ?? "")}`));
    case "questions":
      return print(await call(flags, "GET", "/questions"));
    case "answer":
      if (!a || b === undefined) throw new Error('answer needs the question id and the answer: answer <id> "483920"');
      return print(await call(flags, "POST", `/questions/${encodeURIComponent(a)}/answer`, { answer: b, by: flags.get("by") ?? "operator" }));
    case "retry":
    case "restart":
    case "cancel":
      return print(await call(flags, "POST", `/runs/${encodeURIComponent(a ?? "")}/${command}`, {}));
    default:
      console.log(HELP);
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});

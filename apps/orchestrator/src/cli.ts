#!/usr/bin/env tsx
/**
 * Command line for the orchestrator.
 *
 *   pnpm orchestrator serve --store data/workflows.sqlite --model openrouter/anthropic/claude-sonnet-5.5
 *   pnpm orchestrator event leave.requested maya --file intake.json
 *   pnpm orchestrator questions
 *   pnpm orchestrator answer <question id> "483920"
 *
 * `serve` runs the engine and its HTTP API. Every other command talks to a
 * running `serve` over that API.
 */
import { appendFileSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { PAGE_VIEWS, parseModel, type PageView } from "@claire/agent";
import { serveApi } from "./http.ts";
import { createOrchestrator, describeEvent } from "./orchestrator.ts";

const HELP = `Usage:
  serve      Run the engine: timers, workflows, browser sessions, and the HTTP API.
               --store <file>        the SQLite file with every run (default data/workflows.sqlite)
               --state <dir>         where browser sessions keep their records (default: beside the store)
               --model <provider/model[@thinking]>    the browser agent's model
               --triage-model <provider/model>        the model that sorts free text (default: --model)
               --agent-model <provider/model>         the model that takes the turns of a loop step (default: --triage-model)
               --view <${PAGE_VIEWS.join("|")}>   (default dom)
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
  const modelText = flags.get("model");
  if (!modelText) throw new Error("serve needs --model, for example --model openrouter/anthropic/claude-sonnet-5.5.");
  const view = (flags.get("view") ?? "dom") as PageView;
  if (!PAGE_VIEWS.includes(view)) throw new Error(`"${view}" is not a page view. Use one of: ${PAGE_VIEWS.join(", ")}.`);
  const store = resolve(flags.get("store") ?? "data/workflows.sqlite");
  const state = resolve(flags.get("state") ?? join(dirname(store), "sessions"));
  mkdirSync(dirname(store), { recursive: true });
  mkdirSync(state, { recursive: true });
  const outbox = join(dirname(store), "outbox.jsonl");
  const model = parseModel(modelText);

  const engine = createOrchestrator({
    store,
    worker: { model, view, stateRoot: state },
    triage: { model: flags.get("triage-model") ? parseModel(flags.get("triage-model")!) : model },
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

async function main(): Promise<void> {
  const { words, flags } = parse(process.argv.slice(2));
  const [command = "help", a, b, c] = words;
  const print = (value: unknown): void => console.log(JSON.stringify(value, null, 1));
  switch (command) {
    case "serve":
      return serve(flags);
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

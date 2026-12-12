#!/usr/bin/env tsx
/**
 * Command line for the site.
 *
 *   pnpm web serve --site http://127.0.0.1:4010/myedd/s/login --model openrouter/anthropic/claude-sonnet-5.5 --show-codes
 *
 * It runs the pages and the workflow engine in one process. Everything it
 * keeps is under --data.
 */
import { resolve } from "node:path";
import { serve } from "@hono/node-server";
import { PAGE_VIEWS, parseModel, type PageView } from "@claire/agent";
import { serveApi } from "@claire/orchestrator";
import { createApp } from "./app.tsx";
import { DEFAULT_EXTRACT_MODEL, modelReader } from "./reader.ts";
import { Service } from "./service.ts";

const HELP = `Usage:
  serve      Run the site and the engine behind it.
               --site <url>          where a browser session starts on EDD's site (needed to file claims)
               --model <provider/model[@thinking]>    the browser agent's model (needed to file claims)
               --triage-model <provider/model>        the model that sorts free text (default: --model)
               --agent-model <provider/model>         the model that takes the turns of a loop step (default: --triage-model)
               --extract-model <provider/model|off>   the model that reads photos of papers (default ${DEFAULT_EXTRACT_MODEL})
               --view <${PAGE_VIEWS.join("|")}>   (default dom)
               --no-video            do not record browser sessions
               --data <dir>          where everything is kept (default data/web)
               --port <n>            (default 4800)
               --host <address>      (default 127.0.0.1)
               --public-url <url>    the address people reach the site at, such as https://claire.example
               --show-codes          show sign-in codes on the page. Only for a copy with no mail service that no one else can reach.
               --operator-port <n>   also serve the orchestrator's API on 127.0.0.1, for its command line (questions, answer, runs, retry)

What is private or secret is sealed in the knowledge store. The key is read from CLAIRE_VAULT_KEY (32 bytes, base64). Without it, a key file is made in the data folder.`;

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

async function run(flags: Map<string, string>): Promise<void> {
  const view = (flags.get("view") ?? "dom") as PageView;
  if (!PAGE_VIEWS.includes(view)) throw new Error(`"${view}" is not a page view. Use one of: ${PAGE_VIEWS.join(", ")}.`);
  const modelText = flags.get("model");
  const site = flags.get("site");
  if (modelText && !site) throw new Error("serve needs --site with --model: the address a browser session starts at on EDD's site.");
  const extract = flags.get("extract-model") ?? DEFAULT_EXTRACT_MODEL;
  const host = flags.get("host") ?? "127.0.0.1";
  const port = Number(flags.get("port") ?? 4800);
  const showCodes = flags.has("show-codes");
  if (showCodes && host !== "127.0.0.1" && host !== "localhost") throw new Error("--show-codes puts sign-in codes on the page. It only runs on 127.0.0.1.");
  const data = resolve(flags.get("data") ?? "data/web");
  const stamp = (): string => new Date().toISOString().slice(11, 19);

  const service = new Service({
    dataDir: data,
    startUrl: site ?? "",
    model: modelText ? parseModel(modelText) : undefined,
    view,
    triageModel: flags.get("triage-model") ? parseModel(flags.get("triage-model")!) : undefined,
    agentModel: flags.get("agent-model") ? parseModel(flags.get("agent-model")!) : undefined,
    reader: extract === "off" ? undefined : modelReader({ model: parseModel(extract), onCall: (call) => console.log(`${stamp()} read ${call.doc}: ${call.found} found, $${call.costUsd.toFixed(4)}`) }),
    recordVideo: !flags.has("no-video"),
    vaultKey: process.env.CLAIRE_VAULT_KEY,
    publicUrl: flags.get("public-url"),
    log: (line) => console.log(`${stamp()} ${line}`),
  });
  await service.run();
  const app = createApp(service, { showCodes, publicUrl: flags.get("public-url") });
  const server = serve({ fetch: app.fetch, hostname: host, port });
  const api = service.engine && flags.get("operator-port") ? await serveApi(service.engine, { port: Number(flags.get("operator-port")) }) : undefined;

  console.log(`Claire is running at http://${host}:${port}`);
  console.log(`  Data: ${data}`);
  console.log(`  Sealing key: ${service.keySource}${service.keySource === "environment" ? "" : ". For real people, set CLAIRE_VAULT_KEY and keep it away from the data."}`);
  console.log(service.engine ? `  Files claims on: ${site}` : "  No --model: cases can be filled in, and none can be filed.");
  console.log(`  Reads papers with: ${extract === "off" ? "nothing (people type every answer)" : extract}`);
  console.log(`  Sign-in codes: ${showCodes ? "shown on the page" : `mailed into ${data}/outbox.jsonl (no mail service is set up)`}`);
  if (api) console.log(`  Operator API: ${api.url}`);

  const stop = async (): Promise<void> => {
    server.close();
    await api?.close();
    await service.close();
    process.exit(0);
  };
  process.once("SIGINT", () => void stop());
  process.once("SIGTERM", () => void stop());
}

const { words, flags } = parse(process.argv.slice(2));
if (words[0] !== "serve" || flags.has("help")) {
  console.log(HELP);
  process.exit(words[0] === "serve" || words.length === 0 ? 0 : 1);
}
run(flags).catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});

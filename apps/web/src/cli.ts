#!/usr/bin/env tsx
/**
 * Command line for the site.
 *
 *   pnpm web serve --site http://127.0.0.1:4010/myedd/s/login --show-codes
 *
 * It runs the pages and the workflow engine in one process. Everything it
 * keeps is under --data.
 */
import { resolve } from "node:path";
import { DEFAULT_BROWSER_MODEL, DEFAULT_CONTROL_MODEL, PAGE_VIEWS, parseModel, type PageView } from "@claire/agent";
import { serveApi } from "@claire/orchestrator";
import { DEFAULT_EXTRACT_MODEL, modelReader } from "./reader.ts";
import { serveSite } from "./serve.ts";
import { Service } from "./service.ts";

const HELP = `Usage:
  serve      Run the site and the engine behind it.
               --site <url>          where a browser session starts on EDD's site (needed to file claims)
               --model <provider/model[@thinking]>    the browser agent's model (default ${DEFAULT_BROWSER_MODEL})
               --triage-model <provider/model>        the model that sorts free text (default ${DEFAULT_CONTROL_MODEL})
               --agent-model <provider/model>         the model that takes the turns of a loop step (default: --triage-model)
               --extract-model <provider/model|off>   the model that reads photos of papers (default ${DEFAULT_EXTRACT_MODEL})
               --view <${PAGE_VIEWS.join("|")}>   (default dom)
               --no-video            do not record browser sessions
               --video <steps|screen>  steps (default): a picture after each browser action. screen: the browser's screen the whole time.
               --video-speed <n>     with --video screen: how many times faster than life a video plays (default 1)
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
  const site = flags.get("site");
  if (flags.has("model") && !site) throw new Error("serve needs --site with --model: the address a browser session starts at on EDD's site.");
  // With a site to file on, the engine runs, on the default models unless others are named.
  const modelText = site ? (flags.get("model") ?? DEFAULT_BROWSER_MODEL) : undefined;
  const triageText = flags.get("triage-model") ?? DEFAULT_CONTROL_MODEL;
  const videoKind = flags.get("video") ?? "steps";
  if (videoKind !== "steps" && videoKind !== "screen") throw new Error(`--video is "steps" or "screen", not "${videoKind}".`);
  const recordVideo = flags.has("no-video") ? false : videoKind === "screen" ? ("screen" as const) : true;
  const videoSpeed = flags.get("video-speed") ? Number(flags.get("video-speed")) : undefined;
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
    triageModel: parseModel(triageText),
    agentModel: flags.get("agent-model") ? parseModel(flags.get("agent-model")!) : undefined,
    reader: extract === "off" ? undefined : modelReader({ model: parseModel(extract), onCall: (call) => console.log(`${stamp()} read ${call.doc}: ${call.found} found, $${call.costUsd.toFixed(4)}`) }),
    recordVideo,
    videoSpeed,
    vaultKey: process.env.CLAIRE_VAULT_KEY,
    publicUrl: flags.get("public-url"),
    log: (line) => console.log(`${stamp()} ${line}`),
  });
  await service.run();
  const running = await serveSite(service, { host, port, showCodes, publicUrl: flags.get("public-url") });
  const api = service.engine && flags.get("operator-port") ? await serveApi(service.engine, { port: Number(flags.get("operator-port")) }) : undefined;

  console.log(`Claire is running at ${running.url}`);
  console.log(`  Data: ${data}`);
  console.log(`  Sealing key: ${service.keySource}${service.keySource === "environment" ? "" : ". For real people, set CLAIRE_VAULT_KEY and keep it away from the data."}`);
  console.log(service.engine ? `  Files claims on: ${site}` : "  No --site: cases can be filled in, and none can be filed.");
  if (service.engine) console.log(`  Browser agent: ${modelText}. Triage: ${triageText}. Loop steps: ${flags.get("agent-model") ?? triageText}`);
  console.log(`  Reads papers with: ${extract === "off" ? "nothing (people type every answer)" : extract}`);
  console.log(`  Sign-in codes: ${showCodes ? "shown on the page" : `mailed into ${data}/outbox.jsonl (no mail service is set up)`}`);
  if (api) console.log(`  Operator API: ${api.url}`);

  const stop = async (): Promise<void> => {
    await running.close();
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

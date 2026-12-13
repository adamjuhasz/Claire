/**
 * Code mode in a session, with a scripted model: the session's own agent
 * writes a script that calls its tools, only what the script prints comes
 * back to it, a script cannot end the session, and a helper has no code mode.
 *
 * The scripts here are made up, and so is the page. This shows the wiring.
 * It says nothing about whether a real model writes good scripts.
 */
import { mkdtempSync } from "node:fs";
import { createServer, type Server } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fauxAssistantMessage, fauxProvider, fauxToolCall, type FauxResponseStep } from "@earendil-works/pi-ai";
import { createModels } from "@earendil-works/pi-ai/models";
import { defineExtension, defineTool } from "@earendil-works/pi-durable";
import { obj, str } from "@earendil-works/pi-schema";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Profile } from "../src/profile.ts";
import { runSession, type SessionEvent } from "../src/session.ts";

let server: Server;
let origin = "";

beforeAll(async () => {
  server = createServer((req, res) => {
    res.setHeader("content-type", "text/html");
    const n = /\/page\/(\d+)/.exec(req.url ?? "")?.[1] ?? "0";
    res.end(`<html><head><title>Page ${n}</title></head><body><h1>Page ${n}</h1><p>The fee on this page is ${Number(n) * 10} dollars.</p></body></html>`);
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  origin = typeof address === "object" && address ? `http://127.0.0.1:${address.port}` : "";
});

afterAll(async () => {
  await new Promise((resolve) => server.close(resolve));
});

function textOf(message: { content: unknown }): string {
  if (typeof message.content === "string") return message.content;
  if (!Array.isArray(message.content)) return "";
  return message.content.map((part) => (part && typeof part === "object" && "text" in part && typeof part.text === "string" ? part.text : "")).join("\n");
}

const call = (name: string, args: Record<string, unknown>) => fauxAssistantMessage([fauxToolCall(name, args as never)], { stopReason: "toolUse" });

/** A profile that controls: it keeps lines, starts helpers, and ends with `finish`. */
function controlProfile(kept: string[], codemode: boolean): Profile {
  return {
    name: "control",
    role: "You control the work.",
    closingTool: "finish",
    nudge: "End with finish.",
    codemode,
    tools: () =>
      defineExtension({
        name: "test.control",
        tools: [
          defineTool({
            name: "keep",
            description: "Keep one line.",
            parameters: obj({ line: str() }),
            execute: async (args) => {
              kept.push(args.line);
              return { output: [{ type: "text" as const, text: `Kept line ${kept.length}.` }] };
            },
          }),
          defineTool({ name: "finish", description: "End the session.", parameters: obj({ summary: str() }), execute: async () => ({ output: [{ type: "text" as const, text: "Ended." }], control: { terminate: true as const } }) }),
        ],
      }),
    helpers: {
      maxWorking: 2,
      maxAgents: 2,
      role: "You help the one who controls.",
      // No allow list: a helper would get every tool of the session's agent. The deny list keeps the closing tool from it.
      types: [{ name: "reader", description: "Reads a page", instructions: "Read and answer." }],
      denyTools: ["finish"],
    },
  };
}

type Seen = { tools: string[]; system: string; all: string; last: string };

function world(script: (seen: Seen, mine: Seen[]) => ReturnType<typeof call> | ReturnType<typeof fauxAssistantMessage>) {
  const mine: Seen[] = [];
  const helpers: Seen[] = [];
  const step: FauxResponseStep = (context) => {
    const c = context as unknown as { messages: Array<{ role: string; content: unknown; sections?: Record<string, string | null>; toolsAdded?: Array<{ name: string }> }>; tools?: Array<{ name: string }>; systemPrompt?: string };
    const lead = c.messages.find((m) => m.role === "system");
    const system = [c.systemPrompt ?? "", lead ? textOf(lead) : "", ...Object.values(lead?.sections ?? {})].join("\n");
    const all = c.messages.filter((m) => m.role !== "system").map(textOf).join("\n");
    const seen: Seen = { tools: (c.tools ?? lead?.toolsAdded ?? []).map((t) => t.name), system, all, last: textOf(c.messages.at(-1)!) };
    if (system.includes("You help the one who controls.")) {
      helpers.push(seen);
      return fauxAssistantMessage("The fee on page 3 is 30 dollars.");
    }
    mine.push(seen);
    return script(seen, mine);
  };
  const faux = fauxProvider();
  faux.setResponses(Array.from({ length: 30 }, () => step));
  const models = createModels();
  models.setProvider(faux.provider);
  const model = faux.getModel();
  return { mine, helpers, models, model: { provider: model.provider, modelId: model.id } };
}

describe("code mode", () => {
  it("runs a script that calls the agent's tools, gives back only what it prints, and cannot end the session", async () => {
    const kept: string[] = [];
    // Reads two pages, keeps a line for each, and tries to end the session from inside the script.
    const reading = `
      const fees = [];
      for (const n of [1, 2]) {
        const page = await tools.browser_open({ url: "${origin}/page/" + n });
        const fee = /fee on this page is (\\d+) dollars/.exec(page)[1];
        fees.push(fee);
        await tools.keep({ line: "page " + n + ": " + fee });
      }
      let ending = "ended";
      try { await tools.finish({ summary: "from a script" }); } catch (error) { ending = "refused: " + error.message; }
      text("fees " + fees.join(",") + "; finish " + ending);
    `;
    // Asks for three pages at once. One browser shows one page at a time, so each answer must still be its own page.
    const atOnce = `
      const pages = await Promise.all([4, 5, 6].map((n) => tools.browser_open({ url: "${origin}/page/" + n })));
      text(pages.map((page) => /Page title: Page (\\d)/.exec(page)[1] + "=" + /fee on this page is (\\d+)/.exec(page)[1]).join(" "));
    `;
    // Starts a helper and waits for it, in one script.
    const helping = `
      text(await tools.background_agent_spawn({ name: "third", type: "reader", task: "What is the fee on page 3?" }));
      text(await tools.background_agent_wait({ seconds: 20 }));
    `;
    const w = world((_seen, mine) => {
      if (mine.length === 1) return call("codemode", { code: reading });
      if (mine.length === 2) return call("codemode", { code: atOnce });
      if (mine.length === 3) return call("codemode", { code: helping });
      return call("finish", { summary: "Read three pages." });
    });
    const events: SessionEvent[] = [];
    const result = await runSession({
      stateDir: mkdtempSync(join(tmpdir(), "claire-codemode-")),
      sessionId: "c1",
      input: "Read the fees.",
      profile: controlProfile(kept, true),
      model: w.model,
      models: w.models,
      view: "dom",
      browser: { headless: true },
      onEvent: (event) => events.push(event),
    });
    expect(result.outcome).toBe("complete");
    expect(result.closing).toEqual({ summary: "Read three pages." });
    expect(result.turns).toBe(4);

    // The agent is offered the tool. Its scripts called the browser and the profile's own tool.
    expect(w.mine[0]!.tools).toContain("codemode");
    expect(kept).toEqual(["page 1: 10", "page 2: 20"]);
    // Only what a script printed came back. The pages it read never entered the model's context.
    expect(w.mine[1]!.last).toContain("Script completed");
    expect(w.mine[1]!.last).toContain("fees 10,20; finish refused: tools.finish does not exist.");
    expect(w.mine.at(-1)!.all).not.toContain("--- page ---");
    expect(w.mine.at(-1)!.all).not.toContain("dollars.</p>");
    // The call from the script did not end the session: the model went on, and its own call ended it.
    expect(w.mine).toHaveLength(4);

    // Three pages asked for at once were read one after another, each answer its own page.
    expect(w.mine[2]!.last).toContain("4=40 5=50 6=60");
    // A step in a script is a browser step like any other, in the session's record.
    const steps = events.flatMap((event) => (event.type === "browser.step" ? [`${event.tool} ${(event.address ?? "").replace(origin, "")}`] : []));
    expect(steps).toEqual([1, 2, 4, 5, 6].map((n) => `browser_open /page/${n}`));
    expect(result.browserSteps).toBe(5);

    // A script started a helper and waited for it. The wait said an answer was there, and the answer followed the script's output.
    expect(w.mine[3]!.all).toContain("Started third. It works in the background.");
    expect(w.mine[3]!.all).toContain("Something is waiting for you. It follows this result.");
    expect(w.mine[3]!.last).toBe("[background agent third done] The fee on page 3 is 30 dollars.");
    // The helper's type names no tools, so it has the agent's: without code mode, and without what the profile denies.
    expect(w.helpers[0]!.tools).toEqual(expect.arrayContaining(["browser_open", "keep", "background_agent_note", "background_agent_ask"]));
    expect(w.helpers[0]!.tools).not.toContain("codemode");
    expect(w.helpers[0]!.tools).not.toContain("finish");
  });

  it("is not there for a profile that does not ask for it", async () => {
    const w = world(() => call("finish", { summary: "Nothing to do." }));
    const result = await runSession({
      stateDir: mkdtempSync(join(tmpdir(), "claire-codemode-")),
      sessionId: "c2",
      input: "Read the fees.",
      profile: controlProfile([], false),
      model: w.model,
      models: w.models,
      view: "dom",
      browser: { headless: true },
    });
    expect(result.outcome).toBe("complete");
    expect(w.mine[0]!.tools).toContain("finish");
    expect(w.mine[0]!.tools).not.toContain("codemode");
  });
});

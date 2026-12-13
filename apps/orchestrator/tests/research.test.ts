/**
 * The research engine's wiring, with a scripted model and one made-up page on
 * this machine: the research profile runs in an agent session, its tools
 * reach the session's browser, and what the session found is proposed on a
 * branch.
 *
 * Research always runs in the Firecrawl browser. Here a stand-in for that
 * service on this machine takes its place, so the test uses no network.
 *
 * This shows the parts are joined right. It says nothing about whether a
 * model reads the real law right: the page and the model's lines are made up.
 */
import { execFileSync } from "node:child_process";
import { mkdtempSync, readdirSync, writeFileSync } from "node:fs";
import { createServer, type Server } from "node:http";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import type { SessionEvent } from "@claire/agent";
import { fakeFirecrawl, type FakeFirecrawl } from "@claire/browser/testing";
import type { Param, RulePack } from "@claire/leave-rules";
import { localBranchProposer, RESEARCH_REQUESTED, type CycleResult } from "@claire/rule-research";
import { fauxAssistantMessage, fauxProvider, fauxToolCall, type FauxResponseStep } from "@earendil-works/pi-ai";
import { createModels } from "@earendil-works/pi-ai/models";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createResearchEngine, RESEARCH_ENGINE } from "../src/research.ts";

let server: Server;
let origin = "";
let firecrawl: FakeFirecrawl;

beforeAll(async () => {
  server = createServer((_req, res) => {
    res.setHeader("content-type", "text/html");
    res.end(
      "<html><head><title>The claim process</title></head><body><h1>The claim process</h1><p>This page is published by the department that runs the program, for people who file a claim and for those who help them.</p><p>Before you receive benefits, you must serve an unpaid seven-day waiting period. The first payable day is the eighth day of the claim.</p><p>File your claim as soon as you can.</p></body></html>",
    );
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  origin = typeof address === "object" && address ? `http://127.0.0.1:${address.port}` : "";
  firecrawl = await fakeFirecrawl();
});

afterAll(async () => {
  await firecrawl.close();
  await new Promise((resolve) => server.close(resolve));
});

const PACK: RulePack = {
  id: "test.pack",
  name: "Test pack",
  rules: [],
  params: [
    { id: "t.waiting-days", label: "Days at the start of a claim that are not paid", unit: "days", source: { level: "agency", cite: "page", checkedOn: "2026-12-01" }, values: [{ from: "2025-01-01", value: 7 }] },
    { id: "t.late-after-days", label: "Days after which a claim is late", unit: "days", source: { level: "agency", cite: "page", checkedOn: "2026-12-01" }, values: [{ from: "2025-01-01", value: 49 }] },
  ] satisfies Param[],
};

const call = (name: string, args: Record<string, unknown>) => fauxAssistantMessage([fauxToolCall(name, args as never)], { stopReason: "toolUse" });

function textOf(message: { content: unknown }): string {
  if (typeof message.content === "string") return message.content;
  if (!Array.isArray(message.content)) return "";
  return message.content.map((part) => (part && typeof part === "object" && "text" in part && typeof part.text === "string" ? part.text : "")).join("\n");
}

describe("the research engine", () => {
  it("runs a session with the research profile and proposes what it found on a branch", async () => {
    const repo = mkdtempSync(join(tmpdir(), "claire-research-repo-"));
    const git = (...args: string[]): string => execFileSync("git", args, { cwd: repo, encoding: "utf8" }).trim();
    git("init", "--quiet", "--initial-branch=main");
    writeFileSync(join(repo, "README.md"), "a repository\n");
    git("add", ".");
    git("-c", "user.name=t", "-c", "user.email=t@example.invalid", "-c", "commit.gpgsign=false", "commit", "--quiet", "-m", "first");

    const seen: Array<{ tools: string[]; system: string; last: string }> = [];
    const finding = { kind: "figure", answers: "t.waiting-days", topic: "Waiting period", statement: "The first seven days of a claim are not paid.", value: 7, unit: "days", cite: "The claim process", level: "agency", authority: "The page says the department that runs the program publishes it." };
    const step: FauxResponseStep = (context) => {
      const c = context as unknown as { messages: Array<{ role: string; content: unknown; sections?: Record<string, string | null>; toolsAdded?: Array<{ name: string }> }>; tools?: Array<{ name: string }>; systemPrompt?: string };
      const lead = c.messages.find((m) => m.role === "system");
      const last = textOf(c.messages.at(-1)!);
      seen.push({ tools: (c.tools ?? lead?.toolsAdded ?? []).map((t) => t.name), system: [c.systemPrompt ?? "", lead ? textOf(lead) : "", ...Object.values(lead?.sections ?? {})].join("\n"), last });
      const source = /Saved as "([^"]+)"/.exec(seen.map((s) => s.last).join("\n"))?.[1] ?? "";
      switch (seen.length) {
        case 1:
          return call("browser_open", { url: "http://sign-in.test/login" });
        case 2:
          return call("browser_open", { url: `${origin}/claim-process` });
        case 3:
          return call("save_source", {});
        case 4: // Written from memory: the page does not say this.
          return call("record_finding", { ...finding, source, quote: "The waiting period is seven days and is never paid." });
        case 5:
          return call("record_finding", { ...finding, source, quote: "Before you receive benefits, you must serve an unpaid seven-day waiting period." });
        default:
          return call("finish_research", { summary: "The claim page gives the waiting period and no last day to file.", notFound: [{ id: "t.late-after-days", tried: "The claim page says only to file as soon as one can." }], leads: ["The form's instructions may give the last day."] });
      }
    };
    const faux = fauxProvider();
    faux.setResponses(Array.from({ length: 6 }, () => step));
    const models = createModels();
    models.setProvider(faux.provider);
    const model = faux.getModel();

    const workRoot = mkdtempSync(join(tmpdir(), "claire-research-work-"));
    const ends: Array<Extract<SessionEvent, { type: "session.end" }>> = [];
    const engine = createResearchEngine({
      store: ":memory:",
      clock: { now: () => new Date("2026-12-11T18:00:00.000Z") },
      pack: PACK,
      model: { provider: model.provider, modelId: model.id },
      models,
      workRoot,
      proposer: localBranchProposer({ repo }),
      blockHosts: ["sign-in.test"],
      firecrawl: firecrawl.options,
      helpers: false,
      onSessionEvent: (event) => {
        if (event.type === "session.end") ends.push(event);
      },
    });
    const taken = await engine.ingest({ type: RESEARCH_REQUESTED, subject: PACK.id });
    await engine.idle();
    const run = engine.run(taken.started[0]!)!;
    expect(run.error).toBeUndefined();
    expect(run.status).toBe("completed");

    // Research is not recorded: the session was asked for no video and no pictures, and left neither.
    expect(ends).toHaveLength(1);
    expect(ends[0]!.result.outcome).toBe("complete");
    expect(ends[0]!.result.video).toBeUndefined();
    expect(ends[0]!.result.videoError).toBeUndefined();
    const left = (readdirSync(workRoot, { recursive: true }) as string[]).map((path) => basename(path));
    expect(left).toContain("trace.jsonl");
    expect(left.filter((name) => name === "shots" || name.endsWith(".mp4") || name.endsWith(".png"))).toEqual([]);

    // The session ran in the Firecrawl browser, and ended it when it was done.
    expect(RESEARCH_ENGINE).toBe("firecrawl");
    expect(firecrawl.calls.map((c) => `${c.method} ${c.path}`)).toEqual(["POST /v2/interact", "DELETE /v2/interact/fake-session-1"]);
    expect(firecrawl.open.size).toBe(0);

    // The research role and tools, with a browser that only reads.
    expect(seen[0]!.system).toContain("You are Claire's rule researcher");
    expect(seen[0]!.tools).toEqual(expect.arrayContaining(["browser_open", "browser_click", "save_source", "search_source", "record_finding", "finish_research"]));
    expect(seen[0]!.tools).not.toContain("browser_upload");
    expect(seen[0]!.tools).not.toContain("report_outcome");
    // This session works alone.
    expect(seen[0]!.tools).not.toContain("background_agent_spawn");
    expect(seen[0]!.system).not.toContain("Helpers");
    // A session that works alone has no code mode: it reads every page itself.
    expect(seen[0]!.tools).not.toContain("codemode");
    expect(seen[0]!.system).not.toContain("codemode");
    // The message hides the values the pack holds.
    expect(seen[0]!.last).toContain("[t.late-after-days] (figure, in days)");
    expect(seen[0]!.last).not.toMatch(/\b49\b/);
    // A sign-in host does not open, and a finding from memory is sent back.
    expect(seen[1]!.last).toContain("This browser does not open sign-in.test");
    expect(seen[4]!.last).toContain("The quote is not in the saved page");

    const [cycle] = run.result as CycleResult[];
    expect(cycle).toMatchObject({ cycle: "2026-12-11", counts: { figures: 2, confirmed: 1, notFound: 1, agreement: 1 }, problems: [], proposal: { kind: "local-branch", branch: "rules/research-2026-12-11", into: "rules/test/research/2026-12-11", pushed: false } });

    const show = (file: string): string => git("show", `rules/research-2026-12-11:rules/test/research/2026-12-11/${file}`);
    const report = show("report.md");
    expect(report).toContain("Confirmed 1, differs 0, upcoming 0, not found 1");
    expect(report).toContain("Findings taken: 1. Refused by the check: 1.");
    expect(report).toContain("The claim page says only to file as soon as one can.");
    expect(report).toContain("Pages not at a .gov address: 1");
    expect(JSON.parse(show("records.json")).confirmed).toMatchObject([{ param: "t.waiting-days", value: 7, source: { level: "agency", quote: "Before you receive benefits, you must serve an unpaid seven-day waiting period." } }]);
    expect(git("ls-tree", "-r", "--name-only", "rules/research-2026-12-11").split("\n").filter((name) => name.includes("/sources/"))).toHaveLength(1);
    const copy = git("ls-tree", "-r", "--name-only", "rules/research-2026-12-11").split("\n").find((name) => name.includes("/sources/"))!;
    expect(git("show", `rules/research-2026-12-11:${copy}`)).toContain("\nvia: firecrawl browser\n");
    expect(git("rev-parse", "--abbrev-ref", "HEAD")).toBe("main");
    await engine.close();
  });

  it("lets a session start a helper that reads in a browser of its own and records its own finding", async () => {
    const repo = mkdtempSync(join(tmpdir(), "claire-research-repo-"));
    const git = (...args: string[]): string => execFileSync("git", args, { cwd: repo, encoding: "utf8" }).trim();
    git("init", "--quiet", "--initial-branch=main");
    writeFileSync(join(repo, "README.md"), "a repository\n");
    git("add", ".");
    git("-c", "user.name=t", "-c", "user.email=t@example.invalid", "-c", "commit.gpgsign=false", "commit", "--quiet", "-m", "first");
    const before = firecrawl.calls.length;

    type Seen = { tools: string[]; system: string; all: string; last: string };
    const mine: Seen[] = [];
    const helpers: Seen[] = [];
    // One model serves both conversations. Which one is asking shows in what it was told it is.
    const step: FauxResponseStep = (context) => {
      const c = context as unknown as { messages: Array<{ role: string; content: unknown; sections?: Record<string, string | null>; toolsAdded?: Array<{ name: string }> }>; tools?: Array<{ name: string }>; systemPrompt?: string };
      const lead = c.messages.find((m) => m.role === "system");
      const system = [c.systemPrompt ?? "", lead ? textOf(lead) : "", ...Object.values(lead?.sections ?? {})].join("\n");
      const all = c.messages.filter((m) => m.role !== "system").map(textOf).join("\n");
      const seen: Seen = { tools: (c.tools ?? lead?.toolsAdded ?? []).map((t) => t.name), system, all, last: textOf(c.messages.at(-1)!) };
      if (system.includes("You read the law for Claire's rule researcher")) {
        helpers.push(seen);
        const source = /Saved as "([^"]+)"/.exec(all)?.[1];
        if (!all.includes("--- page ---") && !source) return call("browser_open", { url: `${origin}/claim-process` });
        if (!source) return call("save_source", {});
        if (!all.includes("Finding 1 was taken")) {
          return call("record_finding", { kind: "figure", answers: "t.waiting-days", topic: "Waiting period", statement: "The first seven days of a claim are not paid.", value: 7, unit: "days", cite: "The claim process", level: "agency", authority: "The page says the department that runs the program publishes it.", source, quote: "Before you receive benefits, you must serve an unpaid seven-day waiting period." });
        }
        return fauxAssistantMessage("Finding 1: the first seven days are not paid. I did not look for the last day to file.");
      }
      mine.push(seen);
      const closing = { summary: "A helper read the claim page.", notFound: [{ id: "t.late-after-days", tried: "The claim page says only to file as soon as one can." }] };
      // The session's agent starts its helper from a script, and the script tries what only the model may do.
      if (mine.length === 1) {
        const task = `Question [t.waiting-days]: how many days at the start of a claim are not paid? Start at ${origin}/claim-process.`;
        const code = `
          text(await tools.background_agent_spawn({ name: "claim-pages", type: "law-reader", task: ${JSON.stringify(task)} }));
          for (const name of ["record_finding", "finish_research"]) {
            try { await tools[name]({}); text(name + " ran in a script"); } catch (error) { text(String(error.message).split(" Available:")[0]); }
          }
        `;
        return call("codemode", { code });
      }
      // Too early: the helper has not answered.
      if (mine.length === 2) return call("finish_research", closing);
      if (all.includes("[background agent claim-pages done]") && !seen.last.includes("Still at work")) return call("finish_research", closing);
      return call("background_agent_wait", { seconds: 20 });
    };
    const faux = fauxProvider();
    faux.setResponses(Array.from({ length: 40 }, () => step));
    const models = createModels();
    models.setProvider(faux.provider);
    const model = faux.getModel();

    const notes: Array<{ name: string; data?: unknown }> = [];
    const steps: Array<{ tool: string; by?: string }> = [];
    const engine = createResearchEngine({
      store: ":memory:",
      clock: { now: () => new Date("2026-12-11T18:00:00.000Z") },
      pack: PACK,
      model: { provider: model.provider, modelId: model.id },
      models,
      workRoot: mkdtempSync(join(tmpdir(), "claire-research-work-")),
      proposer: localBranchProposer({ repo }),
      // Helpers are on unless a run says otherwise.
      firecrawl: firecrawl.options,
      onSessionEvent: (event) => {
        if (event.type === "note") notes.push({ name: event.name, data: event.data });
        if (event.type === "browser.step") steps.push({ tool: event.tool, by: event.by });

      },
    });
    const taken = await engine.ingest({ type: RESEARCH_REQUESTED, subject: PACK.id });
    await engine.idle();
    const run = engine.run(taken.started[0]!)!;
    expect(run.error).toBeUndefined();
    expect(run.status).toBe("completed");

    // The session's agent can start helpers and is told when. A helper cannot start one, and cannot end the session.
    expect(mine[0]!.tools).toEqual(expect.arrayContaining(["background_agent_spawn", "background_agent_send", "background_agent_wait", "finish_research"]));
    expect(mine[0]!.tools).not.toContain("background_agent_ask");
    // It has code mode and is told what a script is for. Its script started the helper. Recording and ending are not a script's to do.
    expect(mine[0]!.tools).toContain("codemode");
    expect(mine[0]!.system).toContain("codemode runs a script you write.");
    expect(mine[1]!.last).toContain("Started claim-pages.");
    expect(mine[1]!.last).toContain("tools.record_finding does not exist.");
    expect(mine[1]!.last).toContain("tools.finish_research does not exist.");
    expect(mine[1]!.last).not.toContain("ran in a script");
    expect(helpers[0]!.tools).not.toContain("codemode");
    expect(helpers[0]!.system).not.toContain("codemode");
    expect(mine[0]!.system).toContain("You are Claire's rule researcher");
    expect(mine[0]!.system).toContain('Start one helper for each with background_agent_spawn, type "law-reader"');
    expect(helpers[0]!.tools).toEqual(expect.arrayContaining(["browser_open", "save_source", "record_finding", "background_agent_note", "background_agent_ask"]));
    expect(helpers[0]!.tools).not.toContain("finish_research");
    expect(helpers[0]!.tools).not.toContain("background_agent_spawn");
    expect(helpers[0]!.system).not.toContain("You are Claire's rule researcher");
    expect(helpers[0]!.system).toContain('You are the background agent "claim-pages"');
    expect(helpers[0]!.last).toContain("Question [t.waiting-days]");

    // The session could not end while the helper worked. Its answer came as a message, and then it could.
    expect(mine[2]!.last).toContain("Still at work: claim-pages");
    expect(mine.at(-1)!.all).toContain("[background agent claim-pages done] Finding 1: the first seven days are not paid.");

    // The helper read in a browser of its own, which was ended with its work. The session's own agent never opened one.
    expect(steps).toEqual([{ tool: "browser_open", by: "claim-pages" }]);
    expect(firecrawl.calls.slice(before).map((c) => `${c.method} ${c.path}`.replace(/fake-session-\d+/, "fake-session-n"))).toEqual(["POST /v2/interact", "DELETE /v2/interact/fake-session-n"]);
    expect(firecrawl.open.size).toBe(0);
    expect(notes.filter((n) => n.name === "finding.recorded").map((n) => n.data)).toMatchObject([{ answers: "t.waiting-days", by: "claim-pages" }]);

    const [cycle] = run.result as CycleResult[];
    expect(cycle).toMatchObject({ counts: { figures: 2, confirmed: 1, notFound: 1 }, problems: [] });
    const show = (file: string): string => git("show", `rules/research-2026-12-11:rules/test/research/2026-12-11/${file}`);
    expect(show("findings.jsonl").trim().split("\n").map((line) => JSON.parse(line))).toMatchObject([{ answers: "t.waiting-days", value: 7, by: "claim-pages" }]);
    const report = show("report.md");
    expect(report).toContain("## Helpers");
    expect(report).toContain("| Figures of Test pack, part 1 | `claim-pages` | 1 | 1 | 1 | $0.00 |");
    await engine.close();
  }, 60_000);
});

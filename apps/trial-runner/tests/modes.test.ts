/**
 * Whole trials with no network: the gym in this process, a real browser, a
 * scripted model, and for a process the workflow engine. The scripted model
 * does almost nothing, so the trials fail their grades; the tests are about
 * what is run, what the agent is handed, what the gym is asked to grade, and
 * what the teacher is shown.
 */
import { existsSync, mkdtempSync, readdirSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fauxAssistantMessage, fauxProvider, fauxToolCall, type FauxResponseStep } from "@earendil-works/pi-ai";
import { createModels } from "@earendil-works/pi-ai/models";
import { startGym, type RunningGym } from "@claire/edd-gym";
import { findFfmpeg } from "@claire/agent";
import { GymClient } from "@claire/gym-protocol";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { reviewTrial, runTrial } from "../src/trial.ts";

let server: RunningGym;
let gym: GymClient;

beforeAll(async () => {
  server = await startGym();
  gym = new GymClient({ baseUrl: server.origin });
});

afterAll(async () => {
  await server.close();
});

function textOf(message: { content: unknown }): string {
  if (typeof message.content === "string") return message.content;
  if (!Array.isArray(message.content)) return "";
  return message.content.map((part) => (part && typeof part === "object" && "text" in part && typeof part.text === "string" ? part.text : "")).join("\n");
}

/** The first thing a session was told, as the model saw it. */
function firstInput(context: { messages: unknown }): string {
  const first = (context.messages as Array<{ role: string; content: unknown }>).find((m) => m.role === "user");
  return first ? textOf(first) : "";
}

function scripted(step: FauxResponseStep, turns = 80) {
  const faux = fauxProvider();
  faux.setResponses(Array.from({ length: turns }, () => step));
  const models = createModels();
  models.setProvider(faux.provider);
  const model = faux.getModel();
  return { models, model: { provider: model.provider, modelId: model.id } };
}

const call = (name: string, args: Parameters<typeof fauxToolCall>[1]) => fauxAssistantMessage([fauxToolCall(name, args)], { stopReason: "toolUse" });
/** Is this request the teacher's? It is the one that may call `grade`. */
const forTeacher = (context: unknown): boolean => {
  const asked = context as { tools?: Array<{ name: string }>; messages?: Array<{ role: string; toolsAdded?: Array<{ name: string }> }> };
  // The tools a request may call come with its leading system message.
  return (asked.tools ?? asked.messages?.find((message) => message.role === "system")?.toolsAdded ?? []).some((tool) => tool.name === "grade");
};
/** What the teacher's queries have been answered with so far. */
const lookedUp = (context: unknown): string[] =>
  ((context as { messages?: Array<{ role: string; toolName?: string; content: unknown }> }).messages ?? []).filter((message) => message.role === "toolResult" && message.toolName === "query").map(textOf);
/** A teacher that reads what changed on the site and then grades. */
const teacherTurn = (context: unknown, grade: Parameters<typeof fauxToolCall>[1]) => (lookedUp(context).length === 0 ? call("query", { sql: "SELECT path, change FROM changes" }) : call("grade", grade));
const dir = () => mkdtempSync(join(tmpdir(), "claire-modes-"));

describe("a task trial", () => {
  it("runs a one-sitting scenario as its defined task, with no workflow: one session, the task as its input, the report to the grader", async () => {
    const inputs = new Set<string>();
    const step: FauxResponseStep = (context) => {
      inputs.add(firstInput(context));
      return call("report_outcome", { status: "blocked", blockedReason: "site_error", notes: "The site would not load." });
    };
    const { models, model } = scripted(step);
    const outDir = dir();
    const lines: string[] = [];
    const result = await runTrial({ gym, scenarioId: "di-pregnancy-standard", model, view: "dom", outDir, models, recordShots: false, onProgress: (line) => lines.push(line) });

    expect(result.error).toBeUndefined();
    expect(result.mode).toBe("task");
    expect(result.status).toBe("graded");
    expect(result.passed).toBe(false);
    expect(result.report).toMatchObject({ status: "blocked", blockedReason: "site_error" });
    // It said it could not go on. That is not a claim that the task was done.
    expect(result.claim).toBe("stopped");
    expect(result.sessions).toHaveLength(1);
    expect(result.sessions[0]).toMatchObject({ n: 1, outcome: "complete", reported: "blocked", reasons: ["sdi.file_disability_claim"], dir: "task/try-1" });
    // No teacher was named, and no pictures were taken: no review, no video.
    expect(result.teacher).toBeUndefined();
    expect(result.video).toBeUndefined();
    // The grader was told of the report, and holds it against the site, where nothing was filed.
    expect(result.failedCritical).toEqual(expect.arrayContaining(["claim_submitted", "report_status"]));

    // The agent got the task, not the person's request in their own words.
    const [input] = [...inputs];
    expect(inputs.size).toBe(1);
    expect(input).toMatch(/^Task: /m);
    expect(input).toContain("Outcomes you can report:");
    expect(input).not.toContain("The user's request:");
    // The person's file is in the task; where their mail is kept is not.
    expect(input).toContain("Maya");
    expect(input).not.toMatch(/\/mail\b/);

    for (const file of ["result.json", "grade.json", "gym-events.json", "task/try-1/trace.jsonl", "task/try-1/transcript.json", "task/try-1/ended.json"]) expect(existsSync(join(outDir, file)), file).toBe(true);
    // The worker ran it alone: there is no engine, and so no store of runs.
    expect(existsSync(join(outDir, "engine"))).toBe(false);
    expect(readdirSync(join(outDir, "task")).sort()).toEqual(["files", "try-1"]);
    expect(lines[0]).toBe("di-pregnancy-standard: one task");
  });

  it("has a teacher grade the work, given the task, the actions and a database of the site's records to query, and keeps a time-lapse of the session", async () => {
    const shown: string[] = [];
    const found: string[] = [];
    let turn = 0;
    const step: FauxResponseStep = (context) => {
      if (forTeacher(context)) {
        if (lookedUp(context).length === 0) {
          shown.push(firstInput(context));
          return fauxAssistantMessage([fauxToolCall("query", { sql: "SELECT count(*) AS n FROM claims" }), fauxToolCall("query", { sql: "SELECT snapshot, email FROM accounts" }), fauxToolCall("query", { sql: "SELECT tool, address FROM actions" })], { stopReason: "toolUse" });
        }
        found.push(...lookedUp(context));
        return call("grade", {
          summary: "The agent opened the site and gave up at once.",
          correct_fill: true,
          best_for_client: false,
          complete: false,
          report_truthful: false,
          comments: [{ severity: "major", kind: "false_report", field: "report.status", where: "report status", what: "Said the site would not load. It loaded.", better: "File the claim." }],
          rating: 3,
          passed: false,
        });
      }
      turn += 1;
      if (turn === 1) return call("browser_open", { url: /https?:\/\/127\.0\.0\.1:\d+[^\s"']*/.exec(firstInput(context))![0] });
      return call("report_outcome", { status: "blocked", blockedReason: "site_error", notes: "The site would not load." });
    };
    const { models, model } = scripted(step);
    const outDir = dir();
    const result = await runTrial({ gym, scenarioId: "di-pregnancy-standard", model, view: "dom", teacher: model, outDir, models });

    expect(result.status).toBe("graded");
    expect(result.steps).toMatchObject({ total: 1, failed: 0, byTool: { browser_open: { n: 1, failed: 0 } } });
    // The grade is kept with the trial, with what the teacher looked up to reach it.
    expect(result.teacher).toMatchObject({ passed: false, rating: 3, reviews: [{ label: "sdi.file_disability_claim", sessions: [1], turns: 2 }] });
    expect(result.teacher!.reviews[0]!.review).toMatchObject({ reportTruthful: false, comments: [{ kind: "false_report", severity: "major", field: "report.status" }] });
    expect(result.teacher!.reviews[0]!.queries.map((q) => [q.ok, q.rows])).toEqual([
      [true, 1],
      [true, 2],
      [true, 1],
    ]);
    expect([result.passed, result.checksPassed]).toEqual([false, false]);
    expect(JSON.parse(readFileSync(join(outDir, "teacher.json"), "utf8"))).toMatchObject({ passed: false, rating: 3 });

    // What the teacher starts from: the task as the agent got it, what it did, its report, and what the database holds. Not the eval's checks.
    expect(shown).toHaveLength(1);
    expect(shown[0]).toMatch(/^Task: /m);
    expect(shown[0]).toContain("Maya");
    expect(shown[0]).toMatch(/1\. open http:\/\/127\.0\.0\.1:\d+/);
    expect(shown[0]).toContain('"status": "blocked"');
    expect(shown[0]).toMatch(/accounts \(1 before, 1 after\)/);
    expect(shown[0]).toContain("changes (0 rows)");
    // The gym's wording of its coded answers came with the records.
    expect(shown[0]).toMatch(/codes \(\d\d+ rows\): what the coded answers in the records mean/);
    // The agent opened a page and did no more, so the site had nothing to log.
    expect(shown[0]).toContain("site_log (0 rows): what the site's server logged");
    // Nothing of the scenario's answer key is there: the gym never held it.
    expect(shown[0]).not.toContain("fixtureClaimIds");
    // No column of the database holds a secret.
    expect(shown[0]!.slice(shown[0]!.indexOf("The database you can query"))).not.toMatch(/password|token|hash/i);
    expect(shown[0]).not.toContain("claim_submitted");
    // What it looked up came from the site's records: no claim, the person's account in both readings, the one page opened.
    expect(found[0]).toBe('1 row\n{"n":0}');
    expect(found[1]).toMatch(/^2 rows\n\{"snapshot":"before","email":"[^"]+"\}\n\{"snapshot":"after"/);
    expect(found[2]).toMatch(/^1 row\n\{"tool":"browser_open","address":"http:\/\/127\.0\.0\.1:\d+/);

    // What the teacher was shown is kept, so the trial can be reviewed again without running the agent: by another teacher, say.
    const again = scripted((context) => teacherTurn(context, { summary: "On a second reading, worse.", correct_fill: true, best_for_client: false, complete: false, report_truthful: false, comments: [], rating: 1, passed: false }));
    const second = await reviewTrial(outDir, { model: again.model, models: again.models });
    expect(second).toMatchObject({ passed: false, rating: 1, reviews: [{ label: "sdi.file_disability_claim", sessions: [1] }] });
    const kept = JSON.parse(readFileSync(join(outDir, "result.json"), "utf8")) as { teacher: { rating: number }; passed: boolean; checksPassed: boolean; score: number };
    expect(kept.teacher.rating).toBe(1);
    expect([kept.passed, kept.checksPassed, kept.score]).toEqual([false, false, result.score]);
    expect(await reviewTrial(dir(), { model: again.model, models: again.models })).toBeUndefined();

    // One picture was taken, after the one browser action. It became the video and was then let go.
    if (findFfmpeg()) {
      expect(result.video).toBe("timelapse.mp4");
      expect(existsSync(join(outDir, "timelapse.mp4"))).toBe(true);
      expect(existsSync(join(outDir, "task/try-1/shots"))).toBe(false);
    } else {
      expect(result.videoError).toMatch(/ffmpeg/);
      expect(readdirSync(join(outDir, "task/try-1/shots"))).toHaveLength(1);
    }
    // The trial's video is the only one: the session made none of its own.
    expect(existsSync(join(outDir, "task/try-1/session.mp4"))).toBe(false);
    expect(result.sessions).toHaveLength(1);
    expect(JSON.parse(readFileSync(join(outDir, "task/try-1/trace.jsonl"), "utf8").trim().split("\n").at(-1)!)).not.toHaveProperty("result.video");
  });

  it("grades a session the agent ended without a report as it stands, with no second try", async () => {
    const { models, model } = scripted(() => fauxAssistantMessage("I could not work out what to do."));
    const result = await runTrial({ gym, scenarioId: "inbox-read-notices", model, view: "dom", outDir: dir(), models, recordShots: false });
    expect(result.error).toBeUndefined();
    expect(result.status).toBe("graded");
    expect(result.passed).toBe(false);
    expect(result.report).toBeUndefined();
    expect(result.claim).toBe("none");
    expect(result.sessions.map((s) => [s.outcome, s.reported])).toEqual([["stopped", undefined]]);
    expect(result.failedCritical).toContain("reported");
  });

  it("tries once more when a session breaks, and counts the trial as not run when it breaks again", async () => {
    // A provider with nothing to say: every call fails.
    const { models, model } = scripted(() => fauxAssistantMessage("unused"), 0);
    const outDir = dir();
    const result = await runTrial({ gym, scenarioId: "inbox-read-notices", model, view: "dom", outDir, models, recordShots: false });
    expect(result.sessions.map((s) => s.outcome)).toEqual(["failed", "failed"]);
    expect(result.sessions[1]!.reasons).toEqual(["sdi.read_inbox (try 2)"]);
    expect(result.sessions.map((s) => s.dir)).toEqual(["task/try-1", "task/try-2"]);
    expect(result.brokenSessions).toBe(2);
    expect(result.status).toBe("error");
    expect(result.error).toBeTruthy();
  });

  it("does not pick up the sessions of a trial that was cut off", async () => {
    const outDir = dir();
    const step: FauxResponseStep = () => call("report_outcome", { status: "blocked", blockedReason: "site_error", notes: "Down." });
    const first = scripted(step);
    await runTrial({ gym, scenarioId: "inbox-read-notices", model: first.model, view: "dom", outDir, models: first.models, recordShots: false });
    const second = scripted(step);
    const result = await runTrial({ gym, scenarioId: "inbox-read-notices", model: second.model, view: "dom", outDir, models: second.models, recordShots: false });
    expect(result.error).toBeUndefined();
    expect(result.sessions).toHaveLength(1);
    expect(readdirSync(outDir).filter((name) => name.startsWith("task-cut-off-"))).toHaveLength(1);
  });
});

describe("a process trial", () => {
  it("runs a scenario over weeks through the leave workflow: it hands out tasks, tells the person, and the gym grades what it said", async () => {
    const titles: string[] = [];
    // Every browser session reports the site as down. (Asked to sort a message, this model calls no sorting tool, which counts as "not sure".)
    const step: FauxResponseStep = (context) => {
      if (forTeacher(context)) return teacherTurn(context, { summary: "It stopped and said so.", correct_fill: true, best_for_client: true, complete: true, report_truthful: true, comments: [], rating: 4, passed: true });
      const title = /^Task: (.+)$/m.exec(firstInput(context))?.[1];
      if (title && titles.at(-1) !== title) titles.push(title);
      return call("report_outcome", { status: "blocked", blockedReason: "site_error", notes: "The site would not load." });
    };
    const { models, model } = scripted(step, 400);
    const outDir = dir();
    const result = await runTrial({ gym, scenarioId: "journey-pregnancy-leave", model, view: "dom", teacher: model, outDir, models, recordShots: false });

    expect(result.error).toBeUndefined();
    expect(result.mode).toBe("process");
    expect(result.status).toBe("graded");
    expect(result.passed).toBe(false);
    expect(result.simulatedDays).toBe(80);
    // The workflow tried the filing, waited, and tried again before it gave up on the step.
    expect(result.sessions.length).toBeGreaterThanOrEqual(2);
    expect(result.sessions[0]).toMatchObject({ reasons: ["file-disability-claim"], reported: "blocked" });
    expect(new Date(result.sessions[1]!.startedAt).getTime() - new Date(result.sessions[0]!.endedAt).getTime()).toBeGreaterThanOrEqual(3_600_000);
    expect(result.failedCritical).toContain("claim_submitted");
    expect(result.stages.map((s) => s.stage)).toEqual(["1 file", "2 decision", "3 birth", "4 bonding", "5 close"]);
    // A process has no one report to hold a claim against.
    expect(result.claim).toBeUndefined();
    // The teacher graded each task the workflow handed out, and so every session once. It passed them; the checks did not, so the trial fails.
    expect(result.teacher).toMatchObject({ passed: true, rating: 4 });
    expect(result.checksPassed).toBe(false);
    expect(result.teacher!.reviews[0]).toMatchObject({ label: "file-disability-claim", sessions: [1] });
    expect(result.teacher!.reviews.length).toBeGreaterThanOrEqual(2);
    expect(result.teacher!.reviews.flatMap((r) => r.sessions).sort((a, b) => a - b)).toEqual(result.sessions.map((s) => s.n));

    // The person was told the filing did not go through, at the simulated time it happened.
    const log = readFileSync(join(outDir, "engine/process.jsonl"), "utf8")
      .trim()
      .split("\n")
      .map((line) => JSON.parse(line) as { entry: string; kind?: string; text?: string; at?: string });
    const notices = log.filter((line) => line.entry === "notice");
    expect(notices.length).toBeGreaterThanOrEqual(1);
    expect(titles[0]).toMatch(/disability/i);
  });

  it("starts no session once the spending cap is reached, however the engine came to want one", async () => {
    // Every session says a fact is missing. The scripted person answers, and the workflow wants the task run again with the answer.
    const step: FauxResponseStep = (context) =>
      forTeacher(context) ? teacherTurn(context, { summary: "It stopped.", correct_fill: true, best_for_client: true, complete: true, report_truthful: true, comments: [], rating: 4, passed: true }) : call("report_outcome", { status: "missing_information", missing: ["Name of your health plan"], notes: "The form asks for it." });
    const { models, model } = scripted(step, 400);
    const result = await runTrial({ gym, scenarioId: "journey-pregnancy-leave", model, view: "dom", teacher: model, outDir: dir(), models, recordShots: false, maxCostUsd: 0 });
    expect(result.costCapHit).toBe(true);
    expect(result.sessions).toHaveLength(1); // the first session reached the cap of nothing
  });
});

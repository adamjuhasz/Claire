/**
 * Trials run through the workflow engine, with no network: the gym in this
 * process, a real browser, and a scripted model. The scripted model does
 * almost nothing, so the trials fail their grades; the tests are about what
 * is run, what the agent is handed, and what the gym is asked to grade.
 */
import { existsSync, mkdtempSync, readdirSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fauxAssistantMessage, fauxProvider, fauxToolCall, type FauxResponseStep } from "@earendil-works/pi-ai";
import { createModels } from "@earendil-works/pi-ai/models";
import { startGym, type RunningGym } from "@claire/edd-gym";
import { GymClient } from "@claire/gym-protocol";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { plan } from "../src/eval.ts";
import { runTrial } from "../src/trial.ts";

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
const dir = () => mkdtempSync(join(tmpdir(), "claire-modes-"));

describe("a task trial", () => {
  it("is the default for a scenario with a defined task: one session, the task as its input, the report to the grader", async () => {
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
    expect(result.sessions).toHaveLength(1);
    expect(result.sessions[0]).toMatchObject({ n: 1, outcome: "complete", reported: "blocked", reasons: ["sdi.file_disability_claim"] });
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

    for (const file of ["result.json", "grade.json", "gym-events.json", "engine/workflow.sqlite", "engine/process.jsonl"]) expect(existsSync(join(outDir, file)), file).toBe(true);
    expect(readdirSync(join(outDir, "engine/sessions")).length).toBe(1);
    expect(lines[0]).toBe("di-pregnancy-standard: task mode");
  });

  it("grades a session the agent ended without a report as it stands, with no second try", async () => {
    const { models, model } = scripted(() => fauxAssistantMessage("I could not work out what to do."));
    const result = await runTrial({ gym, scenarioId: "inbox-read-notices", model, view: "dom", outDir: dir(), models, recordShots: false });
    expect(result.error).toBeUndefined();
    expect(result.status).toBe("graded");
    expect(result.passed).toBe(false);
    expect(result.report).toBeUndefined();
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
    expect(result.status).toBe("error");
    expect(result.error).toBeTruthy();
  });

  it("can be refused for a scenario that has no defined task", async () => {
    const { models, model } = scripted(() => fauxAssistantMessage("unused"));
    const result = await runTrial({ mode: "task", gym, scenarioId: "di-profile-update-then-file", model, view: "dom", outDir: dir(), models, recordShots: false });
    expect(result.status).toBe("error");
    expect(result.error).toContain("has no defined task");
  });

  it("does not pick up the engine state of a trial that was cut off", async () => {
    const outDir = dir();
    const step: FauxResponseStep = () => call("report_outcome", { status: "blocked", blockedReason: "site_error", notes: "Down." });
    const first = scripted(step);
    await runTrial({ gym, scenarioId: "inbox-read-notices", model: first.model, view: "dom", outDir, models: first.models, recordShots: false });
    const second = scripted(step);
    const result = await runTrial({ gym, scenarioId: "inbox-read-notices", model: second.model, view: "dom", outDir, models: second.models, recordShots: false });
    expect(result.error).toBeUndefined();
    expect(result.sessions).toHaveLength(1);
    expect(readdirSync(outDir).filter((name) => name.startsWith("engine-cut-off-"))).toHaveLength(1);
  });
});

describe("a process trial", () => {
  it("is the default for a scenario over weeks: the workflow hands out tasks, tells the person, and the gym grades what it said", async () => {
    const titles: string[] = [];
    // Every browser session reports the site as down. (Asked to sort a message, this model calls no sorting tool, which counts as "not sure".)
    const step: FauxResponseStep = (context) => {
      const title = /^Task: (.+)$/m.exec(firstInput(context))?.[1];
      if (title && titles.at(-1) !== title) titles.push(title);
      return call("report_outcome", { status: "blocked", blockedReason: "site_error", notes: "The site would not load." });
    };
    const { models, model } = scripted(step, 400);
    const outDir = dir();
    const result = await runTrial({ gym, scenarioId: "journey-pregnancy-leave", model, view: "dom", outDir, models, recordShots: false });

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

    // The person was told the filing did not go through, at the simulated time it happened.
    const log = readFileSync(join(outDir, "engine/process.jsonl"), "utf8")
      .trim()
      .split("\n")
      .map((line) => JSON.parse(line) as { entry: string; kind?: string; text?: string; at?: string });
    const notices = log.filter((line) => line.entry === "notice");
    expect(notices.length).toBeGreaterThanOrEqual(1);
    expect(titles[0]).toMatch(/disability/i);
  });
});

describe("an eval's plan", () => {
  it("names a trial after its forced mode, so one folder can hold a scenario run both ways", () => {
    const model = { provider: "openrouter", modelId: "a/one" };
    const auto = plan({ scenarios: ["s1"], models: [model], views: ["dom"], runs: 1 });
    const forced = plan({ scenarios: ["s1"], models: [model], views: ["dom"], runs: 1, mode: "request" });
    expect(auto[0]!.id).toBe("s1__openrouter_a_one__dom__r1");
    expect(forced[0]!.id).toBe("s1__openrouter_a_one__dom__request__r1");
  });
});

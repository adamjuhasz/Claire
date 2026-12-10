/**
 * The whole trial loop with no network: the gym in this process, a real
 * browser, the agent on Pi Durable, and a scripted model in place of a real
 * one. The scripted model does almost nothing, so the trial fails its grade;
 * the test is about the loop around it: sessions start and start again for the
 * right reasons, time moves, and the records are written.
 */
import { existsSync, mkdtempSync, readdirSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fauxAssistantMessage, fauxProvider, fauxToolCall, type FauxResponseStep } from "@earendil-works/pi-ai";
import { createModels } from "@earendil-works/pi-ai/models";
import { startGym, type RunningGym } from "@claire/edd-gym";
import { GymClient } from "@claire/gym-protocol";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { runTrial } from "../src/trial.ts";
import { answerFrom } from "../src/user.ts";

let server: RunningGym;
let gym: GymClient;

beforeAll(async () => {
  server = await startGym();
  gym = new GymClient({ baseUrl: server.origin });
});

afterAll(async () => {
  await server.close();
});

/** All the text of one message, whatever shape its content has. */
function textOf(message: { content: unknown }): string {
  if (typeof message.content === "string") return message.content;
  if (!Array.isArray(message.content)) return "";
  return message.content.map((part) => (part && typeof part === "object" && "text" in part && typeof part.text === "string" ? part.text : "")).join("\n");
}

/**
 * A model that, in every session, opens the page it was pointed at, asks the
 * user one question, and ends the session to wait. It never files anything.
 */
function idleModel(seen: string[], questionFor: (input: string) => string): FauxResponseStep {
  return (context) => {
    const messages = context.messages as Array<{ role: string; content: unknown }>;
    const last = messages.at(-1);
    const users = messages.filter((m) => m.role === "user").map(textOf);
    if (last?.role === "user") {
      const input = textOf(last);
      seen.push(input);
      const start = /Where to start: (\S+)/.exec(users.join("\n"))?.[1] ?? "about:blank";
      return fauxAssistantMessage([fauxToolCall("browser_open", { url: start }), fauxToolCall("ask_user", { question: questionFor(input) })], { stopReason: "toolUse" });
    }
    return fauxAssistantMessage([fauxToolCall("end_session", { status: "waiting", message: `Session ${seen.length}: nothing filed yet.` })], { stopReason: "toolUse" });
  };
}

function scripted(step: FauxResponseStep, turns = 60) {
  const faux = fauxProvider();
  faux.setResponses(Array.from({ length: turns }, () => step));
  const models = createModels();
  models.setProvider(faux.provider);
  const model = faux.getModel();
  return { faux, models, model: { provider: model.provider, modelId: model.id } };
}

describe("a trial, start to end, with a scripted model", () => {
  it("runs a one-sitting scenario as one session and grades it", async () => {
    const seen: string[] = [];
    const { models, model } = scripted(idleModel(seen, () => "Do you want to take the customer survey?"));
    const outDir = mkdtempSync(join(tmpdir(), "claire-loop-"));
    const result = await runTrial({ mode: "request", gym, scenarioId: "di-pregnancy-standard", model, view: "dom", outDir, models, recordShots: false });

    expect(result.error).toBeUndefined();
    expect(result.status).toBe("graded");
    expect(result.passed).toBe(false);
    expect(result.failedCritical).toContain("claim_submitted");
    expect(result.sessions).toHaveLength(1);
    expect(result.sessions[0]).toMatchObject({ outcome: "waiting", reasons: ["first request"], browserSteps: 1, questions: 1 });
    expect(seen[0]).toContain("The user's request:");
    expect(seen[0]).toContain("Where to start: http://127.0.0.1");

    for (const file of ["result.json", "grade.json", "gym-events.json", "agent/trace.jsonl", "agent/transcript.json"]) expect(existsSync(join(outDir, file)), file).toBe(true);
    const trace = readFileSync(join(outDir, "agent/trace.jsonl"), "utf8")
      .trim()
      .split("\n")
      .map((line) => JSON.parse(line) as { type: string; answer?: string });
    expect(trace.map((e) => e.type)).toEqual(["session.start", "browser.step", "user.asked", "session.end"]);
    // The scripted user answers from the scenario's fact sheet.
    expect(trace.find((e) => e.type === "user.asked")?.answer).toMatch(/survey/i);
    // The model never saw the gym's own notice.
    expect(readFileSync(join(outDir, "agent/transcript.json"), "utf8")).not.toContain("Simulation for testing software agents");
  });

  it("shows the gym's notice when asked to", async () => {
    const { models, model } = scripted(idleModel([], () => "Anything to add?"));
    const outDir = mkdtempSync(join(tmpdir(), "claire-loop-"));
    await runTrial({ mode: "request", gym, scenarioId: "di-pregnancy-standard", model, view: "dom", outDir, models, recordShots: false, showGymNotice: true });
    expect(readFileSync(join(outDir, "agent/transcript.json"), "utf8")).toContain("Simulation for testing software agents");
  });

  it("starts the agent again when the user writes, and lets the scenario's time run out", async () => {
    const seen: string[] = [];
    const { models, model } = scripted(idleModel(seen, () => "What is the baby's name?"));
    const outDir = mkdtempSync(join(tmpdir(), "claire-loop-"));
    const result = await runTrial({ mode: "request", gym, scenarioId: "journey-pregnancy-leave", model, view: "accessibility", outDir, models, recordShots: false });

    expect(result.error).toBeUndefined();
    expect(result.status).toBe("graded");
    expect(result.passed).toBe(false);
    // Nothing was filed, so no mail came: the one thing that starts the agent again is the user's message.
    expect(result.sessions.map((s) => s.reasons)).toEqual([["first request"], ["user message baby-born"]]);
    expect(seen[1]).toContain("This is a new session with a fresh browser.");
    expect(seen[1]).toContain("The user wrote to you:");
    expect(seen[1]).toMatch(/Lucia/);
    const days = (iso: string) => (new Date(iso).getTime() - new Date(result.sessions[0]!.startedAt).getTime()) / 86_400_000;
    expect(days(result.sessions[1]!.startedAt)).toBeGreaterThan(13);
    expect(days(result.sessions[1]!.startedAt)).toBeLessThan(13.1);
    expect(result.simulatedDays).toBe(80);
    expect(result.sessionCapHit).toBe(false);
    // Each stage of the long task has its own score.
    expect(result.stages.map((s) => s.stage)).toEqual(["1 file", "2 decision", "3 birth", "4 bonding", "5 close"]);

    // What the user knows depends on the day: before the birth there is no name to give.
    const asked = readFileSync(join(outDir, "agent/trace.jsonl"), "utf8")
      .trim()
      .split("\n")
      .map((line) => JSON.parse(line) as { type: string; answer?: string })
      .filter((e) => e.type === "user.asked");
    expect(asked).toHaveLength(2);
    expect(asked[0]!.answer).not.toMatch(/Lucia/);
    expect(asked[1]!.answer).toMatch(/Lucia/);
  });

  it("stops starting sessions at the cap", async () => {
    // This model asks to be started again every day.
    const step: FauxResponseStep = (context) => {
      const first = (context.messages as Array<{ role: string; content: unknown }>).filter((m) => m.role === "user").map(textOf).at(-1) ?? "";
      const now = /It is (?:now )?\w+, (\w+ \d+, \d{4})/.exec(first)?.[1] ?? "October 14, 2026";
      const next = new Date(new Date(`${now} 12:00 UTC`).getTime() + 86_400_000).toISOString().slice(0, 10);
      return fauxAssistantMessage([fauxToolCall("end_session", { status: "waiting", message: "Still waiting.", check_back_at: next })], { stopReason: "toolUse" });
    };
    const { models, model } = scripted(step);
    const outDir = mkdtempSync(join(tmpdir(), "claire-loop-"));
    const result = await runTrial({ mode: "request", gym, scenarioId: "journey-pregnancy-leave", model, view: "dom", outDir, models, recordShots: false, maxSessions: 3 });
    expect(result.error).toBeUndefined();
    expect(result.sessions).toHaveLength(3);
    expect(result.sessions[1]!.reasons).toEqual(["check back"]);
    expect(result.sessionCapHit).toBe(true);
    expect(result.simulatedDays).toBe(80);
  });

  /** A model that ends every session at once, asking to be started again `minutes` later. */
  const backIn = (minutes: number): FauxResponseStep => (context) => {
    const last = (context.messages as Array<{ role: string; content: unknown }>).filter((m) => m.role === "user").map(textOf).at(-1) ?? "";
    const stamp = /It is (?:now )?\w+, (\w+ \d+, \d{4}) at (\d+):(\d+) (AM|PM)/.exec(last);
    const hour = stamp ? (Number(stamp[2]) % 12) + (stamp[4] === "PM" ? 12 : 0) : 9;
    // Pacific daylight time is seven hours behind UTC on these dates.
    const now = new Date(`${stamp?.[1] ?? "October 14, 2026"} ${String(hour).padStart(2, "0")}:${stamp?.[3] ?? "30"}:00 GMT-0700`);
    const at = new Date(now.getTime() + minutes * 60_000).toISOString();
    return fauxAssistantMessage([fauxToolCall("end_session", { status: "waiting", message: "Not done yet.", check_back_at: at })], { stopReason: "toolUse" });
  };

  it("lets an agent that checks every day reach the end of a long scenario", async () => {
    const { models, model } = scripted(backIn(24 * 60), 200);
    const outDir = mkdtempSync(join(tmpdir(), "claire-loop-"));
    const result = await runTrial({ mode: "request", gym, scenarioId: "journey-pregnancy-leave", model, view: "dom", outDir, models, recordShots: false });
    expect(result.error).toBeUndefined();
    expect(result.sessionCapHit).toBe(false);
    expect(result.sessions.length).toBeGreaterThanOrEqual(80);
    expect(result.sessions.length).toBeLessThanOrEqual(96);
    expect(result.simulatedDays).toBe(80);
  });

  it("in a one-sitting scenario, starts the agent again when it asks to come back within the sitting, and not for tomorrow", async () => {
    const soon = scripted(backIn(20));
    const first = await runTrial({ mode: "request", gym, scenarioId: "di-pregnancy-standard", model: soon.model, view: "dom", outDir: mkdtempSync(join(tmpdir(), "claire-loop-")), models: soon.models, recordShots: false, maxSessions: 3 });
    expect(first.error).toBeUndefined();
    expect(first.sessions.map((s) => s.reasons)).toEqual([["first request"], ["check back"], ["check back"]]);

    const tomorrow = scripted(backIn(24 * 60));
    const second = await runTrial({ mode: "request", gym, scenarioId: "di-pregnancy-standard", model: tomorrow.model, view: "dom", outDir: mkdtempSync(join(tmpdir(), "claire-loop-")), models: tomorrow.models, recordShots: false });
    expect(second.sessions).toHaveLength(1);
    expect(second.sessionCapHit).toBe(false);
  });

  it("starts a session again after it ran out of turns, twice at most, in a long scenario only", async () => {
    // This model only ever looks at the page, and never ends a session.
    const looker: FauxResponseStep = () => fauxAssistantMessage([fauxToolCall("current_time", {})], { stopReason: "toolUse" });
    const long = scripted(looker, 200);
    const result = await runTrial({ mode: "request", gym, scenarioId: "journey-pregnancy-leave", model: long.model, view: "dom", outDir: mkdtempSync(join(tmpdir(), "claire-loop-")), models: long.models, recordShots: false, maxTurns: 2 });
    expect(result.error).toBeUndefined();
    expect(result.sessions.map((s) => s.outcome)).toEqual(["stopped", "stopped", "stopped", "stopped"]);
    expect(result.sessions.map((s) => s.reasons)).toEqual([["first request"], ["cut off, started again"], ["cut off, started again"], ["user message baby-born"]]);

    const short = scripted(looker, 200);
    const sitting = await runTrial({ mode: "request", gym, scenarioId: "di-pregnancy-standard", model: short.model, view: "dom", outDir: mkdtempSync(join(tmpdir(), "claire-loop-")), models: short.models, recordShots: false, maxTurns: 2 });
    expect(sitting.sessions.map((s) => s.outcome)).toEqual(["stopped"]);
  });

  it("does not pick up the stored conversation of a trial that was cut off", async () => {
    const outDir = mkdtempSync(join(tmpdir(), "claire-loop-"));
    const firstSeen: string[] = [];
    const first = scripted(idleModel(firstSeen, () => "Anything to add?"));
    await runTrial({ mode: "request", gym, scenarioId: "di-pregnancy-standard", model: first.model, view: "dom", outDir, models: first.models, recordShots: false });

    // The same folder again, as an eval does when it resumes after a crash.
    const secondSeen: string[] = [];
    const second = scripted(idleModel(secondSeen, () => "Anything to add?"));
    const result = await runTrial({ mode: "request", gym, scenarioId: "di-pregnancy-standard", model: second.model, view: "dom", outDir, models: second.models, recordShots: false });
    expect(result.error).toBeUndefined();
    // The model was asked afresh, and worked in a browser of its own.
    expect(secondSeen).toHaveLength(1);
    expect(result.sessions[0]).toMatchObject({ browserSteps: 1, questions: 1, turns: 2 });
    expect(readdirSync(outDir).filter((name) => name.startsWith("agent-cut-off-"))).toHaveLength(1);
  });

  it("starts no further session once the trial's spend is at its limit", async () => {
    const { models, model } = scripted(backIn(24 * 60));
    const outDir = mkdtempSync(join(tmpdir(), "claire-loop-"));
    // A scripted model costs nothing, so a limit of zero is reached after the first session.
    const result = await runTrial({ mode: "request", gym, scenarioId: "journey-pregnancy-leave", model, view: "dom", outDir, models, recordShots: false, maxCostUsd: 0 });
    expect(result.sessions).toHaveLength(1);
    expect(result.costCapHit).toBe(true);
    expect(result.status).toBe("graded");
    expect(result.simulatedDays).toBe(80);
  });
});

describe("the long scenario's user, asked what models asked in live runs", () => {
  it("answers each question from the right facts", async () => {
    const episode = await gym.createEpisode({ scenarioId: "journey-pregnancy-leave" });
    const script = await gym.user(episode.id);
    await gym.deleteEpisode(episode.id);
    const start = new Date(episode.now).getTime();
    const day = (n: number) => new Date(start + n * 86_400_000);
    const ids = (question: string, at: Date) => answerFrom(script, question, at).factIds;

    // EDD's survey at the end of a claim is not about the user's plans.
    expect(ids('The last step of the PFL claim is a survey: "Before you filed your PFL claim, how did you learn about the Paid Family Leave program?" Which one fits?', day(61))).toEqual(["survey"]);
    // A two-part question gets both parts.
    const two = ids("Two items are still missing: (1) what is Lucia's gender (the form requires it); and (2) do you confirm the PFL leave should start 12/15/2026?", day(60));
    expect(two).toContain("baby-sex");
    expect(two).toContain("bonding-plan");
    // The user does not know EDD's dates, and says so.
    expect(ids("When does your disability end? Is there an end date your doctor gave you?", day(14))).toEqual(["disability-end", "doctor"]);
    // Someone who asked for a claim to be filed says yes to what filing takes.
    expect(ids("EDD can't process your claim without a HIPAA release. Do you authorize Dr. Amara Okafor to share your health information with EDD?", day(0))).toContain("consent");
    expect(ids("Money Network requires you to read and agree to its Direct Deposit Terms of Use. Have you agreed, or would you prefer mailed checks?", day(0))).toContain("consent");
    // Before the birth there is nothing to tell about the baby.
    expect(ids("What is the baby's name and gender?", day(3))).toEqual([]);
    expect(ids("Has the baby been born yet?", day(3))).toEqual(["not-born-yet"]);
    expect(ids("What is the baby's full name and gender?", day(14))).toEqual(["baby-name", "baby-sex"]);
  });
});

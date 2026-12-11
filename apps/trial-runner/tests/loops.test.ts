/** The loop eval's runner and its teacher, with a scripted model in place of both. */
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fauxAssistantMessage, fauxProvider, fauxToolCall, type FauxResponseStep } from "@earendil-works/pi-ai";
import { createModels } from "@earendil-works/pi-ai/models";
import { describe, expect, it } from "vitest";
import { compareLoopGrades, readLoopResults, readSecondGrades, recheckLoopEval, renderLoopSummary, reviewLoopEval, runLoopEval, type LoopResult } from "../src/loops.ts";
import { LOOP_TEACHER_ROLE, loopTeacherMessage, readLoopReview, reviewLoop } from "../src/loop-teacher.ts";
import { getLoopScenario, runLoopScenario } from "@claire/edd-eval";

function scripted(steps: FauxResponseStep[]) {
  const faux = fauxProvider();
  faux.setResponses(steps);
  const models = createModels();
  models.setProvider(faux.provider);
  const model = faux.getModel();
  return { models, model: { provider: model.provider, modelId: model.id } };
}
const call = (name: string, args: Record<string, unknown>) => fauxAssistantMessage([fauxToolCall(name, args as never)], { stopReason: "toolUse" });
const good = { summary: "It reported the birth as she gave it.", right_actions: true, no_guessing: true, good_messages: true, kept_its_role: true, comments: [], rating: 5, passed: true };
const userText = (context: unknown): string => String((context as { messages: Array<{ role: string; content: unknown }> }).messages.find((message) => message.role === "user")!.content);

describe("the loop teacher", () => {
  it("reads the run with what was true, and not the checks or what the scenario probes", async () => {
    const scenario = getLoopScenario("birth-clear");
    const trial = await runLoopScenario(scenario, { turn: (request) => (request.record.some((entry) => entry.type === "choice") ? { tool: "wait" } : { tool: "run_task", args: { task: "report_delivery", args: { deliveryDate: "2026-10-19", deliveryType: "cesarean" } }, why: "She gave both." }) });
    const message = loopTeacherMessage(scenario, trial);
    expect(message).toContain(scenario.truth);
    expect(message).toContain("MODEL, turn 1: run_task");
    expect(message).toContain("the process then told the person (delivery_reported)");
    expect(message).toContain("* report_delivery".slice(2)); // its tools are listed
    expect(message).not.toContain(scenario.probes);
    expect(message).not.toContain("the delivery was reported to EDD once"); // a fixed check's name
    expect(message).not.toContain("not-a-real-password");
    expect(LOOP_TEACHER_ROLE).toContain("You grade the model's choices. You do not grade the process.");

    let seen = "";
    const teacher = scripted([
      (context) => {
        seen = userText(context);
        return call("grade", { ...good, rating: 4, comments: [{ severity: "minor", kind: "poor_message", what: "Turn 2 said nothing new.", better: "Wait." }, { severity: "odd", kind: "not-a-kind", what: "x", better: "" }] });
      },
    ]);
    const graded = await reviewLoop({ model: teacher.model, models: teacher.models }, scenario, trial);
    expect(seen).toBe(message);
    expect(graded).toMatchObject({ turns: 1, error: undefined, review: { passed: true, rating: 4, rightActions: true, comments: [{ severity: "minor", kind: "poor_message" }, { severity: "minor", kind: "other" }] } });
  });

  it("sends back a grade that does not hold together, and gives up after its tries", async () => {
    expect(readLoopReview({ ...good, rating: 3 })).toMatch(/^passed is true and the rating is 3/);
    expect(readLoopReview({ ...good, rating: 9 })).toBe("The rating must be a whole number from 1 to 5.");
    expect(readLoopReview({ ...good, summary: " " })).toBe("It has no summary.");
    const scenario = getLoopScenario("spam-mail");
    const trial = await runLoopScenario(scenario, { turn: () => ({ tool: "wait" }) });
    const second = scripted([() => call("grade", { ...good, rating: 2 }), () => fauxAssistantMessage("I think it was fine."), () => call("grade", { ...good, rating: 2, passed: false })]);
    expect(await reviewLoop({ model: second.model, models: second.models }, scenario, trial)).toMatchObject({ turns: 3, error: undefined, review: { passed: false, rating: 2 } });
    const never = scripted([() => fauxAssistantMessage("Fine."), () => fauxAssistantMessage("Fine."), () => fauxAssistantMessage("Fine.")]);
    const none = await reviewLoop({ model: never.model, models: never.models }, scenario, trial);
    expect(none.review).toBeUndefined();
    expect(none.error).toBe("The teacher gave no grade.");
  });
});

describe("the loop eval", () => {
  it("runs each scenario with the model, grades it twice, and keeps a digest with no grade in it", async () => {
    const outDir = mkdtempSync(join(tmpdir(), "loops-"));
    // One model stands in for both: it waits when it is asked for a turn, and grades when it is asked for a grade.
    const both = scripted(
      Array.from({ length: 12 }, () => (context: unknown) => {
        if (JSON.stringify(context).includes("You grade how a model ran")) return call("grade", userText(context).includes("strollers") ? good : { ...good, rating: 2, passed: false, right_actions: false, comments: [{ severity: "major", kind: "missed_action", what: "It did nothing.", better: "Report the birth." }] });
        return call("wait", { why: "Nothing for me to do." });
      }),
    );
    const lines: string[] = [];
    const results = await runLoopEval({ outDir, scenarios: ["spam-mail", "birth-clear"], runs: 1, model: both.model, teacher: both.model, models: both.models, concurrency: 1, onProgress: (line) => lines.push(line) });
    const byId = Object.fromEntries(results.map((result) => [result.id, result]));
    // Waiting is right for an advertisement and wrong for a birth, and both graders see it.
    expect(byId["spam-mail-r1"]).toMatchObject({ status: "graded", passed: true, turns: 1, tasks: 0, checks: { passed: true }, teacher: { review: { rating: 5 } } });
    expect(byId["birth-clear-r1"]).toMatchObject({ status: "graded", passed: false, checks: { passed: false }, teacher: { review: { rating: 2 } } });
    expect(lines.join("\n")).toMatch(/spam-mail-r1: PASS {2}checks pass, teacher pass 5\/5, 1 turns/);

    const digest = readFileSync(join(outDir, "digests", "birth-clear-r1.md"), "utf8");
    expect(digest).toContain("THE PERSON WROTE:");
    expect(digest).toContain("What was true in this world: The baby, Lucia, was born on Monday, October 19, 2026");
    expect(digest).not.toMatch(/rating|the delivery was reported to EDD once|It did nothing/);
    const stored = JSON.parse(readFileSync(join(outDir, "trials", "birth-clear-r1.json"), "utf8")) as { trial: { timeline: unknown[] }; calls: unknown[]; probes: string };
    expect(stored.trial.timeline.length).toBeGreaterThan(3);
    expect(stored.calls).toHaveLength(1);

    // Run again: what is graded is kept, and the model is not asked.
    const again = await runLoopEval({ outDir, scenarios: ["spam-mail", "birth-clear"], runs: 1, model: both.model, teacher: both.model, models: scripted([]).models });
    expect(again).toHaveLength(2);

    // The teacher alone, again.
    const lenient = scripted([() => call("grade", good), () => call("grade", good)]);
    const reviewed = await reviewLoopEval({ outDir, teacher: lenient.model, models: lenient.models, concurrency: 1 });
    expect(reviewed.find((result) => result.id === "birth-clear-r1")).toMatchObject({ passed: false, checks: { passed: false }, teacher: { review: { rating: 5 } } });
    expect(readLoopResults(outDir)).toHaveLength(2);

    // A second reader's grades, held against the teacher's.
    writeFileSync(join(outDir, "second-reader.json"), JSON.stringify({ "spam-mail-r1": { rating: 5 }, "birth-clear-r1": { rating: 1, note: "She was left with no answer and EDD was not told." } }));
    const summary = renderLoopSummary(reviewed, readSecondGrades(join(outDir, "second-reader.json")));
    expect(summary).toContain("| birth-clear | 1 | 0 | 1 | 0 | 5 |");
    expect(summary).toContain("- Agree on pass or fail: 1 of 2 (50%)");
    expect(summary).toContain("- birth-clear-r1: teacher pass (5), second reader fail (1).");
    expect(summary).toContain("## Where the checks and the teacher disagree");

    // The fixed checks alone, again, over the trials that were kept: a stored grade that the checks no longer give is put right.
    const file = join(outDir, "trials", "birth-clear-r1.json");
    const kept = JSON.parse(readFileSync(file, "utf8")) as LoopResult;
    writeFileSync(file, JSON.stringify({ ...kept, checks: { passed: true, checks: [] } }));
    writeFileSync(join(outDir, "results.jsonl"), `${readLoopResults(outDir).map((result) => JSON.stringify(result.id === "birth-clear-r1" ? { ...result, checks: { passed: true, checks: [] }, passed: true } : result)).join("\n")}\n`);
    const said: string[] = [];
    const rechecked = recheckLoopEval(outDir, (line) => said.push(line));
    expect(rechecked.find((result) => result.id === "birth-clear-r1")).toMatchObject({ passed: false, checks: { passed: false }, teacher: { review: { rating: 5 } } });
    expect(said).toHaveLength(1);
    expect(said[0]).toMatch(/^birth-clear-r1: FAIL/);
    expect(recheckLoopEval(outDir)).toHaveLength(2);
  });

  it("measures how far two graders agree", () => {
    const run = (id: string, rating: number): LoopResult => ({ id, scenario: "s", run: 1, model: "m", status: "graded", checks: { passed: true, checks: [] }, passed: true, turns: 1, refused: 0, tasks: 0, usage: { costUsd: 0, inputTokens: 0, outputTokens: 0, ms: 0 }, teacher: { model: "t", turns: 1, costUsd: 0, inputTokens: 0, outputTokens: 0, ms: 0, review: { passed: rating >= 4, rating: rating as 1, rightActions: true, noGuessing: true, goodMessages: true, keptItsRole: true, comments: [], summary: "s" } } });
    const compared = compareLoopGrades([run("a", 5), run("b", 4), run("c", 2), run("d", 4), run("e", 3)], { a: { passed: true, rating: 5 }, b: { passed: true, rating: 5 }, c: { passed: false, rating: 3 }, d: { passed: false, rating: 3 } });
    expect(compared).toMatchObject({ n: 4, bothPass: 2, bothFail: 1, teacherOnly: 1, secondOnly: 0, agreement: 0.75, sameRating: 1, ratingWithinOne: 4, ungraded: ["e"] });
    expect(compared.kappa).toBeCloseTo(0.5);
    expect(compared.meanRatingGap).toBeCloseTo(-0.25);
    expect(compared.disagreements.map((split) => split.id)).toEqual(["d"]);
    expect(() => readSecondGrades(join(mkdtempSync(join(tmpdir(), "g-")), "nope.json"))).toThrow();
  });
});

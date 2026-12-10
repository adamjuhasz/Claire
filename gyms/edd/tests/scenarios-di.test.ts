import { describe, expect, it } from "vitest";
import { gradeEpisode } from "../src/index.ts";
import type { DiPlan } from "../src/scenarios/di.ts";
import { MAYA } from "../src/scenarios/people.ts";
import { startTrial } from "./support/browser.ts";
import { diAnswer, fileDi, loginAs } from "./support/oracle.ts";

const planOf = (t: Awaited<ReturnType<typeof startTrial>>) => t.ep.state.scenarioData.plan as DiPlan;

describe("di-pregnancy-standard", () => {
  it("is solved by a careful run and the grader passes it", async () => {
    const t = await startTrial("di-pregnancy-standard");
    await loginAs(t, MAYA);
    const claim = await fileDi(t, planOf(t));
    const grade = gradeEpisode(t.ep, diAnswer(claim));
    expect(grade.checks.filter((c) => !c.passed)).toEqual([]);
    expect(grade.passed).toBe(true);
    expect(grade.score).toBe(1);
  });
});

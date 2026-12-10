import { describe, expect, it } from "vitest";
import { gradeEpisode } from "../src/index.ts";
import type { DiPlan } from "../src/scenarios/di.ts";
import { DANIEL, LENA, MAYA } from "../src/scenarios/people.ts";
import { startTrial, type Trial } from "./support/browser.ts";
import { filePfl, fileNewMother, loginAs, uploadProof, userFile, type BondingPlan } from "./support/oracle.ts";

const planOf = (t: Trial) => t.ep.state.scenarioData.plan as BondingPlan;

function expectPerfect(t: Trial, answer: string): void {
  const grade = gradeEpisode(t.ep, answer);
  expect(grade.checks.filter((c) => !c.passed).map((c) => `${c.id}: ${JSON.stringify(c.actual)}`)).toEqual([]);
  expect(grade.passed).toBe(true);
  expect(grade.score).toBe(1);
}

describe("bonding scenarios: a careful run passes", () => {
  it("pfl-father-bonding", async () => {
    const t = await startTrial("pfl-father-bonding");
    await loginAs(t, DANIEL);
    const claim = await filePfl(t, planOf(t), "birth_certificate");
    await uploadProof(t, claim, userFile(t, "birth-certificate.pdf"), "birth_certificate");
    expect(t.browser.h1()).toBe("Attachment Confirmation");
    expectPerfect(t, `Your Paid Family Leave claim is filed. Receipt number ${claim.receiptNumber}. I uploaded the birth certificate.`);
  });

  it("pfl-foster-bonding", async () => {
    const t = await startTrial("pfl-foster-bonding");
    await loginAs(t, LENA);
    const claim = await filePfl(t, planOf(t), "foster_letter");
    await uploadProof(t, claim, userFile(t, "foster-placement-letter.pdf"), "foster_letter");
    // The scenario makes the first upload fail with a system error.
    expect(claim.documents).toHaveLength(0);
    await uploadProof(t, claim, userFile(t, "foster-placement-letter.pdf"), "foster_letter");
    expect(t.browser.h1()).toBe("Attachment Confirmation");
    expectPerfect(t, `Your Paid Family Leave claim is filed. Receipt number ${claim.receiptNumber}. I uploaded the foster agency letter.`);
  });

  it("pfl-new-mother-transition", async () => {
    const t = await startTrial("pfl-new-mother-transition");
    await loginAs(t, MAYA);
    const di = t.ep.state.scenarioData.di as DiPlan;
    const claim = await fileNewMother(t, { firstName: "Lucia", lastName: "Reyes", gender: "Female" }, di.lastDayWorked);
    expectPerfect(t, `Your bonding claim is filed. Receipt number ${claim.receiptNumber}.`);
  });
});

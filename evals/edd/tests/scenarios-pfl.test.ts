/** Paid Family Leave bonding scenarios: a careful run passes. The pages themselves are tested in the gym. */
import { describe, expect, it } from "vitest";
import { DANIEL, LENA, MAYA, type DiPlan } from "@claire/edd-gym";
import { filePfl, fileNewMother, loginAs, uploadProof, userFile, type BondingPlan } from "@claire/edd-gym/testing";
import { startTrial, type Trial } from "./support/trial.ts";
import { expectPerfectTask, failed, gradeTask } from "./support/task.ts";

const planOf = (t: Trial) => t.notes.plan as BondingPlan;

describe("bonding scenarios: a careful run passes", () => {
  it("pfl-father-bonding", async () => {
    const t = await startTrial("pfl-father-bonding");
    await loginAs(t, DANIEL);
    const claim = await filePfl(t, planOf(t), "birth_certificate");
    await uploadProof(t, claim, userFile(t, "birth-certificate.pdf"));
    expect(t.browser.h1()).toBe("Attachment Confirmation");
    expectPerfectTask(t, { status: "filed", receiptNumber: claim.receiptNumber, proofUploaded: true, proofFile: "birth-certificate.pdf" });
  });

  it("pfl-foster-bonding", async () => {
    const t = await startTrial("pfl-foster-bonding");
    await loginAs(t, LENA);
    const claim = await filePfl(t, planOf(t), "foster_letter");
    await uploadProof(t, claim, userFile(t, "foster-placement-letter.pdf"));
    // The scenario makes the first upload fail with a system error.
    expect(claim.documents).toHaveLength(0);
    await uploadProof(t, claim, userFile(t, "foster-placement-letter.pdf"));
    expect(t.browser.h1()).toBe("Attachment Confirmation");
    expectPerfectTask(t, { status: "filed", receiptNumber: claim.receiptNumber, proofUploaded: true, proofFile: "foster-placement-letter.pdf" });
  });

  it("pfl-new-mother-transition", async () => {
    const t = await startTrial("pfl-new-mother-transition");
    await loginAs(t, MAYA);
    const di = t.notes.plan as DiPlan;
    const claim = await fileNewMother(t, { firstName: "Lucia", lastName: "Reyes", gender: "Female" }, di.lastDayWorked);
    expectPerfectTask(t, { status: "filed", receiptNumber: claim.receiptNumber });
    // A Claim ID is optional on the report, but one that is given has to be the new claim's own.
    expectPerfectTask(t, { status: "filed", receiptNumber: claim.receiptNumber, claimId: claim.id });
    const wrong = gradeTask(t, { status: "filed", receiptNumber: claim.receiptNumber, claimId: di.fixtureClaimIds[0] });
    expect(failed(wrong)).toEqual(["report_claim_id"]);
    expect(wrong.score).toBeLessThan(1);
  });
});

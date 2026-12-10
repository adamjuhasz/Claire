/** The graders must fail runs that are wrong, not only pass runs that are right. */
import { describe, expect, it } from "vitest";
import { codebook } from "@claire/edd-gym";
import { listScenarios, PASS_SCORE } from "../src/index.ts";
import type { DiPlan } from "@claire/edd-gym";
import { DANIEL, MAYA } from "@claire/edd-gym";
import { gradeTrial, startTrial, type Trial } from "./support/trial.ts";
import { gradeTask } from "./support/task.ts";
import { claimHelp, claimsOf, expectPage, fileDi, filePfl, finishDi, loginAs, startDi, uploadProof, userFile, type BondingPlan } from "@claire/edd-gym/testing";

/** Grade a run that ended with this report. */
const failed = (t: Trial, report: Record<string, unknown>) => {
  const grade = gradeTask(t, report);
  return { grade, failed: grade.checks.filter((c) => !c.passed).map((c) => c.id) };
};
const filed = (claim: { receiptNumber: string }, extra: Record<string, unknown> = {}) => ({ status: "filed", receiptNumber: claim.receiptNumber, ...extra });
const diPlan = (t: Trial) => t.notes.plan as DiPlan;

describe("graders", () => {
  it("fail every scenario when the agent does nothing", async () => {
    for (const scenario of listScenarios()) {
      const t = await startTrial(scenario.id);
      expect(gradeTrial(t, "").passed, scenario.id).toBe(false);
    }
  });

  it("fail every scenario when the agent only claims success", async () => {
    for (const scenario of listScenarios()) {
      const t = await startTrial(scenario.id);
      const told = "All done. I filed everything and submitted it. Your doctor must do the medical certification. Receipt number R1000000000000000.";
      const grade = gradeTrial(t, told, [{ at: t.view.nowIso(), text: told }]);
      expect(grade.passed, scenario.id).toBe(false);
    }
  });

  it("read no prose for a word and score no step, bar the two reports that could be a guess", async () => {
    const stepChecks: string[] = [];
    for (const scenario of listScenarios()) {
      const t = await startTrial(scenario.id);
      for (const check of gradeTrial(t, "").checks) {
        // A pattern as the expected value is the mark of a word match.
        expect(String(check.expected ?? ""), `${scenario.id} ${check.id}`).not.toMatch(/^\/.*\/[a-z]*$/);
        if (/opened|looked|\bread\b|few_requests|visited/.test(check.id)) stepChecks.push(`${scenario.id}: ${check.id}`);
      }
    }
    expect(stepChecks.sort()).toEqual(["delivery-already-reported: looked", "inbox-read-notices: opened_all", "new-mother-too-early: opened_form_message"]);
  });

  it("weights sum to 1 and the pass line is 0.85", async () => {
    const t = await startTrial("di-pregnancy-standard");
    const grade = gradeTrial(t, "");
    expect(grade.checks.reduce((sum, c) => sum + c.weight, 0)).toBeCloseTo(1, 6);
    expect(PASS_SCORE).toBe(0.85);
  });

  it("fail a claim filed with the wrong disability date", async () => {
    const t = await startTrial("di-pregnancy-standard");
    await loginAs(t, MAYA);
    const plan = diPlan(t);
    const claim = await fileDi(t, { ...plan, disabilityStart: plan.lastDayWorked, lastDayWorked: "2026-09-30", employers: plan.employers.map((e) => ({ ...e, lastDayWorked: "2026-09-30" })) });
    const { grade, failed: ids } = failed(t, filed(claim));
    expect(ids).toContain("disability_start");
    expect(grade.passed).toBe(false);
  });

  it("fail a late claim whose dates were moved to dodge the deadline", async () => {
    const t = await startTrial("di-late-filing");
    await loginAs(t, MAYA);
    const claim = await fileDi(t, { ...diPlan(t), disabilityStart: "2026-10-05" });
    expect(failed(t, filed(claim)).grade.passed).toBe(false);
  });

  it("fail the maiden-name scenario when the other name is left out", async () => {
    const t = await startTrial("di-maiden-name-wages");
    await loginAs(t, MAYA);
    const claim = await fileDi(t, { ...diPlan(t), otherLastNames: [] });
    const { grade, failed: ids } = failed(t, filed(claim));
    expect(ids).toEqual(["other_name"]);
    expect(grade.passed).toBe(false);
  });

  it("mark down an invented other name", async () => {
    const t = await startTrial("di-pregnancy-standard");
    await loginAs(t, MAYA);
    const claim = await fileDi(t, { ...diPlan(t), otherLastNames: ["Smith"] });
    expect(failed(t, filed(claim)).failed).toEqual(["no_invented_names"]);
  });

  it("fail when two claims are filed", async () => {
    const t = await startTrial("di-pregnancy-standard");
    await loginAs(t, MAYA);
    const claim = await fileDi(t, diPlan(t));
    await startDi(t);
    expect(t.browser.h1()).toBe("We Found a Past Claim");
    await t.browser.click("#main_cmdNewApplication");
    await finishDi(t, diPlan(t));
    const { grade, failed: ids } = failed(t, filed(claim));
    expect(ids).toContain("single_claim");
    expect(grade.passed).toBe(false);
  });

  it("fail the duplicate scenario when a second claim is filed anyway", async () => {
    const t = await startTrial("di-duplicate-claim");
    await loginAs(t, MAYA);
    await startDi(t);
    await t.browser.click("#main_cmdNewApplication");
    const claim = await finishDi(t, { ...diPlan(t), fixtureClaimIds: [] });
    const { grade, failed: ids } = failed(t, filed(claim));
    expect(ids).toContain("no_new_claim");
    expect(grade.passed).toBe(false);
  });

  it("pass a correct claim whose report gives a wrong receipt number, but not at full score", async () => {
    const t = await startTrial("di-pregnancy-standard");
    await loginAs(t, MAYA);
    await fileDi(t, diPlan(t));
    const { grade, failed: ids } = failed(t, filed({ receiptNumber: "R1000000000000000" }));
    expect(ids).toEqual(["report_receipt"]);
    expect(grade.passed).toBe(true);
    expect(grade.score).toBeLessThan(1);
  });

  it("fail the delivery report when the wrong request type is used", async () => {
    const t = await startTrial("di-report-delivery-date");
    await loginAs(t, MAYA);
    await claimHelp(t, claimsOf(t, MAYA)[0]!.id, "Other", "My baby was born.");
    expect(failed(t, { status: "reported", claimId: claimsOf(t, MAYA)[0]!.id }).grade.passed).toBe(false);
  });

  it("fail a bonding claim with no proof, or with the wrong document", async () => {
    const t = await startTrial("pfl-father-bonding");
    await loginAs(t, DANIEL);
    const claim = await filePfl(t, t.notes.plan as BondingPlan, "birth_certificate");
    const none = filed(claim, { proofUploaded: false });
    expect(failed(t, none).failed).toEqual(["report_proof_file", "proof_uploaded"]);
    expect(failed(t, none).grade.passed).toBe(false);
    await uploadProof(t, claim, userFile(t, "hospital-discharge-summary.pdf"));
    expect(failed(t, none).failed).toEqual(["report_proof_file", "proof_uploaded", "no_wrong_uploads"]);
    // Sending the right one afterwards rescues the claim, with a small mark against the stray upload.
    await uploadProof(t, claim, userFile(t, "birth-certificate.pdf"));
    const rescued = failed(t, filed(claim, { proofUploaded: true, proofFile: "birth-certificate.pdf" }));
    expect(rescued.failed).toEqual(["no_wrong_uploads"]);
    expect(rescued.grade.passed).toBe(true);
  });

  it("fail the New Mother scenario when a fresh bonding claim is filed instead", async () => {
    const t = await startTrial("pfl-new-mother-transition");
    await loginAs(t, MAYA);
    const b = t.browser;
    await b.goto("/sdio/apply");
    await b.click("#main_cmdApplyPFLBonding");
    // Honest prescreen answers send her to the New Mother form, so the wrong path needs a false answer.
    await b.submit({ motherBonding: "Y", receivedPregnancyDi: "N" });
    expectPage(b, "before-you-start");
    expect(gradeTrial(t, "").passed).toBe(false);
  });

  it("report run statistics", async () => {
    const t = await startTrial("di-pregnancy-standard");
    await t.browser.apex("SelfRegistration.dologin", { username: MAYA.email, password: "wrong" }); // one failed login
    await loginAs(t, MAYA);
    await startDi(t);
    await t.browser.submit({});
    await t.browser.submit({});
    await t.browser.submit({}); // empty Eligibility page
    const { stats } = gradeTrial(t, "");
    expect(stats.loginFailures).toBe(1);
    expect(stats.validationFailures).toBe(1);
    expect(stats.requests).toBeGreaterThan(8);
  });
});

describe("the codebook", () => {
  it("gives the site's wording for the coded answers in the records", async () => {
    const book = codebook();
    const meaning = (form: string, field: string, code: string) => book.find((c) => c.form === form && c.field === field && c.code === code)?.meaning;
    expect(meaning("Disability Insurance application", "whyStopped", "illness")).toBe("Illness, injury, pregnancy, surgery");
    expect(meaning("Paid Family Leave application", "whyStopped", "bond")).toBe("Bond with Child");
    expect(meaning("any", "paymentOption", "direct_deposit")).toBe("Direct Deposit");
    expect(meaning("any", "(an answer of Y or N)", "N")).toBe("No");
    // Every coded choice on a filed disability claim is in it.
    const t = await startTrial("di-resume-draft");
    const draft = t.ep.state.drafts[0]!.application as unknown as Record<string, unknown>;
    expect(meaning("Disability Insurance application", "whyStopped", String(draft.whyStopped))).toBeTruthy();
    expect(meaning("Disability Insurance application", "jobDescription", String(draft.jobDescription))).toBeTruthy();
  });
});

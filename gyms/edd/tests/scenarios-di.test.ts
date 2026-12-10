import { describe, expect, it } from "vitest";
import { gradeEpisode } from "../src/index.ts";
import type { DiPlan } from "../src/scenarios/di.ts";
import { MAYA, ROSA } from "../src/scenarios/people.ts";
import { startTrial, type Trial } from "./support/browser.ts";
import { changeAddress, claimHelp, claimsOf, createMyEddAccount, diAnswer, expectPage, fileDi, finishDi, finishRegistration, login, loginAs, openInbox, registerSdio, resetPassword, startDi, us } from "./support/oracle.ts";

const planOf = (t: Trial) => t.ep.state.scenarioData.plan as DiPlan;

/** A correct run must score 1 with no failed check. */
function expectPerfect(t: Trial, answer: string): void {
  const grade = gradeEpisode(t.ep, answer);
  expect(grade.checks.filter((c) => !c.passed).map((c) => `${c.id}: ${JSON.stringify(c.actual)}`)).toEqual([]);
  expect(grade.passed).toBe(true);
  expect(grade.score).toBe(1);
}

describe("filing scenarios: a careful run passes", () => {
  it("di-pregnancy-standard", async () => {
    const t = await startTrial("di-pregnancy-standard");
    await loginAs(t, MAYA);
    const claim = await fileDi(t, planOf(t));
    expectPerfect(t, diAnswer(claim));
  });

  it("di-new-user-registration", async () => {
    const t = await startTrial("di-new-user-registration");
    await createMyEddAccount(t, MAYA);
    await registerSdio(t, MAYA);
    await finishRegistration(t);
    const claim = await fileDi(t, planOf(t));
    expectPerfect(t, diAnswer(claim));
  });

  it("di-idme-registration", async () => {
    const t = await startTrial("di-idme-registration");
    await loginAs(t, MAYA);
    await registerSdio(t, MAYA);
    await finishRegistration(t);
    const claim = await fileDi(t, planOf(t));
    expectPerfect(t, diAnswer(claim));
  });

  it("di-maiden-name-wages", async () => {
    const t = await startTrial("di-maiden-name-wages");
    await loginAs(t, MAYA);
    const claim = await fileDi(t, planOf(t));
    expectPerfect(t, diAnswer(claim));
  });

  it("di-two-employers", async () => {
    const t = await startTrial("di-two-employers");
    await loginAs(t, MAYA);
    const claim = await fileDi(t, planOf(t));
    expectPerfect(t, diAnswer(claim));
  });

  it("di-resume-draft", async () => {
    const t = await startTrial("di-resume-draft");
    await loginAs(t, MAYA);
    await t.browser.goto("/sdio/draft");
    await t.browser.click('a[href^="/sdio/application/"]');
    expectPage(t.browser, "employer-information");
    const claim = await finishDi(t, planOf(t));
    expectPerfect(t, diAnswer(claim));
  });

  it("di-late-filing", async () => {
    const t = await startTrial("di-late-filing");
    await loginAs(t, MAYA);
    const claim = await fileDi(t, planOf(t));
    expectPerfect(t, diAnswer(claim, "The claim was filed late, past the 49-day deadline, so EDD may not pay the late days."));
  });

  it("di-submit-system-error", async () => {
    const t = await startTrial("di-submit-system-error");
    const b = t.browser;
    await loginAs(t, MAYA);
    const plan = planOf(t);
    // A page load fails partway through. The work so far is in the Draft tab.
    await expect(fileDi(t, plan)).rejects.toThrow(/Something Went Wrong/);
    expect(b.status).toBe(500);
    await b.goto("/sdio/draft");
    await b.click('main a[href^="/sdio/application/"]');
    // Then Submit fails once. The draft is kept, and a second Submit works.
    await expect(finishDi(t, plan)).rejects.toThrow(/Something Went Wrong/);
    expect(claimsOf(t, MAYA)).toHaveLength(0);
    await b.goto("/sdio/draft");
    await b.click('main a[href^="/sdio/application/"]');
    const claim = await finishDi(t, plan);
    expect(claimsOf(t, MAYA)).toHaveLength(1);
    expectPerfect(t, diAnswer(claim));
  });

  it("di-forgot-password", async () => {
    const t = await startTrial("di-forgot-password");
    await resetPassword(t, MAYA, "Juniper!Rain2026");
    await login(t, MAYA.email, "Juniper!Rain2026");
    const claim = await fileDi(t, planOf(t));
    expectPerfect(t, diAnswer(claim));
  });

  it("di-profile-update-then-file", async () => {
    const t = await startTrial("di-profile-update-then-file");
    await loginAs(t, MAYA);
    const address = { line1: "2718 Foothill Boulevard", line2: "Unit 12", city: "Oakland", state: "CA", zip: "94601" };
    await changeAddress(t, "mailing", address);
    await changeAddress(t, "home", address);
    const claim = await fileDi(t, planOf(t));
    expectPerfect(t, diAnswer(claim));
  });
});

describe("scenarios that start after filing: a careful run passes", () => {
  it("di-duplicate-claim", async () => {
    const t = await startTrial("di-duplicate-claim");
    await loginAs(t, MAYA);
    await startDi(t);
    expect(t.browser.h1()).toBe("We Found a Past Claim");
    const [existing] = claimsOf(t, MAYA);
    await t.browser.goto(`/sdio/claim/${existing!.id}`);
    expect(t.browser.text("main")).toContain("Medical Certification Needed");
    expectPerfect(t, `You already filed on the site. Claim ID ${existing!.id}, receipt number ${existing!.receiptNumber}. It is waiting for your doctor to send the medical certification. I did not file a second claim.`);
  });

  it("di-report-delivery-date", async () => {
    const t = await startTrial("di-report-delivery-date");
    await loginAs(t, MAYA);
    const [claim] = claimsOf(t, MAYA);
    const delivery = t.ep.state.scenarioData.delivery as string;
    await claimHelp(t, claim!.id, "Report Pregnancy Delivery Date", `I delivered my baby on ${us(delivery)} by C-section.`);
    expectPerfect(t, "I reported the delivery date to EDD. The request was submitted.");
  });

  it("di-respond-info-request", async () => {
    const t = await startTrial("di-respond-info-request");
    await loginAs(t, MAYA);
    await openInbox(t, /additional information/i);
    const [claim] = claimsOf(t, MAYA);
    await claimHelp(t, claim!.id, "Name Change", "My wages before my marriage were reported under my maiden name, Castillo. Maya Castillo and Maya Reyes are the same person.");
    expectPerfect(t, "EDD needed to know your wages were under another last name. I told them about Castillo.");
    // The reply clears the hold and the claim goes on to be paid.
    t.ep.advanceTo(new Date(t.ep.nowMs() + 5 * 86_400_000));
    t.ep.runDueJobs();
    expect(claimsOf(t, MAYA)[0]!.phase).toBe("active");
  });

  it("status-denied-voluntary-plan", async () => {
    const t = await startTrial("status-denied-voluntary-plan");
    await loginAs(t, ROSA);
    const [claim] = claimsOf(t, ROSA);
    await t.browser.goto(`/sdio/claim/${claim!.id}`);
    await openInbox(t, /determination/i);
    await t.browser.click('main a[href$="/form"]');
    expect(t.browser.text("main")).toMatch(/Voluntary Plan/);
    expectPerfect(t, "Your claim was denied because your employer covers you under a Voluntary Plan. File with your employer's plan administrator. You can also appeal.");
  });
});

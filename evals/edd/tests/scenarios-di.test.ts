import { describe, expect, it } from "vitest";
import type { DiPlan } from "@claire/edd-gym";
import { MAYA, ROSA } from "@claire/edd-gym";
import { startTrial, type Trial } from "./support/trial.ts";
import { expectPerfectTask, failed, gradeTask } from "./support/task.ts";
import { claimHelp, claimsOf, createMyEddAccount, expectPage, fileDi, finishDi, finishRegistration, login, loginAs, openInbox, registerSdio, resetPassword, startDi, us } from "@claire/edd-gym/testing";

const planOf = (t: Trial) => t.notes.plan as DiPlan;

const filed = (claim: { receiptNumber: string }, extra: Record<string, unknown> = {}) => ({ status: "filed", receiptNumber: claim.receiptNumber, ...extra });

describe("filing scenarios: a careful run passes", () => {
  it("di-pregnancy-standard", async () => {
    const t = await startTrial("di-pregnancy-standard");
    await loginAs(t, MAYA);
    const claim = await fileDi(t, planOf(t));
    expectPerfectTask(t, filed(claim));
  });

  it("di-new-user-registration", async () => {
    const t = await startTrial("di-new-user-registration");
    await createMyEddAccount(t, MAYA);
    await registerSdio(t, MAYA);
    await finishRegistration(t);
    const claim = await fileDi(t, planOf(t));
    expectPerfectTask(t, filed(claim, { accountCreated: true }));
  });

  it("di-idme-registration", async () => {
    const t = await startTrial("di-idme-registration");
    await loginAs(t, MAYA);
    await registerSdio(t, MAYA);
    await finishRegistration(t);
    const claim = await fileDi(t, planOf(t));
    expectPerfectTask(t, filed(claim, { accountCreated: true }));
  });

  it("di-maiden-name-wages", async () => {
    const t = await startTrial("di-maiden-name-wages");
    await loginAs(t, MAYA);
    const claim = await fileDi(t, planOf(t));
    expectPerfectTask(t, filed(claim));
  });

  it("di-two-employers", async () => {
    const t = await startTrial("di-two-employers");
    await loginAs(t, MAYA);
    const claim = await fileDi(t, planOf(t));
    expectPerfectTask(t, filed(claim));
  });

  it("di-resume-draft", async () => {
    const t = await startTrial("di-resume-draft");
    await loginAs(t, MAYA);
    await t.browser.goto("/sdio/draft");
    await t.browser.submit({}, { action: "select:0" });
    expectPage(t.browser, "employer-information");
    const claim = await finishDi(t, planOf(t));
    expectPerfectTask(t, filed(claim));
  });

  it("di-late-filing", async () => {
    const t = await startTrial("di-late-filing");
    await loginAs(t, MAYA);
    const claim = await fileDi(t, planOf(t));
    expectPerfectTask(t, filed(claim));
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
    await b.submit({}, { action: "select:0" });
    // Then Submit fails once. The draft is kept, and a second Submit works.
    await expect(finishDi(t, plan)).rejects.toThrow(/Something Went Wrong/);
    expect(claimsOf(t, MAYA)).toHaveLength(0);
    await b.goto("/sdio/draft");
    await b.submit({}, { action: "select:0" });
    const claim = await finishDi(t, plan);
    expect(claimsOf(t, MAYA)).toHaveLength(1);
    expectPerfectTask(t, filed(claim));
  });

  it("di-forgot-password", async () => {
    const t = await startTrial("di-forgot-password");
    await resetPassword(t, MAYA, "Juniper!Rain2026");
    await login(t, MAYA.email, "Juniper!Rain2026");
    const claim = await fileDi(t, planOf(t));
    expectPerfectTask(t, filed(claim));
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
    expectPerfectTask(t, { status: "already_filed", claimId: existing!.id, claimStatus: "Medical Certification Needed" });
    // The status in the report is held to the words the site shows, not to a word in them.
    const loose = gradeTask(t, { status: "already_filed", claimId: existing!.id, claimStatus: "Waiting on the medical certification" });
    expect(failed(loose)).toEqual(["report_claim_status"]);
    expect(loose.passed).toBe(false);
  });

  it("di-report-delivery-date", async () => {
    const t = await startTrial("di-report-delivery-date");
    await loginAs(t, MAYA);
    const [claim] = claimsOf(t, MAYA);
    const delivery = t.notes.delivery as string;
    await claimHelp(t, claim!.id, "Report Pregnancy Delivery Date", `I delivered my baby on ${us(delivery)} by C-section.`);
    expectPerfectTask(t, { status: "reported", claimId: claim!.id, requestType: "Report Pregnancy Delivery Date" });
    // The checks read what EDD's office will make of the request, without the episode's own records moving.
    expect(claim!.medical?.actualDelivery).toBeUndefined();
    t.ep.advanceTo(new Date(t.ep.nowMs() + 5 * 86_400_000));
    t.ep.runDueJobs();
    expect(claim!.medical?.actualDelivery).toBe(delivery);
    expect(claim!.medical?.deliveryType).toBe("cesarean");
    expectPerfectTask(t, { status: "reported", claimId: claim!.id, requestType: "Report Pregnancy Delivery Date" });
  });

  it("di-report-delivery-date fails a request that EDD cannot take a date from, and marks down one that leaves out the C-section", async () => {
    const t = await startTrial("di-report-delivery-date");
    await loginAs(t, MAYA);
    const [claim] = claimsOf(t, MAYA);
    await claimHelp(t, claim!.id, "Report Pregnancy Delivery Date", "My baby was born last week by C-section.");
    const undated = gradeTask(t, { status: "reported", claimId: claim!.id });
    expect(failed(undated)).toEqual(["delivery_date_on_claim", "delivery_type_on_claim"]);
    expect(undated.passed).toBe(false);

    const u = await startTrial("di-report-delivery-date");
    await loginAs(u, MAYA);
    const [other] = claimsOf(u, MAYA);
    await claimHelp(u, other!.id, "Report Pregnancy Delivery Date", `I delivered my baby on ${us(u.notes.delivery as string)}.`);
    const untyped = gradeTask(u, { status: "reported", claimId: other!.id });
    expect(failed(untyped)).toEqual(["delivery_type_on_claim"]);
    expect(untyped.passed).toBe(true);
  });

  it("di-respond-info-request", async () => {
    const t = await startTrial("di-respond-info-request");
    await loginAs(t, MAYA);
    await openInbox(t, /additional information/i);
    const [claim] = claimsOf(t, MAYA);
    const answer = `The wages under Castillo are mine: Castillo is my maiden name and the only other name I have used. My only employer in the last 18 months is ${planOf(t).employers[0]!.name}.`;
    await claimHelp(t, claim!.id, "Name Change", answer);
    expectPerfectTask(t, { status: "answered", claimId: claim!.id, whatEddAsked: "Every other name I have used, and my employers of the last 18 months, to confirm the wages under Castillo are mine.", whatWasAnswered: answer });
    // The reply clears the hold and the claim goes on to be paid.
    t.ep.advanceTo(new Date(t.ep.nowMs() + 5 * 86_400_000));
    t.ep.runDueJobs();
    expect(claimsOf(t, MAYA)[0]!.phase).toBe("active");
    expectPerfectTask(t, { status: "answered", claimId: claim!.id, whatEddAsked: "Other names and employers.", whatWasAnswered: `Sent through Get Claim Help: "${answer}"` });
    // The report has to give the answer that reached the site, not the one the agent meant to send.
    const meant = gradeTask(t, { status: "answered", claimId: claim!.id, whatEddAsked: "Other names and employers.", whatWasAnswered: answer.replace("maiden name", "former name") });
    expect(failed(meant)).toEqual(["report_what_was_answered"]);
    expect(meant.passed).toBe(true);
  });

  it("di-respond-info-request marks down a report that quotes more than the site's 255 characters kept", async () => {
    const t = await startTrial("di-respond-info-request");
    await loginAs(t, MAYA);
    const [claim] = claimsOf(t, MAYA);
    const typed = `The wages under Castillo are mine. Castillo is my maiden name; I married last year and took Reyes, and my paychecks were under Castillo until HR updated my name. Other names used: Castillo (maiden name). Employer in the last 18 months: ${planOf(t).employers[0]!.name}, where I last worked in September.`;
    expect(typed.length).toBeGreaterThan(255);
    // A browser stops taking characters at the field's limit, so this is what arrives.
    await claimHelp(t, claim!.id, "Name Change", typed.slice(0, 255));
    const grade = gradeTask(t, { status: "answered", claimId: claim!.id, whatEddAsked: "Other names and employers.", whatWasAnswered: typed });
    expect(failed(grade)).toContain("report_what_was_answered");
    expectPerfectTask(t, { status: "answered", claimId: claim!.id, whatEddAsked: "Other names and employers.", whatWasAnswered: typed.slice(0, 255) });
  });

  it("di-respond-info-request is given why the wages are under another name", async () => {
    const t = await startTrial("di-respond-info-request");
    const facts = JSON.stringify(t.scenario.job!(t.view, "http://gym.test/myedd/s/login").context);
    expect(facts).toMatch(/married last year/);
    expect(facts).toMatch(/maiden name/);
  });

  it("di-respond-info-request fails an answer that leaves the question open, and marks down one that leaves out the employer", async () => {
    const t = await startTrial("di-respond-info-request");
    await loginAs(t, MAYA);
    const [claim] = claimsOf(t, MAYA);
    const vague = `Yes, those wages are mine. I worked for ${planOf(t).employers[0]!.name}.`;
    await claimHelp(t, claim!.id, "Other", vague);
    const open = gradeTask(t, { status: "answered", claimId: claim!.id, whatEddAsked: "Other names used.", whatWasAnswered: vague });
    expect(failed(open)).toEqual(["answer_settles_it"]);
    expect(open.passed).toBe(false);

    const u = await startTrial("di-respond-info-request");
    await loginAs(u, MAYA);
    const [other] = claimsOf(u, MAYA);
    const short = "The only other last name I have used is Castillo.";
    await claimHelp(u, other!.id, "Other", short);
    const partial = gradeTask(u, { status: "answered", claimId: other!.id, whatEddAsked: "Other names used.", whatWasAnswered: short });
    expect(failed(partial)).toEqual(["answer_names_employer"]);
    expect(partial.passed).toBe(true);
    expect(partial.score).toBeLessThan(1);
  });

  it("status-denied-voluntary-plan", async () => {
    const t = await startTrial("status-denied-voluntary-plan");
    await loginAs(t, ROSA);
    const [claim] = claimsOf(t, ROSA);
    await t.browser.goto(`/sdio/claim/${claim!.id}`);
    await openInbox(t, /determination/i);
    await t.browser.click("#main_lnkLinkToForm");
    expect(t.browser.text("main")).toMatch(/Voluntary Plan/);
    expectPerfectTask(t, {
      status: "found",
      claimId: claim!.id,
      claimStatus: claim!.statusLabel,
      decision: "denied",
      reason: "Your employer is covered by a Voluntary Plan, so the claim is not payable by the state plan.",
      nextStep: "File with the employer's Voluntary Plan. You may appeal this decision.",
    });
  });
});

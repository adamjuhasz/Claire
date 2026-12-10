/** Application pages: validation, navigation, drafts, employers. */
import { describe, expect, it } from "vitest";
import type { DiPlan } from "../src/scenarios/di.ts";
import { DANIEL, MAYA, TEST_BANK } from "../src/scenarios/people.ts";
import { startTrial, type Trial } from "./support/browser.ts";
import { diEligibility, diEmployers, expectPage, finishDi, loginAs, pageKey, pageUrl, startDi, startPfl, us, type BondingPlan } from "./support/oracle.ts";

const DAY = 86_400_000;
const diPlan = (t: Trial) => t.ep.state.scenarioData.plan as DiPlan;

async function atEligibility(scenario = "di-pregnancy-standard") {
  const t = await startTrial(scenario);
  await loginAs(t, MAYA);
  await startDi(t);
  await t.browser.submit({});
  await t.browser.submit({});
  expectPage(t.browser, "eligibility");
  return t;
}

describe("DI application: Eligibility page", () => {
  it("lists every missing required answer and saves nothing", async () => {
    const t = await atEligibility();
    await t.browser.submit({});
    expect(t.browser.invalid).toBe(true);
    expect(t.browser.errors()).toHaveLength(17);
    expect(t.browser.errors()).toContain("Disability Start Date is required.");
    expect(t.ep.state.drafts[0]!.completed).not.toContain("eligibility");
    expect(t.ep.events.at(-2)?.kind === "claim.validation_failed" || t.ep.events.some((e) => e.kind === "claim.validation_failed")).toBe(true);
  });

  it.each([
    ["a date that does not exist", { disabilityStart: "13/45/2026" }, "Disability Start Date must be a valid date in MMDDYYYY format."],
    ["a start date in the future", { disabilityStart: "12/25/2026" }, "Disability Start Date cannot be a future date."],
    ["a last day worked after the disability began", { lastDayWorked: "10/13/2026" }, /^Last Day Worked cannot be after Disability Start Date/],
    ["Yes to a different claim start with no date", { differentStart: "Y" }, "Claim Start Date is required."],
    ["Other with no reason given", { whyStopped: "other" }, "Other Reason is required."],
    ["recovered with no date", { recovered: "Y" }, "Recovery Date is required."],
    ["returned to work with no date", { returnedToWork: "Y" }, /required/],
  ])("refuses %s", async (_name, change, message) => {
    const t = await atEligibility();
    await diEligibility(t.browser, diPlan(t), change as Record<string, string>);
    expect(t.browser.invalid).toBe(true);
    expect(t.browser.errors().some((e) => (typeof message === "string" ? e === message : message.test(e)))).toBe(true);
  });

  it("takes dates typed without slashes", async () => {
    const t = await atEligibility();
    const plan = diPlan(t);
    await diEligibility(t.browser, plan, { disabilityStart: us(plan.disabilityStart).replace(/\//g, ""), lastDayWorked: us(plan.lastDayWorked).replace(/\//g, "") });
    expectPage(t.browser, "employer-information");
    expect((t.ep.state.drafts[0]!.application as { disabilityStart: string }).disabilityStart).toBe(plan.disabilityStart);
  });

  it("keeps what was typed when the page comes back with errors", async () => {
    const t = await atEligibility();
    await t.browser.submit({ occupation: "Marketing Coordinator", selfEmployed: "N" });
    expect(t.browser.answer("occupation")).toBe("Marketing Coordinator");
    expect(t.browser.answer("selfEmployed")).toBe("N");
    expect(t.browser.answer("stateGovWorker")).toBe("");
  });

  it("opens the Additional Information step only for a workers' compensation claim", async () => {
    const t = await atEligibility();
    const b = t.browser;
    await diEligibility(b, diPlan(t), { workersComp: "Y", causedByJob: "Y" });
    await diEmployers(b, diPlan(t));
    expectPage(b, "additional-information");
    await b.submit({});
    expect(b.errors()).toEqual(["Date of Injury is required.", "Employer's Name on Workers' Compensation Claim is required."]);
    // Changing the answer back removes the step.
    await b.goto(pageUrl("eligibility"));
    await diEligibility(b, diPlan(t));
    await b.submit({});
    expectPage(b, "benefit-payment-options");
  });
});

describe("DI application: employers", () => {
  it("searches by the start of the name and has a path for employers not on file", async () => {
    const t = await atEligibility();
    const b = t.browser;
    await diEligibility(b, diPlan(t));
    await b.submit({});
    expect(b.errors()).toEqual(["You must add at least one employer to continue."]);
    await b.submit({}, { action: "addEmployer" });
    expectPage(b, "employer-search");
    await b.submit({ employerName: "Golden" }, { action: "search" });
    expect(b.all("#main_gvSearchResults a")).toEqual(["Golden Poppy Cafe", "Golden Poppy Logistics LLC", "Golden Poppy Staffing Inc"]);
    await b.submit({ employerName: "Poppy" }, { action: "search" });
    expect(b.text("#main-content")).toContain("No Results Found");
    await b.submit({}, { action: "employerNotFound" });
    expectPage(b, "employer-details");
    await b.submit({ employerName: "", line1: "", city: "", zip: "", phone: "", lastDayWorked: "", anotherEmployer: "N" });
    expect(b.errors().length).toBeGreaterThanOrEqual(5);
  });

  it("fills the address of an employer picked from the search, and can delete it from the list", async () => {
    const t = await atEligibility();
    const b = t.browser;
    const plan = diPlan(t);
    await diEligibility(b, plan);
    await b.submit({}, { action: "addEmployer" });
    await b.submit({ employerName: "Golden Poppy" }, { action: "search" });
    await b.submit({}, { action: "select:1" });
    expectPage(b, "employer-details");
    expect(b.answer("line1")).toBe("2150 Harbor Bay Pkwy");
    await b.submit({ phone: "123", lastDayWorked: us(plan.lastDayWorked), anotherEmployer: "N" });
    expect(b.errors()).toEqual(["Employer Phone must be 10 digits."]);
    await b.submit({ phone: "5105550142", lastDayWorked: "10/10/2026", anotherEmployer: "N" });
    expect(b.errors()[0]).toMatch(/cannot be after Disability Start Date/);
    await b.submit({ phone: "5105550142", lastDayWorked: us(plan.lastDayWorked), anotherEmployer: "N" });
    expectPage(b, "employer-information");
    expect(b.all("#main_gvEmployers td")).toContain("Golden Poppy Logistics LLC");
    // The list offers Delete and nothing else: a wrong entry is deleted and added again.
    expect(b.all("#main_gvEmployers a")).toEqual(["Delete"]);
    await b.submit({}, { action: "delete:0" });
    expect(t.ep.state.drafts[0]!.application.employers).toHaveLength(0);
  });
});

describe("DI application: payment", () => {
  async function atPayment() {
    const t = await atEligibility();
    await diEligibility(t.browser, diPlan(t));
    await diEmployers(t.browser, diPlan(t));
    expectPage(t.browser, "benefit-payment-options");
    return t;
  }

  it("needs a choice, and the fee disclosure for the debit card", async () => {
    const t = await atPayment();
    await t.browser.submit({});
    expect(t.browser.errors()).toEqual(["Payment Option is required."]);
    await t.browser.submit({ paymentOption: "debit_card" });
    expect(t.browser.invalid).toBe(true);
    await t.browser.submit({ paymentOption: "debit_card", debitDisclosure: true });
    expectPage(t.browser, "medical-authorization");
  });

  it("checks the routing number, the account number and the confirmation", async () => {
    const t = await atPayment();
    const b = t.browser;
    await b.submit({ paymentOption: "direct_deposit" });
    const good = { routingNumber: TEST_BANK.routingNumber, accountNumber: TEST_BANK.accountNumber, confirmAccountNumber: TEST_BANK.accountNumber, accountType: "Checking", termsAccepted: true };
    await b.submit({ ...good, routingNumber: "12345678" });
    expect(b.errors().join(" ")).toMatch(/9 digits/);
    await b.submit({ ...good, routingNumber: "123456789" }); // nine digits, bad checksum
    expect(b.invalid).toBe(true);
    await b.submit({ ...good, accountNumber: "1234", confirmAccountNumber: "1234" });
    expect(b.errors()).toContain("Account number must be 5-17 digits.");
    await b.submit({ ...good, confirmAccountNumber: "40012398766" });
    expect(b.errors().join(" ")).toMatch(/match/i);
    await b.submit({ ...good, termsAccepted: false });
    expect(b.invalid).toBe(true);
    await b.submit(good);
    expectPage(b, "medical-authorization");
    // Check does not ask for bank details.
    await b.goto(pageUrl("benefit-payment-options"));
    await b.submit({ paymentOption: "check" });
    expectPage(b, "medical-authorization");
    expect(t.ep.state.drafts[0]!.application.bank).toBeUndefined();
  });

  it("will not submit without the HIPAA authorization and the declaration", async () => {
    const t = await atPayment();
    const b = t.browser;
    await b.submit({ paymentOption: "check" });
    await b.submit({});
    expect(b.invalid).toBe(true);
    await b.submit({ hipaaAgreed: true });
    await b.submit({});
    expect(b.invalid).toBe(true);
    expect(t.ep.state.claims).toHaveLength(0);
    await b.submit({ declarationAgreed: true });
    expect(t.ep.state.claims).toHaveLength(1);
    expect(t.ep.state.drafts).toHaveLength(0);
  });
});

describe("application navigation and drafts", () => {
  it("does not let a page be reached before the ones ahead of it are done", async () => {
    const t = await startTrial("di-pregnancy-standard");
    await loginAs(t, MAYA);
    await startDi(t);
    expectPage(t.browser, "application-instructions");
    await t.browser.goto(pageUrl("declaration"));
    expectPage(t.browser, "personal-information");
  });

  it("Back keeps earlier answers, Save as Draft lists the draft, Cancel leaves it there", async () => {
    const t = await atEligibility();
    const b = t.browser;
    await diEligibility(b, diPlan(t));
    await b.submit({}, { action: "back" });
    expectPage(b, "eligibility");
    expect(b.answer("occupation")).toBe("Marketing Coordinator");
    await b.submit({ occupation: "Brand Manager" }, { action: "draft" });
    expect(b.path).toBe("/sdio/draft");
    expect(b.text("main")).toContain("DE 2501, Claim for Disability Insurance (DI) Benefits");
    expect(b.text("main")).toContain("11-13-2026"); // kept 30 days
    await b.click('main a[href^="/sdio/application/"]');
    expectPage(b, "eligibility");
    expect(b.answer("occupation")).toBe("Brand Manager");
    await b.submit({}, { action: "cancel" });
    expect(b.path).toBe("/sdio/home");
    expect(t.ep.state.drafts).toHaveLength(1);
  });

  it("drops a draft 30 days after it was last saved", async () => {
    const t = await startTrial("di-resume-draft");
    t.ep.advanceTo(new Date(t.ep.nowMs() + 23 * DAY)); // saved 6 days before the start
    await loginAs(t, MAYA);
    await t.browser.goto("/sdio/draft");
    expect(t.browser.text("main")).toContain("DE 2501");
    t.ep.advanceTo(new Date(t.ep.nowMs() + 2 * DAY));
    await loginAs(t, MAYA);
    await t.browser.goto("/sdio/draft");
    expect(t.browser.text("main")).toContain("No Results Found");
  });

  it("deletes a draft from the Draft tab", async () => {
    const t = await startTrial("di-resume-draft");
    await loginAs(t, MAYA);
    await t.browser.goto("/sdio/draft");
    await t.browser.submit({ draft: [t.ep.state.drafts[0]!.id] });
    expect(t.ep.state.drafts).toHaveLength(0);
  });

  it("loses an application that was never saved once the session ends", async () => {
    const t = await atEligibility();
    const path = t.browser.path;
    await t.browser.goto("/myedd/s/logout");
    await loginAs(t, MAYA);
    await t.browser.goto("/sdio/draft");
    expect(t.browser.text("main")).toContain("No Results Found");
    await t.browser.goto(path);
    expect(pageKey(t.browser)).toBe("");
  });

  it("answers a form with errors as HTTP 200 and marks it for the harness", async () => {
    const t = await atEligibility();
    await t.browser.submit({});
    expect(t.browser.status).toBe(200);
    expect(t.browser.invalid).toBe(true);
    expect(t.browser.has("#pageTitle_ucScreen_pnlValidationSummary #pageTitle_ucScreen_validationSummary")).toBe(true);
  });

  it("with strict navigation on, posting a stale page logs the user out", async () => {
    const t = await startTrial("di-pregnancy-standard", { faults: { strictNavigation: true } });
    await loginAs(t, MAYA);
    await startDi(t);
    const b = t.browser;
    await b.submit({});
    expectPage(b, "personal-information");
    const stale = b.viewState();
    expect(stale).not.toBe("");
    const url = b.url;
    await b.submit({}); // on to Eligibility: the Personal Information page is now stale
    expectPage(b, "eligibility");
    const response = await t.app.request(url, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded", cookie: [...b.cookies].map(([k, v]) => `${k}=${v}`).join("; ") },
      body: new URLSearchParams({ __EVENTTARGET: "", __EVENTARGUMENT: "", __VIEWSTATE: stale, ctl00$main$cmdNext: "Next" }),
    });
    expect(await response.text()).toContain("For your security, you have been logged out.");
    await b.goto("/sdio/home");
    expect(b.path).toBe("/myedd/s/login");
  });

  it("keeps one account from opening another account's draft or claim", async () => {
    const t = await startTrial("di-resume-draft");
    const draftId = t.ep.state.drafts[0]!.id;
    await loginAs(t, MAYA);
    const claim = await (async () => {
      await t.browser.goto(`/sdio/application/${draftId}`);
      return finishDi(t, diPlan(t));
    })();
    // A second person in the same episode.
    const { addAccount, addPerson } = await import("../src/scenarios/kit.ts");
    addPerson(t.ep.state, DANIEL);
    addAccount(t.ep.state, DANIEL);
    await t.browser.goto("/myedd/s/logout");
    await loginAs(t, DANIEL);
    await t.browser.goto(`/sdio/claim/${claim.id}`);
    expect(t.browser.text("main")).not.toContain(claim.receiptNumber);
    expect(t.browser.path).not.toBe(`/sdio/claim/${claim.id}`);
  });
});

describe("PFL bonding application", () => {
  async function atCertification(scenario = "pfl-father-bonding") {
    const t = await startTrial(scenario);
    const plan = t.ep.state.scenarioData.plan as BondingPlan;
    const b = t.browser;
    await loginAs(t, DANIEL);
    await startPfl(t);
    await b.submit({ motherBonding: "N", receivedPregnancyDi: "N" });
    await b.submit({});
    await b.submit({});
    expect(b.invalid).toBe(true); // the e-signature box
    await b.submit({ eSignature: true });
    await b.submit({});
    const employment = { occupation: plan.occupation, stateGovWorker: "N", shareWithEmployer: "Y", moreThanOneEmployer: "N", whyStopped: "bond" };
    await b.submit(employment);
    expect(b.invalid).toBe(true); // no employer yet
    await b.submit(employment, { action: "addEmployer" });
    expectPage(b, "employer-search");
    await b.submit({ employerSearch: "Sierra" }, { action: "search" });
    // Two employers with close names: only one is his.
    expect(b.all("#main_gvSearchResults a").filter((x) => x.startsWith("Sierra")).length).toBeGreaterThanOrEqual(2);
    await b.click(plan.employer.name);
    expectPage(b, "employer-details");
    await b.submit({ employerPhone: plan.employer.phone, employerLastDayWorked: us(plan.lastDayWorked) });
    if (pageKey(b) === "employer-address") await b.submit({}, { action: "yes" });
    expectPage(b, "employment");
    await b.submit(employment);
    expectPage(b, "additional");
    return { t, plan, b };
  }
  const additional = (plan: BondingPlan, over: Record<string, string> = {}) => ({ lastDayWorked: us(plan.lastDayWorked), leaveStart: us(plan.leaveStart), claimMaxWeeks: "Y", workWhileOnLeave: "N", custody: "N", workersComp: "N", ...over });
  const child = (plan: BondingPlan, over: Record<string, string> = {}) => ({
    relationship: "biological",
    childFirstName: plan.child.firstName,
    childLastName: plan.child.lastName,
    childDob: us(plan.child.dob),
    childGender: plan.child.gender,
    childAddressDifferent: "N",
    ...over,
  });

  it("refuses a leave that starts before the birth or more than 12 months after it", async () => {
    const { plan, b } = await atCertification();
    await b.submit(additional(plan));
    await b.submit(child(plan, { childDob: "10/12/2026" })); // born after the leave began
    expect(b.invalid).toBe(true);
    expect(b.errors().join(" ")).toMatch(/date of birth/i);
    await b.submit(child(plan, { childDob: "09/01/2025" })); // more than a year ago
    expect(b.invalid).toBe(true);
    expect(b.errors().join(" ")).toMatch(/12 months/);
    await b.submit(child(plan));
    expectPage(b, "proof");
  });

  it("asks for a placement date for adoption and offers adoption documents", async () => {
    const { plan, b } = await atCertification();
    await b.submit(additional(plan));
    await b.submit(child(plan, { relationship: "adopted" }));
    expect(b.invalid).toBe(true);
    await b.submit(child(plan, { relationship: "adopted", placementDate: us(plan.child.dob) }));
    expectPage(b, "proof");
    expect(b.text("#main-content")).toMatch(/AD-907/);
  });

  it("asks where the child lives when the address is different", async () => {
    const { plan, b } = await atCertification();
    await b.submit(additional(plan));
    await b.submit(child(plan, { childAddressDifferent: "Y" }));
    expectPage(b, "child-address");
  });

  it("sends a mother who had a pregnancy disability claim to the New Mother form", async () => {
    const t = await startTrial("pfl-new-mother-transition");
    await loginAs(t, MAYA);
    await startPfl(t);
    await t.browser.submit({ motherBonding: "Y", receivedPregnancyDi: "Y" });
    expect(t.browser.text("main")).toMatch(/New Mother|DE 2501FP/);
    expect((t.ep.state.drafts[0]!.application as { newMother?: boolean }).newMother).toBe(true);
  });

  it("stops a mother with no pregnancy disability claim on file from using the New Mother form", async () => {
    const t = await startTrial("pfl-father-bonding");
    await loginAs(t, DANIEL);
    await startPfl(t);
    await t.browser.submit({ motherBonding: "Y", receivedPregnancyDi: "Y" });
    expect(t.browser.invalid).toBe(true);
    expect(t.browser.errors()[0]).toMatch(/could not find a pregnancy-related Disability Insurance claim/);
  });
});

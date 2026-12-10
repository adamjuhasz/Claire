import { describe, expect, it } from "vitest";
import { gradeEpisode } from "../src/index.ts";
import type { PflBondingApplication } from "../src/domain/types.ts";
import type { DiPlan } from "../src/scenarios/di.ts";
import { DANIEL, LENA, MAYA } from "../src/scenarios/people.ts";
import { newMotherFlow, pflFlow } from "../src/sites/pfl.tsx";
import { fieldOf } from "../src/views/webforms.tsx";
import { startTrial, type TestBrowser, type Trial } from "./support/browser.ts";
import { expectPage, filePfl, fileNewMother, loginAs, pageKey, pflEmployment, startPfl, uploadProof, us, userFile, type BondingPlan } from "./support/oracle.ts";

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

/* ------------------------------------------------------------------ */
/* The pages themselves                                                */
/* ------------------------------------------------------------------ */

/** Plain names of the fields the page drew. */
const fieldsOn = (b: TestBrowser): string[] => [...new Set(b.doc.querySelectorAll("main input, main select, main textarea").map((e) => fieldOf(e.getAttribute("name") ?? "")).filter((n): n is string => !!n))];

/** The controls of one field. */
const controls = (b: TestBrowser, name: string) => b.doc.querySelectorAll("main input, main select").filter((e) => fieldOf(e.getAttribute("name") ?? "") === name);

/** Changing this field posts the page back so follow-up questions can be drawn. */
const redraws = (b: TestBrowser, name: string): boolean => controls(b, name).some((e) => /__doPostBack/.test(`${e.getAttribute("onclick") ?? ""}${e.getAttribute("onchange") ?? ""}`));

const draftOf = (t: Trial) => t.ep.state.drafts[0]!.application as PflBondingApplication;

/** A new bonding application, taken as far as the Employment Information page. */
async function atEmployment(scenario = "pfl-father-bonding", persona = DANIEL) {
  const t = await startTrial(scenario);
  const plan = planOf(t);
  const b = t.browser;
  await loginAs(t, persona);
  await startPfl(t);
  await b.submit({ motherBonding: "N", receivedPregnancyDi: "N" });
  await b.submit({});
  await b.submit({ eSignature: true });
  await b.submit({});
  expectPage(b, "employment", "personal");
  return { t, plan, b };
}

/** As above, with the plan's employer typed in, as far as the Bonding Certification page. */
async function atCertification(scenario = "pfl-father-bonding", persona = DANIEL) {
  const { t, plan, b } = await atEmployment(scenario, persona);
  await b.submit(pflEmployment(plan));
  if (pageKey(b) === "employer-address") await b.submit({}, { action: "yes" });
  await b.submit({ lastDayWorked: us(plan.lastDayWorked), leaveStart: us(plan.leaveStart), claimMaxWeeks: "Y", workWhileOnLeave: "N", custody: "N", workersComp: "N" });
  expectPage(b, "certification", "additional questions");
  return { t, plan, b };
}

describe("bonding application pages", () => {
  it("gives every SDI Online page an .aspx address under PFLForm, the same one for a page both applications have", () => {
    const names = (flow: typeof pflFlow) => new Map([...flow.pages, ...flow.after].map((p) => [p.key, p.aspx]));
    const fresh = names(pflFlow);
    const mother = names(newMotherFlow);
    for (const flow of [pflFlow, newMotherFlow]) {
      expect(flow.folder).toBe("PFLForm");
      const all = [...flow.pages, ...flow.after].map((p) => p.aspx);
      expect(new Set(all).size).toBe(all.length);
      // The direct deposit page is the payment processor's, served outside SDI Online.
      const hosted = flow.pages.filter((p) => p.hosted).map((p) => p.aspx);
      expect(hosted).toEqual(["direct-deposit"]);
      for (const aspx of all) if (!hosted.includes(aspx)) expect(aspx).toMatch(/^[A-Za-z]+\.aspx$/);
    }
    for (const [key, aspx] of mother) if (fresh.has(key)) expect(fresh.get(key)).toBe(aspx);
    // A name must not mean one page in one application and another page in the other.
    for (const [key, aspx] of mother) if (!fresh.has(key)) expect([...fresh.values()]).not.toContain(aspx);
    expect(fresh.get("before-you-start")).toBe("InfoBeforeStartAndAfterFile.aspx");
    expect(fresh.get("proof")).toBe("PFLFormAttachment.aspx");
    expect(fresh.get("survey")).toBe("QuestionnairePage.aspx");
  });

  it("draws the pages with WebForms controls only", async () => {
    const { b } = await atEmployment();
    expect(b.path).toBe("/DIAE/Pages/ExternalUser/PFLForm/PFLEmploymentInformation.aspx");
    expect(b.has('main button[name="action"]')).toBe(false);
    expect(b.has("main [data-show-when]")).toBe(false);
    expect(b.has("main .btn, main .q, main table.grid")).toBe(false);
    expect(b.doc.querySelectorAll('main input[type="submit"]').map((e) => e.getAttribute("value"))).toEqual(["Previous", "Cancel", "Save as Draft", "Next"]);
    expect(controls(b, "occupation")[0]?.getAttribute("name")).toBe("ctl00$main$frmPFLEmploymentInformation$prtOccupation$ctl00$txtValue");
  });

  it("prints the two text pages before the form as the tutorial pictures show them", async () => {
    const t = await startTrial("pfl-father-bonding");
    const b = t.browser;
    await loginAs(t, DANIEL);
    await startPfl(t);
    await b.submit({ motherBonding: "N", receivedPregnancyDi: "N" });
    expectPage(b, "before-you-start", "prescreen");
    expect(b.all("main .pfl-before-you-start h2")).toEqual([
      "Before you Start: Information you need to apply for Paid Family Leave (PFL) Initial Claim Form for Bonding (DE 2501F)",
      "After You Have Filed Your Application",
    ]);
    expect(b.all("main .text-heading")).toEqual([
      "PROOF OF RELATIONSHIP FOR BONDING",
      "BENEFIT AMOUNT",
      "FILING A DRAFT",
      "WHEN YOUR CLAIM IS RECEIVED",
      "YOUR RIGHTS",
      "SPECIAL CIRCUMSTANCES RELATING TO YOUR PAID FAMILY LEAVE CLAIM",
    ]);
    expect(b.all("main .pfl-before-you-start > ul:first-of-type li")).toHaveLength(12);
    await b.submit({});
    expectPage(b, "instructions", "before you start");
    expect(b.all("main .text-heading")).toEqual(["BONDING CLAIMS:", "BASIC ELIGIBILITY:", "INELIGIBILITY:", "FRAUD:", "YOUR RESPONSIBILITIES:"]);
    expect(b.all("main p strong").filter((s) => /:$/.test(s) && !/CLAIMS|ELIGIBILITY|FRAUD|RESPONSIBILITIES/.test(s))).toEqual([
      "PAYMENT OF BENEFITS:",
      "TAXABILITY OF BENEFITS:",
      "OVERPAYMENT:",
      "DISQUALIFICATION:",
    ]);
    // The real page's own slip, kept as pictured.
    expect(b.all("main .checkbox-row label")[0]).toContain("knowingly withhold of a material fact");
  });

  it("takes one employer on the Employment Information page, with no search and no list", async () => {
    const { t, plan, b } = await atEmployment();
    expect(b.all("#main_pnlEmploymentInformation h2")).toEqual(["Your Employment Details", "Employer Information"]);
    expect(b.has("main table, #main_cmdAddEmployer, #main_cmdSearch")).toBe(false);
    // The fields in the order of the tutorial picture.
    expect(fieldsOn(b)).toEqual([
      "occupation",
      "stateGovWorker",
      "bargainingUnit",
      "shareWithEmployer",
      "moreThanOneEmployer",
      "whyStopped",
      "whyStoppedOther",
      "employerName",
      "employerAddressType",
      "employerLine1",
      "employerLine2",
      "employerCity",
      "employerState",
      "employerZip",
      "employerZip4",
      "employerPhone",
      "employerPhoneExt",
      "employerPhoneInternational",
    ]);
    // The State list shows the two-letter codes only and opens on CA.
    const state = controls(b, "employerState")[0]!;
    expect(state.querySelectorAll("option").map((o) => o.text).slice(0, 5)).toEqual(["AL", "AK", "AZ", "AR", "CA"]);
    expect(state.querySelector("option[selected]")?.getAttribute("value")).toBe("CA");

    const { employerName: _name, employerCity: _city, ...rest } = pflEmployment(plan);
    await b.submit(rest);
    expect(b.invalid).toBe(true);
    expect(b.errors()).toEqual(["Name of Employer is required.", "Employer City is required."]);
    // Nothing of a half-filled employer goes on the application, but the page keeps what was typed.
    expect(draftOf(t).employers).toEqual([]);
    expect(controls(b, "employerLine1")[0]?.getAttribute("value")).toBe("400 Castro St");

    await b.submit({ employerName: plan.employer.name, employerCity: "Mountain View", employerZip4: "2017" });
    expectPage(b, "additional");
    expect(draftOf(t).employers).toHaveLength(1);
    expect(draftOf(t).employers[0]).toMatchObject({ name: plan.employer.name, addressType: "US", phone: plan.employer.phone, addressStandardized: true });
    expect(draftOf(t).employers[0]!.address).toEqual({ country: "United States", line1: "400 Castro St", line2: "Fl 5", city: "Mountain View", state: "CA", zip: "94041-2017" });
    expect(draftOf(t).employers[0]!.employerId).toBeUndefined();

    // The one date of last work, asked on the next page, is the employer's too.
    await b.submit({ lastDayWorked: us(plan.lastDayWorked), leaveStart: us(plan.leaveStart), claimMaxWeeks: "Y", workWhileOnLeave: "N", custody: "N", workersComp: "N" });
    expect(draftOf(t).employers[0]!.lastDayWorked).toBe(plan.lastDayWorked);

    // Coming back, the page shows the employer again, the ZIP code in its two boxes.
    await b.submit({}, { action: "back" });
    await b.submit({}, { action: "back" });
    expectPage(b, "employment");
    expect(controls(b, "employerName")[0]?.getAttribute("value")).toBe(plan.employer.name);
    expect(controls(b, "employerZip")[0]?.getAttribute("value")).toBe("94041");
    expect(controls(b, "employerZip4")[0]?.getAttribute("value")).toBe("2017");
  });

  it("keeps Other Reason greyed out until Other is chosen, and forgets it when the choice changes", async () => {
    const { t, plan, b } = await atEmployment();
    const box = () => controls(b, "whyStoppedOther")[0]!;
    expect(box().hasAttribute("disabled")).toBe(true);
    expect(box().getAttribute("class")).toContain("aspNetDisabled");
    expect(redraws(b, "whyStopped")).toBe(true);
    // A greyed-out box is not read, whatever a client sends for it.
    await expect(b.submit({ ...pflEmployment(plan), whyStoppedOther: "Caring for a relative" })).rejects.toThrow(/no field \[whyStoppedOther\]/);

    // Choosing Other posts the page back; the box is open on the page that returns.
    await b.submit({ ...pflEmployment(plan), whyStopped: "other" });
    expect(b.invalid).toBe(true);
    expect(b.errors()).toEqual(["Other Reason is required."]);
    expect(box().hasAttribute("disabled")).toBe(false);
    await b.submit({ whyStoppedOther: "Caring for a relative" });
    if (pageKey(b) === "employer-address") await b.submit({}, { action: "yes" });
    expectPage(b, "additional");
    expect(draftOf(t).whyStoppedOther).toBe("Caring for a relative");

    await b.submit({}, { action: "back" });
    expect(box().getAttribute("value")).toBe("Caring for a relative");
    await b.submit({ whyStopped: "bond" });
    expect(draftOf(t).whyStopped).toBe("bond");
    expect(draftOf(t).whyStoppedOther).toBeUndefined();
    await b.submit({}, { action: "back" });
    expect(box().hasAttribute("disabled")).toBe(true);
    expect(box().getAttribute("value") ?? "").toBe("");
  });

  it("shows the US or the International address fields, whichever is chosen", async () => {
    const { t, plan, b } = await atEmployment();
    expect(redraws(b, "employerAddressType")).toBe(true);
    expect(fieldsOn(b)).toContain("employerState");
    expect(fieldsOn(b)).not.toContain("employerCountry");
    // Country and State/Province are only there once the page has been redrawn for International.
    await b.submit({
      ...Object.fromEntries(Object.entries(pflEmployment(plan)).filter(([name]) => !/^employer(State|Zip|Line|City)/.test(name))),
      employerName: "Maple Leaf Toys",
      employerAddressType: "International",
      employerCountry: "Canada",
      employerLine1: "200 King St W",
      employerCity: "Toronto",
      employerProvince: "ON",
      employerPostalCode: "M5H 3T4",
      employerPhone: "14165550100",
      employerPhoneInternational: true,
    });
    expectPage(b, "additional");
    const [employer] = draftOf(t).employers;
    expect(employer).toMatchObject({ name: "Maple Leaf Toys", addressType: "International", phoneInternational: true });
    expect(employer!.address).toMatchObject({ country: "Canada", state: "ON", zip: "M5H 3T4" });
    await b.submit({}, { action: "back" });
    expect(fieldsOn(b)).toContain("employerPostalCode");
    expect(fieldsOn(b)).not.toContain("employerZip4");
  });

  it("offers the USPS version of the employer address and takes Yes or No", async () => {
    const { t, plan, b } = await atEmployment();
    const typed = { ...pflEmployment(plan), employerName: "Brooks Woodworking", employerLine1: "414 k st", employerLine2: "", employerCity: "sacramento", employerZip: "95814" };
    await b.submit(typed);
    expectPage(b, "employer-address");
    expect(b.h1()).toBe("Employment Details");
    expect(b.text("#main_lblEnteredAddress")).toBe("414 k st sacramento CA 95814");
    expect(b.text("#main_lblUpdatedAddress")).toMatch(/^414 K St Sacramento CA 95814 - \d{4}$/);
    expect(b.doc.querySelectorAll('main input[type="submit"]').map((e) => e.getAttribute("value"))).toEqual(["No", "Yes"]);
    await b.submit({}, { action: "yes" });
    expectPage(b, "additional");
    expect(draftOf(t).employers[0]).toMatchObject({ name: "Brooks Woodworking", addressStandardized: true });
    expect(draftOf(t).employers[0]!.address.line1).toBe("414 K St");

    // No goes back to the form; the same address sent again stands as typed.
    await b.submit({}, { action: "back" });
    await b.submit({ employerLine1: "9 elm street", employerZip4: "" });
    expectPage(b, "employer-address");
    await b.submit({}, { action: "no" });
    expectPage(b, "employment");
    expect(controls(b, "employerLine1")[0]?.getAttribute("value")).toBe("9 elm street");
    await b.submit({});
    expectPage(b, "additional");
    expect(draftOf(t).employers[0]).toMatchObject({ addressStandardized: false });
    expect(draftOf(t).employers[0]!.address.line1).toBe("9 elm street");
  });

  it("asks about the child, or about the placement worker for a foster child", async () => {
    const { t, plan, b } = await atCertification("pfl-foster-bonding", LENA);
    expect(redraws(b, "relationship")).toBe(true);
    expect(fieldsOn(b)).toContain("childFirstName");
    expect(fieldsOn(b)).not.toContain("placementWorkerName");
    // The placement worker fields are only there once the page has been redrawn for Foster Child.
    await b.submit({ relationship: "foster", placementDate: us(plan.placementDate!), placementWorkerName: "Marcus Bell", placementWorkerPhone: "4155550121", placementWorkerPhoneExt: "12" }, { action: "back" });
    expectPage(b, "additional");
    await b.submit({});
    expect(fieldsOn(b)).toContain("childFirstName");
    await b.submit({ relationship: "foster", placementDate: us(plan.placementDate!), placementWorkerName: "Marcus Bell", placementWorkerPhone: "4155550121", placementWorkerPhoneExt: "12" });
    expectPage(b, "proof");
    expect(draftOf(t).placementWorker).toMatchObject({ name: "Marcus Bell", phone: "4155550121", phoneExt: "12" });
    expect(draftOf(t).child).toEqual({});
    await b.submit({}, { action: "back" });
    expect(fieldsOn(b)).toContain("placementWorkerEmail");
    expect(fieldsOn(b)).not.toContain("childFirstName");
    expect(b.text("main")).toContain("Section 4 - Foster Care Bonding");
  });

  it("moves a draft between the two applications on the prescreening page without changing its address", async () => {
    const t = await startTrial("pfl-new-mother-transition");
    const b = t.browser;
    await loginAs(t, MAYA);
    await startPfl(t);
    expectPage(b, "prescreen");
    await b.submit({ motherBonding: "Y", receivedPregnancyDi: "Y" });
    expect(b.path).toBe("/DIAE/Pages/ExternalUser/PFLForm/InfoBeforeStartAndAfterFile.aspx");
    expect(b.text("main")).toContain("DE 2501FP");
    expect(draftOf(t).newMother).toBe(true);
    await b.submit({});
    await b.submit({ eSignature: true });
    expect(b.path).toBe("/DIAE/Pages/ExternalUser/PFLForm/NewMotherInitialQuestions.aspx");
  });

  it("ends on a Confirmation page that leads to the proof upload and back to SDI Online Home", async () => {
    const t = await startTrial("pfl-father-bonding");
    const b = t.browser;
    await loginAs(t, DANIEL);
    const claim = await filePfl(t, planOf(t), "birth_certificate");
    expect(b.h1()).toBe("Confirmation");
    expect(b.text("#main_lblConfirmationReceiptNumberValue")).toBe(claim.receiptNumber);
    await b.click("Attach my Proof of Relationship");
    expect(b.path).toBe(`/sdio/bonding-document/${claim.id}`);
    await b.goto("/DIAE/Pages/ExternalUser/PFLForm/PFLConfirmation.aspx");
    await b.click("SDI Online Home");
    expect(b.path).toBe("/DIAE/Pages/ExternalUser/ClaimantHome.aspx");
  });
});

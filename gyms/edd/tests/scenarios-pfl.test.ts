import { describe, expect, it } from "vitest";
import { gradeEpisode } from "../src/index.ts";
import type { PflBondingApplication } from "../src/domain/types.ts";
import type { DiPlan } from "../src/scenarios/di.ts";
import { DANIEL, LENA, MAYA } from "../src/scenarios/people.ts";
import { newMotherFlow, pflFlow } from "../src/sites/pfl.tsx";
import { fieldOf } from "../src/views/webforms.tsx";
import { startTrial, type TestBrowser, type Trial } from "./support/browser.ts";
import { expectPage, filePfl, fileNewMother, loginAs, pageKey, startPfl, uploadProof, us, userFile, type BondingPlan } from "./support/oracle.ts";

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

const EMPLOYMENT = { stateGovWorker: "N", shareWithEmployer: "Y", moreThanOneEmployer: "N", whyStopped: "bond" };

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

/** As above, with the plan's employer added, as far as the Bonding Certification page. */
async function atCertification(scenario = "pfl-father-bonding", persona = DANIEL) {
  const { t, plan, b } = await atEmployment(scenario, persona);
  await b.submit({ occupation: plan.occupation, ...EMPLOYMENT }, { action: "addEmployer" });
  await b.submit({ employerSearch: plan.employer.name.split(" ")[0]! }, { action: "search" });
  await b.click(plan.employer.name);
  await b.submit({ employerPhone: plan.employer.phone, employerLastDayWorked: us(plan.lastDayWorked) });
  if (pageKey(b) === "employer-address") await b.submit({}, { action: "yes" });
  await b.submit({});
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
    expect(b.all('main input[type="submit"]').length).toBeGreaterThan(0);
    expect(b.doc.querySelector("#main_cmdAddEmployer")?.getAttribute("name")).toBe("ctl00$main$cmdAddEmployer");
    expect(controls(b, "occupation")[0]?.getAttribute("name")).toBe("ctl00$main$frmPFLEmploymentInformation$prtOccupation$ctl00$txtValue");
  });

  it("asks for the other reason only after Other is chosen, and forgets it when the choice changes", async () => {
    const { t, plan, b } = await atEmployment();
    expect(fieldsOn(b)).not.toContain("whyStoppedOther");
    expect(redraws(b, "whyStopped")).toBe(true);
    // The second field is only there once the page has been redrawn for "Other".
    await b.submit({ occupation: plan.occupation, ...EMPLOYMENT, whyStopped: "other", whyStoppedOther: "Caring for a relative" }, { action: "addEmployer" });
    expectPage(b, "employer-search");
    expect(draftOf(t).whyStoppedOther).toBe("Caring for a relative");
    await b.submit({}, { action: "back" });
    expect(fieldsOn(b)).toContain("whyStoppedOther");
    await b.submit({ whyStopped: "bond" }, { action: "addEmployer" });
    expect(draftOf(t).whyStopped).toBe("bond");
    expect(draftOf(t).whyStoppedOther).toBeUndefined();
    await b.submit({}, { action: "back" });
    expect(fieldsOn(b)).not.toContain("whyStoppedOther");
  });

  it("finds employers by name, takes one typed by hand, and lists them with Delete only", async () => {
    const { t, plan, b } = await atEmployment();
    await b.submit({ occupation: plan.occupation, ...EMPLOYMENT });
    expect(b.invalid).toBe(true); // no employer yet
    expect(b.errors()).toContain("You must add at least one employer.");
    expect(b.all("#main_gvEmployers tr.GridEmptyRow td")).toEqual(["No Results Found"]);

    await b.submit({}, { action: "addEmployer" });
    expectPage(b, "employer-search");
    await b.submit({}, { action: "search" });
    expect(b.errors()).toEqual(["Employer Name is required."]);
    expect(b.has("#main_gvSearchResults")).toBe(false);
    await b.submit({ employerSearch: "Sierra" }, { action: "search" });
    // Two employers with close names: only one is his.
    expect(b.all("#main_gvSearchResults a").filter((name) => name.startsWith("Sierra")).length).toBeGreaterThanOrEqual(2);
    await b.click(plan.employer.name);
    expectPage(b, "employer-details");
    // A picked employer's name cannot be changed; its address comes filled in.
    expect(fieldsOn(b)).not.toContain("employerName");
    expect(b.text("main")).toContain(plan.employer.name);
    expect(controls(b, "employerLine1")[0]?.getAttribute("value")).toBe(plan.employer.address.split(", ")[0]);
    await b.submit({ employerPhone: plan.employer.phone, employerLastDayWorked: us(plan.lastDayWorked) });
    if (pageKey(b) === "employer-address") await b.submit({}, { action: "yes" });
    expectPage(b, "employment");

    await b.submit({}, { action: "addEmployer" });
    await b.submit({ employerSearch: "Brooks Woodworking" }, { action: "employerNotFound" });
    expectPage(b, "employer-details");
    expect(controls(b, "employerName")[0]?.getAttribute("value")).toBe("Brooks Woodworking");
    await b.submit({ employerLine1: "12 Elm St", employerCity: "Mountain View", employerState: "CA", employerZip: "94041", employerLastDayWorked: us(plan.lastDayWorked) });
    if (pageKey(b) === "employer-address") await b.submit({}, { action: "yes" });
    expectPage(b, "employment");
    expect(draftOf(t).employers.map((e) => e.name)).toEqual([plan.employer.name, "Brooks Woodworking"]);
    expect(b.all("#main_gvEmployers tr.GridHeader th")).toEqual(["Employer Name", "Employer Address", "Last Day of Work", "Action"]);
    expect(b.all("#main_gvEmployers a")).toEqual(["Delete", "Delete"]);

    await b.submit({}, { action: "delete:1" });
    expectPage(b, "employment");
    expect(draftOf(t).employers.map((e) => e.name)).toEqual([plan.employer.name]);
    await b.submit({});
    expectPage(b, "additional");
  });

  it("shows the US or the International address fields, whichever is chosen", async () => {
    const { t, plan, b } = await atEmployment();
    await b.submit({ occupation: plan.occupation, ...EMPLOYMENT }, { action: "addEmployer" });
    await b.submit({ employerSearch: "Maple Leaf Toys" }, { action: "employerNotFound" });
    expect(redraws(b, "employerAddressType")).toBe(true);
    expect(fieldsOn(b)).toContain("employerState");
    expect(fieldsOn(b)).not.toContain("employerCountry");
    // The State list shows the two-letter codes only and opens on CA.
    const state = controls(b, "employerState")[0]!;
    expect(state.querySelectorAll("option").map((o) => o.text).slice(0, 5)).toEqual(["AL", "AK", "AZ", "AR", "CA"]);
    expect(state.querySelector("option[selected]")?.getAttribute("value")).toBe("CA");

    // Country and State/Province are only there once the page has been redrawn for International.
    await b.submit({
      employerAddressType: "International",
      employerCountry: "Canada",
      employerLine1: "200 King St W",
      employerCity: "Toronto",
      employerProvince: "ON",
      employerZip: "M5H 3T4",
      employerPhone: "14165550100",
      employerPhoneInternational: true,
      employerLastDayWorked: us(plan.lastDayWorked),
    });
    expectPage(b, "employment");
    const [employer] = draftOf(t).employers;
    expect(employer).toMatchObject({ name: "Maple Leaf Toys", addressType: "International", phoneInternational: true });
    expect(employer!.address).toMatchObject({ country: "Canada", state: "ON", zip: "M5H 3T4" });
  });

  it("offers the USPS version of a typed employer address and takes Yes or No", async () => {
    const { t, plan, b } = await atEmployment();
    await b.submit({ occupation: plan.occupation, ...EMPLOYMENT }, { action: "addEmployer" });
    await b.submit({ employerSearch: "Brooks Woodworking" }, { action: "employerNotFound" });
    const typed = { employerLine1: "414 k st", employerCity: "sacramento", employerState: "CA", employerZip: "95814", employerLastDayWorked: us(plan.lastDayWorked) };
    await b.submit(typed);
    expectPage(b, "employer-address");
    expect(b.text("#main_lblEnteredAddress")).toBe("414 k st sacramento CA 95814");
    expect(b.text("#main_lblUpdatedAddress")).toMatch(/^414 K St Sacramento CA 95814 - \d{4}$/);
    expect(b.all('main input[type="submit"]').length).toBe(2);
    await b.submit({}, { action: "no" });
    expectPage(b, "employer-details");
    expect(draftOf(t).employers).toHaveLength(0);
    await b.submit({});
    await b.submit({}, { action: "yes" });
    expectPage(b, "employment");
    expect(draftOf(t).employers[0]).toMatchObject({ name: "Brooks Woodworking", addressStandardized: true });
    expect(draftOf(t).employers[0]!.address.line1).toBe("414 K St");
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
    expect(b.path).toBe("/sdio/home");
  });
});

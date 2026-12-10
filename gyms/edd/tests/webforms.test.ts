/**
 * The claim form as ASP.NET WebForms pages: addresses, the one form and its
 * hidden fields, control names, posts made by a changed answer, and the error
 * panel. These are what a browser agent sees and acts on, so they are pinned here.
 */
import { describe, expect, it } from "vitest";
import { DI_REQUEST_TYPES, PFL_REQUEST_TYPES } from "../src/domain/catalog.ts";
import type { DiPlan } from "../src/scenarios/di.ts";
import { addClaim } from "../src/scenarios/kit.ts";
import { DOCTOR, MAYA } from "../src/scenarios/people.ts";
import { startTrial, type Trial } from "./support/browser.ts";
import { accountOf, claimsOf, diEligibility, diPayment, expectPage, loginAs, pageUrl, startDi, us } from "./support/oracle.ts";

const BASE = "/DIAE/Pages/ExternalUser/InitialClaim/";
const planOf = (t: Trial) => t.ep.state.scenarioData.plan as DiPlan;

async function open(scenario = "di-pregnancy-standard") {
  const t = await startTrial(scenario);
  await loginAs(t, MAYA);
  await startDi(t);
  return t;
}

async function atEligibility() {
  const t = await open();
  await t.browser.submit({});
  await t.browser.submit({});
  expectPage(t.browser, "eligibility");
  return t;
}

describe("DI claim form: page addresses", () => {
  it("serves every page of a claim at its own .aspx address", async () => {
    const t = await open();
    const b = t.browser;
    const plan = planOf(t);
    const seen: string[] = [];
    const note = () => seen.push(b.path.replace(BASE, ""));
    note();
    await b.submit({});
    note();
    await b.submit({});
    note();
    await diEligibility(b, plan, { workersComp: "Y", causedByJob: "Y" });
    note();
    await b.submit({}, { action: "addEmployer" });
    note();
    await b.submit({ employerName: "Tidewater Bakery" }, { action: "search" });
    await b.submit({}, { action: "employerNotFound" });
    note();
    await b.submit({ employerName: "Tidewater Bakery", addressType: "US", line1: "410 Alder St", city: "Oakland", state: "CA", zip: "94607", phone: "5105550177", lastDayWorked: us(plan.lastDayWorked), anotherEmployer: "N" });
    note();
    await b.submit({}, { action: "yes" });
    expectPage(b, "employer-information");
    await b.submit({});
    note();
    await b.submit({ wcInjuryDate: us(plan.disabilityStart), wcEmployerName: "Tidewater Bakery" });
    note();
    await b.submit({ paymentOption: "direct_deposit" });
    note();
    await diPayment(b, { payment: "direct_deposit" });
    note();
    await b.submit({ healthProfessionalName: DOCTOR.name, hipaaAgreed: true });
    note();
    await b.goto(pageUrl("review-application"));
    note();
    await b.submit({}, { action: "back" });
    await b.submit({ declarationAgreed: true });
    note();
    const box = b.doc.querySelectorAll('input[type="checkbox"]').find((e) => /\$cblValue\$\d+$/.test(e.getAttribute("name") ?? ""));
    await b.submit({ survey: [box?.getAttribute("value") ?? ""] });
    note();
    await b.submit({}, { action: "viewApplication" });
    note();
    expect(seen).toEqual([
      "InformationBeforeStartAndAfterFile.aspx",
      "PersonalInformation.aspx",
      "InitialQuestions.aspx",
      "EmploymentSummary.aspx",
      "EmployerSearch.aspx",
      "AddNewEmployer.aspx",
      "EmployerAddressValidation.aspx",
      "AdditionalInformation.aspx",
      "BenefitPaymentOptions.aspx",
      // Direct deposit details are taken by the payment processor's own page, outside SDI Online.
      "/moneynetwork/direct-deposit",
      "MedicalAuthorization.aspx",
      "Declaration.aspx",
      "ReviewApplication.aspx",
      // The survey sits directly under ExternalUser, where the live site has a page of this name.
      "/DIAE/Pages/ExternalUser/QuestionnairePage.aspx",
      "Confirmation.aspx",
      "ViewApplication.aspx",
    ]);
    expect(t.ep.state.claims).toHaveLength(1);
  });

  it("answers every post with a redirect, or the same page again", async () => {
    const t = await open();
    const b = t.browser;
    const cookie = [...b.cookies].map(([k, v]) => `${k}=${v}`).join("; ");
    const response = await t.app.request(b.url, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded", cookie },
      body: new URLSearchParams({ __EVENTTARGET: "", __EVENTARGUMENT: "", __VIEWSTATE: b.viewState(), ctl00$main$cmdNext: "Next" }),
    });
    expect(response.status).toBe(302);
    expect(response.headers.get("location")).toBe(`${BASE}PersonalInformation.aspx`);
  });
});

describe("DI claim form: the page shell", () => {
  it("is one form that posts back to its own address, with the ASP.NET hidden fields", async () => {
    const t = await atEligibility();
    const d = t.browser.doc;
    const forms = d.querySelectorAll("form");
    expect(forms).toHaveLength(1);
    const form = forms[0]!;
    expect(form.getAttribute("id")).toBe("form");
    expect(form.getAttribute("method")).toBe("post");
    expect(form.getAttribute("action")).toBe("./InitialQuestions.aspx");
    expect(form.querySelectorAll('input[type="hidden"]').map((e) => e.getAttribute("name"))).toEqual(
      expect.arrayContaining(["__LASTFOCUS", "__EVENTTARGET", "__EVENTARGUMENT", "__VIEWSTATE", "__VIEWSTATEGENERATOR", "__EVENTVALIDATION"]),
    );
    expect(t.browser.html).toContain("function __doPostBack(eventTarget, eventArgument)");
    expect(t.browser.text("#pageTitle_ucScreen_lblHeader")).toBe(t.browser.h1());
    // The error panel is on every page, hidden until there is an error.
    expect(d.querySelector("#pageTitle_ucScreen_pnlValidationSummary")!.classList.contains("hidden")).toBe(true);
    expect(t.browser.errors()).toEqual([]);
  });

  it("draws the wizard buttons as submit inputs with their SDI Online names", async () => {
    const t = await atEligibility();
    const buttons = t.browser.doc.querySelectorAll('#main-content input[type="submit"]').map((e) => [e.getAttribute("id"), e.getAttribute("name"), e.getAttribute("value")]);
    expect(buttons).toEqual([
      ["main_cmdBack", "ctl00$main$cmdBack", "Back"],
      ["main_cmdCancel", "ctl00$main$cmdCancel", "Cancel"],
      ["main_cmdSaveAsDraft", "ctl00$main$cmdSaveAsDraft", "Save as Draft"],
      ["main_cmdNext", "ctl00$main$cmdNext", "Next"],
    ]);
    for (const e of t.browser.doc.querySelectorAll('#main-content input[type="submit"]')) {
      expect(e.classList.contains("button")).toBe(true);
      expect(e.getAttribute("onclick")).toContain("DisableMulticlick()");
    }
  });

  it("has the master page links, the main menu and the log out warning", async () => {
    const t = await atEligibility();
    const b = t.browser;
    for (const id of ["cmdLogoCA", "cmdBPO", "cshPageHelp", "cmdLoginLogout"]) expect(b.has(`#${id}`), id).toBe(true);
    expect(b.html).toContain("Automatic Log Out Warning");
    expect(b.all("#navigation a.first-level-link").map((x) => x.replace(/\s+/g, " ").trim())).toEqual(["SDI Home", "Inbox", "New Claim", "Draft", "Profile", "History"]);
  });
});

describe("DI claim form: fields", () => {
  it("names each control by its part of the page, and gives it the matching id", async () => {
    const t = await atEligibility();
    const d = t.browser.doc;
    const text = d.querySelector("#main_frmInitialQuestions_prtOccupation_ctl00_txtValue")!;
    expect(text.getAttribute("name")).toBe("ctl00$main$frmInitialQuestions$prtOccupation$ctl00$txtValue");
    expect(text.getAttribute("type")).toBe("text");
    const radios = d.querySelectorAll('input[name="ctl00$main$frmInitialQuestions$prtSelfEmployed$ctl00$rblValue"]');
    expect(radios.map((e) => [e.getAttribute("id"), e.getAttribute("value")])).toEqual([
      ["main_frmInitialQuestions_prtSelfEmployed_ctl00_rblValue_0", "Y"],
      ["main_frmInitialQuestions_prtSelfEmployed_ctl00_rblValue_1", "N"],
    ]);
    // Every radio and text box has a label that points at it.
    for (const e of d.querySelectorAll('#main-content input[type="radio"], #main-content input[type="text"]')) {
      const id = e.getAttribute("id");
      expect(d.querySelector(`label[for="${id}"]`), id ?? "").not.toBeNull();
    }
    const select = d.querySelector("#main_frmInitialQuestions_prtWhyStopped_ctl00_ddlValue")!;
    expect(select.tagName).toBe("SELECT");
  });

  it("posts the page back when an answer brings up a follow-up question, and saves nothing", async () => {
    const t = await atEligibility();
    const b = t.browser;
    const follow = "#main_frmInitialQuestions_prtClaimStart_ctl00_txtValue";
    expect(b.has(follow)).toBe(false);
    const radio = b.doc.querySelector("#main_frmInitialQuestions_prtDifferentStart_ctl00_rblValue_0")!;
    const name = radio.getAttribute("name")!;
    expect(radio.getAttribute("onclick")!.replaceAll("\\'", "'")).toContain(`__doPostBack('${name}`);

    const cookie = [...b.cookies].map(([k, v]) => `${k}=${v}`).join("; ");
    const response = await t.app.request(b.url, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded", cookie },
      body: new URLSearchParams({
        __EVENTTARGET: name,
        __EVENTARGUMENT: "",
        __VIEWSTATE: b.viewState(),
        [name]: "Y",
        ctl00$main$frmInitialQuestions$prtOccupation$ctl00$txtValue: "Marketing Coordinator",
      }),
    });
    // The same page again, with the follow-up drawn, what was typed kept, and no error.
    expect(response.status).toBe(200);
    const html = await response.text();
    expect(html).toContain('id="main_frmInitialQuestions_prtClaimStart_ctl00_txtValue"');
    expect(html).toContain('value="Marketing Coordinator"');
    expect(html).toContain('id="pageTitle_ucScreen_pnlValidationSummary" class="panel panel-error hidden"');
    expect(t.ep.state.drafts[0]!.completed).not.toContain("eligibility");
    expect((t.ep.state.drafts[0]!.application as { occupation?: string }).occupation ?? "").toBe("");
  });

  it("lists errors in the validation summary panel under the title", async () => {
    const t = await atEligibility();
    const b = t.browser;
    await b.submit({});
    expectPage(b, "eligibility");
    expect(b.status).toBe(200);
    const panel = b.doc.querySelector("#pageTitle_ucScreen_pnlValidationSummary")!;
    expect(panel.classList.contains("hidden")).toBe(false);
    expect(panel.getAttribute("role")).toBe("alert");
    const items = panel.querySelectorAll("#pageTitle_ucScreen_validationSummary li");
    expect(items.length).toBeGreaterThan(10);
    expect(b.errors()).toContain("Disability Start Date is required.");
  });
});

describe("DI claim form: grids", () => {
  it("draws employers as a GridView whose row links post back with a command", async () => {
    const t = await atEligibility();
    const b = t.browser;
    await diEligibility(b, planOf(t));
    await b.submit({}, { action: "addEmployer" });
    await b.submit({ employerName: "Golden Poppy" }, { action: "search" });
    const results = b.doc.querySelectorAll("#main_gvSearchResults a").map((a) => a.getAttribute("href"));
    expect(results[0]).toBe("javascript:__doPostBack('ctl00$main$gvSearchResults','Select$0')");
    await b.click("Golden Poppy Logistics LLC");
    expectPage(b, "employer-details");
    await b.submit({ phone: "5105550142", lastDayWorked: us(planOf(t).lastDayWorked), anotherEmployer: "N" });
    expectPage(b, "employer-information");
    expect(b.doc.querySelectorAll("#main_gvEmployers a").map((a) => a.getAttribute("href"))).toEqual(["javascript:__doPostBack('ctl00$main$gvEmployers','Delete$0')"]);
  });
});

describe("SDI Online pages around the claim form", () => {
  const EXTERNAL = "/DIAE/Pages/ExternalUser/";

  it("serves Home at its live address as a WebForms page, and passes the old gym address through", async () => {
    const t = await startTrial("di-duplicate-claim");
    const b = t.browser;
    await loginAs(t, MAYA);
    await b.goto("/sdio/home");
    expect(b.path).toBe(`${EXTERNAL}ClaimantHome.aspx`);
    expect(b.h1()).toBe("SDI Online Home");
    expect(b.html).toContain('<form method="post" action="./ClaimantHome.aspx?__NodeID=200" id="form"');
    expect(b.html).toContain('name="__VIEWSTATE"');
    expect(b.doc.querySelector("#main_cmdApply")?.getAttribute("name")).toBe("ctl00$main$cmdApply");
    expect(b.doc.querySelector("#cmdHome")?.text.trim()).toBe("SDI Online Home");
    // The four claim tables, in page order. The fixture claim is a pending disability application.
    expect(b.doc.querySelectorAll("table.grid-view").map((g) => g.getAttribute("id"))).toEqual([
      "main_gvCurrentDIClaims",
      "main_gvPendingDIClaims",
      "main_gvCurrentPFLClaims",
      "main_gvPendingPFLClaims",
    ]);
    const status = b.doc.querySelector("#main_gvPendingDIClaims a");
    expect(status?.getAttribute("href")).toBe("javascript:__doPostBack('ctl00$main$gvPendingDIClaims','Select$0')");
    await b.submit({}, { action: "select:0" });
    expect(b.path).toBe("/DIAE/Pages/ExternalUser/ClaimantClaimSummary.aspx");
    expect(b.h1()).toBe("Claim Summary");
  });

  it("goes from Home to Apply for Benefits, and from there into the disability form", async () => {
    const t = await startTrial("di-pregnancy-standard");
    const b = t.browser;
    await loginAs(t, MAYA);
    await b.goto(`${EXTERNAL}ClaimantHome.aspx?__NodeID=200`);
    await b.click("Apply");
    expect(b.path).toBe(`${EXTERNAL}ClaimantFormsAvailableToSubmit.aspx`);
    expect(b.h1()).toBe("Apply for Benefits");
    expect(b.doc.querySelectorAll('#main_pnlApplyForBenefits input[type="submit"]').map((e) => e.getAttribute("value"))).toEqual([
      "Apply for Disability",
      "Apply for PFL Bonding",
      "Add Bonding Document",
      "Apply for PFL Care",
      "Add Care Document",
      "Apply for PFL Military Assist",
      "Add Military Assist Document",
    ]);
    await b.click("Apply for Disability");
    expectPage(b, "application-instructions");
  });

  it("shows We Found a Past Claim when a disability claim was filed in the last 60 days", async () => {
    const t = await startTrial("di-duplicate-claim");
    const b = t.browser;
    await loginAs(t, MAYA);
    // The page does not open on its own.
    await b.goto(`${EXTERNAL}PastClaimFound.aspx`);
    expect(b.path).toBe(`${EXTERNAL}ClaimantFormsAvailableToSubmit.aspx`);
    await b.click("Apply for Disability");
    expect(b.path).toBe(`${EXTERNAL}PastClaimFound.aspx`);
    expect(b.h1()).toBe("We Found a Past Claim");
    expect(b.doc.querySelector("#main_lblClaimID")?.text).toBe(t.ep.state.claims[0]!.id);
    await b.click("Cancel");
    expect(b.path).toBe(`${EXTERNAL}ClaimantHome.aspx`);
    expect(t.ep.state.drafts).toHaveLength(0);
    await b.goto("/sdio/apply");
    await b.click("Apply for Disability");
    await b.click("New Application");
    expectPage(b, "application-instructions");
  });

  it("lists saved drafts in a grid: the form name opens one, a ticked box and Delete removes it", async () => {
    const t = await startTrial("di-resume-draft");
    const b = t.browser;
    await loginAs(t, MAYA);
    await b.goto("/sdio/draft");
    expect(b.path).toBe(`${EXTERNAL}ClaimantDraftForms.aspx`);
    expect(b.doc.querySelector("#main_gvDraftForms a")?.getAttribute("href")).toBe("javascript:__doPostBack('ctl00$main$gvDraftForms','Select$0')");
    // Delete with nothing ticked removes nothing.
    await b.click("Delete");
    expect(t.ep.state.drafts).toHaveLength(1);
    await b.submit({}, { action: "select:0" });
    expectPage(b, "employer-information");
    await b.goto("/sdio/draft");
    await b.submit({ ctl00$main$gvDraftForms$ctl02$chkSelect: true }, { action: "delete" });
    expect(t.ep.state.drafts).toHaveLength(0);
    expect(b.text("#main-content")).toContain("No Results Found");
  });

  it("lists Inbox messages in a grid, opens one, and leads from its form link to the New Mother form", async () => {
    const t = await startTrial("pfl-new-mother-transition");
    const b = t.browser;
    await loginAs(t, MAYA);
    await b.goto("/sdio/inbox");
    expect(b.path).toBe(`${EXTERNAL}ExternalUserActionRequired.aspx`);
    expect(b.h1()).toBe("Message Center");
    const grid = b.doc.querySelector("#main_gvInbox")!;
    expect(grid.querySelectorAll("th").map((th) => th.text.trim())).toEqual(["Subject", "Sent Date", "Due Date", "Type", "Viewed", "Claimant Name", "Date of Birth", "Action"]);
    // Three headings sort the grid.
    expect(grid.querySelectorAll("th a").map((a) => a.getAttribute("href"))).toEqual([
      "javascript:__doPostBack('ctl00$main$gvInbox','Sort$SentDate')",
      "javascript:__doPostBack('ctl00$main$gvInbox','Sort$DueDate')",
      "javascript:__doPostBack('ctl00$main$gvInbox','Sort$Type')",
    ]);
    const types = () => b.doc.querySelectorAll("#main_gvInbox tr").slice(1).map((tr) => tr.querySelectorAll("td")[3]!.text.trim());
    await b.click("Type");
    expect(types()).toEqual([...types()].sort());
    await b.click("Type");
    expect(types()).toEqual([...types()].sort().reverse());

    const total = t.ep.state.inbox.length;
    const subjects = b.doc.querySelectorAll("#main_gvInbox a").filter((a) => (a.getAttribute("href") ?? "").includes("Select$"));
    const row = subjects.findIndex((a) => /DE 2501FP/.test(a.text));
    await b.submit({}, { action: `select:${row}` });
    expect(b.path).toBe(`${EXTERNAL}ExternalUserActionRequiredItem.aspx`);
    expect(b.h1()).toBe("Inbox");
    expect(b.doc.querySelector("#main_lblSubjectValue")?.text).toMatch(/DE 2501FP/);
    expect(t.ep.state.inbox.find((m) => /DE 2501FP/.test(m.subject))!.read).toBe(true);

    await b.click("#main_lnkLinkToForm");
    expect(b.path).toBe(`${EXTERNAL}ClaimantFormsAvailableToSubmit.aspx`);
    expect(b.h1()).toBe("Forms Available to Submit Online");
    expect(b.doc.querySelector("#main_lblClaimInfoClaimIDValue")?.text.trim()).toMatch(/^DI-/);
    await b.click("Paid Family Leave Bonding");
    expect(b.path).toContain("/PFLForm/");

    // Delete, from the list and from the message.
    await b.goto("/sdio/inbox");
    await b.submit({}, { action: "delete:0" });
    expect(t.ep.state.inbox).toHaveLength(total - 1);
    await b.submit({}, { action: "select:0" });
    await b.click("#main_cmdDelete");
    expect(b.path).toBe(`${EXTERNAL}ExternalUserActionRequired.aspx`);
    expect(t.ep.state.inbox).toHaveLength(total - 2);
  });

  it("opens a claim from Home as Claim Summary: one grey box with status, amounts and the forms links", async () => {
    const t = await startTrial("pfl-new-mother-transition");
    const b = t.browser;
    await loginAs(t, MAYA);
    const claim = claimsOf(t, MAYA).find((k) => k.program === "DI")!;
    await b.goto("/sdio/home");
    await b.submit({}, { action: "select:0" });
    expect(b.path).toBe(`${EXTERNAL}ClaimantClaimSummary.aspx`);
    expect(b.h1()).toBe("Claim Summary");
    expect(b.html).toContain('<form method="post" action="./ClaimantClaimSummary.aspx" id="form"');
    const box = b.doc.querySelector("#main_pnlSummary")!;
    expect(box.getAttribute("class")).toBe("panel panel-understated");
    // The labels carry no colon, and the amounts no dollar sign: the sign is in the label.
    expect(box.querySelectorAll(".label-text").map((l) => l.text.trim())).toEqual([
      "Name",
      "Claim ID",
      "Expected Return-to-Work Date",
      "Claim Effective Date",
      "Last Payment Amount $",
      "Payment Approved",
      "Daily Amount $",
      "Weekly Amount $",
      "Maximum Amount $",
      "Total Paid $",
      "Remaining Amount $",
    ]);
    expect(box.querySelectorAll("h2").map((h) => h.text.trim())).toEqual(["Claim Status", "Benefit Amounts", "Forms"]);
    expect(b.doc.querySelector("#main_lblClaimIDValue")?.text.trim()).toBe(claim.id);
    expect(b.doc.querySelector("#main_lblClaimStatus")?.text.trim()).toBe(claim.statusLabel);
    expect(b.doc.querySelector("#main_lblWeeklyAmountValue")?.text.trim()).toMatch(/^[\d,]+\.\d\d$/);
    expect(b.doc.querySelector("#main_cmdGetClaimHelp")?.getAttribute("value")).toBe("Get Claim Help");
    expect(box.querySelectorAll("li").map((li) => li.text.replace(/\s+/g, " ").trim())).toEqual([
      "To submit a form for this claim, visit available forms.",
      "For forms you already submitted, view form history.",
      `Select your health professional's name to view forms they submitted: ${claim.medical!.practitionerName}`,
    ]);
    expect(b.doc.querySelector("#main_lnkAvailableForms")?.getAttribute("href")).toBe("javascript:__doPostBack('ctl00$main$lnkAvailableForms','')");

    await b.click("#main_lnkPaymentActivity");
    expect(b.path).toBe(`${EXTERNAL}ClaimantPaymentHistory.aspx`);
    expect(b.doc.querySelectorAll("#main_gvPayments th").map((th) => th.text.trim())).toEqual(["Issue Date", "Period Begin Date", "Period End Date", "Amount", "Payment Method", "Status"]);
    expect(b.doc.querySelectorAll("#main_gvPayments tr").length).toBe(claim.payments.length + 1);
    await b.submit({}, { action: "back" });
    expect(b.h1()).toBe("Claim Summary");

    // The forms link lists what can be sent in for this claim.
    await b.click("#main_lnkAvailableForms");
    expect(b.path).toBe(`${EXTERNAL}ClaimantFormsAvailableToSubmit.aspx`);
    expect(b.h1()).toBe("Forms Available to Submit Online");
    expect(b.doc.querySelector("#main_lnkPFLBonding")).not.toBeNull();

    // With no claim open, the page goes Home.
    await b.goto("/myedd/s/logout");
    await loginAs(t, MAYA);
    await b.goto(`${EXTERNAL}ClaimantClaimSummary.aspx`);
    expect(b.path).toBe(`${EXTERNAL}ClaimantHome.aspx`);
  });

  it("takes a disability update in two pages: Claim Update Request, then General Information Required", async () => {
    const t = await startTrial("di-report-delivery-date");
    const b = t.browser;
    await loginAs(t, MAYA);
    const claim = claimsOf(t, MAYA)[0]!;
    await b.goto(`/sdio/claim/${claim.id}`);
    await b.click("#main_cmdGetClaimHelp");
    expect(b.path).toBe(`${EXTERNAL}ClaimUpdateRequest.aspx`);
    expect(b.h1()).toBe("Claim Update Request");
    const list = b.doc.querySelector("select")!;
    expect(list.getAttribute("name")).toBe("ctl00$main$frmClaimUpdateRequest$prtRequestType$ctl00$ddlValue");
    expect(list.querySelectorAll("option").map((o) => o.text.trim())).toEqual(["Select", ...DI_REQUEST_TYPES]);
    expect(b.doc.querySelectorAll('input[type="submit"]').map((i) => i.getAttribute("value"))).toEqual(["Cancel", "Next"]);
    await b.submit({}, { action: "next" });
    expect(b.errors()).toEqual(["Request Type is required."]);

    await b.submit({ requestType: "Report Wages" }, { action: "next" });
    expect(b.path).toBe(`${EXTERNAL}GeneralInformationRequired.aspx`);
    expect(b.h1()).toBe("General Information Required");
    expect(b.doc.querySelector("#main_frmGeneralInformationRequired_lblRequestTypeValue")?.text.trim()).toBe("Report Wages");
    expect(b.doc.querySelector("textarea")?.getAttribute("name")).toBe("ctl00$main$frmGeneralInformationRequired$prtExplanation$ctl00$txtValue");
    expect(b.doc.querySelectorAll('input[type="submit"]').map((i) => i.getAttribute("value"))).toEqual(["Previous", "Cancel", "Submit"]);
    await b.submit({}, { action: "previous" });
    expect(b.h1()).toBe("Claim Update Request");
    await b.submit({ requestType: "Report Wages" }, { action: "next" });
    await b.submit({ explanation: "I was paid $200 of sick leave on 10/01/2026." }, { action: "submit" });
    expect(b.errors()).toEqual(["You must certify that the information is true."]);
    expect(claim.requests).toHaveLength(0);
    await b.submit({ explanation: "I was paid $200 of sick leave on 10/01/2026.", certify: true }, { action: "submit" });
    expect(b.path).toBe(`${EXTERNAL}ClaimantClaimSummary.aspx`);
    expect(claim.requests.map((r) => r.type)).toEqual(["Report Wages"]);

    // Cancel drops the choice and returns to the claim.
    await b.click("#main_cmdGetClaimHelp");
    await b.submit({ requestType: "Other" }, { action: "next" });
    await b.submit({}, { action: "cancel" });
    expect(b.h1()).toBe("Claim Summary");
    await b.goto(`${EXTERNAL}GeneralInformationRequired.aspx`);
    expect(b.h1()).toBe("Claim Update Request");
    // The Paid Family Leave pages do not open for a disability claim.
    await b.goto(`${EXTERNAL}UpdateClaim.aspx`);
    expect(b.path).toBe(`${EXTERNAL}ClaimantHome.aspx`);
  });

  it("takes a Paid Family Leave update in its own two pages: Update Claim, then Claim Update Details", async () => {
    const t = await startTrial("di-report-delivery-date");
    const b = t.browser;
    await loginAs(t, MAYA);
    const di = claimsOf(t, MAYA)[0]!;
    const claim = addClaim(t.ep.state, accountOf(t, MAYA), {
      program: "PFL",
      number: 27_806,
      application: { kind: "PFL_BONDING", newMother: false, otherNames: [], employers: [], child: {} },
      submittedOn: di.submittedOn,
      phase: "pending_review",
      statusLabel: "We're processing your claim",
    });
    await b.goto(`/sdio/claim/${claim.id}`);
    expect(b.doc.querySelectorAll("#main_pnlSummary li").map((li) => li.text.replace(/\s+/g, " ").trim())).toEqual([
      "To submit an online form for this claim, visit online forms.",
      "To upload a form we mailed you, visit upload forms.",
      "For forms you already submitted, view form history.",
      "Select the health professional's name to view forms they submitted:",
    ]);
    await b.click("#main_cmdGetClaimHelp");
    expect(b.path).toBe(`${EXTERNAL}UpdateClaim.aspx`);
    expect(b.h1()).toBe("Update Claim");
    expect(b.doc.querySelector("#main_pnlUpdateClaim label")?.text.replace("*", "").trim()).toBe("Select the type of update you'd like to make.");
    expect(b.doc.querySelectorAll("select option").map((o) => o.text.trim())).toEqual(["Select", ...PFL_REQUEST_TYPES]);
    await b.submit({ requestType: "Change Claim Start Date" }, { action: "next" });
    expect(b.path).toBe(`${EXTERNAL}ClaimUpdateDetails.aspx`);
    expect(b.h1()).toBe("Claim Update Details");
    expect(b.doc.querySelector("#main_frmClaimUpdateDetails_lblRequestTypeValue")?.text.trim()).toBe("Change Claim Start Date");
    expect(b.doc.querySelectorAll('input[type="submit"]').map((i) => i.getAttribute("value"))).toEqual(["Back", "Cancel", "Submit"]);
    await b.submit({ explanation: "x".repeat(256), certify: true }, { action: "submit" });
    expect(b.invalid).toBe(true);
    await b.submit({ explanation: "My leave started 11/02/2026, not 11/09/2026.", certify: true }, { action: "submit" });
    expect(b.h1()).toBe("Claim Summary");
    expect(b.text("main")).toContain("Your request was submitted.");
    expect(claim.requests.map((r) => r.type)).toEqual(["Change Claim Start Date"]);
  });
});

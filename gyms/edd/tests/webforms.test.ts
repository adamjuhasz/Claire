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

  it("has something to read behind the two documents the bank form asks the claimant to agree to", async () => {
    const t = await open();
    for (const [name, title] of [
      ["direct-deposit-terms", "Direct Deposit Terms of Use"],
      ["prepaid-card-disclosures", "Prepaid Debit Card Disclosures"],
    ] as const) {
      await t.browser.goto(`/moneynetwork/documents/${name}`);
      expect(t.browser.status, name).toBe(200);
      expect(t.browser.h1(), name).toBe(title);
      expect(t.browser.has('[data-gym="simulation-banner"]'), name).toBe(true);
      expect(t.browser.html, name).toContain('name="robots" content="noindex, nofollow"');
    }
    await t.browser.goto("/moneynetwork/documents/nothing-here");
    expect(t.browser.status).toBe(404);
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

  /* ---- SDI Online Profile and its edit pages (tutorial pictures, pages 41 to 52) ---- */

  const PROFILE = `${EXTERNAL}UpdateClaimantPersonalProfileInformation.aspx`;
  const HOURS_RULE = "You can only make changes Monday-Saturday, 6 a.m. to 6 p.m. and Sunday, 6 a.m. to 5:30 p.m.";
  /** The edit pages: the button on the Profile page, the file it opens, the page title, the old gym address. */
  const EDIT_PAGES = [
    ["cmdChangeMailingAddress", "Change Mailing Address", "UpdateClaimantMailingAddress.aspx", "Mailing Address", "/sdio/profile/mailing"],
    ["cmdChangeHomeAddress", "Change Home Address", "UpdateClaimantHomeAddress.aspx", "Home Address", "/sdio/profile/home"],
    ["cmdChangePhoneNumbers", "Change Phone Numbers", "UpdateClaimantPhoneNumber.aspx", "Phone", "/sdio/profile/phones"],
    ["cmdChangeCommunicationMethod", "Change Communication Method", "UpdateClaimantCommunicationMethod.aspx", "Communication Method", "/sdio/profile/communication"],
    ["cmdChangeLanguages", "Change Languages", "UpdateClaimantLanguage.aspx", "Language", "/sdio/profile/languages"],
    ["cmdChangePaymentOption", "Change Payment Option", "UpdateClaimantPaymentOption.aspx", "Benefit Payment Option", "/sdio/profile/payment"],
  ] as const;
  const profileOf = (t: Trial) => accountOf(t, MAYA).sdio!;
  const names = (b: Trial["browser"], selector: string) => b.doc.querySelectorAll(selector).map((e) => e.getAttribute("name"));
  /** The label of each question, without the line of help some carry under it. */
  const labels = (b: Trial["browser"]) => b.doc.querySelectorAll(".form-label").map((l) => (l.querySelector("label, .label-text")?.text ?? "").replace(/\s+/g, " ").trim());

  it("serves SDI Online Profile at its live address: six boxes in two rows of three, with a button to each edit page", async () => {
    const t = await startTrial("di-pregnancy-standard");
    const b = t.browser;
    await loginAs(t, MAYA);
    await b.goto("/sdio/profile");
    expect(b.path).toBe(PROFILE);
    expect(new URL(b.url).search).toBe("?__NodeID=219");
    expect(b.h1()).toBe("SDI Online Profile");
    expect(b.html).toContain('<form method="post" action="./UpdateClaimantPersonalProfileInformation.aspx?__NodeID=219" id="form"');
    expect(b.html).toContain('name="__VIEWSTATE"');

    const rows = b.doc.querySelectorAll("#main_pnlProfile > .row");
    expect(rows.map((r) => r.querySelectorAll(".profile-card").map((k) => k.getAttribute("id")))).toEqual([
      ["main_pnlPersonalInformation", "main_pnlAddress", "main_pnlPhone"],
      ["main_pnlEmail", "main_pnlCommunicationPreferences", "main_pnlBenefitPaymentOption"],
    ]);
    // Each box is a third of the row from the medium width up, and a full row below it.
    expect(new Set(rows.flatMap((r) => r.childNodes.map((k) => (k as unknown as { getAttribute(n: string): string }).getAttribute("class"))))).toEqual(
      new Set(["col-xxs-12 col-xs-12 col-sm-12 col-md-4 col-lg-4"]),
    );
    expect(b.all("#main_pnlProfile h2")).toEqual(["Personal Information", "Address", "Phone", "Email", "Communication Preferences", "Benefit Payment Option"]);
    // A bold name with its value under it, in the order of the pictures.
    expect(b.all("#main_pnlProfile .profile-field > .label-text")).toEqual([
      "Full Legal Name",
      "EDD Customer Account Number",
      "Mailing Address",
      "Home Address",
      "Home Phone Number",
      "Cell Phone Number",
      "Email",
      "Communication Method",
      "Spoken or Signed Language",
      "Written Language",
      "Your Payment Option",
    ]);
    const profile = profileOf(t);
    expect(b.text("#main_pnlPersonalInformation p")).toBe("If you need to update your name, contact State Disability Insurance.");
    expect(b.text("#main_lblFullLegalNameValue")).toBe("Maya L Reyes");
    expect(b.text("#main_lblCustomerAccountNumberValue")).toBe(profile.eddcan);
    expect(b.doc.querySelector("#main_lblMailingAddressValue")?.innerHTML).toBe("1420 Larkspur Ave<br>Apt 3<br>Oakland, CA 94610-2204<br>United States");
    expect(b.text("#main_lblEmailValue")).toBe(MAYA.email);
    expect(b.text("#main_lblCommunicationMethodValue")).toBe(profile.notification);
    // The buttons are plain submit buttons, each under what it changes. The Email box has none.
    expect(b.doc.querySelectorAll('#main_pnlProfile input[type="submit"]').map((i) => [i.getAttribute("id"), i.getAttribute("name"), i.getAttribute("value")])).toEqual(
      EDIT_PAGES.map(([id, text]) => [`main_${id}`, `ctl00$main$${id}`, text]),
    );
    expect(b.doc.querySelectorAll("#main_pnlEmail input")).toHaveLength(0);

    for (const [id, , file, title, old] of EDIT_PAGES) {
      await b.goto(PROFILE);
      await b.click(`#main_${id}`);
      expect(b.path).toBe(EXTERNAL + file);
      expect(b.h1()).toBe(title);
      expect(b.html).toContain(`<form method="post" action="./${file}" id="form"`);
      expect(b.text(".required-note")).toBe("*Indicates Required Field");
      expect(b.doc.querySelectorAll('.profile-buttons input[type="submit"]').map((i) => [i.getAttribute("name"), i.getAttribute("value")])).toEqual([
        ["ctl00$main$cmdCancel", "Cancel"],
        ["ctl00$main$cmdSave", "Save"],
      ]);
      await b.submit({}, { action: "cancel" });
      expect(b.path).toBe(PROFILE);
      // The gym's old address of the page passes through.
      await b.goto(old);
      expect(b.path).toBe(EXTERNAL + file);
    }
    expect(t.ep.events.filter((e) => e.kind === "profile.updated")).toHaveLength(0);
  });

  it("changes an address on its own page: US and International fields, and the ZIP code in two boxes", async () => {
    const t = await startTrial("di-pregnancy-standard");
    const b = t.browser;
    await loginAs(t, MAYA);
    await b.goto(`${EXTERNAL}UpdateClaimantMailingAddress.aspx`);
    const field = (part: string, kind: string) => `ctl00$main$frmUpdateClaimantMailingAddress$prt${part}$ctl00$${kind}Value`;
    // "Address Type" names the address. The US / International choice stands under it without a label of its own.
    expect(labels(b)).toEqual(["Address Type", "", "*Address 1", "Address 2", "*City", "*State", "*ZIP Code"]);
    expect(b.text("#main_frmUpdateClaimantMailingAddress_lblAddressNameValue")).toBe("Mailing Address");
    expect(b.all(".radio-item label")).toEqual(["US", "International"]);
    expect(names(b, "#main_pnlMailingAddress .row input, #main_pnlMailingAddress .row select")).toEqual([
      field("AddressType", "rbl"),
      field("AddressType", "rbl"),
      field("Line1", "txt"),
      field("Line2", "txt"),
      field("City", "txt"),
      field("State", "ddl"),
      field("Zip", "txt"),
      field("Zip4", "txt"),
    ]);
    expect(b.doc.querySelector("#main_frmUpdateClaimantMailingAddress_prtZip_ctl00_txtValue")?.getAttribute("value")).toBe("94610");
    expect(b.doc.querySelector("#main_frmUpdateClaimantMailingAddress_prtZip4_ctl00_txtValue")?.getAttribute("value")).toBe("2204");
    expect(b.doc.querySelector("#main_frmUpdateClaimantMailingAddress_prtState_ctl00_ddlValue option[selected]")?.text).toBe("CA");

    // Errors come up in the panel under the title, and nothing is saved.
    await b.submit({ line1: "", city: "Oakland 5", zip: "9460", zip4: "" }, { action: "save" });
    expect(b.path).toBe(`${EXTERNAL}UpdateClaimantMailingAddress.aspx`);
    expect(b.invalid).toBe(true);
    expect(b.errors()).toEqual(["Address 1 is required.", "City can only contain letters.", "ZIP Code must be 5 digits, or 9 digits for ZIP+4."]);
    expect(b.doc.querySelector("#main_frmUpdateClaimantMailingAddress_prtCity_ctl00_txtValue")?.getAttribute("value")).toBe("Oakland 5");
    expect(profileOf(t).mailingAddress.line1).toBe("1420 Larkspur Ave");

    // International posts the page back: State and ZIP Code give way to State/Province, Postal Code and Country.
    await b.submit({ addressType: "International", line1: "Apartado Postal 123", line2: "", city: "Guadalajara" }, { action: "save" });
    expect(labels(b)).toEqual(["Address Type", "", "*Address 1", "Address 2", "*City", "*State/Province", "*Postal Code", "*Country"]);
    expect(b.doc.querySelector("#main_pnlMailingAddress")?.getAttribute("class")).toBe("profile-edit profile-address profile-address-international");
    expect(names(b, "#main_pnlMailingAddress .row input, #main_pnlMailingAddress .row select").slice(5)).toEqual([field("Province", "txt"), field("PostalCode", "txt"), field("Country", "ddl")]);
    expect(b.errors()).toEqual(["State/Province is required.", "Postal Code is required.", "Country is required."]);
    expect(b.doc.querySelector(`select[name="${field("Country", "ddl")}"] option`)?.text).toBe("Select");
    expect(profileOf(t).mailingAddress.line1).toBe("1420 Larkspur Ave");

    await b.submit({ province: "Jalisco", postalCode: "44100", country: "Mexico" }, { action: "save" });
    expect(b.path).toBe(PROFILE);
    expect(b.text("main")).toContain("Your profile was updated.");
    expect(profileOf(t).mailingAddress).toEqual({ country: "Mexico", line1: "Apartado Postal 123", line2: undefined, city: "Guadalajara", state: "Jalisco", zip: "44100" });
    // An international city line has no comma, and the home address is left alone.
    expect(b.doc.querySelector("#main_lblMailingAddressValue")?.innerHTML).toBe("Apartado Postal 123<br>Guadalajara Jalisco 44100<br>Mexico");
    expect(b.doc.querySelector("#main_lblHomeAddressValue")?.innerHTML).toBe("1420 Larkspur Ave<br>Apt 3<br>Oakland, CA 94610-2204<br>United States");
    expect(t.ep.events.filter((e) => e.kind === "profile.updated").map((e) => (e.data as { what: string }).what)).toEqual(["mailing"]);

    // The page opens on what is held: International now, and back to US by the other button.
    await b.click("#main_cmdChangeMailingAddress");
    expect(b.doc.querySelector('input[value="International"]')?.hasAttribute("checked")).toBe(true);
    await b.submit({ addressType: "US", line1: "2718 Foothill Blvd", city: "Oakland", state: "CA", zip: "94601", zip4: "" }, { action: "save" });
    expect(b.path).toBe(PROFILE);
    expect(profileOf(t).mailingAddress).toMatchObject({ country: "United States", line1: "2718 Foothill Blvd", city: "Oakland", state: "CA" });
  });

  it("changes the phone numbers on the Phone page: a primary number, and a tick box for an international one", async () => {
    const t = await startTrial("di-pregnancy-standard");
    const b = t.browser;
    await loginAs(t, MAYA);
    await b.goto(`${EXTERNAL}UpdateClaimantPhoneNumber.aspx`);
    const field = (part: string, kind: string) => `ctl00$main$frmUpdateClaimantPhoneNumber$prt${part}$ctl00$${kind}Value`;
    expect(b.h1()).toBe("Phone");
    expect(labels(b)).toEqual(["*Primary Phone Number", "Home Phone Number", "Cell Phone Number"]);
    expect(b.all(".radio-item label")).toEqual(["Home Phone Number", "Cell Phone Number"]);
    expect(b.all(".checkbox-row label")).toEqual(["Check here if the phone number is international", "Check here if the phone number is international"]);
    expect(names(b, "#main_pnlPhone .row input")).toEqual([
      field("PrimaryPhone", "rbl"),
      field("PrimaryPhone", "rbl"),
      field("HomePhone", "txt"),
      field("HomePhoneInternational", "chk"),
      field("CellPhone", "txt"),
      field("CellPhoneInternational", "chk"),
    ]);

    // The number named as primary has to be there, and a US number has ten digits.
    await b.submit({ primaryPhone: "Home", homePhone: "", cellPhone: "51055501" }, { action: "save" });
    expect(b.invalid).toBe(true);
    expect(b.errors()).toHaveLength(2);
    expect(b.errors()[0]).toBe("Home Phone Number is required.");
    expect(b.errors()[1]).toMatch(/^Cell Phone Number /);
    expect(t.ep.events.filter((e) => e.kind === "profile.updated")).toHaveLength(0);

    await b.submit({ primaryPhone: "Cell", homePhone: "442071234567", homePhoneInternational: true, cellPhone: "5105550199" }, { action: "save" });
    expect(b.path).toBe(PROFILE);
    // The primary number is kept first.
    expect(profileOf(t).phones).toEqual([
      { number: "5105550199", cell: true, international: false },
      { number: "442071234567", cell: false, international: true },
    ]);
    expect(b.text("#main_lblCellPhoneNumberValue")).toBe("510-555-0199");
    expect(b.text("#main_lblHomePhoneNumberValue")).toBe("442071234567");
    await b.click("#main_cmdChangePhoneNumbers");
    expect(b.doc.querySelector('input[value="Cell"]')?.hasAttribute("checked")).toBe(true);
    expect(b.doc.querySelector(`input[name="${field("HomePhoneInternational", "chk")}"]`)?.hasAttribute("checked")).toBe(true);
    expect(b.doc.querySelector(`input[name="${field("CellPhoneInternational", "chk")}"]`)?.hasAttribute("checked")).toBe(false);
  });

  it("changes the communication method and the languages, with a written-in language under Other", async () => {
    const t = await startTrial("di-pregnancy-standard");
    const b = t.browser;
    await loginAs(t, MAYA);
    await b.goto(`${EXTERNAL}UpdateClaimantCommunicationMethod.aspx`);
    // One question over the whole width: the label, a line of help, the two choices under each other.
    expect(labels(b)).toEqual(["*How would you like to receive notifications about your claim?"]);
    expect(b.all(".form-label .help-text")).toEqual(['We may need to send some documents by mail. "Electronic" communication may include both your personal email or the SDI Online Inbox.']);
    expect(b.doc.querySelector(".form-label")?.getAttribute("class")).toContain("col-md-12");
    expect(b.all(".radio-item label")).toEqual(["Electronic", "Paper Mail"]);
    expect(b.doc.querySelector(".radio-list")?.getAttribute("class")).toBe("radio-list");
    expect(names(b, "#main_pnlCommunicationMethod input")[0]).toBe("ctl00$main$frmUpdateClaimantCommunicationMethod$prtNotification$ctl00$rblValue");
    await b.submit({ notification: "Paper Mail" }, { action: "save" });
    expect(b.path).toBe(PROFILE);
    expect(profileOf(t).notification).toBe("Paper Mail");
    expect(b.text("#main_lblCommunicationMethodValue")).toBe("Paper Mail");

    await b.click("#main_cmdChangeLanguages");
    expect(b.h1()).toBe("Language");
    expect(labels(b)).toEqual(["*Preferred Spoken or Signed Language", "Preferred Written Language"]);
    expect(names(b, "#main_pnlLanguage select")).toEqual([
      "ctl00$main$frmUpdateClaimantLanguage$prtSpoken$ctl00$ddlValue",
      "ctl00$main$frmUpdateClaimantLanguage$prtWritten$ctl00$ddlValue",
    ]);
    // Only the written language list starts with "Select": it is not required.
    const options = (part: string) => b.doc.querySelectorAll(`#main_frmUpdateClaimantLanguage_prt${part}_ctl00_ddlValue option`).map((o) => o.text.trim());
    expect(options("Spoken")[0]).toBe("English");
    expect(options("Written")).toEqual(["Select", ...options("Spoken")]);
    expect(options("Spoken").at(-1)).toBe("Other");

    // "Other" posts the page back and brings up a box to write the language in.
    await b.submit({ spoken: "Other", spokenOther: "", written: "Spanish" }, { action: "save" });
    expect(b.invalid).toBe(true);
    expect(labels(b)).toEqual(["*Preferred Spoken or Signed Language", "*Other Spoken or Signed Language", "Preferred Written Language"]);
    expect(b.errors()).toEqual(["Other Spoken or Signed Language is required."]);
    expect(profileOf(t).spokenLanguage).toBe("English");
    await b.submit({ spokenOther: "Mandarin" }, { action: "save" });
    expect(b.path).toBe(PROFILE);
    expect(profileOf(t)).toMatchObject({ spokenLanguage: "Mandarin", writtenLanguage: "Spanish" });
    expect(b.text("#main_lblSpokenLanguageValue")).toBe("Mandarin");
    expect(b.text("#main_lblWrittenLanguageValue")).toBe("Spanish");
    // A written-in language opens again as Other with the box filled in.
    await b.click("#main_cmdChangeLanguages");
    expect(b.doc.querySelector("#main_frmUpdateClaimantLanguage_prtSpoken_ctl00_ddlValue option[selected]")?.text).toBe("Other");
    expect(b.doc.querySelector("#main_frmUpdateClaimantLanguage_prtSpokenOther_ctl00_txtValue")?.getAttribute("value")).toBe("Mandarin");
    expect(t.ep.events.filter((e) => e.kind === "profile.updated").map((e) => (e.data as { what: string }).what)).toEqual(["communication", "languages"]);
  });

  it("changes the payment option on its own page, asking for the bank account or the debit card tick box under the choices", async () => {
    const t = await startTrial("di-pregnancy-standard");
    const b = t.browser;
    await loginAs(t, MAYA);
    profileOf(t).paymentOption = undefined;
    await b.goto(`${EXTERNAL}UpdateClaimantPaymentOption.aspx`);
    expect(b.h1()).toBe("Benefit Payment Option");
    expect(b.text("#main_lblYourPaymentOption")).toBe("Your Payment Option");
    expect(b.all("#main_pnlBenefitPaymentOption > p")[2]).toBe(
      "The payment method you select will be used for all future benefit payments. If you recently applied, your payment method will not change until after your first payment.",
    );
    expect(labels(b)).toEqual(["*Select your payment option."]);
    // Each choice is a bold name with a line about how fast it pays.
    expect(b.doc.querySelector(".radio-list")?.getAttribute("class")).toBe("radio-list radio-list-described");
    expect(b.doc.querySelectorAll(".radio-item label").map((l) => l.innerHTML)).toEqual([
      "<strong>Direct Deposit</strong><br>Payments within 3 days",
      "<strong>Debit Card</strong><br>First payment within 7-10 days, future payments within 2 days",
      "<strong>Mailed Checks</strong><br>Payments within 7-10 days",
    ]);
    expect(b.doc.querySelectorAll(".radio-item input").map((i) => [i.getAttribute("name"), i.getAttribute("value")])).toEqual(
      ["direct_deposit", "debit_card", "check"].map((v) => ["ctl00$main$frmUpdateClaimantPaymentOption$prtPaymentOption$ctl00$rblValue", v]),
    );
    await b.submit({}, { action: "save" });
    expect(b.errors()).toEqual(["Payment option is required."]);

    // Debit Card brings up the tick box about the fees.
    await b.submit({ paymentOption: "debit_card" }, { action: "save" });
    expect(b.errors()).toEqual(["You must review the Debit Card Fees and Disclosures."]);
    expect(b.text(".checkbox-row label")).toBe("I have reviewed the Debit Card Fees and Disclosures.");
    expect(profileOf(t).paymentOption).toBeUndefined();

    // Direct Deposit brings up the bank fields instead.
    await b.submit({ paymentOption: "direct_deposit", routingNumber: "12345", accountNumber: "123", confirmAccountNumber: "124" }, { action: "save" });
    expect(labels(b).slice(1)).toEqual(["*Routing Number", "*Account Number", "*Confirm Account Number", "*Account Type"]);
    expect(b.all(".form-label .help-text")).toEqual(["Routing number must be 9 digits.", "Account number must be 5-17 digits."]);
    expect(b.errors()).toEqual(["Routing number must be 9 digits.", "Account number must be 5-17 digits.", "Account numbers do not match.", "Account Type is required."]);
    expect(b.has(".checkbox-row")).toBe(false);
    expect(profileOf(t).paymentOption).toBeUndefined();

    await b.submit({ paymentOption: "debit_card", debitDisclosure: true }, { action: "save" });
    expect(b.path).toBe(PROFILE);
    expect(profileOf(t).paymentOption).toBe("debit_card");
    expect(b.text("#main_lblPaymentOptionValue")).toBe("Debit Card");
    await b.click("#main_cmdChangePaymentOption");
    await b.submit({ paymentOption: "check" }, { action: "save" });
    expect(b.text("#main_lblPaymentOptionValue")).toBe("Mailed Checks");
    expect(t.ep.events.filter((e) => e.kind === "profile.updated").map((e) => (e.data as { what: string }).what)).toEqual(["payment", "payment"]);
  });

  it("saves no profile change outside the hours EDD gives, on any of the edit pages", async () => {
    const t = await startTrial("di-pregnancy-standard", { now: "2026-10-18T19:00:00-07:00" }); // Sunday evening
    const b = t.browser;
    await loginAs(t, MAYA);
    const before = structuredClone(profileOf(t));
    // The Profile page itself opens as always, without the notice.
    await b.goto(PROFILE);
    expect(b.text("main")).not.toContain(HOURS_RULE);
    for (const [, , file] of EDIT_PAGES) {
      await b.goto(EXTERNAL + file);
      expect(b.text("main")).toContain(HOURS_RULE);
      expect(b.errors()).toEqual([]);
      await b.submit({}, { action: "save" });
      expect(b.path).toBe(EXTERNAL + file);
      expect(b.invalid).toBe(true);
      expect(b.errors()).toEqual([HOURS_RULE]);
    }
    expect(profileOf(t)).toEqual(before);
    expect(t.ep.events.filter((e) => e.kind === "profile.updated")).toHaveLength(0);
    // Cancel still works.
    await b.submit({}, { action: "cancel" });
    expect(b.path).toBe(PROFILE);
  });

  /* ---- History, Form History, View Application, the notice text, Utilities and Help (no pictures) ---- */

  it("lists submitted forms on History in a grid, and opens a claim or its application from a row", async () => {
    const t = await startTrial("pfl-new-mother-transition");
    const b = t.browser;
    await loginAs(t, MAYA);
    const claim = claimsOf(t, MAYA).find((k) => k.program === "DI")!;
    await b.goto("/sdio/history");
    expect(b.path).toBe(`${EXTERNAL}ClaimantClaimHistory.aspx`);
    expect(new URL(b.url).search).toBe("?__NodeID=209");
    expect(b.h1()).toBe("History");
    expect(b.html).toContain('<form method="post" action="./ClaimantClaimHistory.aspx?__NodeID=209" id="form"');
    expect(b.all("#main_gvHistory th")).toEqual(["Form Name", "Claim ID", "Date Submitted", "Receipt Number"]);
    const row = b.doc.querySelectorAll("#main_gvHistory tr").slice(1).findIndex((tr) => tr.text.includes(claim.receiptNumber));
    expect(row).toBeGreaterThanOrEqual(0);
    const cells = b.doc.querySelectorAll("#main_gvHistory tr")[row + 1]!.querySelectorAll("td");
    expect(cells.map((td) => td.text.trim())).toEqual(["DE 2501, Claim for Disability Insurance (DI) Benefits", claim.id, us(claim.submittedOn).replaceAll("/", "-"), claim.receiptNumber]);
    expect(cells.slice(0, 2).map((td) => td.querySelector("a")?.getAttribute("href"))).toEqual([
      `javascript:__doPostBack('ctl00$main$gvHistory','View$${row}')`,
      `javascript:__doPostBack('ctl00$main$gvHistory','Select$${row}')`,
    ]);

    // The claim number opens Claim Summary.
    await b.submit({}, { action: `select:${row}` });
    expect(b.path).toBe(`${EXTERNAL}ClaimantClaimSummary.aspx`);
    expect(b.doc.querySelector("#main_lblClaimIDValue")?.text.trim()).toBe(claim.id);

    // "view form history" on Claim Summary lists the forms of this one claim. Back returns there.
    await b.click("#main_lnkFormHistory");
    expect(b.path).toBe(`${EXTERNAL}ClaimantFormHistory.aspx`);
    expect(b.h1()).toBe("Form History");
    expect(b.doc.querySelector("#main_lblClaimInfoClaimIDValue")?.text.trim()).toBe(claim.id);
    expect(b.all("#main_gvFormHistory th")).toEqual(["Form Name", "Date Submitted", "Receipt Number"]);
    expect(b.doc.querySelectorAll("#main_gvFormHistory tr").slice(1).every((tr) => !tr.text.includes("PFL-"))).toBe(true);

    // The form name opens what was sent in. Back returns to the list it was opened from.
    await b.submit({}, { action: "view:0" });
    expect(b.path).toBe(`${EXTERNAL}ClaimantViewApplication.aspx`);
    expect(b.h1()).toBe("View Application");
    expect(b.text("#main_pnlApplication h2")).toBe("DE 2501, Claim for Disability Insurance (DI) Benefits");
    expect(b.doc.querySelector("#main_lblApplicationClaimIDValue")?.text.trim()).toBe(claim.id);
    expect(b.doc.querySelector("#main_lblApplicationReceiptNumberValue")?.text.trim()).toBe(claim.receiptNumber);
    expect(b.text("main")).toContain("XXX-XX-0142");
    expect(b.text("main")).not.toContain(MAYA.identity.ssn);
    await b.submit({}, { action: "back" });
    expect(b.path).toBe(`${EXTERNAL}ClaimantFormHistory.aspx`);
    await b.submit({}, { action: "back" });
    expect(b.path).toBe(`${EXTERNAL}ClaimantClaimSummary.aspx`);

    await b.goto("/sdio/history");
    await b.submit({}, { action: `view:${row}` });
    expect(b.path).toBe(`${EXTERNAL}ClaimantViewApplication.aspx`);
    await b.submit({}, { action: "back" });
    expect(b.path).toBe(`${EXTERNAL}ClaimantClaimHistory.aspx`);

    // The gym's old address of View Application passes through, and Back returns to the claim.
    await b.goto(`/sdio/claim/${claim.id}/application`);
    expect(b.path).toBe(`${EXTERNAL}ClaimantViewApplication.aspx`);
    await b.submit({}, { action: "back" });
    expect(b.path).toBe(`${EXTERNAL}ClaimantClaimSummary.aspx`);

    // With no claim chosen, the two pages go to History.
    await b.goto("/myedd/s/logout");
    await loginAs(t, MAYA);
    for (const file of ["ClaimantFormHistory.aspx", "ClaimantViewApplication.aspx"]) {
      await b.goto(EXTERNAL + file);
      expect(b.path).toBe(`${EXTERNAL}ClaimantClaimHistory.aspx`);
    }
  });

  it("shows an empty History, and Utilities and Help in the master page", async () => {
    const t = await startTrial("di-pregnancy-standard");
    const b = t.browser;
    await loginAs(t, MAYA);
    await b.goto(`${EXTERNAL}ClaimantClaimHistory.aspx?__NodeID=209`);
    expect(b.all("#main_gvHistory td")).toEqual(["No Results Found"]);
    for (const [old, file, title] of [
      ["/sdio/utilities", "Utilities.aspx", "Utilities"],
      ["/sdio/help", "Help.aspx", "Help"],
    ] as const) {
      await b.goto(old);
      expect(b.path).toBe(EXTERNAL + file);
      expect(b.h1()).toBe(title);
      expect(b.html).toContain(`<form method="post" action="./${file}" id="form"`);
      expect(b.has(`#main_lbl${title}`)).toBe(true);
      // The links of the top bar post this page back like any other.
      await b.click("#cmdHome");
      expect(b.path).toBe(`${EXTERNAL}ClaimantHome.aspx`);
    }
    // Both open before an SDI Online profile exists: the registration pages link to them too.
    accountOf(t, MAYA).sdio = undefined;
    for (const title of ["Utilities", "Help"]) {
      await b.goto(`${EXTERNAL}${title}.aspx`);
      expect(b.path).toBe(`${EXTERNAL}${title}.aspx`);
      expect(b.h1()).toBe(title);
    }
  });

  it("opens the text of a notice from its Inbox message, and returns to the message", async () => {
    const t = await startTrial("di-duplicate-claim");
    const b = t.browser;
    await loginAs(t, MAYA);
    // A decision on the claim puts a notice in the Inbox.
    const { backofficeAction } = await import("../src/domain/backoffice.ts");
    const claimId = t.ep.state.claims[0]!.id;
    backofficeAction(t.ep, "certify", { claimId });
    backofficeAction(t.ep, "adjudicate", { claimId });
    const m = t.ep.state.inbox.find((x) => x.formNumber && !x.action)!;
    await b.goto("/sdio/inbox");
    const subjects = b.doc.querySelectorAll("#main_gvInbox a").filter((a) => (a.getAttribute("href") ?? "").includes("Select$"));
    await b.submit({}, { action: `select:${subjects.findIndex((a) => a.text.trim() === m.subject)}` });
    await b.click("#main_lnkLinkToForm");
    expect(b.path).toBe(`${EXTERNAL}ExternalUserActionRequiredForm.aspx`);
    expect(b.h1()).toBe(m.subject);
    expect(b.html).toContain('<form method="post" action="./ExternalUserActionRequiredForm.aspx" id="form"');
    expect(b.doc.querySelector("#main_pnlNotice")?.getAttribute("data-form")).toBe(m.formNumber);
    expect(b.text("#main_lblNoticeText")).toContain(m.body.split("\n")[0]!.trim());
    await b.submit({}, { action: "back" });
    expect(b.path).toBe(`${EXTERNAL}ExternalUserActionRequiredItem.aspx`);
    // The gym's old address passes through.
    await b.goto(`/sdio/inbox/${m.id}/form`);
    expect(b.path).toBe(`${EXTERNAL}ExternalUserActionRequiredForm.aspx`);
    // With no message open, the page goes to the Inbox.
    await b.goto("/myedd/s/logout");
    await loginAs(t, MAYA);
    await b.goto(`${EXTERNAL}ExternalUserActionRequiredForm.aspx`);
    expect(b.path).toBe(`${EXTERNAL}ExternalUserActionRequired.aspx`);
  });
});

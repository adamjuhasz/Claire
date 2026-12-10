/**
 * The claim form in a real browser.
 *
 * The in-process form browser posts what a browser would post, but runs no
 * script. These checks drive Chromium through Playwright, the way an agent
 * does: a click on an answer that posts the page back, the Enter key, a table
 * link with a `javascript:` address, and the files each page loads.
 *
 * Skips where no browser can launch.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { serve } from "@hono/node-server";
import { createRequire } from "node:module";
import type { Server } from "node:http";
import type { DiPlan } from "../src/scenarios/di.ts";
import { MAYA, TEST_BANK } from "../src/scenarios/people.ts";
import { startTrial, type Trial } from "./support/browser.ts";
import { diEligibility, diEmployers, expectPage, loginAs, startDi, us } from "./support/oracle.ts";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Page = any;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let chromium: any;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let browser: any;
const servers: Server[] = [];

beforeAll(async () => {
  try {
    ({ chromium } = createRequire(import.meta.url)("playwright"));
    browser = await chromium.launch({ args: ["--no-sandbox"] });
  } catch (e) {
    console.warn("[webforms-ui] no browser, skipping:", (e as Error)?.message ?? e);
    browser = undefined;
  }
}, 60_000);

afterAll(async () => {
  await browser?.close();
  await Promise.all(servers.map((s) => new Promise<void>((resolve) => s.close(() => resolve()))));
});

const Q = "#main_frmInitialQuestions_prt";

/** A logged-in tab on the Eligibility page, with a note of every failed file and script error. */
async function atEligibility(): Promise<{ t: Trial; page: Page; problems: string[] }> {
  const t = await startTrial("di-pregnancy-standard");
  await loginAs(t, MAYA);
  await startDi(t);
  await t.browser.submit({});
  await t.browser.submit({});
  expectPage(t.browser, "eligibility");
  const base = await new Promise<string>((resolve) => {
    const s = serve({ fetch: t.app.fetch, hostname: "127.0.0.1", port: 0 }, (info) => resolve(`http://127.0.0.1:${info.port}`));
    servers.push(s as unknown as Server);
  });
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  await context.addCookies([...t.browser.cookies].map(([name, value]) => ({ name, value, url: base })));
  const page = await context.newPage();
  const problems: string[] = [];
  page.on("pageerror", (e: Error) => problems.push(`script error: ${e.message}`));
  page.on("response", (r: { status(): number; url(): string }) => {
    if (r.status() >= 400) problems.push(`${r.status()} ${r.url().replace(base, "")}`);
  });
  await page.goto(base + t.browser.path);
  return { t, page, problems };
}

const path = (page: Page) => new URL(page.url()).pathname.split("/").pop();

/** A logged-in tab on the direct deposit page. */
async function atBanking(): Promise<{ t: Trial; page: Page; problems: string[] }> {
  const t = await startTrial("di-pregnancy-standard");
  await loginAs(t, MAYA);
  await startDi(t);
  const b = t.browser;
  const plan = t.ep.state.scenarioData.plan as DiPlan;
  await b.submit({});
  await b.submit({});
  await diEligibility(b, plan);
  await diEmployers(b, plan);
  await b.submit({ paymentOption: "direct_deposit" });
  expectPage(b, "banking-information");
  const base = await new Promise<string>((resolve) => {
    const s = serve({ fetch: t.app.fetch, hostname: "127.0.0.1", port: 0 }, (info) => resolve(`http://127.0.0.1:${info.port}`));
    servers.push(s as unknown as Server);
  });
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  await context.addCookies([...b.cookies].map(([name, value]) => ({ name, value, url: base })));
  const page = await context.newPage();
  const problems: string[] = [];
  page.on("pageerror", (e: Error) => problems.push(`script error: ${e.message}`));
  page.on("response", (r: { status(): number; url(): string }) => {
    if (r.status() >= 400) problems.push(`${r.status()} ${r.url().replace(base, "")}`);
  });
  await page.goto(base + b.path);
  return { t, page, problems };
}

describe("the direct deposit page in Chromium", () => {
  it("is the payment processor's page, not an SDI Online page, and takes the bank details", async (ctx) => {
    if (!browser) return ctx.skip();
    const { t, page, problems } = await atBanking();
    expect(new URL(page.url()).pathname).toBe("/moneynetwork/direct-deposit");
    // None of the SDI Online frame: no state fields, no EDD menu. The simulation notice stays.
    expect(await page.locator('input[name="__VIEWSTATE"]').count()).toBe(0);
    expect(await page.locator("#navigation").count()).toBe(0);
    expect(await page.locator('[data-gym="simulation-banner"]').isVisible()).toBe(true);
    expect(await page.innerText("h1")).toBe("Enter Your Banking Information");
    expect(await page.innerText("footer")).toContain("Money Network Financial, LLC as processor on behalf of Flagstar Bank, N.A.");

    // The account number is hidden until Show is pressed.
    await page.fill("#routingNumber", TEST_BANK.routingNumber);
    await page.fill("#accountNumber", TEST_BANK.accountNumber);
    expect(await page.getAttribute("#accountNumber", "type")).toBe("password");
    await page.click('button[aria-controls="accountNumber"]');
    expect(await page.getAttribute("#accountNumber", "type")).toBe("text");
    expect(await page.inputValue("#accountNumber")).toBe(TEST_BANK.accountNumber);

    // Submit with the rest missing: the page comes back with what was typed and says what is wrong.
    await Promise.all([page.waitForNavigation(), page.click("button.mn-submit")]);
    expect(new URL(page.url()).pathname).toBe("/moneynetwork/direct-deposit");
    expect((await page.locator("#error-summary li").allInnerTexts()).length).toBeGreaterThan(0);
    expect(await page.inputValue("#routingNumber")).toBe(TEST_BANK.routingNumber);

    await page.fill("#confirmAccountNumber", TEST_BANK.accountNumber);
    await page.check(`#accountType-${TEST_BANK.accountType}`);
    await page.check("#termsAccepted");
    await Promise.all([page.waitForNavigation(), page.click("button.mn-submit")]);
    // Back in SDI Online, on the next step.
    expect(new URL(page.url()).pathname).toBe("/DIAE/Pages/ExternalUser/InitialClaim/MedicalAuthorization.aspx");
    expect(t.ep.state.drafts[0]!.application.bank?.routingNumber).toBe(TEST_BANK.routingNumber);
    expect(problems).toEqual([]);
  }, 60_000);
});

describe("DI claim form in Chromium", () => {
  it("loads every file the page asks for, with no script error", async (ctx) => {
    if (!browser) return ctx.skip();
    const { page, problems } = await atEligibility();
    await page.waitForLoadState("networkidle");
    expect(problems).toEqual([]);
    expect(await page.evaluate("typeof __doPostBack + ' ' + typeof DisableMulticlick + ' ' + typeof jQuery")).toBe("function function function");
    // The State Template and the Source Sans Pro face are in effect.
    expect(await page.evaluate("getComputedStyle(document.body).fontFamily")).toContain("Source Sans Pro");
    expect(await page.evaluate("document.fonts.check('16px \"Source Sans Pro\"')")).toBe(true);
  }, 60_000);

  it("posts the page back when an answer has a follow-up, and keeps what was typed", async (ctx) => {
    if (!browser) return ctx.skip();
    const { page, problems } = await atEligibility();
    await page.fill(`${Q}Occupation_ctl00_txtValue`, "Marketing Coordinator");
    expect(await page.locator(`${Q}ClaimStart_ctl00_txtValue`).count()).toBe(0);

    // The radio button is drawn by its label, so the click goes on the label, as a person's would.
    await Promise.all([page.waitForNavigation(), page.click(`label[for="${Q.slice(1)}DifferentStart_ctl00_rblValue_0"]`)]);
    expect(path(page)).toBe("InitialQuestions.aspx");
    expect(await page.locator(`${Q}ClaimStart_ctl00_txtValue`).isVisible()).toBe(true);
    expect(await page.inputValue(`${Q}Occupation_ctl00_txtValue`)).toBe("Marketing Coordinator");
    expect(await page.isChecked(`${Q}DifferentStart_ctl00_rblValue_0`)).toBe(true);
    expect(await page.locator("#pageTitle_ucScreen_pnlValidationSummary").isVisible()).toBe(false);

    // A list does the same when its choice changes.
    await Promise.all([page.waitForNavigation(), page.selectOption(`${Q}WhyStopped_ctl00_ddlValue`, "other")]);
    expect(await page.locator(`${Q}WhyStoppedOther_ctl00_txtValue`).isVisible()).toBe(true);
    expect(await page.inputValue(`${Q}Occupation_ctl00_txtValue`)).toBe("Marketing Coordinator");
    expect(problems).toEqual([]);
  }, 60_000);

  it("shows the error panel when Next is pressed too early, and Enter presses Next, not Back", async (ctx) => {
    if (!browser) return ctx.skip();
    const { page } = await atEligibility();
    await page.fill(`${Q}Occupation_ctl00_txtValue`, "Marketing Coordinator");
    await Promise.all([page.waitForNavigation(), page.press(`${Q}Occupation_ctl00_txtValue`, "Enter")]);
    // Still on Eligibility (Back would have led to Personal Information), now with errors.
    expect(path(page)).toBe("InitialQuestions.aspx");
    const panel = page.locator("#pageTitle_ucScreen_pnlValidationSummary");
    expect(await panel.isVisible()).toBe(true);
    expect(await panel.locator("li").allInnerTexts()).toContain("Disability Start Date is required.");
    expect(await page.inputValue(`${Q}Occupation_ctl00_txtValue`)).toBe("Marketing Coordinator");
  }, 60_000);

  it("goes from Eligibility to an employer picked from the search results, by clicks alone", async (ctx) => {
    if (!browser) return ctx.skip();
    const { t, page, problems } = await atEligibility();
    const plan = t.ep.state.scenarioData.plan as DiPlan;
    const pick = async (field: string, index: number) => {
      const id = `${Q.slice(1)}${field}_ctl00_rblValue_${index}`;
      const posts = ((await page.getAttribute(`#${id}`, "onclick")) ?? "").includes("__doPostBack");
      if (posts) await Promise.all([page.waitForNavigation(), page.click(`label[for="${id}"]`)]);
      else await page.click(`label[for="${id}"]`);
    };
    // Yes is option 0 and No is option 1 on every Yes/No question.
    for (const field of ["DifferentStart", "Recovered", "ReturnedToWork"]) await pick(field, 1);
    for (const field of ["SelfEmployed", "StateGovWorker", "WorkWhileDisabled", "PayFromEmployer", "CausedByJob", "WorkersComp", "RecoveryHome", "Custody"]) await pick(field, 1);
    await pick("ShareWithEmployer", 0);
    await pick("JobDescription", 0);
    await page.selectOption(`${Q}WhyStopped_ctl00_ddlValue`, "illness");
    await page.fill(`${Q}Occupation_ctl00_txtValue`, plan.occupation);
    await page.fill(`${Q}DisabilityStart_ctl00_txtValue`, us(plan.disabilityStart));
    await page.fill(`${Q}LastDayWorked_ctl00_txtValue`, us(plan.lastDayWorked));
    await Promise.all([page.waitForNavigation(), page.click("#main_cmdNext")]);
    expect(await page.locator("#pageTitle_ucScreen_validationSummary li").allInnerTexts()).toEqual([]);
    expect(path(page)).toBe("EmploymentSummary.aspx");

    await Promise.all([page.waitForNavigation(), page.click("#main_cmdAddEmployer")]);
    expect(path(page)).toBe("EmployerSearch.aspx");
    await page.fill('input[type="text"][name$="prtEmployerName$ctl00$txtValue"]', "Golden Poppy");
    await Promise.all([page.waitForNavigation(), page.click("#main_cmdSearch")]);
    await Promise.all([page.waitForNavigation(), page.click("#main_gvSearchResults >> text=Golden Poppy Logistics LLC")]);
    expect(path(page)).toBe("AddNewEmployer.aspx");
    expect(await page.innerText("#pageTitle_ucScreen_lblHeader")).toBe("Employer Details");
    expect(problems).toEqual([]);
    expect(t.ep.state.drafts[0]!.completed).toContain("eligibility");
  }, 90_000);
});

describe("SDI Online Home in Chromium", () => {
  it("leads by clicks alone from Home, past the past claim page, into the disability form", async (ctx) => {
    if (!browser) return ctx.skip();
    const t = await startTrial("di-duplicate-claim");
    await loginAs(t, MAYA);
    const base = await new Promise<string>((resolve) => {
      const s = serve({ fetch: t.app.fetch, hostname: "127.0.0.1", port: 0 }, (info) => resolve(`http://127.0.0.1:${info.port}`));
      servers.push(s as unknown as Server);
    });
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    await context.addCookies([...t.browser.cookies].map(([name, value]) => ({ name, value, url: base })));
    const page = await context.newPage();
    const problems: string[] = [];
    page.on("pageerror", (e: Error) => problems.push(`script error: ${e.message}`));
    page.on("response", (r: { status(): number; url(): string }) => {
      if (r.status() >= 400) problems.push(`${r.status()} ${r.url().replace(base, "")}`);
    });
    await page.goto(`${base}/DIAE/Pages/ExternalUser/ClaimantHome.aspx?__NodeID=200`);
    expect(await page.locator("h1").innerText()).toBe("SDI Online Home");
    // No main menu tab is lit, as in the tutorial pictures.
    expect(await page.locator(".main-navigation li.active").count()).toBe(0);
    await page.click("#main_cmdApply");
    expect(path(page)).toBe("ClaimantFormsAvailableToSubmit.aspx");
    // The three Paid Family Leave boxes sit side by side and end on one line.
    const boxes: string[] = await page.locator(".benefit-box").evaluateAll(
      // Runs in the page.
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (els: any[]) => els.map((e) => e.getBoundingClientRect()).map((r) => `${Math.round(r.top)}-${Math.round(r.bottom)}`),
    );
    expect(new Set(boxes.slice(1)).size).toBe(1);
    await page.click('input[value="Apply for Disability"]');
    expect(path(page)).toBe("PastClaimFound.aspx");
    await page.click('input[value="New Application"]');
    expect(path(page)).toBe("InformationBeforeStartAndAfterFile.aspx");
    // The header link goes back to Home.
    await page.click("#cmdHome");
    expect(path(page)).toBe("ClaimantHome.aspx");
    expect(problems).toEqual([]);
    await context.close();
  });

  it("opens a claim's summary from Home and sends a claim update by clicks and typing alone", async (ctx) => {
    if (!browser) return ctx.skip();
    const t = await startTrial("di-report-delivery-date");
    await loginAs(t, MAYA);
    const base = await new Promise<string>((resolve) => {
      const s = serve({ fetch: t.app.fetch, hostname: "127.0.0.1", port: 0 }, (info) => resolve(`http://127.0.0.1:${info.port}`));
      servers.push(s as unknown as Server);
    });
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    await context.addCookies([...t.browser.cookies].map(([name, value]) => ({ name, value, url: base })));
    const page = await context.newPage();
    const problems: string[] = [];
    page.on("pageerror", (e: Error) => problems.push(`script error: ${e.message}`));
    page.on("response", (r: { status(): number; url(): string }) => {
      if (r.status() >= 400) problems.push(`${r.status()} ${r.url().replace(base, "")}`);
    });
    await page.goto(`${base}/DIAE/Pages/ExternalUser/ClaimantHome.aspx?__NodeID=200`);
    // The Status text is the link into the claim.
    await Promise.all([page.waitForNavigation(), page.click("table.grid-view a")]);
    expect(path(page)).toBe("ClaimantClaimSummary.aspx");
    expect(await page.locator("h1").innerText()).toBe("Claim Summary");
    await Promise.all([page.waitForNavigation(), page.click("text=View payment activity")]);
    expect(path(page)).toBe("ClaimantPaymentHistory.aspx");
    await page.click('input[value="Back"]');
    await page.click('input[value="Get Claim Help"]');
    expect(path(page)).toBe("ClaimUpdateRequest.aspx");
    await page.selectOption("select", { label: "Report Pregnancy Delivery Date" });
    await page.click('input[value="Next"]');
    expect(path(page)).toBe("GeneralInformationRequired.aspx");
    await page.fill("textarea", "I delivered on 10/12/2026.");
    // Submit without the tick box: the page comes back with the error panel and keeps what was typed.
    await page.click('input[value="Submit"]');
    expect(await page.locator("#pageTitle_ucScreen_pnlValidationSummary").innerText()).toContain("You must certify");
    expect(await page.locator("textarea").inputValue()).toBe("I delivered on 10/12/2026.");
    await page.check('input[type="checkbox"]');
    await page.click('input[value="Submit"]');
    expect(path(page)).toBe("ClaimantClaimSummary.aspx");
    expect(await page.locator("#pageTitle_ucScreen_lblMessage").innerText()).toContain("Your request was submitted.");
    expect(t.ep.state.claims[0]!.requests.map((r) => r.type)).toEqual(["Report Pregnancy Delivery Date"]);
    expect(problems.filter((p) => !p.startsWith("400 "))).toEqual([]);
    await context.close();
  });
});

describe("SDI Online Profile in Chromium", () => {
  it("draws three boxes to a row, and changes an address by clicks, typing and the Enter key", async (ctx) => {
    if (!browser) return ctx.skip();
    const t = await startTrial("di-pregnancy-standard");
    await loginAs(t, MAYA);
    const base = await new Promise<string>((resolve) => {
      const s = serve({ fetch: t.app.fetch, hostname: "127.0.0.1", port: 0 }, (info) => resolve(`http://127.0.0.1:${info.port}`));
      servers.push(s as unknown as Server);
    });
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    await context.addCookies([...t.browser.cookies].map(([name, value]) => ({ name, value, url: base })));
    const page = await context.newPage();
    const problems: string[] = [];
    page.on("pageerror", (e: Error) => problems.push(`script error: ${e.message}`));
    page.on("response", (r: { status(): number; url(): string }) => {
      if (r.status() >= 400) problems.push(`${r.status()} ${r.url().replace(base, "")}`);
    });
    await page.goto(`${base}/DIAE/Pages/ExternalUser/UpdateClaimantPersonalProfileInformation.aspx?__NodeID=219`);
    expect(await page.locator("h1").innerText()).toBe("SDI Online Profile");
    // As in the tutorial picture: each box takes a third of the 1250px page, the first two leave 15px free on
    // their right, and the boxes of a row start and end on the same lines.
    const boxes: Array<[number, number, number, number]> = await page.locator(".profile-card").evaluateAll(
      // Runs in the page.
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (els: any[]) => els.map((e) => e.getBoundingClientRect()).map((r) => [Math.round(r.left), Math.round(r.width), Math.round(r.top), Math.round(r.bottom)]),
    );
    expect(boxes.map(([left, width]) => [left, width])).toEqual([
      [15, 402],
      [432, 402],
      [848, 417],
      [15, 402],
      [432, 402],
      [848, 417],
    ]);
    expect(new Set(boxes.slice(0, 3).map(([, , top, bottom]) => `${top}-${bottom}`)).size).toBe(1);
    expect(new Set(boxes.slice(3).map(([, , top, bottom]) => `${top}-${bottom}`)).size).toBe(1);
    expect(boxes[3]![2]).toBeGreaterThan(boxes[0]![3]);

    await page.click('input[value="Change Mailing Address"]');
    expect(path(page)).toBe("UpdateClaimantMailingAddress.aspx");
    // A click on International posts the page back: the US fields give way, and what was typed stays.
    await page.fill('input[name$="prtLine1$ctl00$txtValue"]', "Apartado Postal 123");
    await Promise.all([page.waitForNavigation(), page.click('.radio-item input[value="International"]')]);
    expect(await page.locator('select[name$="prtCountry$ctl00$ddlValue"]').count()).toBe(1);
    expect(await page.locator('select[name$="prtState$ctl00$ddlValue"]').count()).toBe(0);
    expect(await page.locator('input[name$="prtLine1$ctl00$txtValue"]').inputValue()).toBe("Apartado Postal 123");
    expect(t.ep.state.accounts[0]!.sdio!.mailingAddress.line1).toBe("1420 Larkspur Ave");
    await Promise.all([page.waitForNavigation(), page.click('.radio-item input[value="US"]')]);
    await page.fill('input[name$="prtLine1$ctl00$txtValue"]', "2718 Foothill Blvd");
    await page.fill('input[name$="prtLine2$ctl00$txtValue"]', "");
    await page.fill('input[name$="prtZip$ctl00$txtValue"]', "94601");
    await page.fill('input[name$="prtZip4$ctl00$txtValue"]', "");
    // Enter in a text box presses Save, not Cancel, the first button of the page.
    await Promise.all([page.waitForNavigation(), page.press('input[name$="prtZip$ctl00$txtValue"]', "Enter")]);
    expect(path(page)).toBe("UpdateClaimantPersonalProfileInformation.aspx");
    expect(t.ep.state.accounts[0]!.sdio!.mailingAddress).toMatchObject({ line1: "2718 Foothill Blvd", city: "Oakland", state: "CA" });
    expect(await page.locator("#main_lblMailingAddressValue").innerText()).toContain("2718 Foothill Blvd");
    expect(problems).toEqual([]);
    await context.close();
  });
});

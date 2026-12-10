/**
 * SDI Online registration as ASP.NET WebForms pages. The options page is pinned
 * to the ids, names and nesting of the saved live page; the others to what the
 * tutorial pictures show and to the names the gym gave their controls.
 */
import { afterAll, describe, expect, it } from "vitest";
import { serve } from "@hono/node-server";
import { createRequire } from "node:module";
import type { Server } from "node:http";
import { MAYA } from "../src/scenarios/people.ts";
import { startTrial } from "./support/browser.ts";
import { createMyEddAccount, finishRegistration, loginAs, registerSdio } from "./support/oracle.ts";

const PUBLIC = "/DIAE/Pages/Public";
const OPTIONS = `${PUBLIC}/ExternalUser/NewAccountRegOptions.aspx`;
const TERMS = `${PUBLIC}/ExternalUser/ClaimantTermsAndConditions.aspx`;
const PERSONAL = `${PUBLIC}/ExternalUser/ClaimantAccountVerificationInformation.aspx`;
const CONTACT = `${PUBLIC}/ExternalUser/ClaimantPersonalProfileInformation.aspx`;
const COMPLETE = `${PUBLIC}/ExternalUser/AccountSetupConfirmation.aspx`;

async function atOptions() {
  const t = await startTrial("di-new-user-registration");
  await createMyEddAccount(t, MAYA);
  await t.browser.goto("/sdio/register");
  return t;
}

/** Through the myEDD identity steps, to Personal Information. */
async function atPersonal() {
  const t = await startTrial("di-new-user-registration");
  await createMyEddAccount(t, MAYA);
  await registerSdio(t, MAYA);
  expect(t.browser.path).toBe(PERSONAL);
  return t;
}

describe("Create Your SDI Online Profile", () => {
  it("has the address, form and controls of the saved live page", async () => {
    const t = await atOptions();
    const b = t.browser;
    expect(b.path).toBe(OPTIONS);
    expect(b.h1()).toBe("Create Your SDI Online Profile");
    const form = b.doc.querySelector("form#form")!;
    expect(form.getAttribute("action")).toBe("./NewAccountRegOptions.aspx");
    expect(form.getAttribute("method")).toBe("post");
    for (const name of ["__EVENTTARGET", "__EVENTARGUMENT", "__VIEWSTATE", "__VIEWSTATEGENERATOR", "__EVENTVALIDATION"]) expect(b.has(`input[name="${name}"]`)).toBe(true);

    // Two rows of two boxes; only the first row wraps its panels in `cards-custom-panel`.
    const rows = b.doc.querySelectorAll("div.cards-row-container.remove-maring-p");
    expect(rows).toHaveLength(2);
    expect(rows[0]!.querySelectorAll(".cards-row-outline > .cards-custom-panel > .panel.panel-understated").map((p) => p.getAttribute("id"))).toEqual(["main_Panel2", "main_CustomPanel3"]);
    expect(rows[1]!.querySelectorAll(".cards-row-outline > .panel.panel-understated").map((p) => p.getAttribute("id"))).toEqual(["main_CustomPanel2", "main_CustomPanel4"]);
    expect(b.all(".cards-row-outline h2 > span")).toEqual(["Claimants", "Employers", "Physician/Practitioners", "Voluntary Plan"]);
    expect(b.doc.querySelectorAll(".cards-row-outline h2 > span").map((s) => s.getAttribute("id"))).toEqual([
      "main_lblClaimantHead",
      "main_lblEmployerHeading",
      "main_lblMedicalProviderHeader",
      "main_Customlabel5",
    ]);
    expect(b.text("#main_lblClaimantRegistrationPart3")).toBe("If you do not have an SSN, you can apply for disability by mail or apply for PFL by mail.");
    expect(b.all("ul.divMarginWithMarginLeft li > span")).toEqual([
      "Employer Account Number (EAN) or payroll tax account number",
      "Employer ZIP Code",
      "Grand Total subject wages (L)",
      "The physician/practitioner’s medical license",
      "Your California driver’s license or ID card",
    ]);

    const buttons = b.doc.querySelectorAll('.cards-row-outline input[type="submit"]');
    expect(buttons.map((x) => [x.getAttribute("name"), x.getAttribute("id"), x.getAttribute("value")])).toEqual([
      ["ctl00$main$cmdClaimantRegistration", "main_cmdClaimantRegistration", "Create Claimant Profile"],
      ["ctl00$main$cmdEmployerReg", "main_cmdEmployerReg", "Create Employer Profile"],
      ["ctl00$main$cmdMedicalProviderRegistration", "main_cmdMedicalProviderRegistration", "Create Physician/Practitioner Profile"],
      ["ctl00$main$CustomButton3", "main_CustomButton3", "Create Representative Profile"],
    ]);
    for (const x of buttons) expect(x.getAttribute("class")).toBe("button mb20 button-width-auto");
  });

  it("shows the top bar of a visitor with no profile: EDD Home, no Utilities, no name, an empty menu", async () => {
    const t = await atOptions();
    const b = t.browser;
    expect(b.all("#userBanner > li").map((s) => s.trim())).toEqual(["EDD Home", "myEDD", "Help", "Log Out"]);
    expect(b.has("#cmdUtilities")).toBe(false);
    expect(b.has("#lblUserName")).toBe(false);
    expect(b.text("nav#navigation")).toBe("");
  });

  it("opens the terms for a claimant and leaves the other profile types out", async () => {
    const t = await atOptions();
    const b = t.browser;
    await b.click("Create Employer Profile");
    expect(b.path).toBe("/static/info/not-simulated");
    await b.goto(OPTIONS);
    await b.click("Create Representative Profile");
    expect(b.path).toBe("/static/info/not-simulated");
    await b.goto(OPTIONS);
    await b.click("Create Claimant Profile");
    expect(b.path).toBe(TERMS);
    expect(b.h1()).toBe("Terms and Conditions");
  });

  it("answers at the old addresses by sending the browser on", async () => {
    const t = await atOptions();
    const b = t.browser;
    await b.goto("/sdio/register/terms");
    expect(b.path).toBe(TERMS);
    await b.goto("/sdio/home");
    expect(b.path).toBe(OPTIONS);
  });
});

describe("Terms and Conditions", () => {
  it("needs the box ticked, and says so in the error panel", async () => {
    const t = await atOptions();
    const b = t.browser;
    await b.click("Create Claimant Profile");
    expect(b.all("#userBanner > li").map((s) => s.trim())).toEqual(["EDD Home", "myEDD", "Utilities", "Help", "Log Out"]);
    expect(b.all("nav#navigation a")).toEqual(["Online", "By Location", "By Phone"]);
    expect(b.has('input[name="ctl00$main$frmTermsAndConditions$prtAgree$ctl00$chkValue"]')).toBe(true);
    await b.submit({});
    // A page that comes back with errors answers 200, as the live site does.
    expect(b.status).toBe(200);
    expect(b.path).toBe(TERMS);
    expect(b.text("#pageTitle_ucScreen_pnlValidationSummary")).toContain("You must agree to the Terms and Conditions to continue.");
    await b.submit({ agree: true });
    expect(b.path).toBe("/sdio/register/identity");
  });

  it("goes back to myEDD on Cancel", async () => {
    const t = await atOptions();
    const b = t.browser;
    await b.click("Create Claimant Profile");
    await b.submit({}, { action: "cancel" });
    expect(b.path).toBe("/myedd/s/");
  });
});

describe("Personal Information", () => {
  it("shows what the identity check found and cannot be changed", async () => {
    const t = await atPersonal();
    const b = t.browser;
    expect(b.h1()).toBe("Personal Information");
    expect(b.text("#main_lblFirstNameValue")).toBe(MAYA.identity.firstName);
    expect(b.text("#main_lblLastNameValue")).toBe(MAYA.identity.lastName);
    expect(b.text("#main_lblSocialSecurityNumberValue")).toBe(`XXX-XX-${MAYA.identity.ssn.slice(-4)}`);
    expect(b.text("#main_lblEmailAddressValue")).toBe(MAYA.email);
    expect(b.answer("firstName")).toBeUndefined();
  });

  it("brings up the two name boxes on Yes, on the same page", async () => {
    const t = await atPersonal();
    const b = t.browser;
    expect(b.answer("otherLastName1")).toBeUndefined();
    await b.submit({ usedOtherNames: "Y", gender: "Female" });
    // Yes posted the page back; Next then found no name.
    expect(b.path).toBe(PERSONAL);
    expect(b.answer("otherLastName1")).toBe("");
    expect(b.answer("otherLastName2")).toBe("");
    expect(b.answer("gender")).toBe("Female");
    expect(b.text("#pageTitle_ucScreen_pnlValidationSummary")).toContain("You must enter at least one other last name.");
    await b.submit({ otherLastName2: "Santos" });
    expect(b.path).toBe(CONTACT);
  });

  it("asks for both answers", async () => {
    const t = await atPersonal();
    const b = t.browser;
    await b.submit({});
    const errors = b.text("#pageTitle_ucScreen_pnlValidationSummary");
    expect(errors).toContain("Have you used any other last names? is required.");
    expect(errors).toContain("Gender Identity is required.");
  });
});

describe("Contact Information", () => {
  it("creates the profile with other names, a home address and a second phone", async () => {
    const t = await atPersonal();
    const b = t.browser;
    await b.submit({ usedOtherNames: "Y", otherLastName1: "Santos", gender: "Female" });
    expect(b.path).toBe(CONTACT);
    expect(b.h1()).toBe("Contact Information");
    expect(b.text("#main_lblAddress1Value")).toBe(MAYA.address.line1);
    // Electronic is chosen and both lists open on English, as in the picture.
    expect(b.answer("notification")).toBe("Electronic");
    expect(b.answer("spoken")).toBe("English");
    expect(b.doc.querySelector("#main_cmdCreateProfile")!.getAttribute("value")).toBe("Create Profile");

    await b.submit({ sameHome: "N" }, { action: "createProfile" });
    expect(b.text("#pageTitle_ucScreen_pnlValidationSummary")).toContain("Home Address 1 is required.");
    await b.submit(
      { homeLine1: "77 Orchard Way", homeCity: "Berkeley", homeState: "CA", homeZip: "94703", addPhone: "5105550199", addPhoneCell: true, notification: "Paper Mail" },
      { action: "createProfile" },
    );
    expect(b.path).toBe(COMPLETE);
    expect(b.h1()).toBe("Profile Complete");

    const profile = t.ep.state.accounts[0]!.sdio!;
    expect(profile.otherLastNames).toEqual(["Santos"]);
    expect(profile.residenceAddress).toMatchObject({ line1: "77 Orchard Way", city: "Berkeley", state: "CA", zip: "94703" });
    expect(profile.phones.map((p) => p.number)).toEqual([MAYA.phone, "5105550199"]);
    expect(profile.phones[1]!.cell).toBe(true);
    expect(profile.notification).toBe("Paper Mail");
    expect(b.text("#main_lblEddcan")).toBe(profile.eddcan);

    await b.click("myEDD");
    expect(b.path).toBe("/myedd/s/");
  });

  it("keeps the home address the same on Yes", async () => {
    const t = await atPersonal();
    await finishRegistration(t);
    const profile = t.ep.state.accounts[0]!.sdio!;
    expect(profile.residenceAddress).toEqual(profile.mailingAddress);
    expect(profile.otherLastNames).toEqual([]);
  });
});

describe("identity results", () => {
  it("shows Something Went Wrong when sharing is denied at ID.me", async () => {
    const t = await startTrial("di-idme-registration");
    await loginAs(t, MAYA);
    const b = t.browser;
    await registerSdio(t, MAYA, { idme: "deny" });
    expect(b.path).toBe(`${PUBLIC}/Common/DIACustomError.aspx`);
    expect(b.h1()).toBe("Something Went Wrong");
    expect(b.all("#userBanner > li").map((s) => s.trim())[0]).toBe("SDI Online Home");
    await b.click("Return to SDI Online");
    expect(b.path).toBe(OPTIONS);
  });

  it("offers ID.me when the first check needs more", async () => {
    const t = await startTrial("di-idme-registration");
    await loginAs(t, MAYA);
    const b = t.browser;
    await b.goto("/sdio/register/idme");
    expect(b.path).toBe(`${PUBLIC}/ExternalUser/ClaimantIdentityVerification.aspx`);
    expect(b.h1()).toBe("Verify Your Identity");
    expect(b.doc.querySelector("#main_lnkVerifyWithIdme")!.getAttribute("href")).toBe("/sdio/register/idme/start");
  });

  it("shows We Cannot Verify Your Identity when the check fails, with only Log out to press", async () => {
    const t = await startTrial("di-new-user-registration");
    t.ep.state.identities.find((r) => r.ssn === MAYA.identity.ssn)!.identityOutcome = "fail";
    await createMyEddAccount(t, MAYA);
    const b = t.browser;
    await registerSdio(t, MAYA);
    expect(b.path).toBe(`${PUBLIC}/ExternalUser/IdentityVerificationFailed.aspx`);
    expect(b.h1()).toBe("We Cannot Verify Your Identity");
    expect(b.text("#main_lblNotVerified")).toBe("Based on the information you provided, we were not able to verify your identity. You can apply by mail.");
    expect(t.ep.state.accounts[0]!.sdio).toBeUndefined();
    await b.click("Log out");
    expect(b.path).not.toContain("/DIAE/");
  });
});

describe("registration in a real browser", () => {
  const servers: Server[] = [];
  afterAll(async () => {
    await Promise.all(servers.map((s) => new Promise<void>((resolve) => s.close(() => resolve()))));
  });

  it("lays the four boxes out two to a row at equal height, and redraws Personal Information on Yes", async () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let browser: any;
    try {
      browser = await createRequire(import.meta.url)("playwright").chromium.launch({ args: ["--no-sandbox"] });
    } catch (e) {
      console.warn("[registration] no browser, skipping:", (e as Error)?.message ?? e);
      return;
    }
    try {
      const t = await atPersonal();
      const base = await new Promise<string>((resolve) => {
        const s = serve({ fetch: t.app.fetch, hostname: "127.0.0.1", port: 0 }, (info) => resolve(`http://127.0.0.1:${info.port}`));
        servers.push(s as unknown as Server);
      });
      const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
      await context.addCookies([...t.browser.cookies].map(([name, value]) => ({ name, value, url: base })));
      const page = await context.newPage();
      const problems: string[] = [];
      page.on("pageerror", (e: Error) => problems.push(e.message));
      page.on("response", (r: { status(): number; url(): string }) => {
        if (r.status() >= 400) problems.push(`${r.status()} ${r.url()}`);
      });

      await page.goto(base + OPTIONS);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const boxes: Array<{ x: number; y: number; w: number; h: number }> = await page.$$eval(".cards-row-outline .panel", (panels: any[]) =>
        panels.map((e) => {
          const r = e.getBoundingClientRect();
          return { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) };
        }),
      );
      expect(boxes).toHaveLength(4);
      // Two to a row, the left box 15px narrower, both as tall as the taller one.
      expect(boxes[0]!.y).toBe(boxes[1]!.y);
      expect(boxes[0]!.h).toBe(boxes[1]!.h);
      expect(boxes[2]!.h).toBe(boxes[3]!.h);
      expect(boxes[2]!.y).toBeGreaterThan(boxes[0]!.y + boxes[0]!.h);
      expect(boxes.map((r) => r.w)).toEqual([610, 625, 610, 625]);

      const yes = "#main_frmPersonalInformation_prtUsedOtherNames_ctl00_rblValue_0";
      const other = "#main_frmPersonalInformation_prtOtherLastName1_ctl00_txtValue";
      await page.goto(base + PERSONAL);
      expect(await page.locator(other).count()).toBe(0);
      await Promise.all([page.waitForNavigation(), page.click(yes)]);
      expect(await page.isChecked(yes)).toBe(true);
      await page.fill(other, "Santos");
      await page.selectOption("#main_frmPersonalInformation_prtGender_ctl00_ddlValue", "Female");
      await Promise.all([page.waitForNavigation(), page.click("#main_cmdNext")]);
      expect(new URL(page.url()).pathname).toBe(CONTACT);
      expect(problems).toEqual([]);
    } finally {
      await browser.close();
    }
  }, 60_000);
});

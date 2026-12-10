/**
 * The myEDD pages carry the real site's tags, classes, names and hooks.
 * Each selector below was read off the real pages or their component code;
 * docs/research/07_real_dom.md says which, and how sure each one is.
 */
import { describe, expect, it } from "vitest";
import { MAYA } from "../src/scenarios/people.ts";
import { startTrial, TestBrowser } from "./support/browser.ts";
import { loginAs } from "./support/oracle.ts";

const missing = (b: TestBrowser, selectors: string[]): string[] => selectors.filter((s) => !b.has(s));

/** Chrome every myEDD page shares. */
const CHROME = [
  "a.skip-link",
  "c-global-header > header[role=banner]",
  "c-utility-header .utility-header .header-cagov-logo img.pos-rel.logo-height",
  'c-utility-header .dropdown > a.dropdown-toggle.body-text[name="custom"][data-bs-toggle="dropdown"]',
  'c-utility-header ul.dropdown-menu li.selected-language a.dropdown-item[data-code="en_US"][data-id="myFocussedLink"]',
  'c-utility-header ul.dropdown-menu a.dropdown-item[data-code="es"]',
  "c-navigation nav.navbar.navbar-expand-lg.navbar-light.bg-light.gold-bar a.navbar-brand img.d-none.d-lg-block.d-md-block",
  "c-global-footer footer .top-footer.p-3 ul.help-links",
  "c-global-footer footer .bottom-footer.p-3 .container span",
  '[data-gym="simulation-banner"]',
];

describe("myEDD markup", () => {
  // The login page is the real compiled Lightning components. It renders and runs
  // in the browser, so the in-process form browser (which runs no script) cannot
  // see its markup. Its DOM, error state and in-place id behaviour are checked in
  // tests/myedd-ui.test.ts, which drives a real Chromium.

  // Create Your Account is the same: real components, checked in tests/myedd-ui.test.ts.

  it("forgot password page", async () => {
    const { browser: b } = await startTrial("di-forgot-password");
    await b.goto("/myedd/s/scpforgotpassword"); // the forgot link lives on the client-rendered login page
    expect(b.path).toBe("/myedd/s/scpforgotpassword");
    expect(b.doc.querySelector("body")!.getAttribute("class")).toBe("null comm-page-custom-scpforgotpassword");
    expect(
      missing(b, [
        ...CHROME,
        "body > c-scp-forgot-password",
        'h1.edd-mr-bottom.comp-header[data-id="skip-content"]',
        "p.help-text.edd-mr-bottom.intro-text",
        ".req-text.edd-mr-bottom > span.required-label",
        'c-input-email input.form-control.edd-input[name="email"][maxlength="128"]',
        ".edd-mr-bottom > .btn-row > button.edd-btn.edd-btn-secondary",
        '.edd-mr-bottom > .btn-row > button.edd-btn.edd-btn-primary[type="submit"]',
      ]),
    ).toEqual([]);
    expect(b.h1()).toBe("Forgot Password?");
  });

  // How the framework re-numbers element ids as the visitor moves between screens is
  // a client-side property of the real components, so it is checked against a real
  // browser in tests/myedd-ui.test.ts (the login field id matches email-input-N-N).

  it("verification, home and the logged-in menu", async () => {
    const t = await startTrial("di-pregnancy-standard");
    const b = t.browser;
    // The login page is a client component; log in through its backend, then follow on.
    const r = await b.apex<{ redirectUrl: string }>("SelfRegistration.dologin", { username: MAYA.email, password: MAYA.password });
    await b.goto(r.redirectUrl);
    expect(b.doc.querySelector("body")!.getAttribute("class")).toBe("null comm-page-custom-scpmfachallenge");
    expect(
      missing(b, [
        "body > c-mfa-challenge",
        ".container-fluid.main-content .left-div-form",
        'c-mfa-challenge-factor-type h1.edd-mr-bottom.comp-header[data-id="skip-content"]',
        "c-mfa-challenge-factor-type p.intro-text.edd-mr-bottom",
        "c-mfa-challenge-factor-type button.edd-btn.edd-mr-bottom.edd-btn-primary > .d-flex.align-items-center.justify-content-center > i.ca-gov-icon-email.edd-icon",
      ]),
    ).toEqual([]);
    await b.submit({});
    expect(
      missing(b, [
        'c-mfa-factor-challenge > c-passcode > h1.edd-mr-bottom.comp-header[data-id="skip-content"]',
        "c-passcode > p.intro-text.edd-mr-bottom > b",
        "c-passcode > .req-text.edd-mr-bottom > span.required-label.edd-mr-bottom",
        'c-passcode > .form-group.edd-mr-bottom > input.form-control.edd-input.validate[name="Verification Code"][id^="passcodeInput-"]',
        'c-passcode p.edd-alert-text.text-danger.d-none.d-flex.verificationcode-error[id^="passcodeError-"]',
        'c-passcode button.edd-btn.edd-btn-primary[data-type="submit"]',
        "c-passcode span > a.body-text",
      ]),
    ).toEqual([]);
    await loginAs(t, MAYA);
    expect(
      missing(b, [
        'button.navbar-toggler.nav-icon3[data-bs-toggle="collapse"][aria-label="Toggle navigation"] > span.navbar-toggler-icon.open',
        '.navbar-collapse.hideMenu[id^="navbarNavDropdown-"] > ul.navbar-nav > li.nav-item > a.nav-link.d-lg-grid.text-lg-center.active.home-icon[aria-current="page"] > span.ca-gov-icon-home.nav-icon.home-icon',
        "a.nav-link.profile-icon > span.ca-gov-icon-person.nav-icon.profile-icon",
        "a.nav-link.logout-icon > span.ca-gov-icon-arrow-fill-left.nav-icon.logout-icon",
        'c-benefits-app-entitlement > .edd-form-information > .edd-mr-bottom > .form-element.edd-mr-bottom > button.edd-btn.edd-btn-primary.button-width.button-service-styles[name="sdi_claimant"]',
        'button[name="ui_claimant"]',
        'button[name="bos_payee"]',
      ]),
    ).toEqual([]);
    expect(b.all("c-benefits-app-entitlement button")).toEqual(["Unemployment", "Disability and Paid Family Leave", "Benefit Overpayments"]);
    expect(b.all("ul.navbar-nav a")).toEqual(["myEDD Home", "My Profile", "Log Out"]);
  });

  it("account setup screens", async () => {
    const t = await startTrial("di-new-user-registration");
    const b = t.browser;
    // Create Your Account and Check Your Email are client components; register through their backend.
    await b.goto("/myedd/s/scpregistration");
    await b.apex("SelfRegistration.oktaUserCreation", { email: MAYA.email, password: MAYA.password, language: "en-US", locale: "en_US" });
    await b.goto(t.ep.state.mail.at(-1)!.link!.href);
    await loginAs(t, MAYA).catch(() => undefined); // stops at the security question
    expect(b.path).toBe("/myedd/s/securityquestion");
    expect(
      missing(b, [
        "body > c-security-question",
        "p.req-text.edd-mr-bottom > span.edd-required.fw-bold",
        '.form-element.edd-mr-bottom.selectQuestion-combo > c-enhanced-dropdown[data-id="dropdown"]',
        'input.form-control.edd-input[name="answer"][data-comp="text-input"][id^="secQuestInput-"]',
        'p.edd-alert-texts.text-danger.d-flex.d-none[id^="secQuestAlert-"]',
        '.form-element.edd-mr-bottom > button.edd-btn.edd-btn-primary.btn-sm[type="submit"]',
      ]),
    ).toEqual([]);
    expect(b.text("c-enhanced-dropdown .slds-truncate")).toBe("Select a question");
    await b.submit({ question: MAYA.securityQuestion.question, answer: MAYA.securityQuestion.answer });
    expect(missing(b, ['c-message > .edd-form-information > .edd-mr-bottom > h1.comp-header[data-id="skip-content"]', "c-message p.intro-text", "c-message c-button > button.edd-btn.edd-btn-primary"])).toEqual([]);
    await b.click("Continue");
    expect(b.path).toBe("/myedd/s/enrollmfa");
    // The real component names these two buttons the wrong way round.
    expect(missing(b, ['.btn-row.edd-mr-bottom.w-max-content c-button > button.edd-btn.edd-btn-primary[name="phone"]', 'c-button > button[name="text"]', "a.body-text"])).toEqual([]);
    expect(b.text('button[name="phone"]')).toBe("Text Message");
    expect(b.text('button[name="text"]')).toBe("Phone Call");
    await b.click("Phone Call");
    expect(
      missing(b, [
        'c-enroll-s-m-s-factor input.form-control.edd-input.user-phone-number[name="phone"][maxlength="14"][placeholder="(___) ___ - ____"][id^="callPhoneInput-"]',
        "c-enroll-s-m-s-factor p.edd-alert-text.text-danger.phone-field-error",
        'c-enroll-s-m-s-factor button.edd-btn.edd-btn-primary[name="callButton"][data-type="submit"]',
      ]),
    ).toEqual([]);
    await b.click("Choose another verification option.");
    await b.click("Use my email instead.");
    expect(b.h1()).toBe("Login Verification Confirmed");
  });
});

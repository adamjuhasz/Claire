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
  it("login page", async () => {
    const { browser: b } = await startTrial("di-pregnancy-standard");
    expect(b.doc.querySelector("body")!.getAttribute("class")).toBe("null comm-page-login-home");
    expect(
      missing(b, [
        ...CHROME,
        "body > c-scp-login",
        "c-scp-login .login-bg.main-content > .container > .row.justify-content-md-center.edd-body",
        '.left-section.d-none.d-lg-block .login-image-container .login-text-overlay h1.comp-header[data-id="skip-content"]',
        ".right-section h1.comp-header.d-lg-none.d-md-block.d-sm-block",
        ".right-section h2.login-title.d-lg-block.d-md-block.d-none",
        ".right-section .edd-form-information.error-info-desktop",
        '.edd-form .form-element.edd-mr-bottom > c-input-email[data-comp="email-input"] .form-group > label.form-control-label',
        'c-input-email input.form-control.edd-input[type="email"][name="email"][autocomplete="off"]',
        'c-input-email p.edd-alert-text.text-danger.d-none.d-flex > span.ca-gov-icon-warning-circle.edd-required.pe-2',
        'c-input-password[data-comp="password-input"] .input-group > input.form-control.password-field[type="password"][name="Login password"][maxlength="72"]',
        'c-input-password .input-group > span.input-group-text.edd-password-toggle.set-visibility[role="button"][tabindex="0"] > i.ca-gov-icon-eye.set-icon',
        "c-input-password p.edd-alert-text.text-danger.pb-2.d-none.d-flex",
        ".edd-form a.language-link.forget-pwd",
        '.edd-form .form-element.edd-mr-bottom > button.edd-btn.edd-btn-primary[type="submit"]',
        ".edd-form p.text-size",
        ".edd-form .form-element > button.edd-btn.edd-btn-secondary",
        ".edd-form .illustration-height",
        ".mobile-image-container img.loginleftimg-sm",
      ]),
    ).toEqual([]);
    // Ids as on a cold load of the real page.
    expect(b.doc.querySelector('input[name="email"]')!.getAttribute("id")).toBe("email-input-1-7");
    expect(b.doc.querySelector('input[name="email"]')!.getAttribute("aria-describedby")).toBe("emailError-7");
    expect(b.doc.querySelector('input[name="Login password"]')!.getAttribute("id")).toBe("password-input-1-8");
    expect(b.doc.querySelector('label[for="password-input-1-8"]')!.text.trim()).toBe("Password");
    // No `href` anywhere: the real links move by script.
    expect(b.doc.querySelectorAll("a[href]")).toHaveLength(0);
    expect(b.all("c-global-footer ul.help-links.d-md-inline a")).toEqual(["Contact EDD", "Conditions of Use", "Privacy Policy", "Accessibility"]);
  });

  it("a failed login shows the error state the real components use", async () => {
    const { browser: b } = await startTrial("di-pregnancy-standard");
    await b.submit({ email: "", "Login password": "" });
    expect(missing(b, ["c-input-email input.edd-input-error", "c-input-email p.edd-alert-text.text-danger.d-flex span.errorColor", "c-input-password input.edd-input-error"])).toEqual([]);
    expect(b.has("c-input-email p.edd-alert-text.d-none")).toBe(false);
    await b.submit({ email: MAYA.email, "Login password": "wrong" });
    expect(
      missing(b, [
        '.error-info-desktop > .edd-mr-top-bottom[data-id="errorCard"] > c-card > .card.card-error-border > .card-style.slds-p-around_medium.card-error > h2[id^="cardTitle-"]',
        'c-card h2 > span.ca-gov-icon-info-line[aria-hidden="true"]',
        "c-card h2 > span.card-title-text",
        'c-card div[id^="cardBody-"]',
      ]),
    ).toEqual([]);
    // The page was drawn again in place, so the ids did not move.
    expect(b.doc.querySelector('input[name="email"]')!.getAttribute("id")).toBe("email-input-1-7");
  });

  it("registration page", async () => {
    // A browser that opens this page first, as the real capture did.
    const t = await startTrial("di-new-user-registration");
    const b = new TestBrowser(t.app);
    b.cookies.set("gym_episode", t.browser.cookies.get("gym_episode")!);
    await b.goto("/myedd/s/scpregistration");
    expect(b.doc.querySelector("body")!.getAttribute("class")).toBe("null comm-page-custom-scpregistration");
    expect(
      missing(b, [
        ...CHROME,
        "body > c-registration",
        "c-registration .container-fluid.white-background.main-content > .row.justify-content-md-center.edd-body > .col.col-lg-6.center-div > .left-div-form",
        '.edd-form-information > h1.edd-mr-bottom.comp-header[data-id="skip-content"]',
        ".edd-form-information > p.edd-mr-bottom.intro-text",
        ".edd-form-information > p.edd-mr-bottom > span.edd-required.fw-bold",
        'c-input-email[data-comp="email-input"] input[name="email"][maxlength="128"]',
        "c-input-email label.form-control-label > span.required-label",
        'c-input-email[data-comp="confirm-email-input"] input[name="confirm-email"]',
        'c-input-password[data-comp="password-input"] input.password-field[name="password"]',
        'c-input-password .pwd-req-set > p.toAddCss.d-flex[data-id="length"] > i.ca-gov-icon-close-mark.invisible[role="img"][aria-label="Fail"]',
        '.pwd-req-set > p[data-id="letter"]',
        '.pwd-req-set > p[data-id="number"]',
        '.pwd-req-set > p[data-id="sym"]',
        'c-input-password[data-comp="confirm-password-input"] input[name="confirm-password"]',
        ".form-element.edd-mr-bottom > .form-group > .form-element.edd-mr-bottom.selectQuestion-combo > c-enhanced-dropdown > label.form-control-label.pb-2",
        "c-enhanced-dropdown p.body-text.edd-mr-bottom",
        "c-enhanced-dropdown .slds-form-element > .slds-form-element__control > .slds-combobox_container > .slds-combobox.slds-dropdown-trigger.slds-dropdown-trigger_click.input-width.drop",
        'c-enhanced-dropdown .slds-input_faux.slds-combobox__input[role="combobox"][tabindex="0"][aria-haspopup="listbox"][aria-invalid="false"] > span.slds-truncate',
        'c-enhanced-dropdown .slds-dropdown.slds-dropdown_fluid.slds-dropdown_length-7.dropdown-custom[role="listbox"] > ul.slds-listbox.slds-listbox_vertical',
        'li.slds-listbox__item[role="presentation"][data-value="en_US"][data-label="English"][data-option="drop"] > .listboxoption-state.focusn[role="option"][aria-selected="true"] > span.option-row-country > span.country-label',
        '.d-flex > .edd-checkbox > input.edd-checkbox__input#flexCheckDefault-1[type="checkbox"][aria-describedby="checkBoxError-1"]',
        'label.edd-checkbox__label.body-text[for="flexCheckDefault-1"]',
        "p#checkBoxError-1.edd-alert-text.text-danger.alert-margin.d-none.d-flex.terms-conditions",
        'button.edd-btn.edd-btn-primary[type="submit"]',
        'c-app-modal[data-id="childModal"]',
      ]),
    ).toEqual([]);
    const ids = ["email", "confirm-email", "password", "confirm-password"].map((name) => b.doc.querySelector(`input[name="${name}"]`)!.getAttribute("id"));
    expect(ids).toEqual(["email-input-1-7", "confirm-email-input-1-8", "password-input-1-9", "confirm-password-input-1-11"]);
    expect(b.doc.querySelector("c-enhanced-dropdown .drop")!.getAttribute("id")).toBe("dropbox1-12");
    expect(b.all("c-enhanced-dropdown span.country-label")).toEqual(["English", "հայերեն", "简体中文", "繁體中文", "한국어", "Español", "Tagalog", "Tiếng Việt"]);
    expect(b.all(".pwd-req-set p")).toEqual(["Use 10 or more characters", "Use uppercase and lowercase letters", "Use a number", "Use a symbol (such as !@#$)"]);
  });

  it("forgot password page", async () => {
    const { browser: b } = await startTrial("di-forgot-password");
    await b.click("Forgot password?");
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

  it("moves the id numbers when the visitor moves to another screen, as the real framework does", async () => {
    const { browser: b } = await startTrial("di-forgot-password");
    await b.click("Forgot password?");
    const first = b.doc.querySelector('input[name="email"]')!.getAttribute("id");
    expect(first).not.toBe("email-input-1-7");
    expect(first).toMatch(/^email-input-1-\d+$/);
    // The hooks that do not move.
    expect(b.has('c-input-email[data-comp="email-input"] input[name="email"]')).toBe(true);
  });

  it("verification, home and the logged-in menu", async () => {
    const t = await startTrial("di-pregnancy-standard");
    const b = t.browser;
    await b.submit({ email: MAYA.email, "Login password": MAYA.password });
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
    await b.goto("/myedd/s/scpregistration");
    await b.submit({ email: MAYA.email, "confirm-email": MAYA.email, password: MAYA.password, "confirm-password": MAYA.password, terms: true });
    expect(missing(b, ['h1.edd-mr-bottom-header.comp-header[data-id="skip-content"]', "div.intro-text a.intro-text", ".pt-30 c-button button.edd-btn.edd-btn-primary"])).toEqual([]);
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

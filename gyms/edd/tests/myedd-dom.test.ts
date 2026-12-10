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
    // The live title is the page name alone.
    expect(b.doc.querySelector("head > title")!.text).toBe("Forgot Password?");
    // The page links the font stylesheets the Lightning pages link, ahead of its own styles,
    // so "Bree Serif" and "Public Sans" are real fonts here too.
    expect(b.doc.querySelectorAll('head > link[rel="stylesheet"]').map((l) => l.getAttribute("href"))).toEqual([
      "/sfsites/c/resource/edd_fonts/bree_serif.css",
      "/sfsites/c/resource/edd_fonts/public_sans.css",
      "/static/site.css",
    ]);
    for (const [sheet, family] of [
      ["bree_serif.css", "Bree Serif"],
      ["public_sans.css", "Public Sans"],
    ] as const) {
      await b.goto(`/sfsites/c/resource/edd_fonts/${sheet}`);
      expect(b.status).toBe(200);
      expect(b.html).toContain(`font-family: '${family}'`);
    }
    // The page keeps the simulation banner and stays out of search indexes.
    await b.goto("/myedd/s/scpforgotpassword");
    expect(b.has('head > meta[name="robots"][content="noindex, nofollow"]')).toBe(true);
    expect(b.has('[data-gym="simulation-banner"]')).toBe(true);
  });

  // How the framework re-numbers element ids as the visitor moves between screens is
  // a client-side property of the real components, so it is checked against a real
  // browser in tests/myedd-ui.test.ts (the login field id matches email-input-N-N).

  it("verification, home and the logged-in menu", async () => {
    const t = await startTrial("di-pregnancy-standard");
    const b = t.browser;
    // The login page is a client component; log in through its backend, then follow on.
    await b.apex("SelfRegistration.dologin", { username: MAYA.email, password: MAYA.password });
    await b.goto("/myedd/s/scpmfachallenge");
    expect(b.doc.querySelector("body")!.getAttribute("class")).toBe("null comm-page-custom-scpmfachallenge");
    // The page itself is a client component; its markup is checked in a real
    // browser in tests/myedd-ui.test.ts. Here: the shell names the route.
    expect(b.doc.querySelector(".siteforceContentArea .ui-widget")).not.toBeNull();
    await loginAs(t, MAYA);
    expect(
      missing(b, [
        'button.navbar-toggler.nav-icon3[data-bs-toggle="collapse"][aria-label="Toggle navigation"] > span.navbar-toggler-icon.open',
        '.navbar-collapse.hideMenu[id^="navbarNavDropdown-"] > ul.navbar-nav > li.nav-item > a.nav-link.d-lg-grid.text-lg-center.active.home-icon[aria-current="page"] > span.ca-gov-icon-home.nav-icon.home-icon',
        "a.nav-link.profile-icon > span.ca-gov-icon-person.nav-icon.profile-icon",
        "a.nav-link.logout-icon > span.ca-gov-icon-arrow-fill-left.nav-icon.logout-icon",
        // Home as EDD's 2026 tutorial pictures it. The tiles are the gym's own markup
        // (the live page was never captured), so they are marked `data-gym`.
        'body > c-scp-home [data-gym="home"] h1.comp-header[data-id="skip-content"]',
        '[data-gym="home-tiles"] > [data-gym="home-tile"] > button.edd-btn.edd-btn-primary[name="sdi_claimant"][data-gym-href="/sdio/home"]',
        '[data-gym="home-tile"] > button.edd-btn.edd-btn-primary[name="ui_claimant"]',
        '[data-gym="home-tile"] > button.edd-btn.edd-btn-primary[name="bos_payee"]',
      ]),
    ).toEqual([]);
    expect(b.h1()).toBe("myEDD Home");
    expect(b.all('[data-gym="home"] p.intro-text')).toEqual(["Select your EDD service."]);
    // Each tile, word for word from the picture: title, description, button.
    expect(b.doc.querySelectorAll('[data-gym="home-tile"]').map((tile) => tile.querySelectorAll("h2, p, button").map((e) => e.text.replace(/\s+/g, " ").trim()))).toEqual([
      ["Unemployment", "Apply for unemployment benefits, create an online account, or manage your claim.", "UI Online"],
      ["Disability and Paid Family Leave", "Apply for disability or family leave benefits, create an online account, or manage your disability claim.", "SDI Online"],
      ["Benefit Overpayments", "View your benefit overpayment balance, make a payment, or set up an installment agreement.", "Benefit Overpayment Services"],
    ]);
    expect(b.doc.querySelectorAll('[data-gym="home-tile"] button').map((e) => e.getAttribute("name"))).toEqual(["ui_claimant", "sdi_claimant", "bos_payee"]);
    // The component of the account recovery page is not on Home.
    expect(b.has("c-benefits-app-entitlement")).toBe(false);
    expect(b.all("ul.navbar-nav a")).toEqual(["myEDD Home", "My Profile", "Log Out"]);
  });

  // The security question and login verification screens are Lightning pages; tests/myedd-ui.test.ts checks their DOM in a real browser.
});

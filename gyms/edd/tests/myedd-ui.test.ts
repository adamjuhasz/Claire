/**
 * Browser-level fidelity checks for the myEDD login page.
 *
 * The login page is the real compiled Lightning Web Components. It renders and
 * runs in the browser and updates in place, so the in-process form browser (which
 * runs no script) cannot see or drive it. This serves the gym over http and drives
 * it with a real Chromium through Playwright, the same way an agent would.
 *
 * It skips cleanly where no browser can launch, so the fast in-process suite stays
 * the floor on machines without Chromium. Assertions use plain locator reads and
 * vitest's expect (Playwright's own web-first matchers are not loaded here), so we
 * wait explicitly before reading.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { serve } from "@hono/node-server";
import { createRequire } from "node:module";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import type { Server } from "node:http";
// `playwright` is a pre-installed tool in the cloud test environment, not a
// package dependency, so it is resolved through Node (not the bundler) and the
// types are kept loose. The suite skips where it cannot be loaded.
type Browser = { newContext(): Promise<BrowserContext>; close(): Promise<void> };
type BrowserContext = { newPage(): Promise<Page>; close(): Promise<void> };
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Page = any;
import { createApp, EpisodeStore, type EpisodeRuntime } from "../src/index.ts";
import { MAYA } from "../src/seed/people.ts";
import { skeleton } from "./support/dom-skeleton.ts";
import { codeFrom } from "../src/testing/browser.ts";

const SITUATION = "claimant";

let store: EpisodeStore;
let server: Server;
let base = "";
let browser: Browser | undefined;

beforeAll(async () => {
  store = new EpisodeStore(SITUATION);
  const app = createApp(store);
  base = await new Promise<string>((resolve) => {
    const s = serve({ fetch: app.fetch, hostname: "127.0.0.1", port: 0 }, (info) => resolve(`http://127.0.0.1:${info.port}`));
    server = s as unknown as Server;
  });
  try {
    const require = createRequire(import.meta.url);
    const { chromium } = require("playwright");
    browser = await chromium.launch({ args: ["--no-sandbox"] });
  } catch (e) {
    console.warn("[myedd-ui] no browser, skipping fidelity checks:", (e as Error)?.message ?? e);
    browser = undefined;
  }
}, 60_000);

afterAll(async () => {
  await browser?.close();
  await new Promise<void>((resolve) => (server ? server.close(() => resolve()) : resolve()));
});

/** Open a fresh browser tab tied to a new episode, landed on the login page. */
async function openLogin(query = ""): Promise<{ page: Page; close: () => Promise<void> }> {
  const ep = store.create({ situation: SITUATION, timeScale: 0 });
  const context = await browser!.newContext();
  const page = await context.newPage();
  await page.goto(`${base}/__gym/enter/${ep.id}`);
  await page.goto(`${base}/myedd/s/login${query}`);
  await page.locator('input[name="email"]').waitFor({ state: "visible" });
  return { page, close: () => context.close() };
}

/** Open a fresh tab on an arbitrary myEDD page, tied to a new episode in a starting state. */
async function openPage(
  situation: string,
  pagePath: string,
  faults?: { mfa?: boolean },
): Promise<{ page: Page; ep: EpisodeRuntime; close: () => Promise<void> }> {
  const ep = store.create({ situation, timeScale: 0, faults });
  const context = await browser!.newContext();
  const page = await context.newPage();
  await page.setViewportSize({ width: 1280, height: 1800 });
  await page.goto(`${base}/__gym/enter/${ep.id}`);
  await page.goto(`${base}${pagePath}`);
  return { page, ep, close: () => context.close() };
}

/** Set DUMP_SHOTS to a folder to keep a full-page picture of each test's last screen. */
async function snap(page: Page, name: string): Promise<void> {
  const dir = process.env.DUMP_SHOTS;
  if (!dir) return;
  mkdirSync(dir, { recursive: true });
  await page.screenshot({ path: `${dir}/${name.replace(/[^a-z0-9]+/gi, "-").slice(0, 60)}.png`, fullPage: true });
}

/** The text of the first match, once it is on the page. */
async function textOf(page: Page, selector: string): Promise<string> {
  const loc = page.locator(selector).first();
  await loc.waitFor({ state: "visible" });
  return ((await loc.textContent()) ?? "").replace(/\s+/g, " ").trim();
}

const path = (page: Page): string => new URL(page.url()).pathname;

const run = (name: string, fn: (page: Page) => Promise<void>, query = "") =>
  it(name, async () => {
    if (!browser) {
      console.warn(`[myedd-ui] no browser available, skipping: ${name}`);
      return;
    }
    const { page, close } = await openLogin(query);
    try {
      await fn(page);
      await snap(page, `login-${name}`);
    } finally {
      await close();
    }
  }, 20_000);

describe("myEDD login page (real Lightning components)", () => {
  run("renders the real page shape: no <form>, stable field names, scripted links", async (page) => {
    expect(await page.locator("form").count()).toBe(0);

    const email = page.locator('input[name="email"]');
    expect(await email.getAttribute("type")).toBe("email");
    expect(await email.getAttribute("id")).toMatch(/^email-input-\d+-\d+$/);
    expect(await email.getAttribute("aria-describedby")).toMatch(/^emailError-\d+$/);
    expect(await page.locator('c-input-email[data-comp="email-input"]').count()).toBe(1);

    expect(await page.locator('input[name="Login password"]').getAttribute("type")).toBe("password");

    const forgot = page.locator("a.forget-pwd");
    expect(await forgot.textContent()).toBe("Forgot password?");
    expect(await forgot.getAttribute("href")).toBe("javascript:void(0)");

    expect(await page.getByRole("button", { name: "Log In" }).count()).toBe(1);
    expect(await page.getByRole("button", { name: "Create Account" }).count()).toBe(1);
    expect(await textOf(page, '[data-gym="simulation-banner"]')).toContain("This is not the Employment Development Department");
  });

  run("treats an empty form as a failed login: the card shows and no field is flagged", async (page) => {
    const errors: string[] = [];
    page.on("pageerror", (e: unknown) => errors.push(String(e)));
    await page.getByRole("button", { name: "Log In" }).click();
    expect(await textOf(page, '[data-id="errorCard"] .card-title-text')).toBe("Login Failed");
    await page.waitForURL("**#invalid");
    expect(await page.locator("[id^=emailError]").isVisible()).toBe(false);
    expect(await page.locator("[id^=passwordError]").isVisible()).toBe(false);
    expect(path(page)).toBe("/myedd/s/login");
    expect(errors).toEqual([]);
  });

  run("shows a Login Failed card for a wrong password and stays put", async (page) => {
    await page.locator('input[name="email"]').fill(MAYA.email);
    await page.locator('input[name="Login password"]').fill("wrong");
    await page.getByRole("button", { name: "Log In" }).click();
    expect(await textOf(page, '[data-id="errorCard"] .card-title-text')).toBe("Login Failed");
    expect(await textOf(page, '[data-id="errorCard"] [id^=cardBody] span')).toBe("The email or password you entered does not match our records.");
    // The card is the live one: a red title bar with the info icon, and the body under it.
    expect(await page.locator('[data-id="errorCard"] .card.card-error-border > .card-style.card-error h2 > span.ca-gov-icon-info-line').count()).toBe(1);
    expect(await page.locator('[data-id="errorCard"] .card > .card-body.slds-p-around_medium > lightning-formatted-rich-text.card-body-text').count()).toBe(1);
    await page.waitForURL("**#invalid");
    expect(path(page)).toBe("/myedd/s/login");
    // Typing again clears the card.
    await page.locator('input[name="Login password"]').pressSequentially("x");
    await page.locator('[data-id="errorCard"]').waitFor({ state: "detached" });
  });

  run("tells the same story for an unknown email as for a known one", async (page) => {
    await page.locator('input[name="email"]').fill("nobody@example.com");
    await page.locator('input[name="Login password"]').fill("wrong");
    await page.getByRole("button", { name: "Log In" }).click();
    expect(await textOf(page, '[data-id="errorCard"] .card-title-text')).toBe("Login Failed");
    expect(path(page)).toBe("/myedd/s/login");
  });

  run("sends a correct password on to the verification step, with the live address", async (page) => {
    await page.locator('input[name="email"]').fill(MAYA.email);
    await page.locator('input[name="Login password"]').fill(MAYA.password);
    await Promise.all([page.waitForURL("**/myedd/s/scpmfachallenge?**"), page.getByRole("button", { name: "Log In" }).click()]);
    const url = new URL(page.url());
    expect(url.pathname).toBe("/myedd/s/scpmfachallenge");
    expect([...url.searchParams.keys()]).toEqual(["language", "stateToken", "userEmail"]);
    expect(url.searchParams.get("language")).toBe("en_US");
    expect(url.searchParams.get("stateToken")).toMatch(/^\w{32}$/);
  });

  run("Enter in a field presses Log In", async (page) => {
    await page.locator('input[name="email"]').fill(MAYA.email);
    await page.locator('input[name="Login password"]').fill(MAYA.password);
    await Promise.all([page.waitForURL("**/myedd/s/scpmfachallenge?**"), page.locator('input[name="Login password"]').press("Enter")]);
    expect(path(page)).toBe("/myedd/s/scpmfachallenge");
  });

  run("keeps a device token cookie for a year and sends it with the login", async (page) => {
    const sent: Array<Record<string, unknown>> = [];
    page.on("request", (r: { url(): string; postDataJSON(): Record<string, unknown> }) => {
      if (r.url().endsWith("/apex/SelfRegistration.dologin")) sent.push(r.postDataJSON());
    });
    await page.locator('input[name="email"]').fill(MAYA.email);
    await page.locator('input[name="Login password"]').fill("wrong");
    await page.getByRole("button", { name: "Log In" }).click();
    await page.locator('[data-id="errorCard"]').waitFor({ state: "visible" });
    expect(Object.keys(sent[0]!)).toEqual(["username", "password", "deviceToken"]);
    expect(sent[0]!.deviceToken).toMatch(/^[0-9a-f]{32}$/);
  });

  run("the password Show control reveals and hides the value", async (page) => {
    const pwd = page.locator('input[name="Login password"]');
    await pwd.fill("secret");
    expect(await pwd.getAttribute("type")).toBe("password");
    const toggle = page.locator(".edd-password-toggle.set-visibility");
    // The live text node is a non-breaking space and the word, which keeps a gap after the eye icon.
    expect(await toggle.textContent()).toBe("\xa0Show");
    await toggle.click();
    expect(await pwd.getAttribute("type")).toBe("text");
    expect(await toggle.textContent()).toBe("\xa0Hide");
    await toggle.click();
    expect(await pwd.getAttribute("type")).toBe("password");
  });

  run("the forgot-password link goes to the reset page", async (page) => {
    await Promise.all([page.waitForURL("**/myedd/s/scpforgotpassword?language=en_US"), page.locator("a.forget-pwd").click()]);
    expect(path(page)).toBe("/myedd/s/scpforgotpassword");
  });

  for (const [label, name] of [
    ["Contact EDD", "contact"],
    ["Conditions of Use", "conditions"],
    ["Privacy Policy", "privacy"],
    ["Accessibility", "accessibility"],
  ] as const) {
    run(`the footer link ${label} opens its page`, async (page) => {
      const [response] = await Promise.all([
        page.waitForResponse((r: { url(): string }) => new URL(r.url()).pathname.includes("/info/")),
        page.locator("c-global-footer ul.help-links a", { hasText: label }).first().click(),
      ]);
      expect(response.status()).toBe(200);
      await page.waitForURL(`**/static/info/${name}`);
      expect(path(page)).toBe(`/static/info/${name}`);
      expect(await textOf(page, "h1")).toBe(label);
    });
  }

  run("Create Account goes to registration", async (page) => {
    await Promise.all([page.waitForURL("**/myedd/s/scpregistration?language=en_US"), page.getByRole("button", { name: "Create Account" }).click()]);
    expect(path(page)).toBe("/myedd/s/scpregistration");
  });

  run(
    "shows the Email Confirmed card after a confirmation link",
    async (page) => {
      expect(await textOf(page, '[data-id="successCard"] .card-title-text')).toBe("Email Confirmed");
      expect(await textOf(page, '[data-id="successCard"] [id^=cardBody] span')).toBe("You can now log in to your account.");
      expect(await page.locator('[data-id="successCard"] .card-success-border .card-success span.ca-gov-icon-check-line').count()).toBe(1);
      // A reload drops the notice from the address and from the page.
      await page.reload();
      await page.locator('input[name="email"]').waitFor({ state: "visible" });
      expect(new URL(page.url()).searchParams.get("RegStatus")).toBeNull();
      expect(await page.locator('[data-id="successCard"]').count()).toBe(0);
    },
    "?language=en_US&RegStatus=Success",
  );

  run(
    "shows the Email Already Confirmed card when a link is reused",
    async (page) => {
      expect(await textOf(page, '[data-id="alreadyRegCard"] .card-title-text')).toBe("Email Already Confirmed");
    },
    "?language=en_US&RegStatus=Register",
  );

  it("replaces the form with Confirmation Email Expired for an expired link", async () => {
    if (!browser) return;
    const { page, close } = await openPage(SITUATION, "/myedd/s/login?language=en_US&RegStatus=Expired");
    try {
      expect(await textOf(page, "h1.error-or-email-expired")).toBe("Confirmation Email Expired");
      expect(await textOf(page, "p.intro-text")).toBe("We're sorry, your confirmation email expired. Your information was not saved. You will need to create your account again.");
      expect(await page.locator('input[name="email"]').count()).toBe(0);
      expect(await page.locator(".login-bg-non.main-content").count()).toBe(1);
      expect(await page.title()).toBe("Confirmation Email Expired");
      await snap(page, "login-expired-link");
      await Promise.all([page.waitForURL("**/myedd/s/scpregistration?language=en_US"), page.getByRole("button", { name: "Create Account" }).click()]);
    } finally {
      await close();
    }
  }, 20_000);

  it("goes straight to the service picker when no code is owed", async () => {
    if (!browser) return;
    const { page, close } = await openPage(SITUATION, "/myedd/s/login", { mfa: false });
    try {
      await page.locator('input[name="email"]').fill(MAYA.email);
      await page.locator('input[name="Login password"]').fill(MAYA.password);
      await Promise.all([page.waitForURL("**/myedd/s/?language=en_US"), page.getByRole("button", { name: "Log In" }).click()]);
      expect(await page.evaluate("window.localStorage.getItem('sessionLanguage')")).toBe("en-US");
    } finally {
      await close();
    }
  }, 20_000);
});

const REG_SITUATION = "no-account";
const GOOD_PASSWORD = "Sunflower#2026x";

/** The outline of a real page, read off a capture of the live site. */
const realOutline = (name: string): string[] => readFileSync(new URL(`./fixtures/myedd/${name}.outline.txt`, import.meta.url), "utf8").trimEnd().split("\n");

/**
 * The page's own outline. `page.content()` reads the document from outside the
 * page's script world, so it sees through the component boundaries.
 * Set DUMP_OUTLINE to a folder to keep a copy for a side-by-side diff.
 */
async function outlineOf(page: Page, root: string, name: string): Promise<string[]> {
  const lines = skeleton(await page.content(), root);
  const dir = process.env.DUMP_OUTLINE;
  if (dir) {
    mkdirSync(dir, { recursive: true });
    writeFileSync(`${dir}/${name}.txt`, lines.join("\n") + "\n");
  }
  return lines;
}

/** The four registration fields and their error lines. */
const REG = {
  email: 'c-input-email[data-comp="email-input"]',
  confirmEmail: 'c-input-email[data-comp="confirm-email-input"]',
  password: 'c-input-password[data-comp="password-input"]',
  confirmPassword: 'c-input-password[data-comp="confirm-password-input"]',
  terms: "p.terms-conditions",
};

/** What a field's error line says, or "" while the line is hidden. */
async function errorOf(page: Page, field: string): Promise<string> {
  const line = page.locator(field === REG.terms ? field : `${field} p.edd-alert-text`);
  await line.waitFor({ state: "attached" });
  if (((await line.getAttribute("class")) ?? "").split(/\s+/).includes("d-none")) return "";
  return ((await line.textContent()) ?? "").replace(/\s+/g, " ").trim();
}

/** Wait until a field's error line says `text`. */
async function expectError(page: Page, field: string, text: string): Promise<void> {
  const deadline = Date.now() + 4000;
  let seen = "";
  while (Date.now() < deadline) {
    seen = await errorOf(page, field);
    if (seen === text) return;
    await page.waitForTimeout(40);
  }
  expect(seen).toBe(text);
}

/** Fill the four registration fields, agree to the terms, choose a language. */
async function fillRegistration(page: Page, email: string, pwd: string, opts: { confirmEmail?: string; confirmPwd?: string; language?: string; terms?: boolean } = {}): Promise<void> {
  await page.locator('input[name="email"]').fill(email);
  await page.locator('input[name="confirm-email"]').fill(opts.confirmEmail ?? email);
  await page.locator('input[name="password"]').fill(pwd);
  await page.locator('input[name="confirm-password"]').fill(opts.confirmPwd ?? pwd);
  if (opts.language) {
    await page.locator(".slds-combobox__input").click();
    await page.locator(`li[data-value="${opts.language}"]`).click();
  }
  if (opts.terms !== false) await page.locator("label.edd-checkbox__label").click(); // the checkbox input is visually hidden
}

const submit = (page: Page) => page.locator('button[type="submit"]').dispatchEvent("click");

/** Submit, then wait for the reload that lands on Check Your Email. */
async function submitAndLand(page: Page): Promise<void> {
  await Promise.all([page.waitForURL((u: URL) => u.hash === "#success"), submit(page)]);
  await page.locator('a:has-text("resend the email")').waitFor({ state: "visible" });
}

/** The registration form, loaded and ready: fields, password rules and language menu. */
async function formReady(page: Page): Promise<void> {
  await page.locator('input[name="email"]').waitFor({ state: "visible" });
  await page.locator("c-enhanced-dropdown .country-label").nth(7).waitFor({ state: "attached" });
  await page.locator('.pwd-req-set [data-id="length"] :text("Use 10 or more characters")').waitFor({ state: "attached" });
}

const regTest = (name: string, fn: (page: Page, ep: EpisodeRuntime) => Promise<void>, pagePath = "/myedd/s/scpregistration") =>
  it(name, async () => {
    if (!browser) {
      console.warn(`[myedd-ui] no browser available, skipping: ${name}`);
      return;
    }
    const { page, ep, close } = await openPage(REG_SITUATION, pagePath);
    const errors: string[] = [];
    page.on("pageerror", (e: unknown) => errors.push(String(e)));
    try {
      if (!pagePath.includes("#")) await formReady(page);
      await fn(page, ep);
      await snap(page, `reg-${name}`);
      expect(errors).toEqual([]);
    } finally {
      await close();
    }
  }, 20_000);

describe("myEDD registration page (real Lightning components)", () => {
  regTest("renders the real Create Your Account shape", async (page) => {
    expect(new URL(page.url()).search).toBe("?language=en_US"); // the site puts the language in every address
    expect(await page.locator("body").getAttribute("class")).toBe("null comm-page-custom-scpregistration");
    expect(await page.locator("form").count()).toBe(0);
    expect(await textOf(page, "h1")).toBe("Create Your Account");
    expect(await page.title()).toBe("Create Your Account");
    expect(await page.locator("#CustomerPortalTemplate .cb-section_row").getAttribute("style")).toBe("max-width: 100%; min-height: 300px");
    // Three live text nodes hold a non-breaking space: the end of the intro line, the end of
    // the language help line, and the start of each "Show" control.
    expect(await page.locator("c-registration p.edd-mr-bottom.intro-text").textContent()).toMatch(/\S\xa0$/);
    expect(await page.locator("c-enhanced-dropdown p.body-text.edd-mr-bottom").textContent()).toMatch(/\S\xa0$/);
    expect(await page.locator("c-registration .edd-password-toggle.set-visibility").allTextContents()).toEqual(["\xa0Show", "\xa0Show"]);
    expect(await page.locator('input[name="email"]').getAttribute("maxlength")).toBe("128");
    expect(await page.locator('input[name="confirm-email"]').getAttribute("maxlength")).toBe("128");
    expect(await page.locator('input[name="password"]').getAttribute("maxlength")).toBe("72");
    expect(await page.locator('input[name="confirm-password"]').count()).toBe(1);
    // The password requirement checklist, in the live wording. Only the first password field has it.
    // The first rule is a rich-text label inside its own component, so it is read there.
    expect(await textOf(page, '.pwd-req-set [data-id="length"] lightning-formatted-rich-text.slds-rich-text-editor__output > span[part="formatted-rich-text"]')).toBe(
      "Use 10 or more characters",
    );
    expect((await page.locator(".pwd-req-set p:not([data-id=length])").allTextContents()).map((s: string) => s.replace(/\s+/g, " ").trim())).toEqual([
      "Use uppercase and lowercase letters",
      "Use a number",
      "Use a symbol (such as !@#$)",
    ]);
    expect(await page.locator(".pwd-req-set p").evaluateAll((rows: { getAttribute(n: string): string | null }[]) => rows.map((r) => r.getAttribute("data-id")))).toEqual([
      "length",
      "letter",
      "number",
      "sym",
    ]);
    expect(await page.locator(`${REG.confirmPassword} .pwd-req-set`).count()).toBe(0);
    // The language menu, full labels as the real list shows them, English chosen.
    expect(await page.locator("c-enhanced-dropdown .country-label").allTextContents()).toEqual([
      "English",
      "հայերեն (Armenian)",
      "简体中文 (Chinese, Simplified)",
      "繁體中文 (Chinese, Traditional)",
      "한국어 (Korean)",
      "Español (Spanish)",
      "Tagalog",
      "Tiếng Việt (Vietnamese)",
    ]);
    expect(await textOf(page, "c-enhanced-dropdown .slds-truncate")).toBe("English");
    expect(await page.locator("c-enhanced-dropdown select, c-enhanced-dropdown input").count()).toBe(0);
    expect(await page.locator("c-utility-header li.selected-language a").getAttribute("data-code")).toBe("en_US");
    expect(await page.locator("c-utility-header a.dropdown-toggle").getAttribute("aria-label")).toBe("Language DropdownEnglish");
    // The shell the site wraps every page in, down to the component.
    const want = [
      'body > #CustomerPortalTemplate.siteforceCptBody > .cCenterPanel[role="main"] > .siteforceDynamicLayout.siteforceContentArea > [data-region-name="content"] > .ui-widget > .cb-section.forceCommunitySection > .cb-section_row.slds-grid.slds-wrap.slds-large-nowrap > .cb-section_column.slds-size_12-of-12 > [data-region-name="1"] > .ui-widget > c-registration',
      "#CustomerPortalTemplate > a.forceSkipLink",
      "body > #sf-aria-live",
      "body > #auraLoadingBox",
      "body > siteforce-record-api-refresh-handler",
      "#CustomerPortalTemplate > .cFooterPanel[role=contentinfo]",
    ];
    const absent: string[] = [];
    for (const sel of want) if ((await page.locator(sel).count()) === 0) absent.push(sel);
    expect(absent).toEqual([]);
    expect(await page.locator("#sf-aria-live").textContent()).toBe("scpRegistration");
    // The stand-in logos answer at the addresses the live page asks for.
    expect(await page.locator("c-utility-header img.logo-height").getAttribute("src")).toBe("/resource/1732588578000/new_ca_image");
    expect(await page.locator("c-utility-header img.logo-height").evaluate((img: { naturalWidth: number }) => img.naturalWidth > 0)).toBe(true);
    expect(await textOf(page, '[data-gym="simulation-banner"]')).toContain("This is not the Employment Development Department");
  });

  regTest("has the same DOM layout as the real page, element for element", async (page) => {
    // The capture was taken after a click on the page, which is when the language
    // menu first points at its chosen option.
    await page.locator("h1").click();
    await page.locator("[aria-activedescendant]").waitFor({ state: "attached" });
    expect(await outlineOf(page, "c-registration", "registration")).toEqual(realOutline("registration"));
  });

  regTest("Check Your Email has the same DOM layout as the real page", async (page) => {
    await fillRegistration(page, "new.user@example.com", GOOD_PASSWORD);
    await submitAndLand(page);
    expect(await outlineOf(page, "c-registration", "registration-check-email")).toEqual(realOutline("registration-check-email"));
  });

  regTest("an empty form shows each field's own message and makes no account", async (page, ep) => {
    await submit(page);
    await expectError(page, REG.email, "Enter a valid email such as example@mail.com.");
    await expectError(page, REG.confirmEmail, "Email does not match.");
    await expectError(page, REG.password, "Password must meet all requirements.");
    await expectError(page, REG.confirmPassword, "Password does not match.");
    await expectError(page, REG.terms, "You must agree to the terms and conditions.");
    // The fields turn red and every password rule shows as unmet.
    expect(await page.locator('input[name="email"]').getAttribute("class")).toContain("edd-input-error");
    expect(await page.locator('input[name="password"]').getAttribute("class")).toContain("edd-input-error");
    expect(await page.locator(`${REG.password} .edd-password-toggle`).getAttribute("class")).toContain("edd-input-toggle-error");
    expect(await page.locator(".pwd-req-set p.invalid").count()).toBe(4);
    expect(await page.locator(".pwd-req-set i.ca-gov-icon-close-mark:not(.invisible)").count()).toBe(4);
    expect(ep.state.accounts).toHaveLength(0);
    expect(path(page)).toBe("/myedd/s/scpregistration");
  });

  regTest("the password checklist ticks off each rule as it is met", async (page) => {
    const rule = async (id: string) => ({
      row: ((await page.locator(`.pwd-req-set [data-id="${id}"]`).getAttribute("class")) ?? "").split(/\s+/).filter((c: string) => c === "valid" || c === "invalid")[0],
      icon: await page.locator(`.pwd-req-set [data-id="${id}"] i`).getAttribute("aria-label"),
    });
    // Before typing: hidden marks, no verdict.
    expect(await page.locator(".pwd-req-set i.ca-gov-icon-close-mark.invisible").count()).toBe(4);
    await page.locator('input[name="password"]').fill("sunflower");
    expect(await rule("length")).toEqual({ row: "invalid", icon: "Fail" });
    expect(await rule("letter")).toEqual({ row: "invalid", icon: "Fail" });
    expect(await rule("number")).toEqual({ row: "invalid", icon: "Fail" });
    expect(await rule("sym")).toEqual({ row: "invalid", icon: "Fail" });
    await page.locator('input[name="password"]').fill("Sunflower2026");
    expect(await rule("length")).toEqual({ row: "valid", icon: "Pass" });
    expect(await rule("letter")).toEqual({ row: "valid", icon: "Pass" });
    expect(await rule("number")).toEqual({ row: "valid", icon: "Pass" });
    expect(await rule("sym")).toEqual({ row: "invalid", icon: "Fail" });
    await page.locator('input[name="password"]').fill(GOOD_PASSWORD);
    expect(await page.locator(".pwd-req-set p.valid i.ca-gov-icon-check-mark").count()).toBe(4);
  });

  regTest("catches mismatched fields and a weak password", async (page, ep) => {
    await fillRegistration(page, "new.user@example.com", "short", { confirmEmail: "other@example.com", confirmPwd: "different" });
    await submit(page);
    await expectError(page, REG.confirmEmail, "Email does not match.");
    await expectError(page, REG.password, "Password must meet all requirements.");
    await expectError(page, REG.confirmPassword, "Password does not match.");
    expect(await errorOf(page, REG.email)).toBe("");
    expect(await errorOf(page, REG.terms)).toBe("");
    expect(ep.state.accounts).toHaveLength(0);
  });

  regTest("checks the shape of the email before asking the server", async (page, ep) => {
    const tryEmail = async (value: string, message: string) => {
      await page.locator('input[name="email"]').fill(value);
      await submit(page);
      await expectError(page, REG.email, message);
    };
    await tryEmail("no-at-sign", "Enter a valid email such as example@mail.com.");
    await tryEmail("new user@example.com", "Email cannot include spaces.");
    await tryEmail("josé@example.com", "Email cannot include accents or special characters.");
    await tryEmail("someone@mailinator.com", "Enter a valid email such as example@mail.com.");
    await tryEmail("a.b.c.d@gmail.com", "Enter a valid email such as example@gmail.com.");
    expect(ep.state.accounts).toHaveLength(0);
  });

  regTest("turns away a password with accents or angle brackets", async (page, ep) => {
    await fillRegistration(page, "new.user@example.com", "Sunflowér#2026x");
    await submit(page);
    await expectError(page, REG.password, "Password cannot include accents or special characters.");
    await page.waitForTimeout(200);
    expect(ep.state.accounts).toHaveLength(0);
  });

  regTest("will not make the account until the terms box is ticked", async (page, ep) => {
    await fillRegistration(page, "new.user@example.com", GOOD_PASSWORD, { terms: false });
    await submit(page);
    await expectError(page, REG.terms, "You must agree to the terms and conditions.");
    await page.waitForTimeout(200);
    expect(ep.state.accounts).toHaveLength(0);
    // Ticking the box clears the message; the next submit goes through.
    await page.locator("label.edd-checkbox__label").click();
    expect(await errorOf(page, REG.terms)).toBe("");
    await submitAndLand(page);
    expect(ep.state.accounts).toHaveLength(1);
  });

  regTest(
    "shows an email from the address as text, never as markup",
    async (page) => {
      // Anyone can write the address of this page. An "email" that is markup must show as the characters typed.
      await page.locator("h1:has-text('Check Your Email')").waitFor();
      expect(await page.locator("p.intro-text").innerText()).toContain('<img src=x onerror="window.injected=1">@example.com');
      expect(await page.locator("p.intro-text img").count()).toBe(0);
      expect(await page.evaluate("window.injected")).toBeUndefined();
    },
    `/myedd/s/scpregistration?language=en_US&userEmail=${Buffer.from('myedd:<img src=x onerror="window.injected=1">@example.com', "utf8").toString("base64url")}#success`,
  );

  regTest("creates the account, reloads to Check Your Email, and can resend", async (page, ep) => {
    await fillRegistration(page, "new.user@example.com", GOOD_PASSWORD, { language: "es" });
    expect(await textOf(page, "c-enhanced-dropdown .slds-truncate")).toBe("Español (Spanish)");
    await submitAndLand(page);
    // Same page, new address: the language chosen, the email as an opaque token, and #success.
    const here = new URL(page.url());
    expect(here.pathname).toBe("/myedd/s/scpregistration");
    expect(here.searchParams.get("language")).toBe("es");
    expect(here.searchParams.get("userEmail")).toBeTruthy();
    expect(here.searchParams.get("userEmail")).not.toContain("@");
    expect(await textOf(page, "h1")).toBe("Check Your Email");
    expect(await page.title()).toBe("Check Your Email");
    // On the saved live page the section row around this screen has an empty style.
    expect(await page.locator("#CustomerPortalTemplate .cb-section_row").getAttribute("style")).toBe("");
    expect(((await page.locator("p.intro-text").innerText()) as string).replace(/\s+/g, " ").trim()).toBe(
      "We sent an email to new.user@example.com. Check your email to confirm your myEDD account. You have 48 hours to finish setting up your account. Didn't get the email? Check your spam folder or resend the email.",
    );
    expect(await page.locator('input[name="email"]').count()).toBe(0);
    const account = ep.state.accounts.find((a) => a.email === "new.user@example.com");
    expect(account?.emailConfirmed).toBe(false);
    expect(account?.language).toBe("es");
    expect(ep.state.mail.filter((m) => /confirm/i.test(m.subject))).toHaveLength(1);
    // Resend sends a second email and says so in a dialog.
    await page.locator('a:has-text("resend the email")').click();
    expect(await textOf(page, 'c-app-modal section[role="dialog"] h2')).toBe("Email Resent");
    expect(await textOf(page, "c-app-modal .body-text")).toBe("If you need to use a different email, you can create your account again.");
    expect(ep.state.mail.filter((m) => /confirm/i.test(m.subject))).toHaveLength(2);
    await page.locator('c-app-modal button[data-id="closeButton"]').click();
    await page.locator('c-app-modal section[role="dialog"]').waitFor({ state: "detached" });
    // Back to Login returns to the login page, keeping the language.
    await Promise.all([page.waitForURL("**/myedd/s/login?language=es"), page.getByRole("button", { name: "Back to Login" }).click()]);
    expect(path(page)).toBe("/myedd/s/login");
  });

  regTest("Enter submits the form", async (page, ep) => {
    await fillRegistration(page, "new.user@example.com", GOOD_PASSWORD);
    await Promise.all([page.waitForURL((u: URL) => u.hash === "#success"), page.locator('input[name="confirm-password"]').press("Enter")]);
    expect(ep.state.accounts).toHaveLength(1);
  });

  regTest("refuses an email already in use, and a second spelling of a Gmail address", async (page, ep) => {
    await fillRegistration(page, "jane.doe@gmail.com", GOOD_PASSWORD);
    await submitAndLand(page);
    // Gmail ignores dots in the name, so both of these are the mailbox already signed up.
    for (const again of ["jane.doe@gmail.com", "janedoe@gmail.com"]) {
      await page.goto(`${base}/myedd/s/scpregistration`);
      await formReady(page);
      await fillRegistration(page, again, GOOD_PASSWORD);
      await submit(page);
      await expectError(page, REG.email, "Email already in use.");
    }
    expect(ep.state.accounts).toHaveLength(1);
  });

  regTest(
    "shows the failure screen for #failed, with a way back to the form",
    async (page) => {
      expect(await textOf(page, "h1")).toBe("Oops, That Didn't Work");
      expect(await textOf(page, "p.intro-text")).toBe("We're working to fix the problem. Please try creating your account later or call 1-833-876-9333.");
      expect(await page.locator('input[name="email"]').count()).toBe(0);
      await page.getByRole("button", { name: "Create Your Account" }).click();
      await formReady(page);
      expect(new URL(page.url()).hash).toBe("");
      expect(await textOf(page, "h1")).toBe("Create Your Account");
    },
    "/myedd/s/scpregistration?language=en_US#failed",
  );

  regTest("choosing a language in the header reloads the page in that language's address", async (page) => {
    await page.locator("c-utility-header a.dropdown-toggle").click();
    await Promise.all([page.waitForURL("**/myedd/s/scpregistration?language=es"), page.locator('c-utility-header a.dropdown-item[data-code="es"]').click()]);
    await formReady(page);
    expect(await page.locator("c-utility-header li.selected-language a").getAttribute("data-code")).toBe("es");
    expect(await page.locator("c-utility-header a.dropdown-toggle").getAttribute("aria-label")).toBe("Language DropdownEspañol");
    expect(await textOf(page, "c-enhanced-dropdown .slds-truncate")).toBe("Español (Spanish)");
  });
});

const MINUTE = 60_000;
const later = (ep: EpisodeRuntime, ms: number): void => {
  ep.advanceTo(new Date(ep.nowMs() + ms));
};

/** Log in with the right password in a fresh tab and stop on the verification page. */
async function openChallenge(prepare?: (ep: EpisodeRuntime) => void): Promise<{ page: Page; ep: EpisodeRuntime; close: () => Promise<void> }> {
  const opened = await openPage(SITUATION, "/myedd/s/login");
  prepare?.(opened.ep);
  const { page } = opened;
  await page.locator('input[name="email"]').fill(MAYA.email);
  await page.locator('input[name="Login password"]').fill(MAYA.password);
  await Promise.all([page.waitForURL("**/myedd/s/scpmfachallenge?**"), page.getByRole("button", { name: "Log In" }).click()]);
  await page.locator("c-mfa-challenge-factor-type h1").waitFor({ state: "visible" });
  return opened;
}

const challengeTest = (name: string, fn: (page: Page, ep: EpisodeRuntime) => Promise<void>, prepare?: (ep: EpisodeRuntime) => void) =>
  it(name, async () => {
    if (!browser) {
      console.warn(`[myedd-ui] no browser available, skipping: ${name}`);
      return;
    }
    const { page, ep, close } = await openChallenge(prepare);
    try {
      await fn(page, ep);
      await snap(page, `challenge-${name}`);
    } finally {
      await close();
    }
  }, 30_000);

const CODE_FIELD = 'c-passcode input[name="Verification Code"]';
const hashOf = (page: Page): string => new URL(page.url()).hash;

/** Ask for the code by the offered way and wait for the code screen. */
async function sendCode(page: Page, button: string): Promise<void> {
  await page.getByRole("button", { name: button }).click();
  await page.locator(CODE_FIELD).waitFor({ state: "visible" });
}

async function submitCode(page: Page, code: string): Promise<void> {
  await page.locator(CODE_FIELD).fill(code);
  await page.getByRole("button", { name: "Submit" }).click();
}

describe("myEDD verification step (real Lightning components)", () => {
  challengeTest("offers the code by email, then asks for it under #code", async (page) => {
    expect(await page.locator("form").count()).toBe(0);
    expect(await textOf(page, "c-mfa-challenge-factor-type h1.edd-mr-bottom.comp-header")).toBe("Protect Your Account");
    expect(await textOf(page, "c-mfa-challenge-factor-type p.intro-text")).toBe("We will email you a verification code to keep your account secure.");
    expect(await page.title()).toBe("Protect Your Account");
    expect(await page.locator("c-mfa-challenge-factor-type button.edd-btn.edd-mr-bottom.edd-btn-primary i.ca-gov-icon-email.edd-icon").count()).toBe(1);
    expect(await page.locator("c-mfa-challenge-factor-type a.body-text").count()).toBe(0); // email is already the way
    expect(hashOf(page)).toBe("");
    await snap(page, "challenge-screen-protect-your-account");

    await sendCode(page, "Send Email");
    expect(hashOf(page)).toBe("#code");
    expect(await textOf(page, "c-passcode h1")).toBe("Enter Verification Code");
    expect(await page.title()).toBe("Enter Verification Code");
    expect(await textOf(page, "c-passcode p.intro-text")).toBe(`Enter the verification code you received at {${MAYA.email.charAt(0)}*****@${MAYA.email.split("@")[1]}}. This code expires in 5 minutes.`);
    expect(await textOf(page, "c-passcode .req-text")).toBe("*Required Field");
    expect(await textOf(page, "c-passcode label.form-control-label")).toBe("*Verification Code");
    expect(await textOf(page, "c-passcode .body-text")).toBe("Didn't get the email?Check your spam folder or resend the email.");
    expect(await page.locator(CODE_FIELD).getAttribute("id")).toMatch(/^passcodeInput-\d+$/);
    expect(await page.evaluate("document.activeElement && document.activeElement.tagName")).not.toBe("BODY"); // the field takes focus
  });

  challengeTest("an empty code is caught on the page; letters never stay in the field", async (page, ep) => {
    await sendCode(page, "Send Email");
    const sent = ep.state.mail.length;
    await page.getByRole("button", { name: "Submit" }).click();
    expect(await textOf(page, "c-passcode p.verificationcode-error")).toBe("Enter your verification code.");
    expect(await page.locator(`${CODE_FIELD}.edd-input-error`).count()).toBe(1);
    await page.locator(CODE_FIELD).pressSequentially("12ab3");
    expect(await page.locator(CODE_FIELD).inputValue()).toBe("123");
    expect(await page.locator("c-passcode p.verificationcode-error.d-none").count()).toBe(1);
    expect(ep.events.filter((e) => e.kind === "auth.mfa")).toHaveLength(0);
    expect(ep.state.mail).toHaveLength(sent);
  });

  challengeTest("a wrong code shows the Incorrect Code card; the right one opens the site", async (page, ep) => {
    await sendCode(page, "Send Email");
    await submitCode(page, "000000");
    expect(await textOf(page, 'c-passcode [data-id="errorCard"] .card-title-text')).toBe("Incorrect Code");
    expect(await textOf(page, 'c-passcode [data-id="errorCard"] .card-body')).toBe("The verification code you entered is incorrect. Check the code you received and try again.");
    expect(await page.locator(CODE_FIELD).inputValue()).toBe("");
    expect(hashOf(page)).toBe("#code");
    await snap(page, "challenge-screen-incorrect-code");

    await page.locator(CODE_FIELD).fill(codeFrom(ep));
    await Promise.all([page.waitForURL("**/myedd/s/?language=en_US"), page.locator(CODE_FIELD).press("Enter")]);
    expect(await textOf(page, "h1")).toBe("myEDD Home");
    expect(await page.title()).toBe("myEDD Home");
    // Home as EDD's 2026 tutorial pictures it: three tiles side by side, 390px wide and
    // 40px apart at this width, each with a 60px button along its bottom edge.
    const tiles = page.locator('[data-gym="home-tile"]');
    expect(await tiles.count()).toBe(3);
    const boxes = [];
    for (let i = 0; i < 3; i++) boxes.push({ tile: await tiles.nth(i).boundingBox(), button: await tiles.nth(i).locator("button").boundingBox() });
    expect(boxes.map((b) => Math.round(b.tile.x))).toEqual([15, 445, 875]);
    expect(new Set(boxes.map((b) => Math.round(b.tile.y))).size).toBe(1);
    expect(boxes.map((b) => [Math.round(b.tile.width), Math.round(b.tile.height)])).toEqual([[390, 320], [390, 320], [390, 320]]);
    expect(boxes.map((b) => [Math.round(b.button.width), Math.round(b.button.height)])).toEqual([[348, 60], [348, 60], [348, 60]]);
    expect(new Set(boxes.map((b) => Math.round(b.button.y))).size).toBe(1);
    expect(await page.evaluate("window.localStorage.getItem('factordetail')")).toBeNull();
    expect(ep.events.filter((e) => e.kind === "auth.mfa").map((e) => (e.data as { ok: boolean }).ok)).toEqual([false, true]);
  });

  challengeTest("an expired code ends the attempt: Verification Code Expired, back to login", async (page, ep) => {
    await sendCode(page, "Send Email");
    const code = codeFrom(ep);
    later(ep, 6 * MINUTE);
    await submitCode(page, code);
    await page.locator("c-mfa-factor-challenge > .edd-form-information h1").waitFor({ state: "visible" });
    expect(hashOf(page)).toBe("#expired");
    expect(await textOf(page, "c-mfa-factor-challenge h1")).toBe("Verification Code Expired");
    expect(await textOf(page, "c-mfa-factor-challenge p.intro-text")).toBe("We're sorry, your verification code expired.");
    expect(await page.locator(CODE_FIELD).count()).toBe(0);
    await snap(page, "challenge-screen-code-expired");
    await Promise.all([page.waitForURL("**/myedd/s/login?language=en_US"), page.getByRole("button", { name: "Back to Login" }).click()]);
  });

  challengeTest("resend the email: refused within 5 seconds, sent after", async (page, ep) => {
    await sendCode(page, "Send Email");
    const first = codeFrom(ep);
    const sent = ep.state.mail.length;
    await page.locator("c-passcode a.body-text").click();
    expect(await textOf(page, 'c-app-modal[data-id="childModalResentAgain"] h2')).toBe("Email Already Sent");
    expect(await textOf(page, 'c-app-modal[data-id="childModalResentAgain"] .body-text')).toBe("If you didn't get the email, you can try again in 30 seconds.");
    expect(ep.state.mail).toHaveLength(sent);
    await page.locator('c-app-modal[data-id="childModalResentAgain"] button[data-id="closeButton"]').click();

    later(ep, 6_000);
    await page.locator("c-passcode a.body-text").click();
    expect(await textOf(page, 'c-app-modal[data-id="childModal"] h2')).toBe("Email Resent");
    expect(await textOf(page, 'c-app-modal[data-id="childModal"] .body-text')).toBe("We resent the email.");
    await snap(page, "challenge-screen-email-resent");
    expect(ep.state.mail).toHaveLength(sent + 1);
    await page.locator('c-app-modal[data-id="childModal"] button[data-id="closeButton"]').click();
    expect(await page.locator("c-app-modal section").count()).toBe(0);

    await submitCode(page, first); // the old code is dead
    expect(await textOf(page, 'c-passcode [data-id="errorCard"] .card-title-text')).toBe("Incorrect Code");
    await page.locator(CODE_FIELD).fill(codeFrom(ep));
    await Promise.all([page.waitForURL("**/myedd/s/?language=en_US"), page.getByRole("button", { name: "Submit" }).click()]);
  });

  challengeTest(
    "an account set up for texts is offered a text first, with email as the other way",
    async (page, ep) => {
      expect(await textOf(page, "c-mfa-challenge-factor-type p.intro-text")).toBe("We will text you a verification code to keep your account secure.");
      expect(await page.locator("c-mfa-challenge-factor-type button i.ca-gov-icon-chat.edd-icon").count()).toBe(1);
      expect(await textOf(page, "c-mfa-challenge-factor-type a.body-text")).toBe("Send code by email.");
      await snap(page, "challenge-screen-protect-text");

      await sendCode(page, "Text Code");
      expect(await textOf(page, "c-passcode p.intro-text")).toBe("We texted a verification code to ***-***-0142. This code expires in 5 minutes.");
      expect(await textOf(page, "c-passcode .body-text")).toBe("Didn't get the code?Text again.");
      await snap(page, "challenge-screen-text-code");
      expect(ep.state.mail.at(-1)!.channel).toBe("sms");

      // The page itself holds back a second text for 30 seconds.
      const sent = ep.state.mail.length;
      await page.locator("c-passcode a.body-text").click();
      expect(await textOf(page, 'c-app-modal[data-id="childModalResentAgain"] h2')).toBe("Text Already Sent");
      expect(ep.state.mail).toHaveLength(sent);
      await page.locator('c-app-modal[data-id="childModalResentAgain"] button[data-id="closeButton"]').click();

      await submitCode(page, codeFrom(ep, "sms"));
      await page.waitForURL("**/myedd/s/?language=en_US");
    },
    (ep) => {
      ep.state.accounts[0]!.verification = { method: "text", phone: "5105550142" };
    },
  );

  challengeTest(
    "Send code by email switches a phone account to the email code",
    async (page, ep) => {
      expect(await textOf(page, "c-mfa-challenge-factor-type p.intro-text")).toBe("We will call you with a verification code to keep your account secure.");
      expect(await page.locator("c-mfa-challenge-factor-type button i.ca-gov-icon-phone.edd-icon").count()).toBe(1);
      await page.locator("c-mfa-challenge-factor-type a.body-text").click();
      await page.locator(CODE_FIELD).waitFor({ state: "visible" });
      expect(await textOf(page, "c-passcode p.intro-text")).toContain("Enter the verification code you received at {");
      expect(ep.state.mail.at(-1)!.channel).toBe("email");
      await submitCode(page, codeFrom(ep, "email"));
      await page.waitForURL("**/myedd/s/?language=en_US");
    },
    (ep) => {
      ep.state.accounts[0]!.verification = { method: "call", phone: "5105550142" };
    },
  );

  challengeTest("three wrong codes lock the account", async (page, ep) => {
    await sendCode(page, "Send Email");
    await submitCode(page, "000000");
    await page.locator('c-passcode [data-id="errorCard"]').waitFor({ state: "visible" });
    await submitCode(page, "000001");
    await page.locator('c-passcode [data-id="errorCard"]').waitFor({ state: "visible" });
    await page.locator(CODE_FIELD).fill("000002");
    await Promise.all([page.waitForURL("**/myedd/s/scpaccountlocked?**"), page.getByRole("button", { name: "Submit" }).click()]);
    const url = new URL(page.url());
    expect([...url.searchParams.keys()]).toEqual(["language", "userEmail"]);
    expect(ep.state.accounts[0]!.lockedUntil).toBeGreaterThan(ep.nowMs());
    expect(ep.events.some((e) => e.kind === "auth.locked")).toBe(true);
  });

  challengeTest("a reload on the code screen stays on the code screen", async (page) => {
    await sendCode(page, "Send Email");
    await page.reload();
    await page.locator(CODE_FIELD).waitFor({ state: "visible" });
    expect(hashOf(page)).toBe("#code");
    expect(await textOf(page, "c-passcode h1")).toBe("Enter Verification Code");
    expect(await textOf(page, "c-passcode p.intro-text")).toContain("This code expires in 5 minutes.");
  });

  challengeTest(
    "an account with no security question is sent to set one after the code",
    async (page, ep) => {
      await sendCode(page, "Send Email");
      await page.locator(CODE_FIELD).fill(codeFrom(ep));
      await Promise.all([page.waitForURL("**/myedd/s/securityquestion?**"), page.getByRole("button", { name: "Submit" }).click()]);
      const url = new URL(page.url());
      expect([...url.searchParams.keys()]).toEqual(["language", "userEmail", "token"]);
      expect(url.hash).toBe("#squestion");
    },
    (ep) => {
      ep.state.accounts[0]!.securityQuestion = undefined;
    },
  );

  it("turns away a visitor who has not given a password", async () => {
    if (!browser) return;
    const { page, close } = await openPage(SITUATION, "/myedd/s/scpmfachallenge?language=en_US");
    try {
      expect(path(page)).toBe("/myedd/s/login");
    } finally {
      await close();
    }
  }, 20_000);
});

describe("myEDD status pages (real Lightning components)", () => {
  const statusTest = (name: string, pagePath: string, fn: (page: Page, ep: EpisodeRuntime) => Promise<void>) =>
    it(name, async () => {
      if (!browser) {
        console.warn(`[myedd-ui] no browser available, skipping: ${name}`);
        return;
      }
      const { page, ep, close } = await openPage(SITUATION, pagePath);
      try {
        await fn(page, ep);
      } finally {
        await close();
      }
    }, 30_000);

  /**
   * How far below the simulation banner the footer ends. The root component is a
   * three-row grid as tall as the window (1800px here), so on a short page the
   * footer sits on its bottom edge, as on every other Lightning page.
   */
  const footerEnd = async (page: Page): Promise<number> => {
    const banner = await page.locator('[data-gym="simulation-banner"]').boundingBox();
    const box = await page.locator("c-global-footer footer").boundingBox();
    return Math.round(box.y + box.height - (banner.y + banner.height));
  };

  statusTest("five wrong passwords end on Account Locked, which offers a password reset", "/myedd/s/login", async (page, ep) => {
    await page.locator('input[name="email"]').fill(MAYA.email);
    for (let i = 0; i < 4; i++) {
      await page.locator('input[name="Login password"]').fill("wrong-" + i);
      await page.getByRole("button", { name: "Log In" }).click();
      await page.locator('[data-id="errorCard"]').waitFor({ state: "visible" });
      await page.locator('input[name="Login password"]').fill(""); // typing clears the card
      await page.locator('[data-id="errorCard"]').waitFor({ state: "detached" });
    }
    await page.locator('input[name="Login password"]').fill("wrong-4");
    await Promise.all([page.waitForURL("**/myedd/s/scpaccountlocked?**"), page.getByRole("button", { name: "Log In" }).click()]);
    expect([...new URL(page.url()).searchParams.keys()]).toEqual(["language", "userEmail"]);
    expect(await textOf(page, "c-account-locked-out h1.edd-mr-bottom.comp-header")).toBe("Account Locked");
    expect(await textOf(page, "c-account-locked-out p.help-text.edd-mr-bottom")).toBe("We locked your account after too many failed attempts to log in. You can try again in 1 hour or reset your password.");
    expect(await page.locator("c-account-locked-out p.help-text br").count()).toBe(2);
    expect(await page.title()).toBe("Account Locked");
    expect(await page.locator("form").count()).toBe(0);
    expect(ep.state.accounts[0]!.lockedUntil).toBeGreaterThan(ep.nowMs());
    expect(await footerEnd(page)).toBe(1800);
    await snap(page, "status-account-locked");
    await Promise.all([page.waitForURL("**/myedd/s/scpforgotpassword?language=en_US"), page.getByRole("button", { name: "Reset Your Password" }).click()]);
  });

  statusTest("Session Timeout says what happened and leads back to login", "/myedd/s/scpsessiontimeout", async (page) => {
    expect(new URL(page.url()).search).toBe("?language=en_US");
    expect(await textOf(page, "c-scp-session-timeout h1")).toBe("Session Timeout");
    expect(await textOf(page, "c-scp-session-timeout p.help-text")).toBe("Your session expired due to inactivity. Any unsaved information was lost.");
    expect(await page.title()).toBe("Session Timeout");
    expect(await footerEnd(page)).toBe(1800);
    await snap(page, "status-session-timeout");
    await Promise.all([page.waitForURL("**/myedd/s/login?language=en_US"), page.getByRole("button", { name: "Back to Login" }).click()]);
  });

  statusTest("Something Went Wrong has the help line and a Go Back button", "/myedd/s/unknown-error?language=en_US", async (page) => {
    expect(await textOf(page, "c-unknown-error c-message h1.comp-header")).toBe("Something Went Wrong");
    expect(await textOf(page, "c-unknown-error c-message p.intro-text")).toBe("There was an error.If you continue to have trouble, please call 1-833-876-9333.");
    expect(await page.locator("c-message a.body-text").count()).toBe(0);
    expect(await page.title()).toBe("Something Went Wrong");
    expect(await footerEnd(page)).toBe(1800);
    await snap(page, "status-unknown-error");
    await Promise.all([page.waitForURL("**/myedd/s/login?language=en_US"), page.locator('c-message c-button button[name="Go Back"]').click()]);
  });

  it("a verification page that cannot place its visitor falls back to Something Went Wrong", async () => {
    if (!browser) return;
    const { page, close } = await openChallenge();
    try {
      const url = new URL(page.url());
      url.searchParams.set("userEmail", "bm90LWFuLWFjY291bnQ");
      await page.evaluate("window.sessionStorage.clear()");
      await Promise.all([page.waitForURL("**/myedd/s/unknown-error?language=en_US"), page.goto(url.href)]);
      expect(await textOf(page, "c-message h1")).toBe("Something Went Wrong");
    } finally {
      await close();
    }
  }, 30_000);
});

/* ------------------------------------------------------------------ */
/* First-login setup: security question, then how codes are sent       */
/* ------------------------------------------------------------------ */

/** Log in as an account with no security question yet, and stop on the question page. */
async function openSetup(prepare?: (ep: EpisodeRuntime) => void): Promise<{ page: Page; ep: EpisodeRuntime; close: () => Promise<void> }> {
  const opened = await openChallenge((ep) => {
    const account = ep.state.accounts[0]!;
    account.securityQuestion = undefined;
    account.verification = undefined;
    prepare?.(ep);
  });
  const { page, ep } = opened;
  await sendCode(page, "Send Email");
  await page.locator(CODE_FIELD).fill(codeFrom(ep));
  await Promise.all([page.waitForURL("**/myedd/s/securityquestion?**"), page.getByRole("button", { name: "Submit" }).click()]);
  await page.locator("c-security-question h1").waitFor({ state: "visible" });
  return opened;
}

const setupTest = (name: string, fn: (page: Page, ep: EpisodeRuntime) => Promise<void>) =>
  it(name, async () => {
    if (!browser) {
      console.warn(`[myedd-ui] no browser available, skipping: ${name}`);
      return;
    }
    const { page, ep, close } = await openSetup();
    try {
      await fn(page, ep);
      await snap(page, `setup-${name}`);
    } finally {
      await close();
    }
  }, 40_000);

const QUESTION = "In what city did your parents meet?";
const ANSWER_FIELD = 'c-security-question input[name="answer"]';
const PHONE_FIELD = 'c-enroll-s-m-s-factor input[name="phone"]';

async function pickQuestion(page: Page, question: string): Promise<void> {
  await page.locator('c-security-question [role="combobox"]').click();
  await page.locator('c-security-question li[data-option="drop"]', { hasText: question }).click();
}

/** Save a question and go on to the choice of how codes are sent. */
async function saveQuestion(page: Page): Promise<void> {
  await pickQuestion(page, QUESTION);
  await page.locator(ANSWER_FIELD).fill("Fresno");
  await page.locator('c-security-question button[type="submit"]').click();
  await page.locator('c-security-question c-message button[name="Continue"]').click();
  await page.locator('c-security-question c-button button[name="phone"]').waitFor({ state: "visible" });
}

/** From the choice screen, pick text or call and stop on the phone number step. */
async function openEnroll(page: Page, button: "Text Message" | "Phone Call"): Promise<void> {
  await Promise.all([page.waitForURL("**/myedd/s/enrollmfa?**"), page.getByRole("button", { name: button }).click()]);
  await page.locator(PHONE_FIELD).waitFor({ state: "visible" });
}

/** Both clocks move: the page's own, and the episode's. */
async function wait(page: Page, ep: EpisodeRuntime, ms: number): Promise<void> {
  await page.clock.fastForward(ms);
  later(ep, ms);
}

describe("myEDD first-login setup (real Lightning components)", () => {
  setupTest("the security question form checks the answer on the page, then saves it", async (page, ep) => {
    const url = new URL(page.url());
    expect([...url.searchParams.keys()]).toEqual(["language", "userEmail", "token"]);
    expect(url.hash).toBe("#squestion");
    expect(await page.locator("form").count()).toBe(0);
    expect(await textOf(page, "c-security-question h1.edd-mr-bottom.comp-header")).toBe("Set Up Security Question");
    expect(await page.title()).toBe("Set Up Security Question");
    expect(await textOf(page, "c-security-question p.intro-text")).toBe("Select a security question and enter your answer.");
    expect(await textOf(page, "c-security-question p.req-text")).toBe("*Required Field");
    expect(await textOf(page, "c-enhanced-dropdown label.form-control-label")).toBe("*Security Question");
    expect(await textOf(page, "c-enhanced-dropdown .slds-truncate")).toBe("Select a question");
    expect(await page.locator("c-enhanced-dropdown .country-label").allTextContents()).toContain(QUESTION);
    expect(await page.locator(ANSWER_FIELD).getAttribute("id")).toMatch(/^secQuestInput-\d+$/);
    expect(await page.locator("c-security-question ul.navbar-nav").count()).toBe(0); // no site menu before setup is done
    await snap(page, "setup-screen-question");

    const submit = page.locator('c-security-question button[type="submit"]');
    await submit.click();
    expect(await textOf(page, "c-enhanced-dropdown p.edd-alert-text")).toBe("Select a security question from the list.");
    expect(await textOf(page, "c-security-question p.edd-alert-texts")).toBe("Answer must include 4 to 60 characters.");
    await snap(page, "setup-screen-question-errors");

    await pickQuestion(page, QUESTION);
    expect(await textOf(page, "c-enhanced-dropdown .slds-truncate")).toBe(QUESTION);
    expect(await page.locator("c-enhanced-dropdown p.edd-alert-text").count()).toBe(0);
    await page.locator(ANSWER_FIELD).fill("Fres#no");
    expect(await textOf(page, "c-security-question p.edd-alert-texts")).toBe("Answer cannot include accents or special characters.");
    await page.locator(ANSWER_FIELD).fill("abc");
    expect(await textOf(page, "c-security-question p.edd-alert-texts")).toBe("Answer must include 4 to 60 characters.");

    // The sign-in service refuses an answer taken from the question.
    await page.locator(ANSWER_FIELD).fill("parents");
    await submit.click();
    expect(await textOf(page, "c-security-question p.edd-alert-texts")).toBe("Answer cannot include part of the security question.");
    expect(ep.state.accounts[0]!.securityQuestion).toBeUndefined();

    await page.locator(ANSWER_FIELD).fill("Fresno");
    await submit.click();
    expect(await textOf(page, "c-security-question c-message h1.comp-header")).toBe("Security Question Saved");
    expect(await textOf(page, "c-security-question c-message p.intro-text")).toBe("Your security question was successfully saved. Next, set up your login verification.");
    expect(hashOf(page)).toBe("#success");
    expect(ep.state.accounts[0]!.securityQuestion).toEqual({ question: QUESTION, answer: "Fresno" });
    expect(ep.events.some((e) => e.kind === "profile.updated" && e.data.what === "security_question")).toBe(true);
  });

  setupTest("Continue offers a text or a call; Use my email instead goes to myEDD Home", async (page, ep) => {
    await saveQuestion(page);
    expect(hashOf(page)).toBe("#auth");
    expect(await textOf(page, "c-security-question c-message h1")).toBe("Set Up Login Verification");
    expect(await textOf(page, "c-security-question c-message p.intro-text")).toBe(
      "To protect your account, we will send you a verification code every time you log in. Select your login verification option. You can change this option at any time.",
    );
    // The live component names these two buttons the wrong way round.
    expect(await textOf(page, '.btn-row.edd-mr-bottom.w-max-content c-button button[name="phone"]')).toBe("Text Message");
    expect(await textOf(page, '.btn-row c-button button[name="text"]')).toBe("Phone Call");
    expect(await page.locator('button[name="phone"] .ca-gov-icon-chat, button[name="text"] .ca-gov-icon-phone').count()).toBe(2);
    expect(await textOf(page, "c-security-question .edd-form-information > a.body-text")).toBe("Use my email instead.");
    await snap(page, "setup-screen-choice");

    await Promise.all([page.waitForURL("**/myedd/s/?language=en_US"), page.locator("c-security-question .edd-form-information > a.body-text").click()]);
    expect(ep.state.accounts[0]!.verification).toBeUndefined(); // codes stay on email
  });

  setupTest("a text: phone number, code, a wrong code, Text again, then confirmed", async (page, ep) => {
    await page.clock.install();
    await saveQuestion(page);
    await openEnroll(page, "Text Message");
    const url = new URL(page.url());
    expect([...url.searchParams.keys()]).toEqual(["language", "enroll", "userEmail", "token"]);
    expect(url.searchParams.get("enroll")).toBe("text");
    expect(await textOf(page, "c-enroll-s-m-s-factor c-message h1")).toBe("Set Up Text Verification");
    expect(await textOf(page, "c-enroll-s-m-s-factor c-message p.intro-text")).toBe("We will text you a verification code, which expires in 5 minutes.Message and data rates may apply.");
    expect(await textOf(page, "c-enroll-s-m-s-factor label.form-control-label")).toBe("*Phone Number");
    expect(await page.locator(`${PHONE_FIELD}.form-control.edd-input.user-phone-number[maxlength="14"][placeholder="(___) ___ - ____"]`).getAttribute("id")).toMatch(/^smsPhoneInput-\d+$/);
    expect(await textOf(page, 'c-enroll-s-m-s-factor button[name="smsButton"][data-type="submit"]')).toBe("Text Code");
    expect(await textOf(page, "c-enroll-s-m-s-factor > a.body-text")).toBe("Choose another verification option.");
    await snap(page, "setup-screen-text-phone");

    const send = page.locator('c-enroll-s-m-s-factor button[name="smsButton"]');
    await send.click();
    expect(await textOf(page, "c-enroll-s-m-s-factor p.phone-field-error")).toBe("Enter a valid phone number.");
    await page.locator(PHONE_FIELD).pressSequentially("510555");
    expect(await page.locator(PHONE_FIELD).inputValue()).toBe("(510) 555");
    await send.click();
    expect(await textOf(page, "c-enroll-s-m-s-factor p.phone-field-error")).toBe("Enter a 10-digit phone number.");
    await page.locator(PHONE_FIELD).pressSequentially("0142");
    expect(await page.locator(PHONE_FIELD).inputValue()).toBe("(510) 555-0142");
    const sent = ep.state.mail.length;
    await send.click();

    await page.locator(CODE_FIELD).waitFor({ state: "visible" });
    expect(hashOf(page)).toBe("#smscode");
    expect(ep.state.mail).toHaveLength(sent + 1);
    expect(ep.state.mail.at(-1)).toMatchObject({ channel: "sms", to: "5105550142" });
    expect(await textOf(page, "c-enroll-m-f-a c-passcode h1")).toBe("Enter Verification Code");
    expect(await textOf(page, "c-passcode p.intro-text")).toBe("We texted a verification code to ***-***-0142. This code expires in 5 minutes.");
    expect(await textOf(page, "c-passcode .body-text")).toBe("Didn't get the code?Text again or text a different number.");
    await snap(page, "setup-screen-text-code");

    await submitCode(page, "000000");
    expect(await textOf(page, 'c-passcode.reset [data-id="errorCard"] .card-title-text')).toBe("Incorrect Code");
    expect(await textOf(page, 'c-passcode.reset [data-id="errorCard"] .card-body')).toBe("The verification code you entered is incorrect. Check the code and try again.");
    expect(ep.state.accounts[0]!.verification).toBeUndefined();

    // The page holds back a second text for 30 seconds.
    await page.locator("c-passcode a.body-text", { hasText: "Text again" }).click();
    expect(await textOf(page, 'c-app-modal[data-id="childModalResentAgain"] h2')).toBe("Text Already Sent");
    expect(ep.state.mail).toHaveLength(sent + 1);
    await page.locator('c-app-modal[data-id="childModalResentAgain"] button[data-id="closeButton"]').click();

    await wait(page, ep, 31_000);
    const first = codeFrom(ep, "sms");
    await page.locator("c-passcode a.body-text", { hasText: "Text again" }).click();
    expect(await textOf(page, 'c-app-modal[data-id="childModal"] h2')).toBe("Text Resent");
    expect(await textOf(page, 'c-app-modal[data-id="childModal"] .body-text')).toBe("We resent the text message.");
    expect(ep.state.mail).toHaveLength(sent + 2);
    await page.locator('c-app-modal[data-id="childModal"] button[data-id="closeButton"]').click();
    expect(codeFrom(ep, "sms")).not.toBe(first);

    await submitCode(page, codeFrom(ep, "sms"));
    expect(await textOf(page, "c-enroll-m-f-a c-message h1")).toBe("Login Verification Confirmed");
    expect(await textOf(page, "c-enroll-m-f-a c-message p.intro-text")).toBe("You successfully set up a text message as your login verification. Next, go to myEDD and select the service you are looking for.");
    expect(hashOf(page)).toBe("#success");
    expect(ep.state.accounts[0]!.verification).toEqual({ method: "text", phone: "5105550142" });
    expect(ep.events.some((e) => e.kind === "profile.updated" && e.data.what === "login_verification" && e.data.method === "text")).toBe(true);
    await snap(page, "setup-screen-confirmed");
    await Promise.all([page.waitForURL("**/myedd/s/?language=en_US"), page.locator('c-message button[name="myEDD Home"]').click()]);
  });

  setupTest("a call: phone number, then the code read out on the call", async (page, ep) => {
    await saveQuestion(page);
    await openEnroll(page, "Phone Call");
    expect(new URL(page.url()).searchParams.get("enroll")).toBe("phone");
    expect(await textOf(page, "c-enroll-s-m-s-factor c-message h1")).toBe("Set Up Phone Call Verification");
    expect(await textOf(page, "c-enroll-s-m-s-factor c-message p.intro-text")).toBe("We will call you with a verification code, which expires in 5 minutes.");
    expect(await page.locator(PHONE_FIELD).getAttribute("id")).toMatch(/^callPhoneInput-\d+$/);
    expect(await textOf(page, 'c-enroll-s-m-s-factor button[name="callButton"][data-type="submit"]')).toBe("Call My Phone");
    await snap(page, "setup-screen-call-phone");

    await page.locator(PHONE_FIELD).pressSequentially("5105550142");
    await page.locator('c-enroll-s-m-s-factor button[name="callButton"]').click();
    await page.locator(CODE_FIELD).waitFor({ state: "visible" });
    expect(hashOf(page)).toBe("#callcode");
    expect(ep.state.mail.at(-1)).toMatchObject({ channel: "sms", to: "5105550142", subject: "Phone call from myEDD" });
    expect(await textOf(page, "c-passcode p.intro-text")).toBe("We called ***-***-0142 with a verification code. This code expires in 5 minutes.");
    expect(await textOf(page, "c-passcode .body-text")).toBe("Didn't get a call?Call again or call a different phone number.");
    await snap(page, "setup-screen-call-code");

    await submitCode(page, "000000");
    expect(await textOf(page, 'c-passcode.resetcall [data-id="errorCard"] .card-title-text')).toBe("Incorrect Code");
    // The call reads the digits out one by one; take the code from the account.
    await submitCode(page, ep.state.accounts[0]!.pendingCode!.code);
    expect(await textOf(page, "c-enroll-m-f-a c-message h1")).toBe("Login Verification Confirmed");
    expect(await textOf(page, "c-enroll-m-f-a c-message p.intro-text")).toBe("You successfully set up a phone call as your login verification.Next, go to myEDD and select the service you are looking for.");
    expect(ep.state.accounts[0]!.verification).toEqual({ method: "call", phone: "5105550142" });
  });

  setupTest("a code entered after five minutes shows Verification Code Expired, and Text Again sends a new one", async (page, ep) => {
    await page.clock.install();
    await saveQuestion(page);
    await openEnroll(page, "Text Message");
    await page.locator(PHONE_FIELD).pressSequentially("5105550142");
    await page.locator('c-enroll-s-m-s-factor button[name="smsButton"]').click();
    await page.locator(CODE_FIELD).waitFor({ state: "visible" });
    const old = codeFrom(ep, "sms");
    await wait(page, ep, 5 * 60_000 + 1000);
    await submitCode(page, old);
    expect(await textOf(page, "c-enroll-m-f-a c-message h1")).toBe("Verification Code Expired");
    expect(await textOf(page, "c-enroll-m-f-a c-message p.intro-text")).toBe("We're sorry, your verification code expired. We can text a new code.");
    expect(hashOf(page)).toBe("#expired");
    expect(await textOf(page, 'c-message button[name="Text Again"]')).toBe("Text Again");
    expect(await textOf(page, "c-message a.body-text")).toBe("Choose another verification option.");
    expect(ep.state.accounts[0]!.verification).toBeUndefined();
    await snap(page, "setup-screen-expired");

    const sent = ep.state.mail.length;
    await page.locator('c-message button[name="Text Again"]').click();
    await page.locator(CODE_FIELD).waitFor({ state: "visible" });
    expect(hashOf(page)).toBe("#smscode");
    expect(ep.state.mail).toHaveLength(sent + 1);
    await page.locator('c-app-modal[data-id="childModal"] button[data-id="closeButton"]').click();
    await submitCode(page, codeFrom(ep, "sms"));
    expect(await textOf(page, "c-enroll-m-f-a c-message h1")).toBe("Login Verification Confirmed");
  });

  setupTest("Choose another verification option goes back to the choice", async (page) => {
    await saveQuestion(page);
    await openEnroll(page, "Phone Call");
    await Promise.all([page.waitForURL("**/myedd/s/securityquestion?**"), page.locator("c-enroll-s-m-s-factor > a.body-text").click()]);
    const url = new URL(page.url());
    expect(url.searchParams.get("show")).toBe("auth");
    expect(await textOf(page, "c-security-question c-message h1")).toBe("Set Up Login Verification");
    expect(await textOf(page, 'c-button button[name="phone"]')).toBe("Text Message");
  });

  it("with codes switched off, the question page saves and goes straight to myEDD Home", async () => {
    if (!browser) return;
    const { page, ep, close } = await openPage(SITUATION, "/myedd/s/login", { mfa: false });
    try {
      ep.state.accounts[0]!.securityQuestion = undefined;
      await page.locator('input[name="email"]').fill(MAYA.email);
      await page.locator('input[name="Login password"]').fill(MAYA.password);
      await Promise.all([page.waitForURL("**/myedd/s/securityquestion?**"), page.getByRole("button", { name: "Log In" }).click()]);
      expect(hashOf(page)).toBe("#mfacheck");
      expect([...new URL(page.url()).searchParams.keys()]).toEqual(["language", "userEmail", "sessionToken", "token"]);
      await pickQuestion(page, QUESTION);
      await page.locator(ANSWER_FIELD).fill("Fresno");
      await Promise.all([page.waitForURL("**/myedd/s/?language=en_US"), page.locator('c-security-question button[type="submit"]').click()]);
      expect(ep.state.accounts[0]!.securityQuestion).toEqual({ question: QUESTION, answer: "Fresno" });
    } finally {
      await close();
    }
  }, 30_000);

  it("the setup pages are for a logged-in visitor", async () => {
    if (!browser) return;
    const { page, close } = await openPage(SITUATION, "/myedd/s/securityquestion?language=en_US#squestion");
    try {
      expect(path(page)).toBe("/myedd/s/login");
      await page.goto(`${base}/myedd/s/enrollmfa?language=en_US&enroll=text`);
      expect(path(page)).toBe("/myedd/s/login");
    } finally {
      await close();
    }
  }, 30_000);
});

/** Log in all the way, as an account that finished setup, and stop on My Profile. */
async function openProfile(): Promise<{ page: Page; ep: EpisodeRuntime; close: () => Promise<void> }> {
  const opened = await openChallenge();
  const { page, ep } = opened;
  await sendCode(page, "Send Email");
  await page.locator(CODE_FIELD).fill(codeFrom(ep));
  await Promise.all([page.waitForURL("**/myedd/s/?language=en_US"), page.getByRole("button", { name: "Submit" }).click()]);
  await page.goto(`${base}/myedd/s/scpprofile`);
  return opened;
}

const profileTest = (name: string, fn: (page: Page, ep: EpisodeRuntime) => Promise<void>) =>
  it(name, async () => {
    if (!browser) {
      console.warn(`[myedd-ui] no browser available, skipping: ${name}`);
      return;
    }
    const { page, ep, close } = await openProfile();
    try {
      await fn(page, ep);
      await snap(page, `profile-${name}`);
    } finally {
      await close();
    }
  }, 40_000);

describe("myEDD setup pages, opened from My Profile", () => {
  profileTest("Change Security Question opens the form with the site menu, and saving returns to My Profile", async (page, ep) => {
    await Promise.all([page.waitForURL("**/myedd/s/securityquestion?**"), page.locator('[aria-label="Change Security Question"]').click()]);
    expect(hashOf(page)).toBe("#updateSec");
    expect(await textOf(page, "c-security-question h1.comp-header")).toBe("Change Security Question");
    expect(await page.title()).toBe("Change Security Question");
    expect(await page.locator("c-security-question ul.navbar-nav a.nav-link").count()).toBe(3);
    // Each menu label starts with a non-breaking space after its icon, as on the live page.
    expect(await page.locator("c-security-question ul.navbar-nav a.nav-link").allTextContents()).toEqual(["\xa0myEDD Home", "\xa0My Profile", "\xa0Log Out"]);
    await snap(page, "profile-screen-change-question");

    await pickQuestion(page, QUESTION);
    await page.locator(ANSWER_FIELD).fill("Fresno");
    await Promise.all([page.waitForURL("**/myedd/s/scpprofile?language=en_US"), page.locator('c-security-question button[type="submit"]').click()]);
    expect(ep.state.accounts[0]!.securityQuestion).toEqual({ question: QUESTION, answer: "Fresno" });
    expect(await page.locator("body").textContent()).toContain(QUESTION);
  });

  profileTest("Change Login Verification sets up a text and returns; Use my email instead undoes it", async (page, ep) => {
    const account = ep.state.accounts[0]!;
    await Promise.all([page.waitForURL("**/myedd/s/securityquestion?**"), page.locator('[aria-label="Change Login Verification"]').click()]);
    expect(await textOf(page, "c-security-question c-message h1")).toBe("Set Up Login Verification");
    expect(await page.locator("c-security-question ul.navbar-nav a.nav-link").count()).toBe(3);
    await openEnroll(page, "Text Message");
    const url = new URL(page.url());
    expect([...url.searchParams.keys()]).toEqual(["language", "enroll", "userEmail", "navToProfile", "oldFactorEnrolled"]);
    expect(url.searchParams.get("oldFactorEnrolled")).toBe("Email");

    await page.locator(PHONE_FIELD).pressSequentially("5105550142");
    await page.locator('c-enroll-s-m-s-factor button[name="smsButton"]').click();
    await page.locator(CODE_FIELD).waitFor({ state: "visible" });
    await page.locator(CODE_FIELD).fill(codeFrom(ep, "sms"));
    await Promise.all([page.waitForURL("**/myedd/s/scpprofile?**"), page.getByRole("button", { name: "Submit" }).click()]);
    expect(hashOf(page)).toBe("#navToProfile");
    expect(account.verification).toEqual({ method: "text", phone: "5105550142" });
    expect(await page.locator("body").textContent()).toContain("Text Message to ***-***-0142");

    // The page that holds who is logged in is this tab's own; My Profile fills it again for a new tab.
    await page.evaluate("window.sessionStorage.clear()");
    await page.reload();
    await Promise.all([page.waitForURL("**/myedd/s/securityquestion?**"), page.locator('[aria-label="Change Login Verification"]').click()]);
    expect(new URL(page.url()).searchParams.get("oldFactorEnrolled")).toBe("Email_Text Message");
    await Promise.all([page.waitForURL("**/myedd/s/scpprofile"), page.locator("c-security-question .edd-form-information > a.body-text").click()]);
    expect(account.verification).toEqual({ method: "email" });
    expect(await page.locator("body").textContent()).not.toContain("Text Message to");
  });
});

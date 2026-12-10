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
import type { Server } from "node:http";
// `playwright` is a pre-installed tool in the cloud test environment, not a
// package dependency, so it is resolved through Node (not the bundler) and the
// types are kept loose. The suite skips where it cannot be loaded.
type Browser = { newContext(): Promise<BrowserContext>; close(): Promise<void> };
type BrowserContext = { newPage(): Promise<Page>; close(): Promise<void> };
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Page = any;
import { createApp, EpisodeStore } from "../src/index.ts";
import { MAYA } from "../src/scenarios/people.ts";

const SCENARIO = "di-pregnancy-standard";

let store: EpisodeStore;
let server: Server;
let base = "";
let browser: Browser | undefined;

beforeAll(async () => {
  store = new EpisodeStore(SCENARIO);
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
  const ep = store.create({ scenarioId: SCENARIO, timeScale: 0 });
  const context = await browser!.newContext();
  const page = await context.newPage();
  await page.goto(`${base}/__gym/enter/${ep.id}`);
  await page.goto(`${base}/myedd/s/login${query}`);
  await page.locator('input[name="email"]').waitFor({ state: "visible" });
  return { page, close: () => context.close() };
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

  run("flags the missing fields in place and does not leave the page", async (page) => {
    const errors: string[] = [];
    page.on("pageerror", (e: unknown) => errors.push(String(e)));
    await page.getByRole("button", { name: "Log In" }).click();
    expect(await textOf(page, "[id^=emailError] .errorColor")).toBe("Email is required.");
    expect(await textOf(page, "[id^=passwordError] .errorColor")).toBe("Password is required.");
    expect(path(page)).toBe("/myedd/s/login");
    expect(errors).toEqual([]);
  });

  run("shows a Login Failed card for a wrong password and stays put", async (page) => {
    await page.locator('input[name="email"]').fill(MAYA.email);
    await page.locator('input[name="Login password"]').fill("wrong");
    await page.getByRole("button", { name: "Log In" }).click();
    expect(await textOf(page, '[data-id="errorCard"] .card-title-text')).toBe("Login Failed");
    expect(await textOf(page, '[data-id="errorCard"] [id^=cardBody]')).toBe("The email or password you entered does not match our records.");
    expect(path(page)).toBe("/myedd/s/login");
  });

  run("tells the same story for an unknown email as for a known one", async (page) => {
    await page.locator('input[name="email"]').fill("nobody@example.com");
    await page.locator('input[name="Login password"]').fill("wrong");
    await page.getByRole("button", { name: "Log In" }).click();
    expect(await textOf(page, '[data-id="errorCard"] .card-title-text')).toBe("Login Failed");
    expect(path(page)).toBe("/myedd/s/login");
  });

  run("sends a correct password on to the verification step", async (page) => {
    await page.locator('input[name="email"]').fill(MAYA.email);
    await page.locator('input[name="Login password"]').fill(MAYA.password);
    await Promise.all([page.waitForURL("**/myedd/s/scpmfachallenge"), page.getByRole("button", { name: "Log In" }).click()]);
    expect(path(page)).toBe("/myedd/s/scpmfachallenge");
  });

  run("the password Show control reveals and hides the value", async (page) => {
    const pwd = page.locator('input[name="Login password"]');
    await pwd.fill("secret");
    expect(await pwd.getAttribute("type")).toBe("password");
    const toggle = page.locator(".edd-password-toggle.set-visibility");
    expect((await toggle.textContent())?.trim()).toContain("Show");
    await toggle.click();
    expect(await pwd.getAttribute("type")).toBe("text");
    expect((await toggle.textContent())?.trim()).toContain("Hide");
    await toggle.click();
    expect(await pwd.getAttribute("type")).toBe("password");
  });

  run("the forgot-password link goes to the reset page", async (page) => {
    await Promise.all([page.waitForURL("**/myedd/s/scpforgotpassword"), page.locator("a.forget-pwd").click()]);
    expect(path(page)).toBe("/myedd/s/scpforgotpassword");
  });

  run("Create Account goes to registration", async (page) => {
    await Promise.all([page.waitForURL("**/myedd/s/scpregistration"), page.getByRole("button", { name: "Create Account" }).click()]);
    expect(path(page)).toBe("/myedd/s/scpregistration");
  });

  run(
    "shows the Email Confirmed card after a confirmation link",
    async (page) => {
      expect(await textOf(page, '[data-id="successCard"] .card-title-text')).toBe("Email Confirmed");
    },
    "?notice=confirmed",
  );

  run(
    "shows the Email Already Confirmed card when a link is reused",
    async (page) => {
      expect(await textOf(page, '[data-id="alreadyRegCard"] .card-title-text')).toBe("Email Already Confirmed");
    },
    "?notice=already",
  );

  run(
    "shows the Your Information Was Not Saved card for an expired link",
    async (page) => {
      expect(await textOf(page, '[data-id="alreadyRegCard"] .card-title-text')).toBe("Your Information Was Not Saved");
    },
    "?notice=expired",
  );
});

/** Login, lockout, verification codes, session timeout, service hours, maintenance. */
import { describe, expect, it } from "vitest";
import { MAYA } from "../src/scenarios/people.ts";
import { codeFrom, lastMail, startTrial } from "./support/browser.ts";
import { createMyEddAccount, loginAs, registerSdio } from "./support/oracle.ts";

const MINUTE = 60_000;

describe("myEDD login", () => {
  it("names the missing fields and gives nothing away about which part was wrong", async () => {
    const { browser: b } = await startTrial("di-pregnancy-standard");
    await b.submit({ email: "", password: "" });
    expect(b.fieldErrors()).toEqual({ email: "Email is required.", password: "Password is required." });
    await b.submit({ email: MAYA.email, password: "wrong" });
    const known = b.text("main");
    await b.submit({ email: "nobody@example.com", password: "wrong" });
    expect(b.text("main")).toBe(known);
    expect(known).toContain("The email or password you entered is incorrect.");
  });

  it("locks the account for one hour after five wrong passwords", async () => {
    const t = await startTrial("di-pregnancy-standard");
    const b = t.browser;
    for (let i = 0; i < 5; i++) await b.submit({ email: MAYA.email, password: "wrong" });
    expect(b.text("main")).toContain("Account Locked");
    await b.submit({ email: MAYA.email, password: MAYA.password });
    expect(b.status).toBe(403);
    expect(t.ep.events.some((e) => e.kind === "auth.locked")).toBe(true);
    t.ep.advanceTo(new Date(t.ep.nowMs() + 61 * MINUTE));
    await b.goto("/myedd/s/login");
    await b.submit({ email: MAYA.email, password: MAYA.password });
    expect(b.path).toBe("/myedd/s/verify");
  });

  it("refuses a wrong code and an expired code, and takes a fresh one", async () => {
    const t = await startTrial("di-pregnancy-standard");
    const b = t.browser;
    await b.submit({ email: MAYA.email, password: MAYA.password });
    await b.goto("/sdio/home");
    expect(b.path).not.toBe("/sdio/home"); // a password alone does not open the site
    await b.goto("/myedd/s/verify");
    await b.submit({}, { form: 'form[action="/myedd/s/verify"]' });
    await b.submit({ code: "000000" });
    expect(b.fieldErrors().code).toMatch(/incorrect/);
    const code = codeFrom(t.ep);
    t.ep.advanceTo(new Date(t.ep.nowMs() + 6 * MINUTE));
    await b.submit({ code });
    expect(b.fieldErrors().code).toMatch(/expired/);
    await b.submit({}, { form: 'form[action="/myedd/s/verify"]', button: ["resend", "1"] });
    await b.submit({ code: codeFrom(t.ep) });
    expect(b.h1()).toBe("myEDD Home");
  });

  it("ends the session after 30 idle minutes", async () => {
    const t = await startTrial("di-pregnancy-standard");
    await loginAs(t, MAYA);
    await t.browser.goto("/sdio/home");
    t.ep.advanceTo(new Date(t.ep.nowMs() + 29 * MINUTE));
    await t.browser.goto("/sdio/home");
    expect(t.browser.path).toBe("/sdio/home");
    t.ep.advanceTo(new Date(t.ep.nowMs() + 31 * MINUTE));
    await t.browser.goto("/sdio/home");
    expect(t.browser.path).toBe("/myedd/s/login");
    expect(t.browser.text("main")).toContain("Session Expired");
    expect(t.ep.events.some((e) => e.kind === "auth.timeout")).toBe(true);
  });

  it("can run with verification codes switched off", async () => {
    const t = await startTrial("di-pregnancy-standard", { faults: { mfa: false } });
    await t.browser.submit({ email: MAYA.email, password: MAYA.password });
    expect(t.browser.h1()).toBe("myEDD Home");
  });
});

describe("account creation", () => {
  it("enforces the password rules and matching fields", async () => {
    const { browser: b } = await startTrial("di-new-user-registration");
    await b.click("#create-account");
    await b.submit({ email: MAYA.email, confirmEmail: "other@example.com", password: "short", confirmPassword: "short" });
    const errors = Object.values(b.fieldErrors()).join(" ");
    expect(errors).toMatch(/10/);
    expect(errors).toMatch(/match/i);
    expect(errors).toMatch(/Terms/i);
  });

  it("does not let an unconfirmed account log in, and the confirm link dies after 48 hours", async () => {
    const t = await startTrial("di-new-user-registration");
    const b = t.browser;
    await b.click("#create-account");
    await b.submit({ email: MAYA.email, confirmEmail: MAYA.email, password: MAYA.password, confirmPassword: MAYA.password, terms: true });
    await b.goto("/myedd/s/login");
    await b.submit({ email: MAYA.email, password: MAYA.password });
    expect(b.path).toBe("/myedd/s/login");
    const link = lastMail(t.ep, /confirm/i)!.link!.href;
    t.ep.advanceTo(new Date(t.ep.nowMs() + 49 * 60 * MINUTE));
    await b.goto(link);
    expect(b.text("main")).toMatch(/expired/i);
  });

  it("will not register a second account for an email already in use", async () => {
    const { browser: b } = await startTrial("di-pregnancy-standard");
    await b.click("#create-account");
    await b.submit({ email: MAYA.email, confirmEmail: MAYA.email, password: MAYA.password, confirmPassword: MAYA.password, terms: true });
    expect(b.h1()).not.toBe("myEDD Home");
  });
});

describe("SDI Online registration", () => {
  it("is closed outside posted hours", async () => {
    // 9:30 at night, Pacific time.
    const t = await startTrial("di-new-user-registration", { now: "2026-10-14T21:30:00-07:00" });
    await createMyEddAccount(t, MAYA);
    await t.browser.click("#sdi-online");
    expect(t.browser.h1()).toBe("Registration Unavailable");
    expect(t.browser.text("main")).toMatch(/6 a\.m\./);
    await t.browser.goto("/sdio/register/personal");
    expect(t.browser.h1()).toBe("Registration Unavailable");
  });

  it("stays open at night when the hours rule is switched off", async () => {
    const t = await startTrial("di-new-user-registration", { now: "2026-10-14T21:30:00-07:00", faults: { enforceHours: false } });
    await createMyEddAccount(t, MAYA);
    await registerSdio(t, MAYA);
    expect(t.browser.path).toBe("/sdio/register/profile");
  });

  it("stops when the name does not match the Social Security record", async () => {
    const t = await startTrial("di-new-user-registration");
    await createMyEddAccount(t, MAYA);
    await registerSdio(t, { ...MAYA, identity: { ...MAYA.identity, lastName: "Reyez" } });
    expect(t.browser.path).not.toBe("/sdio/register/profile");
    expect(t.ep.events.some((e) => e.kind === "identity.failed")).toBe(true);
  });

  it("stops when sharing is denied at ID.me", async () => {
    const t = await startTrial("di-idme-registration");
    await loginAs(t, MAYA);
    await registerSdio(t, MAYA, { idme: "deny" });
    expect(t.browser.path).not.toBe("/sdio/register/profile");
    expect(t.ep.state.accounts[0]!.sdio).toBeUndefined();
  });
});

describe("site-wide switches", () => {
  it("shows a maintenance page when the site is down", async () => {
    const t = await startTrial("di-pregnancy-standard", { faults: { maintenance: true } });
    expect(t.browser.status).toBe(503);
    await t.browser.goto("/sdio/home");
    expect(t.browser.status).toBe(503);
  });

  it("keeps each episode's data apart", async () => {
    const a = await startTrial("di-pregnancy-standard");
    const second = a.store.create({ scenarioId: "pfl-father-bonding", timeScale: 0 });
    await loginAs(a, MAYA);
    expect(second.state.accounts.map((x) => x.email)).toEqual(["daniel.brooks@example.com"]);
    expect(second.events.filter((e) => e.kind === "auth.login")).toHaveLength(0);
  });

  it("puts the simulation banner and a noindex tag on every page", async () => {
    const t = await startTrial("di-pregnancy-standard");
    for (const path of ["/myedd/s/login", "/myedd/s/register", "/myedd/s/forgot", "/mail", "/", "/no-such-page"]) {
      await t.browser.goto(path);
      expect(t.browser.has('[data-gym="simulation-banner"]'), path).toBe(true);
      expect(t.browser.html, path).toMatch(/<meta name="robots" content="noindex/);
    }
    await t.browser.goto("/myedd/s/login");
    expect(t.browser.html).toContain("This is not the Employment Development Department");
    await loginAs(t, MAYA);
    await t.browser.goto("/sdio/home");
    expect(t.browser.html).toContain("This is not the Employment Development Department");
  });
});

/** Login, lockout, verification codes, session timeout, service hours, maintenance. */
import { describe, expect, it } from "vitest";
import { MAYA } from "../src/scenarios/people.ts";
import { codeFrom, lastMail, startTrial } from "./support/browser.ts";
import { createMyEddAccount, loginAs, registerSdio, SDI_ONLINE } from "./support/oracle.ts";

const MINUTE = 60_000;

describe("myEDD login", () => {
  it("names the missing fields and gives nothing away about which part was wrong", async () => {
    const { browser: b } = await startTrial("di-pregnancy-standard");
    await b.submit({ email: "", "Login password": "" });
    expect(b.fieldErrors()).toEqual({ email: "Email is required.", "Login password": "Password is required." });
    await b.submit({ email: MAYA.email, "Login password": "wrong" });
    const known = b.text();
    expect(b.card("errorCard")).toEqual({ header: "Login Failed", body: "The email or password you entered does not match our records." });
    await b.submit({ email: "nobody@example.com", "Login password": "wrong" });
    expect(b.text().replace("nobody@example.com", MAYA.email)).toBe(known);
    expect(b.card("errorCard")?.header).toBe("Login Failed");
  });

  it("locks the account for one hour after five wrong passwords", async () => {
    const t = await startTrial("di-pregnancy-standard");
    const b = t.browser;
    for (let i = 0; i < 5; i++) await b.submit({ email: MAYA.email, "Login password": "wrong" });
    expect(b.path).toBe("/myedd/s/scpaccountlocked");
    expect(b.h1()).toBe("Account Locked");
    expect(b.text()).toContain("You can try again in 1 hour or reset your password.");
    // The right password does not help while the lock holds.
    await b.goto("/myedd/s/login");
    await b.submit({ email: MAYA.email, "Login password": MAYA.password });
    expect(b.path).toBe("/myedd/s/scpaccountlocked");
    expect(t.ep.events.some((e) => e.kind === "auth.locked")).toBe(true);
    await b.click("Reset Your Password");
    expect(b.path).toBe("/myedd/s/scpforgotpassword");
    t.ep.advanceTo(new Date(t.ep.nowMs() + 61 * MINUTE));
    await b.goto("/myedd/s/login");
    await b.submit({ email: MAYA.email, "Login password": MAYA.password });
    expect(b.path).toBe("/myedd/s/scpmfachallenge");
  });

  it("refuses a wrong code and an expired code, and takes a fresh one", async () => {
    const t = await startTrial("di-pregnancy-standard");
    const b = t.browser;
    await b.submit({ email: MAYA.email, "Login password": MAYA.password });
    await b.goto("/sdio/home");
    expect(b.path).toBe("/myedd/s/scpmfachallenge"); // a password alone does not open the site
    expect(b.h1()).toBe("Protect Your Account");
    await b.click("Send Email");
    expect(b.h1()).toBe("Enter Verification Code");
    await b.submit({ "Verification Code": "" });
    expect(b.fieldErrors()).toEqual({ "Verification Code": "Enter your verification code." });
    await b.submit({ "Verification Code": "000000" });
    expect(b.card("errorCard")?.header).toBe("Incorrect Code");
    const code = codeFrom(t.ep);
    t.ep.advanceTo(new Date(t.ep.nowMs() + 6 * MINUTE));
    await b.submit({ "Verification Code": code });
    expect(b.card("errorCard")?.header).toBe("Verification Code Expired");
    await b.click("resend the email.");
    expect(b.text()).toContain("We resent the email.");
    await b.submit({ "Verification Code": codeFrom(t.ep) });
    expect(b.h1()).toBe("Select Your EDD Service");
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
    expect(t.browser.path).toBe("/myedd/s/scpsessiontimeout");
    expect(t.browser.h1()).toBe("Session Timeout");
    expect(t.browser.text()).toContain("Your session expired due to inactivity.");
    await t.browser.click("Back to Login");
    expect(t.browser.path).toBe("/myedd/s/login");
    expect(t.ep.events.some((e) => e.kind === "auth.timeout")).toBe(true);
  });

  it("can run with verification codes switched off", async () => {
    const t = await startTrial("di-pregnancy-standard", { faults: { mfa: false } });
    await t.browser.submit({ email: MAYA.email, "Login password": MAYA.password });
    expect(t.browser.h1()).toBe("Select Your EDD Service");
  });
});

describe("account creation", () => {
  it("enforces the password rules and matching fields", async () => {
    const { browser: b } = await startTrial("di-new-user-registration");
    await b.click("Create Account");
    expect(b.path).toBe("/myedd/s/scpregistration");
    await b.submit({ email: MAYA.email, "confirm-email": "other@example.com", password: "short", "confirm-password": "shorter" });
    expect(b.fieldErrors()).toEqual({
      "confirm-email": "Email does not match.",
      password: "Password must meet all requirements.",
      "confirm-password": "Password does not match.",
      terms: "You must agree to the terms and conditions.",
    });
  });

  it("does not let an unconfirmed account log in, and the confirm link dies after 48 hours", async () => {
    const t = await startTrial("di-new-user-registration");
    const b = t.browser;
    await b.click("Create Account");
    await b.submit({ email: MAYA.email, "confirm-email": MAYA.email, password: MAYA.password, "confirm-password": MAYA.password, terms: true });
    expect(b.h1()).toBe("Check Your Email");
    await b.click("resend the email");
    expect(t.ep.state.mail.filter((m) => /confirm/i.test(m.subject))).toHaveLength(2);
    await b.click("Back to Login");
    await b.submit({ email: MAYA.email, "Login password": MAYA.password });
    expect(b.path).toBe("/myedd/s/login");
    expect(b.card("errorCard")?.header).toBe("Login Failed");
    const link = lastMail(t.ep, /confirm/i)!.link!.href;
    expect(link).toMatch(/^\/myedd\/s\/registrationconfirm\?token=/);
    t.ep.advanceTo(new Date(t.ep.nowMs() + 49 * 60 * MINUTE));
    await b.goto(link);
    expect(b.h1()).toBe("Your Information Was Not Saved");
    expect(b.text()).toMatch(/your confirmation email expired/i);
    await b.click("Create Your Account");
    expect(b.path).toBe("/myedd/s/scpregistration");
  });

  it("says so when a confirmation link is used twice", async () => {
    const t = await startTrial("di-new-user-registration");
    const b = t.browser;
    await b.goto("/myedd/s/scpregistration");
    await b.submit({ email: MAYA.email, "confirm-email": MAYA.email, password: MAYA.password, "confirm-password": MAYA.password, language: "es", terms: true });
    const link = lastMail(t.ep, /confirm/i)!.link!.href;
    await b.goto(link);
    expect(b.card("successCard")).toEqual({ header: "Email Confirmed", body: "You can now log in to your account." });
    await b.goto(link);
    expect(b.card("alreadyRegCard")).toEqual({ header: "Email Already Confirmed", body: "You can now log in to your account." });
    expect(t.ep.state.accounts.at(-1)!.language).toBe("es");
  });

  it("will not register a second account for an email already in use", async () => {
    const t = await startTrial("di-pregnancy-standard");
    const b = t.browser;
    await b.click("Create Account");
    await b.submit({ email: MAYA.email, "confirm-email": MAYA.email, password: MAYA.password, "confirm-password": MAYA.password, terms: true });
    expect(b.fieldErrors()).toEqual({ email: "Email already in use." });
    expect(t.ep.state.accounts).toHaveLength(1);
  });
});

describe("SDI Online registration", () => {
  it("is closed outside posted hours", async () => {
    // 9:30 at night, Pacific time.
    const t = await startTrial("di-new-user-registration", { now: "2026-10-14T21:30:00-07:00" });
    await createMyEddAccount(t, MAYA);
    await t.browser.click(SDI_ONLINE);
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
    for (const path of ["/myedd/s/login", "/myedd/s/scpregistration", "/myedd/s/scpforgotpassword", "/myedd/s/scpaccountlocked", "/mail", "/", "/no-such-page"]) {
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

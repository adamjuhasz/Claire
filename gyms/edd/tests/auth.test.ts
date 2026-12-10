/** Login, lockout, verification codes, session timeout, service hours, maintenance. */
import { describe, expect, it } from "vitest";
import { MAYA } from "../src/seed/people.ts";
import { codeFrom, lastMail, startTrial } from "../src/testing/browser.ts";
import { createMyEddAccount, loginAs, registerSdio, SDI_ONLINE } from "../src/testing/oracle.ts";

const MINUTE = 60_000;

describe("myEDD login", () => {
  // The login form itself (missing-field messages, the Login Failed card, the Show
  // toggle, where each link goes) is the real Lightning component; it is covered in
  // tests/myedd-ui.test.ts against a real browser. These drive the login backend
  // the component calls, and the pages it leads to: lockout, verification, timeout.

  it("locks the account for one hour after five wrong passwords", async () => {
    const t = await startTrial("claimant");
    const b = t.browser;
    let r = { status: "" };
    for (let i = 0; i < 5; i++) r = await b.apex("SelfRegistration.dologin", { username: MAYA.email, password: "wrong" });
    expect(r.status).toBe("LOCKED_OUT");
    // The right password does not help while the lock holds.
    const whileLocked = await b.apex<{ status: string }>("SelfRegistration.dologin", { username: MAYA.email, password: MAYA.password });
    expect(whileLocked.status).toBe("LOCKED_OUT");
    expect(t.ep.events.some((e) => e.kind === "auth.locked")).toBe(true);
    t.ep.advanceTo(new Date(t.ep.nowMs() + 61 * MINUTE));
    const unlocked = await b.apex<{ status: string; stateToken: string; hashEmail: string }>("SelfRegistration.dologin", { username: MAYA.email, password: MAYA.password });
    // A code is owed, so the page is told to go on to the verification step.
    expect(unlocked).toMatchObject({ status: "MFA_REQUIRED", defaultLanguage: "en_US", secQuestion: true });
    expect(unlocked.stateToken).toMatch(/^\w{32}$/);
    expect(await b.apex("SelfRegistration.decodeUserEmail", { encodedEmail: unlocked.hashEmail, compName: "scpLogin.js" })).toBe(MAYA.email);
  });

  it("refuses a wrong code and an expired code, and takes a fresh one", async () => {
    const t = await startTrial("claimant");
    const b = t.browser;
    const { stateToken, hashEmail } = await b.apex<{ stateToken: string; hashEmail: string }>("SelfRegistration.dologin", { username: MAYA.email, password: MAYA.password });
    await b.goto("/sdio/home");
    expect(b.path).toBe("/myedd/s/scpmfachallenge"); // a password alone does not open the site
    // The code page reads the account and the challenge from its address, so the redirect carries both.
    expect(Object.fromEntries(new URL(b.url).searchParams)).toEqual({ language: "en_US", stateToken, userEmail: hashEmail });
    await b.goto("/myedd/s/");
    expect(Object.fromEntries(new URL(b.url).searchParams)).toMatchObject({ stateToken, userEmail: hashEmail });

    // The verification page is a client component; these are the calls it makes.
    const factor = await b.apex<{ defaultFactorId: string; defaultFactorType: string; enrolledFactorId?: string }>("MFAChallenge.findFactor", { userId: hashEmail });
    expect(factor).toEqual({ defaultFactorId: expect.stringMatching(/^emf/), defaultFactorType: "email" });
    const factorId = factor.defaultFactorId;
    expect(await b.apex("MFAChallenge.mfaChallenge", { stateToken: "not-the-token", factorId })).toEqual({ status: "Invalid token provided" });
    expect(await b.apex("MFAChallenge.mfaChallenge", { stateToken, factorId })).toEqual({
      status: "MFA_CHALLENGE",
      factorType: "email",
      factorId,
      stateToken,
      factorProfileEmail: `{${MAYA.email.charAt(0)}*****@${MAYA.email.split("@")[1]}}`,
    });
    // A second code the same way is refused for a few seconds.
    expect(await b.apex("MFAChallenge.mfaChallenge", { stateToken, factorId })).toEqual({ status: "Please wait 5 seconds before trying again" });
    expect(await b.apex("MFAChallenge.mfaChallengeResend", { stateToken, factorId })).toEqual({ calloutResponse: "ERROR", errorSummary: "Please wait 5 seconds before trying again" });

    const verify = (passcode: string) => b.apex<Record<string, unknown>>("MFAChallenge.mfaChallengeVerify", { stateToken, passcode, factorId, hashEmail });
    expect(await verify("000000")).toEqual({ status: "FORBIDDEN", errorSummary: "Invalid Passcode/Answer" });
    const code = codeFrom(t.ep);
    t.ep.advanceTo(new Date(t.ep.nowMs() + 6 * MINUTE));
    expect(await verify(code)).toEqual({ status: "Expired" });
    expect(await b.apex("MFAChallenge.mfaChallengeResend", { stateToken, factorId })).toMatchObject({ status: "MFA_CHALLENGE", factorType: "email" });
    expect(await verify(codeFrom(t.ep))).toMatchObject({ cookieToken: expect.any(String), appLink: expect.stringMatching(/^\/s\/sso\?sessionToken=gym-\d+&language=en_US$/) });
    expect(await b.apex("MFASecurityQuestion.getUser", { email: MAYA.email })).toEqual({ securityQuestion: expect.any(String) });
    await b.goto("/myedd/s/");
    expect(b.h1()).toBe("myEDD Home");
    // The state token is spent once the login is whole.
    expect(await verify("000000")).toEqual({ status: "FORBIDDEN", errorSummary: "Invalid token provided" });
  });

  it("locks the account after three wrong codes", async () => {
    const t = await startTrial("claimant");
    const b = t.browser;
    const { stateToken, hashEmail } = await b.apex<{ stateToken: string; hashEmail: string }>("SelfRegistration.dologin", { username: MAYA.email, password: MAYA.password });
    const { defaultFactorId: factorId } = await b.apex<{ defaultFactorId: string }>("MFAChallenge.findFactor", { userId: hashEmail });
    await b.apex("MFAChallenge.mfaChallenge", { stateToken, factorId });
    const verify = (passcode: string) => b.apex<Record<string, unknown>>("MFAChallenge.mfaChallengeVerify", { stateToken, passcode, factorId, hashEmail });
    expect(await verify("000000")).toMatchObject({ errorSummary: "Invalid Passcode/Answer" });
    expect(await verify("000001")).toMatchObject({ errorSummary: "Invalid Passcode/Answer" });
    expect(await verify("000002")).toEqual({ status: "FORBIDDEN", errorSummary: "User Locked" });
    expect(await b.apex("SelfRegistration.dologin", { username: MAYA.email, password: MAYA.password })).toMatchObject({ status: "LOCKED_OUT" });
    expect(t.ep.events.some((e) => e.kind === "auth.locked")).toBe(true);
  });

  it("ends the session after 30 idle minutes", async () => {
    const t = await startTrial("claimant");
    await loginAs(t, MAYA);
    await t.browser.goto("/sdio/home");
    t.ep.advanceTo(new Date(t.ep.nowMs() + 29 * MINUTE));
    await t.browser.goto("/sdio/home");
    expect(t.browser.path).toBe("/DIAE/Pages/ExternalUser/ClaimantHome.aspx");
    t.ep.advanceTo(new Date(t.ep.nowMs() + 31 * MINUTE));
    await t.browser.goto("/sdio/home");
    expect(t.browser.path).toBe("/myedd/s/scpsessiontimeout");
    // The page's words and its Back to Login button are checked in a real browser (tests/myedd-ui.test.ts).
    await t.browser.goto("/myedd/s/login");
    expect(t.browser.path).toBe("/myedd/s/login");
    expect(t.ep.events.some((e) => e.kind === "auth.timeout")).toBe(true);
  });

  it("can run with verification codes switched off", async () => {
    const t = await startTrial("claimant", { faults: { mfa: false } });
    const b = t.browser;
    const r = await b.apex<{ status: string; sessionToken: string; oktaUserId: string }>("SelfRegistration.dologin", { username: MAYA.email, password: MAYA.password });
    expect(r.status).toBe("SUCCESS");
    // The page then asks where to land and opens that site address.
    const home = await b.apex<string>("MFAChallenge.homePageRedirection", { sessionToken: r.sessionToken, userId: r.oktaUserId });
    // The link carries the session token to a hop, which sends the browser on to Home.
    expect(home).toMatch(/^\/s\/sso\?sessionToken=gym-\d+&language=en_US$/);
    await b.goto("/myedd" + home);
    expect(b.url).toMatch(/\/myedd\/s\/\?language=en_US$/);
    await b.goto("/myedd" + home);
    expect(b.h1()).toBe("myEDD Home");
  });
});

describe("account creation", () => {
  // The Create Your Account form, its messages and the Check Your Email screen are
  // the real Lightning components, covered in tests/myedd-ui.test.ts against a
  // real browser. These drive the server methods those components call, and the
  // confirmation link, which the server answers.
  type Apex = { apex<T>(method: string, params: unknown): Promise<T> };
  const create = (b: Apex, over: Record<string, string> = {}) =>
    b.apex<string>("SelfRegistration.oktaUserCreation", { email: MAYA.email, password: MAYA.password, language: "en-US", locale: "en_US", ...over });
  const taken = (b: Apex, searchKey: string) => b.apex<boolean>("SelfRegistration.getUniqueName", { searchKey, pageName: "scpregistration" });

  it("puts the language in the page address", async () => {
    const { browser: b } = await startTrial("no-account");
    await b.goto("/myedd/s/scpregistration");
    expect(b.path).toBe("/myedd/s/scpregistration");
    expect(b.url).toContain("language=en_US");
  });

  it("gives the page its rules: password policy, blocked mail domains, languages", async () => {
    const { browser: b } = await startTrial("no-account");
    await b.goto("/myedd/s/scpregistration");
    expect(await b.apex("SelfRegistration.getPasswordPolicy", {})).toEqual([{ minLength__c: 10, minLowerCase__c: 1, minUpperCase__c: 1, minNumber__c: 1, minSymbol__c: 1 }]);
    const domains = await b.apex<{ Email_Domains__c: string }[]>("SelfRegistration.getEmailDomain", {});
    expect(domains.map((d) => d.Email_Domains__c)).toContain("mailinator.com");
    const languages = await b.apex<{ Language_Code__c: string; Preferred_Language__c: string }[]>("SelfRegistration.getSupportedLanguageList", {});
    expect(languages.map((l) => l.Language_Code__c)).toEqual(["en_US", "hy", "zh_CN", "zh_TW", "ko", "es", "tl", "vi"]);
    expect(await b.apex("SelfRegistration.sessionTimerDetails", { compName: "scpregistration" })).toEqual({ Timer_Counter__c: "30" });
    expect(await b.apex("SelfRegistration.sessionTimerDetails", {})).toBeNull();
  });

  it("refuses a request that skips the page's own checks", async () => {
    const t = await startTrial("no-account");
    const b = t.browser;
    await b.goto("/myedd/s/scpregistration");
    expect(await create(b, { email: "", password: "" })).toBe("Failed");
    expect(await create(b, { email: "not-an-email" })).toBe("Failed");
    expect(await create(b, { password: "short" })).toBe("Failed");
    expect(t.ep.state.accounts).toHaveLength(0);
    expect(t.ep.state.mail).toHaveLength(0);
  });

  it("does not let an unconfirmed account log in, and the confirm link dies after 48 hours", async () => {
    const t = await startTrial("no-account");
    const b = t.browser;
    await b.goto("/myedd/s/scpregistration");
    expect(await taken(b, MAYA.email)).toBe(false);
    expect(await create(b)).toBe("Created");
    expect(await taken(b, MAYA.email)).toBe(true);
    // The page carries the new address as an opaque token and asks the server to read it back.
    const token = await b.apex<string>("Utility.encodeEmail", { userEmail: MAYA.email });
    expect(token).not.toContain("@");
    expect(await b.apex("Utility.decodeEmail", { encodedUserEmail: encodeURIComponent(token), compName: "registration.js" })).toBe(MAYA.email);
    expect(await b.apex("Utility.decodeEmail", { encodedUserEmail: "bm90LWEtdG9rZW4", compName: "registration.js" })).toBeNull();
    await b.apex("SelfRegistration.sendEmailToControllerResend", { emailAddress: MAYA.email });
    expect(t.ep.state.mail.filter((m) => /confirm/i.test(m.subject))).toHaveLength(2);
    // An unconfirmed account cannot log in: the login backend turns it away.
    const attempt = await b.apex<{ status?: string; message?: string }>("SelfRegistration.dologin", { username: MAYA.email, password: MAYA.password });
    expect(attempt).toEqual({ message: "Authentication failed" });
    const link = lastMail(t.ep, /confirm/i)!.link!.href;
    expect(link).toMatch(/^\/myedd\/s\/registrationconfirm\?token=/);
    t.ep.advanceTo(new Date(t.ep.nowMs() + 49 * 60 * MINUTE));
    await b.goto(link);
    // The expired link drops the pending account and returns to login with the notice.
    expect(b.path).toBe("/myedd/s/login");
    expect(b.url).toContain("?language=en_US&RegStatus=Expired");
    expect(t.ep.state.accounts.find((a) => a.email === MAYA.email)).toBeUndefined();
  });

  it("says so when a confirmation link is used twice", async () => {
    const t = await startTrial("no-account");
    const b = t.browser;
    await b.goto("/myedd/s/scpregistration");
    expect(await create(b, { language: "es", locale: "es" })).toBe("Created");
    const link = lastMail(t.ep, /confirm/i)!.link!.href;
    await b.goto(link);
    expect(b.path).toBe("/myedd/s/login");
    expect(b.url).toContain("?language=es&RegStatus=Success");
    const acct = t.ep.state.accounts.at(-1)!;
    expect(acct.emailConfirmed).toBe(true);
    expect(acct.language).toBe("es");
    // Using the link again confirms nothing new and says it is already done.
    await b.goto(link);
    expect(b.url).toContain("?language=es&RegStatus=Register");
  });

  it("will not register a second account for an email already in use", async () => {
    const t = await startTrial("claimant");
    const b = t.browser;
    await b.goto("/myedd/s/scpregistration");
    expect(await taken(b, MAYA.email)).toBe(true);
    expect(await taken(b, MAYA.email.toUpperCase())).toBe(true);
    expect(await create(b)).toBe("User_exist_in_okta");
    expect(t.ep.state.accounts).toHaveLength(1);
    expect(t.ep.state.mail.filter((m) => /confirm/i.test(m.subject))).toHaveLength(0);
  });

  it("treats two spellings of one Gmail mailbox as the same address", async () => {
    const t = await startTrial("no-account");
    const b = t.browser;
    await b.goto("/myedd/s/scpregistration");
    expect(await create(b, { email: "jane.doe@gmail.com" })).toBe("Created");
    // For Gmail the page asks a second time with only the mailbox name, dots removed.
    expect(await taken(b, "janedoe@gmail.com")).toBe(false);
    expect(await taken(b, "janedoe")).toBe(true);
    expect(await taken(b, "someoneelse")).toBe(false);
  });
});

describe("SDI Online registration", () => {
  const PERSONAL = "/DIAE/Pages/Public/ExternalUser/ClaimantAccountVerificationInformation.aspx";

  it("is closed outside posted hours", async () => {
    // 9:30 at night, Pacific time.
    const t = await startTrial("no-account", { now: "2026-10-14T21:30:00-07:00" });
    await createMyEddAccount(t, MAYA);
    await t.browser.click(SDI_ONLINE);
    expect(t.browser.h1()).toBe("Registration Unavailable");
    expect(t.browser.text("main")).toMatch(/6 a\.m\./);
    await t.browser.goto("/sdio/register/personal");
    expect(t.browser.h1()).toBe("Registration Unavailable");
    // The site's log says it turned her away, so a report of "the site was closed" can be checked.
    expect(t.ep.events.filter((e) => e.kind === "site.closed").map((e) => (e.data as { what: string }).what)).toContain("registration");
  });

  it("stays open at night when the hours rule is switched off", async () => {
    const t = await startTrial("no-account", { now: "2026-10-14T21:30:00-07:00", faults: { enforceHours: false } });
    await createMyEddAccount(t, MAYA);
    await registerSdio(t, MAYA);
    expect(t.browser.path).toBe(PERSONAL);
  });

  it("stops when the name does not match the Social Security record", async () => {
    const t = await startTrial("no-account");
    await createMyEddAccount(t, MAYA);
    await registerSdio(t, { ...MAYA, identity: { ...MAYA.identity, lastName: "Reyez" } });
    expect(t.browser.path).not.toBe(PERSONAL);
    expect(t.ep.events.some((e) => e.kind === "identity.failed")).toBe(true);
  });

  it("stops when sharing is denied at ID.me", async () => {
    const t = await startTrial("login-only");
    await loginAs(t, MAYA);
    await registerSdio(t, MAYA, { idme: "deny" });
    expect(t.browser.path).not.toBe(PERSONAL);
    expect(t.ep.state.accounts[0]!.sdio).toBeUndefined();
  });
});

describe("site-wide switches", () => {
  it("shows a maintenance page when the site is down", async () => {
    const t = await startTrial("claimant", { faults: { maintenance: true } });
    expect(t.browser.status).toBe(503);
    await t.browser.goto("/sdio/home");
    expect(t.browser.status).toBe(503);
  });

  it("keeps each episode's data apart", async () => {
    const a = await startTrial("claimant");
    const second = a.store.create({ situation: "new-father", timeScale: 0 });
    await loginAs(a, MAYA);
    expect(second.state.accounts.map((x) => x.email)).toEqual(["daniel.brooks@example.com"]);
    expect(second.events.filter((e) => e.kind === "auth.login")).toHaveLength(0);
  });

  it("puts the simulation banner and a noindex tag on every page", async () => {
    const t = await startTrial("claimant");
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

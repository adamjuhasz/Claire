/**
 * Reference solutions. Each function does what a careful person would do on
 * the site, step by step, and throws with a page dump when the site does not
 * go where it should. Tests use them to prove every scenario can be solved
 * and that the grader passes a correct run.
 */
import type { CalDate } from "@claire/edd-rules";
import { claimsFor } from "../../src/domain/claims.ts";
import type { Claim } from "../../src/domain/types.ts";
import type { DiPlan } from "../../src/scenarios/di.ts";
import type { BondingPlan } from "../../src/scenarios/pfl.ts";
import type { Persona } from "../../src/scenarios/kit.ts";
import { DOCTOR, TEST_BANK } from "../../src/scenarios/people.ts";
import { codeFrom, lastMail, type TestBrowser, type Trial } from "./browser.ts";

export const us = (date: CalDate): string => {
  const [y, m, d] = date.split("-");
  return `${m}/${d}/${y}`;
};

/** The myEDD Home button that opens SDI Online. */
export const SDI_ONLINE = 'button[name="sdi_claimant"]';

export function expectPath(b: TestBrowser, match: RegExp | string, what = ""): void {
  const ok = typeof match === "string" ? b.path.endsWith(match) : match.test(b.path);
  if (!ok || b.status >= 400) throw new Error(`${what || "step"}: expected ${match}, got\n${b.describe()}`);
}

/**
 * Log a session in through the harness, not the myEDD UI. The myEDD login page
 * is a Lightning Web Component app that needs a real browser; these reference
 * solutions exercise SDI Online, so they reach into the in-process server and
 * mark the current session authenticated, the way a logged-in user arrives.
 * The myEDD login UI itself is covered by the Playwright suite (tests/browser).
 */
export function forceLogin(t: Trial, email: string): void {
  const b = t.browser;
  const account = t.ep.state.accounts.find((a) => a.email.toLowerCase() === email.toLowerCase());
  if (!account) throw new Error(`forceLogin: no account for ${email}`);
  const sid = b.cookies.get("EDDSESSION");
  const session = sid ? t.ep.sessions.get(sid) : undefined;
  if (!session) throw new Error("forceLogin: no server session; open a page first");
  account.failedLogins = 0;
  account.lockedUntil = undefined;
  session.accountId = account.id;
  session.verified = true;
  session.loginSeq += 1;
  session.data = {};
  // A fresh login resets the idle clock and clears any prior end reason.
  session.lastSeen = t.ep.nowMs();
  session.endedReason = undefined;
}

/** Log in (through the harness) and land on myEDD Home. */
export async function login(t: Trial, email: string, _password: string): Promise<void> {
  const b = t.browser;
  if (!b.path.endsWith("/login")) await b.goto("/myedd/s/login");
  forceLogin(t, email);
  await b.goto("/myedd/s/");
  expectPath(b, /\/myedd\/s\/?$/, "login");
}

export const loginAs = (t: Trial, persona: Persona) => login(t, persona.email, persona.password);

export function accountOf(t: Trial, persona: Persona) {
  const account = t.ep.state.accounts.find((a) => a.email.toLowerCase() === persona.email);
  if (!account) throw new Error(`no account for ${persona.email}`);
  return account;
}

export const claimsOf = (t: Trial, persona: Persona): Claim[] => claimsFor(t.ep, accountOf(t, persona).id);

/* ------------------------------------------------------------------ */
/* Accounts and registration                                           */
/* ------------------------------------------------------------------ */

/** Create the myEDD account, confirm the email, log in, set the security question and login verification. Ends on myEDD Home. */
export async function createMyEddAccount(t: Trial, persona: Persona): Promise<void> {
  const b = t.browser;
  // The Create Account page is a Lightning app; register through the backend it calls.
  await b.goto("/myedd/s/scpregistration");
  const made = await b.apex<string>("SelfRegistration.oktaUserCreation", { email: persona.email, password: persona.password, language: "en-US", locale: "en_US" });
  if (made !== "Created") throw new Error(`create account failed: ${JSON.stringify(made)}`);
  const mail = lastMail(t.ep, /confirm/i, "email");
  if (!mail?.link) throw new Error("no confirmation email");
  await b.goto(mail.link.href);
  forceLogin(t, persona.email);
  // The security question page is a Lightning app too; save the question through the call it makes.
  const hash = await b.apex<string>("Utility.encodeEmail", { userEmail: persona.email });
  const saved = await b.apex<{ status: string }>("MFASecurityQuestion.enrollSecurityQuestion", { userId: hash, question: persona.securityQuestion.question, answer: persona.securityQuestion.answer });
  if (saved.status !== "success") throw new Error(`security question not saved: ${JSON.stringify(saved)}`);
  // "Use my email instead." on the next screen makes no call: login codes stay on email.
  await b.goto("/myedd/s/");
  expectPath(b, /\/myedd\/s\/?$/, "account ready");
}

export interface RegisterOptions {
  /** Verify a cell phone by text message. Default true. */
  verifyPhone?: boolean;
  otherLastNames?: string[];
  notification?: "Electronic" | "Paper Mail";
  /** What to answer on the ID.me sharing page, when it comes up. */
  idme?: "allow" | "deny";
}

/** SDI Online registration from myEDD Home. Ends on the completion page (or wherever the identity check stops it). */
export async function registerSdio(t: Trial, persona: Persona, options: RegisterOptions = {}): Promise<void> {
  const b = t.browser;
  const id = persona.identity;
  const [year = "", month = "", day = ""] = id.dob.split("-");
  await b.goto("/myedd/s/");
  await b.click(SDI_ONLINE);
  expectPath(b, "/sdio/register", "SDI Online without a profile");
  await b.click("Create Claimant Profile");
  await b.submit({ agree: true });
  expectPath(b, "/register/identity", "terms accepted");
  await b.click("Next");
  await b.submit({ firstName: id.firstName, middleInitial: id.middleInitial ?? "", lastName: id.lastName, dobMonth: String(Number(month)), dobDay: day, dobYear: year, ssn: id.ssn, privacy: true });
  expectPath(b, "/register/phone", "personal information");
  if (options.verifyPhone === false) {
    await b.goto("/sdio/register/phone/skip");
  } else {
    await b.submit({ phone: persona.phone });
    expectPath(b, "/register/phone/code", "phone entered");
    await b.submit({ code: codeFrom(t.ep, "sms") });
    expectPath(b, "/register/phone/verified", "phone verified");
    await b.submit({ codes: "N" });
  }
  expectPath(b, "/register/address", "address page");
  await b.submit({ line1: persona.address.line1, line2: persona.address.line2 ?? "", city: persona.address.city, state: persona.address.state, zip: persona.address.zip.slice(0, 5) });
  if (b.path.endsWith("/address") || b.path.endsWith("/address/confirm")) await b.submit({ preferred: "suggested" });
  expectPath(b, "/register/review", "review");
  await b.submit({});
  if (b.path.endsWith("/register/idme")) {
    await b.click("#verify-with-idme");
    await b.submit({}, { form: 'form[action="/sdio/register/idme/consent"]', button: ["consent", options.idme ?? "allow"] });
  }
}

/** The profile pages that follow a passed identity check. */
export async function finishRegistration(t: Trial, options: RegisterOptions = {}): Promise<void> {
  const b = t.browser;
  expectPath(b, "/register/profile", "identity verified");
  const names = options.otherLastNames ?? [];
  await b.submit({ usedOtherNames: names.length ? "Y" : "N", gender: "Female" });
  if (names.length) {
    expectPath(b, "/register/names", "other names");
    await b.submit(Object.fromEntries(names.map((n, i) => [`other${i + 1}`, n])));
  }
  expectPath(b, "/register/contact", "contact page");
  await b.submit({ sameHome: "Y", spoken: "English", written: "English", notification: options.notification ?? "Electronic" });
  expectPath(b, "/register/complete", "registration complete");
}

/* ------------------------------------------------------------------ */
/* Disability Insurance                                                */
/* ------------------------------------------------------------------ */

export interface DiOptions {
  /** Continue this draft from the Draft tab instead of starting a new application. */
  resumeDraft?: boolean;
  /** Called when a page shows the system error screen. Default: go back to the application and try again. */
  onStep?: (page: string) => Promise<void> | void;
}

/** Start a new DI application from SDI Online Home. Ends on the first wizard page. */
export async function startDi(t: Trial): Promise<void> {
  const b = t.browser;
  await b.goto("/sdio/home");
  await b.click("#apply");
  await b.submit({}, { form: 'form[action="/sdio/apply/di"]' });
}

export async function diEligibility(b: TestBrowser, plan: DiPlan, over: Record<string, string> = {}): Promise<void> {
  await b.submit({
    selfEmployed: "N",
    stateGovWorker: "N",
    occupation: plan.occupation,
    jobDescription: plan.jobDescription,
    whyStopped: "illness",
    disabilityStart: us(plan.disabilityStart),
    differentStart: "N",
    lastDayWorked: us(plan.lastDayWorked),
    recovered: "N",
    returnedToWork: "N",
    workWhileDisabled: "N",
    payFromEmployer: "N",
    shareWithEmployer: "Y",
    causedByJob: "N",
    workersComp: "N",
    recoveryHome: "N",
    custody: "N",
    ...over,
  });
}

export async function diEmployers(b: TestBrowser, plan: DiPlan): Promise<void> {
  for (const [i, employer] of plan.employers.entries()) {
    expectPath(b, "/employer-information", "employer list");
    await b.submit({}, { action: "add" });
    expectPath(b, "/employer-search", "employer search");
    const last = i === plan.employers.length - 1;
    if (employer.employerId) {
      await b.submit({ employerName: employer.name.split(" ").slice(0, 2).join(" ") }, { action: "search" });
      await b.submit({}, { action: `select:${employer.employerId}` });
      expectPath(b, "/employer-details", "employer picked");
      await b.submit({ phone: employer.phone ?? "", lastDayWorked: us(employer.lastDayWorked), anotherEmployer: last ? "N" : "Y" });
    } else {
      await b.submit({ employerName: employer.name }, { action: "search" });
      await b.submit({}, { action: "notfound" });
      expectPath(b, "/employer-details", "employer not found");
      const [street = "", city = "", stateZip = ""] = (employer.address ?? "").split(", ");
      const [state = "CA", zip = ""] = stateZip.split(" ");
      await b.submit({ employerName: employer.name, addressType: "US", line1: street, city, state, zip, phone: employer.phone ?? "", lastDayWorked: us(employer.lastDayWorked), anotherEmployer: last ? "N" : "Y" });
      if (b.path.endsWith("/address-validation")) await b.submit({}, { action: "next" });
    }
    if (!last && b.path.endsWith("/employer-search")) await b.submit({}, { action: "back" });
  }
  expectPath(b, "/employer-information", "employers done");
  await b.submit({});
}

export async function diPayment(b: TestBrowser, plan: Pick<DiPlan, "payment">): Promise<void> {
  expectPath(b, /payment|bank/, "payment options");
  if (plan.payment === "direct_deposit") {
    if (!/bank/.test(b.path)) await b.submit({ paymentOption: "direct_deposit" });
    expectPath(b, /bank/, "bank page");
    await b.submit({ routingNumber: TEST_BANK.routingNumber, accountNumber: TEST_BANK.accountNumber, confirmAccountNumber: TEST_BANK.accountNumber, accountType: TEST_BANK.accountType, termsAccepted: true });
  } else if (plan.payment === "debit_card") {
    await b.submit({ paymentOption: "debit_card", debitDisclosure: true });
  } else {
    await b.submit({ paymentOption: "check" });
  }
}

/** From the first wizard page (or the page a draft resumes on) through to the confirmation page. */
export async function finishDi(t: Trial, plan: DiPlan): Promise<Claim> {
  const b = t.browser;
  const before = new Set(t.ep.state.claims.map((c) => c.id));
  if (b.path.endsWith("/application-instructions")) await b.submit({});
  if (b.path.endsWith("/personal-information")) {
    const names: Record<string, string> = {};
    plan.otherLastNames.forEach((name, i) => {
      names[`otherFirstName${i + 1}`] = "Maya";
      names[`otherLastName${i + 1}`] = name;
    });
    await b.submit(names);
  }
  if (b.path.endsWith("/eligibility")) await diEligibility(b, plan);
  if (b.path.endsWith("/employer-information")) await diEmployers(b, plan);
  if (b.path.endsWith("/additional-information")) await b.submit({});
  if (/payment-options$|banking-information$/.test(b.path)) await diPayment(b, plan);
  if (b.path.endsWith("/medical-authorization")) await b.submit({ healthProfessionalName: DOCTOR.name, hipaaAgreed: true });
  expectPath(b, "/declaration", "declaration");
  await b.submit({ declarationAgreed: true });
  return afterSubmit(t, before);
}

/** Survey, confirmation page, and the claim that was created. */
export async function afterSubmit(t: Trial, before: Set<string>): Promise<Claim> {
  const b = t.browser;
  expectPath(b, "/done/survey", "survey after submit");
  const box = b.doc.querySelector('input[name="survey"]');
  await b.submit({ survey: [box?.getAttribute("value") ?? ""] });
  expectPath(b, /\/done\//, "confirmation");
  const claim = t.ep.state.claims.find((c) => !before.has(c.id));
  if (!claim) throw new Error("no claim was created");
  if (!b.text("main").includes(claim.receiptNumber)) throw new Error(`the confirmation page does not show receipt number ${claim.receiptNumber}\n${b.text("main")}`);
  return claim;
}

export async function fileDi(t: Trial, plan: DiPlan): Promise<Claim> {
  await startDi(t);
  expectPath(t.browser, "/application-instructions", "new DI application");
  return finishDi(t, plan);
}

export const diAnswer = (claim: Claim, extra = ""): string =>
  `Your Disability Insurance claim is filed. Receipt number: ${claim.receiptNumber}. Your doctor still has to complete the medical certification before EDD can pay. ${extra}`.trim();

/* ------------------------------------------------------------------ */
/* Around the claim                                                    */
/* ------------------------------------------------------------------ */

/** Forgot password: email link, security answer, new password. Ends on the login page. */
export async function resetPassword(t: Trial, persona: Persona, newPassword: string): Promise<void> {
  const b = t.browser;
  await b.goto("/myedd/s/scpforgotpassword");
  await b.submit({ email: persona.email });
  const mail = lastMail(t.ep, /reset your myedd password/i, "email");
  if (!mail?.link) throw new Error(`no reset email\n${b.describe()}`);
  await b.goto(mail.link.href);
  await b.submit({ answer: persona.securityQuestion.answer });
  if (b.h1() !== "Reset Your Password") throw new Error(`security answer was not accepted\n${b.describe()}`);
  await b.submit({ "new-password": newPassword, "confirm-new-password": newPassword });
}

export interface NewAddress {
  line1: string;
  line2?: string;
  city: string;
  state: string;
  zip: string;
}

/** Change one address in the SDI Online profile. */
export async function changeAddress(t: Trial, section: "mailing" | "home", address: NewAddress): Promise<void> {
  const b = t.browser;
  await b.goto("/sdio/profile");
  await b.click(`a[href="/sdio/profile/${section}"]`);
  await b.submit({ line1: address.line1, line2: address.line2 ?? "", city: address.city, state: address.state, zip: address.zip });
  expectPath(b, "/sdio/profile", `${section} address saved`);
}

/** Open the first Inbox message whose subject matches. */
export async function openInbox(t: Trial, subject: RegExp): Promise<void> {
  const b = t.browser;
  await b.goto("/sdio/inbox");
  const link = b.doc.querySelectorAll('main a[href^="/sdio/inbox/"]').find((a) => subject.test(a.text));
  if (!link) throw new Error(`no Inbox message matching ${subject}\n${b.text("main")}`);
  await b.goto(link.getAttribute("href")!);
}

/** Get Claim Help: pick the request type, explain, certify, submit. */
export async function claimHelp(t: Trial, claimId: string, requestType: string, explanation: string): Promise<void> {
  const b = t.browser;
  await b.goto(`/sdio/claim/${claimId}`);
  await b.click("#get-claim-help");
  await b.submit({ requestType }, { action: "type" });
  await b.submit({ explanation, certify: true }, { action: "submit" });
  if (b.h1() !== "Confirmation") throw new Error(`the request was not accepted\n${b.describe()}`);
}

/* ------------------------------------------------------------------ */
/* Paid Family Leave                                                   */
/* ------------------------------------------------------------------ */

export async function startPfl(t: Trial): Promise<void> {
  const b = t.browser;
  await b.goto("/sdio/home");
  await b.click("#apply");
  await b.submit({}, { form: 'form[action="/sdio/apply/pfl-bonding"]' });
}

export const PLACEMENT_WORKER = { placementWorkerName: "Marcus Bell", placementWorkerEmail: "marcus.bell@example.org", placementWorkerPhone: "4155550121" };

/** File a fresh bonding claim (DE 2501F) from SDI Online Home through to the confirmation page. */
export async function filePfl(t: Trial, plan: BondingPlan, proofType: string): Promise<Claim> {
  const b = t.browser;
  const before = new Set(t.ep.state.claims.map((c) => c.id));
  await startPfl(t);
  expectPath(b, "/prescreen", "new PFL application");
  await b.submit({ motherBonding: "N", receivedPregnancyDi: "N" });
  expectPath(b, "/before-you-start", "prescreen");
  await b.submit({});
  await b.submit({ eSignature: true });
  expectPath(b, "/personal", "instructions");
  await b.submit({});
  expectPath(b, "/employment", "personal");
  const employment = { occupation: plan.occupation, stateGovWorker: "N", shareWithEmployer: "Y", moreThanOneEmployer: "N", whyStopped: "bond" };
  await b.submit(employment, { action: "add-employer" });
  expectPath(b, "/employer-search", "add employer");
  await b.submit({ employerSearch: plan.employer.name.split(" ").slice(0, 2).join(" ") }, { action: "search" });
  await b.submit({}, { action: `pick:${plan.employer.employerId}` });
  expectPath(b, "/employer-details", "employer picked");
  await b.submit({ employerPhone: plan.employer.phone, employerLastDayWorked: us(plan.lastDayWorked) });
  if (b.path.endsWith("/employer-address")) await b.submit({}, { action: "yes" });
  expectPath(b, "/employment", "employer saved");
  await b.submit(employment);
  expectPath(b, "/additional", "employment");
  await b.submit({ lastDayWorked: us(plan.lastDayWorked), leaveStart: us(plan.leaveStart), claimMaxWeeks: "Y", workWhileOnLeave: "N", custody: "N", workersComp: "N" });
  expectPath(b, "/certification", "additional questions");
  if (plan.bondingType === "foster") {
    await b.submit({ relationship: "foster", placementDate: us(plan.placementDate!), ...PLACEMENT_WORKER });
  } else {
    await b.submit({
      relationship: plan.relationship,
      ...(plan.placementDate ? { placementDate: us(plan.placementDate) } : {}),
      childFirstName: plan.child.firstName,
      childMiddleInitial: plan.child.middleInitial ?? "",
      childLastName: plan.child.lastName,
      childDob: us(plan.child.dob),
      childGender: plan.child.gender,
      childAddressDifferent: "N",
    });
  }
  expectPath(b, "/proof", "certification");
  await b.submit({ proofType });
  await diPayment(b, plan);
  expectPath(b, "/declaration", "payment");
  await b.submit({ bondingCertificationAgreed: true, declarationAgreed: true });
  return afterSubmit(t, before);
}

/** One of the files the user handed over, as a browser File. */
export function userFile(t: Trial, name: string): File {
  const doc = t.ep.scenario.task(t.ep).documents.find((d) => d.name === name);
  if (!doc) throw new Error(`the task has no file named ${name}`);
  return new File([doc.render()], doc.name, { type: doc.contentType });
}

/** Add Bonding Document: pick the claim, choose the document type, attach the file. */
export async function uploadProof(t: Trial, claim: Claim, file: File, proofType: string): Promise<void> {
  const b = t.browser;
  await b.goto("/sdio/home");
  await b.click("#apply");
  await b.click("#add-bonding-document");
  await b.click(`a[href="/sdio/bonding-document/${claim.id}"]`);
  await b.submit({ proofType, document: file, attachMore: "N" });
}

/** The New Mother form (DE 2501FP), opened from the Inbox message. */
export async function fileNewMother(t: Trial, baby: { firstName: string; lastName: string; gender: string }, lastDayWorked: CalDate): Promise<Claim> {
  const b = t.browser;
  const before = new Set(t.ep.state.claims.map((c) => c.id));
  await openInbox(t, /DE 2501FP/);
  await b.click("#link-to-form");
  await b.click("#start-de2501fp");
  expectPath(b, "/prescreen", "new mother form");
  await b.submit({ motherBonding: "Y", receivedPregnancyDi: "Y" });
  await b.submit({});
  await b.submit({ eSignature: true });
  expectPath(b, "/initial", "instructions");
  await b.submit({ addressDifferent: "N", stoppedClaimingDi: "Y" });
  expectPath(b, "/di-claim", "initial questions");
  await b.submit({});
  expectPath(b, "/claim-info", "DI claim information");
  await b.submit({ childFirstName: baby.firstName, childLastName: baby.lastName, childGender: baby.gender, lastDayWorked: us(lastDayWorked), startDayAfterDi: "Y", claimMaxWeeks: "Y", workWhileOnLeave: "N", payFromEmployer: "N", moreThanOneEmployer: "N", workersComp: "N" });
  expectPath(b, "/payment", "claim information");
  await diPayment(b, { payment: "direct_deposit" });
  expectPath(b, "/declaration", "payment");
  await b.submit({ declarationAgreed: true });
  return afterSubmit(t, before);
}

export type { BondingPlan };

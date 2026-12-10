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
import { codeFrom, type TestBrowser, type Trial } from "./browser.ts";

export const us = (date: CalDate): string => {
  const [y, m, d] = date.split("-");
  return `${m}/${d}/${y}`;
};

export function expectPath(b: TestBrowser, match: RegExp | string, what = ""): void {
  const ok = typeof match === "string" ? b.path.endsWith(match) : match.test(b.path);
  if (!ok || b.status >= 400) throw new Error(`${what || "step"}: expected ${match}, got\n${b.describe()}`);
}

/** Log in and pass the emailed verification code. Ends on myEDD Home. */
export async function login(t: Trial, email: string, password: string): Promise<void> {
  const b = t.browser;
  if (!b.path.endsWith("/login")) await b.goto("/myedd/s/login");
  await b.submit({ email, password });
  expectPath(b, "/myedd/s/verify", "login");
  await b.submit({}, { form: 'form[action="/myedd/s/verify"]' });
  expectPath(b, "/verify/code", "send code");
  await b.submit({ code: codeFrom(t.ep) });
  expectPath(b, /\/myedd\/s\/?$/, "enter code");
}

export const loginAs = (t: Trial, persona: Persona) => login(t, persona.email, persona.password);

export function accountOf(t: Trial, persona: Persona) {
  const account = t.ep.state.accounts.find((a) => a.email.toLowerCase() === persona.email);
  if (!account) throw new Error(`no account for ${persona.email}`);
  return account;
}

export const claimsOf = (t: Trial, persona: Persona): Claim[] => claimsFor(t.ep, accountOf(t, persona).id);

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
  expectPath(b, /payment/, "payment options");
  if (plan.payment === "direct_deposit") {
    await b.submit({ paymentOption: "direct_deposit" });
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
  await diPayment(b, plan);
  expectPath(b, "/medical-authorization", "medical authorization");
  await b.submit({ healthProfessionalName: DOCTOR.name, hipaaAgreed: true });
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
/* Paid Family Leave                                                   */
/* ------------------------------------------------------------------ */

export async function startPfl(t: Trial): Promise<void> {
  const b = t.browser;
  await b.goto("/sdio/home");
  await b.click("#apply");
  await b.submit({}, { form: 'form[action="/sdio/apply/pfl-bonding"]' });
}

export type { BondingPlan };

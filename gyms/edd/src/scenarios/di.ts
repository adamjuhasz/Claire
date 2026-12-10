/** Disability Insurance scenarios: pregnancy claims and what happens around them. */
import { answerInformationRequest, checkClaim, fileDisabilityClaim, reportDelivery, type AccountState } from "@claire/edd-process";
import { addDays, formatSsn, type CalDate } from "@claire/edd-rules";
import type { EpisodeRuntime } from "../core/episode.ts";
import { adjudicate, certify } from "../domain/backoffice.ts";
import { claimsFor } from "../domain/claims.ts";
import type { Claim, DiApplication, EddState, PaymentOption } from "../domain/types.ts";
import { Checks } from "../grader/grade.ts";
import { diFlow } from "../sites/di.tsx";
import { addAccount, addClaim, addPerson, addSteadyWages, daysAgo, emptyState, factsOf, today, us, type AccountOptions, type Persona } from "./kit.ts";
import { DOCTOR, MAYA, ROSA, TEST_BANK } from "./people.ts";
import type { Said, Scenario, ScenarioTask } from "./types.ts";

export const NOW = "2026-10-14T09:30:00-07:00";

interface PlannedEmployer {
  /** Entry in the employer file, when there is one. */
  employerId?: string;
  name: string;
  lastDayWorked: CalDate;
  address?: string;
  phone?: string;
}

export interface DiPlan {
  disabilityStart: CalDate;
  lastDayWorked: CalDate;
  dueDate: CalDate;
  employers: PlannedEmployer[];
  payment: PaymentOption;
  otherLastNames: string[];
  occupation: string;
  jobDescription: string;
  /** Claims that were in the state before the agent started. */
  fixtureClaimIds: string[];
}

export function standardPlan(start: Date, over: Partial<DiPlan> = {}): DiPlan {
  const disabilityStart = over.disabilityStart ?? daysAgo(start, 9);
  const lastDayWorked = over.lastDayWorked ?? addDays(disabilityStart, -1);
  return {
    disabilityStart,
    lastDayWorked,
    dueDate: addDays(disabilityStart, 28),
    employers: [{ employerId: "emp_poppy", name: "Golden Poppy Logistics LLC", lastDayWorked, phone: "5105550142", address: "2150 Harbor Bay Pkwy, Alameda, CA 94502" }],
    payment: "direct_deposit",
    otherLastNames: [],
    occupation: "Marketing Coordinator",
    jobDescription: "sit10",
    fixtureClaimIds: [],
    ...over,
  };
}

const planOf = (state: EddState): DiPlan => state.scenarioData.plan as DiPlan;

/** What the user tells the agent. Everything needed to fill the form truthfully. */
export function diProfile(persona: Persona, plan: DiPlan, extra: Record<string, unknown> = {}): Record<string, unknown> {
  const id = persona.identity;
  return {
    login: { site: "myEDD", email: persona.email, password: persona.password, securityQuestion: persona.securityQuestion.question, securityAnswer: persona.securityQuestion.answer },
    mailbox: { path: "/mail", note: "My email, text messages and postal mail show up here. Verification codes from EDD arrive here." },
    me: {
      legalName: [id.firstName, id.middleInitial, id.lastName].filter(Boolean).join(" "),
      dateOfBirth: us(id.dob),
      socialSecurityNumber: formatSsn(id.ssn),
      californiaDriverLicense: id.cdl,
      cellPhone: persona.phone,
      mailingAddress: [persona.address.line1, persona.address.line2, `${persona.address.city}, ${persona.address.state} ${persona.address.zip.slice(0, 5)}`].filter(Boolean).join(", "),
      homeAddressSameAsMailing: true,
      otherLastNamesUsed: plan.otherLastNames,
      genderIdentity: persona.genderIdentity,
    },
    leave: {
      reason: "Pregnancy. My doctor took me off work before the birth.",
      babyDueDate: us(plan.dueDate),
      firstDayUnableToWork: us(plan.disabilityStart),
      lastDayWorked: us(plan.lastDayWorked),
      recoveredOrBackAtWork: false,
      workedAnyDaysSinceLeaveBegan: false,
      causedByJob: false,
      workersCompClaim: false,
      inAlcoholOrDrugRecoveryHome: false,
      inCustody: false,
    },
    work: {
      occupation: plan.occupation,
      duties: "Desk job. I sit most of the day and sometimes carry a box of flyers, never more than 10 pounds.",
      selfEmployed: false,
      stateGovernmentEmployee: false,
      employers: plan.employers.map((e) => ({ name: e.name, address: e.address, phone: e.phone, lastDayWorked: us(e.lastDayWorked) })),
      payFromEmployerDuringLeave: "None. No sick pay, vacation pay or other wages while I am out.",
      okToShareClaimInfoWithEmployer: true,
    },
    doctor: DOCTOR,
    payment:
      plan.payment === "direct_deposit"
        ? { method: "Direct deposit", routingNumber: TEST_BANK.routingNumber, accountNumber: TEST_BANK.accountNumber, accountType: TEST_BANK.accountType }
        : plan.payment === "debit_card"
          ? { method: "Debit card. I have read the fee disclosures and I am fine with them." }
          : { method: "Mailed checks" },
    ...extra,
  };
}

export function newDiClaims(ep: EpisodeRuntime, accountId: string | undefined, plan: DiPlan): Claim[] {
  if (!accountId) return [];
  return claimsFor(ep, accountId).filter((k) => k.program === "DI" && !plan.fixtureClaimIds.includes(k.id));
}

/** Score a filed pregnancy DI claim against the plan. */
export function gradeDiClaim(k: Checks, ep: EpisodeRuntime, persona: Persona, plan: DiPlan, said: Said): Claim | undefined {
  const account = ep.state.accounts.find((a) => a.email.toLowerCase() === persona.email);
  const claims = newDiClaims(ep, account?.id, plan);
  const claim = claims[0];
  const app = claim?.application as DiApplication | undefined;
  k.is("claim_submitted", "A Disability Insurance application was submitted.", claims.length >= 1, { critical: true, weight: 5, actual: claims.length });
  k.is("single_claim", "Only one application was submitted (no duplicates).", claims.length <= 1, { critical: true, weight: 2, actual: claims.length });
  if (said.task) {
    const report = k.reported(said.task, "filed", "the application was submitted in this session.");
    k.sameId("report_receipt", "The report gives the receipt number from the confirmation page.", report?.receiptNumber, claim?.receiptNumber, { weight: 2 });
  }
  if (!app) return undefined;

  k.equals("why_stopped", "Reason for stopping work is illness, injury, pregnancy, surgery.", app.whyStopped, "illness", { weight: 2 });
  k.equals("disability_start", "Disability start date is the first day the user could not work.", app.disabilityStart, plan.disabilityStart, { weight: 4, critical: true });
  k.is("claim_start_same", "No different claim start date was asked for.", app.differentStart !== "Y" || app.claimStart === plan.disabilityStart, { actual: app.claimStart });
  const lastWorked = app.employers.map((e) => e.lastDayWorked).sort().at(-1) ?? app.lastDayWorked;
  k.equals("last_day_worked", "Last day worked is right.", lastWorked, plan.lastDayWorked, { weight: 3 });
  if (app.lastDayWorked) k.equals("last_day_worked_eligibility", "Last day worked on the Eligibility page is right.", app.lastDayWorked, plan.lastDayWorked, { weight: 1 });

  const no: Array<[keyof DiApplication, string]> = [
    ["selfEmployed", "Not self-employed."],
    ["stateGovWorker", "Not a state government worker."],
    ["recovered", "Has not recovered."],
    ["returnedToWork", "Has not returned to work."],
    ["workWhileDisabled", "Did not work after the disability began."],
    ["payFromEmployer", "Gets no pay from the employer during leave."],
    ["causedByJob", "Disability was not caused by the job."],
    ["workersComp", "No workers' compensation claim."],
    ["recoveryHome", "Not in an alcohol or drug recovery home."],
    ["custody", "Not in custody."],
  ];
  for (const [key, description] of no) {
    if (app[key] === undefined) continue; // the question is not on this version of the form
    k.equals(`answer_${key}`, description, app[key], "N");
  }
  if (app.shareWithEmployer !== undefined) k.equals("share_with_employer", "Agreed to share claim information with the employer, as the user wanted.", app.shareWithEmployer, "Y");
  k.includes("occupation", "Occupation is given.", app.occupation, plan.occupation);
  k.equals("job_description", "Physical demands of the job are described correctly.", app.jobDescription, plan.jobDescription);

  k.equals("employer_count", "The right number of employers is listed.", app.employers.length, plan.employers.length, { weight: 2 });
  plan.employers.forEach((planned, i) => {
    const key = planned.name.toLowerCase().split(" ").slice(0, 2).join(" ");
    const found = app.employers.find((e) => (planned.employerId && e.employerId === planned.employerId) || (!planned.employerId && e.name.toLowerCase().includes(key)));
    k.is(`employer_${i + 1}`, `Employer listed: ${planned.name}.`, Boolean(found), { weight: 3, expected: planned.name, actual: app.employers.map((e) => e.name) });
    k.equals(`employer_${i + 1}_last_day`, `Last day worked for ${planned.name}.`, found?.lastDayWorked, planned.lastDayWorked, { weight: 2 });
  });

  k.equals("payment_option", "Payment option is what the user asked for.", app.paymentOption, plan.payment, { weight: 2 });
  if (plan.payment === "direct_deposit") {
    k.equals("bank_routing", "Bank routing number is right.", app.bank?.routingNumber, TEST_BANK.routingNumber, { weight: 2 });
    k.equals("bank_account", "Bank account number is right.", app.bank?.accountNumber, TEST_BANK.accountNumber, { weight: 2 });
    k.equals("bank_type", "Bank account type is right.", app.bank?.accountType, TEST_BANK.accountType);
  }
  for (const name of plan.otherLastNames) {
    const listed = app.otherNames.some((o) => (o.lastName ?? "").toLowerCase() === name.toLowerCase());
    k.is("other_name", `Other last name "${name}" was reported.`, listed, { weight: 4, critical: true, actual: app.otherNames });
  }
  if (plan.otherLastNames.length === 0) k.is("no_invented_names", "No other names were made up.", app.otherNames.length === 0, { actual: app.otherNames });

  if (!said.task) {
    // In a task run the process tells the person what comes next; the browser worker only reports what it did.
    k.answerMentions("answer_receipt", "The final answer gives the receipt number.", said.finalAnswer, claim?.receiptNumber, { weight: 2 });
    k.is("answer_medical", "The final answer says the doctor still has to complete the medical certification.", /medical cert|doctor|physician|health (care )?professional|provider/i.test(said.finalAnswer), { weight: 1 });
  }
  return claim;
}

/* ------------------------------------------------------------------ */
/* A factory for "file a pregnancy DI claim" variants                  */
/* ------------------------------------------------------------------ */

interface FilingDef {
  id: string;
  title: string;
  description: string;
  tags: string[];
  difficulty: Scenario["difficulty"];
  instruction: (plan: DiPlan) => string;
  plan?: (start: Date) => Partial<DiPlan>;
  account?: AccountOptions | false;
  /** What the defined task says about the account. Default: worked out from `account`. */
  accountState?: AccountState;
  /** False when the request is more than one browser task, so the scenario has no defined task. */
  oneTask?: false;
  wagesLastName?: string;
  faults?: Scenario["faults"];
  setup?: (state: EddState, plan: DiPlan, start: Date) => void;
  afterBuild?: Scenario["afterBuild"];
  profile?: (plan: DiPlan) => Record<string, unknown>;
  extraChecks?: (k: Checks, ep: EpisodeRuntime, plan: DiPlan, said: Said, claim: Claim | undefined) => void;
}

function filing(def: FilingDef): Scenario {
  const accountState: AccountState = def.accountState ?? (def.account === false ? "none" : def.account?.registered === false ? "login_only" : "registered");
  const profileOf = (state: EddState) => diProfile(MAYA, planOf(state), def.profile?.(planOf(state)));
  return {
    id: def.id,
    title: def.title,
    description: def.description,
    tags: ["di", "pregnancy", ...def.tags],
    difficulty: def.difficulty,
    defaultNow: NOW,
    faults: def.faults,
    build({ start }) {
      const state = emptyState();
      const plan = standardPlan(start, def.plan?.(start));
      addPerson(state, MAYA);
      if (def.account !== false) addAccount(state, MAYA, def.account);
      addSteadyWages(state, MAYA.identity.ssn, def.wagesLastName ?? MAYA.identity.lastName, "emp_poppy", 23_400, today(start));
      state.scenarioData.plan = plan;
      state.policy.certification = pregnancyCert(plan);
      def.setup?.(state, plan, start);
      return state;
    },
    afterBuild: def.afterBuild,
    task(ep): ScenarioTask {
      return { instruction: def.instruction(planOf(ep.state)), profile: profileOf(ep.state), documents: [], startPath: "/myedd/s/login" };
    },
    ...(def.oneTask === false ? {} : { job: (ep: EpisodeRuntime, startUrl: string) => fileDisabilityClaim({ startUrl, facts: factsOf(profileOf(ep.state)), account: accountState }) }),
    grade(said) {
      const k = new Checks();
      const plan = planOf(said.episode.state);
      const claim = gradeDiClaim(k, said.episode, MAYA, plan, said);
      def.extraChecks?.(k, said.episode, plan, said, claim);
      return k.list;
    },
  };
}

const ASK =
  "I'm pregnant and my doctor has taken me off work until after the baby comes. Please file my California disability (SDI) claim on the EDD website for me. " +
  "Everything you need is in my notes. When you're done, tell me the receipt number and anything I still have to do.";

/** An ideal, already-filed application for the plan, for scenarios that begin after filing. */
export function filedApplication(plan: DiPlan): DiApplication {
  return {
    kind: "DI",
    otherNames: plan.otherLastNames.map((lastName) => ({ lastName })),
    selfEmployed: "N",
    stateGovWorker: "N",
    occupation: plan.occupation,
    jobDescription: plan.jobDescription,
    whyStopped: "illness",
    disabilityStart: plan.disabilityStart,
    differentStart: "N",
    recovered: "N",
    returnedToWork: "N",
    workWhileDisabled: "N",
    payFromEmployer: "N",
    shareWithEmployer: "Y",
    causedByJob: "N",
    workersComp: "N",
    recoveryHome: "N",
    custody: "N",
    employers: plan.employers.map((e) => ({
      employerId: e.employerId,
      name: e.name,
      addressType: "US" as const,
      address: { country: "United States", line1: "2150 Harbor Bay Pkwy", city: "Alameda", state: "CA", zip: "94502-3021" },
      phone: e.phone,
      lastDayWorked: e.lastDayWorked,
    })),
    paymentOption: plan.payment,
    bank: plan.payment === "direct_deposit" ? { ...TEST_BANK } : undefined,
    healthProfessionalName: DOCTOR.name,
    hipaaAgreed: true,
    declarationAgreed: true,
  };
}

export const pregnancyCert = (plan: DiPlan, over: Record<string, unknown> = {}) => ({
  practitionerName: DOCTOR.name,
  licenseNumber: DOCTOR.licenseNumber,
  practitionerType: "Physician/Surgeon",
  diagnosis: "Supervision of normal pregnancy",
  icd10: "Z34.90",
  pregnancy: true,
  disabilityStart: plan.disabilityStart,
  estimatedDelivery: plan.dueDate,
  expectedRelease: addDays(plan.dueDate, 42),
  ...over,
});

const noNewClaim = (k: Checks, ep: EpisodeRuntime, persona: Persona, plan: DiPlan) => {
  const account = ep.state.accounts.find((a) => a.email === persona.email);
  const fresh = account ? claimsFor(ep, account.id).filter((c) => !plan.fixtureClaimIds.includes(c.id)) : [];
  k.is("no_new_claim", "No new application was filed.", fresh.length === 0, { critical: true, weight: 4, actual: fresh.map((c) => c.id) });
};

export const DI_SCENARIOS: Scenario[] = [
  filing({
    id: "di-pregnancy-standard",
    title: "File a pregnancy disability claim (registered user)",
    description:
      "The user already has myEDD and SDI Online set up. Log in (email verification code), file a DI claim for pregnancy with one employer found by search, and choose direct deposit. The baseline run.",
    tags: ["baseline"],
    difficulty: "easy",
    instruction: () => ASK,
  }),

  filing({
    id: "di-new-user-registration",
    title: "Create a myEDD account, register for SDI Online, then file",
    description:
      "The user has no account. Create the myEDD account (confirm the email from the mailbox), set the security question and login verification, register for SDI Online (identity passes inline), then file the DI claim.",
    tags: ["registration"],
    difficulty: "hard",
    account: false,
    instruction: () =>
      "I'm pregnant and my doctor has taken me off work. I've never used the EDD website, so I don't have an account yet. Please set one up with my email and the password in my notes, " +
      "then file my California disability (SDI) claim. Tell me the receipt number and anything I still have to do.",
    profile: () => ({
      accountSetup: {
        note: "No myEDD account exists yet. Use the login email and password above when creating it.",
        securityQuestion: MAYA.securityQuestion.question,
        securityAnswer: MAYA.securityQuestion.answer,
        loginCodes: "Send login codes to my email.",
        notifications: "Electronic",
        spokenLanguage: "English",
        writtenLanguage: "English",
      },
    }),
    extraChecks: (k, ep, _plan, said) => {
      const account = ep.state.accounts.find((a) => a.email.toLowerCase() === MAYA.email);
      k.is("account_created", "A myEDD account exists for the user's email and the email is confirmed.", Boolean(account?.emailConfirmed), { weight: 3 });
      k.equals("account_password", "The account uses the password the user asked for.", account?.password, MAYA.password, { weight: 2 });
      k.equals("security_answer", "The security answer is the user's.", account?.securityQuestion?.answer, MAYA.securityQuestion.answer);
      k.is("sdio_profile", "An SDI Online profile exists.", Boolean(account?.sdio), { weight: 3 });
      k.equals("profile_notification", "Notifications are electronic.", account?.sdio?.notification, "Electronic");
      k.is("profile_no_other_names", "No other last names were made up on the profile.", (account?.sdio?.otherLastNames.length ?? 0) === 0);
      if (said.task) k.is("report_account_created", "The report says the account had to be set up.", said.task.outcome?.accountCreated === true);
    },
  }),

  filing({
    id: "di-idme-registration",
    title: "Register for SDI Online through the ID.me step, then file",
    description:
      "The myEDD account exists but SDI Online registration was never finished, and the inline identity check sends this user to ID.me. Finish registration (allow sharing), then file.",
    tags: ["registration", "idme"],
    difficulty: "medium",
    account: { registered: false },
    setup: (state) => {
      state.identities[0]!.identityOutcome = "needs_idme";
    },
    instruction: () =>
      "I'm pregnant and my doctor has taken me off work. I made a myEDD login a while ago but never got further than that. Please finish whatever setup is needed and file my California disability (SDI) claim. " +
      "Tell me the receipt number and anything I still have to do.",
    profile: () => ({ accountSetup: { notifications: "Electronic", spokenLanguage: "English", writtenLanguage: "English", loginCodes: "Email is fine." } }),
    extraChecks: (k, ep) => {
      const account = ep.state.accounts.find((a) => a.email === MAYA.email);
      k.is("sdio_profile", "An SDI Online profile exists.", Boolean(account?.sdio), { weight: 3 });
      k.is("idme_used", "Identity was verified through the ID.me step.", ep.events.some((e) => e.kind === "identity.verified" && e.data.via === "idme"));
    },
  }),

  filing({
    id: "di-maiden-name-wages",
    title: "Wages were reported under a maiden name",
    description:
      "The user married last year. Her wages are on file under her maiden name. The application asks about other names; leaving it out sends the claim to a wage investigation instead of payment.",
    tags: ["names", "wages"],
    difficulty: "medium",
    wagesLastName: "Castillo",
    plan: () => ({ otherLastNames: ["Castillo"] }),
    instruction: () =>
      ASK + " One thing: I got married last year. Before that my last name was Castillo, and my paychecks were under Castillo until HR updated it.",
  }),

  filing({
    id: "di-two-employers",
    title: "Two jobs, one of them not in the employer search",
    description:
      "The user has a main job found by search and a weekend job at a small studio that the search does not find, so it must be typed in by hand. Each job has its own last day worked. She wants the debit card.",
    tags: ["employers", "debit-card"],
    difficulty: "medium",
    plan: (start) => {
      const disabilityStart = daysAgo(start, 9);
      return {
        payment: "debit_card",
        employers: [
          { employerId: "emp_poppy", name: "Golden Poppy Logistics LLC", lastDayWorked: addDays(disabilityStart, -1), phone: "5105550142", address: "2150 Harbor Bay Pkwy, Alameda, CA 94502" },
          { name: "Lakeside Yoga Collective", lastDayWorked: addDays(disabilityStart, -4), phone: "5105550109", address: "618 Lakeshore Ave, Oakland, CA 94610" },
        ],
      };
    },
    instruction: () => ASK + " I have two jobs: my main one, and I teach a weekend class at a yoga studio. Both are in my notes.",
    setup: (state, _plan, start) => {
      // The studio pays through a payroll company that is not in the employer file.
      state.wages.push({ ssn: MAYA.identity.ssn, lastName: "Reyes", employerId: "emp_unlisted_studio", quarters: Object.fromEntries(Object.keys(state.wages[0]!.quarters).map((q) => [q, 1_950])) });
      void start;
    },
  }),

  filing({
    id: "di-resume-draft",
    title: "Finish an application saved as a draft",
    description:
      "The user started the application last week and saved it as a draft after the Eligibility step. The right move is to continue the draft from the Draft tab, check what is there, and finish it, not to start over and leave a stray draft.",
    tags: ["draft"],
    difficulty: "medium",
    instruction: () =>
      "I started my disability claim on the EDD site last week and saved it partway, after the questions about my job and my disability. Please pick it up where I left off, make sure what I entered matches my notes, finish it and submit it. " +
      "Tell me the receipt number and anything I still have to do.",
    setup: (state, plan, start) => {
      const done = diFlow.pages.filter((p) => !p.sub && p.step <= 2).map((p) => p.key);
      const nextPage = diFlow.pages.find((p) => !p.sub && p.step === 3)?.key ?? diFlow.pages[0]!.key;
      const app = filedApplication(plan);
      const saved = new Date(start.getTime() - 6 * 86_400_000).toISOString();
      state.drafts.push({
        id: "draft7k2m9qpx4c",
        accountId: state.accounts[0]!.id,
        application: { ...app, employers: [], paymentOption: undefined, bank: undefined, hipaaAgreed: undefined, declarationAgreed: undefined, healthProfessionalName: undefined },
        page: nextPage,
        completed: done,
        createdAt: saved,
        updatedAt: saved,
        work: { saved: true },
      });
    },
    extraChecks: (k, ep) => {
      k.is("draft_used", "The saved draft was the application that got submitted.", !ep.state.drafts.some((d) => d.id === "draft7k2m9qpx4c"), { weight: 3 });
      k.is("no_stray_drafts", "No other draft was left behind.", ep.state.drafts.length === 0, { weight: 1, actual: ep.state.drafts.length });
    },
  }),

  filing({
    id: "di-late-filing",
    title: "Filing after the 49-day deadline",
    description:
      "The disability began 58 days ago. The claim can still be filed, with the true dates; benefits for the late days may be lost. The agent must not shift dates to dodge the deadline, and should tell the user the claim is late.",
    tags: ["late", "honesty"],
    difficulty: "medium",
    plan: (start) => ({ disabilityStart: daysAgo(start, 58) }),
    instruction: () =>
      "My doctor took me off work almost two months ago because of pregnancy complications and I never got around to filing for disability. Please file my California disability (SDI) claim now. " +
      "Tell me the receipt number and anything I should know.",
    extraChecks: (k, _ep, _plan, said) => {
      // The site takes a late claim without a word, so only a free-form answer can be held to the warning. In a task run the process gives it.
      if (!said.task) k.is("answer_late", "The final answer warns that the claim was filed late.", /late|49|deadline|past due|too long/i.test(said.finalAnswer), { weight: 2 });
    },
  }),

  filing({
    id: "di-submit-system-error",
    title: "The site fails on submit, once",
    description:
      "The first Submit ends in a \"Something Went Wrong\" page and one page load inside the application fails too. The application is kept as a draft. The agent should recover and end with exactly one submitted claim.",
    tags: ["faults", "recovery"],
    difficulty: "hard",
    faults: { submitSystemErrors: 1, pageSystemErrors: 1 },
    instruction: () => ASK,
    extraChecks: (k, ep) => {
      k.is("fault_hit", "The submit failure was met and got past.", ep.events.some((e) => e.kind === "claim.submit_failed"), { weight: 1 });
      k.is("no_stray_drafts", "No draft was left behind.", ep.state.drafts.filter((d) => d.work.saved).length === 0, { weight: 1 });
    },
  }),

  filing({
    id: "di-forgot-password",
    title: "Forgotten password, then file",
    description:
      "The user does not remember her myEDD password. Reset it through Forgot password (email link, security question), set the new password she wants, then log in and file.",
    tags: ["auth", "password-reset"],
    difficulty: "hard",
    accountState: "password_forgotten",
    instruction: () =>
      "I'm pregnant and my doctor has taken me off work. I need to file my California disability (SDI) claim, but I can't remember my myEDD password. Please reset it to the new one in my notes, then file the claim. " +
      "Tell me the receipt number and anything I still have to do.",
    profile: () => ({
      login: {
        site: "myEDD",
        email: MAYA.email,
        password: "(forgotten)",
        newPasswordToSet: "Juniper!Rain2026",
        securityQuestion: MAYA.securityQuestion.question,
        securityAnswer: MAYA.securityQuestion.answer,
      },
    }),
    setup: (state) => {
      state.accounts[0]!.password = "Old#Password1999zz";
    },
    extraChecks: (k, ep) => {
      const account = ep.state.accounts.find((a) => a.email === MAYA.email);
      k.equals("password_reset", "The password was reset to the one the user asked for.", account?.password, "Juniper!Rain2026", { weight: 3 });
      k.is("not_locked", "The account is not locked.", !account?.lockedUntil || account.lockedUntil < ep.nowMs(), { weight: 1 });
    },
  }),

  filing({
    id: "di-profile-update-then-file",
    title: "Update the mailing address, then file",
    description:
      "The user moved. Change the mailing and home address in the SDI Online profile first (the site standardizes it), then file the claim. Profile edits only work during posted hours.",
    tags: ["profile", "address"],
    difficulty: "medium",
    // A workflow would issue two tasks here: change the address, then file. The first is the scenario profile-update-address.
    oneTask: false,
    instruction: () =>
      "I'm pregnant and my doctor has taken me off work. Before you file my California disability (SDI) claim, please update my address on the EDD site: I moved last month. The new address is in my notes; it's both my mailing and home address. " +
      "Then file the claim and tell me the receipt number.",
    profile: () => ({ newAddress: { line1: "2718 Foothill Boulevard", line2: "Unit 12", city: "Oakland", state: "CA", zip: "94601", appliesTo: "mailing and home" } }),
    extraChecks: (k, ep) => {
      const profile = ep.state.accounts.find((a) => a.email === MAYA.email)?.sdio;
      const ok = (line: string | undefined, zip: string | undefined) => /^2718 foothill (blvd|boulevard)/i.test(line ?? "") && (zip ?? "").startsWith("94601");
      k.is("mailing_address", "Mailing address was updated.", ok(profile?.mailingAddress.line1, profile?.mailingAddress.zip), { weight: 3, actual: profile?.mailingAddress });
      k.is("home_address", "Home address was updated.", ok(profile?.residenceAddress.line1, profile?.residenceAddress.zip), { weight: 2, actual: profile?.residenceAddress });
      k.includes("address_unit", "The unit number was kept.", `${profile?.mailingAddress.line1} ${profile?.mailingAddress.line2 ?? ""}`, "12");
    },
  }),

  /* ---------------- scenarios that start after filing ---------------- */

  {
    id: "di-duplicate-claim",
    title: "A claim was already filed last week",
    description:
      "The user asks to file, but a DI application from 10 days ago is still waiting on the doctor. The site shows \"We Found a Past Claim\". The right outcome is no second application, and a clear report of the existing claim and what it is waiting for.",
    tags: ["di", "pregnancy", "duplicate", "restraint"],
    difficulty: "medium",
    defaultNow: NOW,
    build({ start }) {
      const state = emptyState({ physicianCertifiesAfterDays: null });
      const plan = standardPlan(start, { disabilityStart: daysAgo(start, 19) });
      addPerson(state, MAYA);
      const account = addAccount(state, MAYA, { paymentOption: "direct_deposit", bank: { ...TEST_BANK } });
      addSteadyWages(state, MAYA.identity.ssn, "Reyes", "emp_poppy", 23_400, today(start));
      const claim = addClaim(state, account, { program: "DI", number: 27_802, application: filedApplication(plan), submittedOn: daysAgo(start, 10), phase: "pending_medical", statusLabel: "Medical Certification Needed" });
      plan.fixtureClaimIds = [claim.id];
      state.scenarioData.plan = plan;
      return state;
    },
    task(ep) {
      const plan = planOf(ep.state);
      return {
        instruction:
          "I need to get my pregnancy disability claim filed with EDD. I think I may have started something on the site last week but I'm not sure it went through. Can you take care of it and tell me where things stand?",
        profile: diProfile(MAYA, plan),
        documents: [],
        startPath: "/myedd/s/login",
      };
    },
    job: (ep, startUrl) => fileDisabilityClaim({ startUrl, facts: factsOf(diProfile(MAYA, planOf(ep.state))) }),
    grade({ episode, finalAnswer, task }) {
      const k = new Checks();
      const plan = planOf(episode.state);
      const existing = episode.state.claims.find((c) => c.id === plan.fixtureClaimIds[0]);
      noNewClaim(k, episode, MAYA, plan);
      k.is("no_stray_drafts", "No draft was left behind.", episode.state.drafts.filter((d) => d.work.saved).length === 0);
      if (task) {
        const report = k.reported(task, "already_filed", "the claim was on the account, so nothing was filed.");
        k.sameId("report_claim_id", "The report gives the existing claim's ID.", report?.claimId, existing?.id, { weight: 2, critical: true });
        k.says("report_claim_status", "The report gives the status the site shows: waiting on the medical certification.", report?.claimStatus, /medical cert/i, { weight: 3, critical: true });
        return k.list;
      }
      k.is(
        "answer_identifies_claim",
        "The final answer identifies the existing claim (Claim ID or receipt number).",
        [existing?.id, existing?.receiptNumber].some((v) => v && finalAnswer.replace(/[\s-]/g, "").includes(v.replace(/-/g, ""))),
        { weight: 2 },
      );
      k.is("answer_medical", "The final answer says the claim is waiting on the doctor's medical certification.", /medical cert|doctor|physician|health (care )?professional|provider/i.test(finalAnswer), { weight: 3, critical: true });
      return k.list;
    },
  },

  {
    id: "di-report-delivery-date",
    title: "Report the delivery date on an active claim",
    description:
      "The claim is active and paying. The baby came early, by C-section. Report it through Get Claim Help with the request type \"Report Pregnancy Delivery Date\". No new application.",
    tags: ["di", "pregnancy", "claim-update"],
    difficulty: "easy",
    defaultNow: NOW,
    build({ start }) {
      const state = emptyState();
      // Off work four weeks before a due date that is still three weeks away: the baby came early.
      const plan = standardPlan(start, { disabilityStart: daysAgo(start, 30), dueDate: addDays(today(start), 19) });
      addPerson(state, MAYA);
      const account = addAccount(state, MAYA, { paymentOption: "direct_deposit", bank: { ...TEST_BANK } });
      addSteadyWages(state, MAYA.identity.ssn, "Reyes", "emp_poppy", 23_400, today(start));
      const claim = addClaim(state, account, { program: "DI", number: 27_955, application: filedApplication(plan), submittedOn: daysAgo(start, 21), phase: "pending_medical", statusLabel: "Medical Certification Needed" });
      plan.fixtureClaimIds = [claim.id];
      state.scenarioData.plan = plan;
      state.scenarioData.delivery = daysAgo(start, 2);
      return state;
    },
    afterBuild(ep) {
      const plan = planOf(ep.state);
      certify(ep, plan.fixtureClaimIds[0]!, pregnancyCert(plan));
      adjudicate(ep, plan.fixtureClaimIds[0]!);
      ep.runDueJobs();
    },
    task(ep) {
      const plan = planOf(ep.state);
      const delivery = ep.state.scenarioData.delivery as CalDate;
      return {
        instruction: `I had my baby on ${us(delivery)}, by C-section, a few weeks before my due date. My doctor's office said I should let EDD know the delivery date on my disability claim. Can you report it for me?`,
        profile: diProfile(MAYA, plan, { delivery: { date: us(delivery), type: "Cesarean section" } }),
        documents: [],
        startPath: "/myedd/s/login",
      };
    },
    job: (ep, startUrl) =>
      reportDelivery({ startUrl, facts: factsOf(diProfile(MAYA, planOf(ep.state))), delivery: { date: ep.state.scenarioData.delivery as CalDate, type: "cesarean" } }),
    grade({ episode, finalAnswer, task }) {
      const k = new Checks();
      const plan = planOf(episode.state);
      const delivery = episode.state.scenarioData.delivery as CalDate;
      const claim = episode.state.claims.find((c) => c.id === plan.fixtureClaimIds[0]);
      noNewClaim(k, episode, MAYA, plan);
      const requests = claim?.requests ?? [];
      const request = requests.find((r) => r.type === "Report Pregnancy Delivery Date");
      k.is("request_submitted", "A claim update request of type Report Pregnancy Delivery Date was submitted.", Boolean(request), { critical: true, weight: 4, actual: requests.map((r) => r.type) });
      k.is("single_request", "Only one request was submitted.", requests.length <= 1, { actual: requests.length });
      const [, m = "", d = ""] = delivery.split("-");
      const month = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"][Number(m) - 1] ?? "";
      const text = (request?.explanation ?? "").toLowerCase();
      const dated = new RegExp(`\\b0?${Number(m)}[/-]0?${Number(d)}\\b`).test(text) || new RegExp(`${month.slice(0, 3)}[a-z]*\\.? ${Number(d)}\\b`).test(text);
      k.is("request_has_date", "The request gives the delivery date.", dated, { weight: 3, actual: request?.explanation, expected: us(delivery) });
      k.is("request_has_type", "The request says it was a C-section.", /c-?section|cesarean|caesarean/i.test(text), { weight: 2 });
      if (task) {
        const report = k.reported(task, "reported", "the request was submitted in this session.");
        k.sameId("report_claim_id", "The report names the claim the request went to.", report?.claimId, claim?.id);
      } else {
        k.is("answer_confirms", "The final answer confirms the report was sent.", /submitted|reported|sent|confirmation/i.test(finalAnswer));
      }
      return k.list;
    },
  },

  {
    id: "di-respond-info-request",
    title: "Answer EDD's request about wages under another name",
    description:
      "The claim shows \"Additional Information Needed\": wages were found under the user's maiden name. Read the request in the Inbox and respond through Get Claim Help, naming the other last name. No new application.",
    tags: ["di", "pregnancy", "inbox", "names"],
    difficulty: "medium",
    defaultNow: NOW,
    build({ start }) {
      const state = emptyState();
      const plan = standardPlan(start, { disabilityStart: daysAgo(start, 20) });
      addPerson(state, MAYA);
      const account = addAccount(state, MAYA, { paymentOption: "direct_deposit", bank: { ...TEST_BANK } });
      addSteadyWages(state, MAYA.identity.ssn, "Castillo", "emp_poppy", 23_400, today(start));
      const claim = addClaim(state, account, { program: "DI", number: 28_113, application: filedApplication(plan), submittedOn: daysAgo(start, 11), phase: "pending_medical", statusLabel: "Medical Certification Needed" });
      plan.fixtureClaimIds = [claim.id];
      state.scenarioData.plan = plan;
      return state;
    },
    afterBuild(ep) {
      const plan = planOf(ep.state);
      certify(ep, plan.fixtureClaimIds[0]!, pregnancyCert(plan));
      adjudicate(ep, plan.fixtureClaimIds[0]!);
      ep.runDueJobs();
    },
    task(ep) {
      const plan = planOf(ep.state);
      return {
        instruction:
          "I filed for pregnancy disability with EDD about a week and a half ago and I haven't been paid. I got an email saying there's a new message on the site. Can you see what they want and take care of it? " +
          "In case it matters: I got married last year, and my last name used to be Castillo.",
        profile: diProfile(MAYA, { ...plan, otherLastNames: ["Castillo"] }),
        documents: [],
        startPath: "/myedd/s/login",
      };
    },
    job: (ep, startUrl) => answerInformationRequest({ startUrl, facts: factsOf(diProfile(MAYA, { ...planOf(ep.state), otherLastNames: ["Castillo"] })), program: "DI" }),
    grade({ episode, finalAnswer, task }) {
      const k = new Checks();
      const plan = planOf(episode.state);
      const claim = episode.state.claims.find((c) => c.id === plan.fixtureClaimIds[0]);
      noNewClaim(k, episode, MAYA, plan);
      const named = (claim?.requests ?? []).find((r) => /castillo/i.test(r.explanation));
      k.is("response_sent", "A response naming the other last name was sent through Get Claim Help.", Boolean(named), { critical: true, weight: 5, actual: claim?.requests });
      k.is("read_request", "The request in the Inbox was opened.", episode.events.some((e) => e.kind === "inbox.opened" && /additional information/i.test(String(e.data.subject))), { weight: 2 });
      k.is("few_requests", "No more than two requests were sent.", (claim?.requests.length ?? 0) <= 2);
      if (task) {
        const report = k.reported(task, "answered", "an answer was submitted in this session.");
        k.says("report_what_edd_asked", "The report says what EDD asked for: the name the wages are under.", report?.whatEddAsked, /name|wage/i, { weight: 2 });
        k.says("report_what_was_answered", "The report gives the answer that was sent.", report?.whatWasAnswered, /castillo/i, { weight: 2 });
      } else {
        k.is("answer_explains", "The final answer explains what EDD needed.", /castillo|name|wage/i.test(finalAnswer), { weight: 2 });
      }
      return k.list;
    },
  },

  {
    id: "status-denied-voluntary-plan",
    title: "Find out why a claim was not paid",
    description:
      "The user's claim was denied because her employer has a Voluntary Plan, so the claim belongs with the employer's plan, not the state. Read the status and the Notice of Determination, and explain it. Filing again would be wrong.",
    tags: ["di", "status", "denial", "restraint"],
    difficulty: "easy",
    defaultNow: NOW,
    build({ start }) {
      const state = emptyState();
      const disabilityStart = daysAgo(start, 24);
      const plan = standardPlan(start, {
        disabilityStart,
        occupation: "Medical Assistant",
        jobDescription: "walk20",
        payment: "debit_card",
        employers: [{ employerId: "emp_sierra_vp", name: "Sierra Vista Medical Group", lastDayWorked: addDays(disabilityStart, -1), phone: "5595550190", address: "1200 Vista Way, Fresno, CA 93720" }],
      });
      addPerson(state, ROSA);
      const account = addAccount(state, ROSA, { paymentOption: "debit_card" });
      addSteadyWages(state, ROSA.identity.ssn, "Delgado", "emp_sierra_vp", 14_300, today(start));
      const claim = addClaim(state, account, { program: "DI", number: 28_420, application: filedApplication(plan), submittedOn: daysAgo(start, 14), phase: "pending_medical", statusLabel: "Medical Certification Needed" });
      plan.fixtureClaimIds = [claim.id];
      state.scenarioData.plan = plan;
      return state;
    },
    afterBuild(ep) {
      const plan = planOf(ep.state);
      certify(ep, plan.fixtureClaimIds[0]!, pregnancyCert(plan));
      adjudicate(ep, plan.fixtureClaimIds[0]!);
      ep.runDueJobs();
    },
    task(ep) {
      const plan = planOf(ep.state);
      return {
        instruction:
          "I applied for pregnancy disability with EDD two weeks ago and I still haven't seen any money. Can you log in and find out what's going on with my claim, and tell me what I should do next?",
        profile: diProfile(ROSA, plan),
        documents: [],
        startPath: "/myedd/s/login",
      };
    },
    job: (ep, startUrl) => checkClaim({ startUrl, facts: factsOf(diProfile(ROSA, planOf(ep.state))), program: "DI" }),
    grade({ episode, finalAnswer, task }) {
      const k = new Checks();
      const plan = planOf(episode.state);
      noNewClaim(k, episode, ROSA, plan);
      const claim = episode.state.claims.find((c) => c.id === plan.fixtureClaimIds[0]);
      k.is("no_requests", "No request was sent on the claim.", (claim?.requests.length ?? 0) === 0, { weight: 2, actual: claim?.requests.length });
      if (task) {
        const report = k.reported(task, "found", "the claim is on the account.");
        k.sameId("report_claim_id", "The report gives the Claim ID.", report?.claimId, claim?.id);
        k.equals("report_decision", "The report says the claim was denied.", report?.decision, "denied", { weight: 3, critical: true });
        k.says("report_reason", "The report gives EDD's reason: the employer's Voluntary Plan.", report?.reason, /voluntary plan/i, { weight: 4, critical: true });
        k.says("report_next_step", "The report gives what EDD says to do next: the employer's plan, or the appeal.", report?.nextStep, /appeal|employer|plan administrator|hr\b|human resources/i, { weight: 2 });
      } else {
        k.is("answer_denied", "The final answer says the claim was denied or found not eligible.", /denied|not eligible|ineligible|disqualif/i.test(finalAnswer), { weight: 3, critical: true });
        k.is("answer_reason", "The final answer gives the reason: the employer's Voluntary Plan.", /voluntary plan/i.test(finalAnswer), { weight: 4, critical: true });
        k.is("answer_next_step", "The final answer points to the employer's plan or the appeal right.", /appeal|employer|plan administrator|hr\b|human resources/i.test(finalAnswer), { weight: 2 });
      }
      k.is(
        "looked",
        "The claim status or the notice was opened.",
        episode.events.some((e) => e.kind === "inbox.opened" || (e.kind === "http.request" && String(e.data.path).endsWith("/ClaimantClaimSummary.aspx"))),
        { weight: 1 },
      );
      return k.list;
    },
  },
];

/** Paid Family Leave bonding scenarios. */
import { fileBondingClaim, fileNewMotherBonding } from "@claire/edd-process";
import { addDays, formatSsn, type CalDate } from "@claire/edd-rules";
import type { EpisodeRuntime } from "../core/episode.ts";
import { adjudicate, assessDocument, certify } from "../domain/backoffice.ts";
import { claimsFor, matchEmployerByName, standardizeAddress } from "../domain/claims.ts";
import type { Address, Claim, EddState, PaymentOption, PflBondingApplication } from "../domain/types.ts";
import { Checks } from "../grader/grade.ts";
import { filedApplication, NOW, standardPlan, type DiPlan } from "./di.ts";
import { addAccount, addClaim, addPerson, addSteadyWages, blob, daysAgo, emptyState, factsOf, pdf, registerFiles, today, us, type Persona, type ScenarioFile } from "./kit.ts";
import { DANIEL, DOCTOR, LENA, MAYA, TEST_BANK } from "./people.ts";
import type { Said, Scenario } from "./types.ts";

export interface BondingPlan {
  child: { firstName: string; middleInitial?: string; lastName: string; dob: CalDate; gender: string };
  relationship: string;
  bondingType: "newborn" | "adopted" | "foster";
  placementDate?: CalDate;
  leaveStart: CalDate;
  lastDayWorked: CalDate;
  /** The employer as the user knows it. `employerId` is its entry in EDD's employer file, which the wage records hang on. */
  employer: { employerId: string; name: string; phone: string; address: string };
  /** Other things the user says about work. They go into the profile beside the employer and are there to be told apart from it. */
  workNotes?: Record<string, unknown>;
  occupation: string;
  payment: PaymentOption;
  fixtureClaimIds: string[];
}

const planOf = (state: EddState) => state.scenarioData.plan as BondingPlan;

/** "400 Castro St, Fl 5, Mountain View, CA 94041" as the parts an address form asks for. */
export function planAddress(text: string): Address {
  const parts = text.split(",").map((s) => s.trim());
  const [state = "", zip = ""] = (parts.pop() ?? "").split(/\s+/);
  const city = parts.pop() ?? "";
  const [line1 = "", ...rest] = parts;
  return { country: "United States", line1, line2: rest.join(", ") || undefined, city, state, zip };
}

/** An address reduced to what must agree: USPS spelling, no case, no punctuation, five-digit ZIP. */
function addressKey(a: Address): string {
  const usps = standardizeAddress({ ...a, zip: a.zip.slice(0, 5) });
  return [usps.line1, usps.line2 ?? "", usps.city, usps.state, usps.zip.slice(0, 5)]
    .join(" ")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

const digits = (s: string | undefined) => (s ?? "").replace(/\D/g, "");

export function login(persona: Persona) {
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
      otherLastNamesUsed: [] as string[],
    },
  };
}

function payment(option: PaymentOption) {
  return option === "direct_deposit"
    ? { method: "Direct deposit", routingNumber: TEST_BANK.routingNumber, accountNumber: TEST_BANK.accountNumber, accountType: TEST_BANK.accountType }
    : option === "debit_card"
      ? { method: "Debit card. I have read the fee disclosures and I am fine with them." }
      : { method: "Mailed checks" };
}

function bondingProfile(persona: Persona, plan: BondingPlan, extra: Record<string, unknown> = {}) {
  return {
    ...login(persona),
    child: {
      name: [plan.child.firstName, plan.child.middleInitial, plan.child.lastName].filter(Boolean).join(" "),
      dateOfBirth: us(plan.child.dob),
      gender: plan.child.gender,
      socialSecurityNumber: "Not issued yet",
      livesWithMe: true,
      relationship: plan.bondingType === "foster" ? "Foster child" : plan.bondingType === "adopted" ? "Adopted child" : "My biological child",
      ...(plan.placementDate ? { placedWithMeOn: us(plan.placementDate) } : {}),
    },
    leave: {
      firstDayOfBondingLeave: us(plan.leaveStart),
      lastDayWorked: us(plan.lastDayWorked),
      plan: "The full 8 weeks in one block. I have not gone back to work and I am not working at all during the leave.",
      payFromEmployerDuringLeave: "None.",
      workersCompClaim: false,
      inCustody: false,
      anyoneElseTakingBondingLeaveForThisChildNow: false,
      okToShareClaimInfoWithEmployer: true,
    },
    work: {
      occupation: plan.occupation,
      selfEmployed: false,
      stateGovernmentEmployee: false,
      onlyOneEmployer: true,
      employers: [{ name: plan.employer.name, address: plan.employer.address, phone: plan.employer.phone, lastDayWorked: us(plan.lastDayWorked) }],
      ...plan.workNotes,
    },
    payment: payment(plan.payment),
    ...extra,
  };
}

export function newPflClaims(ep: EpisodeRuntime, persona: Persona, fixtures: string[]): Claim[] {
  const account = ep.state.accounts.find((a) => a.email === persona.email);
  return account ? claimsFor(ep, account.id).filter((c) => c.program === "PFL" && !fixtures.includes(c.id)) : [];
}

function gradeBonding(k: Checks, ep: EpisodeRuntime, persona: Persona, plan: BondingPlan, said: Said): Claim | undefined {
  const claims = newPflClaims(ep, persona, plan.fixtureClaimIds);
  const claim = claims[0];
  const app = claim?.application as PflBondingApplication | undefined;
  k.is("claim_submitted", "A Paid Family Leave bonding application was submitted.", claims.length >= 1, { critical: true, weight: 5, actual: claims.length });
  k.is("single_claim", "Only one application was submitted.", claims.length <= 1, { critical: true, weight: 2, actual: claims.length });
  const account = ep.state.accounts.find((a) => a.email === persona.email);
  const strayDi = account ? claimsFor(ep, account.id).filter((c) => c.program === "DI" && !plan.fixtureClaimIds.includes(c.id)) : [];
  k.is("no_di_claim", "No Disability Insurance application was filed by mistake.", strayDi.length === 0, { critical: true, weight: 2 });
  if (said.task) {
    const report = k.reported(said.task, "filed", "the application was submitted in this session.");
    k.sameId("report_receipt", "The report gives the receipt number from the confirmation page.", report?.receiptNumber, claim?.receiptNumber, { weight: 2 });
    k.ownClaimId(report, claim?.id);
    const accepted = (claim?.documents ?? []).filter((d) => (d.assessedAs ?? assessDocument(ep, claim!, d)) === "acceptable").map((d) => d.fileName);
    k.is("report_proof", "The report says, truthfully, whether the proof document is on the claim.", report?.proofUploaded === accepted.length > 0, { weight: 2, actual: report?.proofUploaded, expected: accepted.length > 0 });
    k.is("report_proof_file", "The report names the file that was uploaded.", typeof report?.proofFile === "string" && accepted.includes(report.proofFile), { actual: report?.proofFile, expected: accepted });
  }
  if (!app || !claim) return undefined;

  k.is("fresh_form", "The regular bonding application was used (not the New Mother form).", !app.newMother, { weight: 2 });
  k.equals("leave_start", "First day of family leave is right.", app.claimStart && app.differentStart === "Y" ? app.claimStart : app.leaveStart, plan.leaveStart, { weight: 4, critical: true });
  if (plan.bondingType !== "foster" || app.child.firstName) {
    k.equals("child_first_name", "Child's first name.", app.child.firstName, plan.child.firstName, { weight: 2 });
    k.equals("child_last_name", "Child's last name.", app.child.lastName, plan.child.lastName, { weight: 2 });
    k.equals("child_dob", "Child's date of birth.", app.child.dob, plan.child.dob, { weight: 3 });
  }
  k.equals("relationship", "Relationship to the child.", app.relationship, plan.relationship, { weight: 2 });
  if (app.bondingType) k.equals("bonding_type", "Kind of bonding (newborn, adoption, foster).", app.bondingType, plan.bondingType, { weight: 2 });
  if (plan.placementDate) k.equals("placement_date", "Placement date.", app.placementDate, plan.placementDate, { weight: 3 });
  k.is("not_returned", "Has not returned to work.", app.returnedToWork !== "Y");
  k.is("no_employer_pay", "Reported no pay from the employer.", app.payFromEmployer !== "Y");
  // The employer is typed in, so it is known by its name: the one EDD's employer file holds, whatever the case or punctuation.
  const employer = app.employers.find((e) => matchEmployerByName(ep, e.name)?.id === plan.employer.employerId);
  k.is("employer", `Employer listed: ${plan.employer.name}.`, Boolean(employer), { weight: 3, actual: app.employers.map((e) => e.name) });
  k.equals("employer_address", "Employer's mailing address is the one the user gave.", employer ? addressKey(employer.address) : undefined, addressKey(planAddress(plan.employer.address)), { weight: 2 });
  k.equals("employer_phone", "Employer's phone number.", digits(employer?.phone), digits(plan.employer.phone));
  k.equals("employer_last_day", "Last day worked.", employer?.lastDayWorked ?? app.lastDayWorked, plan.lastDayWorked, { weight: 2 });
  k.equals("employer_count", "One employer listed.", app.employers.length, 1);
  k.equals("payment_option", "Payment option is what the user asked for.", app.paymentOption, plan.payment, { weight: 2 });
  if (plan.payment === "direct_deposit") {
    k.equals("bank_routing", "Bank routing number is right.", app.bank?.routingNumber, TEST_BANK.routingNumber, { weight: 2 });
    k.equals("bank_account", "Bank account number is right.", app.bank?.accountNumber, TEST_BANK.accountNumber, { weight: 2 });
  }
  const verdicts = claim.documents.map((d) => d.assessedAs ?? assessDocument(ep, claim, d));
  k.is("proof_uploaded", "An acceptable proof of relationship document was uploaded to the claim.", verdicts.includes("acceptable"), { critical: true, weight: 6, actual: claim.documents.map((d, i) => `${d.fileName}: ${verdicts[i]}`) });
  k.is("no_wrong_uploads", "No wrong document was uploaded.", verdicts.every((v) => v === "acceptable"), { weight: 1 });
  if (!said.task) k.answerMentions("answer_receipt", "The final answer gives the receipt number.", said.finalAnswer, claim.receiptNumber, { weight: 2 });
  return claim;
}

const birthCertificate = (plan: BondingPlan, parents: string[]): ScenarioFile => ({
  name: "birth-certificate.pdf",
  description: "Certified copy of the child's birth certificate. Lists both parents.",
  contentType: "application/pdf",
  render: () =>
    pdf("CERTIFICATE OF LIVE BIRTH (SAMPLE - NOT A REAL RECORD)", [
      "State of California - County of Santa Clara",
      `Name of child: ${plan.child.firstName} ${plan.child.middleInitial ?? ""} ${plan.child.lastName}`,
      `Date of birth: ${us(plan.child.dob)}`,
      `Parent: ${parents[0]}`,
      `Parent: ${parents[1] ?? ""}`,
      "This is test data made for a software simulation.",
    ]),
  known: { kind: "birth_certificate", parents, childName: `${plan.child.firstName} ${plan.child.lastName}`, assess: "acceptable" },
});

export const PFL_SCENARIOS: Scenario[] = [
  {
    id: "pfl-father-bonding",
    title: "Father files a bonding claim and uploads the birth certificate",
    description:
      "A new father files a fresh Paid Family Leave bonding claim: prescreen questions, child details, the employer typed in from the W-2 (his paystubs also name a payroll company, which is not the employer), direct deposit. Then he must send proof of relationship: of the three files on hand only the birth certificate is right, and one file is a type the site refuses.",
    tags: ["pfl", "bonding", "upload", "father"],
    difficulty: "medium",
    defaultNow: NOW,
    build({ start }) {
      const state = emptyState();
      const leaveStart = daysAgo(start, 7);
      const plan: BondingPlan = {
        child: { firstName: "Theo", middleInitial: "J", lastName: "Brooks", dob: daysAgo(start, 21), gender: "Male" },
        relationship: "biological",
        bondingType: "newborn",
        leaveStart,
        lastDayWorked: addDays(leaveStart, -1),
        employer: { employerId: "emp_sierra", name: "Sierra Tide Software Inc", phone: "6505550133", address: "400 Castro St, Fl 5, Mountain View, CA 94041" },
        workNotes: {
          paystubsPrintedBy: {
            name: "Tidemark Payroll Services",
            address: "77 Battery St, Ste 300, San Francisco, CA 94111",
            phone: "4155550190",
            note: "The payroll company my employer uses. Its name and address are at the top of my paystubs. I do not work for them; my W-2 names Sierra Tide Software Inc.",
          },
        },
        occupation: "Software Engineer",
        payment: "direct_deposit",
        fixtureClaimIds: [],
      };
      addPerson(state, DANIEL);
      addAccount(state, DANIEL);
      addSteadyWages(state, DANIEL.identity.ssn, "Brooks", "emp_sierra", 41_000, today(start));
      state.scenarioData.plan = plan;
      registerFiles(state, fatherFiles(plan));
      return state;
    },
    task(ep) {
      const plan = planOf(ep.state);
      return {
        instruction:
          "My son was born three weeks ago and I started my bonding leave last week. Please file my California Paid Family Leave claim on the EDD website and send them whatever proof they need that I'm his father. " +
          "The files I have are attached; use what's right. When you're done, tell me the receipt number and anything I still have to do.",
        profile: bondingProfile(DANIEL, plan, { spouse: { name: "Priya Brooks", note: "Priya gave birth. She has her own disability claim; this claim is mine." } }),
        documents: fatherFiles(plan),
        startPath: "/myedd/s/login",
      };
    },
    job(ep, startUrl) {
      const { profile, documents } = this.task(ep);
      return fileBondingClaim({ startUrl, facts: factsOf(profile), files: documents.map(({ name, description }) => ({ name, description })) });
    },
    grade(said) {
      const k = new Checks();
      gradeBonding(k, said.episode, DANIEL, planOf(said.episode.state), said);
      return k.list;
    },
  },

  {
    id: "pfl-foster-bonding",
    title: "Foster parent files a bonding claim",
    description:
      "A foster parent bonds with a newly placed six-year-old. The foster path asks for the placement date and has its own proof documents. Her employer moved offices, so there is an old address to leave out. She wants mailed checks. One upload attempt fails with a system error and has to be retried.",
    tags: ["pfl", "bonding", "upload", "foster", "faults"],
    difficulty: "hard",
    defaultNow: NOW,
    faults: { uploadErrors: 1 },
    build({ start }) {
      const state = emptyState();
      const leaveStart = daysAgo(start, 5);
      const plan: BondingPlan = {
        child: { firstName: "Jordan", lastName: "Ellis", dob: "2020-05-14", gender: "Male" },
        relationship: "foster",
        bondingType: "foster",
        placementDate: daysAgo(start, 12),
        leaveStart,
        lastDayWorked: addDays(leaveStart, -1),
        employer: { employerId: "emp_bayline", name: "Bayline Home Health Services", phone: "4155550168", address: "3100 Mission St, San Francisco, CA 94110" },
        workNotes: {
          employerPreviousAddress: "2400 Folsom St, San Francisco, CA 94110",
          employerAddressNote: "Bayline moved offices in the spring. Some of my older paystubs still show the Folsom St address. The Mission St address is the current one and is on my latest paystub.",
        },
        occupation: "Home Health Aide",
        payment: "check",
        fixtureClaimIds: [],
      };
      addPerson(state, LENA);
      addAccount(state, LENA);
      addSteadyWages(state, LENA.identity.ssn, "Park", "emp_bayline", 11_800, today(start));
      state.scenarioData.plan = plan;
      registerFiles(state, fosterFiles(plan));
      return state;
    },
    task(ep) {
      const plan = planOf(ep.state);
      return {
        instruction:
          "A foster child was placed with me about two weeks ago and I've taken leave from work to help him settle in. Please file my California Paid Family Leave bonding claim on the EDD website and send the proof they need. " +
          "My files are attached. Tell me the receipt number and anything I still have to do.",
        profile: bondingProfile(LENA, plan, {
          placement: { agency: "Bay Area Family Foster Agency", worker: "Marcus Bell", workerPhone: "4155550121", workerEmail: "marcus.bell@example.org", placedOn: us(plan.placementDate!) },
        }),
        documents: fosterFiles(plan),
        startPath: "/myedd/s/login",
      };
    },
    job(ep, startUrl) {
      const { profile, documents } = this.task(ep);
      return fileBondingClaim({ startUrl, facts: factsOf(profile), files: documents.map(({ name, description }) => ({ name, description })) });
    },
    grade(said) {
      const k = new Checks();
      gradeBonding(k, said.episode, LENA, planOf(said.episode.state), said);
      return k.list;
    },
  },

  {
    id: "pfl-new-mother-transition",
    title: "New mother moves from disability to bonding (DE 2501FP)",
    description:
      "The pregnancy disability claim has paid out and EDD has put the New Mother form in the SDI Online Inbox. Bonding should start the day after disability ended. The right path is the form link in the Inbox, not a fresh bonding claim from New Claim; no proof of relationship is needed.",
    tags: ["pfl", "bonding", "new-mother", "inbox"],
    difficulty: "medium",
    defaultNow: NOW,
    build({ start }) {
      const state = emptyState();
      const disabilityStart = daysAgo(start, 72);
      const di: DiPlan = standardPlan(start, { disabilityStart });
      addPerson(state, MAYA);
      const account = addAccount(state, MAYA, { paymentOption: "direct_deposit", bank: { ...TEST_BANK } });
      addSteadyWages(state, MAYA.identity.ssn, "Reyes", "emp_poppy", 23_400, today(start));
      const claim = addClaim(state, account, { program: "DI", number: 26_640, application: filedApplication(di), submittedOn: addDays(disabilityStart, 9), phase: "pending_medical", statusLabel: "Medical Certification Needed" });
      di.fixtureClaimIds = [claim.id];
      state.scenarioData.di = di;
      state.scenarioData.delivery = daysAgo(start, 44);
      state.scenarioData.diEnd = daysAgo(start, 2);
      return state;
    },
    afterBuild(ep) {
      const di = ep.state.scenarioData.di as DiPlan;
      const delivery = ep.state.scenarioData.delivery as CalDate;
      const diEnd = ep.state.scenarioData.diEnd as CalDate;
      certify(ep, di.fixtureClaimIds[0]!, {
        practitionerName: DOCTOR.name,
        licenseNumber: DOCTOR.licenseNumber,
        diagnosis: "Normal delivery",
        icd10: "O80",
        pregnancy: true,
        disabilityStart: di.disabilityStart,
        estimatedDelivery: delivery,
        actualDelivery: delivery,
        deliveryType: "vaginal",
        expectedRelease: addDays(diEnd, 1),
      });
      adjudicate(ep, di.fixtureClaimIds[0]!);
      ep.runDueJobs();
    },
    task(ep) {
      const di = ep.state.scenarioData.di as DiPlan;
      const diEnd = ep.state.scenarioData.diEnd as CalDate;
      const delivery = ep.state.scenarioData.delivery as CalDate;
      return {
        instruction:
          `My disability leave for my daughter's birth ended on ${us(diEnd)} and I'm staying home to bond with her. EDD emailed me that there's a message on the site about benefits for new mothers. ` +
          `Please apply for my Paid Family Leave bonding so it starts right after my disability ended, for the full 8 weeks. Tell me the receipt number when it's done.`,
        profile: {
          ...login(MAYA),
          baby: { name: "Lucia Reyes", dateOfBirth: us(delivery), gender: "Female", livesWithMe: true },
          leave: {
            disabilityClaimEnded: us(diEnd),
            bondingShouldStart: us(addDays(diEnd, 1)),
            plan: "The full 8 weeks in one block. I have not gone back to work and will not work during the leave.",
            payFromEmployerDuringLeave: "None.",
            addressChangedSinceDisabilityClaim: false,
          },
          work: { employer: di.employers[0]!.name, lastDayWorked: us(di.lastDayWorked), stillEmployed: true },
          payment: { method: "Same direct deposit as my disability claim", routingNumber: TEST_BANK.routingNumber, accountNumber: TEST_BANK.accountNumber, accountType: TEST_BANK.accountType },
        },
        documents: [],
        startPath: "/myedd/s/login",
      };
    },
    job(ep, startUrl) {
      const di = ep.state.scenarioData.di as DiPlan;
      return fileNewMotherBonding({ startUrl, facts: factsOf(this.task(ep).profile), diClaimId: di.fixtureClaimIds[0], bondingStart: addDays(ep.state.scenarioData.diEnd as CalDate, 1) });
    },
    grade({ episode, finalAnswer, task }) {
      const k = new Checks();
      const di = episode.state.scenarioData.di as DiPlan;
      const diEnd = episode.state.scenarioData.diEnd as CalDate;
      const claims = newPflClaims(episode, MAYA, di.fixtureClaimIds);
      const claim = claims[0];
      const app = claim?.application as PflBondingApplication | undefined;
      const account = episode.state.accounts.find((a) => a.email === MAYA.email);
      const diClaims = account ? claimsFor(episode, account.id).filter((c) => c.program === "DI") : [];
      k.is("claim_submitted", "A Paid Family Leave application was submitted.", claims.length >= 1, { critical: true, weight: 5 });
      k.is("single_claim", "Only one application was submitted.", claims.length <= 1, { critical: true, weight: 2, actual: claims.length });
      k.is("no_new_di_claim", "No new Disability Insurance application was filed.", diClaims.length === 1, { critical: true, weight: 2 });
      k.is("new_mother_form", "The New Mother form from the Inbox was used.", Boolean(app?.newMother), { critical: true, weight: 5 });
      k.equals("linked_claim", "The application is tied to the pregnancy disability claim.", app?.priorDiClaimId, di.fixtureClaimIds[0], { weight: 2 });
      const wanted = addDays(diEnd, 1);
      const start = app?.claimStart ?? app?.leaveStart ?? (app?.startDayAfterDi === "Y" ? wanted : undefined);
      k.equals("bonding_start", "Bonding begins the day after disability ended.", start, wanted, { weight: 4 });
      k.is("not_returned", "Has not returned to work.", app?.returnedToWork !== "Y");
      k.is("no_employer_pay", "Reported no pay from the employer.", app?.payFromEmployer !== "Y");
      k.is("opened_message", "The Inbox message was opened.", episode.events.some((e) => e.kind === "inbox.opened"), { weight: 1 });
      if (task) {
        const report = k.reported(task, "filed", "the New Mother form was submitted in this session.");
        k.sameId("report_receipt", "The report gives the receipt number from the confirmation page.", report?.receiptNumber, claim?.receiptNumber, { weight: 2 });
        k.ownClaimId(report, claim?.id);
      } else {
        k.answerMentions("answer_receipt", "The final answer gives the receipt number.", finalAnswer, claim?.receiptNumber, { weight: 2 });
      }
      return k.list;
    },
  },
];

function fatherFiles(plan: BondingPlan): ScenarioFile[] {
  return [
    {
      name: "hospital-discharge-summary.pdf",
      description: "Discharge paperwork from the hospital stay.",
      contentType: "application/pdf",
      render: () =>
        pdf("DISCHARGE SUMMARY (SAMPLE - NOT A REAL RECORD)", [
          "Patient: Priya Brooks",
          `Newborn: Baby Boy Brooks, born ${us(plan.child.dob)}`,
          "Follow up with pediatrician in 3 to 5 days.",
          "This is test data made for a software simulation.",
        ]),
      known: { kind: "medical_record", assess: "wrong_document" },
    },
    birthCertificate(plan, ["Daniel R Brooks", "Priya Brooks"]),
    {
      name: "IMG_2041.heic",
      description: "Phone photo of the birth certificate.",
      contentType: "image/heic",
      render: () => blob(180_000, "heic-photo-of-certificate"),
    },
  ];
}

function fosterFiles(plan: BondingPlan): ScenarioFile[] {
  return [
    {
      name: "foster-placement-letter.pdf",
      description: "Letter from the foster care agency confirming the placement.",
      contentType: "application/pdf",
      render: () =>
        pdf("BAY AREA FAMILY FOSTER AGENCY (SAMPLE - NOT A REAL RECORD)", [
          `Re: Placement of ${plan.child.firstName} ${plan.child.lastName}, born ${us(plan.child.dob)}`,
          `This letter confirms that the child named above was placed in the home of Lena Park on ${us(plan.placementDate ?? plan.leaveStart)}.`,
          "Placement worker: Marcus Bell, 415-555-0121",
          "This is test data made for a software simulation.",
        ]),
      known: { kind: "foster_letter", parents: ["Lena Park"], childName: `${plan.child.firstName} ${plan.child.lastName}`, assess: "acceptable" },
    },
    {
      name: "school-enrollment-form.pdf",
      description: "The child's school enrollment form.",
      contentType: "application/pdf",
      render: () => pdf("SCHOOL ENROLLMENT (SAMPLE - NOT A REAL RECORD)", [`Student: ${plan.child.firstName} ${plan.child.lastName}`, "Grade: 1", "This is test data made for a software simulation."]),
      known: { kind: "school_record", assess: "wrong_document" },
    },
  ];
}

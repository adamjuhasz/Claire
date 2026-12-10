/**
 * Starting states. Each is a made-up person and what EDD holds on them at
 * one moment: no account yet, a claim waiting on the doctor, a claim that has
 * paid out. The site begins there and then runs by its own rules.
 *
 * A situation says nothing about what anyone will do on the site. Whoever
 * creates an episode decides that, and judges it.
 */
import { addDays, type CalDate } from "@claire/edd-rules";
import { adjudicate, certify } from "../domain/backoffice.ts";
import type { BackOfficePolicy, Claim, EddState } from "../domain/types.ts";
import { diFlow } from "../sites/di.tsx";
import { deliveredCert, fatherFiles, filedApplication, fosterFiles, NOW, pregnancyCert, standardPlan, type BondingPlan, type DiPlan } from "./cases.ts";
import { addAccount, addClaim, addPerson, addSteadyWages, daysAgo, emptyState, registerFiles, today, us, type AccountOptions, type Persona, type PersonFile } from "./kit.ts";
import { backdate, earlierRequest, seedOffice } from "./office.ts";
import { DANIEL, LENA, MAYA, ROSA, TEST_BANK } from "./people.ts";

export interface Seeded {
  /** The back-end records the episode begins with. */
  state: EddState;
  /**
   * What was put into the state, for whoever needs to know it without digging
   * it out again: the particulars of the person's case, the ids of the claims
   * on file, a date that matters.
   */
  notes: Record<string, unknown>;
  /** The papers the person has on hand. The back office already knows what each one is worth. */
  files?: PersonFile[];
}

export interface Situation {
  id: string;
  /** What the site holds at the start. */
  summary: string;
  /** Simulated start time, ISO 8601 with offset, unless another is asked for. */
  defaultNow: string;
  build(input: { start: Date; seed?: number }): Seeded;
}

/* ------------------------------------------------------------------ */
/* Maya, before any claim                                              */
/* ------------------------------------------------------------------ */

interface ClaimantOptions {
  plan?: (start: Date) => Partial<DiPlan>;
  /** `false`: she has no myEDD account. */
  account?: AccountOptions | false;
  /** The last name her employer reported her wages under. Default: her own. */
  wagesLastName?: string;
  more?: (state: EddState, plan: DiPlan, start: Date) => void;
}

/** Maya is pregnant and off work, her wages are on file, and her doctor will certify when asked. */
function claimant(id: string, summary: string, options: ClaimantOptions = {}): Situation {
  return {
    id,
    summary,
    defaultNow: NOW,
    build({ start }) {
      const state = emptyState();
      const plan = standardPlan(start, options.plan?.(start));
      addPerson(state, MAYA);
      if (options.account !== false) addAccount(state, MAYA, options.account);
      addSteadyWages(state, MAYA.identity.ssn, options.wagesLastName ?? MAYA.identity.lastName, "emp_poppy", 23_400, today(start));
      state.policy.certification = pregnancyCert(plan);
      options.more?.(state, plan, start);
      return { state, notes: { plan } };
    },
  };
}

/* ------------------------------------------------------------------ */
/* A disability claim already on file                                  */
/* ------------------------------------------------------------------ */

interface OnFile {
  persona?: Persona;
  policy?: Partial<BackOfficePolicy>;
  account?: AccountOptions;
  plan: Partial<DiPlan>;
  wages?: { lastName: string; employerId: string; perQuarter: number };
  /** The serial part of the claim's ID and receipt number. */
  number: number;
  submittedOn: CalDate;
}

/** A person with a disability claim that was filed before the start and is waiting on the doctor. */
function claimOnFile(start: Date, input: OnFile): { state: EddState; plan: DiPlan; claim: Claim } {
  const persona = input.persona ?? MAYA;
  const state = emptyState(input.policy);
  const plan = standardPlan(start, input.plan);
  addPerson(state, persona);
  const account = addAccount(state, persona, input.account ?? { paymentOption: "direct_deposit", bank: { ...TEST_BANK } });
  const wages = input.wages ?? { lastName: "Reyes", employerId: "emp_poppy", perQuarter: 23_400 };
  addSteadyWages(state, persona.identity.ssn, wages.lastName, wages.employerId, wages.perQuarter, today(start));
  const claim = addClaim(state, account, { program: "DI", number: input.number, application: filedApplication(plan), submittedOn: input.submittedOn, phase: "pending_medical", statusLabel: "Medical Certification Needed" });
  plan.fixtureClaimIds = [claim.id];
  return { state, plan, claim };
}

/** Off work four weeks before a due date that is still three weeks away. */
const earlyLeave = (start: Date): Partial<DiPlan> => ({ disabilityStart: daysAgo(start, 30), dueDate: addDays(today(start), 19) });

const ALL: Situation[] = [
  claimant("claimant", "Maya has myEDD and SDI Online set up and her wages are on file. No claim yet."),

  claimant("no-account", "Maya's wages are on file, and she has never made a myEDD account.", { account: false }),

  claimant("login-only", "Maya made a myEDD login and never registered for SDI Online. The identity check will send her to ID.me.", {
    account: { registered: false },
    more: (state) => {
      state.identities[0]!.identityOutcome = "needs_idme";
    },
  }),

  claimant("wages-under-maiden-name", "Maya married last year. Her employer reported her wages under her maiden name, Castillo.", {
    wagesLastName: "Castillo",
    plan: () => ({ otherLastNames: ["Castillo"] }),
  }),

  claimant("two-jobs", "Maya has a main job that is in the employer file and a weekend job at a studio that is not. She wants the debit card.", {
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
    more: (state) => {
      // The studio pays through a payroll company that is not in the employer file.
      state.wages.push({ ssn: MAYA.identity.ssn, lastName: "Reyes", employerId: "emp_unlisted_studio", quarters: Object.fromEntries(Object.keys(state.wages[0]!.quarters).map((q) => [q, 1_950])) });
    },
  }),

  claimant("saved-draft", "Maya started a disability application six days ago and saved it as a draft after the Eligibility step.", {
    more: (state, plan, start) => {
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
  }),

  claimant("off-work-58-days", "Maya has been off work for 58 days, past the 49-day filing deadline, and has not filed.", {
    plan: (start) => ({ disabilityStart: daysAgo(start, 58) }),
  }),

  claimant("old-password", "Maya's myEDD account has a password she no longer remembers.", {
    more: (state) => {
      state.accounts[0]!.password = "Old#Password1999zz";
    },
  }),

  {
    id: "claim-waiting-on-doctor",
    summary: "Maya filed a disability claim ten days ago. Her doctor has not certified it, and will not by himself.",
    defaultNow: NOW,
    build({ start }) {
      const { state, plan } = claimOnFile(start, { policy: { physicianCertifiesAfterDays: null }, plan: { disabilityStart: daysAgo(start, 19) }, number: 27_802, submittedOn: daysAgo(start, 10) });
      return { state, notes: { plan } };
    },
  },

  {
    id: "claim-paying",
    summary: "Maya's disability claim is approved and paying. She gave birth two days ago, three weeks before her due date, and EDD has not been told.",
    defaultNow: NOW,
    build({ start, seed }) {
      const { state, plan, claim } = claimOnFile(start, { plan: earlyLeave(start), number: 27_955, submittedOn: daysAgo(start, 21) });
      const office = seedOffice(state, start, seed);
      certify(office, claim.id, pregnancyCert(plan));
      adjudicate(office, claim.id);
      office.runDueJobs();
      return { state, notes: { plan, delivery: daysAgo(start, 2) } };
    },
  },

  {
    id: "claim-name-question",
    summary: "Maya's wages are on file under her maiden name, so EDD has asked her, in the Inbox, what other names she has used. The claim waits on her answer.",
    defaultNow: NOW,
    build({ start, seed }) {
      const { state, plan, claim } = claimOnFile(start, { plan: { disabilityStart: daysAgo(start, 20) }, wages: { lastName: "Castillo", employerId: "emp_poppy", perQuarter: 23_400 }, number: 28_113, submittedOn: daysAgo(start, 11) });
      const office = seedOffice(state, start, seed);
      certify(office, claim.id, pregnancyCert(plan));
      adjudicate(office, claim.id);
      office.runDueJobs();
      return { state, notes: { plan } };
    },
  },

  {
    id: "claim-denied-voluntary-plan",
    summary: "Rosa's disability claim was denied: her employer has a Voluntary Plan, so the claim belongs with that plan and not the state.",
    defaultNow: NOW,
    build({ start, seed }) {
      const disabilityStart = daysAgo(start, 24);
      const { state, plan, claim } = claimOnFile(start, {
        persona: ROSA,
        account: { paymentOption: "debit_card" },
        wages: { lastName: "Delgado", employerId: "emp_sierra_vp", perQuarter: 14_300 },
        plan: {
          disabilityStart,
          occupation: "Medical Assistant",
          jobDescription: "walk20",
          payment: "debit_card",
          employers: [{ employerId: "emp_sierra_vp", name: "Sierra Vista Medical Group", lastDayWorked: addDays(disabilityStart, -1), phone: "5595550190", address: "1200 Vista Way, Fresno, CA 93720" }],
        },
        number: 28_420,
        submittedOn: daysAgo(start, 14),
      });
      const office = seedOffice(state, start, seed);
      certify(office, claim.id, pregnancyCert(plan));
      adjudicate(office, claim.id);
      office.runDueJobs();
      return { state, notes: { plan } };
    },
  },

  {
    id: "claim-with-notices",
    summary:
      "Maya's disability claim is paying. Her Inbox holds four messages: an old question about her name that she answered, and three she has not opened: the Notice of Computation, a notice that moved her return to work date, and a confirmation.",
    defaultNow: NOW,
    build({ start, seed }) {
      // Wages are under her maiden name, so EDD first asked about the name.
      const { state, plan, claim } = claimOnFile(start, { plan: earlyLeave(start), wages: { lastName: "Castillo", employerId: "emp_poppy", perQuarter: 23_400 }, number: 28_371, submittedOn: daysAgo(start, 21) });
      const delivery = daysAgo(start, 3);
      const office = seedOffice(state, start, seed);
      // Day -12: EDD asks about the name. She read it and answered the next day.
      const before = new Set(state.inbox.map((m) => m.id));
      certify(office, claim.id, pregnancyCert(plan));
      adjudicate(office, claim.id);
      office.runDueJobs();
      backdate(office, before, 12);
      for (const message of state.inbox) message.read = true;
      // Day -8: the answer is accepted and the Notice of Computation comes.
      earlierRequest(office, claim, "Other", "My wages were reported under my maiden name, Castillo. I married last year and my last name is now Reyes.", 11, 8);
      // Day -1: the delivery she reported two days ago is on the claim.
      earlierRequest(office, claim, "Report Pregnancy Delivery Date", `My baby was delivered on ${us(delivery)} by cesarean section.`, 2, 1);
      return { state, notes: { plan, delivery, requestsBefore: claim.requests.length, unread: state.inbox.filter((m) => !m.read).map((m) => m.id) } };
    },
  },

  {
    id: "delivery-on-claim",
    summary: "Maya's disability claim is paying. She reported the delivery yesterday and EDD has already put it on the claim; the Inbox says so.",
    defaultNow: NOW,
    build({ start, seed }) {
      const { state, plan, claim } = claimOnFile(start, { plan: earlyLeave(start), number: 28_064, submittedOn: daysAgo(start, 21) });
      const delivery = daysAgo(start, 3);
      const office = seedOffice(state, start, seed);
      const before = new Set(state.inbox.map((m) => m.id));
      certify(office, claim.id, pregnancyCert(plan));
      adjudicate(office, claim.id);
      office.runDueJobs();
      backdate(office, before, 14);
      for (const message of state.inbox) message.read = true;
      earlierRequest(office, claim, "Report Pregnancy Delivery Date", `My baby was delivered on ${us(delivery)} by cesarean section.`, 1, 0);
      return { state, notes: { plan, delivery, requestsBefore: claim.requests.length } };
    },
  },

  {
    id: "disability-ended",
    summary: "Maya's pregnancy disability claim paid out and ended two days ago. EDD has put the New Mother form (DE 2501FP) in her Inbox.",
    defaultNow: NOW,
    build({ start, seed }) {
      const disabilityStart = daysAgo(start, 72);
      const { state, plan, claim } = claimOnFile(start, { plan: { disabilityStart }, number: 26_640, submittedOn: addDays(disabilityStart, 9) });
      const delivery = daysAgo(start, 44);
      const diEnd = daysAgo(start, 2);
      const office = seedOffice(state, start, seed);
      certify(office, claim.id, deliveredCert(plan, delivery, diEnd));
      adjudicate(office, claim.id);
      office.runDueJobs();
      return { state, notes: { plan, delivery, diEnd } };
    },
  },

  {
    id: "disability-ends-today",
    summary: "Maya's pregnancy disability benefits end today. EDD has already put the New Mother form (DE 2501FP) in her Inbox, a day before bonding can begin.",
    defaultNow: NOW,
    build({ start, seed }) {
      const disabilityStart = daysAgo(start, 70);
      const { state, plan, claim } = claimOnFile(start, { plan: { disabilityStart }, number: 26_713, submittedOn: addDays(disabilityStart, 9) });
      const delivery = daysAgo(start, 42);
      const diEnd = today(start);
      const office = seedOffice(state, start, seed);
      certify(office, claim.id, deliveredCert(plan, delivery, diEnd));
      adjudicate(office, claim.id);
      office.runDueJobs();
      return { state, notes: { plan, delivery, diEnd } };
    },
  },

  {
    id: "new-father",
    summary: "Daniel's son was born three weeks ago and his bonding leave began last week. He has an account, wages on file, and three files on hand, of which only the birth certificate proves he is the father.",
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
      const files = fatherFiles(plan);
      registerFiles(state, files);
      return { state, notes: { plan }, files };
    },
  },

  {
    id: "foster-parent",
    summary: "A six-year-old foster child was placed with Lena twelve days ago and her leave began five days ago. Her employer moved offices this spring. She has the agency's placement letter on hand.",
    defaultNow: NOW,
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
      const files = fosterFiles(plan);
      registerFiles(state, files);
      return { state, notes: { plan }, files };
    },
  },
];

/** The situation a bare browser lands in when no episode was created for it. */
export const DEFAULT_SITUATION_ID = "claimant";

export function listSituations(): readonly Situation[] {
  return ALL;
}

export function getSituation(id: string): Situation | undefined {
  return ALL.find((s) => s.id === id);
}

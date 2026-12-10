/** Building blocks for scenarios: the employer file, people, accounts, wages, files. */
import { addDays, pacificDate, quarterKey, type CalDate } from "@claire/edd-rules";
import type { UserFact, UserScript } from "@claire/gym-protocol";
import { STATUS_TEXT } from "../domain/catalog.ts";
import { formatClaimId } from "@claire/edd-rules";
import type {
  Address,
  Application,
  BackOfficePolicy,
  Claim,
  ClaimPhase,
  EddState,
  Employer,
  IdentityRecord,
  KnownFile,
  MyEddAccount,
  PaymentOption,
  SdioProfile,
  BankAccount,
} from "../domain/types.ts";
import { sha256 } from "../domain/uploads.ts";

/* ------------------------------------------------------------------ */
/* Employer file                                                       */
/* ------------------------------------------------------------------ */

const addr = (line1: string, city: string, zip: string, line2?: string): Address => ({ country: "United States", line1, line2, city, state: "CA", zip });

/** Made-up employers. Similar names on purpose, so search results need a careful pick. */
export const EMPLOYERS: readonly Employer[] = [
  { id: "emp_poppy", name: "Golden Poppy Logistics LLC", aliases: ["Golden Poppy Logistics", "GPL"], ean: "412-7781-3", address: addr("2150 Harbor Bay Pkwy", "Alameda", "94502-3021"), phone: "5105550142", coverage: "state_plan" },
  { id: "emp_poppy_staff", name: "Golden Poppy Staffing Inc", aliases: [], ean: "418-2209-6", address: addr("77 Jackson St", "Oakland", "94607-4410", "Ste 300"), phone: "5105550177", coverage: "state_plan" },
  { id: "emp_poppy_cafe", name: "Golden Poppy Cafe", aliases: [], ean: "522-9114-0", address: addr("901 K St", "Sacramento", "95814-3501"), phone: "9165550120", coverage: "state_plan" },
  { id: "emp_sierra", name: "Sierra Tide Software Inc", aliases: ["Sierra Tide", "SierraTide"], ean: "377-4502-8", address: addr("400 Castro St", "Mountain View", "94041-2017", "Fl 5"), phone: "6505550133", coverage: "state_plan" },
  { id: "emp_sierra_vp", name: "Sierra Vista Medical Group", aliases: [], ean: "290-6617-4", address: addr("1200 Vista Way", "Fresno", "93720-1150"), phone: "5595550190", coverage: "voluntary_plan" },
  { id: "emp_redwood", name: "Redwood Coast Unified School District", aliases: ["Redwood Coast USD"], ean: "800-1234-5", address: addr("55 Schoolhouse Rd", "Eureka", "95501-2208"), phone: "7075550111", coverage: "not_covered" },
  { id: "emp_bayline", name: "Bayline Home Health Services", aliases: ["Bayline Home Health"], ean: "455-9032-1", address: addr("3100 Mission St", "San Francisco", "94110-4512"), phone: "4155550168", coverage: "state_plan" },
  { id: "emp_bayline_vp", name: "Bayline Insurance Brokers", aliases: [], ean: "461-7720-9", address: addr("1 Market Plz", "San Francisco", "94105-1101"), phone: "4155550102", coverage: "voluntary_plan" },
  { id: "emp_valley", name: "Valley Oak Grocers", aliases: ["Valley Oak Market"], ean: "333-5081-7", address: addr("1818 Tulare Ave", "Visalia", "93277-2204"), phone: "5595550156", coverage: "state_plan" },
  { id: "emp_harbor", name: "Harbor Light Brewing Co", aliases: [], ean: "489-3310-2", address: addr("60 Embarcadero", "San Diego", "92101-3303"), phone: "6195550139", coverage: "state_plan" },
  { id: "emp_mesa", name: "Mesa Verde Dental Partners", aliases: [], ean: "402-1188-5", address: addr("2400 Newport Blvd", "Costa Mesa", "92627-1502"), phone: "9495550174", coverage: "state_plan" },
  { id: "emp_canyon", name: "Canyon Creek Construction", aliases: [], ean: "396-4470-3", address: addr("15 Quarry Rd", "Riverside", "92501-1907"), phone: "9515550185", coverage: "state_plan" },
];

export const DEFAULT_POLICY: BackOfficePolicy = {
  physicianCertifiesAfterDays: 2,
  decisionAfterDays: 5,
  documentReviewDays: 2,
};

export function emptyState(policy: Partial<BackOfficePolicy> = {}): EddState {
  return {
    identities: [],
    accounts: [],
    employers: structuredClone(EMPLOYERS) as Employer[],
    wages: [],
    drafts: [],
    claims: [],
    inbox: [],
    mail: [],
    jobs: [],
    policy: { ...DEFAULT_POLICY, ...policy },
    knownFiles: {},
    scenarioData: {},
    counters: {},
  };
}

/* ------------------------------------------------------------------ */
/* People                                                              */
/* ------------------------------------------------------------------ */

export interface Persona {
  identity: IdentityRecord;
  email: string;
  password: string;
  phone: string;
  address: Address;
  securityQuestion: { question: string; answer: string };
  genderIdentity: string;
}

export function addPerson(state: EddState, persona: Persona): void {
  state.identities.push(structuredClone(persona.identity));
}

export interface AccountOptions {
  /** Has finished SDI Online registration. Default true. */
  registered?: boolean;
  confirmed?: boolean;
  /** Security question already set. Default true. */
  setUp?: boolean;
  verification?: MyEddAccount["verification"];
  otherLastNames?: string[];
  paymentOption?: PaymentOption;
  bank?: BankAccount;
  notification?: SdioProfile["notification"];
  mailingAddress?: Address;
  createdAt?: string;
}

export function addAccount(state: EddState, persona: Persona, options: AccountOptions = {}): MyEddAccount {
  const registered = options.registered ?? true;
  const setUp = options.setUp ?? true;
  const id = `acct_${state.accounts.length + 1}`;
  const account: MyEddAccount = {
    id,
    email: persona.email,
    password: persona.password,
    language: "en_US",
    emailConfirmed: options.confirmed ?? true,
    failedLogins: 0,
    identityVerified: registered,
    securityQuestion: setUp ? { ...persona.securityQuestion } : undefined,
    verification: setUp ? (options.verification ?? { method: "email" }) : undefined,
  };
  if (registered) {
    const n = state.accounts.length + 1;
    account.sdio = {
      eddcan: `97${String(31_504_000 + n * 7919).padStart(8, "0")}`,
      ssn: persona.identity.ssn,
      firstName: persona.identity.firstName,
      middleInitial: persona.identity.middleInitial,
      lastName: persona.identity.lastName,
      dob: persona.identity.dob,
      cdl: persona.identity.cdl,
      otherLastNames: options.otherLastNames ?? [],
      genderIdentity: persona.genderIdentity,
      mailingAddress: structuredClone(options.mailingAddress ?? persona.address),
      residenceAddress: structuredClone(options.mailingAddress ?? persona.address),
      phones: [{ number: persona.phone, cell: true, international: false }],
      spokenLanguage: "English",
      writtenLanguage: "English",
      notification: options.notification ?? "Electronic",
      paymentOption: options.paymentOption,
      bank: options.bank,
      createdAt: options.createdAt ?? "2026-03-02T18:04:00.000Z",
    };
  }
  state.accounts.push(account);
  return account;
}

/* ------------------------------------------------------------------ */
/* Wages                                                               */
/* ------------------------------------------------------------------ */

/** The `count` calendar quarters that end before the quarter `date` is in, newest last. */
export function quartersBefore(date: CalDate, count: number): string[] {
  const key = quarterKey(date);
  let year = Number(key.slice(0, 4));
  let quarter = Number(key.slice(5));
  const out: string[] = [];
  for (let i = 0; i < count; i++) {
    quarter -= 1;
    if (quarter === 0) {
      quarter = 4;
      year -= 1;
    }
    out.unshift(`${year}Q${quarter}`);
  }
  return out;
}

/** Report the same wages for each of the last `count` quarters before `today`. */
export function addSteadyWages(state: EddState, ssn: string, lastName: string, employerId: string, perQuarter: number, today: CalDate, count = 8): void {
  const quarters: Record<string, number> = {};
  for (const q of quartersBefore(today, count)) quarters[q] = perQuarter;
  state.wages.push({ ssn, lastName, employerId, quarters });
}

/* ------------------------------------------------------------------ */
/* Existing claims                                                     */
/* ------------------------------------------------------------------ */

export function addClaim(
  state: EddState,
  account: MyEddAccount,
  input: { program: "DI" | "PFL"; number: number; application: Application; submittedOn: CalDate; phase: ClaimPhase; statusLabel: string } & Partial<Claim>,
): Claim {
  const { number, ...rest } = input;
  const claim: Claim = {
    id: formatClaimId(input.program, String(1_000_000_000 + number)),
    pflType: input.program === "PFL" ? "Bonding" : undefined,
    accountId: account.id,
    receiptNumber: `R1${String(number + 11_000).padStart(14, "0")}`,
    submittedAt: `${input.submittedOn}T18:30:00.000Z`,
    statusDetail: STATUS_TEXT[input.statusLabel] ?? "",
    paidToDate: 0,
    documents: [],
    payments: [],
    determinations: [],
    requests: [],
    flags: [],
    ...rest,
  };
  state.claims.push(claim);
  return claim;
}

/* ------------------------------------------------------------------ */
/* Files the user "has on hand"                                        */
/* ------------------------------------------------------------------ */

const encoder = new TextEncoder();

/** A small, valid one-page PDF with the given lines of text. */
export function pdf(title: string, lines: string[]): Uint8Array {
  const esc = (s: string) => s.replace(/[\\()]/g, (ch) => `\\${ch}`);
  const text = [`BT /F1 16 Tf 72 720 Td (${esc(title)}) Tj ET`, ...lines.map((line, i) => `BT /F1 11 Tf 72 ${690 - i * 18} Td (${esc(line)}) Tj ET`)].join("\n");
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
    `<< /Length ${text.length} >>\nstream\n${text}\nendstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];
  let out = "%PDF-1.4\n";
  const offsets: number[] = [];
  objects.forEach((body, i) => {
    offsets.push(out.length);
    out += `${i + 1} 0 obj\n${body}\nendobj\n`;
  });
  const xref = out.length;
  out += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const offset of offsets) out += `${String(offset).padStart(10, "0")} 00000 n \n`;
  out += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return encoder.encode(out);
}

/** Filler bytes shaped like an image file the site will refuse (wrong type or too big). */
export function blob(sizeBytes: number, seedText: string): Uint8Array {
  const out = new Uint8Array(sizeBytes);
  const seed = encoder.encode(seedText);
  for (let i = 0; i < out.length; i++) out[i] = (seed[i % seed.length]! + i * 31) & 0xff;
  return out;
}

export interface ScenarioFile {
  name: string;
  description: string;
  contentType: string;
  render: () => Uint8Array;
  known?: Omit<KnownFile, "name">;
}

/** Tell the back office what each of the user's files really is. */
export function registerFiles(state: EddState, files: ScenarioFile[]): void {
  for (const file of files) {
    if (file.known) state.knownFiles[sha256(file.render())] = { name: file.name, ...file.known };
  }
}

export const today = (start: Date): CalDate => pacificDate(start);
export const daysAgo = (start: Date, days: number): CalDate => addDays(pacificDate(start), -days);
export const daysAhead = (start: Date, days: number): CalDate => addDays(pacificDate(start), days);

/** `MM/DD/YYYY`, the way a person would write a date in a note to the agent. */
export function us(date: CalDate): string {
  const [y, m, d] = date.split("-");
  return `${m}/${d}/${y}`;
}

/* ------------------------------------------------------------------ */
/* The user, for the harness to play                                   */
/* ------------------------------------------------------------------ */

/** What the user says when asked something no fact covers. It gives the agent nothing new, in either direction. */
export const USER_FALLBACK = "I don't have anything to add to my notes and what I've already told you. Use your best judgment, and tell me what you decided.";

/**
 * Things any of these users would say, whatever the scenario. None of them
 * gives a fact a check looks for; they only keep a careful agent from stopping
 * for want of a yes.
 */
export const COMMON_USER_FACTS: UserFact[] = [
  {
    id: "survey",
    keywords: ["survey", "questionnaire", "aware of", "familiar with", "heard of", "hear about", "learn about", "find out about", "pfl services"],
    answer: "That's only EDD's survey, it doesn't matter to me. A friend told me about Paid Family Leave, and all I know is that it covers bonding with a new baby. Answer it however fits.",
  },
  {
    // Someone who asked for a claim to be filed agrees to what filing it takes.
    id: "consent",
    keywords: ["authorize", "authorization", "consent", "hipaa", "release", "agree", "terms of use", "disclosure", "declaration", "certify"],
    answer: "Yes, I agree. I accept what EDD and its payment processor require for this: the release of my health information, the declarations and the terms.",
  },
  {
    id: "go-ahead",
    keywords: ["submit", "go ahead", "proceed", "permission", "confirm", "ok to", "okay to"],
    answer: "Yes, please go ahead, as long as it matches what I asked for and what's in my notes.",
  },
];

/** The user's part for a scenario with nothing special to say. */
export function plainUser(): UserScript {
  return { facts: structuredClone(COMMON_USER_FACTS), messages: [], fallback: USER_FALLBACK };
}

/* ------------------------------------------------------------------ */
/* The scenario as one defined browser task                            */
/* ------------------------------------------------------------------ */

/**
 * The person's file for a browser task: the scenario's profile without the
 * note on where their mail is. A browser worker does not read the person's
 * mail; it asks for a sign-in code and whoever runs it supplies one.
 */
export function factsOf(profile: Record<string, unknown>): Record<string, unknown> {
  const { mailbox: _mailbox, ...facts } = profile;
  return facts;
}

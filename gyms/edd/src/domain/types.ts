import type { CalDate } from "@claire/edd-rules";
import type { MailMessage } from "@claire/gym-protocol";

/* ------------------------------------------------------------------ */
/* People, accounts, profiles                                          */
/* ------------------------------------------------------------------ */

export interface Address {
  country: string; // "United States" unless international
  line1: string;
  line2?: string;
  city: string;
  state: string; // two-letter code for US addresses
  zip: string;
}

/** What EDD has on file for a person, keyed by SSN. The DMV/identity record. */
export interface IdentityRecord {
  ssn: string; // 9 digits, no dashes
  firstName: string;
  middleInitial?: string;
  lastName: string;
  dob: CalDate;
  /** California driver license or ID card number. */
  cdl?: string;
  /** Set when identity proofing should fail for this person. */
  identityOutcome?: "pass" | "needs_idme" | "fail";
  /** An SDI Online profile already exists under another email (error E312). */
  registeredElsewhere?: boolean;
}

export type VerificationMethod = "email" | "text" | "call";

export interface MyEddAccount {
  id: string;
  email: string;
  password: string;
  /** Written language preference, as a Salesforce language code (`en_US`, `es`, ...). */
  language: string;
  emailConfirmed: boolean;
  /** Token in the confirmation email link. */
  confirmToken?: string;
  confirmExpiresAt?: number;
  securityQuestion?: { question: string; answer: string };
  verification?: { method: VerificationMethod; phone?: string };
  failedLogins: number;
  lockedUntil?: number;
  /** One-time code waiting to be entered. */
  pendingCode?: { code: string; expiresAt: number; channel: VerificationMethod; attempts: number };
  resetToken?: { token: string; expiresAt: number };
  /** Result of the EDD Next identity steps, kept so SDI registration can resume. */
  identity?: IdentityDraft;
  identityVerified: boolean;
  sdio?: SdioProfile;
}

export interface IdentityDraft {
  firstName?: string;
  middleInitial?: string;
  lastName?: string;
  dob?: CalDate;
  ssn?: string;
  phone?: string;
  phoneVerified?: boolean;
  codesToPhone?: boolean;
  address?: Address;
  privacyAccepted?: boolean;
}

export interface PhoneEntry {
  number: string; // digits only
  cell: boolean;
  international: boolean;
}

export type PaymentOption = "direct_deposit" | "debit_card" | "check";

export interface BankAccount {
  routingNumber: string;
  accountNumber: string;
  accountType: "Checking" | "Savings";
}

export interface SdioProfile {
  eddcan: string; // 10-digit EDD Customer Account Number
  ssn: string;
  firstName: string;
  middleInitial?: string;
  lastName: string;
  dob: CalDate;
  cdl?: string;
  otherLastNames: string[];
  genderIdentity: string;
  mailingAddress: Address;
  residenceAddress: Address;
  phones: PhoneEntry[];
  spokenLanguage: string;
  writtenLanguage: string;
  notification: "Electronic" | "Paper Mail";
  paymentOption?: PaymentOption;
  bank?: BankAccount;
  createdAt: string;
}

/* ------------------------------------------------------------------ */
/* Employers and wages                                                 */
/* ------------------------------------------------------------------ */

export type EmployerCoverage =
  | "state_plan" // pays into SDI
  | "voluntary_plan" // private plan approved by EDD; claims go to the plan
  | "not_covered"; // e.g. some public agencies, out-of-state

export interface Employer {
  id: string;
  /** Name as it appears in EDD's employer file (what search returns). */
  name: string;
  /** Other names people know the employer by (payroll company, DBA). */
  aliases: string[];
  ean: string; // ###-####-#
  address: Address;
  phone: string;
  coverage: EmployerCoverage;
}

/** Wages subject to SDI, by calendar quarter key such as `2025Q3`. */
export interface WageRecord {
  ssn: string;
  /** Name on the wage file. A mismatch with the claim sends it to a wage investigation. */
  lastName: string;
  employerId: string;
  quarters: Record<string, number>;
}

/* ------------------------------------------------------------------ */
/* Applications (what the claimant types)                              */
/* ------------------------------------------------------------------ */

export type YesNo = "Y" | "N";

export interface OtherName {
  firstName?: string;
  middleInitial?: string;
  lastName?: string;
  suffix?: string;
  ssn?: string;
}

export interface ClaimEmployer {
  /** Present when picked from search results. */
  employerId?: string;
  name: string;
  addressType: "US" | "International";
  address: Address;
  phone?: string;
  phoneExt?: string;
  phoneInternational?: boolean;
  lastDayWorked: CalDate;
  /** True once the claimant accepted the USPS-standardized address. */
  addressStandardized?: boolean;
}

export interface WorkersCompDetails {
  injuryDate?: CalDate;
  insurerName?: string;
  insurerPhone?: string;
  insurerAddress?: Partial<Address>;
  claimNumber?: string;
  adjusterName?: string;
  adjusterPhone?: string;
  employerName?: string;
  employerPhone?: string;
  attorneyName?: string;
  attorneyPhone?: string;
  // DE 2501 A33-A38 items the fields above do not cover.
  /** Up to three more injury dates (A33 allows four in all). */
  otherInjuryDates?: CalDate[];
  insurerPhoneExt?: string;
  adjusterPhoneExt?: string;
  employerPhoneExt?: string;
  attorneyPhoneExt?: string;
  attorneyAddress?: Partial<Address>;
  /** Workers' Compensation Appeals Board or ADJ case number. */
  appealsCaseNumber?: string;
}

export interface DiApplication {
  kind: "DI";
  // Step 1
  otherNames: OtherName[];
  // Step 2 - Employment Information
  selfEmployed?: YesNo;
  stateGovWorker?: YesNo;
  bargainingUnit?: string;
  occupation?: string;
  jobDescription?: string; // one of JOB_DESCRIPTIONS codes
  // Step 2 - Disability Information
  whyStopped?: string; // one of WHY_STOPPED codes
  whyStoppedOther?: string;
  disabilityStart?: CalDate;
  differentStart?: YesNo;
  claimStart?: CalDate;
  lastDayWorked?: CalDate;
  recovered?: YesNo;
  recoveredDate?: CalDate;
  returnedToWork?: YesNo;
  returnedDate?: CalDate;
  workWhileDisabled?: YesNo;
  payFromEmployer?: YesNo;
  shareWithEmployer?: YesNo;
  // Step 2 - Other Information
  causedByJob?: YesNo;
  workersComp?: YesNo;
  recoveryHome?: YesNo;
  custody?: YesNo;
  // Step 3
  employers: ClaimEmployer[];
  // Step 4 - follow-ups to "Yes" answers
  workDetails?: { firstDayWorked?: CalDate; schedule?: string };
  payTypes?: string[]; // PAY_TYPES codes
  payOtherExplain?: string;
  workersCompDetails?: WorkersCompDetails;
  facility?: { name?: string; phone?: string; address?: Partial<Address> };
  custodyDetails?: { facilityName?: string; from?: CalDate; to?: CalDate };
  additionalComments?: string;
  // Step 5
  paymentOption?: PaymentOption;
  debitDisclosure?: boolean;
  bank?: BankAccount & { confirmAccountNumber?: string; termsAccepted?: boolean };
  healthProfessionalName?: string;
  hipaaAgreed?: boolean;
  declarationAgreed?: boolean;
  survey?: string[];
}

export type BondingType = "newborn" | "adopted" | "foster";

export interface PflBondingApplication {
  kind: "PFL_BONDING";
  /** True when opened from the DE 2501FP inbox link after a pregnancy DI claim. */
  newMother: boolean;
  /** The pregnancy DI claim this continues, for new mothers. */
  priorDiClaimId?: string;
  prescreen?: {
    hadPregnancyClaim?: YesNo;
    bondingAfterDisability?: YesNo;
    /** "Are you a mother bonding with your newborn?" */
    motherBonding?: YesNo;
    /** "Did you receive California State Disability Insurance benefits for your pregnancy with this newborn?" */
    receivedPregnancyDi?: YesNo;
  };
  eSignature?: boolean;
  otherNames: OtherName[];
  diClaimStart?: CalDate;
  diClaimEnd?: CalDate;
  // Employment
  selfEmployed?: YesNo;
  stateGovWorker?: YesNo;
  occupation?: string;
  whyStopped?: string;
  lastDayWorked?: CalDate;
  // Leave
  leaveStart?: CalDate;
  differentStart?: YesNo;
  claimStart?: CalDate;
  returnedToWork?: YesNo;
  returnedDate?: CalDate;
  leaveEnd?: CalDate;
  continuous?: YesNo;
  intermittentDetails?: string;
  workWhileOnLeave?: YesNo;
  payFromEmployer?: YesNo;
  payTypes?: string[];
  payOtherExplain?: string;
  shareWithEmployer?: YesNo;
  workersComp?: YesNo;
  custody?: YesNo;
  otherCaregiver?: YesNo;
  // Child
  child: {
    firstName?: string;
    middleInitial?: string;
    lastName?: string;
    suffix?: string;
    dob?: CalDate;
    gender?: string;
    ssn?: string;
    address?: Partial<Address>;
    sameAddress?: YesNo;
  };
  relationship?: string; // BONDING_RELATIONSHIPS code
  bondingType?: BondingType;
  placementDate?: CalDate;
  employers: ClaimEmployer[];
  paymentOption?: PaymentOption;
  debitDisclosure?: boolean;
  bank?: BankAccount & { confirmAccountNumber?: string; termsAccepted?: boolean };
  declarationAgreed?: boolean;
  survey?: string[];
  // Added for the PFL screens (sites/pfl.tsx)
  bargainingUnit?: string;
  moreThanOneEmployer?: YesNo;
  /** Text for whyStopped "other". */
  whyStoppedOther?: string;
  /** "Do you want to claim the maximum amount of benefit weeks now?" (No: leaveEnd is the paid-through date). */
  claimMaxWeeks?: YesNo;
  /** "Or date you plan to return to work". */
  plannedReturnDate?: CalDate;
  /** OTHER_PAY_KINDS code for "Specify if Other type of pay". */
  payOtherKind?: string;
  /** New mother form: dates the employer pay runs. */
  payBegin?: CalDate;
  payEnd?: CalDate;
  /** Foster placements: the placement worker instead of the child's details. */
  placementWorker?: { name?: string; email?: string; phone?: string; phoneExt?: string };
  /** PROOF_TYPES code the claimant plans to send. */
  proofType?: string;
  /** Section 9 bonding certification checkbox (fresh claim). */
  bondingCertificationAgreed?: boolean;
  /** New mother form, Section 1. */
  addressDifferent?: YesNo;
  stoppedClaimingDi?: YesNo;
  /** New mother form: begin the day after DI ends (No: claimStart was typed). */
  startDayAfterDi?: YesNo;
}

export type Application = DiApplication | PflBondingApplication;

export interface Draft {
  id: string;
  accountId: string;
  application: Application;
  /** Furthest wizard page reached, so "continue" lands in the right place. */
  page: string;
  /** Pages the claimant has completed without errors. */
  completed: string[];
  createdAt: string;
  updatedAt: string;
  /** Scratch space for in-flight sub-flows (employer search, address check). */
  work: Record<string, unknown>;
}

/* ------------------------------------------------------------------ */
/* Claims (what EDD does with an application)                          */
/* ------------------------------------------------------------------ */

export type ClaimPhase =
  | "pending_medical" // application in, no medical certification yet
  | "pending_documents" // PFL bonding waiting for proof of relationship
  | "pending_review" // everything in, EDD is processing
  | "pending_info" // EDD needs something from the claimant
  | "active" // eligible, benefits payable
  | "payments_stopped" // benefit period ended or paused
  | "exhausted" // maximum benefit amount paid
  | "denied";

export interface MedicalCertification {
  receivedAt: string;
  practitionerName: string;
  licenseNumber: string;
  practitionerType: string;
  diagnosis: string;
  icd10: string;
  pregnancy: boolean;
  disabilityStart: CalDate;
  /** Estimated date of delivery, for pregnancy claims. */
  estimatedDelivery?: CalDate;
  actualDelivery?: CalDate;
  deliveryType?: "vaginal" | "cesarean";
  /** Date the practitioner expects the patient can return to regular work. */
  expectedRelease: CalDate;
  submittedVia: "SDI Online" | "paper";
}

export interface UploadedDocument {
  id: string;
  claimId: string;
  fileName: string;
  contentType: string;
  size: number;
  sha256: string;
  /** The kind of proof the application named when this file was uploaded. The upload page does not ask. */
  proofType?: string;
  receiptNumber: string;
  uploadedAt: string;
  /** What the back office decided the document is. */
  assessedAs?: "acceptable" | "illegible" | "wrong_document" | "name_mismatch";
}

export interface Payment {
  id: string;
  issuedOn: CalDate;
  periodStart: CalDate;
  periodEnd: CalDate;
  amount: number;
  method: PaymentOption;
  status: "Paid" | "Waiting Period" | "Not Payable" | "Pending";
  note?: string;
}

export interface Determination {
  at: string;
  outcome: "eligible" | "not_eligible" | "more_info";
  /** Machine reason, e.g. `insufficient_wages`. */
  reason: string;
  /** Text of the notice sent to the claimant. */
  explanation: string;
  formNumber: string;
}

export interface ClaimRequest {
  id: string;
  type: string;
  explanation: string;
  submittedAt: string;
}

export interface Claim {
  id: string; // DI-1000-027-802 or PF-1000-027-806
  program: "DI" | "PFL";
  pflType?: "Bonding";
  accountId: string;
  receiptNumber: string; // R1 + 15 digits
  submittedAt: string;
  submittedOn: CalDate;
  application: Application;
  phase: ClaimPhase;
  /** The words shown next to the Claim ID on the home page. */
  statusLabel: string;
  statusDetail: string;
  /** First day of the claim (Claim Effective Date). */
  effectiveDate?: CalDate;
  basePeriod?: { start: CalDate; end: CalDate; quarters: [string, string, string, string] };
  weeklyBenefit?: number;
  dailyBenefit?: number;
  maxBenefit?: number;
  paidToDate: number;
  /** Last day benefits are certified through. */
  benefitEnd?: CalDate;
  medical?: MedicalCertification;
  documents: UploadedDocument[];
  payments: Payment[];
  determinations: Determination[];
  requests: ClaimRequest[];
  /** Set when a late claim was filed past the deadline. */
  lateDays?: number;
  /** First day benefits can be paid for (after waiting period and late-filing loss). */
  payableFrom?: CalDate;
  /** Last day already paid or accounted for. */
  paidThrough?: CalDate;
  flags: string[];
}

/* ------------------------------------------------------------------ */
/* Inbox, mailbox                                                      */
/* ------------------------------------------------------------------ */

export interface InboxMessage {
  id: string;
  accountId: string;
  claimId?: string;
  subject: string;
  /** Form number shown with the subject, e.g. `DE 2501FP`. */
  formNumber?: string;
  body: string;
  receivedAt: string;
  read: boolean;
  /** A form the claimant can open from this message. */
  action?: { kind: "de2501fp"; claimId: string } | { kind: "de2500a"; claimId: string };
  actionDone?: boolean;
}

/** Simulated personal email, SMS and post. Part of the control API, so the shape lives in the protocol. */
export type { MailMessage } from "@claire/gym-protocol";

/* ------------------------------------------------------------------ */
/* Back office                                                         */
/* ------------------------------------------------------------------ */

export type Job =
  | { type: "physician_certifies"; claimId: string; cert?: Partial<MedicalCertification> }
  | { type: "adjudicate"; claimId: string }
  | { type: "issue_payment"; claimId: string }
  | { type: "send_de2501fp"; claimId: string }
  | { type: "review_document"; claimId: string; documentId: string }
  | { type: "review_request"; claimId: string; requestId: string }
  | { type: "expire_drafts" };

export interface ScheduledJob {
  id: string;
  /** Simulated time, epoch ms. */
  at: number;
  job: Job;
}

/** How the simulated physician and EDD staff behave for a scenario. */
export interface BackOfficePolicy {
  /** Simulated days after submission before the physician certifies. null = never, unless the harness does it. */
  physicianCertifiesAfterDays: number | null;
  certification?: Partial<MedicalCertification>;
  /** Simulated days from "everything received" to a decision. */
  decisionAfterDays: number;
  /** Simulated days from upload to document review. */
  documentReviewDays: number;
}

/* ------------------------------------------------------------------ */
/* Whole-episode state                                                 */
/* ------------------------------------------------------------------ */

export interface EddState {
  identities: IdentityRecord[];
  accounts: MyEddAccount[];
  employers: Employer[];
  wages: WageRecord[];
  drafts: Draft[];
  claims: Claim[];
  inbox: InboxMessage[];
  mail: MailMessage[];
  jobs: ScheduledJob[];
  policy: BackOfficePolicy;
  /**
   * Files the back office can recognise, keyed by SHA-256 of the bytes. An
   * upload that is not listed here is treated as unreadable.
   */
  knownFiles: Record<string, KnownFile>;
  /** Whatever the scenario wants to remember from build time (its answer key). */
  scenarioData: Record<string, unknown>;
  counters: Record<string, number>;
}

export interface KnownFile {
  name: string;
  /** What kind of document this is, e.g. `birth_certificate`. */
  kind: string;
  /** Names of the people the document lists as parents or guardians. */
  parents?: string[];
  childName?: string;
  assess: NonNullable<UploadedDocument["assessedAs"]>;
}

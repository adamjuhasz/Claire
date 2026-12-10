import { formatClaimId, maskSsn, type CalDate } from "@claire/edd-rules";
import type { EpisodeRuntime } from "../core/episode.ts";
import { STATUS_TEXT } from "./catalog.ts";
import type {
  Address,
  Application,
  Claim,
  ClaimPhase,
  DiApplication,
  Draft,
  EddState,
  Employer,
  InboxMessage,
  MailMessage,
  MyEddAccount,
  PflBondingApplication,
  SdioProfile,
} from "./types.ts";

/** The back-end records alone. An episode has them, and so does anyone who read them from the control API. */
export interface Records {
  state: EddState;
}

export const DRAFT_DAYS = 30;
export const DAY_MS = 86_400_000;

/* ------------------------------------------------------------------ */
/* Lookups                                                             */
/* ------------------------------------------------------------------ */

export function accountById(ep: Records, id: string | undefined): MyEddAccount | undefined {
  return id ? ep.state.accounts.find((a) => a.id === id) : undefined;
}

export function accountByEmail(ep: EpisodeRuntime, email: string): MyEddAccount | undefined {
  const wanted = email.trim().toLowerCase();
  return ep.state.accounts.find((a) => a.email.toLowerCase() === wanted);
}

export function claimsFor(ep: Records, accountId: string): Claim[] {
  return ep.state.claims.filter((c) => c.accountId === accountId);
}

export function draftsFor(ep: EpisodeRuntime, accountId: string): Draft[] {
  return ep.state.drafts.filter((d) => d.accountId === accountId);
}

export function employerById(ep: EpisodeRuntime, id: string | undefined): Employer | undefined {
  return id ? ep.state.employers.find((e) => e.id === id) : undefined;
}

function normalizeName(name: string): string {
  return name
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9 ]+/g, " ")
    .replace(/\b(inc|llc|l l c|corp|corporation|co|company|ltd|incorporated|the)\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Find the employer file entry a typed name refers to, if any. */
export function matchEmployerByName(ep: Records, typed: string): Employer | undefined {
  const wanted = normalizeName(typed);
  if (!wanted) return undefined;
  return ep.state.employers.find((e) => [e.name, ...e.aliases].some((n) => normalizeName(n) === wanted));
}

/** Employer search as the Employer Search page runs it: names that begin with the typed text. */
export function searchEmployers(ep: EpisodeRuntime, typed: string): Employer[] {
  const wanted = typed.trim().toLowerCase();
  if (wanted.length === 0) return [];
  return ep.state.employers
    .filter((e) => e.name.toLowerCase().startsWith(wanted))
    .sort((a, b) => a.name.localeCompare(b.name))
    .slice(0, 25);
}

/* ------------------------------------------------------------------ */
/* Formatting                                                          */
/* ------------------------------------------------------------------ */

export function fullName(p: { firstName: string; middleInitial?: string; lastName: string }): string {
  return [p.firstName, p.middleInitial, p.lastName].filter(Boolean).join(" ");
}

export function addressLines(a: Partial<Address> | undefined): string[] {
  if (!a || !a.line1) return [];
  const out = [a.line1];
  if (a.line2) out.push(a.line2);
  out.push(`${a.city ?? ""}, ${a.state ?? ""} ${a.zip ?? ""}`.trim());
  if (a.country && a.country !== "United States") out.push(a.country);
  return out;
}

const SUFFIXES: Record<string, string> = {
  street: "St", avenue: "Ave", boulevard: "Blvd", drive: "Dr", road: "Rd", lane: "Ln", court: "Ct",
  place: "Pl", highway: "Hwy", parkway: "Pkwy", suite: "Ste", apartment: "Apt", north: "N", south: "S",
  east: "E", west: "W", floor: "Fl", building: "Bldg",
};

function titleCase(text: string): string {
  return text
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => (/^\d/.test(w) ? w.toUpperCase() : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(" ");
}

/**
 * What the USPS check turns an address into: title case, standard suffix
 * abbreviations, and a ZIP+4. The +4 is made up but stable for a given address.
 */
export function standardizeAddress(a: Address): Address {
  if (a.country !== "United States") return a;
  const fix = (line: string) =>
    titleCase(line.replace(/[.,]/g, " "))
      .split(" ")
      .map((w) => SUFFIXES[w.toLowerCase()] ?? w)
      .join(" ");
  const zip5 = a.zip.slice(0, 5);
  let hash = 0;
  for (const ch of `${a.line1}|${a.city}|${zip5}`.toLowerCase()) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  const plus4 = a.zip.length > 5 ? a.zip.replace(/\D/g, "").slice(5, 9) : String(1000 + (hash % 8999));
  return {
    country: a.country,
    line1: fix(a.line1),
    line2: a.line2 ? fix(a.line2) : undefined,
    city: titleCase(a.city),
    state: a.state.toUpperCase(),
    zip: `${zip5}-${plus4}`,
  };
}

export function sameAddress(a: Address, b: Address): boolean {
  const key = (x: Address) => [x.line1, x.line2 ?? "", x.city, x.state, x.zip, x.country].join("|");
  return key(a) === key(b);
}

/* ------------------------------------------------------------------ */
/* Identifiers                                                         */
/* ------------------------------------------------------------------ */

function nextNumber(ep: EpisodeRuntime, key: string, floor: number, spread: number): number {
  let n = ep.state.counters[key];
  if (n === undefined) n = floor + ep.rng.int(0, spread);
  else n += ep.rng.int(1, 9);
  ep.state.counters[key] = n;
  return n;
}

/** `R1` then 14 digits, 16 characters in all, like R100000000035048. */
export function newReceiptNumber(ep: EpisodeRuntime): string {
  return `R1${String(nextNumber(ep, "receipt", 30_000, 50_000)).padStart(14, "0")}`;
}

export function newClaimId(ep: EpisodeRuntime, program: "DI" | "PFL"): string {
  return formatClaimId(program, String(1_000_000_000 + nextNumber(ep, "claim", 20_000, 70_000)));
}

export function newEddcan(ep: EpisodeRuntime): string {
  return `97${ep.rng.digits(8)}`;
}

/* ------------------------------------------------------------------ */
/* Messages                                                            */
/* ------------------------------------------------------------------ */

export function sendMail(ep: EpisodeRuntime, message: Omit<MailMessage, "id" | "sentAt" | "read">): MailMessage {
  const mail: MailMessage = { ...message, id: ep.nextId("mail"), sentAt: ep.nowIso(), read: false };
  ep.state.mail.push(mail);
  ep.log("mail.sent", { mailId: mail.id, channel: mail.channel, to: mail.to, subject: mail.subject });
  return mail;
}

export function deliverInbox(
  ep: EpisodeRuntime,
  message: Omit<InboxMessage, "id" | "receivedAt" | "read">,
): InboxMessage {
  const item: InboxMessage = { ...message, id: ep.nextId("msg"), receivedAt: ep.nowIso(), read: false };
  ep.state.inbox.push(item);
  ep.log("inbox.delivered", { messageId: item.id, subject: item.subject, claimId: item.claimId });
  const account = accountById(ep, message.accountId);
  if (account?.sdio?.notification === "Electronic") {
    sendMail(ep, {
      channel: "email",
      to: account.email,
      from: "noreply-sdio@edd.ca.gov",
      subject: "You have a new message in SDI Online",
      body:
        "Hello,\n\nYou have a new message in your SDI Online Inbox. Log in to myEDD and select SDI Online to read it.\n\n" +
        "Do not reply to this auto-generated message.\n\nEmployment Development Department\nState of California",
    });
  } else if (account?.sdio) {
    sendMail(ep, {
      channel: "postal",
      to: addressLines(account.sdio.mailingAddress).join(", "),
      from: "EDD State Disability Insurance",
      subject: message.formNumber ? `${message.formNumber} ${message.subject}` : message.subject,
      body: message.body,
    });
  }
  return item;
}

/* ------------------------------------------------------------------ */
/* Status                                                              */
/* ------------------------------------------------------------------ */

export function setPhase(ep: EpisodeRuntime, claim: Claim, phase: ClaimPhase, label: string, detail?: string): void {
  const from = claim.statusLabel;
  claim.phase = phase;
  claim.statusLabel = label;
  claim.statusDetail = detail ?? STATUS_TEXT[label] ?? "";
  ep.log("claim.status_changed", { claimId: claim.id, from, to: label, phase });
}

export function isPending(claim: Claim): boolean {
  return claim.phase.startsWith("pending");
}

/* ------------------------------------------------------------------ */
/* Drafts                                                              */
/* ------------------------------------------------------------------ */

export function newDiApplication(): DiApplication {
  return { kind: "DI", otherNames: [], employers: [] };
}

export function newPflApplication(newMother: boolean, priorDiClaimId?: string): PflBondingApplication {
  return { kind: "PFL_BONDING", newMother, priorDiClaimId, otherNames: [], employers: [], child: {} };
}

export function createDraft(ep: EpisodeRuntime, accountId: string, application: Application, page: string): Draft {
  const draft: Draft = {
    id: ep.rng.token(12),
    accountId,
    application,
    page,
    completed: [],
    createdAt: ep.nowIso(),
    updatedAt: ep.nowIso(),
    work: {},
  };
  ep.state.drafts.push(draft);
  ep.log("claim.started", { draftId: draft.id, kind: application.kind });
  return draft;
}

export function deleteDraft(ep: EpisodeRuntime, draftId: string, why: "cancelled" | "deleted" | "expired" | "submitted"): void {
  const before = ep.state.drafts.length;
  ep.state.drafts = ep.state.drafts.filter((d) => d.id !== draftId);
  if (ep.state.drafts.length !== before && why !== "submitted") ep.log("claim.draft_deleted", { draftId, why });
}

export function draftExpiresAt(draft: Draft): number {
  return new Date(draft.updatedAt).getTime() + DRAFT_DAYS * DAY_MS;
}

/** Drafts are kept 30 calendar days from the last save. */
export function purgeExpiredDrafts(ep: EpisodeRuntime): void {
  const now = ep.nowMs();
  for (const draft of [...ep.state.drafts]) {
    if (draftExpiresAt(draft) <= now) deleteDraft(ep, draft.id, "expired");
  }
}

export function draftFormName(application: Application): string {
  if (application.kind === "DI") return "DE 2501, Claim for Disability Insurance (DI) Benefits";
  return application.newMother
    ? "DE 2501FP, Claim for Paid Family Leave (PFL) Benefits - New Mother"
    : "DE 2501F, Claim for Paid Family Leave (PFL) Benefits - Bond with Child";
}

/* ------------------------------------------------------------------ */
/* Submission                                                          */
/* ------------------------------------------------------------------ */

export function diClaimStart(app: DiApplication): CalDate | undefined {
  return app.differentStart === "Y" && app.claimStart ? app.claimStart : app.disabilityStart;
}

export function pflClaimStart(app: PflBondingApplication): CalDate | undefined {
  return app.claimStart;
}

/** Turn a finished draft into a claim. The back office takes it from here. */
export function submitClaim(ep: EpisodeRuntime, account: MyEddAccount, draft: Draft): Claim {
  const application = structuredClone(draft.application);
  const program = application.kind === "DI" ? "DI" : "PFL";
  const profile = account.sdio as SdioProfile;
  const claim: Claim = {
    id: newClaimId(ep, program),
    program,
    pflType: program === "PFL" ? "Bonding" : undefined,
    accountId: account.id,
    receiptNumber: newReceiptNumber(ep),
    submittedAt: ep.nowIso(),
    submittedOn: ep.today(),
    application,
    phase: "pending_review",
    statusLabel: "We're processing your claim",
    statusDetail: STATUS_TEXT["We're processing your claim"] ?? "",
    paidToDate: 0,
    documents: [],
    payments: [],
    determinations: [],
    requests: [],
    flags: [],
  };
  if (application.kind === "DI") {
    claim.phase = "pending_medical";
    claim.statusLabel = "Medical Certification Needed";
    claim.statusDetail = STATUS_TEXT["Medical Certification Needed"] ?? "";
  } else if (!application.newMother) {
    claim.phase = "pending_documents";
    claim.statusLabel = "Proof of Relationship Needed";
    claim.statusDetail = STATUS_TEXT["Proof of Relationship Needed"] ?? "";
  }
  // Payment choice made on the application becomes the profile's choice.
  if (application.paymentOption) {
    profile.paymentOption = application.paymentOption;
    if (application.paymentOption === "direct_deposit" && application.bank) {
      profile.bank = {
        routingNumber: application.bank.routingNumber,
        accountNumber: application.bank.accountNumber,
        accountType: application.bank.accountType,
      };
    }
  }
  ep.state.claims.push(claim);
  deleteDraft(ep, draft.id, "submitted");
  ep.log("claim.submitted", {
    claimId: claim.id,
    receiptNumber: claim.receiptNumber,
    program,
    application,
  });

  const policy = ep.state.policy;
  if (application.kind === "DI") {
    sendMail(ep, {
      channel: "email",
      to: account.email,
      from: "noreply-sdio@edd.ca.gov",
      subject: "We received your Disability Insurance application",
      body:
        `Hello,\n\nWe received your part of the application for Disability Insurance benefits.\n\n` +
        `Receipt number: ${claim.receiptNumber}\n\n` +
        `Your licensed health professional must complete a medical certification before we can process your claim. ` +
        `They can find your claim in SDI Online using your last name, date of birth, and the receipt number above or the last 4 digits of your Social Security number (${maskSsn(profile.ssn)}).\n\n` +
        `Do not reply to this auto-generated message.\n\nEmployment Development Department\nState of California`,
    });
    if (policy.physicianCertifiesAfterDays !== null) {
      ep.schedule(policy.physicianCertifiesAfterDays * DAY_MS, { type: "physician_certifies", claimId: claim.id });
    }
  } else {
    sendMail(ep, {
      channel: "email",
      to: account.email,
      from: "noreply-sdio@edd.ca.gov",
      subject: "We received your Paid Family Leave application",
      body:
        `Hello,\n\nWe received your application for Paid Family Leave benefits.\n\nReceipt number: ${claim.receiptNumber}\n\n` +
        (application.newMother
          ? ""
          : `To complete your application, send us a document that shows your relationship to the child within 10 days. ` +
            `In SDI Online, select New Claim, then Add Bonding Document.\n\n`) +
        `Do not reply to this auto-generated message.\n\nEmployment Development Department\nState of California`,
    });
    if (application.newMother) {
      ep.schedule(policy.decisionAfterDays * DAY_MS, { type: "adjudicate", claimId: claim.id });
    } else {
      // No proof of relationship within 10 days disqualifies the claim.
      ep.schedule(10 * DAY_MS + 1, { type: "adjudicate", claimId: claim.id });
    }
  }
  return claim;
}

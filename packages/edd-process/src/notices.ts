/**
 * What EDD's messages mean for the process.
 *
 * The browser agent reads the SDI Online Inbox and reports each message as
 * data. Here, fixed rules sort a message into a kind the workflows know how to
 * act on, by its form number first and its subject second. A message no rule
 * knows comes out as `unknown`, and the workflow hands it to the triage model.
 */

/** One Inbox message, as the `sdi.read_inbox` task reports it. */
export interface InboxMessage {
  subject: string;
  formNumber?: string;
  receivedOn: string;
  claimId?: string;
  summary: string;
  weeklyBenefitAmount?: number;
  maximumBenefitAmount?: number;
  claimStartDate?: string;
  returnToWorkDate?: string;
  asksForSomething: boolean;
  whatItAsksFor?: string;
  offersForm?: boolean;
}

export type NoticeKind =
  /** DE 429D: the disability claim is valid, with its weekly amount. */
  | "di_computation"
  /** DE 429DF: the Paid Family Leave claim is valid, with its weekly amount. */
  | "pfl_computation"
  /** DE 2517: EDD found the claim not eligible. */
  | "denied"
  /** EDD asks the person for something. */
  | "information_requested"
  /** The disability period was moved, after a delivery report or a supplementary certificate. */
  | "claim_extended"
  /** The last disability payment went out. */
  | "final_payment"
  /** A note that bonding benefits exist. Says where the form is; is not the form. */
  | "new_mother_info"
  /** DE 2501FP: the form a new mother uses to move from disability to bonding. */
  | "new_mother_form"
  /** EDD confirms it got a request or an update. */
  | "update_received"
  /** A proof of relationship document was refused. */
  | "document_rejected"
  | "unknown";

const form = (text: string | undefined): string => (text ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "");

export function classifyNotice(message: InboxMessage): NoticeKind {
  const number = form(message.formNumber) || form(/\bDE\s?\d{3,4}[A-Z]{0,3}\b/i.exec(message.subject)?.[0]);
  const subject = message.subject.toLowerCase();
  if (number === "DE429DF") return "pfl_computation";
  if (number === "DE429D") return "di_computation";
  if (number === "DE2517") return "denied";
  if (number === "DE2501FP") return "new_mother_form";
  if (/notice of determination/.test(subject)) return "denied";
  if (/notice of computation/.test(subject)) return (message.claimId ?? "").toUpperCase().startsWith("PF") || /family/.test(subject) ? "pfl_computation" : "di_computation";
  if (/additional information|still need information|request for .*information/.test(subject)) return "information_requested";
  if (/could not accept your .*document/.test(subject)) return "document_rejected";
  if (/final payment/.test(subject)) return "final_payment";
  if (/benefits for new mothers/.test(subject)) return "new_mother_info";
  if (/claim was (extended|updated)/.test(subject)) return "claim_extended";
  if (/we received your claim update/.test(subject)) return "update_received";
  return "unknown";
}

/**
 * A name for a message that stays the same when it is read a second time: its
 * kind and the day it came. A process keeps these for what it has acted on,
 * since an Inbox read can bring a message again. The subject is part of the
 * name only where no rule knows the kind, for there the kind tells nothing
 * apart; elsewhere it is left out, because a reader may word it differently.
 */
export function noticeKey(message: InboxMessage): string {
  const kind = classifyNotice(message);
  return `${kind}|${message.receivedOn}${kind === "unknown" ? `|${message.subject.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim()}` : ""}`;
}

/** Which program a message is about, from its Claim ID or its form. */
export function programOf(message: InboxMessage): "DI" | "PFL" | undefined {
  const id = (message.claimId ?? "").toUpperCase();
  if (id.startsWith("PF")) return "PFL";
  if (id.startsWith("DI")) return "DI";
  const kind = classifyNotice(message);
  if (kind === "pfl_computation" || kind === "document_rejected") return "PFL";
  if (kind === "di_computation" || kind === "final_payment" || kind === "claim_extended" || kind === "new_mother_form" || kind === "new_mother_info") return "DI";
  return undefined;
}

/** The kind of notice EDD sends for a decision that a claim check (`sdi.check_claim`) reports, if it sends one. */
export function noticeKindFor(program: "DI" | "PFL", decision: string | undefined): NoticeKind | undefined {
  if (decision === "approved") return program === "PFL" ? "pfl_computation" : "di_computation";
  if (decision === "denied") return "denied";
  if (decision === "more_information_needed") return "information_requested";
  return undefined;
}

/**
 * The notice a claim check stands for, built from the check's report.
 *
 * A workflow reads only unviewed Inbox messages, so a notice that was opened
 * before the workflow read it never arrives: the person opened it on the site,
 * or the claim check did while it looked for the decision. The check's report
 * then holds all the workflow will ever learn of that decision. This puts it
 * in a notice's shape, with the subject and form number the real one carries,
 * so the same rules act on it. Undefined when the check found no decision.
 */
export function noticeFromCheck(program: "DI" | "PFL", check: Record<string, unknown>, today: string): InboxMessage | undefined {
  const words = (value: unknown): string | undefined => (typeof value === "string" && value.trim() ? value.trim() : undefined);
  const kind = noticeKindFor(program, words(check.decision));
  if (!kind) return undefined;
  const status = words(check.claimStatus);
  const reason = words(check.reason);
  const said = [reason, words(check.nextStep)].filter(Boolean).join(" ") || (status ? `The claim shows as: ${status}.` : "The claim's page gives no more detail.");
  const base = { receivedOn: today, claimId: words(check.claimId), summary: said };
  if (kind === "denied") return { ...base, subject: "Notice of Determination", formNumber: "DE 2517", asksForSomething: false };
  if (kind === "information_requested") return { ...base, subject: "Request for Additional Information", asksForSomething: true, whatItAsksFor: reason };
  return {
    ...base,
    subject: "Notice of Computation",
    formNumber: program === "PFL" ? "DE 429DF" : "DE 429D",
    weeklyBenefitAmount: typeof check.weeklyBenefitAmount === "number" ? check.weeklyBenefitAmount : undefined,
    asksForSomething: false,
  };
}

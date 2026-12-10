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

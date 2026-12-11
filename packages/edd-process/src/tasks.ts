/**
 * The browser tasks of the EDD process.
 *
 * Each function here builds one task: something to get done on myEDD and SDI
 * Online, with the rules that come from how EDD works and the outcomes a
 * program can act on. A workflow issues these. An eval issues the very same
 * ones, so what is measured is what the product would run.
 *
 * The rules say which form or request type to use and what must not happen.
 * They do not say where to click: finding the way through the site and
 * entering the facts correctly is the browser agent's part.
 */
import { outcomes, type BrowserTask, type FieldSchema, type TaskFile } from "@claire/browser-task";

/** The person's file: what intake collected. Sections are plain data; tasks pass on the ones they need. */
export type Facts = Record<string, unknown>;

/** What the person has agreed to, so no task has to stop and ask. */
export const STANDARD_AUTHORIZATIONS = [
  "File this claim and related forms with EDD on my behalf, and sign them electronically for me.",
  "Agree to the release of my health information to EDD (the HIPAA authorization on the claim form).",
  "Agree to the declarations and certifications on EDD forms, as long as what is entered matches these facts.",
  "Accept the terms and disclosures of EDD's payment processor for the payment method named in these facts.",
  "Answer the site's surveys and feedback questions any way that fits, whether or not the site marks them required. They are not part of the claim.",
];

export interface TaskBase {
  /** The myEDD login page. */
  startUrl: string;
  /** The person's file. Must hold `login`. */
  facts: Facts;
}

const SIGN_IN_RULES = [
  "Sign in to myEDD with the login in the facts, then go on to SDI Online.",
  "Work only in this person's account. Do not create an account unless a rule below says to.",
];

const pick = (facts: Facts, keys: string[]): Facts => Object.fromEntries(keys.filter((key) => facts[key] !== undefined).map((key) => [key, facts[key]]));

const CLAIM_ID: FieldSchema = { type: "string", description: "The Claim ID as the site shows it, for example DI-1000-123-456 or PF-1000-123-456." };
/** On a filing report. An agent that has just filed tends to fill this with whichever Claim ID is in front of it, so the field says whose it is. */
const newClaimId = (program: "DI" | "PFL", other: string): FieldSchema => ({
  type: "string",
  description:
    `The Claim ID of the ${program === "DI" ? "Disability Insurance" : "Paid Family Leave"} claim this report is about, as the site shows it (it starts with ${program === "DI" ? "DI" : "PF"}). ` +
    `With filed, give it only if the site shows a Claim ID for the new claim; a new claim often has only a receipt number at first, and then you leave this out. Never put ${other} here.`,
});
const RECEIPT: FieldSchema = { type: "string", description: "The receipt number shown on the confirmation page, exactly as shown." };

/* ------------------------------------------------------------------ */
/* File a Disability Insurance claim                                    */
/* ------------------------------------------------------------------ */

export type AccountState =
  /** A myEDD account with SDI Online registration done. */
  | "registered"
  /** No myEDD account yet. */
  | "none"
  /** A myEDD login exists, but SDI Online registration was never finished. */
  | "login_only"
  /** The account exists and the password is lost. */
  | "password_forgotten";

const ACCOUNT_RULES: Record<AccountState, string[]> = {
  registered: [],
  none: [
    "The person has no myEDD account yet. Create one first with the email and password in the facts, confirm the email, set the security question and login verification as the facts say, and register for SDI Online. Then file.",
  ],
  login_only: ["The myEDD login exists, but SDI Online registration was never finished. Finish it with the facts, then file."],
  password_forgotten: ["The person has lost the myEDD password. Reset it through the site's forgotten password path to the new password in the facts, then sign in and file."],
};

export function fileDisabilityClaim(input: TaskBase & { account?: AccountState; files?: TaskFile[] }): BrowserTask {
  const setsUpAccount = input.account === "none" || input.account === "login_only";
  return {
    kind: "sdi.file_disability_claim",
    title: "File a Disability Insurance claim for pregnancy",
    goal:
      "File the person's California Disability Insurance (DI) claim on SDI Online, for the pregnancy disability described in the facts. " +
      "Done means the application was submitted and the site showed its confirmation page with a receipt number.",
    rules: [
      ...SIGN_IN_RULES,
      ...ACCOUNT_RULES[input.account ?? "registered"],
      "Before starting a new application, look at what the account already holds. If a DI claim for this disability is already there, do not file again: report already_filed. If a saved draft of it is there, continue that draft and check what it holds against the facts.",
      "Enter dates, names, the employer and the payment details exactly as the facts give them. Enter the true dates even if the site warns that the claim is late.",
      "List every employer in the facts and no others. Pick each one from the site's employer search. Type an employer in yourself only when the search has no row for it.",
      "Report other last names only if the facts list any.",
      "Submit one application. If the site fails while submitting, find out whether the application went through before trying again.",
      "File nothing else: no Paid Family Leave claim, no change to the profile.",
    ],
    context: { ...input.facts, authorizations: STANDARD_AUTHORIZATIONS },
    files: input.files ?? [],
    startUrl: input.startUrl,
    outcome: outcomes(
      {
        // Where the task sets the account up, the report must say whether that was done: left optional, some models leave it out.
        filed: { meaning: "The application was submitted in this session and the confirmation page showed a receipt number.", required: setsUpAccount ? ["receiptNumber", "accountCreated"] : ["receiptNumber"] },
        already_filed: { meaning: "A DI claim for this disability was already on the account, so nothing was filed. Give its Claim ID and the status the site shows for it.", required: ["claimId", "claimStatus"] },
      },
      {
        receiptNumber: RECEIPT,
        claimId: newClaimId("DI", "a Paid Family Leave claim's ID"),
        claimStatus: { type: "string", description: "The status words the site shows next to the claim, for example Medical Certification Needed." },
        accountCreated: { type: "boolean", description: "True when you created the myEDD account or finished SDI Online registration in this session. False when the account was ready to use." },
      },
    ),
  };
}

/* ------------------------------------------------------------------ */
/* Read the SDI Online Inbox                                            */
/* ------------------------------------------------------------------ */

const INBOX_MESSAGE: FieldSchema = {
  type: "object",
  required: ["subject", "receivedOn", "summary", "asksForSomething"],
  properties: {
    subject: { type: "string", description: "The subject as shown in the Inbox." },
    formNumber: { type: "string", description: "The form number shown with the message, if any, for example DE 429D." },
    receivedOn: { type: "string", format: "date", description: "The date the message was received." },
    claimId: CLAIM_ID,
    summary: { type: "string", description: "What the message says, in two or three plain sentences. Keep every date and amount it states." },
    weeklyBenefitAmount: { type: "number", description: "The weekly benefit amount, if the message states one." },
    maximumBenefitAmount: { type: "number", description: "The maximum benefit amount, if the message states one." },
    claimStartDate: { type: "string", format: "date", description: "The claim effective date, if the message states one." },
    returnToWorkDate: { type: "string", format: "date", description: "The expected return to work date, if the message states one." },
    asksForSomething: { type: "boolean", description: "True when the message asks the person to do, send or answer something." },
    whatItAsksFor: { type: "string", description: "If it asks for something: what, in the message's own words." },
    offersForm: { type: "boolean", description: "True when the message holds a link to a form to fill in." },
  },
};

/**
 * `alsoSince` (a date, YYYY-MM-DD) widens the read to every message received
 * on or after that day, viewed or not. "Viewed" on the site does not mean the
 * process has heard of a message: a session that opened it may have ended
 * with no report, and the person may have opened it. A process passes the day
 * of its last read that did report, and drops what it has acted on already.
 */
export function readInbox(input: TaskBase & { alsoSince?: string }): BrowserTask {
  const since = input.alsoSince ? usDate(input.alsoSince) : undefined;
  return {
    kind: "sdi.read_inbox",
    title: "Read the new messages in the SDI Online Inbox",
    goal: since
      ? `Open every message in the person's SDI Online Inbox that has not been viewed yet, and every message received on or after ${since} whether it was viewed or not, and report what each one says. ` +
        "Done means each of those messages was opened and is in your report. If there is none, report an empty list."
      : "Open every message in the person's SDI Online Inbox that has not been viewed yet, and report what each one says. " +
        "Done means every unviewed message was opened and is in your report. If there is none, report an empty list.",
    rules: [
      ...SIGN_IN_RULES,
      "The Inbox list shows for each message whether it was viewed. Open each one that was not, oldest first, and read all of it.",
      ...(since ? [`Open each message received on or after ${since} as well, even if the list shows it as viewed, and report it like the others. It may have been opened before without being reported.`] : []),
      "A message that carries a notice (a Notice of Computation, a notice of determination) is only its cover: open the notice from the message and read it too. The amounts and dates are in the notice.",
      "A message that carries a form to fill in is different: say that it offers the form, and leave the form alone.",
      "Only read. Do not answer a message, do not fill in or send a form, do not file or change anything.",
      "Report amounts and dates exactly as the message states them. Leave a field out when the message does not state it.",
    ],
    context: pick(input.facts, ["login"]),
    files: [],
    startUrl: input.startUrl,
    outcome: outcomes(
      { read: { meaning: `Every ${since ? "message asked for" : "unviewed message"} was opened. \`messages\` holds one entry for each, oldest first; an empty list if there was none.`, required: ["messages"] } },
      { messages: { type: "array", items: INBOX_MESSAGE, description: "One entry for each message you opened." } },
    ),
  };
}

/* ------------------------------------------------------------------ */
/* Look at a claim                                                      */
/* ------------------------------------------------------------------ */

export function checkClaim(input: TaskBase & { program: "DI" | "PFL"; claimId?: string }): BrowserTask {
  const which = input.program === "DI" ? "Disability Insurance" : "Paid Family Leave";
  return {
    kind: "sdi.check_claim",
    title: `Find out where the ${which} claim stands`,
    goal:
      `Find the person's ${which} claim on SDI Online${input.claimId ? ` (Claim ID ${input.claimId})` : ""} and report where it stands: the status the site shows, what EDD decided if it has decided, and the reason if the claim was denied or is held up. ` +
      "Done means you read the claim's status and any notice in the Inbox about a decision on it.",
    rules: [
      ...SIGN_IN_RULES,
      "Read the claim's own page and, if EDD has sent a notice about a decision or a request, read that notice in the Inbox too.",
      "Only read. Do not file a claim, do not send a request, do not change anything.",
      "Give the reason in EDD's words. Do not guess at a reason the site does not state.",
    ],
    context: { ...pick(input.facts, ["login"]), claim: { program: which, claimId: input.claimId ?? "(not known; find it on the account)" } },
    files: [],
    startUrl: input.startUrl,
    outcome: outcomes(
      {
        found: { meaning: "The claim is on the account and you read where it stands.", required: ["claimId", "claimStatus", "decision"] },
        no_claim: { meaning: `No ${which} claim is on the account.` },
      },
      {
        claimId: CLAIM_ID,
        claimStatus: { type: "string", description: "The status words the site shows for the claim." },
        decision: {
          type: "string",
          enum: ["approved", "denied", "more_information_needed", "waiting_for_medical_certification", "pending"],
          description: "approved: EDD found the claim eligible. denied: EDD found it not eligible. more_information_needed: EDD asked the person for something. waiting_for_medical_certification: the doctor's part has not arrived. pending: none of these yet.",
        },
        reason: { type: "string", description: "For a denied or held-up claim: the reason EDD gives, in its words." },
        nextStep: { type: "string", description: "What EDD says the person can do next, if it says: appeal, contact someone, send something." },
        weeklyBenefitAmount: { type: "number", description: "If shown." },
        paidToDate: { type: "number", description: "Total paid so far, if shown." },
        benefitsEndDate: { type: "string", format: "date", description: "The date benefits run to, if shown." },
      },
    ),
  };
}

/* ------------------------------------------------------------------ */
/* Report the delivery on a pregnancy claim                             */
/* ------------------------------------------------------------------ */

export interface Delivery {
  /** YYYY-MM-DD */
  date: string;
  type: "vaginal" | "cesarean";
}

/** `2026-10-26` as `10/26/2026`, the way EDD forms and US letters write dates. */
export function usDate(iso: string): string {
  const [year = "", month = "", day = ""] = iso.split("-");
  return `${month}/${day}/${year}`;
}

export function reportDelivery(input: TaskBase & { claimId?: string; delivery: Delivery; inThePersonsWords?: string }): BrowserTask {
  return {
    kind: "sdi.report_delivery",
    title: "Report the baby's delivery date on the disability claim",
    goal:
      "Tell EDD the date and type of the delivery on the person's pregnancy Disability Insurance claim, so EDD can set the end of the disability period. " +
      "Done means the site confirmed that the request was submitted.",
    rules: [
      ...SIGN_IN_RULES,
      "Use Get Claim Help on the claim, with the request type Report Pregnancy Delivery Date. No other request type will do.",
      `In the explanation, state the delivery date written as ${usDate(input.delivery.date)} and say that it was a ${input.delivery.type === "cesarean" ? "cesarean (C-section)" : "vaginal"} delivery.`,
      "Send the request once. If the claim already shows this delivery date, or a request for it is already there, send nothing and report already_reported.",
      "Do not file a new claim and do not send any other request.",
    ],
    context: {
      ...pick(input.facts, ["login"]),
      claim: { program: "Disability Insurance", claimId: input.claimId ?? "(not known; it is the pregnancy claim on the account)" },
      delivery: { date: usDate(input.delivery.date), type: input.delivery.type === "cesarean" ? "Cesarean section" : "Vaginal delivery", ...(input.inThePersonsWords ? { inThePersonsWords: input.inThePersonsWords } : {}) },
    },
    files: [],
    startUrl: input.startUrl,
    outcome: outcomes(
      {
        reported: { meaning: "The request was submitted in this session and the site confirmed it.", required: ["claimId"] },
        already_reported: { meaning: "The claim already had this delivery reported, so nothing was sent.", required: ["claimId"] },
      },
      { claimId: CLAIM_ID, requestType: { type: "string", description: "The request type you chose, as the site names it." } },
    ),
  };
}

/* ------------------------------------------------------------------ */
/* New mother: move from disability to bonding                          */
/* ------------------------------------------------------------------ */

export function fileNewMotherBonding(input: TaskBase & { diClaimId?: string; bondingStart?: string }): BrowserTask {
  return {
    kind: "sdi.file_new_mother_bonding",
    title: "Apply for Paid Family Leave bonding with the New Mother form",
    goal:
      "The person's pregnancy disability claim has ended and EDD has put the New Mother form (DE 2501FP) in her SDI Online Inbox. Use that form to apply for Paid Family Leave to bond with the baby, as the facts describe. " +
      "Done means the form was submitted and the site showed a confirmation with a receipt number.",
    rules: [
      ...SIGN_IN_RULES,
      "Open the form from the Inbox message DE 2501FP, Paid Family Leave New Mother. Do not start a Paid Family Leave claim from New Claim: that is a different application and would be wrong here.",
      `Bonding begins the day after the disability claim ended${input.bondingStart ? `, which is ${usDate(input.bondingStart)}` : ""}. Where the form offers to start the day after the disability claim, choose that.`,
      "Ask for the full length of bonding the facts name, in one block, unless the facts say otherwise.",
      "If the form will not take the application yet because the leave has not begun, send nothing and report not_yet with the first day it can be filed.",
      "If no New Mother message is in the Inbox, report form_not_available. If a bonding claim for this child is already on the account, report already_filed.",
      "Submit one application. File nothing else.",
    ],
    context: { ...input.facts, disabilityClaim: { claimId: input.diClaimId ?? "(the pregnancy claim on the account)" }, authorizations: STANDARD_AUTHORIZATIONS },
    files: [],
    startUrl: input.startUrl,
    outcome: outcomes(
      {
        filed: { meaning: "The New Mother form was submitted in this session and the confirmation showed a receipt number.", required: ["receiptNumber"] },
        not_yet: { meaning: "The form refused the application because the leave has not begun. Nothing was sent.", required: ["earliestDate"] },
        form_not_available: { meaning: "There is no New Mother (DE 2501FP) message in the Inbox." },
        already_filed: { meaning: "A Paid Family Leave bonding claim for this child is already on the account, so nothing was filed.", required: ["claimId"] },
      },
      {
        receiptNumber: RECEIPT,
        claimId: newClaimId("PFL", "the disability claim's ID"),
        bondingStartDate: { type: "string", format: "date", description: "The first day of bonding leave on the application, if the site shows it." },
        earliestDate: { type: "string", format: "date", description: "With not_yet: the first day the form can be filed, if the site says." },
      },
    ),
  };
}

/* ------------------------------------------------------------------ */
/* A fresh Paid Family Leave bonding claim                              */
/* ------------------------------------------------------------------ */

export function fileBondingClaim(input: TaskBase & { files: TaskFile[] }): BrowserTask {
  return {
    kind: "sdi.file_bonding_claim",
    title: "File a Paid Family Leave bonding claim and send proof of relationship",
    goal:
      "File the person's Paid Family Leave (PFL) claim for bonding with the child described in the facts, and upload a document that proves the person's relationship to the child. " +
      "Done means the application was submitted with a receipt number and a proof document the site took is on the claim.",
    rules: [
      ...SIGN_IN_RULES,
      "This is a new claim: start it from New Claim as Paid Family Leave, bonding. This person did not have a pregnancy disability claim, so the New Mother form does not apply.",
      "Enter the child, the relationship, the leave dates, the employer and the payment details exactly as the facts give them.",
      "The employer is the company the person works for, as on the W-2. A payroll company, an old address, or another business named in the facts is not the employer.",
      "Upload one proof of relationship from the files on hand: the document that itself shows the person as the child's parent, or the placement with the person. Pick the proof type that matches the document. Upload no other file.",
      "If the site refuses a file for its type or size, use another file on hand that proves the same thing. If an upload fails with a site error, try it again.",
      "Submit one application. File no Disability Insurance claim.",
    ],
    context: { ...input.facts, authorizations: STANDARD_AUTHORIZATIONS },
    files: input.files,
    startUrl: input.startUrl,
    outcome: outcomes(
      {
        filed: { meaning: "The application was submitted in this session with a receipt number. Say whether the proof document was uploaded.", required: ["receiptNumber", "proofUploaded"] },
        already_filed: { meaning: "A bonding claim for this child was already on the account, so nothing was filed.", required: ["claimId"] },
      },
      {
        receiptNumber: RECEIPT,
        claimId: newClaimId("PFL", "a disability claim's ID"),
        proofUploaded: { type: "boolean", description: "True when a proof of relationship document was uploaded and the site accepted it." },
        proofFile: { type: "string", description: "The name of the file you uploaded." },
      },
    ),
  };
}

/* ------------------------------------------------------------------ */
/* Answer a request from EDD                                            */
/* ------------------------------------------------------------------ */

export function answerInformationRequest(input: TaskBase & { claimId?: string; program?: "DI" | "PFL" }): BrowserTask {
  return {
    kind: "sdi.answer_information_request",
    title: "Answer EDD's request for more information",
    goal:
      "EDD has asked the person for more information on a claim. Read the request in the SDI Online Inbox, and answer it from the facts. " +
      "Done means your answer was submitted and the site confirmed it.",
    rules: [
      ...SIGN_IN_RULES,
      "Read the whole request first. Answer the way the request says to answer; for most requests that is Get Claim Help on the claim.",
      "Answer each thing the request asks for and nothing else, in a few plain sentences, with the facts that settle it.",
      "If the facts do not hold the answer, send nothing and report missing_information with what EDD asked for.",
      "Send one answer. Do not file a new claim.",
    ],
    context: { ...input.facts, claim: { claimId: input.claimId ?? "(the claim the request is about)" } },
    files: [],
    startUrl: input.startUrl,
    outcome: outcomes(
      {
        answered: { meaning: "An answer was submitted in this session and the site confirmed it.", required: ["whatEddAsked", "whatWasAnswered"] },
        nothing_requested: { meaning: "The Inbox holds no open request for information." },
      },
      {
        claimId: CLAIM_ID,
        whatEddAsked: { type: "string", description: "What EDD asked for, in a sentence." },
        whatWasAnswered: { type: "string", description: "The answer you sent, as you wrote it." },
      },
    ),
  };
}

/* ------------------------------------------------------------------ */
/* Change the address on the profile                                    */
/* ------------------------------------------------------------------ */

export function updateAddress(input: TaskBase): BrowserTask {
  return {
    kind: "sdi.update_address",
    title: "Update the address on the SDI Online profile",
    goal:
      "The person has moved. Change the mailing address and the home address on the SDI Online profile to the new address in the facts. " +
      "Done means the profile shows the new address for both.",
    rules: [
      ...SIGN_IN_RULES,
      "Change both the mailing address and the home (residence) address, unless the facts say the new address is for one of them only.",
      "Keep the unit or apartment number. If the site offers a standardized form of the same address, accept it.",
      "Change nothing else on the profile, and file nothing.",
    ],
    context: pick(input.facts, ["login", "me", "newAddress"]),
    files: [],
    startUrl: input.startUrl,
    outcome: outcomes(
      { updated: { meaning: "The profile now shows the new address.", required: ["mailingAddress", "homeAddress"] } },
      {
        mailingAddress: { type: "string", description: "The mailing address as the profile shows it now, on one line." },
        homeAddress: { type: "string", description: "The home address as the profile shows it now, on one line." },
      },
    ),
  };
}

export const TASK_KINDS = [
  "sdi.file_disability_claim",
  "sdi.read_inbox",
  "sdi.check_claim",
  "sdi.report_delivery",
  "sdi.file_new_mother_bonding",
  "sdi.file_bonding_claim",
  "sdi.answer_information_request",
  "sdi.update_address",
] as const;
export type TaskKind = (typeof TASK_KINDS)[number];

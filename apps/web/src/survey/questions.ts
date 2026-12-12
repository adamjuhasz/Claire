/**
 * The questions a person is asked before a case starts.
 *
 * They are written for someone who is tired, worried and short on time, and
 * who reads at about a fifth-grade level. So each one asks one thing, in
 * short common words, and says why when the reason is not plain. Where a
 * paper can answer, the paper is asked for first: the process needs the
 * paper anyway, and reading it saves typing. Where one answer settles
 * several things, the others are not asked.
 *
 * A question does not write facts. It says what an answer states and what
 * follows from it (`facts`), and the survey keeps the answer as a record.
 * The knowledge store derives the facts from that record.
 *
 * The names of the facts are the ones the EDD process reads.
 */
import type { CaseKind } from "../store.ts";

/** Looks up what is known so far, by a fact's dotted name. */
export type Known = (key: string) => unknown;

export interface Option {
  id: string;
  label: string;
  hint?: string;
}

export interface Part {
  name: string;
  label: string;
  kind: "text" | "date" | "tel" | "email" | "secret";
  /** For a secret: digits only, or anything. */
  digits?: boolean;
  /** For a secret: the fact it is kept under. The page never shows a secret again, so a part that names its fact may be left empty once it is on file, and what is on file stays. */
  fact?: string;
  optional?: boolean;
  hint?: string;
  autocomplete?: string;
  /** For a text part with a few set answers: the answers, to tap in place of typing. */
  options?: string[];
}

export type Field =
  | { type: "choice"; options: Option[] }
  | { type: "multi"; options: Option[]; none: string }
  | { type: "text"; long?: boolean; inputmode?: "tel" | "email" | "numeric"; autocomplete?: string; placeholder?: string }
  | { type: "date" }
  | { type: "secret"; shape: "ssn" | "password" }
  | { type: "group"; parts: Part[] }
  | { type: "doc"; doc: DocKind };

export type DocKind = "id" | "paystub" | "doctor_note" | "bank" | "child_proof";

export type SectionId = "you" | "child" | "work" | "leave" | "doctor" | "pay" | "account";

export const SECTIONS: Record<SectionId, { title: string; blurb: string }> = {
  you: { title: "About you", blurb: "Who you are, so EDD can find you." },
  child: { title: "Your child", blurb: "A few things about the child you are welcoming." },
  work: { title: "Your work", blurb: "Where you work and when you stop." },
  leave: { title: "Your leave", blurb: "When your time off starts." },
  doctor: { title: "Your doctor", blurb: "EDD checks with your doctor." },
  pay: { title: "Getting paid", blurb: "Where EDD should send your money." },
  account: { title: "Your EDD account", blurb: "So we can file for you." },
};

/** What an answer was, as the form sent it. */
export type Answer = string | string[] | Record<string, string>;

export interface Said {
  /** What the answer states outright. */
  stated: Record<string, unknown>;
  /** What follows from the answer without being said. */
  inferred?: Record<string, unknown>;
}

export interface Question {
  id: string;
  section: SectionId;
  /** Which cases ask it. Default: both. */
  kinds?: CaseKind[];
  /** Asked only when this holds. */
  when?: (known: Known) => boolean;
  /** Facts this question is for. When all of them are known already, say from a document, it is not asked. */
  fills?: string[];
  title: string | ((known: Known) => string);
  help?: string;
  /** Shown under "Why we ask". */
  why?: string;
  field: Field;
  /** Something to start the answer from. The person still has to say yes to it. */
  suggest?: (known: Known) => string | undefined;
  facts: (answer: Answer, known: Known) => Said;
  /** May be left empty. */
  optional?: boolean;
}

const yesNo: Option[] = [
  { id: "yes", label: "Yes" },
  { id: "no", label: "No" },
];

const text = (answer: Answer): string => (typeof answer === "string" ? answer.trim() : "");
const parts = (answer: Answer): Record<string, string> => (typeof answer === "object" && !Array.isArray(answer) ? answer : {});
const picked = (answer: Answer): string[] => (Array.isArray(answer) ? answer : typeof answer === "string" && answer ? [answer] : []);
const digits = (value: string): string => value.replace(/\D/g, "");
const has = (known: Known, key: string): boolean => known(key) !== undefined && known(key) !== "";
/** The day after a day, both as YYYY-MM-DD. */
export function dayAfter(day: string): string | undefined {
  const at = Date.parse(`${day.slice(0, 10)}T00:00:00Z`);
  return Number.isNaN(at) ? undefined : new Date(at + 86_400_000).toISOString().slice(0, 10);
}
const firstName = (known: Known): string => {
  const name = known("child.name");
  return typeof name === "string" && name.trim() ? name.trim().split(/\s+/)[0]! : "your child";
};

/** How the money is paid, in the words the process hands to the browser agent. */
const PAYMENT: Record<string, string> = {
  direct_deposit: "Direct deposit",
  debit_card: "Debit card. I have read the fee disclosures and I am fine with them.",
  check: "Mailed checks",
};

export const QUESTIONS: Question[] = [
  /* ---------------------------------------------------------------- */
  /* About you                                                         */
  /* ---------------------------------------------------------------- */
  {
    id: "id_card",
    section: "you",
    title: "Take a photo of your driver's license or state ID",
    help: "We read your name, birthday and address from it. You can fix anything we get wrong.",
    why: "EDD checks who you are. Your ID has what they ask for, so you do not have to type it.",
    field: { type: "doc", doc: "id" },
    facts: () => ({ stated: {} }),
  },
  {
    id: "name",
    section: "you",
    fills: ["me.legalName"],
    title: "What is your full legal name?",
    help: "Write it the way it is on your ID or Social Security card.",
    field: { type: "text", autocomplete: "name" },
    facts: (answer) => ({ stated: { "me.legalName": text(answer) } }),
  },
  {
    id: "birthday",
    section: "you",
    fills: ["me.dateOfBirth"],
    title: "When were you born?",
    field: { type: "date" },
    facts: (answer) => ({ stated: { "me.dateOfBirth": text(answer) } }),
  },
  {
    id: "license",
    section: "you",
    fills: ["me.californiaDriverLicense"],
    title: "What is your California driver's license or ID number?",
    help: "It starts with a letter and has 7 numbers after it.",
    why: "EDD uses it to check who you are. We keep it locked.",
    field: { type: "group", parts: [{ name: "number", label: "License or ID number", kind: "secret", fact: "me.californiaDriverLicense" }] },
    facts: (answer) => ({ stated: { "me.californiaDriverLicense": parts(answer).number?.trim().toUpperCase() ?? "" } }),
  },
  {
    id: "mail_address",
    section: "you",
    fills: ["me.mailingAddress"],
    title: "Where do you get your mail?",
    help: "Street, apartment, city, state and ZIP code.",
    field: { type: "text", autocomplete: "street-address", placeholder: "1420 Larkspur Ave, Apt 3, Oakland, CA 94610" },
    facts: (answer) => ({ stated: { "me.mailingAddress": text(answer) } }),
  },
  {
    id: "live_there",
    section: "you",
    kinds: ["maternity"],
    title: (known) => `Do you live at ${String(known("me.mailingAddress") ?? "the address where you get mail")}?`,
    field: { type: "choice", options: yesNo },
    facts: (answer) => ({ stated: { "me.homeAddressSameAsMailing": text(answer) === "yes" } }),
  },
  {
    id: "home_address",
    section: "you",
    kinds: ["maternity"],
    when: (known) => known("me.homeAddressSameAsMailing") === false,
    title: "Where do you live?",
    help: "Street, apartment, city, state and ZIP code.",
    field: { type: "text", autocomplete: "street-address" },
    facts: (answer) => ({ stated: { "me.homeAddress": text(answer) } }),
  },
  {
    id: "ssn",
    section: "you",
    title: "What is your Social Security number?",
    why: "EDD looks up your past pay with this number. That is how they work out how much to pay you. We keep it locked and show only the last 4 numbers.",
    field: { type: "secret", shape: "ssn" },
    facts: (answer) => {
      const number = digits(text(answer));
      return { stated: { "me.socialSecurityNumber": `${number.slice(0, 3)}-${number.slice(3, 5)}-${number.slice(5)}` } };
    },
  },
  {
    id: "phone",
    section: "you",
    title: "What is your cell phone number?",
    help: "EDD may call or text you about your claim.",
    field: { type: "text", inputmode: "tel", autocomplete: "tel", placeholder: "510 555 0118" },
    facts: (answer) => ({ stated: { "me.cellPhone": digits(text(answer)) } }),
  },
  {
    id: "other_names",
    section: "you",
    title: "Have you ever used a different last name?",
    help: "For example, a name from before you got married.",
    field: { type: "choice", options: yesNo },
    facts: (answer) => (text(answer) === "no" ? { stated: { "me.usedOtherLastNames": false }, inferred: { "me.otherLastNamesUsed": [] } } : { stated: { "me.usedOtherLastNames": true } }),
  },
  {
    id: "other_names_list",
    section: "you",
    when: (known) => known("me.usedOtherLastNames") === true,
    title: "What other last names have you used?",
    help: "If there is more than one, put a comma between them.",
    field: { type: "text" },
    facts: (answer) => ({
      stated: {
        "me.otherLastNamesUsed": text(answer)
          .split(",")
          .map((name) => name.trim())
          .filter(Boolean),
      },
    }),
  },
  {
    id: "gender",
    section: "you",
    kinds: ["maternity"],
    title: "What gender should we put on your EDD form?",
    why: "The EDD form asks. Pick the one that fits you best.",
    field: {
      type: "choice",
      options: [
        { id: "Female", label: "Female" },
        { id: "Male", label: "Male" },
        { id: "Nonbinary", label: "Nonbinary" },
      ],
    },
    facts: (answer) => ({ stated: { "me.genderIdentity": text(answer) } }),
  },

  /* ---------------------------------------------------------------- */
  /* Your child (paternity and partner cases)                          */
  /* ---------------------------------------------------------------- */
  {
    id: "child_how",
    section: "child",
    kinds: ["bonding"],
    title: "How is your child joining your family?",
    field: {
      type: "choice",
      options: [
        { id: "birth", label: "Birth", hint: "My partner or I had the baby" },
        { id: "adoption", label: "Adoption" },
        { id: "foster", label: "Foster care" },
      ],
    },
    facts: (answer) => ({
      stated: { "child.joinedBy": text(answer) },
      inferred: { "child.relationship": text(answer) === "foster" ? "Foster child" : text(answer) === "adoption" ? "Adopted child" : "My biological child" },
    }),
  },
  {
    id: "child_proof",
    section: "child",
    kinds: ["bonding"],
    title: "Take a photo of a paper that shows this is your child",
    help: "A birth certificate, a hospital birth record, or adoption or foster papers all work.",
    why: "EDD needs proof before they pay bonding leave. We send them this paper with your claim.",
    field: { type: "doc", doc: "child_proof" },
    facts: () => ({ stated: {} }),
  },
  {
    id: "child_name",
    section: "child",
    kinds: ["bonding"],
    fills: ["child.name"],
    title: "What is your child's full name?",
    field: { type: "text" },
    facts: (answer) => ({ stated: { "child.name": text(answer) } }),
  },
  {
    id: "child_birthday",
    section: "child",
    kinds: ["bonding"],
    fills: ["child.dateOfBirth"],
    title: (known) => `When was ${firstName(known)} born?`,
    field: { type: "date" },
    facts: (answer) => ({ stated: { "child.dateOfBirth": text(answer) } }),
  },
  {
    id: "child_placed",
    section: "child",
    kinds: ["bonding"],
    when: (known) => known("child.joinedBy") === "adoption" || known("child.joinedBy") === "foster",
    title: (known) => `What day did ${firstName(known)} come to live with you?`,
    field: { type: "date" },
    facts: (answer) => ({ stated: { "child.placedWithMeOn": text(answer) } }),
  },
  {
    id: "child_gender",
    section: "child",
    kinds: ["bonding"],
    fills: ["child.gender"],
    title: (known) => `Is ${firstName(known)} a boy or a girl?`,
    why: "The EDD form asks.",
    field: {
      type: "choice",
      options: [
        { id: "Male", label: "Boy" },
        { id: "Female", label: "Girl" },
      ],
    },
    facts: (answer) => ({ stated: { "child.gender": text(answer) } }),
  },
  {
    id: "child_home",
    section: "child",
    kinds: ["bonding"],
    title: (known) => `Does ${firstName(known)} live with you?`,
    field: { type: "choice", options: yesNo },
    facts: (answer) => ({ stated: { "child.livesWithMe": text(answer) === "yes" } }),
  },
  {
    id: "child_ssn",
    section: "child",
    kinds: ["bonding"],
    title: (known) => `Does ${firstName(known)} have a Social Security number yet?`,
    help: "Most new babies do not have one yet. That is fine.",
    field: {
      type: "choice",
      options: [
        { id: "no", label: "Not yet" },
        { id: "yes", label: "Yes" },
      ],
    },
    facts: (answer) => (text(answer) === "yes" ? { stated: { "child.hasSocialSecurityNumber": true } } : { stated: { "child.hasSocialSecurityNumber": false }, inferred: { "child.socialSecurityNumber": "Not issued yet" } }),
  },
  {
    id: "child_ssn_number",
    section: "child",
    kinds: ["bonding"],
    when: (known) => known("child.hasSocialSecurityNumber") === true,
    title: (known) => `What is ${firstName(known)}'s Social Security number?`,
    field: { type: "secret", shape: "ssn" },
    facts: (answer) => {
      const number = digits(text(answer));
      return { stated: { "child.socialSecurityNumber": `${number.slice(0, 3)}-${number.slice(3, 5)}-${number.slice(5)}` } };
    },
  },

  /* ---------------------------------------------------------------- */
  /* Your work                                                         */
  /* ---------------------------------------------------------------- */
  {
    id: "paystub",
    section: "work",
    title: "Take a photo of a pay stub",
    help: "Any pay stub from your job will do. We read the name and address of where you work.",
    why: "EDD asks for the exact name and address of your job. Your pay stub has both.",
    field: { type: "doc", doc: "paystub" },
    facts: () => ({ stated: {} }),
  },
  {
    id: "employer",
    section: "work",
    fills: ["work.employer.name", "work.employer.address"],
    title: "Where do you work?",
    field: {
      type: "group",
      parts: [
        { name: "name", label: "Name of the company", kind: "text", autocomplete: "organization" },
        { name: "address", label: "Its address", kind: "text", hint: "Street, city, state and ZIP code" },
      ],
    },
    facts: (answer) => ({ stated: { "work.employer.name": parts(answer).name?.trim() ?? "", "work.employer.address": parts(answer).address?.trim() ?? "" } }),
  },
  {
    id: "employer_phone",
    section: "work",
    title: (known) => `What is the phone number for ${String(known("work.employer.name") ?? "your job")}?`,
    help: "The main office or HR number. EDD may call to check your last day.",
    field: { type: "text", inputmode: "tel", placeholder: "510 555 0100" },
    facts: (answer) => ({ stated: { "work.employer.phone": digits(text(answer)) } }),
  },
  {
    id: "job",
    section: "work",
    title: "What is your job?",
    help: "For example: cashier, nurse, office manager.",
    field: { type: "text", autocomplete: "organization-title" },
    facts: (answer) => ({ stated: { "work.occupation": text(answer) } }),
  },
  {
    id: "duties",
    section: "work",
    kinds: ["maternity"],
    title: "What do you do on a normal day at work?",
    help: "One or two short lines. Say if you stand, lift or sit most of the day.",
    why: "Your doctor tells EDD why you cannot do your job right now. This helps EDD see it.",
    field: { type: "text", long: true },
    facts: (answer) => ({ stated: { "work.duties": text(answer) } }),
  },
  {
    id: "work_kind",
    section: "work",
    title: "Do any of these fit you?",
    help: "Pick all that fit.",
    field: {
      type: "multi",
      none: "None of these",
      options: [
        { id: "self", label: "I work for myself" },
        { id: "state", label: "I work for the State of California" },
        { id: "many", label: "I have more than one job" },
      ],
    },
    // One answer, three facts.
    facts: (answer) => ({
      stated: { "work.selfEmployed": picked(answer).includes("self"), "work.stateGovernmentEmployee": picked(answer).includes("state"), "work.onlyOneEmployer": !picked(answer).includes("many") },
    }),
  },
  {
    id: "other_jobs",
    section: "work",
    when: (known) => known("work.onlyOneEmployer") === false,
    title: "What are your other jobs?",
    help: "Write the name of each company and the last day you worked there.",
    field: { type: "text", long: true },
    facts: (answer) => ({ stated: { "work.otherJobs": text(answer) } }),
  },
  {
    id: "last_day",
    section: "work",
    title: "What was your last day at work?",
    help: "If you are still working, pick the last day you plan to work.",
    field: { type: "date" },
    // The last day at the job is the last day worked for the claim too.
    facts: (answer) => ({ stated: { "leave.lastDayWorked": text(answer) }, inferred: { "work.employer.lastDayWorked": text(answer) } }),
  },
  {
    id: "pay_while_out",
    section: "work",
    title: "Will your job pay you while you are out?",
    help: "Sick pay and vacation pay count.",
    field: {
      type: "choice",
      options: [
        { id: "none", label: "No", hint: "No sick pay, no vacation pay" },
        { id: "some", label: "Yes", hint: "Sick pay, vacation pay or something else" },
        { id: "unsure", label: "I am not sure" },
      ],
    },
    facts: (answer) => ({
      stated: {
        "leave.payFromEmployerDuringLeave":
          text(answer) === "none" ? "None. No sick pay, vacation pay or other wages while I am out." : text(answer) === "some" ? "Yes. I will get sick pay, vacation pay or other pay from my job while I am out." : "I am not sure yet.",
      },
    }),
  },
  {
    id: "pay_detail",
    section: "work",
    when: (known) => typeof known("leave.payFromEmployerDuringLeave") === "string" && String(known("leave.payFromEmployerDuringLeave")).startsWith("Yes"),
    title: "What will your job pay you?",
    help: "For example: 2 weeks of sick pay, then nothing.",
    field: { type: "text", long: true },
    facts: (answer) => ({ stated: { "leave.payFromEmployerDetail": text(answer) } }),
  },
  {
    id: "share",
    section: "work",
    title: "Is it OK for EDD to tell your job about your claim?",
    help: "EDD tells your job that you filed and the dates. Most people say yes.",
    field: { type: "choice", options: yesNo },
    facts: (answer) => ({ stated: { "work.okToShareClaimInfoWithEmployer": text(answer) === "yes" } }),
  },

  /* ---------------------------------------------------------------- */
  /* Your leave                                                        */
  /* ---------------------------------------------------------------- */
  // The note comes first: it often has the due date and the first day off, and then those are not asked.
  {
    id: "doctor_note",
    section: "leave",
    kinds: ["maternity"],
    title: "Do you have a note from your doctor about your leave?",
    help: "If you do, take a photo of it. We read your doctor's name and the dates. If you do not have one, skip this.",
    field: { type: "doc", doc: "doctor_note" },
    optional: true,
    facts: () => ({ stated: {} }),
  },
  {
    id: "due",
    section: "leave",
    kinds: ["maternity"],
    fills: ["leave.babyDueDate"],
    title: "When is your baby due?",
    help: "If your baby is already here, pick the due date your doctor gave you.",
    field: { type: "date" },
    facts: (answer) => ({ stated: { "leave.babyDueDate": text(answer) }, inferred: { "leave.reason": "Pregnancy. My doctor took me off work before the birth." } }),
  },
  {
    id: "off_work",
    section: "leave",
    kinds: ["maternity"],
    fills: ["leave.firstDayUnableToWork"],
    title: "What is the first day your doctor says you cannot work?",
    help: "Most times this is the day after your last day at work.",
    field: { type: "date" },
    suggest: (known) => (typeof known("leave.lastDayWorked") === "string" ? dayAfter(String(known("leave.lastDayWorked"))) : undefined),
    facts: (answer) => ({ stated: { "leave.firstDayUnableToWork": text(answer) } }),
  },
  {
    id: "worked_since",
    section: "leave",
    kinds: ["maternity"],
    title: "Have you worked at all since that day?",
    field: {
      type: "choice",
      options: [
        { id: "no", label: "No" },
        { id: "yes", label: "Yes, I worked some" },
      ],
    },
    // One answer, two facts.
    facts: (answer) => ({ stated: { "leave.workedAnyDaysSinceLeaveBegan": text(answer) === "yes" }, inferred: { "leave.recoveredOrBackAtWork": text(answer) === "yes" } }),
  },
  {
    id: "bond_start",
    section: "leave",
    kinds: ["bonding"],
    title: "What day do you want your leave to start?",
    help: "You can take up to 8 weeks. It has to be in the first year with your child.",
    field: { type: "date" },
    facts: (answer) => ({ stated: { "leave.firstDayOfBondingLeave": text(answer) }, inferred: { "leave.firstDayOfBondingLeaveIso": text(answer) } }),
  },
  {
    id: "bond_plan",
    section: "leave",
    kinds: ["bonding"],
    title: "How do you want to take your 8 weeks?",
    field: {
      type: "choice",
      options: [
        { id: "block", label: "All at once", hint: "8 weeks in a row, with no work" },
        { id: "split", label: "In pieces", hint: "Some weeks now, some later" },
      ],
    },
    facts: (answer) => ({
      stated: { "leave.plan": text(answer) === "block" ? "The full 8 weeks in one block. I have not gone back to work and I am not working at all during the leave." : "I want to take the 8 weeks in pieces, not all at once." },
    }),
  },
  {
    id: "bond_other",
    section: "leave",
    kinds: ["bonding"],
    title: (known) => `Is anyone else taking paid bonding leave for ${firstName(known)} right now?`,
    help: "For example, the other parent, in the same weeks as you.",
    field: { type: "choice", options: yesNo },
    facts: (answer) => ({ stated: { "leave.anyoneElseTakingBondingLeaveForThisChildNow": text(answer) === "yes" } }),
  },
  {
    id: "special",
    section: "leave",
    title: "Do any of these fit you right now?",
    help: "Pick all that fit. For most people, none of them do.",
    why: "The EDD form asks each of these. One answer here covers all of them.",
    field: {
      type: "multi",
      none: "None of these",
      options: [
        { id: "job", label: "My job caused the reason I am off work" },
        { id: "comp", label: "I have a workers' comp claim" },
        { id: "recovery", label: "I am staying in an alcohol or drug recovery home" },
        { id: "custody", label: "I am in jail or in custody" },
      ],
    },
    // One answer, four facts.
    facts: (answer) => ({
      stated: {
        "leave.causedByJob": picked(answer).includes("job"),
        "leave.workersCompClaim": picked(answer).includes("comp"),
        "leave.inAlcoholOrDrugRecoveryHome": picked(answer).includes("recovery"),
        "leave.inCustody": picked(answer).includes("custody"),
      },
    }),
  },
  {
    id: "after_birth",
    section: "leave",
    kinds: ["maternity"],
    title: "After you heal from the birth, do you want more paid time at home with your baby?",
    help: "This is called bonding leave. It is up to 8 more weeks of pay. We set it up so there is no gap.",
    field: {
      type: "choice",
      options: [
        { id: "yes", label: "Yes", hint: "All 8 weeks, right after my recovery" },
        { id: "no", label: "No", hint: "I will go back to work" },
        { id: "unsure", label: "I am not sure yet", hint: "We will ask again later" },
      ],
    },
    facts: (answer) =>
      text(answer) === "no"
        ? { stated: { "plansAfterTheBirth.wantsBonding": false } }
        : {
            stated: { "plansAfterTheBirth.wantsBonding": text(answer) === "yes" ? true : "undecided" },
            inferred:
              text(answer) === "yes"
                ? {
                    "plansAfterTheBirth.bonding": "The full 8 weeks of Paid Family Leave in one block, starting the day after my disability ends. I will not work at all during it.",
                    "plansAfterTheBirth.payment": "Same payment method as the disability claim.",
                  }
                : {},
          },
  },

  /* ---------------------------------------------------------------- */
  /* Your doctor                                                       */
  /* ---------------------------------------------------------------- */
  {
    id: "doctor",
    section: "doctor",
    kinds: ["maternity"],
    fills: ["doctor.name", "doctor.phone"],
    title: "Who is your doctor?",
    help: "The doctor or midwife who is caring for you in this pregnancy.",
    why: "EDD sends your doctor a short form. Your doctor fills it in to say you need the time off.",
    field: {
      type: "group",
      parts: [
        { name: "name", label: "Doctor's name", kind: "text" },
        { name: "phone", label: "Office phone number", kind: "tel" },
        { name: "practice", label: "Name and address of the office", kind: "text", optional: true, hint: "It is OK to leave this empty" },
      ],
    },
    facts: (answer) => {
      const given = parts(answer);
      return { stated: { "doctor.name": given.name?.trim() ?? "", "doctor.phone": digits(given.phone ?? ""), ...(given.practice?.trim() ? { "doctor.practice": given.practice.trim() } : {}) } };
    },
  },

  /* ---------------------------------------------------------------- */
  /* Getting paid                                                      */
  /* ---------------------------------------------------------------- */
  {
    id: "pay_how",
    section: "pay",
    title: "How do you want to get your money?",
    field: {
      type: "choice",
      options: [
        { id: "direct_deposit", label: "Into my bank account", hint: "The fastest way" },
        { id: "debit_card", label: "On a debit card from EDD", hint: "EDD mails you a card" },
        { id: "check", label: "A check in the mail", hint: "The slowest way" },
      ],
    },
    facts: (answer) => ({ stated: { "payment.method": PAYMENT[text(answer)] ?? PAYMENT.check! } }),
  },
  {
    id: "bank_paper",
    section: "pay",
    when: (known) => known("payment.method") === PAYMENT.direct_deposit,
    title: "Take a photo of a check, or of a bank paper that shows your account",
    help: "We read the two numbers EDD needs. A blank check works best. Write VOID on it first if you like.",
    field: { type: "doc", doc: "bank" },
    facts: () => ({ stated: {} }),
  },
  {
    id: "bank",
    section: "pay",
    when: (known) => known("payment.method") === PAYMENT.direct_deposit,
    fills: ["payment.routingNumber", "payment.accountNumber", "payment.accountType"],
    title: "What is your bank account?",
    help: "Both numbers are at the bottom of a check. Your bank's app shows them too.",
    why: "EDD sends your pay straight to this account. We keep the numbers locked.",
    field: {
      type: "group",
      parts: [
        { name: "routing", label: "Routing number (9 numbers)", kind: "secret", digits: true, fact: "payment.routingNumber" },
        { name: "account", label: "Account number", kind: "secret", digits: true, fact: "payment.accountNumber" },
        { name: "type", label: "What kind of account is it?", kind: "text", options: ["Checking", "Savings"] },
      ],
    },
    facts: (answer) => {
      const given = parts(answer);
      return { stated: { "payment.routingNumber": digits(given.routing ?? ""), "payment.accountNumber": digits(given.account ?? ""), "payment.accountType": /sav/i.test(given.type ?? "") ? "Savings" : "Checking" } };
    },
  },

  /* ---------------------------------------------------------------- */
  /* Your EDD account                                                  */
  /* ---------------------------------------------------------------- */
  {
    id: "account",
    section: "account",
    title: "Do you have a myEDD account?",
    help: "myEDD is the website of EDD, the state office that pays your leave. If you never made an account there, pick No.",
    field: {
      type: "choice",
      options: [
        { id: "registered", label: "Yes, and I know my password" },
        { id: "password_forgotten", label: "Yes, but I forgot my password" },
        { id: "none", label: "No", hint: "We will make one for you" },
      ],
    },
    facts: (answer) => ({ stated: { "account.state": text(answer) }, inferred: { "login.site": "myEDD" } }),
  },
  {
    id: "login",
    section: "account",
    when: (known) => known("account.state") === "registered",
    title: "What do you use to sign in to myEDD?",
    why: "We sign in for you to file your claim and to check on it. We keep your password locked. EDD may send you a code by email when we sign in. We will ask you for it.",
    field: {
      type: "group",
      parts: [
        { name: "email", label: "Email", kind: "email", autocomplete: "off" },
        { name: "password", label: "myEDD password", kind: "secret", autocomplete: "off", fact: "login.password" },
      ],
    },
    facts: (answer) => ({ stated: { "login.email": parts(answer).email?.trim().toLowerCase() ?? "", "login.password": parts(answer).password ?? "" } }),
  },
  {
    id: "login_email",
    section: "account",
    when: (known) => known("account.state") === "none" || known("account.state") === "password_forgotten",
    title: (known) => (known("account.state") === "none" ? "What email should we use for your new myEDD account?" : "What email is your myEDD account under?"),
    help: "EDD sends codes and letters to this email. Use one you check.",
    field: { type: "text", inputmode: "email", autocomplete: "email" },
    suggest: (known) => (typeof known("contact.email") === "string" ? String(known("contact.email")) : undefined),
    facts: (answer) => ({ stated: { "login.email": text(answer).toLowerCase() } }),
  },
  {
    id: "security",
    section: "account",
    when: (known) => known("account.state") === "registered",
    optional: true,
    title: "Does myEDD ask you a security question?",
    help: "If it does, write the question and your answer. If you are not sure, leave this empty.",
    field: {
      type: "group",
      parts: [
        { name: "question", label: "The question", kind: "text", optional: true },
        { name: "answer", label: "Your answer", kind: "secret", optional: true, fact: "login.securityAnswer" },
      ],
    },
    facts: (answer) => {
      const given = parts(answer);
      return given.question?.trim() && given.answer ? { stated: { "login.securityQuestion": given.question.trim(), "login.securityAnswer": given.answer } } : { stated: {} };
    },
  },
];

const BY_ID = new Map(QUESTIONS.map((question) => [question.id, question]));

export const question = (id: string): Question | undefined => BY_ID.get(id);

/** The questions a case of this kind can be asked, in order. */
export const questionsFor = (kind: CaseKind): Question[] => QUESTIONS.filter((each) => !each.kinds || each.kinds.includes(kind));

/** The sections a case of this kind goes through, in order. */
export function sectionsFor(kind: CaseKind): SectionId[] {
  const seen: SectionId[] = [];
  for (const each of questionsFor(kind)) if (!seen.includes(each.section)) seen.push(each.section);
  return seen;
}

export const titleOf = (each: Question, known: Known): string => (typeof each.title === "function" ? each.title(known) : each.title);

export { has };

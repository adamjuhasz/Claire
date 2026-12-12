/**
 * Where a case stands, for the person whose case it is.
 *
 * The process keeps its own exact history: runs, tasks, timers, notices. A
 * person does not want that. They want to know three things: where things
 * are, what happens next, and whether anyone is waiting on them. This reads
 * the history and says those three things in plain words, as a short row of
 * stages with one of them marked as "now".
 *
 * It only reads. What it shows comes from what the process told the person
 * (each message has a kind), from facts in the knowledge store, and from the
 * state of the runs.
 */
import type { RunInfo } from "@claire/workflow";
import type { Case, Message } from "./store.ts";
import type { Known } from "./survey/questions.ts";

export type StageState = "done" | "now" | "next";

export interface Stage {
  id: string;
  title: string;
  state: StageState;
  /** A line under the title: what happened, or what will. */
  note?: string;
  /** When it was done, as an ISO time. */
  at?: string;
}

/** `calm`: nothing to do but wait. `you`: waiting on the person. `good`: a yes from EDD. `care`: something went wrong and a person is on it. */
export type Tone = "calm" | "you" | "good" | "care";

export interface Open {
  id: string;
  kind: string;
  question: string;
  /** A code or a link EDD sent: it runs out in minutes. */
  urgent: boolean;
}

export interface CaseView {
  headline: string;
  detail: string;
  tone: Tone;
  /** A rough share of the way through, 0 to 100. */
  percent: number;
  stages: Stage[];
  /** What a browser session is doing for the case right now. */
  doing?: string;
  questions: Open[];
  /** Money EDD has said it will pay, a week. */
  weekly?: number;
  /** The day EDD is likely to have decided by. */
  decisionBy?: string;
  /** The person can say the baby is here. */
  canReportBirth: boolean;
  ended: boolean;
}

/** What a browser task is doing, in words for the person. */
export const DOING: Record<string, string> = {
  "file-disability-claim": "Filling in your claim on EDD's website",
  "read-inbox": "Reading your EDD inbox",
  "check-di-claim": "Checking on your claim",
  "check-pfl-claim": "Checking on your bonding claim",
  "report-delivery": "Telling EDD your baby is here",
  "answer-information-request": "Answering a question from EDD",
  "file-new-mother-bonding": "Filing your bonding claim",
  "file-bonding-claim": "Filing your bonding claim",
  "update-address": "Updating your address with EDD",
};

/** What a recorded session was for, as the title of its video. */
export const VIDEO_TITLE: Record<string, string> = {
  "file-disability-claim": "Filing your disability claim",
  "read-inbox": "Reading your EDD inbox",
  "check-di-claim": "Checking on your disability claim",
  "check-pfl-claim": "Checking on your bonding claim",
  "report-delivery": "Telling EDD your baby is here",
  "answer-information-request": "Answering a question from EDD",
  "file-new-mother-bonding": "Filing your bonding claim",
  "file-bonding-claim": "Filing your bonding claim",
  "update-address": "Updating your address",
};

const DECISION_DAYS = 14;
const money = (amount: number): string => `$${amount.toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
const addDays = (iso: string, days: number): string => new Date(Date.parse(iso) + days * 86_400_000).toISOString();
const number = (value: unknown): number | undefined => (typeof value === "number" && Number.isFinite(value) ? value : typeof value === "string" && value.trim() && Number.isFinite(Number(value.replace(/[$,]/g, ""))) ? Number(value.replace(/[$,]/g, "")) : undefined);

export interface ProgressInput {
  case: Case;
  known: Known;
  messages: Message[];
  runs: RunInfo[];
  questions: Open[];
  /** Labels of the browser sessions running for the case now. */
  working: string[];
  /** An operator has been asked to look at something. */
  needsReview: boolean;
}

export function caseView(input: ProgressInput): CaseView {
  const { known, messages, runs } = input;
  const told = (...kinds: string[]): Message | undefined => messages.find((message) => kinds.includes(message.kind));
  const maternity = input.case.kind === "maternity";

  const filed = told(maternity ? "disability_filed" : "bonding_filed", "disability_already_filed");
  const approved = told(maternity ? "disability_approved" : "bonding_approved");
  const denied = told("denied");
  const bondingPay = number(known("claim.pfl.weeklyBenefitAmount"));
  const weekly = maternity ? number(known("claim.di.weeklyBenefitAmount")) : bondingPay;
  const wantsBonding = known("plansAfterTheBirth.wantsBonding") !== false;

  const list: Array<{ id: string; title: string; done?: Message | boolean; note?: string; doneNote?: string }> = [];
  list.push({ id: "ready", title: "We have what we need", done: true, doneNote: "Thank you. You do not have to fill in any EDD forms." });
  if (maternity) {
    list.push({ id: "filed", title: "Your claim goes to EDD", done: filed ?? known("claim.di.claimId") !== undefined, note: "We fill in the form on EDD's website for you.", doneNote: "Your claim is filed." });
    list.push({
      id: "decided",
      title: "EDD says yes",
      done: approved ?? known("claim.di.decision") === "approved",
      note: `EDD most often decides in about ${DECISION_DAYS} days. We check for you.`,
      doneNote: weekly ? `Approved. You get ${money(weekly)} a week.` : "Approved.",
    });
    // Done when EDD has been told, not when we were: between the two, a browser session is still at work.
    list.push({ id: "born", title: "Your baby arrives", done: told("delivery_reported") ?? false, note: known("baby.dateOfBirth") !== undefined ? "Congratulations. We are telling EDD your baby is here." : "Tell us when your baby is born. We let EDD know.", doneNote: "Congratulations. EDD knows your baby is here." });
    list.push({ id: "healed", title: "Your recovery pay ends", done: told("disability_ended") ?? known("claim.di.ended") === true, note: "Your doctor sets this day. It is most often 6 to 8 weeks after the birth.", doneNote: "Your recovery pay has ended." });
    if (wantsBonding) {
      list.push({ id: "bond_filed", title: "We ask for your bonding pay", done: told("bonding_filed") ?? false, note: "We file this the day your recovery pay ends, so there is no gap.", doneNote: "Your bonding claim is filed." });
      list.push({ id: "bond_ok", title: "EDD says yes to bonding pay", done: told("bonding_approved") ?? known("claim.pfl.decision") === "approved", note: "Up to 8 weeks of pay while you are home with your baby.", doneNote: "Approved. You are all set." });
    }
  } else {
    list.push({ id: "filed", title: "Your claim goes to EDD", done: filed ?? known("claim.pfl.claimId") !== undefined, note: "We fill in the form on EDD's website for you, on the day your leave starts.", doneNote: "Your claim is filed." });
    list.push({ id: "decided", title: "EDD says yes", done: approved ?? known("claim.pfl.decision") === "approved", note: `EDD most often decides in about ${DECISION_DAYS} days. We check for you.`, doneNote: weekly ? `Approved. You get ${money(weekly)} a week.` : "Approved. You are all set." });
  }

  // A stage counts as done when a later one is: a message may have been missed. The birth is the one that
  // says nothing of the stages before it, for a baby can come before EDD has decided.
  let seenDone = false;
  const doneFlags = list.map(() => false);
  for (let i = list.length - 1; i >= 0; i--) {
    if (list[i]!.done && list[i]!.id !== "born") seenDone = true;
    doneFlags[i] = seenDone || Boolean(list[i]!.done);
  }
  const nowAt = doneFlags.indexOf(false);
  const stages: Stage[] = list.map((each, i) => ({
    id: each.id,
    title: each.title,
    state: doneFlags[i] ? "done" : i === nowAt ? "now" : "next",
    note: doneFlags[i] ? each.doneNote : each.note,
    at: typeof each.done === "object" ? each.done.at : undefined,
  }));
  const now = nowAt < 0 ? undefined : list[nowAt]!.id;
  const ended = runs.length > 0 && runs.every((run) => run.status !== "running");
  const failed = runs.some((run) => run.status === "failed");
  const doing = input.working.map((label) => DOING[label]).find(Boolean) ?? (input.working.length ? "Working on EDD's website" : undefined);
  const decisionBy = filed && now === "decided" ? addDays(filed.at, DECISION_DAYS) : undefined;
  const urgent = input.questions.find((question) => question.urgent);

  let tone: Tone = "calm";
  let headline = "";
  let detail = "";
  if (now === undefined) {
    tone = "good";
    headline = maternity && wantsBonding ? "You are all set. Your bonding pay is approved." : "You are all set. Your claim is approved.";
    // The pay that runs now. Once recovery pay has ended that is the bonding pay, which EDD may set at another amount.
    const pay = maternity && wantsBonding ? bondingPay : weekly;
    detail = pay ? `EDD pays you ${money(pay)} a week. There is nothing more you need to do.` : "There is nothing more you need to do.";
  } else if (now === "filed") {
    headline = doing ? "We are filing your claim right now." : "We are getting your claim ready.";
    detail = doing ? "This takes a few minutes. You can watch a video of it when it is done." : maternity ? "We file it on EDD's website for you. You do not have to do a thing." : "We file it on the day your leave starts. You do not have to do a thing.";
  } else if (now === "decided") {
    headline = "Your claim is with EDD.";
    detail = `EDD most often decides in about ${DECISION_DAYS} days. We check every day and tell you as soon as we hear.`;
  } else if (now === "born") {
    tone = "good";
    headline = weekly ? `Good news. EDD approved your claim. You get ${money(weekly)} a week.` : "Good news. EDD approved your claim.";
    detail = "When your baby is born, tell us here. We let EDD know for you.";
  } else if (now === "healed") {
    headline = "EDD knows your baby is here.";
    detail = "Your recovery pay keeps coming until the day your doctor sets. Rest. We are watching your claim.";
  } else if (now === "bond_filed") {
    headline = "Next up: your bonding pay.";
    detail = "We file for it as soon as EDD opens the form, so your pay does not stop.";
  } else if (now === "bond_ok") {
    headline = "Your bonding claim is with EDD.";
    detail = "We check every day and tell you as soon as we hear.";
  }
  if (denied) {
    tone = "care";
    headline = "EDD said no to this claim.";
    detail = "This can often be fixed. A person on our team is looking at it and will write to you here.";
  } else if (failed || (input.needsReview && !doing)) {
    tone = "care";
    headline = "We hit a snag, and a person on our team is on it.";
    detail = "You do not need to do anything right now. We will write to you here.";
  } else if (ended && now !== undefined) {
    // The work has stopped short of the end, and nobody is on it now. The page must not go on saying that we are at it.
    tone = "care";
    headline = "We stopped before this case was done.";
    detail = "Nothing more is under way. The messages below say how far it got.";
  }
  if (urgent) {
    tone = "you";
    headline = "EDD sent you a code. We need it to sign in.";
    detail = "Look in your email or texts for a message from EDD. The code works for a few minutes.";
  } else if (input.questions.length && tone !== "care") {
    tone = "you";
    headline = input.questions.length === 1 ? "We have one question for you." : `We have ${input.questions.length} questions for you.`;
    detail = "Your case waits until you answer. It takes a minute.";
  }

  const settled = doneFlags.filter(Boolean).length;
  const percent = Math.round(((settled + (nowAt < 0 ? 0 : 0.4)) / list.length) * 100);
  return {
    headline,
    detail,
    tone,
    percent: Math.min(100, percent),
    stages,
    doing,
    questions: input.questions,
    weekly,
    decisionBy,
    canReportBirth: maternity && !ended && doneFlags[list.findIndex((each) => each.id === "filed")] === true && known("baby.dateOfBirth") === undefined && !told("delivery_reported"),
    ended,
  };
}

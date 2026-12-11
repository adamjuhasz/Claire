/**
 * What the person is told, and when. The words are fixed here so that every
 * person gets the same facts at the same point: receipt numbers, amounts,
 * dates, and what is still theirs to do.
 */
import type { TaskOutcome } from "@claire/browser-task";
import { figures } from "@claire/edd-rules";
import { NoValueInForce, valueOn, type Param } from "@claire/leave-rules";
import type { InboxMessage } from "./notices.ts";
import type { Delivery } from "./tasks.ts";
import { dollars, longDate } from "./time.ts";

const claimLine = (claimId: string | undefined): string => (claimId ? ` Claim ID: ${claimId}.` : "");

/**
 * A figure of EDD's rules as it stood on `day`, from the rule records. No
 * number is written into these messages. Where the records hold no value for
 * that day, the sentence is said without the number rather than with a guess.
 */
function figure(param: Param, day: string | undefined): number | undefined {
  if (!day) return undefined;
  try {
    return valueOn(param, day);
  } catch (error) {
    if (error instanceof NoValueInForce) return undefined;
    throw error;
  }
}

/** "49-day " when the figure is known, nothing when it is not. */
const within = (days: number | undefined): string => (days === undefined ? "" : `${days}-day `);

const WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
/** A small count in words, as a person would write it. */
const spell = (count: number): string => WORDS[count] ?? String(count);

export const messages = {
  diFiled: (o: { receiptNumber?: string; claimId?: string; doctor?: string; filedLate?: boolean; disabilityStart?: string }): string =>
    `I filed your Disability Insurance claim with EDD.${o.receiptNumber ? ` Receipt number: ${o.receiptNumber}.` : ""}${claimLine(o.claimId)} ` +
    `Next, ${o.doctor ?? "your doctor"} has to complete the medical certification for the claim; EDD cannot decide it until that arrives, so it is worth a call to the doctor's office to make sure it is sent. ` +
    (o.filedLate ? `The claim went in after EDD's ${within(figure(figures.DI_LATE_AFTER, o.disabilityStart))}filing deadline, so EDD may not pay the late days unless it accepts a reason for the delay. ` : "") +
    "I will watch for EDD's decision and tell you what they decide.",

  diAlreadyFiled: (o: { claimId?: string; claimStatus?: string }): string =>
    `A Disability Insurance claim for this leave is already on your EDD account, so I did not file a second one.${claimLine(o.claimId)}${o.claimStatus ? ` EDD shows its status as: ${o.claimStatus}.` : ""} ` +
    "If the status says the medical certification is needed, your doctor still has to send it. I will watch the claim from here.",

  couldNotFile: (what: string, outcome: TaskOutcome): string => `I could not ${what}. ${outcome.notes} Someone from our team will look at this and get back to you.`,

  diApproved: (m: InboxMessage, today: string): string =>
    `EDD approved your Disability Insurance claim.${claimLine(m.claimId)}` +
    (m.weeklyBenefitAmount !== undefined ? ` Your weekly benefit amount is ${dollars(m.weeklyBenefitAmount)}.` : "") +
    (m.maximumBenefitAmount !== undefined ? ` The most the claim can pay in total is ${dollars(m.maximumBenefitAmount)}.` : "") +
    (m.claimStartDate ? ` The claim begins ${longDate(m.claimStartDate)}.` : "") +
    ((days) => (days === undefined ? " The claim starts with an unpaid waiting period; payments follow after that." : ` The first ${spell(days)} days are an unpaid waiting period; payments follow after that.`))(figure(figures.DI_WAITING_PERIOD, m.claimStartDate ?? today)) +
    " Message me when the baby arrives, with the date and whether it was a vaginal or a cesarean delivery, so I can tell EDD.",

  denied: (m: InboxMessage, program: string, today: string): string =>
    `EDD decided your ${program} claim is not eligible.${claimLine(m.claimId)} What the notice says: ${m.summary} ` +
    ((days) => (days === undefined ? "You have the right to appeal." : `You have the right to appeal within ${days} days of the notice.`))(figure(figures.APPEAL, m.receivedOn || today)) +
    " Someone from our team will contact you about the next step.",

  waitingOnDoctor: (o: { doctor?: string; claimStatus?: string; disabilityStart?: string }): string =>
    `EDD has not decided your disability claim yet.${o.claimStatus ? ` It shows the claim as: ${o.claimStatus}.` : ""} ` +
    `It is waiting for the medical certification from ${o.doctor ?? "your doctor"}. Please ask the office to send it through SDI Online; ` +
    ((days) => (days === undefined ? "EDD cannot decide the claim without it." : `EDD needs it within ${days} days of the day your disability began.`))(figure(figures.DI_MEDICAL_CERTIFICATE_DUE, o.disabilityStart)),

  stillPending: (program: string, claimStatus: string | undefined): string => `No decision yet on your ${program} claim.${claimStatus ? ` EDD shows it as: ${claimStatus}.` : ""} I will keep checking.`,

  deliveryReported: (d: Delivery): string =>
    `Congratulations! I reported the delivery to EDD on your disability claim: ${longDate(d.date)}, ${d.type === "cesarean" ? "cesarean" : "vaginal"} delivery. ` +
    ((weeks) => (weeks === undefined ? "" : `Disability for a ${d.type === "cesarean" ? "cesarean" : "vaginal"} delivery normally runs ${spell(weeks)} weeks from the birth; `))(
      figure(d.type === "cesarean" ? figures.POSTPARTUM_CESAREAN : figures.POSTPARTUM_VAGINAL, d.date),
    ) +
    "EDD sets the exact end date once it has reviewed this, and I will tell you when it does.",

  deliveryNotReported: (outcome: TaskOutcome): string => `I could not report the delivery to EDD yet. ${outcome.notes} Someone from our team will look at this.`,

  claimExtended: (m: InboxMessage): string =>
    `EDD updated your disability claim.${m.returnToWorkDate ? ` Your expected return to work date is now ${longDate(m.returnToWorkDate)}, so disability benefits run through the day before.` : ` ${m.summary}`}`,

  finalPayment: (m: InboxMessage, bonding: boolean): string =>
    `EDD issued the final payment on your disability claim.${m.returnToWorkDate ? ` You were paid up to ${longDate(m.returnToWorkDate)}.` : ""} ` +
    (bonding ? "Next I will apply for your Paid Family Leave bonding benefits, to start the day after disability ended, so there is no gap." : "That closes the disability claim."),

  bondingFiled: (o: { receiptNumber?: string; claimId?: string; start?: string }): string =>
    `I applied for your Paid Family Leave bonding benefits with EDD's New Mother form.${o.receiptNumber ? ` Receipt number: ${o.receiptNumber}.` : ""}${claimLine(o.claimId)}` +
    (o.start ? ` Bonding begins ${longDate(o.start)}, the day after your disability ended.` : " Bonding begins the day after your disability ended.") +
    " No proof of relationship is needed for this form. I will tell you when EDD decides.",

  bondingClaimFiled: (o: { receiptNumber?: string; claimId?: string; proofUploaded?: boolean; proofFile?: string }): string =>
    `I filed your Paid Family Leave bonding claim with EDD.${o.receiptNumber ? ` Receipt number: ${o.receiptNumber}.` : ""}${claimLine(o.claimId)} ` +
    (o.proofUploaded ? `I sent ${o.proofFile ?? "your document"} as proof of your relationship to the child. ` : "EDD still needs a document that proves your relationship to the child; I could not send one. ") +
    "I will tell you when EDD decides.",

  pflApproved: (m: InboxMessage): string =>
    `EDD approved your Paid Family Leave bonding claim.${claimLine(m.claimId)}` +
    (m.weeklyBenefitAmount !== undefined ? ` Your weekly benefit amount is ${dollars(m.weeklyBenefitAmount)}.` : "") +
    (m.claimStartDate ? ` The claim begins ${longDate(m.claimStartDate)}.` : "") +
    " There is no waiting period for Paid Family Leave.",

  requestAnswered: (o: { whatEddAsked?: string; whatWasAnswered?: string }): string =>
    `EDD asked for more information on your claim${o.whatEddAsked ? `: ${o.whatEddAsked}` : "."} I answered it${o.whatWasAnswered ? `: "${o.whatWasAnswered}"` : "."} I will watch for what EDD does next.`,

  documentRejected: (m: InboxMessage): string => `EDD could not accept the document sent as proof of your relationship to the child. ${m.summary} Someone from our team will contact you about sending another one.`,

  fromEdd: (m: InboxMessage): string => `EDD sent a message about your claim: "${m.subject}". ${m.summary}`,

  passedOn: (): string => "Thanks for your message. I have passed it to a person on our team, who will get back to you.",

  status: (lines: string[]): string => `Here is where things stand. ${lines.join(" ")}`,
};

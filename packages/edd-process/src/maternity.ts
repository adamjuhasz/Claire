/**
 * The maternity process: pregnancy disability, then bonding.
 *
 * What EDD's process asks of a mother, in order:
 *
 * 1. File a Disability Insurance (DI) claim once the doctor has taken her off
 *    work. The doctor then certifies it; EDD decides and sends a Notice of
 *    Computation (DE 429D) with the weekly amount.
 * 2. When the baby is born, report the delivery date and type on the claim.
 *    EDD then sets the end of disability: about six weeks after a vaginal
 *    delivery, eight after a cesarean.
 * 3. With the last disability payment EDD puts the New Mother form (DE
 *    2501FP) in her SDI Online Inbox. She uses that form, not a fresh claim,
 *    to start Paid Family Leave bonding the day after disability ends. The
 *    form cannot be filed before that day.
 * 4. EDD decides the bonding claim and sends its own notice (DE 429DF).
 *
 * This workflow carries one person through all of it. It decides what to do
 * and when; each thing done on the website is one browser task with a defined
 * outcome. It wakes for mail, for what the person writes, and for its own
 * timers, and it keeps the person told at every turn.
 */
import type { TaskOutcome } from "@claire/browser-task";
import { DI_FILING_WINDOW, figures } from "@claire/edd-rules";
import { decide, latest } from "@claire/leave-rules";
import { defineWorkflow } from "@claire/workflow";
import type { EddActivities } from "./activities.ts";
import { isFromEdd, isReceiptMail, isSecurityMail, LEAVE_REQUESTED, MAIL_RECEIVED, RETRY_REQUESTED, USER_MESSAGE, type LeaveRequestPayload, type MailPayload, type UserMessagePayload } from "./events.ts";
import { messages } from "./messages.ts";
import { classifyNotice, noticeFromCheck, noticeKey, noticeKindFor, programOf, type InboxMessage, type NoticeKind } from "./notices.ts";
import { ask, claimIdFor, doTask, number, tell, text } from "./steps.ts";
import { answerInformationRequest, checkClaim, fileDisabilityClaim, fileNewMotherBonding, readInbox, reportDelivery, usDate, type AccountState, type Delivery, type Facts } from "./tasks.ts";
import { addDaysTo, atLocal, dateFrom, DAY_MS, daysFrom, isIsoDate, localDate, longDate } from "./time.ts";

export interface MaternityInput {
  site: { startUrl: string };
  /** The person's file from intake: login, personal details, the leave, work, doctor, payment, plans after the birth. */
  facts: Facts;
  account?: AccountState;
  /** Apply for bonding leave when disability ends. Default true. */
  bonding?: boolean;
  timeZone?: string;
  /** If EDD has not decided a claim this many days after it was filed, look at the claim. Default: the time EDD says a decision takes, from the rule records. */
  decisionDueDays?: number;
  /** After this many days with no mail, read the Inbox anyway. Default 21. Our own choice of how often to look, not a rule of EDD's. */
  quietCheckDays?: number;
  /** The process ends after this many days whatever state it is in. Default 300. Our own choice, not a rule of EDD's. */
  horizonDays?: number;
}

export interface MaternityResult {
  status: "bonding_approved" | "bonding_denied" | "disability_ended" | "disability_denied" | "not_filed" | "horizon_reached";
  disability: { receiptNumber?: string; claimId?: string; weeklyBenefitAmount?: number; decision?: "approved" | "denied"; returnToWorkDate?: string; ended?: boolean };
  delivery?: Delivery;
  bonding: { receiptNumber?: string; claimId?: string; weeklyBenefitAmount?: number; startDate?: string; decision?: "approved" | "denied" };
}

const USER_BRANCHES = [
  { id: "birth_reported", when: "The person says the baby has been born." },
  { id: "question", when: "The person asks where a claim stands, when money comes, or how much it will be." },
  { id: "plan_change", when: "The person wants something changed: dates, the bonding plan, going back to work, the payment method, an address." },
  { id: "other", when: "Anything else." },
];

const MAIL_BRANCHES = [
  { id: "check_inbox", when: "The mail is from EDD or about the person's disability or family leave claim." },
  { id: "tell_person", when: "The mail is about the leave or benefits but not from EDD, and the person should know of it." },
  { id: "ignore", when: "The mail has nothing to do with the leave or the claims." },
];

const NOTICE_BRANCHES = [
  { id: "answer_request", when: "EDD asks the person to send or answer something." },
  { id: "inform", when: "EDD tells the person something they should know, and asks for nothing." },
  { id: "nothing", when: "A routine confirmation that needs no action and no word to the person." },
];

const birthFields = (today: string): Record<string, string> => ({
  deliveryDate: `The date the baby was born, written YYYY-MM-DD. Today is ${today}; work out words like "yesterday" from that.`,
  deliveryType: 'How the baby was delivered: "vaginal" or "cesarean". A C-section is cesarean. Leave out when the text does not say.',
  babyFirstName: "The baby's first name, when given.",
});

export const maternityLeave = defineWorkflow<MaternityInput, MaternityResult, EddActivities>({
  name: "edd.maternity-leave",
  version: 1,
  startOn: [
    {
      event: LEAVE_REQUESTED,
      when: (event) => (event.payload as LeaveRequestPayload).kind === "maternity",
      input: (event) => {
        const request = event.payload as LeaveRequestPayload;
        return { site: request.site, facts: request.facts, account: request.account, timeZone: request.timeZone };
      },
    },
  ],
  signals: {
    // Sign-in codes and the like belong to the browser session that caused them.
    [MAIL_RECEIVED]: { signal: "mail", when: (event) => !isSecurityMail(event.payload as MailPayload) },
    [USER_MESSAGE]: "user_message",
  },
  retryOn: [RETRY_REQUESTED],

  async run(ctx, input) {
    const zone = input.timeZone ?? "America/Los_Angeles";
    const wantsBonding = input.bonding ?? true;
    const decisionDue = (input.decisionDueDays ?? latest(figures.DECISION)) * DAY_MS;
    const quiet = (input.quietCheckDays ?? 21) * DAY_MS;
    const horizon = ctx.now().getTime() + (input.horizonDays ?? 300) * DAY_MS;
    const doctor = text((input.facts.doctor as { name?: unknown } | undefined)?.name);

    const facts: Facts = { ...input.facts };
    const result: MaternityResult = { status: "not_filed", disability: {}, bonding: {} };
    const di = result.disability;
    const pfl = result.bonding;
    const base = (extra: Facts = {}) => ({ startUrl: input.site.startUrl, facts: { ...facts, ...extra } });
    const at = (): number => ctx.now().getTime();

    /* ---------------- 1. File the disability claim ---------------- */

    const filed = await doTask(ctx, "file-disability-claim", (extra) => fileDisabilityClaim({ ...base(extra), account: input.account }));
    // The site takes a late claim without a word; EDD says so only in its decision. So the person hears it from us now.
    const disabilityStart = dateFrom((facts.leave as { firstDayUnableToWork?: unknown } | undefined)?.firstDayUnableToWork);
    const window = decide(DI_FILING_WINDOW, { disabilityStart });
    const filedLate = window.status === "decided" && localDate(ctx.now(), zone) > window.value.latest;
    if (filed.status === "filed") {
      di.receiptNumber = text(filed.receiptNumber);
      di.claimId = claimIdFor("DI", filed.claimId);
      await tell(ctx, "disability_filed", messages.diFiled({ receiptNumber: di.receiptNumber, claimId: di.claimId, doctor, filedLate, disabilityStart }));
    } else if (filed.status === "already_filed") {
      di.claimId = claimIdFor("DI", filed.claimId);
      await tell(ctx, "disability_already_filed", messages.diAlreadyFiled({ claimId: di.claimId, claimStatus: text(filed.claimStatus) }));
    } else {
      await tell(ctx, "problem", messages.couldNotFile("file your Disability Insurance claim", filed));
      await ask(ctx, "operator", "needs_review", `The disability claim could not be filed (${filed.status}): ${filed.notes}`, { outcome: filed }, 7 * DAY_MS);
      return result;
    }

    /* ---------------- 2. Follow it ---------------- */

    let diDecisionDueAt: number | undefined = at() + decisionDue;
    let pflDecisionDueAt: number | undefined;
    let quietAt = at() + quiet;
    /** When to send the New Mother form. Set once the form is in the Inbox. */
    let bondingDueAt: number | undefined;
    let bondingTries = 0;
    let formArrived = false;
    /** Mail sent up to this time is covered by an Inbox read that already ran. */
    let inboxReadFrom = 0;
    /** The kinds of notice the latest Inbox read brought. */
    let lastRead: NoticeKind[] = [];
    /** The day of the last Inbox read that reported. The next read takes in everything from this day on, viewed or not. */
    let inboxReadDay = localDate(ctx.now(), zone);
    /** The messages acted on, by `noticeKey`: a read can bring one again. */
    const acted = new Set<string>();

    const situation = (): string =>
      [
        "A mother's pregnancy disability claim with California EDD, to be followed by Paid Family Leave bonding.",
        di.decision ? `The disability claim was ${di.decision}.` : "The disability claim is filed and awaits EDD's decision.",
        result.delivery ? `The baby was born ${result.delivery.date}; the delivery was reported to EDD.` : "The baby has not been reported born yet.",
        pfl.receiptNumber ? "The bonding claim is filed." : "",
      ]
        .filter(Boolean)
        .join(" ");

    const statusLines = (): string[] =>
      [
        di.decision === "approved"
          ? `Your disability claim is approved${di.weeklyBenefitAmount !== undefined ? ` at $${di.weeklyBenefitAmount.toFixed(2)} a week` : ""}.`
          : di.decision === "denied"
            ? "EDD found your disability claim not eligible."
            : `Your disability claim is filed${di.receiptNumber ? ` (receipt ${di.receiptNumber})` : ""} and EDD has not decided it yet.`,
        result.delivery ? `The delivery on ${longDate(result.delivery.date)} is reported.` : "",
        di.returnToWorkDate ? `Disability benefits run through the day before ${longDate(di.returnToWorkDate)}.` : "",
        pfl.decision === "approved"
          ? "Your bonding claim is approved."
          : pfl.receiptNumber
            ? `Your bonding claim is filed (receipt ${pfl.receiptNumber}) and awaits EDD's decision.`
            : wantsBonding
              ? "I will apply for bonding when the disability claim ends."
              : "",
      ].filter(Boolean);

    async function answerRequest(message: InboxMessage): Promise<void> {
      const outcome = await doTask(ctx, "answer-information-request", (extra) => answerInformationRequest({ ...base(extra), claimId: message.claimId ?? di.claimId }));
      if (outcome.status === "answered") await tell(ctx, "request_answered", messages.requestAnswered({ whatEddAsked: text(outcome.whatEddAsked), whatWasAnswered: text(outcome.whatWasAnswered) }));
      else if (outcome.status !== "nothing_requested") {
        await tell(ctx, "problem", messages.fromEdd(message));
        await ask(ctx, "operator", "needs_review", `EDD asked for information and it could not be answered (${outcome.status}): ${outcome.notes}`, { message, outcome }, 3 * DAY_MS);
      }
    }

    /** Act on one Inbox message. Returns true when it ends the process. */
    async function onNotice(message: InboxMessage): Promise<boolean> {
      const kind = classifyNotice(message);
      acted.add(noticeKey(message));
      ctx.log(`notice: ${kind}`, { subject: message.subject, formNumber: message.formNumber });
      switch (kind) {
        case "di_computation":
          if (di.decision === "approved") return false; // heard already, from this notice under another date or from a claim check
          di.decision = "approved";
          di.claimId ??= text(message.claimId);
          di.weeklyBenefitAmount = number(message.weeklyBenefitAmount);
          diDecisionDueAt = undefined;
          await tell(ctx, "disability_approved", messages.diApproved(message, localDate(ctx.now(), zone)));
          return false;
        case "pfl_computation":
          pfl.decision = "approved";
          pfl.claimId ??= text(message.claimId);
          pfl.weeklyBenefitAmount = number(message.weeklyBenefitAmount);
          pfl.startDate ??= text(message.claimStartDate);
          await tell(ctx, "bonding_approved", messages.pflApproved(message));
          result.status = "bonding_approved";
          return true;
        case "denied": {
          const program = programOf(message) ?? (pfl.receiptNumber ? "PFL" : "DI");
          await tell(ctx, "denied", messages.denied(message, program === "PFL" ? "Paid Family Leave" : "Disability Insurance", localDate(ctx.now(), zone)));
          await ask(ctx, "operator", "needs_review", `EDD denied the ${program} claim. ${message.summary}`, { message }, 3 * DAY_MS);
          if (program === "PFL") {
            pfl.decision = "denied";
            result.status = "bonding_denied";
          } else {
            di.decision = "denied";
            result.status = "disability_denied";
          }
          return true;
        }
        case "information_requested":
          await answerRequest(message);
          return false;
        case "claim_extended":
          if (isIsoDate(message.returnToWorkDate)) di.returnToWorkDate = message.returnToWorkDate;
          await tell(ctx, "disability_updated", messages.claimExtended(message));
          return false;
        case "final_payment":
          di.ended = true;
          if (isIsoDate(message.returnToWorkDate)) di.returnToWorkDate = message.returnToWorkDate;
          await tell(ctx, "disability_ended", messages.finalPayment(message, wantsBonding));
          if (!wantsBonding) {
            result.status = "disability_ended";
            return true;
          }
          return false;
        case "new_mother_form":
          formArrived = true;
          return false;
        case "new_mother_info":
        case "update_received":
          return false;
        case "document_rejected":
          await tell(ctx, "problem", messages.documentRejected(message));
          return false;
        case "unknown": {
          // No rule knows this message. A model sorts it into what the process can do with it.
          const sorted = await ctx.activity("triage", { text: `${message.subject}\n${message.summary}${message.whatItAsksFor ? `\nIt asks for: ${message.whatItAsksFor}` : ""}`, situation: situation(), branches: NOTICE_BRANCHES });
          if (!sorted.sure) {
            await tell(ctx, "from_edd", messages.fromEdd(message));
            await ask(ctx, "operator", "needs_review", `EDD sent a message the process does not know: "${message.subject}". ${message.summary}`, { message, triage: sorted }, 3 * DAY_MS);
          } else if (sorted.branch === "answer_request") await answerRequest(message);
          else if (sorted.branch === "inform") await tell(ctx, "from_edd", messages.fromEdd(message));
          return false;
        }
      }
    }

    /** Read what is new in the Inbox and act on each message. Returns true when the process is over. */
    async function readInboxNow(): Promise<boolean> {
      const startedAt = at();
      lastRead = [];
      const outcome = await doTask(ctx, "read-inbox", () => readInbox({ ...base(), alsoSince: inboxReadDay }));
      quietAt = at() + quiet;
      if (outcome.status !== "read") {
        ctx.log("the Inbox could not be read", outcome);
        return false;
      }
      inboxReadFrom = startedAt;
      inboxReadDay = localDate(new Date(startedAt), zone);
      let over = false;
      for (const message of (outcome.messages as InboxMessage[] | undefined) ?? []) {
        lastRead.push(classifyNotice(message));
        if (acted.has(noticeKey(message))) continue; // read before, and acted on then
        over = (await onNotice(message)) || over;
      }
      if (over) return true;
      if (formArrived && wantsBonding && !pfl.receiptNumber && bondingDueAt === undefined) {
        // The form cannot be sent before the leave begins: the day after disability ends, which is the return to work date EDD names.
        const start = di.returnToWorkDate;
        bondingDueAt = start ? Math.max(at(), atLocal(start, 6, zone).getTime()) : at();
      }
      return false;
    }

    async function fileBonding(): Promise<void> {
      bondingTries += 1;
      const outcome: TaskOutcome = await doTask(ctx, "file-new-mother-bonding", (extra) =>
        fileNewMotherBonding({
          ...base({ ...extra, disability: { claimId: di.claimId, lastDayOfDisabilityBenefits: di.returnToWorkDate ? usDate(addDaysTo(di.returnToWorkDate, -1)) : undefined } }),
          diClaimId: di.claimId,
          bondingStart: di.returnToWorkDate,
        }),
      );
      if (outcome.status === "filed" || outcome.status === "already_filed") {
        bondingDueAt = undefined;
        pfl.claimId = claimIdFor("PFL", outcome.claimId) ?? pfl.claimId;
        pfl.receiptNumber = text(outcome.receiptNumber) ?? pfl.receiptNumber ?? pfl.claimId;
        pfl.startDate = text(outcome.bondingStartDate) ?? di.returnToWorkDate;
        pflDecisionDueAt = at() + decisionDue;
        if (outcome.status === "filed") await tell(ctx, "bonding_filed", messages.bondingFiled({ receiptNumber: pfl.receiptNumber, claimId: pfl.claimId, start: pfl.startDate }));
        return;
      }
      if ((outcome.status === "not_yet" || outcome.status === "form_not_available") && bondingTries < 5) {
        // Too early, or the form is not there yet: come back on the day EDD names, or tomorrow.
        const earliest = text(outcome.earliestDate);
        const next = earliest && isIsoDate(earliest) ? atLocal(earliest, 6, zone).getTime() : 0;
        bondingDueAt = Math.max(next, at() + DAY_MS);
        return;
      }
      bondingDueAt = undefined;
      await tell(ctx, "problem", messages.couldNotFile("apply for your Paid Family Leave bonding benefits", outcome));
      await ask(ctx, "operator", "needs_review", `The New Mother bonding form could not be filed (${outcome.status}): ${outcome.notes}`, { outcome }, 7 * DAY_MS);
    }

    async function onBirth(said: string, fields: Record<string, string>): Promise<void> {
      let date = fields.deliveryDate;
      let type = fields.deliveryType;
      let words = said;
      for (let round = 0; round < 2 && (!isIsoDate(date) || (type !== "vaginal" && type !== "cesarean")); round++) {
        // EDD needs both the date and the type of delivery. Ask for what is missing, and read the answer the same way.
        const answer = await ask(ctx, "person", "missing_fact", "Congratulations! To tell EDD about the birth I need two things: the exact date the baby was born, and whether it was a vaginal or a cesarean (C-section) delivery.", { needs: ["deliveryDate", "deliveryType"] }, 5 * DAY_MS);
        if (answer === undefined) break;
        words = `${words}\n${answer}`;
        const read = await ctx.activity("triage", { text: words, situation: situation(), branches: [{ id: "birth_reported", when: "Always." }], extract: birthFields(localDate(ctx.now(), zone)) });
        date = read.fields.deliveryDate ?? date;
        type = read.fields.deliveryType ?? type;
      }
      if (!isIsoDate(date) || (type !== "vaginal" && type !== "cesarean")) {
        await tell(ctx, "passed_on", messages.passedOn());
        await ask(ctx, "operator", "needs_review", `The person reported the birth but the date or delivery type is not clear: "${words}"`, { fields }, 3 * DAY_MS);
        return;
      }
      const delivery: Delivery = { date, type };
      facts.baby = { ...(facts.baby as Facts | undefined), dateOfBirth: usDate(date), delivery: type, ...(fields.babyFirstName ? { firstName: fields.babyFirstName } : {}), whatThePersonWrote: said };
      const outcome = await doTask(ctx, "report-delivery", () => reportDelivery({ ...base(), claimId: di.claimId, delivery, inThePersonsWords: said }));
      if (outcome.status === "reported" || outcome.status === "already_reported") {
        // Only now is it on the claim. Set earlier, a failed report would read as done, and a second message about the birth would not try again.
        result.delivery = delivery;
        di.claimId ??= text(outcome.claimId);
        await tell(ctx, "delivery_reported", messages.deliveryReported(delivery));
      } else {
        await tell(ctx, "problem", messages.deliveryNotReported(outcome));
        await ask(ctx, "operator", "needs_review", `The delivery could not be reported (${outcome.status}): ${outcome.notes}`, { outcome }, 3 * DAY_MS);
      }
      if (wantsBonding && !(facts.baby as Facts).nameAndSexInThePersonsWords) {
        // The New Mother form asks for the child's legal name and sex, which nobody could know before the birth.
        const answer = await ask(ctx, "person", "missing_fact", "One more thing for the bonding claim later on: what is the baby's full legal name, and is the baby a boy or a girl?", { needs: ["childFullName", "childSex"] }, 3 * DAY_MS);
        if (answer !== undefined) facts.baby = { ...(facts.baby as Facts), nameAndSexInThePersonsWords: answer };
      }
    }

    async function onUserMessage(said: string): Promise<void> {
      const sorted = await ctx.activity("triage", { text: said, situation: situation(), branches: USER_BRANCHES, extract: birthFields(localDate(ctx.now(), zone)) });
      ctx.log(`user message: ${sorted.branch}${sorted.sure ? "" : " (not sure)"}`, sorted);
      if (sorted.sure && sorted.branch === "birth_reported") {
        if (result.delivery) await tell(ctx, "status", messages.status(statusLines()));
        else await onBirth(said, sorted.fields);
      } else if (sorted.sure && sorted.branch === "question") {
        await tell(ctx, "status", messages.status(statusLines()));
      } else {
        // A change of plan, or something the process has no branch for: a person decides.
        await tell(ctx, "passed_on", messages.passedOn());
        await ask(ctx, "operator", "needs_review", `The person wrote: "${said}". The process has no step for this.`, { triage: sorted }, 3 * DAY_MS);
      }
    }

    /** No decision when one was due: look at the claim and say where it stands. Returns true when the process is over. */
    async function onDecisionOverdue(program: "DI" | "PFL"): Promise<boolean> {
      const outcome = await doTask(ctx, `check-${program.toLowerCase()}-claim`, () => checkClaim({ ...base(), program, claimId: program === "DI" ? di.claimId : pfl.claimId }));
      if (program === "DI") diDecisionDueAt = at() + decisionDue;
      else pflDecisionDueAt = at() + decisionDue;
      if (outcome.status !== "found") return false;
      const decision = text(outcome.decision);
      if (decision === "waiting_for_medical_certification") await tell(ctx, "waiting_on_doctor", messages.waitingOnDoctor({ doctor, claimStatus: text(outcome.claimStatus), disabilityStart }));
      else if (decision === "pending") await tell(ctx, "status", messages.stillPending(program === "DI" ? "Disability Insurance" : "Paid Family Leave", text(outcome.claimStatus)));
      else {
        // A decision or a request is there. Its notice takes the usual path if the Inbox still shows it as new.
        if (await readInboxNow()) return true;
        const kind = noticeKindFor(program, decision);
        if (!kind || lastRead.includes(kind)) return false;
        // The notice was opened before this read, by the person or by the check just now, so no read will bring it.
        // What the check reported is all there will be: act on that.
        const notice = noticeFromCheck(program, { ...outcome, claimId: outcome.claimId ?? (program === "DI" ? di.claimId : pfl.claimId) }, localDate(ctx.now(), zone));
        if (notice) return onNotice(notice);
      }
      return false;
    }

    for (;;) {
      const wakeAt = Math.min(horizon, quietAt, diDecisionDueAt ?? Infinity, pflDecisionDueAt ?? Infinity, bondingDueAt ?? Infinity);
      const next = await ctx.waitFor(["mail", "user_message"], { until: new Date(wakeAt) });

      if (next.kind === "timeout") {
        if (at() >= horizon) {
          result.status = "horizon_reached";
          return result;
        }
        if (bondingDueAt !== undefined && at() >= bondingDueAt) await fileBonding();
        else if (diDecisionDueAt !== undefined && at() >= diDecisionDueAt) {
          if (await onDecisionOverdue("DI")) return result;
        } else if (pflDecisionDueAt !== undefined && at() >= pflDecisionDueAt) {
          if (await onDecisionOverdue("PFL")) return result;
        } else if (await readInboxNow()) return result;
        continue;
      }

      const event = next.payload as { at: string; payload: unknown };
      if (next.name === "user_message") {
        await onUserMessage((event.payload as UserMessagePayload).text);
        continue;
      }

      const mail = event.payload as MailPayload;
      if (isReceiptMail(mail)) continue; // confirms what a task just did
      if (new Date(event.at).getTime() <= inboxReadFrom) continue; // an Inbox read after this mail has covered it
      if (!isFromEdd(mail)) {
        const sorted = await ctx.activity("triage", { text: `From: ${mail.from}\nSubject: ${mail.subject}\n\n${mail.body}`, situation: situation(), branches: MAIL_BRANCHES });
        if (!sorted.sure || sorted.branch === "ignore") continue;
        if (sorted.branch === "tell_person") {
          await tell(ctx, "mail", `You got mail that may matter for your leave, from ${mail.from}: "${mail.subject}".`);
          continue;
        }
      }
      if (await readInboxNow()) return result;
      // A form that is ready to send goes out without waiting for the next wake-up.
      if (bondingDueAt !== undefined && at() >= bondingDueAt) await fileBonding();
    }
  },
});

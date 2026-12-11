/**
 * The bonding process on its own: Paid Family Leave for a parent who did not
 * have a pregnancy disability claim. A father, an adoptive or a foster parent.
 *
 * What EDD's process asks:
 *
 * 1. The claim cannot be filed before the first day of leave, and should be
 *    filed within 41 days after it.
 * 2. The application names the child, the relationship, the leave and the
 *    employer, and needs a document that proves the relationship: a birth
 *    certificate that lists the parent, or the placement record.
 * 3. EDD decides and sends a Notice of Computation (DE 429DF). If the
 *    document was not acceptable it says so and waits for another.
 *
 * As in the maternity process, this workflow decides and waits; each thing
 * done on the website is one browser task.
 */
import type { TaskFile } from "@claire/browser-task";
import { figures } from "@claire/edd-rules";
import { latest } from "@claire/leave-rules";
import { defineWorkflow } from "@claire/workflow";
import type { EddActivities } from "./activities.ts";
import { isFromEdd, isReceiptMail, isSecurityMail, LEAVE_REQUESTED, MAIL_RECEIVED, RETRY_REQUESTED, USER_MESSAGE, type LeaveRequestPayload, type MailPayload, type UserMessagePayload } from "./events.ts";
import { messages } from "./messages.ts";
import { classifyNotice, noticeFromCheck, noticeKey, noticeKindFor, type InboxMessage, type NoticeKind } from "./notices.ts";
import { ask, claimIdFor, doTask, number, tell, text } from "./steps.ts";
import { answerInformationRequest, checkClaim, fileBondingClaim, readInbox, type Facts } from "./tasks.ts";
import { atLocal, DAY_MS, isIsoDate, localDate } from "./time.ts";

export interface BondingInput {
  site: { startUrl: string };
  /** The person's file: login, personal details, the child, the leave, work, payment. */
  facts: Facts;
  /** The person's documents. One of them must prove the relationship to the child. */
  files: TaskFile[];
  /** First day of bonding leave, YYYY-MM-DD. The claim is filed no sooner. Absent: file now. */
  leaveStart?: string;
  timeZone?: string;
  decisionDueDays?: number;
  quietCheckDays?: number;
  horizonDays?: number;
}

export interface BondingResult {
  status: "approved" | "denied" | "not_filed" | "horizon_reached";
  receiptNumber?: string;
  claimId?: string;
  weeklyBenefitAmount?: number;
  proofUploaded?: boolean;
}

const USER_BRANCHES = [
  { id: "question", when: "The person asks where the claim stands, when money comes, or how much it will be." },
  { id: "plan_change", when: "The person wants something changed: dates, going back to work, the payment method, an address." },
  { id: "other", when: "Anything else." },
];

export const bondingLeave = defineWorkflow<BondingInput, BondingResult, EddActivities>({
  name: "edd.bonding-leave",
  version: 1,
  startOn: [
    {
      event: LEAVE_REQUESTED,
      when: (event) => (event.payload as LeaveRequestPayload).kind === "bonding",
      input: (event) => {
        const request = event.payload as LeaveRequestPayload;
        const first = (request.facts.leave as { firstDayOfBondingLeaveIso?: unknown } | undefined)?.firstDayOfBondingLeaveIso;
        return { site: request.site, facts: request.facts, files: request.files ?? [], leaveStart: isIsoDate(first) ? first : undefined, timeZone: request.timeZone };
      },
    },
  ],
  signals: {
    [MAIL_RECEIVED]: { signal: "mail", when: (event) => !isSecurityMail(event.payload as MailPayload) },
    [USER_MESSAGE]: "user_message",
  },
  retryOn: [RETRY_REQUESTED],

  async run(ctx, input) {
    const zone = input.timeZone ?? "America/Los_Angeles";
    const decisionDue = (input.decisionDueDays ?? latest(figures.DECISION)) * DAY_MS;
    const quiet = (input.quietCheckDays ?? 21) * DAY_MS;
    const horizon = ctx.now().getTime() + (input.horizonDays ?? 150) * DAY_MS;
    const result: BondingResult = { status: "not_filed" };
    const base = (extra: Facts = {}) => ({ startUrl: input.site.startUrl, facts: { ...input.facts, ...extra } });
    const at = (): number => ctx.now().getTime();

    // EDD takes a bonding claim from the first day of leave on, not before.
    if (input.leaveStart && isIsoDate(input.leaveStart)) {
      const opens = atLocal(input.leaveStart, 6, zone);
      if (opens.getTime() > at()) await ctx.sleepUntil(opens);
    }

    const filed = await doTask(ctx, "file-bonding-claim", (extra) => fileBondingClaim({ ...base(extra), files: input.files }));
    if (filed.status !== "filed" && filed.status !== "already_filed") {
      await tell(ctx, "problem", messages.couldNotFile("file your Paid Family Leave bonding claim", filed));
      await ask(ctx, "operator", "needs_review", `The bonding claim could not be filed (${filed.status}): ${filed.notes}`, { outcome: filed }, 7 * DAY_MS);
      return result;
    }
    result.receiptNumber = text(filed.receiptNumber);
    result.claimId = claimIdFor("PFL", filed.claimId);
    result.proofUploaded = filed.proofUploaded === true;
    if (filed.status === "filed") await tell(ctx, "bonding_filed", messages.bondingClaimFiled({ receiptNumber: result.receiptNumber, claimId: result.claimId, proofUploaded: result.proofUploaded, proofFile: text(filed.proofFile) }));
    if (filed.status === "filed" && !result.proofUploaded) await ask(ctx, "operator", "needs_review", "The bonding claim was filed without an accepted proof of relationship. EDD will not decide it until one is sent.", { outcome: filed }, 3 * DAY_MS);

    let decisionDueAt = at() + decisionDue;
    let quietAt = at() + quiet;
    let inboxReadFrom = 0;
    /** The kinds of notice the latest Inbox read brought. */
    let lastRead: NoticeKind[] = [];
    /** The day of the last Inbox read that reported. The next read takes in everything from this day on, viewed or not. */
    let inboxReadDay = localDate(ctx.now(), zone);
    /** The messages acted on, by `noticeKey`: a read can bring one again. */
    const acted = new Set<string>();

    const statusLine = (): string => `Your bonding claim is filed${result.receiptNumber ? ` (receipt ${result.receiptNumber})` : ""} and EDD has not decided it yet.`;

    async function onNotice(message: InboxMessage): Promise<boolean> {
      const kind = classifyNotice(message);
      acted.add(noticeKey(message));
      ctx.log(`notice: ${kind}`, { subject: message.subject, formNumber: message.formNumber });
      switch (kind) {
        case "pfl_computation":
          result.status = "approved";
          result.claimId ??= text(message.claimId);
          result.weeklyBenefitAmount = number(message.weeklyBenefitAmount);
          await tell(ctx, "bonding_approved", messages.pflApproved(message));
          return true;
        case "denied":
          result.status = "denied";
          await tell(ctx, "denied", messages.denied(message, "Paid Family Leave", localDate(ctx.now(), zone)));
          await ask(ctx, "operator", "needs_review", `EDD denied the bonding claim. ${message.summary}`, { message }, 3 * DAY_MS);
          return true;
        case "document_rejected":
          await tell(ctx, "problem", messages.documentRejected(message));
          await ask(ctx, "operator", "needs_review", `EDD refused the proof of relationship. ${message.summary}`, { message }, 3 * DAY_MS);
          return false;
        case "information_requested": {
          const outcome = await doTask(ctx, "answer-information-request", (extra) => answerInformationRequest({ ...base(extra), claimId: message.claimId ?? result.claimId, program: "PFL" }));
          if (outcome.status === "answered") await tell(ctx, "request_answered", messages.requestAnswered({ whatEddAsked: text(outcome.whatEddAsked), whatWasAnswered: text(outcome.whatWasAnswered) }));
          else if (outcome.status !== "nothing_requested") await ask(ctx, "operator", "needs_review", `EDD asked for information and it could not be answered (${outcome.status}): ${outcome.notes}`, { message, outcome }, 3 * DAY_MS);
          return false;
        }
        case "update_received":
          return false;
        default:
          // Not a message this process acts on. The person still hears of it.
          await tell(ctx, "from_edd", messages.fromEdd(message));
          return false;
      }
    }

    async function readInboxNow(): Promise<boolean> {
      const startedAt = at();
      lastRead = [];
      const outcome = await doTask(ctx, "read-inbox", () => readInbox({ ...base(), alsoSince: inboxReadDay }));
      quietAt = at() + quiet;
      if (outcome.status !== "read") return false;
      inboxReadFrom = startedAt;
      inboxReadDay = localDate(new Date(startedAt), zone);
      let over = false;
      for (const message of (outcome.messages as InboxMessage[] | undefined) ?? []) {
        lastRead.push(classifyNotice(message));
        if (acted.has(noticeKey(message))) continue; // read before, and acted on then
        over = (await onNotice(message)) || over;
      }
      return over;
    }

    for (;;) {
      const next = await ctx.waitFor(["mail", "user_message"], { until: new Date(Math.min(horizon, quietAt, decisionDueAt)) });

      if (next.kind === "timeout") {
        if (at() >= horizon) {
          result.status = "horizon_reached";
          return result;
        }
        if (at() >= decisionDueAt) {
          decisionDueAt = at() + decisionDue;
          const outcome = await doTask(ctx, "check-pfl-claim", () => checkClaim({ ...base(), program: "PFL", claimId: result.claimId }));
          const decision = text(outcome.decision);
          if (outcome.status === "found" && decision === "pending") await tell(ctx, "status", messages.stillPending("Paid Family Leave", text(outcome.claimStatus)));
          else if (outcome.status === "found") {
            // A decision or a request is there. Its notice takes the usual path if the Inbox still shows it as new.
            if (await readInboxNow()) return result;
            const kind = noticeKindFor("PFL", decision);
            // If it was opened before this read, by the person or by the check just now, no read will bring it: act on what the check reported.
            const notice = kind && !lastRead.includes(kind) ? noticeFromCheck("PFL", { ...outcome, claimId: outcome.claimId ?? result.claimId }, localDate(ctx.now(), zone)) : undefined;
            if (notice && (await onNotice(notice))) return result;
          }
        } else if (await readInboxNow()) return result;
        continue;
      }

      const event = next.payload as { at: string; payload: unknown };
      if (next.name === "user_message") {
        const said = (event.payload as UserMessagePayload).text;
        const sorted = await ctx.activity("triage", { text: said, situation: `A parent's Paid Family Leave bonding claim with California EDD. ${statusLine()}`, branches: USER_BRANCHES });
        if (sorted.sure && sorted.branch === "question") await tell(ctx, "status", messages.status([statusLine()]));
        else {
          await tell(ctx, "passed_on", messages.passedOn());
          await ask(ctx, "operator", "needs_review", `The person wrote: "${said}". The process has no step for this.`, { triage: sorted }, 3 * DAY_MS);
        }
        continue;
      }

      const mail = event.payload as MailPayload;
      if (isReceiptMail(mail) || !isFromEdd(mail)) continue;
      if (new Date(event.at).getTime() <= inboxReadFrom) continue;
      if (await readInboxNow()) return result;
    }
  },
});

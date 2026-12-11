import { describe, expect, it } from "vitest";
import type { LoopChoice, LoopTurnRequest } from "@claire/workflow";
import { deliveryTypesIn, LEAVE_REQUESTED, RETRY_REQUESTED, type LeaveRequestPayload, type MaternityResult, type TriageResult } from "../src/index.ts";
import { DAY, FACTS, HOUR, NEW_MESSAGE, notice, PERSON, START, world } from "./support.ts";

const RUN = `edd.maternity-leave:${PERSON}`;
const request = (over: Partial<LeaveRequestPayload> = {}): LeaveRequestPayload => ({ kind: "maternity", site: { startUrl: "http://edd.test/myedd/s/login" }, facts: FACTS, ...over });

async function begin(w: ReturnType<typeof world>, over: Partial<LeaveRequestPayload> = {}): Promise<void> {
  w.answer("sdi.file_disability_claim", { status: "filed", receiptNumber: "R1000000000027802", notes: "Submitted." });
  await w.engine.ingest({ id: "intake-1", type: LEAVE_REQUESTED, subject: PERSON, payload: request(over) });
  await w.engine.idle();
}

/** No model in the loop: the wait for the decision runs as fixed code, with the triage model for free text. */
const FIXED = { agent: false };

const birthTriage = (w: ReturnType<typeof world>) =>
  w.triageWith((ask): TriageResult => {
    if (/born|here/i.test(ask.text)) return { branch: "birth_reported", sure: true, fields: { deliveryDate: "2026-10-26", deliveryType: "cesarean", babyFirstName: "Lucia" }, why: "says the baby was born" };
    return { branch: "other", sure: false, fields: {}, why: "unclear" };
  });

describe("the maternity process", () => {
  it("carries a mother from the first claim to an approved bonding claim", async () => {
    const w = world();
    birthTriage(w);
    await begin(w);

    // Filed on the first day, and the person is told the receipt and what the doctor still has to do.
    expect(w.tasks.map((t) => t.label)).toEqual(["file-disability-claim"]);
    expect(w.tasks[0]!.task.context).toMatchObject({ login: FACTS.login, leave: FACTS.leave });
    expect(w.said[0]).toMatchObject({ kind: "disability_filed" });
    expect(w.said[0]!.text).toContain("R1000000000027802");
    expect(w.said[0]!.text).toMatch(/Dr\. Amara Okafor has to complete the medical certification/);

    // Mail that only confirms the filing, and a sign-in code, start nothing.
    await w.mail({ subject: "We received your Disability Insurance application" });
    await w.mail({ subject: "myEDD Verification Code", from: "noreply@edd.ca.gov", body: "Your verification code is 482913." });
    expect(w.tasks).toHaveLength(1);

    // Day 7: EDD decides. The Inbox is read and the weekly amount passed on.
    w.answer("sdi.read_inbox", { status: "read", notes: "One new message.", messages: [notice("DE 429D, Notice of Computation", { formNumber: "DE 429D", claimId: "DI-1000-027-802", weeklyBenefitAmount: 1620, maximumBenefitAmount: 84240, claimStartDate: "2026-10-05" })] });
    await w.advanceTo(w.onDay(7));
    await w.mail(NEW_MESSAGE);
    expect(w.tasks.at(-1)!.label).toBe("read-inbox");
    expect(w.said.at(-1)).toMatchObject({ kind: "disability_approved" });
    expect(w.said.at(-1)!.text).toContain("$1,620.00");

    // Day 13: the person writes that the baby came. The delivery is reported with the date and type from her words.
    w.answer("sdi.report_delivery", { status: "reported", claimId: "DI-1000-027-802", requestType: "Report Pregnancy Delivery Date", notes: "Sent." });
    await w.advanceTo(w.onDay(13));
    await w.userSays("She's here! Lucia was born yesterday, 10/26/2026, by C-section.");
    const report = w.tasks.at(-1)!;
    expect(report.label).toBe("report-delivery");
    expect(report.task.rules.join("\n")).toContain("state the delivery date written as 10/26/2026 and say that it was a cesarean (C-section) delivery");
    expect(report.task.context).toMatchObject({ claim: { claimId: "DI-1000-027-802" }, delivery: { date: "10/26/2026", type: "Cesarean section" } });
    expect(w.said.at(-1)).toMatchObject({ kind: "delivery_reported" });
    // The triage model was told the date, so "yesterday" can be worked out.
    expect(w.sorted[0]!.extract!.deliveryDate).toContain("Today is 2026-10-27");

    // The bonding form will ask for the child's name and sex: the person is asked now, and the process waits for her.
    expect(w.questions("person").map((q) => q.question)).toEqual(["One more thing for the bonding claim later on: what is the baby's full legal name, and is the baby a boy or a girl?"]);
    await w.answerQuestion("person", "Her full name is Lucia Marie Reyes. She's a girl.");

    // Day 16: EDD moves the end of disability.
    w.answer("sdi.read_inbox", { status: "read", notes: "One.", messages: [notice("Your Disability Insurance claim was extended", { claimId: "DI-1000-027-802", returnToWorkDate: "2026-12-21" })] });
    await w.advanceTo(w.onDay(16));
    await w.mail(NEW_MESSAGE);
    expect(w.said.at(-1)!.text).toContain("December 21, 2026");

    // A quiet stretch: with no mail for three weeks the Inbox is read anyway, and finds nothing.
    w.answer("sdi.read_inbox", { status: "read", notes: "Nothing new.", messages: [] });
    const before = w.tasks.length;
    await w.advanceTo(w.onDay(60));
    expect(w.tasks.slice(before).map((t) => `${t.label} day ${Math.floor((Date.parse(t.at) - START) / DAY)}`)).toEqual(["read-inbox day 37", "read-inbox day 58"]);

    // Day 67: the last payment and the New Mother form arrive together, as two emails. One Inbox read covers both.
    w.answer("sdi.read_inbox", {
      status: "read",
      notes: "Three.",
      messages: [
        notice("Final Payment Issued", { claimId: "DI-1000-027-802", returnToWorkDate: "2026-12-21" }),
        notice("Additional Benefits for New Mothers"),
        notice("DE 2501FP, Paid Family Leave New Mother", { formNumber: "DE 2501FP", offersForm: true }),
      ],
    });
    w.answer("sdi.file_new_mother_bonding", { status: "filed", receiptNumber: "R1000000000031111", claimId: "PF-1000-031-111", bondingStartDate: "2026-12-21", notes: "Sent." });
    await w.advanceTo(w.onDay(67));
    const reads = w.tasks.filter((t) => t.label === "read-inbox").length;
    await w.mail(NEW_MESSAGE);
    await w.mail(NEW_MESSAGE);
    expect(w.tasks.filter((t) => t.label === "read-inbox")).toHaveLength(reads + 1);
    expect(w.said.at(-1)).toMatchObject({ kind: "disability_ended" });
    // The form cannot be sent before the leave begins. The process waits for that morning, then sends it.
    expect(w.tasks.at(-1)!.label).toBe("read-inbox");
    expect(w.engine.run(RUN)!.waiting[0]).toMatchObject({ on: "signal", until: "2026-12-21T14:00:00.000Z" }); // six in the morning in California
    await w.advanceTo(Date.parse("2026-12-21T14:00:00.000Z"));
    const form = w.tasks.at(-1)!;
    expect(form.label).toBe("file-new-mother-bonding");
    expect(form.task.context).toMatchObject({
      baby: { dateOfBirth: "10/26/2026", delivery: "cesarean", firstName: "Lucia", nameAndSexInThePersonsWords: "Her full name is Lucia Marie Reyes. She's a girl." },
      disability: { claimId: "DI-1000-027-802", lastDayOfDisabilityBenefits: "12/20/2026" },
    });
    expect(form.task.rules.join("\n")).toContain("which is 12/21/2026");
    expect(w.said.at(-1)).toMatchObject({ kind: "bonding_filed" });
    expect(w.said.at(-1)!.text).toContain("R1000000000031111");

    // EDD decides the bonding claim, and the process ends.
    w.answer("sdi.read_inbox", { status: "read", notes: "One.", messages: [notice("DE 429DF, Notice of Computation", { formNumber: "DE 429DF", claimId: "PF-1000-031-111", weeklyBenefitAmount: 1620, claimStartDate: "2026-12-21" })] });
    await w.advanceTo(w.onDay(73));
    await w.mail(NEW_MESSAGE);
    expect(w.said.at(-1)).toMatchObject({ kind: "bonding_approved" });
    const run = w.engine.run(RUN)!;
    expect(run.status).toBe("completed");
    expect(run.result).toEqual({
      status: "bonding_approved",
      disability: { receiptNumber: "R1000000000027802", claimId: "DI-1000-027-802", decision: "approved", weeklyBenefitAmount: 1620, returnToWorkDate: "2026-12-21", ended: true },
      delivery: { date: "2026-10-26", type: "cesarean" },
      bonding: { receiptNumber: "R1000000000031111", claimId: "PF-1000-031-111", startDate: "2026-12-21", decision: "approved", weeklyBenefitAmount: 1620 },
    } satisfies MaternityResult);
    expect(w.engine.nextWakeAt()).toBeUndefined();
    // Every browser task in the run, in order.
    expect(w.tasks.map((t) => t.kind)).toEqual([
      "sdi.file_disability_claim",
      "sdi.read_inbox",
      "sdi.report_delivery",
      "sdi.read_inbox",
      "sdi.read_inbox",
      "sdi.read_inbox",
      "sdi.read_inbox",
      "sdi.file_new_mother_bonding",
      "sdi.read_inbox",
    ]);
  });

  it("asks for the delivery date and type when the person's message leaves them out", async () => {
    const w = world();
    w.triageWith((ask): TriageResult => {
      if (/cesarean on|10\/26/i.test(ask.text)) return { branch: "birth_reported", sure: true, fields: { deliveryDate: "2026-10-26", deliveryType: "cesarean" }, why: "" };
      return { branch: "birth_reported", sure: true, fields: {}, why: "born, no details" };
    });
    await begin(w, FIXED);
    w.answer("sdi.report_delivery", { status: "reported", claimId: "DI-1", notes: "Sent." });
    await w.userSays("The baby is here!!");
    expect(w.tasks.map((t) => t.label)).toEqual(["file-disability-claim"]); // nothing is reported on a guess
    expect(w.questions("person")[0]!.question).toMatch(/the exact date the baby was born, and whether it was a vaginal or a cesarean/);
    await w.answerQuestion("person", "It was a cesarean on 10/26.");
    expect(w.tasks.at(-1)!.label).toBe("report-delivery");
    expect(w.tasks.at(-1)!.task.context).toMatchObject({ delivery: { date: "10/26/2026", type: "Cesarean section" } });
  });

  it("looks at the claim when no decision came in two weeks, and says when it waits on the doctor", async () => {
    const w = world();
    await begin(w);
    w.answer("sdi.check_claim", { status: "found", claimId: "DI-1000-027-802", claimStatus: "Medical Certification Needed", decision: "waiting_for_medical_certification", notes: "Read the claim." });
    await w.advanceTo(w.onDay(14) + HOUR);
    expect(w.tasks.at(-1)).toMatchObject({ label: "check-di-claim", kind: "sdi.check_claim" });
    expect(w.said.at(-1)).toMatchObject({ kind: "waiting_on_doctor" });
    expect(w.said.at(-1)!.text).toMatch(/Medical Certification Needed.*Dr\. Amara Okafor.*within 49 days/s);
    // And again two weeks on, if still nothing. (In between, the quiet check reads the Inbox.)
    w.answer("sdi.read_inbox", { status: "read", notes: "Nothing new.", messages: [] });
    await w.advanceTo(w.onDay(29));
    expect(w.tasks.filter((t) => t.label === "check-di-claim")).toHaveLength(2);
  });

  it("acts on a decision the claim check found when its notice was already opened and no Inbox read can bring it", async () => {
    const w = world();
    await begin(w);
    // The check opens the notice to read the decision, which marks it as viewed. The Inbox read that follows finds nothing new.
    w.answer("sdi.check_claim", { status: "found", claimId: "DI-1000-027-802", claimStatus: "Active", decision: "approved", weeklyBenefitAmount: 1620, notes: "Read the claim and its notice." });
    w.answer("sdi.read_inbox", { status: "read", notes: "Nothing new.", messages: [] });
    await w.advanceTo(w.onDay(14) + HOUR);
    expect(w.tasks.slice(-2).map((t) => t.label)).toEqual(["check-di-claim", "read-inbox"]);
    expect(w.said.at(-1)).toMatchObject({ kind: "disability_approved" });
    expect(w.said.at(-1)!.text).toMatch(/DI-1000-027-802.*\$1,620\.00/s);
    // The decision is settled: no further check on the claim, and the person is not told twice.
    await w.advanceTo(w.onDay(45));
    expect(w.tasks.filter((t) => t.label === "check-di-claim")).toHaveLength(1);
    expect(w.said.filter((s) => s.kind === "disability_approved")).toHaveLength(1);
  });

  it("reads the Inbox from the day of its last good read on, viewed or not, and acts on a message once", async () => {
    const w = world();
    await begin(w);
    const approval = notice("DE 429D, Notice of Computation", { formNumber: "DE 429D", claimId: "DI-1000-027-802", weeklyBenefitAmount: 1620, receivedOn: "2026-10-21" });
    // Day 7: the first read covers everything since the claim was filed.
    w.answer("sdi.read_inbox", { status: "read", notes: "One.", messages: [approval] });
    await w.advanceTo(w.onDay(7));
    await w.mail(NEW_MESSAGE);
    const reads = () => w.tasks.filter((t) => t.label === "read-inbox");
    expect(reads()[0]!.task.goal).toContain("received on or after 10/14/2026 whether it was viewed or not");
    expect(w.said.filter((s) => s.kind === "disability_approved")).toHaveLength(1);

    // Later that day more mail comes. The read takes in that day again, so it brings the approval a second time, worded a little differently.
    w.answer("sdi.read_inbox", {
      status: "read",
      notes: "Two.",
      messages: [{ ...approval, subject: "Notice of Computation (DE 429D)", summary: "Your claim is valid." }, notice("Your Claim Was Updated", { receivedOn: "2026-10-21", returnToWorkDate: "2026-12-08" })],
    });
    await w.advanceTo(w.onDay(7) + 2 * HOUR);
    await w.mail(NEW_MESSAGE);
    expect(reads()).toHaveLength(2);
    expect(reads()[1]!.task.goal).toContain("received on or after 10/21/2026 whether it was viewed or not");
    expect(w.said.filter((s) => s.kind === "disability_approved")).toHaveLength(1); // told once
    expect(w.said.at(-1)).toMatchObject({ kind: "disability_updated" }); // and the new message is acted on
  });

  it("lets the notice speak when the Inbox still shows it as new after the claim check", async () => {
    const w = world();
    await begin(w);
    w.answer("sdi.check_claim", { status: "found", claimId: "DI-1000-027-802", claimStatus: "Active", decision: "approved", notes: "Read the claim's page." });
    w.answer("sdi.read_inbox", { status: "read", notes: "One.", messages: [notice("DE 429D, Notice of Computation", { formNumber: "DE 429D", claimId: "DI-1000-027-802", weeklyBenefitAmount: 1620, maximumBenefitAmount: 84240 })] });
    await w.advanceTo(w.onDay(14) + HOUR);
    expect(w.said.filter((s) => s.kind === "disability_approved")).toHaveLength(1);
    expect(w.said.at(-1)!.text).toMatch(/\$84,240\.00/); // from the notice, which says more than the claim's page
  });

  it("ends on a denial and answers a request that only the claim check saw", async () => {
    const denied = world();
    await begin(denied);
    denied.answer("sdi.check_claim", { status: "found", claimId: "DI-1000-027-802", claimStatus: "Not Eligible", decision: "denied", reason: "Your employer has a Voluntary Plan.", notes: "Read the notice." });
    denied.answer("sdi.read_inbox", { status: "read", notes: "Nothing new.", messages: [] });
    await denied.advanceTo(denied.onDay(14) + HOUR);
    expect(denied.said.at(-1)).toMatchObject({ kind: "denied" });
    expect(denied.said.at(-1)!.text).toContain("Your employer has a Voluntary Plan.");
    expect(denied.questions("operator")).toHaveLength(1);
    await denied.answerQuestion("operator", "Called her.");
    expect(denied.engine.run(RUN)).toMatchObject({ status: "completed", result: { status: "disability_denied" } });

    const asked = world();
    await begin(asked);
    asked.answer("sdi.check_claim", { status: "found", claimId: "DI-1000-027-802", claimStatus: "Pending", decision: "more_information_needed", reason: "EDD asks which other last names you have used.", notes: "Read the request." });
    asked.answer("sdi.read_inbox", { status: "read", notes: "Nothing new.", messages: [] });
    asked.answer("sdi.answer_information_request", { status: "answered", whatEddAsked: "Other last names", whatWasAnswered: "Castillo", notes: "Sent." });
    await asked.advanceTo(asked.onDay(14) + HOUR);
    expect(asked.tasks.at(-1)).toMatchObject({ label: "answer-information-request" });
    expect(asked.tasks.at(-1)!.task.context).toMatchObject({ claim: { claimId: "DI-1000-027-802" } });
    expect(asked.said.at(-1)).toMatchObject({ kind: "request_answered" });
  });

  it("does not call a delivery reported until the site took it, and tries again when the person writes again", async () => {
    const w = world();
    birthTriage(w);
    await begin(w, FIXED);
    w.answer("sdi.report_delivery", { status: "blocked", blockedReason: "site_refused", notes: "The site would not take the request." }, { status: "reported", claimId: "DI-1000-027-802", notes: "Sent." });
    await w.userSays("She was born on the 26th by C-section!");
    expect(w.said.some((s) => s.kind === "problem")).toBe(true);
    await w.answerQuestion("operator", "Seen.");
    if (w.questions("person").length) await w.answerQuestion("person", "Lucia Reyes, a girl.");
    await w.userSays("She was born on the 26th by C-section. Did that go through?");
    // The first try failed, so nothing says it is reported, and this message brings a second try.
    expect(w.tasks.filter((t) => t.label === "report-delivery")).toHaveLength(2);
    expect(w.said.filter((s) => /delivery on .* is reported/.test(s.text))).toHaveLength(0);
    expect(w.engine.run(RUN)!.status).toBe("running");
  });

  it("puts the person's answer in a task whose builder passes on only some of the facts", async () => {
    const w = world();
    await begin(w);
    w.answer("sdi.read_inbox", { status: "missing_information", missing: ["Answer to your security question"], notes: "Sign-in asks a security question." }, (task) =>
      (task.context.answersFromThePerson as unknown[] | undefined)?.length ? { status: "read", notes: "Nothing new.", messages: [] } : { status: "blocked", blockedReason: "other", notes: "the answer never arrived" },
    );
    await w.mail(NEW_MESSAGE);
    await w.answerQuestion("person", "Poppy");
    const reads = w.tasks.filter((t) => t.label === "read-inbox");
    expect(reads).toHaveLength(2);
    expect(reads[1]!.task.context.answersFromThePerson).toEqual([{ asked: "Answer to your security question", answered: "Poppy" }]);
    expect(reads[1]!.task.context).toMatchObject({ login: FACTS.login }); // and still only the facts this task needs
    expect(w.questions("person")).toHaveLength(0);
  });

  it("asks the person for a fact the site wants and the file lacks, then runs the task again with the answer", async () => {
    const w = world();
    w.answer("sdi.file_disability_claim", { status: "missing_information", missing: ["Name of your health plan"], notes: "The form asks for the health plan." }, (task) =>
      (task.context.answersFromThePerson as unknown[] | undefined)?.length ? { status: "filed", receiptNumber: "R1", notes: "Submitted." } : { status: "blocked", blockedReason: "other", notes: "no answer given" },
    );
    await w.engine.ingest({ type: LEAVE_REQUESTED, subject: PERSON, payload: request() });
    await w.engine.idle();
    expect(w.engine.run(RUN)!.waiting[0]).toMatchObject({ on: "human", kind: "missing_fact" });
    expect(w.questions("person")[0]!.question).toBe("EDD's website asks for something I don't have from you: Name of your health plan. What should I enter?");
    await w.answerQuestion("person", "Kaiser Permanente");
    expect(w.tasks).toHaveLength(2);
    expect(w.tasks[1]!.task.context.answersFromThePerson).toEqual([{ asked: "Name of your health plan", answered: "Kaiser Permanente" }]);
    expect(w.said[0]).toMatchObject({ kind: "disability_filed" });
  });

  it("waits an hour and tries again when the site was failing", async () => {
    const w = world();
    w.answer("sdi.file_disability_claim", { status: "blocked", blockedReason: "site_error", notes: "The site showed Something Went Wrong three times." }, { status: "filed", receiptNumber: "R1", notes: "Submitted." });
    await w.engine.ingest({ type: LEAVE_REQUESTED, subject: PERSON, payload: request() });
    await w.engine.idle();
    expect(w.tasks).toHaveLength(1);
    expect(w.engine.nextWakeAt()?.getTime()).toBe(START + HOUR);
    await w.advanceTo(START + HOUR);
    expect(w.tasks).toHaveLength(2);
    expect(w.said[0]).toMatchObject({ kind: "disability_filed" });
  });

  it("asks an operator when the browser gives no report, and goes on when told to retry", async () => {
    const w = world();
    w.answer("sdi.file_disability_claim", new Error("the session ran out of turns"), new Error("the session ran out of turns"), { status: "filed", receiptNumber: "R1", notes: "Submitted." });
    await w.engine.ingest({ type: LEAVE_REQUESTED, subject: PERSON, payload: request() });
    await w.advanceTo(START + HOUR); // the engine's own second try, ten minutes on
    expect(w.tasks).toHaveLength(2);
    expect(w.questions("operator")[0]).toMatchObject({ kind: "task_failed" });
    expect(w.questions("operator")[0]!.question).toContain('"File a Disability Insurance claim for pregnancy" ended without a report');
    await w.answerQuestion("operator", "retry");
    expect(w.tasks).toHaveLength(3);
    expect(w.said[0]).toMatchObject({ kind: "disability_filed" });
  });

  it("does not file twice, and ends when EDD denies the claim", async () => {
    const w = world();
    w.answer("sdi.file_disability_claim", { status: "already_filed", claimId: "DI-1000-027-802", claimStatus: "Medical Certification Needed", notes: "A claim from last week is there." });
    await w.engine.ingest({ type: LEAVE_REQUESTED, subject: PERSON, payload: request() });
    await w.engine.idle();
    expect(w.said[0]).toMatchObject({ kind: "disability_already_filed" });
    expect(w.said[0]!.text).toContain("DI-1000-027-802");

    w.answer("sdi.read_inbox", { status: "read", notes: "One.", messages: [notice("DE 2517, Notice of Determination", { formNumber: "DE 2517", claimId: "DI-1000-027-802", summary: "Your employer has a Voluntary Plan, so the claim belongs with that plan." })] });
    await w.mail(NEW_MESSAGE);
    expect(w.said.at(-1)).toMatchObject({ kind: "denied" });
    expect(w.said.at(-1)!.text).toMatch(/Voluntary Plan.*right to appeal/s);
    await w.answerQuestion("operator", "noted");
    expect(w.engine.run(RUN)).toMatchObject({ status: "completed", result: { status: "disability_denied" } });
  });

  it("hands a notice no rule knows to the triage model, and answers EDD when that is what it asks", async () => {
    const w = world();
    await begin(w, FIXED);
    w.triageWith(() => ({ branch: "answer_request", sure: true, fields: {}, why: "EDD asks for a document" }));
    w.answer("sdi.read_inbox", { status: "read", notes: "One.", messages: [notice("Verification of Employment", { asksForSomething: true, whatItAsksFor: "Confirm your last day of work." })] });
    w.answer("sdi.answer_information_request", { status: "answered", whatEddAsked: "Last day of work", whatWasAnswered: "My last day of work was 10/04/2026.", notes: "Sent." });
    await w.mail(NEW_MESSAGE);
    expect(w.sorted[0]!.text).toContain("Verification of Employment");
    expect(w.sorted[0]!.branches.map((b) => b.id)).toEqual(["answer_request", "inform", "nothing"]);
    expect(w.tasks.at(-1)!.label).toBe("answer-information-request");
    expect(w.said.at(-1)).toMatchObject({ kind: "request_answered" });
    // A request EDD names itself needs no model.
    w.answer("sdi.read_inbox", { status: "read", notes: "One.", messages: [notice("Request for Additional Information", { asksForSomething: true })] });
    await w.advanceTo(w.onDay(1));
    await w.mail(NEW_MESSAGE);
    expect(w.sorted).toHaveLength(1);
    expect(w.tasks.filter((t) => t.label === "answer-information-request")).toHaveLength(2);
  });

  it("passes a message it has no step for to a person, and answers a question from what it knows", async () => {
    const w = world();
    await begin(w, FIXED);
    w.triageWith((ask) => (/how much|where/i.test(ask.text) ? { branch: "question", sure: true, fields: {}, why: "" } : { branch: "plan_change", sure: true, fields: {}, why: "wants to go back early" }));
    await w.userSays("Where does my claim stand?");
    expect(w.said.at(-1)).toMatchObject({ kind: "status" });
    expect(w.said.at(-1)!.text).toContain("receipt R1000000000027802");
    await w.userSays("I want to go back to work two weeks early.");
    expect(w.said.at(-1)).toMatchObject({ kind: "passed_on" });
    expect(w.questions("operator")[0]!.question).toContain("I want to go back to work two weeks early.");
    expect(w.tasks).toHaveLength(1); // nothing was done on the site
  });

  it("comes back the next day when the form is not accepted yet", async () => {
    const w = world();
    await begin(w);
    w.answer("sdi.read_inbox", { status: "read", notes: "", messages: [notice("Final Payment Issued"), notice("DE 2501FP, Paid Family Leave New Mother", { formNumber: "DE 2501FP" })] });
    w.answer("sdi.file_new_mother_bonding", { status: "not_yet", earliestDate: "2026-10-16", notes: "The form says the leave has not begun." }, { status: "filed", receiptNumber: "R2", notes: "Sent." });
    await w.mail(NEW_MESSAGE);
    // EDD named no end date, so the form is tried at once; it says not yet, and names the day.
    expect(w.tasks.at(-1)!.label).toBe("file-new-mother-bonding");
    expect(w.said.some((s) => s.kind === "bonding_filed")).toBe(false);
    await w.advanceTo(Date.parse("2026-10-16T13:00:00.000Z") + HOUR);
    expect(w.tasks.filter((t) => t.label === "file-new-mother-bonding")).toHaveLength(2);
    expect(w.said.at(-1)).toMatchObject({ kind: "bonding_filed" });
  });

  it("is picked up again by an event after it failed", async () => {
    const w = world();
    let broken = true;
    w.answer("sdi.file_disability_claim", { status: "filed", receiptNumber: "R1", notes: "Submitted." });
    w.engine.registerActivity("user.notify", (notice: { kind: string; text: string }) => {
      if (broken) throw new Error("the message service is down");
      w.said.push({ ...notice, at: "" });
      return { delivered: true };
    });
    await w.engine.ingest({ type: LEAVE_REQUESTED, subject: PERSON, payload: request() });
    await w.advanceTo(w.onDay(1));
    expect(w.engine.run(RUN)).toMatchObject({ status: "failed", error: "ActivityError: the message service is down" });
    broken = false;
    const retried = await w.engine.ingest({ type: RETRY_REQUESTED, subject: PERSON });
    expect(retried.retried).toEqual([RUN]);
    await w.engine.idle();
    expect(w.engine.run(RUN)!.status).toBe("running");
    expect(w.said[0]).toMatchObject({ kind: "disability_filed" });
    expect(w.tasks).toHaveLength(1); // the claim was not filed a second time
  });
});

/** What woke the model on this turn. */
const wokeBy = (turn: LoopTurnRequest): Record<string, unknown> => (turn.record.findLast((entry) => entry.type === "wake") as { data?: Record<string, unknown> } | undefined)?.data ?? {};

describe("a birth the person writes of while the process is busy", () => {
  it("counts \"yesterday\" from the day she wrote, in a loop step, not from the day the step got to her message", async () => {
    const w = world();
    await begin(w);
    w.answer("sdi.read_inbox", { status: "read", notes: "Nothing new.", messages: [] });
    w.answer("sdi.report_delivery", { status: "reported", claimId: "DI-1", notes: "Sent." });
    const shown: unknown[] = [];
    w.agentWith((turn): LoopChoice => {
      const woke = wokeBy(turn);
      const last = turn.record.at(-1);
      if (last?.type !== "wake") return { tool: "wait", args: {} };
      if (/how long/i.test(String(woke.text))) return { tool: "ask", args: { audience: "person", question: "Which day did you last work?" } };
      if (/born/i.test(String(woke.text))) {
        shown.push(woke.datesInHerWords);
        return { tool: "run_task", args: { task: "report_delivery", args: { deliveryDate: (woke.datesInHerWords as string[] | undefined)?.[0], deliveryType: "cesarean" } } };
      }
      return { tool: "wait", args: {} };
    });
    // October 14: a question to her that she never answers. It stays open for five days.
    await w.userSays("How long does EDD take?");
    expect(w.questions("person")).toHaveLength(1);
    // October 15: she writes of the birth. The step is still waiting on its question.
    await w.advanceTo(w.onDay(1));
    await w.userSays("She was born yesterday, by C-section.");
    expect(w.tasks.map((t) => t.label)).toEqual(["file-disability-claim"]);
    // October 19 and after: the question runs out, and the step reads her message.
    await w.advanceTo(w.onDay(6));
    expect(shown).toEqual([["2026-10-14"]]);
    expect(w.tasks.at(-1)!.label).toBe("report-delivery");
    expect(w.tasks.at(-1)!.task.context).toMatchObject({ delivery: { date: "10/14/2026", type: "Cesarean section" } });
    expect(w.knowledge.profile(PERSON).facts["baby.dateOfBirth"]!.value).toBe("2026-10-14T00:00:00-07:00");
  });

  it("tells the triage model the day she wrote, in the fixed code", async () => {
    const w = world();
    w.triageWith((ask): TriageResult => (/born/i.test(ask.text) ? { branch: "birth_reported", sure: true, fields: { deliveryDate: "2026-10-14", deliveryType: "cesarean" }, why: "" } : { branch: "other", sure: false, fields: {}, why: "unclear" }));
    await begin(w, FIXED);
    w.answer("sdi.report_delivery", { status: "reported", claimId: "DI-1", notes: "Sent." });
    // October 14: a message the process has no step for. An operator is asked, and has three days.
    await w.userSays("Can I move my leave?");
    expect(w.questions("operator")).toHaveLength(1);
    await w.advanceTo(w.onDay(1));
    await w.userSays("She was born yesterday, by C-section.");
    await w.advanceTo(w.onDay(4));
    const asked = w.sorted.find((ask) => /born/i.test(ask.text))!;
    expect(asked.extract!.deliveryDate).toContain("She wrote this on 2026-10-15");
    expect(asked.extract!.deliveryDate).not.toContain("Today is 2026-10-15");
  });
});

describe("the type of delivery in a loop step", () => {
  it("reads the type from her words", () => {
    expect(deliveryTypesIn("Lucia was born yesterday by C-section.")).toEqual(["cesarean"]);
    expect(deliveryTypesIn("an emergency caesarean, but all is well")).toEqual(["cesarean"]);
    expect(deliveryTypesIn("It was a vaginal delivery, no complications.")).toEqual(["vaginal"]);
    expect(deliveryTypesIn("She delivered vaginally. No c-section needed.")).toEqual(["vaginal"]);
    expect(deliveryTypesIn("We planned a natural birth but it ended in a c section")).toEqual(["vaginal", "cesarean"]);
    expect(deliveryTypesIn("My baby was born on October 15, 2026")).toEqual([]);
    expect(deliveryTypesIn("The intersection was busy; the delivery van came.")).toEqual([]);
  });

  it("does not tell EDD a type of delivery she never gave, and asks her instead", async () => {
    const w = world();
    await begin(w);
    w.answer("sdi.read_inbox", { status: "read", notes: "Nothing new.", messages: [] });
    w.answer("sdi.report_delivery", { status: "reported", claimId: "DI-1", notes: "Sent." });
    const report = { tool: "run_task", args: { task: "report_delivery", args: { deliveryDate: "2026-10-15", deliveryType: "cesarean" } } };
    const steps: LoopChoice[] = [report, { tool: "ask", args: { audience: "person", question: "Was it a vaginal or a cesarean delivery?" } }, report];
    let n = 0;
    w.agentWith(() => steps[n++] ?? { tool: "wait", args: {} });
    await w.advanceTo(w.onDay(2));
    await w.userSays("My baby was born on October 15, 2026");
    // The model gave a type she had not: nothing went to EDD and nothing into her profile.
    expect(w.tasks.map((t) => t.label)).toEqual(["file-disability-claim"]);
    expect(w.knowledge.profile(PERSON).facts["baby.deliveryType"]).toBeUndefined();
    expect(JSON.stringify(w.engine.history(RUN))).toContain("The person did not say it was a cesarean delivery");
    await w.answerQuestion("person", "It was a C-section.");
    expect(w.tasks.at(-1)!.label).toBe("report-delivery");
    expect(w.tasks.at(-1)!.task.context).toMatchObject({ delivery: { date: "10/15/2026", type: "Cesarean section" } });
    const [message, answer] = w.knowledge.records(PERSON, { kind: "message" }).map((record) => record.id);
    expect(w.knowledge.profile(PERSON).facts["baby.deliveryType"]).toMatchObject({ value: "cesarean", sources: [{ record: message }, { record: answer }] });
  });
});

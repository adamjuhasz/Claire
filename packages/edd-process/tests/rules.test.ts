import { checkOutcome, type BrowserTask } from "@claire/browser-task";
import type { StoredEvent } from "@claire/workflow";
import { describe, expect, it } from "vitest";
import {
  addDaysTo,
  answerInformationRequest,
  atLocal,
  checkClaim,
  classifyNotice,
  codeIn,
  dollars,
  fileBondingClaim,
  noticeFromCheck,
  noticeKey,
  noticeKindFor,
  fileDisabilityClaim,
  fileNewMotherBonding,
  findVerification,
  claimIdFor,
  findVerificationInMail,
  isFromEdd,
  isIsoDate,
  isReceiptMail,
  isSecurityMail,
  linkIn,
  localDate,
  longDate,
  MAIL_RECEIVED,
  mailEvent,
  messages,
  programOf,
  readInbox,
  reportDelivery,
  TASK_KINDS,
  updateAddress,
  type MailPayload,
} from "../src/index.ts";

const base = { startUrl: "http://edd.test/myedd/s/login", facts: { login: { email: "maya@example.com", password: "pw" }, me: { legalName: "Maya R Reyes" }, leave: { firstDay: "10/05/2026" }, newAddress: { line1: "2718 Foothill Blvd" } } };

describe("the task catalog", () => {
  const all: BrowserTask[] = [
    fileDisabilityClaim(base),
    readInbox(base),
    checkClaim({ ...base, program: "DI" }),
    reportDelivery({ ...base, delivery: { date: "2026-10-26", type: "cesarean" } }),
    fileNewMotherBonding(base),
    fileBondingClaim({ ...base, files: [{ name: "birth-certificate.pdf", description: "Certified copy." }] }),
    answerInformationRequest(base),
    updateAddress(base),
  ];

  it("has one builder for each kind, and every task can report missing information or a block", () => {
    expect(all.map((task) => task.kind)).toEqual([...TASK_KINDS]);
    for (const task of all) {
      expect(Object.keys(task.outcome.statuses)).toEqual(expect.arrayContaining(["missing_information", "blocked"]));
      expect(task.startUrl).toBe(base.startUrl);
      expect(task.goal).toMatch(/Done means/);
      // Every field a status needs is a field the report has.
      for (const status of Object.values(task.outcome.statuses)) for (const field of status.required ?? []) expect(task.outcome.fields[field], `${task.kind} ${field}`).toBeDefined();
    }
  });

  it("gives a task only the facts it needs", () => {
    expect(Object.keys(readInbox(base).context)).toEqual(["login"]);
    expect(Object.keys(checkClaim({ ...base, program: "PFL", claimId: "PF-1" }).context)).toEqual(["login", "claim"]);
    expect(Object.keys(updateAddress(base).context)).toEqual(["login", "me", "newAddress"]);
    // A filing gets the whole file, and what the person agreed to.
    expect(Object.keys(fileDisabilityClaim(base).context)).toEqual(["login", "me", "leave", "newAddress", "authorizations"]);
  });

  it("names the form or the request the process calls for, and no click path", () => {
    expect(reportDelivery({ ...base, delivery: { date: "2026-10-26", type: "vaginal" } }).rules.join("\n")).toMatch(/Get Claim Help.*Report Pregnancy Delivery Date.*10\/26\/2026.*vaginal delivery/s);
    expect(fileNewMotherBonding({ ...base, bondingStart: "2026-12-21" }).rules.join("\n")).toMatch(/DE 2501FP.*Do not start a Paid Family Leave claim from New Claim.*12\/21\/2026/s);
    expect(fileDisabilityClaim({ ...base, account: "none" }).rules.join("\n")).toContain("has no myEDD account yet");
    expect(fileDisabilityClaim({ ...base, account: "password_forgotten" }).rules.join("\n")).toContain("forgotten password path");
    for (const task of all) expect(task.rules.join("\n")).not.toMatch(/click|button|#main_|\.aspx/i);
  });

  it("checks a report against the task", () => {
    const inbox = readInbox(base).outcome;
    expect(checkOutcome(inbox, { status: "read", notes: "None new.", messages: [] }).ok).toBe(true);
    expect(checkOutcome(inbox, { status: "read", notes: "One.", messages: [{ subject: "DE 429D, Notice of Computation", receivedOn: "2026-10-21", summary: "Approved.", asksForSomething: false, weeklyBenefitAmount: 1620 }] }).ok).toBe(true);
    expect(checkOutcome(inbox, { status: "read", notes: "One.", messages: [{ subject: "DE 429D", receivedOn: "10/21/2026", summary: "Approved.", asksForSomething: false }] })).toEqual({ ok: false, problems: ["messages[0].receivedOn should be a date written YYYY-MM-DD, for example 2026-10-21"] });
    expect(checkOutcome(fileNewMotherBonding(base).outcome, { status: "not_yet", notes: "Too early." })).toEqual({ ok: false, problems: ["status not_yet needs earliestDate"] });
    expect(checkOutcome(checkClaim({ ...base, program: "DI" }).outcome, { status: "found", claimId: "DI-1", claimStatus: "Not Eligible", decision: "refused", notes: "x" }).ok).toBe(false);
  });

  it("asks a filed report whether the account was set up, only where the task sets one up", () => {
    const filed = { status: "filed", receiptNumber: "R1000000000012345", notes: "Sent." };
    for (const account of ["none", "login_only"] as const) {
      const outcome = fileDisabilityClaim({ ...base, account }).outcome;
      expect(checkOutcome(outcome, filed)).toEqual({ ok: false, problems: ["status filed needs accountCreated"] });
      expect(checkOutcome(outcome, { ...filed, accountCreated: true }).ok).toBe(true);
      // False is an answer, not a gap.
      expect(checkOutcome(outcome, { ...filed, accountCreated: false })).toEqual({ ok: true, outcome: { ...filed, accountCreated: false } });
      // Only a filed report owes the answer.
      expect(checkOutcome(outcome, { status: "already_filed", claimId: "DI-1000-000-001", claimStatus: "Pending", notes: "Already there." }).ok).toBe(true);
    }
    for (const account of [undefined, "registered", "password_forgotten"] as const) {
      const outcome = fileDisabilityClaim({ ...base, account }).outcome;
      expect(checkOutcome(outcome, filed).ok).toBe(true);
      expect(checkOutcome(outcome, { ...filed, accountCreated: false }).ok).toBe(true);
    }
  });
});

describe("what the person is told", () => {
  const notice = { subject: "DE 429D", receivedOn: "2026-10-21", summary: "Approved.", asksForSomething: false, claimStartDate: "2026-10-05" };

  it("takes every figure from the rule records, for the day of the person's own claim", () => {
    expect(messages.diFiled({ filedLate: true, disabilityStart: "2026-08-01" })).toContain("after EDD's 49-day filing deadline");
    expect(messages.diApproved(notice, "2026-10-21")).toContain("The first seven days are an unpaid waiting period");
    expect(messages.denied(notice, "Disability Insurance", "2026-10-21")).toContain("You have the right to appeal within 30 days of the notice.");
    expect(messages.waitingOnDoctor({ disabilityStart: "2026-10-05" })).toContain("EDD needs it within 49 days of the day your disability began.");
    expect(messages.deliveryReported({ date: "2026-10-26", type: "cesarean" })).toContain("a cesarean delivery normally runs eight weeks from the birth");
    expect(messages.deliveryReported({ date: "2026-10-26", type: "vaginal" })).toContain("a vaginal delivery normally runs six weeks from the birth");
  });

  it("says a sentence without its number when the records hold none for that day, and never guesses one", () => {
    // The records start in 2025.
    expect(messages.diFiled({ filedLate: true, disabilityStart: "2019-03-01" })).toContain("after EDD's filing deadline, so EDD may not pay the late days");
    expect(messages.diFiled({ filedLate: true })).toContain("after EDD's filing deadline");
    expect(messages.diApproved({ ...notice, claimStartDate: "2019-03-01" }, "2019-03-20")).toContain("The claim starts with an unpaid waiting period");
    expect(messages.denied({ ...notice, receivedOn: "2019-03-20" }, "Disability Insurance", "2019-03-20")).toContain("You have the right to appeal. Someone from our team");
    expect(messages.waitingOnDoctor({})).toContain("EDD cannot decide the claim without it.");
    expect(messages.deliveryReported({ date: "2019-03-01", type: "vaginal" })).not.toMatch(/weeks/);
  });
});

describe("EDD's messages", () => {
  const m = (subject: string, over: Record<string, unknown> = {}) => ({ subject, receivedOn: "2026-10-21", summary: "", asksForSomething: false, ...over });

  it.each([
    ["DE 429D, Notice of Computation", { formNumber: "DE 429D" }, "di_computation"],
    ["DE 429DF, Notice of Computation", { formNumber: "DE429DF" }, "pfl_computation"],
    ["DE 429DF, Notice of Computation", {}, "pfl_computation"],
    ["Notice of Computation", { claimId: "PF-1000-031-111" }, "pfl_computation"],
    ["Notice of Computation", { claimId: "DI-1000-027-802" }, "di_computation"],
    ["DE 2517, Notice of Determination", {}, "denied"],
    ["Request for Additional Information", {}, "information_requested"],
    ["We Still Need Information", {}, "information_requested"],
    ["Your Disability Insurance claim was extended", {}, "claim_extended"],
    ["Your Disability Insurance claim was updated", {}, "claim_extended"],
    ["Final Payment Issued", {}, "final_payment"],
    ["Additional Benefits for New Mothers", {}, "new_mother_info"],
    ["DE 2501FP, Paid Family Leave New Mother", { formNumber: "DE 2501FP" }, "new_mother_form"],
    ["We Received Your Claim Update Request", {}, "update_received"],
    ["We Could Not Accept Your Bonding Document", {}, "document_rejected"],
    ["Verification of Employment", {}, "unknown"],
  ])("%s %j is %s", (subject, over, kind) => {
    expect(classifyNotice(m(subject, over))).toBe(kind);
  });

  it("knows which program a message is about", () => {
    expect(programOf(m("DE 2517, Notice of Determination", { claimId: "PF-1000-031-111" }))).toBe("PFL");
    expect(programOf(m("DE 2517, Notice of Determination", { claimId: "DI-1000-027-802" }))).toBe("DI");
    expect(programOf(m("Final Payment Issued"))).toBe("DI");
    expect(programOf(m("Something else"))).toBeUndefined();
  });

  it("names a message the same way each time it is read, whatever the reader made of its subject", () => {
    const first = m("DE 429D, Notice of Computation", { formNumber: "DE 429D", receivedOn: "2026-10-21", claimId: "DI-1000-027-802" });
    const again = m("Notice of Computation (DE 429D)", { formNumber: "DE 429D", receivedOn: "2026-10-21" });
    expect(noticeKey(again)).toBe(noticeKey(first));
    expect(noticeKey({ ...first, receivedOn: "2026-10-22" })).not.toBe(noticeKey(first));
    // Where no rule knows the kind, the subject is what tells two messages of one day apart.
    expect(noticeKey(m("Verification of Employment"))).not.toBe(noticeKey(m("Important Tax Information")));
    expect(noticeKey(m("Verification of Employment"))).toBe(noticeKey(m("  verification of employment. ")));
  });

  it("can ask an Inbox read to take in viewed messages from a day on, and asks only for unviewed ones otherwise", () => {
    const base = { startUrl: "http://edd.test/", facts: { login: { email: "maya@example.com" } } };
    const plain = readInbox(base);
    expect(`${plain.goal} ${plain.rules.join(" ")}`).not.toMatch(/whether it was viewed or not|as well/);
    const wide = readInbox({ ...base, alsoSince: "2026-10-21" });
    expect(wide.goal).toContain("every message received on or after 10/21/2026 whether it was viewed or not");
    expect(wide.rules.join(" ")).toContain("Open each message received on or after 10/21/2026 as well, even if the list shows it as viewed");
    expect(wide.rules).toHaveLength(plain.rules.length + 1);
  });

  it("puts a claim check's decision in the shape of the notice EDD sends for it", () => {
    for (const program of ["DI", "PFL"] as const) {
      for (const decision of ["approved", "denied", "more_information_needed"]) {
        const notice = noticeFromCheck(program, { status: "found", claimId: program === "DI" ? "DI-1000-027-802" : "PF-1000-031-200", claimStatus: "Some status", decision }, "2026-10-28")!;
        expect(classifyNotice(notice)).toBe(noticeKindFor(program, decision));
        expect(programOf(notice)).toBe(program);
      }
      expect(noticeFromCheck(program, { status: "found", decision: "pending" }, "2026-10-28")).toBeUndefined();
      expect(noticeFromCheck(program, { status: "found", decision: "waiting_for_medical_certification" }, "2026-10-28")).toBeUndefined();
    }
    const denied = noticeFromCheck("DI", { decision: "denied", claimStatus: "Not Eligible", reason: "Your employer has a Voluntary Plan.", nextStep: "You may appeal within 30 days." }, "2026-10-28")!;
    expect(denied).toMatchObject({ formNumber: "DE 2517", receivedOn: "2026-10-28", summary: "Your employer has a Voluntary Plan. You may appeal within 30 days." });
    expect(noticeFromCheck("DI", { decision: "approved", claimStatus: "Active", weeklyBenefitAmount: 1620 }, "2026-10-28")).toMatchObject({ formNumber: "DE 429D", weeklyBenefitAmount: 1620, summary: "The claim shows as: Active." });
  });
});

describe("mail", () => {
  const mail = (over: Partial<MailPayload>): MailPayload => ({ channel: "email", from: "noreply@edd.ca.gov", subject: "", body: "", ...over });
  const code = mail({ subject: "myEDD Verification Code", body: "Your myEDD verification code is 482913. It expires in 10 minutes." });
  const text = mail({ channel: "sms", from: "myEDD", subject: "Text message from myEDD", body: "myEDD: 771204 is your verification code." });
  const confirm = mail({ subject: "Confirm Your Email for myEDD", body: "Select the link to confirm: http://edd.test/myedd/confirm?token=abc123", link: "http://edd.test/myedd/confirm?token=abc123" });
  const notice = mail({ from: "noreply-sdio@edd.ca.gov", subject: "You have a new message in SDI Online", body: "Log in to read it. Reference 20261021." });
  const receipt = mail({ subject: "We received your Disability Insurance application" });
  const other = mail({ from: "hr@goldenpoppy.example", subject: "Your leave paperwork", body: "Please send us form 123456 when you can." });

  it("tells sign-in mail, receipts and EDD notices apart", () => {
    expect([code, text, confirm, notice, receipt, other].map(isSecurityMail)).toEqual([true, true, true, false, false, false]);
    expect([code, notice, receipt, other].map(isReceiptMail)).toEqual([false, false, true, false]);
    expect([notice, receipt, other].map(isFromEdd)).toEqual([true, true, false]);
    expect(codeIn(code)).toBe("482913");
    expect(codeIn(notice)).toBeUndefined(); // an eight-digit number is not a code
    expect(linkIn(confirm)).toBe("http://edd.test/myedd/confirm?token=abc123");
  });

  it("reads a code that a phone call spoke digit by digit, and no longer run of digits", () => {
    const call = mail({ channel: "sms", from: "myEDD", subject: "Phone call from myEDD", body: "This is the Employment Development Department. Your myEDD verification code is 4 8 2 9 1 3. This code expires in 5 minutes." });
    expect(isSecurityMail(call)).toBe(true);
    expect(codeIn(call)).toBe("482913");
    expect(codeIn(mail({ body: "Call 1 8 0 0 4 8 0 3 2 8 7 for help." }))).toBeUndefined();
    expect(codeIn(mail({ body: "Your code is 4 8 2 9 1 3 7." }))).toBeUndefined();
  });

  it("takes a code from security mail only, whatever other mail came since", () => {
    const at = (minute: number) => new Date(Date.UTC(2026, 9, 14, 16, minute)).toISOString();
    const pile = [
      { id: "a", at: at(0), mail: code },
      { id: "b", at: at(3), mail: other }, // "form 123456": six digits, and not a code
    ];
    expect(findVerificationInMail(pile, { kind: "code", after: at(0) })).toMatchObject({ value: "482913", id: "a" });
    expect(findVerificationInMail(pile, { kind: "code", after: at(1) })).toBeUndefined();
  });

  it("finds the newest code or link that came after a given time", () => {
    const at = (minute: number) => new Date(Date.UTC(2026, 9, 14, 16, minute)).toISOString();
    const events = [
      mailEvent("maya", { id: "1", ...code, sentAt: at(0) }),
      mailEvent("maya", { id: "2", ...notice, sentAt: at(5) }),
      mailEvent("maya", { id: "3", ...text, sentAt: at(10) }),
      mailEvent("maya", { id: "4", ...confirm, sentAt: at(12) }),
    ].map((event, i): StoredEvent => ({ seq: i + 1, id: event.id!, type: event.type, subject: event.subject, payload: event.payload, at: event.at!, receivedAt: event.at! }));
    expect(events.every((event) => event.type === MAIL_RECEIVED)).toBe(true);
    expect(findVerification(events, { kind: "code", after: at(0) })?.value).toBe("771204");
    expect(findVerification(events, { kind: "code", after: at(11) })).toBeUndefined(); // the old codes are not handed out again
    expect(findVerification(events.slice(0, 2), { kind: "code", after: at(0) })?.value).toBe("482913");
    expect(findVerification(events, { kind: "link", after: at(0) })?.value).toBe("http://edd.test/myedd/confirm?token=abc123");
    expect(findVerification(events.slice(0, 3), { kind: "link", after: at(0) })).toBeUndefined();

    // The same from mail read straight out of a mailbox, with no event around it.
    const mail = [
      { id: "a", at: at(0), mail: code },
      { id: "b", at: at(10), mail: text },
      { id: "c", at: at(12), mail: confirm },
    ];
    expect(findVerificationInMail(mail, { kind: "code", after: at(0) })).toMatchObject({ value: "771204", id: "b" });
    // A code that was handed out is passed over; the one before it is then the newest.
    expect(findVerificationInMail(mail, { kind: "code", after: at(0), used: new Set(["b"]) })).toMatchObject({ value: "482913", id: "a" });
    expect(findVerificationInMail(mail, { kind: "link", after: at(0) })?.id).toBe("c");
    expect(findVerificationInMail([], { kind: "code", after: at(0) })).toBeUndefined();
  });
});

describe("dates and money", () => {
  it("reads and writes calendar dates without a clock", () => {
    expect(isIsoDate("2026-10-26")).toBe(true);
    expect(["2026-13-01", "2026-02-30", "10/26/2026", "", undefined].map(isIsoDate)).toEqual([false, false, false, false, false]);
    expect(addDaysTo("2026-12-21", -1)).toBe("2026-12-20");
    expect(addDaysTo("2026-12-31", 1)).toBe("2027-01-01");
    expect(longDate("2026-10-26")).toBe("October 26, 2026");
    expect(dollars(1620)).toBe("$1,620.00");
    expect(dollars(84240.5)).toBe("$84,240.50");
  });

  it("finds a local morning in summer and in winter time", () => {
    expect(atLocal("2026-10-19", 6, "America/Los_Angeles").toISOString()).toBe("2026-10-19T13:00:00.000Z");
    expect(atLocal("2026-12-21", 6, "America/Los_Angeles").toISOString()).toBe("2026-12-21T14:00:00.000Z");
    expect(localDate(new Date("2026-10-27T05:30:00.000Z"), "America/Los_Angeles")).toBe("2026-10-26");
  });
});

describe("a Claim ID from a report", () => {
  it("is kept for its own program and dropped when it names the other program's claim", () => {
    expect(claimIdFor("PFL", "PF-1000-031-111")).toBe("PF-1000-031-111");
    expect(claimIdFor("PFL", " DI-1000-027-802 ")).toBeUndefined();
    expect(claimIdFor("DI", "di-1000-027-802")).toBe("di-1000-027-802");
    expect(claimIdFor("DI", "PF-1000-031-111")).toBeUndefined();
    expect(claimIdFor("PFL", undefined)).toBeUndefined();
    expect(claimIdFor("PFL", "")).toBeUndefined();
  });

  it("is asked for by program on the filing tasks, so the agent does not hand back the ID it was given", () => {
    const login = { site: "myEDD", email: "m@example.com", password: "pw" };
    const mother = fileNewMotherBonding({ facts: { login }, startUrl: "http://127.0.0.1/", diClaimId: "DI-1000-027-802" });
    const field = mother.outcome.fields!.claimId!.description!;
    expect(field).toMatch(/Paid Family Leave/);
    expect(field).toMatch(/starts with PF/);
    expect(field).toMatch(/Never put the disability claim's ID here/);
  });
});

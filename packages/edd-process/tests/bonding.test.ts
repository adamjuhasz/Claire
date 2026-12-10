import { describe, expect, it } from "vitest";
import { LEAVE_REQUESTED, type BondingResult, type LeaveRequestPayload } from "../src/index.ts";
import { HOUR, NEW_MESSAGE, notice, PERSON, START, world } from "./support.ts";

const RUN = `edd.bonding-leave:${PERSON}`;
const FACTS = {
  login: { site: "myEDD", email: "daniel@example.com", password: "pw" },
  child: { name: "Theo J Brooks", dateOfBirth: "09/23/2026", relationship: "My biological child" },
  leave: { firstDayOfBondingLeave: "10/19/2026", firstDayOfBondingLeaveIso: "2026-10-19" },
  work: { employers: [{ name: "Sierra Tide Software Inc" }] },
};
const FILES = [
  { name: "birth-certificate.pdf", description: "Certified copy of the child's birth certificate." },
  { name: "hospital-discharge-summary.pdf", description: "Discharge paperwork." },
];
const request = (): LeaveRequestPayload => ({ kind: "bonding", site: { startUrl: "http://edd.test/myedd/s/login" }, facts: FACTS, files: FILES });

describe("the bonding process", () => {
  it("waits for the first day of leave, files with proof, and ends on EDD's decision", async () => {
    const w = world();
    w.answer("sdi.file_bonding_claim", { status: "filed", receiptNumber: "R1000000000031200", claimId: "PF-1000-031-200", proofUploaded: true, proofFile: "birth-certificate.pdf", notes: "Sent." });
    const started = await w.engine.ingest({ type: LEAVE_REQUESTED, subject: PERSON, payload: request() });
    expect(started.started).toEqual([RUN]); // the maternity workflow listens to the same event and leaves this one alone
    await w.engine.idle();

    // The leave begins in five days. EDD takes no bonding claim before then, so nothing is filed yet.
    expect(w.tasks).toHaveLength(0);
    expect(w.engine.run(RUN)!.waiting).toEqual([{ on: "timer", cmd: 1, until: "2026-10-19T13:00:00.000Z" }]);
    await w.advanceTo(Date.parse("2026-10-19T13:00:00.000Z"));
    expect(w.tasks.map((t) => t.kind)).toEqual(["sdi.file_bonding_claim"]);
    expect(w.tasks[0]!.task.files).toEqual(FILES);
    expect(w.said[0]).toMatchObject({ kind: "bonding_filed" });
    expect(w.said[0]!.text).toMatch(/R1000000000031200.*birth-certificate\.pdf as proof/s);

    w.answer("sdi.read_inbox", { status: "read", notes: "One.", messages: [notice("DE 429DF, Notice of Computation", { formNumber: "DE 429DF", claimId: "PF-1000-031-200", weeklyBenefitAmount: 1681 })] });
    await w.advanceTo(Date.parse("2026-10-24T17:00:00.000Z"));
    await w.mail(NEW_MESSAGE);
    expect(w.said.at(-1)!.text).toContain("$1,681.00");
    expect(w.engine.run(RUN)).toMatchObject({ status: "completed", result: { status: "approved", receiptNumber: "R1000000000031200", claimId: "PF-1000-031-200", weeklyBenefitAmount: 1681, proofUploaded: true } satisfies BondingResult });
  });

  it("ends on a decision the claim check found when its notice was already opened", async () => {
    const w = world();
    w.answer("sdi.file_bonding_claim", { status: "filed", receiptNumber: "R1000000000031200", claimId: "PF-1000-031-200", proofUploaded: true, proofFile: "birth-certificate.pdf", notes: "Sent." });
    w.answer("sdi.check_claim", { status: "found", claimId: "PF-1000-031-200", claimStatus: "Active", decision: "approved", weeklyBenefitAmount: 1681, notes: "Read the claim and its notice." });
    w.answer("sdi.read_inbox", { status: "read", notes: "Nothing new.", messages: [] });
    await w.engine.ingest({ type: LEAVE_REQUESTED, subject: PERSON, payload: { ...request(), facts: { ...FACTS, leave: { firstDayOfBondingLeave: "10/07/2026", firstDayOfBondingLeaveIso: "2026-10-07" } } } });
    await w.advanceTo(START + 15 * 86_400_000);
    expect(w.tasks.map((t) => t.label)).toContain("check-pfl-claim");
    expect(w.said.at(-1)).toMatchObject({ kind: "bonding_approved" });
    expect(w.engine.run(RUN)).toMatchObject({ status: "completed", result: { status: "approved", claimId: "PF-1000-031-200", weeklyBenefitAmount: 1681 } });
  });

  it("files at once when the leave has begun, and flags a claim filed without proof", async () => {
    const w = world();
    w.answer("sdi.file_bonding_claim", { status: "filed", receiptNumber: "R2", proofUploaded: false, notes: "The site refused every file." });
    await w.engine.ingest({ type: LEAVE_REQUESTED, subject: PERSON, payload: { ...request(), facts: { ...FACTS, leave: { firstDayOfBondingLeave: "10/07/2026", firstDayOfBondingLeaveIso: "2026-10-07" } } } });
    await w.engine.idle();
    expect(w.tasks).toHaveLength(1);
    expect(w.said[0]!.text).toContain("EDD still needs a document that proves your relationship");
    expect(w.questions("operator")[0]!.question).toContain("filed without an accepted proof of relationship");
  });

  it("does not pass on a disability Claim ID that a report gave for the bonding claim", async () => {
    const w = world();
    w.answer("sdi.file_bonding_claim", { status: "filed", receiptNumber: "R4", claimId: "DI-1000-027-802", proofUploaded: true, proofFile: "birth-certificate.pdf", notes: "Sent." });
    await w.engine.ingest({ type: LEAVE_REQUESTED, subject: PERSON, payload: { ...request(), facts: { ...FACTS, leave: {} } } });
    await w.engine.idle();
    expect(w.said[0]).toMatchObject({ kind: "bonding_filed" });
    expect(w.said[0]!.text).toContain("Receipt number: R4.");
    expect(w.said[0]!.text).not.toContain("Claim ID");
    // EDD's own notice names the claim, and that ID is the one kept.
    w.answer("sdi.read_inbox", { status: "read", notes: "One.", messages: [notice("DE 429DF, Notice of Computation", { formNumber: "DE 429DF", claimId: "PF-1000-031-200", weeklyBenefitAmount: 1681 })] });
    await w.advanceTo(START + 2 * HOUR);
    await w.mail(NEW_MESSAGE);
    expect(w.engine.run(RUN)).toMatchObject({ status: "completed", result: { claimId: "PF-1000-031-200" } });
  });

  it("tells the person and an operator when EDD refuses the document, and keeps waiting for the decision", async () => {
    const w = world();
    w.answer("sdi.file_bonding_claim", { status: "filed", receiptNumber: "R3", proofUploaded: true, proofFile: "hospital-discharge-summary.pdf", notes: "Sent." });
    await w.engine.ingest({ type: LEAVE_REQUESTED, subject: PERSON, payload: { ...request(), facts: { ...FACTS, leave: {} } } });
    await w.engine.idle();
    w.answer("sdi.read_inbox", { status: "read", notes: "One.", messages: [notice("We Could Not Accept Your Bonding Document", { summary: "The document does not show your relationship to the child.", asksForSomething: true })] });
    await w.advanceTo(START + 2 * HOUR);
    await w.mail(NEW_MESSAGE);
    expect(w.said.at(-1)!.text).toContain("could not accept the document");
    expect(w.questions("operator")).toHaveLength(1);
    expect(w.engine.run(RUN)!.status).toBe("running");
  });
});

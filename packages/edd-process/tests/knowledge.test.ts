import { ON_FILE } from "@claire/knowledge";
import { describe, expect, it } from "vitest";
import { isSecret, LEAVE_REQUESTED, type LeaveRequestPayload } from "../src/index.ts";
import { DAY, FACTS, NEW_MESSAGE, notice, PERSON, world } from "./support.ts";

const request: LeaveRequestPayload = { kind: "maternity", site: { startUrl: "http://edd.test/myedd/s/login" }, facts: FACTS };

async function begin(w: ReturnType<typeof world>): Promise<void> {
  w.answer("sdi.file_disability_claim", { status: "filed", receiptNumber: "R1000000000027802", notes: "Submitted." });
  await w.engine.ingest({ id: "intake-1", type: LEAVE_REQUESTED, subject: PERSON, payload: request });
  await w.engine.idle();
}

describe("what the EDD process keeps about a person", () => {
  it("keeps the intake file as a record, and its fields as facts that cite it", async () => {
    const w = world();
    await begin(w);
    const records = w.knowledge.records(PERSON);
    expect(records.map((record) => [record.id, record.kind, record.from, record.title])).toEqual([["evt:intake-1", "entry", "person", "Intake file"]]);
    // The record holds the file as it came, login and all. It is the ground truth.
    expect(records[0]!.data).toEqual(FACTS);
    const profile = w.knowledge.profile(PERSON);
    expect(profile.facts["leave.babyDueDate"]).toMatchObject({ value: "11/02/2026", by: "code:entry", standing: "stated", sources: [{ record: "evt:intake-1" }] });
    expect(profile.facts["login.password"]!.value).toBe("pw");
  });

  it("shows a model no login and no identity or account number", async () => {
    const w = world();
    await begin(w);
    const view = w.knowledge.view(PERSON);
    expect(view.facts["login.password"]!.value).toBe(ON_FILE);
    expect(view.facts["login.email"]!.value).toBe(ON_FILE);
    expect(view.facts["me.legalName"]!.value).toBe("Maya R Reyes");
    expect((w.knowledge.shown(PERSON, "evt:intake-1")!.data as typeof FACTS).login).toBe(ON_FILE);
    for (const key of ["login.email", "me.ssn", "me.socialSecurityNumber", "payment.routingNumber", "payment.accountNumber", "me.driverLicense", "payment.bank_account"]) expect(isSecret(key)).toBe(true);
    for (const key of ["me.legalName", "leave.babyDueDate", "payment.method", "doctor.name"]) expect(isSecret(key)).toBe(false);
  });

  it("keeps a message, mail and an answer as records as they come in, and no sign-in code", async () => {
    const w = world();
    await begin(w);
    w.answer("sdi.read_inbox", { status: "read", notes: "Nothing new.", messages: [] });
    await w.userSays("Hi! Just checking in.");
    await w.mail({ subject: "20% off strollers", from: "deals@babyworld.example", body: "This week only." });
    await w.mail({ subject: "myEDD Verification Code", from: "noreply@edd.ca.gov", body: "Your verification code is 482913." });
    const kept = w.knowledge.records(PERSON).map((record) => [record.kind, record.from, record.title, record.text]);
    expect(kept).toEqual([
      ["entry", "person", "Intake file", undefined],
      ["message", "person", "Message from the person", "Hi! Just checking in."],
      ["mail", "deals@babyworld.example", "20% off strollers", "This week only."],
    ]);
    expect(JSON.stringify(w.knowledge.records(PERSON))).not.toContain("482913");
  });

  it("keeps each notice a browser session read as a record, and derives the claim from it", async () => {
    const w = world();
    await begin(w);
    w.answer("sdi.read_inbox", {
      status: "read",
      notes: "1 new.",
      messages: [notice("DE 429D, Notice of Computation", { formNumber: "DE 429D", claimId: "DI-1000-027-802", weeklyBenefitAmount: 1620, maximumBenefitAmount: 84240, claimStartDate: "2026-10-05" })],
    });
    await w.advanceTo(w.onDay(7));
    await w.mail(NEW_MESSAGE);
    const site = w.knowledge.records(PERSON, { kind: "site" });
    expect(site).toHaveLength(1);
    expect(site[0]).toMatchObject({ from: "EDD", title: "DE 429D, Notice of Computation", at: "2026-10-21T12:00:00.000Z" });
    // It says how it was read: by a browser session, in which task.
    expect((site[0]!.data as { capturedBy: unknown }).capturedBy).toMatchObject({ engine: "browser session", task: "sdi.read_inbox", label: "read-inbox" });
    const facts = w.knowledge.profile(PERSON).facts;
    expect(facts["claim.di.decision"]).toMatchObject({ value: "approved", by: "code:edd-notice", sources: [{ record: site[0]!.id }] });
    expect(facts["claim.di.weeklyBenefitAmount"]!.value).toBe(1620);
    expect(facts["claim.di.claimStartDate"]!.value).toBe("2026-10-05");

    // The same notice read again is the same record: nothing is kept twice.
    await w.advanceTo(w.onDay(7) + DAY);
    await w.mail(NEW_MESSAGE);
    expect(w.knowledge.records(PERSON, { kind: "site" })).toHaveLength(1);
  });

  it("writes no record from inside a workflow: what the process does stays in the run", async () => {
    const w = world();
    await begin(w);
    w.agentWith((turn) => (turn.record.some((entry) => entry.type === "choice") ? { tool: "wait" } : { tool: "tell", args: { kind: "status", text: "Your claim is with EDD. Nothing is needed from you." } }));
    await w.userSays("How is it going?");
    // The model took turns and the person was told something: activity, in the run's history, and none of it a record.
    expect(w.turns).toHaveLength(2);
    expect(w.said.at(-1)).toMatchObject({ kind: "status", text: "Your claim is with EDD. Nothing is needed from you." });
    expect(w.knowledge.records(PERSON).map((record) => record.title)).toEqual(["Intake file", "Message from the person"]);
    expect(JSON.stringify(w.engine.history(`edd.maternity-leave:${PERSON}`))).toContain('"tool":"tell"');
  });
});

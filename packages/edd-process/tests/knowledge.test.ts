import { createSealer, levelOfSealed, nest, ON_FILE } from "@claire/knowledge";
import { describe, expect, it } from "vitest";
import { eddKnowledge, eddLevel, isSecret, LEAVE_REQUESTED, reconcileRecords, recordIngested, type LeaveRequestPayload, type TriageResult } from "../src/index.ts";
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
    expect(profile.facts["leave.babyDueDate"]).toMatchObject({ value: "2026-11-02T00:00:00-08:00", by: "code:entry", standing: "stated", sources: [{ record: "evt:intake-1" }] });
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
    // Three levels: what signs a person in and the numbers that identify them are secret, the rest of the sign-in is private.
    for (const key of ["me.ssn", "login.password", "login.securityAnswer", "payment.routingNumber", "me.californiaDriverLicense"]) expect(eddLevel(key)).toBe("secret");
    for (const key of ["login.email", "login.securityQuestion", "login"]) expect(eddLevel(key)).toBe("private");
    for (const key of ["me.legalName", "payment.method", "payment.accountType", "account.state", "login.site"]) expect(eddLevel(key)).toBe("open");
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
    expect(facts["claim.di.claimStartDate"]!.value).toBe("2026-10-05T00:00:00-07:00");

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

  /** Every fact there is, current or replaced, names a record or more, each one a record of this person. */
  function expectEveryFactFounded(w: ReturnType<typeof world>): number {
    const ids = new Set(w.knowledge.records(PERSON).map((record) => record.id));
    const profile = w.knowledge.profile(PERSON);
    const all = [...Object.values(profile.facts), ...Object.values(profile.history).flat()];
    for (const fact of all) {
      expect(fact.sources.length, fact.key).toBeGreaterThanOrEqual(1);
      for (const source of fact.sources) expect(ids.has(source.record), `${fact.key} from ${source.record}`).toBe(true);
    }
    expect(w.knowledge.audit()).toEqual([]);
    return all.length;
  }

  it("ties what the person said about the birth to every piece of her writing it was read from", async () => {
    const w = world();
    w.triageWith((ask): TriageResult => {
      if (/cesarean on|10\/26/i.test(ask.text)) return { branch: "birth_reported", sure: true, fields: { deliveryDate: "2026-10-26", deliveryType: "cesarean", babyFirstName: "Lucia" }, why: "" };
      return { branch: "birth_reported", sure: true, fields: {}, why: "born, no details" };
    });
    w.answer("sdi.file_disability_claim", { status: "filed", receiptNumber: "R1000000000027802", notes: "Submitted." });
    await w.engine.ingest({ id: "intake-1", type: LEAVE_REQUESTED, subject: PERSON, payload: { ...request, agent: false } });
    await w.engine.idle();
    w.answer("sdi.report_delivery", { status: "reported", claimId: "DI-1", notes: "Sent." });
    await w.userSays("Lucia is here!!");
    await w.answerQuestion("person", "It was a cesarean on 10/26.");
    const [message, answer] = w.knowledge.records(PERSON, { kind: "message" }).map((record) => record.id);
    expect(answer).toMatch(/^ans:/);
    const facts = w.knowledge.profile(PERSON).facts;
    // The date came from her answer, the name from her first message: the facts name both.
    for (const key of ["baby.dateOfBirth", "baby.deliveryType", "baby.firstName"]) expect(facts[key], key).toMatchObject({ by: "process:report-delivery", sources: [{ record: message }, { record: answer }] });
    expect(facts["baby.dateOfBirth"]!.value).toBe("2026-10-26T00:00:00-07:00");
    expect(w.knowledge.view(PERSON).facts["baby.dateOfBirth"]!.from).toEqual([message, answer]);
    expect(expectEveryFactFounded(w)).toBeGreaterThan(10);
  });

  it("ties what a loop step's model reports and notes to her records, and keeps no fact it cannot tie to one", async () => {
    const w = world();
    await begin(w);
    w.answer("sdi.read_inbox", { status: "read", notes: "Nothing new.", messages: [] });
    w.answer("sdi.report_delivery", { status: "reported", claimId: "DI-1", notes: "Sent." });
    const QUESTION = "Congratulations! What is the exact date she was born, and was it a vaginal or a cesarean delivery?";
    const steps: Array<{ tool: string; args?: Record<string, unknown> }> = [];
    w.agentWith((turn) => {
      const records = (JSON.stringify(turn).match(/(evt|ans):[\w.:-]+/g) ?? []) as string[];
      const said = records.find((id) => id.startsWith("evt:") && id !== "evt:intake-1");
      const answered = records.find((id) => id.startsWith("ans:"));
      const next: Array<{ tool: string; args?: Record<string, unknown> }> = [
        { tool: "ask", args: { audience: "person", question: QUESTION } },
        { tool: "note_fact", args: { key: "baby.dateOfBirth", value: "2026-10-26", record: answered, quote: "October 26, 2026" } },
        { tool: "run_task", args: { task: "report_delivery", args: { deliveryDate: "2026-10-26", deliveryType: "cesarean" } } },
        // A fact with words the record does not hold, then one with no record at all: neither is kept.
        { tool: "note_fact", args: { key: "baby.firstName", value: "Lucy", record: said, quote: "Lucy is here" } },
        { tool: "note_fact", args: { key: "baby.firstName", value: "Lucia", record: "evt:no-such-message", quote: "Lucia is here" } },
        { tool: "note_fact", args: { key: "baby.firstName", value: "Lucia", record: said, quote: "Lucia is here" } },
      ];
      const choice = next[steps.length] ?? { tool: "wait" };
      steps.push(choice);
      return choice;
    });
    await w.userSays("Lucia is here!!");
    await w.answerQuestion("person", "October 26, 2026, by C-section.");
    while (w.questions("person").length) await w.answerQuestion("person", "Lucia Marie Reyes, a girl.");
    expect(steps.map((step) => step.tool)).toEqual(["ask", "note_fact", "run_task", "note_fact", "note_fact", "note_fact", "wait"]);

    const [message, answer] = w.knowledge.records(PERSON, { kind: "message" }).map((record) => record.id);
    const profile = w.knowledge.profile(PERSON);
    // The model noted the date with the words it stands in. The birth report does not put a looser fact over it.
    expect(profile.facts["baby.dateOfBirth"]).toMatchObject({ value: "2026-10-26T00:00:00-07:00", by: "model:await-disability-decision", sources: [{ record: answer, quote: "October 26, 2026" }] });
    // What nobody had noted, the report notes, tied to all she wrote about the birth.
    expect(profile.facts["baby.deliveryType"]).toMatchObject({ value: "cesarean", by: "process:report-delivery", sources: [{ record: message }, { record: answer }] });
    expect(profile.facts["baby.firstName"]).toMatchObject({ value: "Lucia", by: "model:await-disability-decision", sources: [{ record: message, quote: "Lucia is here" }] });
    // The two that were turned down left nothing behind.
    expect(profile.history["baby.firstName"]).toBeUndefined();
    const refusals = JSON.stringify(w.engine.history(`edd.maternity-leave:${PERSON}`));
    expect(refusals).toContain('does not hold the words \\"Lucy is here\\"');
    expect(refusals).toContain('There is no record \\"evt:no-such-message\\" for this person.');
    expect(expectEveryFactFounded(w)).toBeGreaterThan(10);
  });

  it("keeps a date a model notes as the day itself, with California's offset in it, and says what it was read from", async () => {
    const w = world();
    await begin(w);
    w.answer("sdi.read_inbox", { status: "read", notes: "Nothing new.", messages: [] });
    const steps: string[] = [];
    w.agentWith((turn) => {
      const said = ((JSON.stringify(turn).match(/evt:[\w.:-]+/g) ?? []) as string[]).find((id) => id !== "evt:intake-1");
      const next = [
        // Words that name no day are turned down. Then the day in her own relative words, and it is kept as a date.
        { tool: "note_fact", args: { key: "baby.dateOfBirth", value: "last week", record: said, quote: "born yesterday" } },
        { tool: "note_fact", args: { key: "baby.dateOfBirth", value: "yesterday", record: said, quote: "born yesterday" } },
      ];
      const choice = next[steps.length] ?? { tool: "wait" };
      steps.push(choice.tool);
      return choice;
    });
    // 10 at night on October 14 in California, which is already October 15 in UTC. "Yesterday" is October 13.
    await w.advanceTo(Date.parse("2026-10-15T05:00:00.000Z"));
    expect(new Date(w.now()).toISOString()).toBe("2026-10-15T05:00:00.000Z");
    await w.userSays("Lucia was born yesterday!!");
    expect(steps).toEqual(["note_fact", "note_fact", "wait"]);

    const [message] = w.knowledge.records(PERSON, { kind: "message" }).map((record) => record.id);
    const born = w.knowledge.profile(PERSON).facts["baby.dateOfBirth"]!;
    expect(born).toMatchObject({ value: "2026-10-13T00:00:00-07:00", standing: "inferred", sources: [{ record: message, quote: "born yesterday" }] });
    expect(born.note).toBe(`Read from "yesterday" in ${message}, written 2026-10-14: a day counted from then.`);
    // The model is told what was kept, and why the other was not.
    const history = JSON.stringify(w.engine.history(`edd.maternity-leave:${PERSON}`));
    expect(history).toContain('Noted as \\"2026-10-13T00:00:00-07:00\\". Read from \\"yesterday\\"');
    expect(history).toContain('holds \\"last week\\", which names no day by itself');
    expect(w.knowledge.audit(PERSON)).toEqual([]);
  });
});

describe("records the store missed", () => {
  it("are written again from what the engine holds: every event and every answer, each once", async () => {
    const w = world();
    w.triageWith((): TriageResult => ({ branch: "birth_reported", sure: true, fields: {}, why: "born, no details" }));
    w.answer("sdi.file_disability_claim", { status: "filed", receiptNumber: "R1000000000027802", notes: "Submitted." });
    await w.engine.ingest({ id: "intake-1", type: LEAVE_REQUESTED, subject: PERSON, payload: { ...request, agent: false } });
    await w.engine.idle();
    w.answer("sdi.read_inbox", { status: "read", notes: "Nothing new.", messages: [] });
    await w.userSays("Lucia is here!!");
    await w.answerQuestion("person", "It was a cesarean on 10/26.");
    await w.mail(NEW_MESSAGE);
    // A store that heard none of it, as after a failed write or a stop between the engine's write and its own.
    const late = eddKnowledge({ store: ":memory:", now: () => new Date(w.now()) });
    const kept = w.knowledge.records(PERSON).filter((record) => record.kind !== "site");
    expect(kept.map((record) => record.kind)).toEqual(["entry", "message", "message", "mail"]);
    expect(reconcileRecords(late, w.engine)).toBe(kept.length);
    // The test's clock stands still, so records of one instant may sit in another order. They are the same records.
    const byId = (records: typeof kept) => [...records].sort((a, b) => a.id.localeCompare(b.id));
    expect(byId(late.records(PERSON))).toEqual(byId(kept));
    expect(late.profile(PERSON).facts["leave.babyDueDate"]).toMatchObject({ value: "2026-11-02T00:00:00-08:00", sources: [{ record: "evt:intake-1" }] });
    // Nothing is written twice, and a store that missed nothing gains nothing.
    expect(reconcileRecords(late, w.engine)).toBe(0);
    expect(reconcileRecords(w.knowledge, w.engine)).toBe(0);
  });

  it("do not include what someone typed to sign a session in: a code or a link", () => {
    const k = eddKnowledge({ store: ":memory:" });
    const keep = recordIngested(k, () => PERSON);
    const answered = (kind: string, answer: string) => keep({ type: "human.answered", request: { id: `q-${kind}`, runId: "r1", kind, question: "What did EDD send you?", status: "answered", answer, createdAt: "2026-10-14T16:30:00.000Z", answeredAt: "2026-10-14T16:31:00.000Z" } });
    answered("sign_in_code", "482913");
    answered("sign_in_link", "https://edd.test/myedd/s/login?token=abc123");
    answered("missing_fact", "October 26.");
    expect(k.records(PERSON).map((record) => record.id)).toEqual(["ans:q-missing_fact"]);
    expect(JSON.stringify(k.snapshot())).not.toMatch(/482913|token=abc123/);
  });
});

describe("with a sealer: private and secret facts on their way through the engine", () => {
  it("keeps a request built from sealed facts as a record, and the profile as it was", () => {
    const k = eddKnowledge({ store: ":memory:", sealer: createSealer(Buffer.alloc(32, 3)) });
    k.add({ id: "survey:1", subject: PERSON, kind: "entry", from: "person", at: "2026-10-14T16:00:00.000Z", title: "Answers", data: { login: { site: "myEDD", email: "maya@example.com", password: "pw-Sunflower" }, me: { legalName: "Maya R Reyes", socialSecurityNumber: "601-55-0142" } } });
    const before = k.profile(PERSON).facts;
    expect(levelOfSealed(before["login.password"]!.value as string)).toBe("secret");
    expect(levelOfSealed(before["login.email"]!.value as string)).toBe("private");
    expect(before["login.site"]!.value).toBe("myEDD");
    // A host builds the request from the profile as it reads it with no clearance: sealed.
    const facts = nest(before) as LeaveRequestPayload["facts"];
    expect(JSON.stringify(facts)).not.toMatch(/Sunflower|601-55-0142|maya@example/);
    recordIngested(k, () => PERSON)({ type: "event.ingested", duplicate: false, event: { id: "start-1", seq: 1, type: LEAVE_REQUESTED, subject: PERSON, at: "2026-10-14T16:30:00.000Z", receivedAt: "2026-10-14T16:30:00.000Z", payload: { kind: "maternity", site: { startUrl: "http://edd.test" }, facts } } } as Parameters<ReturnType<typeof recordIngested>>[0]);
    const record = k.record(PERSON, "evt:start-1")!;
    expect(record).toMatchObject({ kind: "entry", level: "secret" });
    // The same values, now resting on the newer record, and still sealed.
    const after = k.profile(PERSON).facts;
    for (const key of ["login.password", "login.email", "me.socialSecurityNumber", "me.legalName"]) expect(after[key]!.value).toEqual(before[key]!.value);
    expect(after["login.password"]!.sources[0]!.record).toBe("evt:start-1");
    expect(JSON.stringify(k.snapshot())).not.toMatch(/Sunflower|601-55-0142|maya@example/);
    // The code that types them opens them. A model is shown none of them.
    expect(k.open(PERSON, facts)).toMatchObject({ login: { email: "maya@example.com", password: "pw-Sunflower" }, me: { socialSecurityNumber: "601-55-0142" } });
    expect(k.view(PERSON).facts["login.email"]!.value).toBe(ON_FILE);
    expect(k.audit(PERSON)).toEqual([]);
    k.close();
  });
});

import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { entryDeriver, flatten, Knowledge, nest, NotInRecord, ON_FILE, type Deriver, type KnowledgeSeed } from "../src/index.ts";

const intake = entryDeriver({ name: "intake", when: (record) => record.kind === "entry" });
/** Reads the weekly amount off an agency notice. */
const notices: Deriver = {
  name: "notices",
  derive: (record) => {
    const data = record.data as { weeklyBenefitAmount?: number } | undefined;
    return record.kind === "site" && data?.weeklyBenefitAmount !== undefined ? [{ key: "claim.weeklyBenefitAmount", value: data.weeklyBenefitAmount }] : [];
  },
};

function knowledge(store = ":memory:") {
  let now = Date.parse("2026-10-14T16:30:00.000Z");
  const k = new Knowledge({ store, derivers: [intake, notices], secret: (key) => key.startsWith("login.") || key === "me.ssn", now: () => new Date(now) });
  return { k, tick: (ms = 60_000) => (now += ms) };
}

const FILE = { login: { email: "maya@example.com", password: "pw" }, me: { legalName: "Maya R Reyes", ssn: "000-00-0000" }, leave: { firstDayUnableToWork: "10/05/2026" }, work: { employers: [{ name: "Golden Poppy Logistics LLC" }] } };

describe("records", () => {
  it("keeps a record as it came, and keeps one added twice once", () => {
    const { k } = knowledge();
    const first = k.add({ id: "intake-1", subject: "maya", kind: "entry", from: "person", title: "Intake", data: FILE });
    const again = k.add({ id: "intake-1", subject: "maya", kind: "entry", from: "person", title: "Intake, changed", data: { other: true } });
    expect(again).toEqual(first);
    expect(k.records("maya")).toHaveLength(1);
    expect(first).toMatchObject({ id: "intake-1", kind: "entry", from: "person", at: "2026-10-14T16:30:00.000Z", receivedAt: "2026-10-14T16:30:00.000Z", data: FILE });
  });

  it("names a record by its content when it has no id, and keeps one person's records from another", () => {
    const { k } = knowledge();
    const a = k.add({ subject: "maya", kind: "message", from: "person", at: "2026-10-20T16:30:00.000Z", title: "Message", text: "She's here!" });
    const b = k.add({ subject: "maya", kind: "message", from: "person", at: "2026-10-20T16:30:00.000Z", title: "Message", text: "She's here!" });
    expect(a.id).toMatch(/^rec_[0-9a-f]{16}$/);
    expect(b.id).toBe(a.id);
    expect(k.record("someone-else", a.id)).toBeUndefined();
    expect(k.records("someone-else")).toEqual([]);
  });
});

describe("the profile", () => {
  it("is derived from the records, each fact with the record it rests on", () => {
    const { k } = knowledge();
    k.add({ id: "intake-1", subject: "maya", kind: "entry", from: "person", title: "Intake", data: FILE });
    const profile = k.profile("maya");
    expect(profile.facts["leave.firstDayUnableToWork"]).toMatchObject({ value: "10/05/2026", sources: [{ record: "intake-1" }], by: "code:intake", standing: "stated" });
    expect(profile.facts["work.employers"]!.value).toEqual([{ name: "Golden Poppy Logistics LLC" }]); // a list is one value
    expect(nest(profile.facts)).toEqual(FILE);
    expect(flatten(FILE).map(([key]) => key)).toEqual(["login.email", "login.password", "me.legalName", "me.ssn", "leave.firstDayUnableToWork", "work.employers"]);
  });

  it("takes the newest record's word for a key, and keeps what it held before", () => {
    const { k, tick } = knowledge();
    k.add({ id: "intake-1", subject: "maya", kind: "entry", from: "person", title: "Intake", data: { payment: { method: "Debit card" } } });
    tick();
    k.add({ id: "fix-1", subject: "maya", kind: "entry", from: "operator", title: "Correction", data: { payment: { method: "Direct deposit" } } });
    const profile = k.profile("maya");
    expect(profile.facts["payment.method"]).toMatchObject({ value: "Direct deposit", sources: [{ record: "fix-1" }] });
    expect(profile.history["payment.method"]!.map((fact) => fact.value)).toEqual(["Debit card"]);
    // A record that is older than the one in force does not take over, whenever it is added.
    k.add({ id: "old-letter", subject: "maya", kind: "entry", from: "person", at: "2026-09-01T00:00:00.000Z", title: "An older form", data: { payment: { method: "Paper check" } } });
    expect(k.profile("maya").facts["payment.method"]!.value).toBe("Direct deposit");
  });

  it("keeps a noted fact only when its record holds the words", () => {
    const { k } = knowledge();
    const said = k.add({ id: "msg-1", subject: "maya", kind: "message", from: "person", at: "2026-10-20T16:30:00.000Z", title: "Message from the person", text: "She's here! Lucia was born yesterday\nby C-section." });
    const fact = k.note({ subject: "maya", key: "baby.deliveryType", value: "cesarean", sources: [{ record: said.id, quote: "born yesterday by c-section" }], by: "model:await-decision" }, { needsQuote: true });
    expect(fact).toMatchObject({ key: "baby.deliveryType", value: "cesarean", at: "2026-10-20T16:30:00.000Z", standing: "stated" });
    expect(() => k.note({ subject: "maya", key: "baby.deliveryType", value: "vaginal", sources: [{ record: said.id, quote: "a vaginal delivery" }], by: "model:x" })).toThrow(NotInRecord);
    expect(() => k.note({ subject: "maya", key: "baby.firstName", value: "Lucia", sources: [{ record: "msg-9", quote: "Lucia" }], by: "model:x" })).toThrow(/no record "msg-9"/);
    expect(() => k.note({ subject: "maya", key: "baby.firstName", value: "Lucia", sources: [{ record: said.id }], by: "model:x" }, { needsQuote: true })).toThrow(/Give the words/);
    expect(() => k.note({ subject: "maya", key: "baby.firstName", value: "Lucia", sources: [], by: "model:x" })).toThrow(/names no record/);
    // Noted again (a retry), it is still one fact.
    k.note({ subject: "maya", key: "baby.deliveryType", value: "cesarean", sources: [{ record: said.id, quote: "born yesterday by c-section" }], by: "model:await-decision" });
    expect(k.profile("maya").history["baby.deliveryType"]).toBeUndefined();
  });

  it("can be built again from the records: derived facts come back, noted ones stay", () => {
    const { k } = knowledge();
    k.add({ id: "intake-1", subject: "maya", kind: "entry", from: "person", title: "Intake", data: FILE });
    k.add({ id: "notice-1", subject: "maya", kind: "site", from: "EDD", title: "DE 429D, Notice of Computation", data: { weeklyBenefitAmount: 1620 } });
    const said = k.add({ subject: "maya", kind: "message", from: "person", title: "Message", text: "Her name is Lucia." });
    k.note({ subject: "maya", key: "baby.firstName", value: "Lucia", sources: [{ record: said.id, quote: "Her name is Lucia" }], by: "model:x" });
    const before = k.profile("maya");
    const after = k.rebuild("maya");
    expect(Object.fromEntries(Object.entries(after.facts).map(([key, fact]) => [key, fact.value]))).toEqual(Object.fromEntries(Object.entries(before.facts).map(([key, fact]) => [key, fact.value])));
    expect(after.facts["claim.weeklyBenefitAmount"]).toMatchObject({ value: 1620, sources: [{ record: "notice-1" }], by: "code:notices" });
    expect(after.facts["baby.firstName"]).toMatchObject({ value: "Lucia", by: "model:x" });
  });

  it("shows a reader every fact with its sources, and no secret", () => {
    const { k, tick } = knowledge();
    k.add({ id: "intake-1", subject: "maya", kind: "entry", from: "person", title: "Intake", data: FILE });
    tick();
    k.add({ id: "fix-1", subject: "maya", kind: "entry", from: "person", title: "New password", data: { login: { password: "pw2" } } });
    const view = k.view("maya");
    expect(view.facts["login.password"]).toEqual({ value: ON_FILE, from: ["fix-1"], standing: "stated", by: "code:intake", was: [ON_FILE] });
    expect(view.facts["me.ssn"]!.value).toBe(ON_FILE);
    expect(view.facts["me.legalName"]).toEqual({ value: "Maya R Reyes", from: ["intake-1"], standing: "stated", by: "code:intake" });
    expect(view.records).toEqual([
      { id: "intake-1", kind: "entry", from: "person", at: "2026-10-14T16:30:00.000Z", title: "Intake" },
      { id: "fix-1", kind: "entry", from: "person", at: "2026-10-14T16:31:00.000Z", title: "New password" },
    ]);
    expect(JSON.stringify(view)).not.toMatch(/pw|000-00-0000/);
    // A record read in full leaves the same fields out.
    expect(k.shown("maya", "intake-1")!.data).toEqual({ ...FILE, login: { email: ON_FILE, password: ON_FILE }, me: { legalName: "Maya R Reyes", ssn: ON_FILE } });
  });

  it("is still there when the file is opened again", () => {
    const store = join(mkdtempSync(join(tmpdir(), "knowledge-")), "k.sqlite");
    const one = knowledge(store);
    one.k.add({ id: "intake-1", subject: "maya", kind: "entry", from: "person", title: "Intake", data: FILE });
    one.k.close();
    const two = knowledge(store);
    expect(two.k.records("maya")).toHaveLength(1);
    expect(two.k.profile("maya").facts["me.legalName"]!.value).toBe("Maya R Reyes");
    two.k.close();
  });
});

describe("a seed", () => {
  const seed: KnowledgeSeed = {
    records: [
      { id: "intake-1", subject: "maya", kind: "entry", from: "person", at: "2026-10-01T17:00:00.000Z", title: "Intake", data: FILE },
      { id: "scan-1", subject: "maya", kind: "document", from: "Dr. Amara Okafor", at: "2026-10-06T17:00:00.000Z", title: "Doctor's note (scan)", text: "Estimated date of delivery: November 2, 2026. Expected to return to work on December 28, 2026.", file: { path: "scans/note.pdf", mediaType: "application/pdf" } },
    ],
    facts: [{ subject: "maya", key: "leave.expectedReturnToWork", value: "2026-12-28", sources: [{ record: "scan-1", quote: "return to work on December 28, 2026" }], by: "operator" }],
  };

  it("puts a starting state into the store: records as they would be added, facts as they would be noted", () => {
    const { k } = knowledge();
    expect(k.seed(seed)).toEqual({ records: 2, facts: 1 });
    expect(k.records("maya").map((record) => [record.id, record.kind, record.at])).toEqual([["intake-1", "entry", "2026-10-01T17:00:00.000Z"], ["scan-1", "document", "2026-10-06T17:00:00.000Z"]]);
    const facts = k.profile("maya").facts;
    // What code derives from a seeded record is derived, with nothing in the seed to say so.
    expect(facts["me.legalName"]).toMatchObject({ value: "Maya R Reyes", by: "code:intake", sources: [{ record: "intake-1" }] });
    expect(facts["leave.expectedReturnToWork"]).toMatchObject({ value: "2026-12-28", by: "operator", at: "2026-10-06T17:00:00.000Z" });
    // Seeding again changes nothing.
    k.seed(seed);
    expect(k.records("maya")).toHaveLength(2);
    expect(k.snapshot("maya").facts).toHaveLength(1);
  });

  it("holds a seeded fact to its record, like any other", () => {
    const { k } = knowledge();
    expect(() => k.seed({ records: seed.records, facts: [{ subject: "maya", key: "baby.sex", value: "female", sources: [{ record: "scan-1", quote: "It's a girl" }], by: "operator" }] })).toThrow(NotInRecord);
    // A seed that fails leaves nothing behind.
    expect(k.records("maya")).toEqual([]);
    expect(() => k.seed({ records: [], facts: seed.facts })).toThrow('There is no record "scan-1" for this person.');
  });

  it("can be taken from a store that has run, and starts another in the same state", () => {
    const one = knowledge();
    one.k.seed(seed);
    one.tick();
    const said = one.k.add({ subject: "maya", kind: "message", from: "person", title: "Message", text: "Lucia was born on October 24." });
    one.k.note({ subject: "maya", key: "baby.firstName", value: "Lucia", sources: [{ record: said.id, quote: "Lucia was born" }], by: "model:some-step" }, { needsQuote: true });
    one.k.add({ subject: "rosa", kind: "entry", from: "person", title: "Intake", data: { me: { legalName: "Rosa Ortiz" } } });

    const taken = one.k.snapshot("maya");
    expect(taken.records.map((record) => record.id)).toEqual(["intake-1", "scan-1", said.id]);
    // Only what was noted is in it. What code derived comes back from the records.
    expect(taken.facts!.map((fact) => [fact.key, fact.by])).toEqual([["leave.expectedReturnToWork", "operator"], ["baby.firstName", "model:some-step"]]);
    expect(one.k.snapshot().records).toHaveLength(4);

    const two = knowledge();
    two.k.seed(JSON.parse(JSON.stringify(taken)) as KnowledgeSeed);
    const strip = (profile: ReturnType<Knowledge["profile"]>) => Object.fromEntries(Object.entries(profile.facts).map(([key, { notedAt: _notedAt, ...fact }]) => [key, fact]));
    expect(strip(two.k.profile("maya"))).toEqual(strip(one.k.profile("maya")));
    expect(two.k.view("maya").records).toEqual(one.k.view("maya").records);
    expect(two.k.records("rosa")).toEqual([]);
  });
});

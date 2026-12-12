import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { entryDeriver, flatten, Knowledge, nest, NotAbsolute, NotInRecord, ON_FILE, type Deriver, type FactSources, type KnowledgeSeed } from "../src/index.ts";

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
  const k = new Knowledge({ store, derivers: [intake, notices], level: (key) => (key.startsWith("login.") || key === "me.ssn" ? "secret" : "open"), timeZone: "America/Los_Angeles", now: () => new Date(now) });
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
    // The entry writes the day the American way. The fact holds it in the one form every date in a fact has.
    expect(profile.facts["leave.firstDayUnableToWork"]).toMatchObject({ value: "2026-10-05T00:00:00-07:00", sources: [{ record: "intake-1" }], by: "code:intake", standing: "stated" });
    expect(profile.facts["work.employers"]!.value).toEqual([{ name: "Golden Poppy Logistics LLC" }]); // a list is one value
    expect(nest(profile.facts)).toEqual({ ...FILE, leave: { firstDayUnableToWork: "2026-10-05T00:00:00-07:00" } });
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
    expect(() => k.note({ subject: "maya", key: "baby.firstName", value: "Lucia", sources: [] as unknown as FactSources, by: "model:x" })).toThrow(/names no record/);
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

  it("hides a secret however deep it sits: in a list, in a fact's value, in what the fact held before", () => {
    const k = new Knowledge({ store: ":memory:", derivers: [intake], level: (key) => (/ssn|password/i.test(key) ? "secret" : "open") });
    const family = { dependents: [{ name: "Leo", ssn: "000-00-0001" }, { name: "Ana", ids: [{ ssn: "000-00-0002" }] }], accounts: [{ site: "myEDD", password: "pw" }] };
    k.add({ id: "intake-1", subject: "maya", kind: "entry", from: "person", at: "2026-10-14T16:30:00.000Z", title: "Intake", data: family });
    k.add({ id: "fix-1", subject: "maya", kind: "entry", from: "operator", at: "2026-10-15T16:30:00.000Z", title: "Correction", data: { dependents: [{ name: "Leo", ssn: "000-00-0009" }] } });
    const seen = JSON.stringify([k.view("maya"), k.shown("maya", "intake-1"), k.shown("maya", "fix-1")]);
    expect(seen).not.toMatch(/000-00-000\d|"pw"/);
    expect(k.view("maya").facts.dependents).toMatchObject({ value: [{ name: "Leo", ssn: ON_FILE }], was: [[{ name: "Leo", ssn: ON_FILE }, { name: "Ana", ids: [{ ssn: ON_FILE }] }]] });
    expect(k.shown("maya", "intake-1")!.data).toEqual({ dependents: [{ name: "Leo", ssn: ON_FILE }, { name: "Ana", ids: [{ ssn: ON_FILE }] }], accounts: [{ site: "myEDD", password: ON_FILE }] });
    // The store itself keeps the record whole.
    expect(k.record("maya", "intake-1")!.data).toEqual(family);
  });

  it("puts a note over what code derived from the same record, and keeps it there when the profile is built again or seeded", () => {
    const { k } = knowledge();
    k.add({ id: "notice-1", subject: "maya", kind: "site", from: "EDD", at: "2026-10-21T19:00:00.000Z", title: "Notice of Computation", text: "Your weekly benefit amount is $1,620.", data: { weeklyBenefitAmount: 1602 } });
    // A reader corrects what code took from the notice, with the notice's own words.
    k.note({ subject: "maya", key: "claim.weeklyBenefitAmount", value: 1620, sources: [{ record: "notice-1", quote: "$1,620" }], by: "operator" }, { needsQuote: true });
    expect(k.profile("maya").facts["claim.weeklyBenefitAmount"]).toMatchObject({ value: 1620, by: "operator" });
    // Built again, the derived fact is the newer row. The note still stands over it.
    expect(k.rebuild("maya").facts["claim.weeklyBenefitAmount"]).toMatchObject({ value: 1620, by: "operator" });
    // A note made before an entry of the same instant stands the same way in a store begun from the snapshot.
    k.note({ subject: "maya", key: "contact.phone", value: "555-0100", sources: [{ record: "notice-1" }], by: "operator" });
    k.add({ id: "entry-2", subject: "maya", kind: "entry", from: "person", at: "2026-10-21T19:00:00.000Z", title: "Entry", data: { contact: { phone: "555-0199" } } });
    const other = knowledge().k;
    other.seed(k.snapshot("maya"));
    expect(other.profile("maya")).toEqual(k.profile("maya"));
    expect(other.profile("maya").facts["contact.phone"]).toMatchObject({ value: "555-0100", by: "operator" });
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

describe("where a fact comes from", () => {
  /** A second connection to a store's file, as something that is not the store would have. */
  function raw(store: string) {
    const sqlite = process.getBuiltinModule("node:sqlite") as typeof import("node:sqlite");
    return new sqlite.DatabaseSync(store);
  }
  const file = () => join(mkdtempSync(join(tmpdir(), "knowledge-")), "k.sqlite");
  const INSERT = "INSERT INTO facts (subject, key, value, sources, by, standing, at, noted_at) VALUES (?, ?, ?, ?, ?, 'stated', '2026-10-14T16:30:00.000Z', '2026-10-14T16:30:00.000Z')";

  it("is one record or more for every fact, whoever derived it", () => {
    const { k } = knowledge();
    k.add({ id: "intake-1", subject: "maya", kind: "entry", from: "person", title: "Intake", data: FILE });
    k.add({ id: "notice-1", subject: "maya", kind: "site", from: "EDD", title: "Notice of Computation", data: { weeklyBenefitAmount: 1620 } });
    const said = k.add({ id: "msg-1", subject: "maya", kind: "message", from: "person", title: "Message", text: "Her name is Lucia." });
    const answer = k.add({ id: "ans-1", subject: "maya", kind: "message", from: "person", title: "Answer", text: "Lucia Reyes, born October 24." });
    k.note({ subject: "maya", key: "baby.firstName", value: "Lucia", sources: [{ record: said.id, quote: "Her name is Lucia" }, { record: answer.id, quote: "Lucia Reyes" }], by: "model:x" });
    k.rebuild("maya");
    const ids = new Set(k.records("maya").map((record) => record.id));
    const profile = k.profile("maya");
    const all = [...Object.values(profile.facts), ...Object.values(profile.history).flat()];
    expect(all.length).toBeGreaterThan(6);
    for (const fact of all) {
      expect(fact.sources.length, fact.key).toBeGreaterThanOrEqual(1);
      for (const source of fact.sources) expect(ids.has(source.record), `${fact.key} from ${source.record}`).toBe(true);
    }
    // A fact may come from more than one record. A reader gets them all.
    expect(k.view("maya").facts["baby.firstName"]!.from).toEqual(["msg-1", "ans-1"]);
    for (const [key, fact] of Object.entries(k.view("maya").facts)) expect(fact.from.length, key).toBeGreaterThanOrEqual(1);
    expect(k.audit()).toEqual([]);
  });

  it("must be a record of the same person", () => {
    const { k } = knowledge();
    k.add({ id: "msg-1", subject: "rosa", kind: "message", from: "person", title: "Message", text: "Her name is Lucia." });
    expect(() => k.note({ subject: "maya", key: "baby.firstName", value: "Lucia", sources: [{ record: "msg-1", quote: "Her name is Lucia" }], by: "operator" })).toThrow('There is no record "msg-1" for this person.');
    // One sound source does not carry one that is not there.
    k.add({ id: "msg-2", subject: "maya", kind: "message", from: "person", title: "Message", text: "Her name is Lucia." });
    expect(() => k.note({ subject: "maya", key: "baby.firstName", value: "Lucia", sources: [{ record: "msg-2" }, { record: "msg-1" }], by: "operator" })).toThrow(NotInRecord);
    expect(k.profile("maya").facts).toEqual({});
  });

  it("holds what code derives to the record too: a deriver's quote must be in it, or the record is not kept either", () => {
    const quoting = (quote: string): Deriver => ({ name: "names", derive: (record) => (record.kind === "message" ? [{ key: "baby.firstName", value: "Lucia", quote }] : []) });
    const good = new Knowledge({ store: ":memory:", derivers: [quoting("name is Lucia")] });
    good.add({ id: "msg-1", subject: "maya", kind: "message", from: "person", title: "Message", text: "Her name is Lucia." });
    expect(good.profile("maya").facts["baby.firstName"]).toMatchObject({ sources: [{ record: "msg-1", quote: "name is Lucia" }], by: "code:names" });

    const bad = new Knowledge({ store: ":memory:", derivers: [intake, quoting("name is Lucy")] });
    expect(() => bad.add({ id: "msg-1", subject: "maya", kind: "message", from: "person", title: "Message", text: "Her name is Lucia." })).toThrow(/does not hold the words "name is Lucy"/);
    expect(bad.records("maya")).toEqual([]);
    expect(bad.profile("maya").facts).toEqual({});
  });

  it("is held by the database as well, for a write that does not come through the store", () => {
    const store = file();
    const { k } = knowledge(store);
    k.add({ id: "msg-1", subject: "maya", kind: "message", from: "person", title: "Message", text: "Her name is Lucia." });
    k.add({ id: "msg-9", subject: "rosa", kind: "message", from: "person", title: "Message", text: "Hello." });
    const db = raw(store);
    const put = (sources: string) => db.prepare(INSERT).run("maya", "baby.firstName", '"Lucia"', sources, "someone");
    expect(() => put("[]")).toThrow(/at least one record/);
    expect(() => put("null")).toThrow(/at least one record/);
    expect(() => put("not json")).toThrow(/at least one record/);
    expect(() => put('{"record":"msg-1"}')).toThrow(/at least one record/);
    expect(() => put('[{"record":"msg-2"}]')).toThrow(/records of the same person/);
    expect(() => put('[{"record":"msg-1"},{"record":"msg-9"}]')).toThrow(/records of the same person/); // another person's record
    expect(() => put('[{"quote":"Lucia"}]')).toThrow(/records of the same person/);
    put('[{"record":"msg-1"}]');
    // Once written, a fact keeps its sources and a record stays as it is.
    expect(() => db.prepare("UPDATE facts SET sources = '[]'").run()).toThrow(/a fact is not changed/);
    expect(() => db.prepare("UPDATE records SET text = 'Her name is Lucy.' WHERE id = 'msg-1'").run()).toThrow(/a record is never changed/);
    expect(() => db.prepare("DELETE FROM records WHERE id = 'msg-1'").run()).toThrow(/a record is never removed/);
    db.close();
    expect(k.profile("maya").facts["baby.firstName"]).toMatchObject({ value: "Lucia", sources: [{ record: "msg-1" }], by: "someone" });
    expect(k.audit()).toEqual([]);
    k.close();
  });

  it("can be checked in a store that was written before the rule", () => {
    const store = file();
    // A store as it was first made: no triggers.
    const old = raw(store);
    old.exec(`CREATE TABLE records (seq INTEGER PRIMARY KEY AUTOINCREMENT, id TEXT NOT NULL, subject TEXT NOT NULL, kind TEXT NOT NULL, source TEXT NOT NULL, at TEXT NOT NULL, title TEXT NOT NULL, text TEXT, data TEXT, file TEXT, received_at TEXT NOT NULL, UNIQUE (subject, id));
      CREATE TABLE facts (seq INTEGER PRIMARY KEY AUTOINCREMENT, subject TEXT NOT NULL, key TEXT NOT NULL, value TEXT NOT NULL, sources TEXT NOT NULL, by TEXT NOT NULL, standing TEXT NOT NULL, at TEXT NOT NULL, noted_at TEXT NOT NULL);
      INSERT INTO records (id, subject, kind, source, at, title, text, received_at) VALUES ('msg-1', 'maya', 'message', 'person', '2026-10-14T16:30:00.000Z', 'Message', 'Her name is Lucia.', '2026-10-14T16:30:00.000Z');`);
    const put = (key: string, sources: string) => old.prepare(INSERT).run("maya", key, '"x"', sources, "someone");
    put("sound", '[{"record":"msg-1","quote":"Her name is Lucia"}]');
    put("no.sources", "[]");
    put("no.such.record", '[{"record":"msg-1"},{"record":"msg-2"}]');
    put("not.her.words", '[{"record":"msg-1","quote":"Her name is Lucy"}]');
    put("not.a.list", '"msg-1"');
    old.close();

    const { k } = knowledge(store);
    expect(k.audit("maya").map((found) => [found.fact.key, found.why])).toEqual([
      ["no.sources", "The fact no.sources names no record it rests on."],
      ["no.such.record", 'There is no record "msg-2" for this person.'],
      ["not.her.words", 'Record msg-1 does not hold the words "Her name is Lucy". Quote it as it is written.'],
      ["not.a.list", "The fact not.a.list names no record it rests on."],
    ]);
    expect(k.audit("rosa")).toEqual([]);
    // Opened by the store, the old file holds the line from then on.
    const db = raw(store);
    expect(() => db.prepare(INSERT).run("maya", "another", '"x"', "[]", "someone")).toThrow(/at least one record/);
    db.close();
    k.close();
  });
});

describe("a date in a fact", () => {
  /** She wrote on Tuesday, October 20, 2026, at 9:30 in California. */
  const WROTE = "2026-10-20T16:30:00.000Z";
  const said = (k: Knowledge, text: string, id = "msg-1", at = WROTE) => k.add({ id, subject: "maya", kind: "message", from: "person", at, title: "Message", text });
  const noteOf = (k: Knowledge, value: unknown, sources: FactSources, key = "baby.dateOfBirth") => k.note({ subject: "maya", key, value, sources, by: "model:step" });

  it("is kept in one absolute form with its time zone, however the record wrote it", () => {
    const { k } = knowledge();
    k.add({ id: "intake-1", subject: "maya", kind: "entry", from: "person", at: WROTE, title: "Intake", data: { leave: { babyDueDate: "11/02/2026", lastDayWorked: "October 4, 2026", firstDayUnableToWork: "2026-10-05" }, me: { legalName: "Maya R Reyes" }, work: { employers: [{ name: "May 5 Bakery", lastDay: "10/04/2026" }] } } });
    const facts = k.profile("maya").facts;
    for (const [key, value] of [["leave.babyDueDate", "2026-11-02T00:00:00-08:00"], ["leave.lastDayWorked", "2026-10-04T00:00:00-07:00"], ["leave.firstDayUnableToWork", "2026-10-05T00:00:00-07:00"]] as const) {
      expect(facts[key], key).toMatchObject({ value, standing: "stated" });
      expect(facts[key]!.note, key).toBeUndefined();
    }
    // A date inside a list is put right too. What is not a date is left as it is, and carries no zone.
    expect(facts["work.employers"]).toMatchObject({ value: [{ name: "May 5 Bakery", lastDay: "2026-10-04T00:00:00-07:00" }] });
    expect(facts["me.legalName"]).toMatchObject({ value: "Maya R Reyes" });
    // A fact carries no zone apart from its value: the zone is in the date.
    expect("timeZone" in facts["leave.babyDueDate"]!).toBe(false);
    // The record is as it came.
    expect((k.record("maya", "intake-1")!.data as { leave: { babyDueDate: string } }).leave.babyDueDate).toBe("11/02/2026");
    expect(k.audit()).toEqual([]);
  });

  it("is never relative: a relative one is counted from the record that says it, and the fact says so", () => {
    const { k } = knowledge();
    said(k, "She's here! Lucia was born yesterday by C-section.");
    // The reader passes on her word for the day. The fact holds the day.
    const born = noteOf(k, "yesterday", [{ record: "msg-1", quote: "born yesterday" }]);
    expect(born).toMatchObject({ value: "2026-10-19T00:00:00-07:00", standing: "inferred", note: 'Read from "yesterday" in msg-1, written 2026-10-20: a day counted from then.' });
    // A reader that worked the day out itself gets the same fact, with the same comment: the record gives the day only in relative words.
    said(k, "We came home this morning.", "msg-2");
    expect(noteOf(k, "2026-10-20", [{ record: "msg-2" }], "baby.cameHome")).toMatchObject({ value: "2026-10-20T00:00:00-07:00", standing: "inferred", note: 'Read from "this morning" in msg-2, written 2026-10-20: a day counted from then.' });
    // A month and a day with no year: the year is that of the record.
    said(k, "Her due date was October 26.", "msg-3");
    expect(noteOf(k, "Oct 26", [{ record: "msg-3" }], "leave.babyDueDate")).toMatchObject({ value: "2026-10-26T00:00:00-07:00", standing: "inferred", note: 'Read from "Oct 26" in msg-3, written 2026-10-20: the year is taken from that day.' });
    // Written whole in the record, it is stated, and needs no comment.
    said(k, "Born yesterday, 10/19/2026.", "msg-4");
    const whole = noteOf(k, "2026-10-19", [{ record: "msg-4" }], "baby.dateOfBirthAgain");
    expect(whole).toMatchObject({ value: "2026-10-19T00:00:00-07:00", standing: "stated" });
    expect(whole.note).toBeUndefined();
    // A reader sees the comment and the zone with the fact.
    expect(k.view("maya").facts["baby.dateOfBirth"]).toMatchObject({ value: "2026-10-19T00:00:00-07:00", standing: "inferred", note: expect.stringContaining('"yesterday"') });
    expect(k.audit()).toEqual([]);
  });

  it("counts the day in the store's time zone, not in UTC", () => {
    const { k } = knowledge();
    // 11:40 pm on Saturday the 24th in California. In UTC it is already the 25th.
    said(k, "She was born today!", "msg-1", "2026-10-25T06:40:00.000Z");
    expect(noteOf(k, "today", [{ record: "msg-1" }])).toMatchObject({ value: "2026-10-24T00:00:00-07:00" });
    const utc = new Knowledge({ store: ":memory:" });
    said(utc, "She was born today!", "msg-1", "2026-10-25T06:40:00.000Z");
    expect(noteOf(utc, "today", [{ record: "msg-1" }])).toMatchObject({ value: "2026-10-25T00:00:00+00:00" });
    // A fact may name the zone its day is in, and that zone is used.
    expect(utc.note({ subject: "maya", key: "baby.dateOfBirthThere", value: "today", sources: [{ record: "msg-1" }], by: "operator", timeZone: "America/Los_Angeles" })).toMatchObject({ value: "2026-10-24T00:00:00-07:00" });
  });

  it("is turned down when nobody can say which day it is", () => {
    const { k } = knowledge();
    said(k, "Baby came Saturday night! C-section, but everyone is fine.");
    said(k, "Still tired, will write more tomorrow.", "msg-2", "2026-10-22T16:30:00.000Z");
    // A weekday alone names no day.
    expect(() => noteOf(k, "Saturday night", [{ record: "msg-1", quote: "Saturday night" }])).toThrow(NotAbsolute);
    expect(() => noteOf(k, "last Saturday", [{ record: "msg-1" }])).toThrow(/names no day by itself/);
    // "Tomorrow" from two records of different days, neither of which the fact quotes for it.
    expect(() => noteOf(k, "yesterday", [{ record: "msg-1" }, { record: "msg-2" }])).toThrow(/its records do not settle which day/);
    expect(k.profile("maya").facts).toEqual({});
    // "Last night" is yesterday before midnight and today after it.
    expect(() => noteOf(k, "last night", [{ record: "msg-1" }])).toThrow(/names no day by itself/);
  });

  it("keeps a record whose date names no day, makes no fact of that date, and can say which it left out", () => {
    // Nobody controls what a record says. Code that derives from it is held to the same rule as any reader.
    const loose = new Knowledge({
      store: ":memory:",
      timeZone: "America/Los_Angeles",
      level: (key) => (key === "login.password" ? "secret" : "open"),
      derivers: [{ name: "form", derive: (record) => Object.entries((record.data ?? {}) as Record<string, unknown>).map(([key, value]) => ({ key: `form.${key}`, value })) }],
    });
    loose.add({ id: "form-1", subject: "maya", kind: "entry", from: "person", at: WROTE, title: "Form", data: { lastDayWorked: "last Friday", babyDueDate: "11/02/2026", stoppedWork: "yesterday", name: "Maya" } });
    expect(loose.records("maya").map((record) => record.id)).toEqual(["form-1"]);
    const facts = loose.profile("maya").facts;
    expect(Object.keys(facts).sort()).toEqual(["form.babyDueDate", "form.name", "form.stoppedWork"]);
    expect(facts["form.stoppedWork"]).toMatchObject({ value: "2026-10-19T00:00:00-07:00", standing: "inferred", note: 'Read from "yesterday" in form-1, written 2026-10-20: a day counted from then.' });
    expect(loose.leftOut("maya")).toEqual([{ record: "form-1", key: "form.lastDayWorked", value: "last Friday", why: 'The fact form.lastDayWorked holds "last Friday", which names no day by itself. Give the date, as YYYY-MM-DD.' }]);
    // Built again, the same facts and the same gap.
    expect(Object.keys(loose.rebuild("maya").facts).sort()).toEqual(["form.babyDueDate", "form.name", "form.stoppedWork"]);
    expect(loose.audit()).toEqual([]);
  });

  it("holds a fact known to be a day to a date and nothing else", () => {
    const k = new Knowledge({ store: ":memory:", timeZone: "America/Los_Angeles", days: (key) => key === "baby.dateOfBirth" || key === "leave.babyDueDate" });
    said(k, "Lucia was born yesterday! She was due on 10/26/2026. We named her after my aunt June.");
    // Words around the day are dropped: the fact is the day.
    expect(noteOf(k, "born yesterday", [{ record: "msg-1", quote: "born yesterday" }])).toMatchObject({ value: "2026-10-19T00:00:00-07:00", standing: "inferred", note: 'Read from "yesterday" in msg-1, written 2026-10-20: a day counted from then.' });
    expect(noteOf(k, "due on 10/26/2026", [{ record: "msg-1" }], "leave.babyDueDate")).toMatchObject({ value: "2026-10-26T00:00:00-07:00", standing: "stated" });
    // No day in it, or two: turned down.
    expect(() => noteOf(k, "soon", [{ record: "msg-1" }])).toThrow(/is a day, and "soon" does not name one day/);
    expect(() => noteOf(k, "yesterday or 10/26/2026", [{ record: "msg-1" }])).toThrow(NotAbsolute);
    expect(() => noteOf(k, "some time after she was due", [{ record: "msg-1" }])).toThrow(NotAbsolute);
    // A fact nobody listed as a day keeps its words when they are more than a date.
    expect(noteOf(k, "after my aunt June", [{ record: "msg-1" }], "baby.namedFor").value).toBe("after my aunt June");
    expect(k.audit()).toEqual([]);
  });

  it("gives a time of day its offset, and leaves one that has it", () => {
    const { k } = knowledge();
    said(k, "She was born at 11:40 at night on the 24th.");
    expect(noteOf(k, "2026-10-24T23:40", [{ record: "msg-1" }], "baby.bornAt").value).toBe("2026-10-24T23:40:00-07:00");
    expect(noteOf(k, "2026-10-25T06:40:00.000Z", [{ record: "msg-1" }], "baby.bornAtUtc").value).toBe("2026-10-25T06:40:00.000Z");
  });

  it("leaves alone what is not a date: a sentence with a day in it, a fraction, a secret that looks like a date", () => {
    const k = new Knowledge({ store: ":memory:", timeZone: "America/Los_Angeles", level: (key) => (key === "login.password" ? "secret" : "open") });
    said(k, "I work 1/2 time. My password is 10/19/2026. I told my boss yesterday.");
    expect(noteOf(k, "1/2", [{ record: "msg-1" }], "work.share").value).toBe("1/2");
    expect(noteOf(k, "10/19/2026", [{ record: "msg-1" }], "login.password").value).toBe("10/19/2026");
    expect(noteOf(k, "She told her boss yesterday", [{ record: "msg-1" }], "work.note").value).toBe("She told her boss yesterday");
  });

  it("is written as ISO 8601 writes it, a date and a time with the zone in it, and the tables take no other", () => {
    const store = join(mkdtempSync(join(tmpdir(), "knowledge-")), "k.sqlite");
    const k = new Knowledge({ store, timeZone: "America/Los_Angeles", level: (key) => (/password|ssn/.test(key) ? "secret" : "open") });
    said(k, "Born 10/19/2026 at 11:40 at night. Due date was November 2, 2026. My password is 2026-10-19.");
    // A day is the start of that day where she lives. The offset is the one in force on that day: daylight time ends on November 1.
    expect(noteOf(k, "10/19/2026", [{ record: "msg-1" }]).value).toBe("2026-10-19T00:00:00-07:00");
    expect(noteOf(k, "November 2, 2026", [{ record: "msg-1" }], "leave.babyDueDate").value).toBe("2026-11-02T00:00:00-08:00");
    // Handed in already in that form, it is kept as it is.
    expect(noteOf(k, "2026-10-19T00:00:00-07:00", [{ record: "msg-1" }], "baby.dateOfBirthAgain").value).toBe("2026-10-19T00:00:00-07:00");
    // Any JavaScript reads it as the instant it is.
    expect(new Date("2026-10-19T00:00:00-07:00").toISOString()).toBe("2026-10-19T07:00:00.000Z");
    // Written as a date and not one: turned down.
    expect(() => noteOf(k, "2026-13-45", [{ record: "msg-1" }])).toThrow(/written as a date and is not one/);
    expect(() => noteOf(k, "2026-10-19T25:00", [{ record: "msg-1" }], "baby.bornAt")).toThrow(NotAbsolute);

    // The tables hold the same line, for a write that does not come through the store.
    const sqlite = process.getBuiltinModule("node:sqlite") as typeof import("node:sqlite");
    const db = new sqlite.DatabaseSync(store);
    const put = (value: unknown, at = WROTE, notedAt = WROTE) => db.prepare("INSERT INTO facts (subject, key, value, sources, by, standing, at, noted_at) VALUES ('maya', 'baby.other', ?, '[{\"record\":\"msg-1\"}]', 'operator', 'stated', ?, ?)").run(JSON.stringify(value), at, notedAt);
    for (const value of ["2026-10-19", "2026-10-19T23:40", "2026-10-19 23:40:05", { born: "2026-10-19" }, [{ on: "2026-10-19T23:40:00" }]]) expect(() => put(value), JSON.stringify(value)).toThrow(/a date in a fact is an ISO 8601 date and time with its time zone/);
    for (const value of ["2026-10-19T00:00:00-07:00", "2026-10-20T06:40:00.000Z", { born: "2026-10-19T23:40:00-0700" }, "Lucia", "10 weeks", 20261019]) expect(() => put(value), JSON.stringify(value)).not.toThrow();
    // So do the times a row is stamped with: ISO 8601 in UTC, which sorts in order of time.
    for (const at of ["2026-10-20", "2026-10-20T09:30:00", "2026-10-20T09:30:00-07:00", "2026-10-20T16:30:00Z", "last week"]) {
      expect(() => put("Lucia", at), at).toThrow(/a fact's times are ISO 8601/);
      expect(() => put("Lucia", WROTE, at), at).toThrow(/a fact's times are ISO 8601/);
      expect(() => db.prepare("INSERT INTO records (id, subject, kind, source, at, title, received_at) VALUES (?, 'maya', 'message', 'person', ?, 'Message', ?)").run(`raw-${at}`, at, WROTE), at).toThrow(/a record's times are ISO 8601/);
    }
    db.close();

    // A secret is not a date, whatever it looks like. It is kept as written, in a list too, and the table's rule passes it by.
    expect(noteOf(k, "2026-10-19", [{ record: "msg-1" }], "login.password").value).toBe("2026-10-19");
    expect(noteOf(k, [{ name: "Lucia", ssn: "1990-05-01", born: "10/19/2026" }], [{ record: "msg-1" }], "dependents").value).toEqual([{ name: "Lucia", ssn: "1990-05-01", born: "2026-10-19T00:00:00-07:00" }]);
    expect(k.audit()).toEqual([]);
    k.close();
  });

  it("stamps a record with the instant it was written, in UTC, whatever zone its time came in", () => {
    const { k } = knowledge();
    // The same instant, written three ways. A time with no zone is a clock time where she lives.
    expect(said(k, "one", "msg-1", "2026-10-20T09:30:00-07:00").at).toBe("2026-10-20T16:30:00.000Z");
    expect(said(k, "two", "msg-2", "2026-10-20T16:30:00Z").at).toBe("2026-10-20T16:30:00.000Z");
    expect(said(k, "three", "msg-3", "2026-10-20T09:30").at).toBe("2026-10-20T16:30:00.000Z");
    // So records sort by when they were written, and a fact takes the time of its newest record in the same form.
    said(k, "Lucia was born today", "msg-4", "2026-10-20T08:00:00-07:00");
    expect(k.records("maya").map((record) => record.id)).toEqual(["msg-4", "msg-1", "msg-2", "msg-3"]);
    expect(noteOf(k, "today", [{ record: "msg-4" }])).toMatchObject({ value: "2026-10-20T00:00:00-07:00", at: "2026-10-20T15:00:00.000Z" });
    // What is no time is not taken for one.
    expect(() => said(k, "four", "msg-5", "last Tuesday")).toThrow(/A record's time is an ISO 8601 date and time/);
    expect(k.records("maya")).toHaveLength(4);
  });

  it("keeps its comment through a snapshot put into another store", () => {
    const { k } = knowledge();
    said(k, "Lucia was born yesterday.");
    const born = noteOf(k, "yesterday", [{ record: "msg-1", quote: "born yesterday" }]);
    const other = knowledge().k;
    other.seed(k.snapshot("maya"));
    expect(other.profile("maya").facts["baby.dateOfBirth"]).toMatchObject({ value: born.value, standing: "inferred", note: born.note });
  });

  it("is found by the audit in a store written before the rule", () => {
    const store = join(mkdtempSync(join(tmpdir(), "knowledge-")), "old.sqlite");
    const sqlite = process.getBuiltinModule("node:sqlite") as typeof import("node:sqlite");
    const old = new sqlite.DatabaseSync(store);
    old.exec(`CREATE TABLE records (seq INTEGER PRIMARY KEY AUTOINCREMENT, id TEXT NOT NULL, subject TEXT NOT NULL, kind TEXT NOT NULL, source TEXT NOT NULL, at TEXT NOT NULL, title TEXT NOT NULL, text TEXT, data TEXT, file TEXT, received_at TEXT NOT NULL, UNIQUE (subject, id));
      CREATE TABLE facts (seq INTEGER PRIMARY KEY AUTOINCREMENT, subject TEXT NOT NULL, key TEXT NOT NULL, value TEXT NOT NULL, sources TEXT NOT NULL, by TEXT NOT NULL, standing TEXT NOT NULL, at TEXT NOT NULL, noted_at TEXT NOT NULL);
      INSERT INTO records (id, subject, kind, source, at, title, text, received_at) VALUES ('msg-1', 'maya', 'message', 'person', '${WROTE}', 'Message', 'Born yesterday. Due date was 10/26/2026.', '${WROTE}');`);
    const put = old.prepare("INSERT INTO facts (subject, key, value, sources, by, standing, at, noted_at) VALUES ('maya', ?, ?, '[{\"record\":\"msg-1\"}]', 'model:old', 'stated', ?, ?)");
    put.run("baby.dateOfBirth", '"yesterday"', WROTE, WROTE);
    put.run("leave.babyDueDate", '"10/26/2026"', WROTE, WROTE);
    put.run("baby.cameHome", '"Saturday"', WROTE, WROTE);
    put.run("baby.firstSeen", '"2026-10-19"', WROTE, WROTE);
    put.run("baby.firstName", '"Lucia"', WROTE, WROTE);
    old.close();
    const k = new Knowledge({ store, timeZone: "America/Los_Angeles" });
    expect(k.audit().map((found) => found.why)).toEqual([
      'The fact baby.dateOfBirth holds a date that is not an ISO 8601 date and time with its time zone: it should read "2026-10-19T00:00:00-07:00".',
      'The fact leave.babyDueDate holds a date that is not an ISO 8601 date and time with its time zone: it should read "2026-10-26T00:00:00-07:00".',
      'The fact baby.cameHome holds "Saturday", which names no day by itself. Give the date, as YYYY-MM-DD.',
      'The fact baby.firstSeen holds a date that is not an ISO 8601 date and time with its time zone: it should read "2026-10-19T00:00:00-07:00".',
    ]);
    k.close();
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
    expect(facts["leave.expectedReturnToWork"]).toMatchObject({ value: "2026-12-28T00:00:00-08:00", by: "operator", at: "2026-10-06T17:00:00.000Z" });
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

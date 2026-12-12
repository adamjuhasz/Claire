/** The store as a vault: levels of privacy, and what is sealed where it sits. */
import { mkdtempSync, readdirSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { createSealer, entryDeriver, highest, isSealed, Knowledge, levelOfSealed, mayRead, NotInRecord, ON_FILE, type Level } from "../src/index.ts";

const KEY = Buffer.alloc(32, 7);
const OTHER = Buffer.alloc(32, 9);
const AT = "2026-10-20T16:30:00Z";

const level = (key: string): Level => (/ssn|password|accountNumber/i.test(key) ? "secret" : key.startsWith("login.") ? "private" : "open");
const intake = entryDeriver({ name: "entry", when: (record) => record.kind === "entry" });

function vault(options: { key?: Buffer; store?: string } = {}): Knowledge {
  return new Knowledge({ store: options.store ?? ":memory:", derivers: [intake], level, sealer: createSealer(options.key ?? KEY), timeZone: "America/Los_Angeles" });
}

const FORM = { me: { legalName: "Maya Reyes", ssn: "601-55-0142" }, login: { email: "maya@example.com", password: "2026-10-05" } };

/** Everything the store has put on disk, as one text. */
const onDisk = (dir: string): string => readdirSync(dir).map((name) => readFileSync(join(dir, name)).toString("latin1")).join("\n");

describe("levels", () => {
  it("rise from open to private to secret", () => {
    expect(highest("open", "secret", "private")).toBe("secret");
    expect(highest()).toBe("open");
    expect(mayRead("private", "open")).toBe(true);
    expect(mayRead("private", "private")).toBe(true);
    expect(mayRead("private", "secret")).toBe(false);
  });
});

describe("the sealer", () => {
  const sealer = createSealer(KEY);

  it("seals a value for one person at one level, the same way each time", () => {
    const sealed = sealer.seal("maya", "secret", "601-55-0142");
    expect(isSealed(sealed)).toBe(true);
    expect(levelOfSealed(sealed)).toBe("secret");
    expect(sealed).not.toContain("601");
    expect(sealer.seal("maya", "secret", "601-55-0142")).toBe(sealed);
    expect(sealer.seal("maya", "private", "601-55-0142")).not.toBe(sealed);
    expect(sealer.seal("lucia", "secret", "601-55-0142")).not.toBe(sealed);
    expect(sealer.open("maya", sealed)).toEqual({ level: "secret", value: "601-55-0142" });
    // A value keeps its kind.
    expect(sealer.open("maya", sealer.seal("maya", "private", { a: [1, true] }))?.value).toEqual({ a: [1, true] });
  });

  it("opens nothing for another person, under another key, or once it was changed", () => {
    const sealed = sealer.seal("maya", "secret", "601-55-0142");
    expect(sealer.open("lucia", sealed)).toBeUndefined();
    expect(createSealer(OTHER).open("maya", sealed)).toBeUndefined();
    expect(sealer.open("maya", sealed.replace("sealed:secret:", "sealed:private:"))).toBeUndefined();
    expect(sealer.open("maya", `${sealed.slice(0, -2)}${sealed.endsWith("AA") ? "BB" : "AA"}`)).toBeUndefined();
    expect(isSealed("sealed:secret:nothing")).toBe(false);
  });

  it("still opens what a retired key sealed, and seals new things under the new one", () => {
    const old = sealer.seal("maya", "secret", "x");
    const next = createSealer(OTHER, { retired: [KEY] });
    expect(next.open("maya", old)?.value).toBe("x");
    expect(next.seal("maya", "secret", "x")).not.toBe(old);
    expect(next.openBytes(sealer.sealBytes(Buffer.from("a photo"), "file:1"), "file:1").toString()).toBe("a photo");
  });

  it("seals a file to its place", () => {
    const sealed = sealer.sealBytes(Buffer.from("a photo"), "file:maya:1");
    expect(sealed.toString("latin1")).not.toContain("a photo");
    expect(sealer.openBytes(sealed, "file:maya:1").toString()).toBe("a photo");
    expect(() => sealer.openBytes(sealed, "file:lucia:1")).toThrow();
    sealed[sealed.length - 1]! ^= 1;
    expect(() => sealer.openBytes(sealed, "file:maya:1")).toThrow();
    // Two sealings of one file differ: a file is not told apart by its sealed bytes.
    expect(sealer.sealBytes(Buffer.from("a"), "p").equals(sealer.sealBytes(Buffer.from("a"), "p"))).toBe(false);
  });
});

describe("a store with a sealer", () => {
  it("seals what is private or secret inside the record and the fact, and nowhere else", () => {
    const dir = mkdtempSync(join(tmpdir(), "claire-knowledge-seal-"));
    const k = vault({ store: join(dir, "knowledge.sqlite") });
    const record = k.add({ id: "intake", subject: "maya", kind: "entry", from: "person", at: AT, title: "Intake file", text: "Typed by Maya.", data: FORM });

    // The record is as private as the most private thing in it. What is open in it stays readable.
    expect(record.level).toBe("secret");
    const data = record.data as typeof FORM;
    expect(data.me.legalName).toBe("Maya Reyes");
    expect(levelOfSealed(data.me.ssn)).toBe("secret");
    expect(levelOfSealed(data.login.email)).toBe("private");
    expect(isSealed(record.text)).toBe(true);

    const facts = k.profile("maya").facts;
    expect(facts["me.legalName"]!.value).toBe("Maya Reyes");
    expect(facts["me.ssn"]!.value).toBe(data.me.ssn);

    k.close();
    const disk = onDisk(dir);
    for (const plain of ["601-55-0142", "maya@example.com", "2026-10-05", "Typed by Maya."]) expect(disk).not.toContain(plain);
    expect(disk).toContain("Maya Reyes");
  });

  it("opens as far as the reader's clearance goes", () => {
    const k = vault();
    k.add({ id: "intake", subject: "maya", kind: "entry", from: "person", at: AT, title: "Intake file", data: FORM });

    const mine = k.profile("maya", { clearance: "private" }).facts;
    expect(mine["login.email"]!.value).toBe("maya@example.com");
    expect(isSealed(mine["me.ssn"]!.value)).toBe(true);

    const all = k.profile("maya", { clearance: "secret" }).facts;
    expect(all["me.ssn"]!.value).toBe("601-55-0142");
    // A secret is kept as written, though it look like a date.
    expect(all["login.password"]!.value).toBe("2026-10-05");

    expect((k.record("maya", "intake", { clearance: "secret" })!.data as typeof FORM).me.ssn).toBe("601-55-0142");
    expect((k.records("maya", { clearance: "private" })[0]!.data as typeof FORM).login.email).toBe("maya@example.com");

    // A sealed value can be carried about and opened later, by this person's store alone.
    const carried = { task: { type: [k.profile("maya").facts["me.ssn"]!.value, "plain"] } };
    expect(k.open("maya", carried)).toEqual({ task: { type: ["601-55-0142", "plain"] } });
    expect(k.open("maya", carried, "private")).toEqual(carried);
    expect(k.open("lucia", carried)).toEqual(carried);
  });

  it("shows a model nothing that is private or secret", () => {
    const k = vault();
    k.add({ id: "intake", subject: "maya", kind: "entry", from: "person", at: AT, title: "Intake file", text: "Typed by Maya.", data: FORM });
    const view = k.view("maya");
    expect(view.facts["me.legalName"]!.value).toBe("Maya Reyes");
    expect(view.facts["me.ssn"]!.value).toBe(ON_FILE);
    expect(view.facts["login.email"]!.value).toBe(ON_FILE);
    const shown = k.shown("maya", "intake")!;
    expect(shown.text).toBe(ON_FILE);
    expect(shown.data).toEqual({ me: { legalName: "Maya Reyes", ssn: ON_FILE }, login: { email: ON_FILE, password: ON_FILE } });
    expect(JSON.stringify([view, shown])).not.toContain("sealed:");
  });

  it("holds a record at the level it is given: its words, and the fields in it", () => {
    const k = vault();
    const paper = k.add({ id: "doc:1", subject: "maya", kind: "document", from: "person", at: AT, title: "Driver's license (photo)", text: "LN REYES\nFN MAYA L", data: { seen: { name: "REYES" } }, level: "private", file: { path: "files/1.sealed", mediaType: "image/png" } });
    expect(paper.level).toBe("private");
    expect(levelOfSealed(paper.text!)).toBe("private");
    expect(levelOfSealed((paper.data as { seen: { name: string } }).seen.name)).toBe("private");
    expect(k.record("maya", "doc:1", { clearance: "private" })!.text).toBe("LN REYES\nFN MAYA L");
    // A fact read from it is open or not by its own key, and the quote is still checked against the paper.
    const name = k.note({ subject: "maya", key: "me.legalName", value: "Maya L Reyes", by: "model:read", sources: [{ record: "doc:1", quote: "FN MAYA L" }] }, { needsQuote: true });
    expect(name.value).toBe("Maya L Reyes");
    expect(() => k.note({ subject: "maya", key: "me.legalName", value: "Maya", by: "model:read", sources: [{ record: "doc:1", quote: "FN LUCIA" }] })).toThrow(NotInRecord);
    expect(k.shown("maya", "doc:1")!.text).toBe(ON_FILE);
    // A message with nothing private in it is open, and a model may read its words.
    expect(k.add({ subject: "maya", kind: "message", from: "person", at: AT, title: "Message", text: "Lucia was born yesterday." }).level).toBe("open");
  });

  it("seals a noted secret and the words it was read from, and still holds it to the record", () => {
    const k = vault();
    k.add({ id: "doc:2", subject: "maya", kind: "document", from: "person", at: AT, title: "A voided check", text: "Account 40012398765", level: "private" });
    const fact = k.note({ subject: "maya", key: "payment.accountNumber", value: "40012398765", by: "model:read", sources: [{ record: "doc:2", quote: "Account 40012398765" }] }, { needsQuote: true });
    expect(levelOfSealed(fact.value as string)).toBe("secret");
    expect(isSealed(fact.sources[0].quote)).toBe(true);
    expect(JSON.stringify(k.profile("maya"))).not.toContain("40012398765");
    expect(k.profile("maya", { clearance: "secret" }).facts["payment.accountNumber"]).toMatchObject({ value: "40012398765", sources: [{ record: "doc:2", quote: "Account 40012398765" }] });
    // Noted again, as when an activity is tried again, it is one fact.
    k.note({ subject: "maya", key: "payment.accountNumber", value: "40012398765", by: "model:read", sources: [{ record: "doc:2", quote: "Account 40012398765" }] });
    expect(Object.keys(k.profile("maya").history)).toEqual([]);
    // A refusal does not repeat the words of a secret.
    let refusal = "";
    try {
      k.note({ subject: "maya", key: "payment.accountNumber", value: "999", by: "model:read", sources: [{ record: "doc:2", quote: "Account 999" }] });
    } catch (error) {
      refusal = (error as Error).message;
    }
    expect(refusal).toContain("does not hold the words");
    expect(refusal).not.toContain("999");
    expect(k.audit()).toEqual([]);
  });

  it("can hold one fact higher than its key says", () => {
    const k = vault();
    k.add({ id: "m1", subject: "maya", kind: "message", from: "person", at: AT, title: "Message", text: "My doctor says it is a high-risk pregnancy." });
    const fact = k.note({ subject: "maya", key: "leave.medicalNote", value: "high-risk pregnancy", by: "operator", sources: [{ record: "m1", quote: "high-risk pregnancy" }], level: "private" });
    expect(levelOfSealed(fact.value as string)).toBe("private");
    expect(k.view("maya").facts["leave.medicalNote"]!.value).toBe(ON_FILE);
    expect(k.profile("maya", { clearance: "private" }).facts["leave.medicalNote"]!.value).toBe("high-risk pregnancy");
  });

  it("keeps one record and one fact when the same thing comes twice, and builds the same profile again", () => {
    const k = vault();
    const first = k.add({ subject: "maya", kind: "entry", from: "person", at: AT, title: "Intake file", data: FORM });
    const again = k.add({ subject: "maya", kind: "entry", from: "person", at: AT, title: "Intake file", data: FORM });
    expect(again.id).toBe(first.id);
    expect(k.records("maya")).toHaveLength(1);
    // Sealed values that go round (out to a workflow and back in as a record) are the same values.
    k.add({ id: "again", subject: "maya", kind: "entry", from: "person", at: "2026-10-21T16:30:00Z", title: "Intake file, handed on", data: k.records("maya")[0]!.data });
    expect(k.profile("maya").history).toEqual({});
    const before = k.profile("maya", { clearance: "secret" });
    expect(k.rebuild("maya")).toEqual(k.profile("maya"));
    expect(k.profile("maya", { clearance: "secret" }).facts["me.ssn"]!.value).toBe(before.facts["me.ssn"]!.value);

    // A snapshot carries what is sealed as sealed. It opens in a store with the same key, and in no other.
    const seed = k.snapshot("maya");
    expect(JSON.stringify(seed)).not.toContain("601-55-0142");
    const same = vault();
    same.seed(seed);
    expect(same.profile("maya", { clearance: "secret" }).facts["me.ssn"]!.value).toBe("601-55-0142");
    const other = vault({ key: OTHER });
    other.seed(seed);
    expect(isSealed(other.profile("maya", { clearance: "secret" }).facts["me.ssn"]!.value)).toBe(true);
  });
});

describe("a store without a sealer", () => {
  it("seals nothing, and the levels still decide what a model is shown", () => {
    const k = new Knowledge({ store: ":memory:", derivers: [intake], level });
    const record = k.add({ id: "intake", subject: "maya", kind: "entry", from: "person", at: AT, title: "Intake file", text: "Typed by Maya.", data: FORM });
    expect(record.level).toBe("secret");
    expect(k.profile("maya").facts["me.ssn"]!.value).toBe("601-55-0142");
    expect(k.view("maya").facts["login.email"]!.value).toBe(ON_FILE);
    expect(k.shown("maya", "intake")!.text).toBe(ON_FILE);
    expect(k.open("maya", { a: "601-55-0142" })).toEqual({ a: "601-55-0142" });
  });
});

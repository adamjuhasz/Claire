import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { buildRequest } from "../src/intake.ts";
import { question, QUESTIONS } from "../src/survey/questions.ts";
import { check } from "../src/survey/survey.ts";
import { isSealed, levelOfSealed } from "@claire/knowledge";
import { answerAll, fixedReader, MOTHER, person, testService } from "./helpers.ts";

describe("an answer is a record, and facts come from records", () => {
  it("keeps each answer as an entry record and derives the fact from it", () => {
    const { service } = testService();
    const of = service.open(person(service), "maternity");
    expect(service.survey.save(of, "name", "  Maya L Reyes ")).toEqual({ ok: true });
    const record = service.knowledge.record(of.id, "survey:name:1")!;
    expect(record).toMatchObject({ kind: "entry", from: "person", text: "Maya L Reyes", data: { me: { legalName: "Maya L Reyes" } } });
    const fact = service.knowledge.profile(of.id).facts["me.legalName"]!;
    expect(fact).toMatchObject({ value: "Maya L Reyes", standing: "stated", by: "code:entry" });
    expect(fact.sources.map((source) => source.record)).toEqual(["survey:name:1"]);
  });

  it("notes what follows from an answer as inferred, resting on the same record", () => {
    const { service } = testService();
    const of = service.open(person(service), "maternity");
    service.survey.save(of, "other_names", "no");
    const facts = service.knowledge.profile(of.id).facts;
    expect(facts["me.usedOtherLastNames"]).toMatchObject({ value: false, standing: "stated" });
    expect(facts["me.otherLastNamesUsed"]).toMatchObject({ value: [], standing: "inferred", by: "code:survey" });
    expect(facts["me.otherLastNamesUsed"]!.sources[0]!.record).toBe("survey:other_names:1");
    // One answer settled the follow-up question, so it is not asked.
    expect(service.survey.state(of).steps.some((step) => step.question.id === "other_names_list")).toBe(false);
  });

  it("keeps a changed answer as a new record, and the old one stays", () => {
    const { service } = testService();
    const of = service.open(person(service), "maternity");
    service.survey.save(of, "name", "Maya Reyes");
    service.survey.save(of, "name", "Maya L Reyes");
    expect(service.knowledge.record(of.id, "survey:name:1")!.text).toBe("Maya Reyes");
    expect(service.knowledge.record(of.id, "survey:name:2")!.text).toBe("Maya L Reyes");
    const profile = service.knowledge.profile(of.id);
    expect(profile.facts["me.legalName"]!.value).toBe("Maya L Reyes");
    expect(profile.history["me.legalName"]!.map((fact) => fact.value)).toEqual(["Maya Reyes"]);
  });

  it("locks a secret away: the record and the fact hold a reference", () => {
    const { service, dir } = testService();
    const of = service.open(person(service), "maternity");
    service.survey.save(of, "ssn", "601550142");
    const record = service.knowledge.record(of.id, "survey:ssn:1")!;
    // The record holds the number itself, sealed at the level its name calls for. There is no other place it is kept.
    const sealed = (record.data as { me: { socialSecurityNumber: string } }).me.socialSecurityNumber;
    expect(levelOfSealed(sealed)).toBe("secret");
    expect(record.level).toBe("secret");
    expect(service.survey.words(of, "ssn")).toBe("(given; kept locked)");
    expect(service.knowledge.profile(of.id).facts["me.socialSecurityNumber"]!.value).toBe(sealed);
    expect(service.knowledge.profile(of.id, { clearance: "private" }).facts["me.socialSecurityNumber"]!.value).toBe(sealed);
    expect(service.knowledge.profile(of.id, { clearance: "secret" }).facts["me.socialSecurityNumber"]!.value).toBe("601-55-0142");
    for (const name of readdirSync(dir).filter((file) => file.includes("sqlite"))) expect(readFileSync(join(dir, name)).toString("latin1")).not.toContain("601-55-0142");
    // The form remembers what was typed, but for the secret.
    expect(service.survey.last(of, question("ssn")!)).toBe("");
    service.survey.save(of, "login", { email: "maya@example.com", password: "Sunflower#2026x" });
    expect(service.survey.last(of, question("login")!)).toEqual({ email: "maya@example.com", password: "" });
  });

  it("says what is wrong in plain words, and keeps nothing then", () => {
    const { service } = testService();
    const of = service.open(person(service), "maternity");
    expect(service.survey.save(of, "ssn", "12345")).toEqual({ ok: false, problem: "A Social Security number has 9 numbers." });
    expect(service.survey.save(of, "phone", "555")).toMatchObject({ ok: false });
    expect(service.survey.save(of, "birthday", "1993-02-31")).toEqual({ ok: false, problem: "Please pick a day." });
    expect(service.survey.save(of, "child_name", "Leo")).toEqual({ ok: false, problem: "That question is not part of this case." });
    expect(service.knowledge.records(of.id, { kind: "entry" }).map((record) => record.id)).toEqual(["case:opened"]);
    expect(check(question("work_kind")!, [])).toMatchObject({ ok: false });
    expect(check(question("work_kind")!, ["none"])).toEqual({ ok: true, answer: [] });
    // A part with set answers takes one of them and nothing else.
    const bank = { routing: "123456780", account: "40012398765" };
    expect(check(question("bank")!, { ...bank, type: "Savings" })).toMatchObject({ ok: true });
    expect(check(question("bank")!, { ...bank, type: "Gold" })).toEqual({ ok: false, problem: 'Please pick one for "What kind of account is it?".' });
  });

  it("writes questions a sixth grader can read", () => {
    for (const each of QUESTIONS) {
      const title = typeof each.title === "function" ? each.title(() => undefined) : each.title;
      for (const text of [title, each.help ?? "", each.why ?? ""]) {
        for (const sentence of text.split(/(?<=[.?!])\s+/).filter(Boolean)) {
          expect(sentence.split(/\s+/).length, `"${sentence}" in ${each.id} is long`).toBeLessThanOrEqual(26);
        }
      }
      expect(title.length, `the title of ${each.id}`).toBeLessThanOrEqual(110);
    }
  });
});

describe("a paper answers questions before they are asked", () => {
  const ID = {
    "me.legalName": { value: "Maya L Reyes", quote: "REYES MAYA L" },
    "me.dateOfBirth": { value: "1993-04-17", quote: "DOB 04/17/1993" },
    "me.californiaDriverLicense": { value: "D4410291", quote: "DL D4410291" },
    "me.mailingAddress": { value: "1420 Larkspur Ave Apt 3, Oakland, CA 94610", quote: "1420 LARKSPUR AVE APT 3 OAKLAND, CA 94610" },
  };
  const jpeg = Buffer.concat([Buffer.from("ffd8ffe0", "hex"), Buffer.from("a made-up photo")]);

  it("keeps the paper as a record, the reading as facts with their words, and the person's check as a record", async () => {
    const { service } = testService({ reader: fixedReader(ID) });
    const of = service.open(person(service), "maternity");
    const taken = service.documents.take(of, "id", { name: "my id.jpg", mediaType: "image/jpeg", bytes: jpeg });
    if (!taken.ok) throw new Error(taken.problem);
    await taken.reading;
    const upload = service.store.upload(taken.upload.id)!;
    expect(upload.status).toBe("read");
    // The file on disk is sealed.
    expect(readFileSync(upload.path).toString("latin1")).not.toContain("a made-up photo");
    expect(service.documents.bytes(upload).equals(jpeg)).toBe(true);

    // The paper is a secret record: a license number was read off it. Its words are sealed with it, and a model is not shown them.
    const record = service.knowledge.record(of.id, `doc:${upload.id}`)!;
    expect(record).toMatchObject({ kind: "document", level: "secret" });
    expect(levelOfSealed(record.text!)).toBe("secret");
    expect(service.knowledge.shown(of.id, record.id)?.text ?? "").not.toMatch(/REYES|D4410291/);
    const opened = service.knowledge.record(of.id, record.id, { clearance: "secret" })!;
    expect(opened.text).toContain("Your full name: REYES MAYA L");
    expect(opened.text).toContain("D4410291");
    const read = service.knowledge.profile(of.id).facts;
    expect(read["me.legalName"]).toMatchObject({ value: "Maya L Reyes", by: "model:read-document" });
    expect(read["me.legalName"]!.sources[0]).toMatchObject({ record: record.id, quote: "REYES MAYA L" });
    // The number is a secret fact, and the words it was read from are sealed with it.
    expect(levelOfSealed(read["me.californiaDriverLicense"]!.value as string)).toBe("secret");
    expect(isSealed(read["me.californiaDriverLicense"]!.sources[0]!.quote)).toBe(true);

    // The paper is not counted until the person has looked at what was read.
    expect(service.survey.state(of).next?.id).toBe("id_card");
    const reading = service.documents.reading(upload);
    expect(reading["me.californiaDriverLicense"]!.value).toBe("D4410291");
    // She fixes the address and says the rest is right.
    const given = Object.fromEntries(Object.entries(reading).map(([key, found]) => [key, found.value]));
    expect(service.documents.confirm(of, upload, { ...given, "me.mailingAddress": "1420 Larkspur Ave, Apt 3, Oakland, CA 94610" })).toEqual({ ok: true });
    const facts = service.knowledge.profile(of.id).facts;
    expect(facts["me.mailingAddress"]).toMatchObject({ value: "1420 Larkspur Ave, Apt 3, Oakland, CA 94610", by: "code:entry" });
    expect(facts["me.mailingAddress"]!.sources[0]!.record).toBe(`confirm:${upload.id}`);
    expect(service.knowledge.open(of.id, facts["me.californiaDriverLicense"]!.value)).toBe("D4410291");

    const state = service.survey.state(of);
    const status = (id: string) => state.steps.find((step) => step.question.id === id)?.status;
    expect([status("id_card"), status("name"), status("birthday"), status("license"), status("mail_address")]).toEqual(["answered", "known", "known", "known", "known"]);
    expect(state.next?.id).toBe("live_there");
  });

  it("takes back a reading the person emptied: the question is asked, and what was read goes nowhere", async () => {
    // The reader got her license number and her birthday wrong.
    const { service } = testService({ reader: fixedReader({ ...ID, "me.californiaDriverLicense": { value: "D9999999", quote: "DL D9999999" }, "me.dateOfBirth": { value: "1939-04-17", quote: "DOB 04/17/1939" } }) });
    const of = service.open(person(service), "maternity");
    const taken = service.documents.take(of, "id", { name: "my id.jpg", mediaType: "image/jpeg", bytes: jpeg });
    if (!taken.ok) throw new Error(taken.problem);
    await taken.reading;
    const upload = service.store.upload(taken.upload.id)!;
    const reading = service.documents.reading(upload);
    const given = Object.fromEntries(Object.entries(reading).map(([key, found]) => [key, found.value]));
    // She empties the two boxes that are wrong and says the rest is right.
    expect(service.documents.confirm(of, upload, { ...given, "me.californiaDriverLicense": "", "me.dateOfBirth": "  " })).toEqual({ ok: true });

    // Her word is the newer one, and it is empty: for the open fact and for the secret one alike.
    const facts = service.knowledge.profile(of.id).facts;
    expect(facts["me.dateOfBirth"]).toMatchObject({ value: "", by: "code:entry" });
    expect(facts["me.californiaDriverLicense"]).toMatchObject({ value: "", by: "code:entry" });
    expect(facts["me.californiaDriverLicense"]!.sources[0]!.record).toBe(`confirm:${upload.id}`);
    // Her record says what she did, and does not repeat the number.
    const record = service.knowledge.record(of.id, `confirm:${upload.id}`, { clearance: "secret" })!;
    expect(record.text).toContain("what was read is not right");
    expect(record.text).not.toContain("D9999999");

    // The survey asks her for both. It does not take the reading as known.
    let state = service.survey.state(of);
    const status = (id: string) => state.steps.find((step) => step.question.id === id)?.status;
    expect([status("id_card"), status("name"), status("birthday"), status("license"), status("mail_address")]).toEqual(["answered", "known", "todo", "todo", "known"]);
    expect(state.next?.id).toBe("birthday");

    // What was read does not reach the claim, answered or not.
    const built = () => buildRequest({ case: of, knowledge: service.knowledge, uploads: [], startUrl: "http://site.test/login" });
    const me = () => service.knowledge.open(of.id, built().facts.me) as Record<string, unknown>;
    expect(me()).not.toHaveProperty("californiaDriverLicense");
    expect(me()).not.toHaveProperty("dateOfBirth");
    expect(JSON.stringify(me())).not.toMatch(/D9999999|1939/);

    // She types the right ones, and those stand.
    expect(service.survey.save(of, "birthday", "1993-04-17")).toEqual({ ok: true });
    expect(service.survey.save(of, "license", { number: "d4410291" })).toEqual({ ok: true });
    state = service.survey.state(of);
    expect([status("birthday"), status("license")]).toEqual(["answered", "answered"]);
    expect(me()).toMatchObject({ californiaDriverLicense: "D4410291", dateOfBirth: "04/17/1993" });
  });

  it("leaves a box alone that the reader never filled: nothing was read, so nothing is taken back", async () => {
    const { service } = testService({ reader: fixedReader({ "me.legalName": ID["me.legalName"] }) });
    const of = service.open(person(service), "maternity");
    const taken = service.documents.take(of, "id", { name: "my id.jpg", mediaType: "image/jpeg", bytes: jpeg });
    if (!taken.ok) throw new Error(taken.problem);
    await taken.reading;
    const upload = service.store.upload(taken.upload.id)!;
    expect(service.documents.confirm(of, upload, { "me.legalName": "Maya L Reyes" })).toEqual({ ok: true });
    const facts = service.knowledge.profile(of.id).facts;
    expect(facts["me.californiaDriverLicense"]).toBeUndefined();
    expect(facts["me.dateOfBirth"]).toBeUndefined();
    expect(service.survey.state(of).next?.id).toBe("birthday");
  });

  it("keeps a file's own name out of the paper's record, where nothing is sealed", async () => {
    const { service } = testService({ reader: fixedReader(ID) });
    const of = service.open(person(service), "maternity");
    // A name that holds what she would never want read: people name files after what is in them.
    const taken = service.documents.take(of, "id", { name: "601-55-0142 maya.jpg", mediaType: "image/jpeg", bytes: jpeg });
    if (!taken.ok) throw new Error(taken.problem);
    await taken.reading;
    expect(service.knowledge.record(of.id, `doc:${taken.upload.id}`)!.title).not.toMatch(/601|maya/i);
    // What the engine's model is shown of the case does not hold it.
    expect(JSON.stringify(service.knowledge.view(of.id))).not.toContain("601-55-0142");
    // Her own page still names the file as she did.
    expect(service.store.upload(taken.upload.id)!.name).toBe("601-55-0142 maya.jpg");
  });

  it("lets a locked part of an answer stand when it is left empty, and changes the parts beside it", () => {
    const { service } = testService();
    const of = service.open(person(service), "maternity");
    // With nothing on file, an empty locked part is a missing answer.
    expect(service.survey.save(of, "login", { email: "maya.reyes@example.com", password: "" })).toEqual({ ok: false, problem: 'Please fill in "myEDD password".' });
    answerAll(service, of);
    const opened = (key: string) => service.knowledge.profile(of.id, { clearance: "secret" }).facts[key]?.value;
    // She comes back to change her email. The page does not show her password again, and she leaves that box empty.
    expect(service.survey.save(of, "login", { email: "Maya@Example.org", password: "" })).toEqual({ ok: true });
    expect(opened("login.email")).toBe("maya@example.org");
    expect(opened("login.password")).toBe("Sunflower#2026x");
    expect(service.knowledge.record(of.id, "survey:login:2", { clearance: "secret" })!.text).toContain("myEDD password: (as it was)");
    // Her bank: the kind of account changes, and both numbers stay.
    expect(service.survey.save(of, "bank", { routing: "", account: "", type: "Savings" })).toEqual({ ok: true });
    expect([opened("payment.accountType"), opened("payment.routingNumber"), opened("payment.accountNumber")]).toEqual(["Savings", "123456780", "40012398765"]);
    // A new number for one of them replaces that one alone.
    expect(service.survey.save(of, "bank", { routing: "", account: "5550001234", type: "Savings" })).toEqual({ ok: true });
    expect([opened("payment.routingNumber"), opened("payment.accountNumber")]).toEqual(["123456780", "5550001234"]);
    // Nothing is left to ask, and the claim is built from what stands.
    expect(service.survey.state(of).next).toBeUndefined();
    const built = buildRequest({ case: of, knowledge: service.knowledge, uploads: [], startUrl: "http://site.test/login" });
    expect(service.knowledge.open(of.id, built.facts.login)).toMatchObject({ email: "maya@example.org", password: "Sunflower#2026x" });
  });

  it("keeps a paper that could not be read, and asks the questions instead", async () => {
    const { service } = testService({
      reader: async () => {
        throw new Error("the model is down");
      },
    });
    const of = service.open(person(service), "maternity");
    const taken = service.documents.take(of, "id", { name: "id.jpg", mediaType: "image/jpeg", bytes: jpeg });
    if (!taken.ok) throw new Error(taken.problem);
    await taken.reading;
    const upload = service.store.upload(taken.upload.id)!;
    expect(upload.status).toBe("unread");
    expect(service.knowledge.record(of.id, `doc:${upload.id}`)).toBeDefined();
    service.documents.confirm(of, upload, {});
    expect(service.survey.state(of).next?.id).toBe("name");
  });

  it("drops what a reader made up: a date that is no date, a field nobody asked for", async () => {
    const { service } = testService({ reader: fixedReader({ "me.dateOfBirth": { value: "April 1993", quote: "DOB 04/1993" }, "me.favoriteColor": { value: "blue", quote: "blue" }, "me.legalName": { value: "Maya Reyes", quote: "" } }) });
    const of = service.open(person(service), "maternity");
    const taken = service.documents.take(of, "id", { name: "id.jpg", mediaType: "image/jpeg", bytes: jpeg });
    if (!taken.ok) throw new Error(taken.problem);
    await taken.reading;
    expect(service.documents.reading(service.store.upload(taken.upload.id)!)).toEqual({});
    expect(service.knowledge.profile(of.id).facts["me.dateOfBirth"]).toBeUndefined();
  });

  it("turns away files it should not take", () => {
    const { service } = testService();
    const of = service.open(person(service), "maternity");
    expect(service.documents.take(of, "id", { name: "x.exe", mediaType: "application/octet-stream", bytes: jpeg })).toMatchObject({ ok: false });
    expect(service.documents.take(of, "id", { name: "x.jpg", mediaType: "image/jpeg", bytes: Buffer.alloc(0) })).toMatchObject({ ok: false });
    expect(service.documents.take(of, "id", { name: "x.jpg", mediaType: "image/jpeg", bytes: Buffer.alloc(13 * 1024 * 1024) })).toMatchObject({ ok: false });
  });
});

describe("the request that starts the process", () => {
  it("is built from the facts, in the names and shapes the process reads", () => {
    const { service } = testService();
    const of = service.open(person(service), "maternity");
    answerAll(service, of);
    expect(service.survey.state(of)).toMatchObject({ done: true, progress: 1 });
    const request = buildRequest({ case: of, knowledge: service.knowledge, uploads: [], startUrl: "http://site.test/login" });
    expect(request).toMatchObject({ kind: "maternity", site: { startUrl: "http://site.test/login" }, account: "registered", bonding: true, files: [] });
    const facts = request.facts as Record<string, Record<string, unknown>>;
    expect(facts.me).toMatchObject({ legalName: "Maya L Reyes", dateOfBirth: "04/17/1993", cellPhone: "5105550118", homeAddressSameAsMailing: true, otherLastNamesUsed: [], genderIdentity: "Female" });
    expect(facts.leave).toMatchObject({ babyDueDate: "12/31/2026", firstDayUnableToWork: "12/03/2026", lastDayWorked: "12/02/2026" });
    expect(facts.work!.employers).toEqual([expect.objectContaining({ name: "Golden Poppy Logistics LLC", phone: "5105550142" })]);
    expect(facts.login).toMatchObject({ site: "myEDD" });
    // What the survey kept for itself is not handed on.
    expect(facts.account).toBeUndefined();
    expect(facts.case).toBeUndefined();
    expect(facts.contact).toBeUndefined();
    expect(facts.me!.usedOtherLastNames).toBeUndefined();
    // What is secret or private goes on sealed, and only the store can open it.
    for (const sealed of [facts.me!.socialSecurityNumber, facts.me!.californiaDriverLicense, facts.login!.password, facts.payment!.accountNumber]) expect(levelOfSealed(sealed as string)).toBe("secret");
    expect(levelOfSealed(facts.login!.email as string)).toBe("private");
    expect(JSON.stringify(request)).not.toMatch(/601-55-0142|Sunflower|40012398765|maya\.reyes/);
    expect(service.reveal(of.id, facts).me!.californiaDriverLicense).toBe("D4410291");
    expect(service.reveal(of.id, facts).login).toMatchObject({ site: "myEDD", email: "maya.reyes@example.com", password: "Sunflower#2026x" });
  });

  it("makes a password when the person has no account, and says so in a record", () => {
    const { service } = testService();
    const of = service.open(person(service), "maternity");
    answerAll(service, of, { ...MOTHER, account: "none", login_email: "maya@example.com" });
    const request = buildRequest({ case: of, knowledge: service.knowledge, uploads: [], startUrl: "http://site.test" });
    expect(request.account).toBe("none");
    const password = (request.facts as { login: { password: string; email: string } }).login.password;
    expect(isSealed(password)).toBe(true);
    expect(service.madePassword(of.id)!.length).toBeGreaterThanOrEqual(12);
    expect(service.knowledge.open(of.id, password)).toBe(service.madePassword(of.id));
    expect(service.knowledge.record(of.id, "service:new-password")).toMatchObject({ from: "service" });
  });

  it("asks a father about the child and not about a pregnancy, and sends the child's paper along", async () => {
    const { service } = testService({ reader: fixedReader({ "child.name": { value: "Leo James Brooks", quote: "LEO JAMES BROOKS" }, "child.dateOfBirth": { value: "2026-11-20", quote: "November 20, 2026" } }) });
    const of = service.open(person(service), "bonding");
    const ids = service.survey.state(of).steps.map((step) => step.question.id);
    expect(ids).toContain("child_how");
    expect(ids).not.toContain("due");
    expect(ids).not.toContain("doctor");
    const taken = service.documents.take(of, "child_proof", { name: "birth.png", mediaType: "image/png", bytes: Buffer.from("89504e470d0a1a0a00", "hex") });
    if (!taken.ok) throw new Error(taken.problem);
    await taken.reading;
    service.documents.confirm(of, service.store.upload(taken.upload.id)!, { "child.name": "Leo James Brooks", "child.dateOfBirth": "2026-11-20", "child.gender": "Male" });
    const request = buildRequest({ case: of, knowledge: service.knowledge, uploads: service.store.uploads(of.id), startUrl: "http://site.test" });
    expect(request.kind).toBe("bonding");
    expect(request.bonding).toBeUndefined();
    expect(request.files).toHaveLength(1);
    expect(request.files![0]!.name).toMatch(/^child-proof-.*\.png$/);
    expect((request.facts as { child: Record<string, unknown> }).child).toMatchObject({ name: "Leo James Brooks", dateOfBirth: "11/20/2026" });
  });
});

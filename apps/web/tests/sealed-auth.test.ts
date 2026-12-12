import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { levelOfSealed } from "@claire/knowledge";
import { describe, expect, it } from "vitest";
import { Auth } from "../src/auth.ts";
import { loadKey } from "../src/key.ts";
import { Service } from "../src/service.ts";
import { person, testService } from "./helpers.ts";

describe("what is private or secret, in the web app", () => {
  /** A case with a login and a Social Security number on file. */
  const filled = () => {
    const made = testService();
    const of = made.service.open(person(made.service), "maternity");
    made.service.survey.save(of, "ssn", "601550142");
    made.service.survey.save(of, "login", { email: "Maya.Reyes@example.com", password: "Sunflower#2026x" });
    return { ...made, of };
  };

  it("keeps it in the knowledge store, sealed in the record, and nowhere else", () => {
    const { service, dir, of } = filled();
    const facts = service.knowledge.profile(of.id).facts;
    expect(levelOfSealed(facts["me.socialSecurityNumber"]!.value as string)).toBe("secret");
    expect(levelOfSealed(facts["login.password"]!.value as string)).toBe("secret");
    expect(levelOfSealed(facts["login.email"]!.value as string)).toBe("private");
    expect(service.knowledge.record(of.id, "survey:login:1")).toMatchObject({ level: "secret" });
    // The site's own store has no table for secrets.
    const disk = readdirSync(dir).filter((name) => name.includes("sqlite")).map((name) => readFileSync(join(dir, name)).toString("latin1")).join("");
    expect(disk).not.toMatch(/601-?55-?0142|Sunflower|maya\.reyes@example\.com/i);
    expect(disk).not.toContain("CREATE TABLE IF NOT EXISTS secrets");
  });

  it("shows its owner a private value whole, a secret number by its end, and a password not at all", () => {
    const { service, of } = filled();
    const other = service.open(person(service, "sam@example.com"), "bonding");
    const facts = service.knowledge.profile(of.id).facts;
    expect(service.shownToOwner(of.id, facts["login.email"]!.value, "login.email")).toBe("maya.reyes@example.com");
    expect(service.shownToOwner(of.id, facts["me.socialSecurityNumber"]!.value, "me.socialSecurityNumber")).toBe("•••••••0142");
    expect(service.shownToOwner(of.id, facts["login.password"]!.value, "login.password")).toBe("••••••••");
    // Another case's sealed value does not open here.
    expect(service.shownToOwner(other.id, facts["me.socialSecurityNumber"]!.value, "me.socialSecurityNumber")).toBe("On file");
    expect(service.shownToOwner(of.id, "Oakland", "me.city")).toBe("Oakland");
  });

  it("makes a sealed value readable where a message carries it", () => {
    const { service, of } = filled();
    const facts = service.knowledge.profile(of.id).facts;
    const text = `We signed in as ${facts["login.email"]!.value}. The number on file is ${facts["me.socialSecurityNumber"]!.value}.`;
    expect(service.inWordsForOwner(of.id, text)).toBe("We signed in as maya.reyes@example.com. The number on file is •••••••0142.");
    // A password is covered whole in a message too: its last characters give too much away.
    expect(service.inWordsForOwner(of.id, `The password ${facts["login.password"]!.value} did not work.`)).toBe("The password •••••••• did not work.");
    // And so is a secret with no name to go by.
    expect(service.shownToOwner(of.id, facts["me.socialSecurityNumber"]!.value)).toBe("••••••••");
  });

  it("makes a key file only the owner can read, and reads it again", () => {
    const { dir } = testService();
    const file = join(dir, "vault.key");
    expect(statSync(file).mode & 0o777).toBe(0o600);
    expect(loadKey({ file }).source).toBe("key file");
    expect(() => loadKey({ env: "c2hvcnQ=", file })).toThrow(/32 bytes/);
  });

  it("opens nothing when the key is another one", async () => {
    const { service, dir, of } = filled();
    const sealed = service.knowledge.profile(of.id).facts["me.socialSecurityNumber"]!.value;
    // A second copy of the service on the same data, with the wrong key.
    const again = new Service({ dataDir: dir, startUrl: "http://site.test/login", vaultKey: Buffer.alloc(32, 7).toString("base64") });
    try {
      expect(again.knowledge.profile(of.id, { clearance: "secret" }).facts["me.socialSecurityNumber"]!.value).toBe(sealed);
      expect(again.shownToOwner(of.id, sealed, "me.socialSecurityNumber")).toBe("On file");
    } finally {
      await again.close();
    }
  });
});

describe("signing in with a code", () => {
  it("mails a code that signs the person in once", async () => {
    const { service, mail } = testService();
    const sent = await service.auth.sendCode("  Maya@Example.com ");
    expect(sent.ok).toBe(true);
    expect(mail[0]!.to).toBe("maya@example.com");
    const code = /\d{6}/.exec(mail[0]!.text)![0];
    const signed = service.auth.checkCode("maya@example.com", code);
    expect(signed.ok).toBe(true);
    if (!signed.ok) return;
    expect(service.auth.who(signed.token)?.email).toBe("maya@example.com");
    // The same code does not work twice.
    expect(service.auth.checkCode("maya@example.com", code)).toEqual({ ok: false, why: "expired" });
    service.auth.signOut(signed.token);
    expect(service.auth.who(signed.token)).toBeUndefined();
  });

  it("stores neither the code nor the session's token", async () => {
    const { service, mail, dir } = testService();
    await service.auth.sendCode("maya@example.com");
    const code = /\d{6}/.exec(mail[0]!.text)![0];
    const signed = service.auth.checkCode("maya@example.com", code);
    if (!signed.ok) throw new Error("not signed in");
    const disk = ["web.sqlite", "web.sqlite-wal"].filter((name) => existsSync(join(dir, name))).map((name) => readFileSync(join(dir, name)).toString("latin1")).join("");
    expect(disk).not.toContain(signed.token);
    expect(disk).not.toContain(`"${code}"`);
  });

  it("spends a code after five wrong tries", async () => {
    const { service, mail } = testService();
    await service.auth.sendCode("maya@example.com");
    const code = /\d{6}/.exec(mail[0]!.text)![0];
    const wrong = code === "000000" ? "111111" : "000000";
    for (let i = 0; i < 4; i++) expect(service.auth.checkCode("maya@example.com", wrong)).toEqual({ ok: false, why: "wrong" });
    expect(service.auth.checkCode("maya@example.com", wrong)).toEqual({ ok: false, why: "expired" });
    expect(service.auth.checkCode("maya@example.com", code)).toEqual({ ok: false, why: "expired" });
  });

  it("lets a code run out after ten minutes, and a session after fourteen days", async () => {
    let now = new Date("2026-12-12T10:00:00Z");
    const { service, mail } = testService();
    const auth = new Auth(service.store, (one) => void mail.push(one), () => now);
    await auth.sendCode("maya@example.com");
    const first = /\d{6}/.exec(mail.at(-1)!.text)![0];
    now = new Date("2026-12-12T10:11:00Z");
    expect(auth.checkCode("maya@example.com", first)).toEqual({ ok: false, why: "expired" });
    await auth.sendCode("maya@example.com");
    const signed = auth.checkCode("maya@example.com", /\d{6}/.exec(mail.at(-1)!.text)![0]);
    if (!signed.ok) throw new Error("not signed in");
    now = new Date("2026-12-25T10:00:00Z");
    expect(auth.who(signed.token)).toBeDefined();
    now = new Date("2026-12-27T10:00:00Z");
    expect(auth.who(signed.token)).toBeUndefined();
  });

  it("sends no more than five codes an hour to one address, and none to a bad one", async () => {
    const { service } = testService();
    for (let i = 0; i < 5; i++) expect((await service.auth.sendCode("maya@example.com")).ok).toBe(true);
    expect(await service.auth.sendCode("maya@example.com")).toEqual({ ok: false, why: "too_many" });
    expect(await service.auth.sendCode("not an email")).toEqual({ ok: false, why: "bad_email" });
  });
});

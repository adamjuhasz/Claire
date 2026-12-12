import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { Auth } from "../src/auth.ts";
import { isRef, loadKey } from "../src/vault.ts";
import { testService } from "./helpers.ts";

describe("the vault", () => {
  it("gives a reference for a secret, and the secret back only to its owner", () => {
    const { service } = testService();
    const ref = service.vault.put("case-a", "601-55-0142");
    expect(isRef(ref)).toBe(true);
    expect(ref).not.toContain("601");
    expect(service.vault.get("case-a", ref)).toBe("601-55-0142");
    expect(service.vault.get("case-b", ref)).toBeUndefined();
    expect(service.vault.masked("case-a", ref)).toBe("•••••••0142");
    expect(service.vault.masked("case-b", ref)).toBe("On file");
    // A password is covered whole: its last characters would give too much away.
    expect(service.vault.masked("case-a", ref, 0)).toBe("••••••••");
  });

  it("puts secrets back however deep they sit, and leaves another owner's reference alone", () => {
    const { service } = testService();
    const mine = service.vault.put("case-a", "pw-one");
    const theirs = service.vault.put("case-b", "pw-two");
    expect(service.vault.reveal("case-a", { login: { password: mine }, list: [mine, theirs, 3] })).toEqual({ login: { password: "pw-one" }, list: ["pw-one", theirs, 3] });
  });

  it("will not open what was sealed for another place, or changed", () => {
    const { service } = testService();
    const sealed = service.vault.seal(Buffer.from("a photo"), "file:case-a:1");
    expect(service.vault.open(sealed, "file:case-a:1").toString()).toBe("a photo");
    expect(() => service.vault.open(sealed, "file:case-b:1")).toThrow();
    sealed[sealed.length - 1]! ^= 1;
    expect(() => service.vault.open(sealed, "file:case-a:1")).toThrow();
  });

  it("writes no secret in the clear to the database", () => {
    const { service, dir } = testService();
    service.vault.put("case-a", "Sunflower#2026x");
    const files = ["web.sqlite", "web.sqlite-wal"].filter((name) => existsSync(join(dir, name))).map((name) => readFileSync(join(dir, name)).toString("latin1"));
    expect(files.join("")).not.toContain("Sunflower#2026x");
  });

  it("makes a key file only the owner can read, and reads it again", () => {
    const { dir } = testService();
    const file = join(dir, "vault.key");
    expect(statSync(file).mode & 0o777).toBe(0o600);
    expect(loadKey({ file }).source).toBe("key file");
    expect(() => loadKey({ env: "c2hvcnQ=", file })).toThrow(/32 bytes/);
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

/**
 * Keeps secrets and files so that the disk alone does not give them up.
 *
 * A person hands this service their Social Security number, their bank
 * account, the password of their EDD account, and photos of their papers.
 * None of that is written in the clear. It is sealed with AES-256-GCM under
 * one key, and what the rest of the system stores is a reference: the text
 * `vault:<id>`. The knowledge store, the workflow engine and their logs hold
 * references. The value is put back in only where it is used: when a browser
 * session is about to type it, or when its owner looks at it.
 *
 * The key comes from `CLAIRE_VAULT_KEY` (32 bytes, base64). With no such
 * variable a key file is made next to the data on first use, which is fine
 * for a laptop and wrong for a server: a key that sits beside what it locks
 * protects against a lost database file and little else.
 */
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

const PREFIX = "vault:";
const NONCE = 12;
const TAG = 16;

/** True for the text that stands in for a secret. */
export const isRef = (value: unknown): value is string => typeof value === "string" && /^vault:[A-Za-z0-9_-]{16,}$/.test(value);

/**
 * The facts whose values are locked away: what signs a person in, and the
 * numbers that identify them or their bank account. It is narrower than the
 * list of what a model is never shown: an email address or the name of a site
 * is kept from a model's eyes, and is still no secret to lock.
 */
export const lockKey = (key: string): boolean => /password|passcode|ssn|socialsecurity|taxid|driverlicense|stateid|routing|accountnumber|bankaccount|cardnumber|securityanswer/i.test(key.replace(/[_.\s-]/g, ""));

export interface SecretRows {
  put(id: string, owner: string, sealed: Uint8Array): void;
  get(id: string): { owner: string; sealed: Uint8Array } | undefined;
}

/** Where the key came from, for a line in the log at start. */
export type KeySource = "environment" | "key file" | "new key file";

export function loadKey(options: { env?: string; file: string }): { key: Buffer; source: KeySource } {
  if (options.env) {
    const key = Buffer.from(options.env, "base64");
    if (key.length !== 32) throw new Error("CLAIRE_VAULT_KEY must be 32 bytes, written as base64.");
    return { key, source: "environment" };
  }
  if (existsSync(options.file)) {
    const key = Buffer.from(readFileSync(options.file, "utf8").trim(), "base64");
    if (key.length !== 32) throw new Error(`The key file ${options.file} does not hold a 32-byte key.`);
    return { key, source: "key file" };
  }
  const key = randomBytes(32);
  mkdirSync(dirname(options.file), { recursive: true });
  writeFileSync(options.file, `${key.toString("base64")}\n`, { mode: 0o600 });
  chmodSync(options.file, 0o600);
  return { key, source: "new key file" };
}

export class Vault {
  constructor(
    private readonly key: Buffer,
    private readonly rows: SecretRows,
  ) {
    if (key.length !== 32) throw new Error("The vault key must be 32 bytes.");
  }

  /** Seal bytes. `bound` ties them to their place, so sealed bytes moved elsewhere do not open. */
  seal(plain: Uint8Array, bound = ""): Buffer {
    const nonce = randomBytes(NONCE);
    const cipher = createCipheriv("aes-256-gcm", this.key, nonce);
    cipher.setAAD(Buffer.from(bound));
    const body = Buffer.concat([cipher.update(plain), cipher.final()]);
    return Buffer.concat([nonce, cipher.getAuthTag(), body]);
  }

  /** Open sealed bytes. Throws when they were changed, or sealed for another place or under another key. */
  open(sealed: Uint8Array, bound = ""): Buffer {
    const bytes = Buffer.from(sealed);
    if (bytes.length < NONCE + TAG) throw new Error("This is not something the vault sealed.");
    const decipher = createDecipheriv("aes-256-gcm", this.key, bytes.subarray(0, NONCE));
    decipher.setAAD(Buffer.from(bound));
    decipher.setAuthTag(bytes.subarray(NONCE, NONCE + TAG));
    return Buffer.concat([decipher.update(bytes.subarray(NONCE + TAG)), decipher.final()]);
  }

  /** Keep a secret for `owner` and get the reference to store in its place. */
  put(owner: string, value: string): string {
    const id = randomBytes(15).toString("base64url");
    this.rows.put(id, owner, this.seal(Buffer.from(value, "utf8"), `secret:${owner}:${id}`));
    return PREFIX + id;
  }

  /** The secret behind a reference, if `owner` is whose it is. */
  get(owner: string, ref: string): string | undefined {
    if (!isRef(ref)) return undefined;
    const id = ref.slice(PREFIX.length);
    const row = this.rows.get(id);
    if (!row || row.owner !== owner) return undefined;
    return this.open(row.sealed, `secret:${owner}:${id}`).toString("utf8");
  }

  /** A copy of a value with every reference in it, however deep, replaced by its secret. A reference that is not the owner's stays as it is. */
  reveal<T>(owner: string, value: T): T {
    if (isRef(value)) return (this.get(owner, value) ?? value) as T;
    if (Array.isArray(value)) return value.map((item) => this.reveal(owner, item)) as T;
    if (value !== null && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([name, item]) => [name, this.reveal(owner, item)])) as T;
    return value;
  }

  /**
   * A secret as a person may see it on a screen: the last characters, the
   * rest covered. `keep` 0 covers all of it, for what a few characters would
   * give away: a password, the answer to a security question.
   */
  masked(owner: string, ref: string, keep = 4): string {
    const value = this.get(owner, ref);
    if (value === undefined) return "On file";
    const plain = value.replace(/\s/g, "");
    if (keep <= 0) return "•".repeat(8);
    if (plain.length <= keep) return "•".repeat(plain.length);
    return `${"•".repeat(Math.min(plain.length - keep, 8))}${plain.slice(-keep)}`;
  }
}

/** A number is told apart by its last digits. A password or a security answer is not shown at all. */
export const showsTail = (key: string): boolean => !/password|passcode|answer/i.test(key);

export const sha256 = (bytes: Uint8Array | string): string => createHash("sha256").update(bytes).digest("hex");

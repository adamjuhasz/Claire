/**
 * The key that seals what is private or secret in the knowledge store, and
 * the papers and videos kept beside it.
 *
 * It comes from `CLAIRE_VAULT_KEY` (32 bytes, base64). With no such variable
 * a key file is made next to the data on first use, which is fine for a
 * laptop and wrong for a server: a key that sits beside what it locks
 * protects against a lost database file and little else.
 */
import { randomBytes } from "node:crypto";
import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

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

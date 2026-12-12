/**
 * How private a thing in the store is, and the lock for what is.
 *
 * There are three levels. Each adds to the one before:
 *
 * - `open`: a name, a date, an employer. Kept as written. Anyone who works
 *   the case may read it, a model too.
 * - `private`: kept sealed on disk. A model is not shown it. The person sees
 *   it in full, and code reads it by asking for it.
 * - `secret`: a Social Security number, a bank account, a password. Sealed on
 *   disk, never shown to a model, shown to the person only in part, and read
 *   in the clear only by code that asks for secrets by name.
 *
 * A sealed value sits where the plain one would: in the record's own row,
 * as text that begins `sealed:`. There is no second store. The text can be
 * copied about (into a workflow's history, a log) and tells nothing; only
 * this store's key opens it, and only for the person it was sealed for.
 *
 * Sealing is AES-256-GCM. The same value, for the same person at the same
 * level, always seals to the same text, so a fact noted twice is still one
 * fact and a record added twice is still one record. Files are sealed with a
 * fresh nonce each time.
 */
import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes } from "node:crypto";

export type Level = "open" | "private" | "secret";

/** The levels, lowest first. */
export const LEVELS: readonly Level[] = ["open", "private", "secret"];

const rank = (level: Level): number => LEVELS.indexOf(level);

/** The highest of some levels. `open` when there are none. */
export const highest = (...levels: Array<Level | undefined>): Level => levels.reduce<Level>((top, level) => (level && rank(level) > rank(top) ? level : top), "open");

/** True when a reader cleared for `clearance` may read something at `level`. */
export const mayRead = (clearance: Level, level: Level): boolean => rank(clearance) >= rank(level);

const SEALED = /^sealed:(private|secret):([0-9a-f]{8}):([A-Za-z0-9_-]{38,})$/;

/** True for the text that a sealed value is kept as. */
export const isSealed = (value: unknown): value is string => typeof value === "string" && SEALED.test(value);

const SEALED_WITHIN = /sealed:(?:private|secret):[0-9a-f]{8}:[A-Za-z0-9_-]{38,}/g;

/** A text with each sealed value written into it swapped for what `put` gives. For words a model wrote around a sealed value it could not read. */
export const replaceSealed = (text: string, put: (sealed: string) => string): string => text.replace(SEALED_WITHIN, (sealed) => put(sealed));

/** The level a sealed text was sealed at. */
export const levelOfSealed = (sealed: string): Exclude<Level, "open"> | undefined => SEALED.exec(sealed)?.[1] as Exclude<Level, "open"> | undefined;

export interface Sealer {
  /** Seal a value for one person at a level. The same value seals to the same text. */
  seal(subject: string, level: Exclude<Level, "open">, value: unknown): string;
  /** The value behind a sealed text, when it was sealed for this person under a key this sealer holds. */
  open(subject: string, sealed: string): { level: Exclude<Level, "open">; value: unknown } | undefined;
  /** Seal a file. `bound` ties it to its place, so sealed bytes moved elsewhere do not open. */
  sealBytes(plain: Uint8Array, bound: string): Buffer;
  /** Open a sealed file. Throws when it was changed, or sealed for another place or under another key. */
  openBytes(sealed: Uint8Array, bound: string): Buffer;
}

const NONCE = 12;
const TAG = 16;

interface Keys {
  id: string;
  enc: Buffer;
  mac: Buffer;
}

function keysOf(key: Uint8Array): Keys {
  if (key.length !== 32) throw new Error("A sealing key is 32 bytes.");
  const derive = (use: string): Buffer => createHmac("sha256", key).update(`claire knowledge ${use} v1`).digest();
  return { id: createHash("sha256").update(derive("id")).digest("hex").slice(0, 8), enc: derive("seal"), mac: derive("nonce") };
}

function lock(keys: Keys, nonce: Buffer, plain: Uint8Array, bound: string): Buffer {
  const cipher = createCipheriv("aes-256-gcm", keys.enc, nonce);
  cipher.setAAD(Buffer.from(bound));
  const body = Buffer.concat([cipher.update(plain), cipher.final()]);
  return Buffer.concat([nonce, cipher.getAuthTag(), body]);
}

function unlock(keys: Keys, sealed: Uint8Array, bound: string): Buffer {
  const bytes = Buffer.from(sealed);
  if (bytes.length < NONCE + TAG) throw new Error("This was not sealed here.");
  const decipher = createDecipheriv("aes-256-gcm", keys.enc, bytes.subarray(0, NONCE));
  decipher.setAAD(Buffer.from(bound));
  decipher.setAuthTag(bytes.subarray(NONCE, NONCE + TAG));
  return Buffer.concat([decipher.update(bytes.subarray(NONCE + TAG)), decipher.final()]);
}

/**
 * A sealer under one 32-byte key. `retired` are keys that sealed things
 * before: they still open what they sealed, and seal nothing new. A record
 * is never rewritten, so a key that sealed one has to be kept for as long as
 * the record is.
 */
export function createSealer(key: Uint8Array, options: { retired?: Uint8Array[] } = {}): Sealer {
  const now = keysOf(key);
  const all = new Map([now, ...(options.retired ?? []).map(keysOf)].map((keys) => [keys.id, keys]));
  const bound = (subject: string, level: string): string => `value\n${level}\n${subject}`;
  return {
    seal(subject, level, value) {
      const plain = Buffer.from(JSON.stringify(value === undefined ? null : value), "utf8");
      // The nonce is made from the value and its place, so the same value seals the same way and no two different ones share a nonce.
      const nonce = createHmac("sha256", now.mac).update(bound(subject, level)).update("\n").update(plain).digest().subarray(0, NONCE);
      return `sealed:${level}:${now.id}:${lock(now, nonce, plain, bound(subject, level)).toString("base64url")}`;
    },
    open(subject, sealed) {
      const match = SEALED.exec(sealed);
      const keys = match ? all.get(match[2]!) : undefined;
      if (!match || !keys) return undefined;
      const level = match[1] as Exclude<Level, "open">;
      try {
        return { level, value: JSON.parse(unlock(keys, Buffer.from(match[3]!, "base64url"), bound(subject, level)).toString("utf8")) as unknown };
      } catch {
        // Sealed for someone else, or changed since.
        return undefined;
      }
    },
    sealBytes(plain, place) {
      return Buffer.concat([Buffer.from(now.id, "hex"), lock(now, randomBytes(NONCE), plain, `file\n${place}`)]);
    },
    openBytes(sealed, place) {
      const bytes = Buffer.from(sealed);
      const keys = all.get(bytes.subarray(0, 4).toString("hex"));
      if (!keys) throw new Error("This was not sealed under a key held here.");
      return unlock(keys, bytes.subarray(4), `file\n${place}`);
    },
  };
}

/**
 * Signing in with a code sent by email.
 *
 * A person types their email and gets a six-digit code. The code works once,
 * for ten minutes, and takes five wrong tries before it is spent. There is no
 * password to make or lose. Someone who signs in for the first time gets an
 * account by doing so.
 *
 * Neither the code nor the session's token is stored. Their hashes are.
 */
import { randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import { appendFileSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { sha256 } from "./vault.ts";
import type { User, WebStore } from "./store.ts";

export const SESSION_COOKIE = "claire_session";
export const SESSION_DAYS = 14;
const CODE_MINUTES = 10;
const MAX_TRIES = 5;
const CODES_PER_HOUR = 5;

export interface Mail {
  to: string;
  subject: string;
  text: string;
}

/** Sends mail. A real service puts an email provider here. */
export type Mailer = (mail: Mail) => void | Promise<void>;

/** Mail into a file, one message a line. For a machine with no mail service: the code is read from the file. */
export function fileMailer(path: string): Mailer {
  mkdirSync(dirname(path), { recursive: true });
  return (mail) => appendFileSync(path, `${JSON.stringify({ ...mail, at: new Date().toISOString() })}\n`);
}

export function cleanEmail(text: string): string | undefined {
  const email = text.trim().toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) && email.length <= 254 ? email : undefined;
}

const hashCode = (email: string, code: string): string => sha256(`${email}\n${code}`);

const same = (a: string, b: string): boolean => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

export type CodeSent = { ok: true; code: string } | { ok: false; why: "bad_email" | "too_many" };

export class Auth {
  constructor(
    private readonly store: WebStore,
    private readonly mail: Mailer,
    private readonly now: () => Date = () => new Date(),
  ) {}

  /** Make a code and mail it. The code is handed back for the caller that may show it (a test, a demo); it is never logged here. */
  async sendCode(rawEmail: string): Promise<CodeSent> {
    const email = cleanEmail(rawEmail);
    if (!email) return { ok: false, why: "bad_email" };
    const now = this.now();
    if (this.store.codesSince(email, new Date(now.getTime() - 60 * 60 * 1000)) >= CODES_PER_HOUR) return { ok: false, why: "too_many" };
    const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
    this.store.addCode(email, hashCode(email, code), new Date(now.getTime() + CODE_MINUTES * 60 * 1000), now);
    await this.mail({
      to: email,
      subject: `${code} is your Claire sign-in code`,
      text: `Your sign-in code is ${code}.\n\nIt works for ${CODE_MINUTES} minutes. If you did not ask for it, you can ignore this email.`,
    });
    return { ok: true, code };
  }

  /** Check a code. A right one signs the person in and gives the token for their cookie. */
  checkCode(rawEmail: string, rawCode: string): { ok: true; user: User; token: string; expiresAt: Date } | { ok: false; why: "wrong" | "expired" } {
    const email = cleanEmail(rawEmail);
    const code = rawCode.replace(/\D/g, "");
    const now = this.now();
    const open = email ? this.store.openCode(email, now) : undefined;
    if (!email || !open || open.tries >= MAX_TRIES) return { ok: false, why: "expired" };
    if (!same(open.codeHash, hashCode(email, code))) {
      this.store.countTry(open.id);
      return { ok: false, why: open.tries + 1 >= MAX_TRIES ? "expired" : "wrong" };
    }
    this.store.spendCodes(email);
    const user = this.store.userFor(email, now);
    const token = randomBytes(32).toString("base64url");
    const expiresAt = new Date(now.getTime() + SESSION_DAYS * 24 * 60 * 60 * 1000);
    this.store.addSession(sha256(token), user.id, expiresAt, now);
    return { ok: true, user, token, expiresAt };
  }

  /** Who a cookie's token belongs to. */
  who(token: string | undefined): User | undefined {
    return token ? this.store.sessionUser(sha256(token), this.now()) : undefined;
  }

  signOut(token: string | undefined): void {
    if (token) this.store.endSession(sha256(token));
  }
}

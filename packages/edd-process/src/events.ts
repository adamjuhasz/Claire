/**
 * The outside events the EDD process listens to, and how mail is read.
 *
 * Three kinds of event matter: a request for leave benefits (starts a
 * workflow), mail that reached the person (email, text or post), and a message
 * the person wrote. Each carries the person as its subject, so it reaches that
 * person's workflow and no other.
 */
import type { TaskFile } from "@claire/browser-task";
import type { IngestEvent, StoredEvent } from "@claire/workflow";
import type { AccountState, Facts } from "./tasks.ts";

export const LEAVE_REQUESTED = "leave.requested";
export const MAIL_RECEIVED = "mail.received";
export const USER_MESSAGE = "user.message";
/** An operator says a failed workflow should pick up where it failed. */
export const RETRY_REQUESTED = "operator.retry";

export interface MailPayload {
  channel: "email" | "sms" | "postal";
  from: string;
  to?: string;
  subject: string;
  body: string;
  /** The address behind the message's main button, if it has one. */
  link?: string;
}

export interface UserMessagePayload {
  text: string;
}

export interface LeaveRequestPayload {
  /** `maternity`: pregnancy disability, then bonding. `bonding`: Paid Family Leave bonding alone, as for a father. */
  kind: "maternity" | "bonding";
  site: { startUrl: string };
  facts: Facts;
  account?: AccountState;
  files?: TaskFile[];
  timeZone?: string;
}

/** A piece of mail as an event for the engine. The mail's own id makes it safe to send twice. */
export function mailEvent(subject: string, mail: { id: string; channel: MailPayload["channel"]; from: string; to?: string; subject: string; body: string; link?: { href: string } | string; sentAt: string }): IngestEvent {
  const link = typeof mail.link === "string" ? mail.link : mail.link?.href;
  const payload: MailPayload = { channel: mail.channel, from: mail.from, to: mail.to, subject: mail.subject, body: mail.body, link };
  return { id: `mail:${subject}:${mail.id}`, type: MAIL_RECEIVED, subject, payload, at: mail.sentAt };
}

export function userMessageEvent(subject: string, message: { id?: string; text: string; at?: string }): IngestEvent {
  return { id: message.id ? `user:${subject}:${message.id}` : undefined, type: USER_MESSAGE, subject, payload: { text: message.text } satisfies UserMessagePayload, at: message.at };
}

const CODE = /(?<!\d)(\d{6})(?!\d)/;
const LINK = /https?:\/\/[^\s"'<>)]+/;

/** A six-digit code in a message, as sites send for sign-in. */
export function codeIn(mail: MailPayload): string | undefined {
  return CODE.exec(mail.body)?.[1] ?? CODE.exec(mail.subject)?.[1];
}

/** The link a message wants followed: its button, or the first address in its text. */
export function linkIn(mail: MailPayload): string | undefined {
  return mail.link ?? LINK.exec(mail.body)?.[0];
}

/**
 * Mail that belongs to a browser session under way, not to the process: a
 * sign-in code, a link that confirms an email address or resets a password.
 * A workflow does not wake for these; the session that caused them asks for
 * them.
 */
export function isSecurityMail(mail: MailPayload): boolean {
  const subject = mail.subject.toLowerCase();
  if (/verification code|security code|one-time|passcode|confirm your email|reset your .*password|text message from myedd|phone call from myedd/.test(subject)) return true;
  return codeIn(mail) !== undefined && /\b(code|passcode)\b/i.test(mail.body) && mail.body.length < 600;
}

/** Mail that only confirms what a session just did. Nothing follows from it. */
export function isReceiptMail(mail: MailPayload): boolean {
  return /^we received your .* application$|profile is complete|profile confirmation/i.test(mail.subject.trim());
}

/** Is this from EDD? Then the Inbox on SDI Online is where the substance is. */
export function isFromEdd(mail: MailPayload): boolean {
  return /edd\.ca\.gov|employment development|state disability insurance|sdi online|myedd/i.test(`${mail.from} ${mail.subject}`);
}

/**
 * The newest sign-in code or link among ingested mail, for a session that was
 * told one was sent. Only mail that came at or after `after` counts, and not
 * mail named in `used`, so a code is not handed out twice.
 */
export function findVerification(
  events: StoredEvent[],
  want: { kind: "code" | "link"; after: string; used?: ReadonlySet<string> },
): { value: string; mail: MailPayload; at: string; eventId: string } | undefined {
  const since = new Date(want.after).getTime();
  const mail = events.filter((event) => event.type === MAIL_RECEIVED && new Date(event.at).getTime() >= since && !want.used?.has(event.id)).reverse();
  for (const event of mail) {
    const payload = event.payload as MailPayload;
    const value = want.kind === "code" ? codeIn(payload) : isSecurityMail(payload) || /confirm|reset|verify/i.test(payload.subject) ? linkIn(payload) : undefined;
    if (value) return { value, mail: payload, at: event.at, eventId: event.id };
  }
  return undefined;
}

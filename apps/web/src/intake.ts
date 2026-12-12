/**
 * Turns what is known about a case into the request that starts its process.
 *
 * The request is built from the facts in the knowledge store and nothing
 * else: every one of them rests on a record the person gave. What is private
 * or secret stays sealed, as the store holds it. The process hands it on
 * untouched, and it is opened only when a browser session is about to use it.
 */
import { randomBytes } from "node:crypto";
import type { TaskFile } from "@claire/browser-task";
import { EDD_TIME_ZONE, type AccountState, type LeaveRequestPayload } from "@claire/edd-process";
import { nest, type Knowledge } from "@claire/knowledge";
import { DOCS } from "./documents.ts";
import type { Case, Upload } from "./store.ts";
import type { DocKind } from "./survey/questions.ts";
import { plain } from "./survey/survey.ts";

/** A day as EDD's forms write it. */
const us = (day: string): string => `${day.slice(5, 7)}/${day.slice(8, 10)}/${day.slice(0, 4)}`;

const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** Every day in a value, however deep, written the way the forms want it. */
function daysAsUs(value: unknown): unknown {
  if (typeof value === "string") return DAY.test(value) ? us(value) : value;
  if (Array.isArray(value)) return value.map(daysAsUs);
  if (value !== null && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([name, item]) => [name, daysAsUs(item)]));
  return value;
}

/** A password for an account we make. Long, mixed, and with nothing a site's rules tend to refuse. */
export function newPassword(): string {
  const letters = randomBytes(12).toString("base64url").replace(/[-_]/g, "x");
  return `${letters.slice(0, 6)}#${letters.slice(6, 12)}7Qa`;
}

/** The name a file goes by when a browser session uploads it. */
export const uploadName = (upload: Upload): string => `${upload.doc.replace(/_/g, "-")}-${upload.id.slice(4, 10)}${extension(upload.mediaType)}`;

function extension(mediaType: string): string {
  return { "image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp", "image/gif": ".gif", "application/pdf": ".pdf", "image/heic": ".heic", "image/heif": ".heif" }[mediaType] ?? "";
}

/** The papers of a case that EDD wants along with a claim. */
export function filesFor(uploads: Upload[]): Array<{ upload: Upload; file: TaskFile }> {
  return uploads
    .filter((upload) => DOCS[upload.doc as DocKind]?.goesToEdd && upload.status !== "reading")
    .map((upload) => ({ upload, file: { name: uploadName(upload), description: `${DOCS[upload.doc as DocKind].title}, as the person gave it.` } }));
}

export function buildRequest(options: { case: Case; knowledge: Knowledge; uploads: Upload[]; startUrl: string }): LeaveRequestPayload {
  const { knowledge } = options;
  const subject = options.case.id;
  const known = knowledge.profile(subject).facts;
  const state = known["account.state"]?.value;
  const account: AccountState = state === "none" || state === "password_forgotten" || state === "login_only" ? state : "registered";
  if (!known["login.password"]?.value && account !== "registered") {
    // The person has no password to give: we make one, and say so in a record of our own. The store seals it, as it does one the person gave.
    knowledge.add({
      id: "service:new-password",
      subject,
      kind: "entry",
      from: "service",
      title: account === "none" ? "A password was made for the new myEDD account" : "A new password was made for the myEDD account",
      text: "The password is kept locked. The person can see it in their case.",
      data: { login: { password: newPassword() } },
    });
  }
  // Read with no clearance: what is sealed stays sealed on its way through the process.
  const profile = knowledge.profile(subject).facts;
  // A value the person took back stands as empty. It is not part of their file.
  const facts = nest(Object.fromEntries(Object.entries(profile).filter(([, fact]) => fact.value !== "").map(([key, fact]) => [key, { value: plain(fact.value) }]))) as Record<string, Record<string, unknown> | undefined>;
  const login = (facts.login ??= {});
  login.site = "myEDD";

  // The site asks for a list of jobs. The survey asks about one.
  const work = (facts.work ??= {});
  const employer = work.employer as Record<string, unknown> | undefined;
  if (employer) work.employers = [employer];
  delete work.employer;

  const wantsBonding = facts.plansAfterTheBirth?.wantsBonding;
  // What the survey kept for its own use is not part of the person's file.
  delete facts.account;
  delete facts.consent;
  delete facts.case;
  delete facts.contact;
  if (facts.me) delete facts.me.usedOtherLastNames;
  if (facts.child) {
    delete facts.child.joinedBy;
    delete facts.child.hasSocialSecurityNumber;
  }
  if (facts.plansAfterTheBirth) delete facts.plansAfterTheBirth.wantsBonding;

  const iso = (facts.leave?.firstDayOfBondingLeaveIso as string | undefined) ?? undefined;
  const written = daysAsUs(facts) as Record<string, Record<string, unknown>>;
  if (iso && written.leave) written.leave.firstDayOfBondingLeaveIso = iso;

  return {
    kind: options.case.kind,
    site: { startUrl: options.startUrl },
    facts: written,
    account,
    files: filesFor(options.uploads).map((each) => each.file),
    ...(options.case.kind === "maternity" ? { bonding: wantsBonding !== false } : {}),
    timeZone: EDD_TIME_ZONE,
  };
}

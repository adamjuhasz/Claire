/**
 * Papers a person hands over, and what is read off them.
 *
 * A paper is primary material. The file is sealed and kept, the paper
 * becomes a `document` record, and what a model reads off it becomes facts
 * that rest on that record, each with the words it was read from. A paper is
 * private, and secret when a secret was read off it: the record says so, and
 * the store seals its words. The person
 * is then shown what was read and says whether it is right. Their answer is
 * a record too, and where it differs from the reading it is the newer fact.
 *
 * So a fact that came from a paper can be traced to the paper, and a fact
 * the person corrected can be traced to the correction.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import type { Knowledge, Sealer } from "@claire/knowledge";
import { newId, sha256, type Case, type Upload, type WebStore } from "./store.ts";
import { nestKeys } from "./survey/survey.ts";
import type { DocKind } from "./survey/questions.ts";

export interface DocField {
  /** The fact it is for. */
  key: string;
  /** What the person sees it called. */
  label: string;
  kind: "text" | "date" | "secret";
  /** What the model is told to look for. */
  look: string;
}

export interface DocSpec {
  kind: DocKind;
  /** What the paper is called, in a sentence: "your ID". */
  name: string;
  /** For the record's title. */
  title: string;
  fields: DocField[];
  /** EDD wants the paper itself, so it goes along with the claim. */
  goesToEdd?: boolean;
}

export const DOCS: Record<DocKind, DocSpec> = {
  id: {
    kind: "id",
    name: "your ID",
    title: "Driver's license or state ID",
    fields: [
      { key: "me.legalName", label: "Your full name", kind: "text", look: "The person's full name in normal order: first, middle, last. Normal capitals, not all capitals." },
      { key: "me.dateOfBirth", label: "Your birthday", kind: "date", look: "Date of birth (DOB)." },
      { key: "me.californiaDriverLicense", label: "License or ID number", kind: "secret", look: "The driver's license or ID card number (DL or ID), without spaces." },
      { key: "me.mailingAddress", label: "Your address", kind: "text", look: "The full address on one line: street, apartment, city, state, ZIP." },
    ],
  },
  paystub: {
    kind: "paystub",
    name: "your pay stub",
    title: "Pay stub",
    fields: [
      { key: "work.employer.name", label: "Where you work", kind: "text", look: "The employer's name: the company that issued the pay stub, not the employee." },
      { key: "work.employer.address", label: "Its address", kind: "text", look: "The employer's full address on one line." },
    ],
  },
  doctor_note: {
    kind: "doctor_note",
    name: "your doctor's note",
    title: "Doctor's note",
    fields: [
      { key: "doctor.name", label: "Your doctor", kind: "text", look: "The name of the doctor, nurse practitioner or midwife who signed, with their title." },
      { key: "doctor.phone", label: "Office phone number", kind: "text", look: "The phone number of the medical office, digits only." },
      { key: "doctor.practice", label: "Name and address of the office", kind: "text", look: "The name of the practice and its address, on one line." },
      { key: "leave.babyDueDate", label: "Your due date", kind: "date", look: "The estimated due date of the baby (EDD or EDC)." },
      { key: "leave.firstDayUnableToWork", label: "First day off work", kind: "date", look: "The first day the patient is to be off work, if the note gives one." },
    ],
  },
  bank: {
    kind: "bank",
    name: "your check or bank paper",
    title: "Check or bank letter",
    fields: [
      { key: "payment.routingNumber", label: "Routing number", kind: "secret", look: "The 9-digit bank routing number. On a check it is the first group of digits at the bottom left." },
      { key: "payment.accountNumber", label: "Account number", kind: "secret", look: "The bank account number. On a check it is the group of digits after the routing number, not the check number." },
      { key: "payment.accountType", label: "Checking or savings", kind: "text", look: 'The word "Checking" or "Savings". A paper check means Checking.' },
    ],
  },
  child_proof: {
    kind: "child_proof",
    name: "the paper for your child",
    title: "Proof of relationship to the child",
    goesToEdd: true,
    fields: [
      { key: "child.name", label: "Your child's full name", kind: "text", look: "The child's full name in normal order, with normal capitals." },
      { key: "child.dateOfBirth", label: "Your child's birthday", kind: "date", look: "The child's date of birth." },
      { key: "child.gender", label: "Boy or girl", kind: "text", look: 'The child\'s sex as "Male" or "Female", if the paper says.' },
    ],
  },
};

/** What was read for one field: the value, and the words on the paper it came from. */
export interface ReadField {
  value: string;
  quote: string;
}

export type Reading = Record<string, ReadField>;

/** Reads a paper. A model in the real service; a stand-in in a test. */
export type Reader = (spec: DocSpec, file: { bytes: Buffer; mediaType: string }) => Promise<Reading>;

/** The kinds of file a model can be shown. Anything else is kept and not read. */
export const READABLE = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);
export const ACCEPTED = new Set([...READABLE, "application/pdf", "image/heic", "image/heif"]);
export const MAX_BYTES = 12 * 1024 * 1024;

const isDay = (value: string): boolean => /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`));

export class Documents {
  constructor(
    private readonly store: WebStore,
    private readonly knowledge: Knowledge,
    /** Seals the files themselves. What is read off them is sealed by the knowledge store. */
    private readonly sealer: Sealer,
    private readonly reader: Reader | undefined,
    /** The folder the sealed files go in. */
    private readonly dir: string,
    private readonly now: () => Date = () => new Date(),
  ) {}

  /** The papers of a case that are in and confirmed, by kind. */
  confirmed(caseId: string): Set<string> {
    return new Set(this.store.uploads(caseId).filter((upload) => upload.status === "confirmed").map((upload) => upload.doc));
  }

  /** Take a file in: seal it, keep it, and start reading it. The reading goes on after this returns. */
  take(of: Case, doc: DocKind, file: { name: string; mediaType: string; bytes: Buffer }): { ok: true; upload: Upload; reading: Promise<void> } | { ok: false; problem: string } {
    if (!DOCS[doc]) return { ok: false, problem: "We do not know that kind of paper." };
    if (!ACCEPTED.has(file.mediaType)) return { ok: false, problem: "Please use a photo (JPG or PNG) or a PDF." };
    if (file.bytes.length === 0) return { ok: false, problem: "That file is empty. Please try again." };
    if (file.bytes.length > MAX_BYTES) return { ok: false, problem: "That file is too big. Please use one under 12 MB." };
    const id = newId("upl");
    const path = join(this.dir, of.id, `${id}.sealed`);
    mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
    writeFileSync(path, this.sealer.sealBytes(file.bytes, `file:${of.id}:${id}`), { mode: 0o600 });
    const upload: Upload = {
      id,
      caseId: of.id,
      doc,
      name: file.name.replace(/[^\w.\- ]+/g, "_").slice(0, 120) || "photo",
      mediaType: file.mediaType,
      bytes: file.bytes.length,
      sha256: sha256(file.bytes),
      path,
      status: "reading",
      createdAt: this.now().toISOString(),
    };
    this.store.addUpload(upload);
    return { ok: true, upload, reading: this.read(of, upload, file.bytes) };
  }

  /** The file as it was handed over. */
  bytes(upload: Upload): Buffer {
    return this.sealer.openBytes(readFileSync(upload.path), `file:${upload.caseId}:${upload.id}`);
  }

  private async read(of: Case, upload: Upload, bytes: Buffer): Promise<void> {
    const spec = DOCS[upload.doc as DocKind];
    let reading: Reading = {};
    if (this.reader && READABLE.has(upload.mediaType)) {
      try {
        reading = clean(spec, await this.reader(spec, { bytes, mediaType: upload.mediaType }));
      } catch {
        // A paper that could not be read is still a paper on file. The person types the answers.
        reading = {};
      }
    }
    // The paper as a record. Its text is what was read off it, a line for each thing found, in the paper's own words. A paper is private; one a secret was read off is secret. The store seals the text to match.
    const lines: string[] = [];
    const facts: Array<{ key: string; value: string; quote: string; secret: boolean }> = [];
    for (const field of spec.fields) {
      const found = reading[field.key];
      if (!found) continue;
      lines.push(`${field.label}: ${found.quote}`);
      facts.push({ key: field.key, value: found.value, quote: found.quote, secret: field.kind === "secret" || this.knowledge.level(field.key) === "secret" });
    }
    const record = this.knowledge.add({
      id: `doc:${upload.id}`,
      subject: of.id,
      kind: "document",
      from: "person",
      level: facts.some((fact) => fact.secret) ? "secret" : "private",
      // The file's own name is left out: the person chose it, it can hold anything, and a title is never sealed.
      title: spec.title,
      ...(lines.length ? { text: lines.join("\n") } : {}),
      file: { path: upload.path, mediaType: upload.mediaType, sha256: upload.sha256 },
    });
    for (const fact of facts) {
      try {
        this.knowledge.note({ subject: of.id, key: fact.key, value: fact.value, sources: [{ record: record.id, quote: fact.quote }], by: "model:read-document", ...(fact.secret ? { level: "secret" as const } : {}) }, { needsQuote: true });
      } catch {
        // The store would not take it: the value is not carried by the words read. It is left out, and the person is asked.
        delete reading[fact.key];
      }
    }
    const found = Object.keys(reading).length > 0;
    this.store.setUpload(upload.id, { status: found ? "read" : "unread", recordId: record.id, reading: this.sealer.sealBytes(Buffer.from(JSON.stringify(reading)), `reading:${upload.id}`) });
  }

  /** What was read off a paper, for its owner to check. */
  reading(upload: Upload): Reading {
    if (!upload.reading) return {};
    return JSON.parse(this.sealer.openBytes(upload.reading, `reading:${upload.id}`).toString("utf8")) as Reading;
  }

  /**
   * The person looked at what was read and sent back what is right. Their
   * answer is kept as a record. Returns what is wrong with it when it cannot
   * be kept.
   *
   * A box she emptied is a reading she did not accept. The reading is a fact
   * already, noted when the paper was read, so her record states the value
   * as empty. That is the newer word, the survey asks her the question, and
   * what was read does not go to EDD.
   */
  confirm(of: Case, upload: Upload, given: Record<string, string>): { ok: true } | { ok: false; problem: string } {
    const spec = DOCS[upload.doc as DocKind];
    const stated: Record<string, unknown> = {};
    const words: string[] = [];
    const read = this.reading(upload);
    for (const field of spec.fields) {
      const value = (given[field.key] ?? "").trim().slice(0, 600);
      if (!value) {
        if (read[field.key]) {
          stated[field.key] = "";
          words.push(`${field.label}: (what was read is not right; taken out)`);
        }
        continue;
      }
      if (field.kind === "date" && !isDay(value)) return { ok: false, problem: `Please pick a day for "${field.label}".` };
      const secret = field.kind === "secret" || this.knowledge.level(field.key) === "secret";
      stated[field.key] = value;
      words.push(`${field.label}: ${secret ? "(given; kept locked)" : value}`);
    }
    this.knowledge.add({
      id: `confirm:${upload.id}`,
      subject: of.id,
      kind: "entry",
      from: "person",
      title: `Checked what was read from ${spec.name}`,
      text: words.join("\n") || "Nothing was right.",
      data: nestKeys(stated),
    });
    this.store.setUpload(upload.id, { status: "confirmed" });
    return { ok: true };
  }
}

/** Hold a reading to the fields that were asked for, and to values of the right shape. */
export function clean(spec: DocSpec, raw: unknown): Reading {
  const out: Reading = {};
  if (!raw || typeof raw !== "object") return out;
  for (const field of spec.fields) {
    const found = (raw as Record<string, unknown>)[field.key];
    if (!found || typeof found !== "object") continue;
    const value = typeof (found as ReadField).value === "string" ? (found as ReadField).value.trim() : "";
    const quote = typeof (found as ReadField).quote === "string" ? (found as ReadField).quote.trim() : "";
    if (!value || !quote || value.length > 300 || quote.length > 300) continue;
    if (field.kind === "date" && !isDay(value)) continue;
    out[field.key] = { value, quote };
  }
  return out;
}

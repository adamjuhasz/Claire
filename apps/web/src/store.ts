/**
 * What the site itself keeps: who can sign in, their cases, the files they
 * handed over, the secrets, the messages sent to them, and the videos of the
 * browser sessions.
 *
 * It does not keep what is known about a person. That lives in the knowledge
 * store, as records and the facts derived from them. A case here is little
 * more than a name, an owner and a state.
 */
import { DatabaseSync, type SQLInputValue } from "node:sqlite";
import { randomBytes } from "node:crypto";
import type { SecretRows } from "./vault.ts";

export type CaseKind = "maternity" | "bonding";
/** `draft`: still answering. `active`: handed to the process. `closed`: the process has ended. */
export type CaseStatus = "draft" | "active" | "closed";

export interface User {
  id: string;
  email: string;
  createdAt: string;
}

export interface Case {
  id: string;
  userId: string;
  kind: CaseKind;
  status: CaseStatus;
  createdAt: string;
  startedAt?: string;
}

export type UploadStatus = "reading" | "read" | "confirmed" | "unread";

export interface Upload {
  id: string;
  caseId: string;
  /** Which paper it is: `id`, `paystub`, `doctor_note`, `bank`, `child_proof`. */
  doc: string;
  name: string;
  mediaType: string;
  bytes: number;
  sha256: string;
  /** Where the sealed file is. */
  path: string;
  status: UploadStatus;
  /** The record the document was kept as, once it was read or given up on. */
  recordId?: string;
  /** What was read off it, sealed. */
  reading?: Uint8Array;
  createdAt: string;
}

export interface Message {
  id: number;
  caseId: string;
  kind: string;
  text: string;
  at: string;
  seenAt?: string;
}

export interface Video {
  id: string;
  caseId: string;
  runId: string;
  label: string;
  kind: string;
  attempt: number;
  startedAt: string;
  endedAt: string;
  /** The task's reported status, or how the session ended when it reported none. */
  outcome: string;
  /** Where the sealed MP4 is. Missing when no video could be made. */
  path?: string;
  seconds?: number;
  bytes?: number;
  steps: number;
}

type Row = Record<string, unknown>;
const text = (value: unknown): string | undefined => (typeof value === "string" ? value : undefined);

export const newId = (prefix: string, bytes = 9): string => `${prefix}_${randomBytes(bytes).toString("base64url")}`;

export class WebStore implements SecretRows {
  private readonly db: DatabaseSync;

  constructor(path: string) {
    this.db = new DatabaseSync(path);
    this.db.exec(`
      PRAGMA journal_mode = WAL;
      PRAGMA foreign_keys = ON;
      CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE, created_at TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS login_codes (id INTEGER PRIMARY KEY, email TEXT NOT NULL, code_hash TEXT NOT NULL, expires_at TEXT NOT NULL, tries INTEGER NOT NULL DEFAULT 0, used INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL);
      CREATE INDEX IF NOT EXISTS login_codes_email ON login_codes (email, created_at);
      CREATE TABLE IF NOT EXISTS sessions (token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users (id), created_at TEXT NOT NULL, expires_at TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS cases (id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users (id), kind TEXT NOT NULL, status TEXT NOT NULL, created_at TEXT NOT NULL, started_at TEXT);
      CREATE INDEX IF NOT EXISTS cases_user ON cases (user_id, created_at);
      CREATE TABLE IF NOT EXISTS uploads (id TEXT PRIMARY KEY, case_id TEXT NOT NULL REFERENCES cases (id), doc TEXT NOT NULL, name TEXT NOT NULL, media_type TEXT NOT NULL, bytes INTEGER NOT NULL, sha256 TEXT NOT NULL, path TEXT NOT NULL, status TEXT NOT NULL, record_id TEXT, reading BLOB, created_at TEXT NOT NULL);
      CREATE INDEX IF NOT EXISTS uploads_case ON uploads (case_id, created_at);
      CREATE TABLE IF NOT EXISTS secrets (id TEXT PRIMARY KEY, owner TEXT NOT NULL, sealed BLOB NOT NULL, created_at TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS forms (case_id TEXT NOT NULL REFERENCES cases (id), question TEXT NOT NULL, sealed BLOB NOT NULL, PRIMARY KEY (case_id, question));
      CREATE TABLE IF NOT EXISTS messages (id INTEGER PRIMARY KEY, case_id TEXT NOT NULL REFERENCES cases (id), kind TEXT NOT NULL, text TEXT NOT NULL, at TEXT NOT NULL, seen_at TEXT);
      CREATE INDEX IF NOT EXISTS messages_case ON messages (case_id, id);
      CREATE TABLE IF NOT EXISTS videos (id TEXT PRIMARY KEY, case_id TEXT NOT NULL REFERENCES cases (id), run_id TEXT NOT NULL, label TEXT NOT NULL, kind TEXT NOT NULL, attempt INTEGER NOT NULL, started_at TEXT NOT NULL, ended_at TEXT NOT NULL, outcome TEXT NOT NULL, path TEXT, seconds REAL, bytes INTEGER, steps INTEGER NOT NULL DEFAULT 0);
      CREATE INDEX IF NOT EXISTS videos_case ON videos (case_id, started_at);
    `);
  }

  close(): void {
    this.db.close();
  }

  private all(sql: string, ...args: SQLInputValue[]): Row[] {
    return this.db.prepare(sql).all(...args) as Row[];
  }

  private one(sql: string, ...args: SQLInputValue[]): Row | undefined {
    return this.db.prepare(sql).get(...args) as Row | undefined;
  }

  private run(sql: string, ...args: SQLInputValue[]): void {
    this.db.prepare(sql).run(...args);
  }

  /* People */

  private toUser(row: Row): User {
    return { id: String(row.id), email: String(row.email), createdAt: String(row.created_at) };
  }

  /** The person with this email. Someone who signs in for the first time is added. */
  userFor(email: string, now: Date): User {
    const found = this.one("SELECT * FROM users WHERE email = ?", email);
    if (found) return this.toUser(found);
    const user: User = { id: newId("usr"), email, createdAt: now.toISOString() };
    this.run("INSERT INTO users (id, email, created_at) VALUES (?, ?, ?)", user.id, user.email, user.createdAt);
    return user;
  }

  user(id: string): User | undefined {
    const row = this.one("SELECT * FROM users WHERE id = ?", id);
    return row ? this.toUser(row) : undefined;
  }

  /* Sign-in codes */

  addCode(email: string, codeHash: string, expiresAt: Date, now: Date): void {
    this.run("INSERT INTO login_codes (email, code_hash, expires_at, created_at) VALUES (?, ?, ?, ?)", email, codeHash, expiresAt.toISOString(), now.toISOString());
  }

  codesSince(email: string, since: Date): number {
    return Number(this.one("SELECT COUNT(*) AS n FROM login_codes WHERE email = ? AND created_at >= ?", email, since.toISOString())?.n ?? 0);
  }

  /** The newest code for an email that can still be tried. */
  openCode(email: string, now: Date): { id: number; codeHash: string; tries: number } | undefined {
    const row = this.one("SELECT * FROM login_codes WHERE email = ? AND used = 0 AND expires_at > ? ORDER BY id DESC LIMIT 1", email, now.toISOString());
    return row ? { id: Number(row.id), codeHash: String(row.code_hash), tries: Number(row.tries) } : undefined;
  }

  countTry(id: number): void {
    this.run("UPDATE login_codes SET tries = tries + 1 WHERE id = ?", id);
  }

  /** A code works once. Every open code for the email is spent with it. */
  spendCodes(email: string): void {
    this.run("UPDATE login_codes SET used = 1 WHERE email = ?", email);
  }

  /* Sessions */

  addSession(tokenHash: string, userId: string, expiresAt: Date, now: Date): void {
    this.run("INSERT INTO sessions (token_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)", tokenHash, userId, now.toISOString(), expiresAt.toISOString());
  }

  sessionUser(tokenHash: string, now: Date): User | undefined {
    const row = this.one("SELECT users.* FROM sessions JOIN users ON users.id = sessions.user_id WHERE token_hash = ? AND expires_at > ?", tokenHash, now.toISOString());
    return row ? this.toUser(row) : undefined;
  }

  endSession(tokenHash: string): void {
    this.run("DELETE FROM sessions WHERE token_hash = ?", tokenHash);
  }

  /* Cases */

  private toCase(row: Row): Case {
    return { id: String(row.id), userId: String(row.user_id), kind: row.kind as CaseKind, status: row.status as CaseStatus, createdAt: String(row.created_at), startedAt: text(row.started_at) };
  }

  addCase(userId: string, kind: CaseKind, now: Date): Case {
    // The id is also the name the case goes by in the workflow engine and the knowledge store, so it is made of plain characters.
    const made: Case = { id: `case-${randomBytes(8).toString("hex")}`, userId, kind, status: "draft", createdAt: now.toISOString() };
    this.run("INSERT INTO cases (id, user_id, kind, status, created_at) VALUES (?, ?, ?, ?, ?)", made.id, made.userId, made.kind, made.status, made.createdAt);
    return made;
  }

  case(id: string): Case | undefined {
    const row = this.one("SELECT * FROM cases WHERE id = ?", id);
    return row ? this.toCase(row) : undefined;
  }

  cases(userId: string): Case[] {
    return this.all("SELECT * FROM cases WHERE user_id = ? ORDER BY created_at DESC", userId).map((row) => this.toCase(row));
  }

  /** Every case the process may still act on. */
  activeCases(): Case[] {
    return this.all("SELECT * FROM cases WHERE status = 'active'").map((row) => this.toCase(row));
  }

  setCase(id: string, change: { status: CaseStatus; startedAt?: string }): void {
    this.run("UPDATE cases SET status = ?, started_at = COALESCE(?, started_at) WHERE id = ?", change.status, change.startedAt ?? null, id);
  }

  /* Files */

  private toUpload(row: Row): Upload {
    return {
      id: String(row.id),
      caseId: String(row.case_id),
      doc: String(row.doc),
      name: String(row.name),
      mediaType: String(row.media_type),
      bytes: Number(row.bytes),
      sha256: String(row.sha256),
      path: String(row.path),
      status: row.status as UploadStatus,
      recordId: text(row.record_id),
      reading: row.reading instanceof Uint8Array ? row.reading : undefined,
      createdAt: String(row.created_at),
    };
  }

  addUpload(upload: Upload): void {
    this.run(
      "INSERT INTO uploads (id, case_id, doc, name, media_type, bytes, sha256, path, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
      upload.id,
      upload.caseId,
      upload.doc,
      upload.name,
      upload.mediaType,
      upload.bytes,
      upload.sha256,
      upload.path,
      upload.status,
      upload.createdAt,
    );
  }

  upload(id: string): Upload | undefined {
    const row = this.one("SELECT * FROM uploads WHERE id = ?", id);
    return row ? this.toUpload(row) : undefined;
  }

  uploads(caseId: string): Upload[] {
    return this.all("SELECT * FROM uploads WHERE case_id = ? ORDER BY created_at", caseId).map((row) => this.toUpload(row));
  }

  setUpload(id: string, change: { status: UploadStatus; recordId?: string; reading?: Uint8Array }): void {
    this.run("UPDATE uploads SET status = ?, record_id = COALESCE(?, record_id), reading = COALESCE(?, reading) WHERE id = ?", change.status, change.recordId ?? null, change.reading ?? null, id);
  }

  /* Secrets: the rows the vault seals into */

  put(id: string, owner: string, sealed: Uint8Array): void {
    this.run("INSERT INTO secrets (id, owner, sealed, created_at) VALUES (?, ?, ?, ?)", id, owner, sealed, new Date().toISOString());
  }

  get(id: string): { owner: string; sealed: Uint8Array } | undefined {
    const row = this.one("SELECT owner, sealed FROM secrets WHERE id = ?", id);
    return row ? { owner: String(row.owner), sealed: row.sealed as Uint8Array } : undefined;
  }

  /* The last state of each form, sealed */

  setForm(caseId: string, question: string, sealed: Uint8Array): void {
    this.run("INSERT INTO forms (case_id, question, sealed) VALUES (?, ?, ?) ON CONFLICT (case_id, question) DO UPDATE SET sealed = excluded.sealed", caseId, question, sealed);
  }

  form(caseId: string, question: string): Uint8Array | undefined {
    const row = this.one("SELECT sealed FROM forms WHERE case_id = ? AND question = ?", caseId, question);
    return row?.sealed instanceof Uint8Array ? row.sealed : undefined;
  }

  /* Messages to the person */

  private toMessage(row: Row): Message {
    return { id: Number(row.id), caseId: String(row.case_id), kind: String(row.kind), text: String(row.text), at: String(row.at), seenAt: text(row.seen_at) };
  }

  addMessage(caseId: string, kind: string, body: string, at: string): void {
    this.run("INSERT INTO messages (case_id, kind, text, at) VALUES (?, ?, ?, ?)", caseId, kind, body, at);
  }

  messages(caseId: string): Message[] {
    return this.all("SELECT * FROM messages WHERE case_id = ? ORDER BY id", caseId).map((row) => this.toMessage(row));
  }

  markSeen(caseId: string, now: Date): void {
    this.run("UPDATE messages SET seen_at = ? WHERE case_id = ? AND seen_at IS NULL", now.toISOString(), caseId);
  }

  /* Videos of browser sessions */

  private toVideo(row: Row): Video {
    return {
      id: String(row.id),
      caseId: String(row.case_id),
      runId: String(row.run_id),
      label: String(row.label),
      kind: String(row.kind),
      attempt: Number(row.attempt),
      startedAt: String(row.started_at),
      endedAt: String(row.ended_at),
      outcome: String(row.outcome),
      path: text(row.path),
      seconds: typeof row.seconds === "number" ? row.seconds : undefined,
      bytes: typeof row.bytes === "number" ? row.bytes : undefined,
      steps: Number(row.steps),
    };
  }

  addVideo(video: Video): void {
    this.run(
      "INSERT OR REPLACE INTO videos (id, case_id, run_id, label, kind, attempt, started_at, ended_at, outcome, path, seconds, bytes, steps) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
      video.id,
      video.caseId,
      video.runId,
      video.label,
      video.kind,
      video.attempt,
      video.startedAt,
      video.endedAt,
      video.outcome,
      video.path ?? null,
      video.seconds ?? null,
      video.bytes ?? null,
      video.steps,
    );
  }

  video(id: string): Video | undefined {
    const row = this.one("SELECT * FROM videos WHERE id = ?", id);
    return row ? this.toVideo(row) : undefined;
  }

  videos(caseId: string): Video[] {
    return this.all("SELECT * FROM videos WHERE case_id = ? ORDER BY started_at", caseId).map((row) => this.toVideo(row));
  }
}

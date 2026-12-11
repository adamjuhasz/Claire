/**
 * The store for both layers, in one SQLite file (`node:sqlite`).
 *
 * Records go in through `add` and are never changed. Facts come from two
 * places: derivers, which are code and run on every record as it is added,
 * and `note`, for a fact someone read out of a record (a model, an operator).
 *
 * No fact is kept without the records it comes from. Every fact, whoever
 * derived it, passes one gate (`keep`): it must name at least one record,
 * each a record of the same person, and a quote must be words that record
 * holds. The database holds the same line with triggers, for a write that
 * does not come through this class: a fact row needs one source or more that
 * is a record there, and neither a fact row nor a record row can be changed
 * afterwards. `audit` checks a store that is already written.
 */
import { createHash } from "node:crypto";
import type { DatabaseSync, SQLInputValue } from "node:sqlite";
import { NotInRecord, ON_FILE, type Deriver, type Fact, type FactSource, type FactSources, type FactView, type KnowledgeSeed, type NewFact, type NewRecord, type Profile, type ProfileView, type RecordKind, type SourceRecord, type Unfounded } from "./types.ts";

const SCHEMA = `
CREATE TABLE IF NOT EXISTS records (
  seq INTEGER PRIMARY KEY AUTOINCREMENT, id TEXT NOT NULL, subject TEXT NOT NULL, kind TEXT NOT NULL, source TEXT NOT NULL,
  at TEXT NOT NULL, title TEXT NOT NULL, text TEXT, data TEXT, file TEXT, received_at TEXT NOT NULL,
  UNIQUE (subject, id)
);
CREATE INDEX IF NOT EXISTS records_subject ON records (subject, at);
CREATE TABLE IF NOT EXISTS facts (
  seq INTEGER PRIMARY KEY AUTOINCREMENT, subject TEXT NOT NULL, key TEXT NOT NULL, value TEXT NOT NULL, sources TEXT NOT NULL,
  by TEXT NOT NULL, standing TEXT NOT NULL, at TEXT NOT NULL, noted_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS facts_subject ON facts (subject, key, at);
CREATE TRIGGER IF NOT EXISTS facts_rest_on_records BEFORE INSERT ON facts
BEGIN
  SELECT RAISE(ABORT, 'a fact must name at least one record it comes from')
    WHERE NOT json_valid(NEW.sources) OR json_type(NEW.sources) IS NOT 'array' OR json_array_length(NEW.sources) < 1;
  SELECT RAISE(ABORT, 'a fact must come from records of the same person')
    WHERE EXISTS (SELECT 1 FROM json_each(NEW.sources) AS source WHERE NOT EXISTS (SELECT 1 FROM records WHERE records.subject = NEW.subject AND records.id = json_extract(source.value, '$.record')));
END;
CREATE TRIGGER IF NOT EXISTS facts_are_not_changed BEFORE UPDATE ON facts
BEGIN
  SELECT RAISE(ABORT, 'a fact is not changed: note a new one');
END;
CREATE TRIGGER IF NOT EXISTS records_are_not_changed BEFORE UPDATE ON records
BEGIN
  SELECT RAISE(ABORT, 'a record is never changed: a correction is a new record');
END;
CREATE TRIGGER IF NOT EXISTS records_are_not_removed BEFORE DELETE ON records
BEGIN
  SELECT RAISE(ABORT, 'a record is never removed: facts rest on it');
END;
`;

type Row = Record<string, unknown>;
const json = (value: unknown): string => JSON.stringify(value === undefined ? null : value);
const parse = (text: unknown): unknown => (typeof text === "string" ? JSON.parse(text) : undefined);

/** Text made plain for comparing: lower case, any run of blanks as one. */
const flat = (text: string): string => text.toLowerCase().replace(/\s+/g, " ").trim();

/** Everything a record says, as one text: where a quote is looked for. */
export function wordsOf(record: SourceRecord): string {
  return [record.title, record.text ?? "", record.data === undefined ? "" : JSON.stringify(record.data)].join("\n");
}

/** The leaves of a piece of data, by dotted name. A list is kept whole, as one value. */
export function flatten(data: unknown, prefix = ""): Array<[key: string, value: unknown]> {
  if (data === null || data === undefined) return [];
  if (typeof data !== "object" || Array.isArray(data)) return prefix ? [[prefix, data]] : [];
  return Object.entries(data).flatMap(([name, value]) => flatten(value, prefix ? `${prefix}.${name}` : name));
}

/** Facts by dotted name, as the nested object they describe. */
export function nest(facts: Record<string, { value: unknown }>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, fact] of Object.entries(facts)) {
    const parts = key.split(".");
    let at = out;
    for (const part of parts.slice(0, -1)) {
      const next = at[part];
      at = at[part] = next !== null && typeof next === "object" && !Array.isArray(next) ? (next as Record<string, unknown>) : {};
    }
    at[parts.at(-1)!] = fact.value;
  }
  return out;
}

/** A deriver for form entries: every field of the entry is a fact the entry states. */
export function entryDeriver(options: { name: string; when: (record: SourceRecord) => boolean; prefix?: string }): Deriver {
  return { name: options.name, derive: (record) => (options.when(record) ? flatten(record.data, options.prefix).map(([key, value]) => ({ key, value, standing: "stated" as const })) : []) };
}

export interface KnowledgeOptions {
  /** Path of the SQLite file, or `:memory:`. */
  store: string;
  derivers?: Deriver[];
  /** Keys whose values a view must not show: a password, an identity number. */
  secret?: (key: string) => boolean;
  now?: () => Date;
}

export class Knowledge {
  private readonly db: DatabaseSync;
  private readonly derivers: Deriver[];
  private readonly secret: (key: string) => boolean;
  private readonly now: () => Date;

  constructor(options: KnowledgeOptions) {
    const sqlite = process.getBuiltinModule("node:sqlite") as typeof import("node:sqlite");
    this.db = new sqlite.DatabaseSync(options.store);
    this.db.exec("PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000;");
    this.db.exec(SCHEMA);
    this.derivers = options.derivers ?? [];
    this.secret = options.secret ?? (() => false);
    this.now = options.now ?? (() => new Date());
  }

  close(): void {
    this.db.close();
  }

  private all(sql: string, ...args: SQLInputValue[]): Row[] {
    return this.db.prepare(sql).all(...args) as Row[];
  }

  private run(sql: string, ...args: SQLInputValue[]): void {
    this.db.prepare(sql).run(...args);
  }

  private depth = 0;

  /** Do all of it or none of it. May be used inside itself. */
  private whole<T>(work: () => T): T {
    const name = `whole_${this.depth++}`;
    this.db.exec(`SAVEPOINT ${name}`);
    try {
      const done = work();
      this.db.exec(`RELEASE ${name}`);
      return done;
    } catch (error) {
      this.db.exec(`ROLLBACK TO ${name}; RELEASE ${name}`);
      throw error;
    } finally {
      this.depth--;
    }
  }

  /* ---------------- layer 1: records ---------------- */

  private toRecord(row: Row): SourceRecord {
    return {
      id: String(row.id),
      subject: String(row.subject),
      kind: row.kind as RecordKind,
      from: String(row.source),
      at: String(row.at),
      title: String(row.title),
      ...(row.text === null ? {} : { text: String(row.text) }),
      ...(row.data === null ? {} : { data: parse(row.data) }),
      ...(row.file === null ? {} : { file: parse(row.file) as SourceRecord["file"] }),
      receivedAt: String(row.received_at),
    };
  }

  /**
   * Keep a piece of primary material. Added again under the same id, it is
   * kept once and the first copy stands. The record and the facts code derives
   * from it go in together: if a deriver gives a fact the record does not
   * carry, neither is kept.
   */
  add(input: NewRecord): SourceRecord {
    const receivedAt = this.now().toISOString();
    const at = input.at ?? receivedAt;
    const id = input.id ?? `rec_${createHash("sha256").update(json([input.subject, input.kind, input.from, at, input.title, input.text, input.data, input.file?.sha256 ?? input.file?.path])).digest("hex").slice(0, 16)}`;
    const known = this.record(input.subject, id);
    if (known) return known;
    return this.whole(() => this.insert(input, id, at, receivedAt));
  }

  private insert(input: NewRecord, id: string, at: string, receivedAt: string): SourceRecord {
    this.run(
      "INSERT INTO records (id, subject, kind, source, at, title, text, data, file, received_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
      id,
      input.subject,
      input.kind,
      input.from,
      at,
      input.title,
      input.text ?? null,
      input.data === undefined ? null : json(input.data),
      input.file === undefined ? null : json(input.file),
      receivedAt,
    );
    const record = this.record(input.subject, id)!;
    this.derive(record);
    return record;
  }

  record(subject: string, id: string): SourceRecord | undefined {
    const row = this.all("SELECT * FROM records WHERE subject = ? AND id = ?", subject, id)[0];
    return row ? this.toRecord(row) : undefined;
  }

  /** A person's records, oldest first. */
  records(subject: string, filter: { kind?: RecordKind; from?: string } = {}): SourceRecord[] {
    return this.all("SELECT * FROM records WHERE subject = ? ORDER BY at, seq", subject)
      .map((row) => this.toRecord(row))
      .filter((record) => (!filter.kind || record.kind === filter.kind) && (!filter.from || record.from === filter.from));
  }

  /* ---------------- layer 2: the profile ---------------- */

  private derive(record: SourceRecord): void {
    for (const deriver of this.derivers) {
      for (const found of deriver.derive(record)) {
        // What code derives from a record rests on that record.
        this.keep({ subject: record.subject, key: found.key, value: found.value, sources: [{ record: record.id, ...(found.quote ? { quote: found.quote } : {}) }], by: `code:${deriver.name}`, standing: found.standing ?? "stated" });
      }
    }
  }

  /**
   * What is wrong with a fact's sources, or nothing. A fact must name at
   * least one record, each a record of the same person, and a quote must be
   * words that record holds. Also gives the time of the newest record named.
   */
  private founded(fact: Pick<NewFact, "subject" | "key"> & { sources: readonly FactSource[] }, needsQuote = false): { why?: string; newest: string } {
    let newest = "";
    if (!Array.isArray(fact.sources) || fact.sources.length === 0) return { why: `The fact ${fact.key} names no record it rests on.`, newest };
    for (const source of fact.sources) {
      const record = typeof source?.record === "string" ? this.record(fact.subject, source.record) : undefined;
      if (!record) return { why: `There is no record "${String(source?.record)}" for this person.`, newest };
      if (needsQuote && !source.quote?.trim()) return { why: `Give the words in record ${source.record} that the fact ${fact.key} was read from.`, newest };
      if (source.quote?.trim() && !flat(wordsOf(record)).includes(flat(source.quote))) return { why: `Record ${source.record} does not hold the words "${source.quote}". Quote it as it is written.`, newest };
      if (record.at > newest) newest = record.at;
    }
    return { newest };
  }

  /** The one way a fact gets into the store, whoever derived it. A fact without sound sources does not pass. */
  private keep(fact: NewFact, options: { needsQuote?: boolean } = {}): Fact {
    if (!fact.key.trim()) throw new NotInRecord("The fact has no key.");
    const { why, newest: at } = this.founded(fact, options.needsQuote);
    if (why) throw new NotInRecord(why);
    const row = { value: json(fact.value), sources: json(fact.sources) };
    // Noted twice (an activity tried again), it is one fact.
    const same = this.all("SELECT * FROM facts WHERE subject = ? AND key = ? AND value = ? AND sources = ? AND by = ?", fact.subject, fact.key, row.value, row.sources, fact.by)[0];
    if (same) return this.toFact(same);
    const notedAt = this.now().toISOString();
    this.run("INSERT INTO facts (subject, key, value, sources, by, standing, at, noted_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)", fact.subject, fact.key, row.value, row.sources, fact.by, fact.standing ?? "stated", at, notedAt);
    return { ...fact, standing: fact.standing ?? "stated", at, notedAt };
  }

  private toFact(row: Row): Fact {
    return { subject: String(row.subject), key: String(row.key), value: parse(row.value), sources: parse(row.sources) as FactSources, by: String(row.by), standing: row.standing as Fact["standing"], at: String(row.at), notedAt: String(row.noted_at) };
  }

  /**
   * Add a fact someone read out of the records. It is kept only if the records
   * carry it: it must name at least one record, each source must be a record
   * of this person, and a quote must be words that record holds. With
   * `needsQuote`, every source needs one: use it for a reader that can be
   * wrong about what a text says.
   */
  note(fact: NewFact, options: { needsQuote?: boolean } = {}): Fact {
    return this.keep(fact, options);
  }

  /**
   * Every fact in the store whose sources do not hold up, with the reason:
   * it names no record, a record it names is not there, or a quote is not in
   * its record. Facts that were replaced are checked too. An empty list means
   * each fact can be traced to the records it comes from. For one person, or
   * all. A store written through this class has none; this is for one that
   * was written before the rule, or by something else.
   */
  audit(subject?: string): Unfounded[] {
    const rows = subject === undefined ? this.all("SELECT * FROM facts ORDER BY seq") : this.all("SELECT * FROM facts WHERE subject = ? ORDER BY seq", subject);
    const out: Unfounded[] = [];
    for (const row of rows) {
      let fact: Fact;
      try {
        fact = this.toFact(row);
      } catch {
        out.push({ fact: { subject: String(row.subject), key: String(row.key), value: undefined, sources: [] as unknown as FactSources, by: String(row.by), standing: "stated", at: String(row.at), notedAt: String(row.noted_at) }, why: `The fact ${String(row.key)} cannot be read.` });
        continue;
      }
      const { why } = this.founded(fact);
      if (why) out.push({ fact, why });
    }
    return out;
  }

  /**
   * The newest word for each key, by the time of the record it rests on.
   * When two facts rest on records of the same instant (often the same
   * record), what code derived goes first and what was noted goes over it: a
   * note is a reading someone checked against the record. That order does
   * not hang on when a row was written, so it holds through `rebuild` and
   * through a snapshot put back with `seed`.
   */
  profile(subject: string): Profile {
    const facts: Record<string, Fact> = {};
    const history: Record<string, Fact[]> = {};
    for (const row of this.all("SELECT * FROM facts WHERE subject = ? ORDER BY at, (by LIKE 'code:%') DESC, seq", subject)) {
      const fact = this.toFact(row);
      const before = facts[fact.key];
      if (before && json(before.value) !== json(fact.value)) (history[fact.key] ??= []).push(before);
      facts[fact.key] = fact;
    }
    return { subject, facts, history };
  }

  /** Throw away what code derived and derive it again from the records. Facts that were noted stay: they were checked against the records when they came in. */
  rebuild(subject: string): Profile {
    this.whole(() => {
      this.run("DELETE FROM facts WHERE subject = ? AND by LIKE 'code:%'", subject);
      for (const record of this.records(subject)) this.derive(record);
    });
    return this.profile(subject);
  }

  /* ---------------- starting from a known state ---------------- */

  /**
   * Put a starting state into the store: each record is added as `add` adds
   * it (so what code derives from it is derived), then each fact is noted as
   * `note` notes it (so a seeded fact still needs a record that carries it).
   * Seeding twice changes nothing: a record and a fact are each kept once.
   * A seed goes in whole or not at all.
   */
  seed(seed: KnowledgeSeed): { records: number; facts: number } {
    this.whole(() => {
      for (const record of seed.records) this.add(record);
      for (const fact of seed.facts ?? []) this.note(fact);
    });
    return { records: seed.records.length, facts: seed.facts?.length ?? 0 };
  }

  /** The store's state as a seed: every record, and every fact that was noted and not derived by code. For one person, or all. */
  snapshot(subject?: string): KnowledgeSeed {
    const where = subject === undefined ? ["", []] as const : [" WHERE subject = ?", [subject]] as const;
    const records = this.all(`SELECT * FROM records${where[0]} ORDER BY seq`, ...where[1]).map((row) => {
      const { receivedAt: _receivedAt, ...record } = this.toRecord(row);
      return record;
    });
    const facts = this.all(`SELECT * FROM facts${where[0]} ORDER BY seq`, ...where[1])
      .map((row) => this.toFact(row))
      .filter((fact) => !fact.by.startsWith("code:"))
      .map(({ subject: whose, key, value, sources, by, standing }) => ({ subject: whose, key, value, sources, by, standing }));
    return { records, facts };
  }

  /** The profile for a reader who must not see secrets, with the list of records behind it. */
  view(subject: string, options: { records?: number } = {}): ProfileView {
    const profile = this.profile(subject);
    const facts: Record<string, FactView> = {};
    for (const [key, fact] of Object.entries(profile.facts)) {
      const was = profile.history[key]?.map((old) => this.redact(old.value, key));
      facts[key] = { value: this.redact(fact.value, key), from: fact.sources.map((source) => source.record) as FactView["from"], standing: fact.standing, by: fact.by, ...(was?.length ? { was } : {}) };
    }
    const records = this.records(subject).map(({ id, kind, from, at, title }) => ({ id, kind, from, at, title }));
    return { subject, facts, records: records.slice(-(options.records ?? 40)) };
  }

  /** One record for a reader who must not see secrets: a field under a secret key is left out. */
  shown(subject: string, id: string): SourceRecord | undefined {
    const record = this.record(subject, id);
    if (!record || record.data === undefined) return record;
    return { ...record, data: this.redact(record.data, "") };
  }

  /**
   * A value as a reader who must not see secrets gets it: whatever sits under
   * a secret key is left out, however deep, in an object or in a list of them.
   * An item of a list goes by the list's key, so `dependents: [{ ssn }]` is
   * read as `dependents.ssn`.
   */
  private redact(value: unknown, key: string): unknown {
    if (key && this.secret(key)) return ON_FILE;
    if (Array.isArray(value)) return value.map((item) => this.redact(item, key));
    if (value === null || typeof value !== "object") return value;
    return Object.fromEntries(Object.entries(value).map(([name, inner]) => [name, this.redact(inner, key ? `${key}.${name}` : name)]));
  }
}

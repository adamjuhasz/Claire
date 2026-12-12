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
 *
 * No fact holds a relative date. Records come as they come, and may say
 * "yesterday". A fact is what was made of them, and it has to mean the same
 * thing whenever it is read. So the same gate writes every date in a fact's
 * value as ISO 8601 does, a date and a time with the time zone in it: a day
 * is the start of that day where the person lives
 * (`2026-10-26T00:00:00-07:00`), and a time of day gets its offset. A
 * relative date becomes the day it names, counted from the record it rests
 * on, or the fact is turned down when that cannot be done. Where the records
 * give a date only in relative words, the fact carries a comment that says
 * so.
 *
 * The tables hold the same line. A trigger turns down a fact whose value has
 * a bare date or a time with no zone in it, and every time a row is stamped
 * with (`at`, `received_at`, `noted_at`) is ISO 8601 in UTC.
 *
 * The store is also the vault. Each value has a level: `open`, `private` or
 * `secret` (see `seal.ts`). The level comes from the value's key, or from
 * the record it is in when the record was given one. With a sealer, what is
 * private or secret is sealed where it sits, in the record's row and in the
 * fact's, and comes back sealed unless the reader asks with a clearance.
 * Without a sealer nothing is sealed, and the levels still decide what a
 * model is shown.
 */
import { createHash } from "node:crypto";
import type { DatabaseSync, SQLInputValue } from "node:sqlite";
import { datesIn, dayIn, dayOf, dayStart, isDayStart, isIsoDay, isVagueDay, isZonedTime, wholeDate, withOffset, type DateFound, type IsoDay } from "@claire/dates";
import { highest, isSealed, levelOfSealed, mayRead, type Level, type Sealer } from "./seal.ts";
import { NotAbsolute, NotInRecord, ON_FILE, type Deriver, type Fact, type FactSource, type FactSources, type FactView, type KnowledgeSeed, type NewFact, type NewRecord, type Profile, type ProfileView, type RecordKind, type SourceRecord, type Unfounded } from "./types.ts";

const SCHEMA = `
CREATE TABLE IF NOT EXISTS records (
  seq INTEGER PRIMARY KEY AUTOINCREMENT, id TEXT NOT NULL, subject TEXT NOT NULL, kind TEXT NOT NULL, source TEXT NOT NULL,
  at TEXT NOT NULL, title TEXT NOT NULL, text TEXT, data TEXT, file TEXT, received_at TEXT NOT NULL, level TEXT NOT NULL DEFAULT 'open',
  UNIQUE (subject, id)
);
CREATE INDEX IF NOT EXISTS records_subject ON records (subject, at);
CREATE TABLE IF NOT EXISTS facts (
  seq INTEGER PRIMARY KEY AUTOINCREMENT, subject TEXT NOT NULL, key TEXT NOT NULL, value TEXT NOT NULL, sources TEXT NOT NULL,
  by TEXT NOT NULL, standing TEXT NOT NULL, at TEXT NOT NULL, noted_at TEXT NOT NULL, note TEXT, as_written TEXT
);
CREATE INDEX IF NOT EXISTS facts_subject ON facts (subject, key, at);
`;

/** A day with nothing after it. */
const BARE_DAY = "[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]";
/** An instant as a row is stamped with it: ISO 8601 in UTC, to the millisecond. Text in this form sorts in order of time. */
const STAMP = `${BARE_DAY}T[0-9][0-9]:[0-9][0-9]:[0-9][0-9].[0-9][0-9][0-9]Z`;

const RULES = `
CREATE TRIGGER IF NOT EXISTS record_times_are_iso_8601 BEFORE INSERT ON records
BEGIN
  SELECT RAISE(ABORT, 'a record''s times are ISO 8601 with the time zone, in UTC')
    WHERE NEW.at NOT GLOB '${STAMP}' OR NEW.received_at NOT GLOB '${STAMP}';
END;
CREATE TRIGGER IF NOT EXISTS fact_times_are_iso_8601 BEFORE INSERT ON facts
BEGIN
  SELECT RAISE(ABORT, 'a fact''s times are ISO 8601 with the time zone, in UTC')
    WHERE NEW.at NOT GLOB '${STAMP}' OR NEW.noted_at NOT GLOB '${STAMP}';
END;
CREATE TRIGGER IF NOT EXISTS fact_dates_are_iso_8601 BEFORE INSERT ON facts
BEGIN
  SELECT RAISE(ABORT, 'a date in a fact is an ISO 8601 date and time with its time zone')
    WHERE EXISTS (
      SELECT 1 FROM json_tree(NEW.value) AS leaf
      WHERE leaf.type = 'text'
        AND (leaf.atom GLOB '${BARE_DAY}'
          OR (leaf.atom GLOB '${BARE_DAY}[T ][0-9][0-9]:[0-9][0-9]*' AND NOT (leaf.atom GLOB '*Z' OR leaf.atom GLOB '*[+-][0-9][0-9]:[0-9][0-9]' OR leaf.atom GLOB '*[+-][0-9][0-9][0-9][0-9]')))
        AND leaf.fullkey NOT IN (SELECT kept.value FROM json_each(COALESCE(NEW.as_written, '[]')) AS kept)
    );
END;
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

/** Text written as a date or a date and time, whatever it then says: what the table's rule looks at. */
const DATE_SHAPED = /^\d{4}-\d{2}-\d{2}(?:[T ]\d{2}:\d{2}.*)?$/;

/** Every piece of text in a value, however deep. */
function leaves(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (value === null || typeof value !== "object") return [];
  return Object.values(value).flatMap(leaves);
}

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
  /**
   * How private the value under a key is: a password or an identity number
   * is `secret`, the address someone signs in with may be `private`.
   * Default: everything is `open`.
   */
  level?: (key: string) => Level;
  /**
   * Seals what is private or secret, where it is kept. Left out, nothing is
   * sealed: for a test, or for a store whose disk is trusted.
   */
  sealer?: Sealer;
  /**
   * The IANA time zone the people in this store live their days in, as in
   * `America/Los_Angeles`. A date in a fact is a day in this zone unless the
   * fact names another, and "yesterday" in a record is counted in it.
   * Default: `UTC`.
   */
  timeZone?: string;
  /**
   * Keys whose value is a day, when whoever runs the store knows them. Such a
   * fact holds a date and nothing else: words that give one day are kept as
   * that day ("born yesterday"), and words that give none are turned down.
   * For every other key, a value is made a date only when the whole of it
   * reads as one.
   */
  days?: (key: string) => boolean;
  now?: () => Date;
}

export class Knowledge {
  private readonly db: DatabaseSync;
  private readonly derivers: Deriver[];
  private readonly keyLevel: (key: string) => Level;
  private readonly sealer?: Sealer;
  private readonly timeZone: string;
  private readonly days: (key: string) => boolean;
  private readonly now: () => Date;

  constructor(options: KnowledgeOptions) {
    const sqlite = process.getBuiltinModule("node:sqlite") as typeof import("node:sqlite");
    this.db = new sqlite.DatabaseSync(options.store);
    this.db.exec("PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000;");
    this.db.exec(SCHEMA);
    // A file written before facts carried a comment gets the columns, and then the rules that read them. Its old facts are found by `audit`.
    const columns = new Set(this.all("PRAGMA table_info(facts)").map((column) => String(column.name)));
    for (const column of ["note", "as_written"]) if (!columns.has(column)) this.db.exec(`ALTER TABLE facts ADD COLUMN ${column} TEXT`);
    // And one written before records had a level: its records are open, as they were.
    if (!this.all("PRAGMA table_info(records)").some((column) => column.name === "level")) this.db.exec("ALTER TABLE records ADD COLUMN level TEXT NOT NULL DEFAULT 'open'");
    this.db.exec(RULES);
    this.timeZone = options.timeZone ?? "UTC";
    this.days = options.days ?? (() => false);
    this.derivers = options.derivers ?? [];
    this.keyLevel = options.level ?? (() => "open");
    this.sealer = options.sealer;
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
    const data = row.data === null ? undefined : parse(row.data);
    return {
      id: String(row.id),
      subject: String(row.subject),
      kind: row.kind as RecordKind,
      from: String(row.source),
      at: String(row.at),
      title: String(row.title),
      ...(row.text === null ? {} : { text: String(row.text) }),
      ...(data === undefined ? {} : { data }),
      ...(row.file === null ? {} : { file: parse(row.file) as SourceRecord["file"] }),
      receivedAt: String(row.received_at),
      // The row keeps the level the record was given. The record is as private as that, or as the most private thing in it.
      level: highest(row.level as Level, this.topLevel(data, ""), isSealed(row.text) ? levelOfSealed(row.text) : undefined),
    };
  }

  /* ---------------- levels ---------------- */

  /** How private the value under a key is. */
  level(key: string): Level {
    return this.keyLevel(key);
  }

  /** A value with each part of it sealed that its key, or `floor`, puts above `open`. What is sealed already stays as it is. An item of a list goes by the list's key. */
  private sealed(subject: string, value: unknown, key: string, floor: Level = "open"): unknown {
    if (!this.sealer || value === null || value === undefined || isSealed(value)) return value;
    // An empty text holds nothing to keep. It is how a value is taken back, and it has to read as empty to those who may not open what is sealed.
    if (value === "") return value;
    if (Array.isArray(value)) return value.map((item) => this.sealed(subject, item, key, floor));
    if (typeof value === "object") return Object.fromEntries(Object.entries(value).map(([name, inner]) => [name, this.sealed(subject, inner, key ? `${key}.${name}` : name, floor)]));
    const level = highest(floor, key ? this.keyLevel(key) : "open");
    return level === "open" ? value : this.sealer.seal(subject, level, value);
  }

  /** The highest level of anything in a value: by its keys, and by what is sealed in it already. */
  private topLevel(value: unknown, key: string): Level {
    if (isSealed(value)) return levelOfSealed(value)!;
    if (value === null || value === undefined) return "open";
    if (Array.isArray(value)) return highest(...value.map((item) => this.topLevel(item, key)));
    if (typeof value === "object") return highest(...Object.entries(value).map(([name, inner]) => this.topLevel(inner, key ? `${key}.${name}` : name)));
    return key ? this.keyLevel(key) : "open";
  }

  /**
   * A value with what is sealed in it opened, as far as `clearance` reaches:
   * `private` opens what is private, `secret` opens all of it. What lies
   * above the clearance, or was sealed for someone else, stays sealed. Give
   * it anything: one sealed text, a record, a profile, a task on its way to
   * a browser session.
   */
  open<T>(subject: string, value: T, clearance: Level = "secret"): T {
    if (!this.sealer || clearance === "open") return value;
    const walk = (item: unknown): unknown => {
      if (isSealed(item)) {
        if (!mayRead(clearance, levelOfSealed(item)!)) return item;
        const found = this.sealer!.open(subject, item);
        return found ? found.value : item;
      }
      if (Array.isArray(item)) return item.map(walk);
      if (item !== null && typeof item === "object") return Object.fromEntries(Object.entries(item).map(([name, inner]) => [name, walk(inner)]));
      return item;
    };
    return walk(value) as T;
  }

  /**
   * Keep a piece of primary material. Added again under the same id, it is
   * kept once and the first copy stands. The record and the facts code derives
   * from it go in together: if a deriver gives a fact the record does not
   * carry, neither is kept.
   */
  add(input: NewRecord): SourceRecord {
    const receivedAt = this.now().toISOString();
    const at = input.at === undefined ? receivedAt : this.instant(input.at);
    // What is private or secret is sealed before anything else is done with it. The record's name is made from the sealed form, so the name gives nothing away.
    const given = input.level ?? "open";
    const data = input.data === undefined ? undefined : this.sealed(input.subject, input.data, "", given);
    const level = highest(given, this.topLevel(data, ""));
    const text = input.text !== undefined && level !== "open" && this.sealer && !isSealed(input.text) ? this.sealer.seal(input.subject, level, input.text) : input.text;
    const kept: NewRecord = { ...input, ...(text === undefined ? {} : { text }), ...(data === undefined ? {} : { data }), level: given };
    const id = input.id ?? `rec_${createHash("sha256").update(json([input.subject, input.kind, input.from, at, input.title, text, data, input.file?.sha256 ?? input.file?.path])).digest("hex").slice(0, 16)}`;
    const known = this.record(input.subject, id);
    if (known) return known;
    return this.whole(() => this.insert(kept, id, at, receivedAt));
  }

  /**
   * When a record was written, as the one form every row is stamped in: ISO
   * 8601 in UTC. A time with its own zone is that instant. One with none is
   * a clock time in the store's zone. Anything else is not a time.
   */
  private instant(at: string): string {
    const text = at.trim();
    const zoned = isZonedTime(text) || /(?:Z|GMT|UTC|[+-]\d{2}:?\d{2})$/.test(text) ? text : withOffset(text, this.timeZone);
    const time = zoned === undefined ? NaN : Date.parse(zoned);
    if (Number.isNaN(time)) throw new RangeError(`A record's time is an ISO 8601 date and time, and "${at}" is not one.`);
    return new Date(time).toISOString();
  }

  private insert(input: NewRecord, id: string, at: string, receivedAt: string): SourceRecord {
    this.run(
      "INSERT INTO records (id, subject, kind, source, at, title, text, data, file, received_at, level) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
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
      input.level ?? "open",
    );
    const record = this.record(input.subject, id)!;
    this.derive(record);
    return record;
  }

  /**
   * One record. What is sealed in it comes back sealed, unless `clearance`
   * says how much of it to open.
   */
  record(subject: string, id: string, options: { clearance?: Level } = {}): SourceRecord | undefined {
    const row = this.all("SELECT * FROM records WHERE subject = ? AND id = ?", subject, id)[0];
    return row ? this.open(subject, this.toRecord(row), options.clearance ?? "open") : undefined;
  }

  /** A person's records, oldest first. Sealed parts stay sealed unless `clearance` opens them. */
  records(subject: string, filter: { kind?: RecordKind; from?: string; clearance?: Level } = {}): SourceRecord[] {
    return this.all("SELECT * FROM records WHERE subject = ? ORDER BY at, seq", subject)
      .map((row) => this.open(subject, this.toRecord(row), filter.clearance ?? "open"))
      .filter((record) => (!filter.kind || record.kind === filter.kind) && (!filter.from || record.from === filter.from));
  }

  /** A record with everything in it opened: what the store itself reads, to check a quote or count a day. It does not leave this class. */
  private plain(subject: string, id: string): SourceRecord | undefined {
    return this.record(subject, id, { clearance: "secret" });
  }

  /* ---------------- layer 2: the profile ---------------- */

  /** What the derivers find in a record, as facts that rest on it. */
  private *derived(record: SourceRecord): Generator<NewFact> {
    for (const deriver of this.derivers) {
      for (const found of deriver.derive(record)) {
        yield { subject: record.subject, key: found.key, value: found.value, sources: [{ record: record.id, ...(found.quote ? { quote: found.quote } : {}) }], by: `code:${deriver.name}`, standing: found.standing ?? "stated" };
      }
    }
  }

  private derive(record: SourceRecord): void {
    for (const fact of this.derived(record)) {
      try {
        this.keep(fact);
      } catch (error) {
        // A record is kept whatever it says. A date in it that names no day ("last week") makes no fact: `leftOut` lists it.
        if (!(error instanceof NotAbsolute)) throw error;
      }
    }
  }

  /**
   * What code found in the records and the profile did not take, with the
   * reason: a date that names no day. The record still holds the words. Ask
   * whoever wrote them for the date, and note it.
   */
  leftOut(subject: string): Array<{ record: string; key: string; value: unknown; why: string }> {
    const out: Array<{ record: string; key: string; value: unknown; why: string }> = [];
    for (const record of this.records(subject)) {
      for (const fact of this.derived(record)) {
        try {
          this.absolute(fact);
        } catch (error) {
          if (!(error instanceof NotAbsolute)) throw error;
          out.push({ record: record.id, key: fact.key, value: this.redact(fact.value, fact.key), why: error.message });
        }
      }
    }
    return out;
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
      const record = typeof source?.record === "string" ? this.plain(fact.subject, source.record) : undefined;
      if (!record) return { why: `There is no record "${String(source?.record)}" for this person.`, newest };
      const quote = this.quoteOf(fact.subject, source);
      if (needsQuote && !quote) return { why: `Give the words in record ${source.record} that the fact ${fact.key} was read from.`, newest };
      // The words of something private are not repeated in a refusal, which may be logged.
      const words = this.keyLevel(fact.key) === "open" && !isSealed(source.quote) ? `"${source.quote}"` : "it is quoted for";
      if (quote && !flat(wordsOf(record)).includes(flat(quote))) return { why: `Record ${source.record} does not hold the words ${words}. Quote it as it is written.`, newest };
      if (record.at > newest) newest = record.at;
    }
    return { newest };
  }

  /** The words a source quotes, opened if they were sealed with a private fact. */
  private quoteOf(subject: string, source: FactSource): string {
    const quote = this.open(subject, source.quote, "secret");
    return typeof quote === "string" ? quote.trim() : "";
  }

  /** The one way a fact gets into the store, whoever derived it. A fact without sound sources does not pass. */
  private keep(fact: NewFact, options: { needsQuote?: boolean } = {}): Fact {
    if (!fact.key.trim()) throw new NotInRecord("The fact has no key.");
    const { why, newest: at } = this.founded(fact, options.needsQuote);
    if (why) throw new NotInRecord(why);
    const dated = this.absolute(fact);
    // What is private or secret is sealed as it goes in, and so are the words it was read from: a quote of a secret is the secret.
    const value = this.sealed(fact.subject, dated.value, fact.key, fact.level);
    const level = this.topLevel(value, fact.key);
    const sources = (level === "open" || !this.sealer ? fact.sources : fact.sources.map((source) => (source.quote && !isSealed(source.quote) ? { ...source, quote: this.sealer!.seal(fact.subject, level, source.quote) } : source))) as FactSources;
    fact = { ...fact, value, sources, standing: dated.inferred ? "inferred" : fact.standing, note: dated.note ?? fact.note };
    const row = { value: json(fact.value), sources: json(fact.sources) };
    // Something private or secret is kept as written, though it look like a date. The row says where in the value such a one sits, and the table's rule passes it by.
    const asWritten = dated.secrets ? this.all("SELECT fullkey, atom FROM json_tree(?) WHERE type = 'text'", row.value).filter((leaf) => dated.secrets!.has(String(leaf.atom)) && DATE_SHAPED.test(String(leaf.atom))).map((leaf) => String(leaf.fullkey)) : [];
    // Noted twice (an activity tried again), it is one fact.
    const same = this.all("SELECT * FROM facts WHERE subject = ? AND key = ? AND value = ? AND sources = ? AND by = ?", fact.subject, fact.key, row.value, row.sources, fact.by)[0];
    if (same) return this.toFact(same);
    const notedAt = this.now().toISOString();
    this.run(
      "INSERT INTO facts (subject, key, value, sources, by, standing, at, noted_at, note, as_written) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
      fact.subject,
      fact.key,
      row.value,
      row.sources,
      fact.by,
      fact.standing ?? "stated",
      at,
      notedAt,
      fact.note ?? null,
      asWritten.length ? json(asWritten) : null,
    );
    return this.toFact(this.all("SELECT * FROM facts WHERE rowid = last_insert_rowid()")[0]!);
  }

  private toFact(row: Row): Fact {
    return {
      subject: String(row.subject),
      key: String(row.key),
      value: parse(row.value),
      sources: parse(row.sources) as FactSources,
      by: String(row.by),
      standing: row.standing as Fact["standing"],
      ...(typeof row.note === "string" ? { note: row.note } : {}),
      at: String(row.at),
      notedAt: String(row.noted_at),
    };
  }

  /**
   * A fact's value with every date in it made absolute, and what that took.
   *
   * Each piece of text in the value that is a date and no more is written as
   * ISO 8601 writes a date with its zone: the start of that day in the
   * fact's zone, with the offset (`2026-10-05T00:00:00-07:00`). "10/05/2026"
   * as it stands, "yesterday" or "October 19" counted from the record that
   * says it. A time of day with no zone gets the offset; one that has it
   * stays. A text that names a day no one can work out ("Saturday night"),
   * or a relative day with no record to count it from, is turned down. A
   * sentence that merely has a date in it is left alone, and so is anything
   * private or secret.
   *
   * The sources must be sound already: call `founded` first.
   */
  private absolute(fact: NewFact): { value: unknown; note?: string; inferred: boolean; secrets?: Set<string> } {
    const timeZone = fact.timeZone ?? this.timeZone;
    const sources = fact.sources.map((source) => ({ source, record: this.plain(fact.subject, source.record)! }));
    /** What a source says: the words it was quoted for, or all of the record. */
    const saying = (one: (typeof sources)[number]): string => this.quoteOf(fact.subject, one.source) || wordsOf(one.record);
    const said = (one: (typeof sources)[number], kind: DateFound["kind"], words: string): string => {
      const written = dayIn(new Date(one.record.at), timeZone);
      return kind === "relative" ? `Read from "${words}" in ${one.record.id}, written ${written}: a day counted from then.` : `Read from "${words}" in ${one.record.id}, written ${written}: the year is taken from that day.`;
    };
    /** The last day a text was made into, as a day. */
    let day: IsoDay | undefined;
    let note: string | undefined;
    /** A day, in the form it is kept in. */
    const kept = (date: IsoDay): string => dayStart((day = date), timeZone);

    /**
     * Words that need the day they were written: that is the day of the
     * record that says them. Every such record must give the same day.
     */
    const settle = (plain: string, read: (at: Date) => DateFound | undefined): string => {
      const holding = sources.filter((one) => flat(saying(one)).includes(flat(plain)));
      const from = holding.length ? holding : sources.length === 1 ? sources : [];
      const days = from.map((one) => ({ one, day: read(new Date(one.record.at)) }));
      const first = days[0]?.day;
      if (!first || days.some((each) => each.day?.date !== first.date))
        throw new NotAbsolute(`The fact ${fact.key} holds "${plain}", a day that depends on when it was written, and its records do not settle which day that is. Give the date itself, as YYYY-MM-DD.`);
      note ??= said(days[0]!.one, first.kind, first.words);
      return kept(first.date);
    };
    /** The one day a text has in it, among other words: "born yesterday", "she came on 10/26". Nothing when it has none, or two. */
    const within = (plain: string, at: Date): DateFound | undefined => {
      const { found } = datesIn(plain, { at, timeZone, fractions: "let_be" });
      if (found.length === 0 || found.some((one) => one.date !== found[0]!.date)) return undefined;
      return found.find((one) => one.kind === "absolute") ?? found.find((one) => one.kind === "no_year") ?? found[0];
    };

    const fix = (text: string, key: string): string => {
      const plain = text.trim();
      if (plain === "") return text;
      if (isIsoDay(plain)) return kept(plain);
      if (isZonedTime(plain)) {
        // Already in the form. When it is the start of a day here, it is that day.
        if (isDayStart(plain, timeZone)) day = dayOf(plain);
        return plain;
      }
      const timed = withOffset(plain, timeZone);
      if (timed) return timed;
      if (DATE_SHAPED.test(plain)) throw new NotAbsolute(`The fact ${fact.key} holds "${plain}", which is written as a date and is not one.`);
      // Whole as it stands, whenever it is read?
      const anyDay = wholeDate(plain, { at: new Date(0), timeZone });
      if (anyDay?.kind === "absolute") return kept(anyDay.date);
      if (anyDay) return settle(plain, (at) => wholeDate(plain, { at, timeZone }));
      if (isVagueDay(plain)) throw new NotAbsolute(`The fact ${fact.key} holds "${plain}", which names no day by itself. Give the date, as YYYY-MM-DD.`);
      if (!this.days(key)) return text;
      // A fact known to be a day holds a date and nothing else.
      const stated = datesIn(plain, { at: new Date(0), timeZone, fractions: "let_be" }).found;
      if (stated.length && stated.every((one) => one.kind === "absolute")) {
        const one = within(plain, new Date(0));
        if (one) return kept(one.date);
      } else if (stated.length) return settle(plain, (at) => within(plain, at));
      throw new NotAbsolute(`The fact ${fact.key} is a day, and "${plain}" does not name one day. Give the date, as YYYY-MM-DD.`);
    };
    let secrets: Set<string> | undefined;
    const walk = (value: unknown, key: string): unknown => {
      // What is private or secret is kept as written, though it look like a date. So is what is sealed already.
      if (isSealed(value)) return value;
      if (highest(fact.level, this.keyLevel(key)) !== "open") {
        for (const leaf of leaves(value)) (secrets ??= new Set()).add(leaf);
        return value;
      }
      if (typeof value === "string") return fix(value, key);
      if (Array.isArray(value)) return value.map((item) => walk(item, key));
      if (value === null || typeof value !== "object") return value;
      return Object.fromEntries(Object.entries(value).map(([name, inner]) => [name, walk(inner, `${key}.${name}`)]));
    };
    const value = walk(fact.value, fact.key);

    // A fact that is a day: do its records give that day whole, or only in relative words?
    let inferred = note !== undefined;
    if (typeof value === "string" && day !== undefined && note === undefined) {
      let relative: string | undefined;
      let whole = false;
      for (const one of sources) {
        const given = datesIn(saying(one), { at: new Date(one.record.at), timeZone }).found.filter((found) => found.date === day);
        if (given.some((found) => found.kind === "absolute")) whole = true;
        else if (given[0]) relative ??= said(one, given[0].kind, given[0].words);
      }
      if (!whole && relative) {
        note = relative;
        inferred = true;
      }
    }
    return { value, note, inferred, secrets };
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
      if (why) {
        out.push({ fact, why });
        continue;
      }
      // A date in a fact is absolute, in the one form, with its time zone in it. A store written before that rule may hold others.
      try {
        const dated = this.absolute(fact);
        if (json(dated.value) !== json(fact.value)) out.push({ fact, why: `The fact ${fact.key} holds a date that is not an ISO 8601 date and time with its time zone: it should read ${json(dated.value)}.` });
      } catch (error) {
        if (!(error instanceof NotAbsolute)) throw error;
        out.push({ fact, why: error.message });
      }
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
   *
   * What is sealed comes back sealed, unless `clearance` says how much of it
   * to open.
   */
  profile(subject: string, options: { clearance?: Level } = {}): Profile {
    const facts: Record<string, Fact> = {};
    const history: Record<string, Fact[]> = {};
    for (const row of this.all("SELECT * FROM facts WHERE subject = ? ORDER BY at, (by LIKE 'code:%') DESC, seq", subject)) {
      const fact = this.open(subject, this.toFact(row), options.clearance ?? "open");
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
      const { receivedAt: _receivedAt, level: _level, ...record } = this.toRecord(row);
      // The level it was given goes along. What is sealed stays sealed: such a seed opens only in a store with the same key.
      return row.level === "open" ? record : { ...record, level: row.level as Level };
    });
    const facts = this.all(`SELECT * FROM facts${where[0]} ORDER BY seq`, ...where[1])
      .map((row) => this.toFact(row))
      .filter((fact) => !fact.by.startsWith("code:"))
      .map(({ subject: whose, key, value, sources, by, standing, note }) => ({ subject: whose, key, value, sources, by, standing, ...(note ? { note } : {}) }));
    return { records, facts };
  }

  /** The profile for a reader cleared for `open` and no more, such as a model, with the list of records behind it. */
  view(subject: string, options: { records?: number } = {}): ProfileView {
    const profile = this.profile(subject);
    const facts: Record<string, FactView> = {};
    for (const [key, fact] of Object.entries(profile.facts)) {
      const was = profile.history[key]?.map((old) => this.redact(old.value, key));
      facts[key] = { value: this.redact(fact.value, key), from: fact.sources.map((source) => source.record) as FactView["from"], standing: fact.standing, by: fact.by, ...(was?.length ? { was } : {}), ...(fact.note ? { note: fact.note } : {}) };
    }
    const records = this.records(subject).map(({ id, kind, from, at, title }) => ({ id, kind, from, at, title }));
    return { subject, facts, records: records.slice(-(options.records ?? 40)) };
  }

  /**
   * One record for a reader cleared for `open` and no more: a field that is
   * private or secret is left out, and so are the words of a record that is
   * private or secret as a whole.
   */
  shown(subject: string, id: string): SourceRecord | undefined {
    const record = this.record(subject, id);
    if (!record) return record;
    const hidden = record.level !== "open" && record.text !== undefined;
    if (record.data === undefined && !hidden) return record;
    return { ...record, ...(hidden ? { text: ON_FILE } : {}), ...(record.data === undefined ? {} : { data: this.redact(record.data, "") }) };
  }

  /**
   * A value as a reader cleared for `open` gets it: whatever sits under a
   * private or secret key is left out, however deep, in an object or in a
   * list of them, and so is anything sealed. An item of a list goes by the
   * list's key, so `dependents: [{ ssn }]` is read as `dependents.ssn`.
   */
  private redact(value: unknown, key: string): unknown {
    if ((key && this.keyLevel(key) !== "open") || isSealed(value)) return ON_FILE;
    if (Array.isArray(value)) return value.map((item) => this.redact(item, key));
    if (value === null || typeof value !== "object") return value;
    return Object.fromEntries(Object.entries(value).map(([name, inner]) => [name, this.redact(inner, key ? `${key}.${name}` : name)]));
  }
}

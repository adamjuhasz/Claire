/**
 * What is known about a person, in two layers.
 *
 * **Records** are the ground: primary material as it came in. A form the
 * person filled in, a message they wrote, a piece of mail, a scanned
 * document, what an agency's site showed. A record is never changed. When
 * something turns out to be wrong, the correction is a new record.
 *
 * **The profile** is built on top: facts, each derived from records and tied
 * to them. A fact names the records it rests on and, where it was read out of
 * text, the words it was read from. So for any fact one can ask "says who?"
 * and get the document. The newest fact for a key is the current one; the
 * older ones stay as its history. The profile holds nothing that the records
 * do not carry, and the part of it that code derives can be thrown away and
 * built again.
 *
 * Nothing in here knows about EDD, or about any one program.
 */
import type { Level } from "./seal.ts";

/** What sort of primary material a record is. */
export type RecordKind =
  /** Something entered into a form or a screen: an intake file, a correction by an operator. */
  | "entry"
  /** What a person wrote or said to the service. */
  | "message"
  /** Mail that reached the person: email, text, post. */
  | "mail"
  /** A document as a file: a scan, a PDF, a photo of a letter. Its `text` is what was read off it. */
  | "document"
  /** What an agency's site showed or reported: a notice in an inbox, the state of a claim. */
  | "site";

export interface RecordFile {
  /** Where the file is kept. */
  path: string;
  mediaType: string;
  sha256?: string;
}

export interface NewRecord {
  /** A name of its own. A record added twice under one id is kept once. Default: made from its content. */
  id?: string;
  /** Whose record it is. */
  subject: string;
  kind: RecordKind;
  /** Who it comes from: `person`, `operator`, an agency, an employer, a doctor. */
  from: string;
  /** When it was written, sent or issued. Default: when it was added. */
  at?: string;
  title: string;
  /** Its content as text: a message's words, a mail's body, what was read off a scan. */
  text?: string;
  /** Its content as data: the fields of a form, a site's report. */
  data?: unknown;
  file?: RecordFile;
  /**
   * How private the record is, when that is more than its fields say: a
   * photo of an ID, the text read off it. Its words and its file are held at
   * this level, and so is every field in it that is not held higher by its
   * own name. Default: `open`. The title is never sealed: write nothing
   * private in it.
   */
  level?: Level;
}

export interface SourceRecord extends NewRecord {
  id: string;
  at: string;
  /** How private it is: the level it was given, or that of the most private thing in it, whichever is higher. */
  level: Level;
  /** When it reached the store. */
  receivedAt: string;
}

export interface FactSource {
  /** The id of a record. */
  record: string;
  /** The words in the record the fact was read from. */
  quote?: string;
}

/**
 * Where a fact comes from: one record or more, never none. The type says so,
 * the store checks it on every write, and so does the database under it.
 */
export type FactSources = [FactSource, ...FactSource[]];

/**
 * Whether the source says it or someone worked it out. "Born 10/19" states a
 * date of birth. "Born yesterday" has it worked out from the day of writing.
 */
export type FactStanding = "stated" | "inferred";

export interface NewFact {
  subject: string;
  /** What the fact is, as a dotted name: `leave.firstDayUnableToWork`, `baby.dateOfBirth`. */
  key: string;
  value: unknown;
  /** The records it rests on. At least one, each a record of this person. */
  sources: FactSources;
  /** Who derived it: `code:<deriver>`, `model:<step>`, `operator`. */
  by: string;
  standing?: FactStanding;
  /**
   * The IANA time zone the dates handed in are days in, when it is not the
   * store's. It is used to write them down, and is not kept apart: a date in
   * a kept fact has its zone in it, as ISO 8601 writes it.
   */
  timeZone?: string;
  /**
   * A comment on where the value comes from. The store writes one when the
   * records give a date only in relative words: which words, in which record,
   * counted from which day.
   */
  note?: string;
  /** Hold the value at this level, when that is higher than its key's. */
  level?: Level;
}

export interface Fact extends NewFact {
  standing: FactStanding;
  /** The time of the newest record it rests on. The newest fact for a key is the current one. */
  at: string;
  notedAt: string;
}

export interface Profile {
  subject: string;
  /** The current fact for each key. */
  facts: Record<string, Fact>;
  /** What a key held before, oldest first. Only keys that changed are here. */
  history: Record<string, Fact[]>;
}

/** Derives facts from one record, in code. Runs when the record is added, and again on a rebuild. */
export interface Deriver {
  name: string;
  derive(record: SourceRecord): Array<{ key: string; value: unknown; quote?: string; standing?: FactStanding }>;
}

/** A fact as a reader cleared for `open` and no more gets it: a model. */
export interface FactView {
  value: unknown;
  /** The ids of the records it rests on. At least one. */
  from: [string, ...string[]];
  standing: FactStanding;
  by: string;
  /** Values the key held before, oldest first. */
  was?: unknown[];
  /** A comment on where the value comes from, such as the relative words a date was read from. */
  note?: string;
}

/** The profile for a reader such as a model: every fact with its sources, what is private or secret left out, and a list of the records. */
export interface ProfileView {
  subject: string;
  facts: Record<string, FactView>;
  /** The records there are, newest last. Their content is read one at a time. */
  records: Array<Pick<SourceRecord, "id" | "kind" | "from" | "at" | "title">>;
}

/**
 * A starting state for the store: records, and the facts someone noted from
 * them. Facts that code derives are left out: they come back as the records
 * go in. It is plain data, so a test or an eval can write one by hand, or take
 * one from a store that has run (`snapshot`) and start another from it.
 */
export interface KnowledgeSeed {
  records: NewRecord[];
  facts?: NewFact[];
}

/** A fact in the store whose sources do not hold up, and why. `audit` finds these. */
export interface Unfounded {
  fact: Fact;
  why: string;
}

/** A fact was noted that its records do not carry. */
export class NotInRecord extends Error {
  constructor(message: string) {
    super(message);
    this.name = "NotInRecord";
  }
}

/**
 * A fact was noted whose value is a relative date that cannot be made
 * absolute: "Saturday", or "yesterday" with no record to count it from.
 */
export class NotAbsolute extends NotInRecord {
  constructor(message: string) {
    super(message);
    this.name = "NotAbsolute";
  }
}

/** What stands in for a private or secret value in a view. */
export const ON_FILE = "(on file; not shown)";

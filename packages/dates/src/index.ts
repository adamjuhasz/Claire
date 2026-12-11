/**
 * Reads the days a piece of text names, and tells an absolute date from a
 * relative one.
 *
 * People write a day many ways: "10/26/2026", "October 26", "yesterday". The
 * first names it whole. The other two need the day they were written on:
 * one for its year, one for everything. This reads all of them into one form,
 * `YYYY-MM-DD`, and says for each which kind it was, so that whoever keeps
 * the date can keep the absolute one and still say where it came from.
 *
 * A day is a day somewhere. "Today" at 11 pm in California is tomorrow in
 * UTC, so every reading takes the time zone it is made in (an IANA name).
 *
 * The forms are those of US English. Two things use this and must agree: a
 * loop step, which checks a model's dates against what was said, and the
 * knowledge store, which keeps no relative date as a fact.
 */

/** A calendar day, `YYYY-MM-DD`. */
export type IsoDay = string;

/**
 * How words give a day.
 * - `absolute`: they name it whole ("10/26/2026", "October 26, 2026").
 * - `no_year`: a month and a day ("10/26", "October 26"). The year is the one that puts it nearest the day of writing.
 * - `relative`: counted from the day of writing ("yesterday", "this morning").
 */
export type DateKind = "absolute" | "no_year" | "relative";

export interface DateFound {
  date: IsoDay;
  /** The words it was read from, as written. */
  words: string;
  /** Where the words begin in the text. */
  index: number;
  kind: DateKind;
}

export interface ReadOptions {
  /** When the text was written or said. Relative words and dates with no year are worked out from it. */
  at: Date;
  /** The IANA time zone the writer's days are in, as in `America/Los_Angeles`. */
  timeZone: string;
  /** Read "today", "yesterday" and "tomorrow" as days. Default true. Off for text whose writer must spell a date out. */
  relativeWords?: boolean;
  /**
   * What a bare "1/2" is. `dates` (the default): a month and a day, always.
   * `let_be`: what reads as a plain fraction ("1/2", "3/4") is not a date,
   * unless a word before it says it is a day ("on 1/2").
   */
  fractions?: "dates" | "let_be";
}

const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
const MONTH = "(january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sep|sept|oct|nov|dec)\\.?";
const monthOf = (word: string): number => MONTHS.findIndex((name) => name.startsWith(word.toLowerCase().replace(".", "").slice(0, 3))) + 1;
/** Words that make the "1/2" after them a day and not a half. */
const DAY_WORD = "on|by|until|till|through|from|since|before|after|starting|beginning|ending|due|dated|born";
/** What a fraction in running text is cut into: "1/2", "2/3", "3/4", "9/10". */
const FRACTION_PARTS = [2, 3, 4, 5, 6, 8, 10];

const pad = (n: number): string => String(n).padStart(2, "0");

/** The day, if there is such a day. */
function real(year: number, month: number, day: number): IsoDay | undefined {
  if (month < 1 || month > 12 || day < 1 || day > 31) return undefined;
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return undefined;
  return `${year}-${pad(month)}-${pad(day)}`;
}

/** A day some days on from another. */
export function shiftDay(day: IsoDay, days: number): IsoDay {
  return new Date(Date.parse(`${day}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);
}

/** The year that puts a month and day nearest to a given day. */
function nearest(month: number, day: number, today: IsoDay): IsoDay | undefined {
  const year = Number(today.slice(0, 4));
  const base = Date.parse(`${today}T00:00:00Z`);
  let best: IsoDay | undefined;
  for (const y of [year - 1, year, year + 1]) {
    const date = real(y, month, day);
    if (date && (best === undefined || Math.abs(Date.parse(`${date}T00:00:00Z`) - base) < Math.abs(Date.parse(`${best}T00:00:00Z`) - base))) best = date;
  }
  return best;
}

const formats = new Map<string, Intl.DateTimeFormat>();

/** The calendar day an instant falls on in a time zone. */
export function dayIn(at: Date, timeZone: string): IsoDay {
  let format = formats.get(timeZone);
  if (!format) formats.set(timeZone, (format = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" })));
  return format.format(at);
}

/** True for a string that is one calendar day in the one form facts are kept in. */
export const isIsoDay = (text: string): boolean => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  return !!m && real(Number(m[1]), Number(m[2]), Number(m[3])) !== undefined;
};

const ZONED_TIME = /\b\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2})\b/g;

/**
 * Every day the text names, in the order the forms are tried, and the text
 * with those words blanked out (same length, so what is left can be read for
 * other things, such as amounts, without reading part of a date again).
 */
export function datesIn(text: string, options: ReadOptions): { found: DateFound[]; rest: string } {
  const today = dayIn(options.at, options.timeZone);
  const found: DateFound[] = [];
  let rest = text;
  /** Take every match out of the text once read, so a shorter form does not read part of it again. */
  const take = (pattern: RegExp, kind: DateKind, read: (match: string[]) => IsoDay | undefined): void => {
    rest = rest.replace(pattern, (...args) => {
      const groups = args.slice(0, -2) as string[];
      const date = read(groups);
      if (date) found.push({ date, words: groups[0]!.trim(), index: args.at(-2) as number, kind });
      return " ".repeat(groups[0]!.length);
    });
  };

  // A full timestamp names an instant: its date is the day it was where the writer is.
  take(ZONED_TIME, "absolute", (m) => {
    const instant = new Date(m[0]!);
    return Number.isNaN(instant.getTime()) ? undefined : dayIn(instant, options.timeZone);
  });
  take(/\b(\d{4})-(\d{2})-(\d{2})\b/g, "absolute", (m) => real(Number(m[1]), Number(m[2]), Number(m[3])));
  take(/\b(\d{1,2})\/(\d{1,2})\/(\d{4}|\d{2})\b/g, "absolute", (m) => real(m[3]!.length === 2 ? 2000 + Number(m[3]) : Number(m[3]), Number(m[1]), Number(m[2])));
  take(new RegExp(`\\b${MONTH}\\s+(\\d{1,2})(?:st|nd|rd|th)?,?\\s+(\\d{4})\\b`, "gi"), "absolute", (m) => real(Number(m[3]), monthOf(m[1]!), Number(m[2])));
  take(new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+(?:of\\s+)?${MONTH},?\\s+(\\d{4})\\b`, "gi"), "absolute", (m) => real(Number(m[3]), monthOf(m[2]!), Number(m[1])));
  // No year given: the nearest such day.
  take(new RegExp(`\\b${MONTH}\\s+(\\d{1,2})(?:st|nd|rd|th)?\\b`, "gi"), "no_year", (m) => nearest(monthOf(m[1]!), Number(m[2]), today));
  take(new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+(?:of\\s+)?${MONTH}(?![a-z])`, "gi"), "no_year", (m) => nearest(monthOf(m[2]!), Number(m[1]), today));
  if ((options.fractions ?? "dates") === "dates") {
    take(/\b(\d{1,2})\/(\d{1,2})\b/g, "no_year", (m) => nearest(Number(m[1]), Number(m[2]), today));
  } else {
    // "12/31" is a date all the same. Only what reads as a plain fraction ("1/2", "3/4") is let be, unless a word before it says it is a day.
    take(new RegExp(`(?:\\b(${DAY_WORD})\\s+)?\\b(\\d{1,2})\\/(\\d{1,2})\\b`, "gi"), "no_year", (m) => {
      const [first, second] = [Number(m[2]), Number(m[3])];
      const fraction = first < second && FRACTION_PARTS.includes(second);
      return m[1] || !fraction ? nearest(first, second, today) : undefined;
    });
  }
  if (options.relativeWords ?? true) {
    take(/\b(?:today|tonight|this (?:morning|afternoon|evening))\b/gi, "relative", () => today);
    take(/\byesterday\b/gi, "relative", () => shiftDay(today, -1));
    take(/\btomorrow\b/gi, "relative", () => shiftDay(today, 1));
  }
  return { found, rest };
}

/** Words around a day that say no more about which day it is: "yesterday morning", "on 10/26". */
const FILLER = /\b(?:on|at|the|in|of|early|earlier|late|sometime|around|about|morning|afternoon|evening|night|noon)\b|[\s.,;:!?()'"-]/gi;

/**
 * The one day a text is, when the whole of it names a day and no more:
 * "10/26/2026", "Oct 26", "yesterday morning". Undefined for anything else,
 * such as a sentence with a date in it, or two different days.
 */
export function wholeDate(text: string, options: Pick<ReadOptions, "at" | "timeZone">): DateFound | undefined {
  const { found, rest } = datesIn(text, { ...options, relativeWords: true, fractions: "let_be" });
  if (found.length === 0 || rest.replace(FILLER, "") !== "") return undefined;
  if (found.some((one) => one.date !== found[0]!.date)) return undefined;
  // Said two ways, the fuller one tells how it was given.
  return found.find((one) => one.kind === "absolute") ?? found.find((one) => one.kind === "no_year") ?? found[0];
}

const WEEKDAY = "mon(?:day)?|tue(?:s|sday)?|wed(?:nesday)?|thu(?:r|rs|rsday)?|fri(?:day)?|sat(?:urday)?|sun(?:day)?";
const UNIT = "days?|weeks?|weekends?|months?|years?";
const COUNT = "\\d+|a|an|one|two|three|four|five|six|seven|eight|nine|ten|couple|few";
/** What marks a text as naming a day by its place among other days. */
const VAGUE_ANCHOR = new RegExp(`\\b(?:${WEEKDAY})\\b|\\b(?:last|next|this|past|coming)\\s+(?:${UNIT})\\b|\\blast\\s+night\\b|\\bago\\b|\\bin\\s+(?:${COUNT})\\s+(?:${UNIT})\\b|\\b\\d{1,2}(?:st|nd|rd|th)\\b|\\b(?:before\\s+yesterday|after\\s+tomorrow)\\b`, "i");
const VAGUE_WORD = new RegExp(`\\b(?:${WEEKDAY}|${UNIT}|${COUNT}|last|next|this|past|coming|ago|in|of|day|before|after|yesterday|tomorrow|today|tonight|sometime|\\d{1,2}(?:st|nd|rd|th))\\b`, "gi");

/**
 * True when the whole of a text names a day only by its place among other
 * days, in a way this does not work out: "Saturday night", "last week",
 * "two days ago", "the 18th", "last night" (which is yesterday before
 * midnight and today after it). Such a text is not a date anyone can keep. A
 * sentence that merely has such words in it is not one of these.
 */
export function isVagueDay(text: string): boolean {
  if (!VAGUE_ANCHOR.test(text)) return false;
  return text.replace(VAGUE_WORD, "").replace(FILLER, "") === "";
}

/** A time of day with a date and no word on the zone: "2026-10-24T23:40", "2026-10-24 23:40:05". */
const LOCAL_TIME = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?$/;

/** True for a time that says which instant it is: a date, a time of day and an offset or `Z`. */
export const isZonedTime = (text: string): boolean => new RegExp(`^${ZONED_TIME.source}$`).test(text) && !Number.isNaN(Date.parse(text));

/**
 * A time written with no zone, as the same clock time in a zone, with its
 * offset: `2026-10-24T23:40` in `America/Los_Angeles` is
 * `2026-10-24T23:40:00-07:00`. Undefined when the text is not such a time.
 */
export function withOffset(text: string, timeZone: string): string | undefined {
  const m = LOCAL_TIME.exec(text.trim());
  if (!m) return undefined;
  const [year, month, day, hour, minute, second] = [m[1], m[2], m[3], m[4], m[5], m[6] ?? "00"].map(Number) as [number, number, number, number, number, number];
  if (!real(year, month, day) || hour > 23 || minute > 59 || second > 59) return undefined;
  const wall = Date.UTC(year, month - 1, day, hour, minute, second);
  /** How far the zone's clocks are from UTC at an instant, in minutes. */
  const offsetAt = (instant: number): number => {
    const parts = new Intl.DateTimeFormat("en-US", { timeZone, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }).formatToParts(new Date(instant));
    const get = (type: string): number => Number(parts.find((part) => part.type === type)!.value);
    return (Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"), get("second")) - instant) / 60_000;
  };
  // The offset depends on the instant, and the instant on the offset: once more settles it, save in the hour a clock change skips.
  let offset = offsetAt(wall);
  offset = offsetAt(wall - offset * 60_000);
  const sign = offset < 0 ? "-" : "+";
  return `${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${pad(second)}${sign}${pad(Math.floor(Math.abs(offset) / 60))}:${pad(Math.abs(offset) % 60)}`;
}

/**
 * A day as ISO 8601 writes it with its time zone: the start of that day in
 * the zone, with the zone's offset. `2026-10-26` in `America/Los_Angeles` is
 * `2026-10-26T00:00:00-07:00`. ISO 8601 puts a zone on a time, never on a
 * bare date, so this is the standard form of "this day, there".
 */
export function dayStart(day: IsoDay, timeZone: string): string {
  const start = withOffset(`${day}T00:00`, timeZone);
  if (!start) throw new RangeError(`"${day}" is not a day.`);
  return start;
}

/** The calendar day a time with an offset is written as: its own date, where it was written. Undefined for anything else. */
export const dayOf = (zoned: string): IsoDay | undefined => (isZonedTime(zoned) ? zoned.slice(0, 10) : undefined);

/** True for a time with an offset that is the very start of its day there: the form `dayStart` gives. */
export const isDayStart = (zoned: string, timeZone: string): boolean => isZonedTime(zoned) && isIsoDay(zoned.slice(0, 10)) && dayStart(zoned.slice(0, 10), timeZone) === zoned;

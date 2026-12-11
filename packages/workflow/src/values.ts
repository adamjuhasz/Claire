/**
 * Reads the dates and money amounts out of a piece of data.
 *
 * A loop step uses this to hold a model to what is known. Everything the
 * step has seen (the case facts, what a person wrote, what a rule answered,
 * what a task reported) is read as evidence. What the model wants to pass on
 * (the arguments of a task, a message to the person) is read as a claim. A
 * claim that is not among the evidence is a value the model made up or worked
 * out by itself, and the loop turns it down.
 *
 * Dates come out as `date:2026-10-26` and amounts as `amount:1620.5`,
 * whatever way they were written. The forms are those of US English.
 *
 * Evidence is read widely and a claim narrowly. In evidence "yesterday" is a
 * date and any number may be an amount. In a claim only what is spelled out
 * counts: a full date or a month and day, a number given as a number, and in
 * running text an amount marked with "$".
 */

/** How a piece of data is read: as something seen, or as something the model wants to pass on. */
export type ValueRole = "evidence" | "claim";

/** `at` is when the data was written or said: "yesterday" and a date with no year are worked out from it. */
export type ValueReader = (thing: unknown, at: Date, role: ValueRole) => string[];

const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
const MONTH = "(january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sep|sept|oct|nov|dec)\\.?";
const monthOf = (word: string): number => MONTHS.findIndex((name) => name.startsWith(word.toLowerCase().replace(".", "").slice(0, 3))) + 1;

const pad = (n: number): string => String(n).padStart(2, "0");

function real(year: number, month: number, day: number): string | undefined {
  if (month < 1 || month > 12 || day < 1 || day > 31) return undefined;
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return undefined;
  return `${year}-${pad(month)}-${pad(day)}`;
}

const shift = (iso: string, days: number): string => new Date(Date.parse(`${iso}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);

/** Words that make the "1/2" after them a day and not a half. */
const DAY_WORD = "on|by|until|till|through|from|since|before|after|starting|beginning|ending|due|dated|born";
/** What a fraction in running text is cut into: "1/2", "2/3", "3/4", "9/10". */
const FRACTION_PARTS = [2, 3, 4, 5, 6, 8, 10];

/** The year that puts a month and day nearest to a given day. */
function nearest(month: number, day: number, today: string): string | undefined {
  const year = Number(today.slice(0, 4));
  const base = Date.parse(`${today}T00:00:00Z`);
  let best: string | undefined;
  for (const y of [year - 1, year, year + 1]) {
    const date = real(y, month, day);
    if (date && (best === undefined || Math.abs(Date.parse(`${date}T00:00:00Z`) - base) < Math.abs(Date.parse(`${best}T00:00:00Z`) - base))) best = date;
  }
  return best;
}

export function amount(n: number): string {
  return `amount:${String(Math.round(n * 100) / 100)}`;
}

/** A reader for dates and dollar amounts, with "today" taken in the given time zone. */
export function datesAndAmounts(timeZone: string): ValueReader {
  const dayIn = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" });
  const localDay = (at: Date): string => dayIn.format(at);

  function fromText(text: string, at: Date, role: ValueRole, out: Set<string>): void {
    const today = localDay(at);
    const add = (date: string | undefined): void => void (date && out.add(`date:${date}`));
    let rest = text;
    /** Take every match out of the text once read, so a shorter form does not read part of it again. */
    const take = (pattern: RegExp, read: (match: RegExpExecArray) => void): void => {
      rest = rest.replace(pattern, (...found) => {
        read(found.slice(0, -2) as unknown as RegExpExecArray);
        return " ";
      });
    };

    // A full timestamp names an instant: its date is the day it was where the person is.
    take(/\b\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2})\b/g, (m) => {
      const instant = new Date(m[0]!);
      if (!Number.isNaN(instant.getTime())) add(localDay(instant));
    });
    take(/\b(\d{4})-(\d{2})-(\d{2})\b/g, (m) => add(real(Number(m[1]), Number(m[2]), Number(m[3]))));
    take(/\b(\d{1,2})\/(\d{1,2})\/(\d{4}|\d{2})\b/g, (m) => add(real(m[3]!.length === 2 ? 2000 + Number(m[3]) : Number(m[3]), Number(m[1]), Number(m[2]))));
    take(new RegExp(`\\b${MONTH}\\s+(\\d{1,2})(?:st|nd|rd|th)?,?\\s+(\\d{4})\\b`, "gi"), (m) => add(real(Number(m[3]), monthOf(m[1]!), Number(m[2]))));
    take(new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+(?:of\\s+)?${MONTH},?\\s+(\\d{4})\\b`, "gi"), (m) => add(real(Number(m[3]), monthOf(m[2]!), Number(m[1]))));
    // No year given: the nearest such day.
    take(new RegExp(`\\b${MONTH}\\s+(\\d{1,2})(?:st|nd|rd|th)?\\b`, "gi"), (m) => add(nearest(monthOf(m[1]!), Number(m[2]), today)));
    take(new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+(?:of\\s+)?${MONTH}(?![a-z])`, "gi"), (m) => add(nearest(monthOf(m[2]!), Number(m[1]), today)));
    if (role === "evidence") {
      take(/\b(\d{1,2})\/(\d{1,2})\b/g, (m) => add(nearest(Number(m[1]), Number(m[2]), today)));
    } else {
      // In a claim, "12/31" is a date all the same. Only what reads as a plain fraction ("1/2", "3/4") is let be, unless a word before it says it is a day.
      take(new RegExp(`(?:\\b(${DAY_WORD})\\s+)?\\b(\\d{1,2})\\/(\\d{1,2})\\b`, "gi"), (m) => {
        const [first, second] = [Number(m[2]), Number(m[3])];
        const fraction = first < second && FRACTION_PARTS.includes(second);
        if (m[1] || !fraction) add(nearest(first, second, today));
      });
    }
    if (role === "evidence") {
      if (/\b(today|tonight|this (morning|afternoon|evening))\b/i.test(rest)) add(today);
      if (/\byesterday\b/i.test(rest)) add(shift(today, -1));
      if (/\btomorrow\b/i.test(rest)) add(shift(today, 1));
    }
    // What is left after the dates: in evidence any number may be an amount; in a claim only one marked with "$".
    for (const m of rest.matchAll(role === "evidence" ? /(?<![\w.])\$?\s?(\d[\d,]*(?:\.\d+)?)(?![\w]|\.\d)/g : /\$\s?(\d[\d,]*(?:\.\d{1,2})?)/g)) {
      const n = Number(m[1]!.replace(/,/g, ""));
      if (Number.isFinite(n)) out.add(amount(n));
    }
  }

  function walk(thing: unknown, at: Date, role: ValueRole, out: Set<string>): void {
    if (typeof thing === "string") fromText(thing, at, role, out);
    else if (typeof thing === "number") {
      // A number given as a number is an amount, whoever gives it.
      if (Number.isFinite(thing)) out.add(amount(thing));
    } else if (Array.isArray(thing)) for (const item of thing) walk(item, at, role, out);
    else if (thing && typeof thing === "object") for (const item of Object.values(thing)) walk(item, at, role, out);
  }

  return (thing, at, role) => {
    const out = new Set<string>();
    walk(thing, at, role, out);
    return [...out];
  };
}

/** A value as a person would read it: `date:2026-10-26` becomes `the date 2026-10-26`. */
export function sayValue(value: string): string {
  const at = value.indexOf(":");
  return at < 0 ? value : `the ${value.slice(0, at)} ${value.slice(at + 1)}`;
}

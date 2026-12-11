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

import { datesIn } from "@claire/dates";

/** How a piece of data is read: as something seen, or as something the model wants to pass on. */
export type ValueRole = "evidence" | "claim";

/** `at` is when the data was written or said: "yesterday" and a date with no year are worked out from it. */
export type ValueReader = (thing: unknown, at: Date, role: ValueRole) => string[];

export function amount(n: number): string {
  return `amount:${String(Math.round(n * 100) / 100)}`;
}

/** A reader for dates and dollar amounts, with "today" taken in the given time zone. */
export function datesAndAmounts(timeZone: string): ValueReader {
  function fromText(text: string, at: Date, role: ValueRole, out: Set<string>): void {
    // The dates are read by the one reader the knowledge store also uses, so the two agree on what "yesterday" names.
    const { found, rest } = datesIn(text, { at, timeZone, relativeWords: role === "evidence", fractions: role === "evidence" ? "dates" : "let_be" });
    for (const one of found) out.add(`date:${one.date}`);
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

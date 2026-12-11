/**
 * A finding: one thing research says the law holds, with the page it rests on
 * and the words on that page.
 *
 * A model reads the pages and writes the finding. Code decides whether it is
 * kept: `checkFinding` holds each one against the saved copy of its source.
 * A finding whose quote is not in the copy, or whose number is not in its
 * quote, is refused, with the reason, so the model can put it right while the
 * page is still in front of it. Nothing a model wrote from memory gets past.
 */
import type { IsoDate, Unit } from "@claire/leave-rules";
import { holdsQuote, isGovernmentHost, type SavedSource } from "./source.ts";

export const UNITS: readonly Unit[] = ["days", "weeks", "months", "usd", "ratio", "count"];

export interface Finding {
  /** Counted from 1 within a run. */
  n: number;
  /** `figure`: a number in the law. `principle`: what the law does, in plain words. */
  kind: "figure" | "principle";
  /** The question this answers, when it was asked for by id. */
  answers?: string;
  /** A few words naming the thing: "DI waiting period". */
  topic: string;
  /** What the law says, in one or two plain sentences. */
  statement: string;
  /** For a figure. A ratio is written as a share of 1: 70 percent is 0.7. */
  value?: number;
  unit?: Unit;
  /** The day it holds from, when the source says. */
  effectiveFrom?: IsoDate;
  /** What to look up: "Unemployment Insurance Code 2627(b)". */
  cite: string;
  /** `statute`: the law or regulation itself. `agency`: what the agency that runs the program publishes. */
  level: "statute" | "agency";
  /** Why the page can be relied on: who publishes it. The model's own judgment, kept for a reviewer. */
  authority: string;
  /** The saved copy the quote is from. */
  source: string;
  /** The words relied on, as the page has them. */
  quote: string;
  url: string;
  host: string;
  /** Whether the host's name ends in `.gov`. When false, a reviewer should look at who the publisher is. */
  governmentHost: boolean;
  /** The helper that read the page and recorded this. Left out when the session's own agent did. */
  by?: string;
}

const WORDS: Record<string, number> = {
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19,
  twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90,
};

/** Every number a piece of text states, in digits ("1,765.00", "70") or in words ("seven", "forty-nine"). */
export function numbersIn(text: string): number[] {
  const found: number[] = [];
  for (const match of text.matchAll(/\d[\d,]*(?:\.\d+)?/g)) {
    const value = Number(match[0].replace(/,/g, ""));
    if (Number.isFinite(value)) found.push(value);
  }
  const words = text.toLowerCase().match(/[a-z]+(?:-[a-z]+)?/g) ?? [];
  for (const word of words) {
    const [tens, ones] = word.split("-");
    if (ones === undefined) {
      if (tens! in WORDS) found.push(WORDS[tens!]!);
    } else if (tens! in WORDS && ones in WORDS && WORDS[tens!]! >= 20 && WORDS[ones]! < 10) {
      found.push(WORDS[tens!]! + WORDS[ones]!);
    } else {
      for (const part of [tens!, ones]) if (part in WORDS) found.push(WORDS[part]!);
    }
  }
  return found;
}

const near = (a: number, b: number): boolean => Math.abs(a - b) < 1e-9;

/** Whether a quote states a figure's value. A ratio may stand in the quote as a percentage. */
export function statesValue(quote: string, value: number, unit: Unit | undefined): boolean {
  const stated = numbersIn(quote);
  if (stated.some((n) => near(n, value))) return true;
  return unit === "ratio" && stated.some((n) => near(n / 100, value));
}

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const text = (value: unknown): string => (typeof value === "string" ? value.trim() : "");

export type FindingCheck = { ok: true; finding: Omit<Finding, "n"> } | { ok: false; problems: string[] };

/**
 * Hold what a model handed in against the saved copy of its source. `source`
 * gives the copy for an id, or nothing when no such copy was saved.
 */
export function checkFinding(input: Record<string, unknown>, source: (id: string) => { meta: SavedSource; text: string } | undefined): FindingCheck {
  const problems: string[] = [];
  const kind = input.kind === "figure" || input.kind === "principle" ? input.kind : undefined;
  if (!kind) problems.push('kind must be "figure" or "principle".');
  const topic = text(input.topic);
  const statement = text(input.statement);
  const cite = text(input.cite);
  const authority = text(input.authority);
  const quote = text(input.quote);
  if (!topic) problems.push("topic is empty.");
  if (!statement) problems.push("statement is empty.");
  if (!cite) problems.push("cite is empty: name the section of the law, or the agency page or form.");
  if (!authority) problems.push("authority is empty: say who publishes the page, and why that makes it official.");
  const level = input.level === "statute" || input.level === "agency" ? input.level : undefined;
  if (!level) problems.push('level must be "statute" (the law or regulation itself) or "agency" (what the agency that runs the program publishes).');
  const effectiveFrom = text(input.effectiveFrom) || undefined;
  if (effectiveFrom && !DAY.test(effectiveFrom)) problems.push("effectiveFrom must be a day written YYYY-MM-DD. Leave it out when the page gives no day.");

  const value = typeof input.value === "number" && Number.isFinite(input.value) ? input.value : undefined;
  const unit = UNITS.includes(input.unit as Unit) ? (input.unit as Unit) : undefined;
  if (kind === "figure") {
    if (value === undefined) problems.push("A figure needs a value, as a number.");
    if (!unit) problems.push(`A figure needs a unit: ${UNITS.join(", ")}.`);
  }

  const copy = source(text(input.source));
  if (!copy) problems.push(`There is no saved source "${text(input.source)}". Call save_source on the page first and use the id it gives.`);
  if (!quote) problems.push("quote is empty.");
  else if (quote.length < 12) problems.push("The quote is too short to stand by itself. Copy the whole sentence.");
  else if (copy && !holdsQuote(copy.text, quote)) problems.push("The quote is not in the saved page. Copy the words exactly as the page has them, from one passage, and change nothing.");
  if (kind === "figure" && value !== undefined && quote && !statesValue(quote, value, unit)) {
    problems.push(`The quote does not state ${value}. Quote the sentence that gives the number. If the page gives no such number, this is not a figure the page supports.`);
  }

  if (problems.length > 0 || !kind || !level || !copy) return { ok: false, problems };
  return {
    ok: true,
    finding: {
      kind,
      answers: text(input.answers) || undefined,
      topic,
      statement,
      value: kind === "figure" ? value : undefined,
      unit: kind === "figure" ? unit : undefined,
      effectiveFrom,
      cite,
      level,
      authority,
      source: copy.meta.id,
      quote,
      url: copy.meta.url,
      host: copy.meta.host,
      governmentHost: isGovernmentHost(copy.meta.host),
    },
  };
}

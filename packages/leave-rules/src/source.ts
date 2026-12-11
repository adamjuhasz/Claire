/**
 * Where a rule comes from, and how far it can be trusted.
 *
 * Truth flows one way: the real world, then these records, then a gym. A gym
 * uses the rules and is never a source for them.
 */

/** A calendar day, `YYYY-MM-DD`, with no time zone. */
export type IsoDate = string;

/**
 * - `statute`: the law or regulation itself.
 * - `agency`: what the agency publishes: form instructions, guides, its pages.
 * - `observed`: seen on the real site or a real notice, with the date.
 * - `inferred`: our own reading or arithmetic. A to-do: confirm it or drop it.
 * - `simulator`: made up so a gym has something to run on.
 */
export type SourceLevel = "statute" | "agency" | "observed" | "inferred" | "simulator";

/** Strongest first. */
export const SOURCE_LEVELS: readonly SourceLevel[] = ["statute", "agency", "observed", "inferred", "simulator"];

/** A real filing may rest on these and no others. */
export const FILING_LEVELS: readonly SourceLevel[] = ["statute", "agency", "observed"];

export interface Source {
  level: SourceLevel;
  /** What to look up: "CUIC 2652", "DE 2501 Rev. 82, instructions". */
  cite: string;
  url?: string;
  /** The words relied on, as the source has them. */
  quote?: string;
  /** Where a copy of the source is kept in the repository, when one is: the quote can then be checked against it. */
  file?: string;
  /** The last day someone read the source and found it to say this. */
  checkedOn: IsoDate;
  /** The specialist who reviewed this record. Left out until one has. */
  reviewedBy?: string;
  /** What is still open about it. */
  note?: string;
}

export function goodForFiling(level: SourceLevel): boolean {
  return FILING_LEVELS.includes(level);
}

/** The weaker of two levels: a conclusion is only as good as the weakest thing under it. */
export function weaker(a: SourceLevel, b: SourceLevel): SourceLevel {
  return SOURCE_LEVELS.indexOf(a) >= SOURCE_LEVELS.indexOf(b) ? a : b;
}

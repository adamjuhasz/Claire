/**
 * A rule: logic that turns facts about a case into one answer.
 *
 * A rule never guesses. It decides, or names the facts it lacks, or hands the
 * case to a person. A decision carries the ids of everything it stood on and
 * the weakest source among them, so a caller can refuse to act on a guess.
 */
import { NoValueInForce, sourceOn, valueOn, type Param } from "./param.ts";
import { weaker, type IsoDate, type Source, type SourceLevel } from "./source.ts";

export type Decision<T> =
  | {
      status: "decided";
      value: T;
      /** The rule, then every figure it read. */
      because: string[];
      /** The weakest source among them. */
      standing: SourceLevel;
      /** The day whose law was applied. */
      asOf: IsoDate;
    }
  | { status: "needs"; missing: string[] }
  | { status: "review"; why: string };

/** Reads a figure as it stood on the day the rule is deciding for. */
export type Figures = <T>(param: Param<T>) => T;

/** What a rule's logic returns when it cannot decide. */
export class Undecided {
  constructor(readonly decision: Exclude<Decision<never>, { status: "decided" }>) {}
}

/** The rule lacks these facts. */
export function needs(...missing: string[]): Undecided {
  return new Undecided({ status: "needs", missing });
}

/** The case is outside what the rule can settle. A person has to look. */
export function review(why: string): Undecided {
  return new Undecided({ status: "review", why });
}

export interface Rule<In extends object, Out> {
  /** Jurisdiction and program first: "us-ca.di.filing-window". */
  id: string;
  program: string;
  label: string;
  source: Source;
  /** The facts it cannot do without. Missing ones are reported, never assumed. */
  needs: Array<keyof In & string>;
  /** The day whose law applies: for most rules, the day the claim begins. */
  asOf: (facts: In) => IsoDate | undefined;
  /** The logic, by the day it came into force, oldest first. The newest one on or before `asOf` runs. */
  versions: Array<{ from: IsoDate; decide: (facts: In, figure: Figures) => Out | Undecided }>;
  /** The answer in plain words, built from the figures so the two cannot drift apart. */
  explain: (out: Out, figure: Figures) => string;
  /** Worked examples, the agency's own where there are any. They run as tests. */
  cases: Array<{ name: string; facts: Partial<In>; expect: Out | { status: "needs"; missing: string[] } | { status: "review" }; source?: Source }>;
}

/** Lets a rule be written with its types inferred. */
export function rule<In extends object, Out>(definition: Rule<In, Out>): Rule<In, Out> {
  return definition;
}

function isMissing(value: unknown): boolean {
  return value === undefined || value === null || value === "";
}

/** Run a rule on what is known about a case. */
export function decide<In extends object, Out>(r: Rule<In, Out>, facts: Partial<In>): Decision<Out> {
  const missing = r.needs.filter((key) => isMissing(facts[key]));
  if (missing.length > 0) return { status: "needs", missing };
  const whole = facts as In;
  const asOf = r.asOf(whole);
  if (asOf === undefined) return { status: "review", why: `${r.id}: no day to apply the law for` };
  let version: Rule<In, Out>["versions"][number] | undefined;
  for (const candidate of r.versions) if (candidate.from <= asOf) version = candidate;
  if (!version) return { status: "review", why: `${r.id}: no version of this rule was in force on ${asOf}` };

  const read: string[] = [];
  let standing = r.source.level;
  const figure: Figures = (param) => {
    const value = valueOn(param, asOf);
    if (!read.includes(param.id)) read.push(param.id);
    standing = weaker(standing, sourceOn(param, asOf).level);
    return value;
  };
  try {
    const out = version.decide(whole, figure);
    if (out instanceof Undecided) return out.decision;
    return { status: "decided", value: out, because: [r.id, ...read], standing, asOf };
  } catch (error) {
    // A figure with no value for that day is a gap in the records, not a reason to guess.
    if (error instanceof NoValueInForce) return { status: "review", why: `${r.id}: ${error.message}` };
    throw error;
  }
}

/** The plain-words answer for a decided case, with the figures of the day it was decided for. */
export function explain<In extends object, Out>(r: Rule<In, Out>, decision: Extract<Decision<Out>, { status: "decided" }>): string {
  return r.explain(decision.value, (param) => valueOn(param, decision.asOf));
}

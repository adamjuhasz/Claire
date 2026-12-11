/**
 * A figure in the law: a rate, a cap, a number of days. Every one is a record
 * of its own, with the days it held from, so a new year's amount is a new row
 * and a claim that began last year still computes under last year's row.
 */
import type { IsoDate, Source } from "./source.ts";

export type Unit = "days" | "weeks" | "months" | "usd" | "ratio" | "count";

export interface Param<T = number> {
  /** Jurisdiction first: "us-ca.di.late-after-days". */
  id: string;
  label: string;
  unit: Unit;
  source: Source;
  /** Oldest first. A value holds from its day until the next row's day. `null` ends the figure. */
  values: Array<{ from: IsoDate; value: T | null; source?: Source }>;
}

/** A figure was asked for on a day it has no value for. */
export class NoValueInForce extends Error {
  constructor(
    readonly param: string,
    readonly day: IsoDate,
  ) {
    super(`${param} has no value in force on ${day}`);
  }
}

function rowOn<T>(param: Param<T>, day: IsoDate): Param<T>["values"][number] | undefined {
  let found: Param<T>["values"][number] | undefined;
  for (const row of param.values) if (row.from <= day) found = row;
  return found;
}

/** The figure as it stood on `day`. Throws `NoValueInForce` rather than guess. */
export function valueOn<T>(param: Param<T>, day: IsoDate): T {
  const row = rowOn(param, day);
  if (!row || row.value === null) throw new NoValueInForce(param.id, day);
  return row.value;
}

/** The source of the figure as it stood on `day`: the row's own, or else the figure's. */
export function sourceOn<T>(param: Param<T>, day: IsoDate): Source {
  return rowOn(param, day)?.source ?? param.source;
}

/** The newest value, for a caller with no date to ask about. Prefer `valueOn`. */
export function latest<T>(param: Param<T>): T {
  const row = param.values[param.values.length - 1];
  if (!row || row.value === null) throw new NoValueInForce(param.id, "the latest day");
  return row.value;
}

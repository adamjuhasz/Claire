import { calDate, parts, type CalDate } from "./dates.ts";

export interface BasePeriod {
  start: CalDate;
  end: CalDate;
  /** The four quarter keys, oldest first, e.g. `2024Q4`. */
  quarters: [string, string, string, string];
}

/** `2025Q3` for any date in July to September 2025. */
export function quarterKey(date: CalDate): string {
  const { year, month } = parts(date);
  return `${year}Q${Math.floor((month - 1) / 3) + 1}`;
}

function quarterStart(year: number, quarter: number): CalDate {
  return calDate(year, (quarter - 1) * 3 + 1, 1);
}

function quarterEnd(year: number, quarter: number): CalDate {
  const month = quarter * 3;
  const day = month === 3 || month === 12 ? 31 : 30;
  return calDate(year, month, day);
}

/**
 * Standard base period for a claim that begins on `claimStart`.
 *
 * The base period is the 12 months that end one full quarter before the quarter
 * the claim begins in:
 *
 *   claim begins Jan-Mar  -> 12 months ending last Sep 30
 *   claim begins Apr-Jun  -> 12 months ending last Dec 31
 *   claim begins Jul-Sep  -> 12 months ending last Mar 31
 *   claim begins Oct-Dec  -> 12 months ending last Jun 30
 *
 * Source: edd.ca.gov/en/disability/Calculating_DI_Benefit_Payment_Amounts
 * (example: Feb 14, 2026 uses Oct 1, 2024 to Sep 30, 2025).
 */
export function basePeriodFor(claimStart: CalDate): BasePeriod {
  const { year, month } = parts(claimStart);
  const claimQuarter = Math.floor((month - 1) / 3) + 1;
  // Index quarters from year 0 so we can step backwards across years.
  const claimIndex = year * 4 + (claimQuarter - 1);
  const lastIndex = claimIndex - 2; // skip the quarter right before the claim
  const firstIndex = lastIndex - 3;
  const quarters: string[] = [];
  for (let i = firstIndex; i <= lastIndex; i++) {
    quarters.push(`${Math.floor(i / 4)}Q${(i % 4) + 1}`);
  }
  return {
    start: quarterStart(Math.floor(firstIndex / 4), (firstIndex % 4) + 1),
    end: quarterEnd(Math.floor(lastIndex / 4), (lastIndex % 4) + 1),
    quarters: quarters as [string, string, string, string],
  };
}

/** Sum quarterly wage maps over a base period. */
export function basePeriodWages(
  basePeriod: BasePeriod,
  wageRecords: ReadonlyArray<Readonly<Record<string, number>>>,
): { byQuarter: [number, number, number, number]; total: number; highestQuarter: number } {
  const byQuarter = basePeriod.quarters.map((key) =>
    round2(wageRecords.reduce((sum, record) => sum + (record[key] ?? 0), 0)),
  ) as [number, number, number, number];
  return {
    byQuarter,
    total: round2(byQuarter.reduce((a, b) => a + b, 0)),
    highestQuarter: Math.max(...byQuarter),
  };
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

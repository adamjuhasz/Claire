import { parts, type CalDate } from "./dates.ts";

/**
 * Yearly numbers that set SDI benefit amounts. A claim keeps the numbers of
 * the year it begins in, including a PFL bonding claim that continues a
 * pregnancy DI claim.
 */
export interface BenefitYear {
  year: number;
  /** State average weekly wage. EDD does not print it; derived from its tables. */
  stateAverageWeeklyWage: number;
  maxWeeklyBenefit: number;
  /** Flat amount paid in the band between the 90% and 70% tiers (63% of SAWW per EDD's table). */
  middleBandBenefit: number;
  /** Worker contribution rate, as a fraction. */
  contributionRate: number;
}

/**
 * Sources: DE 2589 Rev. 17 (1-26), edd.ca.gov Contribution Rates and Benefit
 * Amounts, EDD news release 25-01. The formula below reproduces every row of
 * the 2026 DE 2589 table.
 */
export const BENEFIT_YEARS: Readonly<Record<number, BenefitYear>> = {
  2025: {
    year: 2025,
    stateAverageWeeklyWage: 1704,
    maxWeeklyBenefit: 1681,
    middleBandBenefit: 1074,
    contributionRate: 0.012,
  },
  2026: {
    year: 2026,
    stateAverageWeeklyWage: 1789,
    maxWeeklyBenefit: 1765,
    middleBandBenefit: 1127,
    contributionRate: 0.013,
  },
};

export const MIN_WEEKLY_BENEFIT = 50;
/** Highest-quarter wages below this pay the minimum. CUIC 2655(f). */
export const MIN_BENEFIT_WAGE_FLOOR = 722.5;
/** Total base period wages needed for a valid claim. CUIC 2652. */
export const MIN_BASE_PERIOD_WAGES = 300;
export const DI_MAX_WEEKS = 52;
export const PFL_MAX_WEEKS = 8;

export function benefitYearFor(claimStart: CalDate): BenefitYear {
  const { year } = parts(claimStart);
  const known = BENEFIT_YEARS[year];
  if (known) return known;
  const years = Object.keys(BENEFIT_YEARS).map(Number);
  const nearest = year < Math.min(...years) ? Math.min(...years) : Math.max(...years);
  return BENEFIT_YEARS[nearest] as BenefitYear;
}

export type BenefitTier = "minimum" | "ninety_percent" | "middle_band" | "seventy_percent" | "maximum";

export interface WeeklyBenefit {
  weekly: number;
  daily: number;
  tier: BenefitTier;
}

/**
 * Weekly benefit amount from highest-quarter wages (SB 951 formula, claims
 * beginning 2025 or later).
 *
 *   HQ < $722.50                      -> $50
 *   HQ <= 90% of state avg quarterly  -> 90% of HQ / 13, rounded up, but not
 *                                        more than 63% of state avg weekly wage
 *   above                             -> 70% of HQ / 13, rounded up, capped
 */
export function weeklyBenefit(highestQuarterWages: number, year: BenefitYear): WeeklyBenefit {
  const quarterly = year.stateAverageWeeklyWage * 13;
  let weekly: number;
  let tier: BenefitTier;
  if (highestQuarterWages < MIN_BENEFIT_WAGE_FLOOR) {
    weekly = MIN_WEEKLY_BENEFIT;
    tier = "minimum";
  } else if (highestQuarterWages <= 0.9 * quarterly + 1e-9) {
    // 90% of weekly wages, but never more than the flat middle-band amount.
    // Between 70% and 90% of the state average quarterly wage that flat amount
    // (63% of the state average weekly wage) is what everyone gets.
    const ninety = ceilDollars((0.9 * highestQuarterWages) / 13);
    if (ninety < year.middleBandBenefit) {
      weekly = ninety;
      tier = "ninety_percent";
    } else {
      weekly = year.middleBandBenefit;
      tier = "middle_band";
    }
  } else {
    weekly = ceilDollars((0.7 * highestQuarterWages) / 13);
    tier = "seventy_percent";
  }
  if (weekly >= year.maxWeeklyBenefit) {
    weekly = year.maxWeeklyBenefit;
    tier = "maximum";
  }
  return { weekly, daily: Math.round((weekly / 7) * 100) / 100, tier };
}

/** Round up to the next whole dollar, ignoring float noise. */
function ceilDollars(amount: number): number {
  return Math.ceil(Math.round(amount * 1e6) / 1e6);
}

export interface BenefitComputation {
  valid: boolean;
  /** Why the claim is not valid, when it is not. */
  invalidReason?: "insufficient_wages";
  weekly: number;
  daily: number;
  tier: BenefitTier;
  /** Most the claim can pay in total. */
  maxBenefit: number;
  highestQuarterWages: number;
  totalWages: number;
}

/**
 * Full computation for a claim: validity, weekly and daily amounts, and the
 * maximum benefit amount (DI: lesser of 52 weeks or total base period wages;
 * PFL: 8 weeks, also not more than total base period wages).
 */
export function computeBenefit(
  program: "DI" | "PFL",
  claimStart: CalDate,
  wages: { highestQuarter: number; total: number },
): BenefitComputation {
  const year = benefitYearFor(claimStart);
  const wba = weeklyBenefit(wages.highestQuarter, year);
  const weeks = program === "DI" ? DI_MAX_WEEKS : PFL_MAX_WEEKS;
  const valid = wages.total >= MIN_BASE_PERIOD_WAGES;
  return {
    valid,
    invalidReason: valid ? undefined : "insufficient_wages",
    weekly: valid ? wba.weekly : 0,
    daily: valid ? wba.daily : 0,
    tier: wba.tier,
    maxBenefit: valid ? Math.min(weeks * wba.weekly, Math.floor(wages.total)) : 0,
    highestQuarterWages: wages.highestQuarter,
    totalWages: wages.total,
  };
}

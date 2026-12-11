import { latest, valueOn, type Param } from "@claire/leave-rules";
import { parts, type CalDate } from "./dates.ts";
import { CONTRIBUTION_RATE, DI_MAX_WEEKS_PARAM, MAX_WEEKLY, MIDDLE_BAND_WEEKLY, MIN_BASE_WAGES, MIN_BENEFIT_WAGE, MIN_WEEKLY, PFL_MAX_WEEKS_PARAM, SEVENTY_TIER_ABOVE, STATE_AVERAGE_WEEKLY_WAGE } from "./params.ts";

/**
 * Yearly numbers that set SDI benefit amounts. A claim keeps the numbers of
 * the year it begins in, including a PFL bonding claim that continues a
 * pregnancy DI claim.
 */
export interface BenefitYear {
  year: number;
  /** State average weekly wage. EDD does not print it, and no amount is computed from it. */
  stateAverageWeeklyWage: number;
  maxWeeklyBenefit: number;
  /** Flat amount paid in the band between the 90% and 70% tiers. */
  middleBandBenefit: number;
  /** Highest-quarter wages above which the 70% tier applies. */
  seventyPercentTierAbove: number;
  /** Worker contribution rate, as a fraction. */
  contributionRate: number;
  /** The lowest weekly benefit. CUIC 2655(f). */
  minWeeklyBenefit: number;
  /** Highest-quarter wages below this pay the lowest weekly benefit. CUIC 2655(f). */
  minBenefitWageFloor: number;
}

/** The year's figures as they stand on its first day. They live in params.ts, each with its source. */
function yearFrom(year: number): BenefitYear {
  const day = `${year}-01-01`;
  return {
    year,
    stateAverageWeeklyWage: valueOn(STATE_AVERAGE_WEEKLY_WAGE, day),
    maxWeeklyBenefit: valueOn(MAX_WEEKLY, day),
    middleBandBenefit: valueOn(MIDDLE_BAND_WEEKLY, day),
    seventyPercentTierAbove: valueOn(SEVENTY_TIER_ABOVE, day),
    contributionRate: valueOn(CONTRIBUTION_RATE, day),
    minWeeklyBenefit: valueOn(MIN_WEEKLY, day),
    minBenefitWageFloor: valueOn(MIN_BENEFIT_WAGE, day),
  };
}

/** The years EDD has published amounts for: one per row of the weekly maximum. */
const YEARS = (MAX_WEEKLY as Param).values.filter((row) => row.value !== null).map((row) => Number(row.from.slice(0, 4)));

/** The formula below reproduces every row of the 2026 DE 2589 table. */
export const BENEFIT_YEARS: Readonly<Record<number, BenefitYear>> = Object.fromEntries(YEARS.map((year) => [year, yearFrom(year)]));

export const MIN_WEEKLY_BENEFIT = latest(MIN_WEEKLY);
/** Highest-quarter wages below this pay the minimum. CUIC 2655(f). */
export const MIN_BENEFIT_WAGE_FLOOR = latest(MIN_BENEFIT_WAGE);
/** Total base period wages needed for a valid claim. CUIC 2652. */
export const MIN_BASE_PERIOD_WAGES = latest(MIN_BASE_WAGES);
export const DI_MAX_WEEKS = latest(DI_MAX_WEEKS_PARAM);
export const PFL_MAX_WEEKS = latest(PFL_MAX_WEEKS_PARAM);

/** True when EDD has published amounts for the year this claim begins in. */
export function hasBenefitYear(claimStart: CalDate): boolean {
  return BENEFIT_YEARS[parts(claimStart).year] !== undefined;
}

/**
 * The figures for the year a claim begins in. For a year EDD has not published
 * yet, this gives the nearest year it has, which suits a gym and nothing else:
 * check `hasBenefitYear` before telling a real person an amount.
 */
export function benefitYearFor(claimStart: CalDate): BenefitYear {
  const { year } = parts(claimStart);
  const known = BENEFIT_YEARS[year];
  if (known) return known;
  const nearest = year < Math.min(...YEARS) ? Math.min(...YEARS) : Math.max(...YEARS);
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
  let weekly: number;
  let tier: BenefitTier;
  // The floor and the lowest benefit are the year's own, like the other figures: a later change must not reach back to an older claim.
  if (highestQuarterWages < year.minBenefitWageFloor) {
    weekly = year.minWeeklyBenefit;
    tier = "minimum";
  } else if (highestQuarterWages <= year.seventyPercentTierAbove + 1e-9) {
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

import { addDays, addMonths, daysBetween, type CalDate } from "./dates.ts";

/** DI: days before benefits become payable. */
export const DI_WAITING_PERIOD_DAYS = 7;
/** DI: EDD asks claimants to wait until this many days after the disability begins. */
export const DI_EARLIEST_FILING_DAY = 9;
/** DI: a claim filed more than this many days after the disability begins is late. */
export const DI_LATE_AFTER_DAYS = 49;
/** PFL: a claim filed more than this many days after leave begins is late. */
export const PFL_LATE_AFTER_DAYS = 41;
/** Bonding leave must fall within this many months of the birth or placement. */
export const BONDING_WINDOW_MONTHS = 12;
/** Typical certified recovery after a vaginal delivery, in weeks. */
export const POSTPARTUM_WEEKS_VAGINAL = 6;
/** Typical certified recovery after a cesarean delivery, in weeks. */
export const POSTPARTUM_WEEKS_CESAREAN = 8;
/** Typical start of pregnancy disability before the due date, in weeks. */
export const PRENATAL_WEEKS = 4;
/** A second DI application inside this many days triggers the "We Found a Past Claim" alert. */
export const DUPLICATE_ALERT_DAYS = 60;
/** Days a claimant has to appeal a determination. */
export const APPEAL_DAYS = 30;

export type FilingTiming = "before_start" | "early" | "on_time" | "late";

export interface FilingWindow {
  timing: FilingTiming;
  /** Days from the start date to the filing date. Negative when filed before it. */
  daysAfterStart: number;
  /** Days past the deadline, when late. */
  lateDays: number;
  earliest: CalDate;
  latest: CalDate;
}

/**
 * Where a DI filing date falls. Filing before day 9 is allowed by the site but
 * EDD warns it "could cause delays"; filing after day 49 loses benefits for the
 * late days unless EDD accepts the reason.
 */
export function diFilingWindow(disabilityStart: CalDate, filedOn: CalDate): FilingWindow {
  const days = daysBetween(disabilityStart, filedOn);
  let timing: FilingTiming;
  if (days < 0) timing = "before_start";
  else if (days < DI_EARLIEST_FILING_DAY) timing = "early";
  else if (days <= DI_LATE_AFTER_DAYS) timing = "on_time";
  else timing = "late";
  return {
    timing,
    daysAfterStart: days,
    lateDays: Math.max(0, days - DI_LATE_AFTER_DAYS),
    earliest: addDays(disabilityStart, DI_EARLIEST_FILING_DAY),
    latest: addDays(disabilityStart, DI_LATE_AFTER_DAYS),
  };
}

/** PFL may be filed from the first day of leave through day 41. */
export function pflFilingWindow(leaveStart: CalDate, filedOn: CalDate): FilingWindow {
  const days = daysBetween(leaveStart, filedOn);
  let timing: FilingTiming;
  if (days < 0) timing = "before_start";
  else if (days <= PFL_LATE_AFTER_DAYS) timing = "on_time";
  else timing = "late";
  return {
    timing,
    daysAfterStart: days,
    lateDays: Math.max(0, days - PFL_LATE_AFTER_DAYS),
    earliest: leaveStart,
    latest: addDays(leaveStart, PFL_LATE_AFTER_DAYS),
  };
}

/** First day DI benefits are payable: the eighth day of the claim. */
export function firstPayableDay(claimStart: CalDate): CalDate {
  return addDays(claimStart, DI_WAITING_PERIOD_DAYS);
}

/** Last day bonding benefits can be paid for a child born or placed on `eventDate`. */
export function bondingDeadline(eventDate: CalDate): CalDate {
  return addDays(addMonths(eventDate, BONDING_WINDOW_MONTHS), -1);
}

/** The usual certified pregnancy disability period around a delivery date. */
export function typicalPregnancyPeriod(
  deliveryDate: CalDate,
  delivery: "vaginal" | "cesarean",
): { start: CalDate; end: CalDate } {
  const weeks = delivery === "cesarean" ? POSTPARTUM_WEEKS_CESAREAN : POSTPARTUM_WEEKS_VAGINAL;
  return {
    start: addDays(deliveryDate, -PRENATAL_WEEKS * 7),
    end: addDays(deliveryDate, weeks * 7 - 1),
  };
}

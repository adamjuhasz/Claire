import { latest, valueOn } from "@claire/leave-rules";
import { addDays, addMonths, daysBetween, type CalDate } from "./dates.ts";
import { APPEAL, BONDING_WINDOW, DI_EARLIEST_FILING, DI_LATE_AFTER, DI_WAITING_PERIOD, DUPLICATE_ALERT, PFL_LATE_AFTER, POSTPARTUM_CESAREAN, POSTPARTUM_VAGINAL, PRENATAL } from "./params.ts";

/*
 * The figures below live in params.ts, each with its source and the days it
 * held from. These names give the newest value, for code with no date to ask
 * about. The functions in this file read the value for the claim's own day.
 */

/** DI: days before benefits become payable. */
export const DI_WAITING_PERIOD_DAYS = latest(DI_WAITING_PERIOD);
/** DI: EDD asks claimants to wait until this many days after the disability begins. */
export const DI_EARLIEST_FILING_DAY = latest(DI_EARLIEST_FILING);
/** DI: a claim filed more than this many days after the disability begins is late. */
export const DI_LATE_AFTER_DAYS = latest(DI_LATE_AFTER);
/** PFL: a claim filed more than this many days after leave begins is late. */
export const PFL_LATE_AFTER_DAYS = latest(PFL_LATE_AFTER);
/** Bonding leave must fall within this many months of the birth or placement. */
export const BONDING_WINDOW_MONTHS = latest(BONDING_WINDOW);
/** Typical certified recovery after a vaginal delivery, in weeks. */
export const POSTPARTUM_WEEKS_VAGINAL = latest(POSTPARTUM_VAGINAL);
/** Typical certified recovery after a cesarean delivery, in weeks. */
export const POSTPARTUM_WEEKS_CESAREAN = latest(POSTPARTUM_CESAREAN);
/** Typical start of pregnancy disability before the due date, in weeks. */
export const PRENATAL_WEEKS = latest(PRENATAL);
/** A second DI application inside this many days triggers the "We Found a Past Claim" alert. */
export const DUPLICATE_ALERT_DAYS = latest(DUPLICATE_ALERT);
/** Days a claimant has to appeal a determination. */
export const APPEAL_DAYS = latest(APPEAL);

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
  const earliestDay = valueOn(DI_EARLIEST_FILING, disabilityStart);
  const lateAfter = valueOn(DI_LATE_AFTER, disabilityStart);
  const days = daysBetween(disabilityStart, filedOn);
  let timing: FilingTiming;
  if (days < 0) timing = "before_start";
  else if (days < earliestDay) timing = "early";
  else if (days <= lateAfter) timing = "on_time";
  else timing = "late";
  return {
    timing,
    daysAfterStart: days,
    lateDays: Math.max(0, days - lateAfter),
    earliest: addDays(disabilityStart, earliestDay),
    latest: addDays(disabilityStart, lateAfter),
  };
}

/** PFL may be filed from the first day of leave through day 41. */
export function pflFilingWindow(leaveStart: CalDate, filedOn: CalDate): FilingWindow {
  const lateAfter = valueOn(PFL_LATE_AFTER, leaveStart);
  const days = daysBetween(leaveStart, filedOn);
  let timing: FilingTiming;
  if (days < 0) timing = "before_start";
  else if (days <= lateAfter) timing = "on_time";
  else timing = "late";
  return {
    timing,
    daysAfterStart: days,
    lateDays: Math.max(0, days - lateAfter),
    earliest: leaveStart,
    latest: addDays(leaveStart, lateAfter),
  };
}

/** First day DI benefits are payable: the eighth day of the claim. */
export function firstPayableDay(claimStart: CalDate): CalDate {
  return addDays(claimStart, valueOn(DI_WAITING_PERIOD, claimStart));
}

/** Last day bonding benefits can be paid for a child born or placed on `eventDate`. */
export function bondingDeadline(eventDate: CalDate): CalDate {
  return addDays(addMonths(eventDate, valueOn(BONDING_WINDOW, eventDate)), -1);
}

/** The usual certified pregnancy disability period around a delivery date. */
export function typicalPregnancyPeriod(
  deliveryDate: CalDate,
  delivery: "vaginal" | "cesarean",
): { start: CalDate; end: CalDate } {
  const weeks = valueOn(delivery === "cesarean" ? POSTPARTUM_CESAREAN : POSTPARTUM_VAGINAL, deliveryDate);
  return {
    start: addDays(deliveryDate, -valueOn(PRENATAL, deliveryDate) * 7),
    end: addDays(deliveryDate, weeks * 7 - 1),
  };
}

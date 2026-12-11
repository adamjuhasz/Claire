/**
 * California's rules as records: what each decides, the source it rests on,
 * and worked examples that run as tests.
 *
 * Each rule reads its figures through `figure`, so its answer names every
 * figure it used and carries the weakest source among them. The arithmetic is
 * the same code the plain functions in this package use.
 */
import { needs, review, rule, type Figures, type Source } from "@claire/leave-rules";
import { weeklyBenefit, type BenefitTier, type BenefitYear } from "./benefits.ts";
import { addDays, addMonths, isCalDate, parts, type CalDate } from "./dates.ts";
import {
  APPEAL,
  BONDING_WINDOW,
  CONTRIBUTION_RATE,
  DI_EARLIEST_FILING,
  DI_LATE_AFTER,
  DI_WAITING_PERIOD,
  MAX_WEEKLY,
  MIDDLE_BAND_WEEKLY,
  MIN_BASE_WAGES,
  MIN_BENEFIT_WAGE,
  MIN_WEEKLY,
  PFL_LATE_AFTER,
  POSTPARTUM_CESAREAN,
  POSTPARTUM_VAGINAL,
  PRENATAL,
  SEVENTY_TIER_ABOVE,
  STATE_AVERAGE_WEEKLY_WAGE,
} from "./params.ts";

const CHECKED = "2026-12-09";
const EDD = "https://edd.ca.gov/en/disability";
const agency = (cite: string, url: string, note?: string): Source => ({ level: "agency", cite, url, note, checkedOn: CHECKED });

const day = (value: CalDate | undefined): CalDate | undefined => (isCalDate(value) ? value : undefined);
const long = (date: CalDate): string => new Intl.DateTimeFormat("en-US", { timeZone: "UTC", year: "numeric", month: "long", day: "numeric" }).format(new Date(`${date}T00:00:00Z`));

export interface Window {
  earliest: CalDate;
  latest: CalDate;
}

/** When to file a DI claim. */
export const DI_FILING_WINDOW = rule<{ disabilityStart: CalDate }, Window>({
  id: "us-ca.di.filing-window",
  program: "us-ca.di",
  label: "The days on which EDD wants a DI claim filed",
  source: agency("DE 2501 Rev. 82 instructions; EDD, DI claim process", `${EDD}/DI_Claim_Process/`, "The first day is advice, the last is a deadline: a later claim loses its late days unless EDD accepts the reason."),
  needs: ["disabilityStart"],
  asOf: (facts) => day(facts.disabilityStart),
  versions: [{ from: "2025-01-01", decide: ({ disabilityStart }, figure) => ({ earliest: addDays(disabilityStart, figure(DI_EARLIEST_FILING)), latest: addDays(disabilityStart, figure(DI_LATE_AFTER)) }) }],
  explain: (out, figure) => `File the Disability Insurance claim from ${long(out.earliest)} to ${long(out.latest)}: no earlier than ${figure(DI_EARLIEST_FILING)} days and no later than ${figure(DI_LATE_AFTER)} days after the disability begins.`,
  cases: [
    { name: "disability begins 3 March 2026", facts: { disabilityStart: "2026-03-03" }, expect: { earliest: "2026-03-12", latest: "2026-04-21" } },
    { name: "the day the disability began is not known", facts: {}, expect: { status: "needs", missing: ["disabilityStart"] } },
  ],
});

/** The first day a DI claim pays for. */
export const DI_FIRST_PAYABLE_DAY = rule<{ claimStart: CalDate }, CalDate>({
  id: "us-ca.di.first-payable-day",
  program: "us-ca.di",
  label: "The first day a DI claim pays for",
  source: agency("EDD, DI claim process; CUIC 2627(b)", `${EDD}/DI_Claim_Process/`),
  needs: ["claimStart"],
  asOf: (facts) => day(facts.claimStart),
  versions: [{ from: "2025-01-01", decide: ({ claimStart }, figure) => addDays(claimStart, figure(DI_WAITING_PERIOD)) }],
  explain: (out, figure) => `The first ${figure(DI_WAITING_PERIOD)} days are an unpaid waiting period. Benefits are payable from ${long(out)}.`,
  cases: [{ name: "claim begins 3 March 2026", facts: { claimStart: "2026-03-03" }, expect: "2026-03-10" }],
});

/** When to file a PFL claim. */
export const PFL_FILING_WINDOW = rule<{ leaveStart: CalDate }, Window>({
  id: "us-ca.pfl.filing-window",
  program: "us-ca.pfl",
  label: "The days on which a PFL claim can be filed on time",
  source: { level: "statute", cite: "CUIC 3301(e); 22 CCR 2706-6(b)", url: "https://california.public.law/codes/unemployment_insurance_code_section_3301", checkedOn: CHECKED },
  needs: ["leaveStart"],
  asOf: (facts) => day(facts.leaveStart),
  versions: [{ from: "2025-01-01", decide: ({ leaveStart }, figure) => ({ earliest: leaveStart, latest: addDays(leaveStart, figure(PFL_LATE_AFTER)) }) }],
  explain: (out, figure) => `File the Paid Family Leave claim from ${long(out.earliest)} to ${long(out.latest)}: from the first day of leave, and no later than ${figure(PFL_LATE_AFTER)} days after it.`,
  cases: [{ name: "leave begins 3 March 2026", facts: { leaveStart: "2026-03-03" }, expect: { earliest: "2026-03-03", latest: "2026-04-13" } }],
});

/** The last day bonding leave can be paid for. */
export const BONDING_LAST_DAY = rule<{ childArrived: CalDate }, CalDate>({
  id: "us-ca.pfl.bonding-last-day",
  program: "us-ca.pfl",
  label: "The last day bonding leave can be paid for",
  source: agency("EDD, Am I eligible for PFL benefits", `${EDD}/Am_I_Eligible_for_PFL_Benefits/`, "EDD says 12 months after the birth or placement. Counting the last day as the day before the anniversary is our reading."),
  needs: ["childArrived"],
  asOf: (facts) => day(facts.childArrived),
  versions: [{ from: "2025-01-01", decide: ({ childArrived }, figure) => addDays(addMonths(childArrived, figure(BONDING_WINDOW)), -1) }],
  explain: (out, figure) => `Bonding leave must be taken within ${figure(BONDING_WINDOW)} months of the birth or placement: by ${long(out)}.`,
  cases: [{ name: "child born 26 October 2026", facts: { childArrived: "2026-10-26" }, expect: "2027-10-25" }],
});

/** How long a pregnancy disability usually runs. The doctor's certificate sets the real dates. */
export const USUAL_PREGNANCY_PERIOD = rule<{ deliveryDate: CalDate; deliveryType: "vaginal" | "cesarean" }, { start: CalDate; end: CalDate }>({
  id: "us-ca.di.pregnancy.usual-period",
  program: "us-ca.di",
  label: "The usual pregnancy disability period around a delivery",
  source: agency("EDD, Pregnancy leave", `${EDD}/pregnancy-leave/`, "A usual length, good for telling a person what to expect. EDD pays for the period the doctor certifies, which can differ."),
  needs: ["deliveryDate", "deliveryType"],
  asOf: (facts) => day(facts.deliveryDate),
  versions: [
    {
      from: "2025-01-01",
      decide: ({ deliveryDate, deliveryType }, figure) => {
        if (deliveryType !== "vaginal" && deliveryType !== "cesarean") return needs("deliveryType");
        const weeks = figure(deliveryType === "cesarean" ? POSTPARTUM_CESAREAN : POSTPARTUM_VAGINAL);
        return { start: addDays(deliveryDate, -figure(PRENATAL) * 7), end: addDays(deliveryDate, weeks * 7 - 1) };
      },
    },
  ],
  explain: (out) => `Disability for this delivery usually runs from ${long(out.start)} to ${long(out.end)}. EDD sets the real end date from the doctor's certificate.`,
  cases: [
    { name: "vaginal delivery on 26 October 2026", facts: { deliveryDate: "2026-10-26", deliveryType: "vaginal" }, expect: { start: "2026-09-28", end: "2026-12-06" } },
    { name: "cesarean delivery on 26 October 2026", facts: { deliveryDate: "2026-10-26", deliveryType: "cesarean" }, expect: { start: "2026-09-28", end: "2026-12-20" } },
    { name: "how the baby was delivered is not known", facts: { deliveryDate: "2026-10-26" }, expect: { status: "needs", missing: ["deliveryType"] } },
  ],
});

/** The last day to appeal a notice. */
export const APPEAL_LAST_DAY = rule<{ noticeIssued: CalDate }, CalDate>({
  id: "us-ca.sdi.appeal-last-day",
  program: "us-ca.sdi",
  label: "The last day to appeal a notice",
  source: agency("EDD, Disability Insurance appeals", `${EDD}/appeals/`, "Counted from the date on the notice, not the day it arrived."),
  needs: ["noticeIssued"],
  asOf: (facts) => day(facts.noticeIssued),
  versions: [{ from: "2025-01-01", decide: ({ noticeIssued }, figure) => addDays(noticeIssued, figure(APPEAL)) }],
  explain: (out, figure) => `An appeal must be made within ${figure(APPEAL)} days of the date on the notice: by ${long(out)}.`,
  cases: [{ name: "notice dated 21 October 2026", facts: { noticeIssued: "2026-10-21" }, expect: "2026-11-20" }],
});

function yearFigures(claimStart: CalDate, figure: Figures): BenefitYear {
  return {
    year: parts(claimStart).year,
    // Read so the answer names it; no amount is computed from it.
    stateAverageWeeklyWage: 0,
    maxWeeklyBenefit: figure(MAX_WEEKLY),
    middleBandBenefit: figure(MIDDLE_BAND_WEEKLY),
    seventyPercentTierAbove: figure(SEVENTY_TIER_ABOVE),
    contributionRate: 0,
    // Read through the decision's reader, so the answer names them and takes them as they stood for this claim.
    minWeeklyBenefit: figure(MIN_WEEKLY),
    minBenefitWageFloor: figure(MIN_BENEFIT_WAGE),
  };
}

/** The weekly benefit amount, for DI and for PFL. */
export const WEEKLY_BENEFIT = rule<{ claimStart: CalDate; highestQuarterWages: number; basePeriodWages: number }, { weekly: number; daily: number; tier: BenefitTier }>({
  id: "us-ca.sdi.weekly-benefit",
  program: "us-ca.sdi",
  label: "The weekly benefit amount, from wages in the base period",
  source: {
    level: "statute",
    cite: "CUIC 2655(f) for DI; CUIC 3301(b)(2) for PFL; CUIC 2652",
    url: "https://california.public.law/codes/unemployment_insurance_code_section_2655",
    checkedOn: CHECKED,
    note: "Reproduces every row of DE 2589 Rev. 17 for 2026. Reductions (overpayments, support orders, part-time work) are not modeled.",
  },
  needs: ["claimStart", "highestQuarterWages", "basePeriodWages"],
  asOf: (facts) => day(facts.claimStart),
  versions: [
    {
      from: "2025-01-01",
      decide: ({ claimStart, highestQuarterWages, basePeriodWages }, figure) => {
        if (basePeriodWages < figure(MIN_BASE_WAGES)) return review(`base period wages of $${basePeriodWages} are under the $${figure(MIN_BASE_WAGES)} a valid claim needs`);
        return weeklyBenefit(highestQuarterWages, yearFigures(claimStart, figure));
      },
    },
  ],
  explain: (out) => `The weekly benefit amount is $${out.weekly}, which is $${out.daily.toFixed(2)} a day.`,
  cases: [
    { name: "2026, highest quarter $10,000", facts: { claimStart: "2026-11-02", highestQuarterWages: 10000, basePeriodWages: 40000 }, expect: { weekly: 693, daily: 99, tier: "ninety_percent" } },
    { name: "2026, highest quarter $18,000: the flat band", facts: { claimStart: "2026-11-02", highestQuarterWages: 18000, basePeriodWages: 72000 }, expect: { weekly: 1127, daily: 161, tier: "middle_band" } },
    { name: "2026, highest quarter $25,000", facts: { claimStart: "2026-11-02", highestQuarterWages: 25000, basePeriodWages: 100000 }, expect: { weekly: 1347, daily: 192.43, tier: "seventy_percent" } },
    { name: "2026, highest quarter $40,000: the maximum", facts: { claimStart: "2026-11-02", highestQuarterWages: 40000, basePeriodWages: 160000 }, expect: { weekly: 1765, daily: 252.14, tier: "maximum" } },
    { name: "2026, highest quarter $600: the minimum", facts: { claimStart: "2026-11-02", highestQuarterWages: 600, basePeriodWages: 600 }, expect: { weekly: 50, daily: 7.14, tier: "minimum" } },
    { name: "2025, highest quarter $18,000: that year's flat band", facts: { claimStart: "2025-06-02", highestQuarterWages: 18000, basePeriodWages: 72000 }, expect: { weekly: 1074, daily: 153.43, tier: "middle_band" } },
    { name: "base period wages under $300", facts: { claimStart: "2026-11-02", highestQuarterWages: 280, basePeriodWages: 280 }, expect: { status: "review" } },
    { name: "a claim that begins in 2027, before EDD has published that year's amounts", facts: { claimStart: "2027-01-04", highestQuarterWages: 18000, basePeriodWages: 72000 }, expect: { status: "review" } },
  ],
});

export const RULES = [DI_FILING_WINDOW, DI_FIRST_PAYABLE_DAY, PFL_FILING_WINDOW, BONDING_LAST_DAY, USUAL_PREGNANCY_PERIOD, APPEAL_LAST_DAY, WEEKLY_BENEFIT];

// Named here so the ledger lists them, though no rule above reads them.
void STATE_AVERAGE_WEEKLY_WAGE;
void CONTRIBUTION_RATE;

/**
 * Every figure in California's State Disability Insurance rules that this
 * project uses, each with the days it held from and the source it rests on.
 *
 * The rest of this package reads its numbers from here and nowhere else. When
 * EDD publishes a new year's amounts, add a row with its `from` day. A claim
 * that began before that day still computes under the older row.
 *
 * The sources were read on the day in `checkedOn` and are quoted in
 * gyms/edd/docs/research/04_rules_reference.md. No specialist has reviewed
 * them yet, so no record names one in `reviewedBy`.
 */
import type { Param, Source } from "@claire/leave-rules";

const CHECKED = "2026-12-09";
const EDD = "https://edd.ca.gov/en/disability";
const CUIC = "https://california.public.law/codes/unemployment_insurance_code_section_";

const statute = (cite: string, url: string, quote?: string, note?: string): Source => ({ level: "statute", cite, url, quote, note, checkedOn: CHECKED });
const agency = (cite: string, url: string, quote?: string, note?: string): Source => ({ level: "agency", cite, url, quote, note, checkedOn: CHECKED });

/** Rows that have held since before any claim this project handles. */
const SINCE = "2025-01-01";

// ── Disability Insurance: timing ─────────────────────────────────────────

export const DI_WAITING_PERIOD = {
  id: "us-ca.di.waiting-period-days",
  label: "Days at the start of a DI claim that are not paid",
  unit: "days",
  source: agency("EDD, DI claim process; CUIC 2627(b); 22 CCR 2627(b)-1", "https://www.law.cornell.edu/regulations/california/22-CCR-2627-b-1", "The first seven days of your DI claim is a non-payable waiting period"),
  values: [{ from: SINCE, value: 7 }],
} satisfies Param;

export const DI_EARLIEST_FILING = {
  id: "us-ca.di.earliest-filing-day",
  label: "Days after the disability begins before EDD wants a DI claim filed",
  unit: "days",
  source: agency("DE 2501 Rev. 82 instructions; EDD, DI claim process", `${EDD}/DI_Claim_Process/`, "No earlier than nine days after your disability begins.", "EDD words this as advice to avoid delays, not as a bar. The site takes an earlier claim."),
  values: [{ from: SINCE, value: 9 }],
} satisfies Param;

export const DI_LATE_AFTER = {
  id: "us-ca.di.late-after-days",
  label: "Days after the disability begins after which a DI claim is late",
  unit: "days",
  source: agency("DE 2501 Rev. 82 instructions; EDD, DI claim process", `${EDD}/DI_Claim_Process/`, "No later than 49 days after your disability begins.", "We have EDD's instruction but could not find the 49 days in the statute or regulation text we reached."),
  values: [{ from: SINCE, value: 49 }],
} satisfies Param;

export const DI_MEDICAL_CERTIFICATE_DUE = {
  id: "us-ca.di.medical-certificate-due-days",
  label: "Days after the disability begins by which the doctor's certificate must reach EDD",
  unit: "days",
  source: agency("EDD, FAQ for physicians and practitioners", `${EDD}/faq_physicians-practitioners/`, "as soon as possible but no later than 49 days"),
  values: [{ from: SINCE, value: 49 }],
} satisfies Param;

export const DECISION = {
  id: "us-ca.sdi.decision-days",
  label: "Days EDD says it takes to process a DI or PFL claim",
  unit: "days",
  source: agency("EDD, DI claim process; EDD, PFL claim process", `${EDD}/DI_Claim_Process/`, "up to 14 days", "EDD's stated processing time, not a promise. Its PFL FAQ says about 14 business days."),
  values: [{ from: SINCE, value: 14 }],
} satisfies Param;

export const DI_MAX_WEEKS_PARAM = {
  id: "us-ca.di.max-weeks",
  label: "Most weeks a DI claim can pay",
  unit: "weeks",
  source: agency("EDD, Am I eligible for DI benefits; CUIC 2653", `${EDD}/Am_I_Eligible_for_DI_Benefits/`, "If eligible, you can get benefit payments for up to 52 weeks."),
  values: [{ from: SINCE, value: 52 }],
} satisfies Param;

export const DUPLICATE_ALERT = {
  id: "us-ca.di.duplicate-alert-days",
  label: "Days after one DI claim in which a second one brings up the past-claim alert",
  unit: "days",
  source: agency(
    "EDD tutorial, File Your Disability Claim Online (Nov 2026)",
    "https://edd.ca.gov/siteassets/files/disability/pdf/sdio-tutorial-claimant-file-your-disability-claim-online.pdf",
    "If you already filed a disability claim in the last 60 days you will see this alert screen.",
  ),
  values: [{ from: SINCE, value: 60 }],
} satisfies Param;

// ── Pregnancy ────────────────────────────────────────────────────────────

const PREGNANCY = agency("EDD, Pregnancy leave", `${EDD}/pregnancy-leave/`, "Natural birth: 6 weeks / Caesarean section: 8 weeks", "The usual length. The doctor's certificate sets the real one.");

export const PRENATAL = {
  id: "us-ca.di.pregnancy.prenatal-weeks",
  label: "Usual weeks of disability before the due date",
  unit: "weeks",
  source: { ...PREGNANCY, quote: "typically 4 weeks" },
  values: [{ from: SINCE, value: 4 }],
} satisfies Param;

export const POSTPARTUM_VAGINAL = {
  id: "us-ca.di.pregnancy.postpartum-weeks-vaginal",
  label: "Usual weeks of recovery after a vaginal delivery",
  unit: "weeks",
  source: PREGNANCY,
  values: [{ from: SINCE, value: 6 }],
} satisfies Param;

export const POSTPARTUM_CESAREAN = {
  id: "us-ca.di.pregnancy.postpartum-weeks-cesarean",
  label: "Usual weeks of recovery after a cesarean delivery",
  unit: "weeks",
  source: PREGNANCY,
  values: [{ from: SINCE, value: 8 }],
} satisfies Param;

// ── Paid Family Leave ────────────────────────────────────────────────────

export const PFL_LATE_AFTER = {
  id: "us-ca.pfl.late-after-days",
  label: "Days after family leave begins after which a PFL claim is late",
  unit: "days",
  source: statute("CUIC 3301(e); 22 CCR 2706-6(b)", `${CUIC}3301`, "not later than the 41st consecutive day following the first compensable day", "EDD may extend it on a showing of good cause."),
  values: [{ from: SINCE, value: 41 }],
} satisfies Param;

export const PFL_MAX_WEEKS_PARAM = {
  id: "us-ca.pfl.max-weeks",
  label: "Most weeks PFL pays in any 12 months",
  unit: "weeks",
  source: statute("CUIC 3301(d)", `${CUIC}3301`, undefined, "The 12 months are 365 days from the first day of a valid claim (CUIC 3302(p))."),
  values: [{ from: SINCE, value: 8 }],
} satisfies Param;

export const BONDING_WINDOW = {
  id: "us-ca.pfl.bonding-window-months",
  label: "Months after the birth or placement in which bonding leave must be taken",
  unit: "months",
  source: agency("EDD, Am I eligible for PFL benefits", `${EDD}/Am_I_Eligible_for_PFL_Benefits/`, "Bonding claim benefits must be used within 12 months after the child's date of the birth or date they entered the family through foster or adoption."),
  values: [{ from: SINCE, value: 12 }],
} satisfies Param;

// ── Both programs ────────────────────────────────────────────────────────

export const APPEAL = {
  id: "us-ca.sdi.appeal-days",
  label: "Days from a notice to appeal it",
  unit: "days",
  source: agency("EDD, Disability Insurance appeals", `${EDD}/appeals/`, "within 30 days of the date your notice was issued", "A late appeal needs reasons, and a judge decides whether they are good cause."),
  values: [{ from: SINCE, value: 30 }],
} satisfies Param;

// ── Amounts ──────────────────────────────────────────────────────────────

const SB951 = statute("CUIC 2655(f)", `${CUIC}2655`, "less than $722.50, then fifty dollars ($50)", "For periods that begin on or after 1 January 2025. PFL uses the same formula under CUIC 3301(b)(2).");

export const MIN_WEEKLY = {
  id: "us-ca.sdi.min-weekly-benefit",
  label: "Lowest weekly benefit",
  unit: "usd",
  source: SB951,
  values: [{ from: SINCE, value: 50 }],
} satisfies Param;

export const MIN_BENEFIT_WAGE = {
  id: "us-ca.sdi.min-benefit-wage-floor",
  label: "Highest-quarter wages below which the lowest weekly benefit is paid",
  unit: "usd",
  source: SB951,
  values: [{ from: SINCE, value: 722.5 }],
} satisfies Param;

export const MIN_BASE_WAGES = {
  id: "us-ca.sdi.min-base-period-wages",
  label: "Base period wages needed for a valid claim",
  unit: "usd",
  source: statute(
    "CUIC 2652",
    `${CUIC}2652`,
    "An individual cannot establish a valid claim unless he has during his disability base period been paid wages for employment by employers of not less than three hundred dollars ($300).",
    "EDD's own benefit table words the test as highest-quarter wages under $300. We follow the statute: wages of the whole base period.",
  ),
  values: [{ from: SINCE, value: 300 }],
} satisfies Param;

/** EDD sets these amounts each January. Until it publishes a year's, that year has none: nothing carries over. */
const NOT_YET_PUBLISHED = { from: "2027-01-01", value: null };

const TABLE_2026 = agency("DE 2589 Rev. 17 (1-26); EDD, Calculating DI benefit payment amounts", `${EDD}/Calculating_DI_Benefit_Payment_Amounts/`);
const TABLE_2025 = agency("EDD news release 25-01; EDD, Calculating DI benefit payment amounts", `${EDD}/Calculating_DI_Benefit_Payment_Amounts/`);

export const MAX_WEEKLY = {
  id: "us-ca.sdi.max-weekly-benefit",
  label: "Highest weekly benefit, by the year the claim begins",
  unit: "usd",
  source: TABLE_2026,
  values: [
    { from: "2025-01-01", value: 1681, source: TABLE_2025 },
    { from: "2026-01-01", value: 1765 },
    NOT_YET_PUBLISHED,
  ],
} satisfies Param;

export const MIDDLE_BAND_WEEKLY = {
  id: "us-ca.sdi.middle-band-weekly-benefit",
  label: "Flat weekly benefit between the 90% tier and the 70% tier",
  unit: "usd",
  source: { ...TABLE_2026, note: "The statute puts it at 63% of the state average weekly wage, rounded up. That gives $1,128 for 2026, and EDD's table pays $1,127. We follow the table." },
  values: [
    { from: "2025-01-01", value: 1074, source: TABLE_2025 },
    { from: "2026-01-01", value: 1127 },
    NOT_YET_PUBLISHED,
  ],
} satisfies Param;

export const SEVENTY_TIER_ABOVE = {
  id: "us-ca.sdi.seventy-percent-tier-above",
  label: "Highest-quarter wages above which the 70% tier applies (90% of the state average quarterly wage)",
  unit: "usd",
  source: { ...TABLE_2026, note: "Read from the row of EDD's table where the 70% tier starts. The statute words it as a share of the state average quarterly wage." },
  values: [
    { from: "2025-01-01", value: 19936.8, source: { ...TABLE_2025, note: "EDD gave this as a yearly income, $79,747.20. This is that figure divided by four." } },
    { from: "2026-01-01", value: 20931.3 },
    NOT_YET_PUBLISHED,
  ],
} satisfies Param;

export const STATE_AVERAGE_WEEKLY_WAGE = {
  id: "us-ca.sdi.state-average-weekly-wage",
  label: "State average weekly wage",
  unit: "usd",
  source: {
    level: "inferred",
    cite: "Worked back from EDD's table: the top of the 90% tier, divided by 0.7 and by 13",
    checkedOn: CHECKED,
    note: "EDD does not print this figure. No amount is computed from it: the formula reads the tier limits EDD does print. Kept for reference until a published value replaces it.",
  },
  values: [
    { from: "2025-01-01", value: 1704 },
    { from: "2026-01-01", value: 1789 },
    NOT_YET_PUBLISHED,
  ],
} satisfies Param;

export const CONTRIBUTION_RATE = {
  id: "us-ca.sdi.contribution-rate",
  label: "Share of wages a worker pays into SDI",
  unit: "ratio",
  source: agency("EDD, January 2026 Disability Insurance Fund forecast", "https://edd.ca.gov/siteassets/files/unemployment/pdf/january-2026-di-fund-forecast.pdf", "1.2 percent in 2025, 1.3 percent in 2026"),
  values: [
    { from: "2025-01-01", value: 0.012 },
    { from: "2026-01-01", value: 0.013 },
    NOT_YET_PUBLISHED,
  ],
} satisfies Param;

export const PARAMS = [
  DI_WAITING_PERIOD,
  DI_EARLIEST_FILING,
  DI_LATE_AFTER,
  DI_MEDICAL_CERTIFICATE_DUE,
  DECISION,
  DI_MAX_WEEKS_PARAM,
  DUPLICATE_ALERT,
  PRENATAL,
  POSTPARTUM_VAGINAL,
  POSTPARTUM_CESAREAN,
  PFL_LATE_AFTER,
  PFL_MAX_WEEKS_PARAM,
  BONDING_WINDOW,
  APPEAL,
  MIN_WEEKLY,
  MIN_BENEFIT_WAGE,
  MIN_BASE_WAGES,
  MAX_WEEKLY,
  MIDDLE_BAND_WEEKLY,
  SEVENTY_TIER_ABOVE,
  STATE_AVERAGE_WEEKLY_WAGE,
  CONTRIBUTION_RATE,
] satisfies Param[];

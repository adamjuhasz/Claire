import { readFileSync } from "node:fs";
import { decide, explain, ledgerMarkdown, notForFiling, problems } from "@claire/leave-rules";
import { describe, expect, it } from "vitest";
import {
  APPEAL_LAST_DAY,
  BONDING_LAST_DAY,
  CALIFORNIA_SDI,
  DI_FILING_WINDOW,
  DI_FIRST_PAYABLE_DAY,
  PFL_FILING_WINDOW,
  USUAL_PREGNANCY_PERIOD,
  WEEKLY_BENEFIT,
  hasBenefitYear,
  typicalPregnancyPeriod,
  BENEFIT_YEARS,
  addDays,
  addMonths,
  basePeriodFor,
  basePeriodWages,
  bondingDeadline,
  computeBenefit,
  daysBetween,
  diFilingWindow,
  firstPayableDay,
  formatClaimId,
  isReceiptNumber,
  isRoutingNumber,
  isValidSsn,
  pacificDate,
  parseUsDate,
  pflFilingWindow,
  weeklyBenefit,
  type BenefitYear,
} from "../src/index.ts";

const y2026 = BENEFIT_YEARS[2026] as BenefitYear;
const y2025 = BENEFIT_YEARS[2025] as BenefitYear;

describe("dates", () => {
  it("parses the site's MM/DD/YYYY form and rejects impossible dates", () => {
    expect(parseUsDate("02/29/2024")).toBe("2024-02-29");
    expect(parseUsDate("02/29/2026")).toBeUndefined();
    expect(parseUsDate("13/01/2026")).toBeUndefined();
    expect(parseUsDate("2026-01-01")).toBeUndefined();
  });

  it("does day and month math across year ends", () => {
    expect(addDays("2025-12-28", 7)).toBe("2026-01-04");
    expect(daysBetween("2026-03-03", "2026-04-21")).toBe(49);
    expect(addMonths("2026-01-31", 1)).toBe("2026-02-28");
  });

  it("uses the California calendar day", () => {
    expect(pacificDate(new Date("2026-03-03T05:00:00Z"))).toBe("2026-03-02");
    expect(pacificDate(new Date("2026-03-03T09:00:00Z"))).toBe("2026-03-03");
  });
});

describe("base period", () => {
  it("matches EDD's published examples", () => {
    expect(basePeriodFor("2026-02-14")).toMatchObject({ start: "2024-10-01", end: "2025-09-30" });
    expect(basePeriodFor("2026-06-20")).toMatchObject({ start: "2025-01-01", end: "2025-12-31" });
    expect(basePeriodFor("2026-09-27")).toMatchObject({ start: "2025-04-01", end: "2026-03-31" });
    expect(basePeriodFor("2026-11-02")).toMatchObject({ start: "2025-07-01", end: "2026-06-30" });
  });

  it("lists the four quarters oldest first", () => {
    expect(basePeriodFor("2026-02-14").quarters).toEqual(["2024Q4", "2025Q1", "2025Q2", "2025Q3"]);
  });

  it("sums wages from several employers", () => {
    const bp = basePeriodFor("2026-06-20");
    const wages = basePeriodWages(bp, [
      { "2025Q1": 10000, "2025Q2": 12000, "2026Q1": 99999 },
      { "2025Q2": 3000.5 },
    ]);
    expect(wages.byQuarter).toEqual([10000, 15000.5, 0, 0]);
    expect(wages.total).toBe(25000.5);
    expect(wages.highestQuarter).toBe(15000.5);
  });
});

describe("weekly benefit amount", () => {
  const table = JSON.parse(
    readFileSync(new URL("./fixtures/de2589-2026.json", import.meta.url), "utf8"),
  ) as { rows: [number, number | null, number][] };

  it("reproduces every row of the 2026 DE 2589 table", () => {
    expect(table.rows.length).toBeGreaterThan(1700);
    const wrong: string[] = [];
    for (const [from, to, expected] of table.rows) {
      const probes = to === null ? [from, from + 5000] : [from, (from + to) / 2, to];
      for (const wages of probes) {
        // The table's first row starts at $75; the formula has no lower bound.
        const got = weeklyBenefit(wages, y2026).weekly;
        if (got !== expected) wrong.push(`${wages} -> ${got}, table says ${expected}`);
      }
    }
    expect(wrong).toEqual([]);
  });

  it("gives the worked examples", () => {
    expect(weeklyBenefit(10_000, y2026)).toMatchObject({ weekly: 693, daily: 99, tier: "ninety_percent" });
    expect(weeklyBenefit(18_000, y2026)).toMatchObject({ weekly: 1127, tier: "middle_band" });
    expect(weeklyBenefit(25_000, y2026)).toMatchObject({ weekly: 1347, tier: "seventy_percent" });
    expect(weeklyBenefit(40_000, y2026)).toMatchObject({ weekly: 1765, tier: "maximum" });
    expect(weeklyBenefit(600, y2026)).toMatchObject({ weekly: 50, tier: "minimum" });
    expect(weeklyBenefit(18_000, y2025).weekly).toBe(1074);
    expect(weeklyBenefit(50_000, y2025).weekly).toBe(1681);
  });

  it("caps the maximum benefit amount by weeks and by base period wages", () => {
    expect(computeBenefit("DI", "2026-03-03", { highestQuarter: 40_000, total: 160_000 }).maxBenefit).toBe(91_780);
    expect(computeBenefit("PFL", "2026-03-03", { highestQuarter: 40_000, total: 160_000 }).maxBenefit).toBe(14_120);
    // One good quarter only: 52 weeks would pay more than was earned.
    expect(computeBenefit("DI", "2026-03-03", { highestQuarter: 10_000, total: 10_000 }).maxBenefit).toBe(10_000);
  });

  it("needs $300 in the base period", () => {
    expect(computeBenefit("DI", "2026-03-03", { highestQuarter: 280, total: 280 })).toMatchObject({
      valid: false,
      invalidReason: "insufficient_wages",
    });
    expect(computeBenefit("DI", "2026-03-03", { highestQuarter: 200, total: 320 })).toMatchObject({
      valid: true,
      weekly: 50,
    });
  });
});

describe("filing windows", () => {
  it("classifies DI filings", () => {
    expect(diFilingWindow("2026-03-03", "2026-03-01").timing).toBe("before_start");
    expect(diFilingWindow("2026-03-03", "2026-03-05").timing).toBe("early");
    expect(diFilingWindow("2026-03-03", "2026-03-12").timing).toBe("on_time");
    expect(diFilingWindow("2026-03-03", "2026-04-21")).toMatchObject({ timing: "on_time", latest: "2026-04-21" });
    expect(diFilingWindow("2026-03-03", "2026-04-25")).toMatchObject({ timing: "late", lateDays: 4 });
  });

  it("classifies PFL filings", () => {
    expect(pflFilingWindow("2026-03-03", "2026-03-02").timing).toBe("before_start");
    expect(pflFilingWindow("2026-03-03", "2026-03-03").timing).toBe("on_time");
    expect(pflFilingWindow("2026-03-03", "2026-04-13").timing).toBe("on_time");
    expect(pflFilingWindow("2026-03-03", "2026-04-14")).toMatchObject({ timing: "late", lateDays: 1 });
  });

  it("knows the waiting period and bonding deadline", () => {
    expect(firstPayableDay("2026-03-03")).toBe("2026-03-10");
    expect(bondingDeadline("2026-03-03")).toBe("2027-03-02");
  });
});

describe("identifiers", () => {
  it("checks SSNs structurally", () => {
    expect(isValidSsn("123-45-6789")).toBe(true);
    expect(isValidSsn("000-45-6789")).toBe(false);
    expect(isValidSsn("912-45-6789")).toBe(false);
    expect(isValidSsn("123-00-6789")).toBe(false);
    expect(isValidSsn("12345678")).toBe(false);
  });

  it("checks receipt numbers, claim IDs and routing numbers", () => {
    expect(isReceiptNumber("R100000000035048")).toBe(true);
    expect(isReceiptNumber("R1000000123456789")).toBe(false);
    expect(formatClaimId("DI", "1000027802")).toBe("DI-1000-027-802");
    expect(formatClaimId("PFL", "1000027806")).toBe("PF-1000-027-806");
    expect(isRoutingNumber("121000358")).toBe(true);
    expect(isRoutingNumber("121000359")).toBe(false);
  });
});

describe("the rule records", () => {
  it("hold up: every id, date and source is in order, and every worked example comes out as written", () => {
    expect(problems(CALIFORNIA_SDI)).toEqual([]);
  });

  it("name the one figure a real filing may not rest on, and no amount is computed from it", () => {
    expect(notForFiling(CALIFORNIA_SDI).map((line) => line.id)).toEqual(["us-ca.sdi.state-average-weekly-wage"]);
    const benefit = decide(WEEKLY_BENEFIT, { claimStart: "2026-11-02", highestQuarterWages: 18000, basePeriodWages: 72000 });
    // The formula is statute, but the year's amounts come from EDD's table, so the answer stands at agency level.
    expect(benefit).toMatchObject({ status: "decided", standing: "agency" });
    if (benefit.status === "decided") expect(benefit.because).not.toContain("us-ca.sdi.state-average-weekly-wage");
  });

  it("name the lowest benefit and its wage floor among what the weekly amount stood on, read as they stood for the claim", () => {
    const low = decide(WEEKLY_BENEFIT, { claimStart: "2026-11-02", highestQuarterWages: 600, basePeriodWages: 600 });
    expect(low).toMatchObject({ status: "decided", value: { weekly: 50, tier: "minimum" } });
    if (low.status === "decided") expect(low.because).toEqual(expect.arrayContaining(["us-ca.sdi.min-weekly-benefit", "us-ca.sdi.min-benefit-wage-floor"]));
    // The plain function takes them from the year it is given, not from whatever is newest on file.
    expect(weeklyBenefit(700, { ...y2026, minBenefitWageFloor: 650, minWeeklyBenefit: 60 })).toMatchObject({ weekly: 49, tier: "ninety_percent" });
    expect(weeklyBenefit(600, { ...y2026, minBenefitWageFloor: 650, minWeeklyBenefit: 60 })).toMatchObject({ weekly: 60, tier: "minimum" });
  });

  it("give the same answers as the plain functions, with what each answer stood on", () => {
    const window = decide(DI_FILING_WINDOW, { disabilityStart: "2026-11-02" });
    const plain = diFilingWindow("2026-11-02", "2026-11-12");
    expect(window).toEqual({
      status: "decided",
      value: { earliest: plain.earliest, latest: plain.latest },
      because: ["us-ca.di.filing-window", "us-ca.di.earliest-filing-day", "us-ca.di.late-after-days"],
      standing: "agency",
      asOf: "2026-11-02",
    });
    if (window.status === "decided") expect(explain(DI_FILING_WINDOW, window)).toBe("File the Disability Insurance claim from November 11, 2026 to December 21, 2026: no earlier than 9 days and no later than 49 days after the disability begins.");

    expect(decide(DI_FIRST_PAYABLE_DAY, { claimStart: "2026-11-02" })).toMatchObject({ value: firstPayableDay("2026-11-02") });
    const pfl = pflFilingWindow("2026-12-21", "2026-12-21");
    expect(decide(PFL_FILING_WINDOW, { leaveStart: "2026-12-21" })).toMatchObject({ value: { earliest: pfl.earliest, latest: pfl.latest }, standing: "statute" });
    expect(decide(BONDING_LAST_DAY, { childArrived: "2026-10-26" })).toMatchObject({ value: bondingDeadline("2026-10-26") });
    expect(decide(USUAL_PREGNANCY_PERIOD, { deliveryDate: "2026-10-26", deliveryType: "cesarean" })).toMatchObject({ value: typicalPregnancyPeriod("2026-10-26", "cesarean") });
    expect(decide(APPEAL_LAST_DAY, { noticeIssued: "2026-10-21" })).toMatchObject({ value: "2026-11-20" });
    const wba = computeBenefit("DI", "2026-11-02", { highestQuarter: 25000, total: 100000 });
    expect(decide(WEEKLY_BENEFIT, { claimStart: "2026-11-02", highestQuarterWages: 25000, basePeriodWages: 100000 })).toMatchObject({ value: { weekly: wba.weekly, daily: wba.daily, tier: wba.tier } });
  });

  it("do not carry one year's amounts into the next", () => {
    // EDD has not published 2027's amounts. A rule says so. The plain function still gives the nearest year, for the gym.
    expect(decide(WEEKLY_BENEFIT, { claimStart: "2027-01-04", highestQuarterWages: 18000, basePeriodWages: 72000 })).toEqual({ status: "review", why: "us-ca.sdi.weekly-benefit: us-ca.sdi.max-weekly-benefit has no value in force on 2027-01-04" });
    expect(hasBenefitYear("2026-11-02")).toBe(true);
    expect(hasBenefitYear("2027-01-04")).toBe(false);
    expect(computeBenefit("DI", "2027-01-04", { highestQuarter: 18000, total: 72000 }).weekly).toBe(1127);
  });

  it("are what RULES.md shows a reviewer", () => {
    const written = readFileSync(new URL("../RULES.md", import.meta.url), "utf8");
    expect(written, "RULES.md is out of date. Run: pnpm --filter @claire/edd-rules ledger").toBe(ledgerMarkdown(CALIFORNIA_SDI, "pnpm --filter @claire/edd-rules ledger"));
  });
});

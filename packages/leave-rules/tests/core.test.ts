import { describe, expect, it } from "vitest";
import { decide, explain, latest, ledger, ledgerMarkdown, needs, NoValueInForce, notForFiling, problems, review, rule, sourceOn, valueOn, weaker, type Param, type RulePack, type Source } from "../src/index.ts";

const agency: Source = { level: "agency", cite: "Agency guide, page 2", checkedOn: "2026-12-01" };
const guess: Source = { level: "inferred", cite: "Our reading of the guide", checkedOn: "2026-12-01" };

const lateAfter: Param = {
  id: "xx.late-after-days",
  label: "Days until a claim is late",
  unit: "days",
  source: agency,
  values: [
    { from: "2025-01-01", value: 30 },
    { from: "2026-07-01", value: 45 },
  ],
};
const cap: Param = {
  id: "xx.weekly-cap",
  label: "Weekly cap",
  unit: "usd",
  source: agency,
  values: [
    { from: "2026-01-01", value: 900 },
    { from: "2027-01-01", value: null },
  ],
};
const grace: Param = { id: "xx.grace-days", label: "Days of grace", unit: "days", source: guess, values: [{ from: "2025-01-01", value: 2 }] };

const addDays = (day: string, days: number): string => new Date(Date.parse(`${day}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);

const deadline = rule<{ start: string; hardship?: boolean }, string>({
  id: "xx.deadline",
  program: "xx",
  label: "The last day to file",
  source: agency,
  needs: ["start"],
  asOf: (facts) => facts.start,
  versions: [
    { from: "2025-01-01", decide: ({ start }, figure) => addDays(start, figure(lateAfter)) },
    // From 2026 a hardship adds days of grace, which is our own reading.
    { from: "2026-01-01", decide: ({ start, hardship }, figure) => (start.endsWith("-02-29") ? review("leap day: ask a person") : addDays(start, figure(lateAfter) + (hardship ? figure(grace) : 0))) },
  ],
  explain: (out, figure) => `File by ${out}, within ${figure(lateAfter)} days.`,
  cases: [
    { name: "2025", facts: { start: "2025-03-01" }, expect: "2025-03-31" },
    { name: "after the figure changed", facts: { start: "2026-08-01" }, expect: "2026-09-15" },
    { name: "no start day", facts: {}, expect: { status: "needs", missing: ["start"] } },
  ],
});

const capped = rule<{ start: string; wage: number }, number>({
  id: "xx.weekly",
  program: "xx",
  label: "Weekly pay",
  source: agency,
  needs: ["start", "wage"],
  asOf: (facts) => facts.start,
  versions: [{ from: "2026-01-01", decide: ({ wage }, figure) => (wage < 0 ? needs("wage") : Math.min(wage, figure(cap))) }],
  explain: (out) => `$${out} a week.`,
  cases: [{ name: "over the cap", facts: { start: "2026-05-01", wage: 1200 }, expect: 900 }],
});

const pack: RulePack = { id: "xx", name: "Example", params: [lateAfter, cap, grace], rules: [deadline, capped] };

describe("a figure", () => {
  it("gives the value in force on a day, and its source", () => {
    expect(valueOn(lateAfter, "2026-06-30")).toBe(30);
    expect(valueOn(lateAfter, "2026-07-01")).toBe(45);
    expect(latest(lateAfter)).toBe(45);
    expect(sourceOn(lateAfter, "2026-07-01")).toBe(agency);
  });

  it("refuses a day it has no value for, before its first row or after it ended", () => {
    expect(() => valueOn(lateAfter, "2024-12-31")).toThrow(NoValueInForce);
    expect(valueOn(cap, "2026-12-31")).toBe(900);
    expect(() => valueOn(cap, "2027-01-01")).toThrow(NoValueInForce);
  });
});

describe("a rule", () => {
  it("decides, and says what it stood on", () => {
    const got = decide(deadline, { start: "2026-08-01" });
    expect(got).toEqual({ status: "decided", value: "2026-09-15", because: ["xx.deadline", "xx.late-after-days"], standing: "agency", asOf: "2026-08-01" });
    if (got.status === "decided") expect(explain(deadline, got)).toBe("File by 2026-09-15, within 45 days.");
  });

  it("is only as strong as the weakest figure it read", () => {
    const got = decide(deadline, { start: "2026-08-01", hardship: true });
    expect(got).toMatchObject({ status: "decided", value: "2026-09-17", because: ["xx.deadline", "xx.late-after-days", "xx.grace-days"], standing: "inferred" });
    expect(weaker("statute", "observed")).toBe("observed");
  });

  it("names the facts it lacks, and never assumes them", () => {
    expect(decide(deadline, {})).toEqual({ status: "needs", missing: ["start"] });
    expect(decide(capped, { start: "2026-05-01", wage: -1 })).toEqual({ status: "needs", missing: ["wage"] });
  });

  it("runs the logic that was in force on the case's day", () => {
    // The 2025 logic knows nothing of hardship.
    expect(decide(deadline, { start: "2025-03-01", hardship: true })).toMatchObject({ value: "2025-03-31", standing: "agency" });
  });

  it("hands a case to a person when it cannot settle it", () => {
    expect(decide(deadline, { start: "2028-02-29" })).toEqual({ status: "review", why: "leap day: ask a person" });
    // Before any version of the rule, and on a day a figure has no value for.
    expect(decide(deadline, { start: "2024-06-01" })).toMatchObject({ status: "review" });
    expect(decide(capped, { start: "2027-02-01", wage: 500 })).toEqual({ status: "review", why: "xx.weekly: xx.weekly-cap has no value in force on 2027-02-01" });
  });
});

describe("a pack", () => {
  it("passes when ids, dates, sources and worked examples all hold", () => {
    expect(problems(pack)).toEqual([]);
  });

  it("reports a worked example that does not come out as written, and other faults", () => {
    const wrong = rule({ ...deadline, id: "xx.wrong", cases: [{ name: "off by one", facts: { start: "2025-03-01" }, expect: "2025-04-01" }] });
    const unsourced: Param = { ...grace, id: "xx.unsourced", source: { ...guess, cite: " ", checkedOn: "last week" } };
    const unordered: Param = { ...lateAfter, id: "xx.unordered", values: [...lateAfter.values].reverse() };
    expect(problems({ ...pack, params: [...pack.params, unsourced, unordered, grace], rules: [...pack.rules, wrong] })).toEqual([
      "xx.unsourced: the source has no citation",
      "xx.unsourced: checkedOn should be a day written YYYY-MM-DD",
      "xx.unordered: values are not in date order at 2025-01-01",
      "xx.grace-days: used twice",
      'xx.wrong, "off by one": expected "2025-04-01", got "2025-03-31"',
    ]);
  });

  it("lists every record for review, and the ones a real filing may not rest on", () => {
    expect(ledger(pack).map((line) => [line.id, line.kind, line.level, line.goodForFiling])).toEqual([
      ["xx.late-after-days", "figure", "agency", true],
      ["xx.weekly-cap", "figure", "agency", true],
      ["xx.grace-days", "figure", "inferred", false],
      ["xx.deadline", "rule", "agency", true],
      ["xx.weekly", "rule", "agency", true],
    ]);
    expect(notForFiling(pack).map((line) => line.id)).toEqual(["xx.grace-days"]);
    const text = ledgerMarkdown(pack);
    expect(text).toContain("Not yet good for a real filing (1): `xx.grace-days`.");
    expect(text).toContain("| `xx.late-after-days` | Days until a claim is late: 30 from 2025-01-01; 45 from 2026-07-01 | agency | Agency guide, page 2 |  | 2026-12-01 | nobody yet |  |");
  });
});

import { describe, expect, it } from "vitest";
import { checkOutcome, outcomes, outcomeText, reportSchema } from "../src/index.ts";

const spec = outcomes(
  {
    filed: { meaning: "The application was sent and the site showed a receipt.", required: ["receiptNumber"] },
    not_yet: { meaning: "The site will not take it before a date.", required: ["earliestDate"] },
  },
  {
    receiptNumber: { type: "string", description: "The receipt number shown after sending." },
    earliestDate: { type: "string", format: "date" },
    weeklyAmount: { type: "number" },
    messages: { type: "array", items: { type: "object", required: ["subject"], properties: { subject: { type: "string" }, receivedOn: { type: "string", format: "date" }, actionRequired: { type: "boolean" } } } },
  },
);

describe("a task's report", () => {
  it("passes with a known status and what that status needs", () => {
    const check = checkOutcome(spec, { status: "filed", receiptNumber: "R1000000000012345", notes: "Sent.", weeklyAmount: 1620, earliestDate: "" });
    expect(check).toEqual({ ok: true, outcome: { status: "filed", notes: "Sent.", receiptNumber: "R1000000000012345", weeklyAmount: 1620 } });
  });

  it("names what is wrong, in words a model can act on", () => {
    const bad = (value: unknown) => {
      const check = checkOutcome(spec, value);
      return check.ok ? [] : check.problems;
    };
    expect(bad({ status: "done", notes: "x" })).toEqual(["status should be one of: filed, not_yet, missing_information, blocked"]);
    expect(bad({ status: "filed", notes: "x" })).toEqual(["status filed needs receiptNumber"]);
    expect(bad({ status: "filed", receiptNumber: "R1", notes: " " })).toEqual(["notes is missing"]);
    expect(bad({ status: "not_yet", earliestDate: "10/21/2026", notes: "x" })).toEqual(["earliestDate should be a date written YYYY-MM-DD, for example 2026-10-21"]);
    expect(bad({ status: "filed", receiptNumber: "R1", weeklyAmount: "1620", notes: "x" })).toEqual(["weeklyAmount should be a number, not string"]);
    expect(bad({ status: "filed", receiptNumber: "R1", reciept: "R1", notes: "x" })).toEqual(["reciept is not a field of this report"]);
    expect(bad({ status: "blocked", notes: "x", blockedReason: "tired" })).toEqual(["blockedReason should be one of: could_not_sign_in, site_error, site_refused, not_found, other"]);
    expect(bad({ status: "missing_information", notes: "x" })).toEqual(["status missing_information needs missing"]);
    expect(bad("filed")).toEqual(["the report should be an object"]);
  });

  it("checks lists of objects item by item", () => {
    const check = checkOutcome(spec, { status: "filed", receiptNumber: "R1", notes: "x", messages: [{ subject: "A", receivedOn: "2026-10-21", actionRequired: false }, { receivedOn: "soon", extra: 1 }] });
    expect(check).toEqual({ ok: false, problems: ["messages[1].subject is missing", "messages[1].receivedOn should be a date written YYYY-MM-DD, for example 2026-10-21"] });
  });

  it("gives a tool schema with every status explained and no field required but status and notes", () => {
    const schema = reportSchema(spec) as { properties: Record<string, { enum?: string[]; description?: string }>; required: string[] };
    expect(schema.properties.status!.enum).toEqual(["filed", "not_yet", "missing_information", "blocked"]);
    expect(schema.properties.status!.description).toMatch(/filed: The application was sent/);
    expect(schema.required).toEqual(["status", "notes"]);
    expect(Object.keys(schema.properties)).toEqual(["status", "receiptNumber", "earliestDate", "weeklyAmount", "messages", "missing", "blockedReason", "notes"]);
  });

  it("can be read as text", () => {
    expect(outcomeText({ status: "filed", notes: "Sent it.", receiptNumber: "R1", list: ["a"] })).toBe('Sent it.\nstatus: filed\nreceiptNumber: R1\nlist: ["a"]');
  });
});

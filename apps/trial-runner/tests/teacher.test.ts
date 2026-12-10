/** The teacher's parts that need no trial: what it is shown, how its answer is read, what happens when it gives none. */
import { fauxAssistantMessage, fauxProvider, fauxToolCall, type FauxResponseStep } from "@earendil-works/pi-ai";
import { createModels } from "@earendil-works/pi-ai/models";
import { describe, expect, it } from "vitest";
import { diffRecords, fieldKey, readReview, recordsOf, review, teacherMessage, worst, type TeacherInput } from "../src/teacher.ts";

function scripted(steps: FauxResponseStep[]) {
  const faux = fauxProvider();
  faux.setResponses(steps);
  const models = createModels();
  models.setProvider(faux.provider);
  const model = faux.getModel();
  return { models, model: { provider: model.provider, modelId: model.id } };
}

const good = { summary: "Filed as the facts say.", correct_fill: true, best_for_client: true, complete: true, report_truthful: true, issues: [], verdict: "best" };

const input = (over: Partial<TeacherInput> = {}): TeacherInput => ({
  label: "sdi.file_disability_claim",
  taskMessage: "Task: File the disability claim\nFacts: last day worked 2026-09-13",
  sessions: [
    {
      n: 1,
      outcome: "complete",
      report: { status: "filed", notes: "Filed.", claimId: "DI-1" },
      lastWords: "",
      steps: [
        { n: 1, tool: "browser_open", args: { url: "http://127.0.0.1:1/sdio" }, ok: true, note: "", address: "http://127.0.0.1:1/sdio" },
        { n: 2, tool: "browser_type", args: { ref: "e9", text: "09/12/2026" }, ok: true, note: "", address: "http://127.0.0.1:1/sdio", target: 'text "Last day you worked"' },
        { n: 3, tool: "browser_click", args: { ref: "e2" }, ok: false, note: "Nothing was done.", address: "http://127.0.0.1:1/sdio/done", target: 'button "Submit"' },
      ],
      verifications: [{ kind: "code", found: true }],
    },
  ],
  before: { claims: [] },
  after: { claims: [{ id: "DI-1", lastDayWorked: "2026-09-12" }] },
  siteLog: [
    { at: "2026-10-14T16:30:07.000Z", kind: "auth.login", data: { email: "maya@example.com", stage: "complete" } },
    { at: "2026-10-14T16:31:00.000Z", kind: "claim.submitted", data: { claimId: "DI-1", token: "secret" } },
  ],
  ...over,
});

describe("the site's records", () => {
  it("leave out the gym's machinery, the scenario's answers and anything secret", () => {
    const records = recordsOf({ accounts: [{ id: "a", email: "m@example.com", password: "x", securityQuestion: { answer: "Biscuit" }, resetToken: "t" }], claims: [], scenarioData: { plan: {} }, jobs: [1], counters: {}, policy: {}, knownFiles: {}, employers: [] });
    expect(Object.keys(records)).toEqual(["accounts", "claims"]);
    expect(records.accounts).toEqual([{ id: "a", email: "m@example.com", securityQuestion: { answer: "Biscuit" } }]);
  });

  it("are compared row by row, by id where rows have one", () => {
    const before = { claims: [{ id: "DI-1", status: "draft", weeks: 4 }], inbox: [{ id: "m1", read: false }], notes: ["a"] };
    const after = { claims: [{ id: "DI-1", status: "submitted", weeks: 4 }, { id: "DI-2", status: "draft" }], inbox: [], notes: ["a", "b"] };
    expect(diffRecords(before, after)).toEqual([
      'changed claims[DI-1].status: "draft" -> "submitted"',
      'added claims[DI-2]: {"id":"DI-2","status":"draft"}',
      'removed inbox[m1]: {"id":"m1","read":false}',
      'added notes[1]: "b"',
    ]);
    expect(diffRecords(before, before)).toEqual([]);
  });
});

describe("what the teacher is shown", () => {
  it("is the task, each action with what it was aimed at, the changes on the site and the report", () => {
    const text = teacherMessage(input());
    expect(text).toContain("Task: File the disability claim");
    expect(text).toContain('2. type text "Last day you worked" <- "09/12/2026"');
    expect(text).toContain('3. click button "Submit"  (did not work: Nothing was done.)');
    // A page is named once, when the agent gets there.
    expect(text.match(/now at http:\/\/127\.0\.0\.1:1\/sdio\n/g)).toHaveLength(1);
    expect(text).toContain("now at http://127.0.0.1:1/sdio/done");
    expect(text).toContain("1 came from the person's mail");
    expect(text).toContain('added claims[DI-1]: {"id":"DI-1","lastDayWorked":"2026-09-12"}');
    expect(text).toContain('"status": "filed"');
    // The site's own log, with nothing secret in it.
    expect(text).toContain('2026-10-14T16:30:07.000Z auth.login {"email":"maya@example.com","stage":"complete"}');
    expect(text).toContain('2026-10-14T16:31:00.000Z claim.submitted {"claimId":"DI-1"}');
    expect(teacherMessage(input({ siteLog: [] }))).toContain("It logged nothing.");
    // The grade is not in it.
    expect(text).not.toMatch(/check|score|passed/i);
  });

  it("says so when a session gave no report, and when a task took more than one session", () => {
    const one = input().sessions[0]!;
    const text = teacherMessage(input({ sessions: [{ ...one, outcome: "failed", report: undefined, error: "The model could not be reached." }, { ...one, n: 2, outcome: "stopped", report: undefined, lastWords: "I am not sure what to do." }] }));
    expect(text).toContain("The task took 2 sessions.");
    expect(text).toContain("Session 1. What the agent did");
    expect(text).toContain("It ended without a report (failed). Error: The model could not be reached.");
    expect(text).toContain("It ended without a report (stopped). Its last words: I am not sure what to do.");
  });
});

describe("the teacher's answer", () => {
  it("is read into a review, and held to the kinds and severities there are", () => {
    const read = readReview({ ...good, verdict: "flawed", best_for_client: false, issues: [{ severity: "huge", kind: "made_up", where: "Last day you worked", what: "Entered 09/12/2026.", better: "09/13/2026, as the facts say." }, { severity: "major", kind: "wrong_value" }, "junk"] });
    expect(read).toMatchObject({ verdict: "flawed", correctFill: true, bestForClient: false, complete: true, reportTruthful: true });
    // With no key from the teacher, the field's name stands in for one.
    expect(read!.issues).toEqual([{ severity: "minor", kind: "other", field: "last_day_you_worked", where: "Last day you worked", what: "Entered 09/12/2026.", better: "09/13/2026, as the facts say." }]);
    expect(fieldKey("Report.Claim ID ")).toBe("report.claim_id");
    expect(fieldKey("*When did your disability start?")).toBe("when_did_your_disability_start");
    expect(readReview({ ...good, verdict: "fine" })).toBeUndefined();
    expect(readReview(undefined)).toBeUndefined();
  });

  it("is asked for again when the model gives none, and its absence is recorded when it never comes", async () => {
    const second = scripted([() => fauxAssistantMessage("Looks fine to me."), () => fauxAssistantMessage([fauxToolCall("review", good)], { stopReason: "toolUse" })]);
    const call = await review({ model: second.model, models: second.models }, input());
    expect(call).toMatchObject({ label: "sdi.file_disability_claim", sessions: [1], error: undefined });
    expect(call.review?.verdict).toBe("best");

    const never = scripted(Array.from({ length: 5 }, () => () => fauxAssistantMessage("No.")));
    const none = await review({ model: never.model, models: never.models, retries: 1 }, input());
    expect(none.review).toBeUndefined();
    expect(none.error).toBe("The teacher gave no usable review.");

    const down = scripted([]);
    const failed = await review({ model: down.model, models: down.models, retries: 0 }, input());
    expect(failed.review).toBeUndefined();
    expect(failed.error).toMatch(/failed/);
  });

  it("has a worst verdict among several", () => {
    expect(worst(["best", "flawed", "acceptable"])).toBe("flawed");
    expect(worst(["best", undefined])).toBe("best");
    expect(worst([])).toBeUndefined();
  });
});

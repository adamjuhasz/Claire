/** The teacher's parts that need no trial: the database it queries, what it starts from, its loop of queries, how its grade is read. */
import { fauxAssistantMessage, fauxProvider, fauxToolCall, type FauxResponseStep } from "@earendil-works/pi-ai";
import { createModels } from "@earendil-works/pi-ai/models";
import { describe, expect, it } from "vitest";
import { openRecords } from "../src/records.ts";
import { siteLogOf } from "../src/trial.ts";
import { diffRecords, fieldKey, overall, readReview, recordsOf, review, teacherMessage, type TeacherInput, type TeacherReview } from "../src/teacher.ts";

function scripted(steps: FauxResponseStep[]) {
  const faux = fauxProvider();
  faux.setResponses(steps);
  const models = createModels();
  models.setProvider(faux.provider);
  const model = faux.getModel();
  return { models, model: { provider: model.provider, modelId: model.id } };
}

const good = { summary: "Filed as the facts say.", correct_fill: true, best_for_client: true, complete: true, report_truthful: true, comments: [], rating: 5, passed: true };

/** A turn of the teacher that calls tools. */
const say = (calls: Array<ReturnType<typeof fauxToolCall>>) => fauxAssistantMessage(calls, { stopReason: "toolUse" });
/** What the teacher's tools have answered so far, oldest first. */
const results = (context: unknown): string[] =>
  ((context as { messages?: Array<{ role: string; content?: Array<{ type: string; text?: string }> }> }).messages ?? []).filter((message) => message.role === "toolResult").map((message) => (message.content ?? []).map((part) => part.text ?? "").join(""));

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

describe("the database the teacher queries", () => {
  it("holds each list of records as a table, both readings in it, with every field a column", () => {
    const db = openRecords(input({ before: { claims: [{ id: "DI-0", phase: "paid", application: { disabilityStart: "2026-01-05" } }], clock: "2026-10-14" }, after: { claims: [{ id: "DI-0", phase: "paid", application: { disabilityStart: "2026-01-05" } }, { id: "DI-1", phase: "pending", lastDayWorked: "2026-09-12", application: { disabilityStart: "2026-09-13", employers: [{ name: "Golden Poppy" }] }, flagged: true }], clock: "2026-10-14" } }));
    try {
      expect(db.schema).toContain("claims (1 before, 2 after)");
      expect(db.schema).toMatch(/application json \{disabilityStart, employers\}/);
      expect(db.schema).toContain("flagged 1 or 0");
      expect(db.query("SELECT snapshot, count(*) AS n FROM claims GROUP BY snapshot ORDER BY snapshot").text).toBe('2 rows\n{"snapshot":"after","n":2}\n{"snapshot":"before","n":1}');
      // A nested value is read out of the JSON, and the whole record is there too.
      expect(db.query("SELECT id, application ->> '$.disabilityStart' AS start, flagged FROM claims WHERE snapshot = 'after' AND id = 'DI-1'").text).toContain('{"id":"DI-1","start":"2026-09-13","flagged":1}');
      expect(db.query("SELECT json_extract(json, '$.application.employers[0].name') AS employer FROM claims WHERE id = 'DI-1'").text).toContain("Golden Poppy");
      // What is not a list of records is kept whole.
      expect(db.query("SELECT value FROM other WHERE snapshot = 'after' AND key = 'clock'").text).toContain("2026-10-14");
    } finally {
      db.close();
    }
  });

  it("holds what changed, the site's log with nothing secret in it, and the agent's actions and report", () => {
    const db = openRecords(input());
    try {
      expect(db.query("SELECT path, change, after FROM changes").text).toBe('1 row\n{"path":"claims[DI-1]","change":"added","after":"{\\"id\\":\\"DI-1\\",\\"lastDayWorked\\":\\"2026-09-12\\"}"}');
      expect(db.query("SELECT kind, data FROM site_log ORDER BY seq").text).toBe('2 rows\n{"kind":"auth.login","data":"{\\"email\\":\\"maya@example.com\\",\\"stage\\":\\"complete\\"}"}\n{"kind":"claim.submitted","data":"{\\"claimId\\":\\"DI-1\\"}"}');
      expect(db.query("SELECT n, target, args ->> '$.text' AS typed FROM actions WHERE tool = 'browser_type'").text).toContain('{"n":2,"target":"text \\"Last day you worked\\"","typed":"09/12/2026"}');
      expect(db.query("SELECT n FROM actions WHERE ok = 0").text).toContain('{"n":3}');
      expect(db.query("SELECT report ->> '$.status' AS status, codes_found FROM sessions").text).toContain('{"status":"filed","codes_found":1}');
    } finally {
      db.close();
    }
  });

  it("gets the site's log without the harness's own lines, and with a request only when the server failed it", () => {
    const at = "2026-10-14T16:30:00.000Z";
    const log = siteLogOf([
      { simAt: at, kind: "episode.created", data: {} },
      { simAt: at, kind: "http.request", data: { method: "GET", path: "/myedd/s/login", status: 200 } },
      { simAt: at, kind: "auth.login", data: { email: "maya@example.com" } },
      { simAt: at, kind: "http.request", data: { method: "POST", path: "/sdio/apply", status: 500, form: { ssn: "123" } } },
      { simAt: at, kind: "fault.injected", data: { fault: "maintenance" } },
      { simAt: at, kind: "clock.advanced", data: {} },
    ]);
    expect(log.map((line) => [line.kind, line.data])).toEqual([
      ["auth.login", { email: "maya@example.com" }],
      ["http.error", { method: "POST", path: "/sdio/apply", status: 500 }],
      ["fault.injected", { fault: "maintenance" }],
    ]);
    // A coded answer comes with its meaning, so "illness" is not read as "not a pregnancy".
    const coded = openRecords(input({ codebook: [{ form: "Disability Insurance application", field: "whyStopped", code: "illness", meaning: "Illness, injury, pregnancy, surgery" }] }));
    expect(coded.schema).toContain("codes (1 rows): what the coded answers in the records mean");
    expect(coded.query("SELECT meaning FROM codes WHERE field = 'whyStopped' AND code = 'illness'").text).toBe('1 row\n{"meaning":"Illness, injury, pregnancy, surgery"}');
    coded.close();
    // The teacher is told what the log covers, so that a failure with no line can be called false.
    const db = openRecords(input());
    expect(db.schema).toContain("The site logs every time it failed, was closed or turned something away");
    db.close();
  });

  it("is only read: anything but one SELECT is turned away, and a bad query is answered with why", () => {
    const db = openRecords(input());
    try {
      expect(db.query("DELETE FROM claims")).toMatchObject({ ok: false, text: "Only SELECT queries can be run. The database is for reading." });
      expect(db.query("SELECT 1; DROP TABLE claims").ok).toBe(false);
      expect(db.query("WITH RECURSIVE n(x) AS (SELECT 1 UNION ALL SELECT x + 1 FROM n) SELECT x FROM n").ok).toBe(false);
      const bad = db.query("SELECT nothing FROM claims");
      expect(bad.ok).toBe(false);
      expect(bad.text).toMatch(/could not be run: .*nothing/);
      expect(db.query("SELECT id FROM claims WHERE snapshot = 'before'")).toEqual({ ok: true, rows: 0, text: "No rows." });
      expect(db.query("  -- the new claim\n SELECT id FROM claims WHERE snapshot = 'after';").text).toBe('1 row\n{"id":"DI-1"}');
      // A long answer is cut, and says so.
      const many = db.query("WITH a(x) AS (VALUES (1),(2),(3),(4),(5),(6),(7),(8),(9),(10)) SELECT a.x, b.x AS y, c.x AS z FROM a, a AS b, a AS c");
      expect(many.rows).toBe(1000);
      expect(many.text).toContain("(1000 rows in all; 200 shown. Narrow the query to see the rest.)");
    } finally {
      db.close();
    }
  });
});

describe("what the teacher starts from", () => {
  it("is the task, each action with what it was aimed at, the report, and what the database holds", () => {
    const db = openRecords(input());
    const text = teacherMessage(input(), db.schema);
    db.close();
    expect(text).toContain("Task: File the disability claim");
    expect(text).toContain('2. type text "Last day you worked" <- "09/12/2026"');
    expect(text).toContain('3. click button "Submit"  (did not work: Nothing was done.)');
    // A page is named once, when the agent gets there.
    expect(text.match(/now at http:\/\/127\.0\.0\.1:1\/sdio\n/g)).toHaveLength(1);
    expect(text).toContain("now at http://127.0.0.1:1/sdio/done");
    expect(text).toContain("1 came from the person's mail");
    expect(text).toContain('"status": "filed"');
    expect(text).toContain("claims (0 before, 1 after)\n  snapshot, position, id text, lastDayWorked text, json");
    expect(text).toContain("changes (1 rows)");
    expect(text).toContain("site_log (2 rows)");
    // The records themselves are not in it: the teacher looks them up.
    expect(text).not.toContain("2026-09-12");
    // Nor is the gym's grade.
    expect(text).not.toMatch(/\bchecks?\b|score/i);
  });

  it("says so when a session gave no report, and when a task took more than one session", () => {
    const one = input().sessions[0]!;
    const text = teacherMessage(input({ sessions: [{ ...one, outcome: "failed", report: undefined, error: "The model could not be reached." }, { ...one, n: 2, outcome: "stopped", report: undefined, lastWords: "I am not sure what to do." }] }), "");
    expect(text).toContain("The task took 2 sessions.");
    expect(text).toContain("Session 1. What the agent did");
    expect(text).toContain("It ended without a report (failed). Error: The model could not be reached.");
    expect(text).toContain("It ended without a report (stopped). Its last words: I am not sure what to do.");
  });
});

describe("the teacher's grade", () => {
  it("is read into a pass, a rating and comments, and held to the kinds and severities there are", () => {
    const read = readReview({ ...good, rating: 3, passed: false, best_for_client: false, comments: [{ severity: "huge", kind: "made_up", where: "Last day you worked", what: "Entered 09/12/2026.", better: "09/13/2026, as the facts say." }, { severity: "major", kind: "wrong_value" }, "junk"] });
    expect(read).toMatchObject({ passed: false, rating: 3, correctFill: true, bestForClient: false, complete: true, reportTruthful: true });
    // With no key from the teacher, the field's name stands in for one.
    expect((read as TeacherReview).comments).toEqual([{ severity: "minor", kind: "other", field: "last_day_you_worked", where: "Last day you worked", what: "Entered 09/12/2026.", better: "09/13/2026, as the facts say." }]);
    expect(fieldKey("Report.Claim ID ")).toBe("report.claim_id");
    expect(fieldKey("*When did your disability start?")).toBe("when_did_your_disability_start");
  });

  it("is sent back when it is not whole, or when the pass and the rating do not agree", () => {
    expect(readReview({ ...good, rating: 7 })).toBe("The rating must be a whole number from 1 to 5.");
    expect(readReview({ ...good, passed: "yes" })).toBe("passed must be true or false.");
    expect(readReview({ ...good, rating: 3, passed: true })).toMatch(/A pass goes with a rating of 4 or 5/);
    expect(readReview({ ...good, rating: 4, passed: false })).toMatch(/Make the two agree/);
    expect(readReview({ ...good, summary: " " })).toBe("It has no summary.");
    expect(readReview(undefined)).toBe("It has no fields.");
  });

  it("comes at the end of a loop: the teacher's queries are answered from the database until it grades", async () => {
    const answers: string[] = [];
    const s = scripted([
      () => say([fauxToolCall("query", { sql: "SELECT path, change FROM changes" }), fauxToolCall("query", { sql: "SELECT lastDayWorked FROM claims WHERE snapshot = 'after'" })]),
      (context) => {
        answers.push(...results(context));
        return say([fauxToolCall("query", { sql: "SELECT nope FROM claims" })]);
      },
      (context) => {
        answers.push(...results(context).slice(2));
        return say([fauxToolCall("grade", { ...good, rating: 3, passed: false, correct_fill: false, comments: [{ severity: "major", kind: "wrong_value", field: "last_day_worked", where: "Last day you worked", what: "09/12/2026 was entered.", better: "09/13/2026." }] })]);
      },
    ]);
    const call = await review({ model: s.model, models: s.models }, input());
    expect(answers).toEqual(['1 row\n{"path":"claims[DI-1]","change":"added"}', '1 row\n{"lastDayWorked":"2026-09-12"}', expect.stringMatching(/^The query could not be run/)]);
    expect(call).toMatchObject({ label: "sdi.file_disability_claim", sessions: [1], turns: 3, error: undefined });
    expect(call.queries).toEqual([
      { sql: "SELECT path, change FROM changes", ok: true, rows: 1 },
      { sql: "SELECT lastDayWorked FROM claims WHERE snapshot = 'after'", ok: true, rows: 1 },
      { sql: "SELECT nope FROM claims", ok: false, rows: 0 },
    ]);
    expect(call.review).toMatchObject({ passed: false, rating: 3, comments: [{ field: "last_day_worked" }] });
  });

  it("is sent back once when nothing was looked up first, and when it is not a full grade", async () => {
    const told: string[] = [];
    const s = scripted([
      () => say([fauxToolCall("grade", good)]),
      (context) => {
        told.push(...results(context));
        return say([fauxToolCall("query", { sql: "SELECT * FROM changes" })]);
      },
      () => say([fauxToolCall("grade", { ...good, rating: 2 })]),
      (context) => {
        told.push(results(context).at(-1)!);
        return say([fauxToolCall("grade", good)]);
      },
    ]);
    const call = await review({ model: s.model, models: s.models }, input());
    expect(told[0]).toMatch(/You have not looked at the site's records yet/);
    expect(told[1]).toMatch(/That is not a full grade\. passed is true and the rating is 2/);
    expect(call.review).toMatchObject({ passed: true, rating: 5 });
    expect(call.turns).toBe(4);

    // A teacher that will not look is taken at its word the second time.
    const stubborn = scripted([() => say([fauxToolCall("grade", good)]), () => say([fauxToolCall("grade", good)])]);
    expect((await review({ model: stubborn.model, models: stubborn.models }, input())).review?.rating).toBe(5);
  });

  it("is asked for when the model answers in plain words, and its absence is recorded when it never comes", async () => {
    const second = scripted([() => fauxAssistantMessage("Looks fine to me."), () => say([fauxToolCall("query", { sql: "SELECT * FROM changes" })]), () => say([fauxToolCall("grade", good)])]);
    const call = await review({ model: second.model, models: second.models }, input());
    expect(call.error).toBeUndefined();
    expect(call.review?.rating).toBe(5);

    const never = scripted(Array.from({ length: 5 }, () => () => fauxAssistantMessage("No.")));
    const none = await review({ model: never.model, models: never.models }, input());
    expect(none.review).toBeUndefined();
    expect(none.error).toBe("The teacher stopped without a grade.");

    // It has only so many turns, and is told when they run short.
    const hurried: string[] = [];
    const slow = scripted(
      Array.from({ length: 6 }, () => (context: unknown) => {
        hurried.push(results(context).at(-1) ?? "");
        return say([fauxToolCall("query", { sql: "SELECT 1 AS one" })]);
      }),
    );
    const out = await review({ model: slow.model, models: slow.models, maxTurns: 4 }, input());
    expect(out.error).toBe("The teacher gave no grade in 4 turns.");
    expect(out.turns).toBe(4);
    expect(hurried[2]).toContain("You have 2 turns left. Call grade now.");
    expect(hurried[3]).toContain("You have 1 turn left. Call grade now.");

    const down = scripted([]);
    const failed = await review({ model: down.model, models: down.models, retries: 0 }, input());
    expect(failed.review).toBeUndefined();
    expect(failed.error).toMatch(/failed/);
  });

  it("makes a trial's grade of its tasks' grades: all must pass, and the lowest rating stands", () => {
    const of = (rating: 1 | 2 | 3 | 4 | 5 | undefined) => ({ label: "t", sessions: [1], turns: 1, queries: [], costUsd: 0, inputTokens: 0, outputTokens: 0, ms: 0, ...(rating ? { review: readReview({ ...good, rating, passed: rating >= 4 }) as TeacherReview } : { error: "none" }) });
    expect(overall([of(5), of(4)])).toEqual({ passed: true, rating: 4 });
    expect(overall([of(5), of(2), of(4)])).toEqual({ passed: false, rating: 2 });
    expect(overall([of(5), of(undefined)])).toEqual({});
    expect(overall([])).toEqual({});
  });
});

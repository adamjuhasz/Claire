/**
 * The parts of rule research that are code, tested as code: the saved copy of
 * a page, the gate a finding must pass, the comparison with the pack, the
 * folder a cycle ends as, the branch it is proposed on, and the workflow.
 *
 * No model and no network is used here. Whether a model finds the right
 * figures on the real sites is not something a test with made-up pages can
 * show. That is measured by a real run against the figures we hold: see the
 * README.
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { BrowserDriver } from "@claire/browser";
import type { Param, RulePack } from "@claire/leave-rules";
import { WorkflowEngine } from "@claire/workflow";
import {
  assignmentMessage,
  CALIFORNIA_TOPICS,
  changeSet,
  checkCycle,
  checkFinding,
  counts,
  createResearchExtension,
  holdsQuote,
  localBranchProposer,
  mergeWork,
  numbersIn,
  passages,
  readFindings,
  readSource,
  recheckAssignments,
  records,
  RESEARCH_REQUESTED,
  researchWorkflow,
  statesValue,
  writeCycle,
  writeSource,
  type Assignment,
  type CycleResult,
  type Finding,
  type SessionSummary,
} from "../src/index.ts";

const temp = (): string => mkdtempSync(join(tmpdir(), "rule-research-"));

const PAGE = {
  url: "https://edd.example.gov/en/disability/claim-process/",
  title: "The claim process",
  text: "How a claim goes\n\nThe first seven days of your claim are a non-payable waiting period.\n\nFile no later than 49 days after your disability begins.\n\nYou will be paid about 70 percent of your wages, up to $1,765 a week from January 1, 2027.",
};

const agency = (cite: string) => ({ level: "agency" as const, cite, checkedOn: "2026-12-01" });
const PACK: RulePack = {
  id: "test.pack",
  name: "Test pack",
  rules: [],
  params: [
    { id: "t.waiting-days", label: "Days at the start of a claim that are not paid", unit: "days", source: agency("page"), values: [{ from: "2025-01-01", value: 7 }] },
    { id: "t.late-after-days", label: "Days after which a claim is late", unit: "days", source: agency("page"), values: [{ from: "2025-01-01", value: 41 }] },
    { id: "t.weekly-max-usd", label: "Most paid in a week", unit: "usd", source: agency("page"), values: [{ from: "2026-01-01", value: 1700 }] },
    { id: "t.rate", label: "Share of wages paid", unit: "ratio", source: agency("page"), values: [{ from: "2025-01-01", value: 0.7 }] },
    { id: "t.max-weeks", label: "Most weeks paid", unit: "weeks", source: agency("page"), values: [{ from: "2025-01-01", value: 52 }] },
  ] satisfies Param[],
};

/** A finding as a model would hand it in. */
const handIn = (over: Record<string, unknown>): Record<string, unknown> => ({
  kind: "figure",
  topic: "Waiting period",
  statement: "The first seven days of a claim are not paid.",
  value: 7,
  unit: "days",
  cite: "EDD, the claim process",
  level: "agency",
  authority: "The department that runs the program publishes this page.",
  quote: "The first seven days of your claim are a non-payable waiting period.",
  ...over,
});

describe("a saved copy of a page", () => {
  it("is kept with where it came from, and reads back whole", () => {
    const dir = temp();
    const saved = writeSource(dir, PAGE, "2026-12-11T18:00:00.000Z");
    expect(saved.host).toBe("edd.example.gov");
    expect(saved.id).toMatch(/^edd-example-gov-en-disability-claim-process-[0-9a-f]{8}$/);
    const back = readSource(dir, saved.id)!;
    expect(back.intact).toBe(true);
    expect(back.meta).toEqual(saved);
    expect(back.text).toContain("non-payable waiting period");
  });

  it("is never written over: the same text is one copy, other text a second", () => {
    const dir = temp();
    const first = writeSource(dir, PAGE, "2026-12-11T18:00:00.000Z");
    expect(writeSource(dir, PAGE, "2026-12-11T19:00:00.000Z")).toEqual(first);
    const changed = writeSource(dir, { ...PAGE, text: PAGE.text.replace("seven", "eight") }, "2026-12-12T18:00:00.000Z");
    expect(changed.id).toBe(`${first.id}-v2`);
    expect(readSource(dir, first.id)!.text).toContain("seven days");
  });

  it("tells when a copy was changed after it was saved", () => {
    const dir = temp();
    const saved = writeSource(dir, PAGE, "2026-12-11T18:00:00.000Z");
    const path = join(dir, saved.file);
    writeFileSync(path, readFileSync(path, "utf8").replace("49 days", "60 days"));
    expect(readSource(dir, saved.id)!.intact).toBe(false);
  });

  it("finds a quote word for word, and forgives only blanks and the shape of quote marks", () => {
    const text = "An employee’s  leave\nshall not exceed “four months” — in total.";
    expect(holdsQuote(text, "An employee's leave shall not exceed \"four months\"")).toBe(true);
    expect(holdsQuote(text, "leave shall not exceed five months")).toBe(false);
    expect(holdsQuote(text, "an employee's leave")).toBe(false); // letters keep their case
  });
});

describe("the gate a finding must pass", () => {
  const dir = temp();
  const saved = writeSource(dir, PAGE, "2026-12-11T18:00:00.000Z");
  const source = (id: string) => readSource(dir, id);

  it("reads numbers in digits and in words", () => {
    expect(numbersIn("up to $1,765.50 for 52 weeks")).toEqual([1765.5, 52]);
    expect(numbersIn("seven days, or forty-nine at most")).toEqual([7, 49]);
    expect(statesValue("about 70 percent of your wages", 0.7, "ratio")).toBe(true);
    expect(statesValue("about 70 percent of your wages", 0.7, "days")).toBe(false);
  });

  it("takes a finding whose quote is on the page and states its number", () => {
    const check = checkFinding(handIn({ source: saved.id, answers: "t.waiting-days" }), source);
    expect(check.ok).toBe(true);
    if (check.ok) expect(check.finding).toMatchObject({ host: "edd.example.gov", governmentHost: true, url: PAGE.url, value: 7 });
  });

  it("refuses a quote that is not on the page", () => {
    const check = checkFinding(handIn({ source: saved.id, quote: "The first seven days of every claim are never paid." }), source);
    expect(check).toMatchObject({ ok: false });
    if (!check.ok) expect(check.problems.join(" ")).toContain("not in the saved page");
  });

  it("refuses a figure whose number is not in its quote", () => {
    const check = checkFinding(handIn({ source: saved.id, value: 9 }), source);
    expect(check.ok).toBe(false);
    if (!check.ok) expect(check.problems.join(" ")).toContain("does not state 9");
  });

  it("refuses a finding with no saved page, no publisher, or a bad day", () => {
    const check = checkFinding(handIn({ source: "nowhere", authority: " ", effectiveFrom: "January 2027" }), source);
    expect(check.ok).toBe(false);
    if (!check.ok) expect(check.problems).toHaveLength(3);
  });

  it("flags a page that is not at a .gov address, without refusing it", () => {
    const other = writeSource(dir, { ...PAGE, url: "https://law.example.com/code/2627" }, "2026-12-11T18:00:00.000Z");
    const check = checkFinding(handIn({ source: other.id }), source);
    expect(check.ok && check.finding.governmentHost).toBe(false);
  });
});

/** A fake of the one thing the research tools ask of a browser. */
function fakeHost(page: () => { url: string; title: string; text: string } | undefined) {
  const notes: Array<{ name: string; data?: unknown }> = [];
  return { notes, host: { driver: { engine: "local", pageText: async () => page() } as unknown as BrowserDriver, now: () => new Date("2026-12-11T18:00:00.000Z"), note: (name: string, data?: unknown) => void notes.push({ name, data }) } };
}

type Out = { output: Array<{ text?: string }>; isError?: boolean; control?: { terminate?: boolean } };

describe("the research tools", () => {
  const assignment: Assignment = { id: "a1", kind: "recheck", title: "Two figures", brief: "Find them.", seeds: [PAGE.url], questions: [{ id: "t.waiting-days", kind: "figure", ask: "Days not paid", unit: "days" }, { id: "t.late-after-days", kind: "figure", ask: "Days after which a claim is late", unit: "days" }] };

  function setup() {
    const dir = temp();
    let page: typeof PAGE | undefined = PAGE;
    const { host, notes } = fakeHost(() => page);
    const extension = createResearchExtension({ dir, assignment, host });
    const call = async (name: string, args: unknown): Promise<Out> => {
      const tool = extension.tools?.find((t) => t.name === name) as unknown as { execute(args: unknown, api: unknown): Promise<Out> };
      return tool.execute(args, {});
    };
    const text = (out: Out): string => out.output.map((part) => part.text ?? "").join("\n");
    return { dir, call, text, notes, show: (next: typeof PAGE | undefined) => (page = next) };
  }

  it("the message that opens a session lists the questions and hides the values we hold", () => {
    const [first] = recheckAssignments(PACK);
    const message = assignmentMessage(first!, "2026-12-11");
    expect(message).toContain("[t.late-after-days] (figure, in days) Days after which a claim is late");
    expect(message).not.toMatch(/\b41\b/);
    expect(message).not.toMatch(/1700/);
  });

  it("save, search, record, finish", async () => {
    const { dir, call, text, notes } = setup();
    const saved = text(await call("save_source", {}));
    const id = /Saved as "([^"]+)"/.exec(saved)![1]!;
    // The copy says which browser read the page.
    expect(readSource(dir, id)!.meta.via).toBe("local browser");
    expect(readFileSync(join(dir, "sources", `${id}.md`), "utf8")).toContain("\nvia: local browser\n");
    expect(text(await call("search_source", { source: id, words: "waiting period" }))).toContain("The first seven days of your claim are a non-payable waiting period.");

    const refused = await call("record_finding", handIn({ source: id, answers: "t.waiting-days", quote: "Seven days are not paid." }));
    expect(refused.isError).toBe(true);
    expect(readFindings(dir)).toHaveLength(0);

    expect((await call("record_finding", handIn({ source: id, answers: "t.waiting-days" }))).isError).toBeUndefined();
    expect(readFindings(dir)).toMatchObject([{ n: 1, answers: "t.waiting-days", value: 7, source: id }]);

    // A question with no finding must be accounted for before the session may end.
    const early = await call("finish_research", { summary: "Found one.", notFound: [] });
    expect(early.isError).toBe(true);
    expect(text(early)).toContain("[t.late-after-days]");
    const done = await call("finish_research", { summary: "Found one.", notFound: [{ id: "t.late-after-days", tried: "The claim page does not give it." }] });
    expect(done.control?.terminate).toBe(true);
    expect(notes.map((n) => n.name)).toEqual(["source.saved", "finding.refused", "finding.recorded", "research.finished"]);
  });

  it("does not save a page with almost no text, such as a refusal", async () => {
    const { call, text, show } = setup();
    show({ url: "https://law.example.gov/code", title: "Just a moment...", text: "Verifying you are human." });
    const out = await call("save_source", {});
    expect(out.isError).toBe(true);
    expect(text(out)).toContain("Do not try to get past a refusal");
  });

  it("gives back passages as the copy has them", () => {
    expect(passages("One.\n\nThe waiting period is seven days.\n\nThree.\n\nFour.", "seven waiting", { around: 0 })).toEqual(["The waiting period is seven days."]);
    expect(passages("One.\nTwo.", "nine")).toEqual([]);
  });
});

/** Findings as they stand once the gate has taken them. */
function finding(n: number, over: Partial<Finding>): Finding {
  return { n, kind: "figure", topic: "A figure", statement: "The page states it.", cite: "EDD, the claim process", level: "agency", authority: "The department publishes it.", source: "s", quote: "q", url: PAGE.url, host: "edd.example.gov", governmentHost: true, ...over };
}

describe("what was found, held against the pack", () => {
  const findings: Finding[] = [
    finding(1, { answers: "t.waiting-days", value: 7, unit: "days" }),
    finding(2, { answers: "t.late-after-days", value: 49, unit: "days" }),
    finding(3, { answers: "t.weekly-max-usd", value: 1765, unit: "usd", effectiveFrom: "2027-01-01" }),
    finding(4, { answers: "t.rate", value: 0.7, unit: "ratio" }),
    finding(5, { answers: "x.pdl.max-months", value: 4, unit: "months", level: "statute", topic: "PDL length" }),
    finding(6, { kind: "principle", answers: "x.pdl.what", topic: "What PDL protects", statement: "It holds the job.", host: "law.example.com", governmentHost: false }),
  ];
  const topics: Assignment[] = [{ id: "d1", kind: "discover", title: "Job protection", brief: "", seeds: [], questions: [{ id: "x.pdl.max-months", kind: "figure", ask: "Most months of leave", unit: "months" }, { id: "x.pdl.what", kind: "principle", ask: "What it protects" }, { id: "x.cfra.what", kind: "principle", ask: "What CFRA gives" }] }];
  const set = changeSet({ pack: PACK, date: "2026-12-11", findings, assignments: topics, notFound: [{ id: "t.max-weeks", tried: "No page gave it." }, { id: "x.cfra.what", tried: "The site refused the browser." }] });

  it("gives every figure of the pack one verdict", () => {
    expect(Object.fromEntries(set.figures.map((f) => [f.id, f.verdict]))).toEqual({
      "t.waiting-days": "confirmed",
      "t.late-after-days": "differs",
      "t.weekly-max-usd": "upcoming",
      "t.rate": "confirmed",
      "t.max-weeks": "not-found",
    });
    expect(set.figures.find((f) => f.id === "t.max-weeks")!.tried).toBe("No page gave it.");
    expect(counts(set)).toMatchObject({ figures: 5, confirmed: 2, differs: 1, upcoming: 1, changesAhead: 1, notFound: 1, agreement: 0.5, newFigures: 1, principles: 1, open: 1 });
  });

  it("keeps a figure confirmed for today when next year's value is found too, and counts the change ahead", () => {
    const both = changeSet({ pack: PACK, date: "2026-12-11", findings: [finding(1, { answers: "t.weekly-max-usd", value: 1700, unit: "usd" }), finding(2, { answers: "t.weekly-max-usd", value: 1765, unit: "usd", effectiveFrom: "2027-01-01" })] });
    const figure = both.figures.find((f) => f.id === "t.weekly-max-usd")!;
    expect(figure.verdict).toBe("confirmed");
    expect(figure.checks.map((c) => c.verdict)).toEqual(["confirmed", "upcoming"]);
    expect(counts(both)).toMatchObject({ confirmed: 1, upcoming: 0, changesAhead: 1 });
    expect(records(both).rows).toMatchObject([{ param: "t.weekly-max-usd", from: "2027-01-01", value: 1765, held: 1700, verdict: "upcoming" }]);
  });

  it("compares weeks with days, and calls units it cannot compare a difference", () => {
    const one = (over: Partial<Finding>) => changeSet({ pack: PACK, date: "2026-12-11", findings: [finding(1, over)] }).figures;
    expect(one({ answers: "t.waiting-days", value: 1, unit: "weeks" })[0]!.verdict).toBe("confirmed");
    expect(one({ answers: "t.max-weeks", value: 12, unit: "months" })[4]!.verdict).toBe("differs");
  });

  it("lists what is new, what is open, and what is not at a .gov address", () => {
    expect(set.newFigures.map((f) => f.n)).toEqual([5]);
    expect(set.open).toEqual([{ id: "x.cfra.what", ask: "What CFRA gives", tried: "The site refused the browser." }]);
    expect(set.notGovernment.map((f) => f.n)).toEqual([6]);
  });

  it("writes the findings as records in the pack's shapes", () => {
    const out = records(set, new Map([["x.pdl.max-months", "Most months of leave"]]));
    expect(out.confirmed.map((c) => c.param)).toEqual(["t.waiting-days", "t.rate"]);
    expect(out.rows).toMatchObject([
      { param: "t.late-after-days", from: "2026-12-11", value: 49, held: 41, verdict: "differs" },
      { param: "t.weekly-max-usd", from: "2027-01-01", value: 1765, held: 1700, verdict: "upcoming" },
    ]);
    expect(out.params).toMatchObject([{ id: "x.pdl.max-months", label: "Most months of leave", unit: "months", source: { level: "statute", file: "sources/s.md", checkedOn: "2026-12-11" }, values: [{ from: "2026-12-11", value: 4 }] }]);
    expect(out.principles).toMatchObject([{ id: "x.pdl.what", text: "It holds the job." }]);
  });
});

describe("a cycle as a folder", () => {
  function twoSessions() {
    const a = temp();
    const b = temp();
    const sa = writeSource(a, PAGE, "2026-12-11T18:00:00.000Z");
    const sb = writeSource(b, PAGE, "2026-12-11T18:05:00.000Z");
    const record = (dir: string, n: number, input: Record<string, unknown>): void => {
      const check = checkFinding(input, (id) => readSource(dir, id));
      if (!check.ok) throw new Error(check.problems.join(" "));
      writeFileSync(join(dir, "findings.jsonl"), `${JSON.stringify({ n, ...check.finding })}\n`, { flag: "a" });
    };
    record(a, 1, handIn({ source: sa.id, answers: "t.waiting-days" }));
    record(b, 1, handIn({ source: sb.id, answers: "t.late-after-days", topic: "Late after", statement: "A claim is late after 49 days.", value: 49, quote: "File no later than 49 days after your disability begins." }));
    record(b, 2, handIn({ source: sb.id, kind: "principle", answers: "x.why", topic: "Why there is a wait", statement: "The first week is not paid.", value: undefined, unit: undefined }));
    return [a, b];
  }
  const sessions: SessionSummary[] = [{ assignment: "a1", title: "Figures", kind: "recheck", outcome: "complete", questions: 2, findings: 3, refused: 1, sources: 1, notFound: [], leads: ["The code site refused the browser."], summary: "", turns: 9, browserSteps: 12, costUsd: 0.04 }];

  it("merges the sessions' work, writes the report and the records, and passes its own check", () => {
    const out = temp();
    const merged = mergeWork(twoSessions(), out);
    expect(merged.map((f) => f.n)).toEqual([1, 2, 3]);
    expect(new Set(merged.map((f) => f.source)).size).toBe(1); // the same page, saved twice, is one copy
    const written = writeCycle(out, { pack: PACK, date: "2026-12-11", model: "test/model", assignments: [], sessions });
    expect(written.packProblems).toEqual([]);
    expect(written.counts).toMatchObject({ confirmed: 1, differs: 1, notFound: 3 });
    const report = readFileSync(join(out, "report.md"), "utf8");
    expect(report).toContain("Confirmed 1, differs 1, upcoming 0, not found 3");
    expect(report).toContain('"File no later than 49 days after your disability begins."');
    expect(report).toContain("The code site refused the browser.");
    expect(checkCycle(out)).toEqual([]);

    // A reviewer's second reading goes into the report when it is written again.
    writeFileSync(join(out, "second-reader.json"), JSON.stringify({ by: "A reviewer", on: "2026-12-12", readings: [{ n: 1, verdict: "supported" }, { n: 2, verdict: "partly", note: "The page says to file by then, not that a later claim is refused." }, { n: 3, verdict: "supported" }] }));
    writeCycle(out, { pack: PACK, date: "2026-12-11", assignments: [], sessions });
    expect(readFileSync(join(out, "report.md"), "utf8")).toContain("supported 2, partly 1, unsupported 0, of 3");
  });

  it("the check catches a copy that was edited and a quote that was changed", () => {
    const out = temp();
    const merged = mergeWork(twoSessions(), out);
    writeCycle(out, { pack: PACK, date: "2026-12-11", assignments: [], sessions });
    const copy = join(out, "sources", `${merged[0]!.source}.md`);
    writeFileSync(copy, readFileSync(copy, "utf8").replace("49 days", "60 days"));
    const found = checkCycle(out);
    expect(found.some((p) => p.includes("does not match its hash"))).toBe(true);
    expect(found.some((p) => p.includes("finding 2: its quote is not in"))).toBe(true);
    expect(found.some((p) => p.includes("row t.late-after-days"))).toBe(true);
  });
});

describe("the proposal", () => {
  it("is one commit on a branch of its own, with the checked-out files left alone and nothing pushed", async () => {
    const repo = temp();
    const git = (...args: string[]): string => execFileSync("git", args, { cwd: repo, encoding: "utf8" }).trim();
    git("init", "--quiet", "--initial-branch=main");
    writeFileSync(join(repo, "README.md"), "a repository\n");
    git("add", ".");
    git("-c", "user.name=t", "-c", "user.email=t@example.invalid", "-c", "commit.gpgsign=false", "commit", "--quiet", "-m", "first");

    const from = temp();
    writeFileSync(join(from, "report.md"), "# Rule research\n");
    const proposer = localBranchProposer({ repo });
    const proposal = { branch: "rules/research-2026-12-11", title: "Rule research, 2026-12-11", body: "2 confirmed.", from, into: "rules/test/research/2026-12-11" };
    const result = await proposer.propose(proposal);
    expect(result).toMatchObject({ kind: "local-branch", branch: proposal.branch, pushed: false });
    expect(git("show", `${proposal.branch}:rules/test/research/2026-12-11/report.md`)).toBe("# Rule research");
    expect(git("log", "-1", "--format=%s", proposal.branch)).toBe("Rule research, 2026-12-11");
    expect(git("rev-parse", "--abbrev-ref", "HEAD")).toBe("main");
    expect(existsSync(join(repo, "rules"))).toBe(false);
    expect(git("worktree", "list").split("\n")).toHaveLength(1);

    // The same files again change nothing. Changed files are a second commit on the same branch.
    expect((await proposer.propose(proposal)).commit).toBe("");
    writeFileSync(join(from, "report.md"), "# Rule research, read again\n");
    expect((await proposer.propose(proposal)).commit).not.toBe(result.commit);
    expect(git("rev-list", "--count", proposal.branch)).toBe("3");

    await expect(proposer.propose({ ...proposal, into: "../outside" })).rejects.toThrow("not a path inside");
  });
});

describe("the workflow", () => {
  it("rechecks, discovers, proposes, and goes again when its time comes", async () => {
    let now = Date.parse("2026-12-11T18:00:00.000Z");
    const clock = { now: () => new Date(now) };
    const asked: string[] = [];
    const proposed: Array<{ cycle: string; sessions: number }> = [];
    const engine = new WorkflowEngine({
      store: ":memory:",
      clock,
      workflows: [researchWorkflow({ pack: PACK, topics: CALIFORNIA_TOPICS, perSession: 3 })],
      activities: {
        "research.session": (input: { cycle: string; assignment: Assignment }): SessionSummary => {
          asked.push(`${input.cycle} ${input.assignment.id}`);
          return { assignment: input.assignment.id, title: input.assignment.title, kind: input.assignment.kind, outcome: "complete", questions: input.assignment.questions.length, findings: 1, refused: 0, sources: 1, notFound: [], leads: [], summary: "", turns: 1, browserSteps: 1, costUsd: 0 };
        },
        "research.propose": (input: { cycle: string; date: string; sessions: SessionSummary[] }): CycleResult => {
          proposed.push({ cycle: input.cycle, sessions: input.sessions.length });
          return { cycle: input.cycle, date: input.date, counts: counts(changeSet({ pack: PACK, date: input.date, findings: [] })), proposal: { kind: "local-branch", branch: `rules/research-${input.cycle}`, commit: "abc", into: "rules", pushed: false }, problems: [] };
        },
      },
    });
    const started = await engine.ingest({ type: RESEARCH_REQUESTED, subject: PACK.id, payload: { everyDays: 30, cycles: 2 } });
    await engine.idle();
    const runId = started.started[0]!;
    // Five figures, three to a session, is two rechecks. Then the two topics.
    expect(asked).toEqual(["2026-12-11 recheck-test.pack-1", "2026-12-11 recheck-test.pack-2", "2026-12-11 discover-us-ca-sdi-basis", "2026-12-11 discover-us-ca-job-protection"]);
    expect(proposed).toEqual([{ cycle: "2026-12-11", sessions: 4 }]);
    expect(engine.run(runId)).toMatchObject({ status: "running", step: { name: "waiting" } });

    // Thirty days on, the timer fires and the second cycle runs.
    now = engine.nextWakeAt()!.getTime();
    expect(new Date(now).toISOString()).toBe("2027-01-10T18:00:00.000Z");
    await engine.tick();
    await engine.idle();
    expect(proposed.map((p) => p.cycle)).toEqual(["2026-12-11", "2027-01-10"]);
    expect(engine.run(runId)).toMatchObject({ status: "completed" });
    await engine.close();
  });
});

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
  downloadPdf,
  firecrawlPdfReader,
  holdsQuote,
  localBranchProposer,
  mergeWork,
  numbersIn,
  openRouterPdfReader,
  passages,
  readFindings,
  readSource,
  recheckAssignments,
  records,
  reflow,
  reportMarkdown,
  RESEARCH_REQUESTED,
  researchProfile,
  researchWorkflow,
  statesValue,
  writeCycle,
  writeSource,
  type Assignment,
  type CycleResult,
  type Finding,
  type PdfByAddress,
  type PdfReader,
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

  it("a helper reads its own browser, its findings carry its name, and the session waits for it", async () => {
    const dir = temp();
    let sessionPage = { url: "https://edd.example.gov/other", title: "Another page", text: `${"Nothing about a claim is said on this page. ".repeat(6)}` };
    const show = (page: typeof sessionPage): void => void (sessionPage = page);
    const { host, notes } = fakeHost(() => sessionPage);
    // Conversation 7 is the helper "ca-ui-code". It is on the claim page. The session's own agent is on another page.
    const working = ["ca-ui-code"];
    const extension = createResearchExtension({
      dir,
      assignment,
      host: {
        ...host,
        driverOf: (id) => (id === "7" ? ({ engine: "firecrawl", pageText: async () => PAGE } as unknown as BrowserDriver) : host.driver),
        helperOf: async (id) => (id === "7" ? "ca-ui-code" : undefined),
        working: async () => working,
      },
    });
    const call = async (name: string, args: unknown, conversationId: number): Promise<Out> => (extension.tools?.find((t) => t.name === name) as unknown as { execute(args: unknown, api: unknown): Promise<Out> }).execute(args, { conversationId });
    const text = (out: Out): string => out.output.map((part) => part.text ?? "").join("\n");

    const id = /Saved as "([^"]+)"/.exec(text(await call("save_source", {}, 7)))![1]!;
    expect(readSource(dir, id)!.meta).toMatchObject({ url: PAGE.url, via: "firecrawl browser" });
    expect((await call("record_finding", handIn({ source: id, answers: "t.waiting-days" }), 7)).isError).toBeUndefined();
    expect(readFindings(dir)).toMatchObject([{ n: 1, answers: "t.waiting-days", by: "ca-ui-code" }]);
    expect(notes.filter((n) => n.name === "finding.recorded")[0]!.data).toMatchObject({ by: "ca-ui-code" });

    // The session's own agent saves the page it is on, and its finding carries no name.
    const mine = /Saved as "([^"]+)"/.exec(text(await call("save_source", {}, 1)))![1]!;
    expect(readSource(dir, mine)!.meta.url).toBe("https://edd.example.gov/other");
    // It cannot record from the helper's copy: it did not read that page.
    const borrowed = await call("record_finding", handIn({ source: id, answers: "t.waiting-days" }), 1);
    expect(borrowed.isError).toBe(true);
    expect(text(borrowed)).toContain("was saved by ca-ui-code, not by you");
    expect(readFindings(dir)).toHaveLength(1);
    // Nor the helper from the session's copy.
    expect(text(await call("record_finding", handIn({ source: mine, answers: "t.waiting-days" }), 7))).toContain("was saved by the researcher, not by you");
    // Once it has read the page and saved it itself, the same copy is its own too.
    const other = { url: "https://edd.example.gov/third", title: "A third page", text: `The first seven days of your claim are a non-payable waiting period. ${"More is said here about how a claim goes. ".repeat(6)}` };
    show(other);
    const own = /Saved as "([^"]+)"/.exec(text(await call("save_source", {}, 1)))![1]!;
    await call("record_finding", handIn({ source: own, kind: "principle", value: undefined, unit: undefined, topic: "Waiting" }), 1);
    expect(readFindings(dir)[1]).toMatchObject({ n: 2, source: own });
    expect(readFindings(dir)[1]).not.toHaveProperty("by");

    // While the helper works, the session cannot end. Once it has answered, it can.
    const closing = { summary: "Found one.", notFound: [{ id: "t.late-after-days", tried: "Not on the page." }] };
    const early = await call("finish_research", closing, 1);
    expect(early.isError).toBe(true);
    expect(text(early)).toContain("Still at work: ca-ui-code. Call background_agent_wait");
    working.length = 0;
    expect((await call("finish_research", closing, 1)).control?.terminate).toBe(true);
  });

  it("tells a session with helpers when to start one, and a helper how to end", () => {
    const alone = researchProfile({ dir: temp(), assignment });
    expect(alone.helpers).toBeUndefined();
    expect(alone.role).not.toContain("background_agent_spawn");

    const helped = researchProfile({ dir: temp(), assignment, helpers: true });
    expect(helped.role).toContain('Start one helper for each with background_agent_spawn, type "law-reader"');
    expect(helped.role).toContain("Give a helper only the questions its body of law can answer");
    expect(helped.role).toContain("You can have 3 working at once and 6 in all.");
    expect(helped.role).toContain("Never record a figure because a helper told you");
    expect(helped.helpers).toMatchObject({ maxWorking: 3, maxAgents: 6, types: [{ name: "law-reader", context: "fresh" }] });
    // A helper has the reading and recording tools, and not the one that ends the session.
    const [type] = helped.helpers!.types;
    expect(type!.tools).toEqual(expect.arrayContaining(["browser_open", "save_source", "search_source", "record_finding"]));
    expect(type!.tools).not.toContain("finish_research");
    expect(type!.tools).not.toContain("read_pdf");
    expect(researchProfile({ dir: temp(), assignment, helpers: { maxWorking: 2 }, pdf: { reader: async () => ({ text: "", by: "test" }) } }).helpers).toMatchObject({ maxWorking: 2, maxAgents: 6, types: [{ tools: expect.arrayContaining(["read_pdf"]) }] });
    // It is told the same rules on sources, and to answer in words.
    expect(helped.helpers!.role).toContain("You read the law for Claire's rule researcher");
    expect(helped.helpers!.role).toContain("Rely only on an official source.");
    expect(helped.helpers!.role).toContain("Put no figure in your answer that you did not record.");
    expect(helped.helpers!.role).not.toContain("finish_research");
  });

  it("gives a session with helpers code mode, and keeps recording and ending for the model itself", () => {
    // A session that works alone reads every page itself.
    const alone = researchProfile({ dir: temp(), assignment });
    expect(alone).not.toHaveProperty("codemode");
    expect(alone.role).not.toContain("codemode");
    expect(researchProfile({ dir: temp(), assignment, codemode: true })).toMatchObject({ codemode: true });

    // One with helpers controls more than it reads, and is told what a script is for and what it cannot do.
    const helped = researchProfile({ dir: temp(), assignment, helpers: true });
    expect(helped.codemode).toBe(true);
    expect(helped.role).toContain("codemode runs a script you write.");
    expect(helped.role).toContain("A script cannot record a finding, and cannot end the research. record_finding and finish_research are yours to call.");
    expect(researchProfile({ dir: temp(), assignment, helpers: true, codemode: false })).not.toHaveProperty("codemode");
    expect(researchProfile({ dir: temp(), assignment, helpers: true, codemode: false }).role).not.toContain("codemode");
    // A helper is told nothing of scripts and is not given the tool.
    expect(helped.helpers!.role).not.toContain("codemode");
    expect(helped.helpers!.types[0]!.tools).not.toContain("codemode");

    // Who may call each tool: a script can read, save and search. Only the model records a finding or ends the session.
    const extension = createResearchExtension({ dir: temp(), assignment, host: {} as never });
    const callers = Object.fromEntries((extension.tools ?? []).map((tool) => [tool.name, (tool as { callers?: string[] }).callers]));
    expect(callers).toEqual({ save_source: undefined, search_source: undefined, record_finding: ["model"], finish_research: ["model"] });
  });

  it("gives back passages as the copy has them", () => {
    expect(passages("One.\n\nThe waiting period is seven days.\n\nThree.\n\nFour.", "seven waiting", { around: 0 })).toEqual(["The waiting period is seven days."]);
    expect(passages("One.\nTwo.", "nine")).toEqual([]);
  });
});

describe("reading a PDF", () => {
  const PDF_URL = "https://edd.example.gov/files/tutorial.pdf";
  const pdfBytes = new TextEncoder().encode("%PDF-1.7\n1 0 obj\n<<>>\nendobj\n");
  const pdfResponse = (): Response => new Response(pdfBytes, { status: 200, headers: { "content-type": "application/pdf" } });
  /** A site as a function: what each address answers. Every address asked is kept. */
  function site(pages: Record<string, () => Response>) {
    const asked: string[] = [];
    const get = (async (input: URL | RequestInfo) => {
      const url = String(input);
      asked.push(url);
      return (pages[url] ?? (() => new Response("gone", { status: 404 })))();
    }) as typeof fetch;
    return { get, asked };
  }

  it("joins the lines a column broke, and leaves headings and list items on their own", () => {
    expect(reflow("# FILE A CLAIM\nIf you already filed a disability\nclaim in the last 60 days you\nwill see this alert\n\n\n- Select Continue\nto go on\n- Select Cancel\u0000\r\n\n![logo]()\n")).toBe(
      "# FILE A CLAIM\nIf you already filed a disability claim in the last 60 days you will see this alert\n\n- Select Continue to go on\n- Select Cancel",
    );
  });

  it("downloads only from a public https address that is not blocked, also after a redirect", async () => {
    const { get, asked } = site({
      [PDF_URL]: pdfResponse,
      "https://edd.example.gov/moved.pdf": () => new Response(null, { status: 302, headers: { location: "/files/tutorial.pdf" } }),
      "https://edd.example.gov/to-sign-in.pdf": () => new Response(null, { status: 302, headers: { location: "https://portal.sign-in.example.gov/file.pdf" } }),
      "https://edd.example.gov/page.pdf": () => new Response("<html>Not found</html>", { status: 200, headers: { "content-type": "text/html" } }),
    });
    const options = { fetch: get, blockHosts: ["sign-in.example.gov"] };
    expect((await downloadPdf("https://edd.example.gov/moved.pdf", options)).url).toBe(PDF_URL);

    await expect(downloadPdf("http://edd.example.gov/files/tutorial.pdf", options)).rejects.toThrow("Only https addresses are read");
    await expect(downloadPdf("https://127.0.0.1/a.pdf", options)).rejects.toThrow("is not a public site");
    await expect(downloadPdf("https://localhost/a.pdf", options)).rejects.toThrow("is not a public site");
    await expect(downloadPdf("https://sign-in.example.gov/a.pdf", options)).rejects.toThrow("Research does not read sign-in.example.gov");
    await expect(downloadPdf("https://edd.example.gov/to-sign-in.pdf", options)).rejects.toThrow("Research does not read portal.sign-in.example.gov");
    await expect(downloadPdf("https://edd.example.gov/page.pdf", options)).rejects.toThrow("did not give a PDF (it gave text/html)");
    await expect(downloadPdf("https://edd.example.gov/none.pdf", options)).rejects.toThrow("answered HTTP 404");
    // A blocked host is never asked for anything.
    expect(asked.some((url) => url.includes("sign-in.example.gov"))).toBe(false);
    expect(asked.some((url) => url.includes("127.0.0.1") || url.includes("localhost") || url.startsWith("http:"))).toBe(false);
  });

  /** A stand-in for OpenRouter: it answers each parser by name, and keeps what it was asked. */
  function parser(answers: Record<string, string[] | { status: number; message: string }>) {
    const asked: Array<{ engine: string; authorization: string | null; model: string; file: string }> = [];
    const post = (async (_input: URL | RequestInfo, init?: RequestInit) => {
      const body = JSON.parse(String(init?.body)) as { model: string; plugins: Array<{ pdf: { engine: string } }>; messages: Array<{ content: Array<{ type: string; file?: { file_data: string } }> }> };
      const engine = body.plugins[0]!.pdf.engine;
      asked.push({ engine, authorization: new Headers(init?.headers).get("authorization"), model: body.model, file: body.messages[0]!.content.find((part) => part.type === "file")!.file!.file_data.slice(0, 28) });
      const answer = answers[engine]!;
      if (!Array.isArray(answer)) return Response.json({ error: { message: answer.message } }, { status: answer.status });
      return Response.json({ choices: [{ message: { content: "read", annotations: [{ type: "file", file: { hash: "h", name: "document.pdf", content: answer.map((text) => ({ type: "text", text })) } }] } }], usage: { cost: 0, cost_details: { upstream_inference_cost: 0.001 } } });
    }) as typeof fetch;
    return { post, asked };
  }
  const FREE_PARSE = ['<file name="document.pdf">', "# document.pdf\n## Metadata\n- PDFFormatVersion=1.6\n- Title=SDI Online Tutorial\n- Producer=A PDF library\n\n\n## Contents\n### Page 1\n# FILE A CLAIM\nIf you already filed a disability\nclaim in the last 60 days you\nwill see this alert\n\n\n### Page 2\nSelect Continue to file a new claim. The Employment Development Department reviews each claim it receives and tells you by mail what it decided, most often within fourteen days of the day the claim was complete.\n", "</file>"];

  it("asks the free parser, and keeps the document's own text without the parser's wrapping", async () => {
    const { post, asked } = parser({ "cloudflare-ai": FREE_PARSE });
    const read = await openRouterPdfReader({ apiKey: "or-test-key", fetch: post })({ url: PDF_URL, bytes: pdfBytes });
    expect(asked).toMatchObject([{ engine: "cloudflare-ai", authorization: "Bearer or-test-key", file: "data:application/pdf;base64," }]);
    expect(read).toMatchObject({ title: "SDI Online Tutorial", pages: 2, by: "OpenRouter cloudflare-ai", costUsd: 0.001 });
    expect(read.text.startsWith("### Page 1\n# FILE A CLAIM\nIf you already filed a disability claim in the last 60 days you will see this alert")).toBe(true);
    expect(read.text).not.toContain("PDFFormatVersion");
    expect(read.text).not.toContain("<file");
  });

  it("reads a scan again with the paid parser, unless told not to", async () => {
    const scan = ['<file name="document.pdf">', "# document.pdf\n## Metadata\n- PDFFormatVersion=1.4\n\n\n## Contents\n### Page 1\n", "</file>"];
    const ocr = ["The first seven days of your claim are a non-payable waiting period. ".repeat(4)];
    const both = parser({ "cloudflare-ai": scan, "mistral-ocr": ocr });
    const read = await openRouterPdfReader({ apiKey: "k", fetch: both.post })({ url: PDF_URL, bytes: pdfBytes });
    expect(both.asked.map((a) => a.engine)).toEqual(["cloudflare-ai", "mistral-ocr"]);
    expect(read).toMatchObject({ by: "OpenRouter mistral-ocr", costUsd: 0.002 });
    expect(read.text).toContain("non-payable waiting period");

    const free = parser({ "cloudflare-ai": scan, "mistral-ocr": ocr });
    expect((await openRouterPdfReader({ apiKey: "k", fetch: free.post, ocr: false })({ url: PDF_URL, bytes: pdfBytes })).by).toBe("OpenRouter cloudflare-ai");
    expect(free.asked.map((a) => a.engine)).toEqual(["cloudflare-ai"]);
  });

  it("says why when the parser refuses, without the key in the words", async () => {
    const { post } = parser({ "cloudflare-ai": { status: 402, message: "Insufficient credits" } });
    const failed = openRouterPdfReader({ apiKey: "or-secret-key", fetch: post })({ url: PDF_URL, bytes: pdfBytes });
    await expect(failed).rejects.toThrow("The PDF parser refused the file (HTTP 402): Insufficient credits");
    await expect(failed).rejects.not.toThrow("or-secret-key");
  });

  const assignment: Assignment = { id: "a1", kind: "recheck", title: "One figure", brief: "Find it.", seeds: [], questions: [{ id: "t.alert-days", kind: "figure", ask: "Days in which an earlier claim raises an alert", unit: "days" }] };
  const reader: PdfReader = async () => ({ text: reflow(FREE_PARSE[1]!.split("## Contents")[1]!), title: "SDI Online Tutorial", pages: 2, by: "a test reader", costUsd: 0 });

  function setup(pdf: Parameters<typeof createResearchExtension>[0]["pdf"], page?: typeof PAGE) {
    const dir = temp();
    const { host, notes } = fakeHost(() => page);
    const extension = createResearchExtension({ dir, assignment, host, pdf });
    const call = async (name: string, args: unknown): Promise<Out> => (extension.tools?.find((t) => t.name === name) as unknown as { execute(args: unknown, api: unknown): Promise<Out> }).execute(args, {});
    const text = (out: Out): string => out.output.map((part) => part.text ?? "").join("\n");
    return { dir, call, text, notes, names: (extension.tools ?? []).map((t) => t.name) };
  }

  it("saves a PDF's text as a source, so a quote from it is checked like any other", async () => {
    const { get } = site({ [PDF_URL]: pdfResponse });
    const { dir, call, text, notes } = setup({ reader, fetch: get });
    const out = await call("read_pdf", { url: PDF_URL });
    expect(out.isError).toBeUndefined();
    const id = /Saved as "([^"]+)"/.exec(text(out))![1]!;
    expect(text(out)).toContain("SDI Online Tutorial, 2 pages");
    expect(readSource(dir, id)!.meta).toMatchObject({ url: PDF_URL, title: "SDI Online Tutorial", via: "PDF text by a test reader" });

    // The PDF broke this sentence over three lines. The copy holds it as one.
    const quote = "If you already filed a disability claim in the last 60 days you will see this alert";
    expect(text(await call("search_source", { source: id, words: "last 60 days alert" }))).toContain(quote);
    const taken = await call("record_finding", handIn({ source: id, answers: "t.alert-days", topic: "Alert for an earlier claim", statement: "A person who filed a claim in the last 60 days is shown an alert.", value: 60, quote }));
    expect(taken.isError).toBeUndefined();
    expect(readFindings(dir)).toMatchObject([{ answers: "t.alert-days", value: 60, source: id, url: PDF_URL }]);
    expect(notes.map((n) => n.name)).toEqual(["source.saved", "finding.recorded"]);
  });

  it("tells the model why a PDF was not read, and goes on", async () => {
    const { get } = site({ "https://edd.example.gov/page.pdf": () => new Response("<html></html>", { status: 200, headers: { "content-type": "text/html" } }) });
    const { call, text, notes } = setup({ reader, fetch: get, blockHosts: ["sign-in.example.gov"] });
    for (const [url, why] of [["https://edd.example.gov/page.pdf", "did not give a PDF"], ["https://sign-in.example.gov/a.pdf", "Research does not read sign-in.example.gov"]] as const) {
      const out = await call("read_pdf", { url });
      expect(out.isError).toBe(true);
      expect(text(out)).toContain(why);
    }
    expect(notes.map((n) => n.name)).toEqual(["pdf.refused", "pdf.refused"]);

    const blank = setup({ reader: async () => ({ text: "Page 1", by: "a test reader" }), fetch: site({ [PDF_URL]: pdfResponse }).get });
    expect(blank.text(await blank.call("read_pdf", { url: PDF_URL }))).toContain("This PDF gave almost no text");
  });

  it("has a refused PDF read where it is, and holds where that ended to the same limits", async () => {
    const refusing = site({ [PDF_URL]: () => new Response("Request blocked", { status: 403 }), "https://edd.example.gov/gone.pdf": () => new Response("gone", { status: 404 }) });
    const asked: string[] = [];
    const whenRefused: PdfByAddress = async (url) => {
      asked.push(url);
      return { text: reflow(FREE_PARSE[1]!.split("## Contents")[1]!), title: "SDI Online Tutorial", pages: 2, by: "a far reader", credits: 2, url: url.includes("moved") ? "https://portal.sign-in.example.gov/file.pdf" : url };
    };
    const { dir, call, text, notes } = setup({ reader, whenRefused, fetch: refusing.get, blockHosts: ["sign-in.example.gov"] });
    const out = await call("read_pdf", { url: PDF_URL });
    expect(out.isError).toBeUndefined();
    expect(readSource(dir, /Saved as "([^"]+)"/.exec(text(out))![1]!)!.meta).toMatchObject({ url: PDF_URL, via: "PDF text by a far reader" });
    expect(notes.at(-1)).toMatchObject({ name: "source.saved", data: { credits: 2 } });

    // Only a 403 goes the other road. A missing file is a missing file, and a blocked host is never handed on.
    expect(text(await call("read_pdf", { url: "https://edd.example.gov/gone.pdf" }))).toContain("answered HTTP 404");
    expect(text(await call("read_pdf", { url: "https://sign-in.example.gov/a.pdf" }))).toContain("Research does not read sign-in.example.gov");
    expect(asked).toEqual([PDF_URL]);

    // The far reader followed a redirect to a blocked host: what it read is not kept.
    const moved = setup({ reader, whenRefused, fetch: site({ "https://edd.example.gov/moved.pdf": () => new Response("no", { status: 403 }) }).get, blockHosts: ["sign-in.example.gov"] });
    const kept = await moved.call("read_pdf", { url: "https://edd.example.gov/moved.pdf" });
    expect(kept.isError).toBe(true);
    expect(moved.text(kept)).toContain("Research does not read portal.sign-in.example.gov");

    // With no other road, the refusal is what the model is told.
    const alone = setup({ reader, fetch: refusing.get });
    expect(alone.text(await alone.call("read_pdf", { url: PDF_URL }))).toContain("The PDF was not read: edd.example.gov answered HTTP 403");
  });

  it("reads a PDF through Firecrawl's scrape, and takes only a PDF", async () => {
    const calls: Array<{ url: string; authorization: string | null; body: unknown }> = [];
    const answers: Record<string, unknown> = {
      [PDF_URL]: { success: true, data: { markdown: "## File Your Claim\n\nIf you already filed a disability\nclaim in the last 60 days you\nwill see this alert", metadata: { statusCode: 200, contentType: "application/pdf", title: "SDI Online Tutorial", numPages: 26, url: PDF_URL, creditsUsed: 26 } } },
      "https://edd.example.gov/page": { success: true, data: { markdown: "A web page", metadata: { statusCode: 200, contentType: "text/html" } } },
      "https://edd.example.gov/refused.pdf": { success: true, data: { markdown: "", metadata: { statusCode: 403, contentType: "text/html" } } },
    };
    const post = (async (input: URL | RequestInfo, init?: RequestInit) => {
      const body = JSON.parse(String(init?.body)) as { url: string };
      calls.push({ url: String(input), authorization: new Headers(init?.headers).get("authorization"), body });
      return answers[body.url] ? Response.json(answers[body.url]) : Response.json({ success: false, error: "Payment required" }, { status: 402 });
    }) as typeof fetch;
    const read = firecrawlPdfReader({ apiKey: "fc-test-key", apiUrl: "https://firecrawl.test/", fetch: post });

    expect(await read(PDF_URL)).toEqual({ text: "## File Your Claim\n\nIf you already filed a disability claim in the last 60 days you will see this alert", title: "SDI Online Tutorial", pages: 26, credits: 26, url: PDF_URL, by: "Firecrawl scrape" });
    expect(calls[0]).toEqual({ url: "https://firecrawl.test/v2/scrape", authorization: "Bearer fc-test-key", body: { url: PDF_URL, formats: ["markdown"] } });
    await expect(read("https://edd.example.gov/page")).rejects.toThrow("did not give a PDF (it gave text/html)");
    await expect(read("https://edd.example.gov/refused.pdf")).rejects.toThrow("The site answered HTTP 403 to Firecrawl too");
    await expect(read("https://edd.example.gov/other.pdf")).rejects.toThrow("Firecrawl did not read the PDF (HTTP 402): Payment required");
  });

  it("is a tool only for a session that was given a reader", async () => {
    expect(setup(undefined).names).toEqual(["save_source", "search_source", "record_finding", "finish_research"]);
    expect(setup({ reader }).names).toEqual(["save_source", "read_pdf", "search_source", "record_finding", "finish_research"]);
    expect(researchProfile({ dir: temp(), assignment }).role).not.toContain("read_pdf");
    expect(researchProfile({ dir: temp(), assignment, pdf: { reader } }).role).toContain("call read_pdf with the PDF's address");

    // A model that opened the PDF in the browser is pointed to the tool.
    const onPdf = setup({ reader }, { url: PDF_URL, title: "", text: "" });
    expect(onPdf.text(await onPdf.call("save_source", {}))).toContain(`Call read_pdf with "${PDF_URL}"`);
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

  it("takes a page that states an older row of ours as a confirmation of that row, not of today's value", () => {
    const pack: RulePack = { ...PACK, params: [{ id: "t.cap", label: "Most paid in a year", unit: "usd", source: agency("page"), values: [{ from: "2025-01-01", value: 100 }, { from: "2026-01-01", value: 200 }] }] };
    const old = finding(1, { answers: "t.cap", value: 100, unit: "usd", effectiveFrom: "2025-01-01", quote: "The most is $100 in 2025." });
    const only = changeSet({ pack, date: "2026-12-11", findings: [old] });
    // Nothing answers the 200 we hold today, so the figure is not confirmed and no confirmation is written for it.
    expect(only.figures[0]).toMatchObject({ verdict: "not-found", held: 200, checks: [{ verdict: "confirmed", current: false, on: "2025-01-01", held: 100 }] });
    expect(counts(only)).toMatchObject({ confirmed: 0, notFound: 1 });
    expect(records(only).confirmed).toEqual([]);
    expect(reportMarkdown({ set: only, sessions: [] })).toContain("| 100 usd | confirmed for 2025-01-01, not for today | 100 usd from 2025-01-01 |");

    // With a page for today's value too, the confirmation rests on that page, though the older finding came first.
    const both = changeSet({ pack, date: "2026-12-11", findings: [old, finding(2, { answers: "t.cap", value: 200, unit: "usd", quote: "The most is $200." })] });
    expect(both.figures[0]!.verdict).toBe("confirmed");
    expect(records(both).confirmed).toMatchObject([{ param: "t.cap", value: 200, source: { quote: "The most is $200." } }]);
  });

  it("holds a law older than the pack's first row against that first row", () => {
    const one = (over: Partial<Finding>) => changeSet({ pack: PACK, date: "2026-12-11", findings: [finding(1, over)] }).figures.find((f) => f.id === "t.max-weeks")!;
    const same = one({ answers: "t.max-weeks", value: 52, unit: "weeks", level: "statute", effectiveFrom: "1994-01-01" });
    expect(same.verdict).toBe("confirmed");
    expect(same.checks[0]).toMatchObject({ on: "2025-01-01", held: 52 });
    expect(one({ answers: "t.max-weeks", value: 39, unit: "weeks", level: "statute", effectiveFrom: "1994-01-01" }).verdict).toBe("differs");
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

  it("drops a finding that repeats an earlier one exactly, and keeps the same value from other words", () => {
    const [a, b] = twoSessions();
    const again = temp();
    const copy = writeSource(again, PAGE, "2026-12-11T18:10:00.000Z");
    const record = (n: number, input: Record<string, unknown>): void => {
      const check = checkFinding(input, (id) => readSource(again, id));
      if (!check.ok) throw new Error(check.problems.join(" "));
      writeFileSync(join(again, "findings.jsonl"), `${JSON.stringify({ n, ...check.finding, by: "ca-ui-code" })}\n`, { flag: "a" });
    };
    // A helper read the same page and recorded the same sentence under the same question, in words of its own.
    record(1, handIn({ source: copy.id, answers: "t.waiting-days", statement: "A claim pays nothing for its first seven days.", quote: "The first seven days  of your claim are a non-payable waiting period." }));
    // The same question and value under another id is another finding, and so is the same value from other words.
    record(2, handIn({ source: copy.id, answers: "t.other-days" }));
    record(3, handIn({ source: copy.id, answers: "t.late-after-days", topic: "Late after", value: 49, quote: "File no later than 49 days after your disability begins. You will be paid about 70 percent of your wages" }));

    const out = temp();
    const merged = mergeWork([a!, b!, again], out);
    expect(merged.map((f) => [f.n, f.answers, f.by])).toEqual([
      [1, "t.waiting-days", undefined],
      [2, "t.late-after-days", undefined],
      [3, "x.why", undefined],
      [4, "t.other-days", "ca-ui-code"],
      [5, "t.late-after-days", "ca-ui-code"],
    ]);
    // The report says how many were handed in and how many were dropped.
    writeCycle(out, { pack: PACK, date: "2026-12-11", assignments: [], sessions: [{ ...sessions[0]!, findings: 6 }] });
    expect(readFileSync(join(out, "report.md"), "utf8")).toContain("Findings taken: 6. Exact repeats dropped: 1, which leaves 5.");
    expect(checkCycle(out)).toEqual([]);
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

    // A reviewer has the branch checked out. A commit would move it under their files, so the proposal is refused and the branch stays where it is.
    const head = git("rev-parse", proposal.branch);
    git("checkout", "--quiet", proposal.branch);
    writeFileSync(join(from, "report.md"), "# Rule research, read a third time\n");
    await expect(proposer.propose(proposal)).rejects.toThrow(`The branch ${proposal.branch} is checked out at`);
    expect(git("rev-parse", proposal.branch)).toBe(head);
    expect(git("status", "--porcelain")).toBe("");
    git("checkout", "--quiet", "main");
    expect((await proposer.propose(proposal)).commit).not.toBe("");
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

  it("gives a run started anew on the same day a work folder of its own, and a failed run the one it had", async () => {
    let now = Date.parse("2026-12-11T18:00:00.000Z");
    const sessions: string[] = [];
    const proposals: string[] = [];
    let broken = false;
    const engine = new WorkflowEngine({
      store: ":memory:",
      clock: { now: () => new Date(now) },
      workflows: [researchWorkflow({ pack: PACK, perSession: 3 })],
      activities: {
        "research.session": (input: { cycle: string; work: string; assignment: Assignment }): SessionSummary => {
          sessions.push(`${input.cycle} in ${input.work}`);
          return { assignment: input.assignment.id, title: input.assignment.title, kind: input.assignment.kind, outcome: "complete", questions: 1, findings: 1, refused: 0, sources: 1, notFound: [], leads: [], summary: "", turns: 1, browserSteps: 1, costUsd: 0 };
        },
        "research.propose": (input: { cycle: string; work: string; date: string }): CycleResult => {
          if (broken) throw new Error("The repository could not be reached.");
          proposals.push(`${input.cycle} in ${input.work}`);
          return { cycle: input.cycle, date: input.date, counts: counts(changeSet({ pack: PACK, date: input.date, findings: [] })), proposal: { kind: "local-branch", branch: `rules/research-${input.cycle}`, commit: "abc", into: "rules", pushed: false }, problems: [] };
        },
      },
    });
    const request = { type: RESEARCH_REQUESTED, subject: PACK.id, payload: { only: ["recheck-test.pack-1"] } };
    const first = await engine.ingest(request);
    await engine.idle();
    const runId = first.started[0]!;
    expect(engine.run(runId)).toMatchObject({ status: "completed" });

    // The same day, a finished run is asked for again: the cycle keeps its name, and its sessions work in a folder the first run never used.
    expect((await engine.ingest(request)).restarted).toEqual([runId]);
    await engine.idle();
    expect(sessions).toEqual(["2026-12-11 in 2026-12-11", "2026-12-11 in 2026-12-11.run-2"]);

    // A third run fails at the proposal, on both tries.
    broken = true;
    await engine.ingest(request);
    await engine.idle();
    now = engine.nextWakeAt()!.getTime();
    await engine.tick();
    await engine.idle();
    expect(engine.run(runId)).toMatchObject({ status: "failed" });

    // Asked for again, the failed run goes on: no session is run a second time, and the proposal is made from the folder they worked in.
    broken = false;
    expect(await engine.ingest(request)).toMatchObject({ retried: [runId], restarted: [] });
    await engine.idle();
    expect(engine.run(runId)).toMatchObject({ status: "completed" });
    expect(sessions).toEqual(["2026-12-11 in 2026-12-11", "2026-12-11 in 2026-12-11.run-2", "2026-12-11 in 2026-12-11.run-3"]);
    expect(proposals).toEqual(["2026-12-11 in 2026-12-11", "2026-12-11 in 2026-12-11.run-2", "2026-12-11 in 2026-12-11.run-3"]);
    await engine.close();
  });
});

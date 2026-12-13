/**
 * The research profile: what a session that reads the law has besides its
 * browser.
 *
 * - `save_source` keeps a copy of the page the model is on.
 * - `read_pdf`, when the session is given a PDF reader, does for a PDF what
 *   `save_source` does for a page: the browser cannot show one, so it is
 *   downloaded, read into text, and saved as a source.
 * - `search_source` finds words in a saved copy and gives the passages back
 *   as the copy has them, so a quote can be copied exactly from a long page.
 * - `record_finding` hands in one finding. Code holds it against the saved
 *   copy (`checkFinding`) and refuses it with the reason when it does not
 *   stand, so the model can put it right while it still has the page.
 * - `finish_research` ends the session. It is refused until every question of
 *   the assignment has a finding or is listed as not found.
 *
 * With `helpers`, the session's agent can start helpers: researchers with a
 * browser of their own, one for each body of law (see `prompt.ts`). A helper
 * has every tool here but `finish_research`. It saves its own sources and
 * records its own findings into the same work folder, and each of its
 * findings carries its name. A finding is taken only from a copy its
 * recorder saved. `finish_research` is refused while a helper still works.
 *
 * With `codemode` (on when the session has helpers, unless told otherwise),
 * the session's own agent may also write scripts that call these tools. A
 * script can read, save and search. It cannot record a finding or end the
 * session: those two are the model's own calls (`callers: ["model"]`), since
 * a finding carries a judgment on a page the model has to have read.
 *
 * Everything is written to one work folder: `sources/` and `findings.jsonl`.
 * The profile is plain data and a function, and fits the agent's `Profile`
 * by shape. This package does not know the agent.
 */
import { appendFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { READING_TOOLS, type BrowserDriver, type BrowserToolName } from "@claire/browser";
import { defineExtension, defineTool, type Extension } from "@earendil-works/pi-durable";
import { arr, num, obj, oneOf, opt, str } from "@earendil-works/pi-schema";
import type { Assignment } from "./assignment.ts";
import { checkFinding, UNITS, type Finding } from "./finding.ts";
import { downloadPdf, PdfError, publicAddress, type PdfByAddress, type PdfReader, type PdfText } from "./pdf.ts";
import type { AgentType } from "pi-background-agents";
import { TOOLS as AGENT_TOOLS } from "pi-background-agents";
import { FINISH_TOOL, HELPER_INSTRUCTIONS, HELPER_TYPE, helperRole, PDF_TOOL, RECORD_TOOL, RESEARCH_NUDGE, researchRole, SAVE_TOOL, type HelperLimits } from "./prompt.ts";
import { plain, readSource, writeSource, type SavedSource } from "./source.ts";

export const FINDINGS_FILE = "findings.jsonl";
export const SEARCH_TOOL = "search_source";

/** The most of one page that is kept. A whole title of a code on one page is cut here, and the model is told. */
const MAX_PAGE_CHARS = 400_000;
/** A page with less text than this is an error page, a blank shell, or a challenge to prove one is human. */
const MIN_PAGE_CHARS = 200;

/** What the research tools reach in the session that hosts them. The agent's `ProfileHost` fits. */
export interface ResearchHost {
  driver: BrowserDriver;
  now: () => Date | Promise<Date>;
  note: (name: string, data?: unknown) => void;
  /** The browser of the conversation a tool call came from. Without it every call reads `driver`. */
  driverOf?: (conversationId: string) => BrowserDriver;
  /** The name of the helper a conversation is. Undefined for the session's own agent. */
  helperOf?: (conversationId: string) => Promise<string | undefined>;
  /** The helpers that have not finished their work. */
  working?: () => Promise<string[]>;
}

/** The helpers a session may start. The agent's `Helpers` fits by shape. */
export interface HelperPlan extends HelperLimits {
  /** What a helper is told in place of the session's role. */
  role: string;
  types: AgentType[];
}

/** Helpers working at once, and in one session. Each holds a cloud browser that is paid by the minute. */
export const HELPER_LIMITS: HelperLimits = { maxWorking: 3, maxAgents: 6 };
/** Tool rounds one piece of a helper's work may take: the same as a session's. A stop for a helper that loops. The session's time limit ends a long one sooner. */
const HELPER_TURNS = 500;

export interface ResearchProfile {
  name: string;
  role: string;
  tools: (host: ResearchHost) => Extension;
  closingTool: string;
  nudge: string;
  browserTools: readonly BrowserToolName[];
  /** The session's own agent may write scripts that call its tools. The agent's `Profile` reads it. */
  codemode?: boolean;
  helpers?: HelperPlan;
}

/** What a session needs to read PDFs. Without it the session has no `read_pdf` tool. */
export interface PdfAccess {
  reader: PdfReader;
  /**
   * Reads a PDF where it is, for a site that answers this machine's download
   * with 403. Used only then. Without it, such a PDF is reported as refused.
   */
  whenRefused?: PdfByAddress;
  /** Hosts no PDF is fetched from. Give the list the research browser is held to. */
  blockHosts?: readonly string[];
  fetch?: typeof fetch;
}

export interface ResearchProfileOptions {
  dir: string;
  assignment: Assignment;
  pdf?: PdfAccess;
  /** Let the session start helpers. `true` takes `HELPER_LIMITS`. Default: none. */
  helpers?: boolean | Partial<HelperLimits>;
  /**
   * Give the session's own agent code mode: scripts that call its tools, with only their output coming back to it.
   * Default: on for a session with helpers, which controls more than it reads, and off for one that works alone.
   */
  codemode?: boolean;
}

export interface NotFound {
  /** The question's id. */
  id: string;
  /** Where the session looked, and what stood in the way. */
  tried: string;
}

/** What `finish_research` was called with. */
export interface ResearchClosing {
  summary: string;
  notFound: NotFound[];
  leads: string[];
}

export function readFindings(dir: string): Finding[] {
  const path = join(dir, FINDINGS_FILE);
  if (!existsSync(path)) return [];
  return readFileSync(path, "utf8")
    .split("\n")
    .filter((line) => line.trim())
    .map((line) => JSON.parse(line) as Finding);
}

/** Passages of `text` that hold every one of `words`, each with the lines around it. Longest match first is not tried: the order is the page's. */
export function passages(text: string, words: string, options: { most?: number; around?: number } = {}): string[] {
  const wanted = plain(words).toLowerCase().split(" ").filter(Boolean);
  if (wanted.length === 0) return [];
  const paragraphs = text.split(/\n+/).map((line) => line.trim()).filter(Boolean);
  const whole = plain(words).toLowerCase();
  const hit = (line: string): boolean => {
    const lower = plain(line).toLowerCase();
    return lower.includes(whole) || wanted.every((word) => lower.includes(word));
  };
  const found: string[] = [];
  const around = options.around ?? 1;
  let last = -1;
  for (let i = 0; i < paragraphs.length && found.length < (options.most ?? 6); i++) {
    if (!hit(paragraphs[i]!) || i <= last) continue;
    const from = Math.max(last + 1, i - around);
    last = Math.min(paragraphs.length - 1, i + around);
    found.push(paragraphs.slice(from, last + 1).join("\n"));
  }
  return found;
}

const say = (text: string, isError = false) => ({ output: [{ type: "text" as const, text }], ...(isError ? { isError: true } : {}) });

/** The profile of a session that researches one assignment and writes what it finds under `dir`. */
export function researchProfile(options: ResearchProfileOptions): ResearchProfile {
  const pdf = options.pdf !== undefined;
  const limits: HelperLimits | undefined = options.helpers ? { ...HELPER_LIMITS, ...(options.helpers === true ? {} : options.helpers) } : undefined;
  const helpers: HelperPlan | undefined = limits && {
    ...limits,
    role: helperRole({ pdf }),
    types: [
      {
        name: HELPER_TYPE,
        description: "Reads one body of law, or one long document, in a browser of its own, and records what it finds for the questions it is given.",
        instructions: HELPER_INSTRUCTIONS,
        // Everything the session has but the tool that ends it.
        tools: [...READING_TOOLS, SAVE_TOOL, ...(pdf ? [PDF_TOOL] : []), SEARCH_TOOL, RECORD_TOOL],
        context: "fresh",
        maxTurns: HELPER_TURNS,
      },
    ],
  };
  const codemode = options.codemode ?? limits !== undefined;
  return {
    name: "research",
    role: researchRole({ pdf, helpers: limits, codemode }),
    tools: (host) => createResearchExtension({ ...options, host }),
    closingTool: FINISH_TOOL,
    nudge: RESEARCH_NUDGE,
    browserTools: READING_TOOLS,
    ...(codemode ? { codemode } : {}),
    ...(helpers ? { helpers } : {}),
  };
}

export function createResearchExtension(options: ResearchProfileOptions & { host: ResearchHost }): Extension {
  const { dir, assignment, host, pdf } = options;
  mkdirSync(dir, { recursive: true });
  /**
   * Who saved each copy in this run of the session: "" for the session's own
   * agent, or a helper's name. A finding is taken only from a copy its
   * recorder saved, so nobody records on another's reading. A copy from before
   * a restart is not in here, and is open to all.
   */
  const savedBy = new Map<string, Set<string>>();
  const keep = (source: SavedSource, who: { by?: string }): void => void savedBy.set(source.id, (savedBy.get(source.id) ?? new Set<string>()).add(who.by ?? ""));
  const asked = new Set(assignment.questions.map((q) => q.id));
  type Caller = { conversationId?: unknown };
  const browser = (api: Caller): BrowserDriver => host.driverOf?.(String(api.conversationId ?? "")) ?? host.driver;
  /** `{ by: name }` when a helper made the call. */
  const reader = async (api: Caller): Promise<{ by?: string }> => {
    const by = await host.helperOf?.(String(api.conversationId ?? ""));
    return by ? { by } : {};
  };

  const tools = [
    defineTool({
      name: SAVE_TOOL,
      description: "Keep a copy of the page you are on, as it reads now, and get its id. Call it on every page you will quote from, before you record a finding from it.",
      parameters: obj({}),
      execute: async (_args, api) => {
        const driver = browser(api);
        const page = await driver.pageText();
        if (!page || !/^https?:/.test(page.url)) return say("There is no page to save. Open one first.", true);
        if (pdf && /\.pdf($|[?#])/i.test(page.url)) return say(`This address is a PDF, and the browser cannot show its text. Call ${PDF_TOOL} with "${page.url}".`, true);
        if (page.text.trim().length < MIN_PAGE_CHARS) {
          return say(`This page has almost no text (${page.text.trim().length} characters), so it was not saved. It may be an error page, or the site may have refused the browser. Do not try to get past a refusal. Look for the same thing on another official page.`, true);
        }
        const cut = page.text.length > MAX_PAGE_CHARS;
        const source = writeSource(dir, { ...page, text: cut ? page.text.slice(0, MAX_PAGE_CHARS) : page.text }, (await host.now()).toISOString(), `${driver.engine} browser`);
        const who = await reader(api);
        keep(source, who);
        host.note("source.saved", { ...source, ...who });
        return say(
          `Saved as "${source.id}": ${source.title || "(no title)"}, ${source.chars} characters, from ${source.host}.${cut ? " The page was longer than what is kept. A quote from past the cut will not be found." : ""}\nRecord what this page establishes now, with source "${source.id}". To copy a passage exactly, ${SEARCH_TOOL} gives it back as the copy has it.`,
        );
      },
    }),
    ...(pdf
      ? [
          defineTool({
            name: PDF_TOOL,
            description: `Read a PDF at a public address. The browser cannot show a PDF. This downloads it, saves its text as a source, and gives you its id, the same as ${SAVE_TOOL} does for a page.`,
            parameters: obj({ url: str({ description: "The PDF's full address, starting with https://." }) }),
            execute: async (args: { url: string }, api: Caller) => {
              try {
                let file: { url: string };
                let read: PdfText;
                try {
                  const got = await downloadPdf(args.url, { blockHosts: pdf.blockHosts, fetch: pdf.fetch });
                  file = got;
                  read = await pdf.reader(got);
                } catch (error) {
                  // The site would not give this machine the file. The other road has it read where it is.
                  if (!(error instanceof PdfError) || error.status !== 403 || !pdf.whenRefused) throw error;
                  read = await pdf.whenRefused(args.url);
                  // It followed its own redirects, so where it ended is held to the block list here.
                  file = { url: publicAddress(read.url ?? args.url, pdf.blockHosts).href };
                }
                if (read.text.trim().length < MIN_PAGE_CHARS) {
                  return say(`This PDF gave almost no text (${read.text.trim().length} characters), so it was not saved. It may be a scan that could not be read. Look for the same thing on another official page.`, true);
                }
                const cut = read.text.length > MAX_PAGE_CHARS;
                const title = read.title || decodeURIComponent(new URL(file.url).pathname.split("/").pop() ?? "");
                const source = writeSource(dir, { url: file.url, title, text: cut ? read.text.slice(0, MAX_PAGE_CHARS) : read.text }, (await host.now()).toISOString(), `PDF text by ${read.by}`);
                const who = await reader(api);
                keep(source, who);
                host.note("source.saved", { ...source, pages: read.pages, costUsd: read.costUsd, credits: read.credits, ...who });
                const start = plain(read.text).slice(0, 500);
                return say(
                  `Saved as "${source.id}": ${source.title || "(no title)"}, ${read.pages ? `${read.pages} pages, ` : ""}${source.chars} characters, from ${source.host}.${cut ? " The PDF was longer than what is kept. A quote from past the cut will not be found." : ""}\nIt begins: ${start}\nThis is the PDF's text as a program read it. Find what you need with ${SEARCH_TOOL}, then record it with source "${source.id}".`,
                );
              } catch (error) {
                if (!(error instanceof PdfError)) throw error;
                host.note("pdf.refused", { url: args.url, reason: error.message, ...(await reader(api)) });
                return say(`The PDF was not read: ${error.message}`, true);
              }
            },
          }),
        ]
      : []),
    defineTool({
      name: SEARCH_TOOL,
      description: "Find words in a saved page and get the passages that hold them, exactly as the copy has them. Use it to find the sentence on a long page, and to copy a quote without changing it.",
      parameters: obj({
        source: str({ description: "The id save_source or read_pdf gave." }),
        words: str({ description: 'A phrase, or a few words that stand in the same paragraph: "waiting period", or "seven days waiting".' }),
      }),
      execute: async (args) => {
        const copy = readSource(dir, args.source);
        if (!copy) return say(`There is no saved source "${args.source}". Call ${SAVE_TOOL} on the page first.`, true);
        const found = passages(copy.text, args.words);
        if (found.length === 0) return say(`"${args.words}" is not in "${args.source}". Try fewer words, or other words the page may use.`);
        return say(found.map((passage, i) => `[${i + 1}]\n${passage}`).join("\n\n"));
      },
    }),
    defineTool({
      name: RECORD_TOOL,
      // The model's own call, never a script's: a finding says who publishes a page and what a passage means, and the model has to have read both.
      callers: ["model"],
      description: "Hand in one finding: one thing an official page establishes, with the words on the page that establish it. A program checks the quote against the saved copy and tells you if it does not stand.",
      parameters: obj({
        kind: oneOf(["figure", "principle"], { description: "figure: a number in the law (days, weeks, dollars, a rate, a count). principle: what the law does, in words." }),
        answers: opt(str({ description: "The id of the question this answers, from the assignment. Leave it out for something you came on that was not asked." })),
        topic: str({ description: 'A few words naming the thing: "DI waiting period".' }),
        statement: str({ description: "What the law says, in your own plain words. One or two sentences." }),
        value: opt(num({ description: "For a figure: the number. A rate is a share of 1, so 70 percent is 0.7." })),
        unit: opt(oneOf([...UNITS] as [string, ...string[]], { description: "For a figure. ratio for a rate or a percentage, usd for dollars, count for a number of things." })),
        effectiveFrom: opt(str({ description: "The day it holds from, YYYY-MM-DD, when the page gives one." })),
        cite: str({ description: 'What to look up: "Unemployment Insurance Code section 2627(b)", "2 CCR 11042", or the agency page or form by name.' }),
        level: oneOf(["statute", "agency"], { description: "statute: the page is the law or regulation itself. agency: the page is published by the agency that runs the program." }),
        authority: str({ description: "Who publishes the page, and how you know it is official." }),
        source: str({ description: "The id save_source gave for the page, or read_pdf for a PDF." }),
        quote: str({ description: "The page's own words that establish this, copied exactly from one passage." }),
      }),
      execute: async (args, api) => {
        const who = await reader(api);
        const readers = savedBy.get(String(args.source));
        if (readers && !readers.has(who.by ?? "")) {
          const names = [...readers].map((name) => name || "the researcher").join(", ");
          const problems = [`The copy "${args.source}" was saved by ${names}, not by you. A finding is taken only from a page its recorder read.`];
          host.note("finding.refused", { topic: args.topic, answers: args.answers, problems, ...who });
          return say(`The finding was not taken:\n- ${problems[0]}\nIf ${names} recorded this already, leave it. If not, open the page yourself, call ${SAVE_TOOL}, and record from your own copy.`, true);
        }
        const check = checkFinding(args as Record<string, unknown>, (id) => {
          const copy = readSource(dir, id);
          return copy?.intact ? copy : undefined;
        });
        if (!check.ok) {
          host.note("finding.refused", { topic: args.topic, answers: args.answers, problems: check.problems, ...who });
          return say(`The finding was not taken:\n${check.problems.map((p) => `- ${p}`).join("\n")}\nLook at the page again. Fix it and call ${RECORD_TOOL} again, or drop it if the page does not say it.`, true);
        }
        // No wait between the count and the write: two helpers that record at once still get two numbers.
        const finding: Finding = { n: readFindings(dir).length + 1, ...check.finding, ...who };
        appendFileSync(join(dir, FINDINGS_FILE), `${JSON.stringify(finding)}\n`);
        host.note("finding.recorded", { n: finding.n, answers: finding.answers, topic: finding.topic, host: finding.host, ...who });
        const unknown = finding.answers && !asked.has(finding.answers) ? ` Note: "${finding.answers}" is not an id in this assignment. It is kept as something that was not asked.` : "";
        const where = finding.governmentHost ? "" : ` Note: ${finding.host} is not a .gov address. A reviewer will look at whether it is official.`;
        return say(`Finding ${finding.n} was taken.${unknown}${where}`);
      },
    }),
    defineTool({
      name: FINISH_TOOL,
      // The model's own call: the session reads its end from it.
      callers: ["model"],
      description: "End the research. Say in a few sentences what you found, list every question you could not answer from an official page with what you tried, and name anything worth following up. This ends the session.",
      parameters: obj({
        summary: str({ description: "What you found and where, in a few plain sentences." }),
        notFound: arr(obj({ id: str({ description: "The question's id." }), tried: str({ description: "Where you looked and what stood in the way." }) }), { description: "Every question with no finding. Empty when all were answered." }),
        leads: opt(arr(str(), { description: "Things worth a later look that you did not get to: a page that refused you, a law a page pointed to." })),
      }),
      execute: async (args) => {
        // A helper that still reads may yet record a finding, or come back with one that was refused.
        const working = (await host.working?.()) ?? [];
        if (working.length > 0) {
          return say(`Still at work: ${working.join(", ")}. Call ${AGENT_TOOLS.wait} until each has answered, or stop one you no longer need with ${AGENT_TOOLS.stop}. Then call ${FINISH_TOOL} again.`, true);
        }
        const answered = new Set(readFindings(dir).map((f) => f.answers).filter(Boolean));
        const listed = new Set(args.notFound.map((item) => item.id));
        const open = assignment.questions.filter((q) => !answered.has(q.id) && !listed.has(q.id));
        if (open.length > 0) {
          return say(`These questions have no finding and are not in notFound:\n${open.map((q) => `- [${q.id}] ${q.ask}`).join("\n")}\nGo on with them if you can. If not, call ${FINISH_TOOL} again with each in notFound and what you tried.`, true);
        }
        host.note("research.finished", { notFound: args.notFound.length, leads: args.leads?.length ?? 0 });
        return { output: [{ type: "text" as const, text: "The research was taken. The session has ended." }], control: { terminate: true as const } };
      },
    }),
  ];
  return defineExtension({ name: "claire.research", tools });
}

/** Read what a session's closing call held, leaving out anything that is not the right shape. */
export function readClosing(closing: Record<string, unknown> | undefined): ResearchClosing {
  const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);
  return {
    summary: typeof closing?.summary === "string" ? closing.summary : "",
    notFound: list(closing?.notFound).flatMap((item) => (item && typeof item === "object" && typeof (item as NotFound).id === "string" ? [{ id: (item as NotFound).id, tried: String((item as NotFound).tried ?? "") }] : [])),
    leads: list(closing?.leads).filter((item): item is string => typeof item === "string"),
  };
}

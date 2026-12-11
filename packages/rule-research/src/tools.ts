/**
 * The research profile: what a session that reads the law has besides its
 * browser.
 *
 * - `save_source` keeps a copy of the page the model is on.
 * - `search_source` finds words in a saved copy and gives the passages back
 *   as the copy has them, so a quote can be copied exactly from a long page.
 * - `record_finding` hands in one finding. Code holds it against the saved
 *   copy (`checkFinding`) and refuses it with the reason when it does not
 *   stand, so the model can put it right while it still has the page.
 * - `finish_research` ends the session. It is refused until every question of
 *   the assignment has a finding or is listed as not found.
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
import { FINISH_TOOL, RECORD_TOOL, RESEARCH_NUDGE, RESEARCH_ROLE, SAVE_TOOL } from "./prompt.ts";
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
}

export interface ResearchProfile {
  name: string;
  role: string;
  tools: (host: ResearchHost) => Extension;
  closingTool: string;
  nudge: string;
  browserTools: readonly BrowserToolName[];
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
export function researchProfile(options: { dir: string; assignment: Assignment }): ResearchProfile {
  return { name: "research", role: RESEARCH_ROLE, tools: (host) => createResearchExtension({ ...options, host }), closingTool: FINISH_TOOL, nudge: RESEARCH_NUDGE, browserTools: READING_TOOLS };
}

export function createResearchExtension(options: { dir: string; assignment: Assignment; host: ResearchHost }): Extension {
  const { dir, assignment, host } = options;
  mkdirSync(dir, { recursive: true });
  const saved = new Map<string, SavedSource>();
  const asked = new Set(assignment.questions.map((q) => q.id));

  const tools = [
    defineTool({
      name: SAVE_TOOL,
      description: "Keep a copy of the page you are on, as it reads now, and get its id. Call it on every page you will quote from, before you record a finding from it.",
      parameters: obj({}),
      execute: async () => {
        const page = await host.driver.pageText();
        if (!page || !/^https?:/.test(page.url)) return say("There is no page to save. Open one first.", true);
        if (page.text.trim().length < MIN_PAGE_CHARS) {
          return say(`This page has almost no text (${page.text.trim().length} characters), so it was not saved. It may be an error page, or the site may have refused the browser. Do not try to get past a refusal. Look for the same thing on another official page.`, true);
        }
        const cut = page.text.length > MAX_PAGE_CHARS;
        const source = writeSource(dir, { ...page, text: cut ? page.text.slice(0, MAX_PAGE_CHARS) : page.text }, (await host.now()).toISOString(), `${host.driver.engine} browser`);
        saved.set(source.id, source);
        host.note("source.saved", source);
        return say(
          `Saved as "${source.id}": ${source.title || "(no title)"}, ${source.chars} characters, from ${source.host}.${cut ? " The page was longer than what is kept. A quote from past the cut will not be found." : ""}\nRecord what this page establishes now, with source "${source.id}". To copy a passage exactly, ${SEARCH_TOOL} gives it back as the copy has it.`,
        );
      },
    }),
    defineTool({
      name: SEARCH_TOOL,
      description: "Find words in a saved page and get the passages that hold them, exactly as the copy has them. Use it to find the sentence on a long page, and to copy a quote without changing it.",
      parameters: obj({
        source: str({ description: "The id save_source gave." }),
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
        source: str({ description: "The id save_source gave for the page." }),
        quote: str({ description: "The page's own words that establish this, copied exactly from one passage." }),
      }),
      execute: async (args) => {
        const check = checkFinding(args as Record<string, unknown>, (id) => {
          const copy = readSource(dir, id);
          return copy?.intact ? copy : undefined;
        });
        if (!check.ok) {
          host.note("finding.refused", { topic: args.topic, answers: args.answers, problems: check.problems });
          return say(`The finding was not taken:\n${check.problems.map((p) => `- ${p}`).join("\n")}\nLook at the page again. Fix it and call ${RECORD_TOOL} again, or drop it if the page does not say it.`, true);
        }
        const finding: Finding = { n: readFindings(dir).length + 1, ...check.finding };
        appendFileSync(join(dir, FINDINGS_FILE), `${JSON.stringify(finding)}\n`);
        host.note("finding.recorded", { n: finding.n, answers: finding.answers, topic: finding.topic, host: finding.host });
        const unknown = finding.answers && !asked.has(finding.answers) ? ` Note: "${finding.answers}" is not an id in this assignment. It is kept as something that was not asked.` : "";
        const where = finding.governmentHost ? "" : ` Note: ${finding.host} is not a .gov address. A reviewer will look at whether it is official.`;
        return say(`Finding ${finding.n} was taken.${unknown}${where}`);
      },
    }),
    defineTool({
      name: FINISH_TOOL,
      description: "End the research. Say in a few sentences what you found, list every question you could not answer from an official page with what you tried, and name anything worth following up. This ends the session.",
      parameters: obj({
        summary: str({ description: "What you found and where, in a few plain sentences." }),
        notFound: arr(obj({ id: str({ description: "The question's id." }), tried: str({ description: "Where you looked and what stood in the way." }) }), { description: "Every question with no finding. Empty when all were answered." }),
        leads: opt(arr(str(), { description: "Things worth a later look that you did not get to: a page that refused you, a law a page pointed to." })),
      }),
      execute: async (args) => {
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

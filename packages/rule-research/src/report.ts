/**
 * The report of a research cycle, for the person who reviews the proposal.
 *
 * It says what was checked and how it came out, in the order a reviewer
 * needs: what disagrees with the rules we hold first, then what is new, then
 * what could not be found. Every line names its page and its words.
 */
import { counts, type ChangeSet, type FigureCheck } from "./changeset.ts";
import type { Finding } from "./finding.ts";
import type { NotFound } from "./tools.ts";

/** How one research session went. */
export interface SessionSummary {
  assignment: string;
  title: string;
  kind: "recheck" | "discover";
  /** `complete`, `stopped` or `failed`, as the session ended. */
  outcome: string;
  questions: number;
  /** Findings that passed the check. */
  findings: number;
  /** Findings the check refused. */
  refused: number;
  sources: number;
  notFound: NotFound[];
  leads: string[];
  summary: string;
  turns: number;
  browserSteps: number;
  /** The session's whole spend, its helpers' included. */
  costUsd: number;
  error?: string;
  /** The helpers the session started, when it was allowed any. */
  helpers?: HelperWork[];
}

/** What one helper of a session did. */
export interface HelperWork {
  name: string;
  /** Answers it gave the session's agent. */
  answers: number;
  /** Findings it recorded that passed the check. */
  findings: number;
  browserSteps: number;
  costUsd: number;
}

/** A second reading of one finding: does its statement follow from its quote? */
export interface SecondReading {
  n: number;
  /** `supported`: the quote says it. `partly`: the quote says part of it. `unsupported`: it does not. */
  verdict: "supported" | "partly" | "unsupported";
  note?: string;
}

export interface SecondReader {
  /** Who read: a person's name, or a model's. */
  by: string;
  on: string;
  readings: SecondReading[];
}

const cell = (text: unknown): string => String(text ?? "").replace(/\|/g, "\\|").replace(/\s+/g, " ").trim();
const amount = (value: number | null | undefined, unit?: string): string => (value === null || value === undefined ? "nothing" : `${value}${unit ? ` ${unit}` : ""}`);
const page = (finding: Finding): string => `[${cell(finding.cite)}](${finding.url})`;
const percent = (share: number | undefined): string => (share === undefined ? "n/a" : `${Math.round(share * 100)}%`);

function figureLine(figure: FigureCheck): string[] {
  if (figure.checks.length === 0) return [`| \`${figure.id}\` | ${cell(figure.label)} | ${amount(figure.held, figure.unit)} | not found | | ${cell(figure.tried)} |`];
  // A page that states an older or a coming row of ours confirms that row, not the value we hold today.
  const verdict = (check: FigureCheck["checks"][number]): string => (check.verdict === "confirmed" && !check.current ? `confirmed for ${check.on}, not for today` : check.verdict);
  return figure.checks.map((check) => {
    const found = check.value === undefined ? amount(check.finding.value, check.finding.unit) : amount(check.value, figure.unit);
    const when = check.finding.effectiveFrom ? ` from ${check.finding.effectiveFrom}` : "";
    return `| \`${figure.id}\` | ${cell(figure.label)} | ${amount(check.held, figure.unit)} | ${verdict(check)} | ${found}${when} | ${page(check.finding)} (${check.finding.level}): "${cell(check.finding.quote)}" |`;
  });
}

export interface ReportInput {
  set: ChangeSet;
  sessions: SessionSummary[];
  /** The model that did the research, for the record. */
  model?: string;
  /** Findings in the folder. Fewer than the sessions handed in when exact repeats were dropped in the merge. */
  kept?: number;
  secondReader?: SecondReader;
}

export function reportMarkdown(input: ReportInput): string {
  const { set, sessions } = input;
  const c = counts(set);
  const order = { differs: 0, upcoming: 1, "not-found": 3, confirmed: 4 } as const;
  // A confirmed figure with a value to come is listed with the changes, ahead of the plain confirmations.
  const rank = (figure: FigureCheck): number => (figure.verdict === "confirmed" && figure.checks.some((check) => check.verdict === "upcoming") ? 2 : order[figure.verdict]);
  const figures = [...set.figures].sort((a, b) => rank(a) - rank(b));
  const refused = sessions.reduce((sum, s) => sum + s.refused, 0);
  const taken = sessions.reduce((sum, s) => sum + s.findings, 0);
  const cost = sessions.reduce((sum, s) => sum + s.costUsd, 0);
  // Two sessions, or a session and its helper, recorded the same words of the same page under the same question.
  const repeats = input.kept === undefined ? 0 : Math.max(0, taken - input.kept);
  const lines: string[] = [
    `# Rule research, ${set.date}`,
    "",
    `A proposal for a person to review. Nothing here has changed the rules. Pack checked: \`${set.pack}\`.${input.model ? ` Researcher: \`${input.model}\`.` : ""}`,
    "",
    "How to read it: a model read official pages in a browser and handed in findings. Code kept a copy of each page and refused any finding whose quote is not in the copy, or whose number is not in its quote. The model was not told the values we hold, so `confirmed` means its reading and ours agree.",
    "",
    "## In short",
    "",
    `- Figures we hold: ${c.figures}. Confirmed ${c.confirmed}, differs ${c.differs}, upcoming ${c.upcoming}, not found ${c.notFound}.`,
    `- Of the figures a finding answers, ${percent(c.agreement)} agree with what we hold.`,
    `- Changes ahead: ${c.changesAhead} figure${c.changesAhead === 1 ? " has" : "s have"} a value from a day still to come that is not in the pack.`,
    `- Outside the pack: ${c.newFigures} figure findings and ${c.principles} principle findings. Questions left open: ${c.open}.`,
    `- Findings taken: ${taken}.${repeats > 0 ? ` Exact repeats dropped: ${repeats}, which leaves ${taken - repeats}.` : ""} Refused by the check: ${refused}. Pages not at a .gov address: ${set.notGovernment.length}.`,
    `- Sessions: ${sessions.length}, ${sessions.filter((s) => s.outcome !== "complete").length} of them did not end by themselves. Model cost: $${cost.toFixed(2)}.`,
    "",
    "## Figures we hold",
    "",
    "| Figure | What it is | We hold | Verdict | Found | Page and words |",
    "| --- | --- | --- | --- | --- | --- |",
    ...figures.flatMap(figureLine),
    "",
  ];

  if (set.newFigures.length > 0) {
    lines.push("## Other figures found", "", "Figures that answer a question outside the pack, or that the researcher came on unasked. An unasked one may repeat a figure we hold.", "", "| Id | Statement | Value | Page and words |", "| --- | --- | --- | --- |");
    for (const f of set.newFigures) lines.push(`| \`${f.answers ?? "(not asked)"}\` | ${cell(f.statement)} | ${amount(f.value, f.unit)}${f.effectiveFrom ? ` from ${f.effectiveFrom}` : ""} | ${page(f)} (${f.level}): "${cell(f.quote)}" |`);
    lines.push("");
  }

  if (set.principles.length > 0) {
    lines.push("## Principles", "");
    for (const f of set.principles) lines.push(`- **${cell(f.topic)}** (\`${f.answers ?? "not asked"}\`). ${f.statement}`, `  - ${page(f)} (${f.level}): "${cell(f.quote)}"`);
    lines.push("");
  }

  if (set.open.length > 0) {
    lines.push("## Questions left open", "");
    for (const q of set.open) lines.push(`- \`${q.id}\` ${q.ask}${q.tried ? `\n  - Tried: ${q.tried}` : ""}`);
    lines.push("");
  }

  if (set.notGovernment.length > 0) {
    lines.push("## Pages not at a .gov address", "", "Whether each is official is for the reviewer to decide. The researcher's reason is given.", "");
    for (const f of set.notGovernment) lines.push(`- Finding ${f.n}, ${f.host}: ${cell(f.authority)}`);
    lines.push("");
  }

  if (input.secondReader) {
    const reader = input.secondReader;
    const of = (verdict: string): number => reader.readings.filter((r) => r.verdict === verdict).length;
    lines.push(
      "## Second reading",
      "",
      `${reader.by} read each finding's statement against its quote on ${reader.on}: supported ${of("supported")}, partly ${of("partly")}, unsupported ${of("unsupported")}, of ${reader.readings.length}.`,
      "",
      ...reader.readings.filter((r) => r.verdict !== "supported").map((r) => `- Finding ${r.n}, ${r.verdict}: ${r.note ?? ""}`),
      "",
    );
  }

  lines.push("## Sessions", "", "| Assignment | Ended | Questions | Findings | Refused | Pages kept | Steps | Cost |", "| --- | --- | --- | --- | --- | --- | --- | --- |");
  for (const s of sessions) lines.push(`| ${cell(s.title)} | ${s.outcome}${s.error ? `: ${cell(s.error)}` : ""} | ${s.questions} | ${s.findings} | ${s.refused} | ${s.sources} | ${s.browserSteps} | $${s.costUsd.toFixed(2)} |`);
  lines.push("");
  const helped = sessions.filter((s) => (s.helpers ?? []).length > 0);
  if (helped.length > 0) {
    lines.push(
      "## Helpers",
      "",
      "A session may start helpers: researchers with a browser of their own, one for each body of law its questions rest on. A helper records its own findings, held to the same check. Nobody records from a page another saved.",
      "",
      "| Assignment | Helper | Answers | Findings | Steps | Cost |",
      "| --- | --- | --- | --- | --- | --- |",
    );
    for (const s of helped) for (const h of s.helpers ?? []) lines.push(`| ${cell(s.title)} | \`${h.name}\` | ${h.answers} | ${h.findings} | ${h.browserSteps} | $${h.costUsd.toFixed(2)} |`);
    lines.push("");
  }
  const leads = sessions.flatMap((s) => s.leads);
  if (leads.length > 0) lines.push("## Leads not followed", "", ...leads.map((lead) => `- ${lead}`), "");
  return lines.join("\n");
}

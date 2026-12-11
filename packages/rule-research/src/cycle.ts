/**
 * One research cycle as a folder of files, ready to be proposed.
 *
 * Each session writes its findings and page copies into a folder of its own.
 * `mergeWork` brings those together into one folder, and `writeCycle` adds
 * the records, the report and the facts of the run. That folder is what goes
 * onto a branch:
 *
 *   report.md           for the reviewer
 *   records.json        the findings as rule records (`Param`, `Principle`)
 *   findings.jsonl      every finding as it was handed in and checked
 *   cycle.json          what was asked, and how each session went
 *   sources/            a copy of every page a finding quotes
 *   second-reader.json  added by a reviewer who read each finding against its quote
 *
 * `checkCycle` reads such a folder back and checks it with no network: every
 * quote is in its copy, every copy is whole, every figure's number is in its
 * quote. It is run on what is committed, so a record cannot drift from the
 * page under it without the check saying so.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { problems, type IsoDate, type RulePack, type Source } from "@claire/leave-rules";
import type { Assignment } from "./assignment.ts";
import { changeSet, counts, records, type Counts, type Records } from "./changeset.ts";
import { statesValue, type Finding } from "./finding.ts";
import { reportMarkdown, type SecondReader, type SessionSummary } from "./report.ts";
import { holdsQuote, listSources, plain, readSource, writeSource } from "./source.ts";
import { FINDINGS_FILE, readFindings } from "./tools.ts";

export const REPORT_FILE = "report.md";
export const RECORDS_FILE = "records.json";
export const CYCLE_FILE = "cycle.json";
export const SECOND_READER_FILE = "second-reader.json";

/** What was asked in a cycle and how it went. Kept beside the findings. */
export interface CycleFacts {
  date: IsoDate;
  pack: string;
  /** The model that did the research. */
  model?: string;
  assignments: Assignment[];
  sessions: SessionSummary[];
}

/**
 * Bring the work folders of several sessions into one. Findings are numbered
 * anew in the order given. Two sessions may have saved the same page: the
 * same text becomes one copy, and differing text is kept as two.
 *
 * A finding that repeats an earlier one exactly is dropped: the same
 * question, kind, value, unit and day it holds from, the same saved page, and
 * the same quote. Two sessions, or a session and its helper, often record the
 * same sentence of the same page. A second reading of the same words adds
 * nothing, and a reviewer should not read it twice. The same value from
 * another page, or from other words, is not a repeat and is kept.
 */
export function mergeWork(workDirs: string[], out: string): Finding[] {
  mkdirSync(out, { recursive: true });
  const merged: Finding[] = [];
  const seen = new Set<string>();
  for (const dir of workDirs) {
    const renamed = new Map<string, string>();
    for (const id of listSources(dir)) {
      const copy = readSource(dir, id);
      if (!copy) continue;
      renamed.set(id, writeSource(out, { url: copy.meta.url, title: copy.meta.title, text: copy.text }, copy.meta.fetchedAt, copy.meta.via).id);
    }
    for (const finding of readFindings(dir)) {
      const source = renamed.get(finding.source) ?? finding.source;
      const key = JSON.stringify([finding.answers ?? null, finding.kind, finding.value ?? null, finding.unit ?? null, finding.effectiveFrom ?? null, source, plain(finding.quote)]);
      if (seen.has(key)) continue;
      seen.add(key);
      merged.push({ ...finding, n: merged.length + 1, source });
    }
  }
  writeFileSync(join(out, FINDINGS_FILE), merged.map((finding) => `${JSON.stringify(finding)}\n`).join(""));
  return merged;
}

function readJson<T>(path: string): T | undefined {
  return existsSync(path) ? (JSON.parse(readFileSync(path, "utf8")) as T) : undefined;
}

/**
 * Write the records, the report and the facts of the run into a folder that
 * holds `findings.jsonl` and `sources/`. Run again after a reviewer adds
 * `second-reader.json`, it writes the report with their reading in it.
 */
export function writeCycle(dir: string, input: { pack: RulePack } & Omit<CycleFacts, "pack">): { counts: Counts; records: Records; packProblems: string[] } {
  const findings = readFindings(dir);
  const facts: CycleFacts = { date: input.date, pack: input.pack.id, model: input.model, assignments: input.assignments, sessions: input.sessions };
  const set = changeSet({ pack: input.pack, date: input.date, findings, assignments: input.assignments, notFound: input.sessions.flatMap((s) => s.notFound) });
  const labels = new Map(input.assignments.flatMap((a) => a.questions.map((q) => [q.id, q.ask] as const)));
  const proposed = records(set, labels);
  // The proposed records must pass the same check a pack does before anything may use them.
  const packProblems = problems({ id: `${input.pack.id}.proposed`, name: "Proposed records", params: proposed.params, rules: [], principles: proposed.principles });
  writeFileSync(join(dir, CYCLE_FILE), `${JSON.stringify(facts, null, 1)}\n`);
  writeFileSync(join(dir, RECORDS_FILE), `${JSON.stringify(proposed, null, 1)}\n`);
  writeFileSync(join(dir, REPORT_FILE), reportMarkdown({ set, sessions: input.sessions, model: input.model, kept: findings.length, secondReader: readJson<SecondReader>(join(dir, SECOND_READER_FILE)) }));
  return { counts: counts(set), records: proposed, packProblems };
}

/** Everything wrong with a cycle folder, found with no network. Empty when it stands. */
export function checkCycle(dir: string): string[] {
  const found: string[] = [];
  const copies = new Map<string, ReturnType<typeof readSource>>();
  const copy = (id: string): ReturnType<typeof readSource> => {
    if (!copies.has(id)) copies.set(id, readSource(dir, id));
    return copies.get(id);
  };
  for (const id of listSources(dir)) {
    const source = copy(id);
    if (!source) found.push(`sources/${id}.md: not a saved page (no header)`);
    else if (!source.intact) found.push(`sources/${id}.md: the text does not match its hash; the copy was changed after it was saved`);
  }

  const findings = readFindings(dir);
  for (const finding of findings) {
    const at = `finding ${finding.n}`;
    const source = copy(finding.source);
    if (!source) {
      found.push(`${at}: its source "${finding.source}" is not in sources/`);
      continue;
    }
    if (!holdsQuote(source.text, finding.quote)) found.push(`${at}: its quote is not in sources/${finding.source}.md`);
    if (source.meta.url !== finding.url) found.push(`${at}: it names ${finding.url}, and its copy is of ${source.meta.url}`);
    if (finding.kind === "figure" && (finding.value === undefined || !statesValue(finding.quote, finding.value, finding.unit))) found.push(`${at}: its quote does not state its value ${String(finding.value)}`);
  }

  const proposed = readJson<Records>(join(dir, RECORDS_FILE));
  if (!proposed) return [...found, `${RECORDS_FILE} is missing`];
  const checkSource = (at: string, source: Source): void => {
    if (!source.file || !source.quote) return void found.push(`${at}: the source has no saved copy or no quote`);
    const saved = copy(source.file.replace(/^sources\//, "").replace(/\.md$/, ""));
    if (!saved) found.push(`${at}: ${source.file} is not there`);
    else if (!holdsQuote(saved.text, source.quote)) found.push(`${at}: its quote is not in ${source.file}`);
  };
  for (const entry of proposed.confirmed) checkSource(`confirmed ${entry.param}`, entry.source);
  for (const row of proposed.rows) checkSource(`row ${row.param} from ${row.from}`, row.source);
  for (const param of proposed.params) {
    checkSource(`figure ${param.id}`, param.source);
    for (const row of param.values) if (row.source) checkSource(`figure ${param.id} from ${row.from}`, row.source);
  }
  for (const principle of proposed.principles) checkSource(`principle ${principle.id}`, principle.source);
  found.push(...problems({ id: "proposed", name: "Proposed records", params: proposed.params, rules: [], principles: proposed.principles }).map((p) => `${RECORDS_FILE}: ${p}`));
  return found;
}

/** Write a cycle folder's records and report again from what it holds, for instance after a reviewer added `second-reader.json`. */
export function rewriteCycle(dir: string, pack: RulePack): ReturnType<typeof writeCycle> {
  const facts = readJson<CycleFacts>(join(dir, CYCLE_FILE));
  if (!facts) throw new Error(`${dir} holds no ${CYCLE_FILE}. It is not a research cycle.`);
  if (facts.pack !== pack.id) throw new Error(`${dir} is a cycle of ${facts.pack}, not of ${pack.id}.`);
  return writeCycle(dir, { ...facts, pack });
}

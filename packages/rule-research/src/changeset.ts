/**
 * What a research cycle found, held against the rule pack.
 *
 * The findings come from a model. This file is code only: it lines each
 * finding up with the figure it answers and says, for every figure the pack
 * holds, one of four things.
 *
 * - `confirmed`: an official page states the value we hold today. A page
 *   that states an older or a coming row of ours confirms that row only: it
 *   is listed with the figure, and says nothing of today's value.
 * - `differs`: an official page states another value. A person must look:
 *   the page may have changed, the pack may be wrong, or the model may have
 *   read the wrong figure.
 * - `upcoming`: the only finding is another value from a day still to come.
 *   A figure that is confirmed for today and also has a value to come stays
 *   `confirmed`; the value to come is listed with it and counted apart.
 *   Either way it is a new row for the figure, once a person agrees.
 * - `not-found`: no finding answers today's value. Nothing is known of it
 *   either way.
 *
 * The session that answered was not told the value the pack holds, so
 * `confirmed` means two separate readings agree.
 *
 * The same findings are then written as records in the pack's own shapes
 * (`Param`, `Principle`), each with its source, its quote and the saved copy
 * the quote can be checked against. They are a proposal. Nothing here changes
 * the pack.
 */
import { NoValueInForce, valueOn, type IsoDate, type Param, type Principle, type RulePack, type Source, type Unit } from "@claire/leave-rules";
import type { Assignment, Question } from "./assignment.ts";
import type { Finding } from "./finding.ts";
import { SOURCES_DIR } from "./source.ts";
import type { NotFound } from "./tools.ts";

export type Verdict = "confirmed" | "differs" | "upcoming" | "not-found";

export interface FindingCheck {
  finding: Finding;
  /** The day the finding's value is held against: its own effective day, or the day of the research. Never before the pack's first row. */
  on: IsoDate;
  /** What the pack holds on that day, in the pack's unit. Null when it holds nothing. */
  held: number | null;
  /** The finding's value in the pack's unit. Undefined when the units cannot be compared. */
  value?: number;
  verdict: Exclude<Verdict, "not-found">;
  /** The row it was held against is the one in force on the day of the research. A confirmation of another row is not one of today's value. */
  current: boolean;
}

export interface FigureCheck {
  id: string;
  label: string;
  unit: Unit;
  /** What the pack holds on the day of the research. */
  held: number | null;
  verdict: Verdict;
  checks: FindingCheck[];
  /** When not found: what the session said it tried. */
  tried?: string;
}

export interface OpenQuestion {
  id: string;
  ask: string;
  tried: string;
}

export interface ChangeSet {
  date: IsoDate;
  pack: string;
  /** One line per figure the pack holds. */
  figures: FigureCheck[];
  /** Figure findings that answer no figure of the pack. */
  newFigures: Finding[];
  principles: Finding[];
  /** Questions outside the pack that got no finding. */
  open: OpenQuestion[];
  /** Findings whose page is not at a `.gov` address. */
  notGovernment: Finding[];
}

function heldOn(param: Param, day: IsoDate): number | null {
  try {
    return valueOn(param, day);
  } catch (error) {
    if (error instanceof NoValueInForce) return null;
    throw error;
  }
}

/** A value in another unit of time, where one unit is a whole number of the other. */
function inUnit(value: number, from: Unit | undefined, to: Unit): number | undefined {
  if (from === to) return value;
  if (from === "weeks" && to === "days") return value * 7;
  if (from === "days" && to === "weeks" && value % 7 === 0) return value / 7;
  return undefined;
}

const same = (a: number, b: number): boolean => Math.abs(a - b) < 1e-9;

/** The day the row in force on `day` began. Undefined when no row is. */
function rowFrom(param: Param, day: IsoDate): IsoDate | undefined {
  let from: IsoDate | undefined;
  for (const row of param.values) if (row.from <= day && (from === undefined || row.from > from)) from = row.from;
  return from;
}

function checkAgainst(param: Param, finding: Finding, date: IsoDate): FindingCheck {
  const later = finding.effectiveFrom !== undefined && finding.effectiveFrom > date;
  // A law can hold from long before the pack's first row. Such a finding says
  // the value has stood since then, so it is held against the first day the
  // pack holds anything, not against a day the pack does not cover.
  const first = param.values.reduce<IsoDate | undefined>((min, row) => (min === undefined || row.from < min ? row.from : min), undefined);
  const own = finding.effectiveFrom ?? date;
  const on = first !== undefined && own < first ? first : own;
  const held = heldOn(param, on);
  const value = finding.value === undefined ? undefined : inUnit(finding.value, finding.unit, param.unit);
  const agrees = value !== undefined && held !== null && same(value, held);
  return { finding, on, held, value, verdict: agrees ? "confirmed" : later ? "upcoming" : "differs", current: rowFrom(param, on) === rowFrom(param, date) };
}

export interface ChangeSetInput {
  pack: RulePack;
  date: IsoDate;
  findings: Finding[];
  /** The assignments that were run, for the questions outside the pack. */
  assignments?: Assignment[];
  /** What the sessions listed as not found. */
  notFound?: NotFound[];
}

export function changeSet(input: ChangeSetInput): ChangeSet {
  const { pack, date, findings } = input;
  const tried = new Map((input.notFound ?? []).map((item) => [item.id, item.tried]));
  const params = new Map(pack.params.map((param) => [param.id, param as Param]));

  const figures: FigureCheck[] = pack.params.map((param) => {
    const checks = findings.filter((f) => f.kind === "figure" && f.answers === param.id).map((f) => checkAgainst(param as Param, f, date));
    // Only a page that states the row in force today confirms the figure. One that states another row of ours leaves today's value unanswered.
    const verdict: Verdict = checks.some((c) => c.verdict === "differs") ? "differs" : checks.some((c) => c.verdict === "confirmed" && c.current) ? "confirmed" : checks.some((c) => c.verdict === "upcoming") ? "upcoming" : "not-found";
    return { id: param.id, label: param.label, unit: param.unit, held: heldOn(param as Param, date), verdict, checks, tried: checks.length === 0 ? tried.get(param.id) : undefined };
  });

  const answered = new Set(findings.map((f) => f.answers).filter((id): id is string => Boolean(id)));
  const asked = new Map<string, Question>();
  for (const assignment of input.assignments ?? []) for (const question of assignment.questions) if (!params.has(question.id)) asked.set(question.id, question);
  const open: OpenQuestion[] = [...asked.values()].filter((q) => !answered.has(q.id)).map((q) => ({ id: q.id, ask: q.ask, tried: tried.get(q.id) ?? "" }));

  return {
    date,
    pack: pack.id,
    figures,
    newFigures: findings.filter((f) => f.kind === "figure" && !(f.answers && params.has(f.answers))),
    principles: findings.filter((f) => f.kind === "principle"),
    open,
    notGovernment: findings.filter((f) => !f.governmentHost),
  };
}

export interface Counts {
  figures: number;
  confirmed: number;
  differs: number;
  /** Figures with nothing found but a value to come. */
  upcoming: number;
  /** Figures with a value to come that is not the pack's, whatever their verdict. */
  changesAhead: number;
  notFound: number;
  /** Of the pack's figures a finding answers, the share that agree with the pack. Undefined when none was answered. */
  agreement?: number;
  newFigures: number;
  principles: number;
  open: number;
}

export function counts(set: ChangeSet): Counts {
  const of = (verdict: Verdict): number => set.figures.filter((f) => f.verdict === verdict).length;
  const answered = set.figures.length - of("not-found");
  return {
    figures: set.figures.length,
    confirmed: of("confirmed"),
    differs: of("differs"),
    upcoming: of("upcoming"),
    changesAhead: set.figures.filter((f) => f.checks.some((c) => c.verdict === "upcoming")).length,
    notFound: of("not-found"),
    agreement: answered === 0 ? undefined : of("confirmed") / answered,
    newFigures: set.newFigures.length,
    principles: set.principles.length,
    open: set.open.length,
  };
}

// ── Records in the pack's shapes ────────────────────────────────────────────

/** A finding's source, as a rule record holds one. `file` is where the saved copy is, from the folder that holds `sources/`. */
export function sourceOf(finding: Finding, date: IsoDate): Source {
  return {
    level: finding.level,
    cite: finding.cite,
    url: finding.url,
    quote: finding.quote,
    file: `${SOURCES_DIR}/${finding.source}.md`,
    checkedOn: date,
    note: `Found by rule research; no person has reviewed it. Publisher, in the researcher's words: ${finding.authority}`,
  };
}

/** The law itself before an agency's page, a government address before another, the earlier finding before the later. */
function strongest(findings: Finding[]): Finding {
  const rank = (f: Finding): number => (f.level === "statute" ? 0 : 2) + (f.governmentHost ? 0 : 1);
  return [...findings].sort((a, b) => rank(a) - rank(b) || a.n - b.n)[0]!;
}

const slug = (text: string): string =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);

function byId(findings: Finding[]): Map<string, Finding[]> {
  const groups = new Map<string, Finding[]>();
  for (const finding of findings) {
    const id = finding.answers ?? `unasked.${slug(finding.topic)}`;
    groups.set(id, [...(groups.get(id) ?? []), finding]);
  }
  return groups;
}

export interface ProposedRow {
  param: string;
  from: IsoDate;
  value: number;
  /** What the pack holds on that day now. */
  held: number | null;
  verdict: "differs" | "upcoming";
  source: Source;
}

export interface Records {
  date: IsoDate;
  pack: string;
  /** Figures of the pack an official page confirmed: a fresh source for each, with the words and the saved copy. The source states the value in force on the day of the research, never another row's. */
  confirmed: Array<{ param: string; value: number; source: Source }>;
  /** Values that are not the pack's: a row to add or a figure to correct, once a person agrees. */
  rows: ProposedRow[];
  /** Figures the pack does not hold. */
  params: Param[];
  principles: Principle[];
}

export function records(set: ChangeSet, labels: Map<string, string> = new Map()): Records {
  const confirmed: Records["confirmed"] = [];
  const rows: ProposedRow[] = [];
  for (const figure of set.figures) {
    const agreeing = figure.checks.filter((c) => c.verdict === "confirmed" && c.current);
    if (figure.verdict === "confirmed" && figure.held !== null && agreeing.length > 0) confirmed.push({ param: figure.id, value: figure.held, source: sourceOf(strongest(agreeing.map((c) => c.finding)), set.date) });
    for (const check of figure.checks) {
      if (check.verdict === "confirmed" || check.value === undefined) continue;
      rows.push({ param: figure.id, from: check.on, value: check.value, held: check.held, verdict: check.verdict, source: sourceOf(check.finding, set.date) });
    }
  }

  const params: Param[] = [];
  for (const [id, group] of byId(set.newFigures)) {
    // One figure may be found on several pages. The record rests on the strongest page that states each value.
    const values = new Map<string, Finding[]>();
    for (const finding of group) {
      if (finding.value === undefined || finding.unit === undefined) continue;
      const key = `${finding.effectiveFrom ?? set.date}|${finding.unit}|${finding.value}`;
      values.set(key, [...(values.get(key) ?? []), finding]);
    }
    const best = strongest(group);
    if (best.value === undefined || best.unit === undefined) continue;
    const mine = [...values.values()].map(strongest).filter((f) => f.unit === best.unit);
    const days = new Map<string, Finding>();
    for (const finding of mine.sort((a, b) => (strongest([a, b]) === a ? -1 : 1))) {
      const from = finding.effectiveFrom ?? set.date;
      if (!days.has(from)) days.set(from, finding);
    }
    params.push({
      id,
      label: labels.get(id) ?? best.topic,
      unit: best.unit,
      source: best.effectiveFrom ? sourceOf(best, set.date) : { ...sourceOf(best, set.date), note: `${sourceOf(best, set.date).note} The page gives no day this holds from, so the day it was read stands in.` },
      values: [...days.entries()].sort(([a], [b]) => (a < b ? -1 : 1)).map(([from, finding]) => ({ from, value: finding.value!, ...(finding === best ? {} : { source: sourceOf(finding, set.date) }) })),
    });
  }

  const principles: Principle[] = [...byId(set.principles)].map(([id, group]) => {
    const best = strongest(group);
    return { id, label: labels.get(id) ?? best.topic, text: best.statement, source: sourceOf(best, set.date), ...(best.effectiveFrom ? { from: best.effectiveFrom } : {}) };
  });

  return { date: set.date, pack: set.pack, confirmed, rows, params, principles };
}

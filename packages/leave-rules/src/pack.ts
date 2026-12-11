/**
 * A rule pack: every figure and rule for one set of programs. One state's
 * agency, an insurer, one employer's plan.
 *
 * `problems` is the check a pack must pass before anything uses it, and
 * `ledger` is the list a specialist reviews: each record with its value, its
 * source and whether anyone has checked it.
 */
import type { Param } from "./param.ts";
import type { Principle } from "./principle.ts";
import { decide, type Rule } from "./rule.ts";
import { goodForFiling, SOURCE_LEVELS, type IsoDate, type Source, type SourceLevel } from "./source.ts";

// A pack holds rules of many shapes, so each one's own types are not kept here.
/* eslint-disable @typescript-eslint/no-explicit-any */
export type AnyRule = Rule<any, any>;
export type AnyParam = Param<any>;

export interface RulePack {
  /** "us-ca.sdi" */
  id: string;
  name: string;
  params: AnyParam[];
  rules: AnyRule[];
  /** What the law does, under the figures and rules. */
  principles?: Principle[];
}

const DAY = /^\d{4}-\d{2}-\d{2}$/;

function sourceProblems(id: string, source: Source): string[] {
  const found: string[] = [];
  if (!SOURCE_LEVELS.includes(source.level)) found.push(`${id}: unknown source level "${String(source.level)}"`);
  if (!source.cite.trim()) found.push(`${id}: the source has no citation`);
  if (!DAY.test(source.checkedOn)) found.push(`${id}: checkedOn should be a day written YYYY-MM-DD`);
  return found;
}

function same(a: unknown, b: unknown): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

/** Everything wrong with a pack: ids, dates, sources, and every worked example that does not come out as written. */
export function problems(pack: RulePack): string[] {
  const found: string[] = [];
  const seen = new Set<string>();
  const claim = (id: string): void => {
    if (seen.has(id)) found.push(`${id}: used twice`);
    seen.add(id);
  };
  for (const param of pack.params) {
    claim(param.id);
    found.push(...sourceProblems(param.id, param.source));
    if (param.values.length === 0) found.push(`${param.id}: has no values`);
    param.values.forEach((row, index) => {
      if (!DAY.test(row.from)) found.push(`${param.id}: "${row.from}" is not a day`);
      const before = param.values[index - 1];
      if (before && before.from >= row.from) found.push(`${param.id}: values are not in date order at ${row.from}`);
      if (row.source) found.push(...sourceProblems(`${param.id} from ${row.from}`, row.source));
    });
  }
  for (const principle of pack.principles ?? []) {
    claim(principle.id);
    found.push(...sourceProblems(principle.id, principle.source));
    if (!principle.text.trim()) found.push(`${principle.id}: says nothing`);
    if (principle.from !== undefined && !DAY.test(principle.from)) found.push(`${principle.id}: "${principle.from}" is not a day`);
  }
  for (const r of pack.rules) {
    claim(r.id);
    found.push(...sourceProblems(r.id, r.source));
    if (r.versions.length === 0) found.push(`${r.id}: has no logic`);
    r.versions.forEach((version, index) => {
      const before = r.versions[index - 1];
      if (before && before.from >= version.from) found.push(`${r.id}: versions are not in date order at ${version.from}`);
    });
    if (r.cases.length === 0) found.push(`${r.id}: has no worked example`);
    for (const example of r.cases) {
      const got = decide(r, example.facts);
      const want = example.expect as { status?: string; missing?: string[] } | undefined;
      const wantsUndecided = typeof want === "object" && want !== null && (want.status === "needs" || want.status === "review");
      if (wantsUndecided) {
        if (got.status !== want.status) found.push(`${r.id}, "${example.name}": expected ${want.status}, got ${got.status}`);
        else if (got.status === "needs" && !same([...got.missing].sort(), [...(want.missing ?? [])].sort())) found.push(`${r.id}, "${example.name}": expected to lack ${(want.missing ?? []).join(", ")}, lacked ${got.missing.join(", ")}`);
      } else if (got.status !== "decided") {
        found.push(`${r.id}, "${example.name}": expected an answer, got ${got.status}${got.status === "review" ? ` (${got.why})` : ` (${got.missing.join(", ")})`}`);
      } else if (!same(got.value, example.expect)) {
        found.push(`${r.id}, "${example.name}": expected ${JSON.stringify(example.expect)}, got ${JSON.stringify(got.value)}`);
      }
    }
  }
  return found;
}

export interface LedgerLine {
  id: string;
  kind: "figure" | "rule";
  label: string;
  /** For a figure: each value with the day it holds from. */
  values?: Array<{ from: IsoDate; value: unknown; level: SourceLevel }>;
  level: SourceLevel;
  cite: string;
  url?: string;
  quote?: string;
  checkedOn: IsoDate;
  reviewedBy?: string;
  note?: string;
  /** False when a real filing may not rest on it yet. */
  goodForFiling: boolean;
}

/** One line per record, for a person to review. */
export function ledger(pack: RulePack): LedgerLine[] {
  const line = (id: string, kind: LedgerLine["kind"], label: string, source: Source): LedgerLine => ({
    id,
    kind,
    label,
    level: source.level,
    cite: source.cite,
    url: source.url,
    quote: source.quote,
    checkedOn: source.checkedOn,
    reviewedBy: source.reviewedBy,
    note: source.note,
    goodForFiling: goodForFiling(source.level),
  });
  return [
    ...pack.params.map((param) => {
      const values = param.values.map((row) => ({ from: row.from, value: row.value as unknown, level: (row.source ?? param.source).level }));
      const entry = line(param.id, "figure", param.label, param.source);
      return { ...entry, values, goodForFiling: values.every((row) => goodForFiling(row.level)) };
    }),
    ...pack.rules.map((r) => line(r.id, "rule", r.label, r.source)),
  ];
}

/** The records a real filing may not rest on yet: our own inferences, and anything made up for a gym. */
export function notForFiling(pack: RulePack): LedgerLine[] {
  return ledger(pack).filter((entry) => !entry.goodForFiling);
}

/** The ledger as a Markdown document. */
export function ledgerMarkdown(pack: RulePack, writtenBy?: string): string {
  const cell = (text: unknown): string => String(text ?? "").replace(/\|/g, "\\|").replace(/\s+/g, " ").trim();
  const lines = ledger(pack);
  const table = (kind: LedgerLine["kind"]): string[] => [
    kind === "figure" ? "| Figure | Value, and the day it holds from | Source level | Citation | Words relied on | Checked | Reviewed by | Open |" : "| Rule | What it decides | Source level | Citation | Words relied on | Checked | Reviewed by | Open |",
    "| --- | --- | --- | --- | --- | --- | --- | --- |",
    ...lines
      .filter((entry) => entry.kind === kind)
      .map((entry) => {
        const second = kind === "figure" ? `${cell(entry.label)}: ${(entry.values ?? []).map((row) => `${row.value === null ? "no value" : cell(row.value)} from ${row.from}${row.level !== entry.level ? ` (${row.level})` : ""}`).join("; ")}` : cell(entry.label);
        const cite = entry.url ? `[${cell(entry.cite)}](${entry.url})` : cell(entry.cite);
        return `| \`${entry.id}\` | ${second} | ${entry.level} | ${cite} | ${entry.quote ? `"${cell(entry.quote)}"` : ""} | ${entry.checkedOn} | ${cell(entry.reviewedBy) || "nobody yet"} | ${cell(entry.note)} |`;
      }),
  ];
  const weak = lines.filter((entry) => !entry.goodForFiling);
  return [
    `# ${pack.name}: every figure and rule, with its source`,
    "",
    `Written from the rule records${writtenBy ? ` by \`${writtenBy}\`` : ""}. Do not edit by hand: change the record and write it again.`,
    "",
    "Source levels, strongest first: `statute`, `agency` (what the agency publishes), `observed` (seen on the real site or a real notice), `inferred` (our own reading or arithmetic), `simulator` (made up for the gym). A real filing may rest on the first three only.",
    "",
    weak.length === 0 ? "Every record is at a level a real filing may rest on." : `Not yet good for a real filing (${weak.length}): ${weak.map((entry) => `\`${entry.id}\``).join(", ")}.`,
    "",
    "## Figures",
    "",
    ...table("figure"),
    "",
    "## Rules",
    "",
    ...table("rule"),
    "",
  ].join("\n");
}

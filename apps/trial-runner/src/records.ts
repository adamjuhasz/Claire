/**
 * The site's back-end records, as the teacher gets them.
 *
 * A gym keeps an episode's state as one tree: accounts, claims, inbox
 * messages, mail. A trial reads that tree before a task is begun and after it
 * is left. Here the two readings, what changed between them, the site's own
 * log and the agent's actions are loaded into a small SQL database that lives
 * in memory, so the teacher can look things up for itself: one row for each
 * record, a column for each of its fields, and the whole record as JSON
 * beside them.
 *
 * The database is a copy made for one review. Nothing the teacher does to it
 * reaches the gym, and it is only ever read.
 */
import { describeStep } from "@claire/agent";
import type { TeacherInput } from "./teacher.ts";

const HIDDEN_VALUE = /password|secret|token|hash/i;

/** A copy for reading: secrets left out, very long text cut. */
export function tidy(value: unknown): unknown {
  if (typeof value === "string") return value.length > 900 ? `${value.slice(0, 900)}... (${value.length} characters)` : value;
  if (Array.isArray(value)) return value.map(tidy);
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).flatMap(([key, item]) => (HIDDEN_VALUE.test(key) ? [] : [[key, tidy(item)]])));
  return value;
}

/** Parts of a gym's state that are its own machinery and not records of the site. A scenario's answer key is not among them: the gym never holds it. */
export const NOT_RECORDS = ["counters", "jobs", "policy", "knownFiles", "employers"];

/** The site's records out of an episode's state. */
export function recordsOf(state: unknown, hide: readonly string[] = NOT_RECORDS): Record<string, unknown> {
  if (!state || typeof state !== "object") return {};
  return tidy(Object.fromEntries(Object.entries(state).filter(([key]) => !hide.includes(key)))) as Record<string, unknown>;
}

const nameOf = (item: unknown): string | undefined => {
  if (!item || typeof item !== "object") return undefined;
  const id = (item as { id?: unknown }).id;
  return typeof id === "string" || typeof id === "number" ? String(id) : undefined;
};

/** One difference between two readings of the records. */
export interface Change {
  /** Where: `claims[DI-1].application.disabilityStart`. Rows of a list are named by their `id` when they have one. */
  path: string;
  change: "added" | "removed" | "changed";
  before?: unknown;
  after?: unknown;
}

/** What changed between two readings of the records. */
export function changesBetween(before: unknown, after: unknown, path = ""): Change[] {
  if (JSON.stringify(before) === JSON.stringify(after)) return [];
  if (before === undefined) return [{ path: path || "(all)", change: "added", after }];
  if (after === undefined) return [{ path: path || "(all)", change: "removed", before }];
  if (Array.isArray(before) && Array.isArray(after)) {
    const named = [...before, ...after].every((item) => nameOf(item) !== undefined);
    if (named) {
      const was = new Map(before.map((item) => [nameOf(item)!, item]));
      const is = new Map(after.map((item) => [nameOf(item)!, item]));
      return [...new Set([...was.keys(), ...is.keys()])].flatMap((id) => changesBetween(was.get(id), is.get(id), `${path}[${id}]`));
    }
    return Array.from({ length: Math.max(before.length, after.length) }, (_, i) => changesBetween(before[i], after[i], `${path}[${i}]`)).flat();
  }
  if (before && after && typeof before === "object" && typeof after === "object" && !Array.isArray(before) && !Array.isArray(after)) {
    const was = before as Record<string, unknown>;
    const is = after as Record<string, unknown>;
    return [...new Set([...Object.keys(was), ...Object.keys(is)])].flatMap((key) => changesBetween(was[key], is[key], path ? `${path}.${key}` : key));
  }
  return [{ path: path || "(all)", change: "changed", before, after }];
}

/** The same, one line for each change. */
export function diffRecords(before: unknown, after: unknown): string[] {
  const show = (value: unknown): string => {
    const text = JSON.stringify(value);
    return text === undefined ? "nothing" : text.length > 1500 ? `${text.slice(0, 1500)}...` : text;
  };
  return changesBetween(before, after).map((c) => (c.change === "added" ? `added ${c.path}: ${show(c.after)}` : c.change === "removed" ? `removed ${c.path}: ${show(c.before)}` : `changed ${c.path}: ${show(c.before)} -> ${show(c.after)}`));
}

/* ------------------------------------------------------------------ */
/* The database                                                         */
/* ------------------------------------------------------------------ */

export interface QueryResult {
  ok: boolean;
  /** Rows the query found, before any were cut from the answer. */
  rows: number;
  /** The answer as the teacher reads it: the rows, or what was wrong with the query. */
  text: string;
}

export interface RecordsDb {
  /** The tables and their columns, in words. */
  schema: string;
  /** Run one SELECT. Never throws: a query that cannot be run is answered with why. */
  query(sql: string): QueryResult;
  close(): void;
}

type Cell = string | number | null;
type Row = Record<string, unknown>;

const isRow = (value: unknown): value is Row => Boolean(value) && typeof value === "object" && !Array.isArray(value);
const quoted = (name: string): string => `"${name.replace(/"/g, '""')}"`;
const cellOf = (value: unknown): Cell => (value === undefined || value === null ? null : typeof value === "string" || typeof value === "number" ? value : typeof value === "boolean" ? (value ? 1 : 0) : JSON.stringify(value));

/** Names the database keeps for its own tables and columns. */
const OWN_TABLES = ["changes", "site_log", "actions", "sessions", "other", "codes"];
const OWN_COLUMNS = ["snapshot", "position", "json"];
const tableName = (key: string): string => {
  const name = key.replace(/[^A-Za-z0-9_]/g, "_") || "records";
  return OWN_TABLES.includes(name) ? `${name}_records` : name;
};

/** Words of SQL that a field may be named by. Such a column is shown in quotes, as it has to be written. */
const SQL_WORDS = new Set(["to", "from", "order", "group", "by", "index", "key", "values", "table", "select", "where", "when", "then", "else", "end", "case", "limit", "default", "check", "references", "primary", "unique", "column", "set", "in", "is", "not", "null", "and", "or", "as", "on", "join", "left", "union", "all", "exists", "between", "like", "having", "distinct", "transaction", "commit", "add", "desc", "asc"]);
const shown = (field: string): string => (/^[A-Za-z_][A-Za-z0-9_]*$/.test(field) && !SQL_WORDS.has(field.toLowerCase()) ? field : quoted(field));

/** What a column holds, from the values in it. */
function kindOf(values: unknown[]): string {
  const given = values.filter((value) => value !== undefined && value !== null);
  if (given.length === 0) return "empty";
  const keys = (rows: unknown[]): string => {
    const names = [...new Set(rows.filter(isRow).flatMap((row) => Object.keys(row)))];
    return names.length > 30 ? `${names.slice(0, 30).join(", ")}, ...` : names.join(", ");
  };
  if (given.every((value) => typeof value === "string")) return "text";
  if (given.every((value) => typeof value === "number")) return "number";
  if (given.every((value) => typeof value === "boolean")) return "1 or 0";
  if (given.every(isRow)) return `json {${keys(given)}}`;
  if (given.every(Array.isArray)) {
    const items = (given as unknown[][]).flat();
    return items.length === 0 ? "json []" : items.every(isRow) ? `json [{${keys(items)}}]` : "json [...]";
  }
  return "mixed";
}

const MOST_ROWS = 200;
const MOST_TEXT = 14_000;

/** Load what the teacher may look at into a database of its own. */
export function openRecords(input: TeacherInput): RecordsDb {
  const sqlite = process.getBuiltinModule("node:sqlite") as typeof import("node:sqlite");
  const db = new sqlite.DatabaseSync(":memory:");
  const described: string[] = [];
  const create = (table: string, columns: string[], rows: Cell[][]): void => {
    db.exec(`CREATE TABLE ${quoted(table)} (${columns.map(quoted).join(", ")})`);
    const insert = db.prepare(`INSERT INTO ${quoted(table)} VALUES (${columns.map(() => "?").join(", ")})`);
    for (const row of rows) insert.run(...row);
  };

  // The records: a table for each list of records, with the reading it is from in `snapshot`.
  const before = isRow(input.before) ? input.before : {};
  const after = isRow(input.after) ? input.after : {};
  const other: Cell[][] = [];
  for (const key of [...new Set([...Object.keys(before), ...Object.keys(after)])]) {
    const readings = [
      ["before", before[key]],
      ["after", after[key]],
    ] as const;
    const lists = readings.every(([, value]) => value === undefined || (Array.isArray(value) && value.every(isRow)));
    // A list that is empty in both readings is still a table: "no claim yet" is something to find, not an error.
    if (!lists) {
      for (const [snapshot, value] of readings) if (value !== undefined) other.push([snapshot, key, JSON.stringify(value)]);
      continue;
    }
    const all = readings.flatMap(([, value]) => (value as Row[] | undefined) ?? []);
    const fields = [...new Set(all.flatMap((row) => Object.keys(row)))].filter((field) => !OWN_COLUMNS.includes(field));
    const rows = readings.flatMap(([snapshot, value]) => ((value as Row[] | undefined) ?? []).map((row, i): Cell[] => [snapshot, i + 1, ...fields.map((field) => cellOf(row[field])), JSON.stringify(row)]));
    create(tableName(key), ["snapshot", "position", ...fields, "json"], rows);
    const count = (value: unknown): number => (Array.isArray(value) ? value.length : 0);
    described.push(`${tableName(key)} (${count(before[key])} before, ${count(after[key])} after)\n  snapshot, position, ${fields.map((field) => `${shown(field)} ${kindOf(all.map((row) => row[field]))}`).join(", ")}${fields.length ? ", " : ""}json`);
  }
  create("other", ["snapshot", "key", "value"], other);
  const codes = input.codebook ?? [];
  create("codes", ["form", "field", "code", "meaning"], codes.map((c) => [c.form, c.field, c.code, c.meaning]));

  const changes = changesBetween(input.before, input.after);
  create("changes", ["path", "change", "before", "after"], changes.map((c) => [c.path, c.change, c.before === undefined ? null : JSON.stringify(c.before), c.after === undefined ? null : JSON.stringify(c.after)]));
  const log = input.siteLog ?? [];
  create("site_log", ["seq", "at", "kind", "data"], log.map((line, i) => [i + 1, line.at, line.kind, JSON.stringify(tidy(line.data) ?? null)]));
  const steps = input.sessions.flatMap((session) => session.steps.map((step): Cell[] => [session.n, step.n, step.tool, step.target ?? null, describeStep(step), JSON.stringify(step.args ?? null), step.ok ? 1 : 0, step.note || null, step.address ?? null]));
  create("actions", ["session", "n", "tool", "target", "summary", "args", "ok", "note", "address"], steps);
  create(
    "sessions",
    ["session", "outcome", "report", "last_words", "error", "codes_asked", "codes_found"],
    input.sessions.map((s) => [s.n, s.outcome, s.report ? JSON.stringify(s.report) : null, s.lastWords || null, s.error ?? null, s.verifications.length, s.verifications.filter((v) => v.found).length]),
  );
  db.exec("PRAGMA query_only = ON");

  const schema = [
    "The site's records. Each table holds the rows of both readings: snapshot is 'before' (as the site stood when the task began) or 'after' (as the agent left it). A field that holds an object or a list is JSON text: read into it with json_extract(application, '$.disabilityStart') or application ->> '$.disabilityStart', and open a list with json_each. The column json is the whole record. True and false are stored as 1 and 0.",
    ...described,
    ...(other.length ? [`other (${other.length} rows): parts of the site's state that are not lists of records\n  snapshot, key, value json`] : []),
    codes.length
      ? `codes (${codes.length} rows): what the coded answers in the records mean, in the site's own wording. Look a code up here before you judge it\n  form text (the form the answer is on, or 'any'), field text (the field that holds the code, such as whyStopped), code text, meaning text (the option as the page words it)`
      : "codes (0 rows): the meaning of the coded answers was not kept for this task. Read a code's meaning from the label of the control in actions, and do not judge a code by its look",
    "What happened in between:",
    `changes (${changes.length} rows): every difference between the two readings\n  path text (such as claims[DI-1000-082-204].application.disabilityStart), change text ('added', 'removed' or 'changed'), before json, after json`,
    input.siteLog ? `site_log (${log.length} rows): what the site's server logged while the agent worked, in order\n  seq number, at text (the site's own time), kind text, data json\n  The site logs every time it failed, was closed or turned something away: fault.injected (it was down for maintenance, or a page, a submission or an upload gave a system error), http.error, site.closed (outside its posted hours), auth.timeout, auth.login_failed, auth.locked, claim.validation_failed, claim.submit_failed, upload.rejected. A page that was only opened and read leaves no line.` : "site_log (0 rows): the site's log was not kept for this task",
    `actions (${steps.length} rows): every action the agent took in the browser, in order\n  session number, n number, tool text, target text (the control it was aimed at, by its label), summary text, args json (text typed is in here), ok 1 or 0 (0: the browser could not carry it out), note text, address text (the page after the action)`,
    `sessions (${input.sessions.length} rows): each sitting of the agent\n  session number, outcome text, report json (the agent's report), last_words text, error text, codes_asked number, codes_found number`,
  ].join("\n");

  return {
    schema,
    query(sql: string): QueryResult {
      const text = sql.replace(/^(\s|--[^\n]*\n|\/\*[\s\S]*?\*\/)+/, "").replace(/;\s*$/, "");
      if (!/^(select|with)\b/i.test(text)) return { ok: false, rows: 0, text: "Only SELECT queries can be run. The database is for reading." };
      if (text.includes(";")) return { ok: false, rows: 0, text: "Send one query at a time, with no semicolon inside it." };
      if (/\brecursive\b/i.test(text)) return { ok: false, rows: 0, text: "Recursive queries cannot be run here." };
      try {
        const rows = db.prepare(text).all() as Row[];
        if (rows.length === 0) return { ok: true, rows: 0, text: "No rows." };
        const lines: string[] = [];
        let size = 0;
        for (const row of rows.slice(0, MOST_ROWS)) {
          const line = JSON.stringify(row);
          if (size + line.length > MOST_TEXT && lines.length > 0) break;
          lines.push(line.length > MOST_TEXT ? `${line.slice(0, MOST_TEXT)}... (cut: this row is ${line.length} characters; select fewer columns)` : line);
          size += line.length;
        }
        const cut = lines.length < rows.length ? `\n(${rows.length} rows in all; ${lines.length} shown. Narrow the query to see the rest.)` : "";
        return { ok: true, rows: rows.length, text: `${rows.length} row${rows.length === 1 ? "" : "s"}\n${lines.join("\n")}${cut}` };
      } catch (error) {
        return { ok: false, rows: 0, text: `The query could not be run: ${error instanceof Error ? error.message : String(error)}` };
      }
    },
    close(): void {
      db.close();
    },
  };
}

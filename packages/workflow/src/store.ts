/**
 * Everything the engine keeps, in one SQLite file: runs, their histories, the
 * timers and activities that are still open, ingested events, and questions
 * for people. All of it is written through here, so a process that dies can
 * be started again on the same file and carry on.
 */
import type { DatabaseSync, SQLInputValue } from "node:sqlite";
import type { ActivityOptions, HistoryEvent, HistoryType, HumanRequest, RunInfo, RunStatus, RunStep, StoredEvent, Waiting } from "./types.ts";

const SCHEMA = `
CREATE TABLE IF NOT EXISTS runs (
  id TEXT PRIMARY KEY, workflow TEXT NOT NULL, version INTEGER NOT NULL, subject TEXT NOT NULL, status TEXT NOT NULL,
  execution INTEGER NOT NULL, input TEXT NOT NULL, result TEXT, error TEXT, waiting TEXT NOT NULL DEFAULT '[]',
  step TEXT,
  created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS runs_subject ON runs (subject, status);
CREATE TABLE IF NOT EXISTS history (
  run_id TEXT NOT NULL, execution INTEGER NOT NULL, seq INTEGER NOT NULL, type TEXT NOT NULL, cmd INTEGER, data TEXT NOT NULL, at TEXT NOT NULL,
  PRIMARY KEY (run_id, execution, seq)
);
CREATE TABLE IF NOT EXISTS timers (
  run_id TEXT NOT NULL, execution INTEGER NOT NULL, cmd INTEGER NOT NULL, kind TEXT NOT NULL, fire_at INTEGER NOT NULL,
  PRIMARY KEY (run_id, execution, cmd)
);
CREATE TABLE IF NOT EXISTS activities (
  run_id TEXT NOT NULL, execution INTEGER NOT NULL, cmd INTEGER NOT NULL, name TEXT NOT NULL, input TEXT NOT NULL, options TEXT NOT NULL,
  attempt INTEGER NOT NULL DEFAULT 0, next_at INTEGER,
  PRIMARY KEY (run_id, execution, cmd)
);
CREATE TABLE IF NOT EXISTS events (
  seq INTEGER PRIMARY KEY AUTOINCREMENT, id TEXT NOT NULL UNIQUE, type TEXT NOT NULL, subject TEXT NOT NULL, payload TEXT NOT NULL, at TEXT NOT NULL, received_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS events_subject ON events (subject, type);
CREATE TABLE IF NOT EXISTS human_requests (
  id TEXT PRIMARY KEY, run_id TEXT NOT NULL, execution INTEGER NOT NULL, cmd INTEGER, kind TEXT NOT NULL, question TEXT NOT NULL, data TEXT,
  status TEXT NOT NULL, answer TEXT, answered_by TEXT, created_at TEXT NOT NULL, answered_at TEXT
);
`;

type Row = Record<string, unknown>;

const TABLES = ["events", "runs", "history", "timers", "activities", "human_requests"] as const;
/** A store's whole content: each table's rows, as they are stored. */
export type StoreDump = Record<(typeof TABLES)[number], Array<Record<string, unknown>>>;

const json = (value: unknown): string => JSON.stringify(value === undefined ? null : value);
const parse = (text: unknown): unknown => (typeof text === "string" ? JSON.parse(text) : undefined);

export interface ActivityRow {
  runId: string;
  execution: number;
  cmd: number;
  name: string;
  input: unknown;
  options: ActivityOptions;
  /** Attempts already made. */
  attempt: number;
  /** When the next attempt is due, for one that is waiting to be tried again. */
  nextAt?: number;
}

export interface TimerRow {
  runId: string;
  execution: number;
  cmd: number;
  kind: "timer" | "wait" | "human";
  fireAt: number;
}

export interface HumanRow extends HumanRequest {
  execution: number;
  /** The workflow request it answers. Absent when an activity asked. */
  cmd?: number;
}

export class Store {
  private readonly db: DatabaseSync;

  constructor(path: string) {
    // Loaded here and not at the top, so code that only reads a workflow definition does not load SQLite.
    const sqlite = process.getBuiltinModule("node:sqlite") as typeof import("node:sqlite");
    this.db = new sqlite.DatabaseSync(path);
    this.db.exec("PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000;");
    this.db.exec(SCHEMA);
    // A file written before runs had a step gets the column now.
    if (!this.all("PRAGMA table_info(runs)").some((column) => column.name === "step")) this.db.exec("ALTER TABLE runs ADD COLUMN step TEXT");
  }

  close(): void {
    this.db.close();
  }

  /** Every row of every table, as stored. */
  dump(): StoreDump {
    return Object.fromEntries(TABLES.map((table) => [table, this.all(`SELECT * FROM ${table} ORDER BY rowid`)])) as StoreDump;
  }

  /** Fill an empty store from a dump. A store that holds anything is left alone, and this throws. */
  load(dump: StoreDump): void {
    for (const table of TABLES) if (this.get(`SELECT 1 AS found FROM ${table} LIMIT 1`)) throw new Error(`The store already holds ${table}. A seed goes into an empty store only.`);
    this.transaction(() => {
      for (const table of TABLES) {
        const known = new Set(this.all(`PRAGMA table_info(${table})`).map((column) => String(column.name)));
        for (const row of dump[table] ?? []) {
          const columns = Object.keys(row);
          const unknown = columns.filter((column) => !known.has(column));
          if (unknown.length) throw new Error(`The seed's ${table} has a column this store does not: ${unknown.join(", ")}.`);
          this.run(`INSERT INTO ${table} (${columns.join(", ")}) VALUES (${columns.map(() => "?").join(", ")})`, ...columns.map((column) => row[column] as SQLInputValue));
        }
      }
    });
  }

  /** Do several writes as one: all of them, or none. */
  transaction<T>(work: () => T): T {
    this.db.exec("BEGIN IMMEDIATE");
    try {
      const out = work();
      this.db.exec("COMMIT");
      return out;
    } catch (error) {
      this.db.exec("ROLLBACK");
      throw error;
    }
  }

  private all(sql: string, ...args: SQLInputValue[]): Row[] {
    return this.db.prepare(sql).all(...args) as Row[];
  }

  private get(sql: string, ...args: SQLInputValue[]): Row | undefined {
    return this.db.prepare(sql).get(...args) as Row | undefined;
  }

  private run(sql: string, ...args: SQLInputValue[]): void {
    this.db.prepare(sql).run(...args);
  }

  /* ---------------- runs ---------------- */

  private toRun(row: Row): RunInfo {
    return {
      id: String(row.id),
      workflow: String(row.workflow),
      version: Number(row.version),
      subject: String(row.subject),
      status: row.status as RunStatus,
      execution: Number(row.execution),
      input: parse(row.input),
      result: row.result === null ? undefined : parse(row.result),
      error: row.error === null ? undefined : String(row.error),
      waiting: (parse(row.waiting) as Waiting[]) ?? [],
      step: row.step === null || row.step === undefined ? undefined : (parse(row.step) as RunStep),
      createdAt: String(row.created_at),
      updatedAt: String(row.updated_at),
    };
  }

  getRun(id: string): RunInfo | undefined {
    const row = this.get("SELECT * FROM runs WHERE id = ?", id);
    return row ? this.toRun(row) : undefined;
  }

  listRuns(filter: { subject?: string; status?: RunStatus; workflow?: string } = {}): RunInfo[] {
    return this.all("SELECT * FROM runs ORDER BY created_at, id")
      .map((row) => this.toRun(row))
      .filter((run) => (!filter.subject || run.subject === filter.subject) && (!filter.status || run.status === filter.status) && (!filter.workflow || run.workflow === filter.workflow));
  }

  insertRun(run: { id: string; workflow: string; version: number; subject: string; input: unknown; at: string }): void {
    this.run("INSERT INTO runs (id, workflow, version, subject, status, execution, input, created_at, updated_at) VALUES (?, ?, ?, ?, 'running', 1, ?, ?, ?)", run.id, run.workflow, run.version, run.subject, json(run.input), run.at, run.at);
  }

  updateRun(id: string, change: { status?: RunStatus; execution?: number; input?: unknown; version?: number; result?: unknown; error?: string | null; waiting?: Waiting[]; step?: RunStep | null; at: string }): void {
    const sets: string[] = ["updated_at = ?"];
    const args: SQLInputValue[] = [change.at];
    if (change.status !== undefined) (sets.push("status = ?"), args.push(change.status));
    if (change.execution !== undefined) (sets.push("execution = ?"), args.push(change.execution));
    if (change.version !== undefined) (sets.push("version = ?"), args.push(change.version));
    if ("input" in change) (sets.push("input = ?"), args.push(json(change.input)));
    if ("result" in change) (sets.push("result = ?"), args.push(json(change.result)));
    if ("error" in change) (sets.push("error = ?"), args.push(change.error ?? null));
    if (change.waiting !== undefined) (sets.push("waiting = ?"), args.push(json(change.waiting)));
    if (change.step !== undefined) (sets.push("step = ?"), args.push(change.step === null ? null : json(change.step)));
    this.run(`UPDATE runs SET ${sets.join(", ")} WHERE id = ?`, ...args, id);
  }

  /* ---------------- history ---------------- */

  history(runId: string, execution: number): HistoryEvent[] {
    return this.all("SELECT seq, type, cmd, data, at FROM history WHERE run_id = ? AND execution = ? ORDER BY seq", runId, execution).map((row) => ({
      seq: Number(row.seq),
      type: row.type as HistoryType,
      cmd: row.cmd === null ? undefined : Number(row.cmd),
      data: (parse(row.data) as Record<string, unknown>) ?? {},
      at: String(row.at),
    }));
  }

  append(runId: string, execution: number, event: { type: HistoryType; cmd?: number; data?: Record<string, unknown>; at: string }): void {
    this.run(
      "INSERT INTO history (run_id, execution, seq, type, cmd, data, at) VALUES (?, ?, (SELECT COALESCE(MAX(seq), 0) + 1 FROM history WHERE run_id = ? AND execution = ?), ?, ?, ?, ?)",
      runId,
      execution,
      runId,
      execution,
      event.type,
      event.cmd ?? null,
      json(event.data ?? {}),
      event.at,
    );
  }

  /** Remove the newest history events, from `seq` on. For picking a failed run up again. */
  truncateHistory(runId: string, execution: number, fromSeq: number): void {
    this.run("DELETE FROM history WHERE run_id = ? AND execution = ? AND seq >= ?", runId, execution, fromSeq);
  }

  /* ---------------- timers ---------------- */

  private toTimer(row: Row): TimerRow {
    return { runId: String(row.run_id), execution: Number(row.execution), cmd: Number(row.cmd), kind: row.kind as TimerRow["kind"], fireAt: Number(row.fire_at) };
  }

  timersOf(runId: string, execution: number): TimerRow[] {
    return this.all("SELECT * FROM timers WHERE run_id = ? AND execution = ?", runId, execution).map((row) => this.toTimer(row));
  }

  dueTimers(now: number): TimerRow[] {
    return this.all("SELECT * FROM timers WHERE fire_at <= ? ORDER BY fire_at, run_id, cmd", now).map((row) => this.toTimer(row));
  }

  putTimer(timer: TimerRow): void {
    this.run("INSERT OR IGNORE INTO timers (run_id, execution, cmd, kind, fire_at) VALUES (?, ?, ?, ?, ?)", timer.runId, timer.execution, timer.cmd, timer.kind, timer.fireAt);
  }

  deleteTimer(runId: string, execution: number, cmd: number): void {
    this.run("DELETE FROM timers WHERE run_id = ? AND execution = ? AND cmd = ?", runId, execution, cmd);
  }

  deleteTimers(runId: string): void {
    this.run("DELETE FROM timers WHERE run_id = ?", runId);
  }

  nextTimerAt(): number | undefined {
    const row = this.get("SELECT MIN(fire_at) AS at FROM timers");
    return row?.at === null || row?.at === undefined ? undefined : Number(row.at);
  }

  /* ---------------- activities ---------------- */

  private toActivity(row: Row): ActivityRow {
    return {
      runId: String(row.run_id),
      execution: Number(row.execution),
      cmd: Number(row.cmd),
      name: String(row.name),
      input: parse(row.input),
      options: (parse(row.options) as ActivityOptions) ?? {},
      attempt: Number(row.attempt),
      nextAt: row.next_at === null ? undefined : Number(row.next_at),
    };
  }

  putActivity(row: ActivityRow): void {
    this.run(
      "INSERT OR REPLACE INTO activities (run_id, execution, cmd, name, input, options, attempt, next_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
      row.runId,
      row.execution,
      row.cmd,
      row.name,
      json(row.input),
      json(row.options),
      row.attempt,
      row.nextAt ?? null,
    );
  }

  getActivity(runId: string, execution: number, cmd: number): ActivityRow | undefined {
    const row = this.get("SELECT * FROM activities WHERE run_id = ? AND execution = ? AND cmd = ?", runId, execution, cmd);
    return row ? this.toActivity(row) : undefined;
  }

  /** Activities that should be running now: not waiting for a retry, or with the retry due. */
  readyActivities(now: number): ActivityRow[] {
    return this.all("SELECT * FROM activities WHERE next_at IS NULL OR next_at <= ? ORDER BY run_id, cmd", now).map((row) => this.toActivity(row));
  }

  deleteActivity(runId: string, execution: number, cmd: number): void {
    this.run("DELETE FROM activities WHERE run_id = ? AND execution = ? AND cmd = ?", runId, execution, cmd);
  }

  deleteActivities(runId: string): void {
    this.run("DELETE FROM activities WHERE run_id = ?", runId);
  }

  nextRetryAt(): number | undefined {
    const row = this.get("SELECT MIN(next_at) AS at FROM activities WHERE next_at IS NOT NULL");
    return row?.at === null || row?.at === undefined ? undefined : Number(row.at);
  }

  /* ---------------- ingested events ---------------- */

  private toEvent(row: Row): StoredEvent {
    return { seq: Number(row.seq), id: String(row.id), type: String(row.type), subject: String(row.subject), payload: parse(row.payload), at: String(row.at), receivedAt: String(row.received_at) };
  }

  /** Store an event. Gives `undefined` when one with this id is already there. */
  insertEvent(event: { id: string; type: string; subject: string; payload: unknown; at: string; receivedAt: string }): StoredEvent | undefined {
    if (this.get("SELECT seq FROM events WHERE id = ?", event.id)) return undefined;
    this.run("INSERT INTO events (id, type, subject, payload, at, received_at) VALUES (?, ?, ?, ?, ?, ?)", event.id, event.type, event.subject, json(event.payload), event.at, event.receivedAt);
    const row = this.get("SELECT * FROM events WHERE id = ?", event.id);
    return row ? this.toEvent(row) : undefined;
  }

  events(filter: { type?: string; subject?: string; after?: string } = {}): StoredEvent[] {
    const after = filter.after ? new Date(filter.after).getTime() : undefined;
    return this.all("SELECT * FROM events ORDER BY seq")
      .map((row) => this.toEvent(row))
      .filter((event) => (!filter.type || event.type === filter.type) && (!filter.subject || event.subject === filter.subject) && (after === undefined || new Date(event.at).getTime() > after));
  }

  /* ---------------- questions for people ---------------- */

  private toHuman(row: Row): HumanRow {
    return {
      id: String(row.id),
      runId: String(row.run_id),
      execution: Number(row.execution),
      cmd: row.cmd === null ? undefined : Number(row.cmd),
      kind: String(row.kind),
      question: String(row.question),
      data: row.data === null ? undefined : parse(row.data),
      status: row.status as HumanRow["status"],
      answer: row.answer === null ? undefined : parse(row.answer),
      answeredBy: row.answered_by === null ? undefined : String(row.answered_by),
      createdAt: String(row.created_at),
      answeredAt: row.answered_at === null ? undefined : String(row.answered_at),
    };
  }

  putHuman(row: { id: string; runId: string; execution: number; cmd?: number; kind: string; question: string; data?: unknown; at: string }): void {
    this.run(
      "INSERT OR IGNORE INTO human_requests (id, run_id, execution, cmd, kind, question, data, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, 'open', ?)",
      row.id,
      row.runId,
      row.execution,
      row.cmd ?? null,
      row.kind,
      row.question,
      row.data === undefined ? null : json(row.data),
      row.at,
    );
  }

  getHuman(id: string): HumanRow | undefined {
    const row = this.get("SELECT * FROM human_requests WHERE id = ?", id);
    return row ? this.toHuman(row) : undefined;
  }

  listHuman(filter: { status?: HumanRow["status"]; runId?: string } = {}): HumanRow[] {
    return this.all("SELECT * FROM human_requests ORDER BY created_at, id")
      .map((row) => this.toHuman(row))
      .filter((row) => (!filter.status || row.status === filter.status) && (!filter.runId || row.runId === filter.runId));
  }

  closeHuman(id: string, change: { status: "answered" | "expired" | "cancelled"; answer?: unknown; by?: string; at: string }): void {
    this.run("UPDATE human_requests SET status = ?, answer = ?, answered_by = ?, answered_at = ? WHERE id = ? AND status = 'open'", change.status, change.answer === undefined ? null : json(change.answer), change.by ?? null, change.at, id);
  }

  /** Close every open question of a run, for when the run ends or starts over. */
  closeOpenHuman(runId: string, status: "expired" | "cancelled", at: string): void {
    this.run("UPDATE human_requests SET status = ?, answered_at = ? WHERE run_id = ? AND status = 'open'", status, at, runId);
  }
}

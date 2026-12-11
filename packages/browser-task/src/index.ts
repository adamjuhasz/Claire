/**
 * One task for the browser agent.
 *
 * A task is narrow on purpose. Whatever issues it (a workflow, an eval) has
 * already decided what should happen and why; the agent's part is to get it
 * done on the website and say how it went. So a task names its goal, gives
 * the rules to hold to and the facts to work from, and lists the outcomes the
 * agent may report. The report is data, not prose: a status from the list and
 * the fields that status calls for, so a program can act on it.
 */

/** A JSON Schema for one field of a report. The subset checked here: type, enum, format `date`, items, properties, required. */
export interface FieldSchema {
  type: "string" | "number" | "boolean" | "array" | "object";
  description?: string;
  enum?: readonly (string | number | boolean)[];
  /** `date` means a calendar date written YYYY-MM-DD. */
  format?: "date";
  items?: FieldSchema;
  properties?: Record<string, FieldSchema>;
  required?: readonly string[];
}

export interface OutcomeStatus {
  /** When to report this status. The agent reads it. */
  meaning: string;
  /** Fields that must be given with this status. */
  required?: readonly string[];
}

export interface OutcomeSpec {
  statuses: Record<string, OutcomeStatus>;
  /** Every field a report may carry, by name. */
  fields: Record<string, FieldSchema>;
}

export interface TaskFile {
  /** File name, as the agent's upload tool knows it. */
  name: string;
  description: string;
}

export interface BrowserTask {
  /** Names the kind of task, e.g. `sdi.file_disability_claim`. */
  kind: string;
  title: string;
  /** What to get done, and what counts as done. */
  goal: string;
  /** Rules to hold to while doing it: which form to use, what not to touch. */
  rules: string[];
  /** The facts to work from. Everything the site may ask for should be in here. */
  context: Record<string, unknown>;
  /** Files on hand for uploads. */
  files: TaskFile[];
  /** Where the browser starts. */
  startUrl: string;
  outcome: OutcomeSpec;
}

/** What the agent reports when it ends a task. */
export interface TaskOutcome {
  status: string;
  /** Short, and only what the record of the agent's actions cannot show: a choice it made, something odd the site did, what is left for the person. Where it stopped, when the task was not finished. */
  notes: string;
  [field: string]: unknown;
}

/** Statuses every task has, whatever it is about. */
export const COMMON_STATUSES = {
  missing_information: {
    meaning: "The site cannot go on without something about the person that the facts do not hold and do not settle, and the site does not show. Nothing was invented. Say in `missing` exactly what is needed, one entry per item.",
    required: ["missing"],
  },
  blocked: {
    meaning: "The task could not be finished for another reason, after more than one try: sign-in failed, the site kept failing, or the site refused. Give the reason and say in `notes` what the site showed.",
    required: ["blockedReason"],
  },
} as const satisfies Record<string, OutcomeStatus>;

export const COMMON_FIELDS = {
  missing: { type: "array", items: { type: "string" }, description: "With status missing_information: each thing that is needed, named the way the site asks for it." },
  blockedReason: {
    type: "string",
    enum: ["could_not_sign_in", "site_error", "site_refused", "not_found", "other"],
    description: "With status blocked: what stood in the way.",
  },
} as const satisfies Record<string, FieldSchema>;

/** Build an outcome spec: the task's own statuses and fields, plus the common ones. */
export function outcomes(statuses: Record<string, OutcomeStatus>, fields: Record<string, FieldSchema>): OutcomeSpec {
  return { statuses: { ...statuses, ...COMMON_STATUSES }, fields: { ...fields, ...COMMON_FIELDS } };
}

/**
 * What the agent is told to put in `notes`. It is not asked to retell the work:
 * it writes the report long after the pages have left its view, and what it
 * recalls of them is not reliable. The run keeps an exact record of its actions.
 */
const NOTES =
  "Three sentences at most. Do not retell the work or list what you entered: a record of your actions is kept. Write what that record cannot show: a choice you had to make and why, something the site did that you did not expect, something the person still has to do. If the task was not finished: where you stopped and what the site showed. Only what you saw happen.";

/** The JSON Schema of a report, for a tool the model calls. Fields are optional there; `checkOutcome` enforces what each status needs. */
export function reportSchema(spec: OutcomeSpec): Record<string, unknown> {
  return {
    type: "object",
    properties: {
      status: { enum: Object.keys(spec.statuses), description: Object.entries(spec.statuses).map(([name, status]) => `${name}: ${status.meaning}`).join(" | ") },
      ...spec.fields,
      notes: { type: "string", description: NOTES },
    },
    required: ["status", "notes"],
    additionalProperties: false,
  };
}

const DATE = /^\d{4}-\d{2}-\d{2}$/;

function fieldProblems(value: unknown, schema: FieldSchema, path: string): string[] {
  const type = Array.isArray(value) ? "array" : value === null ? "null" : typeof value;
  if (type !== schema.type) return [`${path} should be ${schema.type === "array" ? "a list" : `a ${schema.type}`}, not ${type === "object" ? "an object" : type}`];
  if (schema.enum && !schema.enum.includes(value as string)) return [`${path} should be one of: ${schema.enum.join(", ")}`];
  if (schema.format === "date" && !DATE.test(value as string)) return [`${path} should be a date written YYYY-MM-DD, for example 2026-10-21`];
  if (schema.type === "array" && schema.items) return (value as unknown[]).flatMap((item, i) => fieldProblems(item, schema.items!, `${path}[${i}]`));
  if (schema.type === "object") {
    const record = value as Record<string, unknown>;
    const out: string[] = [];
    for (const key of schema.required ?? []) if (record[key] === undefined || record[key] === null || record[key] === "") out.push(`${path}.${key} is missing`);
    for (const [key, item] of Object.entries(record)) {
      const inner = schema.properties?.[key];
      if (item === undefined || item === null) continue;
      if (inner) out.push(...fieldProblems(item, inner, `${path}.${key}`));
    }
    return out;
  }
  return [];
}

export type OutcomeCheck = { ok: true; outcome: TaskOutcome } | { ok: false; problems: string[] };

/**
 * Check a report against a task's outcome spec. Fields that are empty are
 * dropped; a field the spec does not know is a problem, so a typo does not
 * pass for an answer.
 */
export function checkOutcome(spec: OutcomeSpec, value: unknown): OutcomeCheck {
  if (value === null || typeof value !== "object" || Array.isArray(value)) return { ok: false, problems: ["the report should be an object"] };
  const raw = value as Record<string, unknown>;
  const problems: string[] = [];
  const status = typeof raw.status === "string" ? raw.status : "";
  const known = spec.statuses[status];
  if (!known) problems.push(`status should be one of: ${Object.keys(spec.statuses).join(", ")}`);
  const outcome: TaskOutcome = { status, notes: typeof raw.notes === "string" ? raw.notes : "" };
  if (!outcome.notes.trim()) problems.push("notes is missing");
  for (const [key, item] of Object.entries(raw)) {
    if (key === "status" || key === "notes") continue;
    if (item === undefined || item === null || item === "") continue;
    const schema = spec.fields[key];
    if (!schema) {
      problems.push(`${key} is not a field of this report`);
      continue;
    }
    const found = fieldProblems(item, schema, key);
    problems.push(...found);
    if (found.length === 0) outcome[key] = item;
  }
  for (const key of known?.required ?? []) {
    const item = raw[key];
    if (item === undefined || item === null || item === "") problems.push(`status ${status} needs ${key}`);
  }
  return problems.length ? { ok: false, problems } : { ok: true, outcome };
}

/** A report as one text, for a place that wants words: the notes, then each field. */
export function outcomeText(outcome: TaskOutcome): string {
  const fields = Object.entries(outcome)
    .filter(([key]) => key !== "notes")
    .map(([key, value]) => `${key}: ${typeof value === "object" ? JSON.stringify(value) : String(value)}`);
  return [outcome.notes, ...fields].join("\n");
}

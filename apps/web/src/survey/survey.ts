/**
 * Asking the questions and keeping the answers.
 *
 * Every answer is kept as a record, in the knowledge store, the moment it is
 * given: the question as it was shown, the answer in words, and the answer
 * as data. Nothing here writes a fact from an answer directly. The store
 * derives the stated facts from the record, and what follows from an answer
 * without being said is noted as inferred, resting on the same record. An
 * answer that is changed is a new record. The old one stays.
 *
 * An answer goes in as it was given. The store decides how private each
 * part is, by its name, and seals what is private or secret inside the
 * record: a Social Security number, a password, a bank account. The words of
 * the record never spell a secret out.
 */
import { isSealed, levelOfSealed, type Knowledge } from "@claire/knowledge";
import type { Case } from "../store.ts";
import { question, questionsFor, SECTIONS, sectionsFor, titleOf, type Answer, type Known, type Question, type SectionId } from "./questions.ts";

const DAY = /^(\d{4}-\d{2}-\d{2})(?:T00:00:00(?:\.000)?(?:Z|[+-]\d{2}:\d{2}))?$/;

/** A day as the store keeps it (`2027-02-10T00:00:00-08:00`), cut back to the day. Anything else as it is. */
export const plain = (value: unknown): unknown => (typeof value === "string" ? (DAY.exec(value)?.[1] ?? value) : value);

/** What is known about a case so far, by fact name. What is private is given as it is. A secret is given sealed: enough to tell that it is on file. */
export function knownOf(knowledge: Knowledge, subject: string): Known {
  const facts = knowledge.profile(subject, { clearance: "private" }).facts;
  return (key) => plain(facts[key]?.value);
}

/** Dotted names as the nested object they describe. */
export function nestKeys(flat: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(flat)) {
    const names = key.split(".");
    let at = out;
    for (const name of names.slice(0, -1)) at = (at[name] ??= {}) as Record<string, unknown>;
    at[names.at(-1)!] = value;
  }
  return out;
}

const RECORD = /^survey:([a-z_]+):(\d+)$/;

export type Status =
  /** The person answered it. */
  | "answered"
  /** Not asked: what it is for is known already, say from a document. */
  | "known"
  /** The person passed over it. */
  | "skipped"
  | "todo";

export interface Step {
  question: Question;
  status: Status;
}

export interface SurveyState {
  steps: Step[];
  /** The next question to ask. Missing when there is none left. */
  next?: Question;
  done: boolean;
  /** How far along, counting only questions that apply: 0 to 1. */
  progress: number;
  sections: Array<{ id: SectionId; title: string; done: boolean; current: boolean }>;
}

export class Survey {
  constructor(
    private readonly knowledge: Knowledge,
    /** Which papers of a case are in and confirmed. */
    private readonly confirmedDocs: (caseId: string) => Set<string>,
    /** Where the last state of each form is kept, to fill it in again when the person goes back. It is a convenience, not a source: the record is. */
    private readonly forms: { get(caseId: string, id: string): Answer | undefined; set(caseId: string, id: string, answer: Answer): void },
  ) {}

  known(of: Case): Known {
    return knownOf(this.knowledge, of.id);
  }

  /** The answers so far: for each question, how many times it was answered and whether the last time was a skip. */
  private answered(of: Case): Map<string, { times: number; skipped: boolean }> {
    const found = new Map<string, { times: number; skipped: boolean }>();
    for (const record of this.knowledge.records(of.id, { kind: "entry" })) {
      const match = RECORD.exec(record.id);
      if (!match) continue;
      const times = Math.max(found.get(match[1]!)?.times ?? 0, Number(match[2]));
      const last = times === Number(match[2]);
      found.set(match[1]!, { times, skipped: last ? (record.data as { skipped?: unknown } | undefined)?.skipped === true || record.text === SKIPPED : (found.get(match[1]!)?.skipped ?? false) });
    }
    return found;
  }

  state(of: Case): SurveyState {
    const known = this.known(of);
    const answered = this.answered(of);
    const docs = this.confirmedDocs(of.id);
    const steps: Step[] = [];
    for (const each of questionsFor(of.kind)) {
      if (each.when && !each.when(known)) continue;
      const mine = answered.get(each.id);
      const filled = each.fills?.every((key) => known(key) !== undefined && known(key) !== "") ?? false;
      let status: Status = "todo";
      if (each.field.type === "doc" && docs.has(each.field.doc)) status = "answered";
      else if (mine && !mine.skipped) status = "answered";
      // Something read from a paper stands in for the typed answer. A typed answer that was skipped does not: it is asked again when nothing else filled it.
      else if (filled) status = "known";
      else if (mine?.skipped && (each.optional || each.field.type === "doc")) status = "skipped";
      steps.push({ question: each, status });
    }
    const next = steps.find((step) => step.status === "todo")?.question;
    const settled = steps.filter((step) => step.status !== "todo").length;
    const order = sectionsFor(of.kind);
    return {
      steps,
      next,
      done: !next,
      progress: steps.length ? settled / steps.length : 0,
      sections: order.map((id) => {
        const mine = steps.filter((step) => step.question.section === id);
        return { id, title: SECTIONS[id].title, done: mine.length > 0 && mine.every((step) => step.status !== "todo"), current: next?.section === id };
      }),
    };
  }

  /** The question before this one that was asked, for a Back button. */
  before(of: Case, id: string): Question | undefined {
    const steps = this.state(of).steps.filter((step) => step.status !== "known" || step.question.id === id);
    const at = steps.findIndex((step) => step.question.id === id);
    return at > 0 ? steps[at - 1]!.question : undefined;
  }

  /** What was last answered, to fill the form in when a person goes back. Secrets are not given back. */
  last(of: Case, each: Question): Answer | undefined {
    return this.forms.get(of.id, each.id);
  }

  /** The last answer to a question, in words, as its record holds it. The words of an answer with something private in it are sealed with it, and are opened here for the person whose answer it is. They never spell a secret out. */
  words(of: Case, id: string): string | undefined {
    const times = this.answered(of).get(id)?.times;
    return times ? this.knowledge.record(of.id, `survey:${id}:${times}`, { clearance: "secret" })?.text : undefined;
  }

  /** The secrets in the last answer to a question, in the order they were given: each still sealed, with the name it was kept under. */
  locked(of: Case, id: string): Array<{ key: string; sealed: string }> {
    const times = this.answered(of).get(id)?.times;
    const found: Array<{ key: string; sealed: string }> = [];
    const walk = (value: unknown, key: string): void => {
      if (isSealed(value)) {
        if (levelOfSealed(value) === "secret") found.push({ key, sealed: value });
      } else if (value !== null && typeof value === "object") for (const [name, item] of Object.entries(value)) walk(item, key ? `${key}.${name}` : name);
    };
    if (times) walk(this.knowledge.record(of.id, `survey:${id}:${times}`)?.data, "");
    return found;
  }

  /**
   * Keep an answer. Returns what is wrong with it, in words for the person,
   * when it cannot be kept.
   */
  save(of: Case, id: string, raw: Answer): { ok: true } | { ok: false; problem: string } {
    const each = question(id);
    if (!each || (each.kinds && !each.kinds.includes(of.kind))) return { ok: false, problem: "That question is not part of this case." };
    const known = this.known(of);
    // A locked part of a group that is left empty stays as it is on file. The page does not show it again, so an
    // empty box there says "no change", and the parts beside it can be changed without typing it once more.
    const given = each.field.type === "group" && typeof raw === "object" && !Array.isArray(raw) ? raw : undefined;
    const kept = each.field.type === "group" && given ? each.field.parts.filter((part) => part.kind === "secret" && part.fact !== undefined && !given[part.name] && ![undefined, ""].includes(known(part.fact) as string | undefined)) : [];
    const keptNames = new Set(kept.map((part) => part.name));
    const checked = check(each, raw, keptNames);
    if (!checked.ok) return checked;
    const said = each.facts(checked.answer, known);
    for (const part of kept) delete said.stated[part.fact!];
    const times = (this.answered(of).get(id)?.times ?? 0) + 1;
    const record = this.knowledge.add({
      id: `survey:${id}:${times}`,
      subject: of.id,
      kind: "entry",
      from: "person",
      title: `Answer: ${titleOf(each, known)}`.slice(0, 300),
      text: inWords(each, checked.answer, keptNames),
      data: nestKeys(said.stated),
    });
    for (const [key, value] of Object.entries(said.inferred ?? {})) {
      this.knowledge.note({ subject: of.id, key, value, sources: [{ record: record.id }], by: "code:survey", standing: "inferred", note: `Follows from the answer to "${titleOf(each, known)}".` });
    }
    this.forms.set(of.id, id, withoutSecrets(each, checked.answer));
    return { ok: true };
  }

  /** Keep that the person passed over a question. Only a question that may be passed over. */
  skip(of: Case, id: string): boolean {
    const each = question(id);
    if (!each || !(each.optional || each.field.type === "doc")) return false;
    const times = (this.answered(of).get(id)?.times ?? 0) + 1;
    this.knowledge.add({ id: `survey:${id}:${times}`, subject: of.id, kind: "entry", from: "person", title: `Answer: ${titleOf(each, this.known(of))}`.slice(0, 300), text: SKIPPED });
    return true;
  }
}

const SKIPPED = "Skipped.";

/** An answer with its secret parts emptied. */
function withoutSecrets(each: Question, answer: Answer): Answer {
  if (each.field.type === "secret") return "";
  if (each.field.type === "group" && typeof answer === "object" && !Array.isArray(answer)) {
    const secret = new Set(each.field.parts.filter((part) => part.kind === "secret").map((part) => part.name));
    return Object.fromEntries(Object.entries(answer).map(([name, value]) => [name, secret.has(name) ? "" : value]));
  }
  return answer;
}

/** An answer as a line of text, for the record. A secret is not written out. */
export function inWords(each: Question, answer: Answer, kept: ReadonlySet<string> = new Set()): string {
  const field = each.field;
  if (field.type === "choice") return field.options.find((option) => option.id === answer)?.label ?? String(answer);
  if (field.type === "multi") {
    const chosen = Array.isArray(answer) ? answer : [];
    return chosen.length ? field.options.filter((option) => chosen.includes(option.id)).map((option) => option.label).join("; ") : field.none;
  }
  if (field.type === "secret") return "(given; kept locked)";
  if (field.type === "group") {
    const given = answer as Record<string, string>;
    return field.parts.map((part) => `${part.label}: ${part.kind === "secret" ? (given[part.name] ? "(given; kept locked)" : kept.has(part.name) ? "(as it was)" : "(left empty)") : given[part.name] || "(left empty)"}`).join("\n");
  }
  return String(answer);
}

const isDay = (value: string): boolean => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value && date.getUTCFullYear() >= 1900 && date.getUTCFullYear() <= 2100;
};

/** Check an answer against its question, and tidy it. The words are for the person. `kept` names the parts of a group that may be left empty, for what is on file stays. */
export function check(each: Question, raw: Answer, kept: ReadonlySet<string> = new Set()): { ok: true; answer: Answer } | { ok: false; problem: string } {
  const field = each.field;
  const no = (problem: string) => ({ ok: false as const, problem });
  switch (field.type) {
    case "doc":
      return no("This one needs a photo.");
    case "choice": {
      const value = typeof raw === "string" ? raw : "";
      return field.options.some((option) => option.id === value) ? { ok: true, answer: value } : no("Please pick one.");
    }
    case "multi": {
      const values = (Array.isArray(raw) ? raw : typeof raw === "string" && raw ? [raw] : []).filter((value) => value !== "none");
      const none = (Array.isArray(raw) ? raw : [raw]).includes("none");
      if (values.some((value) => !field.options.some((option) => option.id === value))) return no("Please pick from the list.");
      if (!values.length && !none) return no(`Please pick what fits, or pick "${field.none}".`);
      return { ok: true, answer: values };
    }
    case "date": {
      const value = typeof raw === "string" ? raw.trim() : "";
      return isDay(value) ? { ok: true, answer: value } : no("Please pick a day.");
    }
    case "secret": {
      const value = typeof raw === "string" ? raw : "";
      if (field.shape === "ssn") return value.replace(/\D/g, "").length === 9 ? { ok: true, answer: value } : no("A Social Security number has 9 numbers.");
      return value ? { ok: true, answer: value } : no("Please type it in.");
    }
    case "text": {
      const value = typeof raw === "string" ? raw.trim().slice(0, 600) : "";
      if (!value) return each.optional ? { ok: true, answer: "" } : no("Please type an answer.");
      if (field.inputmode === "tel" && value.replace(/\D/g, "").length !== 10) return no("A phone number has 10 numbers, with the area code.");
      if (field.inputmode === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) return no("That does not look like an email address.");
      return { ok: true, answer: value };
    }
    case "group": {
      const given = typeof raw === "object" && !Array.isArray(raw) ? raw : {};
      const answer: Record<string, string> = {};
      for (const part of field.parts) {
        const value = (given[part.name] ?? "").slice(0, 600);
        const trimmed = part.kind === "secret" ? value : value.trim();
        if (!trimmed) {
          if (part.optional || each.optional || kept.has(part.name)) continue;
          return no(`Please fill in "${part.label}".`);
        }
        if (part.options && !part.options.includes(trimmed)) return no(`Please pick one for "${part.label}".`);
        if (part.kind === "date" && !isDay(trimmed)) return no(`Please pick a day for "${part.label}".`);
        if (part.kind === "tel" && trimmed.replace(/\D/g, "").length !== 10) return no("A phone number has 10 numbers, with the area code.");
        if (part.kind === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed)) return no("That does not look like an email address.");
        if (part.digits && !/^\d[\d\s-]*$/.test(trimmed)) return no(`"${part.label}" should be numbers only.`);
        if (part.name === "routing" && trimmed.replace(/\D/g, "").length !== 9) return no("A routing number has 9 numbers.");
        answer[part.name] = trimmed;
      }
      return { ok: true, answer };
    }
  }
}

/**
 * What the EDD process keeps in the knowledge store, and who writes it.
 *
 * Records (layer 1) are written at the edge, never by a workflow:
 *
 * - what reaches the engine becomes a record as it is ingested: the intake
 *   file, every message the person writes, every answer to a question, every
 *   piece of mail (`recordIngested`);
 * - what a browser session captured from the site becomes a record when the
 *   session ends: each notice in the SDI Online Inbox, each look at a claim
 *   (`capturing`). Such a record is a session's reading of the site, as the
 *   text of a scan is a reading of the paper, and it says so.
 *
 * The profile (layer 2) is derived: the fields of the intake file, what EDD's
 * notices state about a claim, and what a loop step's model noted from the
 * person's words, with the quote to show for it.
 *
 * A workflow reads the store and notes facts through the activities below.
 * What a workflow does (its turns, its tasks, what it told whom) is activity,
 * and stays in the run's history. It is not primary material and does not go
 * into the records.
 */
import type { TaskOutcome } from "@claire/browser-task";
import { entryDeriver, Knowledge, NotInRecord, type Deriver, type Level, type NewFact, type NewRecord, type ProfileView, type Sealer, type SourceRecord } from "@claire/knowledge";
import type { ActivityContext, ActivityHandlers, EngineEvent, HumanRequest, StoredEvent, WorkflowEngine } from "@claire/workflow";
import type { TaskReport, TaskRequest } from "./activities.ts";
import { isSecurityMail, LEAVE_REQUESTED, MAIL_RECEIVED, USER_MESSAGE, type LeaveRequestPayload, type MailPayload, type UserMessagePayload } from "./events.ts";
import { classifyNotice, noticeKey, programOf, type InboxMessage } from "./notices.ts";
import { isIsoDate } from "./time.ts";

/** The intake file and any later entry: each field is a fact the entry states. */
const entries: Deriver = entryDeriver({ name: "entry", when: (record) => record.kind === "entry" });

/** What a notice in the SDI Online Inbox states about a claim. */
const notices: Deriver = {
  name: "edd-notice",
  derive(record) {
    if (record.kind !== "site" || record.from !== "EDD" || !record.data || typeof record.data !== "object" || !("subject" in record.data)) return [];
    const message = record.data as InboxMessage;
    const kind = classifyNotice(message);
    const found: Array<{ key: string; value: unknown }> = [];
    const put = (key: string, value: unknown): void => void (value !== undefined && value !== null && value !== "" && found.push({ key, value }));
    if (kind === "di_computation" || kind === "pfl_computation") {
      const claim = kind === "di_computation" ? "claim.di" : "claim.pfl";
      put(`${claim}.decision`, "approved");
      put(`${claim}.claimId`, message.claimId);
      put(`${claim}.weeklyBenefitAmount`, message.weeklyBenefitAmount);
      put(`${claim}.maximumBenefitAmount`, message.maximumBenefitAmount);
      put(`${claim}.claimStartDate`, message.claimStartDate);
    } else if (kind === "denied") {
      put(`claim.${programOf(message) === "PFL" ? "pfl" : "di"}.decision`, "denied");
    } else if (kind === "claim_extended" || kind === "final_payment") {
      put("claim.di.returnToWorkDate", message.returnToWorkDate);
      if (kind === "final_payment") put("claim.di.ended", true);
    }
    return found;
  },
};

export const EDD_DERIVERS: Deriver[] = [entries, notices];

const SECRET = /password|passcode|ssn|socialsecurity|taxid|driverlicense|stateid|routing|accountnumber|bankaccount|cardnumber|securityanswer/i;

/**
 * How private a fact is, by its name.
 *
 * - `secret`: what signs a person in, and the numbers that identify them or
 *   their bank account. A leak of one does harm by itself.
 * - `private`: the rest of how they sign in to EDD: the address they sign in
 *   with and the question the site asks them.
 * - `open`: everything else. That takes in the name of the site they sign in
 *   to, which says nothing about them.
 */
export function eddLevel(key: string): Level {
  const flat = key.replace(/[_\s-]/g, "");
  if (SECRET.test(flat) || SECRET.test(flat.replace(/\./g, ""))) return "secret";
  return /^login(\.|$)/i.test(flat) && !/^login\.site$/i.test(flat) ? "private" : "open";
}

/** Keys a model is never shown: everything that is private or secret. */
export function isSecret(key: string): boolean {
  return eddLevel(key) !== "open";
}

/** The facts a loop step's model may note from what the person wrote. */
export const NOTE_KEYS: Record<string, string> = {
  "baby.dateOfBirth": "the day the baby was born, YYYY-MM-DD",
  "baby.deliveryType": '"vaginal" or "cesarean"',
  "baby.firstName": "the baby's first name",
  "baby.fullLegalName": "the baby's full legal name",
  "baby.sex": '"female" or "male"',
  "leave.expectedReturnToWork": "the day the person or the doctor now expects the return to work, YYYY-MM-DD",
  "contact.phone": "the person's phone number, when they give a new one",
  "contact.mailingAddress": "the person's mailing address, when they give a new one",
};

/** The time zone EDD's days are days in. */
export const EDD_TIME_ZONE = "America/Los_Angeles";

/**
 * The knowledge store as the EDD process sets it up. Every date in a fact is
 * a day in `timeZone` (California's, unless said otherwise), and "yesterday"
 * in a record is counted there.
 */
/**
 * The facts this process knows to be days. In these the store keeps a date
 * and nothing else. The intake file may hold other dates under names nobody
 * listed here: those are made dates when the whole value reads as one.
 */
export function isDay(key: string): boolean {
  return /^(me|baby|child)\.dateOfBirth$|^leave\.(babyDueDate|lastDayWorked|firstDayUnableToWork|firstDayOfBondingLeave|expectedReturnToWork)$|^claim\.(di|pfl)\.(claimStartDate|returnToWorkDate)$/.test(key);
}

/**
 * The knowledge store for EDD cases. With a `sealer`, what is private or
 * secret is sealed where it is kept: give one whenever real people's facts
 * go in.
 */
export function eddKnowledge(options: { store: string; now?: () => Date; timeZone?: string; sealer?: Sealer }): Knowledge {
  return new Knowledge({ store: options.store, derivers: EDD_DERIVERS, level: eddLevel, sealer: options.sealer, timeZone: options.timeZone ?? EDD_TIME_ZONE, days: isDay, now: options.now });
}

/* ------------------------------------------------------------------ */
/* Records, written at the edge                                         */
/* ------------------------------------------------------------------ */

/** The id of the record an ingested event was kept as. A workflow gets the event's id with each signal, and so knows the record. */
export const recordOfEvent = (eventId: string): string => `evt:${eventId}`;
/** The id of the record a notice from the SDI Online Inbox was kept as. */
export const recordOfNotice = (message: InboxMessage): string => `notice:${noticeKey(message)}`;

/** An ingested event as a record, under the event's id. A sign-in code or a password link is not kept: it belongs to one browser session and is of no use, and some risk, afterwards. */
function keepEvent(knowledge: Knowledge, event: Pick<StoredEvent, "id" | "type" | "subject" | "at" | "payload">): void {
  const { id, type, subject, at, payload } = event;
  if (type === LEAVE_REQUESTED) {
    knowledge.add({ id: recordOfEvent(id), subject, kind: "entry", from: "person", at, title: "Intake file", data: (payload as LeaveRequestPayload).facts });
  } else if (type === USER_MESSAGE) {
    knowledge.add({ id: recordOfEvent(id), subject, kind: "message", from: "person", at, title: "Message from the person", text: (payload as UserMessagePayload).text });
  } else if (type === MAIL_RECEIVED) {
    const mail = payload as MailPayload;
    if (isSecurityMail(mail)) return;
    knowledge.add({ id: recordOfEvent(id), subject, kind: "mail", from: mail.from, at, title: mail.subject, text: mail.body, data: { channel: mail.channel, ...(mail.to ? { to: mail.to } : {}), ...(mail.link ? { link: mail.link } : {}) } });
  }
}

/** An answer to a question as a record. What someone typed to get a session signed in, a code or a link, is not material about the person and is not kept. */
function keepAnswer(knowledge: Knowledge, request: HumanRequest, subject: string | undefined): void {
  if (!subject || request.kind.startsWith("sign_in_") || typeof request.answer !== "string") return;
  const audience = (request.data as { audience?: string } | undefined)?.audience === "person" ? "person" : "operator";
  knowledge.add({ id: `ans:${request.id}`, subject, kind: "message", from: audience, at: request.answeredAt, title: `Answer to: ${request.question}`.slice(0, 300), text: request.answer });
}

/**
 * Keeps what reaches the engine as records. Give the result to the engine as
 * `onEvent` (or call it from there). `subjectOf` names the person a run is
 * about, for an answer to a question.
 *
 * The engine tells a listener after its own write is safe, and goes on if the
 * listener fails. So a record can be missed: see `reconcileRecords`.
 */
export function recordIngested(knowledge: Knowledge, subjectOf: (runId: string) => string | undefined): (event: EngineEvent) => void {
  return (event) => {
    if (event.type === "event.ingested" && !event.duplicate) keepEvent(knowledge, event.event);
    else if (event.type === "human.answered") keepAnswer(knowledge, event.request, subjectOf(event.request.runId));
  };
}

/**
 * Write the records the store lacks, from what the engine holds: every event
 * it took in and every answer to a question. The engine's own store is the
 * durable copy, so a record missed when it came (the store failed, or the
 * process stopped between the two writes) is made up here. A record that is
 * there is left as it is. Call it when a process starts, on the engine it
 * starts with. Returns how many records were added.
 */
export function reconcileRecords(knowledge: Knowledge, engine: Pick<WorkflowEngine, "events" | "humanRequests" | "run">): number {
  const before = knowledge.snapshot().records.length;
  // In the order they came, as near as the engine's times tell it.
  const missed: Array<{ at: string; keep: () => void }> = [
    ...engine.events().map((event) => ({ at: event.receivedAt, keep: () => keepEvent(knowledge, event) })),
    ...engine.humanRequests({ status: "answered" }).map((request) => ({ at: request.answeredAt ?? "", keep: () => keepAnswer(knowledge, request, engine.run(request.runId)?.subject) })),
  ];
  for (const one of missed.sort((a, b) => a.at.localeCompare(b.at))) one.keep();
  return knowledge.snapshot().records.length - before;
}

/** What a finished browser task captured from the site, as records. */
export function recordsFromTask(subject: string, request: TaskRequest, outcome: TaskOutcome, at: string): NewRecord[] {
  const capturedBy = { engine: "browser session", task: request.task.kind, label: request.label, at };
  if (request.task.kind === "sdi.read_inbox" && outcome.status === "read") {
    return ((outcome.messages as InboxMessage[] | undefined) ?? []).map((message) => ({
      id: recordOfNotice(message),
      subject,
      kind: "site" as const,
      from: "EDD",
      at: isIsoDate(message.receivedOn) ? `${message.receivedOn}T12:00:00.000Z` : at,
      title: message.subject,
      text: [message.summary, message.whatItAsksFor ? `It asks for: ${message.whatItAsksFor}` : ""].filter(Boolean).join("\n"),
      data: { ...message, capturedBy },
    }));
  }
  if (request.task.kind === "sdi.check_claim" && outcome.status === "found") {
    const { status: _status, ...claim } = outcome;
    return [{ subject, kind: "site", from: "EDD", at, title: `Claim page: ${String(outcome.claimStatus ?? outcome.decision ?? "status read")}`, data: { claim, capturedBy } }];
  }
  return [];
}

/** Wraps the `browser.task` activity so that what a session captured is kept when it ends. */
export function capturing(knowledge: Knowledge, run: (request: TaskRequest, actx: ActivityContext) => TaskReport | Promise<TaskReport>): (request: TaskRequest, actx: ActivityContext) => Promise<TaskReport> {
  return async (request, actx) => {
    const report = await run(request, actx);
    const at = (await actx.now()).toISOString();
    for (const record of recordsFromTask(actx.subject, request, report.outcome, at)) knowledge.add(record);
    return report;
  };
}

/* ------------------------------------------------------------------ */
/* What a workflow may do with the store                                */
/* ------------------------------------------------------------------ */

export type KnowledgeActivities = {
  /** Add a derived fact. It is kept only when its records carry it. */
  /** `value` is the value as it was kept: a date comes back absolute, whatever was passed. `note` is the store's comment on it, if it wrote one. */
  "knowledge.note": (input: { fact: NewFact; needsQuote?: boolean }) => { ok: true; value?: unknown; note?: string } | { ok: false; reason: string };
  /** The profile as a model may see it: facts with their sources, no secrets, and the list of records. */
  "knowledge.view": (input: { subject: string }) => ProfileView;
  /** One record in full, or one fact with its sources and history, as a model may see it. */
  "knowledge.look_up": (input: { subject: string; record?: string; fact?: string }) => { found: true; record?: SourceRecord; fact?: unknown } | { found: false; reason: string };
};

/** The knowledge activities, over one store. Whoever runs the engine adds these to its activities. None of them writes a record. */
export function knowledgeActivities(knowledge: Knowledge): ActivityHandlers<KnowledgeActivities> {
  return {
    "knowledge.note": ({ fact, needsQuote }) => {
      try {
        const kept = knowledge.note(fact, { needsQuote });
        return { ok: true, value: kept.value, ...(kept.note ? { note: kept.note } : {}) };
      } catch (error) {
        if (error instanceof NotInRecord) return { ok: false, reason: error.message };
        throw error;
      }
    },
    "knowledge.view": ({ subject }) => knowledge.view(subject),
    "knowledge.look_up": ({ subject, record, fact }) => {
      if (record) {
        const found = knowledge.shown(subject, record);
        return found ? { found: true, record: found } : { found: false, reason: `There is no record "${record}". Use an id from the list of records.` };
      }
      const view = knowledge.view(subject);
      const known = fact ? view.facts[fact] : undefined;
      if (!fact || !known) return { found: false, reason: `Nothing is known under "${fact ?? ""}". The facts there are: ${Object.keys(view.facts).join(", ") || "none"}.` };
      const profile = knowledge.profile(subject);
      const hidden = isSecret(fact);
      return { found: true, fact: { key: fact, ...known, sources: profile.facts[fact]!.sources.map((source) => (hidden ? { record: source.record } : source)) } };
    },
  };
}

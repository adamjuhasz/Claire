/**
 * Everything behind the pages: the site's own store, the knowledge store,
 * and the workflow engine that does the work on EDD's site.
 *
 * What a person tells us is kept in one place, the knowledge store, at one
 * of three levels: open, private or secret. The store seals what is private
 * or secret inside the record that holds it. There is no second store for
 * secrets. The same key seals the files kept beside it: papers, what was
 * read off them, the last state of a form, and the videos.
 *
 * The engine runs in this process. A case is a subject in it and in the
 * knowledge store, under the case's id. The engine is handed sealed values
 * as they are, and they are opened only for the browser session that types
 * them, then sealed again in what it reports.
 *
 * What signs a person in to this site (a code by mail, a session) is not
 * about the person and is not in the knowledge store. It is the site's own,
 * kept hashed in the site's store.
 */
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { AgentModel, BrowserOptions, PageView, SessionOptions } from "@claire/agent";
import { eddKnowledge, LEAVE_REQUESTED, mailEvent, personPort, userMessageEvent } from "@claire/edd-process";
import { createSealer, isSealed, levelOfSealed, replaceSealed, type Knowledge, type Sealer } from "@claire/knowledge";
import { createOrchestrator, describeEvent, type AgentTurnOptions, type SentNotice, type SessionRecord, type SessionStart, type TriageOptions, type WorkerOptions } from "@claire/orchestrator";
import type { Clock, EngineEvent, WorkflowEngine } from "@claire/workflow";
import { Auth, fileMailer, type Mailer } from "./auth.ts";
import { Documents, type Reader } from "./documents.ts";
import { buildRequest, filesFor } from "./intake.ts";
import { caseView, type CaseView, type Open } from "./progress.ts";
import { newId, WebStore, type Case, type Message, type User, type Video } from "./store.ts";
import type { Answer } from "./survey/questions.ts";
import { Survey } from "./survey/survey.ts";
import { loadKey, type KeySource } from "./key.ts";
import { masked, showsTail } from "./mask.ts";

export interface ServiceOptions {
  /** The folder everything is kept in. */
  dataDir: string;
  /** Where a browser session starts on EDD's site. */
  startUrl: string;
  /** The browser agent's model. Left out, no engine runs: cases can be filled in and not started. For a test of the pages. */
  model?: AgentModel;
  view?: PageView;
  triageModel?: AgentModel;
  agentModel?: AgentModel;
  /** Reads papers. Left out, papers are kept and the person types the answers. */
  reader?: Reader;
  /** Record each browser session for the person to watch. Default true. `"screen"` records the browser's screen the whole time instead of one picture for each action. */
  recordVideo?: boolean | "screen";
  /** With `recordVideo: "screen"`: how many times faster than life a video plays. Default 1. */
  videoSpeed?: number;
  headless?: boolean;
  mailer?: Mailer;
  /** The key that seals what is private or secret, as base64. Left out, a key file in the data folder is used. */
  vaultKey?: string;
  /** Where the person finds their case, for the mail that says there is news. */
  publicUrl?: string;
  /** The time, for everything the site stamps. Default: the real one. */
  now?: () => Date;
  /** The engine's clock, when it is not `now`: a practice site's simulated clock, say, that has to be asked. */
  clock?: Clock;
  models?: SessionOptions["models"];
  log?: (line: string) => void;
  /** For a host that runs the site inside a world of its own. */
  host?: ServiceHost;
}

/**
 * What a host adds when it runs the site inside a world of its own: an eval
 * on a practice site, where the browser sessions must be tied to an episode
 * and every session and model call is counted. None of it changes what the
 * site does for the person.
 */
export interface ServiceHost {
  /** Added to every browser session's settings: the cookies that tie it to a practice site, and what it does not draw. */
  browser?: Pick<BrowserOptions, "cookies" | "hide">;
  /** Settings of the worker that the site leaves at their defaults. */
  worker?: Pick<WorkerOptions, "timeZone" | "maxTurns" | "timeoutMs" | "keepViews" | "recordShots" | "codeWaitMs" | "askPersonMs" | "syncMail" | "onEvent">;
  /** Called before each browser session. It may throw to keep the session from starting. */
  onSessionStart?: (start: SessionStart) => unknown;
  /** Called when a session has ended, before its video is sealed and the plain copy taken away. */
  onSession?: (record: SessionRecord) => unknown;
  triage?: Pick<TriageOptions, "onCall">;
  agent?: Pick<AgentTurnOptions, "before" | "onCall">;
  /** Called with each thing the process tells the person, as it is told. */
  onNotice?: (notice: SentNotice) => void;
  onEvent?: (event: EngineEvent) => void;
}

const CONSENT = "I ask Claire to file my claim with EDD for me, and to sign in to my EDD account to do it. What I told you is true.";

export class Service {
  readonly store: WebStore;
  /** Seals the files kept beside the knowledge store, under the store's own key. */
  private readonly sealer: Sealer;
  readonly knowledge: Knowledge;
  readonly auth: Auth;
  readonly documents: Documents;
  readonly survey: Survey;
  readonly engine?: WorkflowEngine;
  readonly keySource: KeySource;
  readonly consentText = CONSENT;
  /** The time, as the site stamps it. */
  readonly now: () => Date;
  private readonly mailer: Mailer;
  /** The browser sessions under way, by case. */
  private readonly working = new Map<string, Set<string>>();
  /** What a case's sessions were handed in the clear, with the sealed text each stands behind. */
  private readonly handedOut = new Map<string, Map<string, string>>();
  private video?: { id: string; bytes: Buffer; at: number };

  constructor(private readonly options: ServiceOptions) {
    const dir = options.dataDir;
    mkdirSync(dir, { recursive: true, mode: 0o700 });
    this.now = options.now ?? (() => new Date());
    this.store = new WebStore(join(dir, "web.sqlite"));
    const key = loadKey({ env: options.vaultKey, file: join(dir, "vault.key") });
    this.keySource = key.source;
    this.sealer = createSealer(key.key);
    // One clock for the records and for everything else the site stamps, so that a newer record is always the one written later.
    this.knowledge = eddKnowledge({ store: join(dir, "knowledge.sqlite"), sealer: this.sealer, now: this.now });
    this.mailer = options.mailer ?? fileMailer(join(dir, "outbox.jsonl"));
    this.auth = new Auth(this.store, this.mailer, this.now);
    this.documents = new Documents(this.store, this.knowledge, this.sealer, options.reader, join(dir, "files"), this.now);
    this.survey = new Survey(this.knowledge, (caseId) => this.documents.confirmed(caseId), {
      get: (caseId, id) => {
        const sealed = this.store.form(caseId, id);
        return sealed ? (JSON.parse(this.sealer.openBytes(sealed, `form:${caseId}:${id}`).toString("utf8")) as Answer) : undefined;
      },
      set: (caseId, id, answer) => this.store.setForm(caseId, id, this.sealer.sealBytes(Buffer.from(JSON.stringify(answer)), `form:${caseId}:${id}`)),
    });
    if (options.model) this.engine = this.makeEngine(options.model);
  }

  private makeEngine(model: AgentModel): WorkflowEngine {
    const dir = this.options.dataDir;
    const log = this.options.log;
    const host = this.options.host;
    const engine = createOrchestrator({
      store: join(dir, "workflows.sqlite"),
      clock: this.options.clock ?? { now: this.now },
      knowledge: this.knowledge,
      worker: {
        ...host?.worker,
        model,
        view: this.options.view ?? "dom",
        stateRoot: join(dir, "sessions"),
        recordVideo: this.options.recordVideo ?? true,
        videoSpeed: this.options.videoSpeed,
        // The person watches these. A caption would show a typed password in the clear, where the page hides it.
        videoCaptions: false,
        models: this.options.models,
        browser: (subject) => ({ ...host?.browser, headless: this.options.headless ?? true, filesDir: this.layOutFiles(subject) }),
        prepare: (task, who) => this.reveal(who.subject, task),
        conceal: (value, who) => this.conceal(who.subject, value),
        onSessionStart: async (start) => {
          await host?.onSessionStart?.(start);
          const labels = this.working.get(start.subject) ?? new Set<string>();
          labels.add(start.label);
          this.working.set(start.subject, labels);
        },
        onSession: async (record) => {
          try {
            await host?.onSession?.(record);
          } finally {
            this.sessionEnded(record);
          }
        },
      },
      triage: { ...host?.triage, model: this.options.triageModel ?? model, models: this.options.models },
      agent: { ...host?.agent, model: this.options.agentModel ?? this.options.triageModel ?? model, models: this.options.models },
      notify: (notice) => {
        this.store.addMessage(notice.subject, notice.kind, notice.text, notice.at);
        host?.onNotice?.(notice);
        void this.tell(notice.subject, "There is news on your case", "There is news on your case.");
      },
      onEvent: (event) => {
        host?.onEvent?.(event);
        const line = describeEvent(event);
        if (line) log?.(line);
        if (event.type === "human.requested" && (event.request.data as { audience?: string } | undefined)?.audience === "person") {
          const subject = engine.run(event.request.runId)?.subject;
          const code = event.request.kind === "sign_in_code" || event.request.kind === "sign_in_link";
          if (subject) void this.tell(subject, code ? "We need a code from you in the next few minutes" : "We have a question about your case", code ? "EDD sent you a sign-in code. We need it to keep working on your claim. It runs out in a few minutes." : "We have a question for you. Your case waits until you answer.");
        }
      },
    });
    return engine;
  }

  /** Start the engine's clock work and take up what a restart cut off. */
  async run(): Promise<void> {
    if (!this.engine) return;
    await this.engine.recover();
    this.engine.runLoop();
  }

  async close(): Promise<void> {
    if (this.engine) {
      this.engine.stopLoop();
      await this.engine.close();
    }
    this.knowledge.close();
    this.store.close();
  }

  /* Mail to the person. It says there is news and nothing about the case itself. */

  private async tell(caseId: string, subject: string, line: string): Promise<void> {
    const of = this.store.case(caseId);
    const user = of ? this.store.user(of.userId) : undefined;
    if (!user) return;
    const where = this.options.publicUrl ? `\n\n${this.options.publicUrl.replace(/\/$/, "")}/cases/${caseId}` : "";
    try {
      await this.mailer({ to: user.email, subject, text: `${line} Sign in to see it.${where}` });
    } catch {
      // News that could not be mailed is still in the case.
    }
  }

  /* What is sealed, on its way to a browser session and back */

  /** A copy of what a browser session is about to be handed, with everything sealed in it opened: the session types it. What was handed out is remembered, to seal it again in the report. */
  reveal<T>(subject: string, value: T): T {
    const known = this.handedOut.get(subject) ?? new Map<string, string>();
    this.handedOut.set(subject, known);
    const walk = (item: unknown): unknown => {
      if (isSealed(item)) {
        const plain = this.knowledge.open(subject, item, "secret");
        if (typeof plain === "string" && plain !== item && plain.length >= 4) known.set(plain, item);
        return plain;
      }
      if (Array.isArray(item)) return item.map(walk);
      if (item !== null && typeof item === "object") return Object.fromEntries(Object.entries(item).map(([name, each]) => [name, walk(each)]));
      return item;
    };
    return walk(value) as T;
  }

  /** Put the sealed text back wherever something a session was handed in the clear shows up in what it reported. */
  conceal<T>(subject: string, value: T): T {
    const known = [...(this.handedOut.get(subject) ?? [])].sort((a, b) => b[0].length - a[0].length);
    if (!known.length) return value;
    const walk = (item: unknown): unknown => {
      if (typeof item === "string") return known.reduce((text, [secret, ref]) => text.split(secret).join(ref), item);
      if (Array.isArray(item)) return item.map(walk);
      if (item !== null && typeof item === "object") return Object.fromEntries(Object.entries(item).map(([name, each]) => [name, walk(each)]));
      return item;
    };
    return walk(value) as T;
  }

  /* What its owner sees of a sealed value */

  /**
   * A value as the person whose case it is may see it on a screen. What is
   * private is shown whole. A secret number is shown by its last digits, and
   * a password or a security answer not at all. `key` is the fact's name:
   * without it there is no telling which kind a secret is, and it is covered whole.
   */
  shownToOwner(subject: string, value: unknown, key = ""): unknown {
    if (!isSealed(value)) return value;
    const plain = this.knowledge.open(subject, value, "secret");
    if (plain === value) return "On file";
    return levelOfSealed(value) === "secret" ? masked(String(plain), key && showsTail(key) ? 4 : 0) : plain;
  }

  /** Words written for the person, with any sealed value in them made readable the same way. A model that words a message cannot read what is sealed, and may pass the sealed text on as it found it. */
  inWordsForOwner(subject: string, text: string): string {
    // Which fact a sealed text is, found by where it is kept. One that is no fact of this case is covered whole.
    let keys: Map<string, string> | undefined;
    const keyOf = (sealed: string): string => {
      keys ??= new Map(Object.entries(this.knowledge.profile(subject).facts).flatMap(([key, fact]): Array<[string, string]> => (typeof fact.value === "string" && isSealed(fact.value) ? [[fact.value, key]] : [])));
      return keys.get(sealed) ?? "";
    };
    return replaceSealed(text, (sealed) => String(this.shownToOwner(subject, sealed, keyOf(sealed))));
  }

  /** The password we made for a person's myEDD account, for them to see. Nothing when they gave their own. */
  madePassword(subject: string): string | undefined {
    if (!this.knowledge.record(subject, "service:new-password")) return undefined;
    const value = this.knowledge.profile(subject, { clearance: "secret" }).facts["login.password"]?.value;
    return typeof value === "string" && !isSealed(value) ? value : undefined;
  }

  /* Files a session may upload: opened into a folder for as long as the session runs */

  private filesDir(subject: string): string {
    return join(this.options.dataDir, "open", subject);
  }

  private layOutFiles(subject: string): string {
    const dir = this.filesDir(subject);
    mkdirSync(dir, { recursive: true, mode: 0o700 });
    for (const { upload, file } of filesFor(this.store.uploads(subject))) writeFileSync(join(dir, file.name), this.documents.bytes(upload), { mode: 0o600 });
    return dir;
  }

  /** A browser session has ended: its opened files are taken away, and its video is sealed and listed for the person. */
  sessionEnded(record: SessionRecord): void {
    const labels = this.working.get(record.subject);
    labels?.delete(record.label);
    if (!labels?.size) {
      this.working.delete(record.subject);
      rmSync(this.filesDir(record.subject), { recursive: true, force: true });
    }
    if (!this.store.case(record.subject)) return;
    const id = newId("vid");
    let path: string | undefined;
    if (record.video) {
      try {
        // The video shows what was typed. It is sealed, and the copy in the session's folder is taken away.
        path = join(this.options.dataDir, "videos", record.subject, `${id}.sealed`);
        mkdirSync(join(this.options.dataDir, "videos", record.subject), { recursive: true, mode: 0o700 });
        writeFileSync(path, this.sealer.sealBytes(readFileSync(record.video), `video:${record.subject}:${id}`), { mode: 0o600 });
        rmSync(record.video, { force: true });
      } catch (error) {
        path = undefined;
        this.options.log?.(`The video of ${record.label} could not be kept: ${error instanceof Error ? error.message : String(error)}`);
      }
    }
    this.store.addVideo({
      id,
      caseId: record.subject,
      runId: record.runId,
      label: record.label,
      kind: record.kind,
      attempt: record.attempt,
      startedAt: record.startedAt,
      endedAt: record.endedAt,
      outcome: String(record.result.taskOutcome?.status ?? record.result.outcome),
      path,
      seconds: record.result.video?.seconds,
      bytes: record.result.video?.bytes,
      steps: record.result.browserSteps,
    });
  }

  /** A session video, opened. The last one asked for is held for a minute, since a player asks for it in pieces. */
  videoBytes(video: Video): Buffer | undefined {
    if (!video.path) return undefined;
    const now = Date.now();
    if (this.video?.id === video.id && now - this.video.at < 60_000) return this.video.bytes;
    const bytes = this.sealer.openBytes(readFileSync(video.path), `video:${video.caseId}:${video.id}`);
    this.video = { id: video.id, bytes, at: now };
    return bytes;
  }

  /* Cases */

  /** A case, if it is this person's. */
  caseOf(user: User, id: string): Case | undefined {
    const found = this.store.case(id);
    return found && found.userId === user.id ? found : undefined;
  }

  /** Open a case. That the person asked for it is a record like any other thing they tell us. */
  open(user: User, kind: Case["kind"]): Case {
    const made = this.store.addCase(user.id, kind, this.now());
    this.knowledge.add({
      id: "case:opened",
      subject: made.id,
      kind: "entry",
      from: "person",
      title: kind === "maternity" ? "Asked to start a case: I am having a baby" : "Asked to start a case: time off to bond with a new child",
      text: `Signed in as ${user.email}.`,
      data: { case: { kind }, contact: { email: user.email } },
    });
    return made;
  }

  /** Hand a finished case to the process. */
  async start(of: Case, agreed: boolean): Promise<{ ok: true } | { ok: false; problem: string }> {
    if (of.status !== "draft") return { ok: true };
    if (!this.survey.state(of).done) return { ok: false, problem: "There are still a few questions to answer." };
    if (!agreed) return { ok: false, problem: "Please tick the box so we can file for you." };
    if (!this.engine) return { ok: false, problem: "This copy of the site cannot file claims. Nothing was sent." };
    const times = this.knowledge.records(of.id, { kind: "entry" }).filter((record) => record.id.startsWith("consent:")).length + 1;
    this.knowledge.add({ id: `consent:${times}`, subject: of.id, kind: "entry", from: "person", title: "Asked us to file", text: CONSENT, data: { consent: { fileForMe: true, toldTheTruth: true } } });
    const payload = buildRequest({ case: of, knowledge: this.knowledge, uploads: this.store.uploads(of.id), startUrl: this.options.startUrl });
    await this.engine.ingest({ id: `start:${of.id}`, type: LEAVE_REQUESTED, subject: of.id, payload });
    this.store.setCase(of.id, { status: "active", startedAt: this.now().toISOString() });
    return { ok: true };
  }

  /** The questions the process has for the person. */
  questions(of: Case): Open[] {
    if (!this.engine || of.status === "draft") return [];
    return personPort(this.engine, of.id)
      .questions()
      .map((each) => ({ ...each, question: this.inWordsForOwner(of.id, each.question), urgent: each.kind === "sign_in_code" || each.kind === "sign_in_link" }));
  }

  async answer(of: Case, id: string, text: string): Promise<boolean> {
    if (!this.engine || !text.trim() || !this.questions(of).some((each) => each.id === id)) return false;
    await personPort(this.engine, of.id).answer(id, text.trim().slice(0, 2000));
    return true;
  }

  /** Something the person wrote to us. The engine keeps it as a record and sorts out what it means. */
  async say(of: Case, text: string, shown?: string): Promise<boolean> {
    const said = text.trim().slice(0, 2000);
    if (!this.engine || of.status === "draft" || !said) return false;
    await this.engine.ingest(userMessageEvent(of.id, { id: newId("msg"), text: said, at: this.now().toISOString() }));
    // `shown` is how the page words it back to the person, when a form wrote the message for them.
    this.store.addMessage(of.id, "from_person", shown ?? said, this.now().toISOString());
    return true;
  }

  /** What was said to the person and by them, oldest first, as they may read it. */
  messages(of: Case): Message[] {
    return this.store.messages(of.id).map((message) => ({ ...message, text: this.inWordsForOwner(of.id, message.text) }));
  }

  /**
   * A piece of the person's mail: an email or a text EDD sent them. This is
   * the door a mail service delivers through (a forwarding address, say).
   * The engine keeps it as a record, wakes the case, and reads a sign-in
   * code out of it when a session waits for one. The same mail handed over
   * twice is kept once.
   */
  async mail(of: Case, mail: Parameters<typeof mailEvent>[1]): Promise<boolean> {
    if (!this.engine) return false;
    await this.engine.ingest(mailEvent(of.id, mail));
    return true;
  }

  view(of: Case): CaseView {
    const runs = this.engine?.runs({ subject: of.id }) ?? [];
    const ids = new Set(runs.map((run) => run.id));
    const needsReview = (this.engine?.humanRequests({ status: "open" }) ?? []).some((request) => ids.has(request.runId) && (request.data as { audience?: string } | undefined)?.audience !== "person");
    const view = caseView({
      case: of,
      known: this.survey.known(of),
      messages: this.store.messages(of.id),
      runs,
      questions: this.questions(of),
      working: [...(this.working.get(of.id) ?? [])],
      needsReview,
    });
    if (view.ended && of.status === "active") this.store.setCase(of.id, { status: "closed" });
    return view;
  }
}

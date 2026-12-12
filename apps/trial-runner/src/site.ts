/**
 * A whole leave, through the website.
 *
 * The other kinds of trial hand the person's file straight to the worker or
 * to the workflow engine. This one hands nothing over. It runs the real site
 * (`@claire/web`: the pages, the knowledge store, the engine behind them) and
 * sends a person to it in a browser. She signs in, answers the survey, gives
 * photos of her papers and asks us to file. Whatever the engine then knows,
 * it knows because a page took it. And whatever she is told or asked, she
 * reads off her case page.
 *
 * The gym is still the world: its clock is the site's clock, and its mailbox
 * is her mail. Two things differ from a trial of the process alone:
 *
 * - Nobody answers the engine's questions for her. A question shows on her
 *   case page, and she types the answer there. That takes in EDD's sign-in
 *   codes, when the engine cannot read them out of her mail itself.
 * - What she was told is read back from the case page at the end, not from
 *   the engine's notices.
 */
import { appendFileSync, copyFileSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describeStep, type AgentModel, type FilmClip, type PageView, type SessionOptions, type TimelapseFrame } from "@claire/agent";
import type { SiteRun, SiteScript } from "@claire/edd-eval";
import { personPort } from "@claire/edd-process";
import { answerFrom, enterCookies, GYM_NOTICE_SELECTOR, type AgentMessage, type Episode, type GymClient, type MailMessage, type UserScript } from "@claire/gym-protocol";
import { describeEvent, type SentNotice, type SessionRecord, type SessionStart } from "@claire/orchestrator";
import { modelReader, serveSite, Service, type Mail } from "@claire/web";
import { NonRetryableError, type RunInfo } from "@claire/workflow";
import { SitePerson, type PageQuestion } from "./site-person.ts";

/**
 * How EDD's mail to the person reaches the site.
 * - `person`: it does not. The site has no mail service of its own, so the
 *   engine asks her for each sign-in code on her case page and she types it,
 *   and the engine finds EDD's news by looking at EDD's site on its own days.
 * - `forwarded`: her mail is handed to the site as it arrives, as a
 *   forwarding address would. The engine reads codes and news out of it.
 */
export type SiteMail = "person" | "forwarded";

export interface SiteProcessOptions {
  gym: GymClient;
  episode: Episode;
  /** Where a browser session starts on EDD's site. */
  startUrl: string;
  /** Her facts. She answers the survey from them. Nothing else is given them. */
  profile: Record<string, unknown>;
  /** Her part on the site: the case she starts, her papers, what she does by herself and when. */
  script: SiteScript;
  /** What she answers when the case page asks something that is not a code. */
  user: UserScript;
  /** Simulated time to play until. */
  until: string;
  outDir: string;
  model: AgentModel;
  view: PageView;
  triageModel?: AgentModel;
  agentModel?: AgentModel;
  /** The model that reads the photos of her papers. Without it she types every answer. */
  extractModel?: AgentModel;
  mail?: SiteMail;
  timeZone?: string;
  maxTurns?: number;
  sessionTimeoutMs?: number;
  keepViews?: number;
  recordShots?: boolean;
  /**
   * Have the site record each session, as it does for a real person. Default
   * true. `"screen"` records the screen of each session's browser, and of the
   * person's browser, the whole time, in place of a picture for each action.
   */
  recordVideo?: boolean | "screen";
  /** With `recordVideo: "screen"`: how many times faster than life the videos play. Default 1. */
  videoSpeed?: number;
  /** With `recordVideo: "screen"`: how long she rests on each page, in milliseconds. Default 900. */
  dwellMs?: number;
  headless?: boolean;
  showGymNotice?: boolean;
  maxCostUsd?: number;
  models?: SessionOptions["models"];
  onSessionStart?: (start: SessionStart) => unknown;
  onSessionEnd?: (record: SessionRecord) => unknown;
  onProgress?: (line: string) => void;
}

export interface SiteProcessResult {
  /** What she was told, as her case page showed it at the end, oldest first. */
  messages: AgentMessage[];
  /** What the engine sent, as it sent it. */
  notices: SentNotice[];
  sessions: SessionRecord[];
  /** What happened on the website, as she saw it. */
  site: SiteRun;
  /** Pictures of what she saw, in order. */
  frames: TimelapseFrame[];
  /**
   * With `recordVideo: "screen"`: what there is to make one film of the whole
   * run from. The parts of the video of her screen in which she was doing
   * something, and the video of each browser session. `at` and `startedAt`
   * are this machine's clock, so the two can be put in the order they happened.
   */
  screen?: { person: Array<{ startedAt: number; clip: FilmClip }>; sessions: Array<{ at: number; path: string; title: string }> };
  /** Each thing the case page asked her, and what she typed. A code is not kept. */
  questions: Array<{ at: string; kind: string; question: string; answer: string; taken: boolean }>;
  /** Her case's workflow runs as they stood at the end. */
  runs: RunInfo[];
  /** Mail the site sent her: sign-in codes and "there is news" notes. */
  mailToHer: number;
  processEnded: boolean;
  endedAt: string;
  moves: number;
  costUsd: number;
  costCapHit: boolean;
}

const pause = (ms: number): Promise<void> => new Promise((done) => setTimeout(done, ms));

export async function runSiteProcess(options: SiteProcessOptions): Promise<SiteProcessResult> {
  const { gym, episode } = options;
  const id = episode.id;
  const say = options.onProgress ?? (() => undefined);
  const forwarded = options.mail === "forwarded";
  mkdirSync(options.outDir, { recursive: true });
  const log = join(options.outDir, "site.jsonl");
  const record = (entry: string, data: unknown): void => appendFileSync(log, `${JSON.stringify({ entry, ...(data as object) })}\n`);

  // The gym's clock is the world's. The engine asks it each time. The pages need the time at once, so they
  // get the last answer moved on by the real time since: the gym's clock runs at the real pace between its jumps.
  const clock = { sim: new Date(episode.now).getTime(), real: Date.now() };
  const set = (iso: string): number => {
    clock.sim = new Date(iso).getTime();
    clock.real = Date.now();
    return clock.sim;
  };
  const gymNow = async (): Promise<number> => set((await gym.getEpisode(id)).now);
  const now = (): Date => new Date(clock.sim + (Date.now() - clock.real));

  const notices: SentNotice[] = [];
  const sessions: SessionRecord[] = [];
  /** For a film of the whole run: when each session began, by this machine's clock, and the trial's copy of its video. */
  const sessionBegan = new Map<string, number>();
  const sessionFilms: Array<{ at: number; path: string; title: string }> = [];
  const outbox: Mail[] = [];
  const spend = { usd: 0, capHit: false };
  const spent = (usd: number): void => {
    spend.usd += usd;
    if (options.maxCostUsd !== undefined && spend.usd >= options.maxCostUsd) spend.capHit = true;
  };
  const videos = join(options.outDir, "videos");

  let caseId: string | undefined;
  const seenMail = new Set<string>();
  /** Hand the site what has reached her mailbox, as a forwarding address would. True when there was something new. */
  const forward = async (): Promise<boolean> => {
    const of = caseId ? service.store.case(caseId) : undefined;
    if (!of) return false;
    let any = false;
    for (const mail of await gym.mail(id)) {
      if (seenMail.has(mail.id)) continue;
      seenMail.add(mail.id);
      record("mail", { at: mail.sentAt, from: mail.from, subject: mail.subject });
      say(`mail: ${mail.subject}`);
      await service.mail(of, mail);
      any = true;
    }
    return any;
  };

  const service: Service = new Service({
    dataDir: join(options.outDir, "data"),
    startUrl: options.startUrl,
    model: options.model,
    view: options.view,
    triageModel: options.triageModel,
    agentModel: options.agentModel,
    reader: options.extractModel
      ? modelReader({
          model: options.extractModel,
          models: options.models,
          onCall: (call) => {
            spent(call.costUsd);
            record("read", call);
          },
        })
      : undefined,
    recordVideo: options.recordVideo ?? true,
    videoSpeed: options.videoSpeed,
    headless: options.headless ?? true,
    models: options.models,
    // Her mail from the site is caught here: this is where she reads her sign-in codes.
    mailer: (mail) => void outbox.push(mail),
    now,
    clock: { now: async () => new Date(await gymNow()) },
    host: {
      browser: { cookies: await enterCookies(episode), hide: options.showGymNotice ? [] : [GYM_NOTICE_SELECTOR] },
      worker: {
        timeZone: options.timeZone,
        maxTurns: options.maxTurns,
        timeoutMs: options.sessionTimeoutMs,
        keepViews: options.keepViews,
        recordShots: options.recordShots,
        // With no mail service there is no mail to wait for: she is asked almost at once.
        codeWaitMs: forwarded ? undefined : 2_000,
        syncMail: forwarded ? async () => void (await forward()) : undefined,
        onEvent: (event, where) => {
          if (event.type === "browser.step") say(`    ${where.label} #${event.n} ${describeStep(event).slice(0, 200)}`);
        },
      },
      // The cap is checked before each session: the engine starts sessions by itself while it settles.
      onSessionStart: async (start) => {
        if (spend.capHit) throw new NonRetryableError(`The spending cap of $${options.maxCostUsd} for this run is reached. No further session is started.`);
        sessionBegan.set(start.dir, Date.now());
        await options.onSessionStart?.(start);
      },
      onSession: async (session) => {
        sessions.push(session);
        spent(session.result.usage.costUsd);
        record("session", session);
        say(`  ${session.label}: ${session.result.taskOutcome?.status ?? `no report (${session.result.outcome})`}, ${session.result.turns} turns, $${session.result.usage.costUsd.toFixed(3)}`);
        // The site seals the video for her and takes the plain one away. The trial keeps a copy to look at.
        if (session.video) {
          try {
            mkdirSync(videos, { recursive: true });
            const copy = join(videos, `${String(sessions.length).padStart(2, "0")}-${session.label}${session.attempt > 1 ? `-try-${session.attempt}` : ""}.mp4`);
            copyFileSync(session.video, copy);
            // When the session began, by this machine's clock: its work took `durationMs`, and the video was made after.
            sessionFilms.push({ at: sessionBegan.get(session.dir) ?? Date.now() - session.result.durationMs, path: copy, title: `The agent on EDD's site, session ${sessions.length}: ${session.label}${session.attempt > 1 ? ` (try ${session.attempt})` : ""}  ·  ${session.startedAt.slice(0, 16).replace("T", " ")}` });
          } catch {
            // The copy is a convenience.
          }
        }
        await options.onSessionEnd?.(session);
      },
      triage: {
        onCall: (call) => {
          spent(call.costUsd);
          record("triage", call);
        },
      },
      agent: {
        before: () => {
          if (spend.capHit) throw new NonRetryableError(`The spending cap of $${options.maxCostUsd} for this run is reached. The loop model is not asked again.`);
        },
        onCall: (call) => {
          spent(call.costUsd);
          record("agent_turn", { step: call.request.step.name, turn: call.request.step.turn, choice: call.choice, costUsd: call.costUsd, model: call.model, ms: call.ms });
          say(`  ${call.request.step.name} turn ${call.request.step.turn}: ${call.choice.tool || "(no tool)"} ${JSON.stringify(call.choice.args ?? {}).slice(0, 160)}`);
        },
      },
      onNotice: (notice) => {
        notices.push(notice);
        record("notice", notice);
        say(`  to her (${notice.kind}): ${notice.text.slice(0, 140)}`);
      },
      onEvent: (event) => {
        const line = describeEvent(event);
        if (line && event.type !== "log") say(line);
      },
    },
  });
  const engine = service.engine!;
  const site = await serveSite(service);
  const person = new SitePerson({
    site: site.url,
    script: options.script,
    profile: options.profile,
    dir: join(options.outDir, "person"),
    // The newest code the site mailed to her address.
    signInCode: () => /\b\d{6}\b/.exec(outbox.findLast((mail) => mail.to === options.script.email && /sign-in code/i.test(mail.subject))?.subject ?? "")?.[0],
    now: () => now().toISOString(),
    headless: options.headless,
    shots: options.recordShots,
    screenDir: options.recordVideo === "screen" ? join(options.outDir, "person", "screen") : undefined,
    dwellMs: options.dwellMs,
    onProgress: say,
  });
  const run = person.run;
  const result: SiteProcessResult = { messages: [], notices, sessions, site: run, frames: person.frames, questions: [], runs: [], mailToHer: 0, processEnded: false, endedAt: episode.now, moves: 0, costUsd: 0, costCapHit: false };

  try {
    await person.open();
    say(`the site is at ${site.url}; she signs in as ${options.script.email}`);
    if (await person.signIn()) await person.survey();
    caseId = person.caseId;
    if (!run.started || !caseId) {
      say(`  no case was started: ${run.survey.problem ?? "the site did not take it"}`);
      return result;
    }
    const subject = caseId;
    const port = personPort(engine, subject);
    const endsAt = new Date(options.until).getTime();
    const acts = [...options.script.acts].sort((a, b) => new Date(a.at).getTime() - new Date(b.at).getTime());
    const tried = new Set<string>();
    const typed = new Set<string>();

    /** Do everything that is due now. Returns when nothing more can happen until time moves, or when the case page has a question she has not seen. */
    const settle = async (): Promise<void> => {
      await engine.tick();
      let idle = false;
      const idling = engine.idle().then(() => void (idle = true));
      while (!idle && !port.questions().some((question) => !tried.has(question.id))) await Promise.race([idling, pause(500)]);
    };

    /** The newest sign-in code or link in her mail from EDD that she has not typed yet. It can take a moment to arrive. */
    const fromHerMail = async (kind: "code" | "link"): Promise<string | undefined> => {
      const find = (mail: MailMessage): string | undefined => (kind === "link" ? mail.link?.href : /code|verif/i.test(`${mail.subject} ${mail.body}`) ? /(?<!\d)\d{6}(?!\d)/.exec(mail.body)?.[0] : undefined);
      for (let i = 0; i < 20; i++) {
        const newest = (await gym.mail(id)).sort((a, b) => b.sentAt.localeCompare(a.sentAt)).find((mail) => find(mail) !== undefined);
        const value = newest ? find(newest) : undefined;
        if (value && !typed.has(value)) return typed.add(value), value;
        await pause(1_000);
      }
      return undefined;
    };

    /** Read the questions on her case page and answer them there. True when there was one. */
    const answerOpen = async (at: number): Promise<boolean> => {
      if (!port.questions().some((question) => !tried.has(question.id))) return false;
      const shown: PageQuestion[] = await person.questions();
      for (const question of shown) {
        if (tried.has(question.id)) continue;
        tried.add(question.id);
        const code = question.kind === "sign_in_code" || question.kind === "sign_in_link";
        if (code) run.codes.asked += 1;
        const answer = question.kind === "sign_in_code" ? await fromHerMail("code") : question.kind === "sign_in_link" ? await fromHerMail("link") : answerFrom(options.user, question.question, new Date(at)).answer;
        const taken = answer ? await person.reply(question, answer) : false;
        if (code && taken) run.codes.taken += 1;
        const entry = { at: new Date(at).toISOString(), kind: question.kind, question: question.question, answer: code ? (answer ? "(the code from her mail)" : "(no code in her mail)") : (answer ?? ""), taken };
        result.questions.push(entry);
        record("question", entry);
        say(`the case page asked: ${question.question.slice(0, 100)} -> ${entry.answer.slice(0, 100)}${taken ? "" : " (not taken)"}`);
      }
      // A question the engine has for her that her page does not show is one she can never answer.
      for (const question of port.questions()) {
        if (tried.has(question.id)) continue;
        tried.add(question.id);
        run.errors.push(`The case page did not show a question the process has for her (${question.kind}).`);
      }
      return true;
    };

    for (;;) {
      // Work at the present time until two rounds in a row bring nothing: what is done can itself cause mail or a question.
      let at = await gymNow();
      for (let quiet = 0; quiet < 2; ) {
        let any = false;
        while (acts[0] && new Date(acts[0].at).getTime() <= at) {
          const act = acts.shift()!;
          record("act", { at: new Date(at).toISOString(), id: act.id, do: act.do });
          await person.act(act);
          any = true;
        }
        if (forwarded && (await forward())) any = true;
        await settle();
        if (await answerOpen(at)) any = true;
        quiet = any ? 0 : quiet + 1;
        at = await gymNow();
      }
      await person.look();
      run.sessions = sessions.length;
      result.endedAt = new Date(at).toISOString();
      if (port.done()) {
        result.processEnded = true;
        break;
      }
      if (spend.capHit || at >= endsAt) break;
      if (result.moves >= 2000) throw new Error(`the process did not rest after ${result.moves} moves of the clock`);

      const wake = engine.nextWakeAt()?.getTime();
      const nextAct = acts[0] ? new Date(acts[0].at).getTime() : undefined;
      const target = Math.min(endsAt, Math.max(at + 60_000, Math.min(wake ?? Infinity, nextAct ?? Infinity)));
      // Mail wakes the world only when it reaches the site. With no mail service, the engine's own days are what comes next.
      const step = await gym.advanceUntil(id, { to: new Date(target).toISOString(), stopOn: forwarded ? ["mail.sent"] : [] });
      set(step.episode.now);
      result.moves += 1;
      record("clock", { from: new Date(at).toISOString(), to: step.episode.now, stoppedForMail: step.stopped });
      say(`clock ${new Date(at).toISOString()} -> ${step.episode.now}${step.stopped ? " (mail)" : ""}`);
    }

    await engine.idle();
    await person.look("Her case page at the end");
    await person.watch();
    result.messages = await person.messages();
    result.runs = engine.runs({ subject });
    for (const each of result.runs) writeFileSync(join(options.outDir, `history-${each.id.replace(/[^a-zA-Z0-9._-]+/g, "_")}.json`), JSON.stringify(engine.history(each.id), null, 1));
    return result;
  } finally {
    run.sessions = sessions.length;
    result.mailToHer = outbox.length;
    result.costUsd = spend.usd;
    result.costCapHit = spend.capHit;
    writeFileSync(join(options.outDir, "site-run.json"), JSON.stringify({ run, questions: result.questions, mailToHer: outbox.map((mail) => ({ to: mail.to, subject: mail.subject.replace(/\d{6}/, "······") })) }, null, 1));
    await person.close();
    if (options.recordVideo === "screen") result.screen = { person: person.clips(), sessions: sessionFilms };
    await site.close();
    await service.close().catch(() => undefined);
  }
}

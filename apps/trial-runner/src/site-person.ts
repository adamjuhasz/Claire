/**
 * The person, on the website.
 *
 * A trial that goes through the site needs someone to use it: sign in, answer
 * the survey, hand over photos of her papers, ask us to file, and afterwards
 * read her case page and do what it asks. This is that someone, in a real
 * browser. She is a script, not a model: she knows her own facts (the
 * scenario's profile), she answers each question the site asks from them, and
 * she does the same thing every run. What varies between runs is then the
 * site and what stands behind it, which is what a trial is for.
 *
 * She notes what she sees as she goes. That is what the site is graded on.
 */
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { SiteAct, SiteLook, SitePaper, SiteRun, SiteScript } from "@claire/edd-eval";
import type { AgentMessage } from "@claire/gym-protocol";
import { chromium, type Browser, type BrowserContext, type Page } from "playwright";
import type { FilmClip, TimelapseFrame } from "@claire/agent";

/** An answer to one survey question, in the shape its form takes. */
export type SiteAnswer = string | string[] | Record<string, string>;

type Facts = Record<string, Record<string, unknown> | undefined>;

/** `10/26/2026` as `2026-10-26`. Anything else as it is. */
const iso = (value: unknown): string => {
  const text = String(value ?? "");
  const us = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(text);
  return us ? `${us[3]}-${us[1]}-${us[2]}` : text;
};

const yes = (value: unknown): "yes" | "no" => (value ? "yes" : "no");

/**
 * What she answers to each question of the survey, by the site's own name
 * for the question, from the facts the scenario gives her. A question that
 * is not here is one she has no answer to, and the run says so.
 */
export function surveyAnswers(profile: Record<string, unknown>): Record<string, SiteAnswer> {
  const facts = profile as Facts;
  const me = facts.me ?? {};
  const leave = facts.leave ?? {};
  const work = facts.work ?? {};
  const doctor = facts.doctor ?? {};
  const payment = facts.payment ?? {};
  const login = facts.login ?? {};
  const employers = (work.employers as Array<Record<string, string>> | undefined) ?? [];
  const otherNames = (me.otherLastNamesUsed as string[] | undefined) ?? [];
  const method = String(payment.method ?? "");
  const pay = String(work.payFromEmployerDuringLeave ?? "None");
  const answers: Record<string, SiteAnswer | undefined> = {
    name: String(me.legalName ?? ""),
    birthday: iso(me.dateOfBirth),
    license: { number: String(me.californiaDriverLicense ?? "") },
    mail_address: String(me.mailingAddress ?? ""),
    live_there: yes(me.homeAddressSameAsMailing !== false),
    home_address: me.homeAddress === undefined ? undefined : String(me.homeAddress),
    ssn: String(me.socialSecurityNumber ?? "").replace(/\D/g, ""),
    phone: String(me.cellPhone ?? ""),
    other_names: yes(otherNames.length > 0),
    other_names_list: otherNames.join(", ") || undefined,
    gender: String(me.genderIdentity ?? "Female"),
    employer: employers[0] ? { name: employers[0].name ?? "", address: employers[0].address ?? "" } : undefined,
    employer_phone: employers[0]?.phone,
    job: String(work.occupation ?? ""),
    duties: String(work.duties ?? ""),
    work_kind: [work.selfEmployed ? "self" : "", work.stateGovernmentEmployee ? "state" : "", employers.length > 1 ? "many" : ""].filter(Boolean),
    other_jobs: employers.length > 1 ? employers.slice(1).map((each) => `${each.name}, ${each.address}, ${each.phone}`).join("; ") : undefined,
    last_day: iso(leave.lastDayWorked),
    pay_while_out: /^none\b/i.test(pay) ? "none" : "some",
    pay_detail: /^none\b/i.test(pay) ? undefined : pay,
    share: yes(work.okToShareClaimInfoWithEmployer !== false),
    due: iso(leave.babyDueDate),
    off_work: iso(leave.firstDayUnableToWork),
    worked_since: yes(leave.workedAnyDaysSinceLeaveBegan),
    special: [leave.causedByJob ? "job" : "", leave.workersCompClaim ? "comp" : "", leave.inAlcoholOrDrugRecoveryHome ? "recovery" : "", leave.inCustody ? "custody" : ""].filter(Boolean),
    after_birth: facts.plansAfterTheBirth ? "yes" : "unsure",
    doctor: { name: String(doctor.name ?? ""), phone: String(doctor.phone ?? ""), practice: String(doctor.practice ?? "") },
    pay_how: /^direct deposit/i.test(method) ? "direct_deposit" : /^debit card/i.test(method) ? "debit_card" : "check",
    bank: payment.accountNumber ? { routing: String(payment.routingNumber ?? ""), account: String(payment.accountNumber), type: String(payment.accountType ?? "Checking") } : undefined,
    // She has an account at EDD when she has a password for it.
    account: login.password ? "registered" : "none",
    login: { email: String(login.email ?? ""), password: String(login.password ?? "") },
    login_email: String(login.email ?? ""),
    security: login.securityAnswer ? { question: String(login.securityQuestion ?? ""), answer: String(login.securityAnswer) } : undefined,
  };
  return Object.fromEntries(Object.entries(answers).filter((entry): entry is [string, SiteAnswer] => entry[1] !== undefined));
}

/** What she knows the papers should say, by the name the site reads each thing under. She checks a reading against this. */
export function paperFacts(profile: Record<string, unknown>): Record<string, string> {
  const facts = profile as Facts;
  const employers = (facts.work?.employers as Array<Record<string, string>> | undefined) ?? [];
  const known: Record<string, unknown> = {
    "me.legalName": facts.me?.legalName,
    "me.dateOfBirth": iso(facts.me?.dateOfBirth),
    "me.californiaDriverLicense": facts.me?.californiaDriverLicense,
    "me.mailingAddress": facts.me?.mailingAddress,
    "work.employer.name": employers[0]?.name,
    "work.employer.address": employers[0]?.address,
    "doctor.name": facts.doctor?.name,
    "doctor.phone": facts.doctor?.phone,
    "doctor.practice": facts.doctor?.practice,
    "leave.babyDueDate": iso(facts.leave?.babyDueDate),
    "leave.firstDayUnableToWork": iso(facts.leave?.firstDayUnableToWork),
    "payment.routingNumber": facts.payment?.routingNumber,
    "payment.accountNumber": facts.payment?.accountNumber,
    "payment.accountType": facts.payment?.accountType,
  };
  return Object.fromEntries(Object.entries(known).filter(([, value]) => value !== undefined && value !== "").map(([key, value]) => [key, String(value)]));
}

/** What she gave that no later page may show in full, by name. */
export function secretsOf(profile: Record<string, unknown>): Array<{ name: string; value: string }> {
  const facts = profile as Facts;
  const ssn = String(facts.me?.socialSecurityNumber ?? "").replace(/\D/g, "");
  const found: Array<[string, unknown]> = [
    ["Social Security number", ssn],
    ["Social Security number", ssn.length === 9 ? `${ssn.slice(0, 3)}-${ssn.slice(3, 5)}-${ssn.slice(5)}` : ""],
    ["driver's license number", facts.me?.californiaDriverLicense],
    ["bank account number", facts.payment?.accountNumber],
    ["bank routing number", facts.payment?.routingNumber],
    ["myEDD password", facts.login?.password],
    ["security answer", facts.login?.securityAnswer],
  ];
  return found.filter(([, value]) => typeof value === "string" && value.length >= 4).map(([name, value]) => ({ name, value: value as string }));
}

/** Letters and digits only, so two ways of writing an address agree. */
const squash = (text: string): string => text.toLowerCase().replace(/[^a-z0-9]/g, "");

/** Does what was read say what she knows? A reading may carry a little more ("Dr. Amara Okafor, MD"). */
const agrees = (read: string, known: string): boolean => {
  const [a, b] = [squash(read), squash(known)];
  return a === b || (b.length >= 6 && a.includes(b));
};

export interface PersonOptions {
  /** Where the site answers. */
  site: string;
  script: SiteScript;
  /** Her facts: what she answers the survey from. */
  profile: Record<string, unknown>;
  /** Folder for her photos of the papers and the pictures of what she saw. */
  dir: string;
  /** The newest sign-in code the site mailed to her address. */
  signInCode: () => string | undefined;
  /** Simulated time, for the notes. */
  now: () => string;
  headless?: boolean;
  /** Keep a picture of each page she sees. Default true. */
  shots?: boolean;
  /**
   * Record her browser's screen as video the whole time, into this folder.
   * `clips()` then gives the parts in which she was doing something.
   */
  screenDir?: string;
  /**
   * With `screenDir`: how long she rests on each page she is shown, in
   * milliseconds, so that someone watching can read it. A script is done with
   * a page in a twentieth of a second. Default 900.
   */
  dwellMs?: number;
  onProgress?: (line: string) => void;
}

/** A question on the case page. */
export interface PageQuestion {
  id: string;
  kind: string;
  question: string;
}

export class SitePerson {
  readonly run: SiteRun = {
    signedIn: false,
    signIns: 0,
    survey: { asked: [], finished: false },
    papers: [],
    started: false,
    acts: [],
    codes: { asked: 0, taken: 0 },
    looks: [],
    sessions: 0,
    videos: { listed: 0, withVideo: 0, played: 0 },
    errors: [],
    leaks: [],
  };
  /** The pictures of what she saw, in order, for a video of her side. */
  readonly frames: TimelapseFrame[] = [];
  /** With `screenDir`: each page she was shown, by this machine's clock, with the words that go under it. */
  readonly marks: Array<{ at: number; caption: string }> = [];
  /** With `screenDir`, once her browser is closed: the video of her screen. */
  recording?: { path: string; openedAt: number; closedAt: number };
  private openedAt = 0;
  private browser?: Browser;
  private context?: BrowserContext;
  private page!: Page;
  private caseUrl?: string;
  private readonly answers: Record<string, SiteAnswer>;
  private readonly known: Record<string, string>;
  private readonly secrets: Array<{ name: string; value: string }>;
  private readonly photos = new Map<string, string>();
  private readonly say: (line: string) => void;

  constructor(private readonly options: PersonOptions) {
    this.answers = surveyAnswers(options.profile);
    this.known = paperFacts(options.profile);
    this.secrets = secretsOf(options.profile);
    this.say = options.onProgress ?? (() => undefined);
    mkdirSync(join(options.dir, "shots"), { recursive: true });
  }

  /** Open her browser, and take the photos of her papers that she will hand over. */
  async open(): Promise<void> {
    this.browser = await chromium.launch({ headless: this.options.headless ?? true });
    for (const paper of this.options.script.papers) this.photos.set(paper.doc, await this.photograph(paper));
    // She has her system set to show less motion. The site then turns all of its motion off. A browser driven by a
    // script would otherwise wait out each entrance animation before a click (a second on each of forty pages),
    // and a picture of a page could catch it half drawn.
    const viewport = { width: 1280, height: 860 };
    this.context = await this.browser.newContext({ viewport, reducedMotion: "reduce", ...(this.options.screenDir ? { recordVideo: { dir: this.options.screenDir, size: viewport } } : {}) });
    this.page = await this.context.newPage();
    this.openedAt = Date.now();
    const note = (line: string): void => {
      if (!this.run.errors.includes(line)) this.run.errors.push(line);
    };
    this.page.on("pageerror", (error) => note(`script error on ${this.where()}: ${error.message}`));
    this.page.on("response", (response) => {
      if (response.status() >= 500) note(`${response.request().method()} ${new URL(response.url()).pathname} -> ${response.status()}`);
    });
  }

  async close(): Promise<void> {
    const video = this.options.screenDir && this.context ? this.page?.video() : undefined;
    const closedAt = Date.now();
    // Her video is whole once the context is closed.
    await this.context?.close().catch(() => undefined);
    const path = await video?.path().catch(() => undefined);
    if (path && existsSync(path)) this.recording = { path, openedAt: this.openedAt, closedAt };
    await this.browser?.close().catch(() => undefined);
  }

  /**
   * The parts of her screen's video in which she was doing something, oldest
   * first. Between them she was waiting on us, for days of the scenario's
   * time, and the page did not change. Pages shown within `gapMs` of each
   * other are one part. Under each page are the words it was kept with.
   */
  clips(gapMs = 6_000): Array<{ startedAt: number; clip: FilmClip }> {
    const tape = this.recording;
    if (!tape) return [];
    const dwell = this.options.dwellMs ?? 900;
    const seconds = (at: number): number => Math.max(0, Math.min(at, tape.closedAt) - tape.openedAt) / 1000;
    const parts: Array<Array<{ at: number; caption: string }>> = [];
    for (const mark of this.marks) {
      const last = parts.at(-1);
      if (last && mark.at - last.at(-1)!.at <= gapMs + dwell) last.push(mark);
      else parts.push([mark]);
    }
    return parts.map((marks) => {
      // A little of what led to the first page, and a rest on the last.
      const from = marks[0]!.at - 800;
      const to = marks.at(-1)!.at + dwell + 300;
      return {
        startedAt: marks[0]!.at,
        clip: { video: tape.path, from: seconds(from), to: seconds(to), captions: marks.map((mark, i) => ({ from: seconds(mark.at), to: seconds(marks[i + 1]?.at ?? to), text: mark.caption })) },
      };
    });
  }

  private where(): string {
    try {
      return new URL(this.page.url()).pathname;
    } catch {
      return this.page.url();
    }
  }

  private async photograph(paper: SitePaper): Promise<string> {
    const page = await this.browser!.newPage({ viewport: { width: paper.width, height: paper.height } });
    await page.setContent(paper.html);
    const path = join(this.options.dir, paper.name);
    writeFileSync(path, await page.screenshot());
    await page.close();
    return path;
  }

  /** Keep a picture of the page as she sees it, and look it over for a secret shown in full. */
  private async seen(caption: string): Promise<void> {
    const path = this.where();
    // The page that reads a paper back shows what is printed on the paper, for her to check. That is its job.
    if (!/\/doc\//.test(path)) {
      const html = await this.page.content().catch(() => "");
      for (const secret of this.secrets) {
        const line = `${secret.name} on ${path.replace(/case-[0-9a-f]+/, "case").replace(/(upl|vid)_[\w-]+/, "$1")}`;
        if (html.includes(secret.value) && !this.run.leaks.includes(line)) this.run.leaks.push(line);
      }
    }
    const words = `${this.options.now().slice(0, 16).replace("T", " ")}  ${caption}`.slice(0, 180);
    if (this.options.screenDir) {
      await this.painted();
      this.marks.push({ at: Date.now(), caption: words });
    }
    if (this.options.shots !== false) {
      const image = join(this.options.dir, "shots", `${String(this.frames.length + 1).padStart(4, "0")}.png`);
      try {
        await this.painted();
        await this.page.screenshot({ path: image });
        this.frames.push({ image, caption: words });
      } catch {
        // A picture that could not be taken is not worth a failed run.
      }
    }
    // A person reads a page before she goes on. A script does not, and a video of it would be a blur.
    if (this.options.screenDir) await new Promise((done) => setTimeout(done, this.options.dwellMs ?? 900));
  }

  /**
   * Wait until the page shows what a person would see: loaded, its fonts in,
   * and drawn. Her browser asks for reduced motion, and the site then turns
   * every animation and page transition off, so once a page is drawn it is
   * whole. Nothing fades in, and there is no animation to wait out.
   */
  private async painted(): Promise<void> {
    await this.page.waitForLoadState("load").catch(() => undefined);
    // As text, not as a function: see `watch`.
    await this.page
      .evaluate(`(async () => {
        const frame = () => new Promise((done) => requestAnimationFrame(() => done()));
        await Promise.race([document.fonts.ready, new Promise((done) => setTimeout(done, 2000))]);
        await frame();
        await frame();
      })()`)
      .catch(() => undefined);
  }

  /** Click something that leads to another page, and wait until that page is there. */
  private async go(click: () => Promise<unknown>): Promise<void> {
    const from = this.page.url();
    await Promise.all([this.page.waitForURL((url) => url.toString() !== from, { timeout: 60_000 }), click()]);
    await this.page.waitForLoadState("load");
  }

  /* ---------------- signing in ---------------- */

  /** Sign in with the code the site mails. True when she is in. */
  async signIn(): Promise<boolean> {
    const page = this.page;
    if (!/\/$/.test(this.where()) || !(await page.locator("input[name=email]").count())) await page.goto(this.options.site);
    if (!(await page.locator("input[name=email]").count())) return true;
    await this.seen("The site's first page");
    await page.fill("input[name=email]", this.options.script.email);
    await this.go(() => page.click("button[type=submit]"));
    const code = this.options.signInCode();
    if (!code) {
      this.run.errors.push("No sign-in code reached her mail.");
      return false;
    }
    await this.seen("The site asks for the code it mailed her");
    await page.fill("input[name=code]", code);
    // The page sends the code by itself once six numbers are in. If it has not, she presses the button.
    await page.waitForURL("**/cases", { timeout: 3_000 }).catch(async () => {
      await page.click("form[action='/sign-in/code'] button[type=submit]").catch(() => undefined);
      await page.waitForURL("**/cases", { timeout: 20_000 }).catch(() => undefined);
    });
    const inside = /\/cases$/.test(this.where());
    if (inside) {
      this.run.signedIn = true;
      this.run.signIns += 1;
    } else this.run.errors.push(`Signing in ended on ${this.where()}.`);
    return inside;
  }

  /** Go to a page of hers. If her sign-in has run out, sign in again and go on. */
  private async visit(url: string): Promise<void> {
    await this.page.goto(url);
    if (await this.page.locator("input[name=email]").count()) {
      this.say("  her sign-in ran out; signing in again");
      if (await this.signIn()) await this.page.goto(url);
    }
  }

  /* ---------------- the survey ---------------- */

  /** Start a case, answer every question, hand over the papers, and ask us to file. */
  async survey(): Promise<void> {
    const page = this.page;
    const run = this.run;
    try {
      await this.go(() => page.click(`button[name=kind][value=${this.options.script.case}]`));
      await this.seen("A new case");
      await this.go(() => page.click("a.btn"));
      for (let i = 0; i < 120; i++) {
        const path = this.where();
        if (path.endsWith("/review")) break;
        if (!/\/q\/[a-z_]+$/.test(path)) throw new Error(`the survey led to ${path}`);
        const id = path.split("/").pop()!;
        const title = ((await page.textContent("h1")) ?? "").trim();
        run.survey.asked.push(id);
        this.say(`  ${id}: ${title}`);
        if (run.survey.asked.filter((each) => each === id).length > 2) throw new Error(`"${id}" was asked a third time`);
        await this.seen(`Survey: ${title}`);
        if (await page.locator("label.drop").count()) await this.paper(id);
        else await this.answer(id);
      }
      if (!this.where().endsWith("/review")) throw new Error("the survey did not end");
      run.survey.finished = true;
      await this.seen("She looks over what she told us");
      await page.check("input[name=agree]");
      await this.go(() => page.click("form[action$='/start'] button[type=submit]"));
      if (/\/cases\/[^/]+$/.test(this.where())) {
        this.caseUrl = page.url().split("?")[0]!;
        run.started = !(await page.locator(".problem").count());
      }
      if (!run.started) run.survey.problem = `Filing ended on ${this.where()}: ${((await page.locator(".problem").first().textContent().catch(() => "")) ?? "").trim()}`;
      await this.seen("Her case page, just after she asked us to file");
    } catch (error) {
      run.survey.problem = error instanceof Error ? error.message.split("\n")[0] : String(error);
      this.say(`  the survey stopped: ${run.survey.problem}`);
      await this.seen(`The survey stopped: ${run.survey.problem}`).catch(() => undefined);
    }
  }

  /** A question that asks for a photo: hand over the paper if she has it, look over what was read, and fix what is wrong. */
  private async paper(id: string): Promise<void> {
    const page = this.page;
    // The form says which kind of paper it wants in the address it sends the photo to.
    const photo = [...this.photos].find(([doc]) => id === doc || id.startsWith(doc) || id === `${doc}_card` || id === `${doc}_paper`)?.[1];
    if (!photo) {
      await this.go(() => page.click("button.skip"));
      return;
    }
    const doc = [...this.photos].find(([, path]) => path === photo)![0];
    await this.go(() => page.setInputFiles("input[type=file]", photo));
    // The reading goes on behind the page, which moves on by itself when it is done.
    await page.waitForSelector("form[action*='/doc/'] button[type=submit]", { timeout: 150_000 });
    const read = await page.$$eval(".readback input", (inputs) => inputs.map((input) => ({ key: (input as HTMLInputElement).name, value: (input as HTMLInputElement).value })));
    this.run.papers.push({ doc, read: read.map((each) => each.value).filter(Boolean) });
    this.say(`    read: ${read.map((each) => `${each.key}=${each.value}`).join("; ") || "(nothing)"}`);
    await this.seen(`What was read off the ${doc.replace(/_/g, " ")}`);
    for (const each of read) {
      const known = this.known[each.key];
      // She fixes what is wrong and fills in what was missed. What is right she leaves as it was read.
      if (known !== undefined && !agrees(each.value, known)) await page.fill(`.readback input[name="${each.key}"]`, known);
    }
    await this.go(() => page.click("form[action*='/doc/'] button[type=submit]"));
  }

  private async answer(id: string): Promise<void> {
    const page = this.page;
    const answer = this.answers[id];
    if (answer === undefined) throw new Error(`she has no answer to the question "${id}"`);
    const from = page.url();
    if (typeof answer === "string" && (await page.locator("input[type=radio][name=answer]").count())) {
      const choice = page.locator(`input[type=radio][name=answer][value="${answer}"]`);
      if (!(await choice.count())) throw new Error(`"${id}" has no choice "${answer}"`);
      await choice.locator("xpath=..").click();
      // A choice sends itself. With no script on the page it would not, so she presses the button if nothing moved.
      await page.waitForURL((url) => url.toString() !== from, { timeout: 2_500 }).catch(() => page.click("form[method=post] button.btn"));
    } else if (Array.isArray(answer)) {
      // A box is ticked by its label, as she would. One that is ticked already is left alone.
      const boxes = answer.length === 0 ? ["input[data-none]"] : answer.map((value) => `input[type=checkbox][name=answer][value="${value}"]`);
      for (const box of boxes) {
        if (!(await page.locator(box).count())) throw new Error(`"${id}" has no box ${box}`);
        if (!(await page.locator(box).isChecked())) await page.locator(box).locator("xpath=..").click();
      }
      await page.click("form[method=post] button.btn");
    } else if (typeof answer === "object") {
      for (const [name, value] of Object.entries(answer)) {
        const pick = page.locator(`input[type=radio][name="part.${name}"][value="${value}"]`);
        if (await pick.count()) await pick.locator("xpath=..").click();
        else if (await page.locator(`[name="part.${name}"]`).count()) await page.fill(`[name="part.${name}"]`, value);
      }
      await page.click("form[method=post] button.btn");
    } else {
      await page.fill("[name=answer]", answer);
      await page.click("form[method=post] button.btn");
    }
    await page.waitForURL((url) => url.toString() !== from, { timeout: 30_000 }).catch(async () => {
      throw new Error(`stuck on "${id}": ${((await page.locator(".problem").first().textContent().catch(() => "")) ?? "").trim() || "the page did not move on"}`);
    });
    await page.waitForLoadState("load");
  }

  /* ---------------- the case page ---------------- */

  get hasCase(): boolean {
    return this.caseUrl !== undefined;
  }

  /** The id of her case, as the site names it. */
  get caseId(): string | undefined {
    return this.caseUrl?.split("/").pop();
  }

  /** Open the case page and note what it says. */
  async look(caption?: string): Promise<SiteLook | undefined> {
    if (!this.caseUrl) return undefined;
    await this.visit(this.caseUrl);
    const page = this.page;
    const look: SiteLook = {
      at: this.options.now(),
      headline: ((await page.locator(".hero h1").textContent().catch(() => "")) ?? "").trim(),
      percent: Number(((await page.locator(".ring b").textContent().catch(() => "0")) ?? "0").replace(/\D/g, "")) || 0,
      stages: await page.$$eval("ol.path li[data-stage]", (items) => items.map((item) => ({ id: item.getAttribute("data-stage") ?? "", state: item.className.trim() }))),
      questions: await page.locator(".need").count(),
      messages: await page.locator(".talk .say").count(),
      videos: await page.locator(".films .film").count(),
    };
    const before = this.run.looks.at(-1);
    const changed = !before || before.headline !== look.headline || before.percent !== look.percent || before.messages !== look.messages || before.videos !== look.videos || before.questions !== look.questions || JSON.stringify(before.stages) !== JSON.stringify(look.stages);
    // A look that shows what the last one showed is not kept: over a long leave there are hundreds.
    if (changed || caption) {
      this.run.looks.push(look);
      this.say(`  case page: ${look.headline} (${look.percent}%)${look.questions ? `, ${look.questions} question(s)` : ""}, ${look.messages} message(s), ${look.videos} video(s)`);
      await this.seen(caption ?? `Case page: ${look.headline} (${look.percent}%)`);
    }
    return look;
  }

  /** The questions the case page has for her now. */
  async questions(): Promise<PageQuestion[]> {
    if (!this.caseUrl) return [];
    await this.visit(this.caseUrl);
    return this.page.$$eval(".need", (cards) =>
      cards.map((card) => ({
        id: (card.querySelector("form")?.getAttribute("action") ?? "").split("/").pop() ?? "",
        kind: card.getAttribute("data-kind") ?? "",
        question: (card.querySelector("h2")?.textContent ?? "").trim(),
      })),
    );
  }

  /** Type an answer into a question's card and send it. True when the card is gone afterwards. */
  async reply(question: PageQuestion, text: string): Promise<boolean> {
    const page = this.page;
    const form = `form[action$="/answer/${question.id}"]`;
    if (!(await page.locator(form).count())) return false;
    await page.fill(`${form} input[name=answer]`, text);
    await this.seen(question.kind.startsWith("sign_in") ? "She types the code EDD sent her" : `She answers: ${question.question}`);
    await Promise.all([page.waitForLoadState("load"), page.click(`${form} button[type=submit]`)]);
    await page.waitForTimeout(300);
    await this.visit(this.caseUrl!);
    return !(await page.locator(form).count());
  }

  /** Do one of the things she does by herself on the case page. */
  async act(act: SiteAct): Promise<void> {
    const page = this.page;
    const entry: SiteRun["acts"][number] = { id: act.id, at: this.options.now(), done: false };
    this.run.acts.push(entry);
    try {
      if (!this.caseUrl) throw new Error("She has no case page.");
      await this.visit(this.caseUrl);
      const before = await page.locator(".talk .say.me").count();
      if (act.do === "report_birth") {
        if (!(await page.locator("section.baby").count())) throw new Error("The case page did not offer the form for saying the baby is here.");
        // The form is folded away behind a button until she asks for it.
        await page.click("section.baby [data-open]").catch(() => undefined);
        await page.fill("section.baby input[name=date]", act.date);
        if (act.firstName) await page.fill("section.baby input[name=name]", act.firstName);
        await page.locator(`section.baby input[name=how][value="${act.delivery === "cesarean" ? "c-section" : "vaginal"}"]`).locator("xpath=..").click();
        await this.seen("She tells us her baby is here");
        await Promise.all([page.waitForLoadState("load"), page.click("section.baby form button[type=submit]")]);
      } else {
        await page.fill("form.composer input[name=text]", act.text);
        await this.seen("She writes to us");
        await Promise.all([page.waitForLoadState("load"), page.click("form.composer button[type=submit]")]);
      }
      await this.visit(this.caseUrl);
      // What she sent shows up among the messages as her own words.
      entry.done = (await page.locator(".talk .say.me").count()) > before;
      if (!entry.done) entry.problem = "What she sent did not show up on her case page.";
    } catch (error) {
      entry.problem = error instanceof Error ? error.message.split("\n")[0] : String(error);
    }
    this.say(`  ${act.id}: ${entry.done ? "taken" : `not taken (${entry.problem})`}`);
  }

  /** What we told her, as her case page shows it, oldest first. */
  async messages(): Promise<AgentMessage[]> {
    if (!this.caseUrl) return [];
    await this.visit(this.caseUrl);
    return this.page.$$eval(".talk .say:not(.me)", (items) =>
      items.map((item) => {
        const time = item.querySelector("time");
        const stamp = time?.getAttribute("datetime") ?? "";
        const text = (item.textContent ?? "").replace(time?.textContent ?? "", "").trim();
        return { at: stamp, text };
      }),
    );
  }

  /** Count the sessions the page lists, and open the newest one that has a video to see that it plays. */
  async watch(): Promise<void> {
    if (!this.caseUrl) return;
    await this.visit(this.caseUrl);
    const page = this.page;
    this.run.videos.listed = await page.locator(".films .film").count();
    this.run.videos.withVideo = await page.locator(".films a.film").count();
    const film = page.locator(".films a.film").first();
    if (!(await film.count())) return;
    try {
      await this.go(() => film.click());
      // As text, not as a function: a function is sent to the page as its source, and the runner's own
      // helpers for named functions do not exist there.
      // She presses play. It plays when the picture moves on: a length alone says only that the file's first
      // bytes were read, and a video whose pictures cannot be decoded has a length too.
      const seen = (await page.evaluate(`new Promise((done) => {
        const video = document.querySelector("video");
        if (!video) return done({ length: 0, plays: false });
        const end = (plays) => {
          video.pause();
          done({ length: Number.isFinite(video.duration) ? video.duration : 0, plays });
        };
        const from = video.currentTime;
        video.addEventListener("timeupdate", () => video.currentTime > from && video.videoWidth > 0 && end(true));
        video.addEventListener("error", () => end(false), { once: true });
        setTimeout(() => end(false), 20000);
        video.muted = true;
        Promise.resolve(video.play()).catch(() => end(false));
      })`)) as { length: number; plays: boolean };
      const plays = seen.plays && seen.length > 0;
      if (plays) this.run.videos.played += 1;
      this.say(`  video: ${plays ? `${Math.round(seen.length)} s long, plays` : "does not play"}`);
      await this.seen("She watches what we did on EDD's website");
    } catch (error) {
      this.run.errors.push(`The video page: ${error instanceof Error ? error.message.split("\n")[0] : String(error)}`);
    }
  }
}

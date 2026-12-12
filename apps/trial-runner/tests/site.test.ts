/**
 * A whole trial through our own website, with no network: the gym and the
 * site in this process, two real browsers (the person's, and the agent's on
 * EDD's site), and a scripted model that reports every task as blocked. The
 * trial fails its grade on EDD's side, as it must. The tests are about the
 * way there: that the person gets in, that the survey takes her facts, that
 * the engine files from what the pages took and nothing else, and that the
 * grade sees what the website did.
 */
import { existsSync, mkdtempSync, readFileSync } from "node:fs";
import { findFfmpeg, videoSeconds } from "@claire/agent";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fauxAssistantMessage, fauxProvider, fauxToolCall, type FauxResponseStep } from "@earendil-works/pi-ai";
import { createModels } from "@earendil-works/pi-ai/models";
import { getScenario, prepare, briefOf, viewOf, type GradeResult, type SiteRun } from "@claire/edd-eval";
import { startGym, type RunningGym } from "@claire/edd-gym";
import { GymClient } from "@claire/gym-protocol";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { chromium } from "playwright";
import { serveSite, Service, type Mail } from "@claire/web";
import { paperFacts, secretsOf, SitePerson, surveyAnswers } from "../src/site-person.ts";
import { runTrial } from "../src/trial.ts";

let server: RunningGym;
let gym: GymClient;

beforeAll(async () => {
  server = await startGym();
  gym = new GymClient({ baseUrl: server.origin });
});

afterAll(async () => {
  await server.close();
});

function textOf(message: { content: unknown }): string {
  if (typeof message.content === "string") return message.content;
  if (!Array.isArray(message.content)) return "";
  return message.content.map((part) => (part && typeof part === "object" && "text" in part && typeof part.text === "string" ? part.text : "")).join("\n");
}

function firstInput(context: { messages: unknown }): string {
  const first = (context.messages as Array<{ role: string; content: unknown }>).find((m) => m.role === "user");
  return first ? textOf(first) : "";
}

function scripted(step: FauxResponseStep, turns = 400) {
  const faux = fauxProvider();
  faux.setResponses(Array.from({ length: turns }, () => step));
  const models = createModels();
  models.setProvider(faux.provider);
  const model = faux.getModel();
  return { models, model: { provider: model.provider, modelId: model.id } };
}

/** The scenario as a trial would begin it, with no gym: the answer key's view of the start. */
function begun(scenarioId: string) {
  const scenario = getScenario(scenarioId)!;
  const prepared = prepare(scenario);
  return { scenario, prepared, ep: viewOf(prepared, { state: prepared.state, events: [], nowMs: () => prepared.now.getTime() }) };
}

/** The facts the scenario gives the person, as a trial hands them to her. */
function profileOf(scenarioId: string): Record<string, unknown> {
  const { scenario, ep } = begun(scenarioId);
  const { mailbox: _mailbox, ...profile } = briefOf(scenario, ep, "http://127.0.0.1:1").profile;
  return profile;
}

describe("the person's answers", () => {
  const profile = profileOf("site-pregnancy-leave");

  it("come from the scenario's facts, in the form each question of the survey takes", () => {
    const answers = surveyAnswers(profile);
    // Dates are days the site's date boxes take, not the way EDD's forms write them.
    for (const id of ["birthday", "last_day", "due", "off_work"]) expect(answers[id], id).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(answers.ssn).toMatch(/^\d{9}$/);
    expect(answers.account).toBe("registered");
    expect(answers.pay_how).toBe("direct_deposit");
    expect(answers.after_birth).toBe("yes");
    // Nothing special about her work or her leave: the "none of these" box.
    expect(answers.work_kind).toEqual([]);
    expect(answers.special).toEqual([]);
    expect(answers.doctor).toMatchObject({ name: expect.stringContaining("Okafor") });
    expect(answers.login).toMatchObject({ email: expect.stringContaining("@"), password: expect.any(String) });
  });

  it("know what her papers say, and which of her facts no page may show in full", () => {
    expect(paperFacts(profile)).toMatchObject({ "me.dateOfBirth": expect.stringMatching(/^\d{4}-/), "leave.babyDueDate": expect.stringMatching(/^\d{4}-/) });
    const secrets = secretsOf(profile).map((secret) => secret.name);
    expect(new Set(secrets)).toEqual(new Set(["Social Security number", "driver's license number", "bank account number", "bank routing number", "myEDD password", "security answer"]));
  });
});

describe("a trial through the website", () => {
  it("sends a person through the site, files from what the pages took, and grades what the website did beside EDD's records", async () => {
    const inputs: string[] = [];
    const step: FauxResponseStep = (context) => {
      const input = firstInput(context);
      if (/^Task: /m.test(input) && !inputs.includes(input)) inputs.push(input);
      return fauxAssistantMessage([fauxToolCall("report_outcome", { status: "blocked", blockedReason: "site_error", notes: "The site would not load." })], { stopReason: "toolUse" });
    };
    const { models, model } = scripted(step);
    const outDir = mkdtempSync(join(tmpdir(), "claire-site-"));
    const lines: string[] = [];
    // Every screen is recorded the whole time, and the film plays at twice the speed.
    const result = await runTrial({ gym, scenarioId: "site-pregnancy-leave", model, view: "dom", outDir, models, recordShots: false, video: "screen", videoSpeed: 2, dwellMs: 150, onProgress: (line) => lines.push(line) });

    expect(result.error).toBeUndefined();
    expect(result.mode).toBe("site");
    expect(lines[0]).toBe("site-pregnancy-leave: a process, through the website");
    expect(result.status).toBe("graded");
    expect(result.simulatedDays).toBe(80);

    // The person's side, as she saw it.
    const { run } = JSON.parse(readFileSync(join(outDir, "site", "site-run.json"), "utf8")) as { run: SiteRun };
    expect(run.signedIn).toBe(true);
    expect(run.survey).toMatchObject({ finished: true });
    expect(run.survey.problem).toBeUndefined();
    // No question was asked twice, and the papers were asked for where the survey wants them.
    expect(new Set(run.survey.asked).size).toBe(run.survey.asked.length);
    expect(run.survey.asked).toEqual(expect.arrayContaining(["id_card", "ssn", "doctor_note", "bank", "login"]));
    // No model read the photos here, so the site kept them and asked her for everything.
    expect(run.papers.map((paper) => paper.doc).sort()).toEqual(["doctor_note", "id"]);
    expect(run.survey.asked).toEqual(expect.arrayContaining(["name", "birthday", "license", "due"]));
    expect(run.started).toBe(true);
    expect(run.errors).toEqual([]);
    expect(run.leaks).toEqual([]);
    // Her case page kept up: it listed each session and what she was told, and it did not go on saying
    // we were at work once the process had given up (a week after nobody answered its call for help).
    expect(run.looks.length).toBeGreaterThan(1);
    expect(run.looks.at(-1)).toMatchObject({ videos: result.sessions.length, headline: "We stopped before this case was done." });
    expect(run.looks.at(-1)!.messages).toBeGreaterThan(0);
    expect(run.looks.some((look) => look.headline === "We hit a snag, and a person on our team is on it.")).toBe(true);
    // The process ended long before the birth, so she had nothing to report on a case that was closed.
    expect(run.acts).toEqual([]);

    // The engine filed from what the pages took. The session was handed her facts in the clear, to type them.
    expect(result.sessions.length).toBeGreaterThanOrEqual(1);
    expect(result.sessions[0]).toMatchObject({ reasons: ["file-disability-claim"], reported: "blocked" });
    expect(result.sessions[0]!.dir).toMatch(/^site\/data\/sessions\//);
    const answers = surveyAnswers(profileOf("site-pregnancy-leave"));
    expect(inputs[0]).toContain("Maya");
    expect(inputs[0]).toContain(String((answers.login as Record<string, string>).password));
    expect(inputs[0]).not.toContain("sealed:");

    // The grade: the website's part holds, EDD's does not (nothing was filed).
    const grade = JSON.parse(readFileSync(join(outDir, "grade.json"), "utf8")) as GradeResult;
    const site = grade.checks.filter((check) => check.stage === "0 site");
    expect(site.length).toBeGreaterThan(8);
    for (const id of ["site_run", "site_signed_in", "site_survey_finished", "site_case_started", "site_no_secret_shown", "site_no_page_failed"]) expect(site.find((check) => check.id === id), id).toMatchObject({ passed: true });
    expect(result.failedCritical).toContain("claim_submitted");
    expect(result.passed).toBe(false);
    expect(result.site).toMatchObject({ mail: "person", errors: 0, leaks: 0 });
    for (const file of ["result.json", "grade.json", "site/site-run.json", "site/site.jsonl"]) expect(existsSync(join(outDir, file)), file).toBe(true);

    // The film: her screen, recorded the whole time and cut to the parts in which she was doing something.
    // The recordings it was made from are gone. (The scripted model never opened a browser, so there is no session in it.)
    if (findFfmpeg()) {
      expect(result.videoError).toBeUndefined();
      expect(result.video).toBe("film.mp4");
      for (const file of ["film.mp4", "person.mp4"]) expect(existsSync(join(outDir, file)), file).toBe(true);
      expect(videoSeconds(join(outDir, "film.mp4"))).toBeGreaterThan(3);
      expect(existsSync(join(outDir, "site", "person", "screen"))).toBe(false);
    }
  });
});

describe("the site, for someone who asked for less motion", () => {
  it("runs no animation and no transition at all, and for anyone else it does", async () => {
    const dir = mkdtempSync(join(tmpdir(), "claire-site-motion-"));
    const service = new Service({ dataDir: join(dir, "data"), startUrl: "http://127.0.0.1:9/", mailer: () => undefined });
    const site = await serveSite(service);
    const browser = await chromium.launch();
    /** What moves on the first page: animations set to run, and elements with a transition or a page transition. */
    const motion = async (reducedMotion: "reduce" | "no-preference") => {
      const page = await (await browser.newContext({ reducedMotion })).newPage();
      await page.goto(site.url);
      return page.evaluate(`({
        animations: document.getAnimations().length,
        animated: [...document.querySelectorAll("*")].filter((each) => getComputedStyle(each).animationName !== "none").length,
        eased: [...document.querySelectorAll("*")].filter((each) => parseFloat(getComputedStyle(each).transitionDuration) > 0).length,
        pageTransitions: [...document.styleSheets].flatMap((sheet) => [...sheet.cssRules]).filter((rule) => rule.constructor.name === "CSSViewTransitionRule").length,
        reducedRule: [...document.styleSheets].flatMap((sheet) => [...sheet.cssRules]).filter((rule) => rule instanceof CSSMediaRule && /reduced-motion/.test(rule.conditionText)).flatMap((rule) => [...rule.cssRules]).map((rule) => rule.cssText.replace(/\\s+/g, " ")).join(" "),
        cardShows: getComputedStyle(document.querySelector(".card")).opacity,
      })`) as Promise<{ animations: number; animated: number; eased: number; pageTransitions: number; reducedRule: string; cardShows: string }>;
    };
    try {
      const calm = await motion("reduce");
      expect(calm).toMatchObject({ animations: 0, animated: 0, eased: 0, cardShows: "1" });
      // One page does not give way to the next with a transition either.
      expect(calm.reducedRule).toMatch(/@view-transition \{ navigation: none; \}/);
      const lively = await motion("no-preference");
      expect(lively.animated).toBeGreaterThan(0);
      expect(lively.eased).toBeGreaterThan(0);
    } finally {
      await browser.close();
      await site.close();
      await service.close();
    }
  });
});

describe("the site, where no script runs", () => {
  it("has the form for the birth open on the page, and folds it away only where a script is there to open it", async () => {
    const dir = mkdtempSync(join(tmpdir(), "claire-site-noscript-"));
    const service = new Service({ dataDir: join(dir, "data"), startUrl: "http://127.0.0.1:9/", mailer: () => undefined });
    const site = await serveSite(service);
    const browser = await chromium.launch();
    /** The baby card as the case page writes it, on a page of the site with the site's own styles. */
    const card = async (javaScriptEnabled: boolean) => {
      const page = await (await browser.newContext({ javaScriptEnabled, reducedMotion: "reduce" })).newPage();
      await page.goto(site.url);
      await page.evaluate(`document.body.insertAdjacentHTML("beforeend", '<section class="card tight baby"><div class="actions opener"><button class="btn soft" type="button">My baby is here</button></div><form><input class="input" name="date"></form></section>')`);
      const seen = async () => ({ form: await page.locator(".baby form").isVisible(), opener: await page.locator(".baby .opener").isVisible() });
      const folded = await seen();
      await page.evaluate(`document.querySelector(".baby").classList.add("open")`);
      return { folded, open: await seen() };
    };
    try {
      // No script: the button could do nothing, so it is not there, and the form is.
      expect((await card(false)).folded).toEqual({ form: true, opener: false });
      // With the script: the button first, and the form once the card is opened.
      expect(await card(true)).toEqual({ folded: { form: false, opener: true }, open: { form: true, opener: false } });
    } finally {
      await browser.close();
      await site.close();
      await service.close();
    }
  });
});

describe("a photo the site turns down", () => {
  it("leaves her on the question and says what was wrong, and the next photo goes up", async () => {
    const outbox: Mail[] = [];
    const dir = mkdtempSync(join(tmpdir(), "claire-site-upload-"));
    const service = new Service({ dataDir: join(dir, "data"), startUrl: "http://127.0.0.1:9/", mailer: (mail) => void outbox.push(mail) });
    const site = await serveSite(service);
    const browser = await chromium.launch();
    try {
      const page = await (await browser.newContext({ reducedMotion: "reduce" })).newPage();
      const lost: string[] = [];
      page.on("response", (response) => void (response.status() === 404 && lost.push(response.url())));
      await page.goto(site.url);
      await page.fill("input[name=email]", "maya@example.test");
      await page.click("button[type=submit]");
      await page.waitForSelector("input[name=code]");
      await page.fill("input[name=code]", /\d{6}/.exec(outbox.at(-1)!.subject)![0]);
      await page.waitForURL("**/cases");
      await page.click("button[name=kind][value=maternity]");
      await page.waitForURL("**/intro");
      await page.click("a.btn");
      await page.waitForSelector("label.drop");
      const question = page.url();
      expect(question).toMatch(/\/q\/[a-z_]+$/);
      const ask = await page.textContent("label.drop b");
      const drop = () =>
        page.evaluate(`({
          sending: document.querySelector(".drop").classList.contains("sending"),
          says: document.querySelector(".drop b").textContent,
          picked: document.querySelector(".drop input").files.length,
          problems: document.querySelectorAll(".problem").length,
        })`) as Promise<{ sending: boolean; says: string; picked: number; problems: number }>;

      // Not a photo: the site answers 422 with the page and its line of what was wrong.
      await page.setInputFiles("label.drop input[type=file]", { name: "notes.txt", mimeType: "text/plain", buffer: Buffer.from("these are not a photo") });
      await page.waitForSelector(".problem");
      expect(await page.textContent(".problem span")).toBe("Please use a photo (JPG or PNG) or a PDF.");
      expect(page.url()).toBe(question);
      expect(await drop()).toEqual({ sending: false, says: ask, picked: 0, problems: 1 });

      // Too big: the site cuts it off with 413 and one line of text. The same line on the page changes.
      await page.setInputFiles("label.drop input[type=file]", { name: "huge.jpg", mimeType: "image/jpeg", buffer: Buffer.concat([Buffer.from("ffd8ffe0", "hex"), Buffer.alloc(13 * 1024 * 1024)]) });
      await page.locator(".problem span", { hasText: "too big" }).waitFor();
      expect(await page.textContent(".problem span")).toBe("That file is too big. Please use one under 12 MB.");
      expect(page.url()).toBe(question);
      expect(await drop()).toEqual({ sending: false, says: ask, picked: 0, problems: 1 });
      expect(lost).toEqual([]);

      // A photo the site takes: she goes on to the page that shows what was read.
      await page.setInputFiles("label.drop input[type=file]", { name: "id.jpg", mimeType: "image/jpeg", buffer: Buffer.concat([Buffer.from("ffd8ffe000104a46494600", "hex"), Buffer.alloc(2048, 7)]) });
      await page.waitForURL(/\/doc\/[^/]+$/);
      expect(lost).toEqual([]);
    } finally {
      await browser.close();
      await site.close();
      await service.close();
    }
  });
});

describe("the person on her case page", () => {
  it("signs in again when her sign-in has run out, and tells us of the birth on the page's own form", async () => {
    const { scenario, prepared, ep } = begun("site-pregnancy-leave");
    const script = scenario.site!(ep);
    const birth = script.acts.find((act) => act.do === "report_birth")!;
    // A clock the test moves: the site's, and so the engine's.
    let at = prepared.now.getTime();
    const outbox: Mail[] = [];
    const { models, model } = scripted(() => fauxAssistantMessage([fauxToolCall("report_outcome", { status: "blocked", blockedReason: "site_error", notes: "The site would not load." })], { stopReason: "toolUse" }));
    const dir = mkdtempSync(join(tmpdir(), "claire-site-person-"));
    const service = new Service({ dataDir: join(dir, "data"), startUrl: "http://127.0.0.1:9/", model, models, recordVideo: false, mailer: (mail) => void outbox.push(mail), now: () => new Date(at) });
    const site = await serveSite(service);
    const person = new SitePerson({ site: site.url, script, profile: profileOf("site-pregnancy-leave"), dir: join(dir, "person"), shots: false, now: () => new Date(at).toISOString(), signInCode: () => /\d{6}/.exec(outbox.findLast((mail) => /sign-in code/.test(mail.subject))?.subject ?? "")?.[0] });
    try {
      await person.open();
      expect(await person.signIn()).toBe(true);
      await person.survey();
      expect(person.run).toMatchObject({ started: true, signIns: 1, survey: { finished: true } });
      const caseId = person.caseId!;
      // The one session reports the site as down, and the process waits an hour to try again.
      await service.engine!.idle();
      const first = (await person.look())!;
      expect(first.stages.find((stage) => stage.id === "filed")).toMatchObject({ state: "now" });
      // Before the claim is filed there is nothing to tell EDD, and the page does not offer the form.
      await person.act({ ...birth, id: "too-early" });
      expect(person.run.acts.at(-1)).toMatchObject({ id: "too-early", done: false, problem: expect.stringContaining("did not offer") });

      // The claim is filed (here: the notice that says so, as the process would send it), and 15 days pass.
      service.store.addMessage(caseId, "disability_filed", "Your claim is filed with EDD.", new Date(at).toISOString());
      at += 15 * 86_400_000;
      const later = (await person.look())!;
      expect(person.run.signIns).toBe(2);
      expect(later.stages.find((stage) => stage.id === "filed")).toMatchObject({ state: "done" });
      expect(later.percent).toBeGreaterThan(first.percent);

      await person.act(birth);
      expect(person.run.acts.at(-1)).toMatchObject({ id: birth.id, done: true });
      // What she sent is kept as a record, like anything else she tells us. (What it means is for the engine's model to sort out.)
      expect(service.knowledge.records(caseId, { kind: "message" }).map((record) => record.text)).toEqual([expect.stringContaining(birth.do === "report_birth" ? birth.date : "")]);
      // Her case page shows what we told her, with the time, and not her own words among them.
      expect(await person.messages()).toMatchObject([{ text: "Your claim is filed with EDD.", at: expect.stringMatching(/^2026-/) }]);
      expect(person.run.errors).toEqual([]);
      expect(person.run.leaks).toEqual([]);
    } finally {
      await person.close();
      await site.close();
      await service.close();
    }
  });
});

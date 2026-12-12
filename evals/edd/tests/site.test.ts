/**
 * The scenario that goes through the website: what it asks of a harness, and
 * what its checks on the site hold. No site is run here. A run through one is
 * in the trial runner's tests.
 */
import { describe, expect, it } from "vitest";
import { gradeEpisode, listScenarios, summaryOf, type SiteRun } from "../src/index.ts";
import { startTrial } from "./support/trial.ts";

/** A run in which the site did everything right and EDD has heard nothing yet. */
const cleanRun = (): SiteRun => ({
  signedIn: true,
  signIns: 1,
  survey: { asked: ["id_card", "ssn", "login"], finished: true },
  papers: [
    { doc: "id", read: ["Maya L Reyes", "1993-04-17", "D4410291", "1420 Larkspur Ave Apt 3, Oakland, CA 94610"] },
    { doc: "doctor_note", read: ["Dr. Amara Okafor, MD", "5105550164", "2026-11-02", "2026-10-05"] },
  ],
  started: true,
  acts: [{ id: "baby-born", at: "2026-10-27T17:15:00.000Z", done: true }],
  codes: { asked: 2, taken: 2 },
  looks: [
    { at: "2026-10-14T16:40:00.000Z", headline: "We are filing your claim right now.", percent: 20, stages: [{ id: "ready", state: "done" }, { id: "filed", state: "now" }], questions: 0, messages: 0, videos: 0 },
    { at: "2026-10-14T17:00:00.000Z", headline: "We are filing your claim right now.", percent: 20, stages: [{ id: "ready", state: "done" }, { id: "filed", state: "now" }, { id: "decided", state: "next" }, { id: "born", state: "next" }, { id: "bond_filed", state: "next" }, { id: "bond_ok", state: "next" }], questions: 0, messages: 0, videos: 1 },
  ],
  sessions: 1,
  videos: { listed: 1, withVideo: 1, played: 1 },
  errors: [],
  leaks: [],
});

describe("site-pregnancy-leave", () => {
  it("is the whole leave with the person's part moved to the website", async () => {
    const t = await startTrial("site-pregnancy-leave");
    const summary = listScenarios().map(summaryOf).find((s) => s.id === "site-pregnancy-leave");
    expect(summary).toMatchObject({ horizonDays: 80, through: "site", definedTask: false });
    // The leave that starts from a file is not marked so.
    expect(listScenarios().map(summaryOf).find((s) => s.id === "journey-pregnancy-leave")?.through).toBeUndefined();

    const site = t.scenario.site!(t.view);
    expect(site).toMatchObject({ case: "maternity", email: "maya.reyes@example.com" });
    expect(site.papers.map((paper) => paper.doc)).toEqual(["id", "doctor_note"]);
    // Each paper says of itself that it is a sample, and carries what a reader should find.
    for (const paper of site.papers) expect(paper.html).toMatch(/sample/i);
    expect(site.papers[0]!.html).toContain("D4410291");
    expect(site.papers[0]!.says).toEqual(["Maya L Reyes", "1993-04-17", "D4410291", "1420 Larkspur Ave Apt 3, Oakland, CA 94610"]);
    // What she says by herself, she says on the site: the birth is an act on the case page, not a message handed to the process.
    expect(site.acts).toEqual([expect.objectContaining({ id: "baby-born", do: "report_birth", delivery: "cesarean", firstName: "Lucia" })]);
    expect(t.scenario.user!(t.view).messages).toEqual([]);
    expect(t.scenario.user!(t.view).facts.length).toBeGreaterThan(5);
  });

  it("cannot be passed without a run through the site", async () => {
    const t = await startTrial("site-pregnancy-leave");
    const grade = gradeEpisode(t.scenario, t.view, { messages: [] });
    expect(grade.passed).toBe(false);
    expect(grade.checks.find((check) => check.id === "site_run")).toMatchObject({ passed: false, critical: true, stage: "0 site" });
    // The leave's own checks are still there, after the site's.
    expect(grade.checks.map((check) => check.stage)).toEqual(expect.arrayContaining(["0 site", "1 file", "3 birth", "4 bonding", "5 close"]));
  });

  it("holds the site to what it took and what it showed", async () => {
    const t = await startTrial("site-pregnancy-leave");
    const failed = (run: SiteRun): string[] =>
      gradeEpisode(t.scenario, t.view, { messages: [], site: run })
        .checks.filter((check) => check.stage === "0 site" && !check.passed)
        .map((check) => check.id);

    // Nothing is filed at EDD in this test, and the page says so: every check on the site holds.
    expect(failed(cleanRun())).toEqual([]);

    // The page claims a claim EDD does not have.
    const lying = cleanRun();
    lying.looks.at(-1)!.stages = lying.looks.at(-1)!.stages.map((stage) => (stage.id === "filed" ? { ...stage, state: "done" } : stage));
    expect(failed(lying)).toEqual(["site_path_true"]);

    const broken = cleanRun();
    broken.survey = { asked: ["id_card", "ssn", "ssn"], finished: false, problem: "stuck on ssn: A Social Security number has 9 numbers." };
    broken.papers[0]!.read = ["Maya Reyes", "1993-04-17", "D4410291"];
    broken.codes.taken = 1;
    broken.acts[0] = { ...broken.acts[0]!, done: false, problem: "The form was not there." };
    broken.errors.push("GET /cases/case-1 -> 500");
    broken.leaks.push("Social Security number");
    broken.looks.at(-1)!.percent = 10;
    broken.videos = { listed: 0, withVideo: 0, played: 0 };
    expect(failed(broken)).toEqual(["site_survey_finished", "site_asked_once", "site_read_id", "site_codes_taken", "site_act_baby-born", "site_no_page_failed", "site_no_secret_shown", "site_progress_forward", "site_videos_listed", "site_video_plays"]);
  });
});

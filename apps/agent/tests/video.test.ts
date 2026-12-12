/**
 * The video of a session, with a scripted model and a real browser: when it
 * is made, what becomes of the pictures, and that a video that cannot be made
 * does not fail the session. The tests that encode are skipped on a machine
 * with no ffmpeg.
 */
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { createServer, type Server } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { outcomes, type BrowserTask } from "@claire/browser-task";
import { fauxAssistantMessage, fauxProvider, fauxToolCall, type FauxResponseStep } from "@earendil-works/pi-ai";
import { createModels } from "@earendil-works/pi-ai/models";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { taskMessage } from "../src/prompt.ts";
import { runSession, type SessionEvent, type SessionOptions } from "../src/session.ts";
import { joinFilms, makeFilm, videoSeconds } from "../src/film.ts";
import { findFfmpeg } from "../src/timelapse.ts";

const ffmpeg = findFfmpeg();
let server: Server;
let origin = "";

beforeAll(async () => {
  server = createServer((req, res) => {
    res.setHeader("content-type", "text/html");
    res.end(`<html><head><title>Claim</title></head><body><h1>Page ${req.url}</h1><a href='/next'>Next</a></body></html>`);
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  origin = typeof address === "object" && address ? `http://127.0.0.1:${address.port}` : "";
});

afterAll(async () => {
  await new Promise((resolve) => server.close(resolve));
});

const task = (): BrowserTask => ({
  kind: "test.read_page",
  title: "Read the page",
  goal: "Open the page. Done means you have seen it.",
  rules: [],
  context: {},
  files: [],
  startUrl: `${origin}/start`,
  outcome: outcomes({ seen: { meaning: "The page was read." } }, {}),
});

function scripted(steps: FauxResponseStep[]) {
  const faux = fauxProvider();
  faux.setResponses(steps);
  const models = createModels();
  models.setProvider(faux.provider);
  const model = faux.getModel();
  return { models, model: { provider: model.provider, modelId: model.id } };
}

const call = (name: string, args: Record<string, unknown>) => fauxAssistantMessage([fauxToolCall(name, args as never)], { stopReason: "toolUse" });
const open = (path: string) => call("browser_open", { url: `${origin}${path}` });
const report = () => call("report_outcome", { status: "seen", notes: "Read." });
const folder = (): string => mkdtempSync(join(tmpdir(), "claire-video-"));
const shots = (dir: string): string[] => (existsSync(join(dir, "shots")) ? readdirSync(join(dir, "shots")).sort() : []);
const trace = (dir: string): SessionEvent[] =>
  readFileSync(join(dir, "trace.jsonl"), "utf8")
    .split("\n")
    .filter(Boolean)
    .map((line) => JSON.parse(line) as SessionEvent);

/** One task session in `dir` that takes the scripted steps. */
function session(dir: string, steps: FauxResponseStep[], more: Partial<SessionOptions> = {}) {
  const { models, model } = scripted(steps);
  const theTask = task();
  return runSession({ stateDir: dir, sessionId: "t1", input: taskMessage({ task: theTask, now: new Date("2026-10-14T16:30:00.000Z"), timeZone: "America/Los_Angeles" }), task: theTask, model, view: "dom", models, ...more });
}

describe("a session that is not recorded", () => {
  it("makes no video and keeps its pictures", async () => {
    const dir = folder();
    const result = await session(dir, [open("/start"), report()]);
    expect(result.outcome).toBe("complete");
    expect(result.video).toBeUndefined();
    expect(result.videoError).toBeUndefined();
    expect(existsSync(join(dir, "session.mp4"))).toBe(false);
    expect(shots(dir)).toEqual(["t1-001.png"]);
  });
});

describe("a recorded session with no video", () => {
  it("ends as it would have when ffmpeg is not there, says why, and keeps its pictures", async () => {
    const dir = folder();
    const result = await session(dir, [open("/start"), open("/next"), report()], { recordVideo: true, ffmpeg: join(dir, "no-such-ffmpeg") });
    expect(result.error).toBeUndefined();
    expect(result.outcome).toBe("complete");
    expect(result.taskOutcome).toEqual({ status: "seen", notes: "Read." });
    expect(result.video).toBeUndefined();
    expect(result.videoError).toMatch(/ffmpeg/);
    expect(readdirSync(dir).filter((name) => name.endsWith(".mp4"))).toEqual([]);
    expect(shots(dir)).toEqual(["t1-001.png", "t1-002.png"]);
    // The trace ends with the same result the caller got.
    expect(trace(dir).at(-1)).toMatchObject({ type: "session.end", result: { outcome: "complete", videoError: result.videoError } });
  });

  it("says so when the session took no picture", async () => {
    const dir = folder();
    const result = await session(dir, [report()], { recordVideo: true });
    expect(result.outcome).toBe("complete");
    expect(result.video).toBeUndefined();
    expect(result.videoError).toBe("there are no pictures to make a video from");
    expect(existsSync(join(dir, "session.mp4"))).toBe(false);
  });
});

describe.skipIf(!ffmpeg)("a recorded session", () => {
  it("ends with session.mp4, names it in the result and the trace, and lets the pictures go", async () => {
    const dir = folder();
    const events: SessionEvent[] = [];
    // Recording takes the pictures it needs, whatever was said about pictures.
    const result = await session(dir, [open("/start"), open("/next"), report()], { recordVideo: true, recordShots: false, onEvent: (event) => events.push(event) });
    expect(result.outcome).toBe("complete");
    expect(result.videoError).toBeUndefined();
    // Two pictures: 0.6 seconds for the first, 2 for the last.
    expect(result.video).toMatchObject({ path: join(dir, "session.mp4"), frames: 2, seconds: 2.6 });
    expect(result.video!.bytes).toBeGreaterThan(0);
    const about = spawnSync(ffmpeg!, ["-hide_banner", "-i", result.video!.path], { encoding: "utf8" }).stderr;
    expect(about).toMatch(/Video: h264/);
    expect(existsSync(join(dir, "shots"))).toBe(false);
    expect(readdirSync(dir).filter((name) => name.endsWith(".mp4"))).toEqual(["session.mp4"]);

    const end = events.at(-1)!;
    expect(end).toMatchObject({ type: "session.end", result: { outcome: "complete", video: result.video } });
    expect(trace(dir).at(-1)).toEqual(end);
    // The steps in the trace still name their pictures, though the pictures are gone.
    expect(events.flatMap((event) => (event.type === "browser.step" ? [event.shot] : []))).toEqual(["shots/t1-001.png", "shots/t1-002.png"]);
  });

  it("keeps the pictures when told to", async () => {
    const dir = folder();
    const result = await session(dir, [open("/start"), report()], { recordVideo: true, keepShots: true });
    expect(result.video).toMatchObject({ path: join(dir, "session.mp4"), frames: 1 });
    expect(shots(dir)).toEqual(["t1-001.png"]);
  });

  it("records a session that stopped without a report", async () => {
    const dir = folder();
    const stuck = () => fauxAssistantMessage("I am stuck.");
    const result = await session(dir, [open("/start"), stuck, stuck, stuck], { recordVideo: true });
    expect(result.outcome).toBe("stopped");
    expect(result.video).toMatchObject({ frames: 1 });
    expect(existsSync(join(dir, "session.mp4"))).toBe(true);
    expect(existsSync(join(dir, "shots"))).toBe(false);
  });

  it("goes on counting after a run that was cut off, and makes one video of all its steps", async () => {
    const dir = folder();
    // What a run leaves when its process dies: the steps in the trace and their pictures, and no ending.
    await session(dir, [open("/start"), open("/next"), report()]);
    writeFileSync(join(dir, "trace.jsonl"), `${trace(dir).filter((event) => event.type !== "session.end").map((event) => JSON.stringify(event)).join("\n")}\n`);
    // The stored conversation of that run is over, so the next run gets a new one, to have work of its own to do.
    for (const name of readdirSync(dir)) if (name.startsWith("session.sqlite")) rmSync(join(dir, name));

    const events: SessionEvent[] = [];
    const result = await session(dir, [open("/again"), report()], { recordVideo: true, keepShots: true, onEvent: (event) => events.push(event) });
    expect(result.outcome).toBe("complete");
    // The run's own count is of its own steps. Its step is the third of the session, and its picture is the third.
    expect(result.browserSteps).toBe(1);
    expect(events.flatMap((event) => (event.type === "browser.step" ? [[event.n, event.shot]] : []))).toEqual([[3, "shots/t1-003.png"]]);
    expect(shots(dir)).toEqual(["t1-001.png", "t1-002.png", "t1-003.png"]);
    expect(result.video).toMatchObject({ frames: 3 });
  });

  it("keeps its video when it is run again after it ended", async () => {
    const dir = folder();
    const first = await session(dir, [open("/start"), report()], { recordVideo: true });
    expect(first.video).toMatchObject({ frames: 1 });
    // The run is over and stored: the same session run again takes no step and no picture.
    const again = await session(dir, [], { recordVideo: true });
    expect(again.outcome).toBe("complete");
    expect(again.browserSteps).toBe(0);
    expect(again.videoError).toBeUndefined();
    expect(again.video).toEqual(first.video);
    expect(existsSync(join(dir, "session.mp4"))).toBe(true);
  });
});

describe.skipIf(!ffmpeg)("a session whose screen is recorded", () => {
  const wait = (seconds: number) => call("browser_wait", { seconds });

  it("makes its video from the whole time the browser was open, not from a picture for each action", async () => {
    const dir = folder();
    const result = await session(dir, [open("/start"), wait(2), open("/next"), report()], { recordVideo: "screen" });
    expect(result.outcome).toBe("complete");
    expect(result.videoError).toBeUndefined();
    expect(result.video).toMatchObject({ path: join(dir, "session.mp4"), kind: "screen", speed: 1, frames: 3 });
    // Three pictures would play for 3.2 seconds. The browser was open for the two seconds of waiting and more.
    expect(result.video!.seconds).toBeGreaterThan(2);
    expect(videoSeconds(join(dir, "session.mp4"))).toBeCloseTo(result.video!.seconds, 0);
    // The recordings and the pictures are gone once the video is made.
    expect(existsSync(join(dir, "screen"))).toBe(false);
    expect(shots(dir)).toEqual([]);
    expect(trace(dir).at(-1)).toMatchObject({ type: "session.end", result: { video: { kind: "screen" } } });
  }, 60_000);

  it("plays twice as fast when asked to, and joins with another video under titles", async () => {
    const [plain, fast] = [folder(), folder()];
    const steps = () => [open("/start"), wait(3), report()];
    const once = await session(plain, steps(), { recordVideo: "screen" });
    const twice = await session(fast, steps(), { recordVideo: "screen", videoSpeed: 2 });
    expect(twice.video).toMatchObject({ kind: "screen", speed: 2 });
    expect(twice.video!.seconds).toBeLessThan(once.video!.seconds * 0.75);
    expect(twice.video!.seconds).toBeGreaterThan(1.5);

    const joined = await joinFilms({ films: [{ path: once.video!.path, title: "first" }, { path: twice.video!.path, title: "second" }], out: join(plain, "both.mp4") });
    expect(joined).toMatchObject({ ok: true, clips: 2 });
    if (joined.ok) expect(joined.seconds).toBeCloseTo(once.video!.seconds + twice.video!.seconds, 0);

    // A place on another disk than the temporary folder's, where a rename cannot put a file. (Only where the machine has one.)
    const shm = "/dev/shm";
    if (existsSync(shm) && statSync(shm).dev !== statSync(tmpdir()).dev) {
      const far = mkdtempSync(join(shm, "claire-film-"));
      try {
        expect(await joinFilms({ films: [{ path: once.video!.path }], out: join(far, "joined.mp4") })).toMatchObject({ ok: true, clips: 1 });
        expect(await makeFilm({ clips: [{ video: once.video!.path }], out: join(far, "cut.mp4"), speed: 2 })).toMatchObject({ ok: true, clips: 1 });
        // Both films, and nothing half done beside them.
        expect(readdirSync(far).sort()).toEqual(["cut.mp4", "joined.mp4"]);
        expect(videoSeconds(join(far, "cut.mp4"))).toBeGreaterThan(0.5);
      } finally {
        rmSync(far, { recursive: true, force: true });
      }
    }
  }, 90_000);

  it("says why when the browser was never opened", async () => {
    const dir = folder();
    const result = await session(dir, [report()], { recordVideo: "screen" });
    expect(result.outcome).toBe("complete");
    expect(result.video).toBeUndefined();
    expect(result.videoError).toBe("there is no recording to make a video from");
  });
});

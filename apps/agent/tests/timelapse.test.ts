/** The time-lapse: pictures and a trace in, one plain MP4 out. Skipped on a machine with no ffmpeg. */
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { describeStep, findFfmpeg, makeTimelapse, sessionFrames } from "../src/timelapse.ts";

const ffmpeg = findFfmpeg();

/** A session folder with three pictures and the trace that names them. The pictures have an odd height, as a real viewport can. */
function session(): string {
  const dir = mkdtempSync(join(tmpdir(), "claire-timelapse-test-"));
  mkdirSync(join(dir, "shots"));
  ["blue", "red", "green"].forEach((colour, i) => {
    execFileSync(ffmpeg!, ["-hide_banner", "-loglevel", "error", "-f", "lavfi", "-i", `color=c=${colour}:s=640x401`, "-frames:v", "1", join(dir, "shots", `task-00${i + 1}.png`)]);
  });
  const steps = [
    { type: "session.start" },
    { type: "browser.step", n: 1, tool: "browser_open", args: { url: "http://127.0.0.1:4000/sdio/login" }, ok: true, note: "", shot: "shots/task-001.png" },
    { type: "browser.step", n: 2, tool: "browser_type", args: { ref: "e12", text: "Reyes {x} it's" }, ok: true, note: "", shot: "shots/task-002.png", target: 'text "Last name"' },
    { type: "browser.step", n: 3, tool: "browser_click", args: { ref: "e40" }, ok: false, note: "Nothing was done. The page changed.", shot: "shots/task-003.png", target: 'radio [Did you work?] "No"' },
    { type: "browser.step", n: 4, tool: "browser_look", args: {}, ok: true, note: "" },
  ];
  writeFileSync(join(dir, "trace.jsonl"), `${steps.map((step) => JSON.stringify(step)).join("\n")}\n{"type":"browser.st`);
  return dir;
}

describe("describeStep", () => {
  it("says what was done, to what, with what", () => {
    expect(describeStep({ tool: "browser_type", args: { ref: "e12", text: "Reyes", submit: true }, target: 'text "Last name"' })).toBe('type text "Last name" <- "Reyes" + Enter');
    expect(describeStep({ tool: "browser_select", args: { ref: "e7", option: "California" } })).toBe('select e7 <- "California"');
    expect(describeStep({ tool: "browser_open", args: { url: "http://127.0.0.1:1/x" } })).toBe("open http://127.0.0.1:1/x");
    expect(describeStep({ tool: "browser_click", args: { x: 10, y: 20 }, ok: false, note: "Nothing is at (10, 20)." })).toBe("click (10, 20)  (did not work: Nothing is at (10, 20).)");
  });
});

describe.skipIf(!ffmpeg)("makeTimelapse", () => {
  it("turns a session's pictures into an H.264 MP4 with a caption for each step", async () => {
    const dir = session();
    const frames = sessionFrames(dir, "sdi.file_disability_claim");
    // The step with no picture and the line a crash cut off are left out.
    expect(frames).toHaveLength(3);
    expect(frames[1]!.caption).toBe('sdi.file_disability_claim  ·  step 2 of 4\ntype text "Last name" <- "Reyes {x} it\'s"');

    const out = join(dir, "video", "timelapse.mp4");
    const made = await makeTimelapse({ frames, out, secondsPerFrame: 0.5, holdLastSeconds: 1 });
    expect(made).toMatchObject({ ok: true, path: out, frames: 3, seconds: 2, captions: true });
    expect(existsSync(out)).toBe(true);
    // ffmpeg describes a file it is given no work for, and then complains: the description is what is wanted.
    const about = spawnSync(ffmpeg!, ["-hide_banner", "-i", out], { encoding: "utf8" }).stderr;
    expect(about).toMatch(/Video: h264/);
    expect(about).toContain("yuv420p");
    // An even size, with the band for the caption under the page.
    expect(about).toContain("640x464");
  });

  it("leaves the captions and their band off when the frames carry none", async () => {
    const dir = session();
    const frames = sessionFrames(dir).map((frame) => ({ image: frame.image }));
    const out = join(dir, "plain.mp4");
    const made = await makeTimelapse({ frames, out, secondsPerFrame: 0.5, holdLastSeconds: 1 });
    expect(made).toMatchObject({ ok: true, frames: 3, captions: false });
    // The page alone, made even: no band under it, and so no typed value written on the video.
    expect(spawnSync(ffmpeg!, ["-hide_banner", "-i", out], { encoding: "utf8" }).stderr).toContain("640x400");
  });

  it("says why when there is nothing to make a video from", async () => {
    const dir = mkdtempSync(join(tmpdir(), "claire-timelapse-test-"));
    expect(sessionFrames(dir)).toEqual([]);
    expect(await makeTimelapse({ frames: [], out: join(dir, "none.mp4") })).toEqual({ ok: false, reason: "there are no pictures to make a video from" });
    expect(existsSync(join(dir, "none.mp4"))).toBe(false);
  });
});

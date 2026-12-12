/**
 * A time-lapse of browser sessions, as one plain MP4.
 *
 * A session saves a picture of the page after every browser action. This
 * strings those pictures together, a fixed time for each, with a caption
 * under the page that says which step it is and what was done. The result is
 * H.264 in an MP4 that any player and any browser shows.
 *
 * The work is done by `ffmpeg`, which has to be installed: it is looked for
 * at `FFMPEG_PATH`, then on the PATH. Without it no video is made and the
 * pictures stay where they are.
 */
import { execFile, execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";

export interface TimelapseFrame {
  /** Path of the picture. */
  image: string;
  /** Up to two short lines under the picture. */
  caption?: string;
}

export interface TimelapseOptions {
  frames: TimelapseFrame[];
  /** Where the MP4 goes. */
  out: string;
  /** How long each picture stays. Default 0.6 seconds. */
  secondsPerFrame?: number;
  /** How long the last picture stays. Default 2 seconds. */
  holdLastSeconds?: number;
  /** The ffmpeg program to use. Default: `findFfmpeg()`. */
  ffmpeg?: string;
}

export type TimelapseResult = { ok: true; path: string; frames: number; seconds: number; bytes: number; captions: boolean } | { ok: false; reason: string };

let found: { path: string | undefined; captions: boolean } | undefined;

export function probe(): { path: string | undefined; captions: boolean } {
  if (found) return found;
  for (const candidate of [process.env.FFMPEG_PATH, "ffmpeg"]) {
    if (!candidate) continue;
    try {
      const filters = execFileSync(candidate, ["-hide_banner", "-filters"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], timeout: 20_000 });
      found = { path: candidate, captions: /\ssubtitles\s/.test(filters) };
      return found;
    } catch {
      /* try the next one */
    }
  }
  found = { path: undefined, captions: false };
  return found;
}

/** The ffmpeg program on this machine, if there is one. */
export function findFfmpeg(): string | undefined {
  return probe().path;
}

export function run(program: string, args: string[], cwd: string): Promise<string | undefined> {
  return new Promise((done) => {
    execFile(program, args, { cwd, timeout: 10 * 60_000, maxBuffer: 16 * 1024 * 1024 }, (error, _stdout, stderr) => {
      done(error ? (String(stderr).trim().split("\n").slice(-3).join(" | ") || error.message).slice(0, 600) : undefined);
    });
  });
}

export const clock = (seconds: number): string => {
  const ms = Math.round(seconds * 1000);
  const pad = (n: number, width = 2): string => String(n).padStart(width, "0");
  return `${pad(Math.floor(ms / 3_600_000))}:${pad(Math.floor(ms / 60_000) % 60)}:${pad(Math.floor(ms / 1000) % 60)},${pad(ms % 1000, 3)}`;
};

/** Caption text is plain: nothing in it may read as markup to the subtitle renderer. */
export const plain = (text: string): string =>
  text
    .replace(/[{}\\<>]/g, " ")
    .split("\n")
    .map((line) => line.replace(/\s+/g, " ").trim().slice(0, 150))
    .filter(Boolean)
    .slice(0, 2)
    .join("\n");

export async function makeTimelapse(options: TimelapseOptions): Promise<TimelapseResult> {
  const frames = options.frames.filter((frame) => existsSync(frame.image));
  if (frames.length === 0) return { ok: false, reason: "there are no pictures to make a video from" };
  const tool = options.ffmpeg ? { path: options.ffmpeg, captions: probe().captions } : probe();
  if (!tool.path) return { ok: false, reason: "ffmpeg is not installed (set FFMPEG_PATH, or put ffmpeg on the PATH)" };

  const each = options.secondsPerFrame ?? 0.6;
  const last = options.holdLastSeconds ?? 2;
  const out = resolve(options.out);
  mkdirSync(dirname(out), { recursive: true });
  // ffmpeg reads its lists from a folder of its own, by plain file names, so no path has to be escaped inside a filter.
  const work = mkdtempSync(join(tmpdir(), "claire-timelapse-"));
  try {
    const quote = (path: string): string => `'${resolve(path).replace(/'/g, "'\\''")}'`;
    const list = ["ffconcat version 1.0"];
    const captions: string[] = [];
    let at = 0;
    frames.forEach((frame, i) => {
      const seconds = i === frames.length - 1 ? last : each;
      list.push(`file ${quote(frame.image)}`, `duration ${seconds}`);
      const text = plain(frame.caption ?? "");
      if (text) captions.push(`${captions.length + 1}\n${clock(at)} --> ${clock(at + seconds - 0.02)}\n${text}\n`);
      at += seconds;
    });
    // The list has to name the last picture twice, or its time is not kept.
    list.push(`file ${quote(frames.at(-1)!.image)}`);
    writeFileSync(join(work, "frames.txt"), `${list.join("\n")}\n`);
    writeFileSync(join(work, "captions.srt"), captions.join("\n"));

    // An even width and height, as H.264 needs, and a dark band under the page for the caption.
    const size = "scale=trunc(iw/2)*2:trunc(ih/2)*2";
    const band = "pad=iw:ih+64:0:0:color=0x16181d";
    const style = "FontName=DejaVu Sans,FontSize=7,PrimaryColour=&H00FFFFFF,OutlineColour=&H0016181D,BorderStyle=1,Outline=0,Shadow=0,Alignment=2,MarginV=3,MarginL=8,MarginR=8";
    const encode = ["-r", "10", "-c:v", "libx264", "-preset", "veryfast", "-crf", "30", "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-an", out];
    const input = ["-hide_banner", "-loglevel", "error", "-y", "-f", "concat", "-safe", "0", "-i", "frames.txt"];
    let withCaptions = tool.captions && captions.length > 0;
    let failed = withCaptions ? await run(tool.path, [...input, "-vf", `${size},${band},subtitles=captions.srt:force_style='${style}'`, ...encode], work) : "no captions";
    if (failed) {
      // Better a video without captions than none.
      withCaptions = false;
      failed = await run(tool.path, [...input, "-vf", size, ...encode], work);
    }
    if (failed) return { ok: false, reason: `ffmpeg failed: ${failed}` };
    return { ok: true, path: out, frames: frames.length, seconds: Math.round(at * 10) / 10, bytes: statSync(out).size, captions: withCaptions };
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

type TraceLine = { type?: string; n?: number; tool?: string; args?: Record<string, unknown>; ok?: boolean; note?: string; shot?: string; target?: string };

/** One browser step in a few words: what was done, to what, with what. */
export function describeStep(step: { tool?: string; args?: unknown; target?: string; ok?: boolean; note?: string }): string {
  const args = (step.args ?? {}) as Record<string, unknown>;
  const verb = (step.tool ?? "step").replace(/^browser_/, "");
  const where = step.target ?? (typeof args.ref === "string" ? args.ref : typeof args.x === "number" ? `(${args.x}, ${args.y})` : "");
  const short = (value: unknown, most = 70): string => {
    const text = String(value);
    return text.length > most ? `${text.slice(0, most)}...` : text;
  };
  let what = "";
  if (verb === "open") what = short(args.url, 90);
  else if (verb === "type") what = `"${short(args.text)}"${args.submit === true ? " + Enter" : ""}`;
  else if (verb === "select") what = `"${short(args.option)}"`;
  else if (verb === "press") what = short(args.key);
  else if (verb === "upload") what = short(args.file);
  else if (verb === "scroll") what = short(args.direction);
  else if (verb === "wait") what = `${short(args.seconds)} s`;
  else if (verb === "tabs") what = args.close !== undefined ? `close ${short(args.close)}` : args.switch_to !== undefined ? `switch to ${short(args.switch_to)}` : "list";
  const line = [verb, where, what && where ? `<- ${what}` : what].filter(Boolean).join(" ");
  return step.ok === false ? `${line}  (did not work${step.note ? `: ${short(step.note, 80)}` : ""})` : line;
}

/**
 * The frames of one session, from its folder: a picture for each browser
 * step that has one, captioned with the step. `title` goes in front of each
 * caption, to tell the sessions of one video apart.
 */
export function sessionFrames(stateDir: string, title = ""): TimelapseFrame[] {
  const path = join(stateDir, "trace.jsonl");
  if (!existsSync(path)) return [];
  const steps: TraceLine[] = [];
  for (const line of readFileSync(path, "utf8").split("\n")) {
    if (!line.trim()) continue;
    try {
      const event = JSON.parse(line) as TraceLine;
      if (event.type === "browser.step") steps.push(event);
    } catch {
      /* a line cut off by a crash */
    }
  }
  const total = steps.length;
  return steps
    .filter((step) => step.shot && existsSync(join(stateDir, step.shot)))
    .map((step) => ({ image: join(stateDir, step.shot!), caption: `${title ? `${title}  ·  ` : ""}step ${step.n} of ${total}\n${describeStep(step)}` }));
}

/**
 * A film of a browser, from a recording of its screen.
 *
 * A time-lapse (`timelapse.ts`) shows one picture for each browser action. A
 * film shows the browser the whole time: the page as it loaded, scrolled and
 * changed, and the waits between the actions. It is made from the videos a
 * browser records of its tabs (`BrowserOptions.recordDir`), cut to the parts
 * that are wanted, played at a chosen speed, with captions under the page.
 *
 * The result is H.264 in an MP4, as a time-lapse is. The work is done by
 * `ffmpeg`, found the same way.
 */
import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { clock, plain, probe, run } from "./timelapse.ts";

/** A line under the page for part of a clip. The times are seconds into the clip's video, at its own speed. */
export interface FilmCaption {
  from: number;
  to: number;
  /** Up to two short lines. */
  text: string;
}

export interface FilmClip {
  /** The recording: a video file, such as a tab's WebM. */
  video: string;
  /** Seconds into the video where the clip starts. Default 0. */
  from?: number;
  /** Seconds into the video where the clip ends. Default: its end. */
  to?: number;
  captions?: FilmCaption[];
}

export interface FilmOptions {
  clips: FilmClip[];
  /** Where the MP4 goes. */
  out: string;
  /** How many times faster than life it plays. Default 1. */
  speed?: number;
  /** The ffmpeg program to use. Default: the one at `FFMPEG_PATH`, then `ffmpeg` on the PATH. */
  ffmpeg?: string;
}

export type FilmResult = { ok: true; path: string; clips: number; seconds: number; bytes: number; captions: boolean } | { ok: false; reason: string };

const BAND = 64;
const DARK = "0x16181d";
const STYLE = "FontName=DejaVu Sans,FontSize=7,PrimaryColour=&H00FFFFFF,OutlineColour=&H0016181D,BorderStyle=1,Outline=0,Shadow=0,Alignment=2,MarginV=3,MarginL=8,MarginR=8";
const ENCODE = ["-r", "25", "-c:v", "libx264", "-preset", "veryfast", "-crf", "28", "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-an"];
const QUIET = ["-hide_banner", "-loglevel", "error", "-y"];

/** How long a video plays, in seconds. Undefined when it cannot be told. */
export function videoSeconds(path: string, ffmpeg?: string): number | undefined {
  const tool = ffmpeg ?? probe().path;
  if (!tool || !existsSync(path)) return undefined;
  // ffprobe comes with ffmpeg, beside it.
  const prober = basename(tool).startsWith("ffmpeg") ? join(dirname(tool), basename(tool).replace("ffmpeg", "ffprobe")) : "ffprobe";
  for (const program of [...new Set([prober, "ffprobe"])]) {
    try {
      const seconds = Number(execFileSync(program, ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", resolve(path)], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], timeout: 20_000 }).trim());
      if (Number.isFinite(seconds) && seconds > 0) return seconds;
    } catch {
      /* try the next one */
    }
  }
  return undefined;
}

const subtitles = (lines: Array<{ from: number; to: number; text: string }>): string =>
  lines
    .filter((line) => line.to > line.from && plain(line.text))
    .map((line, i) => `${i + 1}\n${clock(line.from)} --> ${clock(line.to)}\n${plain(line.text)}\n`)
    .join("\n");

/**
 * Make one film from clips of recordings, in the order given. A clip with
 * captions gets a dark band under the page for them, and so does every clip
 * of a film in which any clip has one, so the picture does not jump.
 */
export async function makeFilm(options: FilmOptions): Promise<FilmResult> {
  const clips = options.clips.filter((clip) => existsSync(clip.video) && (clip.to === undefined || clip.to > (clip.from ?? 0)));
  if (clips.length === 0) return { ok: false, reason: "there is no recording to make a video from" };
  const tool = options.ffmpeg ? { path: options.ffmpeg, captions: probe().captions } : probe();
  if (!tool.path) return { ok: false, reason: "ffmpeg is not installed (set FFMPEG_PATH, or put ffmpeg on the PATH)" };
  const speed = options.speed && options.speed > 0 ? options.speed : 1;
  const out = resolve(options.out);
  mkdirSync(dirname(out), { recursive: true });
  const work = mkdtempSync(join(tmpdir(), "claire-film-"));
  try {
    let banded = tool.captions && clips.some((clip) => clip.captions?.some((caption) => plain(caption.text)));
    const parts: string[] = [];
    for (const [i, clip] of clips.entries()) {
      const from = Math.max(0, clip.from ?? 0);
      // Captions move with the cut and the speed: a second of the recording is 1/speed seconds of the film.
      const text = banded ? subtitles((clip.captions ?? []).map((caption) => ({ from: Math.max(0, caption.from - from) / speed, to: Math.max(0, (clip.to === undefined ? caption.to : Math.min(caption.to, clip.to)) - from) / speed, text: caption.text }))) : "";
      writeFileSync(join(work, `captions-${i}.srt`), text);
      const cut = ["-ss", String(from), ...(clip.to === undefined ? [] : ["-to", String(clip.to)]), "-i", resolve(clip.video)];
      const size = "scale=trunc(iw/2)*2:trunc(ih/2)*2";
      const pace = `setpts=PTS/${speed}`;
      const band = `pad=iw:ih+${BAND}:0:0:color=${DARK}`;
      const part = `part-${i}.mp4`;
      let failed = banded ? await run(tool.path, [...QUIET, ...cut, "-vf", [pace, size, band, ...(text ? [`subtitles=captions-${i}.srt:force_style='${STYLE}'`] : [])].join(","), ...ENCODE, part], work) : "no captions";
      if (failed && banded && i === 0) {
        // Better a film without captions than none. Decided on the first clip, so every clip is the same size.
        banded = false;
      }
      if (failed) failed = await run(tool.path, [...QUIET, ...cut, "-vf", [pace, size, ...(banded ? [band] : [])].join(","), ...ENCODE, part], work);
      if (failed) return { ok: false, reason: `ffmpeg failed: ${failed}` };
      parts.push(part);
    }
    const draft = join(work, "film.mp4");
    if (parts.length === 1) renameSync(join(work, parts[0]!), draft);
    else {
      // The parts were encoded the same way and are the same size when they come from one browser, so they join as they are.
      writeFileSync(join(work, "parts.txt"), `ffconcat version 1.0\n${parts.map((part) => `file ${part}`).join("\n")}\n`);
      let failed = await run(tool.path, [...QUIET, "-f", "concat", "-safe", "0", "-i", "parts.txt", "-c", "copy", "-movflags", "+faststart", "film.mp4"], work);
      if (failed) failed = (await joinFilms({ films: parts.map((part) => ({ path: join(work, part) })), out: draft, ffmpeg: tool.path })).ok ? undefined : failed;
      if (failed) return { ok: false, reason: `ffmpeg failed: ${failed}` };
    }
    place(draft, out);
    const seconds = videoSeconds(out, tool.path) ?? 0;
    return { ok: true, path: out, clips: clips.length, seconds: Math.round(seconds * 10) / 10, bytes: statSync(out).size, captions: banded };
  } catch (error) {
    return { ok: false, reason: error instanceof Error ? error.message : String(error) };
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

/**
 * Put a finished file in its place. The work is done in the temporary folder, which can be on another disk
 * than the place (a data volume, say), and a rename does not cross disks. Then the file is copied to the
 * place's own folder under another name and renamed there, so the place never holds half a file.
 */
function place(from: string, to: string): void {
  try {
    renameSync(from, to);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "EXDEV") throw error;
    const part = `${to}.part-${process.pid}`;
    try {
      copyFileSync(from, part);
      renameSync(part, to);
    } finally {
      rmSync(part, { force: true });
    }
  }
}

export interface JoinOptions {
  /** Finished videos, in the order they play. `title` is a line above the picture for as long as that video plays. */
  films: Array<{ path: string; title?: string }>;
  out: string;
  ffmpeg?: string;
}

/**
 * Join finished videos into one. They need not be the same size: each is set
 * in the middle of a frame as large as the largest, on a dark ground. With
 * titles, a strip above the picture says which video is playing.
 */
export async function joinFilms(options: JoinOptions): Promise<FilmResult> {
  const tool = options.ffmpeg ? { path: options.ffmpeg, captions: probe().captions } : probe();
  if (!tool.path) return { ok: false, reason: "ffmpeg is not installed (set FFMPEG_PATH, or put ffmpeg on the PATH)" };
  const films = options.films.filter((film) => existsSync(film.path)).map((film) => ({ ...film, seconds: videoSeconds(film.path, tool.path), size: frameSize(film.path, tool.path!) }));
  const known = films.filter((film) => film.seconds !== undefined && film.size !== undefined);
  if (known.length === 0) return { ok: false, reason: "there is no video to join" };
  const out = resolve(options.out);
  mkdirSync(dirname(out), { recursive: true });
  const work = mkdtempSync(join(tmpdir(), "claire-join-"));
  try {
    const even = (n: number): number => Math.ceil(n / 2) * 2;
    const width = even(Math.max(...known.map((film) => film.size!.width)));
    const height = even(Math.max(...known.map((film) => film.size!.height)));
    const titled = tool.captions && known.some((film) => plain(film.title ?? ""));
    const strip = titled ? 40 : 0;
    let at = 0;
    const titles = subtitles(
      known.map((film) => {
        const line = { from: at, to: at + film.seconds! - 0.04, text: film.title ?? "" };
        at += film.seconds!;
        return line;
      }),
    );
    writeFileSync(join(work, "titles.srt"), titles);
    const inputs = known.flatMap((film) => ["-i", resolve(film.path)]);
    const fit = known.map((_, i) => `[${i}:v]scale=${width}:${height}:force_original_aspect_ratio=decrease,pad=${width}:${height}:(ow-iw)/2:(oh-ih)/2:color=${DARK},setsar=1,fps=25[v${i}]`);
    const joined = `${known.map((_, i) => `[v${i}]`).join("")}concat=n=${known.length}:v=1:a=0[all]`;
    const top = "FontName=DejaVu Sans,FontSize=8,PrimaryColour=&H00FFFFFF,OutlineColour=&H0016181D,BorderStyle=1,Outline=0,Shadow=0,Alignment=7,MarginV=4,MarginL=8,MarginR=8";
    const last = titled ? `[all]pad=iw:ih+${strip}:0:${strip}:color=${DARK},subtitles=titles.srt:force_style='${top}'[out]` : "[all]null[out]";
    writeFileSync(join(work, "graph.txt"), [...fit, joined, last].join(";\n"));
    const failed = await run(tool.path, [...QUIET, ...inputs, "-filter_complex_script", "graph.txt", "-map", "[out]", ...ENCODE, "film.mp4"], work);
    if (failed) return { ok: false, reason: `ffmpeg failed: ${failed}` };
    place(join(work, "film.mp4"), out);
    return { ok: true, path: out, clips: known.length, seconds: Math.round((videoSeconds(out, tool.path) ?? at) * 10) / 10, bytes: statSync(out).size, captions: titled };
  } catch (error) {
    return { ok: false, reason: error instanceof Error ? error.message : String(error) };
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

function frameSize(path: string, ffmpeg: string): { width: number; height: number } | undefined {
  const prober = basename(ffmpeg).startsWith("ffmpeg") ? join(dirname(ffmpeg), basename(ffmpeg).replace("ffmpeg", "ffprobe")) : "ffprobe";
  for (const program of [...new Set([prober, "ffprobe"])]) {
    try {
      const [width, height] = execFileSync(program, ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height", "-of", "csv=p=0:s=x", resolve(path)], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], timeout: 20_000 })
        .trim()
        .split("x")
        .map(Number);
      if (width && height) return { width, height };
    } catch {
      /* try the next one */
    }
  }
  return undefined;
}

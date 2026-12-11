/**
 * A copy of a page that research relied on, kept as a file.
 *
 * A finding is only as good as the page under it, and a page changes. So the
 * text of every page a finding quotes is saved as it was read, with where it
 * came from, when, and a hash of the text. The quote can then be checked
 * against the copy by code, now and at any later time, with no network.
 *
 * The file is plain text with a small header, so a person can read it and a
 * diff of two copies of the same page shows what the agency changed.
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

export interface SavedSource {
  /** Names the copy: made from the address, so the same page gets the same name. */
  id: string;
  url: string;
  host: string;
  title: string;
  /** When the page was read, ISO 8601. */
  fetchedAt: string;
  /** What read it: `local browser`, `firecrawl browser`. Left out in copies made before this was kept. */
  via?: string;
  /** SHA-256 of the text below the header. */
  sha256: string;
  /** Where the copy is, from the folder that holds `sources/`. */
  file: string;
  chars: number;
}

export const SOURCES_DIR = "sources";

const hash = (text: string): string => createHash("sha256").update(text).digest("hex");

/** A file name from an address: its host and path in plain letters, and a few characters of a hash so two addresses never share one. */
export function sourceId(url: string): string {
  const at = new URL(url);
  const words = `${at.hostname.replace(/^www\./, "")}${at.pathname}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
  return `${words}-${hash(at.href).slice(0, 8)}`;
}

/** Line ends made the same and trailing blanks dropped, so the hash does not turn on how a browser broke the lines. */
function tidy(text: string): string {
  return `${text
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((line) => line.replace(/[ \t ]+$/g, ""))
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim()}\n`;
}

const oneLine = (text: string): string => text.replace(/\s+/g, " ").trim();

/**
 * Keep a copy of a page under `dir/sources`. A copy is never written over:
 * the same page with the same text gives back the copy there is, and the
 * same page with other text (it changed, or it shows something new each
 * time) is kept beside it as `<id>-v2`. So a quote checked against a copy
 * stays checkable.
 */
export function writeSource(dir: string, page: { url: string; title: string; text: string }, fetchedAt: string, via?: string): SavedSource {
  const text = tidy(page.text);
  const sha256 = hash(text);
  const base = sourceId(page.url);
  let id = base;
  for (let n = 2; ; n++) {
    const there = readSource(dir, id);
    if (!there) break;
    if (there.meta.sha256 === sha256 && there.intact) return there.meta;
    id = `${base}-v${n}`;
  }
  const file = `${SOURCES_DIR}/${id}.md`;
  const meta: SavedSource = { id, url: page.url, host: new URL(page.url).hostname.toLowerCase(), title: oneLine(page.title), fetchedAt, ...(via ? { via: oneLine(via) } : {}), sha256, file, chars: text.length };
  mkdirSync(join(dir, SOURCES_DIR), { recursive: true });
  writeFileSync(join(dir, file), `---\nurl: ${meta.url}\ntitle: ${meta.title}\nfetched: ${meta.fetchedAt}\n${meta.via ? `via: ${meta.via}\n` : ""}sha256: ${meta.sha256}\n---\n${text}`);
  return meta;
}

/** The ids of every copy under `dir/sources`. */
export function listSources(dir: string): string[] {
  const folder = join(dir, SOURCES_DIR);
  if (!existsSync(folder)) return [];
  return readdirSync(folder)
    .filter((name) => name.endsWith(".md"))
    .map((name) => name.slice(0, -3))
    .sort();
}

/** Read a copy back. Undefined when there is none, or when the file is not one of ours. */
export function readSource(dir: string, id: string): { meta: SavedSource; text: string; intact: boolean } | undefined {
  const file = `${SOURCES_DIR}/${id}.md`;
  const path = join(dir, file);
  if (!/^[a-z0-9-]+$/.test(id) || !existsSync(path)) return undefined;
  const raw = readFileSync(path, "utf8");
  const found = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(raw);
  if (!found) return undefined;
  const header = new Map(found[1]!.split("\n").map((line) => [line.slice(0, line.indexOf(":")), line.slice(line.indexOf(":") + 1).trim()] as const));
  const text = found[2]!;
  const url = header.get("url") ?? "";
  let host = "";
  try {
    host = new URL(url).hostname.toLowerCase();
  } catch {
    return undefined;
  }
  const sha256 = header.get("sha256") ?? "";
  const via = header.get("via");
  return { meta: { id, url, host, title: header.get("title") ?? "", fetchedAt: header.get("fetched") ?? "", ...(via ? { via } : {}), sha256, file, chars: text.length }, text, intact: hash(text) === sha256 };
}

/**
 * Text made plain for comparing: every run of blanks is one space, and the
 * curly quotes, long dashes and odd spaces a page may use are their plain
 * forms. Letters keep their case, and nothing else is forgiven.
 */
export function plain(text: string): string {
  return text
    .replace(/[‘’‚′]/g, "'")
    .replace(/[“”„″]/g, '"')
    .replace(/[‐-―−]/g, "-")
    .replace(/[  -​ 　]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Whether `text` holds `quote`, word for word. */
export function holdsQuote(text: string, quote: string): boolean {
  const wanted = plain(quote);
  return wanted.length > 0 && plain(text).includes(wanted);
}

/** Whether a host is a government's own: its name ends in `.gov`. A flag for a reviewer, not a verdict. */
export function isGovernmentHost(host: string): boolean {
  return /(^|\.)gov$/.test(host.toLowerCase());
}

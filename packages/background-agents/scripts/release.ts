/**
 * Picks the next version of pi-background-agents and writes it down.
 *
 * The publish workflow runs this before it publishes. It is told the version
 * that npm has now, in PUBLISHED, and does one of three things:
 *
 *  - The version in package.json is above npm's. A person raised it, for a
 *    new feature or a breaking change. That version goes out as it is.
 *  - Otherwise the last number goes up by one: 1.0.0 becomes 1.0.1.
 *  - Nothing that ships has changed since the tag of npm's version. Then
 *    there is nothing to publish.
 *
 * It writes the version to package.json and an entry to CHANGELOG.md. A
 * section named "Unreleased" becomes the entry. With no such section, the
 * entry lists the subjects of the commits since the last version.
 *
 * It does not publish, commit or tag. The workflow does those.
 */
import { execFileSync } from "node:child_process";
import { appendFileSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const NAME = "pi-background-agents";

/** What ships, from the package folder. The workflow's `paths` list is the same. */
export const SHIPPED = ["src", "package.json", "tsconfig.build.json", "README.md", "SPEC.md", "LICENSE"];

type Version = [number, number, number];

export function parse(text: string): Version | undefined {
  const found = /^(\d+)\.(\d+)\.(\d+)$/.exec(text.trim());
  if (!found) return undefined;
  return [Number(found[1]), Number(found[2]), Number(found[3])];
}

function above(a: Version, b: Version): boolean {
  for (let i = 0; i < 3; i++) {
    if (a[i]! !== b[i]!) return a[i]! > b[i]!;
  }
  return false;
}

/**
 * The version to publish. `byHand` says a person set it in package.json, so
 * it goes out even when the check for changes finds none.
 */
export function nextVersion(local: string, published: string | undefined): { version: string; byHand: boolean } {
  const mine = parse(local);
  if (!mine) throw new Error(`The version in package.json is not three numbers: ${local}`);
  if (published === undefined || published === "") return { version: local, byHand: true };
  const theirs = parse(published);
  if (!theirs) throw new Error(`The version on npm is not three numbers: ${published}`);
  if (above(mine, theirs)) return { version: local, byHand: true };
  return { version: `${theirs[0]}.${theirs[1]}.${theirs[2] + 1}`, byHand: false };
}

/**
 * The changelog with an entry for the version. A changelog that has one
 * already comes back as it was.
 */
export function withEntry(changelog: string, version: string, day: string, changes: string[]): string {
  const escaped = version.replaceAll(".", "\\.");
  if (new RegExp(`^##\\s+\\[?${escaped}\\]?(\\s|$)`, "m").test(changelog)) return changelog;

  const heading = `## ${version} - ${day}`;
  const unreleased = /^##\s+\[?unreleased\]?[^\n]*$/im;
  if (unreleased.test(changelog)) return changelog.replace(unreleased, heading);

  const lines = changes.length > 0 ? changes.map((c) => `- ${c}`) : ["- No notes for this version."];
  const entry = `${heading}\n\n${lines.join("\n")}\n`;
  const first = changelog.search(/^##\s/m);
  if (first < 0) return `${changelog.trimEnd()}\n\n${entry}`;
  return `${changelog.slice(0, first)}${entry}\n${changelog.slice(first)}`;
}

/** package.json with the version set, and nothing else moved. */
export function withVersion(manifest: string, version: string): string {
  const line = /^(\s*"version":\s*")[^"]*(")/m;
  if (!line.test(manifest)) throw new Error("package.json has no version line.");
  return manifest.replace(line, `$1${version}$2`);
}

function git(cwd: string, args: string[]): { ok: boolean; out: string } {
  try {
    return { ok: true, out: execFileSync("git", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }) };
  } catch {
    return { ok: false, out: "" };
  }
}

function main(): void {
  const folder = join(dirname(fileURLToPath(import.meta.url)), "..");
  const manifestPath = join(folder, "package.json");
  const changelogPath = join(folder, "CHANGELOG.md");
  const manifest = readFileSync(manifestPath, "utf8");
  const local = (JSON.parse(manifest) as { version: string }).version;
  const published = (process.env.PUBLISHED ?? "").trim();
  const next = nextVersion(local, published);

  // Where the last version was cut: its tag, or failing that the commit the
  // push started from.
  const tag = `${NAME}@${published}`;
  const tagged = published !== "" && git(folder, ["rev-parse", "-q", "--verify", `refs/tags/${tag}`]).ok;
  const before = (process.env.BEFORE ?? "").trim();
  const pushed = /^[0-9a-f]{40}$/.test(before) && !/^0+$/.test(before) && git(folder, ["cat-file", "-e", `${before}^{commit}`]).ok;
  const base = tagged ? tag : pushed ? before : undefined;

  const out = (line: string): void => {
    console.log(line);
    if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `${line}\n`);
  };

  if (!next.byHand && tagged && git(folder, ["diff", "--quiet", tag, "HEAD", "--", ...SHIPPED]).ok) {
    out("publish=false");
    return;
  }

  const changes = base
    ? git(folder, ["log", "--no-merges", "--reverse", "--format=%s", `${base}..HEAD`, "--", ...SHIPPED])
        .out.split("\n")
        .map((s) => s.trim())
        .filter((s) => s !== "")
    : [];

  const day = new Date().toISOString().slice(0, 10);
  writeFileSync(manifestPath, withVersion(manifest, next.version));
  writeFileSync(changelogPath, withEntry(readFileSync(changelogPath, "utf8"), next.version, day, changes));
  out("publish=true");
  out(`version=${next.version}`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) main();

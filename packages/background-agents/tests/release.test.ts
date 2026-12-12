/**
 * The release script: which version goes out next, and what it writes to the
 * changelog and to package.json. The git and npm steps of the workflow are
 * not run here.
 */
import { describe, expect, it } from "vitest";
import { nextVersion, withEntry, withVersion } from "../scripts/release.ts";

describe("the next version", () => {
  it("raises the last number when package.json matches npm", () => {
    expect(nextVersion("1.0.0", "1.0.0")).toEqual({ version: "1.0.1", byHand: false });
    expect(nextVersion("1.2.9", "1.2.9")).toEqual({ version: "1.2.10", byHand: false });
  });

  it("raises npm's version when package.json is behind it", () => {
    expect(nextVersion("1.0.0", "1.0.4")).toEqual({ version: "1.0.5", byHand: false });
  });

  it("keeps a version a person set above npm's", () => {
    expect(nextVersion("1.1.0", "1.0.4")).toEqual({ version: "1.1.0", byHand: true });
    expect(nextVersion("2.0.0", "1.9.9")).toEqual({ version: "2.0.0", byHand: true });
    expect(nextVersion("1.0.10", "1.0.9")).toEqual({ version: "1.0.10", byHand: true });
  });

  it("keeps the version of a package npm does not have", () => {
    expect(nextVersion("1.0.0", "")).toEqual({ version: "1.0.0", byHand: true });
    expect(nextVersion("1.0.0", undefined)).toEqual({ version: "1.0.0", byHand: true });
  });

  it("refuses a version that is not three numbers", () => {
    expect(() => nextVersion("1.0.0-beta.1", "1.0.0")).toThrow(/package\.json/);
    expect(() => nextVersion("1.0.0", "0.0.0-stage")).toThrow(/npm/);
  });
});

describe("the changelog entry", () => {
  const log = "# Changelog\n\n## 1.0.0 - 2026-12-11\n\nFirst version.\n";

  it("lists the commits above the last entry", () => {
    expect(withEntry(log, "1.0.1", "2026-12-12", ["Fix one thing", "Fix another"])).toBe(
      "# Changelog\n\n## 1.0.1 - 2026-12-12\n\n- Fix one thing\n- Fix another\n\n## 1.0.0 - 2026-12-11\n\nFirst version.\n",
    );
  });

  it("says so when there are no commits to list", () => {
    expect(withEntry(log, "1.0.1", "2026-12-12", [])).toContain("## 1.0.1 - 2026-12-12\n\n- No notes for this version.\n");
  });

  it("turns an Unreleased section into the entry and keeps its text", () => {
    const written = "# Changelog\n\n## Unreleased\n\n- A new tool.\n\n## 1.0.0 - 2026-12-11\n\nFirst version.\n";
    expect(withEntry(written, "1.1.0", "2026-12-12", ["Add a tool"])).toBe(
      "# Changelog\n\n## 1.1.0 - 2026-12-12\n\n- A new tool.\n\n## 1.0.0 - 2026-12-11\n\nFirst version.\n",
    );
  });

  it("leaves a changelog that has the entry", () => {
    expect(withEntry(log, "1.0.0", "2026-12-12", ["Fix"])).toBe(log);
    const bracketed = "# Changelog\n\n## [1.1.0]\n\nText.\n";
    expect(withEntry(bracketed, "1.1.0", "2026-12-12", ["Fix"])).toBe(bracketed);
  });

  it("does not take 1.0.10 for 1.0.1", () => {
    const ten = "# Changelog\n\n## 1.0.10 - 2026-12-11\n\nText.\n";
    expect(withEntry(ten, "1.0.1", "2026-12-12", [])).toContain("## 1.0.1 - 2026-12-12");
  });

  it("writes headings the Pi gallery can read", () => {
    const heading = /##\s+\[?(\d+)\.(\d+)\.(\d+)\]?/;
    expect(heading.exec(withEntry(log, "1.0.1", "2026-12-12", []))?.slice(1)).toEqual(["1", "0", "1"]);
  });

  it("adds an entry to a changelog with none", () => {
    expect(withEntry("# Changelog\n", "1.0.0", "2026-12-12", ["Start"])).toBe("# Changelog\n\n## 1.0.0 - 2026-12-12\n\n- Start\n");
  });
});

describe("the version in package.json", () => {
  it("changes the version line and nothing else", () => {
    const manifest = '{\n  "name": "x",\n  "version": "1.0.0",\n  "dependencies": { "y": "1.0.0" }\n}\n';
    expect(withVersion(manifest, "1.0.1")).toBe('{\n  "name": "x",\n  "version": "1.0.1",\n  "dependencies": { "y": "1.0.0" }\n}\n');
  });

  it("refuses a manifest with no version", () => {
    expect(() => withVersion('{ "name": "x" }', "1.0.1")).toThrow(/version/);
  });
});

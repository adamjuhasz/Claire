/**
 * Deleting the agents of Pi sessions that are gone. Real folders in a
 * temporary place; the clock is passed in.
 */
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { noteSession, sweep } from "../src/pi/cleanup.ts";

const DAY = 24 * 60 * 60 * 1000;

/** A root with folders of agents, and a folder of Pi session files beside it. */
async function setup() {
  const base = mkdtempSync(join(tmpdir(), "pba-sweep-"));
  const root = join(base, "agents");
  const sessions = join(base, "sessions");
  mkdirSync(root);
  mkdirSync(sessions);
  /** A folder of agents for a session, whose file is there or not. */
  const add = async (name: string, file: "there" | "gone"): Promise<string> => {
    const sessionFile = join(sessions, `${name}.jsonl`);
    if (file === "there") writeFileSync(sessionFile, "{}\n");
    await noteSession(join(root, name), sessionFile);
    mkdirSync(join(root, name, "storage"));
    writeFileSync(join(root, name, "storage", "main.jsonl"), "{}\n");
    return sessionFile;
  };
  return { base, root, sessions, add, later: Date.now() + 2 * DAY };
}

describe("cleaning up after deleted sessions", () => {
  it("deletes the agents of a session whose file is gone, and keeps the rest", async () => {
    const { root, add, later } = await setup();
    await add("live", "there");
    await add("deleted", "gone");
    await add("open", "gone");
    expect(await sweep(root, "open", { now: later })).toEqual(["deleted"]);
    expect(existsSync(join(root, "deleted"))).toBe(false);
    expect(existsSync(join(root, "live", "storage", "main.jsonl"))).toBe(true);
    expect(existsSync(join(root, "open", "storage", "main.jsonl"))).toBe(true);
  });

  it("keeps a new session, which has a note before Pi has written its file", async () => {
    const { root, add } = await setup();
    await add("new", "gone");
    expect(await sweep(root, "open")).toEqual([]);
    expect(existsSync(join(root, "new"))).toBe(true);
  });

  it("keeps a folder with no note, or with one it cannot read", async () => {
    const { root, later } = await setup();
    mkdirSync(join(root, "old", "storage"), { recursive: true });
    mkdirSync(join(root, "broken"));
    writeFileSync(join(root, "broken", "session.json"), "not json");
    mkdirSync(join(root, "odd"));
    writeFileSync(join(root, "odd", "session.json"), JSON.stringify({ sessionFile: "relative/path.jsonl" }));
    expect(await sweep(root, "open", { now: later })).toEqual([]);
    expect(existsSync(join(root, "old"))).toBe(true);
    expect(existsSync(join(root, "broken"))).toBe(true);
    expect(existsSync(join(root, "odd"))).toBe(true);
  });

  it("keeps the agents when the folder the session file was in is gone too", async () => {
    const { root, sessions, add, later } = await setup();
    await add("away", "there");
    rmSync(sessions, { recursive: true });
    expect(await sweep(root, "open", { now: later })).toEqual([]);
    expect(existsSync(join(root, "away"))).toBe(true);
  });

  it("keeps the agents when the session file cannot be looked at", async () => {
    const { root, sessions, later } = await setup();
    // A path through a file fails with an error that is not "no such file", as a folder without permission does.
    writeFileSync(join(sessions, "blocked"), "x");
    await noteSession(join(root, "unsure"), join(sessions, "blocked", "session.jsonl"));
    expect(await sweep(root, "open", { now: later })).toEqual([]);
    expect(existsSync(join(root, "unsure"))).toBe(true);
  });

  it("does nothing when there is no folder of agents yet", async () => {
    const { base } = await setup();
    expect(await sweep(join(base, "none"), "open")).toEqual([]);
  });

  it("leaves a file that sits among the folders", async () => {
    const { root, later } = await setup();
    writeFileSync(join(root, "stray.txt"), "x");
    expect(await sweep(root, "open", { now: later })).toEqual([]);
    expect(existsSync(join(root, "stray.txt"))).toBe(true);
  });

  it("writes the note over an older one", async () => {
    const { root } = await setup();
    await noteSession(join(root, "s"), "/a/one.jsonl");
    await noteSession(join(root, "s"), "/a/two.jsonl");
    expect(JSON.parse(readFileSync(join(root, "s", "session.json"), "utf8"))).toEqual({ sessionFile: "/a/two.jsonl" });
  });
});

/**
 * Deletes the agents of Pi sessions that are gone.
 *
 * Each Pi session's agents live in a folder of their own. Pi knows nothing
 * of that folder, so when a person deletes a session in Pi the folder stays.
 * To find such folders, each one holds a note with the path of its session's
 * file. When a session starts, every other folder is looked at, and one whose
 * session file is gone is deleted.
 *
 * It errs on the side of keeping. A folder stays when:
 *
 *  - it has no note (version 1.0.0 wrote none; it gets one when its session
 *    is next opened);
 *  - its note is less than a day old. Pi writes a session's file only after
 *    the first answer, so a new session has a note before it has a file;
 *  - the folder its session file was in is gone too. That is what a drive
 *    that is not plugged in looks like.
 */
import { existsSync } from "node:fs";
import { mkdir, readdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import { dirname, isAbsolute, join } from "node:path";

const NOTE = "session.json";
const DAY = 24 * 60 * 60 * 1000;

/** Writes down which session file a folder of agents belongs to. */
export async function noteSession(folder: string, sessionFile: string): Promise<void> {
  await mkdir(folder, { recursive: true });
  await writeFile(join(folder, NOTE), `${JSON.stringify({ sessionFile })}\n`);
}

/**
 * Deletes the folders under `root` whose session file is gone. `keep` is the
 * folder of the session that is open. Returns the names of what it deleted.
 */
export async function sweep(root: string, keep: string, options: { now?: number; graceMs?: number } = {}): Promise<string[]> {
  const now = options.now ?? Date.now();
  const grace = options.graceMs ?? DAY;
  const removed: string[] = [];
  let names: string[];
  try {
    names = (await readdir(root, { withFileTypes: true })).filter((entry) => entry.isDirectory()).map((entry) => entry.name);
  } catch {
    return removed;
  }
  for (const name of names) {
    if (name === keep) continue;
    const folder = join(root, name);
    try {
      const note = join(folder, NOTE);
      if (now - (await stat(note)).mtimeMs < grace) continue;
      const { sessionFile } = JSON.parse(await readFile(note, "utf8")) as { sessionFile?: unknown };
      if (typeof sessionFile !== "string" || !isAbsolute(sessionFile)) continue;
      if (existsSync(sessionFile) || !existsSync(dirname(sessionFile))) continue;
      await rm(folder, { recursive: true, force: true });
      removed.push(name);
    } catch {
      // No note, or one that cannot be read: the folder stays.
    }
  }
  return removed;
}

#!/usr/bin/env tsx
/**
 * Checks every research cycle that is committed, with no network.
 *
 *   pnpm check:sources            every folder under rules/ that holds findings.jsonl
 *   pnpm check:sources <folder>   that folder, or the cycles below it
 *
 * For each: every saved page is whole (its text matches its hash), every
 * finding's quote is in its saved page, every figure's number is in its
 * quote, and every proposed record names a copy that holds its quote.
 */
import { existsSync, readdirSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { checkCycle } from "./cycle.ts";
import { FINDINGS_FILE } from "./tools.ts";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");

function cycles(dir: string): string[] {
  if (!existsSync(dir) || !statSync(dir).isDirectory()) return [];
  if (existsSync(join(dir, FINDINGS_FILE))) return [dir];
  return readdirSync(dir)
    .filter((name) => name !== "node_modules" && !name.startsWith("."))
    .flatMap((name) => cycles(join(dir, name)));
}

const start = resolve(process.argv[2] ?? join(root, "rules"));
const found = cycles(start);
let bad = 0;
for (const dir of found) {
  const problems = checkCycle(dir);
  bad += problems.length;
  console.log(`${problems.length === 0 ? "ok  " : "FAIL"} ${relative(root, dir) || dir}`);
  for (const problem of problems) console.log(`       ${problem}`);
}
if (found.length === 0) console.log(`No research cycle under ${relative(root, start) || start}.`);
else console.log(bad === 0 ? `Sources hold: ${found.length} cycle${found.length === 1 ? "" : "s"}, every quote is in its saved page.` : `${bad} problem${bad === 1 ? "" : "s"}.`);
process.exit(bad === 0 ? 0 : 1);

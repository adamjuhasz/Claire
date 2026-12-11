/** Writes RULES.md, the list of every figure and rule for a specialist to review. Run: pnpm --filter @claire/edd-rules ledger */
import { writeFileSync } from "node:fs";
import { ledgerMarkdown } from "@claire/leave-rules";
import { CALIFORNIA_SDI } from "../src/index.ts";

const path = new URL("../RULES.md", import.meta.url);
writeFileSync(path, ledgerMarkdown(CALIFORNIA_SDI, "pnpm --filter @claire/edd-rules ledger"));
console.log(`Wrote ${path.pathname}`);

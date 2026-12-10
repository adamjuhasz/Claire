#!/usr/bin/env node
/**
 * Keeps the workspace modular. Fails when a package reaches across a boundary.
 *
 * Layers, lowest first:  packages/*  <  gyms/*  <  apps/*
 *
 *   - packages/* may use other packages/* only.
 *   - gyms/* may use packages/* only (not other gyms, not apps).
 *   - apps/* may use packages/*, gyms/* and other apps/*, with one exception:
 *     the agent (`@claire/agent`) may use packages/* only. A gym holds the
 *     scenario answers and the grader, and the agent has to work the same
 *     against the real site, where neither exists.
 *   - Code names another workspace package by its package name, never by a
 *     relative path and never by a path inside it (`@claire/x/src/...`).
 *   - Every `@claire/*` import is declared in that package's package.json
 *     as `workspace:*`.
 *
 * Run: pnpm check:boundaries
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SCOPE = "@claire/";
const LAYERS = ["packages", "gyms", "apps"];
const MAY_USE = { packages: ["packages"], gyms: ["packages"], apps: ["packages", "gyms", "apps"] };
/** Packages held to a tighter rule than their layer. */
const MAY_USE_BY_NAME = { "@claire/agent": ["packages"] };
const SOURCE = /\.(ts|tsx|mts|cts|js|jsx|mjs|cjs)$/;
const SKIP_DIRS = new Set(["node_modules", "dist", "build", ".turbo"]);
const SPECIFIER = /(?:\bfrom\s*|\bimport\s*\(\s*|\bimport\s+|\brequire\s*\(\s*)(["'])([^"'\n]+)\1/g;

function workspaces() {
  const found = [];
  for (const layer of LAYERS) {
    const layerDir = join(root, layer);
    let names = [];
    try {
      names = readdirSync(layerDir);
    } catch {
      continue;
    }
    for (const name of names) {
      const dir = join(layerDir, name);
      let manifest;
      try {
        manifest = JSON.parse(readFileSync(join(dir, "package.json"), "utf8"));
      } catch {
        continue; // a folder with no package.json is not a workspace package
      }
      found.push({ layer, dir, name: manifest.name, manifest });
    }
  }
  return found;
}

function* sourceFiles(dir) {
  for (const entry of readdirSync(dir)) {
    if (SKIP_DIRS.has(entry)) continue;
    const path = join(dir, entry);
    const stat = statSync(path);
    if (stat.isDirectory()) yield* sourceFiles(path);
    else if (SOURCE.test(entry)) yield path;
  }
}

const all = workspaces();
const byName = new Map(all.map((w) => [w.name, w]));
const problems = [];

for (const ws of all) {
  const declared = { ...ws.manifest.dependencies, ...ws.manifest.devDependencies, ...ws.manifest.peerDependencies };
  const where = relative(root, ws.dir);

  if (!ws.name?.startsWith(SCOPE)) problems.push(`${where}: package name "${ws.name}" should start with ${SCOPE}`);

  for (const [dep, range] of Object.entries(declared)) {
    if (!dep.startsWith(SCOPE)) continue;
    const target = byName.get(dep);
    if (!target) {
      problems.push(`${where}: depends on ${dep}, which is not a package in this workspace`);
      continue;
    }
    if (!String(range).startsWith("workspace:")) problems.push(`${where}: ${dep} should be "workspace:*", not "${range}"`);
    const own = MAY_USE_BY_NAME[ws.name];
    if (own && !own.includes(target.layer)) {
      problems.push(`${where}: ${ws.name} may depend on ${own.join(", ")} only, not on ${target.layer}/* (${dep})`);
    } else if (!MAY_USE[ws.layer].includes(target.layer)) {
      problems.push(`${where}: ${ws.layer}/* may not depend on ${target.layer}/* (${dep})`);
    }
  }

  for (const file of sourceFiles(ws.dir)) {
    const text = readFileSync(file, "utf8");
    const at = relative(root, file);
    for (const match of text.matchAll(SPECIFIER)) {
      const spec = match[2];
      if (spec.startsWith(".")) {
        const target = resolve(dirname(file), spec);
        if (target !== ws.dir && !target.startsWith(ws.dir + sep)) {
          problems.push(`${at}: relative import "${spec}" leaves ${where}; import the package by name`);
        }
      } else if (spec.startsWith(SCOPE)) {
        const name = spec.split("/").slice(0, 2).join("/");
        if (name === ws.name) continue;
        if (spec !== name) problems.push(`${at}: "${spec}" reaches inside ${name}; import "${name}" itself`);
        if (!byName.has(name)) problems.push(`${at}: imports ${name}, which is not a package in this workspace`);
        else if (!(name in declared)) problems.push(`${at}: imports ${name}, but ${where}/package.json does not declare it`);
      }
    }
  }
}

if (problems.length > 0) {
  console.error(`Workspace boundary check failed (${problems.length}):\n`);
  for (const problem of [...new Set(problems)]) console.error(`  ${problem}`);
  process.exit(1);
}
console.log(`Workspace boundaries hold: ${all.map((w) => w.name).join(", ")}`);

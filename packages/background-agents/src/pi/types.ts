/**
 * Agent types as Pi packages keep them: one Markdown file per type, with
 * YAML frontmatter and the instructions as the body.
 *
 *   ---
 *   name: scout
 *   description: Finds where things are in a codebase. Read-only.
 *   tools: read, bash
 *   denyTools: write, edit
 *   model: anthropic/claude-haiku-4-5
 *   thinking: low
 *   context: fresh
 *   ---
 *   You find code. Answer with paths and line numbers.
 *
 * Files are read from `<agent dir>/agents` and, in a trusted project, from
 * `.pi/agents`. A project's type replaces a user's type of the same name.
 * Fields this package does not know are ignored, so a file written for
 * another agents package still loads.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";
import { parseFrontmatter } from "@earendil-works/pi-coding-agent";
import type { AgentType } from "../index.ts";

/** A type as its file gives it. The model is a name still to be matched against the models Pi has. */
export type FileType = Omit<AgentType, "model"> & { model?: string; path: string };

const NAME = /^[a-z][a-z0-9-]{0,30}$/;
const THINKING = ["off", "minimal", "low", "medium", "high", "xhigh"] as const;

/**
 * A list of names, from a YAML list or a line with commas. Undefined only when
 * the field is not there. A field that is there and empty is an empty list:
 * "no tools" must never read as "every tool".
 */
const list = (value: unknown): string[] | "not a list" | undefined => {
  if (value === undefined) return undefined;
  if (value === null) return [];
  const parts = typeof value === "string" ? value.split(",") : Array.isArray(value) ? value : undefined;
  if (!parts) return "not a list";
  return parts.flatMap((part) => (typeof part === "string" && part.trim() ? [part.trim()] : []));
};

/** Reads one file. A string is the reason the file is not a type. */
export function readAgentType(path: string, content: string): FileType | string {
  let parsed: { frontmatter: Record<string, unknown>; body: string };
  try {
    parsed = parseFrontmatter(content);
  } catch (error) {
    return `${path}: the frontmatter is not YAML (${error instanceof Error ? error.message : String(error)})`;
  }
  const { frontmatter: front, body } = parsed;
  const name = typeof front.name === "string" && front.name.trim() ? front.name.trim() : basename(path).replace(/\.md$/i, "");
  if (!NAME.test(name)) return `${path}: "${name}" cannot be a type's name. Use lower-case letters, digits and hyphens, starting with a letter.`;
  if (typeof front.description !== "string" || !front.description.trim()) return `${path}: a type needs a description.`;
  if (!body.trim()) return `${path}: a type needs instructions under its frontmatter.`;
  const thinking = THINKING.find((level) => level === front.thinking);
  if (front.thinking !== undefined && !thinking) return `${path}: thinking is one of ${THINKING.join(", ")}.`;
  if (front.context !== undefined && front.context !== "fresh" && front.context !== "fork") return `${path}: context is fresh or fork.`;
  const tools = list(front.tools);
  if (tools === "not a list") return `${path}: tools is a list of tool names.`;
  // A deny list that cannot be read stops the type from loading. Skipped, it would hand out what it was written to keep back.
  const denyTools = list(front.denyTools);
  if (denyTools === "not a list") return `${path}: denyTools is a list of tool names.`;
  return {
    name,
    description: front.description.trim().replace(/\s+/g, " "),
    instructions: body.trim(),
    ...(tools ? { tools } : {}),
    ...(denyTools && denyTools.length > 0 ? { denyTools } : {}),
    ...(typeof front.model === "string" && front.model.trim() ? { model: front.model.trim() } : {}),
    ...(thinking ? { thinking } : {}),
    ...(front.context === "fork" ? { context: "fork" as const } : {}),
    path,
  };
}

/** Reads every type in these folders. A later folder's type replaces an earlier one of the same name. */
export function loadAgentTypes(dirs: string[]): { types: FileType[]; ignored: string[] } {
  const types = new Map<string, FileType>();
  const ignored: string[] = [];
  for (const dir of dirs) {
    if (!existsSync(dir)) continue;
    let files: string[];
    try {
      files = readdirSync(dir).filter((file) => file.toLowerCase().endsWith(".md")).sort();
    } catch {
      continue;
    }
    for (const file of files) {
      const path = join(dir, file);
      let content: string;
      try {
        content = readFileSync(path, "utf8");
      } catch {
        continue;
      }
      const type = readAgentType(path, content);
      if (typeof type === "string") ignored.push(type);
      else types.set(type.name, type);
    }
  }
  return { types: [...types.values()], ignored };
}

/** The folders types are read from: the user's, then the project's if it is trusted. */
export const typeDirs = (agentDir: string, cwd: string, trusted: boolean): string[] => [join(agentDir, "agents"), ...(trusted ? [join(cwd, ".pi", "agents")] : [])];

/**
 * Reduce a rendered page to a comparable outline: one line per element or text
 * node, indented by depth, with the parts that change on every load or every
 * build taken out. Two pages with the same outline have the same DOM layout.
 *
 * Taken out:
 *  - style-scoping tokens (`c-name_name`, `lwc-<hash>`, and their `-host` forms),
 *    which differ per compiler build;
 *  - the per-load suffix the framework adds to ids (`email-input-1-7` -> `email-input-N`);
 *  - the random token in the dropdown's ids (`edd-label-kef6z9ic25i-12` -> `edd-label-T-N`);
 *  - Aura's `data-aura-rendered-by` render counters.
 */
import { parse, type HTMLElement, type Node } from "node-html-parser";

const SCOPE_TOKEN = /^(c-[a-z0-9]+_[a-z0-9]+|lwc-[a-z0-9]+)(-host)?$/i;
const ID_ATTRS = new Set(["id", "for", "aria-describedby", "aria-labelledby", "aria-controls", "aria-activedescendant", "aria-owns", "data-target", "data-bs-target", "href"]);
const DROPPED = new Set(["data-aura-rendered-by", "data-data-rendering-service-uid"]);
const VOID_TEXT = /^[\s ]*$/;

function stableId(value: string): string {
  return value
    .split(/\s+/)
    .map((v) =>
      v
        .replace(/^(#?edd-(?:label|combo|listbox|opt))-[a-z0-9]+-/i, "$1-T-")
        .replace(/(-\d+)+$/, "-N"),
    )
    .join(" ");
}

function line(el: HTMLElement): string {
  const attrs = Object.entries(el.attributes)
    .filter(([name]) => !SCOPE_TOKEN.test(name) && !DROPPED.has(name))
    .map(([name, value]) => {
      let v = value;
      if (ID_ATTRS.has(name) && !(name === "href" && !v.startsWith("#"))) v = stableId(v);
      if (name === "class") v = v.split(/\s+/).filter(Boolean).join(" ");
      return v === "" ? name : `${name}="${v.replace(/\s+/g, " ").trim()}"`;
    })
    .sort();
  return [el.rawTagName.toLowerCase(), ...attrs].join(" ");
}

function walk(node: Node, depth: number, out: string[], skip: (el: HTMLElement) => boolean): void {
  if (node.nodeType === 3) {
    const text = node.text;
    if (!VOID_TEXT.test(text)) out.push(`${"  ".repeat(depth)}"${text.replace(/[\s ]+/g, " ").trim()}"`);
    return;
  }
  if (node.nodeType !== 1) return;
  const el = node as HTMLElement;
  if (skip(el)) return;
  out.push("  ".repeat(depth) + line(el));
  for (const child of el.childNodes) walk(child, depth + 1, out, skip);
}

/** Outline of the first element matching `root` in `html`. */
export function skeleton(html: string, root: string, skip: (el: HTMLElement) => boolean = () => false): string[] {
  const doc = parse(html, { comment: false, blockTextElements: { script: false, style: false, noscript: false } });
  const el = doc.querySelector(root);
  if (!el) throw new Error(`no ${root} in page`);
  const out: string[] = [];
  walk(el, 0, out, skip);
  return out;
}

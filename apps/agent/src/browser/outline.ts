/**
 * Turns a Chrome DevTools DOM snapshot into the two text views of a page: a
 * trimmed DOM outline, and the list of things a person could click or fill.
 *
 * The snapshot comes from the browser's own tree, so it holds what is really
 * on the page: shadow roots, and content that page scripts hide from
 * `querySelectorAll` (Salesforce's synthetic shadow does that).
 *
 * Every element that can be acted on carries a ref, `e<backendNodeId>`. The
 * id stays the same for as long as the element lives, so a ref from an older
 * view still works if the page did not replace the element.
 */

/** The parts of `DOMSnapshot.captureSnapshot` this file reads. */
export interface DomSnapshot {
  documents: SnapshotDocument[];
  strings: string[];
}

interface RareString {
  index: number[];
  value: number[];
}
interface RareFlag {
  index: number[];
}

interface SnapshotDocument {
  scrollOffsetX?: number;
  scrollOffsetY?: number;
  nodes: {
    parentIndex?: number[];
    nodeType?: number[];
    nodeName?: number[];
    nodeValue?: number[];
    backendNodeId?: number[];
    attributes?: number[][];
    inputValue?: RareString;
    textValue?: RareString;
    inputChecked?: RareFlag;
    optionSelected?: RareFlag;
    contentDocumentIndex?: RareString;
    pseudoType?: RareString;
    isClickable?: RareFlag;
  };
  layout: {
    nodeIndex: number[];
    styles: number[][];
    bounds: number[][];
  };
}

/** The computed styles the snapshot is taken with, in this order. */
export const SNAPSHOT_STYLES = ["display", "visibility", "opacity", "cursor"] as const;

export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** One element a person could act on. */
export interface Actionable {
  ref: string;
  backendNodeId: number;
  tag: string;
  /** Short words for it: its text, label, value or placeholder. */
  label: string;
  /** Where it is in the viewport. */
  box: Box;
}

export interface Outline {
  /** The DOM view. */
  text: string;
  /** Everything with a ref, in document order. */
  actionables: Actionable[];
  /** How far the page is scrolled, in CSS pixels. */
  scroll: { x: number; y: number };
}

const SKIP_TAGS = new Set(["script", "style", "noscript", "template", "head", "link", "meta", "base", "br", "wbr", "source", "track", "param"]);
/** Containers that say nothing by themselves. Dropped unless they carry an id, a role or a ref. */
const GENERIC_TAGS = new Set(["div", "span", "tbody", "thead", "tfoot", "center", "font", "b", "i", "u", "em", "strong", "small", "bdi", "bdo", "abbr"]);
/** Tags whose text stays on the parent's line. */
const INLINE_TEXT_TAGS = new Set(["b", "i", "u", "em", "strong", "small", "span", "abbr", "bdi", "bdo", "font", "sup", "sub", "mark", "code"]);
const NATIVE_CONTROLS = new Set(["a", "button", "input", "select", "textarea", "summary", "option"]);
const ACTION_ROLES = new Set([
  "button",
  "link",
  "checkbox",
  "radio",
  "tab",
  "menuitem",
  "menuitemcheckbox",
  "menuitemradio",
  "option",
  "combobox",
  "listbox",
  "switch",
  "textbox",
  "searchbox",
  "slider",
  "spinbutton",
  "treeitem",
]);
/** Set on a file field by the driver while a snapshot is taken: the names of the files it holds. */
export const FILE_ATTRIBUTE = "chosen-file";

const SHOWN_ATTRIBUTES = [
  FILE_ATTRIBUTE,
  "id",
  "name",
  "type",
  "role",
  "href",
  "for",
  "placeholder",
  "title",
  "alt",
  "aria-label",
  "aria-expanded",
  "aria-selected",
  "aria-checked",
  "aria-invalid",
  "aria-required",
  "aria-disabled",
  "aria-current",
  "maxlength",
  "colspan",
  "rowspan",
  "scope",
  "data-id",
  "data-value",
];
const BOOLEAN_ATTRIBUTES = ["disabled", "readonly", "required", "multiple", "open"];
const MAX_ATTRIBUTE = 140;
const MAX_OPTIONS_TEXT = 1600;
const MAX_OUTLINE = 70_000;

function squeeze(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

function clip(text: string, max: number): string {
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

function quote(text: string): string {
  return `"${text.replace(/"/g, "'")}"`;
}

function rareStrings(rare: RareString | undefined, strings: string[]): Map<number, string> {
  const out = new Map<number, string>();
  if (!rare) return out;
  rare.index.forEach((nodeIndex, i) => out.set(nodeIndex, strings[rare.value[i] ?? -1] ?? ""));
  return out;
}

function rareFlags(rare: RareFlag | undefined): Set<number> {
  return new Set(rare?.index ?? []);
}

/** Build the DOM view and the list of actionable elements from one snapshot. */
export function buildOutline(snapshot: DomSnapshot, viewport: { width: number; height: number }): Outline {
  const strings = snapshot.strings;
  const lines: string[] = [];
  const actionables: Actionable[] = [];
  const main = snapshot.documents[0];
  if (!main) return { text: "(empty page)", actionables, scroll: { x: 0, y: 0 } };
  const scroll = { x: main.scrollOffsetX ?? 0, y: main.scrollOffsetY ?? 0 };

  const renderDocument = (docIndex: number, depth: number, offset: { x: number; y: number }): void => {
    const doc = snapshot.documents[docIndex];
    if (!doc) return;
    const nodes = doc.nodes;
    const count = nodes.nodeName?.length ?? 0;
    const parent = nodes.parentIndex ?? [];
    const children: number[][] = Array.from({ length: count }, () => []);
    for (let i = 0; i < count; i++) {
      const p = parent[i];
      if (p !== undefined && p >= 0) children[p]?.push(i);
    }
    const layoutOf = new Map<number, number>();
    doc.layout.nodeIndex.forEach((nodeIndex, li) => {
      if (!layoutOf.has(nodeIndex)) layoutOf.set(nodeIndex, li);
    });
    // What a field holds now, not what its markup began with. The browser gives an input's value and a textarea's text apart.
    const inputValue = new Map([...rareStrings(nodes.inputValue, strings), ...rareStrings(nodes.textValue, strings)]);
    const checked = rareFlags(nodes.inputChecked);
    const selected = rareFlags(nodes.optionSelected);
    const clickable = rareFlags(nodes.isClickable);
    const pseudo = rareStrings(nodes.pseudoType, strings);
    const frames = new Map<number, number>();
    nodes.contentDocumentIndex?.index.forEach((nodeIndex, i) => frames.set(nodeIndex, nodes.contentDocumentIndex!.value[i] ?? -1));

    const tagOf = (i: number): string => (strings[nodes.nodeName?.[i] ?? -1] ?? "").toLowerCase();
    const typeOf = (i: number): number => nodes.nodeType?.[i] ?? 0;
    const attributesOf = (i: number): Map<string, string> => {
      const out = new Map<string, string>();
      const flat = nodes.attributes?.[i] ?? [];
      for (let k = 0; k + 1 < flat.length; k += 2) out.set((strings[flat[k]!] ?? "").toLowerCase(), strings[flat[k + 1]!] ?? "");
      return out;
    };
    const styleOf = (i: number, name: (typeof SNAPSHOT_STYLES)[number]): string => {
      const li = layoutOf.get(i);
      if (li === undefined) return "";
      return strings[doc.layout.styles[li]?.[SNAPSHOT_STYLES.indexOf(name)] ?? -1] ?? "";
    };
    const boxOf = (i: number): Box | undefined => {
      const li = layoutOf.get(i);
      const b = li === undefined ? undefined : doc.layout.bounds[li];
      if (!b || b.length < 4) return undefined;
      return { x: b[0]! + offset.x - scroll.x, y: b[1]! + offset.y - scroll.y, width: b[2]!, height: b[3]! };
    };
    const hidden = (i: number): boolean => styleOf(i, "visibility") === "hidden" || styleOf(i, "visibility") === "collapse";

    /** Text a person can read in this subtree, in order. */
    const textMemo = new Map<number, string>();
    const subtreeText = (i: number): string => {
      const known = textMemo.get(i);
      if (known !== undefined) return known;
      let out = "";
      if (typeOf(i) === 3) {
        out = layoutOf.has(i) && !hidden(i) ? (strings[nodes.nodeValue?.[i] ?? -1] ?? "") : "";
      } else if (typeOf(i) === 1 && SKIP_TAGS.has(tagOf(i))) {
        out = "";
      } else if (!pseudo.has(i)) {
        out = (children[i] ?? []).map(subtreeText).join(" ");
      }
      textMemo.set(i, out);
      return out;
    };

    const isNativeControl = (i: number, attrs: Map<string, string>): boolean => {
      const tag = tagOf(i);
      if (!NATIVE_CONTROLS.has(tag)) return false;
      if (tag === "a") return attrs.has("href") || clickable.has(i);
      if (tag === "input") return (attrs.get("type") ?? "text").toLowerCase() !== "hidden";
      if (tag === "option") return false; // chosen through its list
      return true;
    };

    /** True when the element or something inside it takes an action. */
    const actionMemo = new Map<number, boolean>();
    const holdsAction = (i: number): boolean => {
      const known = actionMemo.get(i);
      if (known !== undefined) return known;
      let out = false;
      if (typeOf(i) === 1) {
        const attrs = attributesOf(i);
        out = isNativeControl(i, attrs) || ACTION_ROLES.has((attrs.get("role") ?? "").toLowerCase());
      }
      if (!out) out = (children[i] ?? []).some(holdsAction);
      actionMemo.set(i, out);
      return out;
    };

    const isActionable = (i: number, attrs: Map<string, string>): boolean => {
      if (!layoutOf.has(i) && tagOf(i) !== "option") return false;
      if (hidden(i)) return false;
      if (isNativeControl(i, attrs)) return true;
      if (ACTION_ROLES.has((attrs.get("role") ?? "").toLowerCase())) return true;
      if (attrs.get("contenteditable") === "true" || attrs.get("contenteditable") === "") return true;
      // A click handler on a container often serves the controls inside it. Mark only the innermost.
      if (clickable.has(i)) return !(children[i] ?? []).some(holdsAction);
      if (attrs.has("tabindex") && Number(attrs.get("tabindex")) >= 0) return !(children[i] ?? []).some(holdsAction);
      return false;
    };

    const labelFor = (i: number, attrs: Map<string, string>): string => {
      const tag = tagOf(i);
      const parts = [
        attrs.get("aria-label"),
        squeeze(subtreeText(i)),
        tag === "input" || tag === "textarea" ? (attrs.get("type") === "password" ? "" : inputValue.get(i)) : undefined,
        attrs.get("value"),
        attrs.get("placeholder"),
        attrs.get("title"),
        attrs.get("alt"),
        attrs.get("name"),
        attrs.get("id"),
      ];
      return clip(parts.find((p) => p !== undefined && p !== "") ?? "", 60);
    };

    const describe = (i: number, attrs: Map<string, string>, ref: string | undefined): string => {
      const tag = tagOf(i);
      const parts: string[] = [tag];
      if (ref) parts.push(`[${ref}]`);
      for (const name of SHOWN_ATTRIBUTES) {
        const value = attrs.get(name);
        if (value === undefined || value === "") continue;
        parts.push(`${name}=${quote(clip(squeeze(value), MAX_ATTRIBUTE))}`);
      }
      const classes = squeeze(attrs.get("class") ?? "");
      if (classes) parts.push(`class=${quote(clip(classes.split(" ").slice(0, 4).join(" "), 80))}`);
      for (const name of BOOLEAN_ATTRIBUTES) if (attrs.has(name)) parts.push(name);
      if (tag === "input" || tag === "textarea") {
        const type = (attrs.get("type") ?? "text").toLowerCase();
        if (type === "checkbox" || type === "radio") {
          if (checked.has(i)) parts.push("checked");
          const value = attrs.get("value");
          if (value) parts.push(`value=${quote(clip(value, MAX_ATTRIBUTE))}`);
        } else if (type === "password") {
          const length = (inputValue.get(i) ?? "").length;
          parts.push(`value=${quote("•".repeat(Math.min(length, 24)))}`);
        } else if (type !== "file") {
          parts.push(`value=${quote(clip(inputValue.get(i) ?? attrs.get("value") ?? "", MAX_ATTRIBUTE))}`);
        }
      }
      return parts.join(" ");
    };

    const optionsLine = (i: number): string => {
      const items: string[] = [];
      const walk = (n: number): void => {
        for (const child of children[n] ?? []) {
          if (tagOf(child) === "option") {
            const text = squeeze((children[child] ?? []).map((t) => strings[nodes.nodeValue?.[t] ?? -1] ?? "").join(" "));
            const value = attributesOf(child).get("value");
            const shown = value !== undefined && value !== text && text !== "" ? `${quote(text)} (value ${quote(value)})` : quote(text || value || "");
            items.push(selected.has(child) ? `>${shown}<` : shown);
          } else if (tagOf(child) === "optgroup") {
            walk(child);
          }
        }
      };
      walk(i);
      let text = items.join(" | ");
      if (text.length > MAX_OPTIONS_TEXT) {
        const chosen = items.find((item) => item.startsWith(">"));
        text = `${clip(text, MAX_OPTIONS_TEXT)} (${items.length} options in all${chosen ? `; chosen ${chosen}` : ""})`;
      }
      return `options (the chosen one is in > <): ${text}`;
    };

    const pad = (level: number): string => "  ".repeat(level);

    const render = (i: number, level: number): void => {
      if (lines.length > 6000) return;
      const type = typeOf(i);
      if (type === 3) {
        const text = squeeze(subtreeText(i));
        if (text) lines.push(`${pad(level)}${text}`);
        return;
      }
      if (type === 9 || type === 11) {
        for (const child of children[i] ?? []) render(child, level);
        return;
      }
      if (type !== 1 || pseudo.has(i)) return;
      const tag = tagOf(i);
      if (SKIP_TAGS.has(tag)) return;
      if (hidden(i) && !(children[i] ?? []).some((c) => layoutOf.has(c) && !hidden(c))) {
        // A hidden element can still hold visible children (visibility is per element).
        for (const child of children[i] ?? []) if (typeOf(child) === 1) render(child, level);
        return;
      }
      const attrs = attributesOf(i);
      if (tag === "input" && (attrs.get("type") ?? "").toLowerCase() === "hidden") return;

      const frameDoc = frames.get(i);
      if (frameDoc !== undefined && frameDoc >= 0) {
        const box = boxOf(i);
        lines.push(`${pad(level)}<${describe(i, attrs, undefined)}> (content of the frame follows)`);
        renderDocument(frameDoc, level + 1, { x: (box?.x ?? 0) + scroll.x, y: (box?.y ?? 0) + scroll.y });
        return;
      }

      const rendered = layoutOf.has(i);
      const kids = children[i] ?? [];
      if (tag === "svg") {
        const name = attrs.get("aria-label") ?? attrs.get("title");
        if (rendered && name) lines.push(`${pad(level)}<svg aria-label=${quote(name)}>`);
        return;
      }

      const actionable = isActionable(i, attrs);
      let ref: string | undefined;
      if (actionable) {
        const backendNodeId = nodes.backendNodeId?.[i];
        const box = boxOf(i);
        if (backendNodeId !== undefined) {
          ref = `e${backendNodeId}`;
          actionables.push({ ref, backendNodeId, tag, label: labelFor(i, attrs), box: box ?? { x: 0, y: 0, width: 0, height: 0 } });
        }
      }

      const keep = ref !== undefined || !GENERIC_TAGS.has(tag) || attrs.has("id") || attrs.has("role") || attrs.has("aria-label");
      if (!rendered && !ref) {
        // Not drawn itself (display: contents, or display: none). Children that are drawn still show.
        for (const child of kids) render(child, level);
        return;
      }
      if (!keep) {
        for (const child of kids) render(child, level);
        return;
      }

      if (tag === "select") {
        lines.push(`${pad(level)}<${describe(i, attrs, ref)}>`);
        lines.push(`${pad(level + 1)}${optionsLine(i)}`);
        return;
      }
      if (tag === "img") {
        if (attrs.get("alt") || ref) lines.push(`${pad(level)}<${describe(i, attrs, ref)}>`);
        return;
      }

      const simple = kids.every((c) => typeOf(c) === 3 || pseudo.has(c) || (typeOf(c) === 1 && INLINE_TEXT_TAGS.has(tagOf(c)) && !holdsAction(c) && !attributesOf(c).has("id")));
      if (simple) {
        const text = squeeze(subtreeText(i));
        if (!text && !ref && !attrs.has("id") && GENERIC_TAGS.has(tag)) return;
        lines.push(text ? `${pad(level)}<${describe(i, attrs, ref)}>${text}</${tag}>` : `${pad(level)}<${describe(i, attrs, ref)}>`);
        return;
      }
      const at = lines.length;
      lines.push(`${pad(level)}<${describe(i, attrs, ref)}>`);
      for (const child of kids) render(child, level + 1);
      // A kept container that turned out empty says nothing.
      if (lines.length === at + 1 && !ref && GENERIC_TAGS.has(tag)) lines.pop();
    };

    const roots: number[] = [];
    for (let i = 0; i < count; i++) if ((parent[i] ?? -1) < 0) roots.push(i);
    for (const root of roots) render(root, depth);
  };

  renderDocument(0, 0, { x: 0, y: 0 });
  let text = lines.join("\n");
  if (text.length > MAX_OUTLINE) text = `${text.slice(0, MAX_OUTLINE)}\n… (the page goes on; ${text.length - MAX_OUTLINE} more characters cut)`;
  void viewport;
  return { text: text || "(the page shows nothing)", actionables, scroll };
}

/** The actionable elements whose box lies at least partly inside the viewport. */
export function inViewport(actionables: Actionable[], viewport: { width: number; height: number }): Actionable[] {
  return actionables.filter((a) => a.box.width > 1 && a.box.height > 1 && a.box.x < viewport.width && a.box.y < viewport.height && a.box.x + a.box.width > 0 && a.box.y + a.box.height > 0);
}

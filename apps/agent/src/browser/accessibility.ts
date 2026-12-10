/**
 * Turns Chrome's accessibility tree into the accessibility view of a page:
 * one line per thing a screen reader would announce, with its role, its name
 * and its state. Controls carry the same refs as the DOM view
 * (`e<backendNodeId>`), so actions work the same way under every view.
 */

/** The parts of an `Accessibility.getFullAXTree` node this file reads. */
export interface AxNode {
  nodeId: string;
  ignored?: boolean;
  role?: { value?: unknown };
  name?: { value?: unknown };
  value?: { value?: unknown };
  description?: { value?: unknown };
  properties?: Array<{ name: string; value?: { value?: unknown } }>;
  childIds?: string[];
  parentId?: string;
  backendDOMNodeId?: number;
}

const PASS_THROUGH = new Set(["none", "generic", "presentation", "InlineTextBox", "LineBreak", "ListMarker", "LayoutTable", "LayoutTableRow", "LayoutTableCell", "IframePresentational", "Ignored"]);
const CONTROL_ROLES = new Set([
  "button",
  "link",
  "textbox",
  "searchbox",
  "combobox",
  "listbox",
  "option",
  "checkbox",
  "radio",
  "switch",
  "slider",
  "spinbutton",
  "tab",
  "menuitem",
  "menuitemcheckbox",
  "menuitemradio",
  "treeitem",
  "MenuListOption",
  "PopUpButton",
  "DisclosureTriangle",
]);
const SHOWN_STATES = ["level", "checked", "selected", "expanded", "pressed", "disabled", "required", "invalid", "readonly", "multiline", "haspopup"];
const MAX_TEXT = 70_000;

function text(value: unknown): string {
  return typeof value === "string" ? value.replace(/\s+/g, " ").trim() : value === undefined || value === null ? "" : String(value);
}

function quote(value: string): string {
  return `"${value.replace(/"/g, "'")}"`;
}

export interface AccessibilityView {
  text: string;
  /** Backend node ids of the lines that carry a ref. */
  refs: number[];
}

export function buildAccessibilityView(nodes: AxNode[]): AccessibilityView {
  const byId = new Map(nodes.map((n) => [n.nodeId, n]));
  const root = nodes.find((n) => n.parentId === undefined) ?? nodes[0];
  const lines: string[] = [];
  const refs: number[] = [];
  if (!root) return { text: "(empty page)", refs };

  const roleOf = (n: AxNode): string => text(n.role?.value);
  const kids = (n: AxNode): AxNode[] => (n.childIds ?? []).map((id) => byId.get(id)).filter((c): c is AxNode => c !== undefined);
  const property = (n: AxNode, name: string): unknown => n.properties?.find((p) => p.name === name)?.value?.value;

  /** The plain text under a node, as a reader would hear it. */
  const spoken = (n: AxNode): string => {
    if (roleOf(n) === "StaticText") return text(n.name?.value);
    if (roleOf(n) === "InlineTextBox") return "";
    return kids(n).map(spoken).filter(Boolean).join(" ");
  };
  const holdsControl = (n: AxNode): boolean => kids(n).some((c) => (!c.ignored && CONTROL_ROLES.has(roleOf(c))) || holdsControl(c));

  const render = (n: AxNode, depth: number, skipText: boolean): void => {
    if (lines.length > 6000) return;
    const role = roleOf(n);
    if (n.ignored || PASS_THROUGH.has(role)) {
      for (const child of kids(n)) render(child, depth, skipText);
      return;
    }
    const pad = "  ".repeat(depth);
    const name = text(n.name?.value);
    if (role === "StaticText") {
      if (!skipText && name) lines.push(`${pad}- text: ${name}`);
      return;
    }
    const parts = [`- ${role === "RootWebArea" ? "document" : role}`];
    if (name) parts.push(quote(name));
    const isControl = CONTROL_ROLES.has(role) || (property(n, "focusable") === true && role !== "RootWebArea");
    if (isControl && n.backendDOMNodeId !== undefined) {
      parts.push(`[ref=e${n.backendDOMNodeId}]`);
      refs.push(n.backendDOMNodeId);
    }
    for (const state of SHOWN_STATES) {
      const value = property(n, state);
      if (value === undefined || value === false || value === "false" || value === "") continue;
      parts.push(value === true || value === "true" ? `[${state}]` : `[${state}=${text(value)}]`);
    }
    const value = text(n.value?.value);
    if (value && value !== name) parts.push(`value=${quote(value)}`);
    const url = text(property(n, "url"));
    if (role === "link" && url) parts.push(`url=${quote(url.length > 140 ? `${url.slice(0, 139)}…` : url)}`);
    const description = text(n.description?.value);
    if (description && description !== name) parts.push(`description=${quote(description)}`);

    const sameAsName = name !== "" && spoken(n).replace(/\s+/g, " ").trim() === name;
    lines.push(pad + parts.join(" "));
    if (sameAsName && !holdsControl(n)) return;
    for (const child of kids(n)) render(child, depth + 1, sameAsName);
  };

  render(root, 0, false);
  let out = lines.join("\n");
  if (out.length > MAX_TEXT) out = `${out.slice(0, MAX_TEXT)}\n… (the page goes on; ${out.length - MAX_TEXT} more characters cut)`;
  return { text: out, refs };
}

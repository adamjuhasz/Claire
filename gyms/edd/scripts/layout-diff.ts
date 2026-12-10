/**
 * Compare how the gym lays out a myEDD page with a saved copy of the live page.
 *
 * The saved copy is a Safari .webarchive unpacked by scripts/unpack-webarchive.py:
 * the page's final DOM with every script removed, plus the stylesheets and fonts it
 * loaded. This tool rebuilds that DOM node by node in an empty page, with every
 * request answered from the unpacked folder (anything else is refused, so nothing
 * reaches the live site and none of its code runs). It then renders the gym's page
 * with the same fonts, walks both trees under a root selector in document order,
 * and reports each element whose box or key computed styles differ.
 *
 *   tsx scripts/layout-diff.ts <unpacked dir> <gym path> <root selector> [out dir]
 *
 * Archives hold real account details, so they and their unpacked folders stay out
 * of the repository.
 */
import { serve } from "@hono/node-server";
import { createRequire } from "node:module";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { createApp, EpisodeStore } from "../src/index.ts";

const args = process.argv.slice(2);
if (args.length < 3) {
  console.error("usage: tsx scripts/layout-diff.ts <unpacked dir> <gym path> <root selector> [out dir]");
  process.exit(2);
}
const [dir, gymPath, rootSel, out] = args as [string, string, string, string | undefined];

type Saved = { file: string; mime: string };
const index = JSON.parse(readFileSync(join(dir, "index.json"), "utf8")) as { url: string; resources: Record<string, Saved> };
const LIVE = new URL(index.url).origin;
const REF = "http://reference.invalid";
const noQuery = (u: string): string => u.split("?")[0] ?? u;
const byPath = new Map(Object.entries(index.resources).map(([u, s]) => [noQuery(u), s]));

function saved(url: string): { body: Buffer; contentType: string } | undefined {
  const live = url.startsWith(REF) ? LIVE + url.slice(REF.length) : url;
  const hit = index.resources[live] ?? byPath.get(noQuery(live));
  return hit ? { body: readFileSync(join(dir, hit.file)), contentType: hit.mime } : undefined;
}

const STYLES = [
  "display", "position", "fontFamily", "fontSize", "fontWeight", "lineHeight", "letterSpacing", "color", "backgroundColor",
  "borderTopWidth", "borderTopColor", "borderTopStyle", "borderTopLeftRadius", "paddingTop", "paddingRight", "paddingBottom",
  "paddingLeft", "marginTop", "marginRight", "marginBottom", "marginLeft", "textAlign", "textDecorationLine", "opacity",
];

// Runs in the page. Kept as text so the bundler adds nothing to it.
const MEASURE = `(([sel, keys]) => {
  const root = document.querySelector(sel);
  if (!root) return null;
  const origin = root.getBoundingClientRect();
  return [root, ...root.querySelectorAll("*")].map((el) => {
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    const style = {};
    for (const k of keys) style[k] = cs[k];
    const cls = typeof el.className === "string" ? el.className : el.getAttribute("class") || "";
    return {
      label: el.tagName.toLowerCase() + (cls ? "." + cls.trim().split(/\\s+/).join(".") : ""),
      box: (r.width || r.height ? [r.x - origin.x, r.y - origin.y, r.width, r.height] : [0, 0, 0, 0]).map((n) => Math.round(n * 10) / 10),
      style,
    };
  });
})`;

type Measured = { label: string; box: number[]; style: Record<string, string> };
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Page = any;

/**
 * Measure from a separate script world. The Lightning runtime patches the DOM query
 * methods in the page's own world to hide each component's inner elements; a fresh
 * world sees the whole tree.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function measure(context: any, page: Page): Promise<Measured[] | null> {
  const cdp = await context.newCDPSession(page);
  const { frameTree } = await cdp.send("Page.getFrameTree");
  const { executionContextId } = await cdp.send("Page.createIsolatedWorld", { frameId: frameTree.frame.id, worldName: "layout-diff" });
  // The saved page holds no focus, so drop the gym's and let the border settle.
  await cdp.send("Runtime.evaluate", {
    expression: "document.activeElement && document.activeElement !== document.body && document.activeElement.blur()",
    contextId: executionContextId,
  });
  await page.waitForTimeout(400);
  const { result } = await cdp.send("Runtime.evaluate", {
    expression: `${MEASURE}(${JSON.stringify([rootSel, STYLES])})`,
    contextId: executionContextId,
    returnByValue: true,
  });
  return (result.value as Measured[] | null) ?? null;
}

async function settle(page: Page): Promise<void> {
  await page.evaluate("document.fonts.ready.then(() => true)");
  await page.waitForTimeout(400);
}

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const browser = await chromium.launch({ args: ["--no-sandbox"] });
const viewport = { width: 1280, height: 1800 };
if (out) mkdirSync(out, { recursive: true });

// Runs in the reference page: build the saved body tree with DOM calls.
const BUILD = `((tree) => {
  const SVG = "http://www.w3.org/2000/svg";
  const cased = { viewbox: "viewBox", preserveaspectratio: "preserveAspectRatio" };
  const build = (node, parent, inSvg) => {
    if (typeof node === "string") return void parent.appendChild(document.createTextNode(node));
    const svg = inSvg || node.t === "svg";
    const el = svg ? document.createElementNS(SVG, node.t) : document.createElement(node.t);
    for (const [k, v] of node.a) {
      try { el.setAttribute(svg ? cased[k] || k : k, v == null ? "" : v); } catch (e) {}
    }
    parent.appendChild(el);
    for (const c of node.c) build(c, el, svg);
  };
  for (const c of tree) build(c, document.body, false);
})`;

// The saved live page: none of its scripts exist here, and only the unpacked folder answers.
const refContext = await browser.newContext({ viewport });
const refUrl = `${REF}${new URL(index.url).pathname}`;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
await refContext.route("**/*", (route: any) => {
  const url: string = route.request().url();
  if (noQuery(url) === refUrl) {
    const html = readFileSync(join(dir, "shell.html"), "utf8").split(LIVE).join(REF);
    return route.fulfill({ body: html, contentType: "text/html; charset=utf-8" });
  }
  const hit = saved(url);
  return hit ? route.fulfill(hit) : route.abort();
});
const refPage = await refContext.newPage();
await refPage.goto(refUrl);
await refPage.evaluate(`${BUILD}(${readFileSync(join(dir, "body.json"), "utf8").split(LIVE).join(REF)})`);
await settle(refPage);
const ref = await measure(refContext, refPage);
if (out) await refPage.screenshot({ path: join(out, "live.png"), fullPage: true });

// The gym's page, with outside requests (fonts) answered from the same folder.
const store = new EpisodeStore("di-pregnancy-standard");
const app = createApp(store);
let server: { close(): void } | undefined;
const base = await new Promise<string>((resolve) => {
  server = serve({ fetch: app.fetch, hostname: "127.0.0.1", port: 0 }, (info) => resolve(`http://127.0.0.1:${info.port}`));
});
const gymContext = await browser.newContext({ viewport });
// eslint-disable-next-line @typescript-eslint/no-explicit-any
await gymContext.route("**/*", (route: any) => {
  const url: string = route.request().url();
  if (url.startsWith(base)) return route.continue();
  const hit = saved(url);
  return hit ? route.fulfill(hit) : route.abort();
});
const gymPage = await gymContext.newPage();
const ep = store.create({ scenarioId: "di-pregnancy-standard", timeScale: 0 });
await gymPage.goto(`${base}/__gym/enter/${ep.id}`);
await gymPage.goto(base + gymPath);
await gymPage.locator(rootSel).first().waitFor({ state: "attached" });
await gymPage.waitForTimeout(600);
await settle(gymPage);
const gym = await measure(gymContext, gymPage);
if (out) await gymPage.screenshot({ path: join(out, "gym.png"), fullPage: true });

await browser.close();
server?.close();

if (!ref || !gym) {
  console.error(`root ${rootSel} not found:`, { live: Boolean(ref), gym: Boolean(gym) });
  process.exit(1);
}

const lines: string[] = [];
const n = Math.min(ref.length, gym.length);
let boxDiffs = 0;
let styleDiffs = 0;
let treeBreak = -1;
for (let i = 0; i < n; i++) {
  const a = ref[i]!;
  const b = gym[i]!;
  if (a.label.split(".")[0] !== b.label.split(".")[0]) {
    treeBreak = i;
    lines.push(`#${i} trees part here: live <${a.label}> gym <${b.label}>`);
    break;
  }
  const boxOff = a.box.some((v, k) => Math.abs(v - (b.box[k] ?? 0)) > 0.5);
  const hidden = a.style.display === "none" && b.style.display === "none";
  const styles = STYLES.filter((k) => a.style[k] !== b.style[k]);
  if (hidden || (!boxOff && styles.length === 0)) continue;
  if (boxOff) boxDiffs++;
  if (styles.length) styleDiffs++;
  lines.push(`#${i} ${a.label}`);
  if (boxOff) lines.push(`     box   live ${a.box.join(",")}  gym ${b.box.join(",")}`);
  for (const k of styles) lines.push(`     ${k}  live ${a.style[k]}  gym ${b.style[k]}`);
}
const summary = `elements: live ${ref.length}, gym ${gym.length}; box differences ${boxDiffs}; style differences ${styleDiffs}${treeBreak >= 0 ? `; trees part at #${treeBreak}` : ""}`;
console.log(lines.join("\n"));
console.log(summary);
if (out) writeFileSync(join(out, "layout-diff.txt"), lines.join("\n") + "\n" + summary + "\n");

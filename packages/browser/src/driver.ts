/**
 * The one browser the agent works in, and every action it can take there.
 *
 * Actions go through Chrome's DevTools protocol plus real mouse and keyboard
 * events, and they are the same under every page view. A view only decides
 * what the model is shown (see `observe`), so a comparison between views
 * measures the view and nothing else.
 */
import { existsSync, readdirSync, statSync } from "node:fs";
import { basename, join, resolve, sep } from "node:path";
import { chromium, type Browser, type BrowserContext, type CDPSession, type FileChooser, type Page } from "playwright";
import { FirecrawlError, openFirecrawlSession, type FirecrawlOptions, type FirecrawlSession } from "./firecrawl.ts";
import { buildAccessibilityView, type AxNode } from "./accessibility.ts";
import { buildOutline, FILE_ATTRIBUTE, inViewport, SNAPSHOT_STYLES, type Actionable, type DomSnapshot, type Outline } from "./outline.ts";

export const PAGE_VIEWS = ["dom", "accessibility", "screenshot", "dom+screenshot", "marks"] as const;
/**
 * What the model is shown of a page.
 *
 * - `dom`: a trimmed outline of the page's elements, with refs on the controls.
 * - `accessibility`: the accessibility tree, with the same refs.
 * - `screenshot`: a picture of the viewport and nothing else; actions take pixel coordinates.
 * - `dom+screenshot`: the outline and the picture; actions take a ref or coordinates.
 * - `marks`: the picture with a numbered box on every control, and a list of the numbers; actions take a number.
 */
export type PageView = (typeof PAGE_VIEWS)[number];

/**
 * Where the browser runs.
 *
 * - `local`: a Chromium on this machine. The default.
 * - `firecrawl`: a Chromium in Firecrawl's cloud (see `firecrawl.ts`). Every
 *   page and every keystroke goes through that service, so it is for work
 *   that holds no person's data.
 */
export type BrowserEngine = "local" | "firecrawl";

export const BROWSER_ENGINES: readonly BrowserEngine[] = ["local", "firecrawl"];

export interface BrowserOptions {
  /** Where the browser runs. Default `local`. */
  engine?: BrowserEngine;
  /** With `engine: "firecrawl"`: the key and the service's address, when they are not in the environment. */
  firecrawl?: FirecrawlOptions;
  viewport?: { width: number; height: number };
  headless?: boolean;
  /** Folder that holds the user's own files, for uploads. */
  filesDir?: string;
  /** Path of a Chromium binary, when Playwright's own is not the one to use. */
  executablePath?: string;
  /** Cookies every fresh browser starts with. A trial runner uses this to tie the browser to its episode. */
  cookies?: Array<{ name: string; value: string; url: string }>;
  /**
   * CSS selectors this browser does not draw. A trial runner uses it to keep a
   * practice site's own "this is a test copy" notice out of the model's sight:
   * the site still serves the notice, this browser leaves it out of every view.
   */
  hide?: string[];
  /**
   * Hosts this browser never talks to: `example.com` also covers every name
   * under it. An address there does not open, and a page elsewhere cannot
   * load anything from it. For a browser that reads the open web and must
   * stay away from named sites, such as a sign-in host.
   */
  blockHosts?: string[];
  /**
   * Record the browser as video the whole time it is open, into this folder:
   * one file for each tab, as the page was drawn, not one picture for each
   * action. Once the browser is closed, `recordings` names the files. A local
   * browser only: a cloud browser is not recorded.
   */
  recordDir?: string;
  /**
   * A browser for reading only: it types into no password field and uploads
   * nothing. It can still follow links and use a site's search box.
   */
  reading?: boolean;
}

/** The text of a page, as a reader would copy it. */
export interface PageText {
  url: string;
  title: string;
  text: string;
}

export type Target = { ref: string } | { x: number; y: number };

export interface Observation {
  text: string;
  image?: { data: string; mimeType: string };
}

/** A failed action, worded for the model. */
export class BrowserActionError extends Error {}

/** The action named something from an older view of the page. Nothing was done. */
export class StaleRefError extends BrowserActionError {
  constructor() {
    super("That element is no longer on the page.");
  }
}

const DEFAULT_VIEWPORT = { width: 1280, height: 800 };
const MARK_COLOURS = ["#c2185b", "#1565c0", "#2e7d32", "#e65100", "#6a1b9a", "#00838f", "#4e342e", "#283593"];

function usesRefs(view: PageView): boolean {
  return view !== "screenshot";
}

function usesCoordinates(view: PageView): boolean {
  return view === "screenshot" || view === "dom+screenshot";
}

/** The view hands the model a picture, so only a model that reads pictures can work with it. */
export function viewSendsPictures(view: PageView): boolean {
  return view === "screenshot" || view === "dom+screenshot" || view === "marks";
}

export function viewTakesRefs(view: PageView): boolean {
  return usesRefs(view);
}

export function viewTakesCoordinates(view: PageView): boolean {
  return usesCoordinates(view);
}

/** One tab's video, made with `recordDir`. The times are this machine's clock, in milliseconds. */
export interface BrowserRecording {
  /** The WebM file. */
  path: string;
  /** When the tab opened, which is when its video starts. */
  openedAt: number;
  /** When the tab, or the browser, closed. */
  closedAt: number;
}

export class BrowserDriver {
  readonly viewport: { width: number; height: number };
  /** Where this driver's browser runs. */
  readonly engine: BrowserEngine;
  private browser?: Browser;
  /** With the Firecrawl engine: the cloud session the browser lives in. */
  private remote?: FirecrawlSession;
  private context?: BrowserContext;
  private pages: Page[] = [];
  /** With `recordDir`: every tab that was opened, in order, with its times. */
  private filmed: Array<{ page: Page; openedAt: number; closedAt?: number }> = [];
  private tapes: BrowserRecording[] = [];
  private active = 0;
  private readonly sessions = new WeakMap<Page, CDPSession>();
  private notices: string[] = [];
  private pendingChooser?: FileChooser;
  /** Mark number to element, from the last `marks` view. */
  private marks = new Map<number, number>();
  private starts = 0;

  private openingOwnTab = false;

  constructor(private readonly options: BrowserOptions = {}) {
    this.viewport = options.viewport ?? DEFAULT_VIEWPORT;
    this.engine = options.engine ?? "local";
    if (!BROWSER_ENGINES.includes(this.engine)) throw new Error(`"${String(this.engine)}" is not a browser engine. Use one of: ${BROWSER_ENGINES.join(", ")}.`);
  }

  /** How many times a browser was started. More than one means the process was restarted mid-work. */
  get startCount(): number {
    return this.starts;
  }

  get isOpen(): boolean {
    return this.browser !== undefined;
  }

  /** With `recordDir`: the videos of the tabs of every browser this driver has closed, in the order the tabs opened. */
  get recordings(): BrowserRecording[] {
    return [...this.tapes];
  }

  private get recording(): boolean {
    return this.engine === "local" && Boolean(this.options.recordDir);
  }

  private async ensure(): Promise<Page> {
    if (!this.browser) {
      if (this.engine === "firecrawl") {
        // The cloud browser comes with one context, set up by the service. The driver works in that one.
        await this.remote?.close();
        this.remote = await openFirecrawlSession(this.options.firecrawl);
        try {
          this.browser = await chromium.connectOverCDP(this.remote.cdpUrl, { timeout: 60_000 });
        } catch (error) {
          await this.remote.close();
          this.remote = undefined;
          throw new FirecrawlError(`The Firecrawl browser started but could not be connected to: ${error instanceof Error ? error.message.split("\n")[0] : String(error)}`);
        }
        this.context = this.browser.contexts()[0] ?? (await this.browser.newContext());
      } else {
        this.browser = await chromium.launch({ headless: this.options.headless ?? true, executablePath: this.options.executablePath });
        this.context = await this.browser.newContext({
          viewport: this.viewport,
          deviceScaleFactor: 1,
          acceptDownloads: true,
          // The video is as large as the page, so nothing in it is scaled.
          ...(this.recording ? { recordVideo: { dir: this.options.recordDir!, size: this.viewport } } : {}),
        });
      }
      // A browser can go away on its own: a crash here, or the cloud service ending the session.
      // Forget it then, so the next action starts a new one and says so, in place of failing for good.
      const started = this.browser;
      started.on("disconnected", () => {
        if (this.browser !== started) return;
        this.browser = undefined;
        this.context = undefined;
        this.pages = [];
        this.pendingChooser = undefined;
      });
      if (this.options.cookies?.length) await this.context.addCookies(this.options.cookies);
      if (this.options.blockHosts?.length) await this.context.route((url) => this.blocked(url.hostname), (route) => route.abort("blockedbyclient"));
      if (this.options.hide?.length) {
        // A constructed style sheet: it is there before the page's first paint and adds no node to the page.
        await this.context.addInitScript((css: string) => {
          const sheet = new CSSStyleSheet();
          sheet.replaceSync(css);
          document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
        }, `${this.options.hide.join(", ")} { display: none !important; }`);
      }
      this.context.on("page", (page) => this.adopt(page, !this.openingOwnTab));
      this.pages = [];
      this.starts += 1;
      if (this.starts > 1) this.notices.push("The browser was restarted. Earlier tabs, logins and unsaved form entries are gone.");
      // A cloud browser starts with a tab open. The driver takes that one in place of opening a second.
      const first = this.engine === "local" ? undefined : this.context.pages()[0];
      if (first) await first.setViewportSize(this.viewport).catch(() => undefined);
      this.adopt(first ?? (await this.ownTab()), false);
    }
    const page = this.pages[this.active] ?? this.pages[this.pages.length - 1];
    if (!page) {
      const fresh = await this.ownTab();
      this.adopt(fresh, false);
      return fresh;
    }
    return page;
  }

  /** Whether `host` is one this browser never talks to. */
  private blocked(host: string): boolean {
    const name = host.toLowerCase();
    return (this.options.blockHosts ?? []).some((blocked) => name === blocked.toLowerCase() || name.endsWith(`.${blocked.toLowerCase()}`));
  }

  /** A tab the driver opens itself. Only tabs the page opens are announced to the model. */
  private async ownTab(): Promise<Page> {
    this.openingOwnTab = true;
    try {
      const page = await this.context!.newPage();
      // A local context was made with the viewport. A cloud one was not, so each tab is sized here.
      if (this.engine !== "local") await page.setViewportSize(this.viewport).catch(() => undefined);
      return page;
    } finally {
      this.openingOwnTab = false;
    }
  }

  private adopt(page: Page, announce: boolean): void {
    if (this.pages.includes(page)) return;
    this.pages.push(page);
    const film = this.recording ? { page, openedAt: Date.now(), closedAt: undefined as number | undefined } : undefined;
    if (film) {
      this.filmed.push(film);
      page.on("close", () => (film.closedAt ??= Date.now()));
    }
    this.active = this.pages.length - 1;
    if (announce) this.notices.push("A new tab opened. It is now the active tab.");
    page.on("close", () => {
      const at = this.pages.indexOf(page);
      if (at < 0) return;
      this.pages.splice(at, 1);
      if (this.active >= this.pages.length) this.active = Math.max(0, this.pages.length - 1);
    });
    page.on("dialog", (dialog) => {
      const kind = dialog.type();
      this.notices.push(`The page showed ${kind === "alert" ? "an alert" : `a ${kind} box`}: "${dialog.message()}". It was ${kind === "alert" ? "closed" : "accepted"}.`);
      void dialog.accept().catch(() => undefined);
    });
    page.on("filechooser", (chooser) => {
      this.pendingChooser = chooser;
      this.notices.push("A file chooser is open. Call browser_upload with a file name to pick a file.");
    });
    page.on("download", (download) => this.notices.push(`The page started a download: ${download.suggestedFilename()}.`));
  }

  private async cdp(page: Page): Promise<CDPSession> {
    let session = this.sessions.get(page);
    if (!session) {
      session = await page.context().newCDPSession(page);
      await session.send("DOM.enable").catch(() => undefined);
      this.sessions.set(page, session);
    }
    return session;
  }

  /** Wait for whatever the last action set off: a page load, or scripts changing the page. */
  private async settle(page: Page, navigates = false): Promise<void> {
    if (!navigates) await page.waitForEvent("framenavigated", { timeout: 600 }).catch(() => undefined);
    await page.waitForLoadState("domcontentloaded", { timeout: 20_000 }).catch(() => undefined);
    await page.waitForLoadState("networkidle", { timeout: 3_000 }).catch(() => undefined);
    await page.waitForTimeout(120).catch(() => undefined);
  }

  /* ------------------------------------------------------------------ */
  /* Elements                                                            */
  /* ------------------------------------------------------------------ */

  private backendId(ref: string): number {
    const text = ref.trim().replace(/^\[|\]$/g, "").replace(/^ref=/, "");
    const direct = /^e(\d+)$/.exec(text);
    if (direct) return Number(direct[1]);
    const mark = /^#?(\d+)$/.exec(text);
    if (mark) {
      const id = this.marks.get(Number(mark[1]));
      if (id !== undefined) return id;
      throw new BrowserActionError(`There is no mark ${mark[1]} in the last view of the page. Look at the page again.`);
    }
    throw new BrowserActionError(`"${ref}" is not a ref from the page view.`);
  }

  private async nodeAt(page: Page, x: number, y: number): Promise<number> {
    const session = await this.cdp(page);
    try {
      // Asked of the page itself: it counts from the top left of the window, as the picture does, and looks inside shadow roots.
      const hit = (await session.send("Runtime.evaluate", {
        expression: `(() => { let el = document.elementFromPoint(${Math.round(x)}, ${Math.round(y)}); while (el && el.shadowRoot) { const inner = el.shadowRoot.elementFromPoint(${Math.round(x)}, ${Math.round(y)}); if (!inner || inner === el) break; el = inner; } return el; })()`,
        returnByValue: false,
      })) as { result: { objectId?: string; subtype?: string } };
      if (!hit.result.objectId || hit.result.subtype === "null") throw new Error("nothing there");
      const found = (await session.send("DOM.describeNode", { objectId: hit.result.objectId })) as { node: { backendNodeId: number } };
      return found.node.backendNodeId;
    } catch {
      throw new BrowserActionError(`Nothing is at (${Math.round(x)}, ${Math.round(y)}).`);
    }
  }

  private async describe(page: Page, backendNodeId: number): Promise<{ tag: string; type: string }> {
    const session = await this.cdp(page);
    try {
      const { node } = (await session.send("DOM.describeNode", { backendNodeId })) as { node: { nodeName: string; attributes?: string[] } };
      const attributes = node.attributes ?? [];
      const at = attributes.indexOf("type");
      return { tag: node.nodeName.toUpperCase(), type: at >= 0 && at % 2 === 0 ? (attributes[at + 1] ?? "").toLowerCase() : "" };
    } catch {
      throw new StaleRefError();
    }
  }

  private async call<T>(page: Page, backendNodeId: number, fn: string, args: unknown[] = []): Promise<T> {
    const session = await this.cdp(page);
    let objectId: string | undefined;
    try {
      const resolved = (await session.send("DOM.resolveNode", { backendNodeId })) as { object: { objectId?: string } };
      objectId = resolved.object.objectId;
    } catch {
      /* handled below */
    }
    if (!objectId) throw new StaleRefError();
    const result = (await session.send("Runtime.callFunctionOn", {
      objectId,
      functionDeclaration: fn,
      arguments: args.map((value) => ({ value })),
      returnByValue: true,
      awaitPromise: true,
    })) as { result: { value?: T }; exceptionDetails?: { text?: string } };
    if (result.exceptionDetails) throw new BrowserActionError(`The page raised an error: ${result.exceptionDetails.text ?? "unknown"}.`);
    return result.result.value as T;
  }

  /** Scroll the element into view and give the middle of its first visible box. */
  private async centre(page: Page, backendNodeId: number): Promise<{ x: number; y: number } | undefined> {
    const session = await this.cdp(page);
    await session.send("DOM.scrollIntoViewIfNeeded", { backendNodeId }).catch(() => undefined);
    let quads: number[][] = [];
    try {
      quads = ((await session.send("DOM.getContentQuads", { backendNodeId })) as { quads: number[][] }).quads;
    } catch {
      return undefined;
    }
    for (const q of quads) {
      if (q.length < 8) continue;
      const xs = [q[0]!, q[2]!, q[4]!, q[6]!];
      const ys = [q[1]!, q[3]!, q[5]!, q[7]!];
      const width = Math.max(...xs) - Math.min(...xs);
      const height = Math.max(...ys) - Math.min(...ys);
      if (width < 1 || height < 1) continue;
      const x = xs.reduce((a, b) => a + b, 0) / 4;
      const y = ys.reduce((a, b) => a + b, 0) / 4;
      if (x < 0 || y < 0 || x > this.viewport.width || y > this.viewport.height) continue;
      return { x, y };
    }
    return undefined;
  }

  private async listOptions(page: Page, backendNodeId: number): Promise<{ options: string[]; chosen: string }> {
    return this.call(
      page,
      backendNodeId,
      `function () {
        const label = (o) => String(o.label || o.text || "").replace(/\\s+/g, " ").trim();
        const options = Array.from(this.options || []);
        const chosen = options.find((o) => o.selected);
        return { options: options.map(label), chosen: chosen ? label(chosen) : "" };
      }`,
    );
  }

  /* ------------------------------------------------------------------ */
  /* Actions                                                             */
  /* ------------------------------------------------------------------ */

  /** Go to an address, in the active tab or in a new one that becomes the active tab. */
  async open(url: string, options: { newTab?: boolean } = {}): Promise<void> {
    let page = await this.ensure();
    let target: URL;
    try {
      target = new URL(url);
    } catch {
      throw new BrowserActionError(`"${url}" is not a full web address.`);
    }
    if (target.protocol !== "http:" && target.protocol !== "https:") throw new BrowserActionError("Only http and https addresses can be opened.");
    if (this.blocked(target.hostname)) throw new BrowserActionError(`This browser does not open ${target.hostname}. Do not look for another way in.`);
    if (options.newTab) {
      page = await this.ownTab();
      this.adopt(page, false);
    }
    try {
      await page.goto(target.href, { waitUntil: "domcontentloaded", timeout: 30_000 });
    } catch (error) {
      throw new BrowserActionError(`The page did not load: ${error instanceof Error ? (error.message.split("\n")[0] ?? "") : String(error)}`);
    }
    await this.settle(page, true);
  }

  async back(): Promise<void> {
    const page = await this.ensure();
    await page.goBack({ waitUntil: "domcontentloaded", timeout: 30_000 }).catch(() => undefined);
    await this.settle(page, true);
  }

  /** Click an element. Returns a note when the click was not made as asked. */
  async click(target: Target): Promise<string | undefined> {
    const page = await this.ensure();
    let point: { x: number; y: number } | undefined;
    let backendNodeId: number;
    if ("ref" in target) {
      backendNodeId = this.backendId(target.ref);
    } else {
      point = { x: target.x, y: target.y };
      this.checkPoint(point);
      backendNodeId = await this.nodeAt(page, point.x, point.y);
    }
    const what = await this.describe(page, backendNodeId);
    if (what.tag === "OPTION") throw new BrowserActionError("That is a choice inside a list. Pick it with browser_select on the list.");
    if (what.tag === "SELECT") {
      // A native list opens outside the page, where no view can see it. Say what it offers instead.
      const { options, chosen } = await this.listOptions(page, backendNodeId);
      return `That is a drop-down list and was not clicked. Chosen now: "${chosen}". Choices: ${options.map((o) => `"${o}"`).join(" | ")}. Pick one with browser_select.`;
    }
    // A click by ref goes to the middle of the element, as a person's would. When that spot belongs to something
    // else (a dialog or "please wait" layer on top, or the box around a control that takes no clicks itself),
    // the click lands on that, and the result has to say so.
    let onTop: string | undefined;
    if (!point) {
      point = await this.centre(page, backendNodeId);
      const cover = point ? await this.covering(page, backendNodeId, point) : undefined;
      if (cover !== undefined) onTop = (await this.label(page, cover).catch(() => undefined)) || "another part of the page";
    }
    if (point) {
      await page.mouse.click(point.x, point.y);
    } else {
      // Nothing to aim at (a control drawn with no size, or under a label). Ask the element itself.
      await this.call(page, backendNodeId, "function () { this.click(); }");
    }
    await this.settle(page);
    return onTop ? `The click did not reach it. It landed on something else at that spot: ${onTop}.` : undefined;
  }

  /**
   * The element a click at this point would land on, when it is not the element aimed at or part of it.
   * Its own children and its label count as the element: a click on either works it. What holds it does
   * not: a click that lands on the box around a checkbox leaves the checkbox as it was. Where it cannot
   * be told (a frame, an element that has gone), nothing is reported.
   */
  private async covering(page: Page, backendNodeId: number, point: { x: number; y: number }): Promise<number | undefined> {
    try {
      const top = await this.nodeAt(page, point.x, point.y);
      if (top === backendNodeId) return undefined;
      const session = await this.cdp(page);
      const resolve = async (id: number): Promise<string | undefined> => ((await session.send("DOM.resolveNode", { backendNodeId: id })) as { object: { objectId?: string } }).object.objectId;
      const [mine, other] = [await resolve(backendNodeId), await resolve(top)];
      if (!mine || !other) return undefined;
      const result = (await session.send("Runtime.callFunctionOn", {
        objectId: mine,
        functionDeclaration: `function (other) {
          // A piece of text is clicked through the element it is written in.
          const el = this.nodeType === 1 ? this : this.parentElement;
          if (!el || !other || other === el || other.nodeType !== 1) return false;
          if (other.ownerDocument !== el.ownerDocument || other.tagName === "IFRAME" || other.tagName === "FRAME") return false;
          const holds = (outer, inner) => { for (let n = inner; n; n = n.parentNode || n.host) if (n === outer) return true; return false; };
          if (holds(el, other)) return false;
          if (el.labels && Array.from(el.labels).some((label) => holds(label, other))) return false;
          const label = other.closest ? other.closest("label") : null;
          if (label && label.control === el) return false;
          return true;
        }`,
        arguments: [{ objectId: other }],
        returnByValue: true,
      })) as { result: { value?: boolean }; exceptionDetails?: unknown };
      return !result.exceptionDetails && result.result.value === true ? top : undefined;
    } catch {
      return undefined;
    }
  }

  async type(target: Target | undefined, text: string, options: { clear?: boolean; submit?: boolean } = {}): Promise<string | undefined> {
    const page = await this.ensure();
    const clear = options.clear ?? true;
    // A field with a length limit drops what does not fit without a word. `fits` reads how much the field holds, to tell afterwards.
    let fits: (() => Promise<{ max: number; length: number; tail: string } | undefined>) | undefined;
    let wanted = text.length;
    if (target && "ref" in target) {
      const backendNodeId = this.backendId(target.ref);
      const what = await this.describe(page, backendNodeId);
      if (what.tag === "SELECT") throw new BrowserActionError("That is a drop-down list. Pick a choice with browser_select.");
      if (this.options.reading && what.type === "password") throw new BrowserActionError("This browser only reads. It does not sign in anywhere.");
      if (what.tag === "INPUT" && what.type === "file") throw new BrowserActionError("That is a file field. Use browser_upload.");
      const point = await this.centre(page, backendNodeId);
      if (point) await page.mouse.click(point.x, point.y);
      await this.call(page, backendNodeId, "function () { if (document.activeElement !== this && typeof this.focus === 'function') this.focus(); }");
      fits = () =>
        this.call<{ max: number; length: number; tail: string } | undefined>(
          page,
          backendNodeId,
          `function () {
            if (typeof this.value !== "string" || typeof this.maxLength !== "number" || this.maxLength <= 0) return undefined;
            return { max: this.maxLength, length: this.value.length, tail: this.type === "password" ? "" : this.value.slice(-30) };
          }`,
        ).catch(() => undefined);
      if (!clear) wanted += (await fits())?.length ?? 0;
      if (clear) {
        await this.call(
          page,
          backendNodeId,
          `function () {
            if (typeof this.select === "function") { this.select(); return; }
            if (this.isContentEditable) {
              const range = document.createRange();
              range.selectNodeContents(this);
              const selection = getSelection();
              selection.removeAllRanges();
              selection.addRange(range);
            }
          }`,
        );
      }
    } else if (target) {
      this.checkPoint(target);
      await page.mouse.click(target.x, target.y);
      if (clear) await page.keyboard.press("ControlOrMeta+A");
    }
    if (text === "") {
      if (clear) await page.keyboard.press("Backspace");
    } else {
      await page.keyboard.type(text);
    }
    const held = await fits?.();
    if (options.submit) await page.keyboard.press("Enter");
    await this.settle(page);
    if (!held || wanted <= held.max || held.length >= wanted) return undefined;
    return `This field holds at most ${held.max} characters, and ${wanted} were asked of it. It kept ${held.length} and dropped the rest${held.tail ? `. It now ends: "${held.tail}"` : ""}.`;
  }

  /** Choose from a drop-down list by the text of the choice. Returns the text chosen. */
  async select(target: Target, option: string): Promise<string> {
    const page = await this.ensure();
    const backendNodeId = "ref" in target ? this.backendId(target.ref) : await this.nodeAt(page, target.x, target.y);
    const result = await this.call<{ error?: string; options?: string[]; chosen?: string }>(
      page,
      backendNodeId,
      `function (wanted) {
        let list = this;
        if (list.tagName === "OPTION" && list.parentElement) list = list.closest("select") || list;
        if (list.tagName === "LABEL" && list.control) list = list.control;
        if (list.tagName !== "SELECT") {
          const inner = typeof list.querySelector === "function" ? list.querySelector("select") : null;
          if (!inner) return { error: "not-a-list" };
          list = inner;
        }
        const norm = (s) => String(s).replace(/\\s+/g, " ").trim().toLowerCase();
        const label = (o) => String(o.label || o.text || "").replace(/\\s+/g, " ").trim();
        const options = Array.from(list.options);
        const want = norm(wanted);
        let hit = options.find((o) => norm(label(o)) === want) || options.find((o) => norm(o.value) === want);
        if (!hit) {
          const starts = options.filter((o) => norm(label(o)).startsWith(want));
          if (starts.length === 1) hit = starts[0];
        }
        if (!hit) return { error: "no-option", options: options.map(label) };
        if (list.disabled || hit.disabled) return { error: "disabled" };
        if (!hit.selected) {
          hit.selected = true;
          list.dispatchEvent(new Event("input", { bubbles: true }));
          list.dispatchEvent(new Event("change", { bubbles: true }));
        }
        return { chosen: label(hit) };
      }`,
      [option],
    );
    if (result.error === "not-a-list") throw new BrowserActionError("That is not a drop-down list. If the page draws its own list, click it and then click the choice.");
    if (result.error === "disabled") throw new BrowserActionError("That list or choice is turned off.");
    if (result.error === "no-option") throw new BrowserActionError(`The list has no choice "${option}". Choices: ${(result.options ?? []).map((o) => `"${o}"`).join(" | ")}`);
    await this.settle(page);
    return result.chosen ?? option;
  }

  async press(key: string): Promise<void> {
    const page = await this.ensure();
    try {
      await page.keyboard.press(key);
    } catch {
      throw new BrowserActionError(`"${key}" is not a key name. Examples: Enter, Tab, Escape, ArrowDown, Control+A.`);
    }
    await this.settle(page);
  }

  async scroll(direction: "up" | "down", pixels?: number): Promise<void> {
    const page = await this.ensure();
    const amount = Math.min(Math.abs(pixels ?? Math.round(this.viewport.height * 0.8)), 5000);
    await page.mouse.move(this.viewport.width / 2, this.viewport.height / 2);
    await page.mouse.wheel(0, direction === "down" ? amount : -amount);
    await page.waitForTimeout(250);
  }

  async wait(seconds: number): Promise<void> {
    const page = await this.ensure();
    await page.waitForTimeout(Math.max(0, Math.min(seconds, 15)) * 1000);
  }

  /** The names of the user's files that can be uploaded. */
  listFiles(): string[] {
    const dir = this.options.filesDir;
    if (!dir || !existsSync(dir)) return [];
    return readdirSync(dir)
      .filter((name) => statSync(join(dir, name)).isFile())
      .sort();
  }

  async upload(target: Target | undefined, fileName: string): Promise<void> {
    if (this.options.reading) throw new BrowserActionError("This browser only reads. It uploads nothing.");
    const page = await this.ensure();
    const dir = this.options.filesDir;
    if (!dir) throw new BrowserActionError("The user gave no files.");
    const root = resolve(dir);
    const path = resolve(root, basename(fileName));
    if (!path.startsWith(root + sep) || !existsSync(path)) {
      throw new BrowserActionError(`There is no file "${fileName}". The user's files: ${this.listFiles().join(", ") || "none"}.`);
    }
    if (!target) {
      if (!this.pendingChooser) throw new BrowserActionError("No file chooser is open. Click the file field first, or name the field.");
      await this.pendingChooser.setFiles(path);
      this.pendingChooser = undefined;
      await this.settle(page);
      return;
    }
    const backendNodeId = "ref" in target ? this.backendId(target.ref) : await this.nodeAt(page, target.x, target.y);
    const session = await this.cdp(page);
    let objectId: string | undefined;
    try {
      const resolved = (await session.send("DOM.resolveNode", { backendNodeId })) as { object: { objectId?: string } };
      const field = (await session.send("Runtime.callFunctionOn", {
        objectId: resolved.object.objectId,
        functionDeclaration: `function () {
          if (this.tagName === "INPUT" && this.type === "file") return this;
          if (this.control && this.control.type === "file") return this.control;
          return typeof this.querySelector === "function" ? this.querySelector('input[type="file"]') : null;
        }`,
        returnByValue: false,
      })) as { result: { objectId?: string; subtype?: string } };
      objectId = field.result.subtype === "null" ? undefined : field.result.objectId;
    } catch {
      throw new StaleRefError();
    }
    if (!objectId) throw new BrowserActionError("That is not a file field.");
    await session.send("DOM.setFileInputFiles", { files: [path], objectId });
    this.pendingChooser = undefined;
    await this.settle(page);
  }

  async tabs(): Promise<Array<{ index: number; title: string; url: string; active: boolean }>> {
    await this.ensure();
    const out = [];
    for (const [index, page] of this.pages.entries()) out.push({ index, title: await page.title().catch(() => ""), url: page.url(), active: index === this.active });
    return out;
  }

  async switchTab(index: number): Promise<void> {
    await this.ensure();
    if (!Number.isInteger(index) || index < 0 || index >= this.pages.length) throw new BrowserActionError(`There is no tab ${index}.`);
    this.active = index;
    await this.pages[index]!.bringToFront().catch(() => undefined);
  }

  /** Close a tab. The last tab cannot be closed. The tab before it becomes the active one. */
  async closeTab(index: number): Promise<void> {
    await this.ensure();
    if (!Number.isInteger(index) || index < 0 || index >= this.pages.length) throw new BrowserActionError(`There is no tab ${index}.`);
    if (this.pages.length === 1) throw new BrowserActionError("The only tab cannot be closed.");
    const wasActive = index === this.active;
    const activePage = this.pages[this.active];
    await this.pages[index]!.close();
    if (wasActive) this.active = Math.max(0, index - 1);
    else if (activePage) this.active = Math.max(0, this.pages.indexOf(activePage));
    await this.pages[this.active]?.bringToFront().catch(() => undefined);
  }

  private checkPoint(point: { x: number; y: number }): void {
    if (!(point.x >= 0 && point.y >= 0 && point.x <= this.viewport.width && point.y <= this.viewport.height)) {
      throw new BrowserActionError(`(${point.x}, ${point.y}) is outside the ${this.viewport.width} by ${this.viewport.height} screenshot.`);
    }
  }

  /* ------------------------------------------------------------------ */
  /* Views                                                               */
  /* ------------------------------------------------------------------ */

  private async outline(page: Page): Promise<Outline> {
    const session = await this.cdp(page);
    // A file field does not show its file in the page's elements. Note it on the field for the length of the snapshot.
    const mark = (on: boolean): string =>
      `(() => { const walk = (root) => { for (const el of root.querySelectorAll("*")) { if (el.shadowRoot) walk(el.shadowRoot); if (el.tagName === "INPUT" && el.type === "file") { if (${on} && el.files && el.files.length) el.setAttribute("${FILE_ATTRIBUTE}", [...el.files].map((f) => f.name).join(", ")); else el.removeAttribute("${FILE_ATTRIBUTE}"); } } }; walk(document); })()`;
    const frames = page.frames();
    await Promise.all(frames.map((frame) => frame.evaluate(mark(true)).catch(() => undefined)));
    try {
      const snapshot = (await session.send("DOMSnapshot.captureSnapshot", { computedStyles: [...SNAPSHOT_STYLES] })) as unknown as DomSnapshot;
      return buildOutline(snapshot, this.viewport);
    } finally {
      await Promise.all(frames.map((frame) => frame.evaluate(mark(false)).catch(() => undefined)));
    }
  }

  private async picture(page: Page): Promise<{ data: string; mimeType: string }> {
    const bytes = await page.screenshot({ type: "png", animations: "disabled", caret: "initial" });
    return { data: bytes.toString("base64"), mimeType: "image/png" };
  }

  private async scrollLine(page: Page): Promise<string> {
    const session = await this.cdp(page);
    try {
      const metrics = (await session.send("Page.getLayoutMetrics")) as { cssContentSize: { height: number }; cssVisualViewport: { pageY: number } };
      const total = Math.round(metrics.cssContentSize.height);
      const top = Math.round(metrics.cssVisualViewport.pageY);
      if (total <= this.viewport.height + 1) return "The whole page fits in the picture.";
      return `The picture shows pixels ${top} to ${top + this.viewport.height} of a page ${total} pixels tall. Scroll to see the rest.`;
    } catch {
      return "";
    }
  }

  private async drawMarks(page: Page, marks: Array<{ n: number; item: Actionable }>): Promise<void> {
    await page
      .evaluate(
        ({ boxes, colours }) => {
          const layer = document.createElement("div");
          layer.id = "__claire_marks";
          layer.style.cssText = "position:fixed;left:0;top:0;width:100vw;height:100vh;z-index:2147483647;pointer-events:none;margin:0;padding:0;";
          for (const b of boxes) {
            const colour = colours[b.n % colours.length]!;
            const box = document.createElement("div");
            box.style.cssText = `position:absolute;left:${b.x}px;top:${b.y}px;width:${b.w}px;height:${b.h}px;box-sizing:border-box;border:2px solid ${colour};`;
            const tag = document.createElement("div");
            tag.textContent = String(b.n);
            const above = b.y >= 14;
            tag.style.cssText = `position:absolute;left:-2px;${above ? "top:-15px" : "top:-2px"};background:${colour};color:#fff;font:700 11px/13px Arial,sans-serif;padding:0 3px;white-space:nowrap;`;
            box.appendChild(tag);
            layer.appendChild(box);
          }
          document.documentElement.appendChild(layer);
        },
        { boxes: marks.map((m) => ({ n: m.n, x: Math.round(m.item.box.x), y: Math.round(m.item.box.y), w: Math.round(m.item.box.width), h: Math.round(m.item.box.height) })), colours: MARK_COLOURS },
      )
      .catch(() => undefined);
  }

  private async clearMarks(page: Page): Promise<void> {
    await page.evaluate(() => document.getElementById("__claire_marks")?.remove()).catch(() => undefined);
  }

  /** What the model is shown of the active tab. */
  async observe(view: PageView): Promise<Observation> {
    const page = await this.ensure();
    const header: string[] = [];
    const notices = this.notices;
    this.notices = [];
    for (const notice of notices) header.push(`Note: ${notice}`);
    header.push(`Page title: ${await page.title().catch(() => "")}`);
    header.push(`Address: ${page.url()}`);
    if (this.pages.length > 1) {
      const tabs = await this.tabs();
      header.push(`Tabs: ${tabs.map((t) => `${t.index}${t.active ? " (active)" : ""}: ${t.title || t.url}`).join("; ")}`);
    }

    if (view === "accessibility") {
      const session = await this.cdp(page);
      const { nodes } = (await session.send("Accessibility.getFullAXTree")) as unknown as { nodes: AxNode[] };
      return { text: `${header.join("\n")}\n\nAccessibility tree:\n${buildAccessibilityView(nodes).text}` };
    }
    if (view === "screenshot") {
      header.push(`The picture is ${this.viewport.width} by ${this.viewport.height} pixels. Coordinates count from its top left corner.`);
      const scroll = await this.scrollLine(page);
      if (scroll) header.push(scroll);
      return { text: header.join("\n"), image: await this.picture(page) };
    }

    const outline = await this.outline(page);
    if (view === "dom") return { text: `${header.join("\n")}\n\nPage elements:\n${outline.text}` };
    if (view === "dom+screenshot") {
      header.push(`The picture is ${this.viewport.width} by ${this.viewport.height} pixels. Coordinates count from its top left corner.`);
      const scroll = await this.scrollLine(page);
      if (scroll) header.push(scroll);
      return { text: `${header.join("\n")}\n\nPage elements (the whole page, not only what the picture shows):\n${outline.text}`, image: await this.picture(page) };
    }

    // marks
    const visible = inViewport(outline.actionables, this.viewport);
    this.marks = new Map();
    const marks = visible.map((item, i) => ({ n: i + 1, item }));
    for (const mark of marks) this.marks.set(mark.n, mark.item.backendNodeId);
    await this.drawMarks(page, marks);
    let image: { data: string; mimeType: string };
    try {
      image = await this.picture(page);
    } finally {
      await this.clearMarks(page);
    }
    const scroll = await this.scrollLine(page);
    if (scroll) header.push(scroll);
    const legend = marks.map((m) => `${m.n}: ${m.item.tag}${m.item.label ? ` "${m.item.label}"` : ""}`).join("\n");
    return { text: `${header.join("\n")}\n\nNumbered controls in the picture:\n${legend || "(none)"}`, image };
  }

  /**
   * The active tab's text as a reader would copy it: what the page shows, in
   * reading order, with no markup. For keeping a copy of a page that was read.
   */
  async pageText(): Promise<PageText | undefined> {
    if (!this.browser) return undefined;
    const page = this.pages[this.active];
    if (!page) return undefined;
    try {
      const text = await page.evaluate(() => (document.body ? document.body.innerText : ""));
      return { url: page.url(), title: await page.title(), text };
    } catch {
      return undefined;
    }
  }

  /** The address of the active tab, for the run's own records. */
  address(): string | undefined {
    if (!this.browser) return undefined;
    try {
      return this.pages[this.active]?.url();
    } catch {
      return undefined;
    }
  }

  /**
   * A few words on what an action is aimed at: the kind of control, the
   * question it belongs to, its label. For the run's own records, so a person
   * reading them does not have to guess what `e42` was. Never fails.
   */
  async labelOf(target: Target): Promise<string | undefined> {
    if (!this.browser) return undefined;
    const page = this.pages[this.active];
    if (!page) return undefined;
    try {
      const backendNodeId = "ref" in target ? this.backendId(target.ref) : await this.nodeAt(page, target.x, target.y);
      return (await this.label(page, backendNodeId)) || undefined;
    } catch {
      return undefined;
    }
  }

  private async label(page: Page, backendNodeId: number): Promise<string> {
    const label = await this.call<string>(
      page,
      backendNodeId,
      `function () {
        const clean = (s) => String(s == null ? "" : s).replace(/\\s+/g, " ").trim();
        const el = this.nodeType === 1 ? this : this.parentElement;
        if (!el) return "";
        const tag = el.tagName.toLowerCase();
        const type = clean(el.getAttribute("type")).toLowerCase();
        let name = clean(el.getAttribute("aria-label"));
        const by = el.getAttribute("aria-labelledby");
        if (!name && by) name = clean(by.split(/\\s+/).map((id) => { const n = document.getElementById(id); return n ? n.innerText : ""; }).join(" "));
        if (!name && el.labels && el.labels.length) name = clean(el.labels[0].innerText);
        const field = tag === "input" || tag === "textarea" || tag === "select";
        const pressed = tag === "input" && (type === "submit" || type === "button" || type === "image" || type === "reset");
        if (!name && pressed) name = clean(el.value || el.getAttribute("alt") || el.getAttribute("title"));
        if (!name && field) name = clean(el.getAttribute("placeholder") || el.getAttribute("name") || el.id);
        if (!name && !field) name = clean(el.innerText || el.getAttribute("title") || el.getAttribute("alt"));
        // A choice says little without its question: the legend of its set, or the name of its group.
        let group = "";
        if (type === "radio" || type === "checkbox") {
          const set = el.closest("fieldset, [role=radiogroup], [role=group]");
          if (set) {
            const legend = set.tagName === "FIELDSET" ? set.querySelector("legend") : null;
            const named = set.getAttribute("aria-labelledby");
            if (legend) group = clean(legend.innerText);
            else if (named) group = clean(named.split(/\\s+/).map((id) => { const n = document.getElementById(id); return n ? n.innerText : ""; }).join(" "));
            else group = clean(set.getAttribute("aria-label"));
          }
        }
        const kind = tag === "input" ? (type || "text") : tag === "a" ? "link" : tag;
        return (kind + (group ? " [" + group.slice(0, 90) + "]" : "") + (name ? ' "' + name.slice(0, 90) + '"' : "")).trim();
      }`,
    );
    return label ?? "";
  }

  /** A plain picture of the active tab, for the run's own records. */
  async record(path: string): Promise<void> {
    if (!this.browser) return;
    const page = this.pages[this.active];
    await page?.screenshot({ path, type: "png" }).catch(() => undefined);
  }

  async close(): Promise<void> {
    const browser = this.browser;
    const context = this.context;
    this.browser = undefined;
    this.context = undefined;
    this.pages = [];
    this.pendingChooser = undefined;
    if (this.filmed.length > 0) {
      // A tab's video is whole once its context is closed.
      await context?.close().catch(() => undefined);
      const closedAt = Date.now();
      for (const film of this.filmed.splice(0)) {
        const path = await film.page.video()?.path().catch(() => undefined);
        if (path && existsSync(path)) this.tapes.push({ path, openedAt: film.openedAt, closedAt: film.closedAt ?? closedAt });
      }
    }
    await browser?.close().catch(() => undefined);
    // A cloud session is billed by the minute: end it now, not at its idle limit.
    const remote = this.remote;
    this.remote = undefined;
    await remote?.close();
  }
}

/**
 * A small form-driving browser for tests. It talks to the gym app in process,
 * keeps cookies, follows redirects, and fills forms the way a browser would:
 * it starts from the values the page rendered and only changes named fields.
 * Setting a field the page does not have is an error, so tests catch pages
 * whose fields and save handlers have drifted apart.
 */
import type { Hono } from "hono";
import { parse, type HTMLElement } from "node-html-parser";
import { createApp, EpisodeStore, type EpisodeRuntime } from "../../src/index.ts";
import type { FaultConfig } from "@claire/gym-protocol";

export type FieldValue = string | string[] | boolean | File | null;

export interface SubmitOptions {
  /** Value of the `action` button to press. Default: `next` when the form has one. */
  action?: string;
  /** CSS selector of the form. Default: the first form in <main> that has every named field. */
  form?: string;
  /** Press a submit button that is not an `action` button: its name and value. */
  button?: [name: string, value: string];
}

const ORIGIN = "http://gym.test";

export class TestBrowser {
  readonly cookies = new Map<string, string>();
  url = "";
  status = 0;
  /** The last response was a form sent back with errors. */
  invalid = false;
  html = "";
  doc: HTMLElement = parse("");
  /** Every page seen, in order: status and path. */
  readonly trail: string[] = [];

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  constructor(private readonly app: Hono<any>) {}

  get path(): string {
    return this.url ? new URL(this.url).pathname : "";
  }

  async goto(path: string): Promise<this> {
    return this.request(new URL(path, this.url || ORIGIN).toString(), { method: "GET" });
  }

  private async request(url: string, init: RequestInit): Promise<this> {
    let next = url;
    let options: RequestInit = init;
    for (let hop = 0; hop < 12; hop++) {
      const headers = new Headers(options.headers);
      if (this.cookies.size) headers.set("cookie", [...this.cookies].map(([k, v]) => `${k}=${v}`).join("; "));
      const response = await this.app.request(next, { ...options, headers, redirect: "manual" });
      for (const line of response.headers.getSetCookie()) {
        const [pair = ""] = line.split(";");
        const eq = pair.indexOf("=");
        const name = pair.slice(0, eq).trim();
        const value = pair.slice(eq + 1).trim();
        if (/max-age=0|expires=thu, 01 jan 1970/i.test(line) || value === "") this.cookies.delete(name);
        else this.cookies.set(name, value);
      }
      const location = response.headers.get("location");
      if (response.status >= 300 && response.status < 400 && location) {
        next = new URL(location, next).toString();
        options = { method: "GET" };
        continue;
      }
      this.url = next;
      this.status = response.status;
      this.invalid = response.headers.get("x-gym-form") === "invalid";
      const type = response.headers.get("content-type") ?? "";
      this.html = type.includes("html") || type.includes("text") || type.includes("json") ? await response.text() : "";
      this.doc = parse(this.html);
      this.trail.push(`${response.status} ${this.path}`);
      return this;
    }
    throw new Error(`too many redirects at ${next}`);
  }

  /* ---------------- reading the page ---------------- */

  h1(): string {
    return clean(this.doc.querySelector("h1")?.text);
  }

  text(selector = "main"): string {
    return clean(this.doc.querySelector(selector)?.text);
  }

  all(selector: string): string[] {
    return this.doc.querySelectorAll(selector).map((e) => clean(e.text));
  }

  has(selector: string): boolean {
    return this.doc.querySelector(selector) !== null;
  }

  /** Messages in the error summary at the top of the page. */
  errors(): string[] {
    return this.all("#error-summary li");
  }

  fieldErrors(): Record<string, string> {
    const out: Record<string, string> = {};
    for (const e of this.doc.querySelectorAll(".field-error")) out[(e.getAttribute("id") ?? "").replace(/-error$/, "")] = clean(e.text);
    return out;
  }

  /** Field names of the forms in <main>, for debugging a failing test. */
  describe(): string {
    const lines = [`${this.status} ${this.path} | ${this.h1()}`];
    for (const error of this.errors()) lines.push(`  ! ${error}`);
    for (const form of this.doc.querySelectorAll("main form")) {
      lines.push(`  form ${form.getAttribute("method") ?? "get"} ${form.getAttribute("action") ?? ""}`);
      for (const el of form.querySelectorAll("input, select, textarea, button")) {
        const type = el.getAttribute("type") ?? el.tagName.toLowerCase();
        if (type === "hidden") continue;
        const options = el.tagName === "SELECT" ? ` [${el.querySelectorAll("option").map((o) => o.getAttribute("value") ?? o.text).join("|")}]` : "";
        lines.push(`    ${type} ${el.getAttribute("name") ?? ""}=${el.getAttribute("value") ?? ""}${el.hasAttribute("checked") ? " (checked)" : ""}${options} ${clean(el.tagName === "BUTTON" ? el.text : "")}`);
      }
    }
    return lines.join("\n");
  }

  /* ---------------- acting on the page ---------------- */

  /** Follow a link, chosen by CSS selector or by its exact text. */
  async click(target: string): Promise<this> {
    let link: HTMLElement | null = null;
    try {
      link = this.doc.querySelector(target);
    } catch {
      link = null;
    }
    link ??= this.doc.querySelectorAll("a").find((a) => clean(a.text) === target) ?? null;
    if (!link) throw new Error(`no link "${target}" on ${this.path}\n${this.describe()}`);
    if (link.tagName === "BUTTON") {
      const name = link.getAttribute("name");
      return this.submit({}, { action: name === "action" ? link.getAttribute("value") : undefined, form: formSelectorFor(link) });
    }
    const href = link.getAttribute("href");
    if (!href) throw new Error(`"${target}" has no href on ${this.path}`);
    return this.goto(href);
  }

  /** Fill and send a form. */
  async submit(values: Record<string, FieldValue> = {}, options: SubmitOptions = {}): Promise<this> {
    const names = Object.keys(values);
    const forms = options.form ? this.doc.querySelectorAll(options.form) : this.doc.querySelectorAll("main form");
    const hasAction = (form: HTMLElement, action: string) => form.querySelectorAll('button[name="action"]').some((b) => b.getAttribute("value") === action);
    const form = forms.find(
      (f) => names.every((name) => f.querySelectorAll("[name]").some((e) => e.getAttribute("name") === name)) && (options.action === undefined || hasAction(f, options.action)),
    );
    if (!form) {
      throw new Error(`no form on ${this.path} with fields [${names.join(", ")}]${options.action ? ` and button "${options.action}"` : ""}\n${this.describe()}`);
    }

    const pairs: Array<[string, string | File]> = [];
    for (const el of form.querySelectorAll("input, select, textarea")) {
      const name = el.getAttribute("name");
      if (!name || el.hasAttribute("disabled") || name in values) continue;
      const type = (el.getAttribute("type") ?? "").toLowerCase();
      if (["submit", "button", "file", "image", "reset"].includes(type)) continue;
      if (el.tagName === "SELECT") {
        const picked = el.querySelector("option[selected]") ?? el.querySelector("option");
        pairs.push([name, picked?.getAttribute("value") ?? clean(picked?.text)]);
      } else if (el.tagName === "TEXTAREA") {
        pairs.push([name, el.text]);
      } else if (type === "radio" || type === "checkbox") {
        if (el.hasAttribute("checked")) pairs.push([name, el.getAttribute("value") ?? "on"]);
      } else {
        pairs.push([name, el.getAttribute("value") ?? ""]);
      }
    }
    for (const [name, value] of Object.entries(values)) {
      if (value === null || value === false) continue;
      if (value === true) {
        const box = form.querySelectorAll("input").find((e) => e.getAttribute("name") === name);
        pairs.push([name, box?.getAttribute("value") ?? "on"]);
      } else if (Array.isArray(value)) {
        for (const v of value) pairs.push([name, v]);
      } else {
        checkOffered(form, name, value, this.path);
        pairs.push([name, value]);
      }
    }
    const action = options.action ?? (hasAction(form, "next") ? "next" : undefined);
    if (options.button) {
      const [name, value] = options.button;
      if (!form.querySelectorAll("button").some((e) => e.getAttribute("name") === name && e.getAttribute("value") === value)) {
        throw new Error(`no button ${name}=${value} on ${this.path}\n${this.describe()}`);
      }
      pairs.push([name, value]);
    } else if (action !== undefined) pairs.push(["action", action]);
    else {
      const only = form.querySelectorAll("button[name]").filter((b) => (b.getAttribute("type") ?? "submit") === "submit");
      if (only.length === 1) pairs.push([only[0]!.getAttribute("name")!, only[0]!.getAttribute("value") ?? ""]);
    }

    const method = (form.getAttribute("method") ?? "get").toLowerCase();
    const target = new URL(form.getAttribute("action") || this.url, this.url).toString();
    if (method === "get") {
      const query = new URLSearchParams(pairs.filter((p): p is [string, string] => typeof p[1] === "string"));
      return this.request(`${target.split("?")[0]}?${query}`, { method: "GET" });
    }
    if ((form.getAttribute("enctype") ?? "").includes("multipart")) {
      const body = new FormData();
      for (const [k, v] of pairs) body.append(k, v);
      return this.request(target, { method: "POST", body });
    }
    const body = new URLSearchParams(pairs.filter((p): p is [string, string] => typeof p[1] === "string"));
    return this.request(target, { method: "POST", body, headers: { "content-type": "application/x-www-form-urlencoded" } });
  }
}

/** A radio or select only takes values the page offers. */
function checkOffered(form: HTMLElement, name: string, value: string | File, path: string): void {
  if (typeof value !== "string") return;
  const controls = form.querySelectorAll("[name]").filter((e) => e.getAttribute("name") === name);
  const first = controls[0];
  if (!first) return;
  let offered: string[] | undefined;
  if (first.tagName === "SELECT") offered = first.querySelectorAll("option").map((o) => o.getAttribute("value") ?? clean(o.text));
  else if ((first.getAttribute("type") ?? "") === "radio") offered = controls.map((e) => e.getAttribute("value") ?? "");
  if (offered && !offered.includes(value)) throw new Error(`"${name}" on ${path} does not offer "${value}". It offers: ${offered.join(" | ")}`);
}

function formSelectorFor(button: HTMLElement): string | undefined {
  let node: HTMLElement | null = button;
  while (node && node.tagName !== "FORM") node = node.parentNode as HTMLElement | null;
  const action = node?.getAttribute("action");
  return action ? `form[action="${action}"]` : undefined;
}

const clean = (text: string | undefined): string => (text ?? "").replace(/\s+/g, " ").trim();

/* ------------------------------------------------------------------ */
/* Episodes                                                            */
/* ------------------------------------------------------------------ */

export interface Trial {
  store: EpisodeStore;
  ep: EpisodeRuntime;
  browser: TestBrowser;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  app: Hono<any>;
}

/** Build a fresh gym with one episode and a browser bound to it. Time stands still unless the test moves it. */
export async function startTrial(scenarioId: string, options: { faults?: Partial<FaultConfig>; now?: string; seed?: number } = {}): Promise<Trial> {
  const store = new EpisodeStore(scenarioId);
  const app = createApp(store);
  const ep = store.create({ scenarioId, timeScale: 0, faults: options.faults, now: options.now, seed: options.seed });
  const browser = new TestBrowser(app);
  await browser.goto(`/__gym/enter/${ep.id}`);
  return { store, ep, browser, app };
}

/** The newest message in the simulated mailbox that matches. */
export function lastMail(ep: EpisodeRuntime, match: RegExp, channel?: "email" | "sms" | "postal") {
  return [...ep.state.mail].reverse().find((m) => (!channel || m.channel === channel) && (match.test(m.subject) || match.test(m.body)));
}

export function codeFrom(ep: EpisodeRuntime, channel?: "email" | "sms"): string {
  const mail = [...ep.state.mail].reverse().find((m) => (!channel || m.channel === channel) && /\b\d{6}\b/.test(m.body));
  const code = /\b(\d{6})\b/.exec(mail?.body ?? "")?.[1];
  if (!code) throw new Error("no verification code in the mailbox");
  return code;
}

/**
 * A small form-driving browser for tests, of the gym and of whatever is built
 * on it. It talks to the gym app in process,
 * keeps cookies, follows redirects, and fills forms the way a browser would:
 * it starts from the values the page rendered and only changes named fields.
 * Setting a field the page does not have is an error, so tests catch pages
 * whose fields and save handlers have drifted apart.
 */
import type { Hono } from "hono";
import { parse, type HTMLElement } from "node-html-parser";
import type { FaultConfig } from "@claire/gym-protocol";
import { EpisodeRuntime } from "../core/episode.ts";
import { EpisodeStore } from "../core/store.ts";
import { createApp } from "../http/app.tsx";
import type { PersonFile } from "../seed/kit.ts";
import { getSituation, type Seeded } from "../seed/situations.ts";
import { fieldOf } from "../views/webforms.tsx";

export type FieldValue = string | string[] | boolean | File | null;

export interface SubmitOptions {
  /**
   * The button to press. On SDI Online pages: `next` (Next or Submit), `back`,
   * `draft`, `cancel`, the id of any other button without its `cmd`
   * ("addEmployer" presses `cmdAddEmployer`), or a grid row link as
   * `command:row` ("delete:0"). Elsewhere: the value of the `action` button.
   * Default: `next` when the form has one.
   */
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

  /**
   * Call a myEDD client backend method the way the Lightning components do: a
   * JSON POST to /myedd/apex, carrying this browser's cookies. Returns the parsed
   * response. Lets the fast in-process tests drive the client app's server side
   * without a real browser.
   */
  async apex<T = unknown>(method: string, params: Record<string, unknown> = {}): Promise<T> {
    const headers = new Headers({ "content-type": "application/json" });
    if (this.cookies.size) headers.set("cookie", [...this.cookies].map(([k, v]) => `${k}=${v}`).join("; "));
    const res = await this.app.request(new URL(`/myedd/apex/${method}`, this.url || ORIGIN).toString(), {
      method: "POST",
      headers,
      body: JSON.stringify(params),
    });
    for (const line of res.headers.getSetCookie()) {
      const [pair] = line.split(";");
      const eq = pair!.indexOf("=");
      const name = pair!.slice(0, eq).trim();
      const value = pair!.slice(eq + 1).trim();
      if (/max-age=0|expires=thu, 01 jan 1970/i.test(line) || value === "") this.cookies.delete(name);
      else this.cookies.set(name, value);
    }
    return (await res.json()) as T;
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

  text(selector = MAIN): string {
    return clean(this.doc.querySelector(selector)?.text);
  }

  all(selector: string): string[] {
    return this.doc.querySelectorAll(selector).map((e) => clean(e.text));
  }

  has(selector: string): boolean {
    return this.doc.querySelector(selector) !== null;
  }

  /** A myEDD notice card, by the `data-id` of its slot: `errorCard`, `successCard`, `alreadyRegCard`. */
  card(dataId: string): { header: string; body: string } | undefined {
    const slot = this.doc.querySelector(`[data-id="${dataId}"]`);
    if (!slot) return undefined;
    return { header: clean(slot.querySelector(".card-title-text")?.text), body: clean(slot.querySelector('[id^="cardBody"]')?.text) };
  }

  /** Messages in the error summary at the top of the page. */
  errors(): string[] {
    return [...this.all("#error-summary li"), ...this.all("#pageTitle_ucScreen_validationSummary li")];
  }

  fieldErrors(): Record<string, string> {
    const out: Record<string, string> = {};
    for (const e of this.doc.querySelectorAll(".field-error")) out[(e.getAttribute("id") ?? "").replace(/-error$/, "")] = clean(e.text);
    // myEDD keeps an empty message under every field and hides it with `d-none` until there is something to say.
    for (const e of this.doc.querySelectorAll("p.text-danger")) {
      if (e.classList.contains("d-none") || !clean(e.text)) continue;
      const id = e.getAttribute("id") ?? "";
      const control = this.doc.querySelectorAll("[aria-describedby]").find((c) => c.getAttribute("aria-describedby") === id);
      const dropdown = closestTag(e, "C-ENHANCED-DROPDOWN")?.querySelector('input[type="hidden"]');
      out[control?.getAttribute("name") ?? dropdown?.getAttribute("name") ?? id] = clean(e.text);
    }
    return out;
  }

  /** Field names of the forms in <main>, for debugging a failing test. */
  describe(): string {
    const lines = [`${this.status} ${this.path} | ${this.h1()}`];
    for (const error of this.errors()) lines.push(`  ! ${error}`);
    const webForm = this.webForm();
    for (const form of webForm ? [webForm] : this.doc.querySelectorAll(FORMS)) {
      lines.push(`  form ${form.getAttribute("method") ?? "get"} ${form.getAttribute("action") ?? ""}`);
      for (const el of form.querySelectorAll("input, select, textarea, button")) {
        const type = el.getAttribute("type") ?? el.tagName.toLowerCase();
        if (type === "hidden") continue;
        if (webForm && !(el.getAttribute("id") ?? "").startsWith("main_")) continue;
        const options = el.tagName === "SELECT" ? ` [${el.querySelectorAll("option").map((o) => o.getAttribute("value") ?? o.text).join("|")}]` : "";
        lines.push(`    ${type} ${el.getAttribute("name") ?? ""}=${el.getAttribute("value") ?? ""}${el.hasAttribute("checked") ? " (checked)" : ""}${options} ${clean(el.tagName === "BUTTON" ? el.text : "")}`);
      }
    }
    return lines.join("\n");
  }

  /* ---------------- acting on the page ---------------- */

  /**
   * Follow a link or press a button, chosen by CSS selector or by its exact text.
   * myEDD links have no `href`; the gym says where each goes in `data-gym-href`
   * (a plain move) or `data-gym-post` (an action sent as a POST), and the page
   * script follows those. This does the same.
   */
  async click(target: string): Promise<this> {
    let link: HTMLElement | null = null;
    try {
      link = this.doc.querySelector(target);
    } catch {
      link = null;
    }
    link ??= this.doc.querySelectorAll("a, button").find((a) => clean(a.text) === target && !isHidden(a)) ?? null;
    link ??= this.doc.querySelectorAll('input[type="submit"]').find((a) => a.getAttribute("value") === target) ?? null;
    if (!link) throw new Error(`no link "${target}" on ${this.path}\n${this.describe()}`);
    // SDI Online: a submit button, or a link that posts the page's one form.
    const webForm = this.webForm();
    if (webForm && link.tagName === "INPUT") return this.postWebForm(webForm, defaults(webForm), { button: link });
    const postBack = /^javascript:__doPostBack\('([^']*)','([^']*)'\)/.exec(link.getAttribute("href") ?? "");
    if (webForm && postBack) return this.postWebForm(webForm, defaults(webForm), { target: postBack[1]!, argument: postBack[2]! });
    const post = link.getAttribute("data-gym-post");
    if (post) return this.request(new URL(post, this.url).toString(), { method: "POST", body: new URLSearchParams(), headers: { "content-type": "application/x-www-form-urlencoded" } });
    const move = link.getAttribute("data-gym-href");
    if (move) return this.goto(move);
    if (link.tagName === "BUTTON") {
      const name = link.getAttribute("name");
      if (name && name !== "action") return this.submit({}, { button: [name, link.getAttribute("value") ?? ""], form: formSelectorFor(link) });
      return this.submit({}, { action: name === "action" ? link.getAttribute("value") : undefined, form: formSelectorFor(link) });
    }
    const href = link.getAttribute("href");
    if (!href) throw new Error(`"${target}" has no href on ${this.path}`);
    return this.goto(href);
  }

  /**
   * What a field of an SDI Online page holds as drawn: the text, the chosen
   * option, or "" when nothing is chosen. Undefined when the page has no such field.
   */
  answer(field: string): string | undefined {
    const form = this.webForm();
    if (!form) return undefined;
    const drawn = form.querySelectorAll("input, select, textarea").some((el) => fieldOf(el.getAttribute("name") ?? "") === field);
    if (!drawn) return undefined;
    const held = defaults(form).filter(([name, value]) => fieldOf(name) === field && typeof value === "string");
    return held.map(([, value]) => value as string).join(",");
  }

  /** The hidden state field of an SDI Online page. */
  viewState(): string {
    return this.webForm()?.querySelector('input[name="__VIEWSTATE"]')?.getAttribute("value") ?? "";
  }

  /** The one form of an SDI Online (ASP.NET WebForms) page, if this is one. */
  private webForm(): HTMLElement | null {
    const form = this.doc.querySelector("form#form");
    return form?.querySelector('input[name="__VIEWSTATE"]') ? form : null;
  }

  private postWebForm(form: HTMLElement, pairs: Pairs, how: { button?: HTMLElement; target?: string; argument?: string }): Promise<this> {
    set(pairs, "__EVENTTARGET", how.target ?? "");
    set(pairs, "__EVENTARGUMENT", how.argument ?? "");
    if (how.button) pairs.push([how.button.getAttribute("name") ?? "", how.button.getAttribute("value") ?? ""]);
    const target = new URL(form.getAttribute("action") || this.url, this.url).toString();
    if (pairs.some(([, v]) => typeof v !== "string")) {
      const body = new FormData();
      for (const [k, v] of pairs) body.append(k, v);
      return this.request(target, { method: "POST", body });
    }
    return this.request(target, { method: "POST", body: new URLSearchParams(pairs as Array<[string, string]>), headers: { "content-type": "application/x-www-form-urlencoded" } });
  }

  /**
   * Fill and send an SDI Online page. Fields are named as the page code names
   * them ("lastDayWorked"); the control names are worked out here. Changing an
   * answer that redraws the page (it brings up a follow-up question) posts the
   * page back first, as the browser would, and the rest is filled in on the
   * page that comes back.
   */
  private async submitWebForm(values: Record<string, FieldValue>, options: SubmitOptions): Promise<this> {
    const pending = new Map(Object.entries(values));
    for (let round = 0; round < 20; round++) {
      const form = this.webForm();
      if (!form) throw new Error(`fields [${[...pending.keys()].join(", ")}] are left to fill in, but ${this.path} is not a form\n${this.describe()}`);
      const pairs = defaults(form);
      let redraw: string | undefined;
      for (const [key, value] of [...pending]) {
        const controls = form.querySelectorAll("input, select, textarea").filter((el) => {
          const name = el.getAttribute("name") ?? "";
          // A greyed-out control cannot be typed in: its value waits for the redraw that opens it.
          return (name === key || fieldOf(name) === key) && !el.hasAttribute("disabled");
        });
        if (controls.length === 0) continue;
        pending.delete(key);
        const target = fill(pairs, controls, key, value, this.path);
        redraw ??= target;
      }
      if (redraw) {
        await this.postWebForm(form, pairs, { target: redraw });
        continue;
      }
      if (pending.size) throw new Error(`no field [${[...pending.keys()].join(", ")}] on ${this.path}\n${this.describe()}`);

      if (options.button) {
        const [name, value] = options.button;
        const button = form.querySelectorAll('input[type="submit"]').find((e) => e.getAttribute("name") === name && (e.getAttribute("value") ?? "") === value);
        if (!button) throw new Error(`no button ${name}=${value} on ${this.path}\n${this.describe()}`);
        return this.postWebForm(form, pairs, { button });
      }
      const button = (...ids: string[]) => ids.map((id) => form.querySelector(`#main_${id}`)).find((b) => b !== null) ?? undefined;
      const action = options.action;
      if (action === undefined) return this.postWebForm(form, pairs, { button: button("cmdNext", "cmdSubmit") });
      const row = /^([a-zA-Z]+):(\d+)$/.exec(action);
      if (row) {
        const argument = `${row[1]!.charAt(0).toUpperCase()}${row[1]!.slice(1)}$${row[2]}`;
        const link = form.querySelectorAll("a").find((a) => (a.getAttribute("href") ?? "").includes(`'${argument}')`));
        const target = /__doPostBack\('([^']*)'/.exec(link?.getAttribute("href") ?? "")?.[1];
        if (!target) throw new Error(`no row link "${action}" on ${this.path}\n${this.describe()}`);
        return this.postWebForm(form, pairs, { target, argument });
      }
      const named: Record<string, string[]> = { next: ["cmdNext", "cmdSubmit"], back: ["cmdBack"], draft: ["cmdSaveAsDraft"], cancel: ["cmdCancel"] };
      const pascal = action.charAt(0).toUpperCase() + action.slice(1);
      const pressed = button(...(named[action] ?? [`cmd${pascal}`, `lnk${pascal}`]));
      if (!pressed) throw new Error(`no button "${action}" on ${this.path}\n${this.describe()}`);
      if (pressed.tagName === "A") {
        const target = /__doPostBack\('([^']*)'/.exec(pressed.getAttribute("href") ?? "")?.[1] ?? "";
        return this.postWebForm(form, pairs, { target });
      }
      return this.postWebForm(form, pairs, { button: pressed });
    }
    throw new Error(`the page at ${this.path} kept redrawing`);
  }

  /** Fill and send a form. */
  async submit(values: Record<string, FieldValue> = {}, options: SubmitOptions = {}): Promise<this> {
    if (!options.form && this.webForm()) return this.submitWebForm(values, options);
    const names = Object.keys(values);
    const forms = options.form ? this.doc.querySelectorAll(options.form) : this.doc.querySelectorAll(FORMS);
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
      if (!form.querySelectorAll("button").some((e) => e.getAttribute("name") === name && (e.getAttribute("value") ?? "") === value)) {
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

type Pairs = Array<[string, string | File]>;

/** What the form would post as it stands. */
function defaults(form: HTMLElement): Pairs {
  const pairs: Pairs = [];
  for (const el of form.querySelectorAll("input, select, textarea")) {
    const name = el.getAttribute("name");
    if (!name || el.hasAttribute("disabled")) continue;
    const type = (el.getAttribute("type") ?? "").toLowerCase();
    if (["submit", "button", "file", "image", "reset"].includes(type)) continue;
    if (el.tagName === "SELECT") {
      const picked = el.querySelector("option[selected]") ?? el.querySelector("option");
      pairs.push([name, picked?.getAttribute("value") ?? clean(picked?.text)]);
    } else if (el.tagName === "TEXTAREA") pairs.push([name, el.text]);
    else if (type === "radio" || type === "checkbox") {
      if (el.hasAttribute("checked")) pairs.push([name, el.getAttribute("value") ?? "on"]);
    } else pairs.push([name, el.getAttribute("value") ?? ""]);
  }
  return pairs;
}

function set(pairs: Pairs, name: string, ...values: Array<string | File>): void {
  for (let i = pairs.length - 1; i >= 0; i--) if (pairs[i]![0] === name) pairs.splice(i, 1);
  for (const v of values) pairs.push([name, v]);
}

/** Target of the post a control makes when it changes, if it makes one. */
function redrawTarget(el: HTMLElement): string | undefined {
  const script = `${el.getAttribute("onclick") ?? ""} ${el.getAttribute("onchange") ?? ""}`.replaceAll("&#39;", "'").replaceAll("\\'", "'");
  return /__doPostBack\('([^']*)'/.exec(script)?.[1];
}

/** Put one answer into the pairs. Returns the post target when the change redraws the page. */
function fill(pairs: Pairs, controls: HTMLElement[], key: string, value: FieldValue, path: string): string | undefined {
  const first = controls[0]!;
  const name = first.getAttribute("name")!;
  const type = (first.getAttribute("type") ?? "").toLowerCase();
  const before = JSON.stringify(pairs.filter(([n]) => controls.some((c) => c.getAttribute("name") === n)));
  let source: HTMLElement | undefined = first;
  if (type === "checkbox" && controls.some((c) => /\$cblValue\$\d+$/.test(c.getAttribute("name") ?? ""))) {
    // A list of tick boxes: every box has its own name and value.
    const want = value === null || value === false ? [] : Array.isArray(value) ? value : [String(value)];
    for (const box of controls) {
      const boxName = box.getAttribute("name")!;
      const on = want.includes(box.getAttribute("value") ?? "");
      if (on !== box.hasAttribute("checked")) source = box;
      set(pairs, boxName, ...(on ? [box.getAttribute("value") ?? "on"] : []));
    }
    // A value the page does not offer still goes out, so tests can post what a browser never would.
    const offered = controls.map((c) => c.getAttribute("value"));
    want.filter((v) => !offered.includes(v)).forEach((v, i) => pairs.push([`${name.replace(/\$\d+$/, "")}$${controls.length + i}`, v]));
  } else if (type === "checkbox") {
    const on = value === true || value === "on" || value === "true";
    set(pairs, name, ...(on ? [first.getAttribute("value") ?? "on"] : []));
  } else if (value === null || value === false) set(pairs, name);
  else if (value === true) set(pairs, name, first.getAttribute("value") ?? "on");
  else if (Array.isArray(value)) set(pairs, name, ...value);
  else {
    checkOffered(first.parentNode as HTMLElement, name, value, path, controls);
    set(pairs, name, value);
    if (type === "radio") source = controls.find((c) => c.getAttribute("value") === value);
  }
  const after = JSON.stringify(pairs.filter(([n]) => controls.some((c) => c.getAttribute("name") === n)));
  if (before === after || !source) return undefined;
  return redrawTarget(source) ?? (key === name ? undefined : controls.map(redrawTarget).find(Boolean));
}

/** A radio or select only takes values the page offers. */
function checkOffered(form: HTMLElement, name: string, value: string | File, path: string, known?: HTMLElement[]): void {
  if (typeof value !== "string") return;
  const controls = known ?? form.querySelectorAll("[name]").filter((e) => e.getAttribute("name") === name);
  const first = controls[0];
  if (!first) return;
  let offered: string[] | undefined;
  if (first.tagName === "SELECT") offered = first.querySelectorAll("option").map((o) => o.getAttribute("value") ?? clean(o.text));
  else if ((first.getAttribute("type") ?? "") === "radio") offered = controls.map((e) => e.getAttribute("value") ?? "");
  else if (first.getAttribute("data-gym") === "dropdown-value") offered = (closestTag(first, "C-ENHANCED-DROPDOWN")?.querySelectorAll("li[data-value]") ?? []).map((o) => o.getAttribute("data-value") ?? "");
  if (offered && !offered.includes(value)) throw new Error(`"${name}" on ${path} does not offer "${value}". It offers: ${offered.join(" | ")}`);
}

function formSelectorFor(button: HTMLElement): string | undefined {
  let node: HTMLElement | null = button;
  while (node && node.tagName !== "FORM") node = node.parentNode as HTMLElement | null;
  const action = node?.getAttribute("action");
  return action ? `form[action="${action}"]` : undefined;
}

/** Inside something the page does not show: a `hidden` element, or a `<template>` the script has not used yet. */
function isHidden(node: HTMLElement): boolean {
  for (let at: HTMLElement | null = node; at; at = at.parentNode as HTMLElement | null) {
    if (at.hasAttribute?.("hidden") || at.tagName === "TEMPLATE") return true;
  }
  return false;
}

function closestTag(node: HTMLElement, tag: string): HTMLElement | null {
  let at: HTMLElement | null = node;
  while (at && at.tagName !== tag) at = at.parentNode as HTMLElement | null;
  return at;
}

/** The page body: `<main>` on SDI Online, `.main-content` on myEDD (which has no `<main>`). */
const MAIN = "main, .main-content";
const FORMS = "main form, .main-content form";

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
  /** What the starting state was built from: the person's plan, the ids of the claims on file. */
  notes: Record<string, unknown>;
  /** The papers the person has on hand. */
  files: PersonFile[];
}

export interface TrialOptions {
  faults?: Partial<FaultConfig>;
  now?: string;
  seed?: number;
  /** For a trial that goes on from another's state: where that one's number stream stood (`ep.rng.position`). */
  random?: number;
}

/** Build a fresh gym with one episode in a named starting state and a browser bound to it. Time stands still unless the test moves it. */
export async function startTrial(situationId: string, options: TrialOptions = {}): Promise<Trial> {
  const situation = getSituation(situationId);
  if (!situation) throw new Error(`no situation named "${situationId}"`);
  const now = options.now ?? situation.defaultNow;
  return startTrialFrom(situation.build({ start: new Date(now), seed: options.seed ?? 1 }), { ...options, now });
}

/** The same, from a state that was built already. `now` is the time it was built for. */
export async function startTrialFrom(seeded: Seeded, options: TrialOptions & { now: string }): Promise<Trial> {
  const store = new EpisodeStore();
  const app = createApp(store);
  const ep = store.create({ state: seeded.state, timeScale: 0, faults: options.faults, now: options.now, seed: options.seed, random: options.random });
  const browser = new TestBrowser(app);
  await browser.goto(`/__gym/enter/${ep.id}`);
  return { store, ep, browser, app, notes: seeded.notes, files: seeded.files ?? [] };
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

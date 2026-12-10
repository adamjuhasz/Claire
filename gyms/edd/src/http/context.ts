import type { Context } from "hono";
import type { EpisodeRuntime, WebSession } from "../core/episode.ts";
import type { MyEddAccount, SdioProfile } from "../domain/types.ts";

export interface SiteEnv {
  Variables: {
    ep: EpisodeRuntime;
    session: WebSession;
    account: MyEddAccount;
    profile: SdioProfile;
    /** Parsed form fields of the current POST, already logged. */
    form: Record<string, string | string[]>;
    /** Uploaded files of the current POST, by field name. */
    files: Record<string, File>;
  };
}

export type Ctx = Context<SiteEnv>;

export const EPISODE_COOKIE = "gym_episode";
export const SESSION_COOKIE = "EDDSESSION";

/** Read one form field as a trimmed string. Missing fields read as "". */
export function field(c: Ctx, name: string): string {
  const value = c.get("form")[name];
  if (Array.isArray(value)) return (value[value.length - 1] ?? "").trim();
  return (value ?? "").trim();
}

/** Read a repeated form field (checkbox group) as a list. */
export function fields(c: Ctx, name: string): string[] {
  const value = c.get("form")[name];
  if (value === undefined) return [];
  return (Array.isArray(value) ? value : [value]).map((v) => v.trim()).filter(Boolean);
}

export function checked(c: Ctx, name: string): boolean {
  const v = field(c, name);
  return v === "on" || v === "true" || v === "1" || v === "Y";
}

/**
 * Send a rendered page. Adds the doctype JSX leaves out.
 *
 * Callers pass 400 for a form that came back with errors. Like most
 * server-rendered form sites, the gym answers those with HTTP 200 and the
 * errors on the page; the `x-gym-form: invalid` header lets a harness tell.
 */
export async function page(c: Ctx, node: unknown, status: 200 | 400 | 403 | 404 | 500 | 503 = 200): Promise<Response> {
  // A page built from an async component turns into text through a promise.
  const resolved = await node;
  const html = typeof resolved === "string" ? resolved : String(await (resolved as { toString(): string | Promise<string> }).toString());
  if (status === 400) {
    c.header("x-gym-form", "invalid");
    return c.html(`<!DOCTYPE html>${html}`, 200);
  }
  return c.html(`<!DOCTYPE html>${html}`, status);
}

/** Redirect after a POST so a reload does not post again. */
export function go(c: Ctx, path: string): Response {
  return c.redirect(path, 303);
}

export function flash(c: Ctx, kind: "success" | "error" | "info", text: string, title?: string): void {
  c.get("session").flash = { kind, text, title };
}

/** Form values as the views want them, for redisplay after an error. */
export function formValues(c: Ctx): Record<string, string | string[] | undefined> {
  return { ...c.get("form") };
}

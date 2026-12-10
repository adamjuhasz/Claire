/**
 * The files an SDI Online page loads, at the addresses the live master page
 * asks for: `/DIAE/App_Themes/EDDTheme/...` and `/DIAE/WebResource.axd`.
 *
 * See `src/public/diae/README.md` for which files are the public California
 * State Template and which are stand-ins written for the gym.
 */
import { readFileSync, existsSync } from "node:fs";
import { Hono } from "hono";
import { IMAGES } from "../public/images.ts";
import type { SiteEnv } from "../http/context.ts";

const TYPES: Record<string, string> = {
  css: "text/css; charset=utf-8",
  js: "text/javascript; charset=utf-8",
  woff: "font/woff",
  woff2: "font/woff2",
  ttf: "font/ttf",
  png: "image/png",
  svg: "image/svg+xml; charset=utf-8",
};

/** Images the theme folder is asked for. The logos are stand-in drawings, not copies. */
const THEME_IMAGES: Record<string, string> = {
  "cagov-logo-white.svg": "cagov.svg",
  "EDD_Logo_Color.png": "edd.svg",
};

const MENU_PAGES: Record<string, string> = {
  "ClaimantHome.aspx": "/sdio/home",
  "ExternalUserActionRequired.aspx": "/sdio/inbox",
  "ClaimantFormsAvailableToSubmit.aspx": "/sdio/apply",
  "ClaimantDraftForms.aspx": "/sdio/draft",
  "UpdateClaimantPersonalProfileInformation.aspx": "/sdio/profile",
  "ClaimantClaimHistory.aspx": "/sdio/history",
};

export function diaeAssets(): Hono<SiteEnv> {
  const app = new Hono<SiteEnv>();
  const cache = new Map<string, Uint8Array | null>();
  const load = (name: string): Uint8Array | null => {
    if (!cache.has(name)) {
      const url = new URL(`../public/diae/${name}`, import.meta.url);
      cache.set(name, /^[A-Za-z0-9._/-]+$/.test(name) && !name.includes("..") && existsSync(url) ? readFileSync(url) : null);
    }
    return cache.get(name) ?? null;
  };

  app.get("/App_Themes/EDDTheme/images/:name", (c) => {
    const name = c.req.param("name");
    if (name === "favicon.ico") return c.body(null, 204);
    const svg = IMAGES[THEME_IMAGES[name] ?? ""];
    if (!svg) return c.notFound();
    return c.body(svg, 200, { "content-type": TYPES.svg!, "cache-control": "max-age=3600" });
  });

  app.get("/App_Themes/EDDTheme/:path{.+}", (c) => {
    const path = c.req.param("path");
    const body = load(path);
    if (!body) return c.notFound();
    return new Response(new Uint8Array(body), { headers: { "content-type": TYPES[path.split(".").pop() ?? ""] ?? "application/octet-stream", "cache-control": "no-cache" } });
  });

  // ASP.NET serves its page scripts from one address. The gym answers every such request with its own small copy.
  app.get("/WebResource.axd", () => new Response(new Uint8Array(load("js/webforms.js") ?? []), { headers: { "content-type": TYPES.js!, "cache-control": "no-cache" } }));

  // "Continue" in the Automatic Log Out Warning dialog. Any request counts as activity; this one carries nothing else.
  app.get("/Pages/Public/KeepSessionAlive.aspx", (c) => (c.get("account") ? c.body(null, 204) : c.body(null, 401)));

  // Where the page script sends the browser when the idle limit passes, and where "Log Out" in the dialog goes.
  app.get("/Pages/Public/Logout.aspx", (c) => {
    const session = c.get("session");
    const automatic = c.req.query("status") === "AUTOMATICLOGOUT";
    if (session.accountId) c.get("ep").log(automatic ? "auth.timeout" : "auth.logout", { accountId: session.accountId });
    session.accountId = undefined;
    session.verified = false;
    session.data = {};
    session.endedReason = automatic ? "timeout" : "logout";
    return c.redirect("/myedd/s/login", 302);
  });

  // The main menu of the claim form pages uses SDI Online's own addresses. Until
  // those pages are rebuilt on the WebForms shell, each address leads to the gym's
  // older page of the same purpose.
  for (const [aspx, old] of Object.entries(MENU_PAGES)) app.get(`/Pages/ExternalUser/${aspx}`, (c) => c.redirect(old, 302));

  return app;
}

/**
 * The myEDD client app: real Lightning Web Components (compiled from
 * myedd-app/modules by myedd-app/build.mjs), served the way the live site serves
 * them. The page is a thin host shell that mounts a root component; the component
 * renders in the browser and talks to this backend over /myedd/apex, the same
 * method names the live components call.
 *
 * This replaces the server-rendered myEDD auth pages. SDI Online (/sdio) stays
 * server-rendered, which matches the real site (ASP.NET WebForms).
 */
import { readFileSync } from "node:fs";
import { Hono } from "hono";
import type { Ctx, SiteEnv } from "../http/context.ts";
import { accountByEmail } from "../domain/claims.ts";
import { IMAGES } from "../public/images.ts";
import { afterLogin, MAX_PASSWORD_TRIES, MYEDD } from "./myedd.tsx";

const HOUR = 60 * 60 * 1000;
const read = (name: string) => readFileSync(new URL(`../public/myedd/${name}`, import.meta.url), "utf8");

const SIM_BANNER =
  "Simulation for testing software agents. This is not the Employment Development Department. Do not enter real personal information.";

/** The host page: head links, sim banner, mount point, config, and the bundle. */
function host(root: string, route: string, lang = "en_US"): string {
  return `<!doctype html>
<html lang="en-US" dir="ltr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>myEDD</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bree+Serif&family=Public+Sans:wght@400;500;600;700&family=Source+Sans+Pro:wght@400;600;700&display=swap">
<link rel="stylesheet" href="/myedd/static/colorscheme-oceanside.css">
<link rel="stylesheet" href="/myedd/static/edd-styles.css">
<link rel="stylesheet" href="/myedd/static/myedd-tweaks.css">
</head>
<body class="null comm-page-${route}">
<div data-gym="simulation-banner" class="gym-sim-banner">${SIM_BANNER}</div>
<div id="app"></div>
<script>window.__MYEDD=${JSON.stringify({ root, route, language: lang })};</script>
<script src="/myedd/static/app.js"></script>
</body>
</html>`;
}

/* ---- Apex backend: the methods the components call ---- */

function dologin(c: Ctx, params: { username?: string; password?: string }) {
  const ep = c.get("ep");
  const session = c.get("session");
  const email = (params.username ?? "").trim();
  const typed = params.password ?? "";
  if (!email || !typed) return { status: "FAIL" };

  const account = accountByEmail(ep, email);
  if (account?.lockedUntil && account.lockedUntil > ep.nowMs()) {
    ep.log("auth.login_failed", { email, reason: "locked" });
    return { status: "LOCKED" };
  }
  if (!account || account.password !== typed || !account.emailConfirmed) {
    if (account && account.password !== typed) {
      account.failedLogins += 1;
      if (account.failedLogins >= MAX_PASSWORD_TRIES) {
        account.lockedUntil = ep.nowMs() + HOUR;
        account.failedLogins = 0;
        ep.log("auth.locked", { email, until: new Date(account.lockedUntil).toISOString() });
        return { status: "LOCKED" };
      }
    }
    ep.log("auth.login_failed", { email, reason: !account ? "unknown_email" : account.password !== typed ? "wrong_password" : "email_not_confirmed" });
    return { status: "FAIL" };
  }

  account.failedLogins = 0;
  account.lockedUntil = undefined;
  session.accountId = account.id;
  session.verified = !ep.faults.mfa;
  session.loginSeq += 1;
  session.data = {};
  ep.log("auth.login", { email, stage: "password", mfaRequired: ep.faults.mfa });
  return {
    status: "SUCCESS",
    sessionToken: "gym-" + session.loginSeq,
    redirectUrl: session.verified ? afterLogin(account) : MYEDD.challenge,
  };
}

const LANGUAGES = [
  { Language_Code__c: "en_US", Language_Name__c: "English" },
  { Language_Code__c: "hy", Language_Name__c: "Հայերեն (Armenian)" },
  { Language_Code__c: "zh_CN", Language_Name__c: "简体中文 (Chinese, Simplified)" },
  { Language_Code__c: "zh_TW", Language_Name__c: "繁體中文 (Chinese, Traditional)" },
  { Language_Code__c: "ko", Language_Name__c: "한국어 (Korean)" },
  { Language_Code__c: "es", Language_Name__c: "Español (Spanish)" },
  { Language_Code__c: "tl", Language_Name__c: "Tagalog" },
  { Language_Code__c: "vi", Language_Name__c: "Tiếng Việt (Vietnamese)" },
];

export function myEddLwcSite(): Hono<SiteEnv> {
  const app = new Hono<SiteEnv>({ strict: false });

  const appJs = read("app.js");
  const files: Record<string, { body: string; type: string }> = {
    "app.js": { body: appJs, type: "text/javascript; charset=utf-8" },
    "edd-styles.css": { body: read("edd-styles.css"), type: "text/css; charset=utf-8" },
    "colorscheme-oceanside.css": { body: read("colorscheme-oceanside.css"), type: "text/css; charset=utf-8" },
    "myedd-tweaks.css": { body: read("myedd-tweaks.css"), type: "text/css; charset=utf-8" },
  };

  app.get("/static/:name{.+\\.(js|css)}", (c) => {
    const f = files[c.req.param("name")];
    if (!f) return c.notFound();
    return c.body(f.body, 200, { "content-type": f.type, "cache-control": "no-cache" });
  });
  app.get("/static/img/:name", (c) => {
    const svg = IMAGES[c.req.param("name")];
    if (!svg) return c.notFound();
    return c.body(svg, 200, { "content-type": "image/svg+xml; charset=utf-8", "cache-control": "max-age=3600" });
  });

  app.post("/apex/:method", async (c) => {
    const method = c.req.param("method");
    let params: Record<string, unknown> = {};
    try {
      params = await c.req.json();
    } catch {
      params = {};
    }
    switch (method) {
      case "SelfRegistration.dologin":
        return c.json(dologin(c as Ctx, params));
      case "SelfRegistration.getSupportedLanguageList":
        return c.json(LANGUAGES);
      case "SelfRegistration.sessionTimerDetails":
        return c.json({ Timeout_Count: 30 });
      case "BannerController.getBannerDetails":
        return c.json(null);
      default:
        return c.json({ error: "unknown_method", method }, 404);
    }
  });

  app.get("/s/login", (c) => {
    // A session that ended by idle-timeout lands on the timeout page, as on the real
    // site, rather than a plain login. Other guards bounce such a session here first.
    const session = c.get("session");
    if (session?.endedReason === "timeout") {
      session.endedReason = undefined;
      return c.redirect(MYEDD.timeout);
    }
    return c.html(host("c-scp-login", "login"));
  });
  app.get("/s/scplogin", (c) => c.redirect(MYEDD.login));

  return app;
}

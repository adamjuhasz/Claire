import { readFileSync } from "node:fs";
import { Hono } from "hono";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import { controlApi } from "../control/api.ts";
import type { EpisodeRuntime } from "../core/episode.ts";
import type { EpisodeStore } from "../core/store.ts";
import { accountById, purgeExpiredDrafts } from "../domain/claims.ts";
import { mailSite } from "../sites/mail.tsx";
import { myEddSite } from "../sites/myedd.tsx";
import { myEddLwcSite, myEddResources } from "../sites/myedd-lwc.tsx";
import { pflAttachmentSite } from "../sites/pfl.tsx";
import { registerSite } from "../sites/register.tsx";
import { registrationPages } from "../sites/registration.tsx";
import { claimFormSite, claimantPages, hostedPaymentSite, profilePages, sdioSite } from "../sites/sdio.tsx";
import { diaeAssets } from "../sites/diae-assets.ts";
import { IMAGES } from "../public/images.ts";
import { MyEddPage } from "../views/myedd.tsx";
import { EPISODE_COOKIE, page, SESSION_COOKIE, type Ctx, type SiteEnv } from "./context.ts";

const asset = (name: string) => readFileSync(new URL(`../public/${name}`, import.meta.url), "utf8");

const INFO: Record<string, { title: string; body: string }> = {
  contact: {
    title: "Contact EDD",
    body: "Disability Insurance: 1-800-480-3287. Paid Family Leave: 1-877-238-4373. Representatives are available 8 a.m. to 5 p.m. (Pacific time), Monday through Friday, except on state holidays.",
  },
  conditions: { title: "Conditions of Use", body: "This is a simulated site for testing software. No real services are offered here." },
  privacy: { title: "Privacy Policy", body: "This simulation stores what you type in memory for the length of a test episode. Do not enter real personal information." },
  accessibility: { title: "Accessibility", body: "This simulated site follows the structure of the pages it imitates, including labels and landmarks." },
  "not-simulated": { title: "Not Part of This Simulation", body: "This service is not part of this simulation. Return to myEDD Home and select SDI Online." },
};

export function createApp(store: EpisodeStore): Hono<SiteEnv> {
  const app = new Hono<SiteEnv>({ strict: false });
  const css = asset("site.css");
  const js = asset("site.js");

  app.get("/static/site.css", (c) => c.body(css, 200, { "content-type": "text/css; charset=utf-8", "cache-control": "no-cache" }));
  app.get("/static/site.js", (c) => c.body(js, 200, { "content-type": "text/javascript; charset=utf-8", "cache-control": "no-cache" }));
  app.get("/static/img/:name", (c) => {
    const svg = IMAGES[c.req.param("name")];
    if (!svg) return c.notFound();
    return c.body(svg, 200, { "content-type": "image/svg+xml; charset=utf-8", "cache-control": "max-age=3600" });
  });
  app.get("/static/info/:name", (c) => {
    const info = INFO[c.req.param("name")] ?? INFO.contact!;
    return page(
      c as Ctx,
      <MyEddPage title={info.title} plain narrow>
        <h1>{info.title}</h1>
        <p>{info.body}</p>
        <p>
          <a href="/myedd/s/">Return to myEDD</a>
        </p>
      </MyEddPage>,
    );
  });
  app.get("/favicon.ico", (c) => c.body(null, 204));
  app.get("/robots.txt", (c) => c.text("User-agent: *\nDisallow: /\n"));

  app.route("/__gym", controlApi(store));

  app.get("/", (c) =>
    page(
      c as Ctx,
      <MyEddPage title="EDD Gym" plain narrow>
        <h1>EDD Gym</h1>
        <p>
          A local simulation of California's myEDD and SDI Online sites for testing browser agents on Disability Insurance
          and Paid Family Leave claims. Nothing here talks to the real Employment Development Department.
        </p>
        <ul>
          <li>
            <a href="/myedd/s/login">Simulated myEDD login</a> (default episode)
          </li>
          <li>
            <a href="/mail">Simulated mailbox</a> (verification codes and notices land here)
          </li>
          <li>
            <a href="/__gym/situations">Starting states</a> and <a href="/__gym/health">control API</a>
          </li>
        </ul>
      </MyEddPage>,
    ),
  );

  /* ---------------- everything below is "the website" ---------------- */

  const site = new Hono<SiteEnv>();

  site.use("*", async (c, next) => {
    const ep = resolveEpisode(store, c);
    c.set("ep", ep);
    if (ep.faults.latencyMs > 0) await new Promise((resolve) => setTimeout(resolve, ep.faults.latencyMs));
    ep.runDueJobs();
    purgeExpiredDrafts(ep);

    // Form posts: parse once, keep files apart, record what was sent.
    const form: Record<string, string | string[]> = {};
    const files: Record<string, File> = {};
    if (c.req.method === "POST") {
      const body = await c.req.parseBody({ all: true });
      for (const [key, value] of Object.entries(body)) {
        if (Array.isArray(value)) {
          form[key] = value.filter((v): v is string => typeof v === "string");
          const file = value.find((v) => typeof v !== "string");
          if (file && typeof file !== "string") files[key] = file;
        } else if (typeof value === "string") form[key] = value;
        else files[key] = value;
      }
    }
    c.set("form", form);
    c.set("files", files);

    const path = new URL(c.req.url).pathname;
    const isMail = path.startsWith("/mail");

    // Browser session. The mailbox is "another site" and never touches it.
    let session = ep.sessions.get(getCookie(c, SESSION_COOKIE) ?? "");
    if (!session) {
      session = ep.newSession();
      if (!isMail) setCookie(c, SESSION_COOKIE, session.id, { path: "/", httpOnly: true, sameSite: "Lax" });
    }
    if (!isMail) {
      const idleMs = ep.nowMs() - session.lastSeen;
      if (session.accountId && idleMs > ep.faults.sessionTimeoutMinutes * 60_000) {
        ep.log("auth.timeout", { accountId: session.accountId, idleMinutes: Math.round(idleMs / 60_000) });
        session.accountId = undefined;
        session.verified = false;
        session.data = {};
        session.endedReason = "timeout";
      }
      session.lastSeen = ep.nowMs();
    }
    c.set("session", session);
    const account = accountById(ep, session.accountId);
    if (account) c.set("account", account);
    if (account?.sdio) c.set("profile", account.sdio);

    if (ep.faults.maintenance && !isMail) {
      ep.log("fault.injected", { fault: "maintenance", path });
      return page(
        c,
        <MyEddPage title="Site Unavailable" plain narrow>
          <h1>myEDD Is Currently Unavailable</h1>
          <p>
            myEDD and SDI Online are unavailable due to scheduled maintenance. We apologize for the inconvenience. Try again
            later.
          </p>
        </MyEddPage>,
        503,
      );
    }

    await next();

    ep.log("http.request", {
      method: c.req.method,
      path,
      query: new URL(c.req.url).search || undefined,
      status: c.res.status,
      form: c.req.method === "POST" ? form : undefined,
      files: Object.keys(files).length ? Object.fromEntries(Object.entries(files).map(([k, f]) => [k, { name: f.name, size: f.size }])) : undefined,
      location: c.res.headers.get("location") ?? undefined,
    });
  });

  site.route("/myedd", myEddLwcSite());
  site.route("/resource", myEddResources());
  site.route("/sfsites/c/resource", myEddResources());
  site.route("/myedd/s", myEddSite());
  site.route("/DIAE", diaeAssets());
  site.route("/DIAE/Pages/Public", registrationPages());
  site.route("/DIAE/Pages/ExternalUser", claimantPages);
  site.route("/DIAE/Pages/ExternalUser", profilePages);
  // Ahead of the application pages, which answer for every other page of this folder.
  site.route("/DIAE/Pages/ExternalUser/PFLForm", pflAttachmentSite());
  site.route("/DIAE/Pages/ExternalUser", claimFormSite);
  // The direct deposit page, which the payment processor hosts on the live site.
  site.route("/moneynetwork", hostedPaymentSite);
  site.route("/sdio", registerSite());
  site.route("/sdio", sdioSite());
  site.route("/mail", mailSite());
  site.get("/myedd", (c) => c.redirect("/myedd/s/"));
  site.get("/sdio/", (c) => c.redirect("/DIAE/Pages/ExternalUser/ClaimantHome.aspx?__NodeID=200"));

  // Hono keeps only the top-level app's not-found handler, so it answers for the control API too.
  app.notFound((c) => {
    if (c.req.path.startsWith("/__gym")) return c.json({ error: "not_found", message: "No such control API route." }, 404);
    return page(
      c as Ctx,
      <MyEddPage title="Page Not Found" plain narrow>
        <h1>Page Not Found</h1>
        <p>The page you requested does not exist.</p>
        <p>
          <a href="/myedd/s/">Return to myEDD</a>
        </p>
      </MyEddPage>,
      404,
    );
  });

  app.route("/", site);

  app.onError((error, c) => {
    console.error(error);
    return page(
      c as Ctx,
      <MyEddPage title="Something Went Wrong" plain narrow>
        <h1>Something Went Wrong</h1>
        <p>There was an error in our system. Try again later.</p>
        <p class="hint" data-gym="server-error">
          {error.message}
        </p>
      </MyEddPage>,
      500,
    );
  });

  return app;
}

function resolveEpisode(store: EpisodeStore, c: Ctx): EpisodeRuntime {
  const host = c.req.header("host") ?? "";
  const fromHost = /^(ep-[a-z0-9]+)\./.exec(host)?.[1];
  const fromCookie = getCookie(c, EPISODE_COOKIE);
  const bound = (fromHost && store.get(fromHost)) || (fromCookie && store.get(fromCookie));
  if (bound) return bound;
  if (fromCookie) deleteCookie(c, EPISODE_COOKIE, { path: "/" });
  return store.default();
}

/**
 * SDI Online after login. Every page now lives at the live site's addresses
 * under `/DIAE/Pages/ExternalUser/` (see claimant.tsx, profile.tsx and the
 * wizard). What is left under `/sdio` are the gym's old addresses, which pass
 * through to those pages, and the document upload pages.
 */
import { Hono } from "hono";
import type { Claim, InboxMessage, MyEddAccount, SdioProfile } from "../domain/types.ts";
import type { Ctx, SiteEnv } from "../http/context.ts";
import { CLAIMANT, S_CLAIM, S_MESSAGE, claimantSite } from "./claimant.tsx";
import { diFlow } from "./di.tsx";
import { newMotherFlow, pflExtras, pflFlow } from "./pfl.tsx";
import { HISTORY_HOME, PROFILE, PROFILE_HOME, S_VIEW, S_VIEW_FROM, profileSite, type ViewFrom } from "./profile.tsx";
import { requireProfile } from "./shared.tsx";
import { wizardSite } from "./wizard.tsx";

/** The DI and PFL application pages. They live at the live site's addresses, outside `/sdio`. */
const wizard = wizardSite([diFlow, pflFlow, newMotherFlow]);
export const claimFormSite = wizard.site;
export const hostedPaymentSite = wizard.hosted;
/** Home, Apply for Benefits, We Found a Past Claim and Saved Drafts, at the live site's addresses. */
export const claimantPages = claimantSite(wizard.openDraft);
/** Profile, History, View Application, the notice text, Utilities and Help, at the live site's addresses. */
export const profilePages = profileSite();

/** The old `/sdio/profile/:section` names and the edit page each one stood for. */
const SECTION_PAGE: Record<string, string> = {
  mailing: PROFILE.mailing,
  home: PROFILE.home,
  phones: PROFILE.phone,
  communication: PROFILE.communication,
  languages: PROFILE.language,
  payment: PROFILE.payment,
};

export function sdioSite(): Hono<SiteEnv> {
  const app = new Hono<SiteEnv>();

  /** Wraps a handler with the login + profile guard. */
  const authed =
    (handler: (c: Ctx, who: { account: MyEddAccount; profile: SdioProfile }) => Response | Promise<Response>) =>
    (c: Ctx) => {
      const who = requireProfile(c);
      return who instanceof Response ? who : handler(c, who);
    };

  const findClaim = (c: Ctx, account: MyEddAccount) => c.get("ep").state.claims.find((k) => k.id === c.req.param("claimId") && k.accountId === account.id);

  app.get("/keepalive", (c) => (c.get("account") ? c.body(null, 204) : c.body(null, 401)));

  /* ---------------- home, apply, drafts ---------------- */

  // These pages now live at the live site's addresses (see claimant.tsx). The old gym addresses pass through.
  app.get("/home", (c) => c.redirect(`${CLAIMANT.home}?__NodeID=200`, 302));
  app.get("/apply", (c) => c.redirect(`${CLAIMANT.apply}?__NodeID=666`, 302));
  app.get("/draft", (c) => c.redirect(`${CLAIMANT.draft}?__NodeID=667`, 302));

  /* ---------------- inbox ---------------- */

  const myMessage = (c: Ctx, account: MyEddAccount): InboxMessage | undefined =>
    c.get("ep").state.inbox.find((m) => m.id === c.req.param("id") && m.accountId === account.id);

  // The Inbox, its message page and the notice text live at the live site's addresses (see claimant.tsx and
  // profile.tsx). The old gym addresses open the message and pass through.
  const openMessage = (to: string) =>
    authed((c, { account }) => {
      const m = myMessage(c, account);
      if (!m) return c.redirect(`${CLAIMANT.inbox}?__NodeID=663`, 302);
      c.get("session").data[S_MESSAGE] = m.id;
      return c.redirect(to, 302);
    });
  app.get("/inbox", (c) => c.redirect(`${CLAIMANT.inbox}?__NodeID=663`, 302));
  app.get("/inbox/:id", openMessage(CLAIMANT.message));
  app.get("/inbox/:id/form", openMessage(PROFILE.notice));

  /* ---------------- profile, history ---------------- */

  // The Profile page, its edit pages and History live at the live site's addresses (see profile.tsx).
  app.get("/profile", (c) => c.redirect(PROFILE_HOME, 302));
  app.get("/profile/:section", (c) => c.redirect(SECTION_PAGE[c.req.param("section")] ?? PROFILE_HOME, 302));
  app.get("/history", (c) => c.redirect(HISTORY_HOME, 302));

  /* ---------------- claim summary ---------------- */

  // Claim Summary, Payment Activity, Get Claim Help and View Application live at the live site's addresses
  // (see claimant.tsx and profile.tsx). The old gym addresses open the claim and pass through.
  const openClaim = (to: (claim: Claim) => string, view?: ViewFrom) =>
    authed((c, { account }) => {
      const claim = findClaim(c, account);
      if (!claim) return c.redirect("/sdio/home");
      const session = c.get("session");
      session.data[S_CLAIM] = claim.id;
      if (view) {
        session.data[S_VIEW] = claim.id;
        session.data[S_VIEW_FROM] = view;
      }
      return c.redirect(to(claim), 302);
    });
  app.get("/claim/:claimId", openClaim(() => CLAIMANT.summary));
  app.get("/claim/:claimId/payments", openClaim(() => CLAIMANT.payments));
  app.get("/claim/:claimId/help", openClaim((claim) => (claim.program === "DI" ? CLAIMANT.diUpdate : CLAIMANT.pflUpdate)));
  app.get("/claim/:claimId/application", openClaim(() => PROFILE.viewApplication, "summary"));

  /* ---------------- small pages ---------------- */

  app.get("/utilities", (c) => c.redirect(PROFILE.utilities, 302));
  app.get("/help", (c) => c.redirect(PROFILE.help, 302));

  app.route("/", pflExtras());
  // Links on the Draft and Home pages name the draft. Opening one ties it to the session and moves to its page.
  app.get(
    "/application/:draftId",
    authed((c, { account }) => {
      const draft = c.get("ep").state.drafts.find((d) => d.id === c.req.param("draftId") && d.accountId === account.id);
      return draft ? wizard.openDraft(c, draft) : c.redirect(`${CLAIMANT.draft}?__NodeID=667`, 302);
    }),
  );

  return app;
}

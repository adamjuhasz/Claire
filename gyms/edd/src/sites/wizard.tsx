/**
 * The application wizard engine.
 *
 * A flow (the DI claim, the PFL bonding claim) is a list of pages. Each page
 * says how to prefill its form from the saved application (`load`), how to
 * draw it (`view`), and how to check a post and write it back (`save`). The
 * engine owns everything else: addresses, the step bar, the button row,
 * Back / Next / Cancel / Save as Draft, ordering rules, drafts, event
 * logging, fault injection and the final submit.
 *
 * Addresses are the live site's: one `.aspx` page per screen under
 * `/DIAE/Pages/ExternalUser/<folder>/`, with no application id in them. The
 * application being filled in is kept with the login session, as an ASP.NET
 * site keeps it. `openDraft` points the session at one and sends the browser
 * to its page.
 *
 * Every page is one WebForms form that posts back to its own address. The
 * control that caused the post says what to do:
 *   cmdNext / cmdSubmit, cmdBack, cmdCancel, cmdSaveAsDraft   the button row
 *   any other `cmdX` or `lnkX`                                 the page's `action("x")`
 *   a grid row link                                            the page's `action("command:row")`
 *   a field that redraws the page when changed                 the page again, with what was typed
 *
 * Rules a page must follow:
 *  - `save` writes each field to `x.app` only when that field is valid, and
 *    reports problems through the Checker. The engine calls `save` for both
 *    Next (errors block the move) and Save as Draft (errors are ignored), so
 *    a draft keeps whatever was valid.
 *  - `view` returns only the inside of the form. Field names must be unique
 *    on the page. Use the building blocks in views/webforms.tsx.
 *  - Pages with `sub: true` are side pages (employer search, address check).
 *    They are not part of the Back/Next order; reach them by returning their
 *    key from `next`, `back` or `action`.
 */
import type { CalDate } from "@claire/edd-rules";
import { Hono } from "hono";
import type { Child } from "hono/jsx";
import type { EpisodeRuntime } from "../core/episode.ts";
import { deleteDraft, submitClaim } from "../domain/claims.ts";
import type { Application, Claim, Draft, MyEddAccount, SdioProfile } from "../domain/types.ts";
import { Checker } from "../domain/validate.ts";
import { flash, formValues, page, type Ctx, type SiteEnv } from "../http/context.ts";
import { MONEY_NETWORK_DOCUMENTS, MoneyNetworkDocument, MoneyNetworkPage } from "../views/money-network.tsx";
import { Button, ButtonRow, DIAE, FormScope, MasterPage, readPostback, RequiredNote, Steps, WizardButtons, type Errors, type MainMenu, type Postback, type StepDef, type Values } from "../views/webforms.tsx";
import { requireProfile } from "./shared.tsx";

export interface PageCtx<A extends Application> {
  c: Ctx;
  ep: EpisodeRuntime;
  account: MyEddAccount;
  profile: SdioProfile;
  draft: Draft;
  /** The application being filled in. Mutate it in `save`. */
  app: A;
  /** Today's date in California on the simulated clock. */
  today: CalDate;
  /** Address of a page of this flow, by its key. */
  url(key: string): string;
}

export interface ButtonSpec {
  /** Draw Back in the middle of the row, not on the left. */
  backCenter?: boolean;
  /** Label of the right-hand button. Default "Next". */
  next?: string;
  /** Label of the left-hand button. Default "Back"; false hides it. */
  backLabel?: string;
  back?: false;
  /** Show Save as Draft. Default true. */
  draft?: boolean;
  /** Show Cancel. Default true. */
  cancel?: boolean;
}

export interface WizardPage<A extends Application> {
  /** Name of the page inside the gym (events, drafts, `next`/`back` targets), unique in the flow. */
  key: string;
  /** The page's file name on the site, for example "PersonalInformation.aspx". Unique in the flow. */
  aspx: string;
  /** Page heading. */
  title: string;
  /** 1-based step in the progress bar. 0 hides the bar. */
  step: number;
  /** Side page, outside the Back/Next order. */
  sub?: boolean;
  /** Leave this page out for this application (conditional pages). */
  skip?(x: PageCtx<A>): boolean;
  /** Form values from the saved application, for a fresh GET. */
  load?(x: PageCtx<A>): Values;
  /** The inside of the form. */
  view(x: PageCtx<A> & { values: Values; errors: Errors }): Child;
  /** Check the post and write valid fields to `x.app`. */
  save?(x: PageCtx<A>, chk: Checker): void;
  /** Button row. `false` when the view draws its own buttons. */
  buttons?: ButtonSpec | false | ((x: PageCtx<A>) => ButtonSpec | false);
  /**
   * The page is not an SDI Online page: EDD's payment processor hosts it. It is
   * served under `/moneynetwork/` in the processor's own frame, as a plain form
   * with plain field names. `aspx` is then its file name there (no ".aspx"),
   * and the view draws its own buttons (`action` = "back" or "next").
   */
  hosted?: boolean;
  /**
   * Key of the page after this one, when it is not simply the next in order.
   * May return a Response to leave the flow (for example after swapping
   * `x.draft.application` for another flow's application).
   */
  next?(x: PageCtx<A>): string | Response | undefined;
  /** Key of the page before this one, when it is not simply the previous in order. */
  back?(x: PageCtx<A>): string | undefined;
  /**
   * Buttons other than next/back/draft/cancel. Return a page key to go
   * there, a Response to send as is, or nothing to redraw this page (with
   * whatever errors were added to the Checker).
   */
  action?(action: string, x: PageCtx<A>, chk: Checker): string | Response | undefined | void;
  /** Show the "* Indicates Required Field" note. Default true. */
  requiredNote?: boolean;
}

export interface WizardFlow<A extends Application> {
  kind: A["kind"];
  /** Folder of this flow's pages under `Pages/ExternalUser/`: "InitialClaim" or "PFLForm". */
  folder: string;
  /** Tells this flow's drafts from another flow that shares `kind`. */
  owns(app: Application): app is A;
  steps: readonly StepDef[];
  /** "count": "Step 2 of 5". "sentence": "You are currently on Step 2 Eligibility". */
  stepStyle: "count" | "sentence";
  pages: ReadonlyArray<WizardPage<A>>;
  /**
   * Pages shown after a successful submit, in order (survey, confirmation).
   * They live in the flow's folder too. The claim they belong to is kept with
   * the session.
   */
  after: ReadonlyArray<AfterPage>;
}

export interface AfterCtx {
  /** Address of another after-submit page of this flow, by its key. */
  url(key: string): string;
  c: Ctx;
  ep: EpisodeRuntime;
  account: MyEddAccount;
  profile: SdioProfile;
  claim: Claim;
}

export interface AfterPage {
  key: string;
  /** File name on the site, for example "Confirmation.aspx". */
  aspx: string;
  /** The file sits directly under `Pages/ExternalUser/`, not in the flow's folder (the survey page). */
  root?: boolean;
  title: string;
  view(x: AfterCtx & { values: Values; errors: Errors }): Child;
  /** Handle the post (for example store survey answers on the claim's application). */
  save?(x: AfterCtx, chk: Checker): void;
  /** Label of the submit button. Leave out when the view draws its own buttons. */
  nextLabel?: string;
  /** Buttons the view drew itself: where each one goes. Return a page key of `after`, or an address. */
  action?(action: string, x: AfterCtx): string | undefined;
}


const EXTERNAL = `${DIAE}/Pages/ExternalUser`;
/** Where the payment processor's pages are served. */
const HOSTED = "/moneynetwork";
/** SDI Online Home, Apply for Benefits and Saved Drafts (see claimant.tsx). */
const HOME = `${EXTERNAL}/ClaimantHome.aspx?__NodeID=200`;
const APPLY = `${EXTERNAL}/ClaimantFormsAvailableToSubmit.aspx?__NodeID=666`;
const DRAFTS = `${EXTERNAL}/ClaimantDraftForms.aspx?__NodeID=667`;

/** Session keys: the application being filled in, and the claim whose after-submit pages are open. */
const S_DRAFT = "claimFormDraft";
const S_CLAIM = "claimFormClaim";

export function userName(c: Ctx): string | undefined {
  const profile = c.get("profile");
  return profile ? `${profile.firstName} ${profile.lastName}` : undefined;
}

/** Idle limits for the page script, in real milliseconds. The live values when the clock runs at real speed. */
export function idleLimits(c: Ctx): { warnMs: number; logoutMs: number } {
  const ep = c.get("ep");
  const scale = ep.clock.timeScale > 0 ? ep.clock.timeScale : 1;
  const logoutMs = Math.round((ep.faults.sessionTimeoutMinutes * 60_000) / scale);
  const warnMs = Math.round((Math.max(0, ep.faults.sessionTimeoutMinutes - ep.faults.sessionWarningMinutes) * 60_000) / scale);
  return { warnMs, logoutMs };
}

/** A page state token shaped like an ASP.NET view state. */
export function viewState(ep: EpisodeRuntime): string {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  let out = "/wEPDwUK";
  for (let i = 0; i < 180; i++) out += alphabet[ep.rng.int(0, 63)];
  return `${out}==`;
}

/** A page drawn in the SDI Online master page, for screens outside a wizard page. */
export const Screen = (
  c: Ctx,
  p: { title: string; path: string; query?: string; menu?: MainMenu; errors?: readonly string[]; multipart?: boolean; children?: Child },
) => (
  <MasterPage title={p.title} path={p.path} query={p.query} menu={p.menu} userName={userName(c)} errors={p.errors} viewState={viewState(c.get("ep"))} timeout={idleLimits(c)} notice={takeFlash(c)} multipart={p.multipart}>
    {p.children}
  </MasterPage>
);

function takeFlash(c: Ctx) {
  const session = c.get("session");
  const note = session.flash;
  if (note) session.flash = undefined;
  return note;
}

const SystemError = (c: Ctx, path: string) =>
  Screen(c, {
    title: "Something Went Wrong",
    path,
    children: (
      <>
        <p>There was an error in our system. Your request could not be completed. Try again later.</p>
        <ButtonRow>
          <Button id="cmdReturnHome" text="Return to SDI Online Home" auto />
        </ButtonRow>
      </>
    ),
  });

type AnyFlow = WizardFlow<Application>;

/** Folder and file of a page, from the app root. */
const pathOf = (flow: { folder: string }, aspx: string) => `Pages/ExternalUser/${flow.folder}/${aspx}`;

export function wizardSite(flows: ReadonlyArray<WizardFlow<any>>): {
  site: Hono<SiteEnv>;
  /** Pages the payment processor hosts. Mounted at `/moneynetwork`. */
  hosted: Hono<SiteEnv>;
  /** Point the session at a draft and answer with a redirect to the page it stands on (or `key`). */
  openDraft(c: Ctx, draft: Draft, key?: string): Response;
} {
  const app = new Hono<SiteEnv>();
  const flowOf = (application: Application): AnyFlow | undefined => flows.find((f) => f.owns(application));
  const urlIn = (flow: AnyFlow) => (key: string) => {
    const target = flow.pages.find((p) => p.key === key) ?? flow.after.find((p) => p.key === key);
    if (target && "hosted" in target && target.hosted) return `${HOSTED}/${target.aspx}`;
    if (target && "root" in target && target.root) return `${EXTERNAL}/${target.aspx}`;
    return `${EXTERNAL}/${flow.folder}/${target?.aspx ?? ""}`;
  };

  function openDraft(c: Ctx, draft: Draft, key?: string): Response {
    const flow = flowOf(draft.application);
    if (!flow) return c.redirect(HOME, 302);
    c.get("session").data[S_DRAFT] = draft.id;
    return c.redirect(urlIn(flow)(key ?? draft.page), 302);
  }

  type Found =
    | { kind: "page"; x: PageCtx<Application>; flow: AnyFlow; wizardPage: WizardPage<Application> }
    | { kind: "after"; x: AfterCtx; flow: AnyFlow; index: number };

  function setup(c: Ctx): Response | Found {
    const who = requireProfile(c);
    if (who instanceof Response) return who;
    const ep = c.get("ep");
    const session = c.get("session");
    const folder = c.req.param("folder");
    const file = c.req.param("file");

    const draft = ep.state.drafts.find((d) => d.id === session.data[S_DRAFT] && d.accountId === who.account.id);
    if (draft) {
      const flow = flowOf(draft.application);
      // A hosted page has no folder in its address.
      const wizardPage = flow?.pages.find((p) => p.aspx === file && (p.hosted ? folder === undefined : flow.folder === folder));
      if (flow && wizardPage) {
        // An application that was never saved as a draft does not survive the session it was started in.
        if (!draft.work.saved && draft.work.login !== session.loginSeq) {
          deleteDraft(ep, draft.id, "expired");
          session.data[S_DRAFT] = undefined;
          flash(c, "error", "Your application was not saved. Start a new application.");
          return c.redirect(APPLY, 302);
        }
        const x: PageCtx<Application> = { c, ep, account: who.account, profile: who.profile, draft, app: draft.application, today: ep.today(), url: urlIn(flow) };
        return { kind: "page", x, flow, wizardPage };
      }
    }

    const claim = ep.state.claims.find((k) => k.id === session.data[S_CLAIM] && k.accountId === who.account.id);
    const flow = claim ? flowOf(claim.application) : undefined;
    const index = flow ? flow.after.findIndex((p) => p.aspx === file && (p.root ? folder === undefined : flow.folder === folder)) : -1;
    if (claim && flow && index >= 0) return { kind: "after", x: { c, ep, account: who.account, profile: who.profile, claim, url: urlIn(flow) }, flow, index };

    // A wizard address with no application open: the draft was deleted, expired, or the session is new.
    if (session.data[S_DRAFT] && !draft) {
      session.data[S_DRAFT] = undefined;
      flash(c, "error", "That application is no longer available. Drafts are deleted 30 days after they were last saved.");
      return c.redirect(DRAFTS, 302);
    }
    return c.redirect(HOME, 302);
  }

  const order = (flow: AnyFlow, x: PageCtx<Application>) => flow.pages.filter((p) => !p.sub && !p.skip?.(x));

  function render(flow: AnyFlow, wizardPage: WizardPage<Application>, x: PageCtx<Application>, values: Values, errors: Errors, status: 200 | 400 = 200): Promise<Response> {
    const { c, draft, ep } = x;
    const token = viewState(ep);
    draft.work.token = token;
    const spec = typeof wizardPage.buttons === "function" ? wizardPage.buttons(x) : wizardPage.buttons;
    const first = order(flow, x)[0]?.key === wizardPage.key;
    if (wizardPage.hosted) {
      return page(
        c,
        <MoneyNetworkPage title={wizardPage.title} token={token} errors={Object.values(errors)}>
          {wizardPage.view({ ...x, values, errors })}
        </MoneyNetworkPage>,
        status,
      );
    }
    return page(
      c,
      <MasterPage
        title={wizardPage.title}
        path={pathOf(flow, wizardPage.aspx)}
        menu="none"
        userName={userName(c)}
        errors={Object.values(errors)}
        notice={takeFlash(c)}
        viewState={token}
        timeout={idleLimits(c)}
      >
        <FormScope name={`frm${wizardPage.aspx.replace(/\.aspx$/, "")}`}>
          {wizardPage.step > 0 ? <Steps steps={flow.steps} current={wizardPage.step} style={flow.stepStyle} /> : null}
          {wizardPage.requiredNote === false ? null : <RequiredNote />}
          {wizardPage.view({ ...x, values, errors })}
          {spec === false ? null : (
            <WizardButtons next={spec?.next} back={!(spec?.back === false || (first && !wizardPage.back))} backLabel={spec?.backLabel} draft={spec?.draft} cancel={spec?.cancel} backCenter={spec?.backCenter} />
          )}
        </FormScope>
      </MasterPage>,
      status,
    );
  }

  function renderAfter(x: AfterCtx, flow: AnyFlow, index: number, values: Values, errors: Errors, status: 200 | 400 = 200) {
    const afterPage = flow.after[index]!;
    const c = x.c;
    return page(
      c,
      <MasterPage
        title={afterPage.title}
        path={afterPage.root ? `Pages/ExternalUser/${afterPage.aspx}` : pathOf(flow, afterPage.aspx)}
        menu="none"
        userName={userName(c)}
        errors={Object.values(errors)}
        notice={takeFlash(c)}
        viewState={viewState(x.ep)}
        timeout={idleLimits(c)}
      >
        <FormScope name={`frm${afterPage.aspx.replace(/\.aspx$/, "")}`}>
          {afterPage.view({ ...x, values, errors })}
          {afterPage.nextLabel ? (
            <ButtonRow align="right">
              <Button id="cmdNext" text={afterPage.nextLabel} />
            </ButtonRow>
          ) : null}
        </FormScope>
      </MasterPage>,
      status,
    );
  }

  const show = (c: Ctx) => {
    const s = setup(c);
    if (s instanceof Response) return s;
    if (s.kind === "after") return renderAfter(s.x, s.flow, s.index, {}, {});
    const { x, flow, wizardPage } = s;
    const { ep, draft } = x;
    // An injected page failure strikes partway through, never on the first pages. The work so far is kept as a draft.
    if (ep.faults.pageSystemErrors > 0 && !wizardPage.sub && draft.completed.length >= 2) {
      ep.faults.pageSystemErrors -= 1;
      draft.work.saved = true;
      draft.updatedAt = ep.nowIso();
      ep.log("fault.injected", { fault: "pageSystemError", page: wizardPage.key, draftId: draft.id });
      return page(c, SystemError(c, pathOf(flow, wizardPage.aspx)), 500);
    }
    // No jumping ahead: every earlier page in order must have been completed.
    if (!wizardPage.sub) {
      for (const earlier of order(flow, x)) {
        if (earlier.key === wizardPage.key) break;
        if (earlier.save && !draft.completed.includes(earlier.key)) return c.redirect(x.url(earlier.key), 302);
      }
      if (wizardPage.skip?.(x)) return c.redirect(x.url(draft.page), 302);
    }
    return render(flow, wizardPage, x, wizardPage.load?.(x) ?? {}, {});
  };

  const receive = async (c: Ctx) => {
    const s = setup(c);
    if (s instanceof Response) return s;
    const post = s.kind === "page" && s.wizardPage.hosted ? plainPost(c.get("form")) : readPostback(c.get("form"));
    // Page code reads fields by their plain names.
    c.set("form", post.values);
    const master = masterCommand(c, post);
    if (master) return master;
    if (post.target === "cmdReturnHome") return c.redirect(HOME, 302);

    if (s.kind === "after") {
      const afterPage = s.flow.after[s.index]!;
      const action = actionOf(post);
      if (action !== "next" && action !== "refresh") {
        const to = afterPage.action?.(action, s.x);
        if (!to) return renderAfter(s.x, s.flow, s.index, {}, {});
        return c.redirect(to.startsWith("/") ? to : s.x.url(to), 302);
      }
      const chk = new Checker(s.x.ep.today());
      if (action === "next") afterPage.save?.(s.x, chk);
      if (!chk.ok || action === "refresh") return renderAfter(s.x, s.flow, s.index, formValues(c), chk.errors, chk.ok ? 200 : 400);
      const nextPage = s.flow.after[s.index + 1];
      return c.redirect(nextPage ? s.x.url(nextPage.key) : HOME, 302);
    }

    const { x, flow, wizardPage } = s;
    const { ep, draft } = x;
    const action = actionOf(post);
    const pages = order(flow, x);

    if (ep.faults.strictNavigation && post.viewState !== draft.work.token) {
      ep.log("fault.injected", { fault: "strictNavigation", page: wizardPage.key, draftId: draft.id });
      const session = c.get("session");
      session.accountId = undefined;
      session.verified = false;
      session.endedReason = "logout";
      return page(
        c,
        <MasterPage title="Something Went Wrong" path={pathOf(flow, wizardPage.aspx)} publicMenu viewState={viewState(ep)}>
          <p>
            You used your browser's back button or opened this application in more than one window. For your security, you have been logged out. Do not use your
            browser's back button.
          </p>
          <ButtonRow>
            <a class="button mb20 button-width-auto" href="/myedd/s/login">
              Log In
            </a>
          </ButtonRow>
        </MasterPage>,
        400,
      );
    }

    const goTo = (key: string) => c.redirect(x.url(key), 302);
    const index = pages.findIndex((p) => p.key === wizardPage.key);

    // A field that redraws the page: show it again with what was typed. Nothing is checked or saved.
    // Only what the browser sent is shown: a box that was unticked must stay unticked.
    if (action === "refresh") return render(flow, wizardPage, x, formValues(c), {});

    if (action === "cancel") {
      if (draft.work.saved) {
        flash(c, "info", "Your changes on the last page were not saved. Your draft is still available under Draft.");
      } else {
        deleteDraft(ep, draft.id, "cancelled");
        flash(c, "info", "Your application was cancelled. No information was saved.");
      }
      c.get("session").data[S_DRAFT] = undefined;
      return c.redirect(HOME, 302);
    }

    if (action === "back") {
      const target = wizardPage.back?.(x) ?? pages[index - 1]?.key;
      return target ? goTo(target) : c.redirect(APPLY, 302);
    }

    const chk = new Checker(x.today);

    if (action === "draft") {
      wizardPage.save?.(x, chk);
      draft.work.saved = true;
      draft.updatedAt = ep.nowIso();
      if (!wizardPage.sub) draft.page = wizardPage.key;
      ep.log("claim.draft_saved", { draftId: draft.id, page: wizardPage.key });
      flash(c, "success", "Your application was saved as a draft. Drafts are deleted 30 days after they were last saved.", "Draft Saved.");
      c.get("session").data[S_DRAFT] = undefined;
      return c.redirect(DRAFTS, 302);
    }

    if (action !== "next") {
      const result = await wizardPage.action?.(action, x, chk);
      if (result instanceof Response) return result;
      if (typeof result === "string") return goTo(result);
      if (!chk.ok) ep.log("claim.validation_failed", { draftId: draft.id, page: wizardPage.key, action, errors: chk.errors });
      const values = chk.ok ? { ...wizardPage.load?.(x) } : formValues(c);
      return render(flow, wizardPage, x, values, chk.errors, chk.ok ? 200 : 400);
    }

    wizardPage.save?.(x, chk);
    if (!chk.ok) {
      ep.log("claim.validation_failed", { draftId: draft.id, page: wizardPage.key, errors: chk.errors });
      return render(flow, wizardPage, x, formValues(c), chk.errors, 400);
    }
    if (!draft.completed.includes(wizardPage.key)) draft.completed.push(wizardPage.key);
    if (draft.work.saved) draft.updatedAt = ep.nowIso();
    ep.log("claim.step_saved", { draftId: draft.id, page: wizardPage.key });

    // Conditional pages may have appeared or gone after this save.
    const after = order(flow, x);
    // A side page is not in the order: without its own `next` it stays where it is.
    const target = wizardPage.next?.(x) ?? (wizardPage.sub ? wizardPage.key : after[after.findIndex((p) => p.key === wizardPage.key) + 1]?.key);
    if (target instanceof Response) return target;
    if (target) {
      const targetPage = flow.pages.find((p) => p.key === target);
      if (targetPage && !targetPage.sub) draft.page = target;
      return goTo(target);
    }

    // Last page: submit.
    if (ep.faults.submitSystemErrors > 0) {
      ep.faults.submitSystemErrors -= 1;
      draft.work.saved = true;
      draft.updatedAt = ep.nowIso();
      ep.log("fault.injected", { fault: "submitSystemError", draftId: draft.id });
      ep.log("claim.submit_failed", { draftId: draft.id, reason: "system_error" });
      return page(c, SystemError(c, pathOf(flow, wizardPage.aspx)), 500);
    }
    const claim = submitClaim(ep, x.account, draft);
    const session = c.get("session");
    session.data[S_DRAFT] = undefined;
    session.data[S_CLAIM] = claim.id;
    const firstAfter = flow.after[0];
    return c.redirect(firstAfter ? urlIn(flow)(firstAfter.key) : HOME, 302);
  };

  app.get("/:folder/:file{.+\\.aspx}", show);
  app.post("/:folder/:file{.+\\.aspx}", receive);
  app.get("/:file{[^/]+\\.aspx}", show);
  app.post("/:file{[^/]+\\.aspx}", receive);
  const hosted = new Hono<SiteEnv>();
  // The documents the bank form asks the claimant to read. Anyone with the link can read them, as with the live PDFs.
  hosted.get("/documents/:name", (c) => {
    const name = c.req.param("name");
    return name in MONEY_NETWORK_DOCUMENTS ? c.html(<MoneyNetworkDocument name={name} />) : c.notFound();
  });
  hosted.get("/:file{[^/.]+}", show);
  hosted.post("/:file{[^/.]+}", receive);

  return { site: app, hosted, openDraft };
}

/** A post from a hosted page: a plain form with an `action` button and a `token` field. */
function plainPost(form: Record<string, string | string[]>): Postback {
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? (v[v.length - 1] ?? "") : (v ?? ""));
  const { action, token, ...values } = form;
  return { values, target: one(action) === "back" ? "cmdBack" : "cmdNext", argument: "", viewState: one(token) };
}

/** What a post asks the wizard to do. */
function actionOf(post: Postback): string {
  if (post.fieldChange) return "refresh";
  const t = post.target;
  if (t === "cmdNext" || t === "cmdSubmit" || t === "") return "next";
  if (t === "cmdBack" || t === "cmdPrevious") return "back";
  if (t === "cmdCancel") return "cancel";
  if (t === "cmdSaveAsDraft") return "draft";
  // A grid row link: the grid is the target, "Command$row" the argument.
  const row = /^([A-Za-z]+)\$(\d+)$/.exec(post.argument);
  if (row) return `${row[1]!.toLowerCase()}:${row[2]}`;
  const m = /^(?:cmd|lnk|btn)([A-Za-z0-9]+)$/.exec(t);
  return m ? m[1]!.charAt(0).toLowerCase() + m[1]!.slice(1) : t;
}

/** Links in the page header post back to whatever page is open. */
export function masterCommand(c: Ctx, post: Postback): Response | undefined {
  switch (post.target) {
    case "cmdBPO":
      return c.redirect("/myedd/s/", 302);
    case "cmdLoginLogout":
      return c.redirect("/myedd/s/logout", 302);
    case "cmdUtilities":
      return c.redirect("/sdio/utilities", 302);
    case "cshPageHelp":
      return c.redirect(new URL(c.req.url).pathname, 302);
    default:
      return undefined;
  }
}

export type { Errors, Values };

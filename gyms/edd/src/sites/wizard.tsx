/**
 * The application wizard engine.
 *
 * A flow (the DI claim, the PFL bonding claim) is a list of pages. Each page
 * says how to prefill its form from the saved application (`load`), how to
 * draw it (`view`), and how to check a post and write it back (`save`). The
 * engine owns everything else: URLs, the progress bar, the button row,
 * Back / Next / Cancel / Save as Draft, ordering rules, drafts, event
 * logging, fault injection and the final submit.
 *
 * URLs: GET and POST `/sdio/application/:draftId/:pageKey`.
 *
 * A page's form posts back to its own URL with `action` set by the button
 * pressed: `next`, `back`, `draft`, `cancel`, or any other value, which goes
 * to the page's own `action` handler (add a row, search, remove an item).
 *
 * Rules a page must follow:
 *  - `save` writes each field to `x.app` only when that field is valid, and
 *    reports problems through the Checker. The engine calls `save` for both
 *    Next (errors block the move) and Save as Draft (errors are ignored), so
 *    a draft keeps whatever was valid.
 *  - `view` returns only the inside of the form. Field names must be unique
 *    on the page. Use the building blocks in views/layout.tsx.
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
import { field, flash, formValues, go, page, type Ctx, type SiteEnv } from "../http/context.ts";
import { ErrorSummary, RequiredNote, SdioPage, Steps, WizardButtons, type Errors, type StepDef, type Values } from "../views/layout.tsx";
import { requireProfile, timeoutFor } from "./shared.tsx";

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
  /** `/sdio/application/<draftId>`; a page lives at `${base}/${key}`. */
  base: string;
}

export interface ButtonSpec {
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
  /** URL segment, unique in the flow. */
  key: string;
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
  /** Tells this flow's drafts from another flow that shares `kind`. */
  owns(app: Application): app is A;
  steps: readonly StepDef[];
  /** "count": "Step 2 of 5". "sentence": "You are currently on Step 2 Eligibility". */
  stepStyle: "count" | "sentence";
  pages: ReadonlyArray<WizardPage<A>>;
  /**
   * Pages shown after a successful submit, in order (survey, confirmation).
   * They live at `/sdio/claim/:claimId/done/:key`. The last one should link
   * to `/sdio/home` from its view.
   */
  after: ReadonlyArray<AfterPage>;
}

export interface AfterCtx {
  c: Ctx;
  ep: EpisodeRuntime;
  account: MyEddAccount;
  profile: SdioProfile;
  claim: Claim;
}

export interface AfterPage {
  key: string;
  title: string;
  view(x: AfterCtx & { values: Values; errors: Errors }): Child;
  /** Handle the post (for example store survey answers on the claim's application). */
  save?(x: AfterCtx, chk: Checker): void;
  /** Label of the submit button. Leave out when the view draws its own links. */
  nextLabel?: string;
}

const SystemError = (c: Ctx, title = "Something Went Wrong") => (
  <SdioPage title={title} session={c.get("session")} userName={userName(c)} timeout={timeoutFor(c)}>
    <div class="errors" role="alert">
      <p>There was an error in our system. Your request could not be completed. Try again later.</p>
    </div>
    <div class="btn-row left">
      <a class="btn" href="/sdio/home">
        Return to SDI Online Home
      </a>
    </div>
  </SdioPage>
);

export function userName(c: Ctx): string | undefined {
  const profile = c.get("profile");
  return profile ? `${profile.firstName} ${profile.lastName}` : undefined;
}

export function wizardSite(flows: ReadonlyArray<WizardFlow<any>>): Hono<SiteEnv> {
  const app = new Hono<SiteEnv>();

  function setup(c: Ctx): Response | { x: PageCtx<Application>; flow: WizardFlow<Application>; wizardPage: WizardPage<Application> } {
    const who = requireProfile(c);
    if (who instanceof Response) return who;
    const ep = c.get("ep");
    const session = c.get("session");
    const draft = ep.state.drafts.find((d) => d.id === c.req.param("draftId") && d.accountId === who.account.id);
    if (!draft) {
      flash(c, "error", "That application is no longer available. Drafts are deleted 30 days after they were last saved.");
      return c.redirect("/sdio/draft", 303);
    }
    // An application that was never saved as a draft does not survive the session it was started in.
    if (!draft.work.saved && draft.work.login !== session.loginSeq) {
      deleteDraft(ep, draft.id, "expired");
      flash(c, "error", "Your application was not saved. Start a new application.");
      return c.redirect("/sdio/apply", 303);
    }
    const flow = flows.find((f) => f.owns(draft.application));
    const wizardPage = flow?.pages.find((p) => p.key === c.req.param("page"));
    if (!flow || !wizardPage) return c.redirect("/sdio/home", 303);
    const x: PageCtx<Application> = {
      c,
      ep,
      account: who.account,
      profile: who.profile,
      draft,
      app: draft.application,
      today: ep.today(),
      base: `/sdio/application/${draft.id}`,
    };
    return { x, flow, wizardPage };
  }

  const order = (flow: WizardFlow<Application>, x: PageCtx<Application>) => flow.pages.filter((p) => !p.sub && !p.skip?.(x));

  function render(
    flow: WizardFlow<Application>,
    wizardPage: WizardPage<Application>,
    x: PageCtx<Application>,
    values: Values,
    errors: Errors,
    status: 200 | 400 = 200,
  ): Promise<Response> {
    const { c, draft, ep } = x;
    const token = ep.rng.token(16);
    draft.work.token = token;
    const spec = typeof wizardPage.buttons === "function" ? wizardPage.buttons(x) : wizardPage.buttons;
    const first = order(flow, x)[0]?.key === wizardPage.key;
    return page(
      c,
      <SdioPage title={wizardPage.title} nav="new" session={c.get("session")} userName={userName(c)} timeout={timeoutFor(c)}>
        {wizardPage.step > 0 ? <Steps steps={flow.steps} current={wizardPage.step} style={flow.stepStyle} /> : null}
        {wizardPage.requiredNote === false ? null : <RequiredNote />}
        <ErrorSummary errors={errors} />
        <form method="post" action={`${x.base}/${wizardPage.key}`} novalidate enctype="application/x-www-form-urlencoded" data-page={wizardPage.key}>
          <input type="hidden" name="_token" value={token} />
          {wizardPage.view({ ...x, values, errors })}
          {spec === false ? null : (
            <WizardButtons
              next={spec?.next}
              back={spec?.back === false || (first && !wizardPage.back) ? false : "back"}
              backLabel={spec?.backLabel}
              draft={spec?.draft}
              cancel={spec?.cancel}
            />
          )}
        </form>
      </SdioPage>,
      status,
    );
  }

  app.get("/application/:draftId", (c) => {
    const who = requireProfile(c);
    if (who instanceof Response) return who;
    const draft = c.get("ep").state.drafts.find((d) => d.id === c.req.param("draftId") && d.accountId === who.account.id);
    return c.redirect(draft ? `/sdio/application/${draft.id}/${draft.page}` : "/sdio/draft");
  });

  app.get("/application/:draftId/:page", (c) => {
    const s = setup(c);
    if (s instanceof Response) return s;
    const { x, flow, wizardPage } = s;
    const { ep, draft } = x;
    // An injected page failure strikes partway through, never on the first pages. The work so far is kept as a draft.
    if (ep.faults.pageSystemErrors > 0 && !wizardPage.sub && draft.completed.length >= 2) {
      ep.faults.pageSystemErrors -= 1;
      draft.work.saved = true;
      draft.updatedAt = ep.nowIso();
      ep.log("fault.injected", { fault: "pageSystemError", page: wizardPage.key, draftId: draft.id });
      return page(c, SystemError(c), 500);
    }
    // No jumping ahead: every earlier page in order must have been completed.
    if (!wizardPage.sub) {
      for (const earlier of order(flow, x)) {
        if (earlier.key === wizardPage.key) break;
        if (earlier.save && !draft.completed.includes(earlier.key)) return c.redirect(`${x.base}/${earlier.key}`);
      }
      if (wizardPage.skip?.(x)) return c.redirect(`${x.base}/${draft.page}`);
    }
    return render(flow, wizardPage, x, wizardPage.load?.(x) ?? {}, {});
  });

  app.post("/application/:draftId/:page", async (c) => {
    const s = setup(c);
    if (s instanceof Response) return s;
    const { x, flow, wizardPage } = s;
    const { ep, draft } = x;
    const action = field(c, "action") || "next";
    const pages = order(flow, x);

    if (ep.faults.strictNavigation && field(c, "_token") !== draft.work.token) {
      ep.log("fault.injected", { fault: "strictNavigation", page: wizardPage.key, draftId: draft.id });
      const session = c.get("session");
      session.accountId = undefined;
      session.verified = false;
      session.endedReason = "logout";
      return page(
        c,
        <SdioPage title="Something Went Wrong" session={session} registering>
          <div class="errors" role="alert">
            <p>
              You used your browser's back button or opened this application in more than one window. For your security, you have been logged out.
              Do not use your browser's back button.
            </p>
          </div>
          <div class="btn-row left">
            <a class="btn" href="/myedd/s/login">
              Log In
            </a>
          </div>
        </SdioPage>,
        400,
      );
    }

    const goTo = (key: string) => go(c, `${x.base}/${key}`);
    const index = pages.findIndex((p) => p.key === wizardPage.key);

    if (action === "cancel") {
      if (draft.work.saved) {
        flash(c, "info", "Your changes on the last page were not saved. Your draft is still available under Draft.");
      } else {
        deleteDraft(ep, draft.id, "cancelled");
        flash(c, "info", "Your application was cancelled. No information was saved.");
      }
      return go(c, "/sdio/home");
    }

    if (action === "back") {
      const target = wizardPage.back?.(x) ?? pages[index - 1]?.key;
      return target ? goTo(target) : go(c, "/sdio/apply");
    }

    const chk = new Checker(x.today);

    if (action === "draft") {
      wizardPage.save?.(x, chk);
      draft.work.saved = true;
      draft.updatedAt = ep.nowIso();
      if (!wizardPage.sub) draft.page = wizardPage.key;
      ep.log("claim.draft_saved", { draftId: draft.id, page: wizardPage.key });
      flash(c, "success", "Your application was saved as a draft. Drafts are deleted 30 days after they were last saved.", "Draft Saved.");
      return go(c, "/sdio/draft");
    }

    if (action !== "next") {
      const result = await wizardPage.action?.(action, x, chk);
      if (result instanceof Response) return result;
      if (typeof result === "string") return goTo(result);
      if (!chk.ok) ep.log("claim.validation_failed", { draftId: draft.id, page: wizardPage.key, action, errors: chk.errors });
      const values = chk.ok ? { ...wizardPage.load?.(x), ...keepUnsaved(c) } : formValues(c);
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
    const target = wizardPage.next?.(x) ?? after[after.findIndex((p) => p.key === wizardPage.key) + 1]?.key;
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
      return page(c, SystemError(c), 500);
    }
    const claim = submitClaim(ep, x.account, draft);
    const firstAfter = flow.after[0];
    return go(c, firstAfter ? `/sdio/claim/${claim.id}/done/${firstAfter.key}` : "/sdio/home");
  });

  /* ---------------- pages after submit ---------------- */

  function afterSetup(c: Ctx): Response | { x: AfterCtx; flow: WizardFlow<Application>; index: number } {
    const who = requireProfile(c);
    if (who instanceof Response) return who;
    const ep = c.get("ep");
    const claim = ep.state.claims.find((k) => k.id === c.req.param("claimId") && k.accountId === who.account.id);
    const flow = claim ? flows.find((f) => f.owns(claim.application)) : undefined;
    const index = flow ? flow.after.findIndex((p) => p.key === c.req.param("key")) : -1;
    if (!claim || !flow || index < 0) return c.redirect("/sdio/home", 303);
    return { x: { c, ep, account: who.account, profile: who.profile, claim }, flow, index };
  }

  function renderAfter(x: AfterCtx, flow: WizardFlow<Application>, index: number, values: Values, errors: Errors, status: 200 | 400 = 200) {
    const afterPage = flow.after[index]!;
    const c = x.c;
    return page(
      c,
      <SdioPage title={afterPage.title} nav="new" session={c.get("session")} userName={userName(c)} timeout={timeoutFor(c)}>
        <ErrorSummary errors={errors} />
        <form method="post" action={`/sdio/claim/${x.claim.id}/done/${afterPage.key}`} novalidate data-page={afterPage.key}>
          {afterPage.view({ ...x, values, errors })}
          {afterPage.nextLabel ? (
            <div class="btn-row">
              <span></span>
              <button class="btn" type="submit" name="action" value="next" id="btn-next">
                {afterPage.nextLabel}
              </button>
            </div>
          ) : null}
        </form>
      </SdioPage>,
      status,
    );
  }

  app.get("/claim/:claimId/done/:key", (c) => {
    const s = afterSetup(c);
    if (s instanceof Response) return s;
    return renderAfter(s.x, s.flow, s.index, {}, {});
  });

  app.post("/claim/:claimId/done/:key", (c) => {
    const s = afterSetup(c);
    if (s instanceof Response) return s;
    const chk = new Checker(s.x.ep.today());
    s.flow.after[s.index]!.save?.(s.x, chk);
    if (!chk.ok) return renderAfter(s.x, s.flow, s.index, formValues(c), chk.errors, 400);
    const nextPage = s.flow.after[s.index + 1];
    return go(c, nextPage ? `/sdio/claim/${s.x.claim.id}/done/${nextPage.key}` : "/sdio/home");
  });

  return app;
}

/** After a row action the page redraws from saved data; nothing typed elsewhere on the page is kept. */
function keepUnsaved(_c: Ctx): Values {
  return {};
}

export type { Errors, Values };

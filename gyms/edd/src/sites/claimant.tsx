/**
 * SDI Online pages around a claim form: SDI Online Home, Apply for Benefits,
 * We Found a Past Claim, Saved Drafts, the Message Center, and a claim's
 * summary, payments and Get Claim Help pages.
 *
 * They are WebForms pages in the SDI Online master page, served at the live
 * site's addresses under `/DIAE/Pages/ExternalUser/`. The wording, order and
 * layout follow EDD's tutorial pictures. Control ids inside the page body are
 * the gym's own: no saved copy of these pages exists. The addresses of the past
 * claim page and the four Get Claim Help pages are made up for the same reason.
 */
import { DUPLICATE_ALERT_DAYS, addDays, daysBetween, pacificDate } from "@claire/edd-rules";
import { Hono } from "hono";
import type { Child } from "hono/jsx";
import { DI_REQUEST_TYPES, PFL_REQUEST_TYPES } from "../domain/catalog.ts";
import { DAY_MS, claimsFor, createDraft, deleteDraft, diClaimStart, draftExpiresAt, draftFormName, draftsFor, fullName, isPending, newDiApplication, newPflApplication } from "../domain/claims.ts";
import type { Claim, DiApplication, Draft, InboxMessage, MyEddAccount, Payment, PaymentOption, SdioProfile } from "../domain/types.ts";
import { Checker, money, showDate, showSlashDate } from "../domain/validate.ts";
import { flash, page, type Ctx, type SiteEnv } from "../http/context.ts";
import {
  Button,
  ButtonBar,
  CheckQ,
  DIAE,
  ExternalLink,
  FormScope,
  Grid,
  GridCommand,
  Kv,
  LinkButton,
  Panel,
  ReadOnlyQ,
  RequiredNote,
  SelectQ,
  TextAreaQ,
  commandName,
  lines,
  postBackHref,
  readPostback,
  type Errors,
  type MainMenu,
  type Postback,
  type Values,
} from "../views/webforms.tsx";
import { diFlow } from "./di.tsx";
import { newMotherFlow, pflFlow } from "./pfl.tsx";
import { requireProfile } from "./shared.tsx";
import { Screen, masterCommand } from "./wizard.tsx";

const FOLDER = "Pages/ExternalUser";
const at = (file: string) => `${DIAE}/${FOLDER}/${file}`;

/** Addresses of the claimant pages. The node ids are the ones the main menu carries. */
export const CLAIMANT = {
  home: at("ClaimantHome.aspx"),
  inbox: at("ExternalUserActionRequired.aspx"),
  message: at("ExternalUserActionRequiredItem.aspx"),
  apply: at("ClaimantFormsAvailableToSubmit.aspx"),
  pastClaim: at("PastClaimFound.aspx"),
  draft: at("ClaimantDraftForms.aspx"),
  summary: at("ClaimantClaimSummary.aspx"),
  payments: at("ClaimantPaymentHistory.aspx"),
  formHistory: at("ClaimantFormHistory.aspx"),
  // The addresses of the Get Claim Help pages are not known. These are named after the page titles.
  diUpdate: at("ClaimUpdateRequest.aspx"),
  diUpdateDetails: at("GeneralInformationRequired.aspx"),
  pflUpdate: at("UpdateClaim.aspx"),
  pflUpdateDetails: at("ClaimUpdateDetails.aspx"),
} as const;

/** Session keys: the recent claim the past claim page is showing, the open Inbox message, how the Inbox is sorted, and the claim whose forms are listed. */
const S_PAST = "pastClaim";
export const S_MESSAGE = "inboxMessage";
const S_SORT = "inboxSort";
const S_FORMS = "formsClaim";
/** The claim whose summary is open, and the update type chosen on the first Get Claim Help page. */
export const S_CLAIM = "summaryClaim";
const S_UPDATE = "claimUpdateType";

const PAYMENT_LABEL: Record<PaymentOption, string> = {
  direct_deposit: "Direct Deposit",
  debit_card: "Debit Card",
  check: "Mailed Checks",
};

const QUARTER = "col-xxs-12 col-xs-12 col-sm-6 col-md-3 col-lg-3";

/** A read-only label and its value, a quarter of the row each. The Claim Summary's labels carry no colon. */
const fact = (id: string, label: string, value: Child) => (
  <>
    <div class={`${QUARTER} form-label text-right-md`}>
      <span title="" id={`main_lbl${id}`} class="label-text">
        {label}
      </span>
    </div>
    <div class={`${QUARTER} form-value`}>
      <span title="" id={`main_lbl${id}Value`}>
        {value}
      </span>
    </div>
  </>
);

/** The day the claimant is expected back at work: the doctor's release date, or the day after benefits end. */
const returnDate = (claim: Claim) => claim.medical?.expectedRelease ?? (claim.benefitEnd ? addDays(claim.benefitEnd, 1) : undefined);

const NOTICE_TEXT =
  "This notice does not establish your right to benefits. State Disability Insurance or Paid Family Leave benefits are paid to you only when you meet all the conditions of eligibility.";

type Who = { account: MyEddAccount; profile: SdioProfile };
type Program = "DI" | "PFL";

/** The four claim tables on Home, in page order. */
const HOME_GRIDS: ReadonlyArray<readonly [id: string, heading: string, program: Program, pending: boolean]> = [
  ["gvCurrentDIClaims", "Current Disability Claims", "DI", false],
  ["gvPendingDIClaims", "Pending Disability Applications", "DI", true],
  ["gvCurrentPFLClaims", "Current Paid Family Leave Claims", "PFL", false],
  ["gvPendingPFLClaims", "Pending Paid Family Leave Applications", "PFL", true],
];

const simDate = (iso: string) => showDate(pacificDate(new Date(iso)));

export function claimantSite(openDraft: (c: Ctx, draft: Draft, key?: string) => Response): Hono<SiteEnv> {
  const app = new Hono<SiteEnv>();

  /** Registers a page: `show` draws it, `receive` handles a post that the master page did not take. */
  function screen(file: string, show: (c: Ctx, who: Who) => Response | Promise<Response>, receive: (c: Ctx, who: Who, post: Postback) => Response | Promise<Response> | undefined) {
    app.get(`/${file}`, (c) => {
      const who = requireProfile(c);
      return who instanceof Response ? who : show(c, who);
    });
    app.post(`/${file}`, (c) => {
      const who = requireProfile(c);
      if (who instanceof Response) return who;
      const post = readPostback(c.get("form"));
      return masterCommand(c, post) ?? receive(c, who, post) ?? c.redirect(new URL(c.req.url).pathname + new URL(c.req.url).search, 302);
    });
  }

  const draw = (c: Ctx, p: { title: string; file: string; menu: MainMenu; errors?: Errors; children: Child }) =>
    page(
      c,
      Screen(c, { title: p.title, path: `${FOLDER}/${p.file}`, query: new URL(c.req.url).search, menu: p.menu, errors: p.errors ? Object.values(p.errors) : undefined, children: p.children }),
      p.errors && Object.keys(p.errors).length > 0 ? 400 : 200,
    );

  /* ---------------- SDI Online Home ---------------- */

  const homeRows = (c: Ctx, account: MyEddAccount, program: Program, pending: boolean): Claim[] =>
    claimsFor(c.get("ep"), account.id).filter((k) => k.program === program && isPending(k) === pending);

  screen(
    "ClaimantHome.aspx",
    (c, { account }) => {
      const inbox = c.get("ep").state.inbox.filter((m) => m.accountId === account.id);
      return draw(c, {
        title: "SDI Online Home",
        file: "ClaimantHome.aspx",
        menu: "home",
        children: (
          <div id="main_pnlClaimantHome" class="claimant-home">
            <div id="main_pnlMessageCenter" class="panel panel-default message-center">
              <div class="panel-heading">
                <h2>
                  <span class="ca-gov-icon-mail" aria-hidden="true"></span> Message Center
                </h2>
              </div>
              <div class="panel-body">
                <p>Check the message center Inbox below to review messages and take required actions as needed.</p>
                <p>
                  <a id="main_lnkInbox" href="ExternalUserActionRequired.aspx?__NodeID=663">
                    Inbox
                  </a>{" "}
                  [ New: <span id="main_lblInboxNew">{inbox.filter((m) => !m.read).length}</span> , Total: <span id="main_lblInboxTotal">{inbox.length}</span> ]
                </p>
              </div>
            </div>
            <h2>Apply for Benefits</h2>
            <p>Start a new application or continue a draft application for disability or Paid Family Leave benefits.</p>
            <div class="btn-group-left">
              <Button id="cmdApply" text="Apply" />
            </div>
            {HOME_GRIDS.map(([id, heading, program, pending]) => (
              <>
                <h2>{heading}</h2>
                <Grid<Claim>
                  id={id}
                  rows={homeRows(c, account, program, pending)}
                  empty="No Results Found"
                  columns={[
                    { header: "Claim ID", cell: (k) => k.id },
                    {
                      header: "Status",
                      cell: (k, i) => (
                        <GridCommand grid={id} command="Select" index={i}>
                          {k.statusLabel}
                        </GridCommand>
                      ),
                    },
                    ...(pending
                      ? [
                          { header: "Date Submitted", cell: (k: Claim) => showDate(k.submittedOn) },
                          { header: "Receipt Number", cell: (k: Claim) => k.receiptNumber },
                        ]
                      : [{ header: "Claim Effective Date", cell: (k: Claim) => showDate(k.effectiveDate) }]),
                  ]}
                />
              </>
            ))}
            <h2>Share Your Feedback</h2>
            <p>
              We welcome{" "}
              {/* The live link's address is not known. This one is a stand-in. */}
              <ExternalLink url="https://edd.ca.gov/en/about_edd/contact_edd/">feedback</ExternalLink>{" "}
              about your experience applying online for benefits.
            </p>
          </div>
        ),
      });
    },
    (c, { account }, post) => {
      if (post.target === "cmdApply") return c.redirect(`${CLAIMANT.apply}?__NodeID=666`, 302);
      const grid = HOME_GRIDS.find(([id]) => id === post.target);
      const row = /^Select\$(\d+)$/.exec(post.argument)?.[1];
      const claim = grid && row !== undefined ? homeRows(c, account, grid[2], grid[3])[Number(row)] : undefined;
      if (!claim) return undefined;
      c.get("session").data[S_CLAIM] = claim.id;
      return c.redirect(CLAIMANT.summary, 302);
    },
  );

  /* ---------------- Apply for Benefits ---------------- */

  const startDi = (c: Ctx, account: MyEddAccount) => {
    const first = diFlow.pages[0]!.key;
    const draft = createDraft(c.get("ep"), account.id, newDiApplication(), first);
    draft.work.login = c.get("session").loginSeq;
    return openDraft(c, draft, first);
  };

  /** The newest disability claim filed within the alert window, if any. */
  const recentDiClaim = (c: Ctx, account: MyEddAccount): Claim | undefined => {
    const ep = c.get("ep");
    return claimsFor(ep, account.id)
      .filter((k) => k.program === "DI" && daysBetween(k.submittedOn, ep.today()) <= DUPLICATE_ALERT_DAYS)
      .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))[0];
  };

  const Box = ({ id, heading, children }: { id: string; heading: string; children?: Child }) => (
    <div class="col-xxs-12 col-xs-12 col-sm-6 col-md-4 col-lg-4">
      <div id={`main_${id}`} class="panel panel-default benefit-box">
        <div class="panel-body">
          <h3>{heading}</h3>
          {children}
        </div>
      </div>
    </div>
  );

  screen(
    "ClaimantFormsAvailableToSubmit.aspx",
    (c, who) =>
      formsClaim(c, who.account) ? showClaimForms(c, who) :
      draw(c, {
        title: "Apply for Benefits",
        file: "ClaimantFormsAvailableToSubmit.aspx",
        menu: "new",
        children: (
          <div id="main_pnlApplyForBenefits" class="apply-for-benefits">
            <p>
              Select the type of benefit you're applying for or{" "}
              <a id="main_lnkDraft" class="underlined" href="ClaimantDraftForms.aspx?__NodeID=667">
                continue your draft application
              </a>
              .
            </p>
            <h2>Disability Benefits</h2>
            <p>Disability provides benefits if you are not able to do your regular work due to a disability.</p>
            <div class="row benefit-row">
              <Box id="pnlDisability" heading="Disability">
                <p>A disability includes:</p>
                <ul>
                  <li>An illness or injury, either physical or mental.</li>
                  <li>Surgery, including elective surgery.</li>
                  <li>Pregnancy and childbirth.</li>
                </ul>
                <Button id="cmdApplyDI" text="Apply for Disability" auto />
              </Box>
            </div>
            <h2>Paid Family Leave Benefits</h2>
            <p>Paid Family Leave (PFL) provides benefits if you need to take time off for your family.</p>
            <div class="row benefit-row">
              <Box id="pnlBonding" heading="Bonding">
                <p>Bond with a child.</p>
                <Button id="cmdApplyPFLBonding" text="Apply for PFL Bonding" auto />
                <Button id="cmdAddBondingDocument" text="Add Bonding Document" auto />
              </Box>
              <Box id="pnlCare" heading="Care">
                <p>Care for a seriously ill family member.</p>
                <Button id="cmdApplyPFLCare" text="Apply for PFL Care" auto />
                <Button id="cmdAddCareDocument" text="Add Care Document" auto />
              </Box>
              <Box id="pnlMilitaryAssist" heading="Military Assist">
                <p>Participate in a qualifying event because of a family member's military deployment.</p>
                <Button id="cmdApplyPFLMilitaryAssist" text="Apply for PFL Military Assist" auto />
                <Button id="cmdAddMilitaryAssistDocument" text="Add Military Assist Document" auto />
              </Box>
            </div>
          </div>
        ),
      }),
    (c, who, post) => {
      const { account } = who;
      if (formsClaim(c, account)) return receiveClaimForms(c, who, post);
      switch (post.target) {
        case "cmdApplyDI": {
          const recent = recentDiClaim(c, account);
          if (!recent) return startDi(c, account);
          c.get("session").data[S_PAST] = recent.id;
          return c.redirect(CLAIMANT.pastClaim, 302);
        }
        case "cmdApplyPFLBonding": {
          const first = pflFlow.pages[0]!.key;
          const draft = createDraft(c.get("ep"), account.id, newPflApplication(false), first);
          draft.work.login = c.get("session").loginSeq;
          return openDraft(c, draft, first);
        }
        case "cmdAddBondingDocument":
          return c.redirect(at("PFLForm/PFLSelectClaimToAttachDocument.aspx"), 302);
        case "cmdApplyPFLCare":
        case "cmdAddCareDocument":
        case "cmdApplyPFLMilitaryAssist":
        case "cmdAddMilitaryAssistDocument":
          // Care and Military Assist claims are outside the gym.
          return c.redirect("/static/info/not-simulated", 302);
        default:
          return undefined;
      }
    },
  );

  /* ---------------- We Found a Past Claim ---------------- */

  const pastClaim = (c: Ctx, account: MyEddAccount): Claim | undefined => {
    const id = c.get("session").data[S_PAST];
    return id ? claimsFor(c.get("ep"), account.id).find((k) => k.id === id && k.program === "DI") : undefined;
  };

  screen(
    "PastClaimFound.aspx",
    (c, { account }) => {
      const recent = pastClaim(c, account);
      if (!recent) return c.redirect(`${CLAIMANT.apply}?__NodeID=666`, 302);
      const prior = recent.application as DiApplication;
      const lastWorked =
        prior.employers
          .map((e) => e.lastDayWorked)
          .sort()
          .at(-1) ?? prior.lastDayWorked;
      const line = (id: string, label: string, value: string, last = false) => (
        <>
          <strong>{label}</strong> <span id={`main_lbl${id}`}>{value}</span>
          {last ? null : <br />}
        </>
      );
      return draw(c, {
        title: "We Found a Past Claim",
        file: "PastClaimFound.aspx",
        menu: "none",
        children: (
          <div id="main_pnlPastClaim" class="past-claim">
            <p>You already applied for Disability benefits within the last 60 days. It can take up to 14 days to process your claim.</p>
            <p class="past-claim-facts">
              {line("ClaimID", "Claim ID:", recent.id)}
              {line("LastDateWorked", "Last Date Worked:", showSlashDate(lastWorked))}
              {line("StartDate", "Start Date:", showSlashDate(recent.effectiveDate ?? diClaimStart(prior)))}
              {line("Status", "Status:", recent.statusLabel, true)}
            </p>
            <p>
              <strong>Important:</strong> Submitting a duplicate application for this claim can delay your benefits. If you are submitting a new claim, select{" "}
              <strong>New Application</strong>.
            </p>
            <div class="past-claim-buttons">
              <div>
                <Button id="cmdCancel" text="Cancel" />
              </div>
              <div>
                <Button id="cmdNewApplication" text="New Application" />
              </div>
            </div>
          </div>
        ),
      });
    },
    (c, { account }, post) => {
      const session = c.get("session");
      if (post.target === "cmdCancel") {
        session.data[S_PAST] = undefined;
        return c.redirect(`${CLAIMANT.home}?__NodeID=200`, 302);
      }
      if (post.target === "cmdNewApplication" && pastClaim(c, account)) {
        session.data[S_PAST] = undefined;
        return startDi(c, account);
      }
      return undefined;
    },
  );

  /* ---------------- Saved Drafts ---------------- */

  const savedDrafts = (c: Ctx, account: MyEddAccount): Draft[] => draftsFor(c.get("ep"), account.id).filter((d) => d.work.saved);
  /** Posted name of the tick box in a grid row. A GridView numbers its data rows from ctl02. */
  const draftBox = (row: number) => `ctl00$main$gvDraftForms$ctl${String(row + 2).padStart(2, "0")}$chkSelect`;

  screen(
    "ClaimantDraftForms.aspx",
    (c, { account }) => {
      const drafts = savedDrafts(c, account);
      return draw(c, {
        title: "Saved Drafts",
        file: "ClaimantDraftForms.aspx",
        menu: "draft",
        children: (
          <div id="main_pnlDraftForms" class="draft-forms">
            <p>
              To open and complete a form that you saved, select the <strong>Form Name</strong>. Saved drafts are stored for a limited number of days and will be
              automatically deleted on the date indicated. To delete a draft immediately, select the checkbox and then select the <strong>Delete</strong> button.
            </p>
            <Grid<Draft>
              id="gvDraftForms"
              rows={drafts}
              empty="No Results Found"
              columns={[
                {
                  header: "Form Name",
                  cell: (d, i) => (
                    <GridCommand grid="gvDraftForms" command="Select" index={i}>
                      {draftFormName(d.application)}
                    </GridCommand>
                  ),
                },
                { header: "Saved Date", cell: (d) => simDate(d.updatedAt) },
                { header: "Drafts will be saved until", cell: (d) => simDate(new Date(draftExpiresAt(d)).toISOString()) },
                {
                  header: "Select",
                  cell: (d, i) => (
                    <input id={`main_gvDraftForms_chkSelect_${i}`} type="checkbox" name={draftBox(i)} aria-label={`Select ${draftFormName(d.application)}`} />
                  ),
                },
              ]}
            />
            <div class="btn-group-right m-t-16">
              <Button id="cmdDelete" text="Delete" />
            </div>
          </div>
        ),
      });
    },
    (c, { account }, post) => {
      const drafts = savedDrafts(c, account);
      const row = post.target === "gvDraftForms" ? /^Select\$(\d+)$/.exec(post.argument)?.[1] : undefined;
      const picked = row === undefined ? undefined : drafts[Number(row)];
      if (picked) return openDraft(c, picked);
      if (post.target === "cmdDelete") {
        const form = c.get("form");
        const ticked = drafts.filter((_, i) => form[draftBox(i)] !== undefined);
        if (ticked.length === 0) flash(c, "error", "Select the checkbox next to a draft, then select Delete.");
        ticked.forEach((d) => deleteDraft(c.get("ep"), d.id, "deleted"));
      }
      return undefined;
    },
  );

  /* ---------------- Message Center ---------------- */

  type Sort = { by: "SentDate" | "DueDate" | "Type"; desc: boolean };
  const typeOf = (m: InboxMessage) => (m.action ? "Form" : "Notification");

  /** The account's messages in the order the grid shows them. Newest first until a column heading is chosen. */
  const inboxRows = (c: Ctx, account: MyEddAccount): InboxMessage[] => {
    const sort = (c.get("session").data[S_SORT] as Sort | undefined) ?? { by: "SentDate", desc: true };
    const rows = c
      .get("ep")
      .state.inbox.filter((m) => m.accountId === account.id)
      .sort((a, b) => b.receivedAt.localeCompare(a.receivedAt));
    // Every due date is "None", so that column keeps the order it has.
    if (sort.by === "Type") rows.sort((a, b) => typeOf(a).localeCompare(typeOf(b)));
    if (sort.by === "SentDate") rows.sort((a, b) => a.receivedAt.localeCompare(b.receivedAt));
    return sort.desc ? rows.reverse() : rows;
  };

  const sortLink = (by: Sort["by"], text: string) => <a href={postBackHref(commandName("gvInbox"), `Sort$${by}`)}>{text}</a>;

  screen(
    "ExternalUserActionRequired.aspx",
    (c, { account, profile }) =>
      draw(c, {
        title: "Message Center",
        file: "ExternalUserActionRequired.aspx",
        menu: "inbox",
        children: (
          <div id="main_pnlMessageCenter" class="message-center-inbox">
            <RequiredNote />
            <h2>Inbox</h2>
            <p>
              Select a link in the <strong>Subject</strong> column to view your message.
            </p>
            <p>
              <strong>Note:</strong> You may receive some documents by mail.
            </p>
            <Grid<InboxMessage>
              id="gvInbox"
              rows={inboxRows(c, account)}
              empty="No Results Found"
              columns={[
                {
                  header: "Subject",
                  cell: (m, i) => (
                    <GridCommand grid="gvInbox" command="Select" index={i}>
                      {m.subject}
                    </GridCommand>
                  ),
                },
                { header: sortLink("SentDate", "Sent Date"), cell: (m) => simDate(m.receivedAt) },
                { header: sortLink("DueDate", "Due Date"), cell: () => "None" },
                { header: sortLink("Type", "Type"), cell: (m) => typeOf(m) },
                { header: "Viewed", cell: (m) => (m.read ? "Yes" : "No") },
                { header: "Claimant Name", cell: () => fullName(profile).toUpperCase() },
                { header: "Date of Birth", cell: () => showDate(profile.dob) },
                {
                  header: "Action",
                  cell: (_, i) => (
                    <GridCommand grid="gvInbox" command="Delete" index={i}>
                      Delete
                    </GridCommand>
                  ),
                },
              ]}
            />
          </div>
        ),
      }),
    (c, { account }, post) => {
      if (post.target !== "gvInbox") return undefined;
      const session = c.get("session");
      const ep = c.get("ep");
      const sort = /^Sort\$(SentDate|DueDate|Type)$/.exec(post.argument)?.[1] as Sort["by"] | undefined;
      if (sort) {
        const now = session.data[S_SORT] as Sort | undefined;
        session.data[S_SORT] = { by: sort, desc: now?.by === sort ? !now.desc : false } satisfies Sort;
        return undefined;
      }
      const row = /^(Select|Delete)\$(\d+)$/.exec(post.argument);
      const message = row ? inboxRows(c, account)[Number(row[2])] : undefined;
      if (!message) return undefined;
      if (row![1] === "Delete") {
        ep.state.inbox = ep.state.inbox.filter((m) => m !== message);
        return undefined;
      }
      session.data[S_MESSAGE] = message.id;
      return c.redirect(CLAIMANT.message, 302);
    },
  );

  /* ---------------- Inbox: one message ---------------- */

  const openMessage = (c: Ctx, account: MyEddAccount): InboxMessage | undefined => {
    const id = c.get("session").data[S_MESSAGE];
    return id ? c.get("ep").state.inbox.find((m) => m.id === id && m.accountId === account.id) : undefined;
  };
  const INBOX = `${CLAIMANT.inbox}?__NodeID=663`;

  screen(
    "ExternalUserActionRequiredItem.aspx",
    (c, { account }) => {
      const ep = c.get("ep");
      const m = openMessage(c, account);
      if (!m) return c.redirect(INBOX, 302);
      if (!m.read) {
        m.read = true;
        ep.log("inbox.opened", { messageId: m.id, subject: m.subject });
      }
      const isNotice = Boolean(m.formNumber) && !m.action;
      const formName = isNotice ? m.subject : m.action?.kind === "de2501fp" ? "2501FP Paid Family Leave New Mother" : undefined;
      const label = (id: string, text: string) => (
        <div class="col-xxs-12 col-xs-12 col-sm-6 col-md-3 col-lg-3 form-label text-right-md">
          <span title="" id={`main_lbl${id}`} class="label-text">
            {text}
          </span>
        </div>
      );
      const value = (id: string, content: Child, wide = false) => (
        <div class={wide ? "col-xxs-12 col-xs-12 col-sm-6 col-md-9 col-lg-9 form-value" : "col-xxs-12 col-xs-12 col-sm-6 col-md-3 col-lg-3 form-value"}>
          <span title="" id={`main_lbl${id}Value`}>
            {content}
          </span>
        </div>
      );
      return draw(c, {
        title: "Inbox",
        file: "ExternalUserActionRequiredItem.aspx",
        menu: "inbox",
        children: (
          <div id="main_pnlInboxItem" class="inbox-item">
            <Panel id="pnlMessage" heading="Message">
                <div class="readonly-form">
                  <div class="row form-group">
                    {label("Subject", "Subject:")}
                    {value("Subject", m.subject)}
                    {label("SentDate", "Sent Date:")}
                    {value("SentDate", simDate(m.receivedAt))}
                  </div>
                  <div class="row form-group">
                    {label("DueDate", "Due Date:")}
                    {value("DueDate", "None")}
                  </div>
                  <div class="row form-group">
                    {label("Message", "Message:")}
                    {value("Message", isNotice ? NOTICE_TEXT : lines(m.body), true)}
                  </div>
                  {formName || m.claimId ? (
                    <div class="row form-group">
                      {formName ? (
                        <>
                          {label("LinkToForm", "Link to Form:")}
                          <div class="col-xxs-12 col-xs-12 col-sm-6 col-md-3 col-lg-3 form-value">
                            <LinkButton id="lnkLinkToForm">{formName}</LinkButton>
                          </div>
                        </>
                      ) : null}
                      {m.claimId ? (
                        <>
                          {label("ClaimID", "Claim ID:")}
                          {value("ClaimID", m.claimId)}
                        </>
                      ) : null}
                    </div>
                  ) : null}
                </div>
            </Panel>
            {isNotice ? (
              <>
                <h2>Supporting Documentation</h2>
                {/* The live links open PDF files. Their addresses are not known; these go to EDD's forms page. */}
                <div class="supporting-documentation">
                  {[
                    "Important Information for Disability Insurance (DI) Claimants (DE 2515P)",
                    "Important Information for Paid Family Leave (PFL) Claimants (DE 2515PF)",
                    "Explanation of Notice of Computation (DE 429DI)",
                  ].map((text) => (
                    <div>
                      <ExternalLink url="https://edd.ca.gov/en/disability/forms_and_publications/">{text}</ExternalLink>
                    </div>
                  ))}
                </div>
              </>
            ) : null}
            <div class="btn-group-center m-t-16">
              <Button id="cmdDelete" text="Delete" />
            </div>
          </div>
        ),
      });
    },
    (c, { account }, post) => {
      const ep = c.get("ep");
      const session = c.get("session");
      const m = openMessage(c, account);
      if (!m) return c.redirect(INBOX, 302);
      if (post.target === "cmdDelete") {
        ep.state.inbox = ep.state.inbox.filter((x) => x !== m);
        session.data[S_MESSAGE] = undefined;
        return c.redirect(INBOX, 302);
      }
      if (post.target === "lnkLinkToForm") {
        if (m.action?.kind === "de2501fp" && m.claimId) {
          session.data[S_FORMS] = m.claimId;
          return c.redirect(`${CLAIMANT.apply}?__NodeID=242`, 302);
        }
        // A notice: its text page is served by the Profile site (a made-up address).
        return c.redirect(`/sdio/inbox/${m.id}/form`, 302);
      }
      return undefined;
    },
  );

  /* ---------------- Forms Available to Submit Online (for one claim) ---------------- */

  /**
   * The same address as Apply for Benefits, opened from an Inbox message with
   * node 242: it lists the forms that can be sent in for one claim. Archived
   * addresses of the live site show both node ids on this page.
   */
  function formsClaim(c: Ctx, account: MyEddAccount): Claim | undefined {
    if (new URL(c.req.url).searchParams.get("__NodeID") !== "242") return undefined;
    const id = c.get("session").data[S_FORMS];
    return id ? claimsFor(c.get("ep"), account.id).find((k) => k.id === id) : undefined;
  }

  const claimDrafts = (c: Ctx, account: MyEddAccount, claim: Claim): Draft[] =>
    savedDrafts(c, account).filter((d) => d.application.kind === "PFL_BONDING" && d.application.priorDiClaimId === claim.id);
  const formsBox = (row: number) => `ctl00$main$gvDraftForms$ctl${String(row + 2).padStart(2, "0")}$chkSelect`;

  function showClaimForms(c: Ctx, { account, profile }: Who) {
    const claim = formsClaim(c, account)!;
    const drafts = claimDrafts(c, account, claim);
    const ep = c.get("ep");
    const filed = claimsFor(ep, account.id).some((k) => k.application.kind === "PFL_BONDING" && k.application.priorDiClaimId === claim.id);
    // The New Mother form is on the list once EDD's message has offered it.
    const offered = !filed && ep.state.inbox.some((m) => m.accountId === account.id && m.action?.kind === "de2501fp" && m.action.claimId === claim.id);
    return draw(c, {
      title: "Forms Available to Submit Online",
      file: "ClaimantFormsAvailableToSubmit.aspx",
      menu: "none",
      children: (
        <div id="main_pnlFormsAvailable" class="forms-available">
          <Panel id="pnlClaimInformation" heading="Claim Information">
              <Kv
                id="ClaimInfo"
                rows={[
                  ["Claimant Name", fullName(profile)],
                  ["Claim ID", claim.id],
                  ["Expected Return to Work Date", showDate(returnDate(claim))],
                  ["Claim Effective Date", showDate(claim.effectiveDate)],
                ]}
              />
          </Panel>
          <h2>Forms Available to Submit</h2>
          <p>
            Below is a list of forms available to submit electronically. If you have received a form in the mail, return it by the due date listed on the form. Please
            allow 5-7 business days for your form to be processed.
          </p>
          <p>If you have already submitted or mailed any of the forms listed below, do not submit a duplicate form. Submitting duplicate forms may delay the processing of your claim.</p>
          <p>
            <strong>Note:</strong> "The DE 2587 Notice-Automatic Payment" will only apply to your Disability Insurance claim and should not be used if you are currently
            receiving Paid Family Leave benefits.
          </p>
          <p class="forms-note">Note: It may be necessary to send some documents via US Postal Service.</p>
          {/* A form already sent in is no longer offered. */}
          {offered ? (
            <p class="forms-list">
              <LinkButton id="lnkPFLBonding">Paid Family Leave Bonding</LinkButton>
            </p>
          ) : null}
          <h2>Saved Drafts</h2>
          <p>
            To open and complete a form that you saved, select the Form Name. Saved drafts are stored for a limited number of days and will be automatically deleted on the
            date indicated. To delete a draft immediately, select the checkbox and then select the Delete button.
          </p>
          <Grid<Draft>
            id="gvDraftForms"
            rows={drafts}
            empty="No Results Found"
            columns={[
              {
                header: "Form Name",
                cell: (d, i) => (
                  <GridCommand grid="gvDraftForms" command="Select" index={i}>
                    {draftFormName(d.application)}
                  </GridCommand>
                ),
              },
              { header: "Saved Date", cell: (d) => simDate(d.updatedAt) },
              { header: "Drafts will be saved until", cell: (d) => simDate(new Date(draftExpiresAt(d)).toISOString()) },
              {
                header: "Select",
                cell: (d, i) => <input id={`main_gvDraftForms_chkSelect_${i}`} type="checkbox" name={formsBox(i)} aria-label={`Select ${draftFormName(d.application)}`} />,
              },
            ]}
          />
          <div class="btn-group-right m-t-16">
            <Button id="cmdDelete" text="Delete" />
          </div>
        </div>
      ),
    });
  }

  function receiveClaimForms(c: Ctx, { account }: Who, post: Postback): Response | undefined {
    const ep = c.get("ep");
    const claim = formsClaim(c, account)!;
    const drafts = claimDrafts(c, account, claim);
    const offered = ep.state.inbox.some((m) => m.accountId === account.id && m.action?.kind === "de2501fp" && m.action.claimId === claim.id);
    if (post.target === "lnkPFLBonding" && offered) {
      const first = newMotherFlow.pages[0]!.key;
      const draft = createDraft(ep, account.id, newPflApplication(true, claim.id), first);
      draft.work.login = c.get("session").loginSeq;
      return openDraft(c, draft, first);
    }
    const row = post.target === "gvDraftForms" ? /^Select\$(\d+)$/.exec(post.argument)?.[1] : undefined;
    const picked = row === undefined ? undefined : drafts[Number(row)];
    if (picked) return openDraft(c, picked);
    if (post.target === "cmdDelete") {
      const form = c.get("form");
      const ticked = drafts.filter((_, i) => form[formsBox(i)] !== undefined);
      if (ticked.length === 0) flash(c, "error", "Select the checkbox next to a draft, then select Delete.");
      ticked.forEach((d) => deleteDraft(ep, d.id, "deleted"));
    }
    return undefined;
  }

  /* ---------------- Claim Summary ---------------- */

  const openClaim = (c: Ctx, account: MyEddAccount): Claim | undefined => {
    const id = c.get("session").data[S_CLAIM];
    return id ? claimsFor(c.get("ep"), account.id).find((k) => k.id === id) : undefined;
  };
  const HOME = `${CLAIMANT.home}?__NodeID=200`;

  /** The grey "Claim Information" box at the top of the payments and Get Claim Help pages. */
  const claimInformation = (claim: Claim, profile: SdioProfile) => (
    <Panel id="pnlClaimInformation" heading="Claim Information">
      <Kv
        id="ClaimInfo"
        rows={[
          ["Claimant Name", fullName(profile)],
          ["Claim ID", claim.id],
          ["Expected Return to Work Date", showDate(returnDate(claim))],
          ["Claim Effective Date", showDate(claim.effectiveDate)],
        ]}
      />
    </Panel>
  );

  screen(
    "ClaimantClaimSummary.aspx",
    (c, { account, profile }) => {
      const claim = openClaim(c, account);
      if (!claim) return c.redirect(HOME, 302);
      const di = claim.program === "DI";
      const last = claim.payments.filter((p) => p.status === "Paid").at(-1);
      const computed = claim.weeklyBenefit !== undefined;
      const [status, ...more] = claim.statusDetail.split("\n");
      return draw(c, {
        title: "Claim Summary",
        file: "ClaimantClaimSummary.aspx",
        menu: "none",
        children: (
          <div id="main_pnlClaimSummary" class="claim-summary">
            <Panel id="pnlSummary">
              <div class="readonly-form">
                <div class="row form-group">
                  {fact("Name", "Name", fullName(profile))}
                  {fact("ClaimID", "Claim ID", claim.id)}
                </div>
                <div class="row form-group">
                  {fact("ReturnToWorkDate", "Expected Return-to-Work Date", showDate(returnDate(claim)))}
                  {fact("ClaimEffectiveDate", "Claim Effective Date", showDate(claim.effectiveDate))}
                </div>
              </div>
              <h2>Claim Status</h2>
              <p>
                <strong>
                  <span id="main_lblClaimStatus">{claim.statusLabel}</span>:
                </strong>{" "}
                <span id="main_lblClaimStatusText">{status}</span>
              </p>
              {more.map((text) => (
                <p>{text}</p>
              ))}
              <div class="readonly-form">
                <div class="row form-group">
                  {fact("LastPaymentAmount", "Last Payment Amount $", last ? money(last.amount) : "")}
                  {fact("PaymentApproved", "Payment Approved", last ? showDate(last.issuedOn) : "")}
                </div>
              </div>
              <p class="summary-link">
                <LinkButton id="lnkPaymentActivity">View payment activity</LinkButton>
              </p>
              <div class="btn-group-center">
                <Button id="cmdGetClaimHelp" text="Get Claim Help" />
              </div>
              <h2>Benefit Amounts</h2>
              <div class="readonly-form">
                <div class="row form-group">
                  {fact("DailyAmount", "Daily Amount $", computed ? money(claim.dailyBenefit) : "")}
                  {fact("WeeklyAmount", "Weekly Amount $", computed ? money(claim.weeklyBenefit) : "")}
                </div>
                <div class="row form-group">
                  {fact("MaximumAmount", "Maximum Amount $", computed ? money(claim.maxBenefit) : "")}
                  {fact("TotalPaid", "Total Paid $", computed ? money(claim.paidToDate) : "")}
                </div>
                <div class="row form-group">{fact("RemainingAmount", "Remaining Amount $", computed ? money(Math.max(0, (claim.maxBenefit ?? 0) - claim.paidToDate)) : "")}</div>
              </div>
              <p class="summary-link">
                <LinkButton id="lnkPastWages">View past wages</LinkButton>
              </p>
              <h2>Forms</h2>
              <ul>
                {di ? (
                  <li>
                    To submit a form for this claim, <LinkButton id="lnkAvailableForms">visit available forms</LinkButton>.
                  </li>
                ) : (
                  <>
                    <li>
                      To submit an online form for this claim, <LinkButton id="lnkAvailableForms">visit online forms</LinkButton>.
                    </li>
                    <li>
                      To upload a form we mailed you, <LinkButton id="lnkUploadForms">visit upload forms</LinkButton>.
                    </li>
                  </>
                )}
                <li>
                  For forms you already submitted, <LinkButton id="lnkFormHistory">view form history</LinkButton>.
                </li>
                <li>
                  Select {di ? "your" : "the"} health professional's name to view forms they submitted:
                  {claim.medical ? (
                    <>
                      <br />
                      <LinkButton id="lnkHealthProfessional">{claim.medical.practitionerName}</LinkButton>
                    </>
                  ) : null}
                </li>
              </ul>
            </Panel>
          </div>
        ),
      });
    },
    (c, { account }, post) => {
      const claim = openClaim(c, account);
      if (!claim) return c.redirect(HOME, 302);
      switch (post.target) {
        case "lnkPaymentActivity":
        case "lnkPastWages":
          return c.redirect(CLAIMANT.payments, 302);
        case "cmdGetClaimHelp":
          c.get("session").data[S_UPDATE] = undefined;
          return c.redirect(claim.program === "DI" ? CLAIMANT.diUpdate : CLAIMANT.pflUpdate, 302);
        case "lnkAvailableForms":
          c.get("session").data[S_FORMS] = claim.id;
          return c.redirect(`${CLAIMANT.apply}?__NodeID=242`, 302);
        case "lnkUploadForms":
          return c.redirect(at("PFLForm/PFLSelectClaimToAttachDocument.aspx"), 302);
        case "lnkFormHistory":
        case "lnkHealthProfessional":
          // Where the health professional's name leads is not known. It goes to form history too.
          return c.redirect(CLAIMANT.formHistory, 302);
        default:
          return undefined;
      }
    },
  );

  /* ---------------- Payment Activity ---------------- */

  // No picture of this page exists. Its address is the live one; the layout is the gym's.
  screen(
    "ClaimantPaymentHistory.aspx",
    (c, { account, profile }) => {
      const claim = openClaim(c, account);
      if (!claim) return c.redirect(HOME, 302);
      return draw(c, {
        title: "Payment Activity",
        file: "ClaimantPaymentHistory.aspx",
        menu: "none",
        children: (
          <div id="main_pnlPaymentHistory" class="payment-history">
            {claimInformation(claim, profile)}
            <h2>Payments</h2>
            <Grid<Payment>
              id="gvPayments"
              rows={claim.payments}
              empty="No Results Found"
              columns={[
                { header: "Issue Date", cell: (p) => showDate(p.issuedOn) },
                { header: "Period Begin Date", cell: (p) => showDate(p.periodStart) },
                { header: "Period End Date", cell: (p) => showDate(p.periodEnd) },
                { header: "Amount", cell: (p) => `$${money(p.amount)}` },
                { header: "Payment Method", cell: (p) => PAYMENT_LABEL[p.method] },
                { header: "Status", cell: (p) => p.status },
              ]}
            />
            {claim.basePeriod ? (
              <>
                <h2>Past Wages</h2>
                <p>
                  Base period: <span id="main_lblBasePeriodStart">{showDate(claim.basePeriod.start)}</span> to{" "}
                  <span id="main_lblBasePeriodEnd">{showDate(claim.basePeriod.end)}</span>. For the wages in each quarter, see your Notice of Computation in the Inbox.
                </p>
              </>
            ) : null}
            <div class="btn-group-left m-t-16">
              <Button id="cmdBack" text="Back" />
            </div>
          </div>
        ),
      });
    },
    (c, _who, post) => (post.target === "cmdBack" ? c.redirect(CLAIMANT.summary, 302) : undefined),
  );

  /* ---------------- Get Claim Help ---------------- */

  /**
   * Two pages for each program: pick the kind of update, then explain it.
   * Disability keeps the older pages ("Claim Update Request", then "General
   * Information Required"); Paid Family Leave has the 2026 pages ("Update Claim",
   * then "Claim Update Details"). Both sets are in EDD's current tutorial.
   */
  const typesFor = (claim: Claim) => (claim.program === "DI" ? DI_REQUEST_TYPES : PFL_REQUEST_TYPES);
  const chosenType = (c: Ctx, claim: Claim): string | undefined => {
    const type = c.get("session").data[S_UPDATE];
    return typeof type === "string" && typesFor(claim).includes(type) ? type : undefined;
  };

  /** A Get Claim Help page: it opens only for a claim of its own program. */
  function updateScreen(
    file: string,
    program: Program,
    show: (c: Ctx, who: Who, claim: Claim, values: Values, errors: Errors) => Response | Promise<Response>,
    receive: (c: Ctx, who: Who, claim: Claim, post: Postback) => Response | Promise<Response> | undefined,
  ) {
    const claimOf = (c: Ctx, who: Who) => {
      const claim = openClaim(c, who.account);
      return claim?.program === program ? claim : undefined;
    };
    screen(
      file,
      (c, who) => {
        const claim = claimOf(c, who);
        return claim ? show(c, who, claim, {}, {}) : c.redirect(HOME, 302);
      },
      (c, who, post) => {
        const claim = claimOf(c, who);
        if (!claim) return c.redirect(HOME, 302);
        if (post.target === "cmdCancel") {
          c.get("session").data[S_UPDATE] = undefined;
          return c.redirect(CLAIMANT.summary, 302);
        }
        return receive(c, who, claim, post);
      },
    );
  }

  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? (v[0] ?? "") : (v ?? ""));

  /** First page: the type is kept in the session and the details page opens. */
  const pickType = (c: Ctx, claim: Claim, post: Postback, label: string, next: string): Errors | Response => {
    const chk = new Checker(c.get("ep").today());
    const type = chk.oneOf("requestType", one(post.values.requestType), typesFor(claim), label);
    if (!type) return chk.errors;
    c.get("session").data[S_UPDATE] = type;
    return c.redirect(next, 302);
  };

  /** Second page: the request is filed and the Claim Summary comes back. */
  const fileRequest = (c: Ctx, claim: Claim, type: string, post: Postback, label: string): Errors | Response => {
    const ep = c.get("ep");
    const chk = new Checker(ep.today());
    const explanation = chk.text("explanation", one(post.values.explanation), label, { required: true, max: 255 });
    if (!["on", "true"].includes(one(post.values.certify))) chk.add("certify", "You must certify that the information is true.");
    if (!chk.ok || !explanation) return chk.errors;
    const request = { id: `U${ep.rng.digits(11)}`, type, explanation, submittedAt: ep.nowIso() };
    claim.requests.push(request);
    ep.log("claim.step_saved", { claimId: claim.id, page: "claim_update_request", request });
    ep.schedule(Math.max(1, Math.round(ep.state.policy.decisionAfterDays / 2)) * DAY_MS, { type: "review_request", claimId: claim.id, requestId: request.id });
    c.get("session").data[S_UPDATE] = undefined;
    // What the live site shows after Submit is not known.
    flash(c, "success", "Your request was submitted. Check your SDI Online Inbox and your mail for updates.");
    return c.redirect(CLAIMANT.summary, 302);
  };

  const options = (claim: Claim) => typesFor(claim).map((t) => [t, t] as const);

  const showDiUpdate = (c: Ctx, { profile }: Who, claim: Claim, values: Values, errors: Errors) =>
    draw(c, {
      title: "Claim Update Request",
      file: "ClaimUpdateRequest.aspx",
      menu: "none",
      errors,
      children: (
        <FormScope name="frmClaimUpdateRequest">
          <div id="main_pnlClaimUpdateRequest" class="claim-update">
            <RequiredNote />
            {claimInformation(claim, profile)}
            <h2>Claim Update Request</h2>
            <p>Please select the type of update you wish to make on your claim from the list below and then select the NEXT button</p>
            <SelectQ name="requestType" label="Request Type:" required options={options(claim)} values={values} errors={errors} />
            <ButtonBar center={<Button id="cmdCancel" text="Cancel" />} right={<Button id="cmdNext" text="Next" />} />
          </div>
        </FormScope>
      ),
    });

  updateScreen("ClaimUpdateRequest.aspx", "DI", showDiUpdate, (c, who, claim, post) => {
    if (post.target !== "cmdNext") return undefined;
    const result = pickType(c, claim, post, "Request Type", CLAIMANT.diUpdateDetails);
    return result instanceof Response ? result : showDiUpdate(c, who, claim, post.values, result);
  });

  const showDiDetails = (c: Ctx, { profile }: Who, claim: Claim, values: Values, errors: Errors) => {
    const type = chosenType(c, claim);
    if (!type) return c.redirect(CLAIMANT.diUpdate, 302);
    return draw(c, {
      title: "General Information Required",
      file: "GeneralInformationRequired.aspx",
      menu: "none",
      errors,
      children: (
        <FormScope name="frmGeneralInformationRequired">
          <div id="main_pnlGeneralInformationRequired" class="claim-update">
            <RequiredNote />
            {claimInformation(claim, profile)}
            <h2>Claim Update Request</h2>
            <p>To expedite your request, please be as specific as possible on the explanation field. The maximum characters allowed in this field is 255.</p>
            <ReadOnlyQ name="requestType" label="Request Type:">
              {type}
            </ReadOnlyQ>
            <TextAreaQ name="explanation" label="Explain Your Request:" required maxlength={255} rows={3} values={values} errors={errors} />
            <CheckQ name="certify" required values={values} errors={errors}>
              I certify that the information I am submitting is true to the best of my knowledge.
            </CheckQ>
            <ButtonBar left={<Button id="cmdPrevious" text="Previous" />} center={<Button id="cmdCancel" text="Cancel" />} right={<Button id="cmdSubmit" text="Submit" />} />
          </div>
        </FormScope>
      ),
    });
  };

  updateScreen("GeneralInformationRequired.aspx", "DI", showDiDetails, (c, who, claim, post) => {
    if (post.target === "cmdPrevious") return c.redirect(CLAIMANT.diUpdate, 302);
    const type = chosenType(c, claim);
    if (post.target !== "cmdSubmit" || !type) return undefined;
    const result = fileRequest(c, claim, type, post, "Explain Your Request");
    return result instanceof Response ? result : showDiDetails(c, who, claim, post.values, result);
  });

  const showPflUpdate = (c: Ctx, _who: Who, claim: Claim, values: Values, errors: Errors) =>
    draw(c, {
      title: "Update Claim",
      file: "UpdateClaim.aspx",
      menu: "none",
      errors,
      children: (
        <FormScope name="frmUpdateClaim">
          <div id="main_pnlUpdateClaim" class="update-claim">
            <RequiredNote />
            <SelectQ name="requestType" label="Select the type of update you'd like to make." required options={options(claim)} values={values} errors={errors} />
            {/* The tutorial says "select Next"; its picture hides the button behind the open list. */}
            <div class="btn-group-center update-claim-buttons">
              <Button id="cmdCancel" text="Cancel" />
              <Button id="cmdNext" text="Next" />
            </div>
          </div>
        </FormScope>
      ),
    });

  updateScreen("UpdateClaim.aspx", "PFL", showPflUpdate, (c, who, claim, post) => {
    if (post.target !== "cmdNext") return undefined;
    const result = pickType(c, claim, post, "Type of update", CLAIMANT.pflUpdateDetails);
    return result instanceof Response ? result : showPflUpdate(c, who, claim, post.values, result);
  });

  const showPflDetails = (c: Ctx, _who: Who, claim: Claim, values: Values, errors: Errors) => {
    const type = chosenType(c, claim);
    if (!type) return c.redirect(CLAIMANT.pflUpdate, 302);
    return draw(c, {
      title: "Claim Update Details",
      file: "ClaimUpdateDetails.aspx",
      menu: "none",
      errors,
      children: (
        <FormScope name="frmClaimUpdateDetails">
          <div id="main_pnlClaimUpdateDetails" class="claim-update-details">
            <RequiredNote />
            <div class="update-details-body">
              <p>Add the following details based on the type of update:</p>
              <ul>
                <li>
                  To report wages, include the dates and type of pay earned. Examples of pay types:
                  <ul>
                    <li>Regular wages for work</li>
                    <li>Sick leave or holiday pay</li>
                    <li>Military or administrative pay</li>
                    <li>Commissions, bonuses, or residuals</li>
                  </ul>
                </li>
                <li>To report part-time or modified work, include the dates, hours worked, and employer names.</li>
                <li>To change your claim start date, enter your new start date and explain why.</li>
              </ul>
              <ReadOnlyQ name="requestType" label="Update Type">
                {type}
              </ReadOnlyQ>
              <TextAreaQ name="explanation" label="Add Details" required maxlength={255} rows={3} values={values} errors={errors} />
              <CheckQ name="certify" required values={values} errors={errors}>
                The information I provided is true and correct to the best of my knowledge or belief.
              </CheckQ>
              <ButtonBar left={<Button id="cmdBack" text="Back" />} center={<Button id="cmdCancel" text="Cancel" />} right={<Button id="cmdSubmit" text="Submit" />} />
            </div>
          </div>
        </FormScope>
      ),
    });
  };

  updateScreen("ClaimUpdateDetails.aspx", "PFL", showPflDetails, (c, who, claim, post) => {
    if (post.target === "cmdBack") return c.redirect(CLAIMANT.pflUpdate, 302);
    const type = chosenType(c, claim);
    if (post.target !== "cmdSubmit" || !type) return undefined;
    const result = fileRequest(c, claim, type, post, "Add Details");
    return result instanceof Response ? result : showPflDetails(c, who, claim, post.values, result);
  });

  return app;
}

/**
 * SDI Online pages a claimant passes on the way into a claim form: SDI Online
 * Home, Apply for Benefits, We Found a Past Claim and Saved Drafts.
 *
 * They are WebForms pages in the SDI Online master page, served at the live
 * site's addresses under `/DIAE/Pages/ExternalUser/`. The wording, order and
 * layout of Home, Apply for Benefits and We Found a Past Claim follow EDD's
 * 2026 tutorial pictures. Control ids inside the page body are the gym's own:
 * no saved copy of these pages exists. The address of the past claim page is
 * made up for the same reason.
 */
import { DUPLICATE_ALERT_DAYS, addDays, daysBetween, pacificDate } from "@claire/edd-rules";
import { Hono } from "hono";
import type { Child } from "hono/jsx";
import { claimsFor, createDraft, deleteDraft, diClaimStart, draftExpiresAt, draftFormName, draftsFor, fullName, isPending, newDiApplication, newPflApplication } from "../domain/claims.ts";
import type { Claim, DiApplication, Draft, InboxMessage, MyEddAccount, SdioProfile } from "../domain/types.ts";
import { showDate, showSlashDate } from "../domain/validate.ts";
import { flash, page, type Ctx, type SiteEnv } from "../http/context.ts";
import { Button, DIAE, ExternalLink, Grid, GridCommand, Kv, LinkButton, Panel, RequiredNote, commandName, lines, postBackHref, readPostback, type MainMenu, type Postback } from "../views/webforms.tsx";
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
} as const;

/** Session keys: the recent claim the past claim page is showing, the open Inbox message, how the Inbox is sorted, and the claim whose forms are listed. */
const S_PAST = "pastClaim";
export const S_MESSAGE = "inboxMessage";
const S_SORT = "inboxSort";
const S_FORMS = "formsClaim";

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

  const draw = (c: Ctx, p: { title: string; file: string; menu: MainMenu; children: Child }) =>
    page(c, Screen(c, { title: p.title, path: `${FOLDER}/${p.file}`, query: new URL(c.req.url).search, menu: p.menu, children: p.children }));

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
      return claim ? c.redirect(`/sdio/claim/${claim.id}`, 302) : undefined;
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
          return c.redirect("/sdio/bonding-document", 302);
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
        // A notice: its text page is one of the older gym pages.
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
    const filed = claimsFor(c.get("ep"), account.id).some((k) => k.application.kind === "PFL_BONDING" && k.application.priorDiClaimId === claim.id);
    const returnDate = claim.medical?.expectedRelease ?? (claim.benefitEnd ? addDays(claim.benefitEnd, 1) : undefined);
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
                  ["Expected Return to Work Date", showDate(returnDate)],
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
          {filed ? null : (
            <p class="forms-list">
              <LinkButton id="lnkPFLBonding">Paid Family Leave Bonding</LinkButton>
            </p>
          )}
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
    if (post.target === "lnkPFLBonding") {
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

  return app;
}

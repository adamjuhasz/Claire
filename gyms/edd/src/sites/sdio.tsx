/** SDI Online after login: home, inbox, apply, drafts, profile, history, claims. */
import { DUPLICATE_ALERT_DAYS, addDays, daysBetween, formatPhone, isRoutingNumber, maskSsn, pacificDate } from "@claire/edd-rules";
import { Hono } from "hono";
import type { Child, FC } from "hono/jsx";
import { DI_REQUEST_TYPES, LANGUAGES, PFL_REQUEST_TYPES } from "../domain/catalog.ts";
import {
  DAY_MS,
  addressLines,
  claimsFor,
  createDraft,
  deleteDraft,
  diClaimStart,
  draftExpiresAt,
  draftFormName,
  draftsFor,
  fullName,
  isPending,
  newDiApplication,
  newPflApplication,
  pflClaimStart,
  sameAddress,
  standardizeAddress,
} from "../domain/claims.ts";
import { withinServiceHours } from "../domain/hours.ts";
import type { Address, Application, Claim, DiApplication, InboxMessage, MyEddAccount, PaymentOption, PflBondingApplication, SdioProfile } from "../domain/types.ts";
import { Checker, money, showDate, showSlashDate } from "../domain/validate.ts";
import { checked, field, fields, flash, formValues, go, page, type Ctx, type SiteEnv } from "../http/context.ts";
import { CheckQ, ErrorSummary, Kv, RadioQ, RequiredNote, SdioPage, SelectQ, TextQ, lines, type Errors, type SdioNav, type Values } from "../views/layout.tsx";
import { diFlow } from "./di.tsx";
import { newMotherFlow, pflExtras, pflFlow } from "./pfl.tsx";
import { AddressQ, addressValues, readAddress, requireProfile, timeoutFor } from "./shared.tsx";
import { userName, wizardSite } from "./wizard.tsx";

/** The DI and PFL application pages. They live at the live site's addresses, outside `/sdio`. */
const wizard = wizardSite([diFlow, pflFlow, newMotherFlow]);
export const claimFormSite = wizard.site;
export const hostedPaymentSite = wizard.hosted;

const HOURS_RULE = "You can only make changes Monday-Saturday, 6 a.m. to 6 p.m. and Sunday, 6 a.m. to 5:30 p.m.";

const PAYMENT_LABEL: Record<PaymentOption, string> = {
  direct_deposit: "Direct Deposit",
  debit_card: "Debit Card",
  check: "Mailed Checks",
};

const Shell: FC<{ c: Ctx; title: string; nav?: SdioNav; children?: Child }> = ({ c, title, nav, children }) => (
  <SdioPage title={title} nav={nav} session={c.get("session")} userName={userName(c)} timeout={timeoutFor(c)}>
    {children}
  </SdioPage>
);

const simDate = (iso: string) => showDate(pacificDate(new Date(iso)));

const Empty: FC<{ cols: number }> = ({ cols }) => (
  <tr>
    <td class="empty" colspan={cols}>
      No Results Found
    </td>
  </tr>
);

function claimInfoPanel(claim: Claim, profile: SdioProfile): Child {
  return (
    <div class="panel">
      <h2>Claim Information</h2>
      <Kv
        rows={[
          ["Claimant Name", fullName(profile)],
          ["Claim ID", claim.id],
          ["Claim Effective Date", showDate(claim.effectiveDate)],
        ]}
      />
    </div>
  );
}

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

  /* ---------------- home ---------------- */

  app.get(
    "/home",
    authed((c, { account }) => {
      const ep = c.get("ep");
      const claims = claimsFor(ep, account.id);
      const inbox = ep.state.inbox.filter((m) => m.accountId === account.id);
      const table = (program: "DI" | "PFL", pending: boolean) => {
        const rows = claims.filter((k) => k.program === program && isPending(k) === pending);
        return (
          <table class="grid" data-table={`${program}-${pending ? "pending" : "current"}`}>
            <thead>
              <tr>
                <th scope="col">Claim ID</th>
                <th scope="col">Status</th>
                {pending ? (
                  <>
                    <th scope="col">Date Submitted</th>
                    <th scope="col">Receipt Number</th>
                  </>
                ) : (
                  <th scope="col">Claim Effective Date</th>
                )}
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? <Empty cols={pending ? 4 : 3} /> : null}
              {rows.map((k) => (
                <tr>
                  <td>{k.id}</td>
                  <td>
                    <a href={`/sdio/claim/${k.id}`}>{k.statusLabel}</a>
                  </td>
                  {pending ? (
                    <>
                      <td>{showDate(k.submittedOn)}</td>
                      <td>{k.receiptNumber}</td>
                    </>
                  ) : (
                    <td>{showDate(k.effectiveDate)}</td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        );
      };
      return page(
        c,
        <Shell c={c} title="SDI Online Home" nav="home">
          <section class="msg-center" aria-label="Message Center">
            <header>Message Center</header>
            <div>
              <p>Check the message center Inbox below to review messages and take required actions as needed.</p>
              <p>
                <a href="/sdio/inbox">Inbox</a> [ New: <span id="inbox-new">{inbox.filter((m) => !m.read).length}</span> , Total:{" "}
                <span id="inbox-total">{inbox.length}</span> ]
              </p>
            </div>
          </section>
          <h2>Apply for Benefits</h2>
          <p>Start a new application or continue a draft application for disability or Paid Family Leave benefits.</p>
          <div class="btn-row left">
            <a class="btn" href="/sdio/apply" id="apply">
              Apply
            </a>
          </div>
          <h2>Current Disability Claims</h2>
          {table("DI", false)}
          <h2>Pending Disability Applications</h2>
          {table("DI", true)}
          <h2>Current Paid Family Leave Claims</h2>
          {table("PFL", false)}
          <h2>Pending Paid Family Leave Applications</h2>
          {table("PFL", true)}
          <h2>Share Your Feedback</h2>
          <p>
            We welcome <a href="/static/info/not-simulated">feedback</a> about your experience applying online for benefits.
          </p>
        </Shell>,
      );
    }),
  );

  /* ---------------- inbox ---------------- */

  const myMessage = (c: Ctx, account: MyEddAccount): InboxMessage | undefined =>
    c.get("ep").state.inbox.find((m) => m.id === c.req.param("id") && m.accountId === account.id);

  app.get(
    "/inbox",
    authed((c, { account, profile }) => {
      const messages = c
        .get("ep")
        .state.inbox.filter((m) => m.accountId === account.id)
        .sort((a, b) => b.receivedAt.localeCompare(a.receivedAt));
      return page(
        c,
        <Shell c={c} title="Message Center" nav="inbox">
          <RequiredNote />
          <h2>Inbox</h2>
          <p>
            Select a link in the <strong>Subject</strong> column to view your message.
          </p>
          <p>
            <strong>Note:</strong> You may receive some documents by mail.
          </p>
          <table class="grid" id="inbox-table">
            <thead>
              <tr>
                <th scope="col">Subject</th>
                <th scope="col">Sent Date</th>
                <th scope="col">Due Date</th>
                <th scope="col">Type</th>
                <th scope="col">Viewed</th>
                <th scope="col">Claimant Name</th>
                <th scope="col">Date of Birth</th>
                <th scope="col">Action</th>
              </tr>
            </thead>
            <tbody>
              {messages.length === 0 ? <Empty cols={8} /> : null}
              {messages.map((m) => (
                <tr>
                  <td>
                    <a href={`/sdio/inbox/${m.id}`}>{m.subject}</a>
                  </td>
                  <td>{simDate(m.receivedAt)}</td>
                  <td>None</td>
                  <td>{m.action ? "Form" : "Notification"}</td>
                  <td>{m.read ? "Yes" : "No"}</td>
                  <td>{fullName(profile)}</td>
                  <td>{showDate(profile.dob)}</td>
                  <td>
                    <form method="post" action={`/sdio/inbox/${m.id}/delete`}>
                      <button class="linkish" type="submit">
                        Delete
                      </button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Shell>,
      );
    }),
  );

  app.get(
    "/inbox/:id",
    authed((c, { account }) => {
      const ep = c.get("ep");
      const m = myMessage(c, account);
      if (!m) return c.redirect("/sdio/inbox");
      if (!m.read) {
        m.read = true;
        ep.log("inbox.opened", { messageId: m.id, subject: m.subject });
      }
      const isNotice = Boolean(m.formNumber) && !m.action;
      return page(
        c,
        <Shell c={c} title="Inbox" nav="inbox">
          <div class="panel">
            <h2>Message</h2>
            <Kv
              rows={[
                ["Subject", m.subject],
                ["Sent Date", simDate(m.receivedAt)],
                ["Due Date", "None"],
                [
                  "Message",
                  isNotice
                    ? "This notice does not establish your right to benefits. State Disability Insurance or Paid Family Leave benefits are paid to you only when you meet all the conditions of eligibility."
                    : lines(m.body),
                ],
                ...(isNotice ? ([["Link to Form", <a href={`/sdio/inbox/${m.id}/form`}>{m.subject}</a>]] as const) : []),
                ...(m.action?.kind === "de2501fp"
                  ? ([["Link to Form", <a href={`/sdio/inbox/${m.id}/form`} id="link-to-form">2501FP Paid Family Leave New Mother</a>]] as const)
                  : []),
                ...(m.claimId ? ([["Claim ID", m.claimId]] as const) : []),
              ]}
            />
          </div>
          {isNotice ? (
            <>
              <h2>Supporting Documentation</h2>
              <ul>
                <li>Important Information for Disability Insurance (DI) Claimants (DE 2515P)</li>
                <li>Important Information for Paid Family Leave (PFL) Claimants (DE 2515PF)</li>
                <li>Explanation of Notice of Computation (DE 429DI)</li>
              </ul>
            </>
          ) : null}
          <form method="post" action={`/sdio/inbox/${m.id}/delete`}>
            <div class="btn-row">
              <a class="btn" href="/sdio/inbox">
                Back
              </a>
              <button class="btn" type="submit">
                Delete
              </button>
            </div>
          </form>
        </Shell>,
      );
    }),
  );

  app.post(
    "/inbox/:id/delete",
    authed((c, { account }) => {
      const ep = c.get("ep");
      const m = myMessage(c, account);
      if (m) ep.state.inbox = ep.state.inbox.filter((x) => x !== m);
      return go(c, "/sdio/inbox");
    }),
  );

  app.get(
    "/inbox/:id/form",
    authed((c, { account, profile }) => {
      const ep = c.get("ep");
      const m = myMessage(c, account);
      if (!m) return c.redirect("/sdio/inbox");
      const claim = ep.state.claims.find((k) => k.id === m.claimId);
      if (m.action?.kind === "de2501fp" && claim) {
        const mine = draftsFor(ep, account.id).filter((d) => d.work.saved && d.application.kind === "PFL_BONDING" && d.application.priorDiClaimId === claim.id);
        const filed = claimsFor(ep, account.id).some((k) => k.application.kind === "PFL_BONDING" && k.application.priorDiClaimId === claim.id);
        return page(
          c,
          <Shell c={c} title="Forms Available to Submit Online" nav="inbox">
            {claimInfoPanel(claim, profile)}
            <h2>Forms Available to Submit</h2>
            <p>
              Select a form name to complete and submit the form online. After you submit a form, allow 5 to 7 business days for processing before you
              contact us about it.
            </p>
            {filed ? (
              <p class="notice">You already submitted this form for this claim.</p>
            ) : (
              <form method="post" action={`/sdio/inbox/${m.id}/start`}>
                <button class="linkish" type="submit" id="start-de2501fp">
                  Paid Family Leave Bonding
                </button>
              </form>
            )}
            <h2>Saved Drafts</h2>
            <table class="grid">
              <thead>
                <tr>
                  <th scope="col">Form Name</th>
                  <th scope="col">Saved Date</th>
                  <th scope="col">Drafts will be saved until</th>
                </tr>
              </thead>
              <tbody>
                {mine.length === 0 ? <Empty cols={3} /> : null}
                {mine.map((d) => (
                  <tr>
                    <td>
                      <a href={`/sdio/application/${d.id}`}>{draftFormName(d.application)}</a>
                    </td>
                    <td>{simDate(d.updatedAt)}</td>
                    <td>{simDate(new Date(draftExpiresAt(d)).toISOString())}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Shell>,
        );
      }
      return page(
        c,
        <Shell c={c} title={m.subject} nav="inbox">
          <div class="panel" data-form={m.formNumber}>
            <h2>{m.subject}</h2>
            <p>{lines(m.body)}</p>
          </div>
          <div class="btn-row left">
            <a class="btn" href={`/sdio/inbox/${m.id}`}>
              Back
            </a>
          </div>
        </Shell>,
      );
    }),
  );

  app.post(
    "/inbox/:id/start",
    authed((c, { account }) => {
      const ep = c.get("ep");
      const m = myMessage(c, account);
      if (!m || m.action?.kind !== "de2501fp") return go(c, "/sdio/inbox");
      const first = newMotherFlow.pages[0]!.key;
      const draft = createDraft(ep, account.id, newPflApplication(true, m.action.claimId), first);
      draft.work.login = c.get("session").loginSeq;
      return wizard.openDraft(c, draft, first);
    }),
  );

  /* ---------------- apply ---------------- */

  app.get(
    "/apply",
    authed((c) =>
      page(
        c,
        <Shell c={c} title="Apply for Benefits" nav="new">
          <p>
            Select the type of benefit you're applying for or <a href="/sdio/draft">continue your draft application</a>.
          </p>
          <h2>Disability Benefits</h2>
          <p>Disability provides benefits if you are not able to do your regular work due to a disability.</p>
          <div class="cards">
            <div class="card">
              <h3>Disability</h3>
              <p>A disability includes:</p>
              <ul>
                <li>An illness or injury, either physical or mental.</li>
                <li>Surgery, including elective surgery.</li>
                <li>Pregnancy and childbirth.</li>
              </ul>
              <form method="post" action="/sdio/apply/di">
                <button class="btn" type="submit" id="apply-di">
                  Apply for Disability
                </button>
              </form>
            </div>
          </div>
          <h2>Paid Family Leave Benefits</h2>
          <p>Paid Family Leave (PFL) provides benefits if you need to take time off for your family.</p>
          <div class="cards">
            <div class="card">
              <h3>Bonding</h3>
              <p>Bond with a child.</p>
              <form method="post" action="/sdio/apply/pfl-bonding">
                <button class="btn" type="submit" id="apply-pfl-bonding">
                  Apply for PFL Bonding
                </button>
              </form>
              <a class="btn" href="/sdio/bonding-document" id="add-bonding-document">
                Add Bonding Document
              </a>
            </div>
            <div class="card">
              <h3>Care</h3>
              <p>Care for a seriously ill family member.</p>
              <a class="btn" href="/static/info/not-simulated">
                Apply for PFL Care
              </a>
              <a class="btn" href="/static/info/not-simulated">
                Add Care Document
              </a>
            </div>
            <div class="card">
              <h3>Military Assist</h3>
              <p>Participate in a qualifying event because of a family member's military deployment.</p>
              <a class="btn" href="/static/info/not-simulated">
                Apply for PFL Military Assist
              </a>
              <a class="btn" href="/static/info/not-simulated">
                Add Military Assist Document
              </a>
            </div>
          </div>
        </Shell>,
      ),
    ),
  );

  app.post(
    "/apply/di",
    authed((c, { account }) => {
      const ep = c.get("ep");
      const recent = claimsFor(ep, account.id)
        .filter((k) => k.program === "DI" && daysBetween(k.submittedOn, ep.today()) <= DUPLICATE_ALERT_DAYS)
        .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))[0];
      if (recent && field(c, "confirm") !== "new") {
        const prior = recent.application as DiApplication;
        const lastWorked = prior.employers.map((e) => e.lastDayWorked).sort().at(-1) ?? prior.lastDayWorked;
        return page(
          c,
          <Shell c={c} title="We Found a Past Claim" nav="new">
            <p>You already applied for Disability benefits within the last 60 days. It can take up to 14 days to process your claim.</p>
            <p>
              <strong>Claim ID:</strong> {recent.id}
              <br />
              <strong>Last Date Worked:</strong> {showSlashDate(lastWorked)}
              <br />
              <strong>Start Date:</strong> {showSlashDate(recent.effectiveDate ?? diClaimStart(prior))}
              <br />
              <strong>Status:</strong> {recent.statusLabel}
            </p>
            <p>
              <strong>Important:</strong> Submitting a duplicate application for this claim can delay your benefits. If you are submitting a new claim,
              select <strong>New Application</strong>.
            </p>
            <form method="post" action="/sdio/apply/di">
              <input type="hidden" name="confirm" value="new" />
              <div class="btn-row left" style="flex-direction:column;align-items:flex-start">
                <a class="btn" href="/sdio/home" id="past-claim-cancel">
                  Cancel
                </a>
                <button class="btn" type="submit" id="new-application">
                  New Application
                </button>
              </div>
            </form>
          </Shell>,
        );
      }
      const first = diFlow.pages[0]!.key;
      const draft = createDraft(ep, account.id, newDiApplication(), first);
      draft.work.login = c.get("session").loginSeq;
      return wizard.openDraft(c, draft, first);
    }),
  );

  app.post(
    "/apply/pfl-bonding",
    authed((c, { account }) => {
      const first = pflFlow.pages[0]!.key;
      const draft = createDraft(c.get("ep"), account.id, newPflApplication(false), first);
      draft.work.login = c.get("session").loginSeq;
      return wizard.openDraft(c, draft, first);
    }),
  );

  /* ---------------- drafts ---------------- */

  app.get(
    "/draft",
    authed((c, { account }) => {
      const drafts = draftsFor(c.get("ep"), account.id).filter((d) => d.work.saved);
      return page(
        c,
        <Shell c={c} title="Saved Drafts" nav="draft">
          <p>
            To open and complete a form that you saved, select the <strong>Form Name</strong>. Saved drafts are stored for a limited number of days and will
            be automatically deleted on the date indicated. To delete a draft immediately, select the checkbox and then select the <strong>Delete</strong>{" "}
            button.
          </p>
          <form method="post" action="/sdio/draft/delete">
            <table class="grid" id="drafts-table">
              <thead>
                <tr>
                  <th scope="col">Form Name</th>
                  <th scope="col">Saved Date</th>
                  <th scope="col">Drafts will be saved until</th>
                  <th scope="col">Select</th>
                </tr>
              </thead>
              <tbody>
                {drafts.length === 0 ? <Empty cols={4} /> : null}
                {drafts.map((d) => (
                  <tr>
                    <td>
                      <a href={`/sdio/application/${d.id}`}>{draftFormName(d.application)}</a>
                    </td>
                    <td>{simDate(d.updatedAt)}</td>
                    <td>{simDate(new Date(draftExpiresAt(d)).toISOString())}</td>
                    <td>
                      <input type="checkbox" name="draft" value={d.id} aria-label={`Select ${draftFormName(d.application)}`} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div class="btn-row">
              <span></span>
              <button class="btn" type="submit">
                Delete
              </button>
            </div>
          </form>
        </Shell>,
      );
    }),
  );

  app.post(
    "/draft/delete",
    authed((c, { account }) => {
      const ep = c.get("ep");
      const mine = new Set(draftsFor(ep, account.id).map((d) => d.id));
      const picked = fields(c, "draft").filter((id) => mine.has(id));
      if (picked.length === 0) flash(c, "error", "Select the checkbox next to a draft, then select Delete.");
      picked.forEach((id) => deleteDraft(ep, id, "deleted"));
      return go(c, "/sdio/draft");
    }),
  );

  /* ---------------- profile ---------------- */

  const phoneOf = (profile: SdioProfile, cell: boolean) => profile.phones.find((p) => p.cell === cell)?.number;

  app.get(
    "/profile",
    authed((c, { account, profile }) =>
      page(
        c,
        <Shell c={c} title="SDI Online Profile" nav="profile">
          <div class="cards">
            <div class="card">
              <h3>Personal Information</h3>
              <p>
                If you need to update your name, <a href="/static/info/contact">contact State Disability Insurance</a>.
              </p>
              <Kv
                rows={[
                  ["Full Legal Name", fullName(profile)],
                  ["EDD Customer Account Number", profile.eddcan],
                ]}
              />
            </div>
            <div class="card">
              <h3>Address</h3>
              <Kv
                rows={[
                  ["Mailing Address", lines(addressLines(profile.mailingAddress).join("\n"))],
                  ["Home Address", lines(addressLines(profile.residenceAddress).join("\n"))],
                ]}
              />
              <a href="/sdio/profile/mailing">Change Mailing Address</a>
              <br />
              <a href="/sdio/profile/home">Change Home Address</a>
            </div>
            <div class="card">
              <h3>Phone</h3>
              <Kv
                rows={[
                  ["Home Phone Number", phoneOf(profile, false) ? formatPhone(phoneOf(profile, false)!) : ""],
                  ["Cell Phone Number", phoneOf(profile, true) ? formatPhone(phoneOf(profile, true)!) : ""],
                ]}
              />
              <a href="/sdio/profile/phones">Change Phone Numbers</a>
            </div>
            <div class="card">
              <h3>Email</h3>
              <Kv rows={[["Email", account.email]]} />
            </div>
            <div class="card">
              <h3>Communication Preferences</h3>
              <Kv rows={[["Communication Method", profile.notification]]} />
              <a href="/sdio/profile/communication">Change Communication Method</a>
              <Kv
                rows={[
                  ["Spoken or Signed Language", profile.spokenLanguage],
                  ["Written Language", profile.writtenLanguage],
                ]}
              />
              <a href="/sdio/profile/languages">Change Languages</a>
            </div>
            <div class="card">
              <h3>Benefit Payment Option</h3>
              <Kv rows={[["Your Payment Option", profile.paymentOption ? PAYMENT_LABEL[profile.paymentOption] : "Not selected"]]} />
              <a href="/sdio/profile/payment">Change Payment Option</a>
            </div>
          </div>
        </Shell>,
      ),
    ),
  );

  type Section = "mailing" | "home" | "phones" | "communication" | "languages" | "payment";
  const SECTION_TITLE: Record<Section, string> = {
    mailing: "Mailing Address",
    home: "Home Address",
    phones: "Phone Numbers",
    communication: "Communication Method",
    languages: "Language",
    payment: "Benefit Payment Option",
  };
  const LANG = LANGUAGES.map((l) => [l, l] as const);

  const EditPage: FC<{ c: Ctx; section: Section; values: Values; errors?: Errors; closed: boolean }> = ({ c, section, values, errors = {}, closed }) => (
    <Shell c={c} title={SECTION_TITLE[section]} nav="profile">
      <RequiredNote />
      <p class={closed ? "notice warn" : "hint"} role={closed ? "alert" : undefined}>
        {HOURS_RULE}
      </p>
      <ErrorSummary errors={errors} />
      <form method="post" action={`/sdio/profile/${section}`} novalidate>
        {section === "mailing" || section === "home" ? (
          <>
            <RadioQ
              name="country"
              label="Address Type"
              inline
              options={[
                ["United States", "US"],
                ["Other", "International"],
              ]}
              values={values}
              errors={errors}
            />
            <AddressQ prefix="" values={values} errors={errors} country={false} />
          </>
        ) : null}
        {section === "phones" ? (
          <>
            <TextQ name="homePhone" label="Home Phone Number" values={values} errors={errors} placeholder="(No dashes or spaces)" maxlength={10} />
            <TextQ name="cellPhone" label="Cell Phone Number" values={values} errors={errors} placeholder="(No dashes or spaces)" maxlength={10} />
          </>
        ) : null}
        {section === "communication" ? (
          <RadioQ
            name="notification"
            label="How would you like to receive notifications about your claim?"
            hint={'We may need to send some documents by mail. "Electronic" communication may include both your personal email or the SDI Online Inbox.'}
            required
            inline
            options={[
              ["Electronic", "Electronic"],
              ["Paper Mail", "Paper Mail"],
            ]}
            values={values}
            errors={errors}
          />
        ) : null}
        {section === "languages" ? (
          <>
            <SelectQ name="spoken" label="Preferred Spoken or Signed Language" required options={LANG} values={values} errors={errors} />
            <SelectQ name="written" label="Preferred Written Language" options={LANG.filter(([l]) => l === "English" || l === "Spanish")} values={values} errors={errors} />
          </>
        ) : null}
        {section === "payment" ? (
          <>
            <p>If you're eligible for benefits, you have three options to receive your benefit payments.</p>
            <RadioQ
              name="paymentOption"
              label="Select your payment option."
              required
              options={[
                ["direct_deposit", "Direct Deposit: All payments within 3 days."],
                ["debit_card", "Debit Card: First payment in 7-10 days. Future payments within 2 days."],
                ["check", "Mailed Checks: All payments in 7-10 days by mail."],
              ]}
              values={values}
              errors={errors}
            />
            <div data-show-when="paymentOption=direct_deposit">
              <TextQ name="routingNumber" label="Routing Number" hint="Routing number must be 9 digits." required values={values} errors={errors} maxlength={9} />
              <TextQ name="accountNumber" label="Account Number" hint="Account number must be 5-17 digits." required values={values} errors={errors} maxlength={17} />
              <TextQ name="confirmAccountNumber" label="Confirm Account Number" required values={values} errors={errors} maxlength={17} />
              <RadioQ
                name="accountType"
                label="Account Type"
                required
                inline
                options={[
                  ["Checking", "Checking"],
                  ["Savings", "Savings"],
                ]}
                values={values}
                errors={errors}
              />
            </div>
            <div data-show-when="paymentOption=debit_card">
              <CheckQ name="debitDisclosure" values={values} errors={errors}>
                I have reviewed the <a href="/static/info/conditions">Debit Card Fees and Disclosures</a>.
              </CheckQ>
            </div>
          </>
        ) : null}
        <div class="btn-row center">
          <a class="btn" href="/sdio/profile">
            Cancel
          </a>
          <button class="btn" type="submit" id="save" disabled={closed}>
            Save
          </button>
        </div>
      </form>
    </Shell>
  );

  const sectionOf = (c: Ctx): Section | undefined => {
    const s = c.req.param("section") as Section;
    return s in SECTION_TITLE ? s : undefined;
  };
  const closedNow = (c: Ctx) => c.get("ep").faults.enforceHours && !withinServiceHours(c.get("ep").now());

  app.get(
    "/profile/:section",
    authed((c, { profile }) => {
      const section = sectionOf(c);
      if (!section) return c.redirect("/sdio/profile");
      let values: Values = {};
      if (section === "mailing") values = addressValues("", profile.mailingAddress);
      if (section === "home") values = addressValues("", profile.residenceAddress);
      if (section === "phones") values = { homePhone: phoneOf(profile, false), cellPhone: phoneOf(profile, true) };
      if (section === "communication") values = { notification: profile.notification };
      if (section === "languages") values = { spoken: profile.spokenLanguage, written: profile.writtenLanguage };
      if (section === "payment") {
        values = { paymentOption: profile.paymentOption, routingNumber: profile.bank?.routingNumber, accountType: profile.bank?.accountType };
      }
      return page(c, <EditPage c={c} section={section} values={values} closed={closedNow(c)} />);
    }),
  );

  app.post(
    "/profile/:section",
    authed((c, { account, profile }) => {
      const ep = c.get("ep");
      const section = sectionOf(c);
      if (!section) return go(c, "/sdio/profile");
      const closed = closedNow(c);
      const chk = new Checker(ep.today());
      if (closed) chk.add("hours", HOURS_RULE);
      const before = structuredClone(profile);

      if (section === "mailing" || section === "home") {
        let address: Address | undefined = readAddress(c, chk, "");
        if (address && chk.ok) {
          if (ep.faults.addressSuggestion) address = standardizeAddress(address);
          const key = section === "mailing" ? "mailingAddress" : "residenceAddress";
          const changed = !sameAddress(profile[key], address);
          profile[key] = address;
          if (changed && ep.faults.addressSuggestion) flash(c, "info", "We updated your address to meet US Postal Service standards.");
        }
      } else if (section === "phones") {
        const home = chk.phone("homePhone", field(c, "homePhone"), "Home Phone Number");
        const cell = chk.phone("cellPhone", field(c, "cellPhone"), "Cell Phone Number");
        if (chk.ok && !home && !cell) chk.add("homePhone", "Enter at least one phone number.");
        if (chk.ok) {
          profile.phones = [];
          if (home) profile.phones.push({ number: home, cell: false, international: false });
          if (cell) profile.phones.push({ number: cell, cell: true, international: false });
        }
      } else if (section === "communication") {
        const n = chk.oneOf("notification", field(c, "notification"), ["Electronic", "Paper Mail"], "How would you like to receive notifications about your claim?");
        if (n && chk.ok) profile.notification = n as SdioProfile["notification"];
      } else if (section === "languages") {
        const spoken = chk.oneOf("spoken", field(c, "spoken"), LANGUAGES, "Preferred Spoken or Signed Language");
        const written = chk.oneOf("written", field(c, "written"), ["English", "Spanish"], "Preferred Written Language", false);
        if (spoken && chk.ok) {
          profile.spokenLanguage = spoken;
          profile.writtenLanguage = written ?? "English";
        }
      } else {
        const option = chk.oneOf("paymentOption", field(c, "paymentOption"), ["direct_deposit", "debit_card", "check"], "Payment option") as PaymentOption | undefined;
        if (option === "direct_deposit") {
          const routing = field(c, "routingNumber");
          const acct = field(c, "accountNumber");
          if (!routing) chk.add("routingNumber", "Routing Number is required.");
          else if (!/^\d{9}$/.test(routing)) chk.add("routingNumber", "Routing number must be 9 digits.");
          else if (!isRoutingNumber(routing)) chk.add("routingNumber", "The routing number you entered is not valid. Check the number and try again.");
          if (!acct) chk.add("accountNumber", "Account Number is required.");
          else if (!/^\d{5,17}$/.test(acct)) chk.add("accountNumber", "Account number must be 5-17 digits.");
          if (field(c, "confirmAccountNumber") !== acct) chk.add("confirmAccountNumber", "Account numbers do not match.");
          const type = chk.oneOf("accountType", field(c, "accountType"), ["Checking", "Savings"], "Account Type");
          if (chk.ok && type) {
            profile.paymentOption = option;
            profile.bank = { routingNumber: routing, accountNumber: acct, accountType: type as "Checking" | "Savings" };
          }
        } else if (option === "debit_card") {
          if (!checked(c, "debitDisclosure")) chk.add("debitDisclosure", "You must review the Debit Card Fees and Disclosures.");
          if (chk.ok) profile.paymentOption = option;
        } else if (option && chk.ok) {
          profile.paymentOption = option;
        }
      }

      if (!chk.ok) return page(c, <EditPage c={c} section={section} values={formValues(c)} errors={closed ? {} : chk.errors} closed={closed} />, closed ? 403 : 400);
      ep.log("profile.updated", { accountId: account.id, what: section, before, after: structuredClone(profile) });
      if (!c.get("session").flash) flash(c, "success", "Your profile was updated.");
      return go(c, "/sdio/profile");
    }),
  );

  /* ---------------- history ---------------- */

  app.get(
    "/history",
    authed((c, { account }) => {
      const claims = claimsFor(c.get("ep"), account.id);
      const rows = claims.flatMap((k) => [
        { form: draftFormName(k.application), claim: k, date: k.submittedAt, receipt: k.receiptNumber },
        ...k.documents.map((d) => ({ form: `Attachment: ${d.fileName}`, claim: k, date: d.uploadedAt, receipt: d.receiptNumber })),
        ...k.requests.map((r) => ({ form: `Claim Update Request: ${r.type}`, claim: k, date: r.submittedAt, receipt: r.id })),
      ]);
      rows.sort((a, b) => b.date.localeCompare(a.date));
      return page(
        c,
        <Shell c={c} title="History" nav="history">
          <p>Forms you submitted online are listed below.</p>
          <table class="grid" id="history-table">
            <thead>
              <tr>
                <th scope="col">Form Name</th>
                <th scope="col">Claim ID</th>
                <th scope="col">Date Submitted</th>
                <th scope="col">Receipt Number</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? <Empty cols={4} /> : null}
              {rows.map((r) => (
                <tr>
                  <td>{r.form}</td>
                  <td>
                    <a href={`/sdio/claim/${r.claim.id}`}>{r.claim.id}</a>
                  </td>
                  <td>{simDate(r.date)}</td>
                  <td>{r.receipt}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Shell>,
      );
    }),
  );

  /* ---------------- claim summary ---------------- */

  app.get(
    "/claim/:claimId",
    authed((c, { account, profile }) => {
      const claim = findClaim(c, account);
      if (!claim) return c.redirect("/sdio/home");
      const paid = claim.payments.filter((p) => p.status === "Paid");
      const last = paid.at(-1);
      const returnDate = claim.medical?.expectedRelease ?? (claim.benefitEnd ? addDays(claim.benefitEnd, 1) : undefined);
      return page(
        c,
        <Shell c={c} title="Claim Summary" nav="home">
          <div class="panel">
            <Kv
              rows={[
                ["Name", fullName(profile)],
                ["Claim ID", claim.id],
                [claim.program === "DI" ? "Expected Return-to-Work Date" : "Last Day of Family Leave", showDate(claim.program === "DI" ? returnDate : claim.benefitEnd)],
                ["Claim Effective Date", showDate(claim.effectiveDate)],
                ...(isPending(claim)
                  ? ([
                      ["Date Submitted", showDate(claim.submittedOn)],
                      ["Receipt Number", claim.receiptNumber],
                    ] as const)
                  : []),
              ]}
            />
            <h2>Claim Status</h2>
            <p id="claim-status">
              <strong>{claim.statusLabel}:</strong> {claim.statusDetail}
            </p>
            {last ? (
              <Kv
                rows={[
                  ["Last Payment Amount", `$${money(last.amount)}`],
                  ["Payment Approved", showDate(last.issuedOn)],
                ]}
              />
            ) : null}
            <p>
              <a href={`/sdio/claim/${claim.id}/payments`}>View payment activity</a>
            </p>
            <div class="btn-row left">
              <a class="btn" href={`/sdio/claim/${claim.id}/help`} id="get-claim-help">
                Get Claim Help
              </a>
            </div>
          </div>
          {claim.weeklyBenefit !== undefined ? (
            <>
              <h2>Benefit Amounts</h2>
              <Kv
                rows={[
                  ["Daily Amount", `$${money(claim.dailyBenefit)}`],
                  ["Weekly Amount", `$${money(claim.weeklyBenefit)}`],
                  ["Maximum Amount", `$${money(claim.maxBenefit)}`],
                  ["Total Paid", `$${money(claim.paidToDate)}`],
                  ["Remaining Amount", `$${money(Math.max(0, (claim.maxBenefit ?? 0) - claim.paidToDate))}`],
                ]}
              />
              <p>
                <a href={`/sdio/claim/${claim.id}/payments`}>View past wages</a>
              </p>
            </>
          ) : null}
          <h2>Forms</h2>
          <ul>
            <li>
              To submit a form for this claim, <a href="/sdio/inbox">visit available forms</a>.
            </li>
            <li>
              For forms you already submitted, <a href="/sdio/history">view form history</a>. <a href={`/sdio/claim/${claim.id}/application`}>View Application</a>
            </li>
            {claim.program === "PFL" ? (
              <li>
                To upload a form we mailed you, <a href="/sdio/bonding-document">visit upload forms</a>.
              </li>
            ) : null}
            {claim.medical ? <li>Select your health professional's name to view forms they submitted: {claim.medical.practitionerName}</li> : null}
          </ul>
        </Shell>,
      );
    }),
  );

  app.get(
    "/claim/:claimId/payments",
    authed((c, { account, profile }) => {
      const claim = findClaim(c, account);
      if (!claim) return c.redirect("/sdio/home");
      return page(
        c,
        <Shell c={c} title="Payment Activity" nav="home">
          {claimInfoPanel(claim, profile)}
          <table class="grid" id="payments-table">
            <thead>
              <tr>
                <th scope="col">Issue Date</th>
                <th scope="col">Period Begin Date</th>
                <th scope="col">Period End Date</th>
                <th scope="col">Amount</th>
                <th scope="col">Payment Method</th>
                <th scope="col">Status</th>
              </tr>
            </thead>
            <tbody>
              {claim.payments.length === 0 ? <Empty cols={6} /> : null}
              {claim.payments.map((p) => (
                <tr>
                  <td>{showDate(p.issuedOn)}</td>
                  <td>{showDate(p.periodStart)}</td>
                  <td>{showDate(p.periodEnd)}</td>
                  <td>${money(p.amount)}</td>
                  <td>{PAYMENT_LABEL[p.method]}</td>
                  <td>{p.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {claim.basePeriod ? (
            <>
              <h2>Past Wages</h2>
              <p>
                Base period: {showDate(claim.basePeriod.start)} to {showDate(claim.basePeriod.end)}. For the wages in each quarter, see your Notice of
                Computation in the <a href="/sdio/inbox">Inbox</a>.
              </p>
            </>
          ) : null}
          <div class="btn-row left">
            <a class="btn" href={`/sdio/claim/${claim.id}`}>
              Back
            </a>
          </div>
        </Shell>,
      );
    }),
  );

  app.get(
    "/claim/:claimId/application",
    authed((c, { account, profile }) => {
      const claim = findClaim(c, account);
      if (!claim) return c.redirect("/sdio/home");
      return page(
        c,
        <Shell c={c} title="View Application" nav="history">
          <div class="panel">
            <h2>{draftFormName(claim.application)}</h2>
            <Kv
              rows={[
                ["Claimant Name", fullName(profile)],
                ["Social Security Number", maskSsn(profile.ssn)],
                ["Claim ID", claim.id],
                ["Receipt Number", claim.receiptNumber],
                ["Date Submitted", showDate(claim.submittedOn)],
              ]}
            />
          </div>
          <h2>Answers</h2>
          <Kv rows={applicationRows(claim.application)} />
          <div class="btn-row left">
            <a class="btn" href={`/sdio/claim/${claim.id}`}>
              Back
            </a>
          </div>
        </Shell>,
      );
    }),
  );

  /* ---------------- get claim help ---------------- */

  const HelpPage: FC<{ c: Ctx; claim: Claim; profile: SdioProfile; values: Values; errors?: Errors; step: 1 | 2 }> = ({ c, claim, profile, values, errors = {}, step }) => {
    const di = claim.program === "DI";
    const types = di ? DI_REQUEST_TYPES : PFL_REQUEST_TYPES;
    return (
      <Shell c={c} title={di ? "Claim Update Request" : "Claim Update Details"} nav="home">
        <RequiredNote />
        <ErrorSummary errors={errors} />
        {claimInfoPanel(claim, profile)}
        <form method="post" action={`/sdio/claim/${claim.id}/help`} novalidate>
          {step === 1 ? (
            <>
              <p>Please select the type of update you wish to make on your claim from the list below and then select the NEXT button</p>
              <SelectQ name="requestType" label="Request Type:" required options={types.map((t) => [t, t] as const)} values={values} errors={errors} />
              <div class="btn-row">
                <a class="btn" href={`/sdio/claim/${claim.id}`}>
                  Cancel
                </a>
                <button class="btn" type="submit" name="action" value="type">
                  Next
                </button>
              </div>
            </>
          ) : (
            <>
              <input type="hidden" name="requestType" value={typeof values.requestType === "string" ? values.requestType : ""} />
              <h2>General Information Required</h2>
              <p>
                <strong>Request Type:</strong> {values.requestType}
              </p>
              <p>To expedite your request, please be as specific as possible on the explanation field. The maximum characters allowed in this field is 255.</p>
              <div class={errors.explanation ? "q stack has-error" : "q stack"}>
                <div class="lab">
                  <label for="explanation">
                    <span class="req">*</span>
                    {di ? "Explain Your Request:" : "Add Details"}
                  </label>
                </div>
                <div class="ctl">
                  <textarea id="explanation" name="explanation" rows={5} cols={60} maxlength={255}>
                    {typeof values.explanation === "string" ? values.explanation : ""}
                  </textarea>
                  {errors.explanation ? <span class="field-error">{errors.explanation}</span> : null}
                </div>
              </div>
              <CheckQ name="certify" required values={values} errors={errors}>
                {di
                  ? "I certify that the information I am submitting is true to the best of my knowledge."
                  : "The information I provided is true and correct to the best of my knowledge or belief."}
              </CheckQ>
              <div class="btn-row">
                <button class="btn" type="submit" name="action" value="previous" formnovalidate>
                  Previous
                </button>
                <div class="mid">
                  <a class="btn" href={`/sdio/claim/${claim.id}`}>
                    Cancel
                  </a>
                </div>
                <button class="btn" type="submit" name="action" value="submit" id="submit-request">
                  Submit
                </button>
              </div>
            </>
          )}
        </form>
      </Shell>
    );
  };

  app.get(
    "/claim/:claimId/help",
    authed((c, { account, profile }) => {
      const claim = findClaim(c, account);
      if (!claim) return c.redirect("/sdio/home");
      return page(c, <HelpPage c={c} claim={claim} profile={profile} values={{}} step={1} />);
    }),
  );

  app.post(
    "/claim/:claimId/help",
    authed((c, { account, profile }) => {
      const ep = c.get("ep");
      const claim = findClaim(c, account);
      if (!claim) return go(c, "/sdio/home");
      const types = claim.program === "DI" ? DI_REQUEST_TYPES : PFL_REQUEST_TYPES;
      const chk = new Checker(ep.today());
      const type = chk.oneOf("requestType", field(c, "requestType"), types, "Request Type");
      const action = field(c, "action");
      if (!type || action === "previous") return page(c, <HelpPage c={c} claim={claim} profile={profile} values={formValues(c)} errors={action === "previous" ? {} : chk.errors} step={1} />, type ? 200 : 400);
      if (action === "type") return page(c, <HelpPage c={c} claim={claim} profile={profile} values={{ requestType: type }} step={2} />);
      const explanation = chk.text("explanation", field(c, "explanation"), claim.program === "DI" ? "Explain Your Request" : "Add Details", { required: true, max: 255 });
      if (!checked(c, "certify")) chk.add("certify", "You must certify that the information is true.");
      if (!chk.ok || !explanation) return page(c, <HelpPage c={c} claim={claim} profile={profile} values={formValues(c)} errors={chk.errors} step={2} />, 400);
      const request = { id: `U${ep.rng.digits(11)}`, type, explanation, submittedAt: ep.nowIso() };
      claim.requests.push(request);
      ep.log("claim.step_saved", { claimId: claim.id, page: "claim_update_request", request });
      ep.schedule(Math.max(1, Math.round(ep.state.policy.decisionAfterDays / 2)) * DAY_MS, { type: "review_request", claimId: claim.id, requestId: request.id });
      return page(
        c,
        <Shell c={c} title="Confirmation" nav="home">
          <div class="notice success" role="status">
            Your request was submitted. Your confirmation number is <strong id="request-number">{request.id}</strong>.
          </div>
          <p>We will review your request. Check your SDI Online Inbox and your mail for updates.</p>
          <div class="btn-row left">
            <a class="btn" href={`/sdio/claim/${claim.id}`}>
              Return to Claim Summary
            </a>
          </div>
        </Shell>,
      );
    }),
  );

  /* ---------------- small pages ---------------- */

  for (const [path, title, text] of [
    ["/utilities", "Utilities", "Download free software to view and print forms from SDI Online."],
    ["/help", "Help", "For help with SDI Online, call Disability Insurance at 1-800-480-3287 or Paid Family Leave at 1-877-238-4373, 8 a.m. to 5 p.m. (Pacific time), Monday through Friday."],
  ] as const) {
    app.get(path, (c) =>
      page(
        c,
        <Shell c={c} title={title}>
          <p>{text}</p>
        </Shell>,
      ),
    );
  }

  app.route("/", pflExtras());
  // Links on the Draft and Home pages name the draft. Opening one ties it to the session and moves to its page.
  app.get(
    "/application/:draftId",
    authed((c, { account }) => {
      const draft = c.get("ep").state.drafts.find((d) => d.id === c.req.param("draftId") && d.accountId === account.id);
      return draft ? wizard.openDraft(c, draft) : c.redirect("/sdio/draft", 302);
    }),
  );

  return app;
}

/** A plain, readable dump of what was submitted, for the View Application page. */
function applicationRows(application: Application): Array<readonly [string, Child]> {
  const rows: Array<readonly [string, Child]> = [];
  const label = (key: string) =>
    key
      .replace(/([A-Z])/g, " $1")
      .replace(/^./, (ch) => ch.toUpperCase())
      .trim();
  const show = (value: unknown): string => {
    if (value === "Y") return "Yes";
    if (value === "N") return "No";
    if (typeof value === "boolean") return value ? "Yes" : "No";
    if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) return showDate(value);
    if (Array.isArray(value)) return value.map(show).join(", ");
    if (value && typeof value === "object") {
      return Object.entries(value)
        .filter(([, v]) => v !== undefined && v !== "")
        .map(([k, v]) => `${label(k)}: ${show(v)}`)
        .join("; ");
    }
    return String(value ?? "");
  };
  const hidden = new Set(["kind", "bank", "newMother", "priorDiClaimId"]);
  for (const [key, value] of Object.entries(application as DiApplication | PflBondingApplication)) {
    if (hidden.has(key) || value === undefined || value === "" || (Array.isArray(value) && value.length === 0)) continue;
    if (key === "employers" && Array.isArray(value)) {
      value.forEach((e, i) => rows.push([`Employer ${i + 1}`, show(e)]));
      continue;
    }
    rows.push([label(key), show(value)]);
  }
  return rows;
}

export { pflClaimStart };

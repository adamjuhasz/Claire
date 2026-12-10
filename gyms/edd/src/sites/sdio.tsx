/** SDI Online after login: home, inbox, apply, drafts, profile, history, claims. */
import { formatPhone, isRoutingNumber, maskSsn, pacificDate } from "@claire/edd-rules";
import { Hono } from "hono";
import type { Child, FC } from "hono/jsx";
import { LANGUAGES } from "../domain/catalog.ts";
import {
  addressLines,
  claimsFor,
  draftFormName,
  fullName,
  pflClaimStart,
  sameAddress,
  standardizeAddress,
} from "../domain/claims.ts";
import { withinServiceHours } from "../domain/hours.ts";
import type { Address, Application, Claim, DiApplication, InboxMessage, MyEddAccount, PaymentOption, PflBondingApplication, SdioProfile } from "../domain/types.ts";
import { Checker, showDate } from "../domain/validate.ts";
import { checked, field, flash, formValues, go, page, type Ctx, type SiteEnv } from "../http/context.ts";
import { CheckQ, ErrorSummary, Kv, RadioQ, RequiredNote, SdioPage, SelectQ, TextQ, lines, type Errors, type SdioNav, type Values } from "../views/layout.tsx";
import { CLAIMANT, S_CLAIM, S_MESSAGE, claimantSite } from "./claimant.tsx";
import { diFlow } from "./di.tsx";
import { newMotherFlow, pflExtras, pflFlow } from "./pfl.tsx";
import { AddressQ, addressValues, readAddress, requireProfile, timeoutFor } from "./shared.tsx";
import { userName, wizardSite } from "./wizard.tsx";

/** The DI and PFL application pages. They live at the live site's addresses, outside `/sdio`. */
const wizard = wizardSite([diFlow, pflFlow, newMotherFlow]);
export const claimFormSite = wizard.site;
export const hostedPaymentSite = wizard.hosted;
/** Home, Apply for Benefits, We Found a Past Claim and Saved Drafts, at the live site's addresses. */
export const claimantPages = claimantSite(wizard.openDraft);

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

  // The Inbox and its message page live at the live site's addresses (see claimant.tsx). The old gym addresses pass through.
  app.get("/inbox", (c) => c.redirect(`${CLAIMANT.inbox}?__NodeID=663`, 302));
  app.get(
    "/inbox/:id",
    authed((c, { account }) => {
      const m = myMessage(c, account);
      if (!m) return c.redirect(`${CLAIMANT.inbox}?__NodeID=663`, 302);
      c.get("session").data[S_MESSAGE] = m.id;
      return c.redirect(CLAIMANT.message, 302);
    }),
  );

  // The text of a notice. On the live site "Link to Form" opens the notice itself; this page stands in for it.
  app.get(
    "/inbox/:id/form",
    authed((c, { account }) => {
      const m = myMessage(c, account);
      if (!m) return c.redirect(`${CLAIMANT.inbox}?__NodeID=663`, 302);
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

  // Claim Summary, Payment Activity and Get Claim Help live at the live site's addresses (see claimant.tsx).
  // The old gym addresses open the claim and pass through.
  const openClaim = (to: (claim: Claim) => string) =>
    authed((c, { account }) => {
      const claim = findClaim(c, account);
      if (!claim) return c.redirect("/sdio/home");
      c.get("session").data[S_CLAIM] = claim.id;
      return c.redirect(to(claim), 302);
    });
  app.get("/claim/:claimId", openClaim(() => CLAIMANT.summary));
  app.get("/claim/:claimId/payments", openClaim(() => CLAIMANT.payments));
  app.get("/claim/:claimId/help", openClaim((claim) => (claim.program === "DI" ? CLAIMANT.diUpdate : CLAIMANT.pflUpdate)));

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
      return draft ? wizard.openDraft(c, draft) : c.redirect(`${CLAIMANT.draft}?__NodeID=667`, 302);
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

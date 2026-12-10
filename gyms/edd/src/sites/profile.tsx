/**
 * SDI Online pages beside the claim pages: SDI Online Profile and its edit
 * pages, History, Form History, View Application, the text of a notice,
 * Utilities and Help.
 *
 * They are WebForms pages in the SDI Online master page, served under
 * `/DIAE/Pages/ExternalUser/`. The Profile page and its edit pages follow the
 * 2026 pictures in EDD's "manage your online profiles" tutorial (pages 41 to
 * 52). No picture exists of History, Form History, View Application, the
 * notice text, Utilities or Help: their layout is the gym's own.
 *
 * Real addresses: `UpdateClaimantPersonalProfileInformation.aspx`,
 * `UpdateClaimantPhoneNumber.aspx`, `ClaimantClaimHistory.aspx` and
 * `ClaimantFormHistory.aspx`. Every other address here is made up in the same
 * style. Control ids and field names inside the pages are the gym's own.
 */
import { US_STATES, formatPhone, isRoutingNumber, maskSsn, pacificDate } from "@claire/edd-rules";
import { Hono } from "hono";
import type { Child, FC } from "hono/jsx";
import { COUNTRY_NAMES, LANGUAGES } from "../domain/catalog.ts";
import { claimsFor, draftFormName, fullName, sameAddress, standardizeAddress } from "../domain/claims.ts";
import { withinServiceHours } from "../domain/hours.ts";
import type { Address, Application, Claim, DiApplication, InboxMessage, MyEddAccount, PaymentOption, PflBondingApplication, PhoneEntry, SdioProfile } from "../domain/types.ts";
import { Checker, showDate } from "../domain/validate.ts";
import { flash, page, type Ctx, type SiteEnv } from "../http/context.ts";
import {
  Button,
  CheckQ,
  DIAE,
  DescribedRadioQ,
  ExternalLink,
  FormScope,
  Grid,
  GridCommand,
  Kv,
  MasterPage,
  Panel,
  Question,
  RadioQ,
  ReadOnlyQ,
  RequiredNote,
  SelectQ,
  TextQ,
  ZipQ,
  clientId,
  controlName,
  lines,
  readPostback,
  type Errors,
  type MainMenu,
  type Option,
  type Postback,
  type Values,
} from "../views/webforms.tsx";
import { CLAIMANT, S_CLAIM, S_MESSAGE } from "./claimant.tsx";
import { requireProfile } from "./shared.tsx";
import { Screen, idleLimits, masterCommand, viewState } from "./wizard.tsx";

const FOLDER = "Pages/ExternalUser";
const at = (file: string) => `${DIAE}/${FOLDER}/${file}`;

/** Files of the pages here. Only the first two profile files and the two history files are known from the live site. */
const FILE = {
  profile: "UpdateClaimantPersonalProfileInformation.aspx",
  phone: "UpdateClaimantPhoneNumber.aspx",
  mailing: "UpdateClaimantMailingAddress.aspx",
  home: "UpdateClaimantHomeAddress.aspx",
  communication: "UpdateClaimantCommunicationMethod.aspx",
  language: "UpdateClaimantLanguage.aspx",
  payment: "UpdateClaimantPaymentOption.aspx",
  history: "ClaimantClaimHistory.aspx",
  formHistory: "ClaimantFormHistory.aspx",
  viewApplication: "ClaimantViewApplication.aspx",
  notice: "ExternalUserActionRequiredForm.aspx",
  utilities: "Utilities.aspx",
  help: "Help.aspx",
} as const;

/** Addresses of the pages here. */
export const PROFILE = Object.fromEntries(Object.entries(FILE).map(([key, file]) => [key, at(file)])) as { readonly [K in keyof typeof FILE]: string };

/** The node ids the main menu carries for Profile and History. */
export const PROFILE_HOME = `${PROFILE.profile}?__NodeID=219`;
export const HISTORY_HOME = `${PROFILE.history}?__NodeID=209`;

/** Session keys: the claim whose application is open, and the page "Back" returns to. */
export const S_VIEW = "viewApplicationClaim";
export const S_VIEW_FROM = "viewApplicationFrom";
export type ViewFrom = "history" | "formHistory" | "summary";

/** The tutorial's own words (page 41). The page pictures do not show them. */
export const HOURS_RULE = "You can only make changes Monday-Saturday, 6 a.m. to 6 p.m. and Sunday, 6 a.m. to 5:30 p.m.";

const PAYMENT_LABEL: Record<PaymentOption, string> = {
  direct_deposit: "Direct Deposit",
  debit_card: "Debit Card",
  check: "Mailed Checks",
};

/** Titles and lines as on the Benefit Payment Option picture (page 52). */
const PAYMENT_OPTIONS: ReadonlyArray<readonly [PaymentOption, string, string]> = [
  ["direct_deposit", "Direct Deposit", "Payments within 3 days"],
  ["debit_card", "Debit Card", "First payment within 7-10 days, future payments within 2 days"],
  ["check", "Mailed Checks", "Payments within 7-10 days"],
];

const ADDRESS_TYPES: readonly Option[] = [
  ["US", "US"],
  ["International", "International"],
];
const STATE_CODES: readonly Option[] = US_STATES.map(([code]) => [code, code] as const);
const COUNTRY_OPTIONS: readonly Option[] = COUNTRY_NAMES.map((name) => [name, name] as const);
const LANGUAGE_OPTIONS: readonly Option[] = LANGUAGES.map((l) => [l, l] as const);
const PRIMARY_PHONES: readonly Option[] = [
  ["Home", "Home Phone Number"],
  ["Cell", "Cell Phone Number"],
];
const NOTIFICATIONS: readonly Option[] = [
  ["Electronic", "Electronic"],
  ["Paper Mail", "Paper Mail"],
];
const ACCOUNT_TYPES: readonly Option[] = [
  ["Checking", "Checking"],
  ["Savings", "Savings"],
];

type Who = { account: MyEddAccount; profile: SdioProfile };
type Section = "mailing" | "home" | "phones" | "communication" | "languages" | "payment";

const simDate = (iso: string) => showDate(pacificDate(new Date(iso)));
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? (v[v.length - 1] ?? "") : (v ?? "")).trim();
const ticked = (v: string | string[] | undefined) => ["on", "true"].includes(one(v));

/** An address as the Profile page prints it: street lines, the city line, the country. An international city line has no comma. */
function profileAddressLines(a: Address): string[] {
  const us = a.country === "United States";
  const city = us ? `${a.city}, ${a.state} ${a.zip}` : [a.city, a.state, a.zip].filter(Boolean).join(" ");
  return [a.line1, a.line2 ?? "", city, a.country].filter(Boolean);
}

/** One of the six outlined boxes of the Profile page. */
const Card: FC<{ id: string; heading: string; children?: Child }> = ({ id, heading, children }) => (
  <div class="col-xxs-12 col-xs-12 col-sm-12 col-md-4 col-lg-4">
    <div id={`main_${id}`} class="panel panel-default profile-card">
      <div class="panel-body">
        <h2>{heading}</h2>
        {children}
      </div>
    </div>
  </div>
);

/** A bold name with its value on the line under it. */
const Item: FC<{ id: string; label: string; children?: Child }> = ({ id, label, children }) => (
  <div class="profile-field">
    <span title="" id={`main_lbl${id}`} class="label-text">
      {label}
    </span>
    <span title="" id={`main_lbl${id}Value`} class="profile-value">
      {children}
    </span>
  </div>
);

/** A phone number box with the "international" tick box under it, as on the Phone picture (page 46). */
const PhoneQ: FC<{ form: string; name: string; label: string; values: Values; errors: Errors }> = ({ form, name, label, values, errors }) => {
  const phone = controlName(form, name, "txt");
  const intl = controlName(form, `${name}International`, "chk");
  const part = `${name.charAt(0).toUpperCase()}${name.slice(1)}International`;
  return (
    <Question name={name} label={label} errors={errors} for={clientId(phone)}>
      {/* The picture shows the boxes filled in. The grey hint is the one SDI Online prints in its other phone boxes. */}
      <input name={phone} type="text" value={one(values[name])} maxlength={15} id={clientId(phone)} class="form-control" placeholder="(No dashes or spaces)" aria-invalid={errors[name] ? "true" : undefined} />
      <div class="checkbox-row">
        <span id={`main_${form}_prt${part}`} showerrorindicator="true">
          <input id={clientId(intl)} type="checkbox" name={intl} checked={ticked(values[`${name}International`])} />
          <label for={clientId(intl)}>Check here if the phone number is international</label>
        </span>
      </div>
    </Question>
  );
};

/** Cancel and Save, side by side in the middle, under every edit page. */
const SaveButtons: FC = () => (
  <div class="btn-group-center profile-buttons">
    <Button id="cmdCancel" text="Cancel" />
    <Button id="cmdSave" text="Save" />
  </div>
);

export function profileSite(): Hono<SiteEnv> {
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

  /* ---------------- SDI Online Profile ---------------- */

  const phoneOf = (profile: SdioProfile, cell: boolean): PhoneEntry | undefined => profile.phones.find((p) => p.cell === cell);
  const showPhone = (p: PhoneEntry | undefined) => (p ? (p.international ? p.number : formatPhone(p.number)) : "");

  /** The buttons of the Profile page and the page each one opens. */
  const CHANGE: ReadonlyArray<readonly [id: string, to: string]> = [
    ["cmdChangeMailingAddress", PROFILE.mailing],
    ["cmdChangeHomeAddress", PROFILE.home],
    ["cmdChangePhoneNumbers", PROFILE.phone],
    ["cmdChangeCommunicationMethod", PROFILE.communication],
    ["cmdChangeLanguages", PROFILE.language],
    ["cmdChangePaymentOption", PROFILE.payment],
  ];

  screen(
    FILE.profile,
    (c, { account, profile }) =>
      draw(c, {
        title: "SDI Online Profile",
        file: FILE.profile,
        menu: "profile",
        children: (
          <div id="main_pnlProfile" class="sdi-profile">
            <div class="row profile-row">
              <Card id="pnlPersonalInformation" heading="Personal Information">
                <p>
                  If you need to update your name,{" "}
                  {/* The live link's address is not known. This one is a stand-in. */}
                  <ExternalLink url="https://edd.ca.gov/en/disability/contact_sdi/" underlined>
                    contact State Disability Insurance
                  </ExternalLink>
                  .
                </p>
                <Item id="FullLegalName" label="Full Legal Name">
                  {fullName(profile)}
                </Item>
                <Item id="CustomerAccountNumber" label="EDD Customer Account Number">
                  {profile.eddcan}
                </Item>
              </Card>
              <Card id="pnlAddress" heading="Address">
                <Item id="MailingAddress" label="Mailing Address">
                  {lines(profileAddressLines(profile.mailingAddress).join("\n"))}
                </Item>
                <Button id="cmdChangeMailingAddress" text="Change Mailing Address" auto />
                <Item id="HomeAddress" label="Home Address">
                  {lines(profileAddressLines(profile.residenceAddress).join("\n"))}
                </Item>
                <Button id="cmdChangeHomeAddress" text="Change Home Address" auto />
              </Card>
              <Card id="pnlPhone" heading="Phone">
                <Item id="HomePhoneNumber" label="Home Phone Number">
                  {showPhone(phoneOf(profile, false))}
                </Item>
                <Item id="CellPhoneNumber" label="Cell Phone Number">
                  {showPhone(phoneOf(profile, true))}
                </Item>
                <Button id="cmdChangePhoneNumbers" text="Change Phone Numbers" auto />
              </Card>
            </div>
            <div class="row profile-row">
              <Card id="pnlEmail" heading="Email">
                <Item id="Email" label="Email">
                  {account.email}
                </Item>
              </Card>
              <Card id="pnlCommunicationPreferences" heading="Communication Preferences">
                <Item id="CommunicationMethod" label="Communication Method">
                  {profile.notification}
                </Item>
                <Button id="cmdChangeCommunicationMethod" text="Change Communication Method" auto />
                <Item id="SpokenLanguage" label="Spoken or Signed Language">
                  {profile.spokenLanguage}
                </Item>
                <Item id="WrittenLanguage" label="Written Language">
                  {profile.writtenLanguage}
                </Item>
                <Button id="cmdChangeLanguages" text="Change Languages" />
              </Card>
              <Card id="pnlBenefitPaymentOption" heading="Benefit Payment Option">
                <Item id="PaymentOption" label="Your Payment Option">
                  {/* What the live page prints before an option is chosen is not shown. */}
                  {profile.paymentOption ? PAYMENT_LABEL[profile.paymentOption] : "Not selected"}
                </Item>
                <Button id="cmdChangePaymentOption" text="Change Payment Option" auto />
              </Card>
            </div>
          </div>
        ),
      }),
    (c, _who, post) => {
      const to = CHANGE.find(([id]) => id === post.target)?.[1];
      return to ? c.redirect(to, 302) : undefined;
    },
  );

  /* ---------------- the edit pages ---------------- */

  const closedNow = (c: Ctx) => c.get("ep").faults.enforceHours && !withinServiceHours(c.get("ep").now());

  /**
   * An edit page of the profile. Cancel returns to the Profile page. Save
   * checks the answers, makes the change and returns there too. An answer
   * that brings up other fields posts the page back, and the page is drawn
   * again with what was typed.
   *
   * Outside the hours EDD gives for profile changes nothing is saved. What the
   * live site shows then is not known: the gym prints the tutorial's sentence
   * in a notice when the page opens and in the error panel on Save.
   */
  function editScreen(p: {
    file: string;
    title: string;
    section: Section;
    load: (who: Who) => Values;
    view: (values: Values, errors: Errors) => Child;
    save: (c: Ctx, who: Who, values: Postback["values"], chk: Checker) => (() => void) | undefined;
  }) {
    const show = (c: Ctx, values: Values, errors: Errors = {}) => draw(c, { title: p.title, file: p.file, menu: "profile", errors, children: p.view(values, errors) });
    screen(
      p.file,
      (c, who) => {
        if (closedNow(c) && !c.get("session").flash) flash(c, "info", HOURS_RULE);
        return show(c, p.load(who));
      },
      (c, who, post) => {
        if (post.target === "cmdCancel") return c.redirect(PROFILE_HOME, 302);
        if (post.fieldChange) return show(c, post.values);
        if (post.target !== "cmdSave") return undefined;
        if (closedNow(c)) {
          c.get("ep").log("site.closed", { what: "profile changes", path: new URL(c.req.url).pathname });
          return show(c, post.values, { hours: HOURS_RULE });
        }
        const ep = c.get("ep");
        const chk = new Checker(ep.today());
        const apply = p.save(c, who, post.values, chk);
        if (!chk.ok || !apply) return show(c, post.values, chk.errors);
        const before = structuredClone(who.profile);
        apply();
        ep.log("profile.updated", { accountId: who.account.id, what: p.section, before, after: structuredClone(who.profile) });
        // What the live site shows after Save is not known. The gym returns to the Profile page with a notice.
        if (!c.get("session").flash) flash(c, "success", "Your profile was updated.");
        return c.redirect(PROFILE_HOME, 302);
      },
    );
  }

  /* Mailing Address and Home Address (pictures: pages 43 and 44, US and International). */

  const addressValues = (a: Address): Values => {
    const international = a.country !== "United States";
    const [zip5 = "", zip4 = ""] = a.zip.split("-");
    return {
      addressType: international ? "International" : "US",
      line1: a.line1,
      line2: a.line2,
      city: a.city,
      state: international ? "" : a.state,
      zip: international ? "" : zip5,
      zip4: international ? "" : zip4,
      province: international ? a.state : "",
      postalCode: international ? a.zip : "",
      country: international ? a.country : "",
    };
  };

  for (const [section, file, title, key] of [
    ["mailing", FILE.mailing, "Mailing Address", "mailingAddress"],
    ["home", FILE.home, "Home Address", "residenceAddress"],
  ] as const) {
    const form = `frm${file.replace(/\.aspx$/, "")}`;
    editScreen({
      file,
      title,
      section,
      load: ({ profile }) => addressValues(profile[key]),
      view: (values, errors) => {
        // Anything but International is a US address. The State list opens on CA when no state is held.
        const type = one(values.addressType) === "International" ? "International" : "US";
        const v: Values = { ...values, addressType: type, state: one(values.state) || "CA" };
        return (
          <FormScope name={form}>
            <div id={`main_pnl${title.replace(" ", "")}`} class={`profile-edit profile-address profile-address-${type === "US" ? "us" : "international"}`}>
              <RequiredNote />
              <ReadOnlyQ name="addressName" label="Address Type">
                {title}
              </ReadOnlyQ>
              <RadioQ name="addressType" label="" options={ADDRESS_TYPES} values={v} errors={errors} inline postBack />
              <TextQ name="line1" label="Address 1" required values={v} errors={errors} maxlength={40} />
              <TextQ name="line2" label="Address 2" values={v} errors={errors} maxlength={40} />
              <TextQ name="city" label="City" required values={v} errors={errors} maxlength={30} />
              <SelectQ name="state" label="State" required options={STATE_CODES} values={v} errors={errors} placeholder={null} size="tiny" when="addressType=US" />
              <ZipQ name="zip" plus4="zip4" label="ZIP Code" required values={v} errors={errors} when="addressType=US" />
              <TextQ name="province" label="State/Province" required values={v} errors={errors} maxlength={30} when="addressType=International" />
              <TextQ name="postalCode" label="Postal Code" required values={v} errors={errors} maxlength={10} when="addressType=International" />
              <SelectQ name="country" label="Country" required options={COUNTRY_OPTIONS} values={v} errors={errors} when="addressType=International" />
              <SaveButtons />
            </div>
          </FormScope>
        );
      },
      save: (c, { profile }, values, chk) => {
        const ep = c.get("ep");
        const get = (name: string) => one(values[name]);
        const line1 = chk.text("line1", get("line1"), "Address 1", { required: true, max: 40 });
        const line2 = chk.text("line2", get("line2"), "Address 2", { max: 40 });
        const city = chk.text("city", get("city"), "City", { required: true, max: 30, pattern: /^[A-Za-z .'-]+$/, patternHint: "can only contain letters" });
        let country: string | undefined = "United States";
        let state: string | undefined;
        let zip: string | undefined;
        if (get("addressType") === "International") {
          state = chk.text("province", get("province"), "State/Province", { required: true, max: 30 });
          zip = chk.text("postalCode", get("postalCode"), "Postal Code", { required: true, max: 10 });
          country = chk.oneOf("country", get("country"), COUNTRY_NAMES, "Country");
        } else {
          state = chk.oneOf("state", get("state"), US_STATES.map((s) => s[0]), "State");
          // Two boxes, one ZIP code: the four digits of ZIP+4 are optional.
          zip = chk.zip("zip", get("zip4") ? `${get("zip")}-${get("zip4")}` : get("zip"), "ZIP Code");
        }
        if (!line1 || !city || !state || !zip || !country) return undefined;
        let address: Address = { country, line1, line2, city, state, zip };
        return () => {
          if (ep.faults.addressSuggestion) address = standardizeAddress(address);
          const changed = !sameAddress(profile[key], address);
          profile[key] = address;
          if (changed && ep.faults.addressSuggestion && address.country === "United States") flash(c, "info", "We updated your address to meet US Postal Service standards.");
        };
      },
    });
  }

  /* Phone (picture: page 46). The first number of the profile is the primary one. */

  const PHONE_FORM = `frm${FILE.phone.replace(/\.aspx$/, "")}`;
  editScreen({
    file: FILE.phone,
    title: "Phone",
    section: "phones",
    load: ({ profile }) => {
      const home = phoneOf(profile, false);
      const cell = phoneOf(profile, true);
      return {
        primaryPhone: profile.phones[0] ? (profile.phones[0].cell ? "Cell" : "Home") : "",
        homePhone: home?.number,
        homePhoneInternational: home?.international ? "on" : "",
        cellPhone: cell?.number,
        cellPhoneInternational: cell?.international ? "on" : "",
      };
    },
    view: (values, errors) => (
      <FormScope name={PHONE_FORM}>
        <div id="main_pnlPhone" class="profile-edit profile-phone">
          <RequiredNote />
          <RadioQ name="primaryPhone" label="Primary Phone Number" required options={PRIMARY_PHONES} values={values} errors={errors} inline />
          <PhoneQ form={PHONE_FORM} name="homePhone" label="Home Phone Number" values={values} errors={errors} />
          <PhoneQ form={PHONE_FORM} name="cellPhone" label="Cell Phone Number" values={values} errors={errors} />
          <SaveButtons />
        </div>
      </FormScope>
    ),
    save: (_c, { profile }, values, chk) => {
      // The picture stars only "Primary Phone Number". That the number it names must be filled in is the gym's rule.
      const primary = chk.oneOf("primaryPhone", one(values.primaryPhone), ["Home", "Cell"], "Primary Phone Number");
      const read = (name: string, label: string, cell: boolean): PhoneEntry | undefined => {
        const international = ticked(values[`${name}International`]);
        const number = chk.phone(name, one(values[name]), label, { required: primary === (cell ? "Cell" : "Home"), international });
        return number ? { number, cell, international } : undefined;
      };
      const home = read("homePhone", "Home Phone Number", false);
      const cell = read("cellPhone", "Cell Phone Number", true);
      if (!primary) return undefined;
      return () => {
        const order = primary === "Cell" ? [cell, home] : [home, cell];
        profile.phones = order.filter((p): p is PhoneEntry => p !== undefined);
      };
    },
  });

  /* Communication Method (picture: page 48). */

  editScreen({
    file: FILE.communication,
    title: "Communication Method",
    section: "communication",
    load: ({ profile }) => ({ notification: profile.notification }),
    view: (values, errors) => (
      <FormScope name={`frm${FILE.communication.replace(/\.aspx$/, "")}`}>
        <div id="main_pnlCommunicationMethod" class="profile-edit profile-communication">
          <RequiredNote />
          <RadioQ
            name="notification"
            label="How would you like to receive notifications about your claim?"
            hint={'We may need to send some documents by mail. "Electronic" communication may include both your personal email or the SDI Online Inbox.'}
            required
            stacked
            options={NOTIFICATIONS}
            values={values}
            errors={errors}
          />
          <SaveButtons />
        </div>
      </FormScope>
    ),
    save: (_c, { profile }, values, chk) => {
      const method = chk.oneOf("notification", one(values.notification), ["Electronic", "Paper Mail"], "How would you like to receive notifications about your claim?");
      return method ? () => void (profile.notification = method as SdioProfile["notification"]) : undefined;
    },
  });

  /* Language (picture: page 50). */

  /** A language the lists do not offer was written in: the list then stands on "Other". */
  const languageValues = (name: string, language: string): Values =>
    LANGUAGES.includes(language) ? { [name]: language } : { [name]: "Other", [`${name}Other`]: language };

  editScreen({
    file: FILE.language,
    title: "Language",
    section: "languages",
    load: ({ profile }) => ({ ...languageValues("spoken", profile.spokenLanguage), ...languageValues("written", profile.writtenLanguage) }),
    view: (values, errors) => (
      <FormScope name={`frm${FILE.language.replace(/\.aspx$/, "")}`}>
        <div id="main_pnlLanguage" class="profile-edit profile-language">
          <RequiredNote />
          <SelectQ name="spoken" label="Preferred Spoken or Signed Language" required options={LANGUAGE_OPTIONS} values={values} errors={errors} placeholder={null} postBack />
          {/* The tutorial says a language that is not on the list is written in after choosing "other". The box and its label are not pictured. */}
          <TextQ name="spokenOther" label="Other Spoken or Signed Language" required values={values} errors={errors} maxlength={30} when="spoken=Other" />
          <SelectQ name="written" label="Preferred Written Language" options={LANGUAGE_OPTIONS} values={values} errors={errors} postBack />
          <TextQ name="writtenOther" label="Other Written Language" required values={values} errors={errors} maxlength={30} when="written=Other" />
          <SaveButtons />
        </div>
      </FormScope>
    ),
    save: (_c, { profile }, values, chk) => {
      const read = (name: string, label: string, required: boolean): string | undefined => {
        const picked = chk.oneOf(name, one(values[name]), LANGUAGES, label, required);
        if (picked !== "Other") return picked;
        return chk.text(`${name}Other`, one(values[`${name}Other`]), `Other ${label.replace("Preferred ", "")}`, { required: true, max: 30, pattern: /^[A-Za-z .'-]+$/, patternHint: "can only contain letters" });
      };
      const spoken = read("spoken", "Preferred Spoken or Signed Language", true);
      const written = read("written", "Preferred Written Language", false);
      if (!spoken) return undefined;
      return () => {
        profile.spokenLanguage = spoken;
        // The written language is not required. Left on "Select", it stays English.
        profile.writtenLanguage = written ?? "English";
      };
    },
  });

  /* Benefit Payment Option (picture: page 52). */

  editScreen({
    file: FILE.payment,
    title: "Benefit Payment Option",
    section: "payment",
    load: ({ profile }) => ({ paymentOption: profile.paymentOption, routingNumber: profile.bank?.routingNumber, accountType: profile.bank?.accountType }),
    view: (values, errors) => (
      <FormScope name={`frm${FILE.payment.replace(/\.aspx$/, "")}`}>
        <div id="main_pnlBenefitPaymentOption" class="profile-edit profile-payment">
          <RequiredNote />
          <p class="payment-heading">
            <strong>
              <span title="" id="main_lblYourPaymentOption">
                Your Payment Option
              </span>
            </strong>
          </p>
          <p>The payment method you select will be used for all future benefit payments. If you recently applied, your payment method will not change until after your first payment.</p>
          <DescribedRadioQ name="paymentOption" label="Select your payment option." required options={PAYMENT_OPTIONS} values={values} errors={errors} postBack />
          {/*
            The tutorial says Direct Deposit asks for the bank routing and account numbers and Debit Card for a look at the
            fees and disclosures. Neither is pictured: these fields, and that they come up under the options, are the gym's.
          */}
          <TextQ name="routingNumber" label="Routing Number" hint="Routing number must be 9 digits." required values={values} errors={errors} maxlength={9} when="paymentOption=direct_deposit" />
          <TextQ name="accountNumber" label="Account Number" hint="Account number must be 5-17 digits." required values={values} errors={errors} maxlength={17} autocomplete="off" when="paymentOption=direct_deposit" />
          <TextQ name="confirmAccountNumber" label="Confirm Account Number" required values={values} errors={errors} maxlength={17} autocomplete="off" when="paymentOption=direct_deposit" />
          <RadioQ name="accountType" label="Account Type" required inline options={ACCOUNT_TYPES} values={values} errors={errors} when="paymentOption=direct_deposit" />
          {one(values.paymentOption) === "debit_card" ? (
            <CheckQ name="debitDisclosure" required values={values} errors={errors}>
              I have reviewed the <ExternalLink url="https://edd.ca.gov/en/about_edd/the_edd_debit_card/">Debit Card Fees and Disclosures</ExternalLink>.
            </CheckQ>
          ) : null}
          <SaveButtons />
        </div>
      </FormScope>
    ),
    save: (_c, { profile }, values, chk) => {
      const get = (name: string) => one(values[name]);
      const option = chk.oneOf("paymentOption", get("paymentOption"), PAYMENT_OPTIONS.map(([v]) => v), "Payment option") as PaymentOption | undefined;
      if (option === "direct_deposit") {
        const routing = get("routingNumber");
        const account = get("accountNumber");
        if (!routing) chk.add("routingNumber", "Routing Number is required.");
        else if (!/^\d{9}$/.test(routing)) chk.add("routingNumber", "Routing number must be 9 digits.");
        else if (!isRoutingNumber(routing)) chk.add("routingNumber", "The routing number you entered is not valid. Check the number and try again.");
        if (!account) chk.add("accountNumber", "Account Number is required.");
        else if (!/^\d{5,17}$/.test(account)) chk.add("accountNumber", "Account number must be 5-17 digits.");
        if (get("confirmAccountNumber") !== account) chk.add("confirmAccountNumber", "Account numbers do not match.");
        const type = chk.oneOf("accountType", get("accountType"), ["Checking", "Savings"], "Account Type") as "Checking" | "Savings" | undefined;
        if (!chk.ok || !type) return undefined;
        return () => {
          profile.paymentOption = option;
          profile.bank = { routingNumber: routing, accountNumber: account, accountType: type };
        };
      }
      if (option === "debit_card" && !ticked(values.debitDisclosure)) chk.add("debitDisclosure", "You must review the Debit Card Fees and Disclosures.");
      return option && chk.ok ? () => void (profile.paymentOption = option) : undefined;
    },
  });

  /* ---------------- History ---------------- */

  // No picture of History or Form History exists. The two addresses are real; the text, the table and its columns are the gym's.

  type HistoryRow = { form: string; claim: Claim; date: string; receipt: string; application: boolean };

  /** Everything sent in for these claims, newest first. */
  const historyRows = (claims: readonly Claim[]): HistoryRow[] =>
    claims
      .flatMap((k): HistoryRow[] => [
        { form: draftFormName(k.application), claim: k, date: k.submittedAt, receipt: k.receiptNumber, application: true },
        ...k.documents.map((d) => ({ form: `Attachment: ${d.fileName}`, claim: k, date: d.uploadedAt, receipt: d.receiptNumber, application: false })),
        ...k.requests.map((r) => ({ form: `Claim Update Request: ${r.type}`, claim: k, date: r.submittedAt, receipt: r.id, application: false })),
      ])
      .sort((a, b) => b.date.localeCompare(a.date));

  /** The name of a form. An application opens as View Application; the other entries have no page of their own. */
  const formName = (grid: string) => (r: HistoryRow, i: number) =>
    r.application ? (
      <GridCommand grid={grid} command="View" index={i}>
        {r.form}
      </GridCommand>
    ) : (
      r.form
    );

  const viewApplication = (c: Ctx, claim: Claim, from: ViewFrom) => {
    const session = c.get("session");
    session.data[S_VIEW] = claim.id;
    session.data[S_VIEW_FROM] = from;
    return c.redirect(PROFILE.viewApplication, 302);
  };

  screen(
    FILE.history,
    (c, { account }) =>
      draw(c, {
        title: "History",
        file: FILE.history,
        menu: "history",
        children: (
          <div id="main_pnlHistory" class="claim-history">
            <p>Forms you submitted online are listed below.</p>
            <Grid<HistoryRow>
              id="gvHistory"
              rows={historyRows(claimsFor(c.get("ep"), account.id))}
              empty="No Results Found"
              columns={[
                { header: "Form Name", cell: formName("gvHistory") },
                {
                  header: "Claim ID",
                  cell: (r, i) => (
                    <GridCommand grid="gvHistory" command="Select" index={i}>
                      {r.claim.id}
                    </GridCommand>
                  ),
                },
                { header: "Date Submitted", cell: (r) => simDate(r.date) },
                { header: "Receipt Number", cell: (r) => r.receipt },
              ]}
            />
          </div>
        ),
      }),
    (c, { account }, post) => {
      const command = post.target === "gvHistory" ? /^(Select|View)\$(\d+)$/.exec(post.argument) : null;
      const row = command ? historyRows(claimsFor(c.get("ep"), account.id))[Number(command[2])] : undefined;
      if (!row) return undefined;
      if (command![1] === "View") return row.application ? viewApplication(c, row.claim, "history") : undefined;
      c.get("session").data[S_CLAIM] = row.claim.id;
      return c.redirect(CLAIMANT.summary, 302);
    },
  );

  /* ---------------- Form History (of the open claim) ---------------- */

  const openClaim = (c: Ctx, account: MyEddAccount): Claim | undefined => {
    const id = c.get("session").data[S_CLAIM];
    return id ? claimsFor(c.get("ep"), account.id).find((k) => k.id === id) : undefined;
  };

  screen(
    FILE.formHistory,
    (c, { account, profile }) => {
      const claim = openClaim(c, account);
      // With no claim open there is nothing to narrow the list to: History lists every form.
      if (!claim) return c.redirect(HISTORY_HOME, 302);
      return draw(c, {
        title: "Form History",
        file: FILE.formHistory,
        menu: "none",
        children: (
          <div id="main_pnlFormHistory" class="form-history">
            <Panel id="pnlClaimInformation" heading="Claim Information">
              <Kv
                id="ClaimInfo"
                rows={[
                  ["Claimant Name", fullName(profile)],
                  ["Claim ID", claim.id],
                  ["Date Submitted", showDate(claim.submittedOn)],
                  ["Claim Effective Date", showDate(claim.effectiveDate)],
                ]}
              />
            </Panel>
            <h2>Forms</h2>
            <p>Forms you submitted online for this claim are listed below.</p>
            <Grid<HistoryRow>
              id="gvFormHistory"
              rows={historyRows([claim])}
              empty="No Results Found"
              columns={[
                { header: "Form Name", cell: formName("gvFormHistory") },
                { header: "Date Submitted", cell: (r) => simDate(r.date) },
                { header: "Receipt Number", cell: (r) => r.receipt },
              ]}
            />
            <div class="btn-group-left m-t-16">
              <Button id="cmdBack" text="Back" />
            </div>
          </div>
        ),
      });
    },
    (c, { account }, post) => {
      const claim = openClaim(c, account);
      if (!claim) return c.redirect(HISTORY_HOME, 302);
      if (post.target === "cmdBack") return c.redirect(CLAIMANT.summary, 302);
      const view = post.target === "gvFormHistory" ? /^View\$(\d+)$/.exec(post.argument)?.[1] : undefined;
      const row = view === undefined ? undefined : historyRows([claim])[Number(view)];
      return row?.application ? viewApplication(c, claim, "formHistory") : undefined;
    },
  );

  /* ---------------- View Application ---------------- */

  const viewedClaim = (c: Ctx, account: MyEddAccount): Claim | undefined => {
    const id = c.get("session").data[S_VIEW];
    return id ? claimsFor(c.get("ep"), account.id).find((k) => k.id === id) : undefined;
  };

  screen(
    FILE.viewApplication,
    (c, { account, profile }) => {
      const claim = viewedClaim(c, account);
      if (!claim) return c.redirect(HISTORY_HOME, 302);
      return draw(c, {
        title: "View Application",
        file: FILE.viewApplication,
        menu: "history",
        children: (
          <div id="main_pnlViewApplication" class="view-application">
            <Panel id="pnlApplication" heading={draftFormName(claim.application)}>
              <Kv
                id="Application"
                rows={[
                  ["Claimant Name", fullName(profile)],
                  ["Social Security Number", maskSsn(profile.ssn)],
                  ["Claim ID", claim.id],
                  ["Receipt Number", claim.receiptNumber],
                  ["Date Submitted", showDate(claim.submittedOn)],
                ]}
              />
            </Panel>
            <h2>Answers</h2>
            <Kv id="Answer" single rows={applicationRows(claim.application)} />
            <div class="btn-group-left m-t-16">
              <Button id="cmdBack" text="Back" />
            </div>
          </div>
        ),
      });
    },
    (c, _who, post) => {
      if (post.target !== "cmdBack") return undefined;
      const from = c.get("session").data[S_VIEW_FROM] as ViewFrom | undefined;
      return c.redirect(from === "summary" ? CLAIMANT.summary : from === "formHistory" ? PROFILE.formHistory : HISTORY_HOME, 302);
    },
  );

  /* ---------------- the text of a notice ---------------- */

  // On the live site "Link to Form" on an Inbox message opens the notice itself. This page stands in for it.
  const openMessage = (c: Ctx, account: MyEddAccount): InboxMessage | undefined => {
    const id = c.get("session").data[S_MESSAGE];
    return id ? c.get("ep").state.inbox.find((m) => m.id === id && m.accountId === account.id) : undefined;
  };
  const INBOX = `${CLAIMANT.inbox}?__NodeID=663`;

  screen(
    FILE.notice,
    (c, { account }) => {
      const m = openMessage(c, account);
      if (!m) return c.redirect(INBOX, 302);
      return draw(c, {
        title: m.subject,
        file: FILE.notice,
        menu: "inbox",
        children: (
          <div id="main_pnlNotice" class="notice-text" data-form={m.formNumber}>
            <Panel id="pnlNoticeText" heading={m.subject}>
              <p>
                <span title="" id="main_lblNoticeText">
                  {lines(m.body)}
                </span>
              </p>
            </Panel>
            <div class="btn-group-left m-t-16">
              <Button id="cmdBack" text="Back" />
            </div>
          </div>
        ),
      });
    },
    (c, { account }, post) => {
      if (!openMessage(c, account)) return c.redirect(INBOX, 302);
      return post.target === "cmdBack" ? c.redirect(CLAIMANT.message, 302) : undefined;
    },
  );

  /* ---------------- Utilities and Help ---------------- */

  // Both open without an SDI Online profile, as the links to them stand in the top bar of the registration pages too.
  for (const [file, title, text] of [
    [FILE.utilities, "Utilities", "Download free software to view and print forms from SDI Online."],
    [FILE.help, "Help", "For help with SDI Online, call Disability Insurance at 1-800-480-3287 or Paid Family Leave at 1-877-238-4373, 8 a.m. to 5 p.m. (Pacific time), Monday through Friday."],
  ] as const) {
    app.get(`/${file}`, (c) => {
      const body = (
        <div id={`main_pnl${title}`} class="plain-page">
          <p>
            <span title="" id={`main_lbl${title}`}>
              {text}
            </span>
          </p>
        </div>
      );
      const path = `${FOLDER}/${file}`;
      if (c.get("profile")) return page(c, Screen(c, { title, path, menu: "none", children: body }));
      return page(
        c,
        <MasterPage title={title} path={path} publicMenu viewState={viewState(c.get("ep"))} timeout={idleLimits(c)}>
          {body}
        </MasterPage>,
      );
    });
    // The links in the top bar post the open page back.
    app.post(`/${file}`, (c) => masterCommand(c, readPostback(c.get("form"))) ?? c.redirect(new URL(c.req.url).pathname, 302));
  }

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

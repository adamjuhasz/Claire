/**
 * Paid Family Leave bonding: the fresh DE 2501F application, the DE 2501FP
 * "New Mother" application opened from the Inbox, and the "Add Bonding
 * Document" upload pages.
 *
 * Screen text follows docs/research/02_pfl_bonding_flow.md and
 * 06_ui_screens.md. Strings the research does not show are listed in the
 * fidelity notes as INFERRED.
 *
 * The fresh application takes one employer on the Employment Information
 * page itself, as the tutorial pictures show. There is no employer search.
 *
 * Both applications live under `Pages/ExternalUser/PFLForm/`. Two page names
 * there are known from the live site: InfoBeforeStartAndAfterFile.aspx, and
 * PFLFormAttachment.aspx, which is the upload page of "Add Bonding Document".
 * The survey shares its name with the DI one; the other names are made up in
 * the same style. A page both applications have carries one name, so the
 * prescreening page can hand a draft from one application to the other.
 *
 * The "Add Bonding Document" pages at the bottom are not part of an
 * application. They are plain pages in the same folder, and the session
 * remembers which claim the upload is for.
 */
import { addDays, bondingDeadline, compareDates, formatPhone, isRoutingNumber, maskSsn, US_STATES, type CalDate } from "@claire/edd-rules";
import { Hono } from "hono";
import type { Child, FC } from "hono/jsx";
import { CHILD_RELATIONSHIPS, OTHER_PAY_KINDS, PFL_PAY_TYPES, PFL_SURVEY, PROOF_TYPES } from "../domain/catalog.ts";
import {
  addressLines,
  claimsFor,
  draftFormName,
  fullName,
  newPflApplication,
  pflClaimStart,
  sameAddress,
  standardizeAddress,
} from "../domain/claims.ts";
import type { Address, Claim, ClaimEmployer, PaymentOption, PflBondingApplication, UploadedDocument, YesNo } from "../domain/types.ts";
import { acceptUpload } from "../domain/uploads.ts";
import { Checker, NAME_HINT, NAME_PATTERN, showDate, toDateInput } from "../domain/validate.ts";
import { checked, field, fields, page, type Ctx, type SiteEnv } from "../http/context.ts";
import {
  Button,
  ButtonBar,
  ButtonRow,
  CellRow,
  CheckGroup,
  CheckQ,
  DIAE,
  DateCell,
  DateQ,
  ExternalLink,
  FileQ,
  FormScope,
  Grid,
  GridCommand,
  InfoBox,
  InfoBoxRow,
  Kv,
  Label,
  LinkButton,
  Panel,
  PhoneLineQ,
  Question,
  RadioQ,
  ReadOnlyCell,
  RequiredNote,
  SelectQ,
  TextCell,
  TextQ,
  WizardButtons,
  YesNoQ,
  ZipQ,
  controlName,
  lines,
  readPostback,
  type Errors,
  type Option,
  type Postback,
  type Values,
} from "../views/webforms.tsx";
import { requireProfile } from "./shared.tsx";
import { Screen, masterCommand, type AfterCtx, type AfterPage, type PageCtx, type WizardFlow, type WizardPage } from "./wizard.tsx";
import { BankingForm } from "../views/money-network.tsx";

type App = PflBondingApplication;
type X = PageCtx<App>;
type Page = WizardPage<App>;

/* ------------------------------------------------------------------ */
/* Option lists                                                        */
/* ------------------------------------------------------------------ */

/** INFERRED: the bonding wording of this radio is not shown (paper A14 says "Bond with child"). */
const STOP_REASONS: readonly Option[] = [
  ["bond", "Bond with Child"],
  ["other", "Other"],
];

const PAYMENT_OPTIONS: readonly Option[] = [
  ["direct_deposit", "Direct Deposit"],
  ["debit_card", "Debit Card"],
  ["check", "Mailed Checks"],
];

const GENDERS: readonly Option[] = [
  ["Male", "Male"],
  ["Female", "Female"],
];

const ADDRESS_TYPES: readonly Option[] = [
  ["US", "US"],
  ["International", "International"],
];

const ACCOUNT_TYPES: readonly Option[] = [
  ["Checking", "Checking"],
  ["Savings", "Savings"],
];

/** The State list shows the two-letter codes only. */
const STATE_CODES: readonly Option[] = US_STATES.map(([code]) => [code, code] as const);

const PFL_PHONE = "1-877-238-4373";

/** Folder of both applications under `Pages/ExternalUser/`. */
const FOLDER = "PFLForm";

/** File names of the pages both applications have. */
const ASPX = {
  prescreen: "PFLPreScreen.aspx",
  beforeYouStart: "InfoBeforeStartAndAfterFile.aspx",
  instructions: "PFLApplicationInstructions.aspx",
  payment: "PFLBenefitPaymentOptions.aspx",
  bank: "direct-deposit",
  declaration: "PFLDeclaration.aspx",
  survey: "QuestionnairePage.aspx",
  confirmation: "PFLConfirmation.aspx",
} as const;

/** Pages EDD links to. They open in a new tab after the "Confirm Navigation" dialog. */
const LINKS = {
  debitCard: "https://edd.ca.gov/en/about_edd/the_edd_debit_card/",
  directDeposit: "https://edd.ca.gov/en/disability/",
  programInformation: "https://edd.ca.gov/en/disability/paid-family-leave/",
  // The next ones are shown as link text on the long text pages. They are copied as pictured, the malformed one included.
  fmla: "https://www.dol.gov/whd/fmla",
  dfeh: "https://www.dfeh.ca.gov",
  contactByPhone: "http://www/edd/ca/gov/Disability/Contact_SDI.htm#byphone",
  faq: "http://www.edd.ca.gov/Disability/FAQs.htm#pfl",
  // The New Mother form's page spells these two differently.
  contactByPhoneNew: "https://www.edd.ca.gov/Disability/Contact_SDI.htm#byphone",
  faqNew: "https://www.edd.ca.gov/Disability/FAQs.htm#pfl",
  pflOld: "https://edd.ca.gov/disability/Paid_Family_Leave.htm",
  // The pictures show this link's text only; where it leads is a guess.
  benefitAmounts: "https://edd.ca.gov/en/disability/Calculating_PFL_Benefit_Payment_Amounts/",
} as const;

/* ------------------------------------------------------------------ */
/* Small helpers                                                       */
/* ------------------------------------------------------------------ */

const codes = (list: readonly Option[]) => list.map((o) => o[0]);

/** One answer as the page holds it, for deciding which follow-up questions to draw. */
function answer(values: Values, name: string): string {
  const v = values[name];
  return Array.isArray(v) ? (v[v.length - 1] ?? "") : (v ?? "");
}

/** Error label for a yes/no question: `An answer to "..." is required.` */
const ask = (question: string) => `An answer to "${question}"`;

/** A field is written when it passed its checks, or when it was left blank (which clears it). */
const writable = (x: X, chk: Checker, name: string) => !chk.errors[name] || field(x.c, name) === "";

function yesNoOptional(value: string): YesNo | undefined {
  return value === "Y" || value === "N" ? value : undefined;
}

const START_PHRASE = "the date you want your Paid Family Leave claim to begin";

/** The birth or placement date the 12-month bonding window runs from, as the back office reads it. */
function bondingEvent(app: App): { date?: CalDate; what: "date of birth" | "date of placement"; field: string } {
  const placement = !(app.bondingType === "newborn" || !app.placementDate);
  return placement
    ? { date: app.placementDate, what: "date of placement", field: "placementDate" }
    : { date: app.child.dob, what: "date of birth", field: "childDob" };
}

/** Leave must start on or after the birth or placement and within the following 12 months. */
function checkBondingWindow(chk: Checker, errorField: string, start: CalDate | undefined, event: CalDate | undefined, what: string): boolean {
  if (!start || !event) return true;
  if (compareDates(start, event) < 0) {
    chk.add(errorField, `The date you want your Paid Family Leave claim to begin (${showDate(start)}) cannot be before the child's ${what} (${showDate(event)}).`);
    return false;
  }
  const deadline = bondingDeadline(event);
  if (compareDates(start, deadline) > 0) {
    chk.add(
      errorField,
      `Bonding must be within the first 12 months after the child's ${what}. The date you want your Paid Family Leave claim to begin (${showDate(start)}) is after ${showDate(deadline)}.`,
    );
    return false;
  }
  return true;
}

/** The most recent pregnancy DI claim on the account, if any. */
function pregnancyDiClaim(x: X): Claim | undefined {
  return claimsFor(x.ep, x.account.id)
    .filter((k) => k.program === "DI" && k.medical?.pregnancy)
    .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))[0];
}

function priorDiClaim(x: X): Claim | undefined {
  const id = x.app.priorDiClaimId;
  return id ? x.ep.state.claims.find((k) => k.id === id && k.accountId === x.account.id) : undefined;
}

/** USPS-style ZIP+4 as the Address Validation screen prints it: "95814 - 3335". */
function validationLines(a: Address): Child {
  const zip = a.zip.includes("-") ? a.zip.replace("-", " - ") : a.zip;
  const parts = [a.line1, a.line2, `${a.city} ${a.state} ${zip}`.trim()];
  if (a.country !== "United States") parts.push(a.country);
  return lines(parts.filter(Boolean).join("\n"));
}

/* ------------------------------------------------------------------ */
/* Address and phone fields with the PFL screen labels                 */
/* ------------------------------------------------------------------ */

const AddressFields: FC<{ prefix: string; values: Values; errors: Errors }> = ({ prefix: p, values, errors }) => {
  // Anything but International is a US address, as `readAddressFields` reads it. The State list opens on CA.
  const type = answer(values, `${p}AddressType`) === "International" ? "International" : "US";
  const v: Values = { ...values, [`${p}AddressType`]: type, [`${p}State`]: answer(values, `${p}State`) || "CA" };
  // The pictures show the US form only. What International brings up (Country, State/Province, one postal code box) is a guess.
  return (
    <>
      <RadioQ name={`${p}AddressType`} label="" options={ADDRESS_TYPES} values={v} errors={errors} inline postBack />
      <TextQ name={`${p}Country`} label="Country:" required values={v} errors={errors} maxlength={30} when={`${p}AddressType=International`} />
      <TextQ name={`${p}Line1`} label="Address Line 1:" required values={v} errors={errors} maxlength={40} />
      <TextQ name={`${p}Line2`} label="Address Line 2:" values={v} errors={errors} maxlength={40} />
      <TextQ name={`${p}City`} label="City:" required values={v} errors={errors} maxlength={30} />
      <SelectQ name={`${p}State`} label="State:" required options={STATE_CODES} values={v} errors={errors} placeholder={null} size="tiny" when={`${p}AddressType=US`} />
      <TextQ name={`${p}Province`} label="State/Province:" values={v} errors={errors} maxlength={30} when={`${p}AddressType=International`} />
      <ZipQ name={`${p}Zip`} plus4={`${p}Zip4`} label="ZIP Code:" required values={v} errors={errors} when={`${p}AddressType=US`} />
      <TextQ name={`${p}PostalCode`} label="ZIP Code:" required values={v} errors={errors} maxlength={10} size="short" when={`${p}AddressType=International`} />
    </>
  );
};

/** Names of the fields `AddressFields` draws, without the prefix. */
const ADDRESS_FIELDS = ["AddressType", "Country", "Line1", "Line2", "City", "State", "Province", "Zip", "Zip4", "PostalCode"] as const;

function addressFieldValues(prefix: string, address: Partial<Address> | undefined): Values {
  const international = !!address?.country && address.country !== "United States";
  const [zip5 = "", zip4 = ""] = (address?.zip ?? "").split("-");
  return {
    [`${prefix}AddressType`]: international ? "International" : "US",
    [`${prefix}Country`]: international ? address?.country : "",
    [`${prefix}Line1`]: address?.line1,
    [`${prefix}Line2`]: address?.line2,
    [`${prefix}City`]: address?.city,
    [`${prefix}State`]: international ? "" : (address?.state ?? "CA"),
    [`${prefix}Province`]: international ? address?.state : "",
    [`${prefix}Zip`]: international ? "" : zip5,
    [`${prefix}Zip4`]: international ? "" : zip4,
    [`${prefix}PostalCode`]: international ? address?.zip : "",
  };
}

function readAddressFields(c: Ctx, chk: Checker, p: string, what: string): { type: "US" | "International"; address?: Address } {
  const type = field(c, `${p}AddressType`) === "International" ? "International" : "US";
  const line1 = chk.text(`${p}Line1`, field(c, `${p}Line1`), `${what} Address Line 1`, { required: true, max: 40 });
  const line2 = chk.text(`${p}Line2`, field(c, `${p}Line2`), `${what} Address Line 2`, { max: 40 });
  const city = chk.text(`${p}City`, field(c, `${p}City`), `${what} City`, { required: true, max: 30, pattern: /^[A-Za-z .'-]+$/, patternHint: "can only contain letters" });
  let country = "United States";
  let state: string | undefined;
  let zip: string | undefined;
  if (type === "US") {
    state = chk.oneOf(`${p}State`, field(c, `${p}State`), US_STATES.map((s) => s[0]), `${what} State`);
    // Two boxes, one ZIP code: the four digits of ZIP+4 are optional.
    const plus4 = field(c, `${p}Zip4`).trim();
    zip = chk.zip(`${p}Zip`, plus4 ? `${field(c, `${p}Zip`).trim()}-${plus4}` : field(c, `${p}Zip`), `${what} ZIP Code`);
  } else {
    country = chk.text(`${p}Country`, field(c, `${p}Country`), `${what} Country`, { required: true, max: 30 }) ?? "";
    state = chk.text(`${p}Province`, field(c, `${p}Province`), `${what} State/Province`, { max: 30 }) ?? "";
    zip = chk.text(`${p}PostalCode`, field(c, `${p}PostalCode`), `${what} ZIP Code`, { required: true, max: 10 });
  }
  if (!line1 || !city || !country || state === undefined || !zip) return { type };
  return { type, address: { country, line1, line2, city, state, zip } };
}

/* ------------------------------------------------------------------ */
/* Shared pages: prescreen, payment, bank                              */
/* ------------------------------------------------------------------ */

const PRESCREEN_Q1 = "Are you a mother bonding with your newborn?";
const PRESCREEN_Q2 = "Did you receive California State Disability Insurance benefits for your pregnancy with this newborn?";

function readPrescreen(x: X, chk: Checker): { mother?: YesNo; received?: YesNo } {
  const mother = chk.yesNo("motherBonding", field(x.c, "motherBonding"), ask(PRESCREEN_Q1));
  const received = chk.yesNo("receivedPregnancyDi", field(x.c, "receivedPregnancyDi"), ask(PRESCREEN_Q2));
  x.app.prescreen = { ...x.app.prescreen };
  if (writable(x, chk, "motherBonding")) x.app.prescreen.motherBonding = mother;
  if (writable(x, chk, "receivedPregnancyDi")) x.app.prescreen.receivedPregnancyDi = received;
  return { mother, received };
}

/** Swap the draft to the other bonding form and continue on its "Before You Start" page. */
function switchForm(x: X, application: App): Response {
  application.prescreen = { ...x.app.prescreen };
  x.draft.application = application;
  x.draft.completed = ["prescreen"];
  x.draft.page = "before-you-start";
  delete x.draft.work.pflEmployer;
  delete x.draft.work.pflSuggested;
  delete x.draft.work.pflDeclined;
  x.ep.log("claim.step_saved", { draftId: x.draft.id, page: "prescreen", switchedTo: application.newMother ? "DE 2501FP" : "DE 2501F" });
  // Both applications keep this page under the same name, so the address holds for the new one.
  return x.c.redirect(x.url("before-you-start"), 302);
}

function prescreenPage(newMother: boolean): Page {
  return {
    key: "prescreen",
    aspx: ASPX.prescreen,
    title: "Prescreening Questions",
    step: 0,
    buttons: { back: false, draft: false },
    load: (x) => ({ motherBonding: x.app.prescreen?.motherBonding, receivedPregnancyDi: x.app.prescreen?.receivedPregnancyDi }),
    view: ({ values, errors }) => (
      <div class="pfl-prescreen">
        <h2>Prescreening Questions</h2>
        <YesNoQ name="motherBonding" label={PRESCREEN_Q1} required values={values} errors={errors} />
        <YesNoQ name="receivedPregnancyDi" label={PRESCREEN_Q2} required values={values} errors={errors} />
      </div>
    ),
    save: (x, chk) => {
      const { mother, received } = readPrescreen(x, chk);
      // INFERRED: a Yes/Yes answer on the fresh form with no pregnancy DI claim in SDI Online means a paper DI claim.
      if (!newMother && mother === "Y" && received === "Y" && !pregnancyDiClaim(x)) {
        chk.add(
          "receivedPregnancyDi",
          `We could not find a pregnancy-related Disability Insurance claim in your SDI Online account. If you filed your Disability Insurance claim by mail, complete the Claim for Paid Family Leave (PFL) Benefits - New Mother (DE 2501FP) we mailed to you, or call ${PFL_PHONE}.`,
        );
      }
    },
    next: (x) => {
      const yesYes = x.app.prescreen?.motherBonding === "Y" && x.app.prescreen?.receivedPregnancyDi === "Y";
      if (!newMother && yesYes) {
        const di = pregnancyDiClaim(x);
        if (di) return switchForm(x, newPflApplication(true, di.id));
      }
      if (newMother && !yesYes) return switchForm(x, newPflApplication(false));
      return undefined;
    },
  };
}

function paymentPage(section: string, step: number): Page {
  return {
    key: "payment",
    aspx: ASPX.payment,
    title: "Benefit Payment Options",
    step,
    buttons: { backLabel: "Previous" },
    load: (x) => ({ paymentOption: x.app.paymentOption, debitDisclosure: x.app.debitDisclosure ? "on" : "" }),
    view: ({ values, errors }) => (
      <div class="pfl-payment">
        <h2>{section} – Select Your Option</h2>
        <p>If you're eligible for benefits, you have three options to receive your benefit payments.</p>
        <RadioQ name="paymentOption" label="Select your payment option:" required options={PAYMENT_OPTIONS} values={values} errors={errors} />
        <CheckQ name="debitDisclosure" values={values} errors={errors}>
          I have reviewed the <ExternalLink url={LINKS.debitCard}>Debit Card Fees and Disclosures</ExternalLink>.
        </CheckQ>
        <p>
          Gather your bank routing and account numbers and select <strong>Next</strong> to continue.
        </p>
      </div>
    ),
    save: (x, chk) => {
      const option = chk.oneOf("paymentOption", field(x.c, "paymentOption"), codes(PAYMENT_OPTIONS), "Payment option") as PaymentOption | undefined;
      const disclosure = checked(x.c, "debitDisclosure");
      // INFERRED: the disclosure box is required only for Debit Card.
      if (option === "debit_card" && !disclosure) chk.add("debitDisclosure", "You must review the Debit Card Fees and Disclosures to select Debit Card.");
      if (writable(x, chk, "paymentOption")) x.app.paymentOption = option;
      x.app.debitDisclosure = disclosure;
      if (x.app.paymentOption !== "direct_deposit") x.app.bank = undefined;
    },
  };
}

function bankPage(step: number): Page {
  return {
    key: "bank",
    // Hosted by the payment processor, not by SDI Online: see views/money-network.tsx.
    hosted: true,
    aspx: ASPX.bank,
    title: "Enter Your Banking Information",
    step,
    skip: (x) => x.app.paymentOption !== "direct_deposit",
    buttons: false,
    requiredNote: false,
    load: (x) => ({
      routingNumber: x.app.bank?.routingNumber,
      accountNumber: x.app.bank?.accountNumber,
      confirmAccountNumber: x.app.bank?.confirmAccountNumber,
      accountType: x.app.bank?.accountType,
      termsAccepted: x.app.bank?.termsAccepted ? "on" : "",
    }),
    view: ({ profile, values, errors }) => <BankingForm firstName={profile.firstName} lastName={profile.lastName} values={values} errors={errors} />,
    save: (x, chk) => {
      const c = x.c;
      const routing = field(c, "routingNumber");
      const account = field(c, "accountNumber");
      const confirm = field(c, "confirmAccountNumber");
      if (!routing) chk.add("routingNumber", "Routing Number is required.");
      else if (!/^\d{9}$/.test(routing)) chk.add("routingNumber", "Routing number must be 9 digits.");
      else if (!isRoutingNumber(routing)) chk.add("routingNumber", "Routing Number is not a valid bank routing number. Check the number and try again.");
      if (!account) chk.add("accountNumber", "Account Number is required.");
      else if (!/^\d{5,17}$/.test(account)) chk.add("accountNumber", "Account number must be 5-17 digits.");
      if (!confirm) chk.add("confirmAccountNumber", "Confirm Account Number is required.");
      else if (confirm !== account) chk.add("confirmAccountNumber", "Confirm Account Number must match Account Number.");
      const type = chk.oneOf("accountType", field(c, "accountType"), codes(ACCOUNT_TYPES), "Account Type") as "Checking" | "Savings" | undefined;
      const terms = checked(c, "termsAccepted");
      if (!terms) chk.add("termsAccepted", "You must read and agree to the terms of use and disclosures.");
      const bank = { ...x.app.bank } as NonNullable<App["bank"]>;
      if (writable(x, chk, "routingNumber")) bank.routingNumber = routing;
      if (writable(x, chk, "accountNumber")) bank.accountNumber = account;
      if (writable(x, chk, "confirmAccountNumber")) bank.confirmAccountNumber = confirm;
      if (writable(x, chk, "accountType")) bank.accountType = type as "Checking" | "Savings";
      bank.termsAccepted = terms;
      x.app.bank = bank;
    },
  };
}

/* ------------------------------------------------------------------ */
/* Fresh bonding claim (DE 2501F)                                      */
/* ------------------------------------------------------------------ */

const PROOF_LIST = [
  "Child's Birth Certificate",
  "Official letter from foster care agency",
  "Child's Hospital Birth Certificate",
  "Adoptive Placement Agreement, AD-907",
  "Declaration of Paternity, CS-909",
  "Independent Adoption Placement Agreement, AD-924",
  "Agency - Foster Parents Agreement, SOC - 156 page 3 only",
  "Other evidence of relationship",
];

/** A heading inside the long text pages: bold capitals at body size, as the tutorial shows them. */
const TextHeading: FC<{ children?: Child }> = ({ children }) => (
  <p class="text-heading">
    <strong>{children}</strong>
  </p>
);

// The wording of this page is copied from the tutorial pictures of it (pages 10 and 11 of the bonding tutorial).
const beforeYouStartFresh: Page = {
  key: "before-you-start",
  aspx: ASPX.beforeYouStart,
  title: "Information for Before You Start and After You File",
  step: 0,
  requiredNote: false,
  buttons: { back: false, draft: false },
  view: () => (
    <div class="pfl-before-you-start">
      <h2>Before you Start: Information you need to apply for Paid Family Leave (PFL) Initial Claim Form for Bonding (DE 2501F)</h2>
      <p>PFL will use information provided in your EDD online profile, including:</p>
      <ul>
        <li>
          Your name (including other names under which you have worked), date of birth, gender, preferred language, and Social Security account number.
        </li>
        <li>Your mailing address (including ZIP code) and telephone number (including area code).</li>
        <li>The last date you worked for any employer.</li>
        <li>Your occupation.</li>
        <li>
          The name, mailing address and telephone number of your last employer or employers. (Be specific about the spelling of the employer's name and
          make sure the mailing address is correct. An incorrect address may delay benefit payments.)
        </li>
        <li>Any period you returned to work or will continue to work during your period of PFL.</li>
        <li>The reason why you have reduced work hours or stopped working.</li>
        <li>
          Information concerning the new minor child with whom you are bonding, including: your relationship to the child, the date of foster care or
          adoption placement, and the Social Security number (if available), date of birth, name, gender, and residence address of the child.
        </li>
        <li>
          Information if you are receiving, or expect to receive, any payments from your employer(s), including: the type of payment received, such as
          but not limited to sick leave, vacation, wage continuation, military, commissions, earnings from part-time or modified duty, residuals,
          bonuses, and holiday pay. Failure to report any payment could result in an overpayment, penalties, and a false statement disqualification.
        </li>
        <li>Whether you have claimed or plan to claim workers' compensation benefits for any portion of the period covered by this claim.</li>
        <li>
          Whether you were in custody of law enforcement authorities because you were convicted of violating law or ordinance at any time during PFL.
        </li>
        <li>
          The date you want your PFL bonding claim to begin. (See the PFL Benefit Amounts for more information regarding how the starting date of your
          claim may impact on your benefit amount.)
        </li>
      </ul>
      <TextHeading>PROOF OF RELATIONSHIP FOR BONDING</TextHeading>
      <p>
        To be eligible for PFL benefits to bond with a new minor child you will also need to submit one of the documents listed below to provide proof
        of your relationship to the child. ONLY send copies of these documents:
      </p>
      <ul>
        {PROOF_LIST.map((item) => (
          <li>{item}</li>
        ))}
      </ul>
      <p>You will be shown how to submit the proof of relationship document once you have filed your PFL claim.</p>
      <BeforeYouStartRest />
    </div>
  ),
};

/** The second half of the bonding form's page, from BENEFIT AMOUNT down. */
const BeforeYouStartRest: FC = () => (
  <>
    <TextHeading>BENEFIT AMOUNT</TextHeading>
    <p>
      Your weekly benefit amount will be determined by using the highest quarter of your wages in your base period. Refer to the DI and PFL Weekly
      Benefits Chart for further information.
    </p>
    <TextHeading>FILING A DRAFT</TextHeading>
    <p>
      If you begin the on-line process to submit an Initial Claim Form for Bonding, DE 2501F, you may save your progress as a draft, to complete at a
      later date. Your draft copy will be maintained for thirty (30) calendar days. After that thirty (30) day period the draft will be deleted and you
      will be required to begin a new application. All available information will be considered before paying or disqualifying your claim. Benefits
      will be paid only for the days to which you are eligible. If payment of benefits is denied or reduced, you will receive a written notice stating
      the reason.
    </p>
    <h2>After You Have Filed Your Application</h2>
    <TextHeading>WHEN YOUR CLAIM IS RECEIVED</TextHeading>
    <p>
      When you have successfully transmitted an electronic bonding claim, the PFL office will notify you of your weekly benefit amount and request any
      additional information needed to determine your eligibility. If you meet all eligible requirements, a payment will be issued to you from a
      central payment center. The majority of claims are processed and payments issued within fourteen (14) days of receipt of a correctly completed
      claim.
    </p>
    <p>
      Note: It may be necessary to send some documents via US Postal Service. This includes Paid Family Leave (PFL) payments and PFL claim-related
      forms.
    </p>
    <p>When contacting PFL through the mail, include your name and Social Security number on all correspondence.</p>
    <TextHeading>YOUR RIGHTS</TextHeading>
    <p>
      Information about your claim will be kept confidential, except for the purposes allowed by law. California Civil Code, section 1798.34, gives
      you the right to inspect any personal records maintained about you by EDD. Section 1798.35 permits you to request that the record be corrected
      if you believe it is not accurate, relevant, timely, or complete. Certain types of information that would generally be considered personal are
      exempt from disclosure to you: medical or psychological records where knowledge of the contents might be harmful to the subject (Civil Code,
      section 1798.40); records of active criminal, civil, or administrative investigations (Civil Code, section 1798.40).
    </p>
    <p>
      If you are denied access to records which you believe you have a right to inspect or if your request to amend your records is refused, you may
      file an appeal with the PFL office. You may request a copy of your file by calling the PFL office.
    </p>
    <p>
      You also have the right to appeal any disqualification, overpayment, or penalty. Specific instructions on how to appeal will be provided on any
      appealable document you receive.
    </p>
    <TextHeading>SPECIAL CIRCUMSTANCES RELATING TO YOUR PAID FAMILY LEAVE CLAIM</TextHeading>
    <p>Child Support Obligations: Questions should be directed to the Department of Child Support Services at 1-866-249-0773.</p>
    <p>
      Spousal or Parental Support Obligations: Questions should be directed to the District Attorney's office administering the court order.
    </p>
    <p>
      Death of Claimant: If a person receiving PFL benefits dies, an heir or legal representative should report the death to PFL. Benefits are payable
      through date of death, if otherwise eligible.
    </p>
    <p>
      Death of Care or Bonding Recipient: If the child with whom you are bonding dies, report the death to PFL. Benefits are payable through the date of
      death, if otherwise eligible.
    </p>
    <p>
      Job Benefits and Protection Programs: Family and Medical Leave Act (FMLA) and California Family Rights Act (CFRA) offer job protected leave to
      “eligible” employees for certain family and medical reasons. Contact FMLA at 1-866-487-9243 or the Department of Labor Web site:
    </p>
    <p>
      <ExternalLink url={LINKS.fmla}>{LINKS.fmla}</ExternalLink> or CFRA at 1-800-884-1684 or the Department of Fair Employment and Housing Web site:
    </p>
    <p>
      <ExternalLink url={LINKS.dfeh}>{LINKS.dfeh}</ExternalLink> for additional information on these programs.
    </p>
    <p>
      Phone Number Link
      <br />
      <ExternalLink url={LINKS.contactByPhone}>{LINKS.contactByPhone}</ExternalLink>
    </p>
    <p>
      Frequently Asked Questions Link
      <br />
      <ExternalLink url={LINKS.faq}>{LINKS.faq}</ExternalLink>
    </p>
  </>
);

// Copied from the picture, "withhold of a material fact" included.
const INSTRUCTIONS_AGREEMENT =
  "I have read and understand the instructions above. I understand that failure to supply any or all information may cause delay in issuing benefit payments or may cause a denial of benefits. If I make any false statement or misrepresentation or knowingly withhold of a material fact to obtain or increase any benefit or payment, EDD will disqualify me from receiving benefits and/or services and may initiate criminal prosecution against me.";

function saveESignature(x: X, chk: Checker): void {
  const ok = checked(x.c, "eSignature");
  if (!ok) chk.add("eSignature", "You must check the box to show you have read and understand the instructions.");
  x.app.eSignature = ok;
}

// The wording of this page is copied from the tutorial pictures of it (page 12 of the bonding tutorial).
const instructionsFresh: Page = {
  key: "instructions",
  aspx: ASPX.instructions,
  title: "Applying for Paid Family Leave (PFL) Initial Claim Form for Bonding",
  step: 0,
  buttons: { backLabel: "Previous", draft: false },
  load: (x) => ({ eSignature: x.app.eSignature ? "on" : "" }),
  view: ({ values, errors }) => (
    <div class="pfl-instructions">
      <h2>Applying for Paid Family Leave (PFL) Initial Claim Form for Bonding (DE 2501F)</h2>
      <p>
        Please read these instructions and information before completing the electronic Claim for Paid Family Leave (PFL) Benefits (DE 2501F). Do not
        complete this claim form if you are insured by a Voluntary Plan maintained by your employer. (Ask your employer for the proper forms.)
      </p>
      <p>
        The Paid Family Leave (PFL) program provides affordable, worker-funded benefits to eligible workers suffering a full or partial loss of wages
        due to the need to care for a seriously ill family member, to bond with a new child or assist with matters related to a family member’s
        military deployment to a foreign country.
      </p>
      <p>
        The California State Paid Family Leave Program is a recipient of state funds obtained from SDI deductions on wages received by employees of
        employers in the State of California. The PFL Program is an equal opportunity employer/program, and is in compliance with section 504 of the
        Rehabilitation Act and the Americans with Disabilities Act (ADA).
      </p>
      <p class="before-bonding">
        If you need this form in an alternate format (e.g., Braille) or if you do not understand this form or any form provided by PFL, call us at{" "}
        {PFL_PHONE}. TYY access (for individuals with disabilities requesting auxiliary aids and service only) to PFL is provided at 1-800-445-1312.
        You may also contact PFL on the Internet at <ExternalLink url={LINKS.pflOld}>{LINKS.pflOld}</ExternalLink>.
      </p>
      <TextHeading>BONDING CLAIMS:</TextHeading>
      <p>
        If the purpose of your family leave is to bond with your new child, you may file a claim now. You are required to provide a "Bonding
        Certification" and submit a copy of one of the documents listed, which provides proof of your relationship to the child.
      </p>
      <p class="step-1">
        (A) When submitting you should carefully decide the date you want your claim to begin. (See{" "}
        <ExternalLink url={LINKS.benefitAmounts}>Calculating Paid Family Leave Benefit Payment Amounts</ExternalLink> for more information.)
      </p>
      <p class="step-1">
        (B) Call {PFL_PHONE} for required forms and instructions if:
        <span class="step-2">1. A disability prevents you from completing the claim form and you need to designate a representative to sign for you.</span>
        <span class="step-2">
          2. You are an authorized representative filing for benefits on behalf of a physically or mentally incapacitated care provider/care recipient
          or a deceased care provider/care recipient.
        </span>
      </p>
      <p>
        Do NOT submit an electronic PFL Claim for bonding if the purpose of your family leave is to care for a seriously ill family member. Follow these
        instructions to file for a Paid Family Leave Care application.
      </p>
      <p class="step-1">
        1. Select New Claim.
        <br />
        2. Choose Paid Family Leave Care.
      </p>
      <TextHeading>BASIC ELIGIBILITY:</TextHeading>
      <p>PFL benefits for bonding with a new child can be paid only after you meet all of the following requirements:</p>
      <ul>
        <li>You must be unable to do your regular or customary work due to the need to bond.</li>
        <li>You must be employed or actively looking for work at the time your family leave begins.</li>
        <li>You must have lost wages because you were bonding with a new child or, if unemployed, you must have been actively looking for work.</li>
        <li>You must have earned at least $300 from which State Disability Insurance (SDI) deductions were withheld during a previous period.</li>
        <li>You must have completed and submitted a claim form within 41 days of the first day of your family leave or you may lose benefits.</li>
        <li>You must take your family leave within 12 months of the birth, adoption, or foster care placement of the child.</li>
        <li>The new child must be your biological child, adopted child, foster child, or the minor child of your new spouse or registered domestic partner.</li>
      </ul>
      <TextHeading>INELIGIBILITY:</TextHeading>
      <p>
        You may apply for benefits even if you are not sure you are eligible. If you are found to be ineligible for all or part of a period claimed, you
        will be notified of the ineligible period and the reason(s) why you were not eligible. Below are some reasons why you may not be eligible for
        benefits:
      </p>
      <ul>
        <li>If you are claiming or receiving Unemployment Insurance or Disability Insurance (DI) benefits.</li>
        <li>If you are receiving workers' compensation benefits at a weekly rate equal to or greater than the PFL rate.</li>
        <li>If you are in custody of law enforcement authorities because you were convicted of violating law or ordinance.</li>
      </ul>
      <TextHeading>FRAUD:</TextHeading>
      <p>
        Under sections 1143, 2101, 2116, 2122 and 3305 of the California Unemployment Insurance Code, it is a violation to willfully make a false
        statement or knowingly conceal a material fact in order to obtain the payment of any benefits, such violation being punishable by imprisonment
        and/or by a fine not exceeding $20,000 or both. To detect and discourage fraud, the EDD continually monitors claim payments, vigorously
        investigates suspicious activity, and will seek restitution and conviction through prosecution.
      </p>
      <TextHeading>YOUR RESPONSIBILITIES:</TextHeading>
      <p>File your claim and other forms completely, accurately, and in a timely manner.</p>
      <p>
        Read these instructions and all other forms you receive from PFL carefully. Include your name and Social Security number on all correspondence.
        If you are not sure what is required, contact the PFL Office.
      </p>
      {/* The pictures skip the lines between the paragraph above and "If you are eligible for further benefits": this heading is a guess. */}
      <p class="payment-of-benefits">
        <strong>PAYMENT OF BENEFITS:</strong> If you are eligible for further benefits, additional payments will either be sent automatically or in
        response to your submitted certification, whichever is appropriate to your claim. You will be paid 1/7 of your weekly benefit amount for each
        calendar day you are eligible unless benefits are reduced for some reason. (See{" "}
        <ExternalLink url={LINKS.benefitAmounts}>Calculating Paid Family Leave Benefit Payment Amounts</ExternalLink> for more information.)
      </p>
      <p>
        <strong>TAXABILITY OF BENEFITS:</strong> Paid Family Leave benefits are subject to federal income taxes and will be reported to the Internal
        Revenue Service. Each person receiving PFL benefits will receive a 1099G form to include with his/her federal income tax return. PFL benefits
        are not subject to California income taxes.
      </p>
      <p>
        <strong>OVERPAYMENT:</strong> An overpayment results when you receive PFL benefits you were not eligible to receive. Once PFL determines that you
        were overpaid, the PFL office will contact you to explain the reason for your overpayment. It is important that you complete and return all
        information requests, as there are some instances when an overpayment can be waived. If it is determined that you were overpaid and the
        overpayment cannot be waived, you must repay this money. Benefit payments issued after an overpayment is established may be reduced by 25 to
        100 percent to collect your payment. You will receive a “Notice of Overpayment Offset” if a reduction is taken for a DI, PFL, or Unemployment
        Insurance (UI) overpayment.
      </p>
      <p>
        <strong>DISQUALIFICATION:</strong> All available information will be considered before paying or disqualifying your claim. Benefits will be paid
        only for the days for which you are eligible. If payment of benefits is denied or reduced for any period, you will receive a written notice
        stating the reason for the disqualification or reduction.
      </p>
      <p>
        If you deliberately report incorrect information, willfully omit or withhold information, a false statement disqualification of up to 92 days
        may be assessed. In addition, any resulting overpayment may be increased by a 30 percent penalty. This penalty can apply to benefits you
        received but were not entitled to, even if the payment has not been cashed.
      </p>
      <CheckQ name="eSignature" required values={values} errors={errors}>
        {INSTRUCTIONS_AGREEMENT}
      </CheckQ>
    </div>
  ),
  save: saveESignature,
};

/* ---------- Step 1 ---------- */

function readOtherNames(text: string): App["otherNames"] {
  return text
    .split(/[,;]/)
    .map((s) => s.trim())
    .filter(Boolean)
    .map((entry) => {
      const words = entry.split(/\s+/);
      return words.length === 1 ? { lastName: words[0] } : { firstName: words.slice(0, -1).join(" "), lastName: words[words.length - 1] };
    });
}

const personalPage: Page = {
  key: "personal",
  aspx: "PFLPersonalInformation.aspx",
  title: "Personal Information",
  step: 1,
  // The tutorial shows this page without the required-field note.
  requiredNote: false,
  buttons: { backLabel: "Previous" },
  load: (x) => ({ otherNames: x.app.otherNames.map((n) => [n.firstName, n.lastName].filter(Boolean).join(" ")).join(", ") }),
  view: ({ profile: p, values, errors }) => (
    // One grey box, two answers to a row, with the Other Names box in the row of the name, as the tutorial shows it.
    <div class="pfl-personal">
    <Panel id="pnlPersonalInformation" heading="Verify Your Personal Information">
      <p>
        If your personal information has changed, select <strong>Save as Draft</strong>, then select <strong>Profile</strong> from the main menu to
        update your information before completing this form.
      </p>
      <CellRow>
        <ReadOnlyCell name="ssn" label="Social Security Number:">
          XXX-XX-XXXX
        </ReadOnlyCell>
        <ReadOnlyCell name="eddcan" label="EDD Customer Account Number:">
          {p.eddcan}
        </ReadOnlyCell>
      </CellRow>
      <CellRow>
        <ReadOnlyCell name="fullName" label="Full Name:">
          {fullName(p)}
        </ReadOnlyCell>
        <TextCell name="otherNames" label="Other Names (if any, under which you have worked):" values={values} errors={errors} maxlength={100} />
      </CellRow>
      <CellRow>
        <ReadOnlyCell name="dob" label="Date of Birth:">
          XX-XX-XXXX
        </ReadOnlyCell>
        <ReadOnlyCell name="gender" label="Gender:">
          {p.genderIdentity}
        </ReadOnlyCell>
      </CellRow>
      <CellRow>
        <ReadOnlyCell name="mailingAddress" label="Mailing Address:">
          {lines([...addressLines(p.mailingAddress), ...(p.mailingAddress.country === "United States" ? ["United States"] : [])].join("\n"))}
        </ReadOnlyCell>
        <ReadOnlyCell name="phone" label="Phone Number:">
          {p.phones[0] ? formatPhone(p.phones[0].number) : ""}
        </ReadOnlyCell>
      </CellRow>
      <CellRow>
        <ReadOnlyCell name="language" label="Preferred Language:">
          {p.spokenLanguage}
        </ReadOnlyCell>
      </CellRow>
    </Panel>
    </div>
  ),
  save: (x, chk) => {
    const text = chk.text("otherNames", field(x.c, "otherNames"), "Other Names", {
      max: 100,
      pattern: /^[A-Za-z][A-Za-z .,;'-]*$/,
      patternHint: "can only contain letters, spaces, hyphens, apostrophes, periods and commas",
    });
    if (writable(x, chk, "otherNames")) x.app.otherNames = text ? readOtherNames(text) : [];
  },
};

/* ---------- Step 2: employment and the employer ---------- */

/** The employer fields of the page, by plain name. */
const EMPLOYER_FIELDS = ["employerName", ...ADDRESS_FIELDS.map((n) => `employer${n}`), "employerPhone", "employerPhoneExt", "employerPhoneInternational"];

/** What was typed about the employer while it is not complete enough to go on the application. */
const employerNotes = (x: X) => x.draft.work.pflEmployer as Values | undefined;

const addressKey = (a: Address) => [a.country, a.line1, a.line2 ?? "", a.city, a.state, a.zip].join("|");

function employerValues(e: ClaimEmployer): Values {
  return {
    employerName: e.name,
    ...addressFieldValues("employer", e.address),
    employerPhone: e.phone,
    employerPhoneExt: e.phoneExt,
    employerPhoneInternational: e.phoneInternational ? "on" : "",
  };
}

function saveEmployment(x: X, chk: Checker): void {
  const c = x.c;
  const app = x.app;
  const occupation = chk.text("occupation", field(c, "occupation"), "Occupation", { required: true, max: 50, pattern: /^[A-Za-z0-9][A-Za-z0-9 .,&'/-]*$/ });
  const stateGov = chk.yesNo("stateGovWorker", field(c, "stateGovWorker"), ask("Are you a state government employee?"));
  const unit =
    field(c, "stateGovWorker") === "Y"
      ? chk.text("bargainingUnit", field(c, "bargainingUnit"), "Bargaining unit number", { max: 4, pattern: /^[A-Za-z0-9]+$/, patternHint: "can only contain letters and numbers" })
      : undefined;
  const share = chk.yesNo("shareWithEmployer", field(c, "shareWithEmployer"), ask("May we disclose benefit payment information to your employer(s)?"));
  const more = chk.yesNo("moreThanOneEmployer", field(c, "moreThanOneEmployer"), ask("Do you have more than one employer?"));
  const reason = chk.oneOf("whyStopped", field(c, "whyStopped"), codes(STOP_REASONS), "Reason for reducing work hours or stopping work");
  // The Other Reason box is greyed out, and posts nothing, unless Other is chosen: only then is it read and required.
  const other =
    field(c, "whyStopped") === "other" ? chk.text("whyStoppedOther", field(c, "whyStoppedOther"), "Other Reason", { required: true, max: 100 }) : undefined;
  if (writable(x, chk, "occupation")) app.occupation = occupation;
  if (writable(x, chk, "stateGovWorker")) app.stateGovWorker = stateGov;
  if (writable(x, chk, "bargainingUnit")) app.bargainingUnit = unit;
  if (writable(x, chk, "shareWithEmployer")) app.shareWithEmployer = share;
  if (writable(x, chk, "moreThanOneEmployer")) app.moreThanOneEmployer = more;
  if (writable(x, chk, "whyStopped")) app.whyStopped = reason;
  if (writable(x, chk, "whyStoppedOther")) app.whyStoppedOther = other;
}

/** The one employer of the page. It goes on the application whole, or not at all. */
function saveEmployer(x: X, chk: Checker): void {
  const c = x.c;
  const app = x.app;
  const name = chk.text("employerName", field(c, "employerName"), "Name of Employer", { required: true, max: 60 });
  const { type, address } = readAddressFields(c, chk, "employer", "Employer");
  const international = checked(c, "employerPhoneInternational");
  const phone = chk.phone("employerPhone", field(c, "employerPhone"), "Employer Phone Number", { international });
  const ext = chk.text("employerPhoneExt", field(c, "employerPhoneExt"), "Ext", { max: 6, pattern: /^\d+$/, patternHint: "must contain numbers only" });
  const sound = !EMPLOYER_FIELDS.some((n) => chk.errors[n]);
  if (sound && name && address) {
    const before = app.employers[0];
    app.employers = [
      {
        // A typed employer has no file number. The back office looks it up by name.
        name,
        addressType: type,
        address,
        phone,
        phoneExt: phone ? ext : undefined,
        phoneInternational: phone ? international : undefined,
        // This form asks one last day of work, on Additional Questions. Until then the employer carries today's date.
        lastDayWorked: app.lastDayWorked ?? x.today,
        addressStandardized: before && sameAddress(before.address, address) ? before.addressStandardized : undefined,
      },
    ];
    delete x.draft.work.pflEmployer;
    return;
  }
  // Not complete: keep each answer that passed its check so a draft shows it again, and take the employer off the application.
  const kept: Values = { ...(app.employers[0] ? employerValues(app.employers[0]) : employerNotes(x)) };
  for (const n of EMPLOYER_FIELDS) if (!chk.errors[n]) kept[n] = n === "employerPhoneInternational" ? (international ? "on" : "") : field(c, n);
  x.draft.work.pflEmployer = kept;
  app.employers = [];
  x.draft.completed = x.draft.completed.filter((k) => k !== "employment");
}

const employmentPage: Page = {
  key: "employment",
  aspx: "PFLEmploymentInformation.aspx",
  title: "Employment Information",
  step: 2,
  buttons: { backLabel: "Previous" },
  load: (x) => ({
    occupation: x.app.occupation,
    stateGovWorker: x.app.stateGovWorker,
    bargainingUnit: x.app.bargainingUnit,
    shareWithEmployer: x.app.shareWithEmployer,
    moreThanOneEmployer: x.app.moreThanOneEmployer,
    whyStopped: x.app.whyStopped,
    whyStoppedOther: x.app.whyStoppedOther,
    ...(x.app.employers[0] ? employerValues(x.app.employers[0]) : employerNotes(x)),
  }),
  view: ({ values, errors }) => {
    // The tutorial shows Other Reason greyed out while Other is not chosen. That choosing Other posts the page
    // back and the redraw opens the box is a guess: the pictures only show the greyed state.
    const other = answer(values, "whyStopped") === "other";
    return (
      <div id="main_pnlEmploymentInformation" class="pfl-employment">
        <h2>Your Employment Details</h2>
        <TextQ name="occupation" label="Occupation:" required values={values} errors={errors} maxlength={50} />
        <YesNoQ name="stateGovWorker" label="Are you a state government employee?" required values={values} errors={errors} />
        <TextQ name="bargainingUnit" label="If “Yes,” indicate bargaining unit number:" values={values} errors={errors} maxlength={4} size="tiny" />
        <YesNoQ name="shareWithEmployer" label="May we disclose benefit payment information to your employer(s)?" required values={values} errors={errors} />
        <YesNoQ name="moreThanOneEmployer" label="Do you have more than one employer?" required values={values} errors={errors} />
        <RadioQ name="whyStopped" label="Reason for reducing work hours or stopping work:" required options={STOP_REASONS} values={values} errors={errors} postBack />
        <TextQ name="whyStoppedOther" label="Other Reason:" values={other ? values : { ...values, whyStoppedOther: "" }} errors={errors} maxlength={100} disabled={!other} />
        <h2>Employer Information</h2>
        <p>Enter your current or most recent employer information.</p>
        <p>
          <strong>Note:</strong> An incorrect employer name or address can delay benefit payments.
        </p>
        <TextQ name="employerName" label="Name of Employer:" required values={values} errors={errors} maxlength={60} />
        <AddressFields prefix="employer" values={values} errors={errors} />
        <PhoneLineQ
          name="employerPhone"
          label="Employer Phone Number:"
          ext="employerPhoneExt"
          extLabel="Ext:"
          international={{ name: "employerPhoneInternational", label: "Check here if the phone number is international" }}
          values={values}
          errors={errors}
          maxlength={15}
        />
      </div>
    );
  },
  save: (x, chk) => {
    saveEmployment(x, chk);
    saveEmployer(x, chk);
  },
  next: (x) => {
    const e = x.app.employers[0];
    if (!e) return "employment";
    delete x.draft.work.pflSuggested;
    if (e.addressType === "US") {
      const suggested = standardizeAddress(e.address);
      if (sameAddress(e.address, suggested)) e.addressStandardized = true;
      // The claimant already said No to the USPS version of this very address: it stands as typed.
      else if (x.draft.work.pflDeclined === addressKey(e.address)) e.addressStandardized = false;
      else if (x.ep.faults.addressSuggestion) {
        x.draft.work.pflSuggested = suggested;
        return "employer-address";
      }
    }
    return undefined;
  },
};

/** The claimant took the USPS version of the address (or there is none to take): on to Additional Questions. */
function acceptAddress(x: X): string {
  const e = x.app.employers[0];
  const suggested = x.draft.work.pflSuggested as Address | undefined;
  if (!e) return "employment";
  if (suggested) {
    e.address = suggested;
    e.addressStandardized = true;
  }
  delete x.draft.work.pflSuggested;
  x.draft.page = "additional";
  return "additional";
}

const employerAddressPage: Page = {
  key: "employer-address",
  aspx: "PFLEmployerAddressValidation.aspx",
  title: "Employment Details",
  step: 2,
  sub: true,
  buttons: false,
  back: () => "employment",
  view: (x) => {
    const e = x.app.employers[0];
    const suggested = x.draft.work.pflSuggested as Address | undefined;
    if (!e || !suggested) {
      return (
        <>
          <p>
            <Label id="lblNoAddress">There is no employer address to verify.</Label>
          </p>
          <ButtonRow>
            <Button id="cmdBack" text="Previous" />
          </ButtonRow>
        </>
      );
    }
    return (
      <div id="main_pnlAddressValidation" class="address-validation pfl-address-validation">
        <h2>Address Validation</h2>
        <p>The address you have provided has been updated to meet USPS standards. Please verify the address is correct.</p>
        <h2>Entered Address</h2>
        <p class="address-block">
          <Label id="lblEnteredAddress">{validationLines(e.address)}</Label>
        </p>
        <h2>Updated Address</h2>
        <p class="address-block">
          <Label id="lblUpdatedAddress">{validationLines(suggested)}</Label>
        </p>
        <p>Would you like to proceed with the standardized address? Select 'Yes' to proceed or 'No' to return to correct the address.</p>
        <ButtonRow align="center">
          <Button id="cmdNo" text="No" />
          <Button id="cmdYes" text="Yes" />
        </ButtonRow>
      </div>
    );
  },
  // Pressing Enter posts the page with no button; Yes is the page's own way forward.
  next: acceptAddress,
  action: (action, x) => {
    const e = x.app.employers[0];
    if (!e) return "employment";
    if (action === "yes") return acceptAddress(x);
    if (action === "no") {
      // Back to the form. If the same address comes again it is kept as typed.
      x.draft.work.pflDeclined = addressKey(e.address);
      delete x.draft.work.pflSuggested;
      return "employment";
    }
    return undefined;
  },
};

/* ---------- Step 3: Section 7 - Additional Questions ---------- */

const additionalPage: Page = {
  key: "additional",
  aspx: "PFLAdditionalQuestions.aspx",
  title: "Additional Questions",
  step: 3,
  buttons: { backLabel: "Previous" },
  load: (x) => ({
    lastDayWorked: toDateInput(x.app.lastDayWorked),
    leaveStart: toDateInput(x.app.leaveStart),
    claimMaxWeeks: x.app.claimMaxWeeks,
    leaveEnd: toDateInput(x.app.leaveEnd),
    returnedDate: toDateInput(x.app.returnedDate),
    plannedReturnDate: toDateInput(x.app.plannedReturnDate),
    workWhileOnLeave: x.app.workWhileOnLeave,
    payTypes: x.app.payTypes ?? [],
    payOtherKind: x.app.payOtherKind,
    custody: x.app.custody,
    workersComp: x.app.workersComp,
  }),
  view: ({ values, errors }) => (
    <div class="pfl-additional">
      <h2>Section 7 - Additional Questions</h2>
      <DateQ name="lastDayWorked" label="Date you last worked:" required values={values} errors={errors} />
      <p>The date you want your Paid Family Leave claim to begin should not be before the child's date of birth (or the Date of foster care or adoption placement).</p>
      <DateQ name="leaveStart" label="Date you want your Paid Family Leave claim to begin:" required values={values} errors={errors} />
      <YesNoQ name="claimMaxWeeks" label="Do you want to claim the maximum amount of benefit weeks now?" required values={values} errors={errors} />
      <DateQ name="leaveEnd" label="If “No,” enter the date you want to be paid through:" values={values} errors={errors} />
      <DateQ name="returnedDate" label="Date you returned to work:" values={values} errors={errors} />
      <DateQ name="plannedReturnDate" label="Or date you plan to return to work:" values={values} errors={errors} />
      <YesNoQ name="workWhileOnLeave" label="Will you work at any time during your family leave?" required values={values} errors={errors} />
      <Question
        name="payTypes"
        label="If you will receive any type of pay from your employer(s) during your family leave, indicate type of pay:"
        errors={errors}
      >
        <CheckGroup name="payTypes" options={PFL_PAY_TYPES} values={values} />
      </Question>
      <SelectQ name="payOtherKind" label={`Specify if "Other type of pay":`} options={OTHER_PAY_KINDS} values={values} errors={errors} />
      <YesNoQ
        name="custody"
        label="At any time during your Paid Family Leave, were you in the custody of law enforcement authorities because you were convicted of violating a law or ordinance?"
        required
        values={values}
        errors={errors}
      />
      <YesNoQ
        name="workersComp"
        label="Have you claimed or do you plan to claim Workers' Compensation Benefits for any portion of the period covered by this claim?"
        required
        values={values}
        errors={errors}
      />
    </div>
  ),
  save: (x, chk) => {
    const c = x.c;
    const app = x.app;
    const start = chk.date("leaveStart", field(c, "leaveStart"), "Date you want your Paid Family Leave claim to begin", { required: true, notFuture: true });
    const startPhrase: [CalDate | undefined, string] = [start, `${START_PHRASE} (${showDate(start)})`];
    if (start) {
      const event = bondingEvent(app);
      if (app.relationship) checkBondingWindow(chk, "leaveStart", start, event.date, event.what);
    }
    const last = chk.date("lastDayWorked", field(c, "lastDayWorked"), "Date you last worked", { required: true, notFuture: true, notAfter: startPhrase });
    const max = chk.yesNo("claimMaxWeeks", field(c, "claimMaxWeeks"), ask("Do you want to claim the maximum amount of benefit weeks now?"));
    const end =
      field(c, "claimMaxWeeks") === "N"
        ? chk.date("leaveEnd", field(c, "leaveEnd"), "Date you want to be paid through", { required: true, notBefore: startPhrase })
        : undefined;
    const returned = chk.date("returnedDate", field(c, "returnedDate"), "Date you returned to work", { notFuture: true, notBefore: startPhrase });
    const planned = chk.date("plannedReturnDate", field(c, "plannedReturnDate"), "Date you plan to return to work", { notBefore: startPhrase });
    const work = chk.yesNo("workWhileOnLeave", field(c, "workWhileOnLeave"), ask("Will you work at any time during your family leave?"));
    const payTypes = fields(c, "payTypes").filter((t) => codes(PFL_PAY_TYPES).includes(t));
    const otherKind = payTypes.includes("other")
      ? chk.oneOf("payOtherKind", field(c, "payOtherKind"), codes(OTHER_PAY_KINDS), `Specify if "Other type of pay"`)
      : undefined;
    const custody = chk.yesNo(
      "custody",
      field(c, "custody"),
      ask("At any time during your Paid Family Leave, were you in the custody of law enforcement authorities because you were convicted of violating a law or ordinance?"),
    );
    const wc = chk.yesNo(
      "workersComp",
      field(c, "workersComp"),
      ask("Have you claimed or do you plan to claim Workers' Compensation Benefits for any portion of the period covered by this claim?"),
    );

    if (writable(x, chk, "leaveStart")) {
      app.leaveStart = start;
      // The online form asks one start date; it is both the leave start and the claim start.
      app.claimStart = start;
      app.differentStart = start ? "N" : undefined;
    }
    if (writable(x, chk, "lastDayWorked")) app.lastDayWorked = last;
    // The form asks one last day of work: it is the employer's too.
    if (last) for (const e of app.employers) e.lastDayWorked = last;
    if (writable(x, chk, "claimMaxWeeks")) app.claimMaxWeeks = max;
    if (field(c, "claimMaxWeeks") !== "N") app.leaveEnd = undefined;
    else if (writable(x, chk, "leaveEnd")) app.leaveEnd = end;
    if (writable(x, chk, "returnedDate")) {
      app.returnedDate = returned;
      app.returnedToWork = returned ? "Y" : "N";
    }
    if (writable(x, chk, "plannedReturnDate")) app.plannedReturnDate = planned;
    if (writable(x, chk, "workWhileOnLeave")) app.workWhileOnLeave = work;
    app.payTypes = payTypes;
    app.payFromEmployer = payTypes.length > 0 ? "Y" : "N";
    if (!payTypes.includes("other")) app.payOtherKind = undefined;
    else if (writable(x, chk, "payOtherKind")) app.payOtherKind = otherKind;
    if (writable(x, chk, "custody")) app.custody = custody;
    if (writable(x, chk, "workersComp")) app.workersComp = wc;
  },
};

/* ---------- Step 4: Bonding Certification ---------- */

const certificationPage: Page = {
  key: "certification",
  aspx: "PFLBondingCertification.aspx",
  title: "Bonding Certification",
  step: 4,
  buttons: { backLabel: "Previous" },
  load: (x) => {
    const ch = x.app.child;
    const w = x.app.placementWorker;
    return {
      relationship: x.app.relationship,
      placementDate: toDateInput(x.app.placementDate),
      childSsn: ch.ssn,
      childFirstName: ch.firstName,
      childMiddleInitial: ch.middleInitial,
      childLastName: ch.lastName,
      childSuffix: ch.suffix,
      childDob: toDateInput(ch.dob),
      childGender: ch.gender,
      childAddressDifferent: ch.sameAddress === "Y" ? "N" : ch.sameAddress === "N" ? "Y" : undefined,
      placementWorkerName: w?.name,
      placementWorkerEmail: w?.email,
      placementWorkerPhone: w?.phone,
      placementWorkerPhoneExt: w?.phoneExt,
    };
  },
  view: ({ values, errors }) => {
    // Section 4 asks about the placement worker for a foster child and about the child for everyone else.
    const foster = answer(values, "relationship") === "foster";
    return (
      <div class="pfl-certification">
        <h2>Section 3 - Personal Information</h2>
        <SelectQ name="relationship" label="Child relationship:" required options={CHILD_RELATIONSHIPS} values={values} errors={errors} postBack />
        <DateQ name="placementDate" label="If you select foster care, adoption or guardianship, please provide the date of placement:" values={values} errors={errors} />
        {foster ? (
          <div id="main_pnlFosterCare">
            <h2>Section 4 - Foster Care Bonding</h2>
            <TextQ name="placementWorkerName" label="Placement Worker First and Last Name:" values={values} errors={errors} maxlength={60} />
            <TextQ name="placementWorkerEmail" label="Placement Worker Email:" values={values} errors={errors} maxlength={80} />
            <PhoneLineQ name="placementWorkerPhone" label="Placement Worker Phone Number:" ext="placementWorkerPhoneExt" extLabel="Ext:" values={values} errors={errors} maxlength={10} />
          </div>
        ) : (
          <div id="main_pnlChild">
            <h2>Section 4 - Child's Legal Name and Information</h2>
            <TextQ name="childSsn" label="Child's Social Security Number (if available):" placeholder="(Do not enter dashes)" values={values} errors={errors} maxlength={9} size="short" />
            <TextQ name="childFirstName" label="Child's First Name:" required values={values} errors={errors} maxlength={30} />
            <TextQ name="childMiddleInitial" label="Middle Initial:" values={values} errors={errors} maxlength={1} size="tiny" />
            <TextQ name="childLastName" label="Last Name:" required values={values} errors={errors} maxlength={30} />
            <TextQ name="childSuffix" label="Suffix:" values={values} errors={errors} maxlength={4} />
            <DateQ name="childDob" label="Date of Birth:" required values={values} errors={errors} />
            <RadioQ name="childGender" label="Child's Gender:" required options={GENDERS} values={values} errors={errors} inline />
            <YesNoQ name="childAddressDifferent" label="Is child's residence address different from your residence address?" required values={values} errors={errors} />
          </div>
        )}
      </div>
    );
  },
  save: (x, chk) => {
    const c = x.c;
    const app = x.app;
    const rel = chk.oneOf("relationship", field(c, "relationship"), codes(CHILD_RELATIONSHIPS), "Child relationship");
    const relRaw = field(c, "relationship");
    const foster = relRaw === "foster";
    const usesPlacement = !(relRaw === "biological" || relRaw === "stepchild");
    const placement = usesPlacement
      ? chk.date("placementDate", field(c, "placementDate"), "Date of placement", { required: relRaw === "adopted" || foster, notFuture: true })
      : undefined;

    if (writable(x, chk, "relationship")) {
      app.relationship = rel;
      app.bondingType = rel === "adopted" ? "adopted" : rel === "foster" ? "foster" : rel ? "newborn" : undefined;
      if (app.proofType && !(PROOF_TYPES[rel ?? "other"] ?? []).some((o) => o[0] === app.proofType)) app.proofType = undefined;
    }
    if (!usesPlacement) app.placementDate = undefined;
    else if (writable(x, chk, "placementDate")) app.placementDate = placement;

    if (foster) {
      const name = chk.text("placementWorkerName", field(c, "placementWorkerName"), "Placement Worker First and Last Name", { max: 60, pattern: NAME_PATTERN, patternHint: NAME_HINT });
      const email = chk.text("placementWorkerEmail", field(c, "placementWorkerEmail"), "Placement Worker Email", {
        max: 80,
        pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
        patternHint: "must be a valid email address",
      });
      const phone = chk.phone("placementWorkerPhone", field(c, "placementWorkerPhone"), "Placement Worker Phone Number");
      const ext = chk.text("placementWorkerPhoneExt", field(c, "placementWorkerPhoneExt"), "Ext", { max: 6, pattern: /^\d+$/, patternHint: "must contain numbers only" });
      const w = { ...app.placementWorker };
      if (writable(x, chk, "placementWorkerName")) w.name = name;
      if (writable(x, chk, "placementWorkerEmail")) w.email = email;
      if (writable(x, chk, "placementWorkerPhone")) w.phone = phone;
      if (writable(x, chk, "placementWorkerPhoneExt")) w.phoneExt = ext;
      app.placementWorker = w;
      // The foster form does not collect the child's details.
      app.child = {};
    } else {
      const ssn = chk.ssn("childSsn", field(c, "childSsn"), "Child's Social Security Number");
      const first = chk.text("childFirstName", field(c, "childFirstName"), "Child's First Name", { required: true, max: 30, pattern: NAME_PATTERN, patternHint: NAME_HINT });
      const mi = chk.text("childMiddleInitial", field(c, "childMiddleInitial"), "Middle Initial", { max: 1, pattern: /^[A-Za-z]$/, patternHint: "must be a letter" });
      const last = chk.text("childLastName", field(c, "childLastName"), "Last Name", { required: true, max: 30, pattern: NAME_PATTERN, patternHint: NAME_HINT });
      const suffix = chk.text("childSuffix", field(c, "childSuffix"), "Suffix", { max: 4, pattern: /^[A-Za-z.]+$/, patternHint: "can only contain letters and periods" });
      const dob = chk.date("childDob", field(c, "childDob"), "Date of Birth", { required: true, notFuture: true });
      const gender = chk.oneOf("childGender", field(c, "childGender"), codes(GENDERS), "Child's Gender");
      const different = chk.yesNo("childAddressDifferent", field(c, "childAddressDifferent"), ask("Is child's residence address different from your residence address?"));
      const ch = { ...app.child };
      if (writable(x, chk, "childSsn")) ch.ssn = ssn;
      if (writable(x, chk, "childFirstName")) ch.firstName = first;
      if (writable(x, chk, "childMiddleInitial")) ch.middleInitial = mi?.toUpperCase();
      if (writable(x, chk, "childLastName")) ch.lastName = last;
      if (writable(x, chk, "childSuffix")) ch.suffix = suffix;
      if (writable(x, chk, "childDob")) ch.dob = dob;
      if (writable(x, chk, "childGender")) ch.gender = gender;
      if (writable(x, chk, "childAddressDifferent")) ch.sameAddress = different === "Y" ? "N" : different === "N" ? "Y" : undefined;
      if (ch.sameAddress !== "N") ch.address = undefined;
      app.child = ch;
      app.placementWorker = undefined;
    }

    // Leave start (Section 7) against the birth or placement date just entered.
    const event = bondingEvent(app);
    if (app.relationship && event.date && !chk.errors[event.field]) {
      if (!checkBondingWindow(chk, event.field, app.leaveStart, event.date, event.what)) {
        // Keep the conflicting date out of the application until it is fixed.
        if (event.field === "childDob") app.child.dob = undefined;
        else app.placementDate = undefined;
      }
    }
  },
};

const childAddressPage: Page = {
  key: "child-address",
  aspx: "PFLChildAddress.aspx",
  title: "Child's Residence Address",
  step: 4,
  skip: (x) => x.app.relationship === "foster" || x.app.child.sameAddress !== "N",
  buttons: { backLabel: "Previous" },
  load: (x) => addressFieldValues("child", x.app.child.address),
  view: ({ values, errors }) => (
    <div class="pfl-child-address">
      <h2>Section 6 - Residence Address</h2>
      <AddressFields prefix="child" values={values} errors={errors} />
    </div>
  ),
  save: (x, chk) => {
    const { address } = readAddressFields(x.c, chk, "child", "Child's");
    if (address) x.app.child = { ...x.app.child, address };
  },
};

const proofPage: Page = {
  key: "proof",
  // Made up. PFLFormAttachment.aspx, the one name known in this area, is the upload page.
  aspx: "PFLProofOfRelationship.aspx",
  title: "Bonding Certification",
  step: 4,
  buttons: { backLabel: "Previous" },
  load: (x) => ({ proofType: x.app.proofType }),
  view: ({ app, values, errors }) => (
    <div class="pfl-proof">
      <h2>Section 5 - Proof of Relationship</h2>
      <p>
        To be eligible for Paid Family Leave benefits to bond with a new child, you must submit an approved "Proof of Relationship" document.
        <br />
        The "Proof of Relationship" must be received by the Paid Family Leave Office no later than ten (10) days from the date you submit your online
        bonding claim.
      </p>
      <p>
        <em>Proof of Relationship document includes:</em>
      </p>
      <ul>
        {PROOF_LIST.map((item) => (
          <li>{item}</li>
        ))}
      </ul>
      <SelectQ
        name="proofType"
        label={`Please indicate the type of "Proof of Relationship" you plan on providing from the list of approved "Proof of Relationship" documents:`}
        required
        options={PROOF_TYPES[app.relationship ?? "other"] ?? PROOF_TYPES.other!}
        values={values}
        errors={errors}
      />
      <p>
        <em>
          Failure to submit the "Proof of Relationship" will result in claim disqualification and no payment will be issued. Instructions for
          submitting "Proof of Relationship" will be provided on the confirmation page.
        </em>
      </p>
    </div>
  ),
  save: (x, chk) => {
    const list = PROOF_TYPES[x.app.relationship ?? "other"] ?? PROOF_TYPES.other!;
    const v = chk.oneOf("proofType", field(x.c, "proofType"), codes(list), `Type of "Proof of Relationship"`);
    if (writable(x, chk, "proofType")) x.app.proofType = v;
  },
};

/* ---------- Step 5: Declaration ---------- */

const ESIGN_INTRO =
  "Read the information below and check the box if you agree. A check in the box indicates an electronic signature executed by you, and is a legally binding equivalent of traditional hand-written signatures.";

const BONDING_CERT =
  "By my signature on this bonding certification, I authorize the medical provider, adoption agency, adoption party(ies), or foster care placement agency to disclose to the Employment Development Department all facts concerning the birth, adoption, or foster care placement of the above-named child. I understand that willfully making a false statement or concealing a material fact in order to obtain payment of benefits is a violation of California law punishable by imprisonment or fine or both. I declare under penalty of perjury that the foregoing statement, including any accompanying statements or documents, is to the best of my knowledge and belief true, correct, and complete. I agree that photocopies of this authorization shall be as valid as the original, and I understand that authorizations contained in this claim statement are granted for a period of fifteen years from the date of my signature or the effective date of the claim, whichever is later.";

const FOSTER_CERT =
  "By my signature on this foster care bonding certification, I authorize the foster care placement agency to disclose to the Employment Development Department all facts concerning foster care placement. I understand that willfully making a false statement or concealing a material fact in order to obtain payment of benefits is a violation of California law punishable by imprisonment or fine or both. I declare under penalty of perjury that the foregoing statement, including any accompanying statements or documents, is to the best of my knowledge and belief true, correct, and complete. I agree that photocopies of this authorization shall be as valid as the original, and I understand that authorizations contained in this claim statement are granted for a period of 15 years from the date of my signature or the effective date of the claim, whichever is later.";

const CLAIM_DECLARATION: Child = (
  <>
    By my electronic signature on this claim statement, I (1) claim Paid Family Leave benefits and certify that throughout the period covered by this
    claim I was bonding with the bonding recipient named above; (2) authorize EDD to release my personal information as shown on this claim to the
    bonding recipient; (3) authorize my employer(s) to disclose to EDD all facts concerning my employment that are within their knowledge; and (4)
    authorize release and use of information as stated in the Information Collection and Access section of the{" "}
    <ExternalLink url={LINKS.programInformation}>Important Paid Family Leave Program Information</ExternalLink> page. I understand that willfully making a false statement or concealing a material fact in order to obtain payment of benefits is a violation of
    California law punishable by imprisonment or fine or both. I declare under penalty of perjury that the foregoing statement, including any
    accompanying statements, is to the best of my knowledge and belief true, correct, and complete. I agree that photocopies of this authorization shall
    be as valid as the original, and I understand that authorizations contained in this claim statement are granted for a period of fifteen years from
    the date of my electronic signature or the effective date of the claim, whichever is later.
  </>
);

function saveDeclaration(x: X, chk: Checker): void {
  const agreed = checked(x.c, "declarationAgreed");
  if (!agreed) chk.add("declarationAgreed", "You must check the box to sign the declaration.");
  x.app.declarationAgreed = agreed;
}

const declarationFresh: Page = {
  key: "declaration",
  aspx: ASPX.declaration,
  title: "Declaration",
  step: 5,
  buttons: { backLabel: "Previous", next: "Submit" },
  load: (x) => ({ bondingCertificationAgreed: x.app.bondingCertificationAgreed ? "on" : "", declarationAgreed: x.app.declarationAgreed ? "on" : "" }),
  view: ({ app, values, errors }) => (
    <div class="pfl-declaration">
      <h2>Section 9 - Declaration</h2>
      <p>{ESIGN_INTRO}</p>
      <CheckQ name="bondingCertificationAgreed" required values={values} errors={errors}>
        {app.relationship === "foster" ? FOSTER_CERT : BONDING_CERT}
      </CheckQ>
      <CheckQ name="declarationAgreed" required values={values} errors={errors}>
        {CLAIM_DECLARATION}
      </CheckQ>
    </div>
  ),
  save: (x, chk) => {
    const cert = checked(x.c, "bondingCertificationAgreed");
    if (!cert) chk.add("bondingCertificationAgreed", "You must check the box to sign the bonding certification.");
    x.app.bondingCertificationAgreed = cert;
    saveDeclaration(x, chk);
    // A draft can lose its employer after the Employment page was completed.
    if (x.app.employers.length === 0) chk.add("declarationAgreed", "You must enter your employer on the Employment Information page before you submit.");
  },
};

/* ---------- After submit ---------- */

const surveyPage: AfterPage = {
  key: "survey",
  aspx: ASPX.survey,
  root: true,
  title: "Paid Family Leave (PFL) Survey Questions",
  nextLabel: "Submit",
  view: ({ values, errors }) => (
    <>
      <RequiredNote />
      <h2>Paid Family Leave (PFL) Survey</h2>
      <p>
        The EDD has received your portion of your claim for Paid Family Leave benefits. There is one more step to complete before you receive your claim
        receipt number. Please answer the questions below and then select the “Submit” button for your receipt number.
      </p>
      <div class="pfl-survey">
        <RadioQ
          name="survey"
          label="Before you filed your Paid Family Leave (PFL) claim, how did you learn about the Paid Family Leave (PFL) benefit program? Please select the response that best applies:"
          required
          options={PFL_SURVEY}
          values={values}
          errors={errors}
          stacked
        />
      </div>
    </>
  ),
  save: (x, chk) => {
    const v = chk.oneOf("survey", field(x.c, "survey"), codes(PFL_SURVEY), ask("how did you learn about the Paid Family Leave (PFL) benefit program?"));
    if (v) (x.claim.application as App).survey = [v];
  },
};

const ConfirmationPanel: FC<{ x: AfterCtx }> = ({ x }) => (
  <Panel id="pnlConfirmation" heading="Confirmation Information">
    <Kv
      id="Confirmation"
      rows={[
        ["Claimant Name", fullName(x.profile)],
        ["Social Security Number", maskSsn(x.profile.ssn)],
        ["Date you requested to have your Paid Family Leave claim begin", showDate(pflClaimStart(x.claim.application as App))],
        ["Receipt Number", x.claim.receiptNumber],
      ]}
    />
  </Panel>
);

const HomeButton: FC = () => (
  <ButtonRow>
    <Button id="cmdSdiOnlineHome" text="SDI Online Home" auto />
  </ButtonRow>
);

/** Where the buttons and links of a Confirmation page lead. Both are outside the application pages. */
function confirmationAction(action: string, x: AfterCtx): string | undefined {
  if (action === "sdiOnlineHome") return "/sdio/home";
  if (action === "attachProof") return attachTo(x.c, x.claim);
  return undefined;
}

const confirmationFresh: AfterPage = {
  key: "confirmation",
  aspx: ASPX.confirmation,
  title: "Confirmation",
  action: confirmationAction,
  view: (x) => (
    <div class="pfl-confirmation">
      <p>
        IMPORTANT: Print this page for your records. If a printer is unavailable at this time, record the Form Receipt Number below.
        <br />
        The Form Receipt Number is required to retrieve a copy of the <em>Paid Family Leave Claim Bonding</em> (DE 2501F) application.
        <br />
        You will not be able to access your confirmation page and Form Receipt Number after this window is closed.
      </p>
      <p>
        Most claims are processed and a decision is made within two weeks of the date the claim was submitted. If you have not received anything from PFL
        within 10 days or if you have any questions you may call {PFL_PHONE}.
      </p>
      <ConfirmationPanel x={x} />
      <h2>Instructions for Submitting Proof of Relationship</h2>
      <p>
        To be eligible for Paid Family Leave benefits to bond with a new child you must submit an approved "Proof of Relationship" document. The "Proof of
        Relationship" must be received by the Paid Family Leave Office no later than ten (10) days from the date you submit your online bonding claim.
      </p>
      <p>
        <em>Failure to submit the "Proof of Relationship" will result in claim disqualification and no payment will be issued.</em>
      </p>
      <InfoBoxRow>
        <InfoBox id="pnlElectronically" heading="Electronically">
          <p>You may attach your electronic "Proof of Relationship" now:</p>
          <p>
            <LinkButton id="lnkAttachProof">Attach my Proof of Relationship</LinkButton>
          </p>
          <p class="text-left">
            You may also submit your electronic Proof of Relationship at a later date by following these navigation instructions:
            <br />
            1. Select New Claim on the Main Menu.
            <br />
            2. Choose Submit Electronic Paid Family Leave Bonding Attachment.
          </p>
        </InfoBox>
        <InfoBox id="pnlMail" heading="Mail">
          <p>
            If you are mailing a "Proof of Relationship" document it must be a photocopy. Do not mail originals. On each page include your 9-digit Social
            Security Number, receipt number and date you requested to have your Paid Family Leave claim begin. The receipt number can be found above.
          </p>
          <p>
            Mail your document to:
            <br />
            <strong>
              EDD - Paid Family Leave
              <br />
              PO BOX 997017
              <br />
              SACRAMENTO CA 95799-7017
            </strong>
          </p>
        </InfoBox>
      </InfoBoxRow>
      <HomeButton />
    </div>
  ),
};

export const pflFlow: WizardFlow<App> = {
  kind: "PFL_BONDING",
  folder: FOLDER,
  owns: (app): app is App => app.kind === "PFL_BONDING" && !app.newMother,
  steps: [
    { key: "personal", label: "Personal Information" },
    { key: "employment", label: "Employment Information" },
    { key: "additional", label: "Additional Questions" },
    { key: "certification", label: "Bonding Certification" },
    { key: "declaration", label: "Declaration" },
  ],
  stepStyle: "sentence",
  pages: [
    prescreenPage(false),
    beforeYouStartFresh,
    instructionsFresh,
    personalPage,
    employmentPage,
    employerAddressPage,
    additionalPage,
    certificationPage,
    childAddressPage,
    proofPage,
    paymentPage("Section 8", 5),
    bankPage(5),
    declarationFresh,
  ],
  after: [surveyPage, confirmationFresh],
};

/* ------------------------------------------------------------------ */
/* New Mother (DE 2501FP)                                              */
/* ------------------------------------------------------------------ */

// The wording of this page is copied from the tutorial pictures of it (page 13 of the New Mother tutorial).
// The pictures skip the lines between FILING A DRAFT and the second heading, so anything EDD prints there is missing here.
const beforeYouStartNewMother: Page = {
  key: "before-you-start",
  aspx: ASPX.beforeYouStart,
  title: "Information for Before You Start and After You File",
  step: 0,
  requiredNote: false,
  buttons: { back: false, draft: false },
  view: () => (
    <div class="pfl-before-you-start pfl-new-mother-text">
      <h2>
        Before you Start: Information you need to submit a <em>Claim for Paid Family Leave (PFL) Benefits – New Mother</em> (DE 2501FP)
      </h2>
      <p>
        When your pregnancy-related disability claim ends, we have identified critical items you should have immediately available when you select to
        file your DE 2501 FP.
      </p>
      <ul>
        <li>The last date you worked for any employer.</li>
        <li>Whether you returned to work for any period or will continue to work during your period of paid family leave.</li>
        <li>Information concerning the newborn with whom you are bonding, including: name, date of birth, and gender.</li>
        <li>
          Information as to whether you are receiving, or expect to receive any payment from your former employer (Failure to report your income could
          result in an overpayment, penalties, and a false statement disqualification)
        </li>
        <li>Whether you have claimed or plan to claim workers' compensation benefits for any portion of the period covered by this claim.</li>
        <li>
          Whether you were you in custody of law enforcement authorities because you were convicted of a violation of law or ordinance at any time
          during your family leave.
        </li>
        <li>The date you want your DE 2501FP to begin if other than the day your Disability Insurance benefits ended.</li>
      </ul>
      <TextHeading>FILING A DRAFT</TextHeading>
      <p>Saves your entered information as a draft for 30 days.</p>
      <p>To retrieve your saved draft(s), go to your home page and select File a New Claim.</p>
      <p>
        All available information will be considered before paying or disqualifying your claim. Benefits will be paid only for the days to which you are
        eligible. If payment of benefits is denied or reduced, you will receive a written notice stating the reason for the disqualification.
      </p>
      <h2>After You Have Filed Your Application</h2>
      <TextHeading>WHEN YOUR CLAIM IS SUCCESSFULLY SUBMITTED</TextHeading>
      <p>
        The PFL office will notify you of your weekly benefit amount and request any additional information needed to determine your eligibility. If you
        meet all requirements, a payment will be issued to you. The majority of claims are processed and payments issued within 14 days of receipt of a
        correctly completed claim.
      </p>
      <p>
        Note: It may be necessary to send some documents via US Postal Service. This includes Paid Family Leave (PFL) payments and PFL claim-related
        forms.
      </p>
      <TextHeading>YOUR RIGHTS</TextHeading>
      <p>
        Information about your claim will be kept confidential, except for the purposes allowed by law. California Civil Code, section 1798.34, gives
        you the right to inspect any personal records maintained about you by EDD. Section 1798.35 permits you to request that the record be corrected
        if you believe it is not accurate, relevant, timely, or complete. Certain types of information that would generally be considered personal are
        exempt from disclosure to you: medical or psychological records where knowledge of the contents might be harmful to the subject (Civil Code,
        section 1798.40); records of active criminal, civil or administrative investigations (Civil Code, section 1798.40).
      </p>
      <p>
        If you are denied access to records which you believe you have a right to inspect or if you request to amend your records is refused, you may
        file an appeal with the PFL office. You may request a copy of your file by calling the telephone number shown on your{" "}
        <em>Notice of Computation</em> (DE 429D).
      </p>
      <p>
        You also have the right to appeal any disqualification, overpayment, or penalty. Specific instructions on how to appeal will be provided on any
        appealable document you receive.
      </p>
      <TextHeading>SPECIAL CIRCUMSTANCE RELATING TO YOUR PAID FAMILY LEAVE CLAIM</TextHeading>
      <p>Child Support Obligations. Questions should be directed to the Department of Child Support Services at 1-866-249-0773.</p>
      <p>Spousal or Parental Support Obligations. Questions should be directed to the District Attorney's office administering the court order.</p>
      <p>
        Death of Claimant. If a person receiving PFL benefits dies, an heir or legal representative should report the death to PFL. Benefits are payable
        through date of death, if otherwise eligible.
      </p>
      <p>
        Death of Care or Bonding Recipient. If the child with whom you are bonding dies, report the death to PFL. Benefits are payable through the date of
        death, if otherwise eligible.
      </p>
      <p>
        Job Benefits and Protection Programs. Family and Medical Leave Act (FMLA) and California Family Rights Act (CFRA) offer job protected leave to
        “eligible” employees for certain family and medical reasons. Contact FMLA at 866-487-9243 or the Department of Labor Web site:{" "}
        <ExternalLink url={LINKS.fmla}>{LINKS.fmla}</ExternalLink> or CFRA at 800-884-1684 or the Department of Fair Employment and Housing Web site:{" "}
        <ExternalLink url={LINKS.dfeh}>{LINKS.dfeh}</ExternalLink> for additional information on these programs.
      </p>
      <p>
        Phone Number Link
        <br />
        <ExternalLink url={LINKS.contactByPhoneNew}>{LINKS.contactByPhoneNew}</ExternalLink>
      </p>
      <p>
        Frequently Asked Questions Link
        <br />
        <ExternalLink url={LINKS.faqNew}>{LINKS.faqNew}</ExternalLink>
      </p>
    </div>
  ),
};

// Copied from the picture (New Mother tutorial p14), "a denial benefits" and "withhold of a material fact" included.
const NEW_MOTHER_AGREEMENT =
  "I have read and understand the instructions above. I understand that failure to supply any or all information may cause delay in issuing benefit checks or may cause a denial benefits. If I make any false statement or misrepresentation or knowingly withhold of a material fact to obtain or increase any benefit or payment, EDD will disqualify me from receiving benefits and/or services and may initiate criminal prosecution against me.";

const instructionsNewMother: Page = {
  key: "instructions",
  aspx: ASPX.instructions,
  title: "Applying for Claim for Paid Family Leave (PFL) Benefits - New Mother",
  step: 0,
  buttons: { backLabel: "Previous", draft: false },
  load: (x) => ({ eSignature: x.app.eSignature ? "on" : "" }),
  view: ({ values, errors }) => (
    <div class="pfl-esign">
      <h2>Applying for Claim for Paid Family Leave (PFL) Benefits - New Mother</h2>
      <p>{ESIGN_INTRO}</p>
      <CheckQ name="eSignature" required values={values} errors={errors}>
        {NEW_MOTHER_AGREEMENT}
      </CheckQ>
    </div>
  ),
  save: saveESignature,
};

const initialPage: Page = {
  key: "initial",
  aspx: "NewMotherInitialQuestions.aspx",
  title: "Initial Questions",
  step: 1,
  buttons: { backLabel: "Previous" },
  load: (x) => ({ addressDifferent: x.app.addressDifferent, stoppedClaimingDi: x.app.stoppedClaimingDi }),
  view: ({ profile, values, errors }) => (
    <div class="pfl-initial">
      <Panel id="pnlContactInformation" heading="Section 1 - Contact Information">
        <Kv
          id="Contact"
          rows={[
            ["Claimant Name", fullName(profile)],
            ["EDD Customer Account Number", profile.eddcan],
            ["Mailing Address", lines(addressLines(profile.mailingAddress).join("\n"))],
            ["Phone Number", profile.phones[0] ? formatPhone(profile.phones[0].number) : ""],
          ]}
        />
      </Panel>
      <p>
        If your personal information has changed, select Save as Draft. To update your personal information before completing this form, select Profile.
        Submission of the Claim for Paid Family Leave (PFL) Benefits – New Mother, DE2501FP, is available Monday – Saturday, 6 a.m. to 6 p.m. and Sunday,
        6 a.m. to 5:30 p.m.
      </p>
      <YesNoQ
        name="addressDifferent"
        label="Is this address different from the address where you received your last payment for your Disability Insurance claim?"
        values={values}
        errors={errors}
      />
      <YesNoQ name="stoppedClaimingDi" label="Have you stopped claiming Disability Insurance benefits?" required values={values} errors={errors} />
    </div>
  ),
  save: (x, chk) => {
    x.app.addressDifferent = yesNoOptional(field(x.c, "addressDifferent"));
    const stopped = chk.yesNo("stoppedClaimingDi", field(x.c, "stoppedClaimingDi"), ask("Have you stopped claiming Disability Insurance benefits?"));
    if (writable(x, chk, "stoppedClaimingDi")) x.app.stoppedClaimingDi = stopped;
    // INFERRED: the tutorial tells claimants still on DI not to submit; the gym blocks Next instead.
    if (stopped === "N") {
      chk.add(
        "stoppedClaimingDi",
        "If you are still claiming pregnancy disability benefits, do not submit this application. Select Save as Draft and complete this application after your final disability payment is issued.",
      );
    }
  },
};

const diClaimPage: Page = {
  key: "di-claim",
  aspx: "NewMotherDIClaimInformation.aspx",
  title: "DI Claim Information",
  step: 2,
  // The tutorial shows this page without the required-field note.
  requiredNote: false,
  buttons: { backLabel: "Previous" },
  load: (x) => {
    const prior = priorDiClaim(x);
    return {
      diClaimStart: toDateInput(x.app.diClaimStart ?? prior?.effectiveDate),
      diClaimEnd: toDateInput(x.app.diClaimEnd ?? prior?.benefitEnd ?? prior?.paidThrough),
    };
  },
  view: ({ profile, values, errors }) => (
    <div class="pfl-di-claim">
      <Panel id="pnlDiClaimInformation" heading="Section 2 - DI Claim Information">
        <CellRow>
          <ReadOnlyCell name="ssn" label="Social Security Number:">
            {maskSsn(profile.ssn)}
          </ReadOnlyCell>
          <DateCell name="diClaimStart" label="Disability Insurance Claim Effective Date:" required values={values} errors={errors} />
        </CellRow>
        <CellRow>
          <DateCell name="diClaimEnd" label="Final Date of Disability Insurance Benefits:" required values={values} errors={errors} />
        </CellRow>
      </Panel>
      <p>
        Do not submit this form unless you have stopped claiming Disability Insurance benefits and you are ready to claim PFL benefits to bond with your
        baby/babies.
      </p>
    </div>
  ),
  save: (x, chk) => {
    const c = x.c;
    const start = chk.date("diClaimStart", field(c, "diClaimStart"), "Disability Insurance Claim Effective Date", { required: true, notFuture: true });
    const end = chk.date("diClaimEnd", field(c, "diClaimEnd"), "Final Date of Disability Insurance Benefits", {
      required: true,
      notFuture: true,
      notBefore: [start, "the Disability Insurance Claim Effective Date"],
    });
    if (writable(x, chk, "diClaimStart")) x.app.diClaimStart = start;
    if (writable(x, chk, "diClaimEnd")) x.app.diClaimEnd = end;
    if (x.app.startDayAfterDi === "Y" && x.app.diClaimEnd) {
      x.app.claimStart = addDays(x.app.diClaimEnd, 1);
      x.app.leaveStart = x.app.claimStart;
    }
    // INFERRED: this form has no employer entry; the employer comes from the DI claim.
    const prior = priorDiClaim(x);
    if (x.app.employers.length === 0 && prior?.application.kind === "DI") x.app.employers = structuredClone(prior.application.employers);
  },
};

const claimInfoPage: Page = {
  key: "claim-info",
  aspx: "NewMotherClaimInformation.aspx",
  title: "Paid Family Leave Claim Information",
  step: 3,
  buttons: { backLabel: "Previous" },
  load: (x) => {
    const app = x.app;
    const prior = priorDiClaim(x);
    return {
      childFirstName: app.child.firstName,
      childMiddleInitial: app.child.middleInitial,
      childLastName: app.child.lastName,
      childSuffix: app.child.suffix,
      childDob: toDateInput(app.child.dob ?? prior?.medical?.actualDelivery),
      childGender: app.child.gender,
      lastDayWorked: toDateInput(app.lastDayWorked),
      startDayAfterDi: app.startDayAfterDi,
      claimStart: app.startDayAfterDi === "N" ? toDateInput(app.claimStart) : "",
      claimMaxWeeks: app.claimMaxWeeks,
      leaveEnd: toDateInput(app.leaveEnd),
      workWhileOnLeave: app.workWhileOnLeave,
      returnedDate: toDateInput(app.returnedDate),
      payFromEmployer: app.payFromEmployer,
      payType: app.payTypes?.[0],
      payBegin: toDateInput(app.payBegin),
      payEnd: toDateInput(app.payEnd),
      moreThanOneEmployer: app.moreThanOneEmployer,
      workersComp: app.workersComp,
    };
  },
  view: ({ values, errors }) => (
    <div class="pfl-claim-info">
      <h2>Section 3 - Baby Information</h2>
      <p>If you had a multiple birth, provide information for only one baby.</p>
      <TextQ name="childFirstName" label="Baby's First Name:" required values={values} errors={errors} maxlength={30} />
      <TextQ name="childMiddleInitial" label="Baby's Middle Initial:" values={values} errors={errors} maxlength={1} size="tiny" />
      <TextQ name="childLastName" label="Baby's Last Name:" required values={values} errors={errors} maxlength={30} />
      <TextQ name="childSuffix" label="Baby's Suffix:" values={values} errors={errors} maxlength={4} />
      <DateQ name="childDob" label="Baby's Date of Birth:" required values={values} errors={errors} />
      <RadioQ name="childGender" label="Baby's Gender:" required options={GENDERS} values={values} errors={errors} inline />
      <h2>Section 4 - Paid Family Leave Claim Information</h2>
      <p>Any overlapping period between Disability Insurance and Paid Family Leave will result in a disqualification of benefits from one of the programs.</p>
      <DateQ name="lastDayWorked" label="Last Day Worked:" required values={values} errors={errors} />
      <YesNoQ
        name="startDayAfterDi"
        label="Do you want your Paid Family Leave claim to begin on the day after you stop claiming disability insurance benefits?"
        required
        values={values}
        errors={errors}
      />
      <DateQ name="claimStart" label={`If "No," enter the date you want your Paid Family Leave claim to begin:`} values={values} errors={errors} />
      <YesNoQ name="claimMaxWeeks" label="Do you want to claim the maximum amount of benefit weeks now?" required values={values} errors={errors} />
      <DateQ name="leaveEnd" label={`If "No," enter the date you want to be paid through:`} values={values} errors={errors} />
      <h2>Section 5 - Employer Information</h2>
      <YesNoQ name="workWhileOnLeave" label="Will you work at any time during your family leave?" required values={values} errors={errors} />
      <DateQ name="returnedDate" label={`If "Yes," enter the date you returned to work:`} values={values} errors={errors} />
      <YesNoQ
        name="payFromEmployer"
        label="Will you continue to receive wages from your employer(s) during the period you are claiming Paid Family Leave benefits?"
        required
        values={values}
        errors={errors}
      />
      <SelectQ name="payType" label={`If "Yes," indicate type of pay`} options={PFL_PAY_TYPES} values={values} errors={errors} />
      <DateQ name="payBegin" label="Beginning Payment Date:" values={values} errors={errors} />
      <DateQ name="payEnd" label="Ending Payment Date:" values={values} errors={errors} />
      <YesNoQ name="moreThanOneEmployer" label="Do you have more than one employer?" required values={values} errors={errors} />
      <YesNoQ name="workersComp" label="Have you filed or do you intend to file for workers' compensation benefits?" required values={values} errors={errors} />
    </div>
  ),
  save: (x, chk) => {
    const c = x.c;
    const app = x.app;
    // Baby
    const first = chk.text("childFirstName", field(c, "childFirstName"), "Baby's First Name", { required: true, max: 30, pattern: NAME_PATTERN, patternHint: NAME_HINT });
    const mi = chk.text("childMiddleInitial", field(c, "childMiddleInitial"), "Baby's Middle Initial", { max: 1, pattern: /^[A-Za-z]$/, patternHint: "must be a letter" });
    const last = chk.text("childLastName", field(c, "childLastName"), "Baby's Last Name", { required: true, max: 30, pattern: NAME_PATTERN, patternHint: NAME_HINT });
    const suffix = chk.text("childSuffix", field(c, "childSuffix"), "Baby's Suffix", { max: 4, pattern: /^[A-Za-z.]+$/, patternHint: "can only contain letters and periods" });
    const dob = chk.date("childDob", field(c, "childDob"), "Baby's Date of Birth", { required: true, notFuture: true });
    const gender = chk.oneOf("childGender", field(c, "childGender"), codes(GENDERS), "Baby's Gender");

    // Claim start: the day after DI ends, or a typed date.
    const afterDi = chk.yesNo(
      "startDayAfterDi",
      field(c, "startDayAfterDi"),
      ask("Do you want your Paid Family Leave claim to begin on the day after you stop claiming disability insurance benefits?"),
    );
    let start: CalDate | undefined;
    if (afterDi === "N") {
      start = chk.date("claimStart", field(c, "claimStart"), "Date you want your Paid Family Leave claim to begin", { required: true, notFuture: true });
    } else if (afterDi === "Y" && app.diClaimEnd) {
      start = addDays(app.diClaimEnd, 1);
      if (compareDates(start, x.today) > 0) {
        chk.add(
          "startDayAfterDi",
          `The day after your Final Date of Disability Insurance Benefits is ${showDate(start)}, a future date. Paid Family Leave claims cannot be filed before the leave begins. Select Save as Draft and complete this application on or after that date.`,
        );
        start = undefined;
      }
    }
    if (start && dob && !checkBondingWindow(chk, afterDi === "N" ? "claimStart" : "childDob", start, dob, "date of birth")) start = undefined;
    const startPhrase: [CalDate | undefined, string] = [start, `${START_PHRASE} (${showDate(start)})`];
    const lastDay = chk.date("lastDayWorked", field(c, "lastDayWorked"), "Last Day Worked", { required: true, notFuture: true, notAfter: startPhrase });
    const max = chk.yesNo("claimMaxWeeks", field(c, "claimMaxWeeks"), ask("Do you want to claim the maximum amount of benefit weeks now?"));
    const end =
      field(c, "claimMaxWeeks") === "N"
        ? chk.date("leaveEnd", field(c, "leaveEnd"), "Date you want to be paid through", { required: true, notBefore: startPhrase })
        : undefined;

    // Employer
    const work = chk.yesNo("workWhileOnLeave", field(c, "workWhileOnLeave"), ask("Will you work at any time during your family leave?"));
    const returned =
      field(c, "workWhileOnLeave") === "Y" ? chk.date("returnedDate", field(c, "returnedDate"), "Date you returned to work", { notBefore: startPhrase }) : undefined;
    const pay = chk.yesNo(
      "payFromEmployer",
      field(c, "payFromEmployer"),
      ask("Will you continue to receive wages from your employer(s) during the period you are claiming Paid Family Leave benefits?"),
    );
    const payYes = field(c, "payFromEmployer") === "Y";
    const payType = payYes ? chk.oneOf("payType", field(c, "payType"), codes(PFL_PAY_TYPES), "Type of pay", false) : undefined;
    const payBegin = payYes ? chk.date("payBegin", field(c, "payBegin"), "Beginning Payment Date") : undefined;
    const payEnd = payYes ? chk.date("payEnd", field(c, "payEnd"), "Ending Payment Date", { notBefore: [payBegin, "the Beginning Payment Date"] }) : undefined;
    const more = chk.yesNo("moreThanOneEmployer", field(c, "moreThanOneEmployer"), ask("Do you have more than one employer?"));
    const wc = chk.yesNo("workersComp", field(c, "workersComp"), ask("Have you filed or do you intend to file for workers' compensation benefits?"));

    const ch = { ...app.child };
    if (writable(x, chk, "childFirstName")) ch.firstName = first;
    if (writable(x, chk, "childMiddleInitial")) ch.middleInitial = mi?.toUpperCase();
    if (writable(x, chk, "childLastName")) ch.lastName = last;
    if (writable(x, chk, "childSuffix")) ch.suffix = suffix;
    if (writable(x, chk, "childDob")) ch.dob = dob;
    if (writable(x, chk, "childGender")) ch.gender = gender;
    app.child = ch;
    app.relationship = "biological";
    app.bondingType = "newborn";

    if (writable(x, chk, "startDayAfterDi")) {
      app.startDayAfterDi = afterDi;
      app.differentStart = afterDi === "Y" ? "N" : afterDi === "N" ? "Y" : undefined;
    }
    if (!chk.errors.startDayAfterDi && !chk.errors.claimStart && (start || (afterDi === "N" && field(c, "claimStart") === ""))) {
      app.claimStart = start;
      app.leaveStart = start;
    }
    if (writable(x, chk, "lastDayWorked")) app.lastDayWorked = lastDay;
    if (writable(x, chk, "claimMaxWeeks")) app.claimMaxWeeks = max;
    if (field(c, "claimMaxWeeks") !== "N") app.leaveEnd = undefined;
    else if (writable(x, chk, "leaveEnd")) app.leaveEnd = end;
    if (writable(x, chk, "workWhileOnLeave")) app.workWhileOnLeave = work;
    if (field(c, "workWhileOnLeave") !== "Y") {
      app.returnedDate = undefined;
      app.returnedToWork = "N";
    } else if (writable(x, chk, "returnedDate")) {
      app.returnedDate = returned;
      app.returnedToWork = returned ? "Y" : "N";
    }
    if (writable(x, chk, "payFromEmployer")) app.payFromEmployer = pay;
    if (!payYes) {
      app.payTypes = [];
      app.payBegin = undefined;
      app.payEnd = undefined;
    } else {
      if (writable(x, chk, "payType")) app.payTypes = payType ? [payType] : [];
      if (writable(x, chk, "payBegin")) app.payBegin = payBegin;
      if (writable(x, chk, "payEnd")) app.payEnd = payEnd;
    }
    if (writable(x, chk, "moreThanOneEmployer")) app.moreThanOneEmployer = more;
    if (writable(x, chk, "workersComp")) app.workersComp = wc;
  },
};

const declarationNewMother: Page = {
  key: "declaration",
  aspx: ASPX.declaration,
  title: "Declaration",
  step: 4,
  buttons: { backLabel: "Previous", next: "Submit" },
  load: (x) => ({ declarationAgreed: x.app.declarationAgreed ? "on" : "" }),
  view: ({ values, errors }) => (
    <div class="pfl-declaration">
      <h2>Section 7 - Declaration</h2>
      <p>{ESIGN_INTRO}</p>
      <CheckQ name="declarationAgreed" required values={values} errors={errors}>
        {CLAIM_DECLARATION}
      </CheckQ>
    </div>
  ),
  save: saveDeclaration,
};

const confirmationNewMother: AfterPage = {
  key: "confirmation",
  aspx: ASPX.confirmation,
  title: "Confirmation",
  action: confirmationAction,
  view: (x) => (
    <>
      <p>
        IMPORTANT: Print this page for your records. If a printer is unavailable at this time, record the Form Receipt Number below. The Form Receipt
        Number is required to retrieve a copy of the <em>Claim for Paid Family Leave (PFL) Benefits - New Mother</em> (DE 2501FP) application. You will not
        be able to access your confirmation page and Form Receipt Number after this window is closed.
      </p>
      <p>
        Most claims are processed and a decision is made within two weeks of the date the claim was submitted. If you have not received anything from PFL
        within 10 days or if you have any questions you may call {PFL_PHONE}.
      </p>
      <ConfirmationPanel x={x} />
      <p>New mothers who had a pregnancy-related disability claim do not need to provide proof of relationship documents for bonding. You are done!</p>
      <HomeButton />
    </>
  ),
};

export const newMotherFlow: WizardFlow<App> = {
  kind: "PFL_BONDING",
  folder: FOLDER,
  owns: (app): app is App => app.kind === "PFL_BONDING" && app.newMother,
  steps: [
    { key: "initial", label: "Initial Questions" },
    { key: "di", label: "DI Claim Information" },
    { key: "claim", label: "Claim Information" },
    { key: "declaration", label: "Declaration" },
  ],
  stepStyle: "sentence",
  pages: [
    prescreenPage(true),
    beforeYouStartNewMother,
    instructionsNewMother,
    initialPage,
    diClaimPage,
    claimInfoPage,
    paymentPage("Section 6", 4),
    bankPage(4),
    declarationNewMother,
  ],
  after: [surveyPage, confirmationNewMother],
};

/* ------------------------------------------------------------------ */
/* Add Bonding Document                                                */
/* ------------------------------------------------------------------ */

/**
 * The three pages behind "Add Bonding Document". The upload page carries its
 * live name. The names of the claim list (after its heading) and of the page
 * that closes the upload are made up.
 */
const ATTACH_ASPX = {
  claims: "PFLSelectClaimToAttachDocument.aspx",
  upload: "PFLFormAttachment.aspx",
  confirmation: "PFLFormAttachmentConfirmation.aspx",
} as const;

const ATTACH_FOLDER = `Pages/ExternalUser/${FOLDER}`;

/** Addresses of the upload pages. */
export const ATTACHMENT = {
  claims: `${DIAE}/${ATTACH_FOLDER}/${ATTACH_ASPX.claims}`,
  upload: `${DIAE}/${ATTACH_FOLDER}/${ATTACH_ASPX.upload}`,
  confirmation: `${DIAE}/${ATTACH_FOLDER}/${ATTACH_ASPX.confirmation}`,
} as const;

/** Session keys: the claim picked on the list, and the upload the closing page shows. */
const S_ATTACH_CLAIM = "attachmentClaim";
const S_ATTACH_DOC = "attachmentDocument";

const ATTACH_FORM = "frmPFLFormAttachment";
const ATTACH_MORE = "Do you want to attach more documents?";

const SDI_HOME = `${DIAE}/Pages/ExternalUser/ClaimantHome.aspx?__NodeID=200`;

/** The upload page for one claim. The page address carries no claim, so the session holds it. */
function attachTo(c: Ctx, claim: Claim): string {
  c.get("session").data[S_ATTACH_CLAIM] = claim.id;
  return ATTACHMENT.upload;
}

/** The account's Paid Family Leave claims, newest first, as the claim list shows them. */
function attachableClaims(c: Ctx, accountId: string): Claim[] {
  return claimsFor(c.get("ep"), accountId)
    .filter((k) => k.program === "PFL")
    .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
}

const FILE_RULES = (
  <>
    <p>
      To attach a document, select the <strong>Browse</strong> button below.
    </p>
    <ul>
      <li>File size: less than 5MB</li>
      <li>File type: PDF,JPG, JPEG, TIF or TIFF</li>
    </ul>
  </>
);

/** The uploads a claim already has. With none there is one grey row and no header, as pictured. */
const AttachmentGrid: FC<{ docs: readonly UploadedDocument[] }> = ({ docs }) =>
  docs.length === 0 ? (
    <div class="table-responsive">
      <table class="table table-striped grid-view" cellspacing="0" id="main_gvAttachments" style="border-collapse:collapse;">
        <tbody>
          <tr class="GridEmptyRow">
            <td colspan={2}>No Results Found</td>
          </tr>
        </tbody>
      </table>
    </div>
  ) : (
    <Grid
      id="gvAttachments"
      columns={[
        { header: "File Name", cell: (d: UploadedDocument) => d.fileName },
        { header: "Receipt Number", cell: (d: UploadedDocument) => d.receiptNumber },
      ]}
      rows={docs}
    />
  );

const AttachmentView: FC<{ claim: Claim; ssn: string; values: Values; errors: Errors }> = ({ claim, ssn, values, errors }) => (
  <FormScope name={ATTACH_FORM}>
    <div class="pfl-attachment">
      <RequiredNote />
      <Panel id="pnlIdentifyingInformation" heading="Identifying Information for Previously Submitted Paid Family Leave Initial Bonding Claim">
        <Kv
          rows={[
            ["Your Social Security Number", maskSsn(ssn)],
            ["Date you requested to have your Paid Family Leave claim begin", showDate(pflClaimStart(claim.application as App))],
            ["Form Receipt Number", claim.receiptNumber],
          ]}
        />
      </Panel>
      <h2>Previously Submitted Attachments for Paid Family Leave Initial Bonding Claim</h2>
      <AttachmentGrid docs={claim.documents} />
      <h2>Attachment</h2>
      {FILE_RULES}
      <FileQ name="document" label={`Please click the "Browse" button to browse for the document:`} required errors={errors} />
      <YesNoQ name="attachMore" label={ATTACH_MORE} required values={values} errors={errors} />
      <WizardButtons backLabel="Previous" draft={false} next="Submit" />
    </div>
  </FormScope>
);

type Who = { account: { id: string }; profile: { ssn: string } };

/** The upload pages, mounted at `Pages/ExternalUser/PFLForm` ahead of the application pages. */
export function pflAttachmentSite(): Hono<SiteEnv> {
  const app = new Hono<SiteEnv>();

  /** Registers a page: `show` draws it, `receive` handles a post that the master page did not take. */
  function screen(file: string, show: (c: Ctx, who: Who) => Response | Promise<Response>, receive: (c: Ctx, who: Who, post: Postback) => Response | undefined | Promise<Response | undefined>) {
    app.get(`/${file}`, (c) => {
      const who = requireProfile(c);
      return who instanceof Response ? who : show(c, who);
    });
    app.post(`/${file}`, async (c) => {
      const who = requireProfile(c);
      if (who instanceof Response) return who;
      const post = readPostback(c.get("form"));
      return masterCommand(c, post) ?? (await receive(c, who, post)) ?? c.redirect(new URL(c.req.url).pathname, 302);
    });
  }

  const draw = (c: Ctx, p: { title: string; file: string; errors?: Errors; multipart?: boolean; children: Child }) => {
    const failed = p.errors !== undefined && Object.keys(p.errors).length > 0;
    return page(
      c,
      Screen(c, { title: p.title, path: `${ATTACH_FOLDER}/${p.file}`, menu: "new", errors: p.errors ? Object.values(p.errors) : undefined, multipart: p.multipart, children: p.children }),
      failed ? 400 : 200,
    );
  };

  /** The claim picked on the list, if it is still one of the account's Paid Family Leave claims. */
  const picked = (c: Ctx, who: Who): Claim | undefined => {
    const id = c.get("session").data[S_ATTACH_CLAIM];
    return attachableClaims(c, who.account.id).find((k) => k.id === id);
  };

  /* ---------------- Form Attachment: the claim list ---------------- */

  screen(
    ATTACH_ASPX.claims,
    (c, who) =>
      draw(c, {
        title: "Form Attachment",
        file: ATTACH_ASPX.claims,
        children: (
          <div class="pfl-attachment-claims">
            <p>
              To attach a file to your successfully submitted Paid Family Leave claim form, choose the ‘Select’ link under the Action
              field. Most claims are processed and a decision is made within two weeks of the date the claim was submitted.
            </p>
            <p>
              <em>If you have not received anything from PFL within 10 days or if you have any questions you may call {PFL_PHONE}.</em>
            </p>
            <h2>Select Claim to Attach Document</h2>
            <Grid
              id="gvClaims"
              columns={[
                { header: "Form Name", cell: (k: Claim) => draftFormName(k.application) },
                { header: "Submitted Date", cell: (k: Claim) => showDate(k.submittedOn) },
                { header: "Receipt Number", cell: (k: Claim) => k.receiptNumber },
                {
                  header: "Action",
                  cell: (_k: Claim, i: number) => (
                    <GridCommand grid="gvClaims" command="Select" index={i}>
                      Select
                    </GridCommand>
                  ),
                },
              ]}
              rows={attachableClaims(c, who.account.id)}
              empty="No Results Found"
            />
            <ButtonBar center={<Button id="cmdCancel" text="Cancel" />} />
          </div>
        ),
      }),
    (c, who, post) => {
      if (post.target === "cmdCancel") return c.redirect(SDI_HOME, 302);
      if (post.target !== "gvClaims") return undefined;
      const row = /^Select\$(\d+)$/.exec(post.argument);
      const claim = row ? attachableClaims(c, who.account.id)[Number(row[1])] : undefined;
      return claim ? c.redirect(attachTo(c, claim), 302) : undefined;
    },
  );

  /* ---------------- Attachment: the upload page ---------------- */

  screen(
    ATTACH_ASPX.upload,
    (c, who) => {
      const claim = picked(c, who);
      if (!claim) return c.redirect(ATTACHMENT.claims, 302);
      return draw(c, {
        title: "Attachment",
        file: ATTACH_ASPX.upload,
        multipart: true,
        children: <AttachmentView claim={claim} ssn={who.profile.ssn} values={{ attachMore: "N" }} errors={{}} />,
      });
    },
    async (c, who, post) => {
      const claim = picked(c, who);
      if (!claim) return c.redirect(ATTACHMENT.claims, 302);
      if (post.target === "cmdBack") return c.redirect(ATTACHMENT.claims, 302);
      if (post.target === "cmdCancel") return c.redirect(SDI_HOME, 302);
      if (post.target !== "cmdSubmit") return undefined;

      const ep = c.get("ep");
      const session = c.get("session");
      const chk = new Checker(ep.today());
      const answer = post.values.attachMore;
      const more = chk.yesNo("attachMore", (Array.isArray(answer) ? answer[answer.length - 1] : answer) ?? "", ask(ATTACH_MORE));
      const file = c.get("files")[controlName(ATTACH_FORM, "document", "ful")];
      const noFile = !file || file.size === 0 || !file.name;
      // INFERRED: "No" with no new file after earlier uploads finishes, as the tutorial's last Submit does.
      if (noFile && more === "N" && claim.documents.length > 0) {
        session.data[S_ATTACH_DOC] = claim.documents[claim.documents.length - 1]!.id;
        return c.redirect(ATTACHMENT.confirmation, 302);
      }
      if (chk.ok) {
        // The page does not ask what kind of document this is. The kind named on the application goes on record.
        const result = await acceptUpload(ep, claim, file, (claim.application as App).proofType);
        if (result.ok) {
          // The page comes back with the file in the list above. The picture of it shows no message.
          if (more === "Y") return c.redirect(ATTACHMENT.upload, 302);
          session.data[S_ATTACH_DOC] = result.document.id;
          return c.redirect(ATTACHMENT.confirmation, 302);
        }
        chk.add("document", result.error);
      }
      return draw(c, {
        title: "Attachment",
        file: ATTACH_ASPX.upload,
        multipart: true,
        errors: chk.errors,
        children: <AttachmentView claim={claim} ssn={who.profile.ssn} values={post.values} errors={chk.errors} />,
      });
    },
  );

  /* ---------------- Attachment Confirmation (made up: no source shows what follows the last Submit) ---------------- */

  screen(
    ATTACH_ASPX.confirmation,
    (c, who) => {
      const claim = picked(c, who);
      if (!claim) return c.redirect(ATTACHMENT.claims, 302);
      const doc = claim.documents.find((d) => d.id === c.get("session").data[S_ATTACH_DOC]);
      if (!doc) return c.redirect(ATTACHMENT.upload, 302);
      return draw(c, {
        title: "Attachment Confirmation",
        file: ATTACH_ASPX.confirmation,
        children: (
          <div class="pfl-attachment-confirmation">
            <p>
              <Label id="lblUploaded">The document attachment was uploaded. Save the Receipt Number for future reference.</Label>
            </p>
            <Panel id="pnlAttachment">
              <Kv
                id="Attachment"
                single
                rows={[
                  ["File Name", doc.fileName],
                  ["Receipt Number", <strong>{doc.receiptNumber}</strong>],
                  ["Form Receipt Number", claim.receiptNumber],
                ]}
              />
            </Panel>
            <h2>Previously Submitted Attachments for Paid Family Leave Initial Bonding Claim</h2>
            <AttachmentGrid docs={claim.documents} />
            <p>
              <Label id="lblComplete">Your bonding application is now complete! Allow at least 14 days for us to process your application.</Label>
            </p>
            <ButtonBar left={<Button id="cmdAttachAnother" text="Attach Another Document" auto />} right={<Button id="cmdSdiOnlineHome" text="SDI Online Home" auto />} />
          </div>
        ),
      });
    },
    (c, _who, post) => {
      if (post.target === "cmdAttachAnother") return c.redirect(ATTACHMENT.upload, 302);
      if (post.target === "cmdSdiOnlineHome") return c.redirect(SDI_HOME, 302);
      return undefined;
    },
  );

  return app;
}

/** The addresses the upload pages had before they moved. Each passes through to its new page. */
export function pflExtras(): Hono<SiteEnv> {
  const app = new Hono<SiteEnv>();

  /** Opens the upload page for the claim named in the old address, or the claim list when it is not one of the account's. */
  const pass = (c: Ctx, docId?: string): Response => {
    const who = requireProfile(c);
    if (who instanceof Response) return who;
    const claim = attachableClaims(c, who.account.id).find((k) => k.id === c.req.param("claimId"));
    if (!claim) return c.redirect(ATTACHMENT.claims, 302);
    const upload = attachTo(c, claim);
    if (!docId || !claim.documents.some((d) => d.id === docId)) return c.redirect(upload, 302);
    c.get("session").data[S_ATTACH_DOC] = docId;
    return c.redirect(ATTACHMENT.confirmation, 302);
  };

  app.all("/bonding-document", (c) => c.redirect(ATTACHMENT.claims, 302));
  app.all("/bonding-document/:claimId", (c) => pass(c));
  app.all("/bonding-document/:claimId/confirmation/:docId", (c) => pass(c, c.req.param("docId")));

  return app;
}

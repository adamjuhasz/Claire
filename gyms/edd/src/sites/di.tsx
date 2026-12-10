/**
 * The Disability Insurance application wizard (DE 2501 Part A online), as SDI
 * Online shows it since the May 2025 redesign: Application Instructions, then
 * five steps (Personal Information, Eligibility, Employer Information,
 * Additional Information, Final Steps), then the PFL survey and the
 * "Application Submitted" page.
 *
 * Wording is taken from EDD's November 2026 tutorial wherever it shows the
 * screen. Step 4 is not shown in any public source, so that page is built from
 * DE 2501 Part A questions and only appears when an Eligibility answer needs
 * follow-up. docs/FIDELITY.md lists every inferred string.
 */
import { formatPhone, isRoutingNumber, isValidSsn, maskSsn, US_STATES, type CalDate } from "@claire/edd-rules";
import type { Child, FC } from "hono/jsx";
import { DI_SURVEY, JOB_DESCRIPTIONS, PAY_TYPES, WHY_STOPPED, type Opt } from "../domain/catalog.ts";
import { addressLines, employerById, fullName, sameAddress, searchEmployers, standardizeAddress } from "../domain/claims.ts";
import type { Address, ClaimEmployer, DiApplication, OtherName, PaymentOption, SdioProfile, WorkersCompDetails, YesNo } from "../domain/types.ts";
import { Checker, NAME_HINT, NAME_PATTERN, showDate, toDateInput } from "../domain/validate.ts";
import { checked, field, fields, type Ctx } from "../http/context.ts";
import {
  Button,
  ButtonBar,
  ButtonRow,
  CellRow,
  CheckGroup,
  CheckQ,
  DateQ,
  DescribedRadioQ,
  ExternalLink,
  Grid,
  GridCommand,
  Kv,
  Label,
  Panel,
  PhoneExtQ,
  Question,
  RadioQ,
  ReadOnlyQ,
  RequiredNote,
  SelectQ,
  TextAreaQ,
  TextCell,
  TextQ,
  TextWithButtonQ,
  YesNoQ,
  lines,
  type Errors,
  type Values,
} from "../views/webforms.tsx";
import { COUNTRIES, addressValues, readAddress } from "./shared.tsx";
import type { AfterPage, PageCtx, WizardFlow, WizardPage } from "./wizard.tsx";
import { BankingForm } from "../views/money-network.tsx";

/** The State list shows the two-letter codes only. */
const STATE_CODES = US_STATES.map(([code]) => [code, code] as const);

type X = PageCtx<DiApplication>;
type Page = WizardPage<DiApplication>;

const MAX_EMPLOYERS = 10;
const FREE_TEXT_MAX = 500;
const EMPLOYER_NAME_PATTERN = /^[A-Za-z0-9][A-Za-z0-9 &.,'\-/#()]*$/;
const EMPLOYER_NAME_HINT = "can only contain letters, numbers, spaces and & . , ' - / # ( )";
const DIGITS = /^\d+$/;

/* ------------------------------------------------------------------ */
/* Small helpers                                                       */
/* ------------------------------------------------------------------ */

/**
 * Save-as-Draft rule: a blank field clears the stored value, a valid one
 * replaces it, an invalid one leaves the stored value alone.
 */
function keep<T extends object, K extends keyof T>(obj: T, key: K, raw: string, parsed: T[K] | undefined): void {
  if (raw.trim() === "") obj[key] = undefined as T[K];
  else if (parsed !== undefined) obj[key] = parsed;
}

function yesNoText(v: YesNo | undefined): string {
  return v === "Y" ? "Yes" : v === "N" ? "No" : "";
}

function optText(options: readonly Opt[], value: string | undefined): string {
  return options.find(([v]) => v === value)?.[1] ?? "";
}

function phoneText(phone: string | undefined, ext?: string): string {
  if (!phone) return "";
  return ext ? `${formatPhone(phone)} ext. ${ext}` : formatPhone(phone);
}

function addressBlock(a: Partial<Address> | undefined): Child {
  if (!a?.line1) return "";
  const out = addressLines(a);
  if (a.country === "United States") out.push("United States");
  return lines(out.join("\n"));
}

/** Drop a page from the completed list so the claimant must pass through it again. */
function reopen(x: X, key: string): void {
  x.draft.completed = x.draft.completed.filter((k) => k !== key);
}

/** Address fields that may be left blank as a whole; once any is filled in, the address must be complete. */
const OptionalAddressQ: FC<{ prefix: string; values: Values; errors: Errors; required?: boolean }> = ({ prefix, values, errors, required }) => (
  <>
    <TextQ name={`${prefix}line1`} label="Address 1" required={required} values={values} errors={errors} maxlength={40} />
    <TextQ name={`${prefix}line2`} label="Address 2" values={values} errors={errors} maxlength={40} />
    <TextQ name={`${prefix}city`} label="City" required={required} values={values} errors={errors} maxlength={30} />
    <SelectQ name={`${prefix}state`} label="State" required={required} options={STATE_CODES} values={values} errors={errors} />
    <TextQ name={`${prefix}zip`} label="ZIP Code" required={required} values={values} errors={errors} maxlength={10} size="short" />
  </>
);

/** `null` when every field was left blank, the address when complete and valid, otherwise undefined. */
function readOptionalAddress(c: Ctx, chk: Checker, prefix: string, what: string, required = false): Address | undefined | null {
  const any = ["line1", "line2", "city", "state", "zip"].some((n) => field(c, `${prefix}${n}`) !== "");
  if (!any && !required) return null;
  return readAddress(c, chk, prefix, what);
}

/* ------------------------------------------------------------------ */
/* Read-only summary (Review Application, View Application)            */
/* ------------------------------------------------------------------ */

const PAYMENT_OPTIONS: ReadonlyArray<readonly [PaymentOption, string, string]> = [
  ["direct_deposit", "Direct Deposit", "All payments within 3 days."],
  ["debit_card", "Debit Card", "First payment in 7-10 days. Future payments within 2 days."],
  ["check", "Mailed Checks", "All payments in 7-10 days by mail."],
];

function needsAdditionalInfo(a: DiApplication): boolean {
  return (
    a.stateGovWorker === "Y" ||
    a.workWhileDisabled === "Y" ||
    a.payFromEmployer === "Y" ||
    a.workersComp === "Y" ||
    a.recoveryHome === "Y" ||
    a.custody === "Y"
  );
}

type Row = readonly [label: string, value: Child];

const ApplicationSummary: FC<{ app: DiApplication; profile: SdioProfile }> = ({ app, profile }) => {
  const wc = app.workersCompDetails;
  const otherNames =
    app.otherNames.length === 0
      ? "None"
      : lines(
          app.otherNames
            .map((n) => [[n.firstName, n.middleInitial, n.lastName, n.suffix].filter(Boolean).join(" "), n.ssn ? maskSsn(n.ssn) : ""].filter(Boolean).join(", "))
            .join("\n"),
        );

  const additional: Row[] = [];
  if (app.stateGovWorker === "Y") additional.push(["Bargaining unit number", app.bargainingUnit ?? ""]);
  if (app.workWhileDisabled === "Y") {
    additional.push(["First day worked while on disability", showDate(app.workDetails?.firstDayWorked)]);
    additional.push(["Work schedule", app.workDetails?.schedule ?? ""]);
  }
  if (app.payFromEmployer === "Y") {
    additional.push(["Type of pay", (app.payTypes ?? []).map((t) => (t === "other" ? `${optText(PAY_TYPES, t)}: ${app.payOtherExplain ?? ""}` : optText(PAY_TYPES, t))).join(", ")]);
  }
  if (app.workersComp === "Y" && wc) {
    additional.push(
      ["Date(s) of injury", [wc.injuryDate, ...(wc.otherInjuryDates ?? [])].filter(Boolean).map((d) => showDate(d)).join(", ")],
      ["Insurance company", [wc.insurerName, phoneText(wc.insurerPhone, wc.insurerPhoneExt)].filter(Boolean).join(", ")],
      ["Claim number", wc.claimNumber ?? ""],
      ["Adjuster", [wc.adjusterName, phoneText(wc.adjusterPhone, wc.adjusterPhoneExt)].filter(Boolean).join(", ")],
      ["Employer on workers' compensation claim", [wc.employerName, phoneText(wc.employerPhone, wc.employerPhoneExt)].filter(Boolean).join(", ")],
      ["Attorney", [wc.attorneyName, phoneText(wc.attorneyPhone, wc.attorneyPhoneExt)].filter(Boolean).join(", ")],
      ["Appeals Board or ADJ case number", wc.appealsCaseNumber ?? ""],
    );
  }
  if (app.recoveryHome === "Y") {
    additional.push([
      "Facility",
      <>
        {app.facility?.name ?? ""}
        <br />
        {addressBlock(app.facility?.address)}
        {app.facility?.phone ? <br /> : null}
        {phoneText(app.facility?.phone)}
      </>,
    ]);
  }
  if (app.custody === "Y") {
    additional.push([
      "Custody",
      [app.custodyDetails?.facilityName, showDate(app.custodyDetails?.from), app.custodyDetails?.to ? `to ${showDate(app.custodyDetails.to)}` : ""].filter(Boolean).join(" "),
    ]);
  }
  if (app.additionalComments) additional.push(["Additional comments", app.additionalComments]);

  const final: Row[] = [["Payment option", PAYMENT_OPTIONS.find(([v]) => v === app.paymentOption)?.[1] ?? ""]];
  if (app.paymentOption === "direct_deposit" && app.bank) {
    final.push(["Bank account", `${app.bank.accountType ?? ""} ending in ${(app.bank.accountNumber ?? "").slice(-4)}`]);
  }
  final.push(["Licensed health professional's name", app.healthProfessionalName ?? ""], ["HIPAA Authorization", app.hipaaAgreed ? "Agreed" : "Not agreed"]);

  return (
    <div id="main_pnlApplicationSummary">
      <Panel id="pnlSummaryPersonal" heading="Personal Information">
        <Kv
          id="Personal"
          single
          rows={[
            ["Legal Name", fullName(profile)],
            ["Social Security Number", maskSsn(profile.ssn)],
            ["Other Names and Social Security Numbers Used", otherNames],
          ]}
        />
      </Panel>
      <Panel id="pnlSummaryEligibility" heading="Eligibility">
        <Kv
          id="Eligibility"
          single
          rows={[
            ["Self employed", yesNoText(app.selfEmployed)],
            ["State government worker", yesNoText(app.stateGovWorker)],
            ["Job you normally do", app.occupation ?? ""],
            ["Job description", optText(JOB_DESCRIPTIONS, app.jobDescription)],
            ["Why you stopped working", app.whyStopped === "other" ? `${optText(WHY_STOPPED, app.whyStopped)}: ${app.whyStoppedOther ?? ""}` : optText(WHY_STOPPED, app.whyStopped)],
            ["Disability start date", showDate(app.disabilityStart)],
            ["Claim start date", app.differentStart === "Y" ? showDate(app.claimStart) : app.differentStart === "N" ? "Same as disability start date" : ""],
            ["Last day worked", showDate(app.lastDayWorked)],
            ["Recovered", app.recovered === "Y" ? `Yes, ${showDate(app.recoveredDate)}` : yesNoText(app.recovered)],
            ["Returned to regular work", app.returnedToWork === "Y" ? `Yes, ${showDate(app.returnedDate)}` : yesNoText(app.returnedToWork)],
            ["Work while on disability", yesNoText(app.workWhileDisabled)],
            ["Pay from employer while on disability", yesNoText(app.payFromEmployer)],
            ["Share benefit amount with employer", yesNoText(app.shareWithEmployer)],
            ["Disability caused by job", yesNoText(app.causedByJob)],
            ["Workers' Compensation", yesNoText(app.workersComp)],
            ["Alcoholic recovery home or drug-free facility", yesNoText(app.recoveryHome)],
            ["In custody of law enforcement", yesNoText(app.custody)],
          ]}
        />
      </Panel>
      <Panel id="pnlSummaryEmployers" heading="Employer Information">
        <Grid<ClaimEmployer>
          id="gvSummaryEmployers"
          rows={app.employers}
          columns={[
            { header: "Employer Name", cell: (e) => e.name },
            { header: "Employer Address", cell: (e) => addressBlock(e.address) },
            { header: "Employer Phone", cell: (e) => (e.phoneInternational ? (e.phone ?? "") : phoneText(e.phone, e.phoneExt)) },
            { header: "Last Day of Work", cell: (e) => showDate(e.lastDayWorked) },
          ]}
        />
      </Panel>
      {needsAdditionalInfo(app) || app.additionalComments ? (
        <Panel id="pnlSummaryAdditional" heading="Additional Information">
          <Kv id="Additional" single rows={additional} />
        </Panel>
      ) : null}
      <Panel id="pnlSummaryFinal" heading="Final Steps">
        <Kv id="Final" single rows={final} />
      </Panel>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Application Instructions                                            */
/* ------------------------------------------------------------------ */

const instructionsPage: Page = {
  key: "application-instructions",
  aspx: "InformationBeforeStartAndAfterFile.aspx",
  title: "Application Instructions",
  step: 0,
  requiredNote: false,
  buttons: { draft: false, cancel: false, backCenter: true },
  // Back from the first page leaves the wizard for "Apply for Benefits".
  back: () => undefined,
  view: () => (
    <div id="main_pnlInstructions" class="instructions">
      <h2>Prepare to Apply</h2>
      <p>You must apply:</p>
      <ul>
        <li>No earlier than 9 days after your disability begins.</li>
        <li>No later than 49 days after your disability begins.</li>
      </ul>
      <p>You'll need to provide details, such as:</p>
      <ul>
        <li>The date your disability started. We need to know the first day you were not able to do your regular work.</li>
        <li>Employment information, such as employer names, dates worked, addresses, and phone numbers.</li>
        <li>If you're receiving pay during your disability.</li>
      </ul>
      <p>
        <strong>Note</strong>: Your employer will be notified that you've applied. However, your medical information is confidential and will not be shared with your
        employer.
      </p>
      <h2>Medical Certification</h2>
      <p>
        After you submit your application, your licensed health professional must complete a medical certification. We cannot process your claim until we receive the
        medical certification.
      </p>
    </div>
  ),
};

/* ------------------------------------------------------------------ */
/* Step 1: Personal Information                                        */
/* ------------------------------------------------------------------ */

const OTHER_NAME_BLOCKS = [1, 2] as const;

const personalPage: Page = {
  key: "personal-information",
  aspx: "PersonalInformation.aspx",
  title: "Personal Information",
  step: 1,
  requiredNote: false,
  load: ({ app }) => {
    const v: Values = {};
    for (const k of OTHER_NAME_BLOCKS) {
      const n = app.otherNames[k - 1];
      v[`otherFirstName${k}`] = n?.firstName;
      v[`otherMiddleInitial${k}`] = n?.middleInitial;
      v[`otherLastName${k}`] = n?.lastName;
      v[`otherSuffix${k}`] = n?.suffix;
      v[`otherSsn${k}`] = n?.ssn;
    }
    return v;
  },
  view: ({ profile, values, errors }) => {
    const home = profile.phones.find((p) => !p.cell);
    const cell = profile.phones.find((p) => p.cell);
    const dob = showDate(profile.dob);
    return (
      <>
        <Panel id="pnlSection1" heading="Section 1 - Personal Information">
          <Kv
            id="Personal"
            rows={[
              ["Social Security Number", maskSsn(profile.ssn)],
              ["EDD Customer Account Number", profile.eddcan],
              ["Legal Name", fullName(profile)],
              ["California Driver License or ID Number", profile.cdl ?? ""],
              ["Date of Birth", dob ? `${dob.slice(0, 5)}-XXXX` : ""],
              ["Gender", profile.genderIdentity],
              ["Preferred Language", profile.spokenLanguage],
              null,
              ["Mailing Address", lines(addressLines(profile.mailingAddress).join("\n"))],
              ["Residence Address", lines(addressLines(profile.residenceAddress).join("\n"))],
              ["Home Phone Number", home ? (home.international ? home.number : formatPhone(home.number)) : ""],
              ["Cell Phone Number", cell ? (cell.international ? cell.number : formatPhone(cell.number)) : ""],
            ]}
          />
          <p>
            If your personal information has changed, select Save as Draft. To update your personal information before completing this form, select{" "}
            <a href="/sdio/profile">Profile</a>.
          </p>
        </Panel>
        <h2>Section 2 - Other Names and Social Security Numbers Used</h2>
        <p>
          Please enter any other names or other Social Security Numbers under which you have worked. If you have never worked under another name or Social Security
          Number please leave this section blank.
        </p>
        {OTHER_NAME_BLOCKS.map((k) => (
          <div id={`main_pnlOtherName${k}`} class="form-block">
            <CellRow>
              <TextCell name={`otherFirstName${k}`} label="First Name:" values={values} errors={errors} maxlength={30} />
              <TextCell name={`otherMiddleInitial${k}`} label="Middle Initial:" values={values} errors={errors} maxlength={1} size="tiny" />
            </CellRow>
            <CellRow>
              <TextCell name={`otherLastName${k}`} label="Last Name:" values={values} errors={errors} maxlength={30} />
              <TextCell name={`otherSuffix${k}`} label="Suffix:" values={values} errors={errors} maxlength={4} />
            </CellRow>
            <CellRow>
              <TextCell name={`otherSsn${k}`} label="Social Security Number:" values={values} errors={errors} maxlength={9} size="short" />
            </CellRow>
          </div>
        ))}
      </>
    );
  },
  save: ({ c, app }, chk) => {
    const names: OtherName[] = [];
    for (const k of OTHER_NAME_BLOCKS) {
      const entry: OtherName = { ...app.otherNames[k - 1] };
      const label = (what: string) => `Other Name ${k} ${what}`;
      const raw = (n: string) => field(c, `${n}${k}`);
      const nameRule = { max: 30, pattern: NAME_PATTERN, patternHint: NAME_HINT };
      keep(entry, "firstName", raw("otherFirstName"), chk.text(`otherFirstName${k}`, raw("otherFirstName"), label("First Name"), nameRule));
      const mi = chk.text(`otherMiddleInitial${k}`, raw("otherMiddleInitial"), label("Middle Initial"), { max: 1, pattern: /^[A-Za-z]$/, patternHint: "must be a letter" });
      keep(entry, "middleInitial", raw("otherMiddleInitial"), mi?.toUpperCase());
      keep(entry, "lastName", raw("otherLastName"), chk.text(`otherLastName${k}`, raw("otherLastName"), label("Last Name"), nameRule));
      keep(
        entry,
        "suffix",
        raw("otherSuffix"),
        chk.text(`otherSuffix${k}`, raw("otherSuffix"), label("Suffix"), { max: 4, pattern: /^[A-Za-z]{1,3}\.?$/, patternHint: "can only contain letters, for example Jr or III" }),
      );
      let ssn = chk.ssn(`otherSsn${k}`, raw("otherSsn"), label("Social Security Number"));
      if (ssn && !isValidSsn(ssn)) {
        chk.add(`otherSsn${k}`, `${label("Social Security Number")} is not a valid Social Security number.`);
        ssn = undefined;
      }
      keep(entry, "ssn", raw("otherSsn"), ssn);
      if ((raw("otherFirstName") || raw("otherMiddleInitial") || raw("otherSuffix")) && !raw("otherLastName")) {
        chk.add(`otherLastName${k}`, `${label("Last Name")} is required.`);
      }
      if (Object.values(entry).some(Boolean)) names.push(entry);
    }
    app.otherNames = names;
  },
};

/* ------------------------------------------------------------------ */
/* Step 2: Eligibility                                                 */
/* ------------------------------------------------------------------ */

const YES_NO_FIELDS = [
  ["selfEmployed", "Self Employed"],
  ["stateGovWorker", "State Government Worker"],
  ["differentStart", "Different Claim Start Date"],
  ["recovered", "Recovered"],
  ["returnedToWork", "Returned to Regular Work"],
  ["workWhileDisabled", "Work While on Disability"],
  ["payFromEmployer", "Pay From Employer"],
  ["shareWithEmployer", "Share Benefit Amount With Employer"],
  ["causedByJob", "Disability Caused by Job"],
  ["workersComp", "Workers' Compensation"],
  ["recoveryHome", "Alcoholic Recovery Home or Drug-Free Facility"],
  ["custody", "Custody of Law Enforcement"],
] as const satisfies ReadonlyArray<readonly [keyof DiApplication, string]>;

/** Answers that bring up a section of the Additional Information page. */
const TRIGGERS = ["stateGovWorker", "workWhileDisabled", "payFromEmployer", "workersComp", "recoveryHome", "custody"] as const;

const eligibilityPage: Page = {
  key: "eligibility",
  aspx: "InitialQuestions.aspx",
  title: "Eligibility",
  step: 2,
  load: ({ app }) => {
    const v: Values = {};
    for (const [name] of YES_NO_FIELDS) v[name] = app[name];
    return {
      ...v,
      occupation: app.occupation,
      jobDescription: app.jobDescription,
      whyStopped: app.whyStopped,
      whyStoppedOther: app.whyStoppedOther,
      disabilityStart: toDateInput(app.disabilityStart),
      claimStart: toDateInput(app.claimStart),
      lastDayWorked: toDateInput(app.lastDayWorked),
      recoveredDate: toDateInput(app.recoveredDate),
      returnedDate: toDateInput(app.returnedDate),
    };
  },
  view: ({ values, errors }) => (
    <>
      <h2>Employment Information</h2>
      <YesNoQ name="selfEmployed" label="Are you self employed?" required values={values} errors={errors} />
      <YesNoQ name="stateGovWorker" label="Are you a state government worker?" required values={values} errors={errors} />
      <TextQ
        name="occupation"
        label="What job do you normally do?"
        hint="For example, retail salesperson, construction worker, nurse."
        required
        values={values}
        errors={errors}
        maxlength={60}
      />
      <RadioQ
        name="jobDescription"
        label="How would you describe your job?"
        hint="Select the option that best applies to you."
        required
        options={JOB_DESCRIPTIONS}
        values={values}
        errors={errors}
      />
      <h2>Disability Information</h2>
      <p>
        To be eligible, you must be losing wages because a disability is preventing you from doing your regular work. This means you're not working or you're working
        reduced hours due to the disability.
      </p>
      <p>
        <strong>Note:</strong> If you've already recovered or returned to doing your regular work, you can still apply for benefits.
      </p>
      <SelectQ
        name="whyStopped"
        label="Why did you stop working?"
        hint="If you're working reduced hours, select the reason why."
        required
        options={WHY_STOPPED}
        values={values}
        errors={errors}
        postBack
      />
      <TextQ name="whyStoppedOther" label="Other Reason" required values={values} errors={errors} maxlength={FREE_TEXT_MAX} when="whyStopped=other" />
      <DateQ
        name="disabilityStart"
        label="When did your disability start?"
        hint="We need to know the first day you couldn't do your regular work because of your disability. Your licensed health professional will confirm this date."
        required
        values={values}
        errors={errors}
      />
      <YesNoQ name="differentStart" label="Do you want your claim to start on a different date?" required values={values} errors={errors} postBack />
      <DateQ name="claimStart" label="When do you want your claim to start?" required values={values} errors={errors} when="differentStart=Y" />
      <DateQ
        name="lastDayWorked"
        label="Before your disability started, when was the last day you worked?"
        hint="This does not include vacation, sick, or other time off."
        required
        values={values}
        errors={errors}
      />
      <YesNoQ name="recovered" label="Have you recovered from your disability?" required values={values} errors={errors} postBack />
      <DateQ name="recoveredDate" label="When did you recover?" required values={values} errors={errors} when="recovered=Y" />
      <YesNoQ name="returnedToWork" label="Have you returned to your regular work?" required values={values} errors={errors} postBack />
      <DateQ name="returnedDate" label="When did you return to your regular work?" required values={values} errors={errors} when="returnedToWork=Y" />
      <YesNoQ
        name="workWhileDisabled"
        label="Will you or did you work while on disability?"
        hint={
          <>
            If you're not sure, select <strong>No</strong>.
          </>
        }
        required
        values={values}
        errors={errors}
      />
      <YesNoQ
        name="payFromEmployer"
        label="Will you or did you receive any pay from your employer while on disability?"
        hint="This does not include paid time off (PTO) or vacation pay. If you're not sure, please contact your employer."
        required
        values={values}
        errors={errors}
      />
      <YesNoQ
        name="shareWithEmployer"
        label="Can we share your benefit payment amount with your employer?"
        hint="If your employer pays you while on disability, they need to know your benefit payment amount. We will not share your health information with your employer."
        required
        values={values}
        errors={errors}
      />
      <h2>Other Information</h2>
      <YesNoQ name="causedByJob" label="Was your disability caused by your job?" required values={values} errors={errors} />
      <YesNoQ
        name="workersComp"
        label="Have you filed or do you intend to file for Workers' Compensation benefits?"
        hint="Workers' Compensation provides benefits to workers whose disabilities were caused by their job."
        required
        values={values}
        errors={errors}
      />
      <YesNoQ name="recoveryHome" label="Do you live at an alcoholic recovery home or a drug-free facility?" required values={values} errors={errors} />
      <YesNoQ
        name="custody"
        label="At any time during your disability, were you in the custody of law enforcement because you were convicted of a crime?"
        required
        values={values}
        errors={errors}
      />
    </>
  ),
  save: (x, chk) => {
    const { c, app } = x;
    const before = TRIGGERS.filter((t) => app[t] === "Y");
    // Fields are checked in on-screen order so the error summary reads top to bottom.
    const yn = (name: (typeof YES_NO_FIELDS)[number][0]) => {
      const label = YES_NO_FIELDS.find(([n]) => n === name)![1];
      const raw = field(c, name);
      keep(app, name, raw, chk.yesNo(name, raw, label));
    };

    yn("selfEmployed");
    yn("stateGovWorker");
    const occupation = field(c, "occupation");
    keep(app, "occupation", occupation, chk.text("occupation", occupation, "Occupation", { required: true, max: 60 }));
    const job = field(c, "jobDescription");
    keep(app, "jobDescription", job, chk.oneOf("jobDescription", job, JOB_DESCRIPTIONS.map(([v]) => v), "Job Description"));
    const why = field(c, "whyStopped");
    keep(app, "whyStopped", why, chk.oneOf("whyStopped", why, WHY_STOPPED.map(([v]) => v), "Reason You Stopped Working"));
    if (why === "other") {
      const other = field(c, "whyStoppedOther");
      keep(app, "whyStoppedOther", other, chk.text("whyStoppedOther", other, "Other Reason", { required: true, max: FREE_TEXT_MAX }));
    } else app.whyStoppedOther = undefined;

    const startRaw = field(c, "disabilityStart");
    const start = chk.date("disabilityStart", startRaw, "Disability Start Date", { required: true, notFuture: true });
    keep(app, "disabilityStart", startRaw, start);
    // Range checks against the start date only run when this post carries a valid one.
    const against = (what: string): [CalDate | undefined, string] => [start, `${what}${start ? ` (${showDate(start)})` : ""}`];

    yn("differentStart");
    if (field(c, "differentStart") === "Y") {
      const raw = field(c, "claimStart");
      keep(app, "claimStart", raw, chk.date("claimStart", raw, "Claim Start Date", { required: true, notFuture: true, notBefore: against("Disability Start Date") }));
    } else app.claimStart = undefined;

    const ldwRaw = field(c, "lastDayWorked");
    keep(app, "lastDayWorked", ldwRaw, chk.date("lastDayWorked", ldwRaw, "Last Day Worked", { required: true, notFuture: true, notAfter: against("Disability Start Date") }));

    yn("recovered");
    if (field(c, "recovered") === "Y") {
      const raw = field(c, "recoveredDate");
      keep(app, "recoveredDate", raw, chk.date("recoveredDate", raw, "Recovery Date", { required: true, notFuture: true, notBefore: against("Disability Start Date") }));
    } else app.recoveredDate = undefined;

    yn("returnedToWork");
    if (field(c, "returnedToWork") === "Y") {
      const raw = field(c, "returnedDate");
      keep(app, "returnedDate", raw, chk.date("returnedDate", raw, "Return to Work Date", { required: true, notFuture: true, notBefore: against("Disability Start Date") }));
    } else app.returnedDate = undefined;

    for (const name of ["workWhileDisabled", "payFromEmployer", "shareWithEmployer", "causedByJob", "workersComp", "recoveryHome", "custody"] as const) yn(name);

    // A "No" removes the follow-up answers so stale details never reach the claim.
    if (app.stateGovWorker === "N") app.bargainingUnit = undefined;
    if (app.workWhileDisabled === "N") app.workDetails = undefined;
    if (app.payFromEmployer === "N") {
      app.payTypes = undefined;
      app.payOtherExplain = undefined;
    }
    if (app.workersComp === "N") app.workersCompDetails = undefined;
    if (app.recoveryHome === "N") app.facility = undefined;
    if (app.custody === "N") app.custodyDetails = undefined;
    if (!needsAdditionalInfo(app)) app.additionalComments = undefined;

    // A newly triggered section must be filled in before the claimant can go on.
    if (TRIGGERS.some((t) => app[t] === "Y" && !before.includes(t))) reopen(x, "additional-information");
  },
};

/* ------------------------------------------------------------------ */
/* Step 3: Employer Information                                        */
/* ------------------------------------------------------------------ */

/** The employer being added or edited, kept in `draft.work` between side pages. */
interface EmployerWork {
  /** Set when picked from search results; the name then comes from the employer file. */
  employerId?: string;
  name?: string;
  /** What was typed, for redisplay. */
  form: Values;
  /** The finished employer, once the details page passed validation. */
  ready?: ClaimEmployer;
  another?: YesNo;
  /** USPS version of `ready.address`, while the Address Validation page is up. */
  suggested?: Address;
  /** An entered address the claimant chose to keep after seeing the USPS version. */
  declined?: string;
}

interface SearchWork {
  name: string;
  results: string[];
}

const W_EMPLOYER = "diEmployer";
const W_SEARCH = "diEmployerSearch";

const employerWork = (x: X): EmployerWork | undefined => x.draft.work[W_EMPLOYER] as EmployerWork | undefined;
const searchWork = (x: X): SearchWork | undefined => x.draft.work[W_SEARCH] as SearchWork | undefined;

const DETAIL_FIELDS = [
  "employerName",
  "addressType",
  "country",
  "line1",
  "line2",
  "city",
  "state",
  "province",
  "zip",
  "postalCode",
  "phone",
  "phoneExt",
  "phoneInternational",
  "lastDayWorked",
  "anotherEmployer",
] as const;

const INTL_COUNTRIES = COUNTRIES.filter(([v]) => v !== "United States");

function addressKey(a: Address): string {
  return [a.country, a.line1, a.line2 ?? "", a.city, a.state, a.zip].join("|");
}

function addressFormValues(a: Address): Values {
  if (a.country === "United States") {
    return { addressType: "US", line1: a.line1, line2: a.line2, city: a.city, state: a.state, zip: a.zip };
  }
  return { addressType: "International", country: a.country, line1: a.line1, line2: a.line2, city: a.city, province: a.state, postalCode: a.zip };
}

function startSearch(x: X): string {
  x.draft.work[W_EMPLOYER] = undefined;
  x.draft.work[W_SEARCH] = undefined;
  return "employer-search";
}

/** Put the finished employer on the application and decide where to go next. */
function commitEmployer(x: X, w: EmployerWork): string {
  const employer = w.ready;
  if (!employer) return "employer-details";
  x.app.employers.push(employer);
  x.draft.work[W_EMPLOYER] = undefined;
  x.draft.work[W_SEARCH] = undefined;
  if (w.another === "Y" && x.app.employers.length < MAX_EMPLOYERS) return startSearch(x);
  return "employer-information";
}

const employersPage: Page = {
  key: "employer-information",
  aspx: "EmploymentSummary.aspx",
  title: "Employer Information",
  step: 3,
  requiredNote: false,
  view: ({ app }) => (
    <>
      <p>
        <Label id="lblInstructions">Add all employers you are currently working for. If you are not employed, add your most recent employer.</Label>
      </p>
      <h2>Current Employers</h2>
      <Grid<ClaimEmployer>
        id="gvEmployers"
        rows={app.employers}
        columns={[
          { header: "Employer Name", cell: (e) => e.name },
          { header: "Employer Address", cell: (e) => addressBlock(e.address) },
          { header: "Last Day of Work", cell: (e) => showDate(e.lastDayWorked) },
          {
            header: "Action",
            cell: (_e, i) => (
              <GridCommand grid="gvEmployers" command="Delete" index={i}>
                Delete
              </GridCommand>
            ),
          },
        ]}
      />
      <ButtonRow align="center">
        <Button id="cmdAddEmployer" text="Add Employer" />
      </ButtonRow>
    </>
  ),
  save: ({ app }, chk) => {
    if (app.employers.length === 0) chk.add("employers", "You must add at least one employer to continue.");
    if (app.employers.length > MAX_EMPLOYERS) chk.add("employers", `You can add up to ${MAX_EMPLOYERS} employers.`);
    const start = app.disabilityStart;
    if (start) {
      for (const e of app.employers) {
        if (e.lastDayWorked > start) {
          chk.add("employers", `Last Day of Work for ${e.name} cannot be after Disability Start Date (${showDate(start)}). Delete the employer and add it again with the correct date.`);
        }
      }
    }
  },
  action: (action, x, chk) => {
    if (action === "addEmployer") {
      if (x.app.employers.length >= MAX_EMPLOYERS) {
        chk.add("employers", `You can add up to ${MAX_EMPLOYERS} employers.`);
        return;
      }
      return startSearch(x);
    }
    const row = /^delete:(\d+)$/.exec(action);
    if (row && x.app.employers[Number(row[1])]) x.app.employers.splice(Number(row[1]), 1);
    return;
  },
};

function runSearch(x: X, chk: Checker): void {
  const raw = field(x.c, "employerName");
  const name = chk.text("employerName", raw, "Employer Name", { required: true, max: 60 });
  if (!name) {
    x.draft.work[W_SEARCH] = undefined;
    return;
  }
  x.draft.work[W_SEARCH] = { name, results: searchEmployers(x.ep, name).map((e) => e.id) } satisfies SearchWork;
}

const employerSearchPage: Page = {
  key: "employer-search",
  aspx: "EmployerSearch.aspx",
  title: "Employer Search",
  step: 3,
  sub: true,
  buttons: false,
  load: (x) => ({ employerName: searchWork(x)?.name ?? "" }),
  view: (x) => {
    const { values, errors } = x;
    const search = searchWork(x);
    const results = (search?.results ?? []).map((id) => employerById(x.ep, id)).filter((e) => e !== undefined);
    return (
      <>
        <TextWithButtonQ
          name="employerName"
          label="Employer Name"
          hint={
            <>
              You can use the name on your paystub or W-2. If you are self employed, select <strong>Employer Not Found</strong>.
            </>
          }
          required
          values={values}
          errors={errors}
          maxlength={60}
          button={{ id: "cmdSearch", text: "Search" }}
        />
        {search ? (
          <>
            <h2>Search Results</h2>
            <Grid
              id="gvSearchResults"
              rows={results}
              empty="No Results Found"
              columns={[
                {
                  header: "Employer Name",
                  cell: (e, i) => (
                    <GridCommand grid="gvSearchResults" command="Select" index={i}>
                      {e.name}
                    </GridCommand>
                  ),
                },
              ]}
            />
          </>
        ) : null}
        <ButtonBar left={<Button id="cmdBack" text="Back" />} center={<Button id="cmdEmployerNotFound" text="Employer Not Found" auto />} />
      </>
    );
  },
  // Pressing Enter posts "next" on some browsers; treat it as Search.
  save: (x, chk) => runSearch(x, chk),
  next: () => "employer-search",
  back: () => "employer-information",
  action: (action, x, chk) => {
    if (action === "search") {
      runSearch(x, chk);
      return;
    }
    if (action === "employerNotFound") {
      x.draft.work[W_EMPLOYER] = { form: { addressType: "US", state: "CA" } } satisfies EmployerWork;
      return "employer-details";
    }
    // A results row: the grid posts the row number, counted over the employers that were drawn.
    const row = /^select:(\d+)$/.exec(action)?.[1];
    const drawn = (searchWork(x)?.results ?? []).map((id) => employerById(x.ep, id)).filter((e) => e !== undefined);
    const employer = row === undefined ? undefined : drawn[Number(row)];
    if (!employer) return;
    x.draft.work[W_EMPLOYER] = {
      employerId: employer.id,
      name: employer.name,
      form: addressFormValues(employer.address),
    } satisfies EmployerWork;
    return "employer-details";
  },
};

const employerDetailsPage: Page = {
  key: "employer-details",
  aspx: "AddNewEmployer.aspx",
  title: "Employer Details",
  step: 3,
  sub: true,
  load: (x) => employerWork(x)?.form ?? { addressType: "US", state: "CA" },
  view: (x) => {
    const { values, errors } = x;
    const w = employerWork(x);
    const manual = !w?.employerId;
    return (
      <>
        <p class="lead-in">
          You can use the information from your paystub or W-2.
          {manual ? (
            <>
              {" "}
              If you're self employed, enter "Self" for <strong>Employer Name</strong>.
            </>
          ) : null}
        </p>
        {manual ? (
          <TextQ name="employerName" label="Employer Name" required values={values} errors={errors} maxlength={60} />
        ) : (
          <ReadOnlyQ name="employerName" label="Employer Name">
            {w?.name ?? ""}
          </ReadOnlyQ>
        )}
        <RadioQ
          name="addressType"
          label="Mailing Address"
          inline
          options={[
            ["US", "US"],
            ["International", "International"],
          ]}
          values={values}
          errors={errors}
          postBack
          below
        />
        <SelectQ name="country" label="Country" required={manual} options={INTL_COUNTRIES} values={values} errors={errors} when="addressType=International" />
        <TextQ name="line1" label="Address 1" required={manual} values={values} errors={errors} maxlength={40} />
        <TextQ name="line2" label="Address 2" values={values} errors={errors} maxlength={40} />
        <TextQ name="city" label="City" required={manual} values={values} errors={errors} maxlength={30} />
        <SelectQ name="state" label="State" required={manual} options={STATE_CODES} values={values} errors={errors} placeholder={null} size="tiny" when="addressType=US" />
        <TextQ name="province" label="State or Province" values={values} errors={errors} maxlength={30} when="addressType=International" />
        <TextQ name="zip" label="ZIP Code" required={manual} values={values} errors={errors} maxlength={10} when="addressType=US" />
        <TextQ name="postalCode" label="Postal Code" required={manual} values={values} errors={errors} maxlength={10} when="addressType=International" />
        <PhoneExtQ name="phone" ext="phoneExt" international="phoneInternational" label="Employer Phone" values={values} errors={errors} maxlength={15} />
        <DateQ
          name="lastDayWorked"
          label="Before your disability started, when was the last day you worked for this employer?"
          hint="This does not include vacation, sick, or other time off."
          required
          values={values}
          errors={errors}
        />
        <YesNoQ name="anotherEmployer" label="Do you need to add another current employer?" required values={values} errors={errors} />
      </>
    );
  },
  save: (x, chk) => {
    const { c, app } = x;
    let w = employerWork(x);
    if (!w) {
      w = { form: {} };
      x.draft.work[W_EMPLOYER] = w;
    }
    const form: Values = {};
    for (const n of DETAIL_FIELDS) form[n] = field(c, n);
    w.form = form;
    w.ready = undefined;

    const manual = !w.employerId;
    const fileEmployer = employerById(x.ep, w.employerId);
    const name = manual
      ? chk.text("employerName", field(c, "employerName"), "Employer Name", { required: true, max: 60, pattern: EMPLOYER_NAME_PATTERN, patternHint: EMPLOYER_NAME_HINT })
      : w.name;

    const addressType = (chk.oneOf("addressType", field(c, "addressType") || "US", ["US", "International"], "Mailing Address") ?? "US") as ClaimEmployer["addressType"];
    const typed = ["line1", "line2", "city", "province", "zip", "postalCode"].some((n) => field(c, n) !== "");
    let address: Address | undefined;
    if (!manual && !typed && fileEmployer) {
      // Picked from search and the address left blank: use the address on the employer file.
      address = fileEmployer.address;
    } else {
      const line1 = chk.text("line1", field(c, "line1"), "Address 1", { required: true, max: 40 });
      const line2 = chk.text("line2", field(c, "line2"), "Address 2", { max: 40 });
      const city = chk.text("city", field(c, "city"), "City", { required: true, max: 30, pattern: /^[A-Za-z .'-]+$/, patternHint: "can only contain letters" });
      if (addressType === "US") {
        const state = chk.oneOf("state", field(c, "state"), US_STATES.map(([s]) => s), "State");
        const zip = chk.zip("zip", field(c, "zip"), "ZIP Code");
        if (line1 && city && state && zip) address = { country: "United States", line1, line2, city, state, zip };
      } else {
        const country = chk.oneOf("country", field(c, "country"), INTL_COUNTRIES.map(([v]) => v), "Country");
        const province = chk.text("province", field(c, "province"), "State or Province", { max: 30 });
        const postal = chk.text("postalCode", field(c, "postalCode"), "Postal Code", { required: true, max: 10 });
        if (line1 && city && country && postal) address = { country, line1, line2, city, state: province ?? "", zip: postal };
      }
    }

    const international = checked(c, "phoneInternational");
    const phone = chk.phone("phone", field(c, "phone"), "Employer Phone", { international });
    const phoneExt = chk.text("phoneExt", field(c, "phoneExt"), "Extension", { max: 6, pattern: DIGITS, patternHint: "must contain numbers only" });
    const start = app.disabilityStart;
    const lastDayWorked = chk.date("lastDayWorked", field(c, "lastDayWorked"), "Last Day Worked for This Employer", {
      required: true,
      notFuture: true,
      notAfter: [start, `Disability Start Date${start ? ` (${showDate(start)})` : ""}`],
    });
    w.another = chk.yesNo("anotherEmployer", field(c, "anotherEmployer"), "Add Another Employer");

    if (chk.ok && name && address && lastDayWorked) {
      w.ready = {
        employerId: w.employerId,
        name,
        addressType,
        address,
        phone,
        phoneExt: phone ? phoneExt : undefined,
        phoneInternational: phone ? international : undefined,
        lastDayWorked,
      };
    }
  },
  next: (x) => {
    const w = employerWork(x);
    if (!w?.ready) return "employer-details";
    const entered = w.ready.address;
    if (entered.country === "United States") {
      const suggested = standardizeAddress(entered);
      if (sameAddress(entered, suggested)) w.ready.addressStandardized = true;
      else if (w.declined === addressKey(entered)) w.ready.addressStandardized = false;
      else if (x.ep.faults.addressSuggestion) {
        w.suggested = suggested;
        return "address-validation";
      }
    }
    return commitEmployer(x, w);
  },
  back: () => "employer-search",
};

function uspsLines(a: Address): Child {
  const zip = a.zip.replace("-", " - ");
  return lines([a.line1, a.line2, `${a.city} ${a.state} ${zip}`].filter(Boolean).join("\n"));
}

/** The claimant took the USPS version of the address. */
function acceptAddress(x: X): string {
  const w = employerWork(x);
  if (!w?.ready) return "employer-information";
  if (w.suggested) {
    w.ready.address = w.suggested;
    w.ready.addressStandardized = true;
    w.suggested = undefined;
  }
  return commitEmployer(x, w);
}

const addressValidationPage: Page = {
  key: "address-validation",
  aspx: "EmployerAddressValidation.aspx",
  title: "Employment Details (Add Employer)",
  // The tutorial shows this page with no step bar.
  step: 0,
  sub: true,
  buttons: false,
  view: (x) => {
    const w = employerWork(x);
    if (!w?.ready || !w.suggested) {
      return (
        <>
          <p>
            <Label id="lblNoAddress">There is no employer address to verify.</Label>
          </p>
          <ButtonRow>
            <Button id="cmdBack" text="Back" />
          </ButtonRow>
        </>
      );
    }
    return (
      <div id="main_pnlAddressValidation" class="address-validation">
        <h2>Address Validation</h2>
        <p>The address you have provided has been updated to meet USPS standards. Please verify the address is correct.</p>
        <h2>Entered Address</h2>
        <p class="address-block">
          <Label id="lblEnteredAddress">{uspsLines(w.ready.address)}</Label>
        </p>
        <h2>Updated Address</h2>
        <p class="address-block">
          <Label id="lblUpdatedAddress">{uspsLines(w.suggested)}</Label>
        </p>
        <p>Would you like to proceed with the standardized address? Select 'Yes' to proceed or 'No' to return to correct the address.</p>
        <ButtonRow align="center">
          <Button id="cmdNo" text="No" />
          <Button id="cmdYes" text="Yes" />
        </ButtonRow>
      </div>
    );
  },
  next: acceptAddress,
  back: () => "employer-details",
  action: (action, x) => {
    if (action === "yes") return acceptAddress(x);
    const w = employerWork(x);
    if (action !== "no" || !w) return;
    // Keep the address as typed; if it comes back unchanged it is accepted as entered.
    if (w.ready) w.declined = addressKey(w.ready.address);
    w.ready = undefined;
    w.suggested = undefined;
    return "employer-details";
  },
};

/* ------------------------------------------------------------------ */
/* Step 4: Additional Information (inferred; see file header)          */
/* ------------------------------------------------------------------ */

const WC_PHONES = [
  ["wcInsurerPhone", "wcInsurerPhoneExt", "insurerPhone", "insurerPhoneExt", "Insurance Company Phone"],
  ["wcAdjusterPhone", "wcAdjusterPhoneExt", "adjusterPhone", "adjusterPhoneExt", "Adjuster's Phone"],
  ["wcEmployerPhone", "wcEmployerPhoneExt", "employerPhone", "employerPhoneExt", "Employer's Phone"],
  ["wcAttorneyPhone", "wcAttorneyPhoneExt", "attorneyPhone", "attorneyPhoneExt", "Attorney's Phone"],
] as const satisfies ReadonlyArray<readonly [string, string, keyof WorkersCompDetails, keyof WorkersCompDetails, string]>;

const additionalPage: Page = {
  key: "additional-information",
  aspx: "AdditionalInformation.aspx",
  title: "Additional Information",
  step: 4,
  skip: ({ app }) => !needsAdditionalInfo(app),
  load: ({ app }) => {
    const wc = app.workersCompDetails ?? {};
    const others = wc.otherInjuryDates ?? [];
    return {
      bargainingUnit: app.bargainingUnit,
      firstDayWorked: toDateInput(app.workDetails?.firstDayWorked),
      workSchedule: app.workDetails?.schedule,
      payTypes: app.payTypes ?? [],
      payOtherExplain: app.payOtherExplain,
      wcInjuryDate: toDateInput(wc.injuryDate),
      wcInjuryDate2: toDateInput(others[0]),
      wcInjuryDate3: toDateInput(others[1]),
      wcInjuryDate4: toDateInput(others[2]),
      wcInsurerName: wc.insurerName,
      wcInsurerPhone: wc.insurerPhone,
      wcInsurerPhoneExt: wc.insurerPhoneExt,
      ...addressValues("wcInsurer_", wc.insurerAddress),
      wcClaimNumber: wc.claimNumber,
      wcAdjusterName: wc.adjusterName,
      wcAdjusterPhone: wc.adjusterPhone,
      wcAdjusterPhoneExt: wc.adjusterPhoneExt,
      wcEmployerName: wc.employerName,
      wcEmployerPhone: wc.employerPhone,
      wcEmployerPhoneExt: wc.employerPhoneExt,
      wcAttorneyName: wc.attorneyName,
      wcAttorneyPhone: wc.attorneyPhone,
      wcAttorneyPhoneExt: wc.attorneyPhoneExt,
      ...addressValues("wcAttorney_", wc.attorneyAddress),
      wcAppealsCaseNumber: wc.appealsCaseNumber,
      facilityName: app.facility?.name,
      facilityPhone: app.facility?.phone,
      ...addressValues("facility_", app.facility?.address),
      custodyFacility: app.custodyDetails?.facilityName,
      custodyFrom: toDateInput(app.custodyDetails?.from),
      custodyTo: toDateInput(app.custodyDetails?.to),
      additionalComments: app.additionalComments,
    };
  },
  view: ({ app, values, errors }) => (
    <>
      <p>Answer the following questions about the answers you gave on the Eligibility page.</p>
      {app.stateGovWorker === "Y" ? (
        <div id="main_pnlStateWorker">
          <h2>State Government Worker</h2>
          <TextQ
            name="bargainingUnit"
            label="Bargaining Unit Number"
            hint="You said you are a state government worker. Enter your bargaining unit number, for example 1."
            required
            values={values}
            errors={errors}
            maxlength={2}
            size="tiny"
          />
        </div>
      ) : null}
      {app.workWhileDisabled === "Y" ? (
        <div id="main_pnlWork">
          <h2>Work While on Disability</h2>
          <DateQ
            name="firstDayWorked"
            label="Since your disability began, what is the first day you worked or will work?"
            hint="Include full or partial days."
            required
            values={values}
            errors={errors}
          />
          <TextAreaQ
            name="workSchedule"
            label="Describe the days and hours you worked or will work while on disability."
            hint="For example, Monday through Friday, 4 hours a day."
            required
            values={values}
            errors={errors}
            maxlength={FREE_TEXT_MAX}
          />
        </div>
      ) : null}
      {app.payFromEmployer === "Y" ? (
        <div id="main_pnlPay">
          <h2>Pay From Your Employer</h2>
          <Question
            name="payTypes"
            label="If your employer(s) continued or will continue to pay you during your disability, indicate type of pay:"
            hint='If your employer will supplement benefits with your paid leave, select other and write in "integrate."'
            required
            errors={errors}
          >
            <CheckGroup name="payTypes" options={PAY_TYPES} values={values} postBack />
          </Question>
          <TextQ name="payOtherExplain" label="Other Type of Pay" required values={values} errors={errors} maxlength={FREE_TEXT_MAX} when="payTypes=other" />
        </div>
      ) : null}
      {app.workersComp === "Y" ? (
        <div id="main_pnlWorkersComp">
          <h2>Workers' Compensation</h2>
          <DateQ name="wcInjuryDate" label="Date(s) of injury shown on your workers' compensation claim" required values={values} errors={errors} />
          <DateQ name="wcInjuryDate2" label="Other date of injury" values={values} errors={errors} />
          <DateQ name="wcInjuryDate3" label="Other date of injury" values={values} errors={errors} />
          <DateQ name="wcInjuryDate4" label="Other date of injury" values={values} errors={errors} />
          <TextQ name="wcInsurerName" label="Workers' compensation insurance company name" values={values} errors={errors} maxlength={60} />
          <PhoneExtQ name="wcInsurerPhone" ext="wcInsurerPhoneExt" label="Insurance company phone number" values={values} errors={errors} />
          <h3>Insurance Company Address</h3>
          <OptionalAddressQ prefix="wcInsurer_" values={values} errors={errors} />
          <TextQ name="wcClaimNumber" label="Workers' Compensation Claim Number" values={values} errors={errors} maxlength={30} />
          <TextQ name="wcAdjusterName" label="Workers' Compensation Adjuster's Name" values={values} errors={errors} maxlength={60} />
          <PhoneExtQ name="wcAdjusterPhone" ext="wcAdjusterPhoneExt" label="Adjuster's phone number" values={values} errors={errors} />
          <TextQ name="wcEmployerName" label="Employer's name shown on your workers' compensation claim" required values={values} errors={errors} maxlength={60} />
          <PhoneExtQ name="wcEmployerPhone" ext="wcEmployerPhoneExt" label="Employer's phone number" values={values} errors={errors} />
          <TextQ name="wcAttorneyName" label="Your attorney's name (if any) for your workers' compensation case" values={values} errors={errors} maxlength={60} />
          <PhoneExtQ name="wcAttorneyPhone" ext="wcAttorneyPhoneExt" label="Attorney's phone number" values={values} errors={errors} />
          <h3>Attorney's Address</h3>
          <OptionalAddressQ prefix="wcAttorney_" values={values} errors={errors} />
          <TextQ name="wcAppealsCaseNumber" label="Workers' Compensation Appeals Board or ADJ Case Number" values={values} errors={errors} maxlength={30} />
        </div>
      ) : null}
      {app.recoveryHome === "Y" ? (
        <div id="main_pnlFacility">
          <h2>Alcoholic Recovery Home or Drug-Free Facility</h2>
          <p>If you are a resident of an alcoholic recovery home or a drug-free residential facility, provide the following:</p>
          <TextQ name="facilityName" label="Name of facility" required values={values} errors={errors} maxlength={60} />
          <OptionalAddressQ prefix="facility_" values={values} errors={errors} required />
          <TextQ name="facilityPhone" label="Area Code and Phone Number" values={values} errors={errors} placeholder="(No dashes or spaces)" maxlength={10} type="tel" />
        </div>
      ) : null}
      {app.custody === "Y" ? (
        <div id="main_pnlCustody">
          <h2>Custody of Law Enforcement</h2>
          <TextQ name="custodyFacility" label="Name of the jail, prison, or other facility" required values={values} errors={errors} maxlength={60} />
          <DateQ name="custodyFrom" label="Date you entered custody" required values={values} errors={errors} />
          <DateQ name="custodyTo" label="Date you were released" hint="Leave blank if you are still in custody." values={values} errors={errors} />
        </div>
      ) : null}
      <h2>Additional Comments</h2>
      <TextAreaQ name="additionalComments" label="Additional Comments" hint="Tell us anything else we should know about your claim." values={values} errors={errors} maxlength={FREE_TEXT_MAX} />
    </>
  ),
  save: ({ c, app }, chk) => {
    const start = app.disabilityStart;
    const startNote = `Disability Start Date${start ? ` (${showDate(start)})` : ""}`;

    if (app.stateGovWorker === "Y") {
      const raw = field(c, "bargainingUnit");
      let unit = chk.text("bargainingUnit", raw, "Bargaining Unit Number", { required: true, max: 2, pattern: DIGITS, patternHint: "must contain numbers only" });
      if (unit && (Number(unit) < 1 || Number(unit) > 21)) {
        chk.add("bargainingUnit", "Bargaining Unit Number must be a number from 1 to 21.");
        unit = undefined;
      }
      keep(app, "bargainingUnit", raw, unit ? String(Number(unit)) : undefined);
    } else app.bargainingUnit = undefined;

    if (app.workWhileDisabled === "Y") {
      const details = { ...app.workDetails };
      const dayRaw = field(c, "firstDayWorked");
      keep(details, "firstDayWorked", dayRaw, chk.date("firstDayWorked", dayRaw, "First Day Worked", { required: true, notBefore: [start, startNote] }));
      const scheduleRaw = field(c, "workSchedule");
      keep(details, "schedule", scheduleRaw, chk.text("workSchedule", scheduleRaw, "Work Schedule", { required: true, max: FREE_TEXT_MAX }));
      app.workDetails = details;
    } else app.workDetails = undefined;

    if (app.payFromEmployer === "Y") {
      const picked = fields(c, "payTypes");
      const allowed = PAY_TYPES.map(([v]) => v);
      if (picked.length === 0) {
        chk.add("payTypes", "Type of Pay is required.");
        app.payTypes = undefined;
      } else if (picked.some((p) => !allowed.includes(p))) chk.add("payTypes", "Type of Pay is not a valid selection.");
      else app.payTypes = allowed.filter((v) => picked.includes(v));
      if (picked.includes("other")) {
        const raw = field(c, "payOtherExplain");
        keep(app, "payOtherExplain", raw, chk.text("payOtherExplain", raw, "Other Type of Pay", { required: true, max: FREE_TEXT_MAX }));
      } else app.payOtherExplain = undefined;
    } else {
      app.payTypes = undefined;
      app.payOtherExplain = undefined;
    }

    if (app.workersComp === "Y") {
      const wc: WorkersCompDetails = { ...app.workersCompDetails };
      const injuryRaw = field(c, "wcInjuryDate");
      keep(wc, "injuryDate", injuryRaw, chk.date("wcInjuryDate", injuryRaw, "Date of Injury", { required: true, notFuture: true }));
      const others: CalDate[] = [];
      for (const n of ["wcInjuryDate2", "wcInjuryDate3", "wcInjuryDate4"]) {
        const d = chk.date(n, field(c, n), "Other Date of Injury", { notFuture: true });
        if (d) others.push(d);
      }
      wc.otherInjuryDates = others.length ? others : undefined;
      const text = (name: string, key: keyof WorkersCompDetails, label: string, required = false, max = 60) => {
        const raw = field(c, name);
        keep(wc, key, raw, chk.text(name, raw, label, { required, max }) as never);
      };
      text("wcInsurerName", "insurerName", "Insurance Company Name");
      text("wcClaimNumber", "claimNumber", "Workers' Compensation Claim Number", false, 30);
      text("wcAdjusterName", "adjusterName", "Adjuster's Name");
      text("wcEmployerName", "employerName", "Employer's Name on Workers' Compensation Claim", true);
      text("wcAttorneyName", "attorneyName", "Attorney's Name");
      text("wcAppealsCaseNumber", "appealsCaseNumber", "Appeals Board or ADJ Case Number", false, 30);
      for (const [name, ext, key, extKey, label] of WC_PHONES) {
        const raw = field(c, name);
        keep(wc, key, raw, chk.phone(name, raw, label));
        const extRaw = field(c, ext);
        keep(wc, extKey, extRaw, chk.text(ext, extRaw, `${label} Extension`, { max: 6, pattern: DIGITS, patternHint: "must contain numbers only" }));
      }
      const insurer = readOptionalAddress(c, chk, "wcInsurer_", "Insurance Company");
      if (insurer === null) wc.insurerAddress = undefined;
      else if (insurer) wc.insurerAddress = insurer;
      const attorney = readOptionalAddress(c, chk, "wcAttorney_", "Attorney");
      if (attorney === null) wc.attorneyAddress = undefined;
      else if (attorney) wc.attorneyAddress = attorney;
      app.workersCompDetails = wc;
    } else app.workersCompDetails = undefined;

    if (app.recoveryHome === "Y") {
      const facility = { ...app.facility };
      const nameRaw = field(c, "facilityName");
      keep(facility, "name", nameRaw, chk.text("facilityName", nameRaw, "Name of Facility", { required: true, max: 60 }));
      const phoneRaw = field(c, "facilityPhone");
      keep(facility, "phone", phoneRaw, chk.phone("facilityPhone", phoneRaw, "Facility Phone"));
      const address = readOptionalAddress(c, chk, "facility_", "Facility", true);
      if (address) facility.address = address;
      app.facility = facility;
    } else app.facility = undefined;

    if (app.custody === "Y") {
      const custody = { ...app.custodyDetails };
      const nameRaw = field(c, "custodyFacility");
      keep(custody, "facilityName", nameRaw, chk.text("custodyFacility", nameRaw, "Name of Facility", { required: true, max: 60 }));
      const fromRaw = field(c, "custodyFrom");
      const from = chk.date("custodyFrom", fromRaw, "Date You Entered Custody", { required: true, notFuture: true });
      keep(custody, "from", fromRaw, from);
      const toRaw = field(c, "custodyTo");
      keep(custody, "to", toRaw, chk.date("custodyTo", toRaw, "Date You Were Released", { notFuture: true, notBefore: [from, "Date You Entered Custody"] }));
      app.custodyDetails = custody;
    } else app.custodyDetails = undefined;

    const comments = field(c, "additionalComments");
    keep(app, "additionalComments", comments, chk.text("additionalComments", comments, "Additional Comments", { max: FREE_TEXT_MAX }));
  },
};

/* ------------------------------------------------------------------ */
/* Step 5: Final Steps                                                 */
/* ------------------------------------------------------------------ */

const paymentPage: Page = {
  key: "benefit-payment-options",
  aspx: "BenefitPaymentOptions.aspx",
  title: "Benefit Payment Options",
  step: 5,
  load: ({ app }) => ({ paymentOption: app.paymentOption, debitDisclosure: app.debitDisclosure ? "on" : "" }),
  view: ({ values, errors }) => (
    <>
      <p>If you're eligible for benefits, you have three options to receive your benefit payments.</p>
      <DescribedRadioQ name="paymentOption" label="Select your payment option." required options={PAYMENT_OPTIONS} values={values} errors={errors} />
      <CheckQ name="debitDisclosure" values={values} errors={errors}>
        I have reviewed the <ExternalLink url="https://edd.ca.gov/en/about_edd/the_edd_debit_card/">Debit Card Fees and Disclosures</ExternalLink>.
      </CheckQ>
    </>
  ),
  save: (x, chk) => {
    const { c, app } = x;
    const raw = field(c, "paymentOption");
    const option = chk.oneOf("paymentOption", raw, PAYMENT_OPTIONS.map(([v]) => v), "Payment Option") as PaymentOption | undefined;
    keep(app, "paymentOption", raw, option);
    const disclosure = checked(c, "debitDisclosure");
    if (app.paymentOption === "debit_card") {
      if (!disclosure) chk.add("debitDisclosure", "You must review the Debit Card Fees and Disclosures to select Debit Card.");
      app.debitDisclosure = disclosure;
    } else app.debitDisclosure = undefined;
    if (app.paymentOption !== "direct_deposit") {
      app.bank = undefined;
      reopen(x, "banking-information");
    }
  },
};

type BankDraft = Partial<NonNullable<DiApplication["bank"]>>;

const bankingPage: Page = {
  key: "banking-information",
  // Hosted by the payment processor, not by SDI Online: see views/money-network.tsx.
  hosted: true,
  aspx: "direct-deposit",
  title: "Enter Your Banking Information",
  step: 5,
  requiredNote: false,
  skip: ({ app }) => app.paymentOption !== "direct_deposit",
  buttons: false,
  load: ({ app }) => ({
    routingNumber: app.bank?.routingNumber,
    accountNumber: app.bank?.accountNumber,
    confirmAccountNumber: app.bank?.confirmAccountNumber,
    accountType: app.bank?.accountType,
    termsAccepted: app.bank?.termsAccepted ? "on" : "",
  }),
  view: ({ profile, values, errors }) => <BankingForm firstName={profile.firstName} lastName={profile.lastName} values={values} errors={errors} />,
  save: ({ c, app }, chk) => {
    const bank: BankDraft = { ...app.bank };
    const routingRaw = field(c, "routingNumber");
    let routing: string | undefined;
    if (chk.required("routingNumber", routingRaw, "Routing Number")) {
      if (!/^\d{9}$/.test(routingRaw)) chk.add("routingNumber", "Routing number must be 9 digits.");
      else if (!isRoutingNumber(routingRaw)) chk.add("routingNumber", "Routing Number is not a valid bank routing number.");
      else routing = routingRaw;
    }
    keep(bank, "routingNumber", routingRaw, routing);

    const accountRaw = field(c, "accountNumber");
    let account: string | undefined;
    if (chk.required("accountNumber", accountRaw, "Account Number")) {
      if (!/^\d{5,17}$/.test(accountRaw)) chk.add("accountNumber", "Account number must be 5-17 digits.");
      else account = accountRaw;
    }
    keep(bank, "accountNumber", accountRaw, account);

    const confirmRaw = field(c, "confirmAccountNumber");
    let confirm: string | undefined;
    if (chk.required("confirmAccountNumber", confirmRaw, "Confirm Account Number")) {
      if (confirmRaw !== accountRaw) chk.add("confirmAccountNumber", "Confirm Account Number must match Account Number.");
      else confirm = confirmRaw;
    }
    keep(bank, "confirmAccountNumber", confirmRaw, confirm);

    const typeRaw = field(c, "accountType");
    keep(bank, "accountType", typeRaw, chk.oneOf("accountType", typeRaw, ["Checking", "Savings"], "Account Type") as BankDraft["accountType"]);

    bank.termsAccepted = checked(c, "termsAccepted");
    if (!bank.termsAccepted) chk.add("termsAccepted", "You must read and agree to the terms of use and disclosures.");
    // A draft may hold an incomplete account; Next only passes once every part is valid.
    app.bank = bank as DiApplication["bank"];
  },
};

const medicalPage: Page = {
  key: "medical-authorization",
  aspx: "MedicalAuthorization.aspx",
  title: "Medical Authorization",
  step: 5,
  load: ({ app }) => ({ healthProfessionalName: app.healthProfessionalName, hipaaAgreed: app.hipaaAgreed ? "on" : "" }),
  view: ({ values, errors }) => (
    <>
      <p>
        The following Health Insurance Portability and Accountability Act (HIPAA) authorization allows the licensed health professional treating your disability to
        share health information with us. The EDD is unable to process your application without your HIPPA authorization.
      </p>
      <TextQ name="healthProfessionalName" label="Licensed Health Professional's Name" values={values} errors={errors} maxlength={60} beside />
      <h2>HIPAA Authorization</h2>
      <p>
        I allow the health professional above to share my health information with the California Employment Development Department (EDD) to process my application
        for disability benefits. I allow the EDD to view copies of any medical, billing, and vocational rehabilitation records related to my disability.
      </p>
      <p>
        I understand that the EDD is not a health plan or health care provider, so the information shared with the EDD may no longer be protected by HIPAA. The EDD can
        only share information as required or permitted by law.
      </p>
      <p>I understand that:</p>
      <ul>
        <li>This authorization is voluntarily and lasts until my claim for disability ends.</li>
        <li>I can receive a copy of this authorization.</li>
      </ul>
      <h3>Taking Back the Authorization</h3>
      <p>
        I understand that taking back this authorization may result in losing benefits. If I want to take back this authorization, I must send a written request to:
      </p>
      <p class="indent">
        EDD, DI Branch MIC 29,
        <br />
        PO Box 826880
        <br />
        Sacramento, CA 94280
      </p>
      <p>The authorization will stop the day the written request is received.</p>
      <CheckQ name="hipaaAgreed" required values={values} errors={errors}>
        I agree to the HIPAA Authorization.
      </CheckQ>
    </>
  ),
  save: ({ c, app }, chk) => {
    const raw = field(c, "healthProfessionalName");
    keep(
      app,
      "healthProfessionalName",
      raw,
      chk.text("healthProfessionalName", raw, "Licensed Health Professional's Name", {
        max: 60,
        pattern: /^[A-Za-z][A-Za-z .,'-]*$/,
        patternHint: "can only contain letters, spaces, hyphens, apostrophes, commas and periods",
      }),
    );
    app.hipaaAgreed = checked(c, "hipaaAgreed");
    if (!app.hipaaAgreed) chk.add("hipaaAgreed", "You must agree to the HIPAA Authorization.");
  },
};

const declarationPage: Page = {
  key: "declaration",
  aspx: "Declaration.aspx",
  title: "Declaration",
  step: 5,
  buttons: { next: "Submit" },
  load: ({ app }) => ({ declarationAgreed: app.declarationAgreed ? "on" : "" }),
  view: ({ url, values, errors }) => (
    <>
      <p>
        The information I provided in my application is true and correct to the best of my knowledge or belief. I understand I may have to repay any benefits that the
        EDD later determines I'm not eligible for.
      </p>
      <p>Until my claim ends, I authorize:</p>
      <ul>
        <li>The California Department of Industrial Relations and my employer to provide information related to my disability claim to the EDD.</li>
        <li>
          The release and use of information as stated in the EDD's{" "}
          <ExternalLink url="https://edd.ca.gov/en/about_edd/privacy_policy/" underlined>Information Collection and Access (PDF)</ExternalLink>.
        </li>
      </ul>
      <p>I understand that intentionally giving false information or withholding information to receive benefits is fraud and can result in:</p>
      <ul>
        <li>Criminal prosecution, including imprisonment and fines.</li>
        <li>Repaying benefits with penalties.</li>
        <li>Being denied future benefits.</li>
      </ul>
      <CheckQ name="declarationAgreed" required values={values} errors={errors}>
        I understand and agree with this Declaration.
      </CheckQ>
      <h2>Review and Submit</h2>
      <p>
        Make sure your information is correct before submitting your application.
        <br />
        <a id="main_lnkReviewApplication" href={url("review-application")}>
          Review Application
        </a>
      </p>
    </>
  ),
  save: ({ c, app }, chk) => {
    app.declarationAgreed = checked(c, "declarationAgreed");
    if (!app.declarationAgreed) chk.add("declarationAgreed", "You must agree with this Declaration to submit your application.");
  },
};

const reviewPage: Page = {
  key: "review-application",
  aspx: "ReviewApplication.aspx",
  title: "Review Application",
  step: 5,
  sub: true,
  requiredNote: false,
  buttons: false,
  view: ({ app, profile }) => (
    <>
      <p>Review your application. To change an answer, select Back, then use Back on each page to return to the page you want to change.</p>
      <ApplicationSummary app={app} profile={profile} />
      <ButtonRow>
        <Button id="cmdBack" text="Back" />
      </ButtonRow>
    </>
  ),
  next: () => "declaration",
  back: () => "declaration",
};

/* ------------------------------------------------------------------ */
/* After submit                                                        */
/* ------------------------------------------------------------------ */

const surveyPage: AfterPage = {
  key: "survey",
  aspx: "QuestionnairePage.aspx",
  root: true,
  title: "Paid Family Leave (PFL) Survey Question",
  nextLabel: "Submit",
  view: ({ claim, values, errors }) => {
    const saved = (claim.application as DiApplication).survey;
    const vals = values.survey === undefined && saved ? { ...values, survey: saved } : values;
    return (
      <>
        <RequiredNote />
        <h2>You're almost done</h2>
        <p>
          Answer the following question. Then, select <strong>Submit</strong> to complete your claim and receive your receipt number.
        </p>
        <Question name="survey" label="Which PFL services are you aware of? Check all that apply:" required errors={errors} stacked>
          <CheckGroup name="survey" options={DI_SURVEY} values={vals} />
        </Question>
      </>
    );
  },
  save: ({ c, claim }, chk) => {
    const allowed = DI_SURVEY.map(([v]) => v);
    const picked = fields(c, "survey");
    if (picked.length === 0) chk.add("survey", "PFL Services is required.");
    else if (picked.some((p) => !allowed.includes(p))) chk.add("survey", "PFL Services is not a valid selection.");
    else (claim.application as DiApplication).survey = allowed.filter((v) => picked.includes(v));
  },
};

const submittedPage: AfterPage = {
  key: "application-submitted",
  aspx: "Confirmation.aspx",
  title: "Application Submitted",
  action: (action) => (action === "viewApplication" ? "view-application" : undefined),
  view: ({ claim }) => (
    <div id="main_pnlConfirmation" class="confirmation">
      <ButtonRow>
        <Button id="cmdViewApplication" text="View Application" />
      </ButtonRow>
      <p>
        You have submitted your part of the application. Your receipt number is <Label id="lblReceiptNumber">{claim.receiptNumber}</Label>.
      </p>
      <p>
        <strong>Important:</strong> Your licensed health professional must complete a medical certification before we can process your claim.
        <br />
        It is your responsibility to make sure your health professional completes the medical certification. They can find your claim in SDI Online using your last
        name, date of birth, and one of the following:
      </p>
      <ul>
        <li>The above Receipt number (Starts with R1)</li>
        <li>Last 4 digits of your Social Security number</li>
      </ul>
      <p>
        For more information, visit <ExternalLink url="https://edd.ca.gov/en/disability/how_to_file_a_di_claim_in_sdi_online/">Disability Insurance Claim Process</ExternalLink>.
      </p>
      <h2>Determining Your Eligibility</h2>
      <p>After we receive your completed claim, including the medical certification, you'll receive documents in the mail in about two weeks.</p>
      <p>
        We will send you a <em>Notice of Computation</em> (DE 429D), which lets you know what your weekly payments could be. Receiving this notice does not mean you're
        eligible.
      </p>
      <p>
        <strong>If you're eligible</strong>, we will send you an <em>Electronic Benefit Payment Notification</em> (DE 2500E).
      </p>
      <p>
        <strong>If you're not eligible</strong>, we will send you a <em>Notice of Determination</em> and information about how to appeal.
      </p>
      <p>
        <strong>If we can't determine your eligibility</strong>, we may need to contact you, your employer, or your health professional for more information.
      </p>
    </div>
  ),
};

const viewApplicationPage: AfterPage = {
  key: "view-application",
  aspx: "ViewApplication.aspx",
  title: "View Application",
  action: (action) => (action === "back" ? "application-submitted" : undefined),
  view: ({ claim, profile }) => (
    <>
      <Kv
        id="Claim"
        rows={[
          ["Receipt Number", claim.receiptNumber],
          ["Claim ID", claim.id],
          ["Date Submitted", showDate(claim.submittedOn)],
        ]}
      />
      <ApplicationSummary app={claim.application as DiApplication} profile={profile} />
      <ButtonRow>
        <Button id="cmdBack" text="Back" />
      </ButtonRow>
    </>
  ),
};

/* ------------------------------------------------------------------ */
/* The flow                                                            */
/* ------------------------------------------------------------------ */

export const diFlow: WizardFlow<DiApplication> = {
  kind: "DI",
  folder: "InitialClaim",
  owns: (app): app is DiApplication => app.kind === "DI",
  stepStyle: "count",
  steps: [
    { key: "personal", label: "Personal Information" },
    { key: "eligibility", label: "Eligibility" },
    { key: "employer", label: "Employer Information" },
    { key: "additional", label: "Additional Information" },
    { key: "final", label: "Final Steps" },
  ],
  pages: [
    instructionsPage,
    personalPage,
    eligibilityPage,
    employersPage,
    employerSearchPage,
    employerDetailsPage,
    addressValidationPage,
    additionalPage,
    paymentPage,
    bankingPage,
    medicalPage,
    declarationPage,
    reviewPage,
  ],
  after: [surveyPage, submittedPage, viewApplicationPage],
};

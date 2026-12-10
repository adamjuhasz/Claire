/** SDI Online registration: terms, identity check, profile creation. */
import { calDate, formatPhone, formatUsDate, isRealDate, isValidSsn, maskSsn, onlyDigits, yearsBetween } from "@claire/edd-rules";
import { Hono } from "hono";
import type { Child, FC } from "hono/jsx";
import type { EpisodeRuntime } from "../core/episode.ts";
import { GENDER_IDENTITIES, LANGUAGES, MONTHS } from "../domain/catalog.ts";
import { addressLines, newEddcan, sameAddress, sendMail, standardizeAddress } from "../domain/claims.ts";
import { HOURS_TEXT, withinServiceHours } from "../domain/hours.ts";
import type { Address, IdentityDraft, IdentityRecord, MyEddAccount, PhoneEntry, SdioProfile } from "../domain/types.ts";
import { Checker, NAME_HINT, NAME_PATTERN, showDate } from "../domain/validate.ts";
import { checked, field, fields, formValues, go, page, type Ctx, type SiteEnv } from "../http/context.ts";
import {
  CheckQ,
  ErrorSummary,
  Kv,
  RadioQ,
  RequiredNote,
  SdioPage,
  SelectQ,
  TextQ,
  YesNoQ,
  lines,
  type Errors,
  type Values,
} from "../views/layout.tsx";
import { MyEddPage } from "../views/myedd.tsx";
import { checkCode, maskPhone, sendCode } from "./myedd.tsx";
import { AddressQ, addressValues, readAddress, requireAccount, STATE_OPTIONS } from "./shared.tsx";

interface RegState {
  terms?: boolean;
  usedOtherNames?: "Y" | "N";
  otherLastNames?: string[];
  gender?: string;
  suggested?: Address;
}

const reg = (c: Ctx): RegState => {
  const data = c.get("session").data;
  if (!data.reg) data.reg = {};
  return data.reg as RegState;
};

const draftOf = (account: MyEddAccount): IdentityDraft => {
  if (!account.identity) account.identity = {};
  return account.identity;
};

/* ------------------------------------------------------------------ */
/* EDD Next pieces                                                     */
/* ------------------------------------------------------------------ */

const NextCard: FC<{ c: Ctx; title: string; children?: Child }> = ({ c, title, children }) => (
  <MyEddPage title={title} session={c.get("session")} loggedIn narrow>
    <div class="card">
      <h1>{title}</h1>
      {children}
    </div>
  </MyEddPage>
);

const NF: FC<{ name: string; label: string; value?: string; required?: boolean; errors: Errors; placeholder?: string; type?: string; show?: boolean; maxlength?: number }> = ({
  name,
  label,
  value,
  required = true,
  errors,
  placeholder,
  type = "text",
  show,
  maxlength,
}) => (
  <div class={errors[name] ? "has-error" : undefined}>
    <label class="f" for={name}>
      {required ? <span class="req">*</span> : null}
      {label}
    </label>
    {show ? (
      <div class="pw">
        <input type={type} id={name} name={name} value={value} placeholder={placeholder} maxlength={maxlength} autocomplete="off" />
        <button type="button" data-toggle-show={name} aria-pressed="false">
          Show
        </button>
      </div>
    ) : (
      <input type={type} id={name} name={name} value={value} placeholder={placeholder} maxlength={maxlength} autocomplete="off" />
    )}
    {errors[name] ? (
      <span class="field-error" role="alert">
        {errors[name]}
      </span>
    ) : null}
  </div>
);

const ReqField: FC = () => (
  <p class="req-note">
    <span class="req">*</span>Required Field
  </p>
);

/* ------------------------------------------------------------------ */
/* Identity check                                                      */
/* ------------------------------------------------------------------ */

type IdentityResult =
  | { kind: "pass"; record: IdentityRecord }
  | { kind: "idme"; record: IdentityRecord }
  | { kind: "code"; code: string }
  | { kind: "fail"; reason: string };

function checkIdentity(ep: EpisodeRuntime, account: MyEddAccount, d: IdentityDraft): IdentityResult {
  const same = (a: string | undefined, b: string | undefined) => (a ?? "").trim().toLowerCase() === (b ?? "").trim().toLowerCase();
  if (ep.state.accounts.some((a) => a !== account && a.sdio?.ssn === d.ssn)) return { kind: "code", code: "E312" };
  const record = ep.state.identities.find((r) => r.ssn === d.ssn);
  if (!record) return { kind: "code", code: "E311" };
  if (record.registeredElsewhere) return { kind: "code", code: "E324" };
  if (!same(record.firstName, d.firstName) || !same(record.lastName, d.lastName)) return { kind: "code", code: "E313" };
  if (record.dob !== d.dob) return { kind: "code", code: "E318" };
  if (yearsBetween(record.dob, ep.today()) < 18) return { kind: "fail", reason: "under_18" };
  if (record.identityOutcome === "fail") return { kind: "fail", reason: "cannot_verify" };
  if (record.identityOutcome === "needs_idme") return { kind: "idme", record };
  return { kind: "pass", record };
}

const CODE_HELP: Record<string, string> = {
  E312: "This error message means that you previously registered in myEDD and UI Online or SDI Online using a different email. Log in with the email you first registered with, or call 1-800-480-3287 from 8 a.m. to 5 p.m. (Pacific time), Monday through Friday.",
  E324: "This error message means that you previously registered in myEDD and UI Online or SDI Online using a different email. Log in with the email you first registered with, or call 1-800-480-3287 from 8 a.m. to 5 p.m. (Pacific time), Monday through Friday.",
  E311: "This error message suggests the information you entered does not match our records. Check that your name is entered as it appears on your California driver's license or ID card, that your date of birth and Social Security number are correct, and that you completed all required fields.",
  E313: "This error message suggests the information you entered does not match our records. Check that your name is entered as it appears on your California driver's license or ID card, that your date of birth and Social Security number are correct, and that you completed all required fields.",
  E318: "This error message suggests the information you entered does not match our records. Check that your name is entered as it appears on your California driver's license or ID card, that your date of birth and Social Security number are correct, and that you completed all required fields.",
};

/* ------------------------------------------------------------------ */
/* Routes                                                              */
/* ------------------------------------------------------------------ */

export function registerSite(): Hono<SiteEnv> {
  const app = new Hono<SiteEnv>();

  // Every registration page: logged in, no profile yet, and within posted hours.
  app.use("/register/*", async (c, next) => gate(c, next));
  app.use("/register", async (c, next) => gate(c, next));

  async function gate(c: Ctx, next: () => Promise<void>): Promise<Response | void> {
    const account = requireAccount(c);
    if (account instanceof Response) return account;
    const path = new URL(c.req.url).pathname;
    if (account.sdio && !path.endsWith("/complete")) return c.redirect("/sdio/home", 303);
    const ep = c.get("ep");
    if (ep.faults.enforceHours && !withinServiceHours(ep.now())) {
      return page(
        c,
        <SdioPage title="Registration Unavailable" session={c.get("session")} registering>
          <div class="notice warn" role="alert">
            {HOURS_TEXT}
          </div>
          <div class="btn-row left">
            <a class="btn" href="/myedd/s/">
              myEDD
            </a>
          </div>
        </SdioPage>,
        503,
      );
    }
    await next();
  }

  /* ---------------- 1. choose profile type ---------------- */

  app.get("/register", (c) =>
    page(
      c,
      <SdioPage title="Create Your SDI Online Profile" session={c.get("session")} registering>
        <div class="cards">
          <div class="card">
            <h3>Claimants</h3>
            <p>Apply for disability or Paid Family Leave (PFL) or manage your claim.</p>
            <p>You will need your Social Security number (SSN).</p>
            <p>If you do not have an SSN, you can apply for disability by mail or apply for PFL by mail.</p>
            <a class="btn" href="/sdio/register/terms" id="create-claimant-profile">
              Create Claimant Profile
            </a>
          </div>
          <div class="card">
            <h3>Employers</h3>
            <p>Respond to notices about claims filed by your employees.</p>
            <p>You will need your Quarterly Contribution Return and Report of Wages (DE 9C).</p>
            <a class="btn" href="/static/info/not-simulated">
              Create Employer Profile
            </a>
          </div>
          <div class="card">
            <h3>Physician/Practitioners</h3>
            <p>Complete medical certifications for disability and Paid Family Leave claims as a licensed physician/practitioner or their representative.</p>
            <a class="btn" href="/static/info/not-simulated">
              Create Physician/Practitioner Profile
            </a>
            <a class="btn" href="/static/info/not-simulated">
              Create Representative Profile
            </a>
          </div>
          <div class="card">
            <h3>Voluntary Plan</h3>
            <p>If you are an employer with a Voluntary Plan, email us to register for SDI Online.</p>
            <p>For more information, visit Manage Your Voluntary Plan.</p>
          </div>
        </div>
      </SdioPage>,
    ),
  );

  /* ---------------- 2. terms ---------------- */

  const Terms: FC<{ c: Ctx; errors?: Errors }> = ({ c, errors = {} }) => (
    <SdioPage title="Terms and Conditions" session={c.get("session")} registering>
      <RequiredNote />
      <ErrorSummary errors={errors} />
      <p>By using SDI Online, you agree to the following:</p>
      <ul>
        <li>I will keep my address, email, and phone number up to date, even after my benefits end. I will regularly check for messages from the EDD.</li>
        <li>
          I understand that the EDD uses my contact information to send important claim information and requests. If they cannot reach me or do not
          receive a response, my benefits may be delayed or denied, or I may be required to repay them.
        </li>
        <li>I understand that I'm responsible for all activities I authorize under my username and password.</li>
      </ul>
      <form method="post" action="/sdio/register/terms" novalidate>
        <CheckQ name="agree" required values={formValues(c)} errors={errors}>
          I agree to the Terms and Conditions.
        </CheckQ>
        <div class="btn-row">
          <a class="btn" href="/myedd/s/">
            Cancel
          </a>
          <button class="btn" type="submit">
            Next
          </button>
        </div>
      </form>
    </SdioPage>
  );

  app.get("/register/terms", (c) => page(c, <Terms c={c} />));
  app.post("/register/terms", (c) => {
    if (!checked(c, "agree")) return page(c, <Terms c={c} errors={{ agree: "You must agree to the Terms and Conditions to continue." }} />, 400);
    reg(c).terms = true;
    return go(c, "/sdio/register/identity");
  });

  /* ---------------- 3. EDD Next identity steps ---------------- */

  app.get("/register/identity", (c) => {
    if (!reg(c).terms) return c.redirect("/sdio/register/terms");
    return page(
      c,
      <NextCard c={c} title="Verify Your Identity">
        <p>We need to verify your identity before you can apply for benefits.</p>
        <a class="btn-primary" href="/sdio/register/personal">
          Next
        </a>
      </NextCard>,
    );
  });

  const Personal: FC<{ c: Ctx; values: Values; errors?: Errors }> = ({ c, values, errors = {} }) => {
    const v = (name: string) => (typeof values[name] === "string" ? (values[name] as string) : "");
    return (
      <NextCard c={c} title="Personal Information">
        <p>We will use this information to verify your identity.</p>
        <ReqField />
        <form method="post" action="/sdio/register/personal" novalidate>
          <h2>Full Legal Name</h2>
          <NF name="firstName" label="First Name" value={v("firstName")} errors={errors} maxlength={30} />
          <NF name="middleInitial" label="Middle Initial" value={v("middleInitial")} errors={errors} required={false} maxlength={1} />
          <NF name="lastName" label="Last Name" value={v("lastName")} errors={errors} maxlength={30} />
          <h2>Date of Birth</h2>
          <div class="three">
            <div class={errors.dobMonth ? "has-error" : undefined}>
              <label class="f" for="dobMonth">
                <span class="req">*</span>Month
              </label>
              <select id="dobMonth" name="dobMonth">
                <option value="">Select a month</option>
                {MONTHS.map((m, i) => (
                  <option value={String(i + 1)} selected={v("dobMonth") === String(i + 1)}>
                    {m}
                  </option>
                ))}
              </select>
              {errors.dobMonth ? <span class="field-error">{errors.dobMonth}</span> : null}
            </div>
            <NF name="dobDay" label="Day" value={v("dobDay")} errors={errors} maxlength={2} />
            <NF name="dobYear" label="Year" value={v("dobYear")} errors={errors} maxlength={4} />
          </div>
          <NF name="ssn" label="Social Security Number (SSN)" type="password" value={v("ssn")} errors={errors} placeholder="___-__-____" show maxlength={11} />
          <div class={errors.privacy ? "has-error" : undefined}>
            <label class="radio-line" for="privacy">
              <input type="checkbox" id="privacy" name="privacy" value="on" checked={v("privacy") === "on"} />
              <span>
                <span class="req">*</span>I have read and agree to the <a href="/static/info/privacy">Privacy Notice on Collection</a>.
              </span>
            </label>
            {errors.privacy ? <span class="field-error">{errors.privacy}</span> : null}
          </div>
          <button class="btn-primary" type="submit">
            Next
          </button>
        </form>
      </NextCard>
    );
  };

  app.get("/register/personal", (c) => {
    if (!reg(c).terms) return c.redirect("/sdio/register/terms");
    const d = draftOf(c.get("account"));
    const dob = d.dob ? d.dob.split("-") : [];
    return page(
      c,
      <Personal
        c={c}
        values={{
          firstName: d.firstName,
          middleInitial: d.middleInitial,
          lastName: d.lastName,
          dobMonth: dob[1] ? String(Number(dob[1])) : "",
          dobDay: dob[2] ? String(Number(dob[2])) : "",
          dobYear: dob[0],
          ssn: d.ssn,
          privacy: d.privacyAccepted ? "on" : "",
        }}
      />,
    );
  });

  app.post("/register/personal", (c) => {
    const ep = c.get("ep");
    const chk = new Checker(ep.today());
    const firstName = chk.text("firstName", field(c, "firstName"), "First Name", { required: true, max: 30, pattern: NAME_PATTERN, patternHint: NAME_HINT });
    const middleInitial = chk.text("middleInitial", field(c, "middleInitial"), "Middle Initial", { max: 1, pattern: /^[A-Za-z]$/, patternHint: "must be a letter" });
    const lastName = chk.text("lastName", field(c, "lastName"), "Last Name", { required: true, max: 30, pattern: NAME_PATTERN, patternHint: NAME_HINT });
    if (lastName && lastName.length > 12) {
      chk.add("lastName", "If your last name is more than 12 characters you must apply for disability insurance and Paid Family Leave benefits using a paper application.");
    }
    const month = Number(field(c, "dobMonth"));
    const day = Number(field(c, "dobDay"));
    const year = Number(field(c, "dobYear"));
    if (!field(c, "dobMonth")) chk.add("dobMonth", "Month is required.");
    if (!field(c, "dobDay")) chk.add("dobDay", "Day is required.");
    if (!field(c, "dobYear")) chk.add("dobYear", "Year is required.");
    let dob: string | undefined;
    if (field(c, "dobMonth") && field(c, "dobDay") && field(c, "dobYear")) {
      if (!/^\d{4}$/.test(field(c, "dobYear")) || !isRealDate(year, month, day) || year < 1900) chk.add("dobDay", "Enter a valid date of birth.");
      else {
        dob = calDate(year, month, day);
        if (dob > ep.today()) chk.add("dobYear", "Date of Birth cannot be a future date.");
      }
    }
    const ssnTyped = field(c, "ssn");
    const ssn = onlyDigits(ssnTyped);
    if (!ssnTyped) chk.add("ssn", "Social Security Number (SSN) is required.");
    else if (!/^\d{3}-?\d{2}-?\d{4}$/.test(ssnTyped) || !isValidSsn(ssn)) chk.add("ssn", "Enter a valid 9-digit Social Security number.");
    if (!checked(c, "privacy")) chk.add("privacy", "You must agree to the Privacy Notice on Collection.");
    if (!chk.ok) return page(c, <Personal c={c} values={formValues(c)} errors={chk.errors} />, 400);
    Object.assign(draftOf(c.get("account")), { firstName, middleInitial: middleInitial?.toUpperCase(), lastName, dob, ssn, privacyAccepted: true });
    return go(c, c.get("session").data.regReview ? "/sdio/register/review" : "/sdio/register/phone");
  });

  const Phone: FC<{ c: Ctx; value?: string; errors?: Errors }> = ({ c, value, errors = {} }) => (
    <NextCard c={c} title="Your Phone Number">
      <p>We will send a verification code to this number.</p>
      <ReqField />
      <form method="post" action="/sdio/register/phone" novalidate>
        <NF name="phone" label="Phone Number" type="tel" value={value} errors={errors} placeholder="(555) 555-5555" maxlength={14} />
        <button class="btn-primary" type="submit">
          Next
        </button>
      </form>
      <p style="margin-top:16px">
        <a href="/sdio/register/phone/skip">I don't have a phone number.</a>
      </p>
    </NextCard>
  );

  app.get("/register/phone", (c) => {
    const d = draftOf(c.get("account"));
    if (!d.ssn) return c.redirect("/sdio/register/personal");
    return page(c, <Phone c={c} value={d.phone ? formatPhone(d.phone) : ""} />);
  });

  app.get("/register/phone/skip", (c) => {
    const d = draftOf(c.get("account"));
    d.phone = undefined;
    d.phoneVerified = false;
    d.codesToPhone = false;
    return c.redirect(c.get("session").data.regReview ? "/sdio/register/review" : "/sdio/register/address");
  });

  app.post("/register/phone", (c) => {
    const account = c.get("account");
    const digits = onlyDigits(field(c, "phone"));
    if (!field(c, "phone")) return page(c, <Phone c={c} errors={{ phone: "Phone Number is required." }} />, 400);
    if (digits.length !== 10 || /^[01]/.test(digits)) return page(c, <Phone c={c} value={field(c, "phone")} errors={{ phone: "Enter a valid 10-digit phone number." }} />, 400);
    const d = draftOf(account);
    d.phone = digits;
    d.phoneVerified = false;
    sendCode(c.get("ep"), account, "text", digits);
    return go(c, "/sdio/register/phone/code");
  });

  const PhoneCode: FC<{ c: Ctx; phone: string; errors?: Errors }> = ({ c, phone, errors = {} }) => (
    <NextCard c={c} title="Enter Verification Code">
      <p>We texted a verification code to {maskPhone(phone)}. This code expires in 5 minutes.</p>
      <ReqField />
      <form method="post" action="/sdio/register/phone/code" novalidate>
        <NF name="code" label="Verification Code" errors={errors} maxlength={6} />
        <button class="btn-primary" type="submit">
          Submit
        </button>
      </form>
      <p style="margin-top:20px">
        <strong>Didn't get the code?</strong>
      </p>
      <form method="post" action="/sdio/register/phone/code">
        <button class="linkish" type="submit" name="resend" value="1">
          Text again
        </button>{" "}
        or <a href="/sdio/register/phone">text a different number</a>.
      </form>
    </NextCard>
  );

  app.get("/register/phone/code", (c) => {
    const d = draftOf(c.get("account"));
    if (!d.phone) return c.redirect("/sdio/register/phone");
    return page(c, <PhoneCode c={c} phone={d.phone} />);
  });

  app.post("/register/phone/code", (c) => {
    const ep = c.get("ep");
    const account = c.get("account");
    const d = draftOf(account);
    if (!d.phone) return go(c, "/sdio/register/phone");
    if (field(c, "resend")) {
      sendCode(ep, account, "text", d.phone);
      return page(c, <PhoneCode c={c} phone={d.phone} />);
    }
    const problem = checkCode(ep, account, field(c, "code"));
    if (problem) return page(c, <PhoneCode c={c} phone={d.phone} errors={{ code: problem }} />, 400);
    d.phoneVerified = true;
    return go(c, "/sdio/register/phone/verified");
  });

  const PhoneVerified: FC<{ c: Ctx; errors?: Errors }> = ({ c, errors = {} }) => (
    <NextCard c={c} title="Phone Number Verified">
      <p>We successfully verified your phone number.</p>
      <form method="post" action="/sdio/register/phone/verified" novalidate>
        <fieldset style="border:0;padding:0;margin:12px 0" class={errors.codes ? "has-error" : undefined}>
          <legend>
            <strong>
              <span class="req">*</span>Can we send verification codes to this number?
            </strong>
          </legend>
          <p>We will send you a code every time you log in.</p>
          <label class="radio-line">
            <input type="radio" name="codes" value="Y" id="codes-Y" /> Yes, send codes to this number.
          </label>
          <label class="radio-line">
            <input type="radio" name="codes" value="N" id="codes-N" /> No, send codes by email.
          </label>
          {errors.codes ? <span class="field-error">{errors.codes}</span> : null}
        </fieldset>
        <button class="btn-primary" type="submit">
          Next
        </button>
      </form>
    </NextCard>
  );

  app.get("/register/phone/verified", (c) => {
    if (!draftOf(c.get("account")).phoneVerified) return c.redirect("/sdio/register/phone");
    return page(c, <PhoneVerified c={c} />);
  });

  app.post("/register/phone/verified", (c) => {
    const account = c.get("account");
    const d = draftOf(account);
    const codes = field(c, "codes");
    if (codes !== "Y" && codes !== "N") return page(c, <PhoneVerified c={c} errors={{ codes: "Select Yes or No." }} />, 400);
    d.codesToPhone = codes === "Y";
    account.verification = codes === "Y" && d.phone ? { method: "text", phone: d.phone } : { method: "email" };
    return go(c, c.get("session").data.regReview ? "/sdio/register/review" : "/sdio/register/address");
  });

  const AddressPage: FC<{ c: Ctx; values: Values; errors?: Errors }> = ({ c, values, errors = {} }) => {
    const v = (name: string) => (typeof values[name] === "string" ? (values[name] as string) : "");
    return (
      <NextCard c={c} title="Your Mailing Address">
        <ReqField />
        <form method="post" action="/sdio/register/address" novalidate>
          <label class="f" for="country">
            <span class="req">*</span>Country
          </label>
          <select id="country" name="country">
            <option value="United States" selected>
              United States
            </option>
          </select>
          <NF name="line1" label="Address 1" value={v("line1")} errors={errors} maxlength={40} />
          <NF name="line2" label="Address 2" value={v("line2")} errors={errors} required={false} maxlength={40} />
          <NF name="city" label="City" value={v("city")} errors={errors} maxlength={30} />
          <div class={errors.state ? "has-error" : undefined}>
            <label class="f" for="state">
              <span class="req">*</span>State
            </label>
            <select id="state" name="state">
              {STATE_OPTIONS.map(([code, label]) => (
                <option value={code} selected={(v("state") || "CA") === code}>
                  {label}
                </option>
              ))}
            </select>
          </div>
          <NF name="zip" label="ZIP Code" value={v("zip")} errors={errors} maxlength={10} />
          <button class="btn-primary" type="submit">
            Next
          </button>
        </form>
      </NextCard>
    );
  };

  app.get("/register/address", (c) => {
    const d = draftOf(c.get("account"));
    if (!d.ssn) return c.redirect("/sdio/register/personal");
    return page(c, <AddressPage c={c} values={addressValues("", d.address)} />);
  });

  app.post("/register/address", (c) => {
    const ep = c.get("ep");
    const chk = new Checker(ep.today());
    const address = readAddress(c, chk, "");
    if (!address) return page(c, <AddressPage c={c} values={formValues(c)} errors={chk.errors} />, 400);
    const d = draftOf(c.get("account"));
    d.address = address;
    const suggested = standardizeAddress(address);
    if (ep.faults.addressSuggestion && !sameAddress(address, suggested)) {
      reg(c).suggested = suggested;
      return page(
        c,
        <NextCard c={c} title="Confirm Address">
          <p>We updated your mailing address to meet US Postal Service standards.</p>
          <form method="post" action="/sdio/register/address/confirm" novalidate>
            <fieldset style="border:0;padding:0;margin:12px 0">
              <legend>
                <strong>
                  <span class="req">*</span>Preferred Address
                </strong>
              </legend>
              <label class="radio-line">
                <input type="radio" name="preferred" value="entered" id="preferred-entered" />
                <span>
                  <strong>You entered</strong>
                  <br />
                  {lines(addressLines(address).join("\n"))}
                </span>
              </label>
              <label class="radio-line">
                <input type="radio" name="preferred" value="suggested" id="preferred-suggested" checked />
                <span>
                  <strong>Suggested address</strong>
                  <br />
                  {lines(addressLines(suggested).join("\n"))}
                </span>
              </label>
            </fieldset>
            <button class="btn-primary" type="submit">
              Next
            </button>
          </form>
        </NextCard>,
      );
    }
    return go(c, "/sdio/register/review");
  });

  app.post("/register/address/confirm", (c) => {
    const d = draftOf(c.get("account"));
    const suggested = reg(c).suggested;
    if (field(c, "preferred") !== "entered" && suggested) d.address = suggested;
    reg(c).suggested = undefined;
    return go(c, "/sdio/register/review");
  });

  const Review: FC<{ c: Ctx; d: IdentityDraft; error?: { code: string } }> = ({ c, d, error }) => (
    <NextCard c={c} title="Review Your Information">
      {error ? (
        <div class="banner error" role="alert" data-error-code={error.code}>
          <strong>We could not create your profile. Error code: {error.code}</strong>
          {CODE_HELP[error.code]}
        </div>
      ) : null}
      <p>We will use this information to verify your identity.</p>
      <h2>
        Personal Information <a href="/sdio/register/personal">Change</a>
      </h2>
      <div class="rowlist">
        <div>
          <span>First Name</span>
          <span>{d.firstName}</span>
        </div>
        <div>
          <span>Middle Initial</span>
          <span>{d.middleInitial || "Not provided"}</span>
        </div>
        <div>
          <span>Last Name</span>
          <span>{d.lastName}</span>
        </div>
        <div>
          <span>Date of Birth</span>
          <span>{d.dob ? formatUsDate(d.dob) : ""}</span>
        </div>
        <div>
          <span>Social Security Number</span>
          <span>{d.ssn ? maskSsn(d.ssn).replace(/X/g, "*") : ""}</span>
        </div>
      </div>
      <h2>
        Phone Number <a href="/sdio/register/phone">Change</a>
      </h2>
      <div class="rowlist">
        <div>
          <span>Phone Number</span>
          <span>{d.phone ? formatPhone(d.phone) : "Not provided"}</span>
        </div>
      </div>
      <h2>
        Mailing Address <a href="/sdio/register/address">Change</a>
      </h2>
      <div class="rowlist">
        <div>
          <span>Address</span>
          <span>{lines(addressLines(d.address).join("\n"))}</span>
        </div>
      </div>
      <form method="post" action="/sdio/register/review">
        <button class="btn-primary" type="submit">
          Submit
        </button>
      </form>
    </NextCard>
  );

  app.get("/register/review", (c) => {
    const d = draftOf(c.get("account"));
    if (!d.ssn) return c.redirect("/sdio/register/personal");
    if (!d.address) return c.redirect("/sdio/register/address");
    c.get("session").data.regReview = true;
    return page(c, <Review c={c} d={d} />);
  });

  const CannotVerify: FC<{ c: Ctx; under18?: boolean }> = ({ c, under18 }) => (
    <SdioPage title="We Cannot Verify Your Identity" session={c.get("session")} registering>
      <p>
        {under18
          ? "If you are under 18, you can only apply by mail."
          : "Based on the information you provided, we were not able to verify your identity. You can apply by mail."}
      </p>
      <div class="btn-row left">
        <a class="btn" href="/myedd/s/logout">
          Log out
        </a>
      </div>
    </SdioPage>
  );

  app.post("/register/review", (c) => {
    const ep = c.get("ep");
    const account = c.get("account");
    const d = draftOf(account);
    if (!d.ssn || !d.address) return go(c, "/sdio/register/personal");
    const result = checkIdentity(ep, account, d);
    if (result.kind === "code") {
      ep.log("identity.failed", { email: account.email, code: result.code });
      return page(c, <Review c={c} d={d} error={{ code: result.code }} />, 400);
    }
    if (result.kind === "fail") {
      ep.log("identity.failed", { email: account.email, reason: result.reason });
      return page(c, <CannotVerify c={c} under18={result.reason === "under_18"} />, 403);
    }
    if (result.kind === "idme") return go(c, "/sdio/register/idme");
    account.identityVerified = true;
    ep.log("identity.verified", { email: account.email, via: "inline" });
    return go(c, "/sdio/register/profile");
  });

  /* ---------------- 4. ID.me (only when the inline check needs more) ---------------- */

  app.get("/register/idme", (c) =>
    page(
      c,
      <SdioPage title="Verify Your Identity" session={c.get("session")} registering>
        <p>You will need to verify your identity with ID.me to create your SDI Online profile.</p>
        <p>If you are under 18, you can only apply by mail.</p>
        <div class="btn-row left">
          <a class="btn" href="/sdio/register/idme/start" id="verify-with-idme" style="background:#2e8540;color:#fff;border-color:#2e8540">
            Verify with ID.me
          </a>
        </div>
      </SdioPage>,
    ),
  );

  app.get("/register/idme/start", (c) =>
    page(
      c,
      <MyEddPage title="ID.me (simulated)" session={c.get("session")} plain narrow>
        <div class="card" data-gym="idme">
          <h1>ID.me (simulated)</h1>
          <p>
            This page stands in for ID.me. The real service asks for a photo of your ID and a selfie. Here your identity documents are treated as already
            checked.
          </p>
          <h2>Employment Development Department would like to access your information</h2>
          <p>Your name, date of birth, Social Security number, address, and phone number will be shared.</p>
          <form method="post" action="/sdio/register/idme/consent">
            <button class="btn-primary" type="submit" name="consent" value="allow">
              Allow
            </button>{" "}
            <button class="btn-secondary" type="submit" name="consent" value="deny">
              Deny
            </button>
          </form>
        </div>
      </MyEddPage>,
    ),
  );

  app.post("/register/idme/consent", (c) => {
    const ep = c.get("ep");
    const account = c.get("account");
    if (field(c, "consent") !== "allow") {
      ep.log("identity.failed", { email: account.email, reason: "idme_sharing_denied" });
      return page(
        c,
        <SdioPage title="Something Went Wrong" session={c.get("session")} registering>
          <p>There was an error in our system. Select Return to SDI Online and try registering again later.</p>
          <div class="btn-row left">
            <a class="btn" href="/sdio/register">
              Return to SDI Online
            </a>
          </div>
        </SdioPage>,
        400,
      );
    }
    account.identityVerified = true;
    ep.log("identity.verified", { email: account.email, via: "idme" });
    return go(c, "/sdio/register/profile");
  });

  /* ---------------- 5. SDI Online profile ---------------- */

  const recordFor = (c: Ctx): IdentityRecord | undefined => {
    const account = c.get("account");
    if (!account.identityVerified) return undefined;
    return c.get("ep").state.identities.find((r) => r.ssn === account.identity?.ssn);
  };

  const ProfilePersonal: FC<{ c: Ctx; record: IdentityRecord; values: Values; errors?: Errors }> = ({ c, record, values, errors = {} }) => (
    <SdioPage title="Personal Information" session={c.get("session")} registering>
      <RequiredNote />
      <ErrorSummary errors={errors} />
      <div class="panel">
        <p>If you need to update this information, contact State Disability Insurance.</p>
        <h2>Full Legal Name</h2>
        <Kv
          rows={[
            ["First Name", record.firstName],
            ["Middle Initial", record.middleInitial ?? ""],
            ["Last Name", record.lastName],
            ["Social Security Number", maskSsn(record.ssn)],
            ["Date of Birth", showDate(record.dob)],
            ["Email Address", c.get("account").email],
          ]}
        />
      </div>
      <form method="post" action="/sdio/register/profile" novalidate>
        <YesNoQ name="usedOtherNames" label="Have you used any other last names?" required values={values} errors={errors} />
        <SelectQ name="gender" label="Gender Identity" required options={GENDER_IDENTITIES.map((g) => [g, g] as const)} values={values} errors={errors} />
        <div class="btn-row">
          <a class="btn" href="/myedd/s/">
            Cancel
          </a>
          <button class="btn" type="submit">
            Next
          </button>
        </div>
      </form>
    </SdioPage>
  );

  app.get("/register/profile", (c) => {
    const record = recordFor(c);
    if (!record) return c.redirect("/sdio/register/review");
    const r = reg(c);
    return page(c, <ProfilePersonal c={c} record={record} values={{ usedOtherNames: r.usedOtherNames, gender: r.gender }} />);
  });

  app.post("/register/profile", (c) => {
    const record = recordFor(c);
    if (!record) return go(c, "/sdio/register/review");
    const chk = new Checker(c.get("ep").today());
    const used = chk.yesNo("usedOtherNames", field(c, "usedOtherNames"), "Have you used any other last names?");
    const gender = chk.oneOf("gender", field(c, "gender"), GENDER_IDENTITIES, "Gender Identity");
    if (!chk.ok) return page(c, <ProfilePersonal c={c} record={record} values={formValues(c)} errors={chk.errors} />, 400);
    const r = reg(c);
    r.usedOtherNames = used;
    r.gender = gender;
    if (used === "N") r.otherLastNames = [];
    return go(c, used === "Y" ? "/sdio/register/names" : "/sdio/register/contact");
  });

  const Names: FC<{ c: Ctx; values: Values; errors?: Errors }> = ({ c, values, errors = {} }) => (
    <SdioPage title="Additional Names" session={c.get("session")} registering>
      <RequiredNote />
      <ErrorSummary errors={errors} />
      <p>Enter the other last names you have used. You must enter at least one.</p>
      <form method="post" action="/sdio/register/names" novalidate>
        <TextQ name="other1" label="Other Last Name" required values={values} errors={errors} maxlength={30} />
        <TextQ name="other2" label="Other Last Name" values={values} errors={errors} maxlength={30} />
        <TextQ name="other3" label="Other Last Name" values={values} errors={errors} maxlength={30} />
        <div class="btn-row">
          <a class="btn" href="/sdio/register/profile">
            Back
          </a>
          <button class="btn" type="submit">
            Next
          </button>
        </div>
      </form>
    </SdioPage>
  );

  app.get("/register/names", (c) => {
    if (!recordFor(c)) return c.redirect("/sdio/register/review");
    const names = reg(c).otherLastNames ?? [];
    return page(c, <Names c={c} values={{ other1: names[0], other2: names[1], other3: names[2] }} />);
  });

  app.post("/register/names", (c) => {
    const chk = new Checker(c.get("ep").today());
    const names = ["other1", "other2", "other3"]
      .map((n, i) => chk.text(n, field(c, n), "Other Last Name", { required: i === 0, max: 30, pattern: NAME_PATTERN, patternHint: NAME_HINT }))
      .filter((n): n is string => Boolean(n));
    if (!chk.ok) return page(c, <Names c={c} values={formValues(c)} errors={chk.errors} />, 400);
    reg(c).otherLastNames = names;
    return go(c, "/sdio/register/contact");
  });

  const LANG: ReadonlyArray<readonly [string, string]> = LANGUAGES.map((l) => [l, l] as const);

  const Contact: FC<{ c: Ctx; values: Values; errors?: Errors }> = ({ c, values, errors = {} }) => {
    const d = draftOf(c.get("account"));
    return (
      <SdioPage title="Contact Information" session={c.get("session")} registering>
        <RequiredNote />
        <ErrorSummary errors={errors} />
        <form method="post" action="/sdio/register/contact" novalidate>
          <div class="panel">
            <p>If your mailing address has changed, you can make updates in your SDIO profile after registration.</p>
            <h2>Mailing Address</h2>
            <Kv
              rows={[
                ["Address 1", d.address?.line1 ?? ""],
                ...(d.address?.line2 ? ([["Address 2", d.address.line2]] as const) : []),
                ["City", d.address?.city ?? ""],
                ["State", d.address?.state ?? ""],
                ["ZIP Code", d.address?.zip ?? ""],
                ["Country", d.address?.country ?? ""],
              ]}
            />
          </div>
          <YesNoQ name="sameHome" label="Is your home address the same as your mailing address?" required values={values} errors={errors} />
          <div data-show-when="sameHome=N">
            <h2>Home Address</h2>
            <AddressQ prefix="res_" values={values} errors={errors} country={false} />
          </div>
          <h2>Phone Numbers</h2>
          {d.phone ? (
            <div class="q">
              <div class="lab">Phone</div>
              <div class="ctl">
                {formatPhone(d.phone)}
                <div class="radios">
                  <label>
                    <input type="checkbox" name="phoneCell" value="on" id="phoneCell" checked={values.phoneCell === "on"} /> This is a cell phone
                  </label>
                  <label>
                    <input type="checkbox" name="phoneIntl" value="on" id="phoneIntl" checked={values.phoneIntl === "on"} /> This is an international phone number
                  </label>
                </div>
              </div>
            </div>
          ) : null}
          <TextQ name="phone2" label="Add a Phone" required={!d.phone} values={values} errors={errors} placeholder="(No dashes or spaces)" maxlength={15} />
          <div class="q">
            <div class="lab"></div>
            <div class="ctl">
              <div class="radios">
                <label>
                  <input type="checkbox" name="phone2Cell" value="on" id="phone2Cell" checked={values.phone2Cell === "on"} /> This is a cell phone
                </label>
                <label>
                  <input type="checkbox" name="phone2Intl" value="on" id="phone2Intl" checked={values.phone2Intl === "on"} /> This is an international phone number
                </label>
              </div>
            </div>
          </div>
          <h2>Communication Preferences</h2>
          <SelectQ name="spoken" label="Preferred Spoken or Signed Language" required options={LANG} values={values} errors={errors} placeholder={null} />
          <SelectQ name="written" label="Preferred Written Language" options={LANG.filter(([l]) => l === "English" || l === "Spanish")} values={values} errors={errors} placeholder={null} />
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
          <div class="btn-row">
            <a class="btn" href="/myedd/s/">
              Cancel
            </a>
            <button class="btn" type="submit" id="create-profile">
              Create Profile
            </button>
          </div>
        </form>
      </SdioPage>
    );
  };

  app.get("/register/contact", (c) => {
    if (!recordFor(c)) return c.redirect("/sdio/register/review");
    if (!reg(c).gender) return c.redirect("/sdio/register/profile");
    return page(c, <Contact c={c} values={{ spoken: "English", written: "English", phoneCell: draftOf(c.get("account")).phoneVerified ? "on" : "" }} />);
  });

  app.post("/register/contact", (c) => {
    const ep = c.get("ep");
    const account = c.get("account");
    const record = recordFor(c);
    const r = reg(c);
    const d = draftOf(account);
    if (!record || !d.address || !r.gender) return go(c, "/sdio/register/review");
    const chk = new Checker(ep.today());
    const sameHome = chk.yesNo("sameHome", field(c, "sameHome"), "Is your home address the same as your mailing address?");
    let residence: Address | undefined = d.address;
    if (sameHome === "N") residence = readAddress(c, chk, "res_", "Home");
    const phone2 = chk.phone("phone2", field(c, "phone2"), "Phone", { required: !d.phone, international: checked(c, "phone2Intl") });
    const spoken = chk.oneOf("spoken", field(c, "spoken"), LANGUAGES, "Preferred Spoken or Signed Language");
    const written = field(c, "written") === "Spanish" ? "Spanish" : "English";
    const notification = chk.oneOf("notification", field(c, "notification"), ["Electronic", "Paper Mail"], "How would you like to receive notifications about your claim?");
    if (!chk.ok || !residence || !spoken || !notification) return page(c, <Contact c={c} values={formValues(c)} errors={chk.errors} />, 400);

    const phones: PhoneEntry[] = [];
    if (d.phone) phones.push({ number: d.phone, cell: checked(c, "phoneCell"), international: checked(c, "phoneIntl") });
    if (phone2) phones.push({ number: phone2, cell: checked(c, "phone2Cell"), international: checked(c, "phone2Intl") });
    const profile: SdioProfile = {
      eddcan: newEddcan(ep),
      ssn: record.ssn,
      firstName: record.firstName,
      middleInitial: record.middleInitial,
      lastName: record.lastName,
      dob: record.dob,
      cdl: record.cdl,
      otherLastNames: r.otherLastNames ?? [],
      genderIdentity: r.gender,
      mailingAddress: d.address,
      residenceAddress: residence,
      phones,
      spokenLanguage: spoken,
      writtenLanguage: written,
      notification: notification as SdioProfile["notification"],
      createdAt: ep.nowIso(),
    };
    account.sdio = profile;
    c.get("session").data.reg = undefined;
    c.get("session").data.regReview = undefined;
    ep.log("registration.completed", { email: account.email, eddcan: profile.eddcan, profile });
    const text =
      `You have successfully created your SDI Online profile. Your EDD Customer Account Number (EDDCAN) is ${profile.eddcan}.\n\n` +
      `To continue using SDI Online, log in to myEDD.`;
    sendMail(ep, { channel: "email", to: account.email, from: "noreply-sdio@edd.ca.gov", subject: "Your SDI Online Profile Is Complete", body: `Hello,\n\n${text}\n\nEmployment Development Department\nState of California` });
    sendMail(ep, { channel: "postal", to: addressLines(profile.mailingAddress).join(", "), from: "EDD State Disability Insurance", subject: "SDI Online Profile Confirmation", body: text });
    return go(c, "/sdio/register/complete");
  });

  app.get("/register/complete", (c) => {
    const profile = c.get("account").sdio;
    if (!profile) return c.redirect("/sdio/register");
    return page(
      c,
      <SdioPage title="Profile Complete" session={c.get("session")} registering>
        <p>
          You have successfully created your SDI Online profile. Your EDD Customer Account Number (EDDCAN) is <strong id="eddcan">{profile.eddcan}</strong>.
        </p>
        <p>We also sent you this confirmation by email and mail.</p>
        <p>To continue using SDI Online, log in to myEDD.</p>
        <div class="btn-row left">
          <a class="btn" href="/myedd/s/" id="to-myedd">
            myEDD
          </a>
        </div>
      </SdioPage>,
    );
  });

  return app;
}

export { fields };

/**
 * SDI Online registration, the part that runs in myEDD: the identity steps, the
 * review and the stand-in for ID.me. The SDI Online pages around them (profile
 * options, terms, personal and contact information, the result pages) are in
 * `registration.tsx`; their old addresses under `/sdio/register` pass through.
 */
import { calDate, formatPhone, formatUsDate, isRealDate, isValidSsn, maskSsn, onlyDigits, yearsBetween } from "@claire/edd-rules";
import { Hono } from "hono";
import type { Child, FC } from "hono/jsx";
import type { EpisodeRuntime } from "../core/episode.ts";
import { MONTHS } from "../domain/catalog.ts";
import { addressLines, sameAddress, standardizeAddress } from "../domain/claims.ts";
import { withinServiceHours } from "../domain/hours.ts";
import type { Address, IdentityDraft, IdentityRecord, MyEddAccount } from "../domain/types.ts";
import { Checker, NAME_HINT, NAME_PATTERN } from "../domain/validate.ts";
import { checked, field, fields, formValues, go, page, type Ctx, type SiteEnv } from "../http/context.ts";
import { lines, type Errors, type Values } from "../views/layout.tsx";
import { DIAE } from "../views/webforms.tsx";
import { MyEddPage } from "../views/myedd.tsx";
import { checkCode, maskPhone, sendCode } from "./myedd.tsx";
import { addressValues, readAddress, requireAccount, STATE_OPTIONS } from "./shared.tsx";

interface RegState {
  terms?: boolean;
  usedOtherNames?: "Y" | "N";
  otherLastNames?: string[];
  gender?: string;
  suggested?: Address;
  /** Why the identity check stopped registration, for the "We Cannot Verify Your Identity" page. */
  failed?: "cannot_verify" | "under_18";
}

const PUBLIC = `${DIAE}/Pages/Public`;

/** Addresses of the SDI Online registration pages. See `registration.tsx` for which are the live site's. */
export const REGISTER = {
  options: `${PUBLIC}/ExternalUser/NewAccountRegOptions.aspx`,
  terms: `${PUBLIC}/ExternalUser/ClaimantTermsAndConditions.aspx`,
  idme: `${PUBLIC}/ExternalUser/ClaimantIdentityVerification.aspx`,
  notVerified: `${PUBLIC}/ExternalUser/IdentityVerificationFailed.aspx`,
  error: `${PUBLIC}/Common/DIACustomError.aspx`,
  personal: `${PUBLIC}/ExternalUser/ClaimantAccountVerificationInformation.aspx`,
  contact: `${PUBLIC}/ExternalUser/ClaimantPersonalProfileInformation.aspx`,
  complete: `${PUBLIC}/ExternalUser/AccountSetupConfirmation.aspx`,
} as const;

export const reg = (c: Ctx): RegState => {
  const data = c.get("session").data;
  if (!data.reg) data.reg = {};
  return data.reg as RegState;
};

export const draftOf = (account: MyEddAccount): IdentityDraft => {
  if (!account.identity) account.identity = {};
  return account.identity;
};

/** The identity record of the person registering, once the identity check has passed. */
export const recordFor = (c: Ctx): IdentityRecord | undefined => {
  const account = c.get("account");
  if (!account?.identityVerified) return undefined;
  return c.get("ep").state.identities.find((r) => r.ssn === account.identity?.ssn);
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
    if (account.sdio) return c.redirect(new URL(c.req.url).pathname.endsWith("/complete") ? REGISTER.complete : "/sdio/home", 303);
    const ep = c.get("ep");
    // The SDI Online page says that registration is closed.
    if (ep.faults.enforceHours && !withinServiceHours(ep.now())) {
      ep.log("site.closed", { what: "registration", path: new URL(c.req.url).pathname });
      return c.redirect(REGISTER.options, 302);
    }
    await next();
  }

  /* ---------------- SDI Online pages, at their old addresses ---------------- */

  const MOVED: ReadonlyArray<readonly [string, string]> = [
    ["/register", REGISTER.options],
    ["/register/terms", REGISTER.terms],
    ["/register/idme", REGISTER.idme],
    ["/register/profile", REGISTER.personal],
    ["/register/names", REGISTER.personal],
    ["/register/contact", REGISTER.contact],
    ["/register/complete", REGISTER.options],
  ];
  for (const [from, to] of MOVED) app.get(from, (c) => c.redirect(to, 302));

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
      reg(c).failed = result.reason === "under_18" ? "under_18" : "cannot_verify";
      return go(c, REGISTER.notVerified);
    }
    if (result.kind === "idme") return go(c, REGISTER.idme);
    account.identityVerified = true;
    ep.log("identity.verified", { email: account.email, via: "inline" });
    return go(c, REGISTER.personal);
  });

  /* ---------------- 4. ID.me stand-in (only when the inline check needs more) ---------------- */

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
      return go(c, REGISTER.error);
    }
    account.identityVerified = true;
    ep.log("identity.verified", { email: account.email, via: "idme" });
    return go(c, REGISTER.personal);
  });

  return app;
}

export { fields };

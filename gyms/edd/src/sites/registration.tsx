/**
 * SDI Online registration, the part the SDI Online application itself serves.
 *
 * "Create Your SDI Online Profile" follows a saved copy of the live page: its
 * address, ids, names, classes and nesting are the live site's. The other pages
 * follow EDD's 2026 registration tutorial pictures for wording and layout; their
 * control names are the gym's, built the way the saved page builds its own.
 *
 * Addresses: `NewAccountRegOptions.aspx` is the saved page's. The live site also
 * has `ClaimantTermsAndConditions.aspx`, `ClaimantAccountVerificationInformation.aspx`,
 * `ClaimantPersonalProfileInformation.aspx`, `AccountSetupConfirmation.aspx` and
 * `Common/DIACustomError.aspx` under `Pages/Public`; which screen each one draws
 * is matched here by name and is not confirmed. The identity pages
 * (`ClaimantIdentityVerification.aspx`, `IdentityVerificationFailed.aspx`) are made up.
 */
import { formatPhone, maskSsn, US_STATES } from "@claire/edd-rules";
import { Hono } from "hono";
import type { Child, FC } from "hono/jsx";
import { GENDER_IDENTITIES, LANGUAGES } from "../domain/catalog.ts";
import { addressLines, newEddcan, sendMail } from "../domain/claims.ts";
import { HOURS_TEXT, withinServiceHours } from "../domain/hours.ts";
import type { Address, PhoneEntry, SdioProfile } from "../domain/types.ts";
import { Checker, NAME_HINT, NAME_PATTERN, showDate } from "../domain/validate.ts";
import { page, type Ctx, type SiteEnv } from "../http/context.ts";
import {
  Button,
  ButtonBar,
  CheckQ,
  DIAE,
  ExternalLink,
  FormScope,
  Label,
  MasterPage,
  Panel,
  Question,
  RadioQ,
  ReadOnlyQ,
  RequiredNote,
  SelectQ,
  TextQ,
  YesNoQ,
  clientId,
  controlName,
  readPostback,
  type Errors,
  type Postback,
  type Values,
} from "../views/webforms.tsx";
import { CLAIMANT } from "./claimant.tsx";
import { REGISTER, draftOf, recordFor, reg } from "./register.tsx";
import { requireAccount } from "./shared.tsx";
import { idleLimits, masterCommand, viewState } from "./wizard.tsx";

/** Folder of every page here, from the application root. */
const PUBLIC = "Pages/Public";
const FULL = "col-xxs-12 col-xs-12 col-sm-12 col-md-12 col-lg-12";
const CARD = "col-xxs-12 col-xs-12 col-sm-12 col-md-6 col-lg-6 cards-row-outline p-l-0";

/** Path of a page under `Pages/Public`, from its full address. */
const fileOf = (address: string) => address.slice(`${DIAE}/${PUBLIC}/`.length);

/**
 * The top bar: the saved options page has "EDD Home" and no Utilities link or menu.
 * The form pages in the pictures add Utilities and the public menu. The identity
 * result pages show "SDI Online Home" in place of "EDD Home".
 */
type Bar = "bare" | "public" | "sdiHome";

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? (v[0] ?? "") : (v ?? "")).trim();
const ticked = (v: string | string[] | undefined) => ["on", "true"].includes(one(v));

const LANG = LANGUAGES.map((l) => [l, l] as const);
const WRITTEN = LANG.filter(([l]) => l === "English" || l === "Spanish");
const GENDERS = GENDER_IDENTITIES.map((g) => [g, g] as const);
const STATES = US_STATES.map(([code]) => [code, code] as const);
const NOTIFY = [
  ["Electronic", "Electronic"],
  ["Paper Mail", "Paper Mail"],
] as const;

const Q_OTHER_NAMES = "Have you used any other last names?";
const Q_SAME_HOME = "Is your home address the same as your mailing address?";
const Q_NOTIFY = "How would you like to receive notifications about your claim?";

/** The h2 of one box on the options page. The inline style is the live page's. */
const CardHeading: FC<{ id: string; children?: Child }> = ({ id, children }) => (
  <h2 style="margin-top: 0; padding-top: 0; margin-bottom: 0; padding-bottom: 0;">
    <Label id={id}>{children}</Label>
  </h2>
);

/** A read-only row in a grey box: label right, value left, no colon. */
const Fact: FC<{ id: string; label: string; tight?: boolean; children?: Child }> = ({ id, label, tight, children }) => (
  <div class={tight ? "row form-group fact-tight" : "row form-group"}>
    <div class="col-xxs-12 col-xs-12 col-sm-12 col-md-6 col-lg-6 form-label text-right-md">
      <span title="" id={`main_lbl${id}`} class="label-text">
        {label}
      </span>
    </div>
    <div class="col-xxs-12 col-xs-12 col-sm-12 col-md-6 col-lg-6 form-value">
      <span title="" id={`main_lbl${id}Value`}>
        {children}
      </span>
    </div>
  </div>
);

/** The two tick boxes under a phone number. */
const PhoneBoxes: FC<{ form: string; name: string; values: Values }> = ({ form, name, values }) => (
  <span class="checkbox-list phone-boxes">
    {(
      [
        ["Cell", "This is a cell phone"],
        ["International", "This is an international phone number"],
      ] as const
    ).map(([kind, text]) => {
      const control = controlName(form, `${name}${kind}`, "chk");
      return (
        <span class="checkbox-item">
          <input id={clientId(control)} type="checkbox" name={control} checked={ticked(values[`${name}${kind}`])} />
          <label for={clientId(control)}>{text}</label>
        </span>
      );
    })}
  </span>
);

export function registrationPages(): Hono<SiteEnv> {
  const app = new Hono<SiteEnv>();

  const draw = (c: Ctx, p: { title: string; address: string; bar: Bar; errors?: Errors; status?: 200 | 400 | 503; children: Child }) =>
    page(
      c,
      <MasterPage
        title={p.title}
        path={`${PUBLIC}/${fileOf(p.address)}`}
        query={new URL(c.req.url).search}
        menu="none"
        publicMenu={p.bar !== "bare"}
        sdiHome={p.bar === "sdiHome"}
        errors={p.errors ? Object.values(p.errors) : undefined}
        viewState={viewState(c.get("ep"))}
        timeout={idleLimits(c)}
      >
        {p.children}
      </MasterPage>,
      p.status ?? (p.errors && Object.keys(p.errors).length > 0 ? 400 : 200),
    );

  /** Logged in, no profile yet, and within posted hours. Anything else is answered here. */
  function gate(c: Ctx, address: string): Response | Promise<Response> | undefined {
    const account = requireAccount(c);
    if (account instanceof Response) return account;
    if (account.sdio && address !== REGISTER.complete) return c.redirect(`${CLAIMANT.home}?__NodeID=200`, 302);
    const ep = c.get("ep");
    if (ep.faults.enforceHours && !withinServiceHours(ep.now())) {
      ep.log("site.closed", { what: "registration", path: address });
      // No picture of the live page for closed hours exists. The wording is the gym's.
      return draw(c, {
        title: "Registration Unavailable",
        address,
        bar: "public",
        status: 503,
        children: (
          <div id="main_pnlUnavailable" class="register-result">
            <p>
              <Label id="lblUnavailable">{HOURS_TEXT}</Label>
            </p>
          </div>
        ),
      });
    }
    return undefined;
  }

  /** Registers a page: `show` draws it, `receive` handles a post that the master page did not take. */
  function screen(address: string, show: (c: Ctx) => Response | Promise<Response>, receive: (c: Ctx, post: Postback) => Response | Promise<Response> | undefined) {
    const route = `/${fileOf(address)}`;
    app.get(route, (c) => gate(c, address) ?? show(c));
    app.post(route, (c) => {
      const stopped = gate(c, address);
      if (stopped) return stopped;
      const post = readPostback(c.get("form"));
      return masterCommand(c, post) ?? receive(c, post) ?? c.redirect(address, 302);
    });
  }

  /* ---------------- Create Your SDI Online Profile ---------------- */

  screen(
    REGISTER.options,
    (c) =>
      draw(c, {
        title: "Create Your SDI Online Profile",
        address: REGISTER.options,
        bar: "bare",
        children: (
          <>
            <div class="cards-row-container remove-maring-p">
              <div class={`${CARD} mobile-p-0`}>
                <div class="cards-custom-panel">
                  <Panel id="Panel2">
                    <div class="row form-group m-b-0">
                      <div class={FULL}>
                        <CardHeading id="lblClaimantHead">Claimants</CardHeading>
                        <p>
                          <Label id="lblClaimantRegistrationPart1">Apply for disability or Paid Family Leave (PFL) or manage your claim.</Label>
                        </p>
                      </div>
                      <div class={FULL}>
                        <p class="remov_wrp_cust">
                          <Label id="lblClaimantRegistrationPart2">You will need your Social Security number (SSN).</Label>
                        </p>
                        <p>
                          <Label id="lblClaimantRegistrationPart3" class="link-underline">
                            If you do not have an SSN, you can{" "}
                            <ExternalLink url="https://edd.ca.gov/en/Disability/How_to_File_a_DI_Claim_by_Mail">apply for disability by mail</ExternalLink> or{" "}
                            <ExternalLink url="https://edd.ca.gov/en/Disability/How_to_File_a_PFL_Claim_by_Mail">apply for PFL by mail</ExternalLink>.
                          </Label>
                        </p>
                        <div class="btn-group-left m-t-16">
                          <Button id="cmdClaimantRegistration" text="Create Claimant Profile" auto />
                        </div>
                      </div>
                    </div>
                  </Panel>
                </div>
              </div>
              <div class={`${CARD} p-r-0 mobile-p-0`}>
                <div class="cards-custom-panel">
                  <Panel id="CustomPanel3">
                    <div class="row form-group m-b-0">
                      <div class={FULL}>
                        <CardHeading id="lblEmployerHeading">Employers</CardHeading>
                        <p>
                          <Label id="lblEmployersParagraph">Respond to notices about claims filed by your employees.</Label>
                        </p>
                      </div>
                      <div class={FULL}>
                        <p class="remov_wrp_cust">
                          <Label id="lblEmployersParagraph1" class="link-underline">
                            You will need the Quarterly Contribution Return and Report of Wages (
                            <a href="javascript:OpenUrlInNewWindow('https://www.dir.ca.gov/dlse/regulation_detail/DE9C.pdf','','');">DE 9C</a>) for:
                          </Label>
                        </p>
                        <ul class="divMarginWithMarginLeft">
                          <li>
                            <Label id="lblEmployersParagraph2">Employer Account Number (EAN) or payroll tax account number</Label>
                          </li>
                          <li>
                            <Label id="lblEmployersParagraph21">Employer ZIP Code</Label>
                          </li>
                          <li>
                            <Label id="lblEmployersParagraph22">Grand Total subject wages (L)</Label>
                          </li>
                        </ul>
                        <div class="btn-group-left m-t-16">
                          <Button id="cmdEmployerReg" text="Create Employer Profile" auto />
                        </div>
                      </div>
                    </div>
                  </Panel>
                </div>
              </div>
            </div>
            <div class="cards-row-container remove-maring-p">
              <div class={`${CARD} mobile-p-0`}>
                <Panel id="CustomPanel2">
                  <div class="row form-group m-b-0">
                    <div class={FULL}>
                      <CardHeading id="lblMedicalProviderHeader">Physician/Practitioners</CardHeading>
                      <p>
                        <Label id="Customlabel3">
                          Complete medical certifications for disability and Paid Family Leave claims as a licensed physician/practitioner or their representative.
                        </Label>
                      </p>
                    </div>
                    <div class={FULL}>
                      <p class="remov_wrp_cust">
                        <Label id="Customlabel4">You will need:</Label>
                      </p>
                      <ul class="divMarginWithMarginLeft">
                        <li>
                          <Label id="Customlabel6">The physician/practitioner’s medical license</Label>
                        </li>
                        <li>
                          <Label id="Customlabel7">Your California driver’s license or ID card</Label>
                        </li>
                      </ul>
                      <div class="btn-group m-t-0">
                        <div class="btn-group-left m-b-1r btn-overflow-newoptions m-t-16">
                          <Button id="cmdMedicalProviderRegistration" text="Create Physician/Practitioner Profile" auto />
                        </div>
                      </div>
                      <div class="btn-group m-t-0">
                        <div class="btn-group-left btn-grp-flx btn-overflow-newoptions m-t-16">
                          <Button id="CustomButton3" text="Create Representative Profile" auto />
                        </div>
                      </div>
                    </div>
                  </div>
                </Panel>
              </div>
              <div class={`${CARD} p-r-0 mobile-p-0`}>
                <Panel id="CustomPanel4">
                  <div class="row form-group m-b-0">
                    <div class={FULL}>
                      <CardHeading id="Customlabel5">Voluntary Plan</CardHeading>
                      <p>
                        <Label id="Customlabel8" class="link-underline whitespace-normal">
                          If you are an employer with a Voluntary Plan,{" "}
                          {/* The live link opens an email to EDD's Voluntary Plan mailbox. This address is a stand-in that reaches no one. */}
                          <a href="mailto:vp-program@edd.example?subject=Send%20Me%20a%20Registration%20Form%20for%20SDI%20Online" class="dont-break-out">
                            email us to register for SDI Online
                          </a>
                          .
                        </Label>
                      </p>
                    </div>
                    <div class={FULL}>
                      <p class="remov_wrp_cust">
                        <Label id="Customlabel9" class="link-underline whitespace-normal">
                          For more information, visit <a href="javascript:OpenUrlInNewWindow('https://edd.ca.gov/en/disability/VP_Online_Services/','','');">Manage Your Voluntary Plan</a>.
                        </Label>
                      </p>
                    </div>
                  </div>
                </Panel>
              </div>
            </div>
          </>
        ),
      }),
    (c, post) => {
      if (post.target === "cmdClaimantRegistration") return c.redirect(REGISTER.terms, 302);
      // Employer, physician/practitioner and representative profiles are outside the gym.
      const other = post.target === "cmdEmployerReg" || post.target === "cmdMedicalProviderRegistration" || c.get("form")["ctl00$main$CustomButton3"] !== undefined;
      return other ? c.redirect("/static/info/not-simulated", 302) : undefined;
    },
  );

  /* ---------------- Terms and Conditions ---------------- */

  const showTerms = (c: Ctx, values: Values = {}, errors: Errors = {}) =>
    draw(c, {
      title: "Terms and Conditions",
      address: REGISTER.terms,
      bar: "public",
      errors,
      children: (
        <FormScope name="frmTermsAndConditions">
          <div id="main_pnlTermsAndConditions" class="register-terms">
            <RequiredNote />
            <p>
              <Label id="lblTermsIntro">By using SDI Online, you agree to the following:</Label>
            </p>
            <p>
              <Label id="lblTerms1">I will keep my address, email, and phone number up to date, even after my benefits end. I will regularly check for messages from the EDD.</Label>
            </p>
            <p>
              <Label id="lblTerms2">
                I understand that the EDD uses my contact information to send important claim information and requests. If they cannot reach me or do not receive a
                response, my benefits may be delayed or denied, or I may be required to repay them.
              </Label>
            </p>
            <p>
              <Label id="lblTerms3">I understand that I’m responsible for all activities I authorize under my username and password.</Label>
            </p>
            <CheckQ name="agree" required values={values} errors={errors}>
              I agree to the Terms and Conditions.
            </CheckQ>
            <ButtonBar center={<Button id="cmdCancel" text="Cancel" />} right={<Button id="cmdNext" text="Next" />} />
          </div>
        </FormScope>
      ),
    });

  screen(
    REGISTER.terms,
    (c) => showTerms(c, { agree: reg(c).terms ? "on" : "" }),
    (c, post) => {
      if (post.target === "cmdCancel") return c.redirect("/myedd/s/", 302);
      if (post.target !== "cmdNext") return undefined;
      if (!ticked(post.values.agree)) return showTerms(c, post.values, { agree: "You must agree to the Terms and Conditions to continue." });
      reg(c).terms = true;
      // The identity steps that follow are myEDD's.
      return c.redirect("/sdio/register/identity", 302);
    },
  );

  /* ---------------- Verify Your Identity (ID.me) ---------------- */

  screen(
    REGISTER.idme,
    (c) =>
      draw(c, {
        title: "Verify Your Identity",
        address: REGISTER.idme,
        bar: "sdiHome",
        children: (
          <div id="main_pnlVerifyIdentity" class="register-idme">
            <p>
              <Label id="lblVerifyIdentity1">You will need to verify your identity with ID.me to create your SDI Online profile.</Label>
            </p>
            <p>
              <Label id="lblVerifyIdentity2">
                If you are under 18, you can only <ExternalLink url="https://edd.ca.gov/en/disability/how_to_file_a_di_claim_by_mail/">apply by mail</ExternalLink>.
              </Label>
            </p>
            <div class="btn-group-center m-t-16">
              {/* The live button is ID.me's own picture. This one is drawn by the style sheet. */}
              <a id="main_lnkVerifyWithIdme" class="idme-button" href="/sdio/register/idme/start">
                <svg class="idme-shield" viewBox="0 0 20 22" width="20" height="22" aria-hidden="true">
                  <path d="M10 1.5 18 4v7c0 4.6-3.2 8-8 9.5C5.2 19 2 15.6 2 11V4z" fill="none" stroke="#fff" stroke-width="1.8" stroke-linejoin="round" />
                  <path d="m6.2 10.8 2.8 2.8 5-5.6" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
                </svg>
                <span class="idme-text">
                  Verify with <b>ID.me</b>
                </span>
              </a>
            </div>
          </div>
        ),
      }),
    () => undefined,
  );

  /* ---------------- We Cannot Verify Your Identity ---------------- */

  screen(
    REGISTER.notVerified,
    (c) => {
      const failed = reg(c).failed;
      if (!failed) return c.redirect(REGISTER.options, 302);
      return draw(c, {
        title: "We Cannot Verify Your Identity",
        address: REGISTER.notVerified,
        bar: "sdiHome",
        children: (
          <div id="main_pnlNotVerified" class="register-result register-not-verified">
            <p>
              <Label id="lblNotVerified">
                {failed === "under_18" ? "If you are under 18, you can only " : "Based on the information you provided, we were not able to verify your identity. You can "}
                <ExternalLink url="https://edd.ca.gov/en/disability/how_to_file_a_di_claim_by_mail/">apply by mail</ExternalLink>.
              </Label>
            </p>
            <div class="btn-group-left m-t-16">
              <Button id="cmdLogOut" text="Log out" />
            </div>
          </div>
        ),
      });
    },
    (c, post) => (post.target === "cmdLogOut" ? c.redirect("/myedd/s/logout", 302) : undefined),
  );

  /* ---------------- Something Went Wrong ---------------- */

  screen(
    REGISTER.error,
    (c) =>
      draw(c, {
        title: "Something Went Wrong",
        address: REGISTER.error,
        bar: "sdiHome",
        children: (
          <div id="main_pnlError" class="register-result register-error">
            <p>
              <Label id="lblError">
                There was an error in our system. Select <strong>Return to SDI Online</strong> and try registering again later.
              </Label>
            </p>
            <div class="btn-group-center m-t-16">
              <Button id="cmdReturn" text="Return to SDI Online" auto />
            </div>
          </div>
        ),
      }),
    (c, post) => (post.target === "cmdReturn" ? c.redirect(REGISTER.options, 302) : undefined),
  );

  /* ---------------- Personal Information ---------------- */

  const showPersonal = (c: Ctx, values: Values, errors: Errors = {}) => {
    const record = recordFor(c);
    if (!record) return c.redirect("/sdio/register/review", 302);
    return draw(c, {
      title: "Personal Information",
      address: REGISTER.personal,
      bar: "public",
      errors,
      children: (
        <FormScope name="frmPersonalInformation">
          <div id="main_pnlPersonalInformation" class="register-personal">
            <RequiredNote />
            <Panel id="pnlIdentity">
              <p>
                <Label id="lblUpdateInformation" class="link-underline">
                  If you need to update this information, <ExternalLink url="https://edd.ca.gov/en/disability/contact_sdi/">contact State Disability Insurance</ExternalLink>.
                </Label>
              </p>
              <div class="readonly-form">
                <Fact id="FullLegalName" label="Full Legal Name" tight />
                <Fact id="FirstName" label="First Name" tight>
                  {record.firstName}
                </Fact>
                <Fact id="MiddleInitial" label="Middle Initial" tight>
                  {record.middleInitial ?? ""}
                </Fact>
                <Fact id="LastName" label="Last Name">
                  {record.lastName}
                </Fact>
                <Fact id="SocialSecurityNumber" label="Social Security Number">
                  {maskSsn(record.ssn)}
                </Fact>
                <Fact id="DateOfBirth" label="Date of Birth">
                  {showDate(record.dob)}
                </Fact>
                <Fact id="EmailAddress" label="Email Address">
                  {c.get("account").email}
                </Fact>
              </div>
            </Panel>
            <YesNoQ name="usedOtherNames" label={Q_OTHER_NAMES} required values={values} errors={errors} postBack />
            <TextQ name="otherLastName1" label="Other Last Name 1" values={values} errors={errors} maxlength={30} when="usedOtherNames=Y" />
            <TextQ name="otherLastName2" label="Other Last Name 2" values={values} errors={errors} maxlength={30} when="usedOtherNames=Y" />
            <SelectQ name="gender" label="Gender Identity" required options={GENDERS} values={values} errors={errors} size="short" />
            <ButtonBar center={<Button id="cmdCancel" text="Cancel" />} right={<Button id="cmdNext" text="Next" />} />
          </div>
        </FormScope>
      ),
    });
  };

  screen(
    REGISTER.personal,
    (c) => {
      const r = reg(c);
      return showPersonal(c, { usedOtherNames: r.usedOtherNames, otherLastName1: r.otherLastNames?.[0], otherLastName2: r.otherLastNames?.[1], gender: r.gender });
    },
    (c, post) => {
      if (post.target === "cmdCancel") return c.redirect("/myedd/s/", 302);
      // Yes brings up the two name boxes, No takes them away.
      if (post.fieldChange) return showPersonal(c, post.values);
      if (post.target !== "cmdNext") return undefined;
      if (!recordFor(c)) return c.redirect("/sdio/register/review", 302);
      const chk = new Checker(c.get("ep").today());
      const used = chk.yesNo("usedOtherNames", one(post.values.usedOtherNames), Q_OTHER_NAMES);
      const names: string[] = [];
      if (used === "Y") {
        for (const n of ["otherLastName1", "otherLastName2"] as const) {
          const name = chk.text(n, one(post.values[n]), n === "otherLastName1" ? "Other Last Name 1" : "Other Last Name 2", { max: 30, pattern: NAME_PATTERN, patternHint: NAME_HINT });
          if (name) names.push(name);
        }
        // The tutorial: "If you marked Yes for another last name, you must provide at least one additional name."
        if (chk.ok && names.length === 0) chk.add("otherLastName1", "You must enter at least one other last name.");
      }
      const gender = chk.oneOf("gender", one(post.values.gender), GENDER_IDENTITIES, "Gender Identity");
      if (!chk.ok) return showPersonal(c, post.values, chk.errors);
      const r = reg(c);
      r.usedOtherNames = used;
      r.otherLastNames = names;
      r.gender = gender;
      return c.redirect(REGISTER.contact, 302);
    },
  );

  /* ---------------- Contact Information ---------------- */

  const FORM = "frmContactInformation";

  const showContact = (c: Ctx, values: Values, errors: Errors = {}) => {
    const d = draftOf(c.get("account"));
    if (!recordFor(c) || !d.address) return c.redirect("/sdio/register/review", 302);
    if (!reg(c).gender) return c.redirect(REGISTER.personal, 302);
    const a = d.address;
    return draw(c, {
      title: "Contact Information",
      address: REGISTER.contact,
      bar: "public",
      errors,
      children: (
        <FormScope name={FORM}>
          <div id="main_pnlContactInformation" class="register-contact">
            <RequiredNote />
            <Panel id="pnlMailingAddress">
              <p>
                <Label id="lblMailingAddressChanged">If your mailing address has changed, you can make updates in your SDIO profile after registration.</Label>
              </p>
              <div class="readonly-form">
                <Fact id="MailingAddress" label="Mailing Address" tight />
                <Fact id="Address1" label="Address 1" tight>
                  {a.line1}
                </Fact>
                {a.line2 ? (
                  <Fact id="Address2" label="Address 2" tight>
                    {a.line2}
                  </Fact>
                ) : null}
                <Fact id="City" label="City" tight>
                  {a.city}
                </Fact>
                <Fact id="State" label="State" tight>
                  {a.state}
                </Fact>
                <Fact id="ZipCode" label="ZIP Code" tight>
                  {a.zip}
                </Fact>
                <Fact id="Country" label="Country" tight>
                  {a.country}
                </Fact>
              </div>
            </Panel>
            <YesNoQ name="sameHome" label={Q_SAME_HOME} required values={values} errors={errors} postBack />
            {/* No picture shows the page after "No". These home address fields are the gym's. */}
            <TextQ name="homeLine1" label="Address 1" required values={values} errors={errors} maxlength={40} when="sameHome=N" />
            <TextQ name="homeLine2" label="Address 2" values={values} errors={errors} maxlength={40} when="sameHome=N" />
            <TextQ name="homeCity" label="City" required values={values} errors={errors} maxlength={30} when="sameHome=N" />
            <SelectQ name="homeState" label="State" required options={STATES} values={values} errors={errors} size="short" when="sameHome=N" />
            <TextQ name="homeZip" label="ZIP Code" required values={values} errors={errors} maxlength={10} size="short" when="sameHome=N" />
            <h2>Phone Numbers</h2>
            {d.phone ? (
              <ReadOnlyQ name="phone" label="Phone">
                {formatPhone(d.phone)}
                <PhoneBoxes form={FORM} name="phone" values={values} />
              </ReadOnlyQ>
            ) : null}
            <Question name="addPhone" label="Add a Phone" required={!d.phone} errors={errors} for={clientId(controlName(FORM, "addPhone", "txt"))}>
              <input
                name={controlName(FORM, "addPhone", "txt")}
                type="text"
                value={one(values.addPhone)}
                maxlength={15}
                id={clientId(controlName(FORM, "addPhone", "txt"))}
                class="form-control"
                placeholder="(No dashes or spaces)"
              />
              <PhoneBoxes form={FORM} name="addPhone" values={values} />
            </Question>
            <h2>Communication Preferences</h2>
            <SelectQ name="spoken" label="Preferred Spoken or Signed Language" required options={LANG} values={values} errors={errors} placeholder={null} size="short" />
            <SelectQ name="written" label="Preferred Written Language" options={WRITTEN} values={values} errors={errors} placeholder={null} size="short" />
            <RadioQ
              name="notification"
              label={Q_NOTIFY}
              hint={'We may need to send some documents by mail. "Electronic" communication may include both your personal email or the SDI Online Inbox.'}
              required
              options={NOTIFY}
              values={values}
              errors={errors}
            />
            <ButtonBar center={<Button id="cmdCancel" text="Cancel" />} right={<Button id="cmdCreateProfile" text="Create Profile" />} />
          </div>
        </FormScope>
      ),
    });
  };

  function readHome(chk: Checker, v: Postback["values"]): Address | undefined {
    const line1 = chk.text("homeLine1", one(v.homeLine1), "Home Address 1", { required: true, max: 40 });
    const line2 = chk.text("homeLine2", one(v.homeLine2), "Home Address 2", { max: 40 });
    const city = chk.text("homeCity", one(v.homeCity), "Home City", { required: true, max: 30, pattern: /^[A-Za-z .'-]+$/, patternHint: "can only contain letters" });
    const state = chk.oneOf("homeState", one(v.homeState), US_STATES.map((s) => s[0]), "Home State");
    const zip = chk.zip("homeZip", one(v.homeZip), "Home ZIP Code");
    if (!line1 || !city || !state || !zip) return undefined;
    return { country: "United States", line1, line2, city, state, zip };
  }

  screen(
    REGISTER.contact,
    // "Electronic" is already chosen in the picture, and both language lists open on English.
    (c) => showContact(c, { spoken: "English", written: "English", notification: "Electronic", phoneCell: draftOf(c.get("account")).phoneVerified ? "on" : "" }),
    (c, post) => {
      if (post.target === "cmdCancel") return c.redirect("/myedd/s/", 302);
      if (post.fieldChange) return showContact(c, post.values);
      if (post.target !== "cmdCreateProfile") return undefined;
      const ep = c.get("ep");
      const account = c.get("account")!;
      const record = recordFor(c);
      const r = reg(c);
      const d = draftOf(account);
      if (!record || !d.address || !r.gender) return c.redirect("/sdio/register/review", 302);
      const v = post.values;
      const chk = new Checker(ep.today());
      const sameHome = chk.yesNo("sameHome", one(v.sameHome), Q_SAME_HOME);
      const residence = sameHome === "N" ? readHome(chk, v) : d.address;
      const added = chk.phone("addPhone", one(v.addPhone), "Phone", { required: !d.phone, international: ticked(v.addPhoneInternational) });
      const spoken = chk.oneOf("spoken", one(v.spoken), LANGUAGES, "Preferred Spoken or Signed Language");
      const written = one(v.written) === "Spanish" ? "Spanish" : "English";
      const notification = chk.oneOf("notification", one(v.notification), ["Electronic", "Paper Mail"], Q_NOTIFY);
      if (!chk.ok || !residence || !spoken || !notification) return showContact(c, v, chk.errors);

      const phones: PhoneEntry[] = [];
      if (d.phone) phones.push({ number: d.phone, cell: ticked(v.phoneCell), international: ticked(v.phoneInternational) });
      if (added) phones.push({ number: added, cell: ticked(v.addPhoneCell), international: ticked(v.addPhoneInternational) });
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
      return c.redirect(REGISTER.complete, 302);
    },
  );

  /* ---------------- Profile Complete ---------------- */

  screen(
    REGISTER.complete,
    (c) => {
      const profile = c.get("account")!.sdio;
      if (!profile) return c.redirect(REGISTER.options, 302);
      return draw(c, {
        title: "Profile Complete",
        address: REGISTER.complete,
        bar: "public",
        children: (
          <div id="main_pnlProfileComplete" class="register-result register-complete">
            <p>
              <Label id="lblProfileComplete1">
                You have successfully created your SDI Online profile. Your EDD Customer Account Number (EDDCAN) is <span id="main_lblEddcan">{profile.eddcan}</span>.
              </Label>
            </p>
            <p>
              <Label id="lblProfileComplete2">We also sent you this confirmation by email and mail.</Label>
            </p>
            <p>
              <Label id="lblProfileComplete3">To continue using SDI Online, log in to myEDD.</Label>
            </p>
            <div class="btn-group-center m-t-16">
              <Button id="cmdMyEdd" text="myEDD" />
            </div>
          </div>
        ),
      });
    },
    (c, post) => (post.target === "cmdMyEdd" ? c.redirect("/myedd/s/", 302) : undefined),
  );

  return app;
}

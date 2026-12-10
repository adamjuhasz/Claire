/**
 * myEDD: the single login in front of SDI Online.
 *
 * Paths, page structure, field names, classes and wording follow the real
 * site (docs/research/07_real_dom.md). The real site is a single page app, so
 * some screens that share one real path are told apart here by what the
 * session has done so far.
 */
import { Hono } from "hono";
import type { Child, FC } from "hono/jsx";
import type { EpisodeRuntime } from "../core/episode.ts";
import { SECURITY_QUESTIONS } from "../domain/catalog.ts";
import { accountByEmail, sendMail } from "../domain/claims.ts";
import type { MyEddAccount, VerificationMethod } from "../domain/types.ts";
import { parseDateInput } from "../domain/validate.ts";
import { checked, field, flash, go, page, type Ctx, type SiteEnv } from "../http/context.ts";
import type { Errors } from "../views/layout.tsx";
import {
  A,
  ACCOUNT_LANGUAGES,
  CardSlot,
  CButton,
  Centered,
  Dropdown,
  FlashCard,
  GymForm,
  InputEmail,
  InputPassword,
  InputText,
  Message,
  MyEddShell,
  Passcode,
  type DropdownOption,
} from "../views/myedd.tsx";

const HOUR = 3_600_000;
export const MAX_PASSWORD_TRIES = 5; // not published; see FIDELITY.md
const MAX_CODE_TRIES = 3;

/** myEDD paths. The part after `/myedd/s` is the real site's path after `/s`. */
export const MYEDD = {
  login: "/myedd/s/login",
  register: "/myedd/s/scpregistration",
  confirm: "/myedd/s/registrationconfirm",
  question: "/myedd/s/securityquestion",
  enroll: "/myedd/s/enrollmfa",
  challenge: "/myedd/s/scpmfachallenge",
  home: "/myedd/s/",
  profile: "/myedd/s/scpprofile",
  changePassword: "/myedd/s/scpprofile/password",
  forgot: "/myedd/s/scpforgotpassword",
  forgotVerify: "/myedd/s/forgotpasswordverification",
  verifyQuestion: "/myedd/s/verifysecurityquestion",
  reset: "/myedd/s/resetpassword",
  locked: "/myedd/s/scpaccountlocked",
  timeout: "/myedd/s/scpsessiontimeout",
  logout: "/myedd/s/logout",
} as const;

const WELCOME = "myEDD connects you to unemployment, disability, paid family leave, and benefit overpayment services.";
const LOGIN_FAILED = "The email or password you entered does not match our records.";
const HELP_PHONE = "1-833-876-9333";

/* ------------------------------------------------------------------ */
/* Rules                                                               */
/* ------------------------------------------------------------------ */

export function passwordProblem(password: string): string | undefined {
  if (password.length < 10) return "Use 10 or more characters.";
  if (!/[a-z]/.test(password) || !/[A-Z]/.test(password)) return "Use uppercase and lowercase letters.";
  if (!/\d/.test(password)) return "Use a number.";
  if (!/[^A-Za-z0-9]/.test(password)) return "Use a symbol (such as !@#$).";
  return undefined;
}

export function maskEmail(email: string): string {
  const [name = "", domain = ""] = email.split("@");
  return `${name.charAt(0)}*****@${domain}`;
}

export function maskPhone(phone: string): string {
  return `***-***-${phone.slice(-4)}`;
}

export function validEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
}

/** A form field read as typed, without trimming. Passwords are compared exactly. */
function rawField(c: Ctx, name: string): string {
  const value = c.get("form")[name];
  return typeof value === "string" ? value : "";
}

/* ------------------------------------------------------------------ */
/* Codes and emails                                                    */
/* ------------------------------------------------------------------ */

export function sendCode(ep: EpisodeRuntime, account: MyEddAccount, channel: VerificationMethod, phone?: string): void {
  const code = ep.rng.digits(6);
  account.pendingCode = { code, expiresAt: ep.nowMs() + 5 * 60_000, channel, attempts: 0 };
  if (channel === "email") {
    sendMail(ep, {
      channel: "email",
      to: account.email,
      from: "noreply-myedd@edd.ca.gov",
      subject: "myEDD Verification Code",
      body: `Hello,\n\nEnter the following verification code in myEDD. This code will expire in 5 minutes.\n\n${code}\n\nDo not reply to this auto-generated message.`,
    });
  } else {
    const to = phone ?? account.verification?.phone ?? "";
    sendMail(ep, {
      channel: "sms",
      to,
      from: channel === "call" ? "EDD (automated call)" : "EDD",
      subject: channel === "call" ? "Phone call from myEDD" : "Text message from myEDD",
      body:
        channel === "call"
          ? `This is the Employment Development Department. Your myEDD verification code is ${code.split("").join(" ")}. This code expires in 5 minutes.`
          : `Your myEDD verification code is ${code}. This code expires in 5 minutes.`,
    });
  }
}

export type CodeProblem = "empty" | "expired" | "wrong" | "too_many";

/** Check a typed code. Returns what is wrong with it, or undefined when it is right. */
export function codeProblem(ep: EpisodeRuntime, account: MyEddAccount, typed: string): CodeProblem | undefined {
  const pending = account.pendingCode;
  if (typed === "") return "empty";
  if (!pending) return "expired";
  if (ep.nowMs() > pending.expiresAt) {
    account.pendingCode = undefined;
    return "expired";
  }
  if (typed.replace(/\s/g, "") !== pending.code) {
    pending.attempts += 1;
    if (pending.attempts >= MAX_CODE_TRIES) {
      account.pendingCode = undefined;
      return "too_many";
    }
    return "wrong";
  }
  account.pendingCode = undefined;
  return undefined;
}

/** As `codeProblem`, with a message. SDI Online registration shows these beside its own code field. */
export function checkCode(ep: EpisodeRuntime, account: MyEddAccount, typed: string): string | undefined {
  const problem = codeProblem(ep, account, typed);
  if (problem === "empty") return "Verification Code is required.";
  if (problem === "expired") return "This verification code has expired. Request a new code.";
  if (problem === "too_many") return "You entered an incorrect verification code too many times. Request a new code.";
  if (problem === "wrong") return "The verification code you entered is incorrect. Try again.";
  return undefined;
}

export function sendConfirmEmail(ep: EpisodeRuntime, account: MyEddAccount): void {
  account.confirmToken = ep.rng.token(32);
  account.confirmExpiresAt = ep.nowMs() + 48 * HOUR;
  sendMail(ep, {
    channel: "email",
    to: account.email,
    from: "noreply-myedd@edd.ca.gov",
    subject: "Confirm Your Email for myEDD",
    body:
      "Hello,\n\nYou're almost done creating your myEDD account. Select Confirm Email to continue.\n\n" +
      "Note: You must confirm your email within 48 hours or start over.\n\nThank you,\nEmployment Development Department\nState of California",
    link: { label: "Confirm Email", href: `${MYEDD.confirm}?token=${account.confirmToken}` },
  });
}

function sendResetEmail(ep: EpisodeRuntime, account: MyEddAccount): void {
  account.resetToken = { token: ep.rng.token(32), expiresAt: ep.nowMs() + HOUR };
  sendMail(ep, {
    channel: "email",
    to: account.email,
    from: "noreply-myedd@edd.ca.gov",
    subject: "Reset Your myEDD Password",
    body:
      "Hello,\n\nWe received a request to reset your myEDD password. Select Confirm Your Email. The link expires after one hour.\n\n" +
      "If you did not ask to reset your password, you can ignore this email.\n\nThank you,\nEmployment Development Department\nState of California",
    link: { label: "Confirm Your Email", href: `${MYEDD.forgotVerify}?token=${account.resetToken.token}` },
  });
}

/** Where a logged-in user goes next: unfinished account setup first, then home. */
export function afterLogin(account: MyEddAccount): string {
  if (!account.securityQuestion) return MYEDD.question;
  if (!account.verification) return MYEDD.enroll;
  return MYEDD.home;
}

/* ------------------------------------------------------------------ */
/* Shared page pieces                                                  */
/* ------------------------------------------------------------------ */

const Heading: FC<{ children?: Child }> = ({ children }) => (
  <h1 class="edd-mr-bottom comp-header" data-id="skip-content">
    {children}
  </h1>
);

/** "* Required Field" as the registration and reset screens draw it. */
const RequiredField: FC<{ tag?: "p" | "div"; star?: string; class?: string }> = ({ tag = "p", star = "edd-required fw-bold", class: cls = "edd-mr-bottom" }) =>
  tag === "p" ? (
    <p class={cls}>
      <span class={star}>*</span> Required Field
    </p>
  ) : (
    <div class={cls}>
      <span class={star}>*</span> Required Field
    </div>
  );

const CancelSubmit: FC<{ cancel: string; submit?: string; outer?: string }> = ({ cancel, submit = "Submit", outer = "edd-mr-bottom" }) => (
  <div class={outer}>
    <div class="btn-row">
      <button class="edd-btn edd-btn-secondary" type="button" data-gym-href={cancel}>
        Cancel
      </button>
      <button type="submit" class="edd-btn edd-btn-primary">
        {submit}
      </button>
    </div>
  </div>
);

/** A screen that is only a heading, a paragraph and one button. */
const StatusPage: FC<{ c: Ctx; title: string; route: string; tag: string; button: { label: string; to: string }; children?: Child }> = ({ c, title, route, tag, button, children }) => (
  <MyEddShell title={title} route={route} tag={tag} session={c.get("session")}>
    <Centered>
      <div class="edd-form-information">
        <div class="edd-mr-bottom">
          <Heading>{title}</Heading>
        </div>
        <p class="help-text edd-mr-bottom">{children}</p>
        <div class="edd-mr-bottom">
          <button class="edd-btn edd-btn-primary" type="button" data-gym-href={button.to}>
            {button.label}
          </button>
        </div>
      </div>
    </Centered>
  </MyEddShell>
);

/** A screen built from `c-message`. */
const MessagePage: FC<{
  c: Ctx;
  title: string;
  route: string;
  tag: string;
  loggedIn?: boolean;
  white?: boolean;
  button?: { label: string; to: string };
  link?: { label: string; to: string };
  children?: Child;
}> = ({ c, title, route, tag, loggedIn, white, button, link, children }) => (
  <MyEddShell title={title} route={route} tag={tag} session={c.get("session")} loggedIn={loggedIn}>
    <Centered white={white}>
      <Message header={title} button={button} link={link}>
        {children}
      </Message>
    </Centered>
  </MyEddShell>
);

/* ------------------------------------------------------------------ */
/* Log in                                                              */
/* ------------------------------------------------------------------ */

type LoginNotice = "confirmed" | "already" | "expired";

const LoginPage: FC<{ c: Ctx; email?: string; errors?: Errors; failed?: boolean; notice?: LoginNotice }> = ({ c, email, errors = {}, failed, notice }) => {
  const session = c.get("session");
  return (
    <MyEddShell title="Log In" route="login-home" tag="c-scp-login" session={session}>
      <div aria-live="assertive" role="status" class="slds-assistive-text" data-id="srAnnouncer"></div>
      <div class="login-bg main-content">
        <div class="container">
          <div class="row justify-content-md-center edd-body">
            <div class="col col-lg-6 col-content left-section d-none d-lg-block">
              <div>
                <div class="edd-form-information">
                  <div class="login-image-container">
                    <img class="loginleftimg" src="/static/img/login-left.svg" alt="" />
                    <img class="swoosh" src="/static/img/swoosh.svg" alt="" />
                    <div class="login-text-overlay">
                      <div class="message-container">
                        <div class="welcome-message-container">
                          <h1 class="comp-header" data-id="skip-content">
                            Welcome to myEDD
                          </h1>
                        </div>
                        <div class="body-message-container">
                          <p class="help-text edd-mr-bottom white-font">{WELCOME}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <div class="col col-lg-6 col-sm-12 col-md-12 col-content right-section">
              <h1 class="comp-header d-lg-none d-md-block d-sm-block" data-id="skip-content">
                Welcome to myEDD
              </h1>
              <p class="help-text edd-mr-bottom d-lg-none d-md-block d-none">{WELCOME}</p>
              <h2 class="login-title d-lg-block d-md-block d-none">Log In</h2>
              <div class="edd-form-information error-info-desktop">
                {failed ? (
                  <CardSlot dataId="errorCard" type="error" header="Login Failed">
                    {LOGIN_FAILED}
                  </CardSlot>
                ) : null}
                {notice === "confirmed" ? (
                  <CardSlot dataId="successCard" type="success" header="Email Confirmed">
                    You can now log in to your account.
                  </CardSlot>
                ) : null}
                {notice === "already" ? (
                  <CardSlot dataId="alreadyRegCard" type="success" header="Email Already Confirmed">
                    You can now log in to your account.
                  </CardSlot>
                ) : null}
                <FlashCard session={session} />
              </div>
              <p class="help-text edd-mr-bottom d-md-none">{WELCOME}</p>
              <h2 class="login-title d-md-none">Log In</h2>
              <GymForm action={MYEDD.login}>
                <div class="edd-form">
                  <div class="form-element edd-mr-bottom">
                    <InputEmail n={7} value={email} error={errors.email} />
                  </div>
                  <div class="form-element edd-mr-bottom">
                    <InputPassword n={8} name="Login password" error={errors["Login password"]} />
                    <A class="language-link forget-pwd" to={MYEDD.forgot}>
                      Forgot password?
                    </A>
                  </div>
                  <div class="form-element edd-mr-bottom">
                    <button type="submit" class="edd-btn edd-btn-primary">
                      Log In
                    </button>
                  </div>
                  <p class="text-size">Don't have an account?</p>
                  <div class="form-element">
                    <button class="edd-btn edd-btn-secondary" type="button" data-gym-href={MYEDD.register}>
                      Create Account
                    </button>
                  </div>
                  <div class="illustration-height"></div>
                </div>
              </GymForm>
            </div>
          </div>
        </div>
        <div class="mobile-image-container d-block d-md-block d-lg-none">
          <img class="loginleftimg-sm d-block d-md-block d-lg-none" src="/static/img/login-left.svg" alt="" />
          <img class="swoosh-sm d-block d-md-block d-lg-none" src="/static/img/swoosh.svg" alt="" />
        </div>
      </div>
    </MyEddShell>
  );
};

/** What the login page shows instead of the form when a confirmation link was too old. */
const ConfirmExpiredPage: FC<{ c: Ctx }> = ({ c }) => (
  <MyEddShell title="Your Information Was Not Saved" route="login-home" tag="c-scp-login" session={c.get("session")}>
    <Centered>
      <h1 class="edd-mr-bottom error-or-email-expired comp-header" tabindex={0}>
        Your Information Was Not Saved
      </h1>
      <p class="edd-mr-bottom intro-text">We're sorry, your confirmation email expired. Your information was not saved. You will need to create your account again.</p>
      <div class="form-element">
        <button class="edd-btn edd-btn-primary" type="button" data-gym-href={MYEDD.register}>
          Create Your Account
        </button>
      </div>
    </Centered>
  </MyEddShell>
);

/* ------------------------------------------------------------------ */
/* Verification code                                                   */
/* ------------------------------------------------------------------ */

function codeIntro(channel: VerificationMethod, where: string): string {
  if (channel === "email") return `Enter the verification code you received at ${where}. This code expires in 5 minutes.`;
  if (channel === "text") return `We texted a verification code to ${where}. This code expires in 5 minutes.`;
  return `We called ${where} with a verification code. This code expires in 5 minutes.`;
}

const CODE_CARD: Record<Exclude<CodeProblem, "empty">, { header: string; body: string }> = {
  wrong: { header: "Incorrect Code", body: "The verification code you entered is incorrect. Check the code and try again." },
  too_many: { header: "Incorrect Code", body: "You entered an incorrect verification code too many times. Request a new code." },
  expired: { header: "Verification Code Expired", body: "We're sorry, your verification code expired." },
};

const RESENT: Record<VerificationMethod, string> = {
  email: "We resent the email.",
  text: "We resent the text message.",
  call: "We called your phone again.",
};

const CodeCards: FC<{ problem?: CodeProblem; resent?: VerificationMethod }> = ({ problem, resent }) => (
  <div class="edd-form-information">
    {problem && problem !== "empty" ? (
      <CardSlot dataId="errorCard" type="error" header={CODE_CARD[problem].header}>
        {CODE_CARD[problem].body}
      </CardSlot>
    ) : null}
    {resent ? (
      <CardSlot dataId="successCard" type="understated" header={RESENT[resent]}>
        This code expires in 5 minutes.
      </CardSlot>
    ) : null}
  </div>
);

export function myEddSite(): Hono<SiteEnv> {
  const app = new Hono<SiteEnv>();

  /** Password accepted, code not yet entered. */
  const half = (c: Ctx): MyEddAccount | undefined => c.get("account");
  const full = (c: Ctx): MyEddAccount | undefined => (c.get("session").verified ? c.get("account") : undefined);

  /* ---------------- log in ---------------- */

  app.get("/scplogin", (c) => c.redirect(MYEDD.login));

  app.get("/login", (c) => {
    if (full(c)) return c.redirect(MYEDD.home);
    const session = c.get("session");
    if (session.endedReason === "timeout") return c.redirect(MYEDD.timeout);
    session.endedReason = undefined;
    const notice = session.data.loginNotice as LoginNotice | undefined;
    session.data.loginNotice = undefined;
    if (notice === "expired") return page(c, <ConfirmExpiredPage c={c} />);
    return page(c, <LoginPage c={c} notice={notice} />);
  });

  app.post("/login", (c) => {
    const ep = c.get("ep");
    const session = c.get("session");
    const email = field(c, "email");
    const typed = rawField(c, "Login password");
    const errors: Errors = {};
    if (!email) errors.email = "Email is required.";
    if (!typed) errors["Login password"] = "Password is required.";
    if (Object.keys(errors).length) return page(c, <LoginPage c={c} email={email} errors={errors} />, 400);

    const account = accountByEmail(ep, email);
    if (account?.lockedUntil && account.lockedUntil > ep.nowMs()) {
      ep.log("auth.login_failed", { email, reason: "locked" });
      return go(c, MYEDD.locked);
    }
    if (!account || account.password !== typed) {
      let locked = false;
      if (account) {
        account.failedLogins += 1;
        if (account.failedLogins >= MAX_PASSWORD_TRIES) {
          account.lockedUntil = ep.nowMs() + HOUR;
          account.failedLogins = 0;
          locked = true;
          ep.log("auth.locked", { email, until: new Date(account.lockedUntil).toISOString() });
        }
      }
      ep.log("auth.login_failed", { email, reason: account ? "wrong_password" : "unknown_email" });
      if (locked) return go(c, MYEDD.locked);
      return page(c, <LoginPage c={c} email={email} failed />, 400);
    }
    if (!account.emailConfirmed) {
      // The real site gives nothing away here either: the account does not exist until the email is confirmed.
      ep.log("auth.login_failed", { email, reason: "email_not_confirmed" });
      return page(c, <LoginPage c={c} email={email} failed />, 400);
    }
    account.failedLogins = 0;
    account.lockedUntil = undefined;
    session.accountId = account.id;
    session.verified = !ep.faults.mfa;
    session.loginSeq += 1;
    session.data = {};
    ep.log("auth.login", { email, stage: "password", mfaRequired: ep.faults.mfa });
    return go(c, session.verified ? afterLogin(account) : MYEDD.challenge);
  });

  app.get("/logout", (c) => {
    const session = c.get("session");
    if (session.accountId) c.get("ep").log("auth.logout", { accountId: session.accountId });
    session.accountId = undefined;
    session.verified = false;
    session.data = {};
    session.endedReason = "logout";
    return c.redirect(MYEDD.login);
  });

  app.get("/scpaccountlocked", (c) =>
    page(
      c,
      <StatusPage c={c} title="Account Locked" route="custom-scpaccountlocked" tag="c-account-locked-out" button={{ label: "Reset Your Password", to: MYEDD.forgot }}>
        We locked your account after too many failed attempts to log in. <br />
        <br /> You can try again in 1 hour or reset your password.
      </StatusPage>,
    ),
  );

  app.get("/scpsessiontimeout", (c) => {
    c.get("session").endedReason = undefined;
    return page(
      c,
      <StatusPage c={c} title="Session Timeout" route="custom-session-timeout" tag="c-scp-session-timeout" button={{ label: "Back to Login", to: MYEDD.login }}>
        Your session expired due to inactivity. Any unsaved information was lost.
      </StatusPage>,
    );
  });

  /* ---------------- verification code at every login ---------------- */

  const ChallengePage: FC<{ c: Ctx; account: MyEddAccount; problem?: CodeProblem; resent?: VerificationMethod }> = ({ c, account, problem, resent }) => {
    const session = c.get("session");
    const method = account.verification?.method ?? "email";
    const phone = maskPhone(account.verification?.phone ?? "");
    const channel = session.data.mfaChannel as VerificationMethod | undefined;
    return (
      <MyEddShell title={channel ? "Enter Verification Code" : "Protect Your Account"} route="custom-scpmfachallenge" tag="c-mfa-challenge" session={session}>
        <Centered white={false}>
          <CodeCards problem={problem} resent={resent} />
          <GymForm action={MYEDD.challenge}>
            {channel ? (
              <c-mfa-factor-challenge>
                <Passcode
                  n={9}
                  intro={codeIntro(channel, channel === "email" ? `{${maskEmail(account.email)}}` : phone)}
                  error={problem === "empty" ? "Enter your verification code." : undefined}
                  again={
                    channel === "email"
                      ? { question: "Didn't get the email?", before: "Check your spam folder or ", links: [{ label: "resend the email.", post: `${MYEDD.challenge}?resend=1` }] }
                      : channel === "text"
                        ? { question: "Didn't get the code?", links: [{ label: "Text again.", post: `${MYEDD.challenge}?resend=1` }] }
                        : { question: "Didn't get a call?", links: [{ label: "Call again.", post: `${MYEDD.challenge}?resend=1` }] }
                  }
                />
              </c-mfa-factor-challenge>
            ) : (
              <c-mfa-challenge-factor-type>
                <div class="edd-form-information">
                  <Heading>Protect Your Account</Heading>
                  <p class="intro-text edd-mr-bottom">
                    {method === "email"
                      ? "We will email you a verification code to keep your account secure."
                      : method === "text"
                        ? "We will text you a verification code to keep your account secure."
                        : "We will call you with a verification code to keep your account secure."}
                  </p>
                </div>
                <div class="edd-form-information">
                  <button class="edd-btn edd-mr-bottom edd-btn-primary">
                    <div class="d-flex align-items-center justify-content-center">
                      <i class={`ca-gov-icon-${method === "email" ? "email" : method === "text" ? "chat" : "phone"} edd-icon`}></i> <label>{method === "email" ? "Send Email" : method === "text" ? "Text Code" : "Call My Phone"}</label>
                    </div>
                  </button>
                </div>
                {method !== "email" ? (
                  <div class="edd-form-information">
                    <A class="body-text" post={`${MYEDD.challenge}?factor=email`}>
                      Send code by email.
                    </A>
                  </div>
                ) : null}
              </c-mfa-challenge-factor-type>
            )}
          </GymForm>
        </Centered>
      </MyEddShell>
    );
  };

  app.get("/scpmfachallenge", (c) => {
    const account = half(c);
    if (!account) return c.redirect(MYEDD.login);
    if (c.get("session").verified) return c.redirect(afterLogin(account));
    return page(c, <ChallengePage c={c} account={account} />);
  });

  app.post("/scpmfachallenge", (c) => {
    const ep = c.get("ep");
    const session = c.get("session");
    const account = half(c);
    if (!account) return go(c, MYEDD.login);
    if (session.verified) return go(c, afterLogin(account));
    const own = account.verification?.method ?? "email";
    const current = session.data.mfaChannel as VerificationMethod | undefined;

    if (c.req.query("resend") && current) {
      sendCode(ep, account, current);
      return page(c, <ChallengePage c={c} account={account} resent={current} />);
    }
    if (!current || c.req.query("factor")) {
      const channel: VerificationMethod = c.req.query("factor") === "email" ? "email" : own;
      session.data.mfaChannel = channel;
      sendCode(ep, account, channel);
      return go(c, MYEDD.challenge);
    }
    const problem = codeProblem(ep, account, field(c, "Verification Code"));
    if (problem) {
      ep.log("auth.mfa", { email: account.email, ok: false, problem });
      return page(c, <ChallengePage c={c} account={account} problem={problem} />, 400);
    }
    session.verified = true;
    session.data.mfaChannel = undefined;
    ep.log("auth.mfa", { email: account.email, ok: true });
    ep.log("auth.login", { email: account.email, stage: "complete" });
    return go(c, afterLogin(account));
  });

  /* ---------------- create account ---------------- */

  const RegisterPage: FC<{ c: Ctx; errors?: Errors }> = ({ c, errors = {} }) => (
    <MyEddShell title="Create Your Account" route="custom-scpregistration" tag="c-registration" session={c.get("session")}>
      <Centered>
        <div class="edd-form-information">
          <FlashCard session={c.get("session")} />
        </div>
        <div class="edd-form-information">
          <Heading>Create Your Account</Heading>
          <p class="edd-mr-bottom intro-text">Enter your information to create your myEDD account.</p>
          <RequiredField />
        </div>
        <GymForm action={MYEDD.register}>
          <div class="form-element edd-mr-bottom">
            <InputEmail n={7} required value={field(c, "email")} error={errors.email} maxlength={128} />
          </div>
          <div class="form-element edd-mr-bottom">
            <InputEmail n={8} name="confirm-email" comp="confirm-email-input" label="Confirm Email" required value={field(c, "confirm-email")} error={errors["confirm-email"]} maxlength={128} />
          </div>
          <div class="form-element edd-mr-bottom">
            <InputPassword n={9} name="password" required rules error={errors.password} />
          </div>
          <div class="form-element edd-mr-bottom">
            <InputPassword n={11} name="confirm-password" comp="confirm-password-input" label="Confirm Password" required error={errors["confirm-password"]} />
          </div>
          <div class="form-element edd-mr-bottom">
            <div class="form-group">
              <div class="form-element edd-mr-bottom selectQuestion-combo">
                <Dropdown
                  n={12}
                  name="language"
                  label="Written Language Preference"
                  help="The language you select will be used for your myEDD account, emails, and texts."
                  options={ACCOUNT_LANGUAGES}
                  value={c.req.method === "POST" ? field(c, "language") : "en_US"}
                  error={errors.language}
                />
              </div>
            </div>
          </div>
          <div class="form-element edd-mr-bottom">
            <Terms ticked={checked(c, "terms")} error={errors.terms} />
          </div>
          <div class="form-element edd-mr-bottom">
            <button type="submit" class="edd-btn edd-btn-primary">
              Submit
            </button>
          </div>
        </GymForm>
        <c-app-modal data-id="childModal"></c-app-modal>
      </Centered>
    </MyEddShell>
  );

  /** The agreement tick box. The real input has no name; `terms` is the gym's. */
  const Terms: FC<{ ticked: boolean; error?: string }> = ({ ticked, error }) => (
    <>
      <div class="d-flex">
        <span class="required-label">*</span>
        <div class="edd-checkbox">
          <input class="edd-checkbox__input" type="checkbox" id="flexCheckDefault-1" name="terms" value="on" required autocomplete="off" aria-describedby="checkBoxError-1" checked={ticked} />
          <label class="edd-checkbox__label body-text" for="flexCheckDefault-1">
            I agree to keep my contact information updated, accept emails about this account, and report any fraudulent account activity to the EDD.
          </label>
        </div>
      </div>
      <div>
        <p id="checkBoxError-1" class={error ? "edd-alert-text text-danger alert-margin d-flex terms-conditions" : "edd-alert-text text-danger alert-margin d-none d-flex terms-conditions"}>
          <span class="ca-gov-icon-warning-circle edd-required pe-2"></span>
          {error}
        </p>
      </div>
    </>
  );

  const CheckEmail: FC<{ c: Ctx; email: string; resent?: boolean }> = ({ c, email, resent }) => (
    <MyEddShell title="Check Your Email" route="custom-scpregistration" tag="c-registration" session={c.get("session")}>
      <Centered>
        <div class="edd-form-information">
          {resent ? (
            <CardSlot dataId="successCard" type="understated" header="We resent the email.">
              Check your email to confirm your myEDD account.
            </CardSlot>
          ) : null}
          <h1 class="edd-mr-bottom-header comp-header" data-id="skip-content">
            Check Your Email
          </h1>
          <div class="intro-text">
            We sent an email to <p style="overflow-wrap: break-word;">{email}.</p>
            <br />
            Check your email to confirm your myEDD account. You have 48 hours to finish setting up your account.
            <br />
            <br />
            <strong>Didn't get the email?</strong>
            <br />
            Check your spam folder or&nbsp;
            <A class="intro-text" post={`${MYEDD.register}?resend=1`}>
              resend the email
            </A>
            .
            <br />
            <br />
            If you need to use a different email, you can create your account again.
          </div>
          <div class="pt-30">
            <CButton label="Back to Login" to={MYEDD.login} />
          </div>
        </div>
      </Centered>
    </MyEddShell>
  );

  app.get("/scpregistration", (c) => page(c, <RegisterPage c={c} />));

  app.post("/scpregistration", (c) => {
    const ep = c.get("ep");
    const session = c.get("session");

    if (c.req.query("resend")) {
      const sentTo = session.data.registeredEmail as string | undefined;
      if (!sentTo) return go(c, MYEDD.register);
      const pending = accountByEmail(ep, sentTo);
      if (pending && !pending.emailConfirmed) sendConfirmEmail(ep, pending);
      return page(c, <CheckEmail c={c} email={sentTo} resent />);
    }

    const email = field(c, "email");
    const confirmEmail = field(c, "confirm-email");
    const password = rawField(c, "password");
    const confirmPassword = rawField(c, "confirm-password");
    const language = field(c, "language");
    const errors: Errors = {};
    if (!email) errors.email = "Email is required.";
    else if (!validEmail(email)) errors.email = "Enter a valid email.";
    else if (accountByEmail(ep, email)) errors.email = "Email already in use.";
    if (!confirmEmail) errors["confirm-email"] = "Email is required.";
    else if (confirmEmail.toLowerCase() !== email.toLowerCase()) errors["confirm-email"] = "Email does not match.";
    if (!password) errors.password = "Password is required.";
    else if (passwordProblem(password)) errors.password = "Password must meet all requirements.";
    if (!confirmPassword) errors["confirm-password"] = "Password is required.";
    else if (confirmPassword !== password) errors["confirm-password"] = "Password does not match.";
    if (!ACCOUNT_LANGUAGES.some(([code]) => code === language)) errors.language = "Select a written language preference.";
    if (!checked(c, "terms")) errors.terms = "You must agree to the terms and conditions.";
    if (Object.keys(errors).length) return page(c, <RegisterPage c={c} errors={errors} />, 400);

    const account: MyEddAccount = {
      id: ep.nextId("acct"),
      email,
      password,
      language,
      emailConfirmed: false,
      failedLogins: 0,
      identityVerified: false,
    };
    ep.state.accounts.push(account);
    sendConfirmEmail(ep, account);
    session.data.registeredEmail = email;
    return page(c, <CheckEmail c={c} email={email} />);
  });

  /** The link in the confirmation email. The real page shows a spinner, then the login page says how it went. */
  app.get("/registrationconfirm", (c) => {
    const ep = c.get("ep");
    const token = c.req.query("token") ?? "";
    const account = ep.state.accounts.find((a) => a.confirmToken && a.confirmToken === token);
    // The login page reads the outcome from RegStatus in its address.
    let status: "Success" | "Register" | "Expired";
    const language = account?.language || "en_US";
    if (account?.emailConfirmed) {
      status = "Register";
    } else if (!account || (account.confirmExpiresAt ?? 0) < ep.nowMs()) {
      if (account) ep.state.accounts = ep.state.accounts.filter((a) => a !== account);
      status = "Expired";
    } else {
      account.confirmExpiresAt = undefined;
      account.emailConfirmed = true;
      status = "Success";
    }
    return c.redirect(`${MYEDD.login}?language=${language}&RegStatus=${status}`);
  });

  /* ---------------- first-login setup: security question ---------------- */

  const QUESTION_OPTIONS: readonly DropdownOption[] = SECURITY_QUESTIONS.map((q) => [q, q] as const);

  const QuestionPage: FC<{ c: Ctx; errors?: Errors; change?: boolean }> = ({ c, errors = {}, change }) => {
    const title = change ? "Change Security Question" : "Set Up Security Question";
    return (
      <MyEddShell title={title} route="custom-securityquestion" tag="c-security-question" session={c.get("session")} loggedIn={change}>
        <Centered white={false}>
          <div class="edd-form-information">
            <div>
              <Heading>{title}</Heading>
            </div>
            <p class="intro-text edd-mr-bottom">Select a security question and enter your answer.</p>
            <RequiredField class="req-text edd-mr-bottom" />
          </div>
          <GymForm action={MYEDD.question}>
            <div class="edd-form-information">
              <div class="form-element edd-mr-bottom">
                <div class="form-group">
                  <div class="form-element edd-mr-bottom selectQuestion-combo">
                    <Dropdown n={9} dataId="dropdown" name="question" label="Security Question" placeholder="Select a question" options={QUESTION_OPTIONS} value={field(c, "question")} error={errors.question} />
                  </div>
                </div>
              </div>
              <div class="form-element edd-mr-bottom">
                <InputText n={1} name="answer" label="Answer" idBase="secQuestInput" errorBase="secQuestAlert" value={field(c, "answer")} error={errors.answer} maxlength={60} />
              </div>
              {change ? (
                <div class="btn-row edd-mr-bottom w-max-content">
                  <button class="edd-btn edd-btn-secondary" type="button" data-gym-href={MYEDD.profile}>
                    Cancel
                  </button>
                  <button type="submit" class="edd-btn edd-btn-primary btn-sm">
                    Submit
                  </button>
                </div>
              ) : (
                <div class="form-element edd-mr-bottom">
                  <button type="submit" class="edd-btn edd-btn-primary btn-sm">
                    Submit
                  </button>
                </div>
              )}
            </div>
          </GymForm>
        </Centered>
      </MyEddShell>
    );
  };

  app.get("/securityquestion", (c) => {
    const account = full(c);
    if (!account) return c.redirect(MYEDD.login);
    return page(c, <QuestionPage c={c} change={Boolean(account.securityQuestion)} />);
  });

  app.post("/securityquestion", (c) => {
    const account = full(c);
    if (!account) return go(c, MYEDD.login);
    const question = field(c, "question");
    const answer = field(c, "answer");
    const errors: Errors = {};
    if (!SECURITY_QUESTIONS.includes(question)) errors.question = "Select a security question from the list.";
    if (answer.length < 4 || answer.length > 60) errors.answer = "Answer must include 4 to 60 characters.";
    else if (/[^A-Za-z0-9 ]/.test(answer)) errors.answer = "Answer cannot include accents or special characters.";
    const change = Boolean(account.securityQuestion);
    if (Object.keys(errors).length) return page(c, <QuestionPage c={c} errors={errors} change={change} />, 400);
    account.securityQuestion = { question, answer };
    c.get("ep").log("profile.updated", { accountId: account.id, what: "security_question" });
    const next = afterLogin(account);
    return page(
      c,
      <MessagePage
        c={c}
        title="Security Question Saved"
        route="custom-securityquestion"
        tag="c-security-question"
        white={false}
        loggedIn={change}
        button={next === MYEDD.enroll ? { label: "Continue", to: next } : { label: "myEDD Home", to: MYEDD.home }}
      >
        Your security question was successfully saved.
        {next === MYEDD.enroll ? (
          <>
            {" "}
            <br />
            <br /> Next, set up your login verification.
          </>
        ) : null}
      </MessagePage>,
    );
  });

  /* ---------------- first-login setup: login verification ---------------- */

  interface Enroll {
    method: "text" | "call";
    phone?: string;
  }

  const EnrollShell: FC<{ c: Ctx; title: string; account: MyEddAccount; cards?: Child; children?: Child }> = ({ c, title, account, cards, children }) => (
    <MyEddShell title={title} route="custom-enrollmfa" tag="c-enroll-m-f-a" session={c.get("session")} loggedIn={Boolean(account.verification)}>
      <Centered white={false}>
        <div class="edd-form-information">{cards}</div>
        <GymForm action={MYEDD.enroll}>{children}</GymForm>
        <c-app-modal data-id="childModal"></c-app-modal>
        <c-app-modal data-id="childModalResentAgain"></c-app-modal>
      </Centered>
    </MyEddShell>
  );

  /** Pick text, call or email. The real button names are crossed over like this. */
  const EnrollChoose: FC<{ c: Ctx; account: MyEddAccount }> = ({ c, account }) => (
    <EnrollShell c={c} title="Set Up Login Verification" account={account}>
      <c-message>
        <div class="edd-form-information">
          <div class="edd-mr-bottom">
            <h1 class="comp-header" data-id="skip-content">
              Set Up Login Verification
            </h1>
          </div>
          <div class="edd-mr-bottom">
            <p class="intro-text">To protect your account, we will send you a verification code every time you log in. Select your login verification option. You can change this option at any time.</p>
          </div>
        </div>
      </c-message>
      <div class="btn-row edd-mr-bottom w-max-content">
        <CButton label="Text Message" name="phone" icon="ca-gov-icon-chat" submit />
        <CButton label="Phone Call" name="text" icon="ca-gov-icon-phone" submit />
      </div>
      <A class="body-text" post={`${MYEDD.enroll}?factor=email`}>
        Use my email instead.
      </A>
    </EnrollShell>
  );

  const EnrollPhone: FC<{ c: Ctx; account: MyEddAccount; enroll: Enroll; error?: string }> = ({ c, account, enroll, error }) => {
    const text = enroll.method === "text";
    const title = text ? "Set Up Text Verification" : "Set Up Phone Call Verification";
    return (
      <EnrollShell c={c} title={title} account={account}>
        <c-enroll-s-m-s-factor>
          <div class="edd-form-information">
            <Heading>{title}</Heading>
            <p class="intro-text edd-mr-bottom">
              {text ? (
                <>
                  We will text you a verification code, which <b>expires in 5 minutes.</b>
                  <br />
                  <br />
                  Message and data rates may apply.
                </>
              ) : (
                <>
                  We will call you with a verification code, which <b>expires in 5 minutes.</b>
                </>
              )}
            </p>
            <div class="edd-mr-bottom">
              <span class="required-label edd-mr-bottom">*</span>
              <span class="req-text">Required Field</span>
            </div>
          </div>
          <div class="edd-form-information">
            <div class="edd-mr-bottom">
              <InputText
                n={9}
                name="phone"
                label="Phone Number"
                idBase={text ? "smsPhoneInput" : "callPhoneInput"}
                errorBase={text ? "smsPhoneError" : "callPhoneError"}
                value={field(c, "phone")}
                error={error}
                maxlength={14}
                placeholder="(___) ___ - ____"
                extraClass="user-phone-number"
                errorClass="edd-alert-text phone-field-error"
              />
            </div>
          </div>
          <div class="edd-form-information">
            <div class="edd-mr-bottom">
              <button data-type="submit" type="submit" class="edd-btn edd-btn-primary" name={text ? "smsButton" : "callButton"}>
                <div class="d-flex align-items-center justify-content-center">
                  <i class={text ? "ca-gov-icon-chat edd-icon" : "ca-gov-icon-phone edd-icon"}></i> <label>{text ? "Text Code" : "Call My Phone"}</label>
                </div>
              </button>
            </div>
          </div>
          <A class="body-text" to={`${MYEDD.enroll}?step=choose`}>
            Choose another verification option.
          </A>
        </c-enroll-s-m-s-factor>
      </EnrollShell>
    );
  };

  const EnrollCode: FC<{ c: Ctx; account: MyEddAccount; enroll: Enroll; problem?: CodeProblem; resent?: boolean }> = ({ c, account, enroll, problem, resent }) => (
    <EnrollShell c={c} title="Enter Verification Code" account={account} cards={<CodeCards problem={problem} resent={resent ? enroll.method : undefined} />}>
      <Passcode
        n={9}
        intro={codeIntro(enroll.method, maskPhone(enroll.phone ?? ""))}
        error={problem === "empty" ? "Enter your verification code." : undefined}
        again={
          enroll.method === "text"
            ? {
                question: "Didn't get the code?",
                links: [
                  { label: "Text again", post: `${MYEDD.enroll}?resend=1` },
                  { label: "text a different number.", to: `${MYEDD.enroll}?step=phone` },
                ],
              }
            : {
                question: "Didn't get a call?",
                links: [
                  { label: "Call again", post: `${MYEDD.enroll}?resend=1` },
                  { label: "call a different phone number.", to: `${MYEDD.enroll}?step=phone` },
                ],
              }
        }
      />
    </EnrollShell>
  );

  const enrollDone = (c: Ctx, method: VerificationMethod) =>
    page(
      c,
      <MessagePage c={c} title="Login Verification Confirmed" route="custom-enrollmfa" tag="c-enroll-m-f-a" white={false} button={{ label: "myEDD Home", to: MYEDD.home }}>
        You successfully set up {method === "text" ? "a text message" : method === "call" ? "a phone call" : "email"} as your login verification.
        <br />
        <br />
        Next, go to myEDD and select the service you are looking for.
      </MessagePage>,
    );

  app.get("/enrollmfa", (c) => {
    const account = full(c);
    if (!account) return c.redirect(MYEDD.login);
    const session = c.get("session");
    const step = c.req.query("step");
    let enroll = session.data.enroll as Enroll | undefined;
    if (step === "choose") {
      session.data.enroll = undefined;
      account.pendingCode = undefined;
      return c.redirect(MYEDD.enroll);
    }
    if (step === "phone" && enroll) {
      enroll = { method: enroll.method };
      session.data.enroll = enroll;
      account.pendingCode = undefined;
      return c.redirect(MYEDD.enroll);
    }
    if (!enroll) return page(c, <EnrollChoose c={c} account={account} />);
    if (!enroll.phone) return page(c, <EnrollPhone c={c} account={account} enroll={enroll} />);
    return page(c, <EnrollCode c={c} account={account} enroll={enroll} />);
  });

  app.post("/enrollmfa", (c) => {
    const ep = c.get("ep");
    const session = c.get("session");
    const account = full(c);
    if (!account) return go(c, MYEDD.login);
    const form = c.get("form");
    const enroll = session.data.enroll as Enroll | undefined;

    if (c.req.query("factor") === "email") {
      session.data.enroll = undefined;
      account.verification = { method: "email" };
      ep.log("profile.updated", { accountId: account.id, what: "login_verification", method: "email" });
      return enrollDone(c, "email");
    }

    // Step 1: which kind of code.
    if (!enroll) {
      const method = form.phone !== undefined ? "text" : form.text !== undefined ? "call" : undefined;
      if (!method) return page(c, <EnrollChoose c={c} account={account} />, 400);
      session.data.enroll = { method } satisfies Enroll;
      return go(c, MYEDD.enroll);
    }

    // Step 2: the phone number.
    if (!enroll.phone) {
      const typed = field(c, "phone");
      const phone = typed.replace(/\D/g, "");
      const error = phone.length !== 10 ? "Enter a 10-digit phone number." : /^[01]/.test(phone) ? "Enter a valid phone number." : undefined;
      if (error) return page(c, <EnrollPhone c={c} account={account} enroll={enroll} error={error} />, 400);
      const next: Enroll = { method: enroll.method, phone };
      session.data.enroll = next;
      sendCode(ep, account, next.method, phone);
      return go(c, MYEDD.enroll);
    }

    // Step 3: the code sent to that phone.
    if (c.req.query("resend")) {
      sendCode(ep, account, enroll.method, enroll.phone);
      return page(c, <EnrollCode c={c} account={account} enroll={enroll} resent />);
    }
    const problem = codeProblem(ep, account, field(c, "Verification Code"));
    if (problem) return page(c, <EnrollCode c={c} account={account} enroll={enroll} problem={problem} />, 400);
    account.verification = { method: enroll.method, phone: enroll.phone };
    session.data.enroll = undefined;
    ep.log("profile.updated", { accountId: account.id, what: "login_verification", method: enroll.method });
    return enrollDone(c, enroll.method);
  });

  /* ---------------- home and profile ---------------- */

  app.get("/scphome", (c) => c.redirect(MYEDD.home));

  app.get("/", (c) => {
    const account = half(c);
    const session = c.get("session");
    if (!account) return c.redirect(MYEDD.login);
    if (!session.verified) return c.redirect(MYEDD.challenge);
    if (afterLogin(account) !== MYEDD.home) return c.redirect(afterLogin(account));
    const service = (name: string, label: string, to: string) => (
      <div class="form-element edd-mr-bottom">
        <button class="edd-btn edd-btn-primary button-width button-service-styles" name={name} type="button" data-gym-href={to}>
          {label}
        </button>
      </div>
    );
    return page(
      c,
      <MyEddShell title="myEDD Home" route="home" tag="c-scp-home" session={session} loggedIn active="home">
        <Centered>
          <div class="edd-form-information">
            <FlashCard session={session} />
          </div>
          <div class="edd-form-information">
            <Heading>Select Your EDD Service</Heading>
          </div>
          <c-benefits-app-entitlement>
            <div class="edd-form-information">
              <div class="edd-mr-bottom">
                {service("ui_claimant", "Unemployment", "/static/info/not-simulated")}
                {service("sdi_claimant", "Disability and Paid Family Leave", "/sdio/home")}
                {service("bos_payee", "Benefit Overpayments", "/static/info/not-simulated")}
              </div>
            </div>
          </c-benefits-app-entitlement>
        </Centered>
      </MyEddShell>,
    );
  });

  /** The real profile screen's markup is not known; this one uses the site's classes around the gym's own layout. */
  const ProfilePage: FC<{ c: Ctx; account: MyEddAccount }> = ({ c, account }) => {
    const row = (label: string, value: Child, change?: string) => (
      <div class="profile-row edd-mr-bottom" data-gym="profile-row">
        <div>
          <b>{label}</b>
          <p class="body-text">{value}</p>
        </div>
        {change ? (
          <A class="body-text" to={change} aria-label={`Change ${label}`}>
            Change
          </A>
        ) : null}
      </div>
    );
    const verification = account.verification;
    return (
      <MyEddShell title="My Profile" route="custom-scpprofile" tag="c-scp-profile" session={c.get("session")} loggedIn active="profile">
        <Centered>
          <div class="edd-form-information">
            <FlashCard session={c.get("session")} />
          </div>
          <div class="edd-form-information">
            <Heading>My Profile</Heading>
          </div>
          <div class="edd-form-information">
            {row("Email", account.email)}
            {row("Password", "••••••••••", MYEDD.changePassword)}
            {row("Written Language Preference", ACCOUNT_LANGUAGES.find(([code]) => code === account.language)?.[1] ?? "English")}
            {row("Security Question", account.securityQuestion?.question ?? "Not set", MYEDD.question)}
            {row(
              "Login Verification",
              verification?.method === "text" ? `Text Message to ${maskPhone(verification.phone ?? "")}` : verification?.method === "call" ? `Phone Call to ${maskPhone(verification.phone ?? "")}` : "Email",
              `${MYEDD.enroll}?step=choose`,
            )}
          </div>
        </Centered>
      </MyEddShell>
    );
  };

  app.get("/scpprofile", (c) => {
    const account = full(c);
    if (!account) return c.redirect(MYEDD.login);
    return page(c, <ProfilePage c={c} account={account} />);
  });

  /** New password and its confirmation, as the reset screen names them. */
  function newPassword(c: Ctx, account: MyEddAccount, errors: Errors): string | undefined {
    const password = rawField(c, "new-password");
    const confirm = rawField(c, "confirm-new-password");
    if (!password || passwordProblem(password)) errors["new-password"] = "New Password must meet all requirements.";
    else if (password === account.password) errors["new-password"] = "Password cannot be your current password.";
    if (confirm !== password || !confirm) errors["confirm-new-password"] = "Password does not match.";
    return Object.keys(errors).length ? undefined : password;
  }

  const NewPasswordFields: FC<{ errors: Errors; first: number }> = ({ errors, first }) => (
    <>
      <div class="form-element edd-mr-bottom">
        <InputPassword n={first} name="new-password" label="New Password" required rules error={errors["new-password"]} />
      </div>
      <div class="form-element edd-mr-bottom">
        <InputPassword n={first + 2} name="confirm-new-password" comp="confirm-password-input" label="Confirm New Password" required error={errors["confirm-new-password"]} />
      </div>
    </>
  );

  const ChangePasswordPage: FC<{ c: Ctx; errors?: Errors }> = ({ c, errors = {} }) => (
    <MyEddShell title="Change Password" route="custom-scpprofile" tag="c-scp-profile" session={c.get("session")} loggedIn active="profile">
      <Centered white={false}>
        <div class="edd-form-information">
          <Heading>Change Password</Heading>
          <RequiredField class="edd-mr-bottom req-text" />
        </div>
        <GymForm action={MYEDD.changePassword}>
          <div class="form-element edd-mr-bottom">
            <InputPassword n={7} name="current-password" comp="current-password-input" label="Current Password" required error={errors["current-password"]} />
          </div>
          <NewPasswordFields errors={errors} first={8} />
          <CancelSubmit cancel={MYEDD.profile} outer="form-element edd-mr-bottom" />
        </GymForm>
      </Centered>
    </MyEddShell>
  );

  app.get("/scpprofile/password", (c) => {
    if (!full(c)) return c.redirect(MYEDD.login);
    return page(c, <ChangePasswordPage c={c} />);
  });

  app.post("/scpprofile/password", (c) => {
    const account = full(c);
    if (!account) return go(c, MYEDD.login);
    const errors: Errors = {};
    if (rawField(c, "current-password") !== account.password) errors["current-password"] = "Enter your current password.";
    const password = newPassword(c, account, errors);
    if (!password) return page(c, <ChangePasswordPage c={c} errors={errors} />, 400);
    account.password = password;
    c.get("ep").log("profile.updated", { accountId: account.id, what: "password" });
    flash(c, "success", "You successfully changed your password. Use this password to log in to your account.", "Password Updated");
    return go(c, MYEDD.profile);
  });

  /* ---------------- forgot password ---------------- */

  const ForgotPage: FC<{ c: Ctx; error?: string }> = ({ c, error }) => (
    <MyEddShell title="Forgot Password?" route="custom-scpforgotpassword" tag="c-scp-forgot-password" session={c.get("session")}>
      <Centered>
        <div class="edd-form-information">
          <Heading>Forgot Password?</Heading>
          <p class="help-text edd-mr-bottom intro-text">Enter your email, and we will send you instructions to reset your password.</p>
          <RequiredField tag="div" star="required-label" class="req-text edd-mr-bottom" />
        </div>
        <GymForm action={MYEDD.forgot}>
          <div class="form-element edd-mr-bottom">
            <InputEmail n={7} required value={field(c, "email")} error={error} maxlength={128} />
          </div>
          <CancelSubmit cancel={MYEDD.login} />
        </GymForm>
      </Centered>
    </MyEddShell>
  );

  const ForgotSent: FC<{ c: Ctx; resent?: boolean }> = ({ c, resent }) => (
    <MyEddShell title="Check Your Email" route="custom-scpforgotpassword" tag="c-scp-forgot-password" session={c.get("session")}>
      <Centered>
        <div class="edd-form-information">
          {resent ? (
            <CardSlot dataId="successCard" type="understated" header="We resent the email.">
              The link in the email will expire in 1 hour.
            </CardSlot>
          ) : null}
        </div>
        <Message header="Check Your Email" button={{ label: "Back to Login", to: MYEDD.login }}>
          Check your email for instructions on how to reset your password. The link in the email will expire in 1 hour.
          <br />
          <br />
          Make sure it's the same email you signed up with.
          <br />
          <br />
          <strong>Didn't get the email?</strong>
          <br />
          You can also check your spam folder or&nbsp;
          <A class="body-text" post={`${MYEDD.forgot}?resend=1`}>
            resend the email.
          </A>
        </Message>
      </Centered>
    </MyEddShell>
  );

  app.get("/scpforgotpassword", (c) => page(c, <ForgotPage c={c} />));

  app.post("/scpforgotpassword", (c) => {
    const ep = c.get("ep");
    const session = c.get("session");
    const resend = Boolean(c.req.query("resend"));
    const email = resend ? ((session.data.forgotEmail as string | undefined) ?? "") : field(c, "email");
    if (resend && !email) return go(c, MYEDD.forgot);
    if (!email) return page(c, <ForgotPage c={c} error="Email is required." />, 400);
    if (!validEmail(email)) return page(c, <ForgotPage c={c} error="Enter a valid email." />, 400);
    // The same answer whether or not the email has an account.
    const account = accountByEmail(ep, email);
    if (account) sendResetEmail(ep, account);
    session.data.forgotEmail = email;
    return page(c, <ForgotSent c={c} resent={resend} />);
  });

  /** The account a reset token belongs to, while the token is still good. */
  const resetAccount = (c: Ctx, token: unknown): MyEddAccount | undefined => {
    const ep = c.get("ep");
    if (typeof token !== "string" || !token) return undefined;
    return ep.state.accounts.find((a) => a.resetToken?.token === token && a.resetToken.expiresAt >= ep.nowMs());
  };

  const linkExpired = (c: Ctx) =>
    page(
      c,
      <MessagePage c={c} title="Email Link is Expired" route="custom-forgotpasswordverification" tag="c-forgot-password-verification" button={{ label: "Back to Login", to: MYEDD.login }}>
        We're sorry, the link in your password reset email expired. You will need to start the process again.
      </MessagePage>,
      400,
    );

  /** The link in the reset email. */
  app.get("/forgotpasswordverification", (c) => {
    const session = c.get("session");
    const token = c.req.query("token") ?? "";
    const account = resetAccount(c, token);
    if (!account) return linkExpired(c);
    session.data.resetToken = token;
    session.data.resetTries = 0;
    // An account with nothing on file to check goes straight to the new password.
    const nothingToCheck = !account.securityQuestion && !account.sdio;
    session.data.resetOk = nothingToCheck ? token : undefined;
    return c.redirect(nothingToCheck ? MYEDD.reset : MYEDD.verifyQuestion);
  });

  const VerifyPage: FC<{ c: Ctx; account: MyEddAccount; errors?: Errors; mismatch?: boolean }> = ({ c, account, errors = {}, mismatch }) => (
    <MyEddShell title="Verify Your Identity" route="custom-verifysecurityquestion" tag="c-forgot-password-security-question" session={c.get("session")}>
      <Centered>
        <div class="edd-form-information">
          {mismatch ? (
            <CardSlot dataId="errorCard" type="error" header="Something Went Wrong">
              The information you entered does not match our records. Check your information and try again.
            </CardSlot>
          ) : null}
        </div>
        <Heading>Verify Your Identity</Heading>
        <GymForm action={MYEDD.verifyQuestion}>
          {account.securityQuestion ? (
            <>
              <p class="help-text edd-mr-bottom">Answer the security question to verify your identity.</p>
              <div class="edd-form-information">
                <p class="help-text req-text edd-mr-bottom">
                  <span class="edd-required">*</span> Required Field
                </p>
              </div>
              <div class="edd-form-information">
                <b>Security Question</b>
                <p class="body-text edd-mr-bottom pt-2">{account.securityQuestion.question}</p>
              </div>
              <div class="form-element edd-mr-bottom">
                <InputText n={1} name="answer" label="Answer" idBase="secQuestInput" errorBase="secQuestAlert" error={errors.answer} maxlength={60} />
              </div>
            </>
          ) : (
            // An account carried over from SDI Online has no question; the real site asks for these instead.
            <c-sdi-claimant>
              <div class="edd-mr-bottom">
                <p class="intro-text">We need more information to verify your identity.</p>
              </div>
              <div class="edd-mr-bottom req-text">
                <span class="required-label edd-mr-bottom">*</span> Required Field
              </div>
              <div class="form-element edd-mr-bottom">
                <InputText n={9} name="ssn5" dataId="ssn" label="Last 5 Digits of Social Security Number" idBase="ssnInput" errorBase="ssnError" error={errors.ssn5} maxlength={5} errorClass="edd-alert-textssn pt-1" />
              </div>
              <div class="form-element edd-mr-bottom">
                <c-date-picker data-id="dob">
                  <InputText n={10} name="dob" label="Date of Birth" idBase="dateInput" errorBase="dateError" error={errors.dob} maxlength={10} placeholder="MM/DD/YYYY" errorClass="edd-alert-text pt-1" />
                </c-date-picker>
              </div>
            </c-sdi-claimant>
          )}
          <CancelSubmit cancel={MYEDD.login} submit="Next" />
        </GymForm>
      </Centered>
    </MyEddShell>
  );

  app.get("/verifysecurityquestion", (c) => {
    const account = resetAccount(c, c.get("session").data.resetToken);
    if (!account) return linkExpired(c);
    return page(c, <VerifyPage c={c} account={account} />);
  });

  app.post("/verifysecurityquestion", (c) => {
    const session = c.get("session");
    const token = session.data.resetToken;
    const account = resetAccount(c, token);
    if (!account) return linkExpired(c);

    const errors: Errors = {};
    let ok = false;
    if (account.securityQuestion) {
      const answer = field(c, "answer");
      if (answer.length < 4 || answer.length > 60) errors.answer = "Answer must include 4 to 60 characters.";
      else ok = answer.toLowerCase() === account.securityQuestion.answer.toLowerCase();
    } else {
      const profile = account.sdio;
      const ssn5 = field(c, "ssn5");
      const dob = parseDateInput(field(c, "dob"));
      if (!/^\d{5}$/.test(ssn5)) errors.ssn5 = "Enter the last 5 digits of your Social Security number.";
      if (!dob) errors.dob = "Enter your date of birth using the MM/DD/YYYY format.";
      ok = Object.keys(errors).length === 0 && Boolean(profile) && ssn5 === profile!.ssn.slice(-5) && dob === profile!.dob;
    }
    if (Object.keys(errors).length) return page(c, <VerifyPage c={c} account={account} errors={errors} />, 400);

    if (!ok) {
      const tries = ((session.data.resetTries as number | undefined) ?? 0) + 1;
      session.data.resetTries = tries;
      if (tries >= 3) {
        account.resetToken = undefined;
        session.data.resetToken = undefined;
        session.data.resetTries = 0;
        return page(
          c,
          <MessagePage c={c} title="Account Locked" route="custom-verifysecurityquestion" tag="c-forgot-password-security-question" button={{ label: "Back to Login", to: MYEDD.login }}>
            {account.securityQuestion
              ? `We locked your account after too many failed attempts to answer the security question. Please call ${HELP_PHONE} to reset your password.`
              : `We locked your account after too many failed attempts to verify your identity. Please call ${HELP_PHONE} to reset your password.`}
          </MessagePage>,
          403,
        );
      }
      return page(c, <VerifyPage c={c} account={account} mismatch />, 400);
    }
    session.data.resetOk = token;
    return go(c, MYEDD.reset);
  });

  const ResetPage: FC<{ c: Ctx; errors?: Errors }> = ({ c, errors = {} }) => (
    <MyEddShell title="Reset Your Password" route="custom-resetpassword" tag="c-reset-password" session={c.get("session")}>
      <Centered white={false}>
        <div class="edd-form-information">
          <Heading>Reset Your Password</Heading>
          <RequiredField class="edd-mr-bottom req-text" />
        </div>
        <GymForm action={MYEDD.reset}>
          <NewPasswordFields errors={errors} first={7} />
          <CancelSubmit cancel={MYEDD.login} outer="form-element edd-mr-bottom" />
        </GymForm>
      </Centered>
    </MyEddShell>
  );

  /** The reset account, once the identity step has passed for this token. */
  const resetReady = (c: Ctx): MyEddAccount | undefined => {
    const session = c.get("session");
    const account = resetAccount(c, session.data.resetToken);
    return account && session.data.resetOk === session.data.resetToken ? account : undefined;
  };

  app.get("/resetpassword", (c) => {
    if (!resetAccount(c, c.get("session").data.resetToken)) return linkExpired(c);
    if (!resetReady(c)) return c.redirect(MYEDD.verifyQuestion);
    return page(c, <ResetPage c={c} />);
  });

  app.post("/resetpassword", (c) => {
    const ep = c.get("ep");
    const session = c.get("session");
    if (!resetAccount(c, session.data.resetToken)) return linkExpired(c);
    const account = resetReady(c);
    if (!account) return go(c, MYEDD.verifyQuestion);
    const errors: Errors = {};
    const password = newPassword(c, account, errors);
    if (!password) return page(c, <ResetPage c={c} errors={errors} />, 400);
    account.password = password;
    account.resetToken = undefined;
    account.lockedUntil = undefined;
    account.failedLogins = 0;
    session.data.resetOk = undefined;
    session.data.resetToken = undefined;
    ep.log("profile.updated", { accountId: account.id, what: "password_reset" });
    return page(
      c,
      <MessagePage c={c} title="Password Updated" route="custom-resetpassword" tag="c-reset-password" white={false} button={{ label: "Back to Login", to: MYEDD.login }}>
        You successfully reset your password. Use this password to log in to your account.
      </MessagePage>,
    );
  });

  return app;
}

/**
 * myEDD: the single login in front of SDI Online.
 *
 * The pages here are the ones still drawn on the server: Home, My Profile and
 * the forgot-password steps. Login, account creation, the code step, first-login
 * setup and the status pages are Lightning pages (myedd-lwc.tsx). This file also
 * holds what both share: paths, codes, emails and the password rules.
 */
import { Hono } from "hono";
import type { Child, FC } from "hono/jsx";
import type { EpisodeRuntime } from "../core/episode.ts";
import { accountByEmail, sendMail } from "../domain/claims.ts";
import type { MyEddAccount, VerificationMethod } from "../domain/types.ts";
import { parseDateInput } from "../domain/validate.ts";
import { field, flash, go, page, type Ctx, type SiteEnv } from "../http/context.ts";
import type { Errors } from "../views/layout.tsx";
import {
  A,
  ACCOUNT_LANGUAGES,
  CardSlot,
  Centered,
  FlashCard,
  GymForm,
  InputEmail,
  InputPassword,
  InputText,
  Message,
  MyEddShell,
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

/** The account's email as the opaque value myEDD page addresses carry in `userEmail`. */
export const encodeEmail = (email: string): string => Buffer.from(`myedd:${email}`, "utf8").toString("base64url");

/**
 * Where to send a browser that gave its password and not yet its code. The
 * code page reads the account and the challenge from its address, so both go
 * in it. A session with no challenge under way starts over at the login page.
 */
export const challengeAddress = (account: MyEddAccount, stateToken: unknown): string =>
  typeof stateToken === "string" && stateToken ? `${MYEDD.challenge}?language=${account.language || "en_US"}&stateToken=${encodeURIComponent(stateToken)}&userEmail=${encodeEmail(account.email)}` : MYEDD.login;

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

export function myEddSite(): Hono<SiteEnv> {
  const app = new Hono<SiteEnv>();

  /** Password accepted, code not yet entered. */
  const half = (c: Ctx): MyEddAccount | undefined => c.get("account");
  const full = (c: Ctx): MyEddAccount | undefined => (c.get("session").verified ? c.get("account") : undefined);

  // Login, Create Your Account, the code step, the security question and login
  // verification setup, and the status pages are Lightning pages: see myedd-lwc.tsx.

  app.get("/logout", (c) => {
    const session = c.get("session");
    if (session.accountId) c.get("ep").log("auth.logout", { accountId: session.accountId });
    session.accountId = undefined;
    session.verified = false;
    session.data = {};
    session.endedReason = "logout";
    return c.redirect(MYEDD.login);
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

  /* ---------------- home and profile ---------------- */

  app.get("/scphome", (c) => c.redirect(MYEDD.home));

  app.get("/", (c) => {
    const account = half(c);
    const session = c.get("session");
    if (!account) return c.redirect(MYEDD.login);
    if (!session.verified) return c.redirect(challengeAddress(account, session.data.stateToken));
    // The page as EDD's 2026 registration tutorial pictures it: a heading, one line,
    // and three tiles side by side, each with a title, a description and a button.
    // The words are the picture's. The live markup of this page was never captured,
    // so the tile elements and their classes are the gym's own and carry `data-gym`.
    // The button names are the ones the site's service buttons use elsewhere.
    const tile = (name: string, title: string, text: string, button: string, to: string) => (
      <div class="home-tile" data-gym="home-tile">
        <h2 class="home-tile-title">{title}</h2>
        <p class="home-tile-text">{text}</p>
        <button class="edd-btn edd-btn-primary" name={name} type="button" data-gym-href={to}>
          {button}
        </button>
      </div>
    );
    return page(
      c,
      <MyEddShell title="myEDD Home" route="home" tag="c-scp-home" session={session} loggedIn active="home">
        <div class="container-fluid main-content home-main" data-gym="home">
          <div class="home-wrap">
            <div class="edd-form-information">
              <FlashCard session={session} />
            </div>
            <h1 class="comp-header" data-id="skip-content">
              myEDD Home
            </h1>
            <p class="intro-text">Select your EDD service.</p>
            <div class="home-tiles" data-gym="home-tiles">
              {tile("ui_claimant", "Unemployment", "Apply for unemployment benefits, create an online account, or manage your claim.", "UI Online", "/static/info/not-simulated")}
              {tile(
                "sdi_claimant",
                "Disability and Paid Family Leave",
                "Apply for disability or family leave benefits, create an online account, or manage your disability claim.",
                "SDI Online",
                "/sdio/home",
              )}
              {tile(
                "bos_payee",
                "Benefit Overpayments",
                "View your benefit overpayment balance, make a payment, or set up an installment agreement.",
                "Benefit Overpayment Services",
                "/static/info/not-simulated",
              )}
            </div>
          </div>
        </div>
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
    const session = c.get("session");
    const hash = encodeEmail(account.email);
    const language = account.language || "en_US";
    // The question page in its "change" form, and the choice of how codes are sent, as My Profile opens them.
    const changeQuestion = `${MYEDD.question}?language=${language}&userEmail=${hash}#updateSec`;
    const enrolled = verification?.method === "text" ? "Email_Text Message" : verification?.method === "call" ? "Email_Phone Call" : "Email";
    const changeVerification = `${MYEDD.question}?language=${language}&show=auth&userEmail=${hash}&navToProfile=true&oldFactorEnrolled=${encodeURIComponent(enrolled)}`;
    return (
      <MyEddShell title="My Profile" route="custom-scpprofile" tag="c-scp-profile" session={c.get("session")} loggedIn active="profile">
        <Centered>
          <div class="edd-form-information">
            <FlashCard session={c.get("session")} />
          </div>
          <div class="edd-form-information">
            <Heading>My Profile</Heading>
          </div>
          <div class="edd-form-information" data-gym-seed-hash={hash} data-gym-seed-email={account.email} data-gym-seed-token={`gym-${session.loginSeq}`}>
            {row("Email", account.email)}
            {row("Password", "••••••••••", MYEDD.changePassword)}
            {row("Written Language Preference", ACCOUNT_LANGUAGES.find(([code]) => code === account.language)?.[1] ?? "English")}
            {row("Security Question", account.securityQuestion?.question ?? "Not set", changeQuestion)}
            {row(
              "Login Verification",
              verification?.method === "text" ? `Text Message to ${maskPhone(verification.phone ?? "")}` : verification?.method === "call" ? `Phone Call to ${maskPhone(verification.phone ?? "")}` : "Email",
              changeVerification,
            )}
          </div>
        </Centered>
      </MyEddShell>
    );
  };

  app.get("/scpprofile", (c) => {
    const account = full(c);
    if (!account) return c.redirect(MYEDD.login);
    // "Use my email instead." on the choice screen comes back here with this mark when
    // codes went to a phone: the phone is dropped and codes go to email again.
    if (c.req.query("navToProfile") === "true" && account.verification && account.verification.method !== "email") {
      account.verification = { method: "email" };
      c.get("ep").log("profile.updated", { accountId: account.id, what: "login_verification", method: "email" });
      return c.redirect(MYEDD.profile);
    }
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

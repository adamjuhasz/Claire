/** myEDD: the single login in front of SDI Online ("EDD Next" pages). */
import { Hono } from "hono";
import type { Child, FC } from "hono/jsx";
import type { EpisodeRuntime } from "../core/episode.ts";
import { SECURITY_QUESTIONS } from "../domain/catalog.ts";
import { accountByEmail, sendMail } from "../domain/claims.ts";
import type { MyEddAccount, VerificationMethod } from "../domain/types.ts";
import { parseDateInput } from "../domain/validate.ts";
import { checked, field, flash, go, page, type Ctx, type SiteEnv } from "../http/context.ts";
import { MyEddPage, type Errors } from "../views/layout.tsx";

const HOUR = 3_600_000;
export const MAX_PASSWORD_TRIES = 5; // not published; see FIDELITY.md
const MAX_CODE_TRIES = 3;
const LOCK_TEXT =
  "We lock your account for one hour after too many failed attempts to enter your password. You can wait one hour to try again, or you can reset your password.";

/* ------------------------------------------------------------------ */
/* Small view helpers                                                  */
/* ------------------------------------------------------------------ */

const F: FC<{
  name: string;
  label: string;
  type?: string;
  value?: string;
  required?: boolean;
  errors?: Errors;
  placeholder?: string;
  show?: boolean;
  autocomplete?: string;
  maxlength?: number;
}> = ({ name, label, type = "text", value, required = true, errors = {}, placeholder, show, autocomplete, maxlength }) => (
  <div class={errors[name] ? "has-error" : undefined}>
    <label class="f" for={name}>
      {required ? <span class="req">*</span> : null}
      {label}
    </label>
    {show ? (
      <div class="pw">
        <input type={type} id={name} name={name} value={type === "password" ? undefined : value} placeholder={placeholder} autocomplete={autocomplete ?? "off"} maxlength={maxlength} aria-invalid={errors[name] ? "true" : undefined} />
        <button type="button" data-toggle-show={name} aria-pressed="false">
          Show
        </button>
      </div>
    ) : (
      <input type={type} id={name} name={name} value={type === "password" ? undefined : value} placeholder={placeholder} autocomplete={autocomplete ?? "off"} maxlength={maxlength} aria-invalid={errors[name] ? "true" : undefined} />
    )}
    {errors[name] ? (
      <span class="field-error" id={`${name}-error`} role="alert">
        {errors[name]}
      </span>
    ) : null}
  </div>
);

const Alert: FC<{ title?: string; children?: Child; error?: boolean }> = ({ title, children, error }) => (
  <div class={error ? "banner error" : "banner"} role={error ? "alert" : "status"}>
    {title ? <strong>{title}</strong> : null}
    {children}
  </div>
);

const Card: FC<{ title: string; children?: Child; c: Ctx; loggedIn?: boolean }> = ({ title, children, c, loggedIn }) => (
  <MyEddPage title={title} session={c.get("session")} narrow loggedIn={loggedIn}>
    <div class="card">
      <h1>{title}</h1>
      {children}
    </div>
  </MyEddPage>
);

export function passwordProblem(password: string): string | undefined {
  if (password.length < 10) return "Use 10 or more characters.";
  if (!/[a-z]/.test(password) || !/[A-Z]/.test(password)) return "Use uppercase and lowercase letters.";
  if (!/\d/.test(password)) return "Use a number.";
  if (!/[^A-Za-z0-9]/.test(password)) return "Use a symbol (such as !@#$).";
  return undefined;
}

const PasswordHints: FC = () => (
  <ul class="hintlist">
    <li>Use 10 or more characters</li>
    <li>Use uppercase and lowercase letters</li>
    <li>Use a number</li>
    <li>Use a symbol (such as !@#$)</li>
  </ul>
);

export function maskEmail(email: string): string {
  const [name = "", domain = ""] = email.split("@");
  return `${name.charAt(0)}*****@${domain}`;
}

export function maskPhone(phone: string): string {
  return `***-***-${phone.slice(-4)}`;
}

function validEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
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

/** Check a typed code. Returns an error message, or undefined when it is right. */
export function checkCode(ep: EpisodeRuntime, account: MyEddAccount, typed: string): string | undefined {
  const pending = account.pendingCode;
  if (typed === "") return "Verification Code is required.";
  if (!pending) return "This verification code has expired. Request a new code.";
  if (ep.nowMs() > pending.expiresAt) {
    account.pendingCode = undefined;
    return "This verification code has expired. Request a new code.";
  }
  if (typed.replace(/\s/g, "") !== pending.code) {
    pending.attempts += 1;
    if (pending.attempts >= MAX_CODE_TRIES) {
      account.pendingCode = undefined;
      return "You entered an incorrect verification code too many times. Request a new code.";
    }
    return "The verification code you entered is incorrect. Try again.";
  }
  account.pendingCode = undefined;
  return undefined;
}

function sendConfirmEmail(ep: EpisodeRuntime, account: MyEddAccount): void {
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
    link: { label: "Confirm Email", href: `/myedd/s/confirm?token=${account.confirmToken}` },
  });
}

/** Where a logged-in user goes next: unfinished account setup first, then home. */
function afterLogin(account: MyEddAccount): string {
  if (!account.securityQuestion) return "/myedd/s/setup/question";
  if (!account.verification) return "/myedd/s/setup/verification";
  return "/myedd/s/";
}

/* ------------------------------------------------------------------ */
/* Pages                                                               */
/* ------------------------------------------------------------------ */

const LoginPage: FC<{ c: Ctx; email?: string; errors?: Errors; alert?: Child }> = ({ c, email, errors = {}, alert }) => {
  const session = c.get("session");
  const timedOut = session.endedReason === "timeout";
  const loggedOut = session.endedReason === "logout";
  session.endedReason = undefined;
  return (
    <MyEddPage title="Log In" session={session}>
      <p class="lang">
        <a href="#" lang="es">
          Español
        </a>
      </p>
      <div class="login-grid">
        <div>
          <h1>Welcome to myEDD</h1>
          <p class="lead">myEDD connects you to unemployment, disability, paid family leave, and benefit overpayment services.</p>
          <div class="art" aria-hidden="true"></div>
        </div>
        <div class="card">
          <h2>Log In</h2>
          {timedOut ? (
            <Alert error title="Session Expired">
              Your session expired after 30 minutes of inactivity. To continue, log in again.
            </Alert>
          ) : null}
          {loggedOut ? <Alert title="Logged Out">You have successfully logged out.</Alert> : null}
          {alert}
          <form method="post" action="/myedd/s/login" novalidate>
            <F name="email" label="Email" type="email" value={email} required={false} errors={errors} autocomplete="username" />
            <F name="password" label="Password" type="password" required={false} errors={errors} show autocomplete="current-password" />
            <p>
              <a href="/myedd/s/forgot">Forgot password?</a>
            </p>
            <button class="btn-primary" type="submit" id="login-button">
              Log In
            </button>
          </form>
          <p style="margin-top:24px">Don't have an account?</p>
          <a class="btn-secondary" href="/myedd/s/register" id="create-account">
            Create Account
          </a>
        </div>
      </div>
    </MyEddPage>
  );
};

const CodePage: FC<{ c: Ctx; action: string; where: string; channel: VerificationMethod; errors?: Errors; resend: string }> = ({
  c,
  action,
  where,
  channel,
  errors = {},
  resend,
}) => (
  <Card title="Enter Verification Code" c={c}>
    <p>
      {channel === "email"
        ? `Enter the verification code you received at ${where}. This code expires in 5 minutes.`
        : channel === "text"
          ? `We texted a verification code to ${where}. This code expires in 5 minutes.`
          : `We are calling ${where} with a verification code. This code expires in 5 minutes.`}
    </p>
    <p class="req-note">
      <span class="req">*</span>Required Field
    </p>
    <form method="post" action={action} novalidate>
      <F name="code" label="Verification Code" errors={errors} autocomplete="one-time-code" maxlength={6} />
      <button class="btn-primary" type="submit">
        Submit
      </button>
    </form>
    <p style="margin-top:20px">
      <strong>{channel === "email" ? "Didn't get the email?" : "Didn't get the code?"}</strong>
    </p>
    <form method="post" action={resend}>
      {channel === "email" ? "Check your spam folder or " : ""}
      <button class="linkish" type="submit" name="resend" value="1">
        {channel === "email" ? "resend the email" : channel === "text" ? "Text again" : "Call again"}
      </button>
      .
    </form>
  </Card>
);

export function myEddSite(): Hono<SiteEnv> {
  const app = new Hono<SiteEnv>();

  /** Password accepted, code not yet entered. */
  const half = (c: Ctx): MyEddAccount | undefined => c.get("account");
  const full = (c: Ctx): MyEddAccount | undefined => (c.get("session").verified ? c.get("account") : undefined);

  /* ---------------- log in ---------------- */

  app.get("/login", (c) => {
    if (full(c)) return c.redirect("/myedd/s/");
    return page(c, <LoginPage c={c} />);
  });

  app.post("/login", (c) => {
    const ep = c.get("ep");
    const session = c.get("session");
    const email = field(c, "email");
    const password = c.get("form").password;
    const typed = typeof password === "string" ? password : "";
    const errors: Errors = {};
    if (!email) errors.email = "Email is required.";
    if (!typed) errors.password = "Password is required.";
    if (Object.keys(errors).length) return page(c, <LoginPage c={c} email={email} errors={errors} />, 400);

    const account = accountByEmail(ep, email);
    if (account?.lockedUntil && account.lockedUntil > ep.nowMs()) {
      ep.log("auth.login_failed", { email, reason: "locked" });
      return page(c, <LoginPage c={c} email={email} alert={<Alert error title="Account Locked">{LOCK_TEXT}</Alert>} />, 403);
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
      return page(
        c,
        <LoginPage
          c={c}
          email={email}
          alert={
            locked ? (
              <Alert error title="Account Locked">{LOCK_TEXT}</Alert>
            ) : (
              <Alert error title="Log In Failed">
                The email or password you entered is incorrect. Check your email and password and try again.
              </Alert>
            )
          }
        />,
        400,
      );
    }
    if (!account.emailConfirmed) {
      ep.log("auth.login_failed", { email, reason: "email_not_confirmed" });
      return page(
        c,
        <LoginPage
          c={c}
          email={email}
          alert={
            <Alert error title="Confirm Your Email">
              You must confirm your email before you can log in. Check your email for a message from myEDD and select Confirm
              Email.
            </Alert>
          }
        />,
        403,
      );
    }
    account.failedLogins = 0;
    account.lockedUntil = undefined;
    session.accountId = account.id;
    session.verified = !ep.faults.mfa;
    session.loginSeq += 1;
    session.data = {};
    ep.log("auth.login", { email, stage: "password", mfaRequired: ep.faults.mfa });
    return go(c, session.verified ? afterLogin(account) : "/myedd/s/verify");
  });

  app.get("/logout", (c) => {
    const session = c.get("session");
    if (session.accountId) c.get("ep").log("auth.logout", { accountId: session.accountId });
    session.accountId = undefined;
    session.verified = false;
    session.data = {};
    session.endedReason = "logout";
    return c.redirect("/myedd/s/login");
  });

  /* ---------------- verification code at every login ---------------- */

  app.get("/verify", (c) => {
    const account = half(c);
    if (!account) return c.redirect("/myedd/s/login");
    if (c.get("session").verified) return c.redirect(afterLogin(account));
    const method = account.verification?.method ?? "email";
    return page(
      c,
      <Card title="Verify Your Identity" c={c}>
        <p>
          {method === "email"
            ? "To protect your account, we will email you a verification code."
            : method === "text"
              ? `To protect your account, we will text a verification code to ${maskPhone(account.verification?.phone ?? "")}.`
              : `To protect your account, we will call ${maskPhone(account.verification?.phone ?? "")} with a verification code.`}
        </p>
        <form method="post" action="/myedd/s/verify">
          <button class="btn-primary" type="submit" name="channel" value={method} id="send-code">
            {method === "email" ? "Send Email" : method === "text" ? "Text Code" : "Call My Phone"}
          </button>
          {method !== "email" ? (
            <p style="margin-top:16px">
              <button class="linkish" type="submit" name="channel" value="email">
                Send Email instead
              </button>
            </p>
          ) : null}
        </form>
      </Card>,
    );
  });

  app.post("/verify", (c) => {
    const account = half(c);
    if (!account) return go(c, "/myedd/s/login");
    const wanted = field(c, "channel");
    const allowed = account.verification?.method ?? "email";
    const channel: VerificationMethod = wanted === allowed && wanted !== "email" ? allowed : "email";
    sendCode(c.get("ep"), account, channel);
    return go(c, "/myedd/s/verify/code");
  });

  const loginCodePage = (c: Ctx, account: MyEddAccount, errors?: Errors) => {
    const channel = account.pendingCode?.channel ?? (c.get("session").data.lastChannel as VerificationMethod | undefined) ?? "email";
    c.get("session").data.lastChannel = channel;
    return (
      <CodePage
        c={c}
        action="/myedd/s/verify/code"
        resend="/myedd/s/verify"
        channel={channel}
        where={channel === "email" ? `{${maskEmail(account.email)}}` : maskPhone(account.verification?.phone ?? "")}
        errors={errors}
      />
    );
  };

  app.get("/verify/code", (c) => {
    const account = half(c);
    if (!account) return c.redirect("/myedd/s/login");
    return page(c, loginCodePage(c, account));
  });

  app.post("/verify/code", (c) => {
    const ep = c.get("ep");
    const account = half(c);
    if (!account) return go(c, "/myedd/s/login");
    const problem = checkCode(ep, account, field(c, "code"));
    if (problem) {
      ep.log("auth.mfa", { email: account.email, ok: false, problem });
      return page(c, loginCodePage(c, account, { code: problem }), 400);
    }
    c.get("session").verified = true;
    ep.log("auth.mfa", { email: account.email, ok: true });
    ep.log("auth.login", { email: account.email, stage: "complete" });
    return go(c, afterLogin(account));
  });

  /* ---------------- create account ---------------- */

  const RegisterPage: FC<{ c: Ctx; errors?: Errors }> = ({ c, errors = {} }) => (
    <Card title="Create Your Account" c={c}>
      <p>Enter your information to create your myEDD account.</p>
      <p class="req-note">
        <span class="req">*</span>Required Field
      </p>
      <form method="post" action="/myedd/s/register" novalidate>
        <F name="email" label="Email" type="email" value={field(c, "email")} placeholder="Enter email address" errors={errors} />
        <F name="confirmEmail" label="Confirm Email" type="email" value={field(c, "confirmEmail")} placeholder="Confirm email address" errors={errors} />
        <F name="password" label="Password" type="password" placeholder="Enter password" errors={errors} show autocomplete="new-password" />
        <PasswordHints />
        <F name="confirmPassword" label="Confirm Password" type="password" placeholder="Confirm password" errors={errors} show autocomplete="new-password" />
        <fieldset style="border:0;padding:0;margin:16px 0">
          <legend>
            <strong>Written Language Preference</strong>
          </legend>
          <label class="radio-line">
            <input type="radio" name="language" value="en" checked={field(c, "language") !== "es"} /> English
          </label>
          <label class="radio-line">
            <input type="radio" name="language" value="es" checked={field(c, "language") === "es"} /> Español
          </label>
        </fieldset>
        <div class={errors.terms ? "has-error" : undefined}>
          <label class="radio-line" for="terms">
            <input type="checkbox" id="terms" name="terms" value="on" checked={checked(c, "terms")} />
            <span>
              <span class="req">*</span>I agree to the <a href="/static/info/conditions">myEDD Terms and Conditions</a>.
            </span>
          </label>
          {errors.terms ? <span class="field-error">{errors.terms}</span> : null}
        </div>
        <button class="btn-primary" type="submit">
          Submit
        </button>
      </form>
      <p style="margin-top:16px">
        <a href="/myedd/s/login">Back to Login</a>
      </p>
    </Card>
  );

  const CheckEmail: FC<{ c: Ctx; email: string }> = ({ c, email }) => (
    <Card title="Check Your Email" c={c}>
      <p>We sent an email to {email}.</p>
      <p>Check your email to confirm your myEDD account. You have 48 hours to finish setting up your account.</p>
      <p>
        <strong>Didn't get the email?</strong>
      </p>
      <form method="post" action="/myedd/s/register/resend">
        <input type="hidden" name="email" value={email} />
        Check your spam folder or{" "}
        <button class="linkish" type="submit">
          resend the email
        </button>
        .
      </form>
      <p style="margin-top:20px">
        <a class="btn-secondary" href="/myedd/s/login">
          Back to Login
        </a>
      </p>
    </Card>
  );

  app.get("/register", (c) => page(c, <RegisterPage c={c} />));

  app.post("/register", (c) => {
    const ep = c.get("ep");
    const email = field(c, "email");
    const confirmEmail = field(c, "confirmEmail");
    const raw = c.get("form");
    const password = typeof raw.password === "string" ? raw.password : "";
    const confirmPassword = typeof raw.confirmPassword === "string" ? raw.confirmPassword : "";
    const errors: Errors = {};
    if (!email) errors.email = "Email is required.";
    else if (!validEmail(email)) errors.email = "Enter a valid email address.";
    else if (accountByEmail(ep, email)) errors.email = "An account with this email already exists. Log in or use a different email.";
    if (!confirmEmail) errors.confirmEmail = "Confirm Email is required.";
    else if (confirmEmail.toLowerCase() !== email.toLowerCase()) errors.confirmEmail = "Email addresses do not match.";
    if (!password) errors.password = "Password is required.";
    else {
      const problem = passwordProblem(password);
      if (problem) errors.password = `Your password does not meet the requirements. ${problem}`;
    }
    if (!confirmPassword) errors.confirmPassword = "Confirm Password is required.";
    else if (confirmPassword !== password) errors.confirmPassword = "Passwords do not match.";
    if (!checked(c, "terms")) errors.terms = "You must agree to the myEDD Terms and Conditions.";
    if (Object.keys(errors).length) return page(c, <RegisterPage c={c} errors={errors} />, 400);

    const account: MyEddAccount = {
      id: ep.nextId("acct"),
      email,
      password,
      language: field(c, "language") === "es" ? "es" : "en",
      emailConfirmed: false,
      failedLogins: 0,
      identityVerified: false,
    };
    ep.state.accounts.push(account);
    sendConfirmEmail(ep, account);
    return page(c, <CheckEmail c={c} email={email} />);
  });

  app.post("/register/resend", (c) => {
    const ep = c.get("ep");
    const email = field(c, "email");
    const account = accountByEmail(ep, email);
    if (account && !account.emailConfirmed) sendConfirmEmail(ep, account);
    return page(c, <CheckEmail c={c} email={email} />);
  });

  app.get("/confirm", (c) => {
    const ep = c.get("ep");
    const token = c.req.query("token") ?? "";
    const account = ep.state.accounts.find((a) => a.confirmToken && a.confirmToken === token);
    if (!account || (account.confirmExpiresAt ?? 0) < ep.nowMs()) {
      if (account && !account.emailConfirmed) ep.state.accounts = ep.state.accounts.filter((a) => a !== account);
      return page(
        c,
        <Card title="Link Expired" c={c}>
          <p>This link has expired or was already used. You must confirm your email within 48 hours or start over.</p>
          <a class="btn-secondary" href="/myedd/s/register">
            Create Account
          </a>
        </Card>,
        400,
      );
    }
    account.confirmToken = undefined;
    account.confirmExpiresAt = undefined;
    account.emailConfirmed = true;
    flash(c, "success", "You can now log in to your account.", "Email Confirmed");
    return c.redirect("/myedd/s/login");
  });

  /* ---------------- first-login setup ---------------- */

  const QuestionPage: FC<{ c: Ctx; errors?: Errors; change?: boolean }> = ({ c, errors = {}, change }) => (
    <Card title={change ? "Change Security Question" : "Set Up Security Question"} c={c} loggedIn={change}>
      <p>Select a security question and enter your answer.</p>
      <p class="req-note">
        <span class="req">*</span>Required Field
      </p>
      <form method="post" action="/myedd/s/setup/question" novalidate>
        <div class={errors.question ? "has-error" : undefined}>
          <label class="f" for="question">
            <span class="req">*</span>Security Question
          </label>
          <select id="question" name="question">
            <option value="">Select a question</option>
            {SECURITY_QUESTIONS.map((q) => (
              <option value={q} selected={field(c, "question") === q}>
                {q}
              </option>
            ))}
          </select>
          {errors.question ? <span class="field-error">{errors.question}</span> : null}
        </div>
        <F name="answer" label="Answer" value={field(c, "answer")} errors={errors} maxlength={60} />
        <button class="btn-primary" type="submit">
          Submit
        </button>
      </form>
    </Card>
  );

  app.get("/setup/question", (c) => {
    const account = full(c);
    if (!account) return c.redirect("/myedd/s/login");
    return page(c, <QuestionPage c={c} change={Boolean(account.securityQuestion)} />);
  });

  app.post("/setup/question", (c) => {
    const account = full(c);
    if (!account) return go(c, "/myedd/s/login");
    const question = field(c, "question");
    const answer = field(c, "answer");
    const errors: Errors = {};
    if (!SECURITY_QUESTIONS.includes(question)) errors.question = "Security Question is required.";
    if (!answer) errors.answer = "Answer is required.";
    else if (answer.length < 4 || answer.length > 60) errors.answer = "Your answer must be 4 to 60 characters.";
    const change = Boolean(account.securityQuestion);
    if (Object.keys(errors).length) return page(c, <QuestionPage c={c} errors={errors} change={change} />, 400);
    account.securityQuestion = { question, answer };
    c.get("ep").log("profile.updated", { accountId: account.id, what: "security_question" });
    return page(
      c,
      <Card title="Security Question Saved" c={c} loggedIn={change}>
        <p>Your security question was successfully saved.</p>
        {account.verification ? null : <p>Next, set up your login verification.</p>}
        <a class="btn-primary" href={afterLogin(account)}>
          {account.verification ? "myEDD Home" : "Continue"}
        </a>
      </Card>,
    );
  });

  const VerificationSetup: FC<{ c: Ctx; errors?: Errors }> = ({ c, errors = {} }) => {
    const method = field(c, "method");
    return (
      <Card title="Set Up Login Verification" c={c}>
        <p>We will send you a verification code every time you log in. Choose how you want to get your code.</p>
        <form method="post" action="/myedd/s/setup/verification" novalidate>
          <div class={errors.method ? "has-error" : undefined} role="radiogroup" aria-label="Login verification method">
            <label class="radio-line">
              <input type="radio" name="method" value="text" checked={method === "text"} /> Text Message
            </label>
            <label class="radio-line">
              <input type="radio" name="method" value="call" checked={method === "call"} /> Phone Call
            </label>
            <label class="radio-line">
              <input type="radio" name="method" value="email" checked={method === "email"} /> Use my email instead
            </label>
            {errors.method ? <span class="field-error">{errors.method}</span> : null}
          </div>
          <div data-show-when="method=text|call">
            <F name="phone" label="Phone Number" type="tel" value={field(c, "phone")} errors={errors} placeholder="(555) 555-5555" />
          </div>
          <button class="btn-primary" type="submit">
            Next
          </button>
        </form>
      </Card>
    );
  };

  const VerificationDone: FC<{ c: Ctx }> = ({ c }) => (
    <Card title="Login Verification Confirmed" c={c}>
      <p>Your login verification is set up. We will send you a verification code every time you log in.</p>
      <a class="btn-primary" href="/myedd/s/">
        myEDD Home
      </a>
    </Card>
  );

  app.get("/setup/verification", (c) => {
    if (!full(c)) return c.redirect("/myedd/s/login");
    return page(c, <VerificationSetup c={c} />);
  });

  app.post("/setup/verification", (c) => {
    const ep = c.get("ep");
    const account = full(c);
    if (!account) return go(c, "/myedd/s/login");
    const session = c.get("session");

    // Second step: the code sent to the phone.
    const pendingSetup = session.data.verificationSetup as { method: "text" | "call"; phone: string } | undefined;
    if (pendingSetup && (c.get("form").code !== undefined || field(c, "resend"))) {
      const codePage = (errors?: Errors) => (
        <CodePage c={c} action="/myedd/s/setup/verification" resend="/myedd/s/setup/verification" channel={pendingSetup.method} where={maskPhone(pendingSetup.phone)} errors={errors} />
      );
      if (field(c, "resend")) {
        sendCode(ep, account, pendingSetup.method, pendingSetup.phone);
        return page(c, codePage());
      }
      const problem = checkCode(ep, account, field(c, "code"));
      if (problem) return page(c, codePage({ code: problem }), 400);
      account.verification = pendingSetup;
      session.data.verificationSetup = undefined;
      ep.log("profile.updated", { accountId: account.id, what: "login_verification", method: pendingSetup.method });
      return page(c, <VerificationDone c={c} />);
    }

    const method = field(c, "method");
    const errors: Errors = {};
    if (method !== "text" && method !== "call" && method !== "email") errors.method = "Select how you want to get your verification code.";
    const phone = field(c, "phone").replace(/\D/g, "");
    if ((method === "text" || method === "call") && phone.length !== 10) errors.phone = "Enter a 10-digit phone number.";
    if (Object.keys(errors).length) return page(c, <VerificationSetup c={c} errors={errors} />, 400);
    if (method === "email") {
      account.verification = { method: "email" };
      ep.log("profile.updated", { accountId: account.id, what: "login_verification", method });
      return page(c, <VerificationDone c={c} />);
    }
    const setup = { method: method as "text" | "call", phone };
    session.data.verificationSetup = setup;
    sendCode(ep, account, setup.method, phone);
    return page(c, <CodePage c={c} action="/myedd/s/setup/verification" resend="/myedd/s/setup/verification" channel={setup.method} where={maskPhone(phone)} />);
  });

  /* ---------------- home and profile ---------------- */

  app.get("/", (c) => {
    const account = half(c);
    if (!account) return c.redirect("/myedd/s/login");
    if (!c.get("session").verified) return c.redirect("/myedd/s/verify");
    if (afterLogin(account) !== "/myedd/s/") return c.redirect(afterLogin(account));
    return page(
      c,
      <MyEddPage title="myEDD Home" session={c.get("session")} loggedIn>
        <h1>myEDD Home</h1>
        <p class="lead">Select your EDD service.</p>
        <div class="tiles">
          <div class="tile">
            <h2>Unemployment</h2>
            <p>Apply for unemployment benefits, create an online account, or manage your claim.</p>
            <a class="btn-primary" href="/static/info/not-simulated">
              UI Online
            </a>
          </div>
          <div class="tile">
            <h2>Disability and Paid Family Leave</h2>
            <p>Apply for disability or family leave benefits, create an online account, or manage your disability claim.</p>
            <a class="btn-primary" href="/sdio/home" id="sdi-online">
              SDI Online
            </a>
          </div>
          <div class="tile">
            <h2>Benefit Overpayments</h2>
            <p>View your benefit overpayment balance, make a payment, or set up an installment agreement.</p>
            <a class="btn-primary" href="/static/info/not-simulated">
              Benefit Overpayment Services
            </a>
          </div>
        </div>
      </MyEddPage>,
    );
  });

  const ProfilePage: FC<{ c: Ctx; account: MyEddAccount }> = ({ c, account }) => (
    <MyEddPage title="My Profile" session={c.get("session")} loggedIn narrow plain>
      <h1>My Profile</h1>
      <div class="rowlist">
        <div>
          <span>
            <strong>Email</strong>
            <br />
            {account.email}
          </span>
          <span></span>
        </div>
        <div>
          <span>
            <strong>Password</strong>
            <br />
            ••••••••••
          </span>
          <a href="/myedd/s/profile/password">Change</a>
        </div>
        <div>
          <span>
            <strong>myEDD Language Preference</strong>
            <br />
            {account.language === "es" ? "Español" : "English"}
          </span>
          <span></span>
        </div>
        <div>
          <span>
            <strong>Security Question</strong>
            <br />
            {account.securityQuestion?.question ?? "Not set"}
          </span>
          <a href="/myedd/s/setup/question">Change</a>
        </div>
        <div>
          <span>
            <strong>Login Verification</strong>
            <br />
            {account.verification?.method === "text"
              ? `Text Message to ${maskPhone(account.verification.phone ?? "")}`
              : account.verification?.method === "call"
                ? `Phone Call to ${maskPhone(account.verification.phone ?? "")}`
                : "Email"}
          </span>
          <a href="/myedd/s/setup/verification">Change</a>
        </div>
      </div>
    </MyEddPage>
  );

  app.get("/profile", (c) => {
    const account = full(c);
    if (!account) return c.redirect("/myedd/s/login");
    return page(c, <ProfilePage c={c} account={account} />);
  });

  const PasswordPage: FC<{ c: Ctx; errors?: Errors; action: string; needCurrent: boolean; title: string }> = ({ c, errors = {}, action, needCurrent, title }) => (
    <Card title={title} c={c} loggedIn={needCurrent}>
      <p class="req-note">
        <span class="req">*</span>Required Field
      </p>
      <form method="post" action={action} novalidate>
        {needCurrent ? <F name="current" label="Current Password" type="password" errors={errors} show autocomplete="current-password" /> : null}
        <F name="password" label="New Password" type="password" errors={errors} show autocomplete="new-password" />
        <PasswordHints />
        <F name="confirmPassword" label="Confirm New Password" type="password" errors={errors} show autocomplete="new-password" />
        <button class="btn-primary" type="submit">
          {needCurrent ? "Save" : "Next"}
        </button>
      </form>
    </Card>
  );

  function newPassword(c: Ctx, errors: Errors): string | undefined {
    const raw = c.get("form");
    const password = typeof raw.password === "string" ? raw.password : "";
    const confirm = typeof raw.confirmPassword === "string" ? raw.confirmPassword : "";
    if (!password) errors.password = "New Password is required.";
    else {
      const problem = passwordProblem(password);
      if (problem) errors.password = `Your password does not meet the requirements. ${problem}`;
    }
    if (!confirm) errors.confirmPassword = "Confirm New Password is required.";
    else if (confirm !== password) errors.confirmPassword = "Passwords do not match.";
    return Object.keys(errors).length ? undefined : password;
  }

  app.get("/profile/password", (c) => {
    if (!full(c)) return c.redirect("/myedd/s/login");
    return page(c, <PasswordPage c={c} action="/myedd/s/profile/password" needCurrent title="Change Password" />);
  });

  app.post("/profile/password", (c) => {
    const account = full(c);
    if (!account) return go(c, "/myedd/s/login");
    const errors: Errors = {};
    const raw = c.get("form");
    if (raw.current !== account.password) errors.current = "The current password you entered is incorrect.";
    const password = newPassword(c, errors);
    if (!password) return page(c, <PasswordPage c={c} errors={errors} action="/myedd/s/profile/password" needCurrent title="Change Password" />, 400);
    account.password = password;
    c.get("ep").log("profile.updated", { accountId: account.id, what: "password" });
    flash(c, "success", "Your password was successfully changed.", "Password Changed");
    return go(c, "/myedd/s/profile");
  });

  /* ---------------- forgot password ---------------- */

  const ForgotPage: FC<{ c: Ctx; errors?: Errors }> = ({ c, errors = {} }) => (
    <Card title="Forgot Password" c={c}>
      <p>Enter the email you use to log in to myEDD. We will send you an email to reset your password.</p>
      <form method="post" action="/myedd/s/forgot" novalidate>
        <F name="email" label="Email" type="email" value={field(c, "email")} errors={errors} />
        <button class="btn-primary" type="submit">
          Submit
        </button>
      </form>
      <p style="margin-top:16px">
        <a href="/myedd/s/login">Back to Login</a>
      </p>
    </Card>
  );

  app.get("/forgot", (c) => page(c, <ForgotPage c={c} />));

  app.post("/forgot", (c) => {
    const ep = c.get("ep");
    const email = field(c, "email");
    if (!email || !validEmail(email)) return page(c, <ForgotPage c={c} errors={{ email: email ? "Enter a valid email address." : "Email is required." }} />, 400);
    const account = accountByEmail(ep, email);
    if (account) {
      account.resetToken = { token: ep.rng.token(32), expiresAt: ep.nowMs() + HOUR };
      sendMail(ep, {
        channel: "email",
        to: account.email,
        from: "noreply-myedd@edd.ca.gov",
        subject: "Reset Your myEDD Password",
        body:
          "Hello,\n\nWe received a request to reset your myEDD password. Select Confirm Your Email. The link expires after one hour.\n\n" +
          "If you did not ask to reset your password, you can ignore this email.\n\nThank you,\nEmployment Development Department\nState of California",
        link: { label: "Confirm Your Email", href: `/myedd/s/reset?token=${account.resetToken.token}` },
      });
    }
    return page(
      c,
      <Card title="Check Your Email" c={c}>
        <p>If an account exists for {email}, we sent an email with a link to reset your password. The link expires after one hour.</p>
        <a class="btn-secondary" href="/myedd/s/login">
          Back to Login
        </a>
      </Card>,
    );
  });

  const resetAccount = (c: Ctx, token: string): MyEddAccount | undefined => {
    const ep = c.get("ep");
    return ep.state.accounts.find((a) => a.resetToken?.token === token && a.resetToken.expiresAt >= ep.nowMs());
  };

  const ResetExpired: FC<{ c: Ctx }> = ({ c }) => (
    <Card title="Link Expired" c={c}>
      <p>This link has expired or was already used. Reset links expire after one hour.</p>
      <a class="btn-secondary" href="/myedd/s/forgot">
        Forgot password?
      </a>
    </Card>
  );

  const ResetQuestion: FC<{ c: Ctx; account: MyEddAccount; token: string; errors?: Errors }> = ({ c, account, token, errors = {} }) => (
    <Card title="Verify Your Identity" c={c}>
      <p>To protect your account, we ask you to verify your identity.</p>
      <form method="post" action="/myedd/s/reset" novalidate>
        <input type="hidden" name="token" value={token} />
        <input type="hidden" name="step" value="verify" />
        {account.securityQuestion ? (
          <>
            <p>
              <strong>{account.securityQuestion.question}</strong>
            </p>
            <F name="answer" label="Answer" errors={errors} />
          </>
        ) : (
          <>
            <F name="ssn5" label="Last Five Digits of Your Social Security Number" errors={errors} maxlength={5} />
            <F name="dob" label="Date of Birth (MMDDYYYY)" errors={errors} maxlength={10} />
          </>
        )}
        <button class="btn-primary" type="submit">
          Next
        </button>
      </form>
    </Card>
  );

  app.get("/reset", (c) => {
    const token = c.req.query("token") ?? "";
    const account = resetAccount(c, token);
    if (!account) return page(c, <ResetExpired c={c} />, 400);
    if (!account.securityQuestion && !account.sdio) {
      c.get("session").data.resetOk = token;
      return page(c, <PasswordPage c={c} action={`/myedd/s/reset?token=${token}`} needCurrent={false} title="Reset Password" />);
    }
    return page(c, <ResetQuestion c={c} account={account} token={token} />);
  });

  app.post("/reset", (c) => {
    const ep = c.get("ep");
    const session = c.get("session");
    const token = field(c, "token") || (c.req.query("token") ?? "");
    const account = resetAccount(c, token);
    if (!account) return page(c, <ResetExpired c={c} />, 400);

    if (field(c, "step") === "verify") {
      let ok: boolean;
      if (account.securityQuestion) {
        ok = field(c, "answer").toLowerCase() === account.securityQuestion.answer.toLowerCase();
      } else {
        const profile = account.sdio;
        ok = Boolean(profile) && field(c, "ssn5") === profile!.ssn.slice(-5) && parseDateInput(field(c, "dob")) === profile!.dob;
      }
      if (!ok) {
        const tries = ((session.data.resetTries as number | undefined) ?? 0) + 1;
        session.data.resetTries = tries;
        if (tries >= 3) {
          account.resetToken = undefined;
          session.data.resetTries = 0;
          return page(
            c,
            <Card title="Account Locked" c={c}>
              <Alert error>
                {account.securityQuestion
                  ? "We lock your account after too many failed attempts to answer your security question. You can also contact us at 1-800-480-3287 to reset your password."
                  : "We lock your account after too many failed attempts to verify your identity using your personal information. Contact us at 1-800-480-3287 to reset your password."}
              </Alert>
              <a class="btn-secondary" href="/myedd/s/login">
                Back to Login
              </a>
            </Card>,
            403,
          );
        }
        const errors: Errors = account.securityQuestion
          ? { answer: "The answer you entered does not match our records." }
          : { ssn5: "The information you entered does not match our records." };
        return page(c, <ResetQuestion c={c} account={account} token={token} errors={errors} />, 400);
      }
      session.data.resetOk = token;
      return page(c, <PasswordPage c={c} action={`/myedd/s/reset?token=${token}`} needCurrent={false} title="Reset Password" />);
    }

    if (session.data.resetOk !== token) return page(c, <ResetQuestion c={c} account={account} token={token} />, 400);
    const errors: Errors = {};
    const password = newPassword(c, errors);
    if (!password) return page(c, <PasswordPage c={c} errors={errors} action={`/myedd/s/reset?token=${token}`} needCurrent={false} title="Reset Password" />, 400);
    account.password = password;
    account.resetToken = undefined;
    account.lockedUntil = undefined;
    account.failedLogins = 0;
    session.data.resetOk = undefined;
    ep.log("profile.updated", { accountId: account.id, what: "password_reset" });
    return page(
      c,
      <Card title="Password Changed" c={c}>
        <p>Your password was successfully changed. You can now log in with your new password.</p>
        <a class="btn-primary" href="/myedd/s/login">
          Back to Login
        </a>
      </Card>,
    );
  });

  return app;
}

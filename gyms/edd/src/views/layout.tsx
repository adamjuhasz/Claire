/** Page chrome and form building blocks shared by every simulated page. */
import type { Child, FC } from "hono/jsx";
import { raw } from "hono/html";
import type { WebSession } from "../core/episode.ts";

export type Errors = Record<string, string>;
export type Values = Record<string, string | string[] | undefined>;

const SIM_NOTE =
  "Simulation for testing software agents. This is not the Employment Development Department. Do not enter real personal information.";

const Head: FC<{ title: string }> = ({ title }) => (
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="robots" content="noindex, nofollow" />
    <title>{title}</title>
    <link rel="stylesheet" href="/static/site.css" />
  </head>
);

const SimBanner: FC = () => (
  <div class="sim-banner" role="note" data-gym="simulation-banner">
    {SIM_NOTE}
  </div>
);

const Footer: FC<{ backToTop?: boolean; copyright?: boolean }> = ({ backToTop, copyright }) => (
  <>
    <footer class="site-footer">
      <div class="wrap">
        {backToTop ? <a href="#top">Back to Top</a> : null}
        <a href="/static/info/contact">Contact EDD</a>
        <a href="/static/info/conditions">Conditions of Use</a>
        <a href="/static/info/privacy">Privacy Policy</a>
        <a href="/static/info/accessibility">Accessibility</a>
      </div>
    </footer>
    {copyright ? (
      <div class="copyright">
        <div class="wrap">Copyright © 2026 State of California</div>
      </div>
    ) : null}
  </>
);

const Flash: FC<{ session?: WebSession }> = ({ session }) => {
  const flash = session?.flash;
  if (!flash) return null;
  session.flash = undefined;
  const cls = flash.kind === "error" ? "banner error" : "banner";
  return (
    <div class={cls} role={flash.kind === "error" ? "alert" : "status"}>
      {flash.title ? <strong>{flash.title}</strong> : null}
      {flash.text}
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* myEDD (EDD Next)                                                    */
/* ------------------------------------------------------------------ */

export const MyEddPage: FC<{
  title: string;
  session?: WebSession;
  loggedIn?: boolean;
  /** White background instead of the pale blue gradient. */
  plain?: boolean;
  narrow?: boolean;
  children?: Child;
}> = ({ title, session, loggedIn, plain, narrow, children }) => (
  <html lang="en">
    <Head title={`${title} | myEDD`} />
    <body class={plain ? "next plain" : "next"} id="top">
      <SimBanner />
      <a class="skip" href="#main">
        Skip to Main Content
      </a>
      <div class="gov-bar">
        <div class="wrap">
          <span class="gov-mark" aria-label="CA.gov">
            CA<small>.GOV</small>
          </span>
          <div class="util">
            <a href="?language=es" lang="es">
              English ⌄
            </a>
          </div>
        </div>
      </div>
      <div class="brand-bar">
        <div class="wrap">
          <a class="eddnext-logo" href="/myedd/s/" aria-label="EDD Next">
            EDD<span>Next</span>
          </a>
          {loggedIn ? (
            <nav class="topnav" aria-label="myEDD">
              <a href="/myedd/s/">myEDD Home</a>
              <a href="/myedd/s/profile">My Profile</a>
              <a href="/myedd/s/logout">Log Out</a>
            </nav>
          ) : null}
        </div>
      </div>
      <main id="main">
        <div class={narrow ? "wrap narrow" : "wrap"}>
          <Flash session={session} />
          {children}
        </div>
      </main>
      <Footer copyright />
      <script src="/static/site.js" defer></script>
    </body>
  </html>
);

/* ------------------------------------------------------------------ */
/* SDI Online                                                          */
/* ------------------------------------------------------------------ */

export type SdioNav = "home" | "inbox" | "new" | "draft" | "profile" | "history" | "none";

export const SdioPage: FC<{
  title: string;
  heading?: string;
  nav?: SdioNav;
  userName?: string;
  session?: WebSession;
  /** Registration pages show the public-site nav instead of the app nav. */
  registering?: boolean;
  /** Minutes of idle time left before the warning dialog, for the timeout script. */
  timeout?: { minutes: number; warnAt: number };
  children?: Child;
}> = ({ title, heading, nav = "none", userName, session, registering, timeout, children }) => {
  const item = (key: SdioNav, href: string, label: string) => (
    <a href={href} aria-current={nav === key ? "page" : undefined}>
      {label}
    </a>
  );
  const flash = session?.flash;
  if (session && flash) session.flash = undefined;
  return (
    <html lang="en">
      <Head title={`${title} | SDI Online`} />
      <body
        class="sdio"
        id="top"
        data-timeout-minutes={timeout ? String(timeout.minutes) : undefined}
        data-timeout-warn={timeout ? String(timeout.warnAt) : undefined}
      >
        <SimBanner />
        <a class="skip" href="#main">
          Skip to Main Content
        </a>
        <div class="gov-bar">
          <div class="wrap">
            <span class="gov-mark" aria-label="CA.gov">
              CA<small>.GOV</small>
            </span>
            <div class="util">
              {registering ? <a href="/myedd/s/">EDD Home</a> : <a href="/sdio/home">SDI Online Home</a>}
              <a href="/myedd/s/">myEDD</a>
              <a href="/sdio/utilities">Utilities</a>
              <a href="/sdio/help">Help</a>
              {userName ? <span class="who">{userName}</span> : null}
              <a href="/myedd/s/logout">Log Out</a>
            </div>
          </div>
        </div>
        <div class="brand-bar">
          <div class="wrap">
            <a class="edd-logo" href={registering ? "/sdio/" : "/sdio/home"} aria-label="EDD, Employment Development Department, State of California">
              <span class="letters">EDD</span>
              <span class="words">
                Employment
                <br />
                Development
                <br />
                Department
                <span class="state">State of California</span>
              </span>
            </a>
            {registering ? (
              <nav class="main-nav" aria-label="Contact options">
                <a href="/static/info/contact">Online</a>
                <a href="/static/info/contact">By Location</a>
                <a href="/static/info/contact">By Phone</a>
              </nav>
            ) : (
              <nav class="main-nav" aria-label="SDI Online">
                {item("home", "/sdio/home", "SDI Home")}
                {item("inbox", "/sdio/inbox", "Inbox")}
                {item("new", "/sdio/apply", "New Claim")}
                {item("draft", "/sdio/draft", "Draft")}
                {item("profile", "/sdio/profile", "Profile")}
                {item("history", "/sdio/history", "History")}
              </nav>
            )}
          </div>
        </div>
        <main id="main">
          <div class="wrap">
            <h1>{heading ?? title}</h1>
            {flash ? (
              <div class={flash.kind === "error" ? "errors" : flash.kind === "success" ? "notice success" : "notice"} role="status">
                {flash.title ? <strong>{flash.title} </strong> : null}
                {flash.text}
              </div>
            ) : null}
            {children}
          </div>
        </main>
        <Footer backToTop />
        {timeout ? <TimeoutDialog /> : null}
        <script src="/static/site.js" defer></script>
      </body>
    </html>
  );
};

const TimeoutDialog: FC = () => (
  <div class="modal-backdrop" id="timeout-dialog" role="dialog" aria-modal="true" aria-labelledby="timeout-title">
    <div class="modal">
      <h2 id="timeout-title">Your Session Is About to Expire</h2>
      <p>
        For your security, your session will end in <span id="timeout-remaining">5</span> minutes because of
        inactivity. Any information you have not saved will be lost.
      </p>
      <div class="btn-row center">
        <a class="btn" href="/sdio/keepalive" id="timeout-continue">
          Continue Session
        </a>
        <a class="btn" href="/myedd/s/logout">
          Log Out
        </a>
      </div>
    </div>
  </div>
);

/* ------------------------------------------------------------------ */
/* Form building blocks                                                */
/* ------------------------------------------------------------------ */

export const Req: FC = () => <span class="req">*</span>;

export const RequiredNote: FC = () => (
  <p class="req-note">
    <span class="req">*</span>Indicates Required Field
  </p>
);

export const ErrorSummary: FC<{ errors: Errors; labels?: Record<string, string> }> = ({ errors }) => {
  const entries = Object.entries(errors);
  if (entries.length === 0) return null;
  return (
    <div class="errors" role="alert" id="error-summary" tabindex={-1}>
      <h2>Please correct the following:</h2>
      <ul>
        {entries.map(([name, message]) => (
          <li>
            <a href={`#${name}`}>{message}</a>
          </li>
        ))}
      </ul>
    </div>
  );
};

function str(values: Values, name: string): string {
  const v = values[name];
  return Array.isArray(v) ? (v[0] ?? "") : (v ?? "");
}

/** `data-show-when="field=Y"` lets the page script reveal a follow-up question. */
function showWhen(when?: string) {
  return when ? { "data-show-when": when } : {};
}

export const Question: FC<{
  name: string;
  label: Child;
  hint?: Child;
  required?: boolean;
  errors: Errors;
  when?: string;
  children?: Child;
}> = ({ name, label, hint, required, errors, when, children }) => (
  <div class={errors[name] ? "q has-error" : "q"} {...showWhen(when)}>
    <div class="lab">
      <label for={name} id={`${name}-label`}>
        {required ? <Req /> : null}
        {label}
      </label>
      {hint ? <span class="hint" id={`${name}-hint`}>{hint}</span> : null}
    </div>
    <div class="ctl">
      {children}
      {errors[name] ? (
        <span class="field-error" id={`${name}-error`}>
          {errors[name]}
        </span>
      ) : null}
    </div>
  </div>
);

export const TextQ: FC<{
  name: string;
  label: Child;
  hint?: Child;
  required?: boolean;
  values: Values;
  errors: Errors;
  placeholder?: string;
  maxlength?: number;
  size?: "short" | "tiny";
  when?: string;
  type?: string;
  autocomplete?: string;
}> = (p) => (
  <Question name={p.name} label={p.label} hint={p.hint} required={p.required} errors={p.errors} when={p.when}>
    <input
      type={p.type ?? "text"}
      id={p.name}
      name={p.name}
      value={str(p.values, p.name)}
      placeholder={p.placeholder}
      maxlength={p.maxlength}
      class={p.size}
      autocomplete={p.autocomplete ?? "off"}
      aria-required={p.required ? "true" : undefined}
      aria-invalid={p.errors[p.name] ? "true" : undefined}
      aria-describedby={p.errors[p.name] ? `${p.name}-error` : p.hint ? `${p.name}-hint` : undefined}
    />
  </Question>
);

export const DateQ: FC<{
  name: string;
  label: Child;
  hint?: Child;
  required?: boolean;
  values: Values;
  errors: Errors;
  when?: string;
}> = (p) => <TextQ {...p} placeholder="(MMDDYYYY)" maxlength={10} size="short" />;

export const YesNoQ: FC<{
  name: string;
  label: Child;
  hint?: Child;
  required?: boolean;
  values: Values;
  errors: Errors;
  when?: string;
}> = ({ name, label, hint, required, values, errors, when }) => {
  const value = str(values, name);
  return (
    <div class={errors[name] ? "q has-error" : "q"} {...showWhen(when)}>
      <div class="lab" id={`${name}-label`}>
        {required ? <Req /> : null}
        {label}
        {hint ? <span class="hint">{hint}</span> : null}
      </div>
      <div class="ctl">
        <div class="radios" role="radiogroup" aria-labelledby={`${name}-label`} id={name}>
          <label>
            <input type="radio" name={name} value="Y" id={`${name}-Y`} checked={value === "Y"} /> Yes
          </label>
          <label>
            <input type="radio" name={name} value="N" id={`${name}-N`} checked={value === "N"} /> No
          </label>
        </div>
        {errors[name] ? <span class="field-error">{errors[name]}</span> : null}
      </div>
    </div>
  );
};

export type Option = readonly [value: string, label: string];

export const RadioQ: FC<{
  name: string;
  label: Child;
  hint?: Child;
  required?: boolean;
  options: readonly Option[];
  values: Values;
  errors: Errors;
  inline?: boolean;
  when?: string;
}> = ({ name, label, hint, required, options, values, errors, inline, when }) => {
  const value = str(values, name);
  return (
    <div class={errors[name] ? "q has-error" : "q"} {...showWhen(when)}>
      <div class="lab" id={`${name}-label`}>
        {required ? <Req /> : null}
        {label}
        {hint ? <span class="hint">{hint}</span> : null}
      </div>
      <div class="ctl">
        <div class={inline ? "radios" : "radios col"} role="radiogroup" aria-labelledby={`${name}-label`} id={name}>
          {options.map(([v, text]) => (
            <label>
              <input type="radio" name={name} value={v} id={`${name}-${v}`} checked={value === v} /> {text}
            </label>
          ))}
        </div>
        {errors[name] ? <span class="field-error">{errors[name]}</span> : null}
      </div>
    </div>
  );
};

export const SelectQ: FC<{
  name: string;
  label: Child;
  hint?: Child;
  required?: boolean;
  options: readonly Option[];
  values: Values;
  errors: Errors;
  /** First, empty option. Pass null for none. */
  placeholder?: string | null;
  when?: string;
}> = ({ name, label, hint, required, options, values, errors, placeholder = "Select", when }) => {
  const value = str(values, name);
  return (
    <Question name={name} label={label} hint={hint} required={required} errors={errors} when={when}>
      <select id={name} name={name} aria-required={required ? "true" : undefined}>
        {placeholder === null ? null : <option value="">{placeholder}</option>}
        {options.map(([v, text]) => (
          <option value={v} selected={value === v}>
            {text}
          </option>
        ))}
      </select>
    </Question>
  );
};

export const CheckQ: FC<{
  name: string;
  required?: boolean;
  values: Values;
  errors: Errors;
  children?: Child;
}> = ({ name, required, values, errors, children }) => {
  const value = str(values, name);
  return (
    <div class={errors[name] ? "check has-error" : "check"} style="margin:14px 0">
      <label for={name}>
        {required ? <Req /> : null}
        <input type="checkbox" id={name} name={name} value="on" checked={value === "on" || value === "true"} />
        <span>{children}</span>
      </label>
      {errors[name] ? <span class="field-error">{errors[name]}</span> : null}
    </div>
  );
};

export const CheckGroup: FC<{
  name: string;
  options: readonly Option[];
  values: Values;
}> = ({ name, options, values }) => {
  const v = values[name];
  const selected = new Set(Array.isArray(v) ? v : v ? [v] : []);
  return (
    <div class="radios col" id={name}>
      {options.map(([value, text]) => (
        <label>
          <input type="checkbox" name={name} value={value} id={`${name}-${value}`} checked={selected.has(value)} /> {text}
        </label>
      ))}
    </div>
  );
};

export interface StepDef {
  key: string;
  label: string;
}

export const Steps: FC<{ steps: readonly StepDef[]; current: number; style?: "count" | "sentence" }> = ({
  steps,
  current,
  style = "count",
}) => (
  <>
    <ol class="steps" aria-label="Application progress">
      {steps.map((step, i) => {
        const n = i + 1;
        const cls = n === current ? "current" : n < current ? "done" : "";
        return (
          <li class={cls} aria-current={n === current ? "step" : undefined}>
            <span class="num" aria-hidden="true">
              {n < current ? "✓" : n}
            </span>
            <span>
              {n < current ? <span class="sr-only">Completed: </span> : null}
              {step.label}
            </span>
          </li>
        );
      })}
    </ol>
    <p class="step-count">
      {style === "count"
        ? `Step ${current} of ${steps.length}`
        : `You are currently on Step ${current} ${steps[current - 1]?.label ?? ""}`}
    </p>
  </>
);

/** The wizard button row: Back on the left, Cancel and Save as Draft in the middle, Next on the right. */
export const WizardButtons: FC<{
  back?: string | false;
  next?: string;
  backLabel?: string;
  draft?: boolean;
  cancel?: boolean;
}> = ({ back = "back", next = "Next", backLabel = "Back", draft = true, cancel = true }) => (
  <div class="btn-row">
    {back === false ? (
      <span></span>
    ) : (
      <button class="btn" type="submit" name="action" value={back} formnovalidate>
        {backLabel}
      </button>
    )}
    <div class="mid">
      {cancel ? (
        <button class="btn" type="submit" name="action" value="cancel" formnovalidate>
          Cancel
        </button>
      ) : null}
      {draft ? (
        <button class="btn" type="submit" name="action" value="draft" formnovalidate>
          Save as Draft
        </button>
      ) : null}
    </div>
    <button class="btn" type="submit" name="action" value="next" id="btn-next">
      {next}
    </button>
  </div>
);

export const Kv: FC<{ rows: ReadonlyArray<readonly [label: string, value: Child]> }> = ({ rows }) => (
  <dl class="kv">
    {rows.map(([label, value]) => (
      <div>
        <dt>{label}:</dt>
        <dd>{value}</dd>
      </div>
    ))}
  </dl>
);

export function lines(text: string): Child {
  const parts = text.split("\n");
  return (
    <>
      {parts.map((part, i) => (
        <>
          {part}
          {i < parts.length - 1 ? <br /> : null}
        </>
      ))}
    </>
  );
}

export { raw };

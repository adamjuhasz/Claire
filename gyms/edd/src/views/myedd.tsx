/**
 * The myEDD page structure, copied from the real site.
 *
 * myEDD is a Salesforce Experience Cloud site built from Lightning web
 * components. Each component here renders the same tags, classes, names,
 * `data-id` and `data-comp` hooks as its real namesake. The evidence for each
 * piece is in docs/research/07_real_dom.md.
 *
 * Three things differ from the real pages on purpose, because the gym is
 * server rendered and the real site is a script-driven single page app:
 *  - a `<form data-gym="form">` wraps the fields so a page can post;
 *  - links and link-like buttons carry `data-gym-href` (or `data-gym-post`),
 *    because the real anchors have no `href` and move by script;
 *  - a dropdown carries a hidden `<input data-gym="dropdown-value">`.
 * Everything gym-only is marked with a `data-gym` attribute.
 */
import type { Child, FC } from "hono/jsx";
import type { WebSession } from "../core/episode.ts";
import { Head, SimBanner } from "./layout.tsx";

/* ------------------------------------------------------------------ */
/* Element ids                                                         */
/* ------------------------------------------------------------------ */

/*
 * The real framework ends every id with the number of the component that owns
 * it (`email-input-1-7`). The number counts components made since the page
 * was loaded, so it is the same on a cold load and moves when the visitor goes
 * from screen to screen. The gym does the same: the first screen of a browser
 * session uses the numbers seen on the real cold load, and each move to
 * another screen shifts them. Nothing should rely on these ids. The stable
 * hooks are `name`, `data-id`, `data-comp`, the component tags and classes.
 */
const visits = new WeakMap<WebSession, { route: string; shift: number }>();
let shift = 0;

function startPage(session: WebSession | undefined, route: string): void {
  if (!session) {
    shift = 0;
    return;
  }
  const last = visits.get(session);
  const next = !last ? 0 : last.route === route ? last.shift : last.shift + 11;
  visits.set(session, { route, shift: next });
  shift = next;
}

/** Only call while rendering below `MyEddShell`, never while building props. */
const gid = (base: string, n: number): string => `${base}-${n + shift}`;

/** The dropdown's ids carry a random-looking token as well. */
function token(n: number): string {
  let x = (shift + 1) * 2654435761 + n * 40503;
  let out = "";
  for (let i = 0; i < 11; i++) {
    x = (x * 1103515245 + 12345) % 2147483648;
    out += (x % 36).toString(36);
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* Links and buttons                                                   */
/* ------------------------------------------------------------------ */

/** A real myEDD anchor: no `href`. `to` is where the gym's script sends the browser. */
export const A: FC<{ to?: string; post?: string; class?: string; leaving?: boolean; children?: Child; [attr: string]: unknown }> = ({ to, post, leaving, children, ...rest }) => (
  <a {...rest} data-gym-href={to} data-gym-post={post} data-gym-leaving={leaving ? "true" : undefined}>
    {children}
  </a>
);

/** `c-button`: a labelled button, with an icon when one is given. */
export const CButton: FC<{ label: string; name?: string; kind?: "primary" | "secondary"; icon?: string; to?: string; submit?: boolean; value?: string }> = ({
  label,
  name,
  kind = "primary",
  icon,
  to,
  submit,
  value,
}) => (
  <c-button>
    <button class={`edd-btn edd-btn-${kind}`} name={name} value={value} type={to ? "button" : submit ? "submit" : undefined} data-gym-href={to}>
      {icon ? (
        <div class="d-flex align-items-center justify-content-center">
          <i class={`${icon} padding-after-icon`}></i>
          <label>{label}</label>
        </div>
      ) : (
        <label>{label}</label>
      )}
    </button>
  </c-button>
);

/* ------------------------------------------------------------------ */
/* Fields                                                              */
/* ------------------------------------------------------------------ */

const Star: FC = () => <span class="required-label">*</span>;

/** `c-input-email`. */
export const InputEmail: FC<{ n: number; name?: string; comp?: string; label?: string; value?: string; required?: boolean; error?: string; maxlength?: number }> = ({
  n,
  name = "email",
  comp = "email-input",
  label = "Email",
  value,
  required,
  error,
  maxlength,
}) => {
  const id = gid(`${comp}-1`, n);
  const errorId = gid("emailError", n);
  return (
    <c-input-email data-comp={comp}>
      <div class="form-group">
        <label class="form-control-label" for={id}>
          {required ? <Star /> : null}
          {label}
        </label>
        <input type="email" class={error ? "form-control edd-input edd-input-error" : "form-control edd-input"} autocomplete="off" name={name} id={id} aria-describedby={errorId} placeholder="" maxlength={maxlength} value={value} />
        <p class={error ? "edd-alert-text text-danger d-flex" : "edd-alert-text text-danger d-none d-flex"} id={errorId}>
          <span class="ca-gov-icon-warning-circle edd-required pe-2"></span>
          <span class="errorColor">
            <span class="errorColor">{error}</span>
          </span>
        </p>
      </div>
    </c-input-email>
  );
};

export const PASSWORD_RULES: ReadonlyArray<[id: string, text: string]> = [
  ["length", "Use 10 or more characters"],
  ["letter", "Use uppercase and lowercase letters"],
  ["number", "Use a number"],
  ["sym", "Use a symbol (such as !@#$)"],
];

/** `c-input-password`. `rules` adds the live checklist shown under a new password. */
export const InputPassword: FC<{ n: number; name: string; comp?: string; label?: string; required?: boolean; error?: string; rules?: boolean }> = ({
  n,
  name,
  comp = "password-input",
  label = "Password",
  required,
  error,
  rules,
}) => {
  const id = gid(`${comp}-1`, n);
  const errorId = gid("passwordError", n);
  return (
    <c-input-password data-comp={comp}>
      <div class="form-group">
        <label class="form-control-label" for={id}>
          {required ? <Star /> : null}
          {label}
        </label>
        <div class="input-group">
          <input type="password" class={error ? "form-control password-field edd-input-error" : "form-control password-field"} name={name} id={id} aria-describedby={errorId} placeholder="" maxlength={72} />
          <span class={error ? "input-group-text edd-password-toggle set-visibility edd-input-toggle-error" : "input-group-text edd-password-toggle set-visibility"} tabindex={0} role="button">
            <i class="ca-gov-icon-eye set-icon"></i>&nbsp;Show
          </span>
        </div>
        {rules ? (
          <div class="pwd-req-set">
            {PASSWORD_RULES.map(([rule, text]) => (
              <p class="toAddCss d-flex" data-id={rule}>
                <i role="img" tabindex={-1} aria-label="Fail" class="ca-gov-icon-close-mark invisible"></i>
                {text}
              </p>
            ))}
          </div>
        ) : null}
        <p class={error ? "edd-alert-text text-danger pb-2 d-flex" : "edd-alert-text text-danger pb-2 d-none d-flex"} id={errorId}>
          <span class="ca-gov-icon-warning-circle edd-required pe-2"></span>
          {error ? <strong>{error}</strong> : null}
        </p>
      </div>
    </c-input-password>
  );
};

/** A plain text field as the security question and identity screens draw it. */
export const InputText: FC<{
  n: number;
  name: string;
  label: string;
  idBase: string;
  errorBase: string;
  value?: string;
  error?: string;
  maxlength?: number;
  dataId?: string;
  placeholder?: string;
  extraClass?: string;
  errorClass?: string;
}> = ({ n, name, label, idBase, errorBase, value, error, maxlength, dataId, placeholder, extraClass, errorClass = "edd-alert-texts" }) => {
  const id = gid(idBase, n);
  const errorId = gid(errorBase, n);
  const cls = `form-control edd-input${extraClass ? ` ${extraClass}` : ""}${error ? " edd-input-error" : ""}`;
  return (
    <>
      <label class="form-control-label" for={id}>
        <Star />
        {label}
      </label>
      <input class={cls} id={id} aria-describedby={errorId} name={name} data-comp="text-input" data-id={dataId} value={value} maxlength={maxlength} placeholder={placeholder} autocomplete="off" />
      <p class={error ? `${errorClass} text-danger d-flex` : `${errorClass} text-danger d-flex d-none`} id={errorId}>
        <span class="ca-gov-icon-warning-circle edd-required pe-2"></span>
        {error}
      </p>
    </>
  );
};

export type DropdownOption = readonly [value: string, label: string];

/**
 * `c-enhanced-dropdown`: a listbox built from divs, not a `<select>`.
 * The hidden input is the gym's own; the real component keeps its value in script.
 */
export const Dropdown: FC<{
  n: number;
  name: string;
  label: string;
  options: readonly DropdownOption[];
  value?: string;
  placeholder?: string;
  help?: string;
  error?: string;
  dataId?: string;
}> = ({ n, name, label, options, value, placeholder, help, error, dataId }) => {
  const tok = token(n);
  const labelId = gid(`edd-label-${tok}`, n);
  const comboId = gid(`edd-combo-${tok}`, n);
  const listId = gid(`edd-listbox-${tok}`, n);
  const picked = options.find(([v]) => v === value);
  const slug = (v: string) => v.replace(/[^A-Za-z0-9]+/g, "_").replace(/^_|_$/g, "");
  return (
    <c-enhanced-dropdown data-id={dataId}>
      <div aria-live="assertive" role="status" class="slds-assistive-text" data-id="srAnnouncer"></div>
      <label id={labelId} class="form-control-label pb-2">
        <Star />
        {label}
      </label>
      {help ? (
        <div>
          <p class="body-text edd-mr-bottom">{help}</p>
        </div>
      ) : null}
      <div class="slds-form-element">
        <div class="slds-form-element__control">
          <div class="slds-combobox_container">
            <div class="slds-combobox slds-dropdown-trigger slds-dropdown-trigger_click input-width drop" id={gid("dropbox1", n)}>
              <div
                class={picked ? "slds-input_faux slds-combobox__input selected-option-color" : "slds-input_faux slds-combobox__input"}
                role="combobox"
                tabindex={0}
                aria-labelledby={labelId}
                id={comboId}
                aria-controls={listId}
                aria-haspopup="listbox"
                aria-expanded="false"
                aria-invalid={error ? "true" : "false"}
                data-placeholder={placeholder}
              >
                <span class="slds-truncate">{picked ? picked[1] : placeholder}</span>
              </div>
              <div class="slds-dropdown slds-dropdown_fluid slds-dropdown_length-7 dropdown-custom" id={listId} role="listbox" aria-labelledby={labelId}>
                <ul class="slds-listbox slds-listbox_vertical" role="presentation">
                  {options.map(([v, text]) => (
                    <li class="slds-listbox__item" role="presentation" data-value={v} data-label={text} data-option="drop" tabindex={-1}>
                      <div class="listboxoption-state focusn" id={gid(`edd-opt-${tok}-${slug(v)}`, n)} role="option" aria-selected={v === value ? "true" : "false"}>
                        <span class="option-row-country">
                          <span class="country-label">{text}</span>
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
      <input type="hidden" name={name} value={picked ? picked[0] : ""} data-gym="dropdown-value" />
      {error ? (
        <p id={gid("edd-dropdown-error", n)} class="edd-alert-text text-danger d-flex pt-2">
          <span class="ca-gov-icon-warning-circle edd-required pe-2"></span>
          {error}
        </p>
      ) : null}
    </c-enhanced-dropdown>
  );
};

/* ------------------------------------------------------------------ */
/* Cards, messages, code entry                                         */
/* ------------------------------------------------------------------ */

export type CardType = "error" | "success" | "warning" | "understated" | "default";

const CARD_ICON: Record<CardType, string | undefined> = {
  error: "ca-gov-icon-info-line padding-after-icon",
  success: "ca-gov-icon-check-line padding-after-icon",
  warning: "ca-gov-icon-warning-triangle padding-after-icon",
  understated: undefined,
  default: undefined,
};

/** `c-card`: the coloured notice box. */
export const Card: FC<{ n: number; type: CardType; header: string; children?: Child }> = ({ n, type, header, children }) => (
  <c-card>
    <div class={`card card-${type}-border`} tabindex={-1} role={type === "error" ? "alert" : "status"}>
      <div class={`card-style slds-p-around_medium card-${type}`}>
        <h2 id={gid("cardTitle", n)}>
          <span class={CARD_ICON[type]} aria-hidden="true"></span>
          <span class="card-title-text">{header}</span>
        </h2>
      </div>
      <div id={gid("cardBody", n)}>
        {children}
      </div>
    </div>
  </c-card>
);

/** A card in the slot the page components keep for it. */
export const CardSlot: FC<{ n?: number; dataId: "errorCard" | "successCard" | "alreadyRegCard" | "systemMaintCard"; type: CardType; header: string; children?: Child }> = ({
  n = 13,
  dataId,
  type,
  header,
  children,
}) => (
  <div class="edd-mr-top-bottom" data-id={dataId}>
    <Card n={n} type={type} header={header}>
      {children}
    </Card>
  </div>
);

/** The notice left by the previous request, as a card. Shown once. */
export const FlashCard: FC<{ session?: WebSession }> = ({ session }) => {
  const flash = session?.flash;
  if (!session || !flash) return null;
  session.flash = undefined;
  const type: CardType = flash.kind === "error" ? "error" : flash.kind === "success" ? "success" : "understated";
  return (
    <CardSlot n={14} dataId={flash.kind === "error" ? "errorCard" : "successCard"} type={type} header={flash.title ?? (flash.kind === "error" ? "Something Went Wrong" : "Saved")}>
      {flash.text}
    </CardSlot>
  );
};

/** `c-message`: a heading, a paragraph, and one button or link. */
export const Message: FC<{ header: string; children?: Child; button?: { label: string; to: string }; link?: { label: string; to: string } }> = ({ header, children, button, link }) => (
  <c-message>
    <div class="edd-form-information">
      <div class="edd-mr-bottom">
        <h1 class="comp-header" data-id="skip-content">
          {header}
        </h1>
      </div>
      <div class="edd-mr-bottom">
        <p class="intro-text">{children}</p>
      </div>
    </div>
    <div class="edd-form-information">
      <div class="edd-mr-bottom">
        {button ? (
          <div class="form-element">
            <CButton label={button.label} to={button.to} />
          </div>
        ) : null}
      </div>
    </div>
    {link ? (
      <div>
        <A class="body-text" to={link.to}>
          {link.label}
        </A>
      </div>
    ) : null}
  </c-message>
);

/** `c-passcode`: the screen that takes a verification code. */
export const Passcode: FC<{
  n: number;
  intro: string;
  error?: string;
  buttonName?: string;
  /** "Didn't get the code?" and the links under it. */
  again: { question: string; before?: string; links: Array<{ label: string; post?: string; to?: string }> };
}> = ({ n, intro, error, buttonName = "Submit", again }) => {
  const id = gid("passcodeInput", n);
  const errorId = gid("passcodeError", n);
  return (
    <c-passcode>
      <h1 class="edd-mr-bottom comp-header" data-id="skip-content">
        Enter Verification Code
      </h1>
      <p class="intro-text edd-mr-bottom">
        <b>{intro}</b>
      </p>
      <div class="req-text edd-mr-bottom">
        <span class="required-label edd-mr-bottom">*</span>Required Field
      </div>
      <div class="form-group edd-mr-bottom">
        <label for={id} class="form-control-label">
          <Star />
          Verification Code
        </label>
        <input id={id} aria-describedby={errorId} class={error ? "form-control edd-input validate edd-input-error" : "form-control edd-input validate"} name="Verification Code" autocomplete="off" inputmode="numeric" maxlength={6} />
        <p id={errorId} class={error ? "edd-alert-text text-danger d-flex verificationcode-error" : "edd-alert-text text-danger d-none d-flex verificationcode-error"}>
          <span class="ca-gov-icon-warning-circle edd-required pe-2"></span>
          {error}
        </p>
      </div>
      <div class="edd-mr-bottom">
        <button data-type="submit" type="submit" class="edd-btn edd-btn-primary" name={buttonName}>
          Submit
        </button>
      </div>
      <div class="body-text">
        <strong>{again.question}</strong>
        <br />
        {again.before}
        {again.links.map((link, i) => (
          <>
            {i > 0 ? " or " : null}
            <span>
              <A class="body-text" post={link.post} to={link.to}>
                {link.label}
              </A>
            </span>
          </>
        ))}
      </div>
    </c-passcode>
  );
};

/* ------------------------------------------------------------------ */
/* Page chrome                                                         */
/* ------------------------------------------------------------------ */

const LANGUAGES: readonly DropdownOption[] = [
  ["en_US", "English"],
  ["hy", "հայերեն (Armenian)"],
  ["zh_CN", "简体中文 (Chinese, Simplified)"],
  ["zh_TW", "繁體中文 (Chinese, Traditional)"],
  ["ko", "한국어 (Korean)"],
  ["es", "Español (Spanish)"],
  ["tl", "Tagalog"],
  ["vi", "Tiếng Việt (Vietnamese)"],
];

/** Languages offered for the account. The gym's pages are in English whatever is picked. */
export const ACCOUNT_LANGUAGES: readonly DropdownOption[] = LANGUAGES.map(([code, label]) => [code, label.replace(/ \(.*\)$/, "")] as const);

const EDD_LOGO_ALT = "EDD Employment Development Department State of California Home";

const UtilityHeader: FC = () => (
  <c-utility-header>
    <div class="utility-header">
      <div class="container">
        <div class="row">
          <div class="group flex-row align-items-center">
            <div class="col-lg-7 col-md-10 col-sm-6 social-media-links">
              <div class="header-cagov-logo">
                <A to="/static/info/not-simulated" leaving>
                  <span class="sr-only">CA.gov</span>
                  <img class="pos-rel logo-height" alt="" aria-hidden="true" src="/static/img/cagov.svg" />
                </A>
              </div>
            </div>
            <div class="col-lg-5 col-md-2 col-sm-6 text-right">
              <div class="dropdown">
                <a tabindex={0} name="custom" class="dropdown-toggle body-text" data-bs-toggle="dropdown" aria-expanded="false" aria-label="Language DropdownEnglish">
                  <i class="ca-gov-icon-globe"></i>&nbsp; English &nbsp;<i class="ca-gov-icon-caret-down"></i>
                </a>
                <ul class="dropdown-menu" aria-setsize={-1}>
                  {LANGUAGES.map(([code, label], i) => (
                    <li class={i === 0 ? "selected-language" : undefined}>
                      <a data-id={i === 0 ? "myFocussedLink" : undefined} tabindex={0} class="dropdown-item" data-code={code} data-label={label}>
                        {label}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </c-utility-header>
);

export type NavItem = "home" | "profile";

const Navigation: FC<{ loggedIn?: boolean; active?: NavItem }> = ({ loggedIn, active }) => {
  const menuId = gid("navbarNavDropdown", 6);
  const item = (key: NavItem | "logout", to: string, icon: string, label: string) => (
    <li class="nav-item">
      <A class={`nav-link d-lg-grid text-lg-center ${active === key ? "active " : ""}${key}-icon`} aria-current={active === key ? "page" : undefined} to={to}>
        <span class={`${icon} nav-icon ${key}-icon`} aria-hidden="true"></span>
        {label}
      </A>
    </li>
  );
  return (
    <c-navigation>
      <nav class="navbar navbar-expand-lg navbar-light bg-light gold-bar">
        <div class="container">
          <A class="navbar-brand" to={loggedIn ? "/myedd/s/" : "/myedd/s/login"}>
            <img class="d-none d-lg-block d-md-block" alt={EDD_LOGO_ALT} src="/static/img/edd.svg" width="111" height="65" />
            <img class="d-block d-lg-none d-md-none" alt={EDD_LOGO_ALT} src="/static/img/edd.svg" width="111" height="65" />
          </A>
          {loggedIn ? (
            <>
              <button class="navbar-toggler nav-icon3" type="button" data-bs-toggle="collapse" data-bs-target="#navbarNavDropdown" aria-controls={menuId} aria-expanded="false" aria-label="Toggle navigation">
                <span class="navbar-toggler-icon open"></span>
              </button>
              <div class="navbar-collapse hideMenu" id={menuId}>
                <ul class="navbar-nav">
                  {item("home", "/myedd/s/", "ca-gov-icon-home", "myEDD Home")}
                  {item("profile", "/myedd/s/scpprofile", "ca-gov-icon-person", "My Profile")}
                  {item("logout", "/myedd/s/logout", "ca-gov-icon-arrow-fill-left", "Log Out")}
                </ul>
              </div>
            </>
          ) : null}
        </div>
      </nav>
      <LeavingModal />
    </c-navigation>
  );
};

/**
 * `c-modal-popup`: the "Leaving myEDD" dialog. Empty until a link opens it;
 * the page script then builds the dialog from this template and removes it on close.
 */
const LeavingModal: FC = () => (
  <c-modal-popup>
    <template data-gym="leaving-modal">
      <section role="dialog" tabindex={-1} aria-modal="true" aria-labelledby={gid("modalHeader", 5)} data-id="modalWrapper" class="slds-modal slds-fade-in-open">
        <div class="slds-modal__container">
          <header class="slds-modal__header">
            <button class="slds-button slds-button_icon slds-modal__close" type="button" data-id="closeButton">
              <span class="slds-assistive-text">Close</span>
            </button>
            <h2 class="slds-left-alignment slds-modal__title slds-hyphenate slds-float_left" id={gid("modalHeader", 5)} tabindex={-1}>
              Leaving myEDD
            </h2>
          </header>
          <div class="slds-modal__content slds-p-around_medium" id={gid("modalBody", 5)} tabindex={-1}>
            <p>This link will open in a new tab. Your myEDD session will expire in 30 minutes.</p>
          </div>
          <div class="slds-modal__footer modal-btn-row">
            <button class="edd-btn edd-btn-secondary" type="button" tabindex={-1}>
              Cancel
            </button>
            <button class="edd-btn edd-btn-primary" type="button" tabindex={-1}>
              Continue
            </button>
          </div>
        </div>
      </section>
      <div class="slds-backdrop slds-backdrop_open"></div>
    </template>
  </c-modal-popup>
);

const HELP_LINKS: ReadonlyArray<[label: string, to: string]> = [
  ["Contact EDD", "/static/info/contact"],
  ["Conditions of Use", "/static/info/conditions"],
  ["Privacy Policy", "/static/info/privacy"],
  ["Accessibility", "/static/info/accessibility"],
];

const GlobalFooter: FC = () => (
  <c-global-footer>
    <footer>
      <div class="top-footer p-3">
        <div class="container">
          <div class="row">
            <div class="d-flex desktop justify-content-between align-items-center">
              <ul class="px-0 help-links mb-0 text-sm-center d-none d-sm-none d-md-inline">
                {HELP_LINKS.map(([label, to]) => (
                  <li>
                    <A to={to} leaving>
                      {label}
                    </A>
                  </li>
                ))}
              </ul>
              <ul class="social-icons mb-0 d-none">
                {["Facebook", "Twitter", "Linkedin", "Instagram", "Youtube"].map((name) => (
                  <li>
                    <a>
                      <span class={`ca-gov-icon-${name.toLowerCase()}`}></span>
                      <span class="visually-hidden">{name}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
            <div class="mobile-help-links d-md-none d-lg-none">
              <p class="text-center mb-2">
                <A to={HELP_LINKS[0]![1]} leaving>
                  Contact EDD
                </A>
              </p>
              <ul class="help-links mb-0 text-sm-center">
                {[HELP_LINKS[2]!, HELP_LINKS[1]!, HELP_LINKS[3]!].map(([label, to]) => (
                  <li class="d-inline-block">
                    <A to={to} leaving>
                      {label}
                    </A>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
      <div class="bottom-footer p-3">
        <div class="container">
          <span>Copyright © 2026 State of California</span>
        </div>
      </div>
    </footer>
  </c-global-footer>
);

/**
 * A whole myEDD page: the page component as root, the skip link, the global
 * header, the body, the footer.
 *
 * `route` is the last part of the real body class (`comm-page-<route>`), and
 * `tag` is the real page component's tag.
 */
export const MyEddShell: FC<{
  title: string;
  route: string;
  tag: string;
  session?: WebSession;
  loggedIn?: boolean;
  active?: NavItem;
  children?: Child;
}> = ({ title, route, tag, session, loggedIn, active, children }) => {
  startPage(session, route);
  // A custom element named at run time. Hono's JSX takes a string tag; the cast is for the type checker.
  const Root = tag as unknown as FC<{ children?: Child }>;
  return (
    <html lang="en">
      <Head title={`${title} | myEDD`} />
      <body class={`null comm-page-${route}`} data-gym-site="myedd">
        <SimBanner />
        <Root>
          <a class="skip-link" data-gym-skip="true">
            Skip to Main Content
          </a>
          <c-global-header>
            <header role="banner">
              <c-scp-timer></c-scp-timer>
              <c-alert-banner>
                <c-app-modal data-id="childModal"></c-app-modal>
              </c-alert-banner>
              <UtilityHeader />
              <Navigation loggedIn={loggedIn} active={active} />
            </header>
          </c-global-header>
          {children}
          <GlobalFooter />
        </Root>
        <script src="/static/site.js" defer></script>
      </body>
    </html>
  );
};

/** The centred white column every screen but the login page uses. */
export const Centered: FC<{ white?: boolean; children?: Child; class?: string }> = ({ white = true, children, class: extra }) => (
  <div class={white ? "container-fluid white-background main-content" : "container-fluid main-content"}>
    <div class="row justify-content-md-center edd-body">
      <div class="col col-lg-6 center-div">
        <div class={extra ? `left-div-form ${extra}` : "left-div-form"}>{children}</div>
      </div>
    </div>
  </div>
);

/** The gym's form wrapper. The real pages have no `<form>`; a script posts the fields. */
export const GymForm: FC<{ action: string; children?: Child }> = ({ action, children }) => (
  <form method="post" action={action} novalidate data-gym="form">
    {children}
  </form>
);

/**
 * A myEDD-styled page for content that is not a real myEDD screen: the gym's
 * own notices and the pages around SDI Online registration.
 */
export const MyEddPage: FC<{
  title: string;
  session?: WebSession;
  loggedIn?: boolean;
  /** Kept for older callers; the column is always white and centred now. */
  plain?: boolean;
  narrow?: boolean;
  children?: Child;
}> = ({ title, session, loggedIn, children }) => (
  <MyEddShell title={title} route="custom-gym" tag="c-gym-page" session={session} loggedIn={loggedIn}>
    <Centered class="next">
      <div class="edd-form-information">
        <FlashCard session={session} />
      </div>
      {children}
    </Centered>
  </MyEddShell>
);

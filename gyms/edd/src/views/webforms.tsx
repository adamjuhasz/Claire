/**
 * SDI Online pages as the real site builds them: ASP.NET WebForms on the
 * California State Template 5.0.
 *
 * What is copied from a saved copy of a live 2026 SDI Online page (the master
 * page is the same on every screen): the document head, the one `<form
 * id="form">` that wraps the page, the hidden postback fields, `__doPostBack`,
 * the header, the footer, the heading and "Error(s)" panel, the "Confirm
 * Navigation" and "Automatic Log Out Warning" dialogs, the script list, button
 * markup (`<input type="submit" name="ctl00$main$cmdX" class="button mb20">`)
 * and label markup (`<span title="" id="main_lblX">`).
 *
 * What follows the app's known conventions but was not seen on a 2026 page:
 * the main menu items, and every field control. Fields use the form/part
 * naming the same framework showed on SDI Online in 2013 and on UI Online in
 * 2026: `ctl00$main$frmX$prtField$ctl00$txtValue`, with ids that swap `$` for
 * `_` and drop the leading `ctl00`.
 *
 * Views keep using plain field names ("occupation"). `controlName` turns one
 * into the posted name and `readPostback` turns a post back into plain names,
 * so page code never sees the WebForms names.
 */
import type { Child, FC } from "hono/jsx";
import { createContext, useContext } from "hono/jsx";
import { raw } from "hono/html";

export type Errors = Record<string, string>;
export type Values = Record<string, string | string[] | undefined>;
export type Option = readonly [value: string, label: string];

/** Where the app lives on the real host. */
export const DIAE = "/DIAE";
const THEME_DIR = "App_Themes/EDDTheme";

const SIM_NOTE =
  "Simulation for testing software agents. This is not the Employment Development Department. Do not enter real personal information.";

/* ------------------------------------------------------------------ */
/* Names                                                               */
/* ------------------------------------------------------------------ */

const upperFirst = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

/** The `frmX` container the fields of the current page sit in. */
const FormName = createContext<string>("frmMain");
export const FormScope: FC<{ name: string; children?: Child }> = ({ name, children }) => <FormName.Provider value={name}>{children}</FormName.Provider>;

type Kind = "txt" | "rbl" | "ddl" | "chk" | "cbl" | "ful";

/** Posted name of a field control: `ctl00$main$frmX$prtField$ctl00$txtValue`. */
export function controlName(form: string, field: string, kind: Kind): string {
  return `ctl00$main$${form}$prt${upperFirst(field)}$ctl00$${kind}Value`;
}

/** Client id of anything under the content placeholder: `$` becomes `_` and the leading `ctl00` goes. */
export function clientId(name: string): string {
  return name.replace(/^ctl00\$/, "").replace(/\$/g, "_");
}

/** Posted name of a button or link button in the page body: `ctl00$main$cmdNext`. */
export const commandName = (id: string) => `ctl00$main$${id}`;

/** `href` of a link button. */
export const postBackHref = (target: string, argument = "") => `javascript:__doPostBack('${target}','${argument}')`;

/** What a post asked for, with WebForms names taken away. */
export interface Postback {
  /** Field values by plain name. Checkbox lists come as arrays. */
  values: Record<string, string | string[]>;
  /**
   * The control that caused the post, without its `ctl00$main$` prefix: a
   * button ("cmdNext"), a link button ("lnkProfile"), a grid ("gvEmployers"),
   * or a field that posts back when changed ("frmX$prtField$ctl00$rblValue$0").
   * Master page controls keep their own names ("cmdLoginLogout").
   */
  target: string;
  /** `__EVENTARGUMENT`, for example "Select$2" from a grid row. */
  argument: string;
  /** The post came from a field changing, not from a button. */
  fieldChange?: string;
  viewState: string;
}

const PART = /^ctl00\$main\$(?:[A-Za-z0-9]+\$)*prt([A-Za-z0-9_.-]+)\$ctl00\$(txt|rbl|ddl|chk|cbl|ful)Value(?:\$(\d+))?$/;

/** Plain field name of a posted control name, if it is a field. */
export function fieldOf(name: string): string | undefined {
  const m = PART.exec(name);
  return m ? lowerFirst(m[1]!) : undefined;
}

export function readPostback(form: Record<string, string | string[]>): Postback {
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? (v[v.length - 1] ?? "") : (v ?? ""));
  const values: Record<string, string | string[]> = {};
  let target = one(form.__EVENTTARGET);
  const argument = one(form.__EVENTARGUMENT);
  for (const [name, value] of Object.entries(form)) {
    const m = PART.exec(name);
    if (m) {
      const field = lowerFirst(m[1]!);
      if (m[2] === "cbl") {
        const list = (values[field] as string[] | undefined) ?? [];
        list.push(one(value));
        values[field] = list;
      } else values[field] = value;
      continue;
    }
    // A pressed submit button posts its own name. Nothing else outside a part does.
    if (!target && /^ctl00\$(?:main\$)?(?:[A-Za-z0-9]+\$)*(cmd|btn)[A-Za-z0-9]+$/.test(name)) target = name;
  }
  const fieldChange = fieldOf(target.replace(/\$\d+$/, "")) ?? fieldOf(target);
  return { values, target: target.replace(/^ctl00\$main\$/, "").replace(/^ctl00\$/, ""), argument, fieldChange, viewState: one(form.__VIEWSTATE) };
}

/* ------------------------------------------------------------------ */
/* Master page                                                         */
/* ------------------------------------------------------------------ */

export type MainMenu = "home" | "inbox" | "new" | "draft" | "profile" | "history" | "none";

export interface MasterProps {
  /** Page heading and document title. */
  title: string;
  /** Path of this page from the app root, for example "Pages/ExternalUser/InitialClaim/PersonalInformation.aspx". */
  path: string;
  /** Query string the page was opened with ("?__NodeID=200"). The form posts back to the same address. */
  query?: string;
  /** Which menu page this is. Kept for callers; the menu itself lights no tab (see the menu below). */
  menu?: MainMenu;
  /** Name shown in the top bar. Absent when no SDI Online profile is logged in. */
  userName?: string;
  /** Pages before the profile exists show the public menu. */
  publicMenu?: boolean;
  /** The first top bar link reads "SDI Online Home" though no profile is logged in, as on the identity result pages of registration. */
  sdiHome?: boolean;
  /** Messages for the "Error(s)" panel. */
  errors?: readonly string[];
  /** A notice above the page body (draft saved, application cancelled). */
  notice?: { kind: "success" | "error" | "info"; text: string; title?: string };
  /** Opaque page state token, sent back with every post. */
  viewState: string;
  /** Milliseconds of idle time before the warning dialog and before log out. */
  timeout?: { warnMs: number; logoutMs: number };
  /** Control that takes focus on load. */
  focus?: string;
  /** Set for a page whose form uploads a file. */
  multipart?: boolean;
  children?: Child;
}

/** Stable 8 hex digits per page, like `__VIEWSTATEGENERATOR`. */
function generator(path: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < path.length; i++) h = Math.imul(h ^ path.charCodeAt(i), 0x01000193) >>> 0;
  return h.toString(16).toUpperCase().padStart(8, "0");
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Menu links carry the node ids seen in archived addresses of the live site. The Draft page's address was never archived. */
const MENU: ReadonlyArray<readonly [MainMenu, string, string]> = [
  ["home", "Pages/ExternalUser/ClaimantHome.aspx?__NodeID=200", "SDI Home"],
  ["inbox", "Pages/ExternalUser/ExternalUserActionRequired.aspx?__NodeID=663", "Inbox"],
  ["new", "Pages/ExternalUser/ClaimantFormsAvailableToSubmit.aspx?__NodeID=666", "New Claim"],
  ["draft", "Pages/ExternalUser/ClaimantDraftForms.aspx?__NodeID=667", "Draft"],
  ["profile", "Pages/ExternalUser/UpdateClaimantPersonalProfileInformation.aspx?__NodeID=219", "Profile"],
  ["history", "Pages/ExternalUser/ClaimantClaimHistory.aspx?__NodeID=209", "History"],
];

const external = (url: string, label: string) => `<a class="NavigationURL" data-id="${url}" href="#main-content" data-target="#navigationModal" data-toggle="modal">\n${label}\n</a>`;

/**
 * The whole document. Written as text, not JSX, so the comments, the order of
 * the head and the nesting stay as the live master page sends them.
 */
export const MasterPage: FC<MasterProps> = async (p) => {
  const depth = p.path.split("/").length - 1;
  const up = "../".repeat(depth);
  const theme = `${up}${THEME_DIR}`;
  const file = p.path.split("/").pop()!;
  const body = String(await (<>{p.children}</>).toString());
  const errors = p.errors ?? [];
  const help = `https://sdio.edd.ca.gov/DIAE/Pages/Public/Help/EDD.DIA.UserInterfaceHelp.htm#en-US/${p.path.replace(/^Pages\//, "").replace(/\.aspx$/, "")}/${file.replace(/\.aspx$/, "")}.htm`;
  const first = p.userName || p.sdiHome
    ? `<a id="cmdHome" href="${DIAE}/${MENU[0]![1]}">\n<span class="ca-gov-icon-home" aria-hidden="true"></span> SDI Online Home\n</a>`
    : external("https://edd.ca.gov", `<span class="ca-gov-icon-home" aria-hidden="true"></span> EDD Home`);
  const publicItem = (label: string, url: string) =>
    `<li class="nav-item">\n<a class="first-level-link NavigationURL" data-id="${url}" href="#main-content" data-target="#navigationModal" data-toggle="modal">${label}</a>\n</li>`;
  const menu = p.publicMenu
    ? [
        publicItem("Online", "https://edd.ca.gov/en/about_edd/contact_edd/"),
        publicItem("By Location", "https://edd.ca.gov/en/office_locator/"),
        publicItem("By Phone", "https://edd.ca.gov/en/disability/contact_sdi/"),
      ].join("\n")
    : p.userName
      ? // No tab is lit for the open page: none is in any tutorial picture of Home, Inbox, Apply or a claim step.
        MENU.map(([, href, label]) => `<li class="nav-item">\n<a href="${DIAE}/${href}" class="first-level-link">${label}</a>\n</li>`).join("\n")
      : "";
  const notice = p.notice
    ? `<div id="pageTitle_ucScreen_pnlMessage" class="panel ${p.notice.kind === "error" ? "panel-error" : p.notice.kind === "success" ? "panel-success" : "panel-info"}">
<div class="panel-body">
<span title="" id="pageTitle_ucScreen_lblMessage">${p.notice.title ? `<strong>${esc(p.notice.title)}</strong> ` : ""}${esc(p.notice.text)}</span>
</div>
</div>`
    : "";
  const timeout = p.timeout ?? { warnMs: 1_500_000, logoutMs: 1_800_000 };
  return raw(`<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Transitional//EN" "http://www.w3.org/TR/xhtml1/DTD/xhtml1-transitional.dtd">
<html xmlns="http://www.w3.org/1999/xhtml" lang="en-us">
<head id="head"><title>
	${esc(p.title)}
</title>

<!-- head content, for all pages -->
<meta name="Author" content="State of California" /><meta name="Description" content="State of California" /><meta name="Keywords" content="California, government" />
<meta name="robots" content="noindex, nofollow" />
<!-- Use highest compatibility mode -->
<meta http-equiv="X-UA-Compatible" content="IE=edge" />
<!-- http://t.co/dKP3o1e -->
<meta name="HandheldFriendly" content="True" />
<!-- for Blackberry, AvantGo -->
<meta name="MobileOptimized" content="320" />
<!-- for Windows mobile -->
<meta name="viewport" content="width=device-width, initial-scale=1.0, minimum-scale=1.0" />
<!-- Google Fonts -->
<link href="${theme}/css/source-sans-pro.css" rel="stylesheet" type="text/css" />
<!-- modernizr.com, feature detection -->
<script type="text/javascript" src="${theme}/js/libs/modernizr-2.0.6.min.js"></script>
<script type="text/javascript" src="${theme}/js/libs/modernizr-extra.min.js"></script>
<!-- For everything else -->
<link rel="shortcut icon" href="${theme}/images/favicon.ico" />
<script type="text/javascript" src="${theme}/js/edd.sessionTimeout.js"></script>
<link href="${theme}/css/cagov.core.css" type="text/css" rel="stylesheet" /><link href="${theme}/css/cagov.font-only.css" type="text/css" rel="stylesheet" /><link href="${theme}/css/colorscheme-oceanside.css" type="text/css" rel="stylesheet" /><link href="${theme}/css/edd.custom.css" type="text/css" rel="stylesheet" /><link href="${theme}/css/processbar.css" type="text/css" rel="stylesheet" /></head>
<body class="primary">
<div class="gym-sim-banner" role="note" data-gym="simulation-banner">${SIM_NOTE}</div>
<form method="post" action="./${file}${esc(p.query ?? "")}" id="form" autocomplete="off"${p.multipart ? ' enctype="multipart/form-data"' : ""}>
<div class="aspNetHidden">
<input type="hidden" name="__LASTFOCUS" id="__LASTFOCUS" value="" />
<input type="hidden" name="__EVENTTARGET" id="__EVENTTARGET" value="" />
<input type="hidden" name="__EVENTARGUMENT" id="__EVENTARGUMENT" value="" />
<input type="hidden" name="__VIEWSTATE" id="__VIEWSTATE" value="${esc(p.viewState)}" />
</div>

<script type="text/javascript">
//<![CDATA[
var theForm = document.forms['form'];
if (!theForm) {
    theForm = document.form;
}
function __doPostBack(eventTarget, eventArgument) {
    if (!theForm.onsubmit || (theForm.onsubmit() != false)) {
        theForm.__EVENTTARGET.value = eventTarget;
        theForm.__EVENTARGUMENT.value = eventArgument;
        theForm.submit();
    }
}
//]]>
</script>


<script src="${DIAE}/WebResource.axd?d=Z7GmKht207Zj0F-cCRbb9UNY2uNILw_BBGEs_WreWfLkBvPDt69HH9Z9tx_fyBP3rILc5z1XMQbI0HMLV5J7DlKCzfM1&amp;t=639256145503738887" type="text/javascript"></script>
<div class="aspNetHidden">

	<input type="hidden" name="__VIEWSTATEGENERATOR" id="__VIEWSTATEGENERATOR" value="${generator(p.path)}" />
	<input type="hidden" name="__EVENTVALIDATION" id="__EVENTVALIDATION" value="${esc(p.viewState.split("").reverse().join(""))}" />
</div>
<a name="top"></a>
<header role="banner" id="header" class="global-header">
<div id="skip-to-content"><a href="#main-content">Skip to Main Content</a></div>
<!-- Alert Banner -->

<!-- Alert Banner -->

<!-- Location Setting -->
<div class="location-settings section section-standout collapse collapsed " id="locationSettings">
<div class="container p-y">
<button type="button" class="close" data-toggle="collapse" data-target="#locationSettings" aria-expanded="false" aria-controls="locationSettings" aria-label="Close">
<span aria-hidden="true">&times;</span>
</button>
<div class="form-group form-inline">
<label for="locationZipCode">
Saving your location allows us to provide you with more relevant information.</label>
<input type="input" class="form-control" id="locationZipCode" placeholder="Zip Code" />
<button type="button" class="btn btn-primary btn-block">
Set Location</button>
</div>
</div>
</div>
<!-- Utility Header -->
<div class="utility-header">
<div class="container">
<div class="group">
<div class="quarter">
<ul class="utility-links social-media-links">
<li>
<div class="header-cagov-logo">
<a class="NavigationURL" data-id="https://ca.gov" title="CA.Gov" href="#main-content" data-target="#navigationModal" data-toggle="modal">
<img src="${theme}/images/cagov-logo-white.svg" alt="CA.Gov logo" title="CA.Gov" /></a></div>
</li>
</ul>
</div>
<div class="three-quarters settings-links">
<ul id="userBanner" class="utility-links">
<li>
${first}
</li>
<li>
<a id="cmdBPO" href="javascript:__doPostBack('ctl00$cmdBPO','')">myEDD</a>
</li>
${p.userName || p.publicMenu ? `<li>\n<a id="cmdUtilities" href="javascript:__doPostBack('ctl00$cmdUtilities','')">Utilities</a>\n</li>` : ""}
<li>
<span onclick="javascript:DisplayHelpInNewWindow('${help}');__doPostBack('ctl00$cshPageHelp','cshPageHelp');" id="cshPageHelp"><span>
<a href="#"><span title="">Help</span></a>
</span></span>
</li>
${p.userName ? `<li>\n<span title="" id="lblUserName">${esc(p.userName)}</span>\n</li>` : ""}
<li>
<a id="cmdLoginLogout" href="javascript:__doPostBack('ctl00$cmdLoginLogout','')">Log Out</a>
</li>
</ul>
</div>
</div>
</div>
</div>
<!-- Setting Bar -->
<div class="site-settings section section-standout collapse collapsed" role="alert" id="siteSettings">
<div class="container p-y">
<button type="button" class="close" data-toggle="collapse" data-target="#siteSettings" aria-expanded="false" aria-controls="siteSettings" aria-label="Close">
<span aria-hidden="true">&times;</span></button>
<div class="btn-group btn-group-justified-sm" role="group" aria-label="contrastMode">
<div class="btn-group">
<button type="button" class="btn btn-standout disableHighContrastMode btn-block">
Default</button></div>
<div class="btn-group">
<button type="button" class="btn btn-standout enableHighContrastMode btn-block">
High Contrast</button></div>
</div>
<div class="btn-group" role="group" aria-label="textSizeMode">
<div class="btn-group">
<button type="button" class="btn btn-standout resetTextSize btn-block">
Reset</button></div>
<div class="btn-group">
<button type="button" class="btn btn-standout increaseTextSize btn-block">
<span class="hidden-xs">Increase Font Size</span><span class="visible-xs">Font <small class="ca-gov-icon-plus-line"></small></span>
</button>
</div>
<div class="btn-group">
<button type="button" class="btn btn-standout decreaseTextSize btn-block">
<span class="hidden-xs">Decrease Font Size</span><span class="visible-xs">Font <small class="ca-gov-icon-minus-line"></small></span>
</button>
</div>
</div>
<!-- <button type="button" class="btn btn-primary clipboard-activeonhover">Save links on hover</button> -->
</div>
</div>
<!-- header branding -->
<div class="branding">
<div class="header-organization-banner">
<a class="NavigationURL" data-id="https://edd.ca.gov" title="Welcome to the Employment Development Department" href="#main-content" data-target="#navigationModal" data-toggle="modal">
<img src="${theme}/images/EDD_Logo_Color.png" id="cmdLogoCA" alt="Employment Development Department" />
</a>
</div>
</div>
<!-- mobile navigation controls -->
<div class="mobile-controls">

</div>
<div class="navigation-search">
<div id="head-search" class="search-container in">
<!-- Include Search -->
</div>
<!-- Include Navigation -->
<!--
Step 2
Select Navigation Type:
Options are: megadropdown dropdown singlelevel
-->
<nav id="navigation" class="main-navigation dropdown mobile-closed" role="navigation">
${menu ? `<ul id="nav_list" class="top-level-nav">\n${menu}\n</ul>` : ""}

</nav>
</div>
<div class="header-decoration"></div>
</header>
<div id="main-content" class="main-content">
<div class="container">
<main role="main" class="main-primary">


<div id="pnlSkipContent">


<div class="section section-auto">

<h1>
<span title="" id="pageTitle_ucScreen_lblHeader">${esc(p.title)}</span>
</h1>

<div id="pageTitle_ucScreen_pnlValidationSummary" class="panel panel-error${errors.length ? "" : " hidden"}"${errors.length ? ' role="alert"' : ""}>

<div class="panel-heading">
<h2>
<span class="ca-gov-icon-important"></span>
<span title="" id="pageTitle_ucScreen_CustomLabel1">Error(s)</span>
</h2>
</div>
<div class="panel-body">
<span id="pageTitle_ucScreen_validationSummary" htmlencode="false">${errors.length ? `<ul>${errors.map((e) => `<li>${esc(e)}</li>`).join("")}</ul>` : ""}</span>
</div>

	</div>
${notice}


</div>

${body}

</div>

</main>
</div>
</div>
<span class="return-top"></span>
<!-- Global Footer -->
<footer id="footer" class="global-footer">
<div class="container">
<div class="footer-links">
<div id="PageNavigation">
<ul class="footer-links">
<li>
<a href="#skip-to-content">
Back to Top
</a>
</li>
<li>
${external("https://www.edd.ca.gov/About_EDD/Contact_EDD.htm", "Contact EDD")}
</li>
<li>
${external("https://www.edd.ca.gov/About_EDD/Conditions_Of_Use.htm", "Conditions of Use")}
</li>
<li>
${external("https://www.edd.ca.gov/About_EDD/Privacy_Policy.htm", "Privacy Policy")}
</li>
<li>
${external("https://edd.ca.gov/About_EDD/Accessibility.htm", "Accessibility")}
</li>
</ul>
</div>
</div>

</div>
<!-- Copyright Statement -->
<div id="copyright" class="copyright">
<div class="container">
<div class="group">
<div class="half">
Copyright &copy;
<script> document.write(new Date().getFullYear())</script>
State of California
</div>
<div class="half">
<p>
</p>
</div>
</div>
</div>
</div>
</footer>
<!--Navigation Modal Popup -->
<div id="navigationModal" class="modal fade" role="dialog" aria-labelledby="navigationModalLabel" aria-describedby="navigationModalDescription" tabindex="-1">
<div class="modal-dialog" role="document">
<div class="panel panel-overstated">
<div class="panel-heading">
<h2 id="navigationModalLabel" class="modal-title" tabindex="0">
<span class="ca-gov-icon-info"></span>
Confirm Navigation
</h2>
<div class="options">
<button class="btn-default" data-dismiss="modal" type="button">
X</button>
</div>
</div>
<div class="modal-body" id="navigationModalDescription">
You are opening a new tab outside of the application.  Select Continue to open a new tab or select Cancel to return to the application.
</div>
<div class="modal-footer">
<input name="ctl00$btnNavigateContinue" type="button" id="btnNavigateContinue" class="button mb20" value="Continue" />
<input name="ctl00$btnNavigateCancel" type="button" id="btnNavigateCancel" class="button mb20" data-dismiss="modal" value="Cancel" />
</div>
</div>
</div>
</div>
<!-- Extra Decorative Content -->
<div class="decoration-last">&nbsp;</div>


<script type="text/javascript">
//<![CDATA[
javascript:SetupSessionTimeoutNotification('${timeout.warnMs}','${timeout.logoutMs}','${DIAE}/Pages/Public/Logout.aspx?status=AUTOMATICLOGOUT');WebForm_AutoFocus('${p.focus ?? "cmdLogoCA"}');//]]>
</script>
</form>
<script type="text/javascript" src="${theme}/js/libs/jquery-3.2.1.min.js"></script>
<script type="text/javascript" src="${theme}/js/libs/jquery-migrate-3.0.1.js"></script>
<script type="text/javascript" src="${theme}/js/edd.nav.custom.js"></script>


<div class="modal fade" id="sessionModal" data-keyboard="false" data-backdrop="static" tabindex="-1" role="dialog" aria-labelledby="sessionModalLabel" aria-describedby="sessionModalDescription">
<div class="modal-dialog" role="document">
<div class="panel panel-overstated highlight">
<div class="panel-heading"><span class="triangle"></span>
<h2 id="sessionModalLabel" class="modal-title">
<span class="ca-gov-icon-info"></span>
Automatic Log Out Warning
</h2>
</div>
<div id="sessionModalDescription" class="panel-body">
SDI Online is going to time out due to inactivity. <br /> <br /> You can continue to use SDI Online or log out.
</div>
<div class="modal-footer">
<input name="ctl00$btnSessionLogOut" type="button" id="btnSessionLogOut" class="button mb20" value="Log Out" />
<input name="ctl00$btnSessionContinue" type="button" id="btnSessionContinue" class="button mb20" value="Continue" />
</div>
</div>
</div>
</div>
<!-- Load template core -->
<script type="text/javascript" src="${theme}/js/cagov.core.js"></script>
<script type="text/javascript" src="${theme}/js/edd.custom.js"></script>
</body>
</html>`);
};

/* ------------------------------------------------------------------ */
/* Text and layout                                                     */
/* ------------------------------------------------------------------ */

const FULL = "col-xxs-12 col-xs-12 col-sm-12 col-md-12 col-lg-12";
const HALF = "col-xxs-12 col-xs-12 col-sm-12 col-md-6 col-lg-6";

/** A piece of page text: `<span title="" id="main_lblX">`. */
export const Label: FC<{ id: string; class?: string; children?: Child }> = ({ id, class: cls, children }) => (
  <span title="" id={`main_${id}`} class={cls}>
    {children}
  </span>
);

export const Req: FC = () => <span class="required-indicator">*</span>;

export const RequiredNote: FC = () => (
  <p class="required-note">
    <span title="" id="pageTitle_ucScreen_lblRequired">
      <span class="required-indicator">*</span>Indicates Required Field
    </span>
  </p>
);

/** A grey or outlined box: `div.panel.panel-understated > div.panel-body`. */
export const Panel: FC<{ id: string; kind?: "understated" | "default" | "standout"; heading?: Child; children?: Child }> = ({ id, kind = "understated", heading, children }) => (
  <div id={`main_${id}`} class={`panel panel-${kind}`}>
    {heading ? (
      <div class="panel-heading">
        <h2>{heading}</h2>
      </div>
    ) : null}
    <div class="panel-body">{children}</div>
  </div>
);

/* ------------------------------------------------------------------ */
/* Buttons                                                             */
/* ------------------------------------------------------------------ */

/** `<input type="submit" name="ctl00$main$cmdNext" value="Next" id="main_cmdNext" class="button mb20">` */
export const Button: FC<{ id: string; text: string; auto?: boolean; class?: string }> = ({ id, text, auto, class: cls }) => (
  <input
    type="submit"
    name={commandName(id)}
    value={text}
    onclick="javascript:return DisableMulticlick();"
    id={`main_${id}`}
    class={["button mb20", auto ? "button-width-auto" : "", cls ?? ""].filter(Boolean).join(" ")}
  />
);

/** A link that posts the form: `<a id="main_lnkX" href="javascript:__doPostBack('ctl00$main$lnkX','')">`. */
export const LinkButton: FC<{ id: string; argument?: string; class?: string; children?: Child }> = ({ id, argument, class: cls, children }) => (
  <a id={`main_${id}`} class={cls} href={postBackHref(commandName(id), argument)}>
    {children}
  </a>
);

/** A link to a page outside the application. It opens the "Confirm Navigation" dialog first. */
export const ExternalLink: FC<{ url: string; underlined?: boolean; children?: Child }> = ({ url, underlined, children }) => (
  <a href={`javascript:OpenUrlInNewWindow('${url}','','');`} class={underlined ? "dont-break-out underlined" : "dont-break-out"}>
    {children}
  </a>
);

/** A button row in three parts, as under every application page: left, centre, right. */
export const ButtonBar: FC<{ left?: Child; center?: Child; right?: Child }> = ({ left, center, right }) => (
  <div class="row form-group btn-row-wizard">
    <div class="col-xxs-12 col-xs-12 col-sm-3 col-md-3 col-lg-3 btn-group-left">{left}</div>
    <div class="col-xxs-12 col-xs-12 col-sm-6 col-md-6 col-lg-6 btn-group-center">{center}</div>
    <div class="col-xxs-12 col-xs-12 col-sm-3 col-md-3 col-lg-3 btn-group-right">{right}</div>
  </div>
);

/**
 * The wizard button row: Back on the left, Cancel and Save as Draft in the middle,
 * Next on the right. Application Instructions has only Back and Next, and there
 * Back sits in the middle (`backCenter`).
 */
export const WizardButtons: FC<{
  back?: boolean;
  next?: string;
  backLabel?: string;
  draft?: boolean;
  cancel?: boolean;
  backCenter?: boolean;
}> = ({ back = true, next = "Next", backLabel = "Back", draft = true, cancel = true, backCenter = false }) => {
  const backButton = back ? <Button id="cmdBack" text={backLabel} /> : null;
  return (
    <ButtonBar
      left={backCenter ? null : backButton}
      center={
        <>
          {backCenter ? backButton : null}
          {cancel ? <Button id="cmdCancel" text="Cancel" /> : null}
          {draft ? <Button id="cmdSaveAsDraft" text="Save as Draft" /> : null}
        </>
      }
      right={<Button id={next === "Submit" ? "cmdSubmit" : "cmdNext"} text={next} />}
    />
  );
};

/** A row of buttons or button-like links. */
export const ButtonRow: FC<{ align?: "left" | "center" | "right"; children?: Child }> = ({ align = "left", children }) => (
  <div class={`btn-group-${align} m-t-16`}>{children}</div>
);

/* ------------------------------------------------------------------ */
/* Fields                                                              */
/* ------------------------------------------------------------------ */

function str(values: Values, name: string): string {
  const v = values[name];
  return Array.isArray(v) ? (v[0] ?? "") : (v ?? "");
}

/** `field=value`, or `field=a|b`: draw this question only when another answer on the page has one of these values. */
function shown(when: string | undefined, values: Values): boolean {
  if (!when) return true;
  const [field = "", want = ""] = when.split("=");
  const v = values[field];
  const have = Array.isArray(v) ? v : [v ?? ""];
  return want.split("|").some((w) => have.includes(w));
}

/** Script a control runs when changing it must redraw the page. */
const postBackOnChange = (name: string) => `javascript:setTimeout('__doPostBack(\\'${name}\\',\\'\\')', 0)`;

interface QuestionProps {
  name: string;
  label: Child;
  hint?: Child;
  required?: boolean;
  errors: Errors;
  when?: string;
  values?: Values;
  /** Id of the control the label points at. Leave out for groups. */
  for?: string;
  /** Put the label above the control, not beside it. */
  stacked?: boolean;
  /** Put the label and the control side by side at the left edge, as on Medical Authorization. */
  beside?: boolean;
  children?: Child;
}

/** One labelled row of a form: label and help text on the left, the part on the right. */
export const Question: FC<QuestionProps> = (p) => {
  const form = useContext(FormName);
  if (p.values && !shown(p.when, p.values)) return null;
  const part = `main_${form}_prt${upperFirst(p.name)}`;
  const label = (
    <span title="" id={`main_${form}_lbl${upperFirst(p.name)}`}>
      {p.required ? <Req /> : null}
      {p.label}
    </span>
  );
  if (p.beside) {
    return (
      <div class={p.errors[p.name] ? "row form-group has-error" : "row form-group"}>
        <div class={`${FULL} form-inline-row`}>
          {p.for ? <label for={p.for}>{label}</label> : <span class="label-text">{label}</span>}{" "}
          <span id={part} showerrorindicator="true">
            {p.children}
          </span>
        </div>
      </div>
    );
  }
  return (
    <div class={p.errors[p.name] ? "row form-group has-error" : "row form-group"}>
      <div class={p.stacked ? `${FULL} form-label` : `${HALF} form-label text-right-md`}>
        {p.for ? <label for={p.for}>{label}</label> : <span class="label-text">{label}</span>}
        {p.hint ? (
          <p class="help-text">
            <span title="" id={`main_${form}_lbl${upperFirst(p.name)}Help`}>
              {p.hint}
            </span>
          </p>
        ) : null}
      </div>
      <div class={p.stacked ? `${FULL} form-control-col` : `${HALF} form-control-col`}>
        <span id={part} showerrorindicator="true">
          {p.children}
        </span>
      </div>
    </div>
  );
};

interface FieldProps {
  name: string;
  label: Child;
  hint?: Child;
  required?: boolean;
  values: Values;
  errors: Errors;
  when?: string;
  /** Changing this answer redraws the page (it brings up or takes away a follow-up question). */
  postBack?: boolean;
  stacked?: boolean;
  beside?: boolean;
}

export const TextQ: FC<
  FieldProps & {
    placeholder?: string;
    maxlength?: number;
    size?: "short" | "tiny" | "medium";
    type?: string;
    autocomplete?: string;
    /** Draw the box greyed out. A disabled box posts nothing, so the page must not expect a value from it. */
    disabled?: boolean;
  }
> = (p) => {
  const form = useContext(FormName);
  const name = controlName(form, p.name, "txt");
  return (
    <Question {...p} for={clientId(name)}>
      <input
        name={name}
        type={p.type ?? "text"}
        value={str(p.values, p.name)}
        maxlength={p.maxlength}
        id={clientId(name)}
        disabled={p.disabled ? true : undefined}
        class={[p.disabled ? "aspNetDisabled" : "", "form-control", p.size ? `input-${p.size}` : ""].filter(Boolean).join(" ")}
        placeholder={p.placeholder}
        autocomplete={p.autocomplete}
        aria-required={p.required ? "true" : undefined}
        aria-invalid={p.errors[p.name] ? "true" : undefined}
      />
    </Question>
  );
};

export const TextAreaQ: FC<FieldProps & { maxlength?: number; rows?: number }> = (p) => {
  const form = useContext(FormName);
  const name = controlName(form, p.name, "txt");
  return (
    <Question {...p} for={clientId(name)}>
      <textarea name={name} rows={p.rows ?? 4} cols={20} maxlength={p.maxlength} id={clientId(name)} class="form-control" aria-required={p.required ? "true" : undefined}>
        {str(p.values, p.name)}
      </textarea>
    </Question>
  );
};

export const DateQ: FC<FieldProps> = (p) => <TextQ {...p} placeholder="(MMDDYYYY)" maxlength={10} size="short" />;

export const RadioQ: FC<FieldProps & { options: readonly Option[]; inline?: boolean; below?: boolean }> = (p) => {
  const form = useContext(FormName);
  const name = controlName(form, p.name, "rbl");
  const id = clientId(name);
  const value = str(p.values, p.name);
  return (
    <Question {...p}>
      <span id={id} class={["radio-list", p.inline ? "radio-list-inline" : "", p.below ? "radio-list-below" : ""].filter(Boolean).join(" ")} role="radiogroup" aria-labelledby={`main_${form}_lbl${upperFirst(p.name)}`}>
        {p.options.map(([v, text], i) => (
          <span class="radio-item">
            <input id={`${id}_${i}`} type="radio" name={name} value={v} checked={value === v} onclick={p.postBack && value !== v ? postBackOnChange(`${name}$${i}`) : undefined} />
            <label for={`${id}_${i}`}>{text}</label>
          </span>
        ))}
      </span>
    </Question>
  );
};

const YES_NO: readonly Option[] = [
  ["Y", "Yes"],
  ["N", "No"],
];

export const YesNoQ: FC<FieldProps> = (p) => <RadioQ {...p} options={YES_NO} inline />;

export const SelectQ: FC<FieldProps & { options: readonly Option[]; placeholder?: string | null; size?: "short" | "tiny" | "medium" }> = (p) => {
  const form = useContext(FormName);
  const name = controlName(form, p.name, "ddl");
  const value = str(p.values, p.name);
  const placeholder = p.placeholder === undefined ? "Select" : p.placeholder;
  return (
    <Question {...p} for={clientId(name)}>
      <select
        name={name}
        id={clientId(name)}
        class={["form-control", p.size ? `input-${p.size}` : ""].filter(Boolean).join(" ")}
        onchange={p.postBack ? postBackOnChange(name) : undefined}
        aria-required={p.required ? "true" : undefined}
      >
        {placeholder === null ? null : <option value="">{placeholder}</option>}
        {p.options.map(([v, text]) => (
          <option value={v} selected={value === v}>
            {text}
          </option>
        ))}
      </select>
    </Question>
  );
};

/** One checkbox with its sentence beside it. */
export const CheckQ: FC<{ name: string; required?: boolean; values: Values; errors: Errors; postBack?: boolean; children?: Child }> = ({ name, required, values, errors, postBack, children }) => {
  const form = useContext(FormName);
  const control = controlName(form, name, "chk");
  const value = str(values, name);
  const on = value === "on" || value === "true";
  return (
    <div class={errors[name] ? "row form-group has-error" : "row form-group"}>
      <div class={`${FULL} checkbox-row`}>
        <span id={`main_${form}_prt${upperFirst(name)}`} showerrorindicator="true">
          {required ? <Req /> : null}
          <input id={clientId(control)} type="checkbox" name={control} checked={on} onclick={postBack ? postBackOnChange(control) : undefined} />
          <label for={clientId(control)}>{children}</label>
        </span>
      </div>
    </div>
  );
};

/** A list of checkboxes that post as one field. */
export const CheckGroup: FC<{ name: string; options: readonly Option[]; values: Values; postBack?: boolean }> = ({ name, options, values, postBack }) => {
  const form = useContext(FormName);
  const control = controlName(form, name, "cbl");
  const v = values[name];
  const selected = new Set(Array.isArray(v) ? v : v ? [v] : []);
  return (
    <span id={clientId(control)} class="checkbox-list">
      {options.map(([value, text], i) => (
        <span class="checkbox-item">
          <input
            id={`${clientId(control)}_${i}`}
            type="checkbox"
            name={`${control}$${i}`}
            value={value}
            checked={selected.has(value)}
            onclick={postBack ? postBackOnChange(`${control}$${i}`) : undefined}
          />
          <label for={`${clientId(control)}_${i}`}>{text}</label>
        </span>
      ))}
    </span>
  );
};

/** Read-only label and value pairs, two to a row, as on "Section 1 - Personal Information". */
export const Kv: FC<{ id?: string; single?: boolean; rows: ReadonlyArray<readonly [label: string, value: Child] | null> }> = ({ id = "Info", single, rows }) => {
  const key = (label: string) => label.replace(/[^A-Za-z0-9]+/g, "");
  // A null entry leaves its half of the row empty.
  const pairs: Array<Array<readonly [string, Child] | null>> = [];
  const per = single ? 1 : 2;
  for (let i = 0; i < rows.length; i += per) pairs.push(rows.slice(i, i + per));
  const labelCol = single ? `${HALF} form-label text-right-md` : "col-xxs-12 col-xs-12 col-sm-6 col-md-3 col-lg-3 form-label text-right-md";
  const valueCol = single ? `${HALF} form-value` : "col-xxs-12 col-xs-12 col-sm-6 col-md-3 col-lg-3 form-value";
  return (
    <div class="readonly-form">
      {pairs.map((pair) => (
        <div class="row form-group">
          {pair.map((cell) => {
            if (!cell) return null;
            const [label, value] = cell;
            return (
            <>
              <div class={labelCol}>
                <span title="" id={`main_lbl${id}${key(label)}`} class="label-text">
                  {label}:
                </span>
              </div>
              <div class={valueCol}>
                <span title="" id={`main_lbl${id}${key(label)}Value`}>
                  {value}
                </span>
              </div>
            </>
            );
          })}
        </div>
      ))}
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Grids                                                               */
/* ------------------------------------------------------------------ */

export interface GridColumn<T> {
  /** Text, or a link when the column sorts. */
  header: Child;
  cell(row: T, index: number): Child;
}

/** A data table: `<div><table class="table" id="main_gvX">` with a header row and `Grid*` row classes. */
export function Grid<T>({ id, columns, rows, empty }: { id: string; columns: ReadonlyArray<GridColumn<T>>; rows: readonly T[]; empty?: string }) {
  return (
    <div class="table-responsive">
      <table class="table table-striped grid-view" cellspacing="0" rules="all" border={1} id={`main_${id}`} style="border-collapse:collapse;">
        <tbody>
          <tr class="GridHeader">
            {columns.map((col) => (
              <th scope="col">{col.header}</th>
            ))}
          </tr>
          {rows.length === 0 ? (
            <tr class="GridEmptyRow">
              <td colspan={columns.length}>{empty ?? ""}</td>
            </tr>
          ) : (
            rows.map((row, i) => (
              <tr class={i % 2 ? "GridAlternatingRow" : "GridRow"}>
                {columns.map((col) => (
                  <td>{col.cell(row, i)}</td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

/** A link in a grid row that posts `Command$rowIndex` to the grid, as a GridView command does. */
export const GridCommand: FC<{ grid: string; command: string; index: number; children?: Child }> = ({ grid, command, index, children }) => (
  <a href={postBackHref(commandName(grid), `${command}$${index}`)}>{children}</a>
);

/* ------------------------------------------------------------------ */
/* Step bar                                                            */
/* ------------------------------------------------------------------ */

export interface StepDef {
  key: string;
  label: string;
}

export const Steps: FC<{ steps: readonly StepDef[]; current: number; style?: "count" | "sentence" }> = ({ steps, current, style = "count" }) => (
  <>
    <div id="main_ucProcessBar_pnlProcessBar" class="processbar">
      <ol class="processbar-steps">
        {steps.map((step, i) => {
          const n = i + 1;
          const cls = n === current ? "processbar-step active" : n < current ? "processbar-step completed" : "processbar-step";
          return (
            <li class={cls} aria-current={n === current ? "step" : undefined}>
              <span class="processbar-number" aria-hidden="true">
                {n < current ? <span class="ca-gov-icon-check-mark"></span> : n}
              </span>
              <span class="processbar-text">
                {n < current ? <span class="sr-only">Completed: </span> : null}
                <span title="" id={`main_ucProcessBar_lblStep${n}`}>
                  {step.label}
                </span>
              </span>
            </li>
          );
        })}
      </ol>
    </div>
    <p class="processbar-status">
      <span title="" id="main_ucProcessBar_lblCurrentStep">
        {style === "count" ? `Step ${current} of ${steps.length}` : `You are currently on Step ${current} ${steps[current - 1]?.label ?? ""}`}
      </span>
    </p>
  </>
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

/** A label with a value that cannot be changed, laid out like a field row. */
export const ReadOnlyQ: FC<{ name: string; label: Child; children?: Child }> = ({ name, label, children }) => {
  const form = useContext(FormName);
  return (
    <div class="row form-group">
      <div class={`${HALF} form-label text-right-md`}>
        <span class="label-text">
          <span title="" id={`main_${form}_lbl${upperFirst(name)}`}>
            {label}
          </span>
        </span>
      </div>
      <div class={`${HALF} form-control-col form-value`}>
        <span title="" id={`main_${form}_lbl${upperFirst(name)}Value`}>
          {children}
        </span>
      </div>
    </div>
  );
};

/** A text box that hides what is typed, with a Show / Hide button beside it. */
export const SecretQ: FC<FieldProps & { maxlength?: number }> = (p) => {
  const form = useContext(FormName);
  const name = controlName(form, p.name, "txt");
  const id = clientId(name);
  return (
    <Question {...p} for={id}>
      <input name={name} type="password" value={str(p.values, p.name)} maxlength={p.maxlength} id={id} class="form-control input-medium" autocomplete="off" aria-required={p.required ? "true" : undefined} />{" "}
      <input type="button" value="Show" id={`${id}_cmdShow`} class="button button-width-auto" onclick={`javascript:return ToggleSecret('${id}', this);`} />
    </Question>
  );
};

/** A text box with a button beside it, as on Employer Search. */
export const TextWithButtonQ: FC<FieldProps & { maxlength?: number; button: { id: string; text: string } }> = (p) => {
  const form = useContext(FormName);
  const name = controlName(form, p.name, "txt");
  return (
    <Question {...p} for={clientId(name)} stacked>
      <input name={name} type="text" value={str(p.values, p.name)} maxlength={p.maxlength} id={clientId(name)} class="form-control input-medium" aria-required={p.required ? "true" : undefined} />
      <div class="btn-group-left m-t-16">
        <Button id={p.button.id} text={p.button.text} />
      </div>
    </Question>
  );
};

/**
 * A file to upload: a box that names the chosen file with a Browse button
 * joined to its right. The page's form must be `multipart`. The file input
 * sits out of sight; the Browse label opens it.
 */
export const FileQ: FC<{ name: string; label: Child; required?: boolean; errors: Errors }> = (p) => {
  const form = useContext(FormName);
  const name = controlName(form, p.name, "ful");
  const id = clientId(name);
  return (
    <Question {...p} for={id}>
      <span class="file-upload">
        <input type="text" id={`${id}_txtFileName`} class="form-control file-upload-name" value="" placeholder="No file chosen" readonly tabindex={-1} aria-hidden="true" />
        <label for={id} class="file-upload-browse">
          Browse
        </label>
        <input
          type="file"
          name={name}
          id={id}
          class="file-upload-input"
          aria-required={p.required ? "true" : undefined}
          aria-invalid={p.errors[p.name] ? "true" : undefined}
          onchange={`javascript:document.getElementById('${id}_txtFileName').value = this.files.length ? this.files[0].name : '';`}
        />
      </span>
    </Question>
  );
};

/** Radio buttons whose labels carry a bold title and a line of text, as on Benefit Payment Options. */
export const DescribedRadioQ: FC<FieldProps & { options: ReadonlyArray<readonly [value: string, title: string, text: string]> }> = (p) => {
  const form = useContext(FormName);
  const name = controlName(form, p.name, "rbl");
  const id = clientId(name);
  const value = str(p.values, p.name);
  return (
    <Question {...p} stacked>
      <span id={id} class="radio-list radio-list-described" role="radiogroup" aria-labelledby={`main_${form}_lbl${upperFirst(p.name)}`}>
        {p.options.map(([v, title, text], i) => (
          <span class="radio-item">
            <input id={`${id}_${i}`} type="radio" name={name} value={v} checked={value === v} onclick={p.postBack && value !== v ? postBackOnChange(`${name}$${i}`) : undefined} />
            <label for={`${id}_${i}`}>
              <strong>{title}</strong>
              <br />
              {text}
            </label>
          </span>
        ))}
      </span>
    </Question>
  );
};

/** A phone number with its extension on the same line and, when asked for, an "international number" tick box under them (Employer Details). */
export const PhoneExtQ: FC<{
  name: string;
  ext: string;
  international?: string;
  label: Child;
  required?: boolean;
  values: Values;
  errors: Errors;
  maxlength?: number;
}> = (p) => {
  const form = useContext(FormName);
  const phone = controlName(form, p.name, "txt");
  const ext = controlName(form, p.ext, "txt");
  const intl = p.international ? controlName(form, p.international, "chk") : undefined;
  const on = p.international ? ["on", "true"].includes(str(p.values, p.international)) : false;
  const bad = p.errors[p.name] || p.errors[p.ext];
  return (
    <div class={bad ? "row form-group phone-row has-error" : "row form-group phone-row"}>
      <div class={`${HALF} form-label text-right-md`}>
        <label for={clientId(phone)}>
          <span title="" id={`main_${form}_lbl${upperFirst(p.name)}`}>
            {p.required ? <Req /> : null}
            {p.label}
          </span>
        </label>
      </div>
      <div class={`${HALF} form-control-col`}>
        <span id={`main_${form}_prt${upperFirst(p.name)}`} showerrorindicator="true">
          <input name={phone} type="text" value={str(p.values, p.name)} maxlength={p.maxlength ?? 10} id={clientId(phone)} class="form-control input-phone" placeholder="(No dashes or spaces)" />
        </span>
        <label for={clientId(ext)} class="inline-label">
          <span title="" id={`main_${form}_lbl${upperFirst(p.ext)}`}>
            Extension
          </span>
        </label>
        <span id={`main_${form}_prt${upperFirst(p.ext)}`} showerrorindicator="true">
          <input name={ext} type="text" value={str(p.values, p.ext)} maxlength={6} id={clientId(ext)} class="form-control input-ext" />
        </span>
        {intl ? (
          <div class="checkbox-row">
            <span id={`main_${form}_prt${upperFirst(p.international!)}`} showerrorindicator="true">
              <input id={clientId(intl)} type="checkbox" name={intl} checked={on} />
              <label for={clientId(intl)}>This is an international number.</label>
            </span>
          </div>
        ) : null}
      </div>
    </div>
  );
};

const QUARTER = "col-xxs-12 col-xs-12 col-sm-6 col-md-3 col-lg-3";

/** A row that holds two `TextCell`s side by side, as in Section 2 of Personal Information. */
export const CellRow: FC<{ children?: Child }> = ({ children }) => <div class="row form-group">{children}</div>;

/** A text box that takes half a row: label in one quarter, box in the next. */
export const TextCell: FC<{ name: string; label: Child; required?: boolean; values: Values; errors: Errors; maxlength?: number; size?: "short" | "tiny" | "medium" }> = (p) => {
  const form = useContext(FormName);
  const name = controlName(form, p.name, "txt");
  return (
    <>
      <div class={`${QUARTER} form-label text-right-md${p.errors[p.name] ? " has-error" : ""}`}>
        <label for={clientId(name)}>
          <span title="" id={`main_${form}_lbl${upperFirst(p.name)}`}>
            {p.required ? <Req /> : null}
            {p.label}
          </span>
        </label>
      </div>
      <div class={`${QUARTER} form-control-col${p.errors[p.name] ? " has-error" : ""}`}>
        <span id={`main_${form}_prt${upperFirst(p.name)}`} showerrorindicator="true">
          <input name={name} type="text" value={str(p.values, p.name)} maxlength={p.maxlength} id={clientId(name)} class={["form-control", p.size ? `input-${p.size}` : ""].filter(Boolean).join(" ")} />
        </span>
      </div>
    </>
  );
};

/* ------------------------------------------------------------------ */
/* Paid Family Leave forms                                             */
/* ------------------------------------------------------------------ */

/** A label and a value that cannot be changed, taking half a row beside a `TextCell` or `DateCell` (Verify Your Personal Information). */
export const ReadOnlyCell: FC<{ name: string; label: Child; children?: Child }> = ({ name, label, children }) => {
  const form = useContext(FormName);
  return (
    <>
      <div class={`${QUARTER} form-label text-right-md`}>
        <span title="" id={`main_${form}_lbl${upperFirst(name)}`} class="label-text">
          {label}
        </span>
      </div>
      <div class={`${QUARTER} form-value`}>
        <span title="" id={`main_${form}_lbl${upperFirst(name)}Value`}>
          {children}
        </span>
      </div>
    </>
  );
};

/** A date box that takes half a row, as in Section 2 of DI Claim Information. */
export const DateCell: FC<{ name: string; label: Child; required?: boolean; values: Values; errors: Errors }> = (p) => {
  const form = useContext(FormName);
  const name = controlName(form, p.name, "txt");
  return (
    <>
      <div class={`${QUARTER} form-label text-right-md${p.errors[p.name] ? " has-error" : ""}`}>
        <label for={clientId(name)}>
          <span title="" id={`main_${form}_lbl${upperFirst(p.name)}`}>
            {p.required ? <Req /> : null}
            {p.label}
          </span>
        </label>
      </div>
      <div class={`${QUARTER} form-control-col${p.errors[p.name] ? " has-error" : ""}`}>
        <span id={`main_${form}_prt${upperFirst(p.name)}`} showerrorindicator="true">
          <input
            name={name}
            type="text"
            value={str(p.values, p.name)}
            maxlength={10}
            id={clientId(name)}
            class="form-control input-short"
            placeholder="(MMDDYYYY)"
            aria-required={p.required ? "true" : undefined}
            aria-invalid={p.errors[p.name] ? "true" : undefined}
          />
        </span>
      </div>
    </>
  );
};

/**
 * A phone number with its extension on the same line, worded by the page. The
 * Paid Family Leave forms call the extension "Ext:" and word the international
 * tick box their own way, which `PhoneExtQ` does not allow.
 */
export const PhoneLineQ: FC<{
  name: string;
  label: Child;
  ext: string;
  extLabel: Child;
  international?: { name: string; label: Child };
  required?: boolean;
  values: Values;
  errors: Errors;
  maxlength?: number;
}> = (p) => {
  const form = useContext(FormName);
  const phone = controlName(form, p.name, "txt");
  const ext = controlName(form, p.ext, "txt");
  const intl = p.international ? controlName(form, p.international.name, "chk") : undefined;
  const on = p.international ? ["on", "true"].includes(str(p.values, p.international.name)) : false;
  const bad = p.errors[p.name] || p.errors[p.ext];
  return (
    <div class={bad ? "row form-group has-error" : "row form-group"}>
      <div class={`${HALF} form-label text-right-md`}>
        <label for={clientId(phone)}>
          <span title="" id={`main_${form}_lbl${upperFirst(p.name)}`}>
            {p.required ? <Req /> : null}
            {p.label}
          </span>
        </label>
      </div>
      <div class={`${HALF} form-control-col`}>
        <span id={`main_${form}_prt${upperFirst(p.name)}`} showerrorindicator="true">
          <input name={phone} type="text" value={str(p.values, p.name)} maxlength={p.maxlength ?? 10} id={clientId(phone)} class="form-control input-phone" placeholder="(No dashes or spaces)" />
        </span>
        <label for={clientId(ext)} class="inline-label">
          <span title="" id={`main_${form}_lbl${upperFirst(p.ext)}`}>
            {p.extLabel}
          </span>
        </label>
        <span id={`main_${form}_prt${upperFirst(p.ext)}`} showerrorindicator="true">
          <input name={ext} type="text" value={str(p.values, p.ext)} maxlength={6} id={clientId(ext)} class="form-control input-ext" />
        </span>
        {intl && p.international ? (
          <div class="checkbox-row">
            <span id={`main_${form}_prt${upperFirst(p.international.name)}`} showerrorindicator="true">
              <input id={clientId(intl)} type="checkbox" name={intl} checked={on} />
              <label for={clientId(intl)}>{p.international.label}</label>
            </span>
          </div>
        ) : null}
      </div>
    </div>
  );
};

/** A row of outlined boxes side by side, as the two ways to send proof on the bonding Confirmation page. */
export const InfoBoxRow: FC<{ children?: Child }> = ({ children }) => <div class="row info-box-row">{children}</div>;

/** One box of an `InfoBoxRow`: a bold heading with centred text under it. */
export const InfoBox: FC<{ id: string; heading: string; children?: Child }> = ({ id, heading, children }) => (
  <div class={`${HALF} info-box-col`}>
    <div id={`main_${id}`} class="info-box">
      <p>
        <strong>{heading}</strong>
      </p>
      {children}
    </div>
  </div>
);

/**
 * A US ZIP code in two boxes: the five digits, then the four of ZIP+4. The
 * Paid Family Leave address forms draw it this way. The second box is its own
 * field (`plus4`).
 */
export const ZipQ: FC<{ name: string; plus4: string; label: Child; required?: boolean; values: Values; errors: Errors; when?: string }> = (p) => {
  const form = useContext(FormName);
  const zip = controlName(form, p.name, "txt");
  const plus4 = controlName(form, p.plus4, "txt");
  return (
    <Question name={p.name} label={p.label} required={p.required} errors={p.errors} when={p.when} values={p.values} for={clientId(zip)}>
      <input
        name={zip}
        type="text"
        value={str(p.values, p.name)}
        maxlength={5}
        id={clientId(zip)}
        class="form-control input-zip5"
        aria-required={p.required ? "true" : undefined}
        aria-invalid={p.errors[p.name] ? "true" : undefined}
      />
      <input name={plus4} type="text" value={str(p.values, p.plus4)} maxlength={4} id={clientId(plus4)} class="form-control input-zip4" title="ZIP+4" />
    </Question>
  );
};

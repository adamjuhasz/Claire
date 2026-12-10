/**
 * The myEDD client app: real Lightning Web Components (compiled from
 * myedd-app/modules by myedd-app/build.mjs), served the way the live site serves
 * them. The page is a thin host shell that mounts a root component; the component
 * renders in the browser and talks to this backend over /myedd/apex, the same
 * method names the live components call.
 *
 * This replaces the server-rendered myEDD auth pages. SDI Online (/sdio) stays
 * server-rendered, which matches the real site (ASP.NET WebForms).
 */
import { readFileSync } from "node:fs";
import { Hono } from "hono";
import type { Ctx, SiteEnv } from "../http/context.ts";
import { accountByEmail } from "../domain/claims.ts";
import { SECURITY_QUESTIONS } from "../domain/catalog.ts";
import type { MyEddAccount, VerificationMethod } from "../domain/types.ts";
import { IMAGES } from "../public/images.ts";
import { codeProblem, encodeEmail, maskEmail, maskPhone, MAX_PASSWORD_TRIES, MYEDD, passwordProblem, sendCode, sendConfirmEmail, validEmail } from "./myedd.tsx";

const HOUR = 60 * 60 * 1000;
const file = (name: string) => readFileSync(new URL(`../public/myedd/${name}`, import.meta.url));
const read = (name: string) => file(name).toString("utf8");
const bytes = (name: string): ArrayBuffer => {
  const b = file(name);
  const copy = new ArrayBuffer(b.byteLength);
  new Uint8Array(copy).set(b);
  return copy;
};

/** The web fonts the live page asks Google for, in one request. */
const GOOGLE_FONTS =
  "https://fonts.googleapis.com/css2?family=Montserrat:ital,wght@0,100..900;1,100..900&amp;family=Noto+Sans+Armenian:wght@100..900&amp;family=Noto+Sans+KR:wght@100..900&amp;family=Noto+Sans+SC:wght@100..900&amp;family=Noto+Sans+TC:wght@100..900&amp;family=Roboto+Flex:opsz,wght,XOPQ,XTRA,YOPQ,YTDE,YTFI,YTLC,YTUC@8..144,100..1000,96,468,79,-203,738,514,712&amp;family=Roboto:ital,wght@0,100..900;1,100..900&amp;display=swap";

const SIM_BANNER =
  "Simulation for testing software agents. This is not the Employment Development Department. Do not enter real personal information.";

/** The host page: head links, sim banner, mount point, config, and the bundle. */
/**
 * What changes from page to page in the Experience Cloud shell: the name the site
 * announces for the route, and the four builder item ids on the layout wrappers.
 * The registration ids are read off the real page. The live login page has not been
 * captured with its shell, so its ids are stand-ins of the same shape; so are those of every page but registration.
 */
type Shell = { page: string; name: string; items: [string, string, string, string] };

const SHELLS = {
  login: {
    page: "login",
    name: "Login",
    items: ["3f0c1a52-7d94-4e1b-9c36-5a8e2b7d4f10", "a41e9b6c-2f58-4d03-8b7a-c95d1e3f6a24", "6b2d8f41-e0a7-4c95-a318-7f4c2e9b5d63", "d97a3c1e-584b-4f26-b0e9-1c6a8d2f7b45"],
  },
  challenge: {
    page: "scpmfachallenge",
    name: "scpMFAChallenge",
    items: ["5c8e2a71-b3d4-4f69-8a10-e7d2c94b6f35", "f02b7d9e-6a13-4c58-9e74-3b1d8a5c2e60", "91d4e6b8-2c7f-4a05-b3e9-6f8a1c4d7b22", "c36a9f15-8e42-4d7b-a051-2d9e7b3c8f46"],
  },
  locked: {
    page: "scpaccountlocked",
    name: "scpAccountLocked",
    items: ["27e4b9d1-5a6c-4f83-9d02-b8c1e7a3f594", "8d1f3a6b-c902-4e75-a4b8-5e2d9c7f1a36", "e5a92c74-1b3d-4860-8f17-a9d4b6e2c053", "4b7c0e92-d6a1-4f35-b28e-3c9f5a1d7e68"],
  },
  timeout: {
    page: "scpsessiontimeout",
    name: "Session Timeout",
    items: ["a9c3e5f7-2b4d-4816-9e0a-7d5b3f1c8e24", "1e6b8d0f-4a2c-4975-b3e1-9c7a5d3f2b46", "73d5f9b1-8c0e-4a62-a4d6-2e8b0c6f4a91", "c0f2a4e6-9d7b-4531-8b5f-6a1e3c9d7b02"],
  },
  unknownError: {
    page: "unknown-error",
    name: "Unknown Error",
    items: ["5f1d7b93-e2a4-4c06-b8d0-4a6e2c8f0b17", "b3a5c7e9-0f1d-4284-9a6c-8e4b2d0f6a39", "2d8f4b6a-7c1e-4950-a3f5-1b9d7e5c3a84", "96e0c2a4-3b5d-4f17-8c9e-5d7f1a3b9c60"],
  },
  question: {
    page: "securityquestion",
    name: "securityQuestion",
    items: ["7a2c4e68-1b3d-4f50-9a7c-e1d3b5f7092a", "d4f6a8c0-5e7b-4192-b3d5-0c2e4a6f8b1d", "18b0d2f4-9a6c-4e38-8f1a-3b5d7f9c1e40", "e6c8a0b2-3d5f-4714-a9b1-7d9f1b3c5e62"],
  },
  enroll: {
    page: "enrollmfa",
    name: "enrollMFA",
    items: ["3c5e7a90-b2d4-4f61-8c3e-5a7b9d1f3084", "9f1b3d5c-7e0a-4826-b4d6-f8a0c2e4b6a7", "50a2c4e6-d8f1-4b39-a5c7-1e3f5b7d9c20", "b7d9f1a3-4c6e-4805-9e2a-6c8e0a2b4d43"],
  },
  registration: {
    page: "scpregistration",
    name: "scpRegistration",
    items: ["dda60b3d-e88c-49f2-ab2e-b3bcf1932d43", "b84351cc-954a-437a-b1e1-690b46e3534b", "8292dfee-09e4-4959-b663-2b961b2a291f", "6962e7fd-d312-471e-8112-74d4da3d0d20"],
  },
} satisfies Record<string, Shell>;

/**
 * The page a myEDD route serves: the Experience Cloud (Aura) shell around one
 * Lightning root component. The wrappers, their classes and their order are the
 * live site's; the root component is mounted in the inner `.ui-widget` by app.js.
 * The simulation banner is the gym's own and sits first in the body.
 */
function host(root: string, route: string, shell: Shell, lang = "en_US"): string {
  const [content, widget, region, inner] = shell.items;
  const reload = `${shell.page}?nocache=${encodeURIComponent(`/myedd/s/${shell.page}?language=${lang}`)}`;
  return `<!doctype html>
<html lang="en-US" dir="ltr" class="flexbox slds-no-wcag gate-restore-wcag-contrast">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>myEDD</title>
<link rel="shortcut icon" href="/resource/EDDFavicon" type="image/svg+xml">
<link rel="stylesheet" href="/sfsites/c/resource/ca_web_library/css/cagov.core.css">
<link rel="stylesheet" href="/sfsites/c/resource/ca_web_library/css/colorscheme-oceanside.css">
<link rel="stylesheet" href="/sfsites/c/resource/edd_fonts/source_sans_pro.css">
<link rel="stylesheet" href="/sfsites/c/resource/edd_fonts/bree_serif.css">
<link rel="stylesheet" href="/sfsites/c/resource/edd_fonts/public_sans.css">
<link rel="stylesheet" href="${GOOGLE_FONTS}">
<link rel="stylesheet" href="/myedd/static/site/head-1.css">
<link rel="stylesheet" href="/myedd/static/site/siteforce-app.css">
<link rel="stylesheet" id="siteforce_fontStyleSheet" href="/myedd/static/site/siteforce-fonts.css" type="text/css">
<style id="themeCSS"></style>
<link rel="stylesheet" href="/myedd/static/site/head-2.css">
<style type="text/css" id="hoverPrototypeStyle"></style>
<link rel="stylesheet" href="/myedd/static/gym.css" data-gym="style">
</head>
<body class="null comm-page-${route}">
<div data-gym="simulation-banner" class="gym-sim-banner">${SIM_BANNER}</div>
<div class="auraMsgBox auraLoadingBox" id="auraLoadingBox"><div class="logo"></div><div class="spinner"></div><span>Loading</span></div>
<div class="" id="auraErrorMask"><div role="dialog" aria-labelledby="auraErrorTitle" aria-describedby="auraErrorMessage" aria-modal="true" class="auraErrorBox" id="auraError"><span><a role="button" href="#" id="dismissError" title="Cancel and close" class="close" aria-label="Cancel and close"><span aria-hidden="true">&times;</span></a><span id="auraErrorTitle">Sorry to interrupt</span></span><div id="auraErrorMessage">CSS Error</div><div id="auraErrorStack"></div><div class="auraErrorFooter"><a role="button" href="${reload}" id="auraErrorReload">Refresh</a></div></div></div>
<script>window.__MYEDD=${JSON.stringify({ root, route, language: lang })};</script>
<siteforce-record-api-refresh-handler data-data-rendering-service-uid="38" data-aura-rendered-by="106:0"></siteforce-record-api-refresh-handler>
<div id="CustomerPortalTemplate" data-aura-rendered-by="303:0" class="siteforceCptBody" data-aura-class="siteforceCptBody"><a data-aura-rendered-by="308:0" href="javascript:void(0);" class="forceSkipLink" data-aura-class="forceSkipLink">Skip to Navigation</a><a data-aura-rendered-by="313:0" href="javascript:void(0);" class="forceSkipLink" data-aura-class="forceSkipLink">Skip to Main Content</a><div role="main" tabindex="-1" style="max-width: none; padding-inline: 0px;" class="cCenterPanel" data-aura-rendered-by="316:0"><div data-aura-rendered-by="384:0" class="siteforceDynamicLayout siteforceContentArea" data-aura-class="siteforceDynamicLayout siteforceContentArea"><div data-region-name="content" data-item-id="${content}" data-aura-rendered-by="381:0"><div data-priority="" data-item-id="${widget}" class="ui-widget" data-aura-rendered-by="378:0"><div class="cb-section forceCommunitySection" data-aura-rendered-by="369:0" data-aura-class="forceCommunitySection"><div class="cb-section_background" data-aura-rendered-by="370:0" style="background: rgba(0,0,0,0)"></div><div class="cb-section_backgroundOverlay" data-aura-rendered-by="371:0"></div><div style="max-width: 100%; min-height: 300px" class="cb-section_row slds-grid slds-wrap slds-large-nowrap" data-aura-rendered-by="372:0"><div class="cb-section_column slds-size_12-of-12 slds-max-medium-size_12-of-12" data-aura-rendered-by="374:0"><div data-region-name="1" data-item-id="${region}" data-aura-rendered-by="366:0"><div data-priority="" data-item-id="${inner}" class="ui-widget" data-aura-rendered-by="363:0"></div></div></div></div></div></div></div></div></div><div role="contentinfo" class="cFooterPanel" data-aura-rendered-by="318:0"></div></div>
<div class="forceCommunityToastManager forceToastManager" data-aura-rendered-by="11:0" data-aura-class="forceToastManager"><div data-aura-rendered-by="15:0" class="forceVisualMessageQueue" data-aura-class="forceVisualMessageQueue"></div><div role="status" data-toast-text="" data-aura-rendered-by="19:0"></div></div>
<div data-aura-rendered-by="27:0" class="forceHoverPrototype" data-aura-class="forceHoverPrototype" style="top: 0px; left: -1500px; position: fixed;"><div class="scrollableContainer" data-aura-rendered-by="28:0"></div></div>
<div class="hideEl siteforceSpinnerManager siteforcePanelsContainer" data-aura-rendered-by="40:0" data-aura-class="siteforceSpinnerManager siteforcePanelsContainer"><div class="mask" data-aura-rendered-by="41:0"></div><div class="loadingCon global siteforceLoadingBalls" data-aura-rendered-by="44:0" data-aura-class="siteforceLoadingBalls"><span class="loadingBall first" data-aura-rendered-by="45:0"></span><span class="loadingBall second" data-aura-rendered-by="46:0"></span><span class="loadingBall third" data-aura-rendered-by="47:0"></span><span class="assistiveText" data-aura-rendered-by="48:0">Loading</span></div></div>
<div class="DESKTOP comm-panels-container uiContainerManager siteforcePanelsContainer" data-aura-rendered-by="59:0" data-aura-class="uiContainerManager siteforcePanelsContainer"></div>
<span aria-live="polite" style="position: absolute; margin: -1px; border: 0; padding: 0; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); text-transform: none; white-space: nowrap;" id="sf-aria-live" aria-atomic="true" data-aura-rendered-by="333:0">${shell.name}</span>
<script src="/myedd/static/app.js"></script>
</body>
</html>`;
}

/* ---- Apex backend: the methods the components call ---- */

/**
 * What the login call answers when the email and password match an account. The
 * shape is the live call's. When they do not match the live call errors, and the
 * page shows its Login Failed card from that; here that case answers `undefined`
 * and the route turns it into an error response.
 */
type LoginAnswer = {
  status: "SUCCESS" | "MFA_REQUIRED" | "LOCKED_OUT";
  hashEmail: string;
  defaultLanguage?: string;
  secQuestion?: boolean;
  stateToken?: string;
  sessionToken?: string;
  oktaUserId?: string;
  securityQuestionToken?: string;
};

function dologin(c: Ctx, params: { username?: string; password?: string }): LoginAnswer | undefined {
  const ep = c.get("ep");
  const session = c.get("session");
  const email = (params.username ?? "").trim();
  const typed = params.password ?? "";
  if (!email || !typed) return undefined;

  const account = accountByEmail(ep, email);
  const hashEmail = encodeEmail(email);
  if (account?.lockedUntil && account.lockedUntil > ep.nowMs()) {
    ep.log("auth.login_failed", { email, reason: "locked" });
    return { status: "LOCKED_OUT", hashEmail };
  }
  if (!account || account.password !== typed || !account.emailConfirmed) {
    if (account && account.password !== typed) {
      account.failedLogins += 1;
      if (account.failedLogins >= MAX_PASSWORD_TRIES) {
        account.lockedUntil = ep.nowMs() + HOUR;
        account.failedLogins = 0;
        ep.log("auth.locked", { email, until: new Date(account.lockedUntil).toISOString() });
        return { status: "LOCKED_OUT", hashEmail };
      }
    }
    ep.log("auth.login_failed", { email, reason: !account ? "unknown_email" : account.password !== typed ? "wrong_password" : "email_not_confirmed" });
    return undefined;
  }

  account.failedLogins = 0;
  account.lockedUntil = undefined;
  session.accountId = account.id;
  session.verified = !ep.faults.mfa;
  session.loginSeq += 1;
  session.data = {};
  ep.log("auth.login", { email, stage: "password", mfaRequired: ep.faults.mfa });
  const common = { hashEmail, defaultLanguage: account.language || "en_US", secQuestion: Boolean(account.securityQuestion) };
  // A code is still owed: the page goes on to the verification step.
  if (!session.verified) {
    const stateToken = ep.rng.token(32);
    session.data.stateToken = stateToken;
    return { status: "MFA_REQUIRED", ...common, stateToken };
  }
  return {
    status: "SUCCESS",
    ...common,
    sessionToken: "gym-" + session.loginSeq,
    oktaUserId: account.id,
    securityQuestionToken: account.securityQuestion ? undefined : ep.rng.token(32),
  };
}

/**
 * Where a logged-in visitor goes next, as the "/s/..." address the page then opens.
 * The live call answers with a link into the sign-in service that carries the
 * session token; the service sets its cookie and sends the browser on to the site.
 * /s/sso is the gym's stand-in for that hop, and the pages check for the token.
 */
function homePageRedirection(c: Ctx): string | undefined {
  const ep = c.get("ep");
  const session = c.get("session");
  const account = ep.state.accounts.find((a) => a.id === session.accountId);
  if (!account || !session.verified) return undefined;
  return `/s/sso?sessionToken=gym-${session.loginSeq}&language=${account.language || "en_US"}`;
}

/* ------------------------------------------------------------------ */
/* The login check: a code by email, text or call                      */
/* ------------------------------------------------------------------ */

/**
 * The live site hands the check to its sign-in service, which knows each way an
 * account can get a code as a "factor" with an id. Every account has the email
 * factor; one that set up a phone also has a text or a call factor, and that one
 * is offered first.
 */
type Factor = "email" | "sms" | "call";
const FACTOR_OF: Record<VerificationMethod, Factor> = { email: "email", text: "sms", call: "call" };
const CHANNEL_OF: Record<Factor, VerificationMethod> = { email: "email", sms: "text", call: "call" };
const FACTOR_PREFIX: Record<Factor, string> = { email: "emf", sms: "sms", call: "clf" };
const factorId = (account: MyEddAccount, factor: Factor): string => FACTOR_PREFIX[factor] + account.id;
/** Seconds the sign-in service makes a visitor wait before it sends another code the same way. */
const RESEND_WAIT: Record<Factor, number> = { email: 5, sms: 30, call: 30 };
const INVALID_TOKEN = "Invalid token provided";

function accountFromHash(c: Ctx, hash: unknown): MyEddAccount | undefined {
  const email = decodeEmail(String(hash ?? ""));
  return email ? accountByEmail(c.get("ep"), email) : undefined;
}

function findFactor(c: Ctx, params: { userId?: string }) {
  const account = accountFromHash(c, params.userId);
  if (!account) return undefined;
  const own = FACTOR_OF[account.verification?.method ?? "email"];
  const email = { defaultFactorId: factorId(account, "email"), defaultFactorType: "email" };
  return own === "email" ? email : { enrolledFactorId: factorId(account, own), enrolledFactorType: own, ...email };
}

/** The account part-way through login that this state token belongs to. */
function challenged(c: Ctx, stateToken: unknown): MyEddAccount | undefined {
  const session = c.get("session");
  const account = c.get("account");
  if (!account || session.verified || !stateToken || session.data.stateToken !== stateToken) return undefined;
  return account;
}

type ChallengeAnswer =
  | { status: "MFA_CHALLENGE"; factorType: Factor; factorId: string; stateToken: string; factorProfileEmail?: string; factorProfilePhone?: string }
  | { status: string };

/** Send a code by the named factor, unless one went out the same way moments ago. */
function mfaChallenge(c: Ctx, params: { stateToken?: string; factorId?: string }): ChallengeAnswer | undefined {
  const ep = c.get("ep");
  const session = c.get("session");
  const account = challenged(c, params.stateToken);
  if (!account) return { status: INVALID_TOKEN };
  const own = FACTOR_OF[account.verification?.method ?? "email"];
  const factor = ([own, "email"] as Factor[]).find((f) => factorId(account, f) === params.factorId);
  if (!factor) return undefined;

  const sentAt = (session.data.codeSentAt as Partial<Record<Factor, number>> | undefined) ?? {};
  const last = sentAt[factor];
  if (last !== undefined && ep.nowMs() - last < RESEND_WAIT[factor] * 1000) {
    return { status: `Please wait ${RESEND_WAIT[factor]} seconds before trying again` };
  }
  sendCode(ep, account, CHANNEL_OF[factor]);
  session.data.codeSentAt = { ...sentAt, [factor]: ep.nowMs() };
  session.data.mfaChannel = CHANNEL_OF[factor];
  return {
    status: "MFA_CHALLENGE",
    factorType: factor,
    factorId: factorId(account, factor),
    stateToken: String(params.stateToken),
    // The live page shows the address in braces, as the service hands it over.
    ...(factor === "email" ? { factorProfileEmail: `{${maskEmail(account.email)}}` } : { factorProfilePhone: maskPhone(account.verification?.phone ?? "") }),
  };
}

/** "Send it again" from the code screen. The live call wraps a refusal differently from the first send. */
function mfaChallengeResend(c: Ctx, params: { stateToken?: string; factorId?: string }) {
  const answer = mfaChallenge(c, params);
  if (!answer) return undefined;
  return answer.status === "MFA_CHALLENGE" ? answer : { calloutResponse: "ERROR", errorSummary: answer.status };
}

function mfaChallengeVerify(c: Ctx, params: { stateToken?: string; passcode?: string }) {
  const ep = c.get("ep");
  const session = c.get("session");
  const account = challenged(c, params.stateToken);
  if (!account) return { status: "FORBIDDEN", errorSummary: INVALID_TOKEN };

  const problem = codeProblem(ep, account, String(params.passcode ?? "").trim());
  if (problem) ep.log("auth.mfa", { email: account.email, ok: false, problem });
  if (problem === "expired") return { status: "Expired" };
  if (problem === "too_many") {
    // Too many wrong codes lock the account, as too many wrong passwords do.
    account.lockedUntil = ep.nowMs() + HOUR;
    ep.log("auth.locked", { email: account.email, until: new Date(account.lockedUntil).toISOString() });
    session.accountId = undefined;
    session.data = {};
    return { status: "FORBIDDEN", errorSummary: "User Locked" };
  }
  if (problem) return { status: "FORBIDDEN", errorSummary: "Invalid Passcode/Answer" };

  session.verified = true;
  session.data.mfaChannel = undefined;
  session.data.stateToken = undefined;
  session.data.codeSentAt = undefined;
  ep.log("auth.mfa", { email: account.email, ok: true });
  ep.log("auth.login", { email: account.email, stage: "complete" });
  return {
    cookieToken: "gym-" + session.loginSeq,
    appLink: homePageRedirection(c),
    sessionId: "gym-session-" + session.loginSeq,
    // The page compares this with the browser's own clock, so it is real time, not episode time.
    sessionExpirationTime: new Date(Date.now() + HOUR / 2).toISOString(),
    securityQuestionToken: account.securityQuestion ? undefined : ep.rng.token(32),
  };
}

/** The sign-in service's id for the account behind an email address. */
function getUserId(c: Ctx, params: { email?: string }) {
  const account = accountByEmail(c.get("ep"), String(params.email ?? ""));
  return account ? { id: account.id, profile: { uniqueNumber: account.id } } : undefined;
}

/** Whether the logged-in account has set its security question; the page asks for the question itself. */
function getSecurityQuestionUser(c: Ctx, params: { email?: string }) {
  const account = c.get("account");
  if (!account || account.email.toLowerCase() !== String(params.email ?? "").toLowerCase()) return undefined;
  return { securityQuestion: account.securityQuestion?.question ?? null };
}

/* ------------------------------------------------------------------ */
/* First-login setup: the security question, then how codes are sent   */
/* ------------------------------------------------------------------ */

/** The fully logged-in account. When the call names an account by its hash, it must be this one. */
function signedIn(c: Ctx, hash?: unknown): MyEddAccount | undefined {
  const account = c.get("session").verified ? c.get("account") : undefined;
  if (!account) return undefined;
  if (hash !== undefined && decodeEmail(String(hash))?.toLowerCase() !== account.email.toLowerCase()) return undefined;
  return account;
}

/** What the question page reads first: the question on file, or the text "null". */
function checkSecurityQuestion(c: Ctx, params: { email?: string }) {
  const account = signedIn(c);
  if (!account || account.email.toLowerCase() !== String(params.email ?? "").toLowerCase()) return undefined;
  return {
    securityQuestion: account.securityQuestion?.question ?? "null",
    id: account.id,
    recoveryQuestionStatus: Boolean(account.securityQuestion),
    uniqueNumber: account.id,
  };
}

/** The sign-in service's own words for an answer it will not take. The page matches on them. */
const WEAK_ANSWER = "securityAnswer: The security question answer is too weak, answer must not be part of the question";
const ANSWER_IS_USERNAME = "securityAnswer: The field cannot be your username";

function answerRefusal(account: MyEddAccount, question: string, answer: string): string | undefined {
  const a = answer.trim().toLowerCase();
  if (question.toLowerCase().includes(a)) return WEAK_ANSWER;
  const [name = ""] = account.email.toLowerCase().split("@");
  if (a.includes(name) || a.includes(account.password.toLowerCase())) return ANSWER_IS_USERNAME;
  return undefined;
}

type QuestionParams = { userId?: string; question?: string; answer?: string; token?: string };

function saveSecurityQuestion(c: Ctx, params: QuestionParams): { account: MyEddAccount; question: string } | { status: string; errorBody: { errorSummary: string }[] } | undefined {
  const account = signedIn(c, params.userId);
  if (!account) return undefined;
  const question = String(params.question ?? "");
  const answer = String(params.answer ?? "");
  // The page checks these before it calls; a call that skips the page gets a bare refusal.
  if (!SECURITY_QUESTIONS.includes(question) || answer.length < 4 || answer.length > 60 || /[^A-Za-z0-9 ]/.test(answer)) return { status: "error", errorBody: [] };
  const refusal = answerRefusal(account, question, answer);
  if (refusal) return { status: "error", errorBody: [{ errorSummary: refusal }] };
  account.securityQuestion = { question, answer };
  c.get("ep").log("profile.updated", { accountId: account.id, what: "security_question" });
  return { account, question };
}

function enrollSecurityQuestion(c: Ctx, params: QuestionParams) {
  const saved = saveSecurityQuestion(c, params);
  if (!saved || "status" in saved) return saved;
  // The token the next step carries. The gym's session is what it checks.
  return { status: "success", mfaToken: c.get("ep").rng.token(32), id: saved.account.id };
}

function changeSecurityQuestion(c: Ctx, params: QuestionParams) {
  const saved = saveSecurityQuestion(c, params);
  if (!saved || "status" in saved) return saved;
  return { status: "success", securityQuestion: saved.question };
}

/** A phone number part-way through setup: a code went to it and has not been confirmed yet. */
interface Enroll {
  factor: "sms" | "call";
  phone: string;
  sentAt: number;
}
const enrollOf = (c: Ctx): Enroll | undefined => c.get("session").data.enroll as Enroll | undefined;

/** Send the first code to a new phone number. The answer is the new factor's id, or a word for why not. */
function enrollSMS(c: Ctx, params: { userId?: string; factorType?: string; phoneNumber?: string }): string | undefined {
  const ep = c.get("ep");
  const account = signedIn(c, params.userId);
  if (!account) return undefined;
  const factor = params.factorType === "call" ? "call" : params.factorType === "sms" ? "sms" : undefined;
  const phone = String(params.phoneNumber ?? "").replace(/\D/g, "");
  // Area codes never start with 0 or 1; the phone company would refuse the number.
  if (!factor || phone.length !== 10 || /^[01]/.test(phone)) return "sms_not_requested";
  const last = enrollOf(c);
  if (last && ep.nowMs() - last.sentAt < RESEND_WAIT[factor] * 1000) return "wait_30sec";
  sendCode(ep, account, CHANNEL_OF[factor], phone);
  c.get("session").data.enroll = { factor, phone, sentAt: ep.nowMs() } satisfies Enroll;
  return factorId(account, factor);
}

/** "Text again" and "Call again" during setup. */
function resendCode(c: Ctx, params: { userId?: string; factorId?: string }): string | undefined {
  const ep = c.get("ep");
  const account = signedIn(c, params.userId);
  const enroll = enrollOf(c);
  if (!account) return undefined;
  if (!enroll || factorId(account, enroll.factor) !== params.factorId) return "resend failed";
  if (ep.nowMs() - enroll.sentAt < RESEND_WAIT[enroll.factor] * 1000) return "Please wait 30 seconds before trying again";
  sendCode(ep, account, CHANNEL_OF[enroll.factor], enroll.phone);
  enroll.sentAt = ep.nowMs();
  return enroll.factor === "sms" ? "STAGED" : "resend code success";
}

/**
 * Confirm the new phone number with the code sent to it. From then on login codes
 * go to it. A wrong code and one that ran out get the same answer, as from the
 * live service; the page keeps its own five-minute clock to tell them apart.
 */
function activateFactor(c: Ctx, params: { userId?: string; factorId?: string; passCode?: string }): string | undefined {
  const ep = c.get("ep");
  const account = signedIn(c, params.userId);
  const enroll = enrollOf(c);
  if (!account) return undefined;
  if (!enroll || factorId(account, enroll.factor) !== params.factorId) return "Not Activated";
  const problem = codeProblem(ep, account, String(params.passCode ?? "").trim());
  if (problem) {
    ep.log("auth.mfa", { email: account.email, ok: false, problem, setup: true });
    return "Invalid Passcode/Answer";
  }
  const method = CHANNEL_OF[enroll.factor];
  account.verification = { method, phone: enroll.phone };
  c.get("session").data.enroll = undefined;
  ep.log("profile.updated", { accountId: account.id, what: "login_verification", method });
  return "ACTIVE";
}

/** The "will expire soon" note for an account still waiting on its confirmation link. */
function getExpiryDate(c: Ctx, params: { userEmail?: string }): string | null {
  const ep = c.get("ep");
  const account = accountByEmail(ep, String(params.userEmail ?? ""));
  if (!account?.confirmExpiresAt) return null;
  const when = new Date(account.confirmExpiresAt).toLocaleString("en-US", { timeZone: "America/Los_Angeles", dateStyle: "long", timeStyle: "short" });
  return (
    `<span style="line-height: 20px;">Your confirmation email will expire on:</span><br/> ` +
    `<p style="text-align:center;margin-top: 10px;margin-bottom: 10px;line-height: 20px;"> <strong> ${when} </strong> </p>` +
    `<span style="line-height: 20px;">If your email expires, you will need to create your account again.</span>`
  );
}

/**
 * The written languages the site offers. Each row is the record shape the live
 * components read: the code used in page addresses, the name shown in menus, the
 * short name shown in the header, and the two values sent when an account is made.
 */
const language = (code: string, name: string, display: string) => ({
  Language_Code__c: code,
  Language_Name__c: name,
  Display_Language__c: display,
  Preferred_Language__c: code.replace("_", "-"),
  Session_Language__c: code.replace("_", "-"),
  Locale__c: code,
});
const LANGUAGES = [
  language("en_US", "English", "English"),
  language("hy", "հայերեն (Armenian)", "հայերեն"),
  language("zh_CN", "简体中文 (Chinese, Simplified)", "简体中文"),
  language("zh_TW", "繁體中文 (Chinese, Traditional)", "繁體中文"),
  language("ko", "한국어 (Korean)", "한국어"),
  language("es", "Español (Spanish)", "Español"),
  language("tl", "Tagalog", "Tagalog"),
  language("vi", "Tiếng Việt (Vietnamese)", "Tiếng Việt"),
];

/** The password rules the checklist under the password field is built from. */
const PASSWORD_POLICY = [{ minLength__c: 10, minLowerCase__c: 1, minUpperCase__c: 1, minNumber__c: 1, minSymbol__c: 1 }];

/** Mail domains the site turns away. The live list is not public; these are stand-ins. */
const BLOCKED_EMAIL_DOMAINS = ["mailinator.com", "guerrillamail.com", "yopmail.com"].map((d) => ({ Email_Domains__c: d }));

/** A Gmail address with the parts Gmail ignores taken out of the name. */
const gmailMailbox = (email: string): string | undefined => {
  const [local, domain] = email.toLowerCase().split("@");
  return domain === "gmail.com" && local ? local.replace(/[,+.]/g, "") : undefined;
};

/**
 * Is this email taken? Called with a full address first. For a Gmail address the
 * page asks again with only the mailbox name, to catch a second spelling of it.
 */
function getUniqueName(c: Ctx, params: { searchKey?: string }): boolean {
  const ep = c.get("ep");
  const key = (params.searchKey ?? "").trim().toLowerCase();
  if (!key) return false;
  if (key.includes("@")) return !!accountByEmail(ep, key);
  return ep.state.accounts.some((a) => gmailMailbox(a.email) === key);
}

/**
 * Make the account and send the confirmation email. The page has already checked
 * the fields; a request that skips those checks gets the same "Failed" answer the
 * page shows as its error screen.
 */
function oktaUserCreation(c: Ctx, params: { email?: string; password?: string; language?: string; locale?: string }): string {
  const ep = c.get("ep");
  const session = c.get("session");
  const email = (params.email ?? "").trim();
  const password = params.password ?? "";
  if (!validEmail(email) || passwordProblem(password)) return "Failed";
  if (accountByEmail(ep, email)) return "User_exist_in_okta";
  const chosen = LANGUAGES.find((l) => l.Preferred_Language__c === params.language || l.Locale__c === params.locale) ?? LANGUAGES[0]!;

  const account: MyEddAccount = {
    id: ep.nextId("acct"),
    email,
    password,
    language: chosen.Language_Code__c,
    emailConfirmed: false,
    failedLogins: 0,
    identityVerified: false,
  };
  ep.state.accounts.push(account);
  sendConfirmEmail(ep, account);
  session.data.registeredEmail = email;
  return "Created";
}

/** Send the confirmation email again to someone who has not confirmed yet. */
function sendEmailToControllerResend(c: Ctx, params: { emailAddress?: string }): string {
  const ep = c.get("ep");
  const pending = accountByEmail(ep, (params.emailAddress ?? "").trim());
  if (pending && !pending.emailConfirmed) sendConfirmEmail(ep, pending);
  return "Success";
}

/**
 * The email in a page address is carried as an opaque token, not in the clear.
 * The live site encrypts it; the gym encodes it, which is enough to keep the
 * shape: a page cannot read the address without asking the server.
 */
function decodeEmail(token: string): string | null {
  let raw = token;
  try {
    raw = decodeURIComponent(token);
  } catch {
    // Not percent-encoded; use it as given.
  }
  const text = Buffer.from(raw, "base64url").toString("utf8");
  return text.startsWith("myedd:") ? text.slice("myedd:".length) : null;
}

/** The "Check Your Email" view asks the backend which address it wrote to. */
function getUserEmail(c: Ctx) {
  const session = c.get("session");
  return { email: (session.data.registeredEmail as string | undefined) || "" };
}

/** Pages that run a session timer, and its length in minutes. */
const SESSION_TIMERS: Record<string, string> = { scpregistration: "30", scpmfachallenge: "30", securityquestion: "30", enrollmfa: "30" };

type Asset = { body: string | ArrayBuffer; type: string };
const CSS = "text/css; charset=utf-8";
const SVG = "image/svg+xml; charset=utf-8";
const sheet = (name: string): Asset => ({ body: read(`site/${name}`), type: CSS });
const picture = (svg: string): Asset => ({ body: svg, type: SVG });

const CARET_DOWN =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 512"><path d="M31.3 192h257.3c17.8 0 26.7 21.5 14.1 34.1L174.1 354.8c-7.8 7.8-20.5 7.8-28.3 0L17.2 226.1C4.6 213.5 13.5 192 31.3 192z"/></svg>';
const HAMBURGER =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 30 30"><path stroke="#333" stroke-width="2" stroke-linecap="round" d="M4 7h22M4 15h22M4 23h22"/></svg>';
const HAMBURGER_CLOSE =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 30 30"><path stroke="#333" stroke-width="2" stroke-linecap="round" d="M6 6l18 18M24 6L6 24"/></svg>';

/**
 * Static resources, keyed by the name the live pages ask for. The stylesheets and
 * the icon font are the live site's own files. The logos, the favicon and the three
 * small icons are stand-ins.
 */
const RESOURCES: Record<string, Asset> = {
  "ca_web_library/css/cagov.core.css": sheet("cagov.core.css"),
  "ca_web_library/css/colorscheme-oceanside.css": sheet("colorscheme-oceanside.css"),
  "ca_web_library/fonts/CaGov.ttf": { body: bytes("site/CaGov.ttf"), type: "font/ttf" },
  "edd_fonts/source_sans_pro.css": sheet("source_sans_pro.css"),
  "edd_fonts/bree_serif.css": sheet("bree_serif.css"),
  "edd_fonts/public_sans.css": sheet("public_sans.css"),
  dropdown_ovrrides: sheet("dropdown_ovrrides.css"),
  custom_lightning_input_css: sheet("custom_lightning_input_css.css"),
  new_ca_image: picture(IMAGES["cagov-header.svg"] ?? ""),
  "ca_images/EDDNextLogo.svg": picture(IMAGES["edd.svg"] ?? ""),
  EDDFavicon: picture(IMAGES["edd.svg"] ?? ""),
  "ca_images_login/myEDD_Homepage_1.jpg": picture(IMAGES["login-left.svg"] ?? ""),
  "ca_images_login/myEDD_WhiteSwoosh.svg": picture(IMAGES["swoosh.svg"] ?? ""),
  "ca_icons/caret-down-solid.svg": picture(CARET_DOWN),
  "ca_images/hamburger_svg.svg": picture(HAMBURGER),
  "ca_images/hamburger_close.svg": picture(HAMBURGER_CLOSE),
};

/**
 * Serves /resource/<stamp>/<name> and /sfsites/c/resource/<name>, the two forms the
 * live pages use for the same files.
 */
export function myEddResources(): Hono<SiteEnv> {
  const app = new Hono<SiteEnv>({ strict: false });
  app.get("/:name{.+}", (c) => {
    const asset = RESOURCES[c.req.param("name").replace(/^\d+\//, "")];
    if (!asset) return c.notFound();
    return c.body(asset.body, 200, { "content-type": asset.type, "cache-control": "max-age=3600" });
  });
  return app;
}

/** Every site page carries its language in the address; add the default when it is missing. */
function withLanguage(c: Ctx): Response | undefined {
  const url = new URL(c.req.url);
  if (url.searchParams.get("language")) return undefined;
  url.searchParams.set("language", "en_US");
  return c.redirect(url.pathname + url.search);
}

export function myEddLwcSite(): Hono<SiteEnv> {
  const app = new Hono<SiteEnv>({ strict: false });

  const appJs = read("app.js");
  const files: Record<string, Asset> = {
    "app.js": { body: appJs, type: "text/javascript; charset=utf-8" },
    "gym.css": { body: read("gym.css"), type: CSS },
    "site/head-1.css": sheet("head-1.css"),
    "site/head-2.css": sheet("head-2.css"),
    "site/siteforce-app.css": sheet("siteforce-app.css"),
    "site/siteforce-fonts.css": sheet("siteforce-fonts.css"),
  };

  app.get("/static/:name{.+\\.(js|css)}", (c) => {
    const f = files[c.req.param("name")];
    if (!f) return c.notFound();
    return c.body(f.body, 200, { "content-type": f.type, "cache-control": "no-cache" });
  });
  app.get("/static/img/:name", (c) => {
    const svg = IMAGES[c.req.param("name")];
    if (!svg) return c.notFound();
    return c.body(svg, 200, { "content-type": "image/svg+xml; charset=utf-8", "cache-control": "max-age=3600" });
  });

  app.post("/apex/:method", async (c) => {
    const method = c.req.param("method");
    let params: Record<string, unknown> = {};
    try {
      params = await c.req.json();
    } catch {
      params = {};
    }
    // A call with nothing to say fails, as the live call does; the pages treat that as an error.
    const answer = (value: unknown) => (value === undefined ? c.json({ message: "Script-thrown exception" }, 500) : c.json(value));
    switch (method) {
      case "SelfRegistration.dologin": {
        const login = dologin(c as Ctx, params);
        return login ? c.json(login) : c.json({ message: "Authentication failed" }, 500);
      }
      case "MFAChallenge.homePageRedirection": {
        const url = homePageRedirection(c as Ctx);
        return url ? c.json(url) : c.json({ message: "No session" }, 500);
      }
      case "MFAChallenge.findFactor":
        return answer(findFactor(c as Ctx, params));
      case "MFAChallenge.mfaChallenge":
        return answer(mfaChallenge(c as Ctx, params));
      case "MFAChallenge.mfaChallengeResend":
        return answer(mfaChallengeResend(c as Ctx, params));
      case "MFAChallenge.mfaChallengeVerify":
        return answer(mfaChallengeVerify(c as Ctx, params));
      case "SelfRegistration.getUserId":
        return answer(getUserId(c as Ctx, params));
      case "MFASecurityQuestion.getUser":
        return answer(getSecurityQuestionUser(c as Ctx, params));
      case "MFASecurityQuestion.checkSecurityQuestion":
        return answer(checkSecurityQuestion(c as Ctx, params));
      case "MFASecurityQuestion.getOktaSecQuestionSettingsByLanguage":
        // The gym has the question list in English only.
        return c.json(SECURITY_QUESTIONS.map((questionText) => ({ questionText })));
      case "MFASecurityQuestion.enrollSecurityQuestion":
        return answer(enrollSecurityQuestion(c as Ctx, params));
      case "MFASecurityQuestion.changeSecurityQuestion":
        return answer(changeSecurityQuestion(c as Ctx, params));
      case "MFAChallenge.isGuestUser":
        return c.json(!signedIn(c as Ctx));
      case "Utility.decodePassword":
        // The live page stores a scrambled copy of the password when My Profile asks for it and
        // sends it back here. The gym checks the session instead and never hands a password out.
        return c.json(signedIn(c as Ctx) ? "gym" : "Error");
      case "EnrollmentMFA.enrollSMS":
        return answer(enrollSMS(c as Ctx, params));
      case "EnrollmentMFA.resendCode":
        return answer(resendCode(c as Ctx, params));
      case "EnrollmentMFA.activateFactor":
        return answer(activateFactor(c as Ctx, params));
      case "Utility.createUserLockedOutTransaction":
        // The live call files a record of the lockout. The gym logged it when it locked the account.
        return c.json(null);
      case "MFAChallenge.closeSessionWithId":
        return c.json({ logoutViaSLO: false });
      case "SelfRegistration.getExpiryDate":
        return c.json(getExpiryDate(c as Ctx, params));
      case "SelfRegistration.decodeUserEmail":
        return c.json(decodeEmail(decodeURIComponent(String(params.encodedEmail ?? ""))));
      case "Utility.encodePassword":
        // The live call hands back an encoded copy for the expired-password step.
        // The gym has no such step, so it answers as the live call does on failure.
        return c.json("Error");
      case "SelfRegistration.oktaUserCreation":
        return c.json(oktaUserCreation(c as Ctx, params));
      case "SelfRegistration.getUniqueName":
        return c.json(getUniqueName(c as Ctx, params));
      case "SelfRegistration.sendEmailToControllerResend":
        return c.json(sendEmailToControllerResend(c as Ctx, params));
      case "SelfRegistration.getUserEmail":
        return c.json(getUserEmail(c as Ctx));
      case "SelfRegistration.getSupportedLanguageList":
        return c.json(LANGUAGES);
      case "SelfRegistration.getPasswordPolicy":
        return c.json(PASSWORD_POLICY);
      case "SelfRegistration.getEmailDomain":
        return c.json(BLOCKED_EMAIL_DOMAINS);
      case "SelfRegistration.byPassGmailValidation":
        // One settings record: the Gmail rule and the outage switch the pages read.
        return c.json({ Bypass_Gmail_Validation__c: false, Is_System_Outage__c: false, UserEmails_To_Exempt_from_Outage__c: null });
      case "SelfRegistration.sessionTimerDetails": {
        const minutes = SESSION_TIMERS[String(params.compName ?? "")];
        return c.json(minutes ? { Timer_Counter__c: minutes } : null);
      }
      case "Utility.encodeEmail":
        return c.json(encodeEmail(String(params.userEmail ?? "")));
      case "Utility.decodeEmail":
        return c.json(decodeEmail(String(params.encodedUserEmail ?? "")));
      case "BannerController.getBannerDetails":
        return c.json(null);
      default:
        return c.json({ error: "unknown_method", method }, 404);
    }
  });

  app.get("/s/login", (c) => {
    // A session that ended by idle-timeout lands on the timeout page, as on the real
    // site, rather than a plain login. Other guards bounce such a session here first.
    const session = c.get("session");
    if (session?.endedReason === "timeout") {
      session.endedReason = undefined;
      return c.redirect(MYEDD.timeout);
    }
    return withLanguage(c as Ctx) ?? c.html(host("c-scp-login", "login", SHELLS.login));
  });
  app.get("/s/scplogin", (c) => c.redirect(MYEDD.login + (new URL(c.req.url).search || "")));
  app.get("/s/scpregistration", (c) => withLanguage(c as Ctx) ?? c.html(host("c-registration", "custom-scpregistration", SHELLS.registration)));
  app.get("/s/scpaccountlocked", (c) => withLanguage(c as Ctx) ?? c.html(host("c-account-locked-out", "custom-scpaccountlocked", SHELLS.locked)));
  app.get("/s/scpsessiontimeout", (c) => {
    c.get("session").endedReason = undefined;
    return withLanguage(c as Ctx) ?? c.html(host("c-scp-session-timeout", "custom-session-timeout", SHELLS.timeout));
  });
  app.get("/s/unknown-error", (c) => withLanguage(c as Ctx) ?? c.html(host("c-unknown-error", "custom-unknown-error", SHELLS.unknownError)));
  app.get("/s/scpmfachallenge", (c) => {
    // Only a login that still owes a code has business here.
    const account = c.get("account");
    if (!account) return c.redirect(MYEDD.login);
    if (c.get("session").verified) return c.redirect(MYEDD.home);
    return withLanguage(c as Ctx) ?? c.html(host("c-mfa-challenge", "custom-scpmfachallenge", SHELLS.challenge));
  });
  // The stand-in for the sign-in service's hop: it "sets the cookie" and sends the browser to the site.
  app.get("/s/sso", (c) => {
    if (!signedIn(c as Ctx)) return c.redirect(MYEDD.login);
    return c.redirect(`${MYEDD.home}?language=${c.req.query("language") || "en_US"}`);
  });
  // First-login setup. Both pages are for a visitor who is fully logged in.
  app.get("/s/securityquestion", (c) => {
    if (!signedIn(c as Ctx)) return c.redirect(MYEDD.login);
    return withLanguage(c as Ctx) ?? c.html(host("c-security-question", "custom-securityquestion", SHELLS.question));
  });
  app.get("/s/enrollmfa", (c) => {
    if (!signedIn(c as Ctx)) return c.redirect(MYEDD.login);
    return withLanguage(c as Ctx) ?? c.html(host("c-enroll-m-f-a", "custom-enrollmfa", SHELLS.enroll));
  });

  return app;
}

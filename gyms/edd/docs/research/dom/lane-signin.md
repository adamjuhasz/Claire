# Lane sign-in: findings

> Correction: the five 255 KB "captures" dated 2024 to 2026 in section 1 and 2 are the live myEDD login page as fetched on 2026-12-10, not archive copies. See `../07_real_dom.md`.

Raw files: `raw/` (25 files), index `sources.tsv`. Extracted login component: `login_component_20260801.html`, `login_component_20260801.pretty.html`.

Grades: A = seen in captured HTML of that page. B = seen in script/JSON/stylesheet. C = inferred.

## 1. 2024-2026 icam entry URLs serve the myEDD login page, not an Okta widget (A)

Captures checked: `caeddicamext_sdio_1/.../sso/saml` (2024-02-29, 2025-11-10), `caeddicamext_eservices_1` (2025-04-13), `caeddicamext_newsdio_1/.../sso/saml` (2026-08-01), `/oauth2/v1/authorize?...` (2026-06-25). All are the same 253 KB server-rendered Salesforce Experience Cloud page. Title "Welcome to myEDD", body class `comm-page-login-home`, Aura app `siteforce:loginApp2`, content is an LWC tree `c-scp-login`.

## 2. Real myEDD login DOM, capture 2026-08-01 (A). Source `raw/newsdio_sso_saml_20260801.html`

- Page error container: `div.edd-form-information.error-info-desktop` (empty at load).
- Language dropdown: `a.dropdown-toggle[name=custom][data-bs-toggle=dropdown]`; items `a.dropdown-item[data-code][data-label]`, codes en_US, hy, zh_CN, zh_TW, ko, es, tl, vi.

| Element | Tag and id | name | Classes and attributes | Text |
|---|---|---|---|---|
| Heading | h1 | - | `comp-header[data-id=skip-content]` | "Welcome to myEDD" |
| Form title | h2 | - | `login-title` | "Log In" |
| Email | `input#email-input-1-7` | `email` | `type=email`, `form-control edd-input`, `autocomplete=off`, `aria-describedby=emailError-7` | label "Email" |
| Email error | `p#emailError-7` | - | `edd-alert-text text-danger d-none d-flex`; children `span.ca-gov-icon-warning-circle.edd-required`, `span.errorColor` | empty |
| Password | `input#password-input-1-8` | `Login password` (has a space) | `type=password`, `form-control password-field`, `maxlength=72`, `aria-describedby=passwordError-8` | label "Password" |
| Show toggle | span | - | `input-group-text edd-password-toggle set-visibility[role=button][tabindex=0]` with `i.ca-gov-icon-eye` | "Show" |
| Password error | `p#passwordError-8` | - | `edd-alert-text text-danger pb-2 d-none d-flex` | empty |
| Forgot password | a | - | `language-link forget-pwd`, no href | "Forgot password?" |
| Log In | button | - | `type=submit`, `edd-btn edd-btn-primary` | "Log In" |
| Create Account | button | - | `edd-btn edd-btn-secondary`, no type | "Create Account" |

- Inputs sit in host elements `c-input-email[data-comp=email-input]`, `c-input-password[data-comp=password-input]`.
- Every node carries a `c-<component>_<component>=""` attribute (synthetic shadow DOM).
- Header: `header[role=banner]` with `c-alert-banner`, `c-app-modal[data-id=childModal]`, `c-utility-header`, `c-navigation`. Nav: `nav.navbar.navbar-expand-lg.navbar-light.bg-light.gold-bar`, logo `EDDNextLogo.svg` in `a.navbar-brand`.
- Footer: `c-global-footer`; links Contact EDD, Conditions of Use, Privacy Policy, Accessibility; "Copyright © 2026 State of California".
- Layout: `div.login-bg.main-content > div.container > div.row.edd-body`; left image section; `div.col-lg-6.right-section`.
- Ids follow `<name>-input-1-<counter>` and `<name>Error-<counter>`; counters not shown stable across loads. Stable hooks: `name`, classes, `data-comp`, `data-id`.
- Stack: Bootstrap 5 (`data-bs-*`), `ca_web_library` (cagov.core.css, colorscheme-oceanside), SLDS classes on `html`. Fonts: source_sans_pro, bree_serif, public_sans, Montserrat, Roboto Flex.
- Not in the bytes: error message text, forgot-password and create-account screens, anything after submit.

## 3. Only real Okta Sign-In Widget page: `caeddicamext_uio_1`, 2023-09-16 (A)

- Widget 7.9.1 (`ok10static.oktacdn.com/assets/js/sdk/okta-signin-widget/7.9.1/`), Okta custom sign-in template (`OktaUtil`, `oktaData`).
- Containers: `div#login-bg-image-id.login-bg-image.tb--background`, `div#okta-login-container` (empty), hidden `div#inactive-tab-main-div` ("The page has timed out"). Rendered widget DOM never captured.
- Features on: router, securityImage, autoPush, webauthn, passwordlessAuth, emailRecovery, selfServiceUnlock, multiOptionalFactorEnroll, showIdentifier, consent, deviceFingerprinting, customExpiredPassword, showPasswordRequirementsAsHtmlList. Off: registration, rememberMe, smsRecovery, callRecovery, idpDiscovery.
- i18n overrides: "Sign In", "Username", "Password", "Forgot password?", "Need help signing in?", "Help", "Unlock account?", "Email or Username".
- Help links and "Back to myEDD" go to `https://myedd.edd.ca.gov/s/scplogin`.
- Brand CSS: `.tb--background{#ebebed}`, `.tb--button,.button-primary{#2a678e}`, `.tb--link{#2a678e}`; dashboard secondary `#d9913a`.
- Widget rendered ids (`#okta-sign-in`, `#okta-signin-username`, `#okta-signin-password`, `#okta-signin-submit`) are grade C, from memory, unverified against the 7.9.1 source.

## 4. Okta IDX introspect, 2023-08-11 (B)

Identify remediation posts to `/idp/idx/identify` with `identifier` ("Username") and `rememberMe`. Also `unlock-account`, `cancel`. openid-configuration (2026-01-05) lists OTP and OOB grant types.

## 5. `/app/UserHome` 2025-08-27 (A)

React shell `div#root`, enduser-v2, no dashboard DOM.

## 6. portal.edd.ca.gov (Benefit Programs Online), replaced by myEDD June 2023

- Newest working capture 2023-06-01. Later index entries are 301/302/403.
- ASP.NET MVC, CA 2013 template, Bootstrap 3.3.0, jQuery, jQuery UI, jquery.validate.
- Login: `div#loginBody > form[action=/WebApp/Login]`, `input#username[name=username][aria-label=Email]`, `button#submitButton[name=command][value=Login].eddButton.fullWidth`, `div.red_text.validationErrorSummary`.
- Registration terms step: `input#Accept.TCCheckBox`, `button#agreeButton[name=command][value=Agree][disabled]`, modal `div#dialog-termsAndConditions`.
- Nothing carried over to myEDD except the state template family, `ca-gov-icon-*`, `colorscheme-oceanside`, footer links.

## 7. ID.me

`hosted-pages.id.me/california-edd-identity-proofing` 2021-01-08: `section.hero h1` "Verify Your Identity with ID.me", `a.offer-btn`, `ol.idme-steps`. 2021 unemployment page. Socure: nothing.

## Missing

Okta widget rendered DOM and MFA screens; myEDD login error texts and anything after submit; BPO later steps.

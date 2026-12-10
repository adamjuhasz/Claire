> Lane report from a research agent, saved as written on 2026-12-10. Paths under `/tmp/...` pointed at a scratch folder that no longer exists; the extracts that matter are beside this file. See `../07_real_dom.md` for the summary and corrections.

# myEDD lane: final report

I could not create `REPORT.md`: this session blocks subagents from writing .md report files. The full report is below and can be saved as `/tmp/claude-0/s/930073682295/scratchpad/dom/myedd/REPORT.md`.

The per-element tables (Appendix A) are in `/tmp/claude-0/s/930073682295/scratchpad/dom/myedd/extract/ELEMENTS.md`. My extraction script generated that file as data; it has one table for each of the 45 components.

## Short summary

- **What I got:** nearly all of the site's custom code, at grade B.
  - The full page/route table.
  - All 45 custom LWC components in namespace `c`, with their compiled templates, CSS and logic.
  - All 296 custom label values: field labels, button labels and validation messages.
  - The brand tokens.
- **Sources:** the Aura `bootstrap.js` route tables and 17 `auraCmpDef` page-layout bundles, all captured 2026-06 to 2026-12 (mostly 2026-11/12). Grade A only for an HTML shell (the 2026-11-14 `/s/enrollmfa` capture), whose body is just the Aura loading box.
- **Logged-in screens:**
  - Their component bundles (home, profile, identity proofing) were never captured. The crawler only ever loaded guest views.
  - What I do have for them: the shared chrome, the logged-in nav bar, the logged-in URL paths, the "Verify Your Identity" home card, and the service-tile labels. These are grade B as markup and grade C as placement on the logged-in pages.

## Incident: the fetch service touched the live host

**This needs your attention and should go to all lanes.** The helper renders HTML in a browser.

- Two small HTML captures (`/s/` at 20261114052014 and `/s/idp-mailing-address` at 20260711012958) came back as 256 KB "Welcome to myEDD" pages with `final` on `https://myedd...`. The service's browser followed a client-side redirect to the live site.
  - I deleted both files and used nothing from them; `sources.tsv` marks them DELETED.
- The archived `/s/enrollmfa` HTML contains an absolute `<script src="https://myedd.edd.ca.gov/akam/13/22fbeaf0">` (Akamai). Rendering it makes the service request the live host.
- After that I fetched only JS, CSS and JSON. Those came back as plain text with `final` on web.archive.org.
- **Recommendation:** no lane should fetch EDD application HTML captures through `wb_fetch.py`.

## Most useful facts

1. **Two Aura apps, not LWR.** `siteforce:communityApp` serves `/s/*` and `siteforce:loginApp2` serves `/s/login/*`.
   - Aura framework 15.3.16011, API 68.
   - Customer Service theme (`siteforce:cptBody`).
   - Each page is `siteforce:sldsOneColLayout` > `runtimeRegion` > `runtimeComponent` > one `c-` page component.
   - LWC runs with synthetic shadow DOM.
2. **Real page paths:**
   - Public: `/s/scplogin` and `/s/login/` (both render `c-scp-login`), `/s/scpregistration`, `/s/registrationconfirm`, `/s/securityquestion`, `/s/enrollmfa`, `/s/scpmfachallenge`, `/s/scpforgotpassword`, `/s/forgotpasswordverification`, `/s/verifysecurityquestion`, `/s/validate-password-recovery`, `/s/resetpassword`, `/s/scppasswordexpired`, `/s/scpaccountlocked`, `/s/scpsessiontimeout`, `/s/unknown-error`, `/s/error`, `/s/enroll-verification-locked`, `/s/portalhome`, `/s/profileupdatevalidation`.
   - Logged in, seen only as navigation targets in the code: `/s/` (named page `home`), `/s/scphome`, `/s/scpprofile` (and `&email=change`), `/s/scpidverified`, `/s/idpcontactprofileverification`.
   - Every link carries `?language=` with one of en_US, es, hy, zh_CN, zh_TW, ko, tl, vi.
3. **Ids.** Aura wrappers use global ids (`data-aura-rendered-by="123:0"`) that change per load, so do not target them. EDD templates use LWC scoped ids such as `email-input-{n}`, `password-input-{n}`, `emailError-{n}`, `ssn-{n}`, `passcodeInput-{n}`, `modalHeader-{n}`. Match these by prefix. Stable hooks are:
   - custom element tags (`c-scp-login`, `c-input-email`, `c-card`, ...);
   - literal `name`, `data-id` and `data-comp` values;
   - the `edd-*` classes.
4. **Login form (`c-scp-login`).**
   - Email: `input[type=email][name="email"]#email-input-{n}`, classes `form-control edd-input`.
   - Password: `input[type=password][name="Login password"]#password-input-{n}`, class `password-field`. The name really is "Login password".
   - Show/hide toggle: `span.edd-password-toggle[role=button]`.
   - Log In: `button[type=submit].edd-btn.edd-btn-primary`. Create Account: `button.edd-btn.edd-btn-secondary`.
   - Error card: `div[data-id="errorCard"]` with "Login Failed" / "The email or password you entered does not match our records."
   - Every page's `h1` is `h1.comp-header[data-id="skip-content"]`.
5. **Logged-in nav (`c-navigation`).** Markup is `nav.navbar.navbar-expand-lg.gold-bar` > `ul.navbar-nav` > `a.nav-link`, with:
   - "myEDD Home": classes `home-icon`, `ca-gov-icon-home`;
   - "My Profile": classes `profile-icon`, `ca-gov-icon-person`;
   - "Log Out": classes `logout-icon`, `ca-gov-icon-arrow-fill-left`.

   All links are `href="javascript:void(0)"`. The bar also has the hamburger `button.navbar-toggler` and a 29-minute session timer (`c-scp-timer`). Links that leave myEDD open a "Leaving myEDD" modal (`section[role=dialog][data-id="modalWrapper"]`).
6. **Home service labels:** "Select Your EDD Service", "Unemployment", "Disability and Paid Family Leave", "Benefit Overpayments". The captured markup that uses them is `button.edd-btn.edd-btn-primary.button-width.button-service-styles` with `name` = `ui_claimant`, `sdi_claimant` or `bos_payee`.
7. **Identity checks for each benefit program** (account recovery, `c-migrated-user-entitlements`). Inputs have `id`, `name` and `data-id` all equal to:
   - UI claimant: `zipCode`, `ssn` (last 5), `dob`;
   - SDI claimant: `ssn`, `driverLicense`, `dob`;
   - SDI employer: `employerAccountNumber`, `zipCode`;
   - Voluntary Plan provider: `vpPlanNumber`, `employerAccountNumber`;
   - SDI medical provider and representative: `medicalLicenseNumber`, `ssn` (last 4), `dob`;
   - Benefit overpayment payee: `claimantId`, `letterId`, `dob`.

   Each has its error message, for example "Enter the last 5 digits of your Social Security number."
8. **Brand tokens** (`c/globalStyles`):
   - Colours: primary #046B99, text #333, danger #D24532, focus #9746FF, success #16872E, warning #FDB81E, understated #E1F2F7.
   - Fonts: Public Sans for body (20px), Bree Serif for headings and buttons.
   - Inputs 60px tall with 15px radius and a #888 border; buttons also 15px radius and 60px tall.
   - Class stack: Bootstrap 5 + CA state template (`ca-gov-icon-*`) + SLDS.
9. **Back end, from Apex names:** Okta (registration, MFA, security question), Socure identity proofing (`IDP_CreateContactProfile.getSocureStatus`), and a legacy-account check (`CISL_CalloutChallenge.validateEntitlement`).

## Still missing

- Logged-in home/dashboard markup, `/s/scpprofile`, the IDP pages, `/s/portalhome`, `/s/profileupdatevalidation`, `/s/contactsupport`.
- The site font variable values (`--site-header-font`, `--site-body-font`).
- urlscan.io: this session's permission policy blocked the request, so I did not try it.

Budget: about 41 of my 220 helper calls used.

---

# Full report (save as REPORT.md)

## 0. Incident and warning

See the incident section above. The deleted files are recorded in `sources.tsv`. Nothing in this report comes from them.

## 1. Framework and versions

- **Apps.** Salesforce Experience Cloud on Aura: `siteforce:communityApp` and `siteforce:loginApp2`.
  - fwuid decodes to `...15.3.16011`; `serializationVersion` 1-15.3.16011-b; `"lav":"68"`.
  - LWCs register with apiVersion 58 and component `"av":"55.0"`.
  - Theme layout `siteforce:cptBody`; `themeLayoutType` "Inner" ("Login" for `/registrationconfirm`).
- **Page structure:** `siteforce:sldsOneColLayout` > `siteforce:runtimeRegion` > `siteforce:runtimeComponent` > `c:<page>`. Each page's bundle is `/s/sfsites/auraCmpDef?...&_def=sitelayout://siteforce-generatedpage-<view_uuid>.cNN`.
- **Static resources:** `ca_web_library` (`cagov.core.css`, `colorscheme-oceanside.css`, `cagov.core.js`, CaGov icon font), `edd_fonts` (public_sans, bree_serif, source_sans_pro), `jquery`, `bootstrap_datepicker`, `dropdown_ovrrides`, `custom_lightning_input_css`, `ca_images`, `ca_images_login` (`myEDD_Homepage_1.jpg`, `myEDD_WhiteSwoosh.svg`), `ca_icons`, `EDDFavicon`.
- **Archived `/s/enrollmfa` shell (grade A):** title "EDD Shared Customer Portal"; GTM-NHCC9Q8; GA4 G-FQKRWT9FKB; `body.loading` with `#auraLoadingBox`.

## 2. Route inventory

Files: `raw/routes_community_20261121.tsv`, `raw/routes_login_20261121.tsv`, `raw/routes_community_20231019.tsv`.

**Custom pages** (route path → `view_uuid` prefix → page component):

| Route | View uuid | Page component |
|---|---|---|
| /scplogin | 19706f21 | c-scp-login |
| /scpregistration | dd2d3056 | c-registration |
| /registrationconfirm | f003f630 | c-registration-verification |
| /securityquestion | dcc64e56 | c-security-question |
| /enrollmfa | 720924bd | c-enroll-m-f-a |
| /scpmfachallenge | 0b903b5d | c-mfa-challenge |
| /scpforgotpassword | a847be13 | c-scp-forgot-password |
| /forgotpasswordverification | 7b66546c | c-forgot-password-verification |
| /verifysecurityquestion | 52a6d6bd | c-forgot-password-security-question |
| /validate-password-recovery | 0e0d3300 | c-migrated-user-entitlements |
| /resetpassword | e981fe4f | c-reset-password |
| /scppasswordexpired | 3171d82b | c-scp-password-expired |
| /scpaccountlocked | 9fedd968 | c-account-locked-out |
| /scpsessiontimeout | 4143f4c5 | c-scp-session-timeout |
| /unknown-error | eed031bf | c-unknown-error |
| /error | e53b1221 | standard component |
| /enroll-verification-locked | 086e3aaa | not captured |
| /portalhome | 86ab0514 | not captured |
| /profileupdatevalidation | 404824fe | not captured |
| /contactsupport | e3c9234d | not captured |

**Standard template routes:** /profile/:recordId, /profile/home, /settings/home, /detail, /recordlist, /relatedlist, /files, /flow/:flowName, /global-search/:term, /topic, /topiccatalog, /question, /feed, /article, /toparticles, /createrecord, /contentdocument, /quip, /sfdcpage, /dashboard/related, /report/related.

**Login app (`/s/login`):**

| Path | Page | Notes |
|---|---|---|
| / | Login, COMM_LOGIN_PAGE | view 906c8f18; contains c-scp-login |
| /ForgotPassword | | |
| /SelfRegister | | |
| /CheckPasswordResetEmail | | |
| /error | | |

**Logged-in paths, from code (grade B):**

| Path | Where it appears |
|---|---|
| /s/ (named page `home`) | c-navigation `redirectToHome` |
| /s/ | c-enroll-m-f-a "myEDD Home" button |
| /s/scphome | c-navigation |
| /s/scpprofile | nav, enrolment, MFA |
| /s/scpprofile?...&email=change | change-email mode |
| /s/scpidverified | c-card, Socure status Accepted |
| /s/idpcontactprofileverification | c-card, Socure status In-progress |

The Wayback CDX also shows `/s/idp-mailing-address` and `/s/idp-review-customer-information` (200 in 2026-07).

## 3. Ids and stable targets

**Aura global ids** (`data-aura-rendered-by`; action ids such as "96;a") follow creation order and are unstable.

**LWC `gid("x")`** renders as `x-{n}`; `for` and `aria-*` references use the same suffix. Use prefix selectors. The gid call is grade B; the suffix format is LWC convention (grade C).

**Literal `name` values:**
- email, Login password, password, confirm-password, confirm-email, new-password, confirm-new-password
- answer, phone, smsButton, callButton
- ssn, zipCode, driverLicense, employerAccountNumber, vpPlanNumber, medicalLicenseNumber, claimantId, letterId, dob
- ui_claimant, sdi_claimant, bos_payee
- custom (language menu), btn1

**Literal `data-id` values:**
- skip-content, srAnnouncer
- errorCard, successCard, alreadyRegCard, systemMaintCard
- modalWrapper, childModal, childModalResentAgain, closeButton, content, footer
- dropdown, myFocussedLink
- length, letter, number, sym (password rules)
- the field ids listed under `name` above

**Literal `data-comp` values:** email-input, confirm-email-input, password-input, confirm-password-input, text-input, plus the field names.

**Navigation:** links are `javascript:void(0)` and navigation runs in JS. Synthetic shadow: Playwright pierces it; page `document.querySelector` may not (grade C).

## 4. Shared chrome

**`c-global-header`**
- `div[role=banner]` containing `c-scp-timer`, `c-alert-banner` (`BannerController.getBannerDetails`), `c-utility-header` and `c-navigation`.
- Props: `navbar` (shows the logged-in menu) and `pageName`.

**`c-utility-header`**
- Container: `div.utility-header`.
- CA.gov logo: `img.pos-rel.logo-height`, with `span.sr-only` "CA.gov".
- Language toggle: `a[name=custom].dropdown-toggle.body-text[data-bs-toggle=dropdown]`.
- Language items: `ul.dropdown-menu` > `a.dropdown-item[data-id=myFocussedLink][data-code][data-label]`.

**`c-navigation`** (reconstructed from the compiled fragments):

```html
<nav class="navbar navbar-expand-lg navbar-light bg-light gold-bar"><div class="container">
<a class="navbar-brand" href="javascript:void(0)"><img class="d-none d-lg-block d-md-block" alt="EDD Employment Development Department State of California Home"><img class="d-block d-lg-none d-md-none" alt="EDD Employment Development Department State of California Home"></a>
<button class="navbar-toggler nav-icon3" type="button" data-bs-toggle="collapse" data-bs-target="#navbarNavDropdown" aria-controls="navbarNavDropdown-{n}" aria-expanded="false" aria-label="Toggle navigation"><span class="navbar-toggler-icon open"></span></button>
<div class="navbar-collapse hideMenu" id="navbarNavDropdown-{n}"><ul class="navbar-nav">
<li class="nav-item"><a class="nav-link d-lg-grid text-lg-center active home-icon" aria-current="page" href="javascript:void(0)"><span class="ca-gov-icon-home nav-icon home-icon" aria-hidden="true"></span> myEDD Home</a></li>
<li class="nav-item"><a class="nav-link d-lg-grid text-lg-center profile-icon" href="javascript:void(0)"><span class="ca-gov-icon-person nav-icon profile-icon" aria-hidden="true"></span> My Profile</a></li>
<li class="nav-item"><a class="nav-link d-lg-grid text-lg-center logout-icon" href="javascript:void(0)"><span class="ca-gov-icon-arrow-fill-left nav-icon logout-icon" aria-hidden="true"></span> Log Out</a></li></ul></div></div></nav>
```

- The menu shows only when `navbar` is true.
- Log Out calls `MFAChallenge.closeSessionWithId`, then goes to the SLO URL or `/s/scplogin`.

**`c-global-footer`**
- `footer` > `div.top-footer.p-3` > `ul.help-links`: Conditions of Use, Privacy Policy, Accessibility, Contact EDD.
- `ul.social-icons.d-none` (hidden).
- `div.bottom-footer.p-3`: "Copyright © 2026 State of California".

**Modals (`c-modal-popup`, `c-app-modal`)**
- Wrapper: `section[role=dialog][aria-modal=true][data-id=modalWrapper][aria-labelledby=modalHeader-{n}][aria-describedby=modalBody-{n}]`.
- Inside: `button[title=Close]`, `h2#modalHeader-{n}.slds-modal__title`, `div#modalBody-{n}.slds-modal__content`.
- Footer: `div.slds-modal__footer.modal-btn-row` with `.edd-btn-secondary` and `.edd-btn-primary` buttons.
- Backdrop: `div.slds-backdrop.slds-backdrop_open`.
- Text: "Leaving myEDD" / "This link will open in a new tab. Your myEDD session will expire in 30 minutes."

**`c-card`**
- Root: `div.card.card-<type>-border[data-id=errorCard when autoscroll]` > `div.card-style.slds-p-around_medium.card-<type>` > `h2#cardTitle-{n}` > `span.<icon>` + `span.card-title-text`; body `div#cardBody-{n}`.
- Types and icons: error (`ca-gov-icon-info-line`), success (`ca-gov-icon-check-line`), warning (`ca-gov-icon-warning-triangle`), default, understated, understated2.
- When the header is "Verify Your Identity", the body gets a link that calls `getSocureStatus` and routes to the IDP pages. This is the logged-in home warning card.

**`c-message`**
- `div.edd-form-information` > `h1.comp-header[data-id=skip-content]` + `p.intro-text` + a `c-button` (`button[name].edd-btn.edd-btn-primary`).

## 5. Screens (grade B; source bundle in brackets)

Login (`c-scp-login`) is covered in fact 4 of the summary [cmpdef_login_20261209].
- Layout: `row justify-content-md-center edd-body`; hero `col-lg-6 left-section` with `img.loginleftimg`, `img.swoosh` and `h1` "Welcome to myEDD"; form `col-lg-6 right-section` with `h2.login-title` "Log In".
- Links and controls: `a.language-link.forget-pwd` "Forgot password?"; `p.text-size` "Don't have an account?"; Create Account button.
- Live region: `div.slds-assistive-text[data-id=srAnnouncer][role=status]`.
- Inline errors: `p#emailError-{n}` / `p#passwordError-{n}`, class `edd-alert-text text-danger`, with `span.ca-gov-icon-warning-circle.edd-required.pe-2`.

**Registration (`c-registration`)** [cmpdef_scpregistration_20261114]
- Email and confirm-email: `c-input-email` with names `email` / `confirm-email`.
- Password: `c-input-password name=password` with the live rules `p[data-id=length|letter|number|sym]`. The length text comes from the password policy at runtime; the other rule texts are "Use uppercase and lowercase letters", "Use a number" and "Use a symbol (such as !@#$)".
- `c-input-password name=confirm-password`.
- Language: `c-enhanced-dropdown` "Written Language Preference", an ARIA combobox. Trigger `div[role=combobox][tabindex=0]`; options `li[data-value][data-label][data-option=drop]` > `div[role=option]`.
- Terms checkbox: `input#flexCheckDefault-{n}[type=checkbox]` + `label.edd-checkbox__label`; error `p#checkBoxError-{n}` "You must agree to the terms and conditions."
- Submit: `button[type=submit].edd-btn.edd-btn-primary` "Submit".
- Outcomes: success "Check Your Email" with `c-button name=btn1`; failure "Oops, That Didn't Work".

**Security question (`c-security-question`)**
- Headings: "Set Up Security Question" or "Change Security Question".
- Question picker: `c-enhanced-dropdown[data-id=dropdown]`.
- Answer: `input#secQuestInput-{n}[name=answer][data-comp=text-input]`; error `p#secQuestAlert-{n}`.
- "Continue" submits.
- Next screen, "Set Up Login Verification": buttons "Text Message" / "Phone Call", link "Use my email instead."

**MFA enrolment (`c-enroll-m-f-a`, `c-enroll-s-m-s-factor`, `c-passcode`)**
- Text: `input#smsPhoneInput-{n}[name=phone][maxlength=14][placeholder="(___) ___ - ____"].user-phone-number`; `button[name=smsButton][data-type=submit]` "Text Code".
- Call: `input#callPhoneInput-{n}`; `button[name=callButton]` "Call My Phone".
- Code: `input#passcodeInput-{n}.form-control.edd-input.validate`; error `p#passcodeError-{n}`.
- Success: "Login Verification Confirmed" with a "myEDD Home" button.

**MFA challenge (`c-mfa-challenge`, `-factor-type`, `-factor-challenge`, `c-passcode`)**
- "Protect Your Account" with three `button.edd-btn.edd-mr-bottom.edd-btn-primary` factor buttons. Their labels come from the Protect_* labels, e.g. "Text Code", "Call My Phone", "Send Email".
- Code screen "Enter Verification Code". Resend modals: `c-app-modal[data-id=childModal|childModalResentAgain]`.
- Routes on to: scpaccountlocked, scppasswordexpired, securityquestion, scpprofile, scpsessiontimeout.

**Recovery**
- `c-scp-forgot-password`: "Forgot Password?", `c-input-email`, Cancel + Submit.
- `c-forgot-password-security-question`: `input#answerInput-{n}[name=answer]`.
- `c-migrated-user-entitlements`: "Select Your EDD Service" with service buttons named `ui_claimant` / `sdi_claimant` / `bos_payee`, then one identity form per program (see fact 7).
  - Text inputs look like `<input type="text" id="ssn-{n}" name="ssn" data-comp="ssn" data-id="ssn" variant="label-hidden" aria-describedby="ssnAlert-{n}">`, with `label.form-control-label` and `span.required-label` "*".
  - Errors: `p#ssnAlert-{n}.edd-alert-textssn.text-danger.d-flex.pt-1`.
  - Buttons: `div.btn-row` > `.edd-btn-secondary` "Cancel" + `button[type=submit].edd-btn-primary` "Next".
- `c-date-picker`: `input.form-control.edd-input.datepicker`, `span#basic-addon2-{n}.datepicker-toggle`, `span#dateFormat-{n}` "MM/DD/YYYY".
- `c-reset-password`: names `new-password` / `confirm-new-password`; success "Password Updated".

**Status pages**
- Password expired: "Your Password Expired".
- Account locked: "Account Locked".
- Session timeout: "Session Timeout".
- Unknown error: "Something Went Wrong", button "Go Back".

## 6. Logged-in screens

- **Not captured:** home, scphome, scpprofile, scpidverified, the idp* pages, portalhome, profileupdatevalidation. I also checked the 2023 and 2026 `app.js` and `bootstrap.js`: none of them holds any `c:` component.
- **Carries over (parts grade B, assembly grade C):** the chrome and nav, the 29-minute timer, the service labels and buttons, the "Leaving myEDD" modal, the "Verify Your Identity" card.
- **Profile page:** CSS hooks `.profile-screen .title-margin` and `.profile-screen .edd-mr-bottom`; Apex `UpdateProfile.getUserDetails`.

## 7. CSS

- **Brand tokens:** listed in fact 8.
- **Class families:**
  - `edd-*`: edd-btn, edd-btn-primary, edd-btn-secondary, edd-input, edd-form, edd-form-information, edd-mr-bottom, edd-mr-top-bottom, edd-alert-text, edd-required, edd-body, edd-password-toggle, edd-checkbox__label.
  - `card-*`.
  - Page layout: comp-header, intro-text, help-text, body-text, req-text, required-label, skip-link, left-div-form, center-div, main-content.
  - Bootstrap 5, `ca-gov-icon-*` icons, SLDS.
- **Overrides:** `dropdown_ovrrides` (`.lightning-combobox`, `.selectQuestion-combo.edd-combo-error`) and `custom_lightning_input_css` (`.custominputfield`, `.slds-has-error`, error colour #D24532).

## 8. Not found

- The logged-in bundles listed in section 6.
- The 2026-04-08 `/s/login/` capture is the Akamai "Access Denied" page.
- `/lwr`, `/projRes`, `/assets`: not used by this site.
- urlscan.io: blocked by this session's permission policy.
- Values of `--site-header-font` and `--site-body-font`.

## 9. Notes for the replica

- Login password input name is "Login password".
- Use `<base>-<n>` ids, and wrap widgets in custom element hosts.
- Give every page `h1.comp-header[data-id=skip-content]`; use `edd-btn` buttons and `javascript:void(0)` links.
- Language switch: `a[name=custom]` with `a.dropdown-item[data-code]` items.
- Use the real paths, e.g. `/s/scplogin`, `/s/scpregistration`, `/s/scpprofile`, and `/s/` for home.

## Files

All under `/tmp/claude-0/s/930073682295/scratchpad/dom/myedd/`:

- **Provenance:** `sources.tsv` (local path, source URL, capture timestamp, bytes; the two deleted files are marked).
- **`raw/`**
  - `community_app_20261121.js`, `community_bootstrap_20261121.js`, `community_app_20261121.css`
  - `login_app_20261121.js`, `login_bootstrap_20261121.js`
  - `cmpdef_<page>_<date>.js` (17 page bundles)
  - `community_app_20231019.js`, `community_bootstrap_20231019.js`
  - `resource_dropdown_ovrrides_20260528.css`, `resource_custom_lightning_input_css_20260617.css`
  - `aura_apex_20261029.json` (language list), `aura_navmenu_20251013.json`
  - `page_enrollmfa_20261114.html`, `page_s_login_20260408.html`
  - `cdx_*.txt`, `routes_*.tsv`, `sfsites_decoded.txt`
- **`extract/`**
  - `modules/*.js` (45 de-escaped custom components)
  - `templates/*.txt`
  - `labels.json` (296 labels)
  - `elements.json`, `ELEMENTS.md` (Appendix A)
- **`scripts/`:** `cdx.sh`, `fetch.sh`, `sfs.py`, `routes.py`, `extract.py`, `tmpl.py`, `elements.py`.

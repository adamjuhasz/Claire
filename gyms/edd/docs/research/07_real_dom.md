# 07. The real DOM: what we know, and how sure we are

Research date: 2026-12-10. Six agents searched the Wayback Machine, Common Crawl, other archives, GitHub and the open web. Three public myEDD pages were also read live through a hosted browser.

**The gym's myEDD pages now use these names, classes, tags and paths** (under `/myedd/s/...`). The gym-only additions and the guessed parts are listed in [../FIDELITY.md](../FIDELITY.md) under "myEDD markup". The SDI Online pages use the WebForms frame described under "The 2026 page shell"; the field names and ids inside them are the gym's own.

## Evidence grades

- **A**: seen in the HTML of that page.
- **B**: seen in a template, component, script or stylesheet for that page.
- **C**: inferred from a shared layout, a sister app, a screenshot or a framework habit.

## Where each part stands

| Part | Real technology | Best evidence | Grade |
| --- | --- | --- | --- |
| myEDD login, registration, forgot password | Salesforce Experience Cloud (Aura shell, Lightning Web Components), Bootstrap 5, CA state template | Live rendered pages, 2026-12-10 | A |
| myEDD other public screens (MFA, security question, reset, locked, timeout, account recovery) | same | Archived component bundles, June to December 2026 | B |
| myEDD logged-in home and profile | same | Parts only: nav, cards, labels, paths. Page bundles never archived | B for parts, C for the whole page |
| SDI Online page names | ASP.NET WebForms under `/DIAE/` | Wayback index, 2020 to November 2026 | A |
| SDI Online page markup, 2026 | ASP.NET WebForms, restyled | Nothing archived. Every capture is a redirect to sign-in | none |
| SDI Online look and wording, 2026 | | EDD tutorial screenshots, November 2026 | C |
| SDI Online id scheme | | Legacy app 2013 to 2015 (A for then), sister app UI Online January 2026 (B for that app) | C |

The gap that matters: **no source gives the 2026 markup of the SDI Online claim forms, claimant home, claim summary or payment history.** Archives cannot see behind login. Closing it needs a logged-in browser; see `tools/capture-dom/`.

## myEDD (myedd.edd.ca.gov)

Detail: `dom/lane-myedd.md`, `dom/myedd-elements.md` (one table per component, 45 components), `dom/myedd-templates/`, `dom/myedd-labels.json` (296 label strings), `dom/myedd-live-forms.txt`, route tables in `dom/myedd-routes-*.tsv`.

### How to target elements

- Ids carry a per-load suffix: `email-input-1-7`, `emailError-7`, `flexCheckDefault-1`. Match by prefix, never by the full id. Dropdown ids hold a random token (`edd-combo-ejzrbaka7if-12`).
- Aura wrapper ids (`data-aura-rendered-by="123:0"`) change on every load.
- Stable hooks: `name`, `data-id`, `data-comp`, the custom element tag (`c-scp-login`, `c-input-email`), and the `edd-*` classes.
- Links have no `href` in the live DOM (the templates say `href="javascript:void(0)"`); navigation runs in script.
- The pages have no `<form>` element. Script reads the fields and sends them.
- Every page has `h1.comp-header[data-id="skip-content"]`.
- Every URL carries `?language=` (en_US, es, hy, zh_CN, zh_TW, ko, tl, vi).

### Login, `/s/login/` and `/s/scplogin` (grade A)

| Element | Selector | Text |
| --- | --- | --- |
| Heading | `h1.comp-header[data-id=skip-content]` | Welcome to myEDD |
| Form title | `h2.login-title` | Log In |
| Email | `input[type=email][name="email"].form-control.edd-input`, id `email-input-1-{n}`, `autocomplete=off` | label Email |
| Email error | `p#emailError-{n}.edd-alert-text.text-danger` (has `d-none` until shown) | |
| Password | `input[type=password][name="Login password"].form-control.password-field`, id `password-input-1-{n}`, `maxlength=72` | label Password |
| Show or hide | `span.edd-password-toggle[role=button][tabindex=0]` | Show |
| Forgot password | `a.language-link.forget-pwd` (no href) | Forgot password? |
| Log in | `button[type=submit].edd-btn.edd-btn-primary` | Log In |
| Create account | `button.edd-btn.edd-btn-secondary` | Create Account |
| Failed login | `div[data-id="errorCard"]` | Login Failed / The email or password you entered does not match our records. (B) |

The password field's name really is `Login password`, with a space.

### Registration, `/s/scpregistration` (grade A)

| Element | Selector |
| --- | --- |
| Heading | `h1` "Create Your Account" |
| Email, confirm email | `input[name="email"]`, `input[name="confirm-email"]`, both `maxlength=128` |
| Password, confirm | `input[name="password"]`, `input[name="confirm-password"]`, class `password-field`, `maxlength=72` |
| Password rules | `p[data-id="length"]`, `[data-id="letter"]`, `[data-id="number"]`, `[data-id="sym"]` |
| Language | ARIA combobox: `div[role=combobox]`, `div[role=listbox]`, options `div[role=option]` with ids `edd-opt-{token}-{code}-{n}` |
| Terms | `input[type=checkbox].edd-checkbox__input#flexCheckDefault-{n}` with `label.edd-checkbox__label` |
| Terms error | `p#checkBoxError-{n}` "You must agree to the terms and conditions." (B) |
| Submit | `button[type=submit].edd-btn.edd-btn-primary` "Submit" |

### Forgot password, `/s/scpforgotpassword` (grade A)

`h1` "Forgot Password?", `input[name="email"]`, `button.edd-btn.edd-btn-secondary` "Cancel", `button[type=submit].edd-btn.edd-btn-primary` "Submit".

### Other public screens (grade B)

| Path | Component | Key fields |
| --- | --- | --- |
| `/s/registrationconfirm` | `c-registration-verification` | |
| `/s/securityquestion` | `c-security-question` | `c-enhanced-dropdown[data-id=dropdown]`, `input[name="answer"]` |
| `/s/enrollmfa` | `c-enroll-m-f-a` | `input[name="phone"]`, `button[name="smsButton"]` "Text Code", `button[name="callButton"]` "Call My Phone", code input `passcodeInput-{n}` |
| `/s/scpmfachallenge` | `c-mfa-challenge` | factor buttons "Text Code", "Call My Phone", "Send Email"; then "Enter Verification Code" |
| `/s/forgotpasswordverification`, `/s/verifysecurityquestion` | | `input[name="answer"]` |
| `/s/validate-password-recovery` | `c-migrated-user-entitlements` | service buttons `button[name="ui_claimant"]`, `[name="sdi_claimant"]`, `[name="bos_payee"]`; then `ssn`, `driverLicense`, `dob` for SDI |
| `/s/resetpassword` | `c-reset-password` | `new-password`, `confirm-new-password` |
| `/s/scppasswordexpired`, `/s/scpaccountlocked`, `/s/scpsessiontimeout`, `/s/unknown-error` | | status pages |

### Logged-in parts (grade B as parts, C as pages)

- Paths: `/s/` (home), `/s/scphome`, `/s/scpprofile`, `/s/scpidverified`, `/s/idpcontactprofileverification`, `/s/idp-mailing-address`, `/s/idp-review-customer-information`.
- Nav: `nav.navbar.navbar-expand-lg.gold-bar` with `a.nav-link` items "myEDD Home" (`.home-icon`), "My Profile" (`.profile-icon`), "Log Out" (`.logout-icon`).
- A session timer component (`c-scp-timer`), 29 minutes.
- Leaving myEDD opens a modal: `section[role=dialog][data-id="modalWrapper"]`, "Leaving myEDD".
- Home wording: "Select Your EDD Service", "Unemployment", "Disability and Paid Family Leave", "Benefit Overpayments".
- Identity proofing in 2026 runs on Socure inside myEDD, not ID.me.

### Brand tokens (grade B)

Primary #046B99, text #333, danger #D24532, focus #9746FF, success #16872E, warning #FDB81E. Body font Public Sans 20px; headings and buttons Bree Serif. Inputs and buttons 60px tall with 15px radius.

## SDI Online (sdio.edd.ca.gov)

Detail: `dom/lane-sdio.md`.

### Real page paths (grade A)

All under `/DIAE/Pages/`. Flat names, no draft id in the URL. Menu links carry `?__NodeID=NNN`.

| Real path | Gym page |
| --- | --- |
| `ExternalUser/ClaimantHome.aspx` | served at this address (`/sdio/home` passes through) |
| `ExternalUser/ExternalUserActionRequired.aspx` | served at this address (`/sdio/inbox` passes through) |
| `ExternalUser/ExternalUserActionRequiredItem.aspx` | served at this address; the open message is held in the session |
| `ExternalUser/ClaimantFormsAvailableToSubmit.aspx` | served at this address (`/sdio/apply` passes through) |
| `ExternalUser/ClaimantClaimSummary.aspx` | served at this address (`/sdio/claim/:claimId` passes through); the open claim is held in the session |
| `ExternalUser/ClaimantPaymentHistory.aspx` | served at this address (`/sdio/claim/:claimId/payments` passes through) |
| `ExternalUser/ClaimantClaimHistory.aspx` | History, served at this address (`/sdio/history` passes through). No picture of the page exists |
| `ExternalUser/ClaimantFormHistory.aspx` | Form History: the forms of the open claim (that this is what the page lists is a guess from its name) |
| `ExternalUser/UpdateClaimantPersonalProfileInformation.aspx` | SDI Online Profile, served at this address (`/sdio/profile` passes through) |
| `ExternalUser/UpdateClaimantPhoneNumber.aspx` | the profile's "Phone" edit page (`/sdio/profile/phones` passes through) |
| `ExternalUser/InitialClaim/InformationBeforeStartAndAfterFile.aspx` | DI `application-instructions` |
| `ExternalUser/InitialClaim/PersonalInformation.aspx` | DI `personal-information` |
| `ExternalUser/InitialClaim/InitialQuestions.aspx` | DI `eligibility` (guess) |
| `ExternalUser/InitialClaim/EmploymentSummary.aspx` | DI `employer-information` |
| `ExternalUser/InitialClaim/EmployerSearch.aspx` | DI `employer-search` |
| `ExternalUser/InitialClaim/AddNewEmployer.aspx` | DI `employer-details` |
| `ExternalUser/InitialClaim/BenefitPaymentOptions.aspx` | DI `benefit-payment-options` |
| `ExternalUser/InitialClaim/MedicalAuthorization.aspx` | DI `medical-authorization` |
| `ExternalUser/InitialClaim/Declaration.aspx` | DI `declaration` |
| `ExternalUser/InitialClaim/Confirmation.aspx` | DI `application-submitted` |
| `ExternalUser/PFLForm/InfoBeforeStartAndAfterFile.aspx` | PFL `before-you-start` |
| `ExternalUser/PFLForm/PFLFormAttachment.aspx` | the "Attachment" upload page of Add Bonding Document (which of the two upload pages owns the name is a guess) |
| `ExternalUser/ContinuedClaim/W134/DisabilityStatus.aspx`, `SubmitForm.aspx` | none |
| `Public/ExternalUser/NewAccountRegOptions.aspx` | "Create Your SDI Online Profile" (saved live copy, grade A) |
| `Public/ExternalUser/ClaimantTermsAndConditions.aspx` | registration "Terms and Conditions" |
| `Public/ExternalUser/ClaimantAccountVerificationInformation.aspx` | registration "Personal Information" (matched by name, a guess) |
| `Public/ExternalUser/ClaimantPersonalProfileInformation.aspx` | registration "Contact Information" (the tutorial calls this step "the Personal Profile Information screen"; still a guess) |
| `Public/ExternalUser/AccountSetupConfirmation.aspx` | registration "Profile Complete" (a guess) |
| `Public/Common/DIACustomError.aspx` | registration "Something Went Wrong" (a guess) |
| `Public/ExternalUser/SDIOnlineLandingPage.aspx`, `ReturnToLoginWithUserName.aspx`, `AutomatedBotPrevention.aspx` | none |

Not in any index: the Draft page, the Additional Information page, most PFL form pages.

### Sign-in hand-off (grade A)

- 2020 to 2022: Oracle Access Manager at `portal.edd.ca.gov`.
- April 2024 to June 2026: `myedd.edd.ca.gov/s/scplogin?redirectUrl=https://icam.edd.ca.gov/home/caeddicamext_sdio_1/...`.
- From September 2026: a direct redirect to `https://icam.edd.ca.gov/home/caeddicamext_newsdio_1/...`, a new Okta app named "newsdio". That URL then lands on the myEDD login page.

### The 2026 page shell (grade A, one saved live page)

A person saved the live `Public/ExternalUser/NewAccountRegOptions.aspx` from their browser in December 2026. It is the only SDI Online page seen as HTML. It shows the frame every page shares:

- ASP.NET WebForms with **one** master page. One `<form method="post" action="./Page.aspx" id="form">` holds the whole page.
- Hidden fields `__LASTFOCUS`, `__EVENTTARGET`, `__EVENTARGUMENT`, `__VIEWSTATE`, `__VIEWSTATEGENERATOR`, `__EVENTVALIDATION`; the `__doPostBack` script; scripts from `WebResource.axd`.
- Content controls are named `ctl00$main$X` with id `main_X`. The page title is `#pageTitle_ucScreen_lblHeader`. Errors go in `#pageTitle_ucScreen_pnlValidationSummary` (class `panel panel-error`), with the messages in `#pageTitle_ucScreen_validationSummary`.
- Buttons are `<input type="submit" class="button mb20">` (some with `button-width-auto`) and call `DisableMulticlick()`.
- Master page links: `cmdLogoCA`, `cmdBPO`, `cshPageHelp`, `cmdLoginLogout`. Links that leave the site have class `NavigationURL` and open a "Confirm Navigation" dialog.
- The "Automatic Log Out Warning" dialog, set up with a warning at 25 minutes and log out at 30.
- Style sheets: the California State Template (`cagov.core.css`, the Oceanside colour scheme) plus EDD's own `edd.custom.css` and `processbar.css`. Bootstrap 3 grid with an extra `col-xxs-12` size; rows are `row form-group`; grey boxes are `panel panel-understated`.
- Files load from `/DIAE/App_Themes/EDDTheme/`.

The gym's claim form pages (`src/views/webforms.tsx`, `src/sites/wizard.tsx`) reproduce this shell. The page saved was a public page with three buttons and no form fields, so it settles the shell and nothing inside a claim form step.

### Id scheme inside a form step (grade C for 2026)

The saved page fixes the prefix (`ctl00$main$`, id `main_`) and the `cmd` button prefix. It has no input fields. For those there are two data points, neither from 2026 SDI Online:

- **Legacy SDI app, 2013 to 2015** (`dia.edd.ca.gov/DIA/`, grade A for then). Two nested master pages. Ids drop the `ctl00_ctl00_` prefix: `main_main_cmdSubmit` (class `Button`), `main_main_frmIDMUser_prtUserName_ctl00_txtValue` (class `TextBox`), `main_main_lblMainHeading`, `main_main_validationSummary`. Names keep it: `ctl00$ctl00$main$main$cmdSubmit`. Left menu was an ASP.NET TreeView. Session warning at 25 minutes, logout at 30.
- **Sister app UI Online, January 2026** (a public browser extension that fills its forms, grade B for that app): `contentMain_contentMain_btnNext` on every page, `contentMain_contentMain_lblHeader`, radio groups `contentMain_contentMain_<ucForm>_<frm>_<prt>_ctl00_rblValue_{0,1}`.

Both share the `frm`/`prt`/`ctl00_<control>Value` pattern, so one framework is behind both. The gym applies that pattern under the 2026 prefix:

- name `ctl00$main$frm<Page>$prt<Field>$ctl00$<txt|rbl|ddl|chk|cbl|ful>Value`, id the same with `$` as `_` and the leading `ctl00` dropped;
- `<Page>` is the page's `.aspx` name; `<Field>` is the gym's own field name with a capital first letter. **The real field names are not known.**
- Radio lists number their options `_0`, `_1`; tick box lists post one name per box (`cblValue$0`).
- An answer that brings up a follow-up question posts the page back (`AutoPostBack`), and the server draws the follow-up. That the real pages do this for each such question is a guess from how WebForms apps of this kind are built.
- Tables are `GridView`s (`main_gv<Name>`, rows `GridRow` / `GridAlternatingRow`); a row link posts `Select$<row>` or `Delete$<row>`.

### Page names the gym made up (grade D)

These have no real path in any index. The names follow the style of the known ones:

| Gym page | Made-up name |
| --- | --- |
| DI address check | `InitialClaim/EmployerAddressValidation.aspx` |
| DI Additional Information | `InitialClaim/AdditionalInformation.aspx` |
| DI review | `InitialClaim/ReviewApplication.aspx` |
| DI view application | `InitialClaim/ViewApplication.aspx` |
| Get Claim Help, disability | `ClaimUpdateRequest.aspx`, `GeneralInformationRequired.aspx` |
| Get Claim Help, Paid Family Leave | `UpdateClaim.aspx`, `ClaimUpdateDetails.aspx` |
| We Found a Past Claim | `PastClaimFound.aspx` |
| Profile edit pages other than Phone | `UpdateClaimantMailingAddress.aspx`, `UpdateClaimantHomeAddress.aspx`, `UpdateClaimantCommunicationMethod.aspx`, `UpdateClaimantLanguage.aspx`, `UpdateClaimantPaymentOption.aspx` |
| View Application, from History or a claim | `ClaimantViewApplication.aspx` |
| The text of a notice, from "Link to Form" on an Inbox message | `ExternalUserActionRequiredForm.aspx` |
| Utilities, Help | `Utilities.aspx`, `Help.aspx` |
| Registration: Verify Your Identity (the ID.me button) | `Public/ExternalUser/ClaimantIdentityVerification.aspx` |
| Registration: We Cannot Verify Your Identity | `Public/ExternalUser/IdentityVerificationFailed.aspx` |
| Add Bonding Document: the claim list ("Form Attachment") | `PFLForm/PFLSelectClaimToAttachDocument.aspx` |
| Add Bonding Document: the page after the last Submit (the page itself is made up too) | `PFLForm/PFLFormAttachmentConfirmation.aspx` |
| PFL steps other than `InfoBeforeStartAndAfterFile.aspx` | `PFLForm/PFL<Step>.aspx` and `PFLForm/NewMother<Step>.aspx`; the full list is in `src/sites/pfl.tsx`. Proof of Relationship is `PFLProofOfRelationship.aspx`: the one other known name in the folder, `PFLFormAttachment.aspx`, belongs to the upload page. The PFL form has no employer search or add-employer page: the employer is typed on `PFLEmploymentInformation.aspx`, and its address check is `PFLEmployerAddressValidation.aspx` |

The survey after Submit is served at `ExternalUser/QuestionnairePage.aspx`. A page of that name exists on the live site (seen in an index from 2022). That it is the survey is a guess.

### The direct deposit page (grade C for looks, D for markup)

"Enter Your Banking Information" is not an SDI Online page. EDD's payment processor, Money Network, hosts it. The tutorial has one picture of it: no EDD header or step bar, labels above the boxes, a sample check, "Show" inside the account number boxes, a blue Submit button, and the processor's footer. The gym draws the page from that picture and serves it at `/moneynetwork/direct-deposit`, outside the SDI Online frame. Its address, markup, field names and error display on the live site are unknown; all of those are the gym's own. Whether the live page opens in the same tab, a new window or a frame is also unknown; the gym uses the same tab.

### 2026 look (grade C, from EDD's November 2026 tutorial)

- Top bar: SDI Online Home, myEDD, Utilities, Help, Log Out.
- Main nav: SDI Home, Inbox, New Claim, Draft, Profile, History.
- Home: Message Center ("Inbox [ New: 1 , Total: 1 ]"), an Apply button, four claim grids.
- Wizard step bar: Personal Information, Eligibility, Employer Information, Additional Information, Final Steps.
- Wizard buttons: Previous or Back, Cancel, Save as Draft, Next, Submit.

The gym already follows this wording and order.

### Sizes and spacing (grade C, measured from tutorial pictures)

EDD's `edd.custom.css` and `processbar.css` are not public and are in no archive. The gym's files of those names are stand-ins. Their numbers were measured on the tutorial screenshots, which show a 1280px wide page scaled down: body text Source Sans Pro 16px, title 38px, section headings 31px, step bar 69px tall, buttons 160 by 31, text boxes 393 by 35, labels right-aligned in the left half. Pages compared this way: Application Instructions, Eligibility, Employer Information (empty and with rows), Employer Search, Employer Details, the address check, Benefit Payment Options, Medical Authorization, Declaration, the survey and Application Submitted. Gaps agree to within about 3px. Personal Information was compared with an older screenshot. Banking, Additional Information, Review and the error panel have no picture to compare with.

## What turned out not to exist

- No saved SDI Online or myEDD page, HAR file, userscript or automation script for SDI Online on GitHub, gists, OpenUserJS or userstyles.world.
- Nothing for these hosts in arquivo.pt, archive.ph or urlscan.io's public window. Common Crawl has only the myEDD login shell and `robots.txt`. Archive-It, the Library of Congress and perma.cc could not be queried.
- The old Benefit Programs Online portal (`portal.edd.ca.gov`, retired June 2023) shares no ids or classes with myEDD.
- The Okta sign-in widget is not what users see in 2026; the Okta URLs land on the myEDD login page.

## How the data was gathered, and one correction

- `web.archive.org` was fetched through a hosted fetch service that renders pages in a browser.
- That rendering followed redirects out of the archive. Five files first filed as archive captures of `icam.edd.ca.gov` (dated 2024 to 2026) are in fact the live myEDD login page as it stood on 2026-12-10. The login table above is therefore live evidence, and `dom/lane-signin.md` carries a note saying so. Two more such fetches in the myEDD lane were deleted.
- After that, archived HTML was fetched only in the archive's rewritten mode.
- Two more public pages (registration, forgot password) were then read live on purpose, once each, with the owner's approval: plain page loads, no logins, no form posts, no account creation.

## What would close the gap

1. **Captures from a logged-in browser.** A person with an SDI Online account runs `tools/capture-dom/capture.js` on each page. It saves structure only, with personal details removed. This is the only route to grade A for the claim forms.
2. If no account is at hand: treat the UI Online 2026 id scheme as the working guess for SDI Online, and mark it as a guess in the gym.

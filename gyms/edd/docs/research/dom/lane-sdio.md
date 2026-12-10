> Lane report from a research agent, saved as written on 2026-12-10. Paths under `/tmp/...` pointed at a scratch folder that no longer exists; the extracts that matter are beside this file. See `../07_real_dom.md` for the summary and corrections.

# sdio lane: final report

Writing REPORT.md was refused, so the full report is below for you to save. `/tmp/claude-0/s/930073682295/scratchpad/dom/sdio/sources.tsv` and the files under `raw/`, `cdx/` and `tut/` are on disk. This lane used about 32 helper calls; the shared ledger stood at 111/700 after my last call.

## Short summary

**Wayback holds no 200 HTML, CSS, JS or `.axd` capture from `sdio.edd.ca.gov`, in any year (2020-2026).** Every `/DIAE/` capture is a 302 to sign-on. The only 200 on the host is `favicon.ico`. So there is no grade-A or grade-B DOM for the 2026 SDI Online pages.

What I did get:
- The full URL inventory (grade A).
- The sign-on redirect history, 2020 to 2026 (grade A).
- The legacy master page, menu and scripts from `dia.edd.ca.gov/DIA/`, 2015 (grade A for 2015, grade C for 2026).
- 2026 page layout and visible text from EDD's November 2026 tutorial screenshots (grade C; no ids).

**Coordinator questions:**
- **Does 2026 `/DIAE/` use the same master page and `Default.css`?** The evidence points to a new look on the same WebForms app.
  - Same app: the `/DIAE/Pages/ExternalUser/...` page names are identical in 2022 and in 2026-10/11 captures, still `.aspx` with `?__NodeID=` menu links.
  - New look: the November 2026 tutorial shows a CA.gov-template layout (top bar, horizontal nav, chevron step bar). The 2013-2015 page was a fixed 1000px table with a left TreeView menu.
  - Strength: moderate for the new look, none for ids. No byte of 2024-2026 `/DIAE/` markup exists in any archive I could reach.
- **Which id prefix (`main_main_` or `contentMain_contentMain_`) and which button prefix (`cmd` or `btn`) does `/DIAE/` use?** No SDI capture of any date shows it.
  - The only SDI evidence is legacy `dia.edd.ca.gov/DIA/`: `main_main_` with `cmd` buttons in 2013 (`main_main_cmdSubmit`), and `main_main_` with `lnk`/`lbl` in 2015.
  - The `frm*`/`prt*`/`ctl00_txtValue` pattern is common to both the legacy SDI app and 2026 UIO.
  - For 2026 `/DIAE/` this is grade C either way. I'd lean toward the UIO 2026 scheme (`contentMain_contentMain_`, `btn*`) only if the two apps were upgraded together, and nothing I saw proves that.
- **UIO check:** a CDX query for `uio.edd.ca.gov/UIO/*` 200 HTML since 2023 found a single capture, `.../Public/NewClaim/AddressInformation.aspx` (2026-11-02). Its replay lands on the archived myEDD `/s/login` page (an Aura shell), not the UIO page. It's marked "do not use" in sources.tsv.
- **Raw-mode check:** I fetched two HTML files in raw `id_` mode before the rule change. I checked both and both are archived bodies, not live pages: final URL on web.archive.org, archive-rewritten links, and content that fits the capture date. None were affected. They are marked in sources.tsv. All my other HTML fetches were in rewritten mode.

**Most useful facts:**
1. The 2026 real paths match the 2022 ones: `/DIAE/Pages/ExternalUser/ClaimantHome.aspx`, `ExternalUserActionRequired.aspx` (`?__NodeID=663`), `ClaimantFormsAvailableToSubmit.aspx` (`?__NodeID=242` and `666`), `ClaimantClaimSummary.aspx`, `ClaimantPaymentHistory.aspx`, and `InitialClaim/{InformationBeforeStartAndAfterFile, InitialQuestions, PersonalInformation, EmploymentSummary, EmployerSearch, AddNewEmployer, BenefitPaymentOptions, MedicalAuthorization, Declaration, Confirmation}.aspx`. PFL paths: `PFLForm/InfoBeforeStartAndAfterFile.aspx` and `PFLForm/PFLFormAttachment.aspx`. Paths are flat, with no draft id in the URL.
2. The sign-on hand-off changed three times:
   - 2020-2022: Oracle Access Manager at `portal.edd.ca.gov/obrareq.cgi`.
   - 2024-04 to 2026-06-11: `myedd.edd.ca.gov/s/scplogin?redirectUrl=https://icam.edd.ca.gov/home/caeddicamext_sdio_1/0oa33t8vhnv4OoUaO4h7/aln33tjvzxkm0TpCa4h7`.
   - From 2026-09-25: a direct 302 to `https://icam.edd.ca.gov/home/caeddicamext_newsdio_1/0oalpz8j8w7tVkmvr4h7/alnlpzcizhdlhwVQ04h7`, a new Okta app named "newsdio".
3. The app moved from `dia.edd.ca.gov/DIA/` (2013-2017) to `sdio.edd.ca.gov/DIAE/` (first capture 2020-07).
4. Legacy master page (2015): two nested masters. Names look like `ctl00$ctl00$main$main$X` and ids like `main_main_X`; the `ctl00_ctl00_` prefix is dropped. The left menu is an ASP.NET TreeView with id `main_leftMenu_ucExternalUserMainMenu_tvMainMenu`.
5. Legacy ids: language select `logoSeparator_logoSeparator_ddlLanguage`, validation summary `main_main_validationSummary` (2015) or `main_main_valSummary` (2013), heading `main_main_lblMainHeading`, and fields named like `main_main_frmIDMUser_prtUserName_ctl00_txtValue` with class `TextBox`. Buttons have class `Button`.
6. EDD's own scripts (2015): a session timeout of 25 minutes for the warning popup and 30 minutes for logout, via `SetupSessionTimeoutNotification(...)` with `/Pages/Public/Logout.aspx?status=AUTOMATICLOGOUT` and `/Pages/Public/SessionTimeoutNotification.aspx`; a 300x200 popup named `sessionTimeoutNotification`; and `DisplayHelpInNewWindow`.
7. Versions (2015): .NET 4.5.x, from `WebResource.axd` `t=` decoding to 2015-02-04, with ASP.NET 4 rendering (`aspNetHidden`, `aspNetDisabled`). There was no ScriptManager/`ScriptResource.axd` and no `WebUIValidation.js` on the captured public pages.
8. 2026 visible layout (tutorial, grade C):
   - Top bar: "SDI Online Home | myEDD | Utilities | Help | Log Out".
   - Main nav: "SDI Home | Inbox | New Claim | Draft | Profile | History".
   - Home page: a Message Center panel ("Inbox [ New: 1 , Total: 1 ]"), an `Apply` button, and four claim grids.
   - Claim wizard step bar: Personal Information, Eligibility, Employer Information, Additional Information, Final Steps.
   - Wizard buttons: `Previous`/`Back`, `Cancel`, `Save as Draft`, `Next`, and `Submit` on the last page. Required fields show a red asterisk with "* Indicates Required Field".

**Still missing:** any 2024-2026 `/DIAE/` markup, CSS or JS; validator, date-field and error-message markup; `__VIEWSTATE` (the fetch service strips hidden inputs); the real paths of the Draft page, the Additional Information page and the other PFL pages. Common Crawl index queries returned 504s or empty bodies. archive.ph and urlscan had nothing.

---

# REPORT.md (full text, please save as `/tmp/claude-0/s/930073682295/scratchpad/dom/sdio/REPORT.md`)

## 0. Bottom line

- **Wayback has no 200 HTML, CSS, JS or `.axd` capture from `sdio.edd.ca.gov` in any year.**
  - Every `/DIAE/` capture from 2020 to 2026-11 is a 302 to sign-on.
  - The only 200 is `favicon.ico` (2025-02 and 2026-10, same digest).
  - The 2022-2023 non-302 captures are 404s sharing one digest. They show a generic EDD 404 page ("Page Not Found ... Benefit Programs Online", © 2017), not the app's master page. File: `raw/sdio_404_robots_20220312.html`.
  - archive.ph: "No results" for both `sdio.edd.ca.gov` and `dia.edd.ca.gov`. urlscan.io: 0 results (its public search covers 30 days). Common Crawl indexes returned 504, empty bodies, or "No Captures" (2024-46).
- **All element-level evidence comes from the legacy app at `dia.edd.ca.gov/DIA/` (captures 2013-01 to 2015-06).** For 2026 it is grade C at most.
- **The evidence points to a new look on the same app.**
  - Paths and WebForms shape continue: `.aspx`, `?__NodeID=`, and the same `/DIAE/Pages/ExternalUser/...` names in 2022 and 2026.
  - EDD's November 2026 tutorial screenshots show a CA.gov-template layout, not the 2013-2015 table layout with a left TreeView.
  - Do not assume the legacy ids (`main_main_*`, `cmd*`, class `TextBox`/`Button`) for 2026. Only the ASP.NET naming convention (stripped `ctl00_` ids from nested content placeholders, Hungarian control prefixes, `frm`/`prt`/`ctl00_txtValue` composite controls) plausibly carries over.
  - The code lane's January 2026 UIO extension shows the sister app using `contentMain_contentMain_*` with `btnNext`. Whether `/DIAE/` uses that prefix is not shown by any SDI capture (grade C).

## 1. URL inventory (Wayback CDX, all years)

Sources:
- `cdx/all_urlkey.txt`: `url=sdio.edd.ca.gov/*`, `collapse=urlkey`, all years.
- `cdx/all_200.txt`: the same query with `filter=statuscode:200`; favicon only.
- `cdx/all_non302.txt`
- `cdx/sdio_202508_202609.txt`
- `cdx/dia_urlkey.txt`
- `cdx/dia_200.txt`
- `cdx/eddcagov_DIA.txt`
- `cdx/wwwedd_sdio.txt`: empty.

### sdio.edd.ca.gov: all behind login, all 302

| Path | First / latest capture | Note |
|---|---|---|
| `/` | 2021-05 / 2026-04-20 | 302 to `SDIOnlineLandingPage.aspx` |
| `/DIAE/Pages/Public/ExternalUser/SDIOnlineLandingPage.aspx` | 2021-05 / 2026-04-20 (revisit) | landing |
| `/DIAE/Pages/Public/ExternalUser/NewAccountRegOptions.aspx` | 2022-05 / 2025-08-27 | |
| `/DIAE/Pages/Public/ExternalUser/ClaimantTermsAndConditions.aspx` | 2022-05 / 2026-10-29 | |
| `/DIAE/Pages/Public/ExternalUser/ClaimantAccountVerificationInformation.aspx` | 2020-10 | |
| `/DIAE/Pages/Public/ExternalUser/ClaimantPersonalProfileInformation.aspx` | 2022-05 | |
| `/DIAE/Pages/Public/ExternalUser/AccountSetupConfirmation.aspx` | 2022-05 | |
| `/DIAE/Pages/Public/Common/DIACustomError.aspx` | 2022-05 | |
| `/DIAE/Pages/Public/Help/EDD.DIA.UserInterfaceHelp.htm` | 2022-03 | |
| `/DIAE/Pages/ExternalUser/ClaimantHome.aspx` (`?__NodeID=200`) | 2020-07 / 2026-10-06 | |
| `/DIAE/Pages/ExternalUser/ExternalUserActionRequired.aspx` (`?__NodeID=663`) | 2022-05 / 2026-10-06 | Inbox |
| `/DIAE/Pages/ExternalUser/ExternalUserActionRequiredItem.aspx` | 2022-05 / 2026-10-06 | |
| `/DIAE/Pages/ExternalUser/ClaimantFormsAvailableToSubmit.aspx` (`?__NodeID=242`, `?__NodeID=666`) | 2022-05 / 2025-06-09 | Apply / New Claim |
| `/DIAE/Pages/ExternalUser/ClaimantClaimSummary.aspx` | 2022-06 / 2026-10-06 | |
| `/DIAE/Pages/ExternalUser/ClaimantPaymentHistory.aspx` | 2026-11-08 | |
| `/DIAE/Pages/ExternalUser/ClaimantClaimHistory.aspx?__NodeID=209` | 2022-05 | History |
| `/DIAE/Pages/ExternalUser/ClaimantFormHistory.aspx` | 2024-04 | |
| `/DIAE/Pages/ExternalUser/ClaimantViewOfElectronicFormsSubmittedByMP.aspx` | 2022-06 / 2026-10-30 | |
| `/DIAE/Pages/ExternalUser/ClaimantClaimGeneralInformationRequired.aspx` | 2022-06 | |
| `/DIAE/Pages/ExternalUser/ClaimantClaimUpdateRequestConfirmation.aspx` | 2022-06 | |
| `/DIAE/Pages/ExternalUser/QuestionnairePage.aspx` | 2022-05 | |
| `/DIAE/Pages/ExternalUser/UpdateClaimantPersonalProfileInformation.aspx` (`?__NodeID=219`) | 2022-05 | Profile |
| `/DIAE/Pages/ExternalUser/UpdateClaimantPhoneNumber.aspx` | 2022-05 | |
| `/DIAE/Pages/ExternalUser/InitialClaim/InformationBeforeStartAndAfterFile.aspx` | 2022-05 / 2026-10-30 | |
| `/DIAE/Pages/ExternalUser/InitialClaim/InitialQuestions.aspx` | 2022-05 / 2026-10-29 | |
| `/DIAE/Pages/ExternalUser/InitialClaim/PersonalInformation.aspx` | 2022-05 / 2026-10-29 | |
| `/DIAE/Pages/ExternalUser/InitialClaim/EmploymentSummary.aspx` | 2022-05 / 2026-10-29 | |
| `/DIAE/Pages/ExternalUser/InitialClaim/EmployerSearch.aspx` | 2022-05 / 2026-10-29 | |
| `/DIAE/Pages/ExternalUser/InitialClaim/AddNewEmployer.aspx` | 2022-05 / 2026-10-29 | |
| `/DIAE/Pages/ExternalUser/InitialClaim/BenefitPaymentOptions.aspx` | 2026-10-30 | |
| `/DIAE/Pages/ExternalUser/InitialClaim/MedicalAuthorization.aspx` | 2026-10-30 | |
| `/DIAE/Pages/ExternalUser/InitialClaim/Declaration.aspx` | 2022-05 / 2026-10-30 | |
| `/DIAE/Pages/ExternalUser/InitialClaim/Confirmation.aspx` | 2022-05 / 2026-10-30 | |
| `/DIAE/Pages/ExternalUser/PFLForm/InfoBeforeStartAndAfterFile.aspx` | 2022-05 | |
| `/DIAE/Pages/ExternalUser/PFLForm/PFLFormAttachment.aspx` | 2024-03 | |
| `/DIAE/Pages/ExternalUser/ContinuedClaim/W134/DisabilityStatus.aspx` | 2025-08-04 | |
| `/DIAE/Pages/ExternalUser/ContinuedClaim/W134/SubmitForm.aspx` | 2025-08-04 | |

Never captured under `/DIAE/`:
- Other PFLForm pages, a Draft page, the Additional Information page.
- `Logout.aspx`, `SessionTimeoutNotification.aspx`.
- `App_Themes`, `Scripts/`, `Styles/`, `WebResource.axd`, `ScriptResource.axd`, `.ashx`.

### Legacy host dia.edd.ca.gov

Captured with status 200:
- `/DIA/App_Themes/Default/Default.css` (2015-06-27; fetched by the websearch lane).
- `/DIA/App_Themes/Default/Images/{LogoCA.gif, LogoEDD.jpg, footer_corners.gif}`.
- `/DIA/WebResource.axd`: 5 scripts and 4 GIFs (2015-06, 2017-02).
- `/DIA/Pages/Public/ExternalUser/NewAccountRegOptions.aspx?UserCultureInfo=en-US` (2015-06-26).
- `/DIA/Pages/Public/ExternalUser/ReturnToLoginWithUserName.aspx?UserCultureInfo=es-MX` (2013-01-23; websearch lane).
- `/DIA/Pages/Public/ExternalUser/bharosa_flash/bharosa.swf` (Oracle Adaptive Access, 2017).

Named in captured markup but never captured:
- `/DIA/Pages/Public/Logout.aspx?status=AUTOMATICLOGOUT`
- `/DIA/Pages/Public/SessionTimeoutNotification.aspx`

Other hosts:
- `edd.ca.gov/DIA/Pages/ExternalUser/ClaimantHome.aspx?` returned 404 (2017).
- `www.edd.ca.gov/dia/` is the 2008-2010 DIA project information site, not the app.

## 2. Sign-on hand-off (302 Location from Wayback "Got an HTTP 302" pages, grade A)

Files: `raw/sdio_302_*_rewritten.html`.

| Capture | Request | Location |
|---|---|---|
| 2020-07-09 | `ClaimantHome.aspx` | `https://portal.edd.ca.gov/obrareq.cgi?encquery=...agentid=wg_res ver=1 crmethod=2&cksum=...` (Oracle Access Manager WebGate) |
| 2022-05-25 | `InitialClaim/PersonalInformation.aspx` | the same OAM URL |
| 2024-04-16, 2025-06-09, 2025-08-04, 2025-08-27, 2026-06-11 | various | `https://myedd.edd.ca.gov/s/scplogin?redirectUrl=https%3A%2F%2Ficam.edd.ca.gov%2Fhome%2Fcaeddicamext_sdio_1%2F0oa33t8vhnv4OoUaO4h7%2Faln33tjvzxkm0TpCa4h7` |
| 2026-04-20 | `/` | `/DIAE/Pages/Public/ExternalUser/SDIOnlineLandingPage.aspx` |
| **2026-09-25, 2026-10-06** | `/.well-known/assetlinks.json`, `ClaimantHome.aspx` | **`https://icam.edd.ca.gov/home/caeddicamext_newsdio_1/0oalpz8j8w7tVkmvr4h7/alnlpzcizhdlhwVQ04h7`** |

The switch to the new Okta app `caeddicamext_newsdio_1` happened between 2026-06-11 and 2026-09-25. Response body sizes support it:
- 2026-10/11 captures: about 912-940 bytes, matching the 2026-10-06 newsdio redirect.
- 2024 to 2026-06 captures: about 1036-1069 bytes.

## 3. Legacy master page (2015). Grade A for 2015, C for 2026

Source: `raw/dia_NewAccountRegOptions_en_20150626.html`, from `https://web.archive.org/web/20150626235545id_/https://dia.edd.ca.gov/DIA/Pages/Public/ExternalUser/NewAccountRegOptions.aspx?UserCultureInfo=en-US`.
- Fetched in raw mode before the rule change. Checked: it is the archived body.
- Public page, but it uses the same menu user control (`ucExternalUserMainMenu`) as the logged-in pages.
- Its ids match the 2013 `ReturnToLoginWithUserName.aspx` that the websearch lane fetched.

Hidden inputs:
- The fetch service strips `<input type=hidden>`. The `aspNetHidden` divs came back empty.
- Script references prove `__EVENTTARGET`, `__EVENTARGUMENT` and `main_leftMenu_ucExternalUserMainMenu_tvMainMenu_{ExpandState, SelectedNode, PopulateLog}` exist.
- `__VIEWSTATE` was not seen.

Page structure:
- `<form method="post" id="form" autocomplete="off">` wraps a `<table style="width:1000px">` with these rows:
  1. Header: logos, Help, Login/Logout.
  2. `td.LogoSeparator`: the language select.
  3. `div#pnlSkipContent` holding `table.DefaultTable`, which holds `td.LeftColumnMenu` (the TreeView) and `td.MainContent` > `div#main_pnlSkipContent`.
  4. `td.FooterSeparator`: footer links.
  5. `td.Footer`: "EDD - Confidential" / "Copyright © 2010".

Id generation:
- Nested masters: names look like `ctl00$ctl00$main$main$X` and client ids like `main_main_X`.
- The menu sits under `ctl00$ctl00$main$leftMenu$ucExternalUserMainMenu$...`.
- The `ctl00_ctl00_` prefix is stripped from client ids.
- Ids are stable across loads. TreeView node ids `...tvMainMenun0..n4` are positional.

| Role | Tag | id | name | class / notes |
|---|---|---|---|---|
| Form | form | `form` | | `post`, `autocomplete=off` |
| CA logo | input image | `cmdLogoCA` | `ctl00$ctl00$cmdLogoCA` | `aspNetDisabled` |
| EDD logo | input image | `cmdLogoEDD` | `ctl00$ctl00$cmdLogoEDD` | `aspNetDisabled` |
| Skip link | a | `skip_cmdSkipContent` | | "Skip to main content" |
| Help | span | `cshPageHelp` | | `ContextSensitiveHelp` |
| Login/Logout | a | `cmdLoginLogout` | | "Login" |
| Language label | span | `logoSeparator_logoSeparator_lblLanguage` | | |
| Language select | select | `logoSeparator_logoSeparator_ddlLanguage` | `ctl00$ctl00$logoSeparator$logoSeparator$ddlLanguage` | options `en-US`, `es-MX` |
| Menu header | span | `main_leftMenu_ucExternalUserMainMenu_lblMainMenu` | | inside `p.MenuHeader` |
| Menu | div (TreeView) | `main_leftMenu_ucExternalUserMainMenu_tvMainMenu` | `ctl00$ctl00$main$leftMenu$ucExternalUserMainMenu$tvMainMenu` | items `td.MenuItem(.LeafMenuItem)` > `a.MenuItem#...tvMainMenun{N}` |
| Validation summary | span | `main_main_validationSummary` (2015), `main_main_valSummary` (2013) | | `color:#666699` |
| Heading | h1 > span | `main_main_lblMainHeading` | | |
| Labels | span | `main_main_lbl*` | | `title=""` |
| Link buttons | a | `main_main_lnkClaimantRegistration`, `main_main_lnkMedicalProviderRegistration`, `main_main_lnkMedicalProviderRepRegistration`, `main_main_lnkEmployerReg`, `main_main_lnkVPEmployerReg` | | |
| Text field (2013) | input | `main_main_frmIDMUser_prtUserName_ctl00_txtValue` | `ctl00$ctl00$main$main$frmIDMUser$prtUserName$ctl00$txtValue` | `TextBox` |
| Submit (2013) | input | `main_main_cmdSubmit` | `ctl00$ctl00$main$main$cmdSubmit` | `Button` |

Snippet:
```html
<span id="main_main_validationSummary" style="color:#666699;"></span>
<h1><span title="" id="main_main_lblMainHeading">SDI Registration Instructions</span></h1>
<a id="main_main_lnkClaimantRegistration">Continue to Claimant Registration</a>
```
```js
SetupSessionTimeoutNotification('1500000','1800000','/DIA/Pages/Public/Logout.aspx?status=AUTOMATICLOGOUT','/DIA/Pages/Public/SessionTimeoutNotification.aspx');
```

## 4. Scripts, styles and versions (2015, grade A)

Scripts:
- `raw/dia_WebResource_Z7Gm_20150627.js`: ASP.NET WebForms.js.
- `raw/dia_WebResource_3AUe_20150627.js`: TreeView.js.
- `raw/dia_WebResource_xN9d_20150627.js`: Focus.js.
- `raw/dia_WebResource_qvxN_20150627.js`: **EDD custom** session heartbeat. Functions `SetupSessionTimeoutNotification`, `ShowSessionTimeoutNotification` (opens a 300x200 window named `sessionTimeoutNotification`) and `LogoutSession`.
- `raw/dia_WebResource_vlaQ_20150627.js`: **EDD custom** `OpenUrlInNewWindow` and `DisplayHelpInNewWindow`.
- No `WebUIValidation.js` and no `ScriptResource.axd` were captured.

Versions:
- `WebResource.axd` `t=635586452020000000` decodes to System.Web built 2015-02-04, i.e. .NET 4.5.x.
- The EDD custom assembly `t=635665512520000000` decodes to 2015-05-06.

`Default.css` class families (file: `../websearch/raw/wb_dia_Default_20150627.css`):
- Layout: `DefaultTable LeftColumnMenu LeftColumnTop MainContent LogoSeparator Footer FooterSeparator`.
- Menu: `MenuHeader MenuItem LeafMenuItem`.
- Tabs: `Tab TabItem TabSelectedItem`.
- Forms: `VerticalForm VerticalFormRowWhiteBackGround TextBox Button RadioButtonList Col1-4`, and the align classes.
- Grids: `Grid GridHeader GridRow GridAlternatingRow GridSelectedRow GridEmptyRow GridPager GridSorted*`.
- Messages: `ErrorText`.
- h1: color `#003399` with a dashed bottom border.

## 5. 2026 screens (grade C: screenshots, no DOM)

Source: EDD tutorial "File Your Disability Claim Online", Last Updated November 2026 (`../websearch/raw/tut_file_claim.pdf`). I rendered pages to `tut/montage.png`, `tut/hi06-06.png` and `tut/hi10-10.png`.

Common header and footer:
- Dark blue CA.gov top bar: "SDI Online Home | myEDD | Utilities | Help | Log Out".
- EDD logo, then main nav "SDI Home | Inbox | New Claim | Draft | Profile | History", with a gold rule below.
- Footer: "Back to Top | Contact EDD | Conditions of Use | Privacy Policy | Accessibility".

SDI Online Home:
- "Message Center" panel with "Inbox [ New: 1 , Total: 1 ]".
- "Apply for Benefits" with an `Apply` button.
- Grids: Current Disability Claims (Claim ID / Status / Claim Effective Date), Pending Disability Applications (with Date Submitted and Receipt Number), Current PFL Claims, Pending PFL Applications.
- "Share Your Feedback".

Claim wizard:
- Chevron step bar: 1 Personal Information, 2 Eligibility, 3 Employer Information, 4 Additional Information, 5 Final Steps.
- Screens in order:
  1. Apply for Benefits
  2. We Found a Past Claim
  3. Application Instructions
  4. Personal Information (Section 1 read-only; Section 2 Other Names and SSNs)
  5. Eligibility
  6. Employer Information ("Current Employers" grid, `Add Employer`)
  7. Employer Search (`Search`, `Employer Not Found`)
  8. Employer Details
  9. Employment Details (Add Employer) / Address Validation (Yes/No)
  10. Benefit Payment Options (Direct Deposit / Debit Card / Mailed Checks, plus "I have reviewed..." checkbox)
  11. Enter Your Banking Information
  12. Medical Authorization (HIPAA)
  13. Declaration / Review and Submit
- Buttons: `Previous`/`Back`, `Cancel`, `Save as Draft`, `Next`/`Submit`.
- Required fields: red `*` with "* Indicates Required Field".

## 6. Real path to replica page map

Matched by title and order (grade C). sdio.tsx is mounted at `/sdio`.

| Real path | Replica |
|---|---|
| `Public/ExternalUser/SDIOnlineLandingPage.aspx` | entry from myedd.tsx; no direct page |
| `Public/ExternalUser/NewAccountRegOptions.aspx`, `ClaimantTermsAndConditions.aspx`, `ClaimantAccountVerificationInformation.aspx`, `ClaimantPersonalProfileInformation.aspx`, `AccountSetupConfirmation.aspx` | register.tsx `/register`, `/register/terms`, `/register/identity`, `/register/personal`, `/register/phone*` |
| `ExternalUser/ClaimantHome.aspx` | sdio.tsx `/sdio/home` |
| `ExternalUser/ExternalUserActionRequired.aspx` | `/sdio/inbox` |
| `ExternalUser/ExternalUserActionRequiredItem.aspx` | `/sdio/inbox/:id` (+ `/form`) |
| `ExternalUser/ClaimantFormsAvailableToSubmit.aspx` | `/sdio/apply` |
| (Draft page; real path not captured) | `/sdio/draft` |
| `ExternalUser/UpdateClaimantPersonalProfileInformation.aspx` | `/sdio/profile`, `/sdio/profile/:section` |
| `ExternalUser/UpdateClaimantPhoneNumber.aspx` | `/sdio/profile/phones` |
| `ExternalUser/ClaimantClaimHistory.aspx`, `ClaimantFormHistory.aspx` | `/sdio/history` |
| `ExternalUser/ClaimantClaimSummary.aspx` | `/sdio/claim/:claimId` |
| `ExternalUser/ClaimantPaymentHistory.aspx` | `/sdio/claim/:claimId/payments` |
| `ExternalUser/ClaimantViewOfElectronicFormsSubmittedByMP.aspx` | no clear replica (closest: `/sdio/claim/:claimId/application`) |
| `ExternalUser/ClaimantClaimGeneralInformationRequired.aspx`, `ClaimantClaimUpdateRequestConfirmation.aspx` | `/sdio/claim/:claimId/help` (guess) |
| `ExternalUser/QuestionnairePage.aspx` | `survey` page in di.tsx / pfl.tsx (guess) |
| `InitialClaim/InformationBeforeStartAndAfterFile.aspx` | wizard di.tsx `application-instructions` |
| `InitialClaim/PersonalInformation.aspx` | di.tsx `personal-information` |
| `InitialClaim/InitialQuestions.aspx` | di.tsx `eligibility` (guess) |
| `InitialClaim/EmploymentSummary.aspx` | di.tsx `employer-information` |
| `InitialClaim/EmployerSearch.aspx` | di.tsx `employer-search` |
| `InitialClaim/AddNewEmployer.aspx` | di.tsx `employer-details`, `address-validation` |
| (Additional Information; real path not captured) | di.tsx `additional-information` |
| `InitialClaim/BenefitPaymentOptions.aspx` | di.tsx `benefit-payment-options` (+ `banking-information`) |
| `InitialClaim/MedicalAuthorization.aspx` | di.tsx `medical-authorization` |
| `InitialClaim/Declaration.aspx` | di.tsx `declaration` (+ `review-application`) |
| `InitialClaim/Confirmation.aspx` | di.tsx `application-submitted` |
| `PFLForm/InfoBeforeStartAndAfterFile.aspx` | pfl.tsx `before-you-start` |
| `PFLForm/PFLFormAttachment.aspx` | pfl.tsx, the "Attachment" upload page (`/sdio/bonding-document*` redirects there) |
| (other PFLForm pages; not captured) | pfl.tsx `instructions`, `personal`, `employment`, `employer-*`, `additional`, `certification`, `child-address`, `proof`, `declaration`, `survey`, `confirmation`, and the new-mother flow |
| `ContinuedClaim/W134/DisabilityStatus.aspx`, `SubmitForm.aspx` | none (closest: `/sdio/inbox/:id/form`) |

For the replica: the real URLs are flat `.aspx` names, with no draft id in the path, and menu links carry `?__NodeID=NNN`.

## 7. Looked for and not found

- A 200 for any HTML, CSS, JS or axd on `sdio.edd.ca.gov`, in any year.
- Anything under `/DIAE/` for `App_Themes`, `WebResource.axd`, `ScriptResource.axd`, `.ashx`, `Scripts`, `Styles`.
- Domain-wide CDX queries with a DIAE or SDIO filter: the CDX server returned 502 or 500.
- sdio test or UAT hostnames: none in the public recon list.
- archive.ph and urlscan: none. Common Crawl: no usable results.
- Validator, date-field and error markup.
- `__VIEWSTATE`: stripped by the fetch service.
- UIO 2026: the one 200 capture (`uio.edd.ca.gov/UIO/Pages/Public/NewClaim/AddressInformation.aspx`, 2026-11-02) replays as the archived myEDD login page, so it is unusable. It's marked in sources.tsv.

## 8. Fetch-mode note

- Rewritten Wayback HTML keeps ids, names and classes; only URLs are rewritten, and a toolbar is added.
- Two HTML files were fetched in raw `id_` mode before the rule change: `raw/dia_NewAccountRegOptions_en_20150626.html` and `raw/sdio_404_robots_20220312.html`. Both were checked and both are archived bodies. Neither is affected.

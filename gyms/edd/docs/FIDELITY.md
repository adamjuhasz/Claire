# How close the gym is to the real site

Read this before trusting a trial result as a forecast of how an agent will do on the real EDD site.

## Where the ground truth came from

The live myEDD and SDI Online sites could not be opened from the build environment: they answer automated browsers with "Access Denied", and a real account needs a real Social Security number. Two myEDD pages were checked against copies of the live pages saved from a person's browser (see "myEDD markup"). One public SDI Online page was saved the same way; it shows the frame every SDI Online page shares (see "SDI Online claim form markup"). Nothing else was checked against the live site. The gym is built from:

| Source | Used for |
| --- | --- |
| EDD's SDI Online tutorial PDFs, dated November 2026, which contain screenshots of the real app (file a disability claim; registration; manage your profiles; bonding for fathers and mothers; foster and adoptive parents; new mothers moving from disability to bonding; physician forms) | Page order, titles, labels, options, button names, on-screen help text, status names |
| Older tutorial PDFs (June 2023, January 2024, July 2026) | Screens the November 2026 set leaves out: the full Claim Update Request list, the duplicate claim alert, the legacy form sections |
| EDD paper forms: DE 2501, DE 2501F, DE 2501FP, DE 2517, DE 429D, DE 2525XX, DE 1000A | Questions the screenshots do not show; notice wording |
| EDD web pages (eligibility, claim process, benefit amounts, hours of operation, myEDD FAQ) and the Unemployment Insurance Code and Title 22 regulations | Rules: base period, benefit formula, deadlines, waiting period, bonding window, hours |
| EDD's DE 2589 weekly benefit table (January 2026) | The benefit formula. `@claire/edd-rules` reproduces all 1,716 rows |
| Saved copies of live myEDD pages (Create Your Account, Check Your Email), December 2026 | The exact DOM, stylesheets and layout of those two screens |
| A saved copy of one live SDI Online page (`NewAccountRegOptions.aspx`), December 2026 | The SDI Online page frame: the one form and its hidden fields, control naming, the error panel, buttons, the master page links, the log out warning, the style sheet and script names |
| The California State Template v5 (public) | The base style sheet, scripts and icon font the SDI Online pages load |
| Archived copies of the compiled myEDD components, June to December 2026 | Each component's template, stylesheet, messages and behaviour, read as text. None of that code runs in the gym |

Videos, Reddit and parenting forums could not be reached from the build environment. The one community source found (a paid call-back service's thread pages) was judged unreliable and used only as a hint at what goes wrong for people.

The notes, with every item tagged verbatim, paraphrased or inferred, are in [research/](research/). They cite screenshot files that were kept outside the repo.

## What is taken from the sources

These follow the tutorials closely. Where a label, option or sentence is on a screenshot, the gym uses the same words.

- **myEDD**: login page, "Verify Your Identity" and "Enter Verification Code" (5-minute codes), account creation and email confirmation (48 hours), security question and login verification setup, lockout wording, password rules, forgot-password flow, myEDD Home tiles.
- **SDI Online registration**: the four profile cards, Terms and Conditions, personal information, phone verification, address check with the suggested address, review, the ID.me hand-off, gender identity, other last names, contact and language preferences, the EDD Customer Account Number.
- **SDI Online shell**: top bar and tabs (SDI Home, Inbox, New Claim, Draft, Profile, History), Message Center, the four claim tables, "No Results Found".
- **DI application (2026 version)**: the five steps and their names, Application Instructions, Personal Information, every Eligibility question and its help text, employer search and details, the address check, Benefit Payment Options, banking page and its hints, Medical Authorization, Declaration, the survey, "Application Submitted" with the receipt number text.
- **PFL bonding application (DE 2501F)**: prescreening questions, Before You Start, the instructions page with the e-signature box, the five steps, Additional Questions, Bonding Certification for birth, adoption and foster placement, the proof of relationship list, Declaration, confirmation, and the document attachment pages (file types, 5 MB limit, 10-day deadline).
- **New Mother form (DE 2501FP)**: the Inbox message, "Forms Available to Submit Online", and the four steps of the form.
- **After filing**: Claim Summary fields, status names ("Medical Certification Needed", "No Action Needed", "Additional Information Needed", "Claim Active", "Payments Stopped"), Get Claim Help and its request types, Inbox and notice names.
- **Rules**: 2026 maximum weekly benefit ($1,765), the 70% and 90% tiers, the $300 minimum, base period quarters, the 7-day DI waiting period, DI filing from day 9 to day 49, PFL filing within 41 days, 8 weeks of bonding within 12 months, 6 weeks after a vaginal delivery and 8 after a cesarean, employer Voluntary Plans, registration hours.

## What is inferred

The sources do not show these. The gym fills them with what a state benefits site would plausibly do. An agent tuned to the exact wording here may meet different wording on the real site.

**Error messages, nearly all of them.** The tutorials show almost no error states. On the claim form the messages are listed in the live site's error panel under the page title (the panel is real, its contents are not), and the row of each field in error is marked. Messages read like "Disability Start Date is required." and "Last Day Worked cannot be after Disability Start Date (10-05-2026)." Only the lockout text, the "Log In Failed" idea and a few hints (routing number 9 digits, account number 5-17 digits) come from sources.

**Validation rules.** Which fields are required follows the asterisks on the screenshots. Cross-field rules (dates in order, bonding window checked on the form, phone and ZIP formats, the 10-employer limit) are inferred.

**DI Step 4, Additional Information.** The tutorial names the step but shows no screenshot. The whole page is built from the paper DE 2501 questions and the legacy screens. It appears only when an Eligibility answer needs follow-up (state worker, work while disabled, employer pay, workers' compensation, recovery home, custody).

**Other inferred pieces**

- Session timeout dialog text. The 30-minute limit is from the myEDD FAQ.
- Lockout after exactly 5 wrong passwords. EDD says "too many".
- The list of security questions and the gender identity options beyond those visible.
- Employer search matching by the start of the name. The employer list offers only "Delete", as the screens show; a wrong entry is deleted and added again.
- On the PFL Employment Information page: the International address fields (the pictures show the US ones only), what the address check does when the claimant answers No, and that the employer's last day worked is the date given on Additional Questions.
- The switch between the regular bonding form and the New Mother form based on the prescreening answers.
- History, View Application and Utilities pages: layout inferred from partial screenshots. Payment Activity has no picture at all; its layout is the gym's.
- What SDI Online shows after a claim update is sent. The gym returns to Claim Summary with a notice. It also takes updates on a pending claim, though the tutorial says the option is not offered for those.
- The "We Found a Past Claim" screen for DI (the source shows it for PFL), and the 60-day window applied to DI.
- Drafts: 30-day retention is from the tutorials; the rule that an unsaved application is lost at logout is inferred.
- Notice bodies. Titles and form numbers are real; the text is written to carry the same facts.
- All back-office timing (doctor certifies in 2 days, decision in 5, document review in 2, payments every 14 days). Real timing varies widely and is usually slower.
- How a late claim loses benefits (the late days are not paid). The law leaves this to a good-cause decision.
- The wage check that stalls a claim when wages are on file under another last name. The real cause and wording of such requests is not documented.
- The system error page text, and the maintenance page.
- SDI Online pages outside the claim form (Profile, History, registration, document upload): URLs, form field names, element ids. That markup is still the gym's own. The claim form and the pages around it are covered in "SDI Online claim form markup".

## myEDD markup

The real myEDD is a script-driven app: Lightning Web Components inside a Salesforce Experience Cloud page. The gym is moving to the same thing, page by page.

### Pages that run as real Lightning components

**Log In** (`/myedd/s/login`), **Create Your Account / Check Your Email** (`/myedd/s/scpregistration`), the **verification code step** (`/myedd/s/scpmfachallenge`: Protect Your Account, Enter Verification Code, Verification Code Expired), the **security question** (`/myedd/s/securityquestion`: Set Up or Change Security Question, Security Question Saved, Set Up Login Verification), **login verification setup** (`/myedd/s/enrollmfa`: phone number, code, confirmed, expired), **Account Locked** (`/myedd/s/scpaccountlocked`), **Session Timeout** (`/myedd/s/scpsessiontimeout`) and **Something Went Wrong** (`/myedd/s/unknown-error`).

- The page is the Experience Cloud shell with one root component mounted in it. The components are compiled with Salesforce's open-source LWC compiler from source in `myedd-app/modules/`, written to give the live components' markup, public methods, events, messages and flow.
- There is no `<form>`, links have no real `href`, and nothing is marked `data-gym` except the simulation banner. Script reads the fields and calls the backend at `/myedd/apex/<Class.method>`, with the live method names and answer shapes.
- The page head links the live site's stylesheets in the live order (`src/public/myedd/site/`), and each component carries the stylesheet the live page applies to it.
- Every address carries `?language=`.

How these were checked:

| Check | What it compares | Result |
| --- | --- | --- |
| `tests/myedd-ui.test.ts`, DOM outline | Every element, class and attribute under the root component against a saved live page (`tests/fixtures/myedd/*.outline.txt`) | Create Your Account and Check Your Email match element for element |
| `scripts/layout-diff.ts` | Each element's box and 24 computed styles against the saved live page, rendered with none of its scripts | No difference on either screen (229 and 116 elements, 1280 px wide) |
| `tests/myedd-ui.test.ts`, behaviour | Validation messages, the password checklist, account creation, resend, duplicate and Gmail rules, language switch, login outcomes, sending, resending and checking a code, saving a security question, setting up a text or a call | Follows the archived component code |

Only the registration screens have a saved live copy. The other pages take their templates, stylesheets and logic from the archived components, so their outline and layout are not yet checked against the live page.

The verification step, as the live components run it:

- One address, two screens. "Protect Your Account" names the way the code goes out (email, or the text or call the account set up, with "Send code by email." as the other way). Sending a code moves to `#code`; an expired code moves to `#expired`, which offers only "Back to Login".
- The code field drops anything that is not a digit. An empty field shows "Enter your verification code." without asking the server.
- A wrong code redraws the form under an "Incorrect Code" card. Resend opens a dialog ("Email Resent", or "Email Already Sent" when asked too soon).
- The page keeps the sent factor in `localStorage`, so a reload on `#code` stays on the code screen.

First-login setup, as the live components run it:

- An account with no security question is sent to `/securityquestion#squestion` after its code. The page checks the answer itself (4 to 60 characters, letters, digits and spaces only); the sign-in service also refuses an answer taken from the question or equal to the password. Saving moves to `#success`, and "Continue" to `#auth`.
- `#auth` is the choice of how codes are sent. The live component names the "Text Message" button `phone` and the "Phone Call" button `text`. "Use my email instead." makes no call: codes stay on email and the page goes to myEDD Home.
- `/enrollmfa?enroll=text|phone` takes the phone number, formatting it as it is typed. A sent code moves to `#smscode` or `#callcode`, a confirmed one to `#success`.
- The page keeps its own clocks: it will not ask for another code within 30 seconds, and a code entered more than five minutes after it was sent shows "Verification Code Expired" (`#expired`). The service gives a late code and a wrong code the same answer.
- With verification codes switched off for the episode, login goes to `/securityquestion#mfacheck`, which saves the question and goes straight to Home.
- My Profile opens the same pages: the question form with "update" in its address, and the choice screen with `navToProfile=true`. Both then show the site menu.

Known stand-ins on these pages:

- Logos, the favicon, the login illustration and three small icons are shapes drawn for the gym. The header mark keeps the live image's 150 by 85 frame so it takes the same room.
- The four `data-item-id` values in each page shell and the name each shell announces, except on registration, which uses the live values. Also the address stamp of the login image folder.
- Factor ids, state tokens and session tokens are the gym's own. The wait before another code can be sent (5 seconds by email, 30 by text or call) follows the messages the live page looks for.
- Three wrong codes lock the account for an hour. The live page has a "User Locked" outcome; how many tries it takes is not published.
- The session timer on the verification, security question and setup pages is set to 30 minutes, the registration page's value. The live settings for these pages are not known.
- After login the live site sends the browser through its sign-in service with a session token and on to Home. The gym's hop is `/myedd/s/sso?sessionToken=...`, which redirects to Home.
- The security question list, and its English-only wording. The rule for an answer that is "your email or password" is the gym's reading of the live message.
- A phone number whose area code starts with 0 or 1 is refused by the service, which lands on Something Went Wrong. What the live service refuses is not known.
- Wrong setup codes never lock anything. The live page has a locked page for this (`/enroll-verification-locked`) that was not archived.
- "Change Security Question" stands alone as a page and returns to My Profile when it saves. On the live site My Profile holds that form, and asks for the password first. The gym checks the session instead.
- "Use my email instead." from My Profile returns with `navToProfile=true`, and the gym's profile then drops the phone. What the live profile does with that mark is not known.
- The list of blocked email domains (the live list is not public).
- The token that stands for an email in an address (`userEmail=`) is the gym's own encoding.
- Text is English only. The language menu reloads the page with the chosen code, as the live one does.
- A login with an unconfirmed email fails like a wrong password.
- The system outage switch is always off.

### Pages still rendered on the server

Forgot and reset password, Home and My Profile. They use the real paths, component tags, classes, field names, `data-id` hooks and error wording, as set out with evidence grades in [research/07_real_dom.md](research/07_real_dom.md). `tests/myedd-dom.test.ts` pins the selectors that were seen on the live pages.

Because these render on the server, they add a few things the real pages do not have. Each one is marked with a `data-gym` attribute, so an agent that relies on one can be caught:

| Gym addition | Why |
| --- | --- |
| `<form method="post" data-gym="form">` around each screen | The real pages have no `<form>`; script sends the fields |
| `data-gym-href` and `data-gym-post` on links and link-like buttons | Real anchors have no `href`. `site.js` follows these; a click works the same as on the real site |
| `data-gym-seed-*` on My Profile | The Lightning pages read who is logged in from `sessionStorage`, which login fills for its own tab. My Profile fills it again so its "Change" links work in a tab opened later |
| `<template data-gym="leaving-modal">` | The "Leaving myEDD" dialog exists only while open, as on the real site |

Ids end in a number, as on the real site (`email-input-1-7`). Match ids by prefix.

Guessed or simplified parts of these pages:

- The My Profile page layout, its `c-scp-profile` tag and the Home page's `c-scp-home` tag. Only parts of these pages were archived.
- Field names on the change-password screen (`current-password`, `new-password`, `confirm-new-password`). The last two are real on the reset screen.
- Choosing a service opens SDI Online in the same tab.
- These pages use the gym's older stylesheet, not the live ones.

## SDI Online claim form markup

The DI and PFL claim forms are served as the live site serves them: ASP.NET WebForms pages under `/DIAE/Pages/ExternalUser/`. Three kinds of evidence stand behind them, and they are not equally strong.

**From the saved live page (strong).** The page frame: one `<form id="form">` that posts to its own `.aspx` address, the `__VIEWSTATE` family of hidden fields, `__doPostBack`, control names `ctl00$main$...` with ids `main_...`, the title and error panel ids, `input type="submit"` buttons with class `button mb20`, the master page links and menus, the "Confirm Navigation" and "Automatic Log Out Warning" dialogs with the 25 and 30 minute limits, and which style sheets and scripts load from where.

**From the tutorial pictures (good for looks, silent on markup).** Page order, titles, labels, options, help text, button names and places, the step bar, the tables, and all sizes and spacing. EDD's own `edd.custom.css` and `processbar.css` are not public, so the gym's files of those names are stand-ins measured from the pictures. On the pages that have a picture, gaps agree to within about 3px on a 1280px wide page. Choices the pictures settled: the employer list has "Delete" only; the State list shows two-letter codes; no main menu tab is lit inside a claim; a required tick box has its red star to the left of the box; "Application Submitted" has "View Application" at the top and no button at the bottom; "Back" sits in the middle on Application Instructions.

**From convention (a guess).** Everything inside a form step that markup alone would show:

- Field names and ids. They follow the pattern of EDD's other WebForms apps (`ctl00$main$frm<Page>$prt<Field>$ctl00$txtValue`), but `<Field>` is the gym's word for each question. An agent that learns these names has learned the gym, not the site.
- Which answers post the page back to draw a follow-up question. In the gym every question with a follow-up does.
- The element types behind each question where a picture leaves it open (for example a list versus radio buttons when no picture shows the control).
- Addresses of pages that are in no index: the address check, Additional Information, review, view application, and most PFL steps. The names are made up in the style of the known ones. [research/07_real_dom.md](research/07_real_dom.md) lists which are real.
- The addresses outside links point to.
- `__VIEWSTATE` is a random token per page view. The live one is a signed blob of the page's state.

Stand-ins on these pages: the two style sheets above, EDD's page scripts (`edd.custom.js`, `edd.nav.custom.js`, `edd.sessionTimeout.js`, the `WebResource.axd` scripts), the logos, and a local copy of the Source Sans Pro font in place of Google Fonts. The State Template version (5.0.3) is a guess. [src/public/diae/README.md](../src/public/diae/README.md) lists every file and its source.

**The PFL bonding and New Mother pages.** Each page that has a tutorial picture was drawn at 1280px and laid over its picture, scaled by the width of a line of body text. The rows sit within about 3px of the picture; the worst are 4px (the status line on the New Mother Claim Information page, the buttons on the New Mother Declaration, and the first instructions picture, which is a reduced one). What rests on the pictures:

- Employment Information takes one employer on the page itself: Name of Employer, US or International, Address Line 1 and 2, City, State (open on CA), ZIP Code in two boxes (5 + 4), Employer Phone Number, Ext, and the international tick box. There is no employer list and no search. The address check that follows is titled "Employment Details".
- ZIP Code is two boxes on every PFL address.
- "Other Reason:" is always drawn, and is grey and disabled until "Other" is chosen. It is the only follow-up field the bonding pictures show grey. The bargaining unit number, the paid-through date and "Specify if Other type of pay" are white in the pictures while their question is unanswered, so the gym leaves them enabled. The New Mother pictures show no grey field.
- The full text of Information for Before You Start and After You File (both forms) and of the bonding instructions page, slips included ("withhold of a material fact", the malformed phone link).
- Tick box text that hangs under its first word on the instructions, signature and declaration pages.
- Box widths: Suffix is a full-width box, the child's Social Security Number a short one.

What is a guess on these pages:

- That choosing "Other" posts the page back and the redraw enables "Other Reason:". WebForms would also mark the box with `class="aspNetDisabled"` and `disabled="disabled"`; the gym writes the class and a bare `disabled` attribute.
- The "PAYMENT OF BENEFITS:" heading on the bonding instructions page. The pictures skip the lines between "contact the PFL Office." and "If you are eligible for further benefits", so whatever EDD prints there is missing.
- Anything between "FILING A DRAFT" and "After You Have Filed Your Application" on the New Mother page beyond the three paragraphs pictured, and the last link on that page, which is read from a small picture.
- Where "Calculating Paid Family Leave Benefit Payment Amounts" leads.
- The gap above the first heading on Proof of Relationship and on both Declarations: their pictures start at the heading, so the gap is taken from the neighbouring page.
- The Confirmation page shows the receipt number as a link. The gym prints it as text, because where the link leads is not shown.
- The older pictures (Additional Questions, the address check) have a step bar 8px taller than the newer ones. The gym keeps one step bar, the newer, and moves the lines under it to match.
- The proof of relationship list on Before You Start is pictured twice with a different seventh entry ("Approval of Family Caregiver Home, SOC-815" in one, "Agency - Foster Parents Agreement, SOC - 156 page 3 only" in the other). The gym prints the second, which is also the one on the Proof of Relationship page.
- The Confirmation page tells the claimant to "Choose Submit Electronic Paid Family Leave Bonding Attachment", as pictured. The button on Apply for Benefits has a different name in the newer tutorial, and the gym follows each picture.

**The direct deposit page is a different site.** On the live site "Enter Your Banking Information" is hosted by EDD's payment processor (Money Network), with its own look. The gym draws it from the one tutorial picture and serves it at `/moneynetwork/direct-deposit`, as a plain form outside the SDI Online frame. Row positions agree with the picture to within a few pixels. Its real address, markup, field names and error display are unknown, as is whether it opens in the same tab; the gym uses the same tab and its own names.

`tests/webforms.test.ts` pins the addresses, the form frame, control names, the post made by a changed answer, the error panel and the table links. `tests/webforms-ui.test.ts` drives the same pages in Chromium: a click that posts the page back, the Enter key, a table link, the files each page loads, and the direct deposit page.

**The pages that lead into a claim.** SDI Online Home (`ClaimantHome.aspx`), Apply for Benefits (`ClaimantFormsAvailableToSubmit.aspx`), We Found a Past Claim and Saved Drafts (`ClaimantDraftForms.aspx`) are WebForms pages in the same frame, at `/DIAE/Pages/ExternalUser/`. What each rests on:

- Home, Apply for Benefits and We Found a Past Claim follow EDD's 2026 tutorial pictures for wording, order, colours and spacing. Rows agree with the pictures to within about 3px at 1280px wide. The Apply picture is small (628px wide), so its numbers are rougher.
- The addresses of Home and Apply are real. The Draft address and the past claim address (`PastClaimFound.aspx`) are made up.
- Ids inside the page body (`main_cmdApply`, `main_gvPendingDIClaims`, `main_cmdApplyDI`, `main_gvDraftForms` and the rest) are the gym's own. So is the choice that Status links and form names post the grid back (`Select$row`) and that the tables keep their header when empty; no picture shows an empty table.
- Where "Cancel" on the past claim page goes is not shown. The gym goes to Home.
- The "feedback" link's address is a stand-in.
- Saved Drafts has no 2026 picture. Its wording comes from an older tutorial.
- The top bar's first link reads "SDI Online Home", as in the newest pictures. Pictures of claim steps taken earlier show "Home". The bar is 41px high with links near 12.7px, also from the newest pictures; earlier ones show about 37px.
- No main menu tab is lit on any page. None is in any picture.
- The Inbox ("Message Center", `ExternalUserActionRequired.aspx`), one message (`ExternalUserActionRequiredItem.aspx`) and "Forms Available to Submit Online" follow the pictures in EDD's New Mother tutorial. Those show an older build of the site (2018 to 2021 screens), and no newer picture exists, so the 2026 look of these three pages is unknown. Rows agree with the pictures to within about 3px. Both addresses are real. How the live site passes the chosen message to the second page is unknown; the gym keeps it in the session. The gym serves "Forms Available to Submit Online" at `ClaimantFormsAvailableToSubmit.aspx?__NodeID=242`, because archived addresses show that page with two node ids; that reading is a guess. Which column headings sort, and that "Delete" and the subject post the grid back, are read off link colours in the picture. The "Supporting Documentation" links go to a stand-in address, and "Link to Form" on a notice opens one of the gym's older pages.
- The grey box of read-only answers (Message, Claim Information) is sized from the same older pictures. So is DI Personal Information: the only picture of it in the DI tutorial is from the older build. Its grey box and Section 2 follow that picture; its step bar and buttons follow the 2026 pictures of the other steps. A line about changed personal details that the gym used to show under the grey box is gone, because the picture has none.

**The pages of one claim.** Claim Summary (`ClaimantClaimSummary.aspx`), Payment Activity (`ClaimantPaymentHistory.aspx`) and Get Claim Help are WebForms pages in the same frame. The open claim is kept in the session; how the live site passes it is unknown. What each rests on:

- Claim Summary follows the two 2026 pictures in EDD's profile tutorial, one of a disability claim and one of a Paid Family Leave claim: one grey box, labels without colons, amounts whose dollar sign sits in the label, the two forms lists. Rows agree with the pictures to within about 4px. Both pictures show claims with no payments, so how amounts and dates are written is a guess (`1,800.00`, `MM-DD-YYYY`). The address is real.
- The pictures show "Get Claim Help" on a pending claim. The tutorial text says updates are not offered for pending claims. The gym shows the button and takes the update.
- Where the links lead is not shown. In the gym: "View payment activity" and "View past wages" open Payment Activity; "visit available forms" opens "Forms Available to Submit Online" for the claim; "visit upload forms" opens the document upload page; "view form history" and the health professional's name open History (through `ClaimantFormHistory.aspx`, a real address).
- Payment Activity has a real address and no picture. Its heading, table and columns are the gym's.
- Get Claim Help for Paid Family Leave follows two 2026 pictures: "Update Claim" (one list, Cancel and Next side by side) and "Claim Update Details". Rows agree to within about 3px. The first picture hides the second button behind the open list; the tutorial text names it "Next".
- Get Claim Help for disability follows two pictures of an older build: "Claim Update Request" and "General Information Required". EDD's current tutorial still uses them. That build had smaller type, so only order, wording and layout are taken from them; sizes follow the 2026 pages.
- The four Get Claim Help addresses (`ClaimUpdateRequest.aspx`, `GeneralInformationRequired.aspx`, `UpdateClaim.aspx`, `ClaimUpdateDetails.aspx`) are made up from the page titles. Ids and field names inside all these pages are the gym's own.

The old gym addresses `/sdio/home`, `/sdio/apply`, `/sdio/draft`, `/sdio/inbox` and `/sdio/claim/...` pass through to these pages. Profile, History and View Application are not rebuilt yet: the main menu's real addresses for them redirect to the gym's older pages, which still use the gym's own markup and look.

## Known differences on purpose

- A banner on every page says the site is a simulation. It sits at the top of the page and scrolls with it. Logos are stand-in shapes and text, not copies.
- Identity checks, ID.me, banks and the postal address service are stand-ins. ID.me is one consent page.
- The physician's side (the medical certification) is played by the back office, not by a second set of pages.
- The DI application covers the claimant's own disability. PFL covers bonding only: no care or military assist claims.
- No employer, physician or representative accounts. Their profile cards lead to a "not part of this simulation" page.
- English only. The language menus are present and change nothing.
- No CAPTCHA and no bot blocking.
- Documents are judged by a hash of the file against what the scenario knows about it, not by reading the file.

## What would raise confidence

In order of value:

1. A real claimant walking through the live site with screen recording, to check page order, labels and above all the error messages.
2. A saved copy of each claim form step from a logged-in browser. One copy per step would turn every item under "From convention" above into fact: field names, ids, control types and which answers post back. Agents that lean on the DOM are sensitive to this. [tools/capture-dom](../tools/capture-dom/README.md) saves it from a logged-in browser with personal details removed.
3. Real notices (DE 429D, DE 2517, requests for information) to replace the inferred bodies.

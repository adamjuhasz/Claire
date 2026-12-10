# How close the gym is to the real site

Read this before trusting a trial result as a forecast of how an agent will do on the real EDD site.

## Where the ground truth came from

The live myEDD and SDI Online sites could not be opened: they answer automated browsers with "Access Denied", and a real account needs a real Social Security number. So nothing here was checked against the live site. The gym is built from:

| Source | Used for |
| --- | --- |
| EDD's SDI Online tutorial PDFs, dated November 2026, which contain screenshots of the real app (file a disability claim; registration; manage your profiles; bonding for fathers and mothers; foster and adoptive parents; new mothers moving from disability to bonding; physician forms) | Page order, titles, labels, options, button names, on-screen help text, status names |
| Older tutorial PDFs (June 2023, January 2024, July 2026) | Screens the November 2026 set leaves out: the full Claim Update Request list, the duplicate claim alert, the legacy form sections |
| EDD paper forms: DE 2501, DE 2501F, DE 2501FP, DE 2517, DE 429D, DE 2525XX, DE 1000A | Questions the screenshots do not show; notice wording |
| EDD web pages (eligibility, claim process, benefit amounts, hours of operation, myEDD FAQ) and the Unemployment Insurance Code and Title 22 regulations | Rules: base period, benefit formula, deadlines, waiting period, bonding window, hours |
| EDD's DE 2589 weekly benefit table (January 2026) | The benefit formula. `@claire/edd-rules` reproduces all 1,716 rows |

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

**Error messages, nearly all of them.** The tutorials show almost no error states. The gym's pattern is a "Please correct the following:" box plus a line under the field, with messages like "Disability Start Date is required." and "Last Day Worked cannot be after Disability Start Date (10-05-2026)." Only the lockout text, the "Log In Failed" idea and a few hints (routing number 9 digits, account number 5-17 digits) come from sources.

**Validation rules.** Which fields are required follows the asterisks on the screenshots. Cross-field rules (dates in order, bonding window checked on the form, phone and ZIP formats, the 10-employer limit) are inferred.

**DI Step 4, Additional Information.** The tutorial names the step but shows no screenshot. The whole page is built from the paper DE 2501 questions and the legacy screens. It appears only when an Eligibility answer needs follow-up (state worker, work while disabled, employer pay, workers' compensation, recovery home, custody).

**Other inferred pieces**

- Session timeout dialog text. The 30-minute limit is from the myEDD FAQ.
- Lockout after exactly 5 wrong passwords. EDD says "too many".
- The list of security questions and the gender identity options beyond those visible.
- "Edit" on the employer list (screens show only "Delete"); employer search matching by the start of the name.
- PFL employer pages, borrowed from the DI 2026 screens. The PFL screenshot shows the employer typed on the Employment page.
- The switch between the regular bonding form and the New Mother form based on the prescreening answers.
- History, Payment Activity, View Application and Utilities pages: layout inferred from partial screenshots.
- The "We Found a Past Claim" screen for DI (the source shows it for PFL), and the 60-day window applied to DI.
- Drafts: 30-day retention is from the tutorials; the rule that an unsaved application is lost at logout is inferred.
- Notice bodies. Titles and form numbers are real; the text is written to carry the same facts.
- All back-office timing (doctor certifies in 2 days, decision in 5, document review in 2, payments every 14 days). Real timing varies widely and is usually slower.
- How a late claim loses benefits (the late days are not paid). The law leaves this to a good-cause decision.
- The wage check that stalls a claim when wages are on file under another last name. The real cause and wording of such requests is not documented.
- The system error page text, and the maintenance page.
- SDI Online HTTP details: URLs, form field names, element ids, cookies. That markup is the gym's own. Only the real page paths are known; see [research/07_real_dom.md](research/07_real_dom.md).

## myEDD markup

The myEDD pages use the real site's paths, component tags, classes, field names, `data-id` hooks and error wording, as set out with evidence grades in [research/07_real_dom.md](research/07_real_dom.md). `tests/myedd-dom.test.ts` pins the selectors that were seen on the live pages.

The real site is a script-driven app. The gym renders on the server, so it adds a few things the real pages do not have. Each one is marked with a `data-gym` attribute, so an agent that relies on one can be caught:

| Gym addition | Why |
| --- | --- |
| `<form method="post" data-gym="form">` around each screen | The real pages have no `<form>`; script sends the fields |
| `data-gym-href` and `data-gym-post` on links and link-like buttons | Real anchors have no `href`. `site.js` follows these; a click works the same as on the real site |
| `<input type="hidden" data-gym="dropdown-value">` in each dropdown | Carries the picked option in the form post |
| `name="terms"` on the agreement checkbox | The real checkbox has no name |
| `<template data-gym="leaving-modal">` | The "Leaving myEDD" dialog exists only while open, as on the real site |

Ids end in a number, as on the real site (`email-input-1-7`). The first screen of a session gets the numbers seen on a cold load of that page. Each move to another screen shifts them by 11; the real shift varies. Match ids by prefix.

Guessed or simplified parts of myEDD:

- The My Profile page layout, its `c-scp-profile` tag and the Home page's `c-scp-home` tag. Only parts of these pages were archived.
- Field names on the change-password screen (`current-password`, `new-password`, `confirm-new-password`). The last two are real on the reset screen.
- A login with an unconfirmed email shows the same "Login Failed" card as a wrong password.
- Resend notices show as cards on the page; the real site may use a dialog.
- The verification method choice sits on `/enrollmfa`; on the real site the first choice is part of the security question component.
- Choosing a service opens SDI Online in the same tab.
- Header, footer and illustration images are plain shapes drawn for the gym.
- The language menu lists the eight real languages but the pages stay in English.

## Known differences on purpose

- A banner on every page says the site is a simulation. Logos are stand-in shapes and text, not copies.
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
2. The structure of the logged-in SDI Online pages, to match field names and ids as the myEDD pages now do. Agents that lean on the DOM are sensitive to this. [tools/capture-dom](../tools/capture-dom/README.md) saves it from a logged-in browser with personal details removed.
3. Real notices (DE 429D, DE 2517, requests for information) to replace the inferred bodies.

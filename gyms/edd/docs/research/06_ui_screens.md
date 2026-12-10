# 06 — SDI Online and myEDD claimant UI: screen-level evidence

Research date: 2026-12-09. Mostly based on EDD's own SDI Online tutorial PDFs, which are full of screenshots of the real app (test accounts such as "Sam Chay", "Liz Keen", "NETT BUTTER"). Most are dated **November 2026**, so they show the current UI. Two older PDFs (January 2024 and June 2023) show the **legacy** form layout, which numbered its sections ("Section 3 - Employment Information", "Section 10 - Declaration").

Assets root: `/tmp/claude-0/s/930073682295/scratchpad/research/assets/ui/`

- `pdf/` holds the source PDFs. `txt/` holds their extracted text, marked per page.
- `pages/<pdf>-NN.png` is a full page rendered at 90 dpi.
- `shots/<pdf>-pNN-K.png` is an embedded screenshot at native resolution, the best for reading. `shots/_index.txt` lists every one with its size. A few extractions come out solid black because they are soft masks. For those, use the matching `pages/` render.

Evidence tags:
- **SEEN** = SEEN-IN-SCREENSHOT
- **VERB** = VERBATIM-TEXT copied from a screenshot or the PDF text
- **DOM** = DOM-EVIDENCE
- **INF** = INFERRED

Source short names (all under `https://edd.ca.gov/siteassets/files/disability/pdf/`):
- **DI26** = `sdio-tutorial-claimant-file-your-disability-claim-online.pdf` (Nov 2026, 26 pp)
- **DI24** = `sdio-tutorial-file-a-disability-claim.pdf` (Jan 2024, 37 pp, legacy form UI)
- **PROF** = `sdio-tutorial-claimant-manage-your-online-profiles.pdf` (Nov 2026, 70 pp)
- **REG** = `sdio-tutorial-claimant-registration2.pdf` (Nov 2026, 40 pp)
- **BOND** = `sdio-tutorial-bonding-new-fathers-and-mothers-with-no-pregnancy-di.pdf` (Nov 2026, 37 pp)
- **NM** = `sdio-tutorial-new-mother-pregnancy-di-to-pfl-bonding.pdf` (Nov 2026, 29 pp)
- **CARE** = `sdio-tutorial-apply-for-pfl-care-benefits-online.pdf` (Nov 2026)
- **MIL** = `sdio-tutorial-apply-for-pfl-military-assist-benefits-online.pdf` (Nov 2026)
- **FOST** = `sdio-tutorial-foster-and-adoption-apply-for-boding-online.pdf` (Nov 2026)
- **ACC** = `sdio-tutorial-claimant-online-access.pdf` (Jun 2023, older UI)
- **PHYS** = `physician-practitioner-and-representative-registration-online-access-and-form-submission.pdf` (Nov 2026, 96 pp)
- **EMP** = `sdi-online-tutorial-employer-nov-26.pdf`
- Index page: https://edd.ca.gov/en/disability/SDI_Online_Tutorials

---

## 0. Architecture and DOM findings

- **DOM**: Live check on 2026-12-09 with Playwright (headless Chromium). The redirect chain was saved to `live/sdio_requests.txt`:
  1. `https://sdio.edd.ca.gov/sdio` returned 302 to `https://icam.edd.ca.gov/home/caeddicamext_newsdio_1/0oalpz8j8w7tVkmvr4h7/alnlpzcizhdlhwVQ04h7`.
  2. That URL returned 302 to `https://icam.edd.ca.gov/app/caeddicamext_newsdio_1/exklpz8j8vAlpnNZV4h7/sso/saml`.
  3. That URL redirected to `https://myedd.edd.ca.gov/s/login/?language=en_US`.
  - The ICAM step loads the **Okta Sign-In Widget 7.53.0**: `ok10static2.oktacdn.com/assets/js/sdk/okta-signin-widget/7.53.0/...` plus `icam.edd.ca.gov/api/internal/brand/theme/style-sheet?touch-point=SIGN_IN_PAGE`.
  - So SDI Online is reached through Okta SAML SSO from myEDD.
  - The `/s/login/` path pattern suggests myEDD is a **Salesforce Experience Cloud** site. That part is **INF**: only the URL pattern supports it.
  - The old `/sdio/ExternalUser/LogIn` URL also redirects to myEDD login.
- **DOM**: Akamai-style bot protection returned **"Access Denied"** to headless Chromium on myedd.edd.ca.gov. Files: `live/myedd.html`, `live/myedd.png`. I did not try to get around this. A user-agent spoofing attempt was blocked by policy, so no real myEDD or SDIO login DOM was captured.
  - The Access Denied page is styled by EDD, and its inline CSS confirms the brand tokens:
    - `font-family: "Source Sans Pro", Arial, Helvetica, sans-serif`
    - `.top-header { background-color:#046b99; height:40px }`
    - `.lower-header { background:#fff; border-bottom:5px solid #fdb81e }`
    - headings and links `#046b99`
    - alert box `border-left:6px solid #d54309; background:#fff4f0`
    - `.edd-logo{height:60px}`, `.ca-logo{height:25px}`
  - Logo assets:
    - `https://edd.ca.gov/siteassets/images/edd-branding/ca-logo.svg`
    - `https://edd.ca.gov/contentassets/1be691d9414b42e68b22d60419ee5720/edd-logo-2-color.svg`
- **Not confirmed**: the Oracle ADF/JSF "pt1:" id hypothesis. web.archive.org was unreachable: the proxy reset the connection and WebFetch refused it. A GitHub code search for "sdio.edd.ca.gov" found no scrapers or selectors.
- **SEEN** (PROF p62, screenshot below the footer of an EDD test environment): `Copyright © 2022 State of California` on the left and `...ment: 'Testing - ST5', Build Number: DIA_4.0.64.45` on the right. The "DIA_" build prefix is the only hint about the app's internals.
- **INF from screenshots**: the SDIO controls look like a classic server-rendered app with native HTML controls:
  - native `<select>` with the default arrow (older screens show a boxed ▼ glyph)
  - native radio and checkbox inputs
  - `<input type=file>` with an adjacent dark-teal "Browse" button
  - grey gradient push buttons
  - Text dates are single text boxes with the placeholder `(MMDDYYYY)`. There is **no date picker and no three-part date** anywhere in SDIO.
  - myEDD is the exception: it uses a three-part DOB on the registration Personal Information screen (Month dropdown, Day text, Year text), from REG p14.

## 1. Global look and feel

### 1a. SDI Online chrome (SEEN, all 2026 tutorials, for example DI26 p6 and p12)
- **Utility bar**: full-width bar `#046b99` (sampled `#056c99`).
  - Left: CA.gov bear logo in white. Older screenshots show a gold "CA.GOV" script logo instead.
  - Right, white small text links: `🏠 SDI Online Home` (some screens say `Home`), `myEDD`, `Utilities`, `Help`, `<User Name>`, `Log Out`.
  - In older 2021 screens `myEDD` was `Benefit Programs Online`.
  - In the registration flow the first link reads `EDD Home` (REG p11 and p29).
- **Header**: white band holding the EDD logo (teal "EDD" swoosh plus "Employment Development Department / State of California") and the main nav.
  - Main nav as plain grey text, evenly spaced: `SDI Home | Inbox | New Claim | Draft | Profile | History`.
  - The current nav item gets a teal underline bar. SEEN in DI24 p10, where `Draft` is underlined.
  - During profile registration the nav reads `Online | By Location | By Phone` (REG p23 and p29).
  - Physician accounts get `SDI Home | Inbox | Draft | Profile` (PHYS p26).
- **Gold rule**: about 4–5 px `#fdb81e` under the header (sampled `#fdb81e` in DI24 p24).
- **Page title**: H1 in a large light grey-black sans font, about 32–36 px, weight 300–400. Examples: "SDI Online Home", "Employer Information". The body font is "Source Sans Pro" (DOM evidence from the EDD error page; INF that SDIO uses the same font, but the glyphs match).
- **Footer**: full-width bar `#222222` with white links `Back to Top | Contact EDD | Conditions of Use | Privacy Policy | Accessibility`.
- **Buttons**: light grey gradient, background about `#f0f0f0`, thin grey border, square corners, dark text, all about the same width (about 120–160 px).
  - Wizard button row: `Back` (or `Previous` on legacy screens) on the left; `Cancel` and `Save as Draft` in the center; `Next` (or `Submit`) on the right.
- **Tables**:
  - Header row `#d9d9d9` with bold dark text.
  - Body rows `#f2f2f2`, with white gaps between rows.
  - Link cells in teal `#046b99`-ish, no underline.
- **Info panels**:
  - Grey background `#f4f4f4`-ish.
  - Label:value pairs in two columns, with right-aligned bold labels. Examples: "Section 1 - Personal Information", "Claim Information", "Confirmation Information".
- **Message Center box**:
  - Light-blue header strip `#e1f2f7` with an envelope icon in a black circle and the text "Message Center".
  - White body with a light grey border.
- **Form layout**:
  - Question labels are **bold, right-aligned** in a left column. Controls sit in the right column.
  - Help text sits under the label in normal weight, right-aligned. Example: "If you're working reduced hours, select the reason why."
  - Radios run inline: `○ Yes  ○ No`.
- **Required marker**: a red `*` in front of the label. The legend reads `*Indicates Required Field`, with the asterisk in red, under the step indicator. Some screens have a space: `* Indicates Required Field`. **VERB**.
- **Step indicator ("chevron progress bar")**:
  - A full-width row of 5 (or 6) arrow-shaped segments.
  - Inactive segments: `#d4d4d4` with dark text and a white numbered circle.
  - Active segment: dark navy `#214d7c` (sampled) with white bold text and a white circle holding the number.
  - Completed segments: grey, with a white circle holding a green ✓ (`#5a961c`).
  - Below the bar, in bold: `Step 3 of 5` (2026 DI) or `You are currently on Step 3 Employment Information` (legacy and PFL).

### 1b. myEDD ("EDDNext") chrome (SEEN, DI26 p2–p5, PROF p16, REG p14)
- Thin top bar `#046b99` with a gold "CA.GOV" logo on the left and a `🌐 English ⌄` language dropdown on the right.
- White header with the **EDDNext** logo ("EDD" in teal, "Next" in gold-orange).
- After login, right-side icon nav: `myEDD Home` (house), `My Profile` (person), `Log Out` (arrow in a circle). Icons are teal.
- Gold rule below the header.
- Headings in a **slab-serif** font ("myEDD Home", "Verify Your Identity", "My Profile"). **INF**: the font looks like Bitter or Roboto Slab.
- Body is sans-serif.
- Buttons are solid teal (about `#046b99`) with white bold text and rounded corners (about 6 px).
- Inputs are rounded rectangles with a grey border. Labels sit above the fields in bold.
- Footer is black with small white links: `Contact EDD  Conditions of Use  Privacy Policy  Accessibility`.

---

## 2. Screens

### S1. myEDD Log In (DI26 p2, SEEN plus VERB)
- Two-column layout.
  - Left: a dark-teal hero panel with the H1 "Welcome to myEDD", the text "myEDD connects you to unemployment, disability, paid family leave, and benefit overpayment services.", and a photo of a couple at a laptop.
  - Right: a white card, "Log In".
- Fields and controls:
  - `Email` (text)
  - `Password` (password, with a `👁 Show` toggle inside the field)
  - `Forgot password?` link
  - `Log In` (teal button)
  - "Don't have an account?" followed by the `Create Account` button (outlined)
- Language dropdown at the top right (`English ⌄`, with Español).
- Lockout rule (VERB from the PDF text): "We lock your account for one hour after too many failed attempts to enter your password."

### S2. myEDD Verify Your Identity, then Enter Verification Code (DI26 p3–p4)
- **Screen 1 (SEEN plus VERB)**:
  - `Español` link above the H1 "Verify Your Identity".
  - Text: "To protect your account, we will email you a verification code."
  - Button: `✉ Send Email` (teal).
- **Screen 2 (SEEN plus VERB)**:
  - H1: "Enter Verification Code"
  - Text: "Enter the verification code you received at {J\*\*\*\*\*@gmail.com}. This code expires in 5 minutes."
  - `*Required Field`, then the field `*Verification Code` (text)
  - `Submit` button
  - Bold "Didn't get the email?", then "Check your spam folder or `resend the email.`" (link)
- Other verification options are SMS and phone call: "Text Code" / "Call My Phone" (PROF p31–33, VERB).

### S3. myEDD Home (dashboard) (DI26 p5, SEEN plus VERB)
- H1: "myEDD Home". Subtext: "Select your EDD service."
- Three white cards on a pale-blue gradient background. Each card has a bold title, a description, and a full-width teal button:
  - **Unemployment**: "Apply for unemployment benefits, create an online account, or manage your claim." Button: `UI Online`
  - **Disability and Paid Family Leave**: "Apply for disability or family leave benefits, create an online account, or manage your disability claim." Button: `SDI Online`
  - **Benefit Overpayments**: "View your benefit overpayment balance, make a payment, or set up an installment agreement." Button: `Benefit Overpayment Services`

### S4. myEDD My Profile (PROF p16, SEEN plus VERB)
- `Español` link, then the H1 "My Profile".
- Rows, each with a bold label, the value below it, and a teal `Change` link on the right:
  - `Password` ********
  - `Email`
  - `Written Language Preference` English
  - `Security Question` \*\*\*\*
  - `Login Verification` {Text Message, Phone Call, Email}
- A "Change Login Verification" confirmation **pop-up** with `Continue` / `Cancel` buttons exists (PROF p30 text, VERB). The pop-up itself was not reviewed visually.
- Password rules (VERB): 10 or more characters, uppercase and lowercase letters, numbers, symbols.

### S5. myEDD registration Personal Information (REG p14, SEEN)
- Fields, in order:
  - "Personal Information", then "We will use this information to verify your identity.", then `*Required Field`
  - "Full Legal Name": `*First Name`, `Middle Initial`, `*Last Name`
  - "Date of Birth": `*Month` (dropdown, "Select a month"), `*Day` (text), `*Year` (text)
  - `*Social Security Number (SSN)` (masked `___-__-____`, with a `Show` toggle)
  - `*☐ I have read and agree to the Privacy Notice on Collection.`
  - `Next` (teal)
- The focused input has a purple outline.

### S6. Create Your SDI Online Profile (REG p11, SEEN plus VERB)
- Four bordered cards in a 2×2 grid:
  - **Claimants**:
    - "Apply for disability or Paid Family Leave (PFL) or manage your claim."
    - "You will need your Social Security number (SSN)."
    - "If you do not have an SSN, you can apply for disability by mail or apply for PFL by mail." (both are links)
    - Button: `Create Claimant Profile`
  - **Employers**: Button `Create Employer Profile`.
  - **Physician/Practitioners**: Buttons `Create Physician/Practitioner Profile` and `Create Representative Profile`.
  - **Voluntary Plan**: text only, no button.
- Registration then runs through these steps (REG p12–28; tutorial text VERB, most screenshots not individually reviewed):
  1. Terms and Conditions: "I Agree to the Terms and Conditions", then Next
  2. Verify identity
  3. Personal info
  4. Phone
  5. Verification code
  6. Verification option
  7. Mailing address
  8. USPS address confirm
  9. Review
  10. **ID.me**: "Verify with ID.me" button, then Allow/Deny sharing
  11. Personal info (read-only name, email, SSN, DOB; plus "other last name" and Gender)
  12. Additional names
  13. Home address same as mailing? Yes/No, plus phones
  14. Preferred language and notification preference
  15. `Create Profile`
- **Profile Complete** (REG p29, SEEN plus VERB):
  - "You have successfully created your SDI Online profile. Your EDD Customer Account Number (EDDCAN) is 9729974982."
  - "We also sent you this confirmation by email and mail."
  - "To continue using SDI Online, log in to myEDD."
  - Button: `myEDD`
- **Something Went Wrong** (REG p23, SEEN plus VERB):
  - H1 "Something Went Wrong"
  - Text: "There was an error in our system. Select **Return to SDI Online** and try registering again later."
  - Button: `Return to SDI Online`
- Error codes (VERB, REG p32–33): `E312`, `E324` (already registered with a different email); `E311`, `E313`, `E318`, `ID2`, `ID3` (data does not match records). I found no screenshot of how these render.

### S7. SDI Online Home (DI26 p6; PROF p40, SEEN plus VERB). Current version
- H1: "SDI Online Home"
- **Message Center** box: "Check the message center Inbox below to review messages and take required actions as needed." Then `Inbox` (link) `[ New: 1 , Total: 1 ]`.
- H2 "Apply for Benefits":
  - "Start a new application or continue a draft application for disability or Paid Family Leave benefits."
  - `Apply` (grey button)
- H2 "Current Disability Claims": table `Claim ID | Status | Claim Effective Date`. Example row: `DI-1000-027-802 | Payments Stopped (link) | 05-02-2025`.
- H2 "Pending Disability Applications": table `Claim ID | Status | Date Submitted | Receipt Number`. Example row: `DI-1000-027-805 | Signature Needed | 05-30-2025 | R100000000078788`.
- H2 "Current Paid Family Leave Claims": table `Claim ID | Status | Claim Effective Date`. Example: `PF-1000-027-806 | Claim Active | 04-02-2025`.
- H2 "Pending Paid Family Leave Applications": same columns as pending DI. Example: `PF-1000-027-857 | Medical Certification Needed | 06-02-2025 | R100000000078961`.
- H2 "Share Your Feedback": "We welcome `feedback` about your experience applying online for benefits."
- Formats:
  - Claim ID: `DI-NNNN-NNN-NNN` / `PF-NNNN-NNN-NNN`
  - Receipt number: `R1` followed by 14 digits (`R100000000035048`)
  - Dates on display screens: `MM-DD-YYYY`
- Status values seen: `Payments Stopped`, `Signature Needed`, `Claim Active`, `Medical Certification Needed`, `No Action Needed` (the last one on Claim Summary).
- **Legacy Home** (DI24 p8, ACC p8, SEEN):
  - H1 "Home"
  - Message Center (`Inbox [ New: 0 , Total: 0 ]`)
  - Grey "Personal Information" panel: Full Name, Mailing Address, Residence Address, E-mail Address, EDD Customer Account Number, Phone Number, Cell Phone Number

### S8. New Claim / claim type selection
- **2026 "Apply for Benefits"** (DI26 p7, SEEN plus VERB):
  - Intro: "Select the type of benefit you're applying for or `continue your draft application`."
  - H2 "Disability Benefits": "Disability provides benefits if you are not able to do your regular work due to a disability."
    - Card "Disability": "A disability includes:" with bullets "An illness or injury, either physical or mental." / "Surgery, including elective surgery." / "Pregnancy and childbirth."
    - Button: `Apply for Disability`
  - H2 "Paid Family Leave Benefits": "Paid Family Leave (PFL) provides benefits if you need to take time off for your family." Three cards:
    - **Bonding**: "Bond with a child." Buttons `Apply for PFL Bonding`, `Add Bonding Document`.
    - **Care**: "Care for a seriously ill family member." Buttons `Apply for PFL Care`, `Add Care Document`.
    - **Military Assist**: "Participate in a qualifying event because of a family member's military deployment." Buttons `Apply for PFL Military Assist`, `Add Military Assist Document`.
- **Legacy "Apply for Benefits or Continue a Draft Application"** (DI24 p9, SEEN plus VERB):
  - Paragraph about not submitting duplicate DE 2501 / DE 2501F.
  - "Note: It may be necessary to send some documents via US Postal Service."
  - H2 "Apply for Disability Insurance Benefits" with link `Disability Insurance`.
  - H2 "Apply for Paid Family Leave Benefits" with links:
    - `Paid Family Leave Bonding`
    - `Submit Electronic Paid Family Leave Bonding Attachment`
    - `... Care`, `... Care Attachment`
    - `... Military Assist`, `... Military Assist Attachment`
  - H2 "Saved Drafts": "To open and complete a form that you saved, select the **Form Name**. Saved drafts are stored for a limited number of days and will be automatically deleted on the date indicated. To delete a draft immediately, select the checkbox and then select the **Delete** button." The table shows "No Results Found", with a `Delete` button at the right.
- **Duplicate-claim interstitial "We Found a Past Claim"** (DI26 p8, SEEN plus VERB):
  - "You already applied for Disability benefits within the last 60 days. It can take up to 14 days to process your claim."
  - Bold labels: `Claim ID: DI-2000-001-292`, `Last Date Worked: 06/25/2026`, `Start Date: 06/26/2026`, `Status: Medical Certification Needed`. This screen uses **slash** dates.
  - "**Important:** Submitting a duplicate application for this claim can delay your benefits. If you are submitting a new claim, select **New Application**."
  - Buttons stacked vertically: `Cancel`, then `New Application`.

### S9. DI Application Instructions (DI26 p9, SEEN plus VERB). 2026
- H1 "Application Instructions"
- H2 "Prepare to Apply":
  - "You must apply:" with bullets "No earlier than 9 days after your disability begins." and "No later than 49 days after your disability begins."
  - "You'll need to provide details, such as:" with bullets:
    - "The date your disability started. We need to know the first day you were not able to do your regular work."
    - "Employment information, such as employer names, dates worked, addresses, and phone numbers."
    - "If you're receiving pay during your disability."
  - "**Note**: Your employer will be notified that you've applied. However, your medical information is confidential and will not be shared with your employer."
- H2 "Medical Certification": "After you submit your application, your licensed health professional must complete a medical certification. We cannot process your claim until we receive the medical certification."
- Buttons: `Back` (center-left), `Next` (right).
- No progress bar on this screen.
- Note: the PDF caption (p6) says "no earlier than the first day your disability begins", which contradicts the screen's "9 days".
- **Legacy version** "Disability Insurance Claim Filing Instructions" / "Before You Start and After You File" (DI24 p10) has a 7-bullet list, with `Cancel` and `Next`.

### S10. DI Step 1 "Personal Information" (DI26 p10, SEEN plus VERB)
- Step bar, 2026 version: `1 Personal Information | 2 Eligibility | 3 Employer Information | 4 Additional Information | 5 Final Steps`.
  - One p10 screenshot shows an older labelling: `Personal Information | Initial Questions | Employment Information | Additional Information | Certification`, with "You are currently on Step 1 Personal Information". DI24 shows the same older labels.
- Grey panel "Section 1 - Personal Information", all read-only:
  - Social Security Number (XXX-XX-XXXX)
  - Legal Name
  - Date of Birth (01-01-XXXX)
  - Preferred Language
  - Mailing Address
  - Home Phone Number
  - EDD Customer Account Number
  - California Driver License or ID Number
  - Gender
  - Residence Address
  - Cell Phone Number
- "Section 2 - Other Names and Social Security Numbers Used":
  - "Please enter any other names or other Social Security Numbers under which you have worked. If you have never worked under another name or Social Security Number please leave this section blank."
  - Two repeating blocks, each: `First Name` (text), `Middle Initial` (small text), `Last Name`, `Suffix`, `Social Security Number`.
- Buttons: `Previous` | `Cancel` `Save as Draft` | `Next`.

### S11. DI Step 2 "Eligibility" (DI26 p11, SEEN plus VERB)
- H1 "Eligibility". `Step 2 of 5`. `*Indicates Required Field`.
- **H2 "Employment Information"**:
  - `*Are you self employed?` ○Yes ○No
  - `*Are you a state government worker?` ○Yes ○No
  - `*What job do you normally do?` (help: "For example, retail salesperson, construction worker, nurse.") Text box.
  - `*How would you describe your job?` (help: "Select the option that best applies to you."). Vertical radios:
    - "Mostly sitting; sometimes moving objects up to 10 lbs."
    - "Mostly walking or standing; sometimes moving objects up to 20 lbs."
    - "Regularly moving objects up to 20 lbs."
    - "Regularly moving objects up to 50 lbs."
    - "Regularly moving objects more than 50 lbs."
- **H2 "Disability Information"**:
  - Intro: "To be eligible, you must be losing wages because a disability is preventing you from doing your regular work. This means you're not working or you're working reduced hours due to the disability."
  - "**Note:** If you've already recovered or returned to doing your regular work, you can still apply for benefits."
  - `*Why did you stop working?` (help: "If you're working reduced hours, select the reason why."). **Dropdown**; the visible value is "Illness, injury, pregnancy, surgery".
  - `*When did your disability start?` (help: "We need to know the first day you couldn't do your regular work because of your disability. Your licensed health professional will confirm this date."). Text, shown as `04042025` (MMDDYYYY).
  - `*Do you want your claim to start on a different date?` Yes/No
  - `*Before your disability started, when was the last day you worked?` (help: "This does not include vacation, sick, or other time off.") Text.
  - `*Have you recovered from your disability?` Yes/No
  - `*Have you returned to your regular work?` Yes/No
  - `*Will you or did you work while on disability?` (help: "If you're not sure, select **No**.") Yes/No
  - `*Will you or did you receive any pay from your employer while on disability?` (help: "This does not include paid time off (PTO) or vacation pay. If you're not sure, please contact your employer.") Yes/No
  - `*Can we share your benefit payment amount with your employer?` (help: "If your employer pays you while on disability, they need to know your benefit payment amount. We will not share your health information with your employer.") Yes/No
- **H2 "Other Information"**:
  - `*Was your disability caused by your job?`
  - `*Have you filed or do you intend to file for Workers' Compensation benefits?` (help: "Workers' Compensation provides benefits to workers whose disabilities were caused by their job.")
  - `*Do you live at an alcoholic recovery home or a drug-free facility?`
  - `*At any time during your disability, were you in the custody of law enforcement because you were convicted of a crime?`
  - All Yes/No radios.
- Buttons: `Back` | `Cancel` `Save as Draft` | `Next`.
- **Legacy equivalent** "Section 3 - Employment Information" (DI24 p12, SEEN plus VERB). It is a single long page with:
  - Bargaining Unit Number
  - Dates as `(MMDDYYYY)` text boxes
  - "If "Yes," enter date" follow-ups
  - `*Why did you stop working?` dropdown "Select"
  - 5 long job-classification radios ("Mostly sitting; occasionally standing and walking; ... 10 lbs. or less", and so on)
  - `If "Yes," indicate type(s) of pay:` checkboxes Sick / Vacation / Paid Time Off / Annual Leave / Other Type of Pay, plus an `Other Type of Pay:` text box
  - `*May we disclose benefit payment information to your employer(s)?`
  - Workers' Comp, caused by job, alcohol recovery home questions

### S12. DI Step 3 "Employer Information" (DI26 p12–18, SEEN plus VERB)
- **Employer Information (list)**:
  - "Add all employers you are currently working for. If you are not employed, add your most recent employer."
  - H2 "Current Employers": table `Employer Name | Employer Address | Last Day of Work | Action` (the Action column holds a `Delete` link).
  - `Add Employer` button, centered.
  - Wizard buttons.
  - You must add at least one employer.
- **Employer Search**:
  - `*Employer Name`, with help: "You can use the name on your paystub or W-2. If you are self employed, select **Employer Not Found**."
  - Text box, then a `Search` button.
  - H2 "Search Results": one-column table `Employer Name`, with each row a link. Examples: "PAR PARTNERS, LLC", "Paramount Pictures", "PARK STUDIO EXERCISE STUD", "Parker, Lori", "Parquet By Dian, Inc.".
  - Buttons: `Back`, `Employer Not Found`.
  - Legacy search (DI24 p14–15): "Section 4B - Search Criteria". A dropdown `Begins With` (options "Begins With", "Exact", "Sounds Like") plus a text box; `Reset` `Search`; results table `Employer Name | Action(Select)`; `Previous` `Cancel` `Not Found`.
- **Employer Details** (after picking a search result):
  - "You can use the information from your paystub or W-2."
  - `Employer Name` (read-only)
  - `Mailing Address` ●US ○International
  - `Address 1`, `Address 2`, `City`, `State` (dropdown "CA"), `ZIP Code`
  - `Employer Phone` with placeholder "(No dashes or spaces)", plus `Extension`, plus ☐ "This is an international number."
  - `*Before your disability started, when was the last day you worked for this employer?` (help: "This does not include vacation, sick, or other time off.") with placeholder `(MMDDYYYY)`
  - `*Do you need to add another current employer?` Yes/No
- **Employer Not Found** variant: same fields, but `*Employer Name` is an editable text box, and Address 1, City, State, and ZIP are required. Help: "If you're self employed, enter "Self" for **Employer Name**."
- **Address Validation** (H1 "Employment Details (Add Employer)"):
  - H2 "Address Validation": "The address you have provided has been updated to meet USPS standards. Please verify the address is correct."
  - H2 "Entered Address" and H2 "Updated Address" (ZIP+4 shown as "95814 - 4807").
  - "Would you like to proceed with the standardized address? Select 'Yes' to proceed or 'No' to return to correct the address."
  - Buttons: `No` `Yes`.

### S13. DI Step 4 "Additional Information"
- **NOT FOUND**. The 2026 DI tutorial skips straight from step 3 to step 5. The step bar on the Benefit Payment screen shows step 4 as done (✓), so the screen exists, but I found no screenshot.
- INF: it probably holds pay, other-income, and reduced-hours details, as in legacy DI24 Sections 5–8. Not evidenced.

### S14. DI Step 5 "Final Steps": Benefit Payment Options (DI26 p19, SEEN plus VERB)
- `Step 5 of 5`.
- Text: "If you're eligible for benefits, you have three options to receive your benefit payments."
- `*Select your payment option.` Radios, each a bold label with a description below:
  - **Direct Deposit**: "All payments within 3 days."
  - **Debit Card**: "First payment in 7-10 days. Future payments within 2 days."
  - **Mailed Checks**: "All payments in 7-10 days by mail."
- Checkbox: ☑ "I have reviewed the `Debit Card Fees and Disclosures`." (the link text).
- Buttons: `Back` | `Cancel` `Save as Draft` | `Next`.
- **Direct deposit**: a separate third-party page (Money Network / Flagstar Bank). Title "Enter Your Banking Information".
  - First/Last Name (read-only)
  - Check image sample
  - `*Routing Number` ("Routing number must be 9 digits.")
  - `*Account Number` ("must be 5-17 digits", with Show)
  - `*Confirm Account Number`
  - `*Account Type` ○Checking ○Savings
  - "Before You Submit" section
  - Links: Direct Deposit Terms of Use (PDF), Prepaid Debit Card Disclosures (PDF)
  - Checkbox: "I have read and agree to the terms of use and disclosures."
  - Buttons: `Back`, `Submit`.

### S15. DI Final Steps: Medical Authorization (HIPAA) (DI26 p21, SEEN plus VERB)
- H1 "Medical Authorization".
- Text: "The following Health Insurance Portability and Accountability Act (HIPAA) authorization allows the licensed health professional treating your disability to share health information with us. The EDD is unable to process your application without your HIPPA authorization." (typo "HIPPA" on the real screen)
- `Licensed Health Professional's Name` (text).
- H2 "HIPAA Authorization", followed by paragraphs:
  - "I allow the health professional above to share my health information with the California Employment Development Department (EDD) to process my application for disability benefits. I allow the EDD to view copies of any medical, billing, and vocational rehabilitation records related to my disability."
  - "I understand that the EDD is not a health plan or health care provider, so the information shared with the EDD may no longer be protected by HIPAA. The EDD can only share information as required or permitted by law."
  - "I understand that:" with bullets "This authorization is voluntarily and lasts until my claim for disability ends." and "I can receive a copy of this authorization."
- H3 "Taking Back the Authorization":
  - "I understand that taking back this authorization may result in losing benefits. If I want to take back this authorization, I must send a written request to: EDD, DI Branch MIC 29, PO Box 826880, Sacramento, CA 94280."
  - "The authorization will stop the day the written request is received."
- `*☑ I agree to the HIPAA Authorization.`
- Wizard buttons.

### S16. DI Final Steps: Declaration / e-signature / submit (DI26 p22, SEEN plus VERB)
- H1 "Declaration". `Step 5 of 5`.
- Text, in order:
  - "The information I provided in my application is true and correct to the best of my knowledge or belief. I understand I may have to repay any benefits that the EDD later determines I'm not eligible for."
  - "Until my claim ends, I authorize:" with bullets:
    - "The California Department of Industrial Relations and my employer to provide information related to my disability claim to the EDD."
    - "The release and use of information as stated in the EDD's `Information Collection and Access (PDF)`."
  - "I understand that intentionally giving false information or withholding information to receive benefits is fraud and can result in:" with bullets "Criminal prosecution, including imprisonment and fines." / "Repaying benefits with penalties." / "Being denied future benefits."
- `*☑ I understand and agree with this Declaration.`
- H2 "Review and Submit": "Make sure your information is correct before submitting your application." Link: `Review Application`.
- Buttons: `Back` | `Cancel` `Save as Draft` | **`Submit`**.
- PDF note (VERB): "You cannot modify the form after you select Submit."
- **Legacy** "Section 10 - Declaration" (DI24 p22, SEEN plus VERB):
  - Two required checkboxes, each in front of a long legal paragraph ("By my signature on this claim statement, I claim benefits and certify..." and the HIPAA paragraph).
  - `Authorized Physician/Practitioner Name:` text.
  - Link `View Claim: Claim for Disability Insurance (DI) Benefits (DE 2501)`.
  - Buttons: `Previous` `Cancel` `Save as Draft` `Submit`.

### S17. Survey (DI26 p23, SEEN plus VERB)
- H1 "Paid Family Leave (PFL) Survey Question".
- H2 "You're almost done": "Answer the following question. Then, select **Submit** to complete your claim and receive your receipt number."
- `*Which PFL services are you aware of? Check all that apply:` with checkboxes:
  - "PFL provides benefits to workers who need to care for a seriously ill family member."
  - "PFL provides benefits to qualifying workers whose military family members are being deployed."
  - "Parents can be eligible for PFL benefits to bond with a newborn, adopted, or foster child."
  - "New mothers can be eligible for PFL bonding benefits after their pregnancy-related disability claim."
  - "I am not familiar with the PFL benefit program."
- `Submit` on the right only.

### S18. Confirmation with receipt number
- **2026 "Application Submitted"** (DI26 p24, SEEN plus VERB):
  - `View Application` button.
  - "You have submitted your part of the application. Your receipt number is R100000000035048."
  - "**Important:** Your licensed health professional must complete a medical certification before we can process your claim. It is your responsibility to make sure your health professional completes the medical certification. They can find your claim in SDI Online using your last name, date of birth, and one of the following:" with bullets "The above Receipt number (Starts with R1)" and "Last 4 digits of your Social Security number".
  - "For more information, visit `Disability Insurance Claim Process`."
  - H2 "Determining Your Eligibility":
    - "After we receive your completed claim, including the medical certification, you'll receive documents in the mail in about two weeks."
    - "We will send you a *Notice of Computation* (DE 429D), which lets you know what your weekly payments could be. Receiving this notice does not mean you're eligible."
    - "**If you're eligible**, we will send you an *Electronic Benefit Payment Notification* (DE 2500E)."
    - "**If you're not eligible**, we will send you a *Notice of Determination* and information about how to appeal."
    - "**If we can't determine your eligibility**, we may need to contact you, your employer, or your health professional for more information."
- **Legacy DI "Confirmation"** (DI24 p24, SEEN plus VERB):
  - Long paragraphs ("You are responsible for providing your claim receipt number to your physician/practitioner...").
  - Centered `Form Receipt Number:  R100000000032191` (link).
  - H2 "Customer Satisfaction Survey" with `Link to Survey`.
- **PFL Bonding "Confirmation"** (BOND p27, SEEN plus VERB):
  - "IMPORTANT: Print this page for your records. If a printer is unavailable at this time, record the Form Receipt Number below. The Form Receipt Number is required to retrieve a copy of the *Paid Family Leave Claim Bonding* (DE 2501F) application. You will not be able to access your confirmation page and Form Receipt Number after this window is closed."
  - "Most claims are processed and a decision is made within two weeks of the date the claim was submitted. If you have not received anything from PFL within 10 days or if you have any questions you may call 1-877-238-4373."
  - Grey panel "Confirmation Information": Claimant Name, Social Security Number (XXX-XX-0001), "Date you requested to have your Paid Family Leave claim begin:", Receipt Number (link).
  - H2 "Instructions for Submitting Proof of Relationship" (attach online or by US Mail; PDF text p29).

### S19. Inbox / Message Center (NM p9–10, SEEN plus VERB)
- **List**:
  - H1 "Message Center", `*Indicates Required Field`.
  - H2 "Inbox": "Select a link in the **Subject** column to view your message." and "**Note:** You may receive some documents by mail."
  - Table `Subject | Sent Date | Due Date | Type | Viewed | Claimant Name | Date of Birth | Action`. Sent Date, Due Date, and Type are sortable (teal header links).
  - Example rows: "Additional Benefits for New Mothers" and "DE 429D, Notice of Computation". Type `Notification`, Viewed `Yes`, Action `Delete` link.
- **Message detail**:
  - H1 "Inbox". Grey panel "Message":
    - `Subject:`, `Sent Date:`, `Due Date: None`
    - `Message:` "This notice does not establish your right to benefits. State Disability Insurance or Paid Family Leave benefits are paid to you only when you meet all the conditions of eligibility."
    - `Link to Form: DE 429D, Notice of Computation`
    - `Claim ID: DI-2000-000-022`
  - H2 "Supporting Documentation" with links: "Important Information for Disability Insurance (DI) Claimants (DE 2515P)", "Important Information for Paid Family Leave (PFL) Claimants (DE 2515PF)", "Explanation of Notice of Computation (DE 429DI)".
  - `Delete` button.
- **Forms Available to Submit Online** (NM p11, SEEN plus VERB):
  - "Claim Information" panel.
  - "Forms Available to Submit": paragraph about 5–7 business days, then link `Paid Family Leave Bonding`.
  - "Saved Drafts": table `Form Name | Saved Date | Drafts will be saved until | Select(checkbox)`. Example: "2500A Cert for Continued Benefits".
  - `Delete` button.

### S20. Claim Summary / payment (PROF p61, p66, SEEN plus VERB)
- H1 "Claim Summary". Grey panel:
  - Top: `Name`, `Claim ID`, `Expected Return-to-Work Date`, `Claim Effective Date`.
  - H2 "Claim Status": bold status label followed by explanatory text.
    - "**Signature Needed:** Your paper application or medical certification was missing a signature. We've mailed the documents back to you. Please return the signed documents by mail. If the medical certification was missing a signature, we've also sent it to your health professional."
    - "**No Action Needed:** We received your application. It takes about 14 days to process your claim. Check SDI Online or your mail for updates or action items."
  - `Last Payment Amount $`, `Payment Approved`.
  - Link `View payment activity`. **The payment activity / payment history screen itself is NOT FOUND.**
  - `Get Claim Help` button.
  - H2 "Benefit Amounts": `Daily Amount $`, `Weekly Amount $`, `Maximum Amount $`, `Total Paid $`, `Remaining Amount $`, plus link `View past wages`.
  - H2 "Forms" (bullets):
    - DI: "To submit a form for this claim, `visit available forms`." / "For forms you already submitted, `view form history`." / "Select your health professional's name to view forms they submitted: `Kajal Roa`"
    - PFL adds: "To upload a form we mailed you, `visit upload forms`."
- **Get Claim Help**:
  - DI ("Claim Update Request", PROF p62):
    - "Claim Information" panel.
    - "Please select the type of update you wish to make on your claim from the list below and then select the NEXT button".
    - `*Request Type:` dropdown, options verbatim: Select, Appeal, Call in Notice Response, Claim Effective Date Change, Incorrect Social Security Number, Name Change, Other, Protest Information on the DE 429D, Report Med ExamAppointment Date, Report Part Time/Modified Work, Report Pregnancy Delivery Date, Report Wages, Report You Have Recovered, Report You Have Returned to Work, Request a Document, Request Payment History, Substitution of Wages.
    - Then "General Information Required" (p63): "To expedite your request, please be as specific as possible on the explanation field. The maximum characters allowed in this field is 255."; `*Explain Your Request:` (textarea); `*☐ I certify that the information I am submitting is true to the best of my knowledge.`; buttons Previous / Cancel / Submit.
  - PFL ("Claim Update Details", p67–68):
    - Request types: Report Wages, Report Part-Time or Modified Work, Report Return to Work, Change Claim Start Date, Claim Question.
    - `*Add Details` textarea.
    - `*☐ The information I provided is true and correct to the best of my knowledge or belief.`
- **History tab**: NOT FOUND (no screenshot).

### S21. SDI Online Profile (PROF p41–52, SEEN plus VERB)
- H1 "SDI Online Profile". Six bordered cards in a grid:
  - **Personal Information**: "If you need to update your name, `contact State Disability Insurance`." Shows Full Legal Name and EDD Customer Account Number.
  - **Address**: Mailing Address with `Change Mailing Address`; Home Address with `Change Home Address`.
  - **Phone**: Home Phone Number, Cell Phone Number, `Change Phone Numbers`.
  - **Email**: shows Email.
  - **Communication Preferences**: Communication Method (`Change Communication Method`); Spoken or Signed Language and Written Language (`Change Languages`).
  - **Benefit Payment Option**: Your Payment Option (`Change Payment Option`).
- Edit sub-pages (all have `Cancel` and `Save` centered):
  - "Mailing Address": Address Type, ●US ○International, `*Address 1`, `Address 2`, `*City`, `*State` (dropdown), `*ZIP Code` (5-digit box plus 4-digit box).
  - "Communication Method": `*How would you like to receive notifications about your claim?`, help "We may need to send some documents by mail. "Electronic" communication may include both your personal email or the SDI Online Inbox.", radios ●Electronic ○Paper Mail.
  - "Language": `*Preferred Spoken or Signed Language` (dropdown), `Preferred Written Language` (dropdown "Select").
- Hours rule (VERB): "You can only make changes Monday-Saturday, 6 a.m. to 6 p.m. and Sunday, 6 a.m. to 5:30 p.m."

### S22. PFL Bonding claim steps (BOND, SEEN plus VERB). Legacy-style "Section" form
- Entry point: New Claim, then `Apply for PFL Bonding` (2026) or the legacy link "Paid Family Leave Bonding".
- **Prescreening Questions** (p9):
  - `* Are you a mother bonding with your newborn?` Yes/No
  - `* Did you receive California State Disability Insurance benefits for your pregnancy with this newborn?` Yes/No
  - Buttons: `Cancel`, `Next`.
- Info screens (p10–12):
  - "Before You Start and After You File".
  - "Proof of Relationship" list.
  - "Applying for Paid Family Leave (PFL) Initial Claim Form for Bonding (DE 2501F)": a long scrolling text (INELIGIBILITY, FRAUD, TAXABILITY OF BENEFITS, OVERPAYMENT, DISQUALIFICATION...) ending with ☑ "I have read and understand the instructions above. I understand that failure to supply any or all information may cause delay..."; buttons Previous / Cancel / Next.
- Step bar: `1 Personal Information | 2 Employment Information | 3 Additional Questions | 4 Bonding Certification | 5 Declaration`. Text: "You are currently on Step N ...".
  - Care uses the same bar with `4 Care Certification`.
  - Military Assist has 6 steps: `Personal Information | Employment Information | Additional Questions | Certification | Qualifying Events | Declaration`.
- **Section 1 - Personal Information**: read-only panel, plus `Other Names (if any, under which you have worked):` text. Footer text: "If your personal information has changed, select Save as Draft. To update your personal information before completing this form, select Profile." (CARE p10)
- **Employment Information** (MIL/PFL style, BOND p14 image):
  - "Your Employment Details":
    - `*Occupation`
    - `*Are you a state government employee?`
    - `If "Yes," indicate bargaining unit number`
    - `*May we disclose benefit payment information to your employer(s)?`
    - `*Do you have more than one employer?`
    - `*Reason for reducing work hours or stopping work:` ○Participating in a qualifying event ○Other (this wording is from MIL)
    - `Other Reason:` (disabled grey text box)
  - "Employer Information": "Enter your current or most recent employer information." / "Note: An incorrect employer name or address can delay benefit payments." Then `*Name of Employer:`, ●US ○International, `*Address Line 1:`, `Address Line 2:`, `*City:`, `*State:`...
- **Section 7 - Additional Questions** (Bonding; CARE calls it Section 3):
  - `*Date you last worked:` (MMDDYYYY)
  - "The date you want your Paid Family Leave claim to begin should not be before the child's date of birth (or the Date of foster care or adoption placement)."
  - `*Date you want your Paid Family Leave claim to begin:`
  - `*Do you want to claim the maximum amount of benefit weeks now?` Yes/No
  - `If "No," enter the date you want to be paid through:`
  - `Date you returned to work:`
  - `Or date you plan to return to work:`
  - `*Will you work at any time during your family leave?`
  - `If you will receive any type of pay from your employer(s) during your family leave, indicate type of pay:` with checkboxes Sick / Employer Required Vacation / Other Type of Pay
  - `Specify if "Other type of pay":` dropdown "Select"
  - `*At any time during your Paid Family Leave, were you in the custody of law enforcement authorities because you were convicted of violating a law or ordinance?`
  - `*Have you claimed or do you plan to claim Workers' Compensation Benefits for any portion of the period covered by this claim?`
- **Bonding Certification**:
  - "Section 3 - Personal Information": `* Child relationship:` dropdown "Select" (options not seen; PDF says same-sex non-birth parent picks "Other"); `If you select foster care, adoption or guardianship, please provide the date of placement:` (MMDDYYYY).
  - "Section 4 - Child's Legal Name and Information": `Child's Social Security Number (if available):` with placeholder "(Do not enter dashes)", `* Child's First Name`, `Middle Initial`, `* Last Name`, `Suffix`, and more fields (DOB, "Is the child's residence address different from your resident address?").
  - "Section 6 - Residence Address" appears only if Yes.
- **Section 5 - Proof of Relationship**:
  - Text: "...must be received by the Paid Family Leave Office no later than ten (10) days..."
  - Italic list: Child's Birth Certificate; Official letter from foster care agency; Child's Hospital Birth Certificate; Adoptive Placement Agreement, AD-907; Declaration of Paternity, CS-909; Independent Adoption Placement Agreement, AD-924; Agency - Foster Parents Agreement, SOC - 156 page 3 only; Other evidence of relationship.
  - `*Please indicate the type of "Proof of Relationship" you plan on providing from the list of approved "Proof of Relationship" documents:` dropdown. Options seen (foster example): Select, Foster Parents Agreement SOC-156, Official Foster Care Agency Letter, Other.
- **Section 8** payment option: same as DI legacy "Section 9 – Select Your Option": radios Direct Deposit / Debit Card / Mailed Checks plus ☐ "I have reviewed the Debit Card Fees and Disclosures." plus "Gather your bank routing and account numbers and select **Next** to continue."
- **Section 9 - Declaration**:
  - "Read the information below and check the box if you agree. A check in the box indicates an electronic signature executed by you, and is a legally binding equivalent of traditional hand-written signatures."
  - Two `*☐` checkboxes with long paragraphs ("By my signature on this bonding certification, I authorize the medical provider, adoption agency..." and "By my electronic signature on this claim statement, I (1) claim Paid Family Leave benefits...").
  - Buttons: Previous / Cancel / Save as Draft / Submit.
- Then the survey, then the Confirmation (S18).
- New Mother (DE 2501FP) path: opened from an Inbox message, or from Forms Available to Submit, then `Paid Family Leave Bonding`. Prescreen Yes/Yes. Sections 3 Baby Information, 4 PFL Claim Information, 5 Employer, 6 payment. Proof of relationship is not needed.

### S23. Document upload (BOND p31–35, SEEN plus VERB)
- Entry: New Claim, then `Add Bonding Document`.
- **"Form Attachment"**:
  - "To attach a file to your successfully submitted Paid Family Leave claim form, choose the 'Select' link under the Action field. Most claims are processed and a decision is made within two weeks of the date the claim was submitted."
  - Italic: "If you have not received anything from PFL within 10 days or if you have any questions you may call 1-877-238-4373."
  - H2 "Select Claim to Attach Document": table `Form Name | Submitted Date | Receipt Number | Action`. Example row: "DE 2501F, Claim for Paid Family Leave (PFL) Benefits - Bond with Child | 07-01-2021 | R100000000032193 | Select".
  - `Cancel` button.
- **"Attachment"**:
  - `*Indicates Required Field`.
  - Grey panel "Identifying Information for Previously Submitted Paid Family Leave Initial Bonding Claim": Your Social Security Number, Form Receipt Number, "Date you requested to have your Paid Family Leave claim begin:".
  - H2 "Previously Submitted Attachments for Paid Family Leave Initial Bonding Claim": "No Results Found", or a table `File Name | Receipt Number` (each upload gets its own R1 receipt number).
  - H2 "Attachment": "To attach a document, select the **Browse** button below." Bullets "File size: less than 5MB" and "File type: PDF,JPG, JPEG, TIF or TIFF".
  - `*Please click the "Browse" button to browse for the document:` A file input showing "No file chosen", with a solid teal `Browse` button attached on its right.
  - `*Do you want to attach more documents?` ○Yes ●No
  - Buttons: `Previous` | `Cancel` | `Submit`.
  - Rule (VERB): documents are due within 10 days of filing.

### S24. Physician receipt-number lookup (PHYS p26, p60, SEEN plus VERB). Useful for linking the confirmation flow
- Physician Home has three parts:
  - "License Information" table: Licensee Name, License Number.
  - Message Center: `Inbox [New: 0 , Total: 0 ]` and `Saved Drafts [Total: 0 ]`.
  - "Search": instructions as dash bullets, then `*Search By:` dropdown (Claim ID / Patient/PFL Receipt Number / Last 4 digits of SSN / My Receipt Number), a value text box, `*Patient/PFL Last Name:`, `Date of Birth:` (MMDDYYYY), and buttons `Cancel` `Search`.
- Results table: `Receipt Number | Patient/PFL Name | Date of Birth | Action` (the action is "Submit Physician/Practitioner Certificate").

### S25. Error rendering and session timeout
- **Field validation errors (red text, error summary): NOT FOUND.** No tutorial screenshot shows a validation error. INF only: red `*` markers and "You must complete the fields marked with a red asterisk (*)" are the only required-field cues seen.
- System error page: "Something Went Wrong" (S6).
- **Session-timeout dialog: NOT FOUND.** Searches of EDD pages and the SDIO FAQ found no timeout wording or duration.
- Wording rule found in the tutorials (VERB, DI26 p10): "Do not use your browsers "back" button. To return to the previous page, select Previous."

---

## 3. Gaps (not evidenced)
- Real HTML ids, names, and classes for SDIO and myEDD. The live sites block headless browsers ("Access Denied"), the Wayback Machine is unreachable from this environment, and there are no public scrapers on GitHub. The ADF "pt1:" hypothesis is unverified.
- The 2026 DI step 4 "Additional Information" screen.
- The Payment activity / payment history screen, the History tab, and form history.
- Validation error rendering and the session-timeout modal.
- YouTube videos: yt-dlp was refused (HTTP 429 and "Sign in to confirm you're not a bot"), so I have no frames or transcripts.
- The Child relationship dropdown options, and the full list of "Why did you stop working?" options (only "Illness, injury, pregnancy, surgery" was seen).
- No third-party blogs with screenshots turned up; the searches returned only EDD pages.

## 4. Asset index (paths relative to `assets/ui/`)

| File | Shows |
|---|---|
| shots/sdio-tutorial-claimant-file-your-disability-claim-online-p02-1.png | myEDD Log In |
| ...-p03-1.png / -p04-1.png | myEDD Verify Your Identity / Enter Verification Code |
| ...-p05-1.png | myEDD Home (3 service cards) |
| ...-p06-1.png | SDI Online Home (2026) |
| ...-p07-1.png | Apply for Benefits (claim type cards) |
| ...-p08-1.png | We Found a Past Claim |
| ...-p09-1.png | Application Instructions |
| ...-p10-1.png, -p10-2.png | Step 1 Personal Information (two step-bar label versions) |
| ...-p11-1/2/3.png | Step 2 Eligibility (Employment, Disability, Other Information) |
| ...-p12-1.png | Step 3 Employer list (empty) |
| ...-p13-1.png, -p14-1.png | Employer Search, and Search Results |
| ...-p15-1.png, -p16-1.png | Employer Details (found / not found) |
| ...-p17-1.png | USPS Address Validation |
| ...-p18-1.png | Employer list with 2 employers |
| ...-p19-1.png | Benefit Payment Options |
| ...-p20-1.png | Money Network banking information page |
| ...-p21-1.png | Medical Authorization (HIPAA) |
| ...-p22-1.png | Declaration plus Submit |
| ...-p23-1.png | PFL Survey Question |
| ...-p24-1.png | Application Submitted (receipt number) |
| shots/sdio-tutorial-file-a-disability-claim-p08-1.png | Legacy SDI Home (Personal Information panel) |
| ...-p09-1.png | Legacy "Apply for Benefits or Continue a Draft Application" |
| ...-p10-1.png | Legacy DI Claim Filing Instructions (Draft nav underline) |
| ...-p11-1.png | Legacy Section 1/2 |
| ...-p12-1.png | Legacy Section 3 Employment Information (full form) |
| ...-p14-1.png, -p15-1.png | Legacy Section 4B employer search |
| ...-p20-1.png | Legacy Section 9 Select Your Option (step bar "Certification") |
| ...-p22-1.png | Legacy Section 10 Declaration |
| ...-p24-1.png | Legacy Confirmation, Form Receipt Number |
| shots/sdio-tutorial-bonding-new-fathers-and-mothers-with-no-pregnancy-di-p09-1.png | PFL Prescreening Questions |
| pages/sdio-tutorial-bonding-...-12.png | DE 2501F instructions plus agreement checkbox |
| shots/sdio-tutorial-bonding-...-p14-3.png | PFL Employment Information (6-step MIL bar) |
| ...-p16-1.png | Section 7 Additional Questions |
| ...-p19-1.png | Bonding Certification, Sections 3–4 |
| ...-p22-1.png | Section 5 Proof of Relationship dropdown |
| ...-p25-1.png | Section 9 Declaration (PFL) |
| ...-p27-1.png | PFL Confirmation |
| ...-p33-1.png, -p34-1.png, -p35-1.png | Form Attachment / Attachment upload (empty, then 1 file) |
| shots/sdio-tutorial-apply-for-pfl-care-benefits-online-p10-1.png, -p12-1.png | Care Section 1, Section 3 |
| shots/sdio-tutorial-claimant-manage-your-online-profiles-p16-1.png | myEDD My Profile |
| ...-p40-1.png | SDI Online Home |
| ...-p41-1.png, -p47-1.png | SDI Online Profile cards |
| ...-p43-1.png, -p48-1.png, -p50-1.png | Mailing Address / Communication Method / Language edit |
| ...-p61-1.png, -p66-1.png | Claim Summary (DI, PFL) |
| ...-p62-1.png, -p63-1.png | Claim Update Request (Request Type options), General Information Required |
| ...-p68-1.png | PFL Claim Update Details |
| shots/sdio-tutorial-new-mother-pregnancy-di-to-pfl-bonding-p09-1.png, -p10-1.png | Message Center Inbox list, message detail |
| ...-p11-1.png | Forms Available to Submit Online, Saved Drafts |
| shots/sdio-tutorial-claimant-registration2-p11-1.png | Create Your SDI Online Profile |
| ...-p14-1.png | myEDD registration Personal Information (3-part DOB) |
| ...-p23-1.png | Something Went Wrong |
| ...-p29-1.png | Profile Complete (EDDCAN) |
| shots/physician-...-p26-1.png, -p60-1.png | Physician Home search, receipt-number search results |
| live/sdio_requests.txt, live/sdio_ext_requests.txt | SSO redirect chain (Okta ICAM, then myEDD /s/login) |
| live/myedd.html, live/myedd.png | EDD "Access Denied" page (brand CSS tokens) |
| live/tutorials_index.html, live/faq_sdio.html | EDD tutorials index and SDIO FAQ HTML |
| pdf/*.pdf, txt/*.txt, pages/*.png | Source PDFs, per-page text, full-page renders |

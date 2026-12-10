# 01 — California EDD SDI Online: Claimant files a new Disability Insurance (DI) claim (pregnancy focus)

Research date: 2026-12-09. Purpose: ground truth for a local replica ("gym") of SDI Online's DI claim wizard.

Legend: **VERBATIM** = quoted exactly from the source (usually read off an EDD screenshot). **PARAPHRASED** = source says it, wording mine. **INFERRED** = my deduction, not stated by a source.

All screenshots referenced are saved under
`/tmp/claude-0/s/930073682295/scratchpad/research/assets/di/screens/` (named copies) and the raw extracts under `.../assets/di/raw_*`. Source PDFs and their text extractions (`*.txt`) are in `.../assets/di/`.

---

## 0. Sources used (primary first)

| Key | Source | Date | Notes |
|---|---|---|---|
| T26 | EDD "SDI ONLINE TUTORIAL – File Your Disability Claim Online", https://edd.ca.gov/siteassets/files/disability/pdf/sdio-tutorial-claimant-file-your-disability-claim-online.pdf | "Last Updated: November 2026" | **Best source.** 26 slides with real screenshots of the *current* (post-May-2025) wizard. An April 2026 version also exists (`...-online-apr-2026.pdf`), identical except it lacks the "We Found a Past Claim" slide. |
| T24 | EDD "SDI ONLINE TUTORIAL – File a Disability Claim", https://edd.ca.gov/siteassets/files/disability/pdf/sdio-tutorial-file-a-disability-claim.pdf | "Last Updated: January 2024" | Screenshots of the *old* (pre-May-2025) wizard: "Section 1…Section 10", step bar "Initial Questions / … / Certification". Useful for the old/legacy variant and for conditional fields. |
| REG | EDD "Claimant Registration" tutorial, https://edd.ca.gov/siteassets/files/disability/pdf/sdio-tutorial-claimant-registration2.pdf | Nov 2026 | myEDD + SDI Online profile creation (gender, language, notifications). |
| PROF | EDD "Claimant – Manage Your Online Profiles", https://edd.ca.gov/siteassets/files/disability/pdf/sdio-tutorial-claimant-manage-your-online-profiles.pdf | Nov 2026 | SDI Online Home, Claim Summary, Get Claim Help request types. |
| OA23 | EDD "Claimant Online Access", https://edd.ca.gov/siteassets/files/disability/pdf/sdio-tutorial-claimant-online-access.pdf | June 2023 | Older home/claim summary/Claim Update Request dropdown (full option list visible). |
| NM | EDD "New Mothers changing from Pregnancy Disability to Baby Bonding", https://edd.ca.gov/siteassets/files/disability/pdf/sdio-tutorial-new-mother-pregnancy-di-to-pfl-bonding.pdf | Nov 2026 | Inbox / Message Center / Forms Available / Saved Drafts screens. |
| PHY | EDD "Physician/practitioner and Representative Registration, Online Access, and Form Submission", https://edd.ca.gov/siteassets/files/disability/pdf/physician-practitioner-and-representative-registration-online-access-and-form-submission.pdf | Nov 2026 | Part B online: receipt-number search, "Section 5 – Pregnancy". |
| PAPER | EDD "File Your Disability Claim Paper Application" tutorial, https://edd.ca.gov/siteassets/files/disability/pdf/claimant-file-your-disability-claim-paper-application.pdf | Oct 2026 | When paper is required (name > 12 chars etc.). |
| QS | "Disability Claim: Quick Start Checklist", https://edd.ca.gov/siteassets/files/disability/pdf/disability-claim-quick-start-guide.pdf | Oct 2026 | |
| DE2501 | DE 2501 Rev. 82 (10-24) (INTERNET), https://edd.ca.gov/siteassets/files/pdf_pub_ctr/de2501.pdf | Jan 2025 PDF | The downloadable PDF is instructions + a **SAMPLE** filled form (pages 7–13 marked "SAMPLE, this page for reference only"). The real form is a special-ink original that "can't be downloaded and printed". |
| NEWS1 | EDD news release NR 25-21 "EDD Simplifies California's Online Disability Insurance Application", https://www.edd.ca.gov/en/about_edd/news_releases_and_announcements/edd-simplifies-californias-online-disability-insurance-application/ | May 28, 2025 | Redesign date + one verbatim before/after question. |
| NEWS2 | EDD NR 25-27 "California Enhances myEDD to Help State Disability Insurance Customers", https://edd.ca.gov/en/about_edd/news_releases_and_announcements/california-enhances-myedd-to-help-state-disability-insurance-customers | July 30, 2025 | New claim status labels. |
| BLOG2 | "It's Now Easier to Check Your Disability or Paid Family Leave Claim Status", https://www.edd.ca.gov/en/newsroom/benefitting-californians/2025/its-now-easier-to-check-your-disability-or-paid-family-leave-claim-status/ | Aug 4, 2025 | Verbatim status descriptions. |
| HOW | "How to File a Disability Insurance Claim in SDI Online", https://edd.ca.gov/en/disability/How_to_File_a_DI_Claim_in_SDI_Online/ | live Dec 2026 | |
| PROC | "Disability Insurance Claim Process", https://edd.ca.gov/en/disability/DI_Claim_Process/ | live | |
| PREG | "Pregnancy Leave" (FAQ_DI_Pregnancy redirects here), https://edd.ca.gov/en/disability/FAQ_DI_Pregnancy/ and https://edd.ca.gov/en/disability/pregnancy-leave/ | live | |
| OPT | "Step 2: Apply", https://edd.ca.gov/en/disability/options_to_file_for_di_benefits/ | live | |
| FAQ | "What You Need to Know about SDI Online", https://edd.ca.gov/en/disability/FAQ_State_Disability_Insurance_Online/ | live | |
| SSO | "Self-Service Options", https://edd.ca.gov/en/disability/sdi_self_service_options/ | live | |
| SDIO | "SDI Online", https://edd.ca.gov/en/disability/SDI_Online/ | live | Hours of operation. |

Not reachable / not found: YouTube videos (EDD's "How to Apply for Disability Benefits Using SDI Online", https://www.youtube.com/watch?v=NwmXN7G0zOM, and 5 others) — yt-dlp blocked by YouTube "Sign in to confirm you're not a bot"; no transcript obtained. Wayback Machine blocked by egress policy. No third-party blog with screenshots of the current wizard was found; third-party content found (claimyr.com forum threads, redlib Reddit mirrors) is anecdotal and contains no verbatim UI text worth relying on.

---

## 1. Big picture: two versions of the wizard

| | Legacy wizard (until ~May 2025) — T24 | Current wizard (since May 28, 2025) — T26 |
|---|---|---|
| Entry page title | "Apply for Benefits or Continue a Draft Application" with text link "Disability Insurance" | "Apply for Benefits" with button "Apply for Disability" |
| Intro page | "Disability Insurance Claim Filing Instructions" | "Application Instructions" |
| Step bar (5 chevrons) | "1 Personal Information", "2 Initial Questions", "3 Employment Information", "4 Additional Information", "5 Certification" | "1 Personal Information", "2 Eligibility", "3 Employer Information", "4 Additional Information", "5 Final Steps" |
| Step label under bar | "You are currently on Step 3 Employment Information" | "Step 3 of 5" |
| Page headings | "Section 1 - Personal Information", "Section 2 - …", "Section 3 - Employment Information", "Section 4A - List of Employers", "Section 4B - Search Criteria", "Section 4C - Employer Contact Information", "Section 4D - Employer Contact Information", "Section 9 – Select Your Option", "Section 10 - Declaration" | Page titles: "Personal Information", "Eligibility", "Employer Information", "Employer Search", "Employer Details", "Benefit Payment Options", "Medical Authorization", "Declaration" |
| Back button | "Previous" | "Back" (note: T26's Personal Information screenshot still shows "Previous" — it is a recycled legacy image) |
| HIPAA | Checkbox inside Section 10 + "Authorized Physician/Practitioner Name:" | Separate "Medical Authorization" page with "Licensed Health Professional's Name" |
| Confirmation | Page "Confirmation", label "Form Receipt Number:" | Page "Application Submitted", sentence "Your receipt number is R…" |

VERBATIM date source: NEWS1 — "The Employment Development Department (EDD) just released a simpler online application for disability benefits" (May 28, 2025); "This prompt has been replaced with a simpler, yes-or-no question, "Do you want your claim to start on a different date?" If yes, customers are then prompted to provide a date." The old prompt was VERBATIM "Date you want your Disability Insurance claim to begin if different than the date your disability began."

**Recommendation for the gym (INFERRED):** model the current wizard (T26) as primary.

---

## 2. Login → SDI Online Home (current, 2025–2026)

### 2.1 myEDD Log In (T26 slide 2; screenshot `2026_01_myedd_login.png`)
- Header: CA.gov logo, "EDD" logo, language selector "English ⌄" (top right). VERBATIM.
- Left panel: "Welcome to myEDD" / "myEDD connects you to unemployment, disability, paid family leave, and benefit overpayment services." VERBATIM.
- Right: heading "Log In"; field "Email" (text); field "Password" (password, with "Show" eye toggle); link "Forgot password?"; button "Log In"; text "Don't have an account?"; button "Create Account". VERBATIM.
- Footer: "Contact EDD", "Conditions of Use", "Privacy Policy", "Accessibility". VERBATIM.
- Lockout: "We lock your account for one hour after too many failed attempts to enter your password. You can wait one hour to try again or reset your password." VERBATIM (T26 slide 2).

### 2.2 Verify Your Identity (T26 slide 3; `2026_02_verify_identity.png`)
- EDDNext logo header; link "Español"; heading "Verify Your Identity"; text "To protect your account, we will email you a verification code."; button "Send Email" (envelope icon). VERBATIM.
- T26 text: "To protect your account, we ask you to verify your identity every time you log in." "You can also set up the login verification option as text message or phone call." VERBATIM.

### 2.3 Enter Verification Code (T26 slide 4; `2026_03_enter_verification_code.png`)
- Heading "Enter Verification Code"; "Enter the verification code you received at {J*****@gmail.com}. This code expires in 5 minutes."; "*Required Field"; label "*Verification Code" (text); button "Submit"; "Didn't get the email?" / "Check your spam folder or resend the email." (link "resend the email"). VERBATIM.

### 2.4 myEDD Home (T26 slide 5; `2026_04_myedd_home.png`)
- Header "EDDNext" logo; top nav "myEDD Home", "My Profile", "Log Out"; language "English". VERBATIM.
- Title "myEDD Home"; "Select your EDD service." Three cards VERBATIM:
  - "Unemployment" — "Apply for unemployment benefits, create an online account, or manage your claim." button "UI Online"
  - "Disability and Paid Family Leave" — "Apply for disability or family leave benefits, create an online account, or manage your disability claim." button "SDI Online"
  - "Benefit Overpayments" — "View your benefit overpayment balance, make a payment, or set up an installment agreement." button "Benefit Overpayment Services"

### 2.5 SDI Online Home (T26 slide 6 and PROF slide 58; `2026_05_sdi_online_home.png`)
Note: SDI Online pages keep the *older* EDD visual style (EDD "Employment Development Department / State of California" logo, grey buttons), not the EDDNext style.
- Utility bar (top right) VERBATIM: "SDI Online Home" (house icon), "myEDD", "Utilities", "Help", "<User Name>" (e.g. "Liz Keen"), "Log Out". (Older screenshots show "Home", "Benefit Programs Online" instead of "myEDD".)
- Main nav VERBATIM: "SDI Home", "Inbox", "New Claim", "Draft", "Profile", "History".
- Title "SDI Online Home". VERBATIM.
- Box "Message Center": "Check the message center Inbox below to review messages and take required actions as needed." then "Inbox [ New: 1 , Total: 1 ]" ("Inbox" is a link). VERBATIM.
- "Apply for Benefits" / "Start a new application or continue a draft application for disability or Paid Family Leave benefits." / button "Apply". VERBATIM.
- Tables VERBATIM (example rows from the screenshot):
  - "Current Disability Claims": columns "Claim ID | Status | Claim Effective Date"; row "DI-1000-027-802 | Payments Stopped | 05-02-2025".
  - "Pending Disability Applications": "Claim ID | Status | Date Submitted | Receipt Number"; row "DI-1000-027-805 | Signature Needed | 05-30-2025 | R100000000078788".
  - "Current Paid Family Leave Claims": "PF-1000-027-806 | Claim Active | 04-02-2025".
  - "Pending Paid Family Leave Applications": "PF-1000-027-857 | Medical Certification Needed | 06-02-2025 | R100000000078961".
- "Share Your Feedback" / "We welcome feedback about your experience applying online for benefits." VERBATIM.
- Footer VERBATIM: "Back to Top", "Contact EDD", "Conditions of Use", "Privacy Policy", "Accessibility".
- T26 slide 6 text: "From your SDI Online Home page, select either the New Claim link from the main menu or the Apply button." VERBATIM.
- Legacy home (T24/OA23, 2021–2024): title "Home", then "Personal Information" panel ("Full Name:", "EDD Customer Account Number:", "Mailing Address:", "Phone Number:", "Residence Address:", "Cell Phone Number:", "E-mail Address:"), tables "Current Disability Insurance Claim(s)" (Claim ID | Claim Effective Date), "Pending Disability Insurance Claim Application(s)" ("No Results Found"), "Submitted Paid Family Leave Claim Forms", "Customer Satisfaction Survey" / "Link to Survey". VERBATIM (OA23 screenshot).

---

## 3. The DI application wizard (current version), page by page

Global chrome on every wizard page: SDI Online header and main nav (SDI Home / Inbox / New Claim / Draft / Profile / History) remain visible. VERBATIM (screenshots).
Global rules VERBATIM (T26 slide 10 note): "Select Cancel at any time to cancel the application and return you to your SDI Online homepage. Select Save as Draft at any time to complete the form later. Do not use your browsers "back" button. To return to the previous page, select Previous."
Required marker VERBATIM: red asterisk before the label, and the line "*Indicates Required Field" near the top. T26: "You must complete the fields marked with a red asterisk (*)."
Date inputs: single text box with placeholder "(MMDDYYYY)"; example values typed without separators: "04042025", "04032025". Display elsewhere uses "MM-DD-YYYY" (e.g. "04-01-2025"). VERBATIM (screenshots).
Footer buttons (bottom row, left→right) on steps 1–5: "Back" (left), "Cancel" and "Save as Draft" (center), "Next" (right; "Submit" on Declaration). VERBATIM.

### Page A — "Apply for Benefits" (benefit type selection) — T26 slide 7; `2026_06_apply_for_benefits.png`
VERBATIM:
- Title "Apply for Benefits"
- "Select the type of benefit you're applying for or continue your draft application." ("continue your draft application" is a link)
- H2 "Disability Benefits" — "Disability provides benefits if you are not able to do your regular work due to a disability."
- Card "Disability" — "A disability includes:" bullets "An illness or injury, either physical or mental." / "Surgery, including elective surgery." / "Pregnancy and childbirth." — button "Apply for Disability"
- H2 "Paid Family Leave Benefits" — "Paid Family Leave (PFL) provides benefits if you need to take time off for your family."
  - Card "Bonding" — "Bond with a child." — buttons "Apply for PFL Bonding", "Add Bonding Document"
  - Card "Care" — "Care for a seriously ill family member." — buttons "Apply for PFL Care", "Add Care Document"
  - Card "Military Assist" — "Participate in a qualifying event because of a family member's military deployment." — buttons "Apply for PFL Military Assist", "Add Military Assist Document"
- T26 notes VERBATIM: "Submit your claim no earlier than the first day your disability begins, but no later than 49 days after your disability begins, or you may lose benefits." and "If you already submitted a claim, do not submit another claim. It can take up to 14 days for your claim to be reviewed and processed."

Legacy equivalent (T24; `2024_apply_for_benefits_old.png`) VERBATIM: title "Apply for Benefits or Continue a Draft Application"; "Select a link below to apply for Disability Insurance or Paid Family Leave benefits. If you have already submitted a *Claim for Disability Insurance* (DE 2501) or a *Claim for Paid Family Leave* (DE 2501F), do not submit a duplicate form. It may take up to 14 days for your Initial Claim form to be reviewed and processed. Submitting duplicate forms may delay the processing of your claim." / "Note: It may be necessary to send some documents via US Postal Service." / H2 "Apply for Disability Insurance Benefits" link "Disability Insurance" / H2 "Apply for Paid Family Leave Benefits" links "Paid Family Leave Bonding", "Submit Electronic Paid Family Leave Bonding Attachment", "Paid Family Leave Care", "Submit Electronic Paid Family Leave Care Attachment", "Paid Family Leave Military Assist", "Submit Electronic Paid Family Leave Military Assist Attachment" / H2 "Saved Drafts" "To open and complete a form that you saved, select the **Form Name**. Saved drafts are stored for a limited number of days and will be automatically deleted on the date indicated. To delete a draft immediately, select the checkbox and then select the **Delete** button." / "No Results Found" / button "Delete".

### Page B — "We Found a Past Claim" (conditional) — T26 slide 8; `2026_07_we_found_a_past_claim.png`
Shown when a DI claim was filed in the last 60 days. VERBATIM:
- Title "We Found a Past Claim"
- "You already applied for Disability benefits within the last 60 days. It can take up to 14 days to process your claim."
- "Claim ID: DI-2000-001-292" / "Last Date Worked: 06/25/2026" / "Start Date: 06/26/2026" / "Status: Medical Certification Needed" (note slash date format here)
- "**Important:** Submitting a duplicate application for this claim can delay your benefits. If you are submitting a new claim, select **New Application**."
- Buttons (stacked): "Cancel", "New Application"
- T26 text: "If you already filed a disability claim in the last 60 days you will see this alert screen... You can still submit a New Application, or you may select the Cancel button if you selected "Apply" by mistake." VERBATIM.

### Page C — "Application Instructions" — T26 slide 9; `2026_08_application_instructions.png`
VERBATIM:
- Title "Application Instructions"
- H2 "Prepare to Apply"
- "You must apply:" bullets "No earlier than 9 days after your disability begins." / "No later than 49 days after your disability begins."
- "You'll need to provide details, such as:" bullets "The date your disability started. We need to know the first day you were not able to do your regular work." / "Employment information, such as employer names, dates worked, addresses, and phone numbers." / "If you're receiving pay during your disability."
- "**Note**: Your employer will be notified that you've applied. However, your medical information is confidential and will not be shared with your employer."
- H2 "Medical Certification"
- "After you submit your application, your licensed health professional must complete a medical certification. We cannot process your claim until we receive the medical certification."
- Buttons: "Back" (center-left), "Next" (right). No Save as Draft/Cancel on this page.
- (Conflict note: this page says "No earlier than 9 days", while T26's slide-7 note says "no earlier than the first day". Both VERBATIM. HOW and PROC say "Wait nine days after your disability starts to file your claim" / "You can file your claim on the first day of your disability, but ... you should file ... No earlier than nine days after your disability begins.")

Legacy equivalent (T24; `2024_filing_instructions_old.png`) VERBATIM: title "Disability Insurance Claim Filing Instructions"; H2 "Before You Start and After You File"; "Please have the following information available while completing this form:" bullets "Most current employer(s) business name, telephone number, and mailing address as stated on your W2 form and/or paycheck stub." / "Last date you worked your regular or customary duties and hours." / "Date you began working at less than full duty or modified duty." / "Wages you received or expect to receive from your employer: sick leave, paid time off (PTO), vacation pay, annual leave, and wages earned after you stopped working." / "Workers' Compensation claim information, if applicable." / "The name, address, and telephone number, if any, of the Alcoholic Recovery Home or Drug-Free Facility where you are currently receiving in-patient treatment." / "You are responsible for obtaining a Physician/Practitioner Certification for your disability. Your claim will be returned if the Physician/Practitioner Certification is not received within 30 days. Please note that your employer will be notified that you have submitted a DI claim. However, your detailed claim information is confidential and will not be shared with your employer." Buttons "Cancel", "Next".

### Step 1 — "Personal Information" — T26 slide 10; `2026_09_personal_information_section1_2.png`, `2026_09b_new_step_bar.png`
Current step bar VERBATIM: "1 Personal Information" (active, dark blue) › "2 Eligibility" › "3 Employer Information" › "4 Additional Information" › "5 Final Steps". Completed steps show a green check mark instead of the number.
The only full screenshot of this page (T26 slide 10, identical to T24) is the legacy rendering; content VERBATIM:
- Title "Personal Information"; "You are currently on Step 1 Personal Information"
- Grey panel **"Section 1 - Personal Information"** (read-only, pre-filled from profile), label/value pairs:
  - "Social Security Number:" "XXX-XX-XXXX" (masked)
  - "EDD Customer Account Number:" "1234567890" (10 digits)
  - "Legal Name:" "John Doe"
  - "California Driver License or ID Number:" "X1234567"
  - "Date of Birth:" "01-01-XXXX" (year masked)
  - "Gender:" "Male"
  - "Preferred Language:" "English"
  - "Mailing Address:" "123 Main St / Sacramento, CA 95814"
  - "Residence Address:" "123 Main St / Sacramento, CA 95814"
  - "Home Phone Number:" (blank)
  - "Cell Phone Number:" "555-123-4567"
- **"Section 2 - Other Names and Social Security Numbers Used"** — "Please enter any other names or other Social Security Numbers under which you have worked. If you have never worked under another name or Social Security Number please leave this section blank."
  - Two repeated blocks, all optional text inputs: "First Name:", "Middle Initial:" (narrow), "Last Name:", "Suffix:", "Social Security Number:".
- Buttons "Previous", "Cancel", "Save as Draft", "Next".
- T26 guidance VERBATIM: "The system automatically fills certain fields of the application. Verify the information in Section 1. If your personal information has changed, select Save as Draft and update your SDI Online profile before you continue. Complete any open fields in Section 2, if needed. Select Next to move to the next step."
- Name length: "Have a name longer than 12 characters, which does not fit our online form." (OPT, PAPER) and REG: "If you do not have a Social Security number, photo identification, or your last name is more than 12 characters you must apply ... using a paper application." VERBATIM. So last name max 12 chars online (INFERRED: maxlength=12 on last name).
- Max lengths of Section 2 fields: NOT FOUND.

### Step 2 — "Eligibility" — T26 slide 11; `2026_10a/10b/10c_*.png`
VERBATIM, in on-screen order:
- Title "Eligibility"; "Step 2 of 5"; "*Indicates Required Field"
- **H2 "Employment Information"**
  1. "*Are you self employed?" — radio "Yes" / "No"
  2. "*Are you a state government worker?" — radio "Yes" / "No"
  3. "*What job do you normally do?" help text "For example, retail salesperson, construction worker, nurse." — text input
  4. "*How would you describe your job?" help text "Select the option that best applies to you." — radio list (5):
     - "Mostly sitting; sometimes moving objects up to 10 lbs."
     - "Mostly walking or standing; sometimes moving objects up to 20 lbs."
     - "Regularly moving objects up to 20 lbs."
     - "Regularly moving objects up to 50 lbs."
     - "Regularly moving objects more than 50 lbs."
- **H2 "Disability Information"** intro: "To be eligible, you must be losing wages because a disability is preventing you from doing your regular work. This means you're not working or you're working reduced hours due to the disability." / "**Note:** If you've already recovered or returned to doing your regular work, you can still apply for benefits."
  5. "*Why did you stop working?" help "If you're working reduced hours, select the reason why." — select; visible selected value "Illness, injury, pregnancy, surgery". Other options NOT visible in any source. INFERRED from DE 2501 A24 (paper): likely also layoff / unpaid leave of absence / voluntarily quit or retired / terminated / other reason (paper wording: "Illness, Injury, or Pregnancy", "Layoff", "Unpaid Leave Of Absence", "Voluntarily Quit Or Retired", "Terminated", "Other Reason"). Legacy online select default text was "Select".
  6. "*When did your disability start?" help "We need to know the first day you couldn't do your regular work because of your disability. Your licensed health professional will confirm this date." — date text (example "04042025")
  7. "*Do you want your claim to start on a different date?" — Yes/No (example: No). If Yes → a date field appears (NEWS1: "If yes, customers are then prompted to provide a date."). Label of revealed field NOT FOUND.
  8. "*Before your disability started, when was the last day you worked?" help "This does not include vacation, sick, or other time off." — date (example "04032025", i.e. day before disability start)
  9. "*Have you recovered from your disability?" — Yes/No (example No). If Yes → recovery date (INFERRED from legacy "If "Yes," enter date:" and paper A21A).
  10. "*Have you returned to your regular work?" — Yes/No. If Yes → date (INFERRED, legacy/A21B).
  11. "*Will you or did you work while on disability?" help "If you're not sure, select **No**." — Yes/No. (Maps to paper A20 "Since your disability began, have you worked or are you working any full or partial days?")
  12. "*Will you or did you receive any pay from your employer while on disability?" help "This does not include paid time off (PTO) or vacation pay. If you're not sure, please contact your employer." — Yes/No. (Follow-up for type of pay: NOT shown; INFERRED to be on Step 4. Legacy showed checkboxes "Sick", "Vacation", "Paid Time Off", "Annual Leave", "Other Type of Pay" + text "Other Type of Pay:".)
  13. "*Can we share your benefit payment amount with your employer?" help "If your employer pays you while on disability, they need to know your benefit payment amount. We will not share your health information with your employer." — Yes/No
- **H2 "Other Information"**
  14. "*Was your disability caused by your job?" — Yes/No
  15. "*Have you filed or do you intend to file for Workers' Compensation benefits?" help "Workers' Compensation provides benefits to workers whose disabilities were caused by their job." — Yes/No
  16. "*Do you live at an alcoholic recovery home or a drug-free facility?" — Yes/No
  17. "*At any time during your disability, were you in the custody of law enforcement because you were convicted of a crime?" — Yes/No
- Buttons: "Back", "Cancel", "Save as Draft", "Next".
- T26 guidance: "Complete the Eligibility screen. Make sure all dates and information are correct to avoid a delay of benefits. You must complete the fields marked with a red asterisk (*). Select Next." VERBATIM.
- State worker follow-up (INFERRED): legacy showed "If "Yes," indicate Bargaining Unit Number:" (small text box); DE 2501 instructions say state employees in bargaining units 2, 5, 6, 7, 8, 9, 10, 12, 13, 16, 18, or 19 must use DE 8501 (NDI) instead.

**Legacy Step 2/3 "Section 3 - Employment Information"** (T24 slide 12; `2024_section3_employment_info_old.png`) — VERBATIM, useful as the "older" variant and as evidence of conditional fields:
"*Are you self employed?" Yes/No; "*Are you a State Government employee?" Yes/No; "If "Yes," indicate Bargaining Unit Number:" [text]; "*At any time during your disability, were you in the custody of law enforcement authorities because you were convicted of violating law or ordinance?" Yes/No; "*Before your disability began, what was the last day you worked?" (MMDDYYYY); "*When did your disability begin?" (MMDDYYYY); "Date you want your Disability Insurance claim to begin if different than the date your disability began:" (MMDDYYYY, optional); "*Since your disability began, have you worked or are you working any full or partial days?" Yes/No; "*Have you recovered?" Yes/No; "If "Yes," enter date:" (MMDDYYYY); "*Have you returned to work?" Yes/No; "If "Yes," enter date:" (MMDDYYYY); "*What is your regular or customary occupation?" [text]; "*Why did you stop working?" [select, default "Select"]; "*How would you describe or classify your job?" radios: "Mostly sitting; occasionally standing and walking; occasionally lift, carry, push, pull or otherwise move objects that weigh 10 lbs. or less" / "Walking/standing most of the time; occasionally lift, carry, push, pull or otherwise move objects that weigh up to 20 lbs." / "Constantly lift, carry, push, pull or otherwise move objects that weigh up to 10 lbs.; frequently up to 20 lbs.; occasionally up to 50 lbs." / "Constantly lift, carry, push, pull or otherwise move objects that weigh up to 20 lbs.; frequently up to 50 lbs.; occasionally up to 100 lbs." / "Constantly lift, carry, push, pull or otherwise move objects that weigh up to 20 lbs.; frequently over 50 lbs.; occasionally over 100 lbs."; "*Has or will your employer continue to pay you during your disability leave?" Yes/No; "If "Yes," indicate type(s) of pay:" checkboxes "Sick", "Vacation", "Paid Time Off", "Annual Leave", "Other Type of Pay"; "Other Type of Pay:" [text]; "*May we disclose benefit payment information to your employer(s)?" Yes/No; "*Have you filed or do you intend to file for Workers' Compensation benefits?" Yes/No; "*Was this disability caused by your job?" Yes/No; "*Are you a resident of an alcohol recovery home or drug-free facility?" Yes/No. Buttons "Previous", "Cancel", "Save as Draft", "Next".

### Step 3 — "Employer Information" (loop) — T26 slides 12–18
**3a. "Employer Information" list (empty)** (`2026_11_employer_information_empty.png`) VERBATIM:
- Title "Employer Information"; "Step 3 of 5"
- "Add all employers you are currently working for. If you are not employed, add your most recent employer."
- H2 "Current Employers"; table columns "Employer Name | Employer Address | Last Day of Work | Action" (empty)
- Button "Add Employer" (center)
- Buttons "Back", "Cancel", "Save as Draft", "Next"
- T26: "Select Add Employer to enter information about your current employer. You must add at least one employer to continue." VERBATIM. (Error text when Next with zero employers: NOT FOUND.)

**3b. "Employer Search"** (`2026_12_employer_search.png`, `2026_13_employer_search_results.png`) VERBATIM:
- Title "Employer Search"; "Step 3 of 5"; "*Indicates Required Field"
- Label "*Employer Name"; help "You can use the name on your paystub or W-2. If you are self employed, select **Employer Not Found**."
- Text input; button "Search"
- After search: H2 "Search Results"; single-column table "Employer Name" where each name is a link (example results for "PAR": "PAR PARTNERS, LLC", "Paramount Pictures", "PARK STUDIO EXERCISE STUD", "Parker, Lori", "Parquet By Dian, Inc.") — i.e., prefix match.
- Buttons "Back" (left), "Employer Not Found" (center)
- Legacy version had a match-type select: "Begins With" (options per T24: "Begins With," "Exact," and "Sounds Like"), plus "Reset"/"Search" buttons, and results table "Employer Name | Action" with "Select" link; button "Not Found". VERBATIM (T24).

**3c. "Employer Details" (employer chosen from results)** (`2026_14_employer_details_selected.png`) VERBATIM:
- Title "Employer Details"; "Step 3 of 5"; "*Indicates Required Field"
- "You can use the information from your paystub or W-2."
- "Employer Name" — read-only value (e.g. "PAR PARTNERS, LLC")
- "Mailing Address" — radio "US" (default) / "International"
- "Address 1" [text], "Address 2" [text], "City" [text], "State" [select, default "CA"], "ZIP Code" [text] — **no asterisks** in this variant
- "Employer Phone" [text, placeholder "(No dashes or spaces)"], "Extension" [text]; checkbox "This is an international number."
- "*Before your disability started, when was the last day you worked for this employer?" help "This does not include vacation, sick, or other time off." [placeholder "(MMDDYYYY)"]
- "*Do you need to add another current employer?" Yes/No
- Buttons "Back", "Cancel", "Save as Draft", "Next"

**3d. "Employer Details" (Employer Not Found)** (`2026_15_employer_details_not_found.png`) VERBATIM:
- "You can use the information from your paystub or W-2. If you're self employed, enter "Self" for **Employer Name**."
- "*Employer Name" [text]; "Mailing Address" US/International; "*Address 1"; "Address 2"; "*City"; "*State" (select, "CA"); "*ZIP Code"; "Employer Phone" (No dashes or spaces) + "Extension" + "This is an international number."; "*Before your disability started, when was the last day you worked for this employer?"; "*Do you need to add another current employer?" Yes/No.
- T26: "If you selected Not Found, add your current employer's business name, phone number, and mailing address as shown on your W-2 or paystub under Section 4D – Employer Contact Information. If unsure what address to enter, ask your employer." VERBATIM.
- If "Do you need to add another current employer?" = Yes → after Next, returns to Employer Search for another employer (INFERRED from T26 "If you have more than one employer, enter more by selecting Yes...").
- ZIP: legacy had ZIP + separate 4-digit extension box; current shows one box. ZIP+4 shown after USPS standardization ("95838-2016").

**3e. Address Validation** (`2026_16_address_validation.png`) VERBATIM:
- Title "Employment Details (Add Employer)"; "* Indicates Required Field"
- H2 "Address Validation" — "The address you have provided has been updated to meet USPS standards. Please verify the address is correct."
- H2 "Entered Address" — "800 Captiol Mall / Sacramento CA 95814"
- H2 "Updated Address" — "800 Capitol Mall / Sacramento CA 95814 - 4807"
- "Would you like to proceed with the standardized address? Select 'Yes' to proceed or 'No' to return to correct the address."
- Buttons "No", "Yes"
- T26: "The system may adjust the employer address to follow USPS standards. Select Yes to confirm the Updated Address section is correct. Select No to go back to the previous screen and re-enter the address." VERBATIM.

**3f. Employer Information list (populated)** (`2026_17_employer_information_list.png`) VERBATIM:
- Rows: "PAR PARTNERS, LLC | 250 Main Ave / Sacramento / Sacramento, CA 95838-2016 / United States | 04-01-2025 | Delete"; second row "XYZ | ... | 04-01-2025 | Delete".
- Button "Add Employer"; "Back", "Cancel", "Save as Draft", "Next".
- T26: "Once you add all your current employers, review the information. Select Next if everything is correct. Select Delete under the Action column if your employer's information is incorrect." VERBATIM. (No Edit action — only Delete.)

### Step 4 — "Additional Information"
- **No screenshot or description of a Step 4 page exists in any EDD tutorial (2024 or 2026).** In both T24 and T26 the walkthrough jumps from the employer list straight to Benefit Payment Options, and the step bar there already shows "Additional Information" with a green check. INFERRED: Step 4 pages are conditional and only appear when an Eligibility answer requires detail, e.g. (based on DE 2501 Part A and legacy screens):
  - Workers' comp = Yes → workers' comp details (DE 2501 A33–A38: "Date(s) of injury shown on your workers' compensation claim" (up to 4 dates), "Workers' compensation insurance company name", phone, extension, address, "Workers' Compensation Claim Number", "Workers' Compensation Adjuster's Name", phone/ext, "Employer's name shown on your workers' compensation claim", phone/ext, "Your attorney's name (if any) for your workers' compensation case", phone/ext, address, "Workers' Compensation Appeals Board or ADJ Case Number").
  - Alcoholic recovery home / drug-free facility = Yes → facility "Name of facility", address, "Area Code and Phone Number" (DE 2501 A30).
  - Employer pay = Yes → type of pay (DE 2501 A26: "Sick", "Vacation", "Paid Time Off (PTO)", "Annual", "Other (explain)").
  - Worked while disabled = Yes → possibly wages/partial days (UNVERIFIED).
  - Claim start on different date = Yes might also be here (UNVERIFIED; NEWS1 implies the date prompt follows immediately).
  For a pregnancy claim answering No to all of those, Step 4 is skipped (INFERRED). For the gym, it is reasonable to implement Step 4 as auto-completed/skipped unless a trigger answer is Yes, and to say so in the spec.

### Step 5 — "Final Steps" (3 pages + bank sub-flow)
**5a. "Benefit Payment Options"** (`2026_18_benefit_payment_options.png`) VERBATIM:
- Title "Benefit Payment Options"; "Step 5 of 5"; "*Indicates Required Field"
- "If you're eligible for benefits, you have three options to receive your benefit payments."
- "*Select your payment option." radios, each with sub-text:
  - "**Direct Deposit**" — "All payments within 3 days."
  - "**Debit Card**" — "First payment in 7-10 days. Future payments within 2 days."
  - "**Mailed Checks**" — "All payments in 7-10 days by mail."
- Checkbox "I have reviewed the Debit Card Fees and Disclosures." ("Debit Card Fees and Disclosures" is a link)
- Buttons "Back", "Cancel", "Save as Draft", "Next"
- T26: "If you choose Debit Card, Select the "I have reviewed" box to confirm you have reviewed the disclosures, then select Next." VERBATIM.
- Legacy: H2 "Section 9 – Select Your Option", same three options without sub-text, checkbox "I have reviewed the Debit Card Fees and Disclosures.", and "Gather your bank routing and account numbers and select **Next** to continue." VERBATIM.

**5b. "Enter Your Banking Information"** (only if Direct Deposit; hosted by Money Network) (`2026_19_banking_info.png`) VERBATIM:
- Heading "Enter Your Banking Information"; "*Required Field"
- "First Name" (read-only, e.g. "STORMY"), "Last Name" ("WEATHER")
- "Routing and Account Number Sample" (check image labeled "Routing Number", "Account Number", "Check Number")
- "*Routing Number" — "Routing number must be 9 digits."
- "*Account Number" — "Account number must be 5-17 digits." (masked, "Show" toggle)
- "*Confirm Account Number" (masked, "Show")
- "*Account Type" radios "Checking" / "Savings"
- H "Before You Submit" — "If your bank does not accept direct deposit, you will receive benefit payments on a prepaid debit card."
- "*You must read and agree to the following documents" links "Direct Deposit Terms of Use (PDF)", "Prepaid Debit Card Disclosures (PDF)"
- Checkbox "I have read and agree to the terms of use and disclosures."
- Buttons "Back", "Submit"; footer "Money Network Online Privacy Policy", "Flagstar Bank, N.A. Privacy Policy", "© 2024 Money Network Financial, LLC as processor on behalf of Flagstar Bank, N.A."
- T26: "You must also select and open the "terms of use" documents and check the box that you have read them before you can submit your information." VERBATIM → implies the checkbox is disabled until both PDFs are opened (INFERRED).

**5c. "Medical Authorization"** (`2026_20_medical_authorization.png`) VERBATIM:
- Title "Medical Authorization"; "Step 5 of 5"; "*Indicates Required Field"
- "The following Health Insurance Portability and Accountability Act (HIPAA) authorization allows the licensed health professional treating your disability to share health information with us. The EDD is unable to process your application without your HIPPA authorization." (sic "HIPPA")
- "Licensed Health Professional's Name" [text] (no asterisk visible)
- H2 "HIPAA Authorization": "I allow the health professional above to share my health information with the California Employment Development Department (EDD) to process my application for disability benefits. I allow the EDD to view copies of any medical, billing, and vocational rehabilitation records related to my disability." / "I understand that the EDD is not a health plan or health care provider, so the information shared with the EDD may no longer be protected by HIPAA. The EDD can only share information as required or permitted by law." / "I understand that:" bullets "This authorization is voluntarily and lasts until my claim for disability ends." / "I can receive a copy of this authorization."
- H3 "Taking Back the Authorization": "I understand that taking back this authorization may result in losing benefits. If I want to take back this authorization, I must send a written request to:" "EDD, DI Branch MIC 29, / PO Box 826880, / Sacramento, CA 94280" / "The authorization will stop the day the written request is received."
- Checkbox "*" "I agree to the HIPAA Authorization."
- Buttons "Back", "Cancel", "Save as Draft", "Next"

**5d. "Declaration"** (`2026_21_declaration.png`) VERBATIM:
- Title "Declaration"; "Step 5 of 5"; "*Indicates Required Field"
- "The information I provided in my application is true and correct to the best of my knowledge or belief. I understand I may have to repay any benefits that the EDD later determines I'm not eligible for."
- "Until my claim ends, I authorize:" bullets "The California Department of Industrial Relations and my employer to provide information related to my disability claim to the EDD." / "The release and use of information as stated in the EDD's Information Collection and Access (PDF)." (link)
- "I understand that intentionally giving false information or withholding information to receive benefits is fraud and can result in:" bullets "Criminal prosecution, including imprisonment and fines." / "Repaying benefits with penalties." / "Being denied future benefits."
- Checkbox "*" "I understand and agree with this Declaration."
- H2 "Review and Submit" — "Make sure your information is correct before submitting your application." link "Review Application"
- Buttons "Back", "Cancel", "Save as Draft", "**Submit**"
- T26: "Important! You cannot modify the form after you select Submit." VERBATIM.
- Legacy "Section 10 - Declaration" (`2024_section10_declaration_old.png`): two required checkboxes (long declaration paragraph beginning "By my signature on this claim statement, I claim benefits and certify that for the period covered by this claim I was unemployed and disabled..." and HIPAA paragraph "I authorize the below named Physician/Practitioner to furnish and disclose all my health information..."), field "Authorized Physician/Practitioner Name:", text "To print or view your application in a new window, select Claim for Disability Insurance (DI) Benefits (DE 2501). To save and file your claim, select Submit." link "View Claim: Claim for Disability Insurance (DI) Benefits (DE 2501)"; buttons "Previous", "Cancel", "Save as Draft", "Submit". VERBATIM.

### Page D — "Paid Family Leave (PFL) Survey Question" (after Submit) — T26 slide 23; `2026_22_pfl_survey.png`
VERBATIM:
- Title "Paid Family Leave (PFL) Survey Question"; "*Indicates Required Field"
- H2 "You're almost done"
- "Answer the following question. Then, select **Submit** to complete your claim and receive your receipt number."
- "*Which PFL services are you aware of? Check all that apply:" checkboxes:
  - "PFL provides benefits to workers who need to care for a seriously ill family member."
  - "PFL provides benefits to qualifying workers whose military family members are being deployed."
  - "Parents can be eligible for PFL benefits to bond with a newborn, adopted, or foster child."
  - "New mothers can be eligible for PFL bonding benefits after their pregnancy-related disability claim."
  - "I am not familiar with the PFL benefit program."
- Button "Submit" (only button). T26: "Complete the survey and select Submit."

### Page E — "Application Submitted" (confirmation) — T26 slide 24; `2026_23_application_submitted.png`
VERBATIM:
- Title "Application Submitted"; button "View Application"
- "You have submitted your part of the application. Your receipt number is R100000000035048."
- "**Important:** Your licensed health professional must complete a medical certification before we can process your claim."
- "It is your responsibility to make sure your health professional completes the medical certification. They can find your claim in SDI Online using your last name, date of birth, and one of the following:" bullets "The above Receipt number (Starts with R1)" / "Last 4 digits of your Social Security number"
- "For more information, visit Disability Insurance Claim Process." (link)
- H2 "Determining Your Eligibility": "After we receive your completed claim, including the medical certification, you'll receive documents in the mail in about two weeks." / "We will send you a *Notice of Computation* (DE 429D), which lets you know what your weekly payments could be. Receiving this notice does not mean you're eligible." / "**If you're eligible**, we will send you an *Electronic Benefit Payment Notification* (DE 2500E)." / "**If you're not eligible**, we will send you a *Notice of Determination* and information about how to appeal." / "**If we can't determine your eligibility**, we may need to contact you, your employer, or your health professional for more information."
- (Screenshot is cropped here; anything below is unknown.)
- T26 text: "Your claim is assigned a Receipt Number on the Application Submitted screen. Important! Save this number and give it to your physician/practitioner so they can submit the medical certification. Your claim is not complete until we have your medical certification. Your physician/practitioner can complete the medical certificate through SDI Online or by completing Part B of the paper Claim for Disability Insurance (DI) Benefits (DE 2501) form." VERBATIM.

Legacy "Confirmation" page (`2024_confirmation_old.png`) VERBATIM: H1 "Confirmation", H2 "Confirmation", "You are responsible for providing your claim receipt number to your physician/practitioner so they may complete and submit a medical certification for your claim. Your claim form is not complete without the Physician/Practitioner's Certificate. For faster processing, your physician/practitioner may complete and submit this form online at www.edd.ca.gov." ... "Your completed claim form must be received no earlier than 9 days, but no later than 49 days, after the first day you became disabled. If your completed claim form is late, you may lose benefits. Most claims are processed within 14 days of receipt of a properly completed claim form, which includes your portion of the DE 2501 and the Physician/Practitioner's Certificate." ... "Form Receipt Number: R100000000032191" (link) ... H2 "Customer Satisfaction Survey" "Your opinion is important to us. Select the link below to complete a survey about your online experience." link "Link to Survey".

---

## 4. Identifier formats (VERBATIM examples)

- **Receipt number**: "R" + 15 digits, starting "R1000000000…". Examples: R100000000035048, R100000000032191, R100000000078788, R100000000078961, R100000000033667, R100000000035745 (physician form receipt). Confirmation text: "(Starts with R1)". Same format is used for claimant receipts and for physician "Form Receipt Number".
- **Claim ID**: "DI-" + 4 digits + "-" + 3 + "-" + 3. Examples: DI-1000-027-802, DI-1000-027-805, DI-2000-001-292, DI-2000-000-021, DI-2000-000-022, DI-1000-020-260. PFL: PF-1000-027-806, PF-1000-027-857. A pending (not yet processed) DI application already has a Claim ID shown alongside its receipt number on SDI Online Home (T26/PROF screenshot).
- **EDD Customer Account Number (EDDCAN)**: 10 digits, e.g. 1234567890, 9783822811, 9729974982 (REG: "Your EDD Customer Account Number (EDDCAN) is 9729974982.").
- **CA Driver License/ID**: letter + 7 digits, e.g. X1234567, Z1234567.
- Dates: input MMDDYYYY (no separators); display MM-DD-YYYY (tables) or MM/DD/YYYY ("We Found a Past Claim").
- Phone: entered "(No dashes or spaces)"; displayed "916-555-1212".

---

## 5. Validation / error / system messages found

VERBATIM unless stated:
- Required marker: "*Indicates Required Field"; "You must complete the fields marked with a red asterisk (*)." (T26)
- Employer list: "You must add at least one employer to continue." (T26 guidance text, not necessarily the on-screen error). Legacy page text: "Please click the "Add" button to add information about your last or current employer. You must add at least one employer." (T24 screenshot)
- Banking: "Routing number must be 9 digits." "Account number must be 5-17 digits." (help text under fields)
- Address standardization dialog text (see 3e).
- Duplicate claim: "You already applied for Disability benefits within the last 60 days..." (Page B).
- Login lockout: "We lock your account for one hour after too many failed attempts to enter your password."
- Verification code: "This code expires in 5 minutes."
- Registration errors (REG/FAQ): codes "E312 or E324" ("you previously registered in myEDD and UI Online or SDI Online using a different email"), "E311, E313, E318, ID2, or ID3" ("the information you entered does not match our records"); ID.me failure page "We Cannot Verify Your Identity" / "Based on the information you provided, we were not able to verify your identity. You can apply by mail." / button "Log out".
- Claim Update free-text limit: "To expedite your request, please be as specific as possible on the explanation field. The maximum characters allowed in this field is 255." (Claim Update Request page)
- Physician confirmation: "Please print this page for your records. If a printer is unavailable at this time, please record the Form Receipt Number below. The Form Receipt Number is required to retrieve a copy of the *Claim for Disability Insurance (DI) Benefits* (DE 2501). You will not be able to access your confirmation page and Form Receipt Number after this window is closed."
- Physician tip: "Selecting No to "Are you presently treating the patient for this medical certificate?" ends your submission and makes your patient ineligible for benefits."
- Draft retention: "Saved drafts are stored for a limited number of days and will be automatically deleted on the date indicated." Saved Drafts table columns "Form Name | Saved Date | Drafts will be saved until | Select"; example "2500A Cert for Continued Benefits | 06-29-2018 | 07-29-2018" → 30 days (INFERRED from example). Button "Delete".
- **NOT FOUND**: inline field error strings for the DI wizard (e.g., missing required field, invalid date, future date, last-day-worked vs disability-start rule), top-of-page error summary format, session-timeout warning text, "draft saved" confirmation text. Anecdotal (claimyr.com forum, not verified): users report the online form will not accept a future "last day worked" date, a message titled "Notice of Claim Date Adjustment" requiring the claim start to be at least one day after the last day worked, and an "error 316" tied to claim start date. Treat as unverified.

---

## 6. Pregnancy-specific facts

Claimant side (Part A, online): **there are no pregnancy-specific questions on the claimant's online application.** Pregnancy is expressed only via "Why did you stop working?" = "Illness, injury, pregnancy, surgery" (online) / "Illness, Injury, or Pregnancy" (paper A24). Estimated delivery date, delivery date, type of delivery, and postpartum days are entered by the physician/practitioner in Part B (online "Section 5 - Pregnancy"; paper B15–B18). (INFERRED from absence across T26/T24/DE 2501 Part A; strongly supported.) Bonding is NOT asked in the DI claim; the PFL survey page only asks awareness. The DE 2501FP New Mother bonding form is sent automatically to the SDI Online inbox at the end of the DI claim (NM: "Online: We automatically send a link for the DE 2501FP application to your account inbox.").

Physician online "Section 5 - Pregnancy" (PHY slide 67; `physician_section5_pregnancy.png`) VERBATIM:
- "Estimated Delivery Date:" (MMDDYYYY)
- "Pregnancy End Date (if applicable):" (MMDDYYYY)
- "If this patient has not delivered and you do not anticipate releasing the patient to return to regular or customary work prior to the estimated delivery date, provide estimates for the number of days you anticipate the patient will be disabled after delivery for both of the following delivery types:" "Vaginal delivery:" [text] "Cesarean delivery:" [text]
- "If this patient has delivered, indicate type of delivery and any complications as applicable." "Type of delivery:" [select, default "Select"]
- "If pregnancy is/was abnormal, state the complication(s) causing maternal disability:" [textarea]
- Tip: "Enter the Estimated Delivery Date. Enter the number 42 in the Vaginal Delivery field. Enter the number 56 in the Cesarean Delivery field." "Estimated return to work date (this may not be required for pregnancy or permanent disabilities)."
- Paper B15 options: "Vaginal" / "Cesarean"; B15 labels "Estimated delivery date:", "Date pregnancy ended:", "Type of delivery, if patient has delivered:".

Program rules (VERBATIM):
- PREG: "You should apply when your physician/practitioner says you cannot work and you begin losing wages, typically 4 weeks before your due date." "Natural birth: 6 weeks" "Caesarean section: 8 weeks" (after birth). "Note: We will send you the Claim for Paid Family Leave (PFL) Benefits – New Mother (DE 2501FP) form in your SDI Online Message Center, or by mail."
- DE 2501 instructions: "For pregnancy, your disability begins the first day you're not able to do your regular work. Disability benefits will be paid for the period of time reported on your "Physician/Practitioner's Certificate." Pregnancy disability claims should not be submitted until after the eighth day following the date your licensed health professional certifies your disability. We will send an Application for Paid Family Leave Benefits – Bonding for New Mother (DE 2501FP) with your final disability payment to transition to a bonding claim."
- DE 2501: "A licensed midwife or nurse-midwife can complete the medical certification for disabilities related to normal pregnancy or childbirth." PROC adds "nurse practitioner".
- PROC: "Important: The base claim period for a pregnancy disability claim and the resulting weekly benefit amount is the same one that will be used for the following Paid Family Leave bonding claim for new mothers."
- PROC: "Before you receive benefits, you must serve an unpaid seven-day waiting period (calendar days). The first payable day is the eighth day of the claim."
- Post-filing claim update request type (OA23 dropdown, VERBATIM option): "Report Pregnancy Delivery Date" (2026 text list shows it as "Report delivery date").
- PFL overview (Sept 2026): DI "Up to four weeks before birth* and Up to eight weeks post birth* (typically 6 weeks vaginal/8 weeks cesarean)".

---

## 7. After filing: Home, statuses, Claim Summary, Inbox, forms

- Status labels seen VERBATIM (screenshots, 2025–2026): "Payments Stopped", "Signature Needed", "Claim Active", "Medical Certification Needed". NEWS2 also names "We're Processing Your Claim". BLOG2 status descriptions VERBATIM:
  - "No Action Needed: We received your application and medical certification. It takes about 14 days to process your claim after we receive the medical certification. Check SDI Online or your mail for updates or action items."
  - "Medical certification is needed: We need a medical certification from your doctor or licensed health care professional before we can process your request. It is your responsibility to ensure your healthcare professional completes the medical certification."
  - "Signature Needed: Your paper application or medical certification is missing a signature. We have returned your documents. Please return the signed documents by mail. If the medical certification was missing a signature, we have also returned it to your healthcare professional."
  - Old labels (pre-July 2025) per NEWS2: "pending processing", "pending medical provider form".
- Status is a link → **"Claim Summary"** (PROF; `2026_claim_summary.png`) VERBATIM: fields "Name", "Claim ID", "Expected Return-to-Work Date", "Claim Effective Date"; H2 "Claim Status" with description, e.g. "**Signature Needed:** Your paper application or medical certification was missing a signature. We've mailed the documents back to you. Please return the signed documents by mail." / "If the medical certification was missing a signature, we've also sent it to your health professional."; "Last Payment Amount $", "Payment Approved"; link "View payment activity"; button "Get Claim Help"; H2 "Benefit Amounts": "Daily Amount $", "Weekly Amount $", "Maximum Amount $", "Total Paid $", "Remaining Amount $"; link "View past wages"; H2 "Forms": "To submit a form for this claim, visit available forms." / "For forms you already submitted, view form history." / "Select your health professional's name to view forms they submitted:" + name link.
- Legacy Claim Summary (OA23) VERBATIM: "Claim Information" ("Claimant Name:", "Claim ID:", "Expected Return to Work Date:", "Claim Effective Date:"), button "Request Claim Update", "Current Claim Status" e.g. "You were paid up to the expected return to work date. If you were disabled beyond that date, your physician/practitioner must submit the Supplementary Certificate (DE 2525XX).", "Last Payment Amount ($):", "Date Authorized:", "To review activity for this claim, visit Claim Activity.", "Benefit Summary": "Daily Benefit Amount ($):", "Weekly Benefit Amount ($):", "Maximum Benefit Amount ($):", "Total Benefit Amount Paid ($):", "Remaining Benefit Amount ($):", "For more information, visit Wage Information."
- Get Claim Help / Claim Update Request types — OA23 dropdown VERBATIM: "Select", "Appeal", "Call in Notice Response", "Claim Effective Date Change", "Incorrect Social Security Number", "Name Change", "Other", "Protest Information on the DE 429D", "Report Med ExamAppointment Date" (sic), "Report Part Time/Modified Work", "Report Pregnancy Delivery Date", "Report Wages", "Report You Have Recovered", "Report You Have Returned to Work", "Request a Document", "Request Payment History", "Substitution of Wages". Next page "General Information Required" with "Request Type:", "*Explain Your Request:" (textarea, max 255), checkbox "I certify that the information I am submitting is true to the best of my knowledge.", buttons "Previous", "Cancel", "Submit". Messaging is not available for claims still under "Pending" (PROF: "Disability claims under review are listed below Pending Disability Insurance Claim Application and the option to send messages is not available.").
- **Message Center / Inbox** (NM; `message_center_inbox.png`) VERBATIM: title "Message Center", H2 "Inbox", "Select a link in the **Subject** column to view your message.", "**Note:** You may receive some documents by mail.", columns "Subject | Sent Date | Due Date | Type | Viewed | Claimant Name | Date of Birth | Action"; rows "Additional Benefits for New Mothers | 07-01-2021 | None | Notification | Yes | NETT A BUTTER | 01-25-1999 | Delete" and "DE 429D, Notice of Computation | ... | Notification ...". Message detail page "Inbox" > "Message": "Subject:", "Sent Date:", "Due Date:", "Message:" ("This notice does not establish your right to benefits. State Disability Insurance or Paid Family Leave benefits are paid to you only when you meet all the conditions of eligibility."), "Link to Form:", "Claim ID:"; "Supporting Documentation" links "Important Information for Disability Insurance (DI) Claimants (DE 2515P)", "Important Information for Paid Family Leave (PFL) Claimants (DE 2515PF)", "Explanation of Notice of Computation (DE 429DI)"; button "Delete".
- **Forms Available to Submit Online** (`forms_available_saved_drafts.png`) VERBATIM: "Claim Information" panel; "Forms Available to Submit": "Below is a list of forms available to submit electronically. If you have received a form in the mail, return it by the due date listed on the form. Please allow 5-7 business days for your form to be processed." ... "Note: "The DE 2587 Notice-Automatic Payment" will only apply to your Disability Insurance claim and should not be used if you are currently receiving Paid Family Leave benefits." Link "Paid Family Leave Bonding"; "Saved Drafts" table.
- Forms in the DI lifecycle (PROC, VERBATIM names): Notice of Computation (DE 429D); Electronic Benefit Payment Notification (DE 2500E); Notice of Determination (DE 2517) + Appeal Form (DE 1000A); Disability Claim Continuing Eligibility Certification (DE 2593) "after 10 weeks of payment" on automatic payment; Claim for Continued Disability Benefits (DE 2500A) "every two weeks" if not automatic; Notice of Automatic Payment (DE 2587); Physician/Practitioner's Supplementary Certificate (DE 2525XX) with final payment; DE 2501FP for new mothers; DE 4365DI identity/eligibility info request (10 calendar days to respond).
- Physician side search (PHY; VERBATIM): "*Search By:" select "Patient/PFL Receipt Number" (others: "Last 4 digits of SSN", "Claim ID", "My Receipt Number"), "*Patient/PFL Last Name:", "Date of Birth:"; results "Receipt Number | Patient/PFL Name | Date of Birth | Action" with action link "Submit Physician/Practitioner Certificate".

---

## 8. Registration/profile details feeding Section 1 (from REG, Nov 2026)

- SDI Online profile "Personal Information" (`2026_reg_personal_info_gender.png`) VERBATIM: "If you need to update this information, contact State Disability Insurance."; read-only "Full Legal Name" ("First Name", "Middle Initial", "Last Name"), "Social Security Number" ("XXX-XX-7610"), "Date of Birth" ("09-09-1979"), "Email Address"; "*Have you used any other last names?" Yes/No; "*Gender Identity" select (default "Select"). **Gender Identity option list NOT FOUND.** (Paper DE 2501 Rev. 82 A4 "Gender" offers only "Male" / "Female"; claim Section 1 displays "Gender: Male".)
- "Contact Information" (`2026_reg_contact_comm_prefs.png`) VERBATIM: "*Is your home address the same as your mailing address?" Yes/No; "Phone Numbers": "Phone" + checkboxes "This is a cell phone", "This is an international phone number"; "Add a Phone" "(No dashes or spaces)"; "Communication Preferences": "*Preferred Spoken or Signed Language" (select, "English"), "Preferred Written Language" (select, "English"), "*How would you like to receive notifications about your claim?" help "We may need to send some documents by mail. "Electronic" communication may include both your personal email or the SDI Online Inbox." radios "Electronic" / "Paper Mail"; buttons "Cancel", "Create Profile". Language list NOT FOUND in screenshots; PROF says "If the language you need is not on the menu, choose "other" and write in the language you prefer." Paper A12 language options VERBATIM: "English", "Spanish", "Cantonese", "Vietnamese", "Armenian", "Punjabi", "Tagalog", "Other".
- myEDD identity page (EDDNext style) VERBATIM: "Personal Information" / "We will use this information to verify your identity." "*First Name", "Middle Initial", "*Last Name", "Date of Birth" "*Month" (select "Select a month"), "*Day", "*Year", "*Social Security Number (SSN)" (masked "___-__-____", "Show"), checkbox "I have read and agree to the Privacy Notice on Collection.", button "Next".
- ID.me: "You may need to verify your identity with ID.me to create an SDI Online account. Select Verify with ID.me..." (REG). SDIO: "Important: You will need to complete the identity verification process through ID.me before you can create and use a new SDI Online account to file or manage a DI or PFL claim."
- Completion: "Profile Complete" / "You have successfully created your SDI Online profile. Your EDD Customer Account Number (EDDCAN) is 9729974982." / "We also sent you this confirmation by email and mail." / "To continue using SDI Online, log in to myEDD." / button "myEDD".

---

## 9. DE 2501 Part A (paper, Rev. 82 (10-24)) — field list in order (VERBATIM labels from the SAMPLE pages)

Page "HIPAA Authorization" (form page 1): "Social Security Number", "Claimant Name (First) (MI) (Last)", "I authorize ____ (Person or Organization providing the information) to furnish and disclose all my health information ...", "Claimant Signature (do not print)", "Date signed" (MMDDYYYY).

Part A – Claimant's Statement:
- A1. "Your Social Security Number"
- A2. "If you have previously been assigned an EDD customer account number, enter that number here"
- A3. "California Driver License or ID number"
- A4. "Gender" — "Male" / "Female"
- A5. "If you ever used other Social Security Numbers, enter those numbers below"
- A6. "State government employee (if "yes" indicate bargaining unit #)" — "Yes" / "No" / "unit #"
- A7. "Your date of birth" (MMDDYYYY)
- A8. "Your full legal name (First) (MI) (Last) Suffix"
- A9. "If you have worked under any other names, enter them here (for example, a maiden name or chosen name)" (2 rows: First, MI, Last, Suffix)
- A10. "Your home phone number and area code"; A11. "Your cell phone number and area code"
- A12. "Language you prefer to use" — "English", "Spanish", "Cantonese", "Vietnamese", "Armenian", "Punjabi", "Tagalog", "Other"
- A13. "Your mailing address. Enter a PO Box or the Number, Street, Apartment, Suite, Space#, or PMB# (Private Mail Box)" — City, State, Zip or Postal Code, Country (if not U.S.A.)
- A14. "Address where you live. Required if different from your mailing address."
- A15. "Your last or current employer - if your last or current employment was self-employment, enter "self" and fill-in this option." [Self checkbox] — "Name of your employer [State Government Employees: provide the agency name (for example: CalTrans)]", address, "Employer's phone number"
- A16. "At any time during your disability, were you in the custody of law enforcement authorities because you were convicted of violating a law or ordinance?" Yes/No
- A17. "Before your disability began, what was the last day you worked?"
- A18. "When did your disability begin?"
- A19. "Date you want your claim to begin if different than the date entered in A18"
- A20. "Since your disability began, have you worked or are you working any full or partial days?" Yes/No
- A21 A. "If you recovered, enter the date you recovered:"; A21 B. "If you returned to work, enter the date you started working:"
- A22. "Enter your Social Security Number" (page header repeat)
- A23. "What is your regular or customary occupation?"
- A24. "Why did you stop working? (Select only one box)" — "Illness, Injury, or Pregnancy", "Layoff", "Unpaid Leave Of Absence", "Voluntarily Quit Or Retired", "Terminated", "Other Reason"
- A25. "How would you describe or classify your job?" — 5 options (sit/10 lbs; walk-stand/20 lbs; constantly 10/frequently 20/occasionally 50; constantly 20/frequently 50/occasionally 100; constantly over 20/frequently over 50/occasionally over 100)
- A26. "If your employer(s) continued or will continue to pay you during your disability, indicate type of pay:" — "Sick", "Vacation", "Paid Time Off (PTO)", "Annual", "Other (explain)"
- A27. "May we disclose benefit payment information to your employer(s)?" Yes/No
- A28. "Second employer name (if you have more than one employer)" + address, "Before your disability began, what was the last day you worked for this employer?", "Employer's phone number"
- A29. "If you have more than 2 employers check here."
- A30. "If you are a resident of an alcoholic recovery home or a drug-free residential facility, provide the following:" Name of facility, address, phone
- A31. "Have you filed or do you intend to file for workers' compensation benefits?" — "Yes - complete items A32 through A38" / "No - skip items A33 through A38"
- A32. "Was this disability caused by your job?" Yes/No
- A33–A38: workers' comp details (see Step 4 inference above)
- A39. "Select your preferred payment method:" — "Debit Card" / "Check" (paper has no direct deposit; "To receive your payments by direct deposit, you must apply using SDI Online")
- A40. "Declaration and Signature." (signature + date)
- A41. signature by mark + 2 witnesses; A42. personal representative (DE 2522 or Power of Attorney)
Tutorial tips (T24/PAPER) VERBATIM: "A17 Tip: Enter the last day you worked your regular schedule before your disability started." "A18 Tip: Enter the day your disability started." "A19 Tip: Leave blank if you want your claim to start the same date entered in A18..." "A20 Tip: If you are working a reduced work schedule while disabled select Yes." "A21 A - A21 B Tip: Only enter a recover or return to work date if you have recovered or returned to work. Do not enter future dates." "A26 Tip: ... If your employer will supplement benefits with your paid leave, select other and write in "integrate."" "A31 – A 32 Tip: ... If the disability is not work related, select No to both."

Part B (B1–B33) summary: B1 Patient's SSN; B2 file number; B3 "If you know the patient's electronic receipt number, enter it here:" (prefilled "R"); B4 DOB; B5 name; B6–B10 license, state, type, specialty, name; B11 address; B12 treatment dates/intervals ("Daily", "Weekly", "Monthly", "As Needed", "Other"); B13 incapable of regular work + date disability began; B14 return-to-work date ("unknown", "indefinite", etc., not acceptable) / permanent; B15–B18 pregnancy (above); B19 ICD codes; B20 diagnosis; B21 findings; B22 treatment; B23 hospitalized; B24 deceased; B26 previously seen ("Yes", "No", "Unknown"); B27–B28 surgery/procedure codes; B29 caused by work; B30–B31 alcohol/drug facility; B32 disclosure detrimental; B33 certification + signature.

---

## 10. Date facts / changes 2024–2026

- myEDD single login required for SDI Online (since 2021–2022; T24 Jan 2024 already uses myEDD). Every login requires a one-time code (email, text, or phone call), code expires in 5 minutes. Password ≥ 10 chars, upper/lower, numbers, symbols. (REG)
- myEDD pages restyled as "EDDNext" (logo "EDDNext", new "myEDD Home" cards) in 2026 tutorials (INFERRED timing; EDDNext program referenced in May 2025 news). SDI Online inner pages still use classic EDD styling.
- **May 28, 2025**: new simplified online DI application (NEWS1) — new step names, Yes/No "Do you want your claim to start on a different date?", separate Medical Authorization page, reminders about medical certification at start and end.
- **July 30 / Aug 4, 2025**: new claim status labels (NEWS2/BLOG2). "Request Claim Update" button renamed "Get Claim Help" (PROF 2026 vs OA23 2023).
- Between April and November 2026: "We Found a Past Claim" 60-day duplicate warning added (present in Nov 2026 tutorial, absent in April 2026 tutorial).
- ID.me identity verification required to create a new SDI Online account (SDIO, REG).
- Registration profile now asks "Gender Identity" and separate "Preferred Spoken or Signed Language" / "Preferred Written Language" (REG Nov 2026).
- SDI Online hours (SDIO, VERBATIM): Claimants — "Registration Mon – Sat, 6 a.m. – 6 p.m. Sun, 6 a.m. – 5:30 p.m."; "File Claims 24 hours a day, 7 days a week". Profile changes: "You can only make changes Monday-Saturday, 6 a.m. to 6 p.m. and Sunday, 6 a.m. to 5:30 p.m." (PROF) — conflicts with FAQ "24 hours a day, 7 days a week".
- Paper DE 2501 renamed "Application for Disability Insurance Benefits" (Rev. 82 10-24 / Oct 2026 tutorial) vs "Claim for Disability Insurance (DI) Benefits" in older pages; both titles appear across EDD pages.
- When paper is required (OPT/PAPER, VERBATIM): "Do not have a valid California driver's license or ID." "Do not have a valid Social Security number (SSN)." "Have a name longer than 12 characters, which does not fit our online form." "Recently changed your name." "Received an error code you cannot fix when applying online." "Are under 18 years old."

---

## 11. Gaps (not found anywhere)

1. Step 4 "Additional Information" page(s): no screenshot or text in any source; conditional content inferred only.
2. Full option list of "Why did you stop working?" in the current wizard (only "Illness, injury, pregnancy, surgery" visible).
3. Labels of conditional fields revealed by Yes on "different date", "recovered", "returned to work", "state government worker", "receive any pay", "work while on disability".
4. Any inline validation/error message strings for the DI wizard; error summary layout; session timeout text; "draft saved" confirmation text; exact draft expiry for DI drafts (30 days inferred from a DE 2500A draft example).
5. "Gender Identity" and language dropdown option lists.
6. Max lengths for any field (only: last name ≤ 12 chars, Claim Update explanation ≤ 255 chars, routing 9 digits, account 5–17 digits).
7. Content of "Review Application" / "View Application" (likely a DE 2501 Part A PDF rendering, per legacy "View Claim: Claim for Disability Insurance (DI) Benefits (DE 2501)").
8. YouTube video transcripts (blocked).
9. Third-party step-by-step walkthroughs with screenshots of the current wizard: none found.

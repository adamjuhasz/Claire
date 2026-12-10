# 02 — California EDD SDI Online: Paid Family Leave (PFL) BONDING claim flow (claimant side)

Research date: 2026-12-09. Purpose: ground truth for a high-fidelity local replica ("gym").

Labels used below:
- **VERBATIM**: text copied exactly from a screenshot or page. Quoted in "double quotes".
- **PARAPHRASED**: accurate restatement of a source.
- **INFERRED**: my deduction; not stated by a source. Treat with care.

## 0. Primary sources (all downloaded under `/tmp/claude-0/s/930073682295/scratchpad/research/assets/pfl/`)

| ID | Source | URL | Local file |
|---|---|---|---|
| S1 | SDI Online tutorial "Apply for Paid Family Leave Baby Bonding: New Fathers and Mothers with no disability pregnancy claim", "Last Updated: November 2026", 37 pp. Real screenshots. **Main source.** | https://edd.ca.gov/siteassets/files/disability/pdf/sdio-tutorial-bonding-new-fathers-and-mothers-with-no-pregnancy-di.pdf | `sdio-tutorial-bonding-new-fathers-and-mothers-with-no-pregnancy-di.pdf`; page PNGs `img2/fm-NN.png`; zoomed crops `hi/fm22crop.png`, `hi/fm14crop.png` |
| S2 | SDI Online tutorial "Bonding: Foster Care and Adoptive Parents", Nov 2026, 38 pp | https://edd.ca.gov/siteassets/files/disability/pdf/sdio-tutorial-foster-and-adoption-apply-for-boding-online.pdf (note EDD's typo "boding" in URL) | `img2/fa-NN.png` |
| S3 | SDI Online tutorial "New Mothers changing from Pregnancy Disability to Baby Bonding", Nov 2026, 29 pp | https://edd.ca.gov/siteassets/files/disability/pdf/sdio-tutorial-new-mother-pregnancy-di-to-pfl-bonding.pdf | `img2/nm-NN.png`; `hi/nm17a.png`, `hi/nm17b.png` |
| S4 | July 2026 version of S1 (38 pp) — has the duplicate-claim alert screen not in the Nov version | https://edd.ca.gov/siteassets/files/disability/pdf/sdio-tutorial-bonding-new-fathers-and-mothers-with-no-pregnancy-di-july-2026.pdf | `old/...july-2026.pdf`; `hi/jul-09.png` |
| S5 | Bonding Claim Quick Start Checklist (Oct 2026) | https://edd.ca.gov/siteassets/files/disability/pdf/bonding-claim-quick-start-guide.pdf | same name |
| S6 | DE 2501F Rev. 7 (1-25) paper application (sample-filled), 11 pp | https://edd.ca.gov/siteassets/files/pdf_pub_ctr/de2501f.pdf | `de2501f.pdf`, `de2501f_raw.txt` |
| S7 | DE 2501FP Rev. 2 (6-20) "Claim for Paid Family Leave (PFL) Benefits – New Mother" (sample) | https://edd.ca.gov/siteassets/files/pdf_pub_ctr/de2501fp.pdf | `de2501fp.pdf` |
| S8 | EDD "Paid Family Leave Claim Process" page | https://edd.ca.gov/en/Disability/PFL_Claim_Process/ | `pages/PFL_Claim_Process.txt` |
| S9 | EDD "How to File a Paid Family Leave Claim in SDI Online" (older-style page, still live) | https://edd.ca.gov/en/Disability/How_to_File_a_PFL_Claim_in_SDI_Online/ | `pages/howto_old.txt` |
| S10 | New 7-step PFL pages (Step 1–7) | https://edd.ca.gov/en/disability/paid-family-leave/step-1-get-your-information-in-order/ … `/step-7-end-your-benefits/` | `pages/step-*.txt` |
| S11 | PFL for Mothers / Fathers / Adoptive-or-Foster pages | https://edd.ca.gov/en/disability/paid-family-leave/mothers/ (and `/fathers/`, `/Adoptive-or-Foster-Parents/`) | `pages/*.txt` |
| S12 | FAQ PFL Benefits and Payments | https://edd.ca.gov/en/Disability/FAQ_PFL_Benefits_Payments/ | `pages/FAQ_PFL_Benefits_Payments.txt` |
| S13 | FAQ PFL Eligibility | https://edd.ca.gov/en/Disability/FAQ_PFL_Eligibility/ | `pages/FAQ_PFL_Eligibility.txt` |
| S14 | FAQ "What You Need to Know about SDI Online" | https://edd.ca.gov/en/Disability/FAQ_State_Disability_Insurance_Online/ | `pages/FAQ_SDIO.txt` |
| S15 | "Paid Family Leave – Continue or Stop Your Benefits" | https://edd.ca.gov/en/Disability/Discontinue_Continue_or_Extend_Your_PFL_Benefits/ | `pages/Discontinue_...txt` |
| S16 | PFL Benefit Payment Amounts | https://edd.ca.gov/en/Disability/Calculating_PFL_Benefit_Payment_Amounts/ | `pages/Calculating_...txt` |
| S17 | DE 2475 "Guide for Completing a Claim Form for PFL Benefits" Rev. 10 (12-20) | https://www.edd.ca.gov/siteassets/files/pdf_pub_ctr/de2475.pdf | `de2475.pdf` |
| S18 | DE 2504REJ (7-21) "Request to Re-establish a Bonding Claim for Paid Family Leave" | https://edd.ca.gov/siteassets/files/pdf_pub_ctr/de2504rej.pdf | `de2504rej.pdf` |
| S19 | Pregnancy Leave page | https://edd.ca.gov/en/disability/pregnancy-leave/ | `pages/pregnancy-leave.txt` |
| S20 | SDI Online care-claim tutorial (Nov 2026) — used only for the clean Employment Details screenshot | https://edd.ca.gov/siteassets/files/disability/pdf/sdio-tutorial-apply-for-pfl-care-benefits-online.pdf | `hi/care-11.png` |
| S21 | DE 2515PF Rev. 17 (7-24) "The Basics of Paid Family Leave Benefits" | https://edd.ca.gov/siteassets/files/pdf_pub_ctr/de2515pf.pdf | `de2515pf.pdf` |
| S22 | PFL New/Expecting Mother training deck (2020) | https://edd.ca.gov/Disability/pdf/PFLNewMotherTrainingDeck.pdf | same name |
| S23 | EDD Modernization Update, Aug 2026 | https://edd.ca.gov/siteassets/files/edd-modernization-update-august-2026-final.pdf | `modern.pdf` |
| S24 | EDD Notice of Proposed Action, Foster Child Bonding regs (pub. Apr 17 2026) | https://edd.ca.gov/siteassets/files/nopa_pfl-foster-claims_agency-01232026.final.pdf | `nopa_foster.pdf` |
| S25 | Acceptable Documents for Verification | https://edd.ca.gov/en/disability/acceptable-document-verification/ | `pages/adv.txt` |

Screenshot caveat (important for fidelity): the tutorial screenshots come from different SDI Online builds (dates in screenshots range 2018–2026) and EDD reused some screens across tutorials. Where a screenshot clearly belongs to a different claim type, I say so.

---

## 1. Global chrome of SDI Online (all screens)

- Top blue bar (right side), VERBATIM in S1 p.7/p.32: "SDI Online Home" (house icon), "myEDD", "Utilities", "Help", [user name e.g. "Jay Rai"], "Log Out". Some screenshots show only "Home" centered plus "Log Out" (S1 p.25–27). One screenshot (S3 p.14) shows "Home" and "Benefit Programs Online".
- EDD logo at left ("Employment Development Department, State of California"), CA.gov logo.
- Main menu tabs, VERBATIM: "SDI Home" | "Inbox" | "New Claim" | "Draft" | "Profile" | "History". (S1 p.7, p.23)
- Footer (black), VERBATIM: "Back to Top" "Contact EDD" "Conditions of Use" "Privacy Policy" "Accessibility".
- Form pages: page title (H1), a 5-step progress bar (chevrons; completed steps get a green check), then VERBATIM "You are currently on Step N <Step Name>" and "*Indicates Required Field" (red asterisk). Required labels are prefixed with a red "*".
- Standard button row, VERBATIM: "Previous" (left), "Cancel", "Save as Draft" (center), "Next" (right; becomes "Submit" on the final Declaration page). Tutorial: "Selecting Cancel will cancel the claim and return you to your homepage." (S1 p.9, VERBATIM). "If your personal information has changed, select Save as Draft and update your SDI Online profile." (S1 p.13 VERBATIM)
- Date fields: text inputs with placeholder "(MMDDYYYY)" (VERBATIM). SSN-type inputs: placeholder "(Do not enter dashes)"; phone: "(No dashes or spaces)" (VERBATIM).
- Login path (S1 pp.3–6, PARAPHRASED): myEDD login (email + password, "Log In") → identity check each login (e.g. "Send Email", code "expires in five minutes", "Submit", "resend the email") → myEDD homepage → "SDI Online". In Aug 2026 EDD says DI/PFL users "can now quickly verify their identity on myEDD using Socure" (S23 VERBATIM). S9 (older page) still says "You may also need to complete the identity verification process through ID.me before you can finish setting up a new SDI Online account" (VERBATIM).

## 2. SDI Online Home ("SDI Online Home") — S1 p.7 / p.31 (VERBATIM)

- H1 "SDI Online Home"
- Box "Message Center" (envelope icon): "Check the message center Inbox below to review messages and take required actions as needed." then link line "Inbox | New: 1 , Total: 1 |"
- "Apply for Benefits" — "Start a new application or continue a draft application for disability or Paid Family Leave benefits." Button "Apply".
- Table "Current Disability Claims": columns "Claim ID" | "Status" | "Claim Effective Date". Example row: "DI-1000-027-802" | "Payments Stopped" | "05-02-2025".
- Table "Pending Disability Applications": "Claim ID" | "Status" | "Date Submitted" | "Receipt Number". Example: "DI-1000-027-805" | "Signature Needed" | "05-30-2025" | "R100000000078788".
- Table "Current Paid Family Leave Claims": "Claim ID" | "Status" | "Claim Effective Date". Example: "PF-1000-027-806" | "Claim Active" | "04-02-2025".
- Table "Pending Paid Family Leave Applications": "Claim ID" | "Status" | "Date Submitted" | "Receipt Number". Example: "PF-1000-027-857" | "Medical Certification Needed" | "06-02-2025" | "R100000000078961".
- "Share Your Feedback" — "We welcome feedback about your experience applying online for benefits." ("feedback" is a link)
- Status cells and Claim IDs are blue links. Dates on Home use MM-DD-YYYY with hyphens.

**ID formats (VERBATIM examples, format INFERRED):**
- Claim ID: `DI-####-###-###` for disability, `PF-####-###-###` for PFL (examples "PF-1000-027-806", "PF-2000-001-291", "DI-2000-000-022", "DI-1000-XXX-XXX").
- Receipt number / "Form Receipt Number": `R` + 15 digits (examples "R100000000032193", "R100000000078961"). Attachment uploads get their own receipt number (e.g. upload "Birth Certificate.jpg" → "R100000000032195", S1 p.35).
- "EDD Customer Account Number" is 9 digits in examples ("123456789").
- Status strings seen anywhere (VERBATIM): "Payments Stopped", "Signature Needed", "Claim Active", "Medical Certification Needed", "We're processing your claim" (S4 duplicate-claim screen). I found no full list of PFL status values.

## 3. Fresh PFL bonding claim (father / non-birth parent / mother with no DI claim / adoptive / foster) — page-by-page

### 3.1 Entry points
- "Select New Claim from the main menu or Apply for Benefits to start your application." (S1 p.7, VERBATIM)
- S1 p.7 "Important": "If you already submitted an application, do not submit another one. It may take up to 14 days for a completed claim to be reviewed and processed." (VERBATIM)

### 3.2 "Apply for Benefits" (claim type chooser) — S1 p.8, S2 p.8 (VERBATIM)
- H1 "Apply for Benefits"; "Select the type of benefit you're applying for or continue your draft application." ("continue your draft application" is a link)
- H2 "Disability Benefits" — "Disability provides benefits if you are not able to do your regular work due to a disability."
  - Card "Disability": "A disability includes:" bullets "An illness or injury, either physical or mental." "Surgery, including elective surgery." "Pregnancy and childbirth." Button "Apply for Disability".
- H2 "Paid Family Leave Benefits" — "Paid Family Leave (PFL) provides benefits if you need to take time off for your family."
  - Card "Bonding": "Bond with a child." Buttons "Apply for PFL Bonding", "Add Bonding Document".
  - Card "Care": "Care for a seriously ill family member." Buttons "Apply for PFL Care", "Add Care Document".
  - Card "Military Assist": "Participate in a qualifying event because of a family member's military deployment." Buttons "Apply for PFL Military Assist", "Add Military Assist Document".
- Note on the same tutorial page: "Submit your application no earlier than the first day your family leave begins, but no later than 41 days after your family leave begins, or you may lose benefits." (VERBATIM)
- Older naming in EDD pages (S10 Step 3, S8): New Claim menu options "Submit Paid Family Leave Bonding Attachment", "Submit Electronic Paid Family Leave Care Attachment", "Submit Paid Family Leave Military Assist Attachment", and confirmation text "Choose Submit Electronic Paid Family Leave Bonding Attachment." These are older labels for the "Add … Document" buttons (INFERRED). Use the card layout above for the current UI.

### 3.3 Duplicate-claim interstitial "We Found a Past Claim" — S4 p.9 (July 2026 tutorial; VERBATIM)
Shown "If you already filed a Paid Family Leave claim in the last 30 days" (tutorial text).
- H1 "We Found a Past Claim"
- "You already applied for Paid Family Leave benefits within the last 30 days. It can take up to 14 days to process your claim."
- "Claim ID: PF-2000-001-291" / "Last Date Worked: 06/01/2026" / "Start Date: 06/13/2026" / "Status: We're processing your claim" (note: slash date format here)
- "Important: Submitting a duplicate application for this claim can delay your benefits. Only select New Application if:" bullets "You're splitting your leave for this claim (use a different start date on your new application)." "You're submitting a new claim."
- Buttons stacked: "Cancel", "New Application".
- Tutorial: "You can still submit a New Application, or you may select the Cancel button if you selected "Apply" by mistake." This screen is absent from the Nov 2026 version, so it may have been removed or simply omitted (unknown).

### 3.4 "Prescreening Questions" — S1 p.9 (VERBATIM)
- H1 "Prescreening Questions", "* Indicates Required Field", H2 "Prescreening Questions"
- "* Are you a mother bonding with your newborn?" ( ) Yes ( ) No
- "* Did you receive California State Disability Insurance benefits for your pregnancy with this newborn?" ( ) Yes ( ) No
- Buttons: "Cancel" (center), "Next" (right). No Previous.
- Answer logic from the tutorials (PARAPHRASED):
  - New mother, no DI pregnancy claim: Yes / No.
  - New father: No / No. Adoptive or foster parent: "select No for both prescreening questions" (S2 p.8).
  - New mother transitioning from DI: Yes / Yes. That path belongs to the DE 2501FP "New Mother" form (S3 p.12). What happens if someone answers Yes/Yes from "Apply for PFL Bonding" is not documented. INFERRED: the system routes to, or tells the user to use, the DE 2501FP in the Inbox.

### 3.5 "Information for Before You Start and After You File" — S1 p.10–11 (VERBATIM excerpts)
- H1 "Information for Before You Start and After You File"
- H2 "Before you Start: Information you need to apply for Paid Family Leave (PFL) Initial Claim Form for Bonding (DE 2501F)"
- "PFL will use information provided in your EDD online profile, including:" bullets: "Your name (including other names under which you have worked), date of birth, gender, preferred language, and Social Security account number." "Your mailing address (including ZIP code) and telephone number (including area code)." "The last date you worked for any employer." "Your occupation." "The name, mailing address and telephone number of your last employer or employers. (Be specific about the spelling of the employer's name and make sure the mailing address is correct. An incorrect address may delay benefit payments.)" "Any period you returned to work or will continue to work during your period of PFL." "The reason why you have reduced work hours or stopped working." "Information concerning the new minor child with whom you are bonding, including your relationship to the child, the date of foster care or adoption placement, and the Social…" (cut off in screenshot)
- "PROOF OF RELATIONSHIP FOR BONDING": "To be eligible for PFL benefits to bond with a new minor child you will also need to submit one of the documents listed below to provide proof of your relationship to the child. ONLY send copies of these documents:" list (in this order): "Child's Birth Certificate", "Official letter from foster care agency", "Child's Hospital Birth Certificate", "Adoptive Placement Agreement, AD-907", "Declaration of Paternity, CS-909", "Independent Adoption Placement Agreement, AD-924", "Agency - Foster Parents Agreement, SOC - 156 page 3 only", "Other evidence of relationship". Then "You will be shown how to submit the proof of relationship document once you have filed your PFL claim."
- "BENEFIT AMOUNT": "Your weekly benefit amount will be determined by using the highest quarter of your wages in your base period. Refer to the DI and PFL Weekly Benefits Chart for further information."
- "FILING A DRAFT": "If you begin the on-line process to submit an Initial Claim Form for Bonding, DE 2501F, you may save your progress as a draft, to complete at a later date. Your draft copy will be maintained for thirty (30) calendar days. After that thirty (30) day period the draft will be deleted and you will be required to begin a new application. All available information will be considered before paying or disqualifying your claim. Benefits will be paid only for the days to which you are eligible. If payment of benefits is denied or reduced, you will receive a written notice stating the reason."
- "Note: It may be necessary to send some documents via US Postal Service. This includes Paid Family Leave (PFL) payments and PFL claim-related forms." "When contacting PFL through the mail, include your name and Social Security number on all correspondence."
- "YOUR RIGHTS" (privacy boilerplate, Civil Code 1798.34/1798.35/1798.40) and "You also have the right to appeal any disqualification, overpayment, or penalty. …"
- "After You Have Filed Your Application" / "WHEN YOUR CLAIM IS RECEIVED": "When you have successfully transmitted an electronic bonding claim, the PFL office will notify you of your weekly benefit amount and request any additional information needed to determine your eligibility. If you meet all eligible requirements, a payment will be issued to you from a central payment center. The majority of claims are processed and payments issued within fourteen (14) days of receipt of a correctly completed claim."
- "SPECIAL CIRCUMSTANCES RELATING TO YOUR PAID FAMILY LEAVE CLAIM": Child Support (DCSS 1-866-249-0773), Spousal/Parental support, "Death of Claimant…", "Death of Care or Bonding Recipient: If the child with whom you are bonding dies, report the death to PFL. Benefits are payable through the date of death, if otherwise eligible.", FMLA/CFRA links, "Phone Number Link", "Frequently Asked Questions Link".
- Buttons: "Cancel", "Next".

### 3.6 "Applying for Paid Family Leave (PFL) Initial Claim Form for Bonding" (instructions + acknowledgement) — S1 p.12 (VERBATIM excerpts)
- H1 "Applying for Paid Family Leave (PFL) Initial Claim Form for Bonding"; H2 "Applying for Paid Family Leave (PFL) Initial Claim Form for Bonding (DE 2501F)"
- "Please read these instructions and information before completing the electronic Claim for Paid Family Leave (PFL) Benefits (DE 2501F). Do not complete this claim form if you are insured by a Voluntary Plan maintained by your employer. (Ask your employer for the proper forms.)"
- "(B) Call 1-877-238-4373 for required forms and instructions if: 1. A disability prevents you from completing the claim form and you need to designate a representative to sign for you. 2. You are an authorized representative filing for benefits on behalf of a physically or mentally incapacitated care provider/care recipient or a deceased care provider/care recipient."
- "Do NOT submit an electronic PFL Claim for bonding if the purpose of your family leave is to care for a seriously ill family member. Follow these instructions to file for a Paid Family Leave Care application. 1. Select New Claim. 2. Choose Paid Family Leave Care."
- "INELIGIBILITY:" "You may apply for benefits even if you are not sure you are eligible. … Below are some reasons why you may not be eligible for benefits:" "If you are claiming or receiving Unemployment Insurance or Disability Insurance (DI) benefits." "If you are receiving workers' compensation benefits at a weekly rate equal to or greater than the PFL rate." "If you are in custody of law enforcement authorities because you were convicted of violating law or ordinance."
- "FRAUD:", "YOU…", payment text: "…You will be paid 1/7 of your weekly benefit amount for each calendar day you are eligible unless benefits are reduced for some reason…", "TAXABILITY OF BENEFITS", "OVERPAYMENT", "DISQUALIFICATION", "…a false statement disqualification of up to 92 days may be assessed. In addition, any resulting overpayment may be increased by a 30 percent penalty…"
- Required checkbox: "* [ ] I have read and understand the instructions above. I understand that failure to supply any or all information may cause delay in issuing benefit payments or may cause a denial of benefits. If I make any false statement or misrepresentation or knowingly withhold a material fact to obtain or increase any benefit or payment, EDD will disqualify me from receiving benefits and/or services and may initiate criminal prosecution against me."
- Buttons: "Previous", "Cancel", "Next".

### 3.7 Step 1 "Personal Information" → "Verify Your Personal Information" — S1 p.13 (VERBATIM)
Progress bar on this screenshot: "1 Personal Information | 2 Employment Information | 3 Additional Questions | 4 Certification | 5 Qualifying Events | 6 Declaration". That 6-step bar looks like the Military Assist flow (INFERRED reuse). Every other bonding screenshot shows the 5-step bar: **"Personal Information" → "Employment Information" → "Additional Questions" → "Bonding Certification" → "Declaration"** (S1 p.15–25). Use the 5-step bar.
- H1 "Personal Information"; "You are currently on Step 1 Personal Information"; H2 "Verify Your Personal Information"
- "If your personal information has changed, select **Save as Draft**, then select **Profile** from the main menu to update your information before completing this form."
- Read-only fields from the profile: "Social Security Number:" (masked "XXX-XX-XXXX"), "EDD Customer Account Number:" ("123456789"), "Full Name:", "Other Names (if any, under which you have worked):" (**editable text box**), "Date of Birth:" (masked "XX-XX-XXXX"), "Gender:" ("Male"), "Mailing Address:" (multi-line incl. "United States"), "Phone Number:" ("916-555-1213"), "Preferred Language:" ("English").
- Buttons: "Previous", "Cancel", "Save as Draft", "Next".

### 3.8 Step 2 "Employment Information" — S1 p.14 (+ S20 p.11 for a clean bonding-type layout)
S1 p.14 screenshot (H1 "Employment Information", 6-step bar, VERBATIM):
- H2 "Your Employment Details"
  - "*Occupation:" text
  - "*Are you a state government employee?" ( ) Yes ( ) No
  - "If "Yes," indicate bargaining unit number:" small text
  - "*May we disclose benefit payment information to your employer(s)?" ( ) Yes ( ) No
  - "*Do you have more than one employer?" ( ) Yes ( ) No
  - "*Reason for reducing work hours or stopping work:" ( ) "Participating in a qualifying event" ( ) "Other"  ← military-assist wording (screenshot reuse, INFERRED)
  - "Other Reason:" (grey/disabled until Other is chosen)
- H2 "Employer Information": "Enter your current or most recent employer information." "Note: An incorrect employer name or address can delay benefit payments."
  - "*Name of Employer:"; radio "US" (default) / "International"; "*Address Line 1:"; "Address Line 2:"; "*City:"; "*State:" (dropdown, default "CA"); "Employer Phone Number:" + "Ext:"; checkbox "Check here if the phone number is international". ZIP is not visible in this crop.
- Care-claim version (S20 p.11, VERBATIM), probably the same template: H1 "Employment Details", H2 "Section 2 - Employer Information", "Enter your current employer. If unemployed, enter your most recent employer.", "* Name of Your Employer:", "* Occupation:", "* Are you a state government employee?", "If "Yes", Indicate Bargaining Unit Number:", "* May we disclose benefit payment information to your employer(s)?", "* Do you have more than one employer?", "* Reason for reducing work hours or stopping work:" ( ) "Care for Family Member" ( ) "Other"; H2 "Employer Mailing Address": US/International, "* Address Line 1:", "Address Line 2:", "* City:", "* State:", "* ZIP Code:" (5 + 4 boxes), "Employer Phone Number:" placeholder "(No dashes or spaces)", "Ext:", "Check here if the phone number is international".
- INFERRED for bonding: reason radio probably reads "Bond with Child" / "Other" (paper A14 options are "Care for family member", "Bond with child", "Military Assist", "Other (explain)"). No screenshot confirms this.
- Tutorial text (S1 p.14, VERBATIM): "On the Employment Information screen add your current employer's business name, phone number, and mailing address as shown on your W-2 or paystub. Ask your employer if you are unsure what address to enter."

### 3.9 Address-standardization interstitial — S1 p.15 (VERBATIM)
- H1 "Employment Details"; step 2 active (5-step bar shown here)
- H2 "Address Validation": "The address you have provided has been updated to meet USPS standards. Please verify the address is correct."
- H2 "Entered Address" (e.g. "414 k st / sacramento CA 95834"); H2 "Updated Address" (e.g. "414 K St / Sacramento CA 95814 - 3335")
- "Would you like to proceed with the standardized address? Select 'Yes' to proceed or 'No' to return to correct the address."
- Buttons "No", "Yes". (Yes = accept and continue; No = back to the previous screen.)

### 3.10 Step 3 "Additional Questions" → "Section 7 - Additional Questions" — S1 p.16–18, S2 p.16 (VERBATIM)
- H1 "Additional Questions"; "You are currently on Step 3 Additional Questions"; H2 "Section 7 - Additional Questions"
- "*Date you last worked:" (MMDDYYYY)
- Info line: "The date you want your Paid Family Leave claim to begin should not be before the child's date of birth (or the Date of foster care or adoption placement)."
- "*Date you want your Paid Family Leave claim to begin:" (MMDDYYYY)
- "*Do you want to claim the maximum amount of benefit weeks now?" ( ) Yes ( ) No
- "If "No," enter the date you want to be paid through:" (MMDDYYYY)
- "Date you returned to work:" (MMDDYYYY)
- "Or date you plan to return to work:" (MMDDYYYY)
- "*Will you work at any time during your family leave?" ( ) Yes ( ) No
- "If you will receive any type of pay from your employer(s) during your family leave, indicate type of pay:" checkboxes [ ] "Sick" [ ] "Employer Required Vacation" [ ] "Other Type of Pay"
- "Specify if "Other type of pay":" dropdown default "Select" (option list not shown anywhere I found)
- "*At any time during your Paid Family Leave, were you in the custody of law enforcement authorities because you were convicted of violating a law or ordinance?" ( ) Yes ( ) No
- "*Have you claimed or do you plan to claim Workers' Compensation Benefits for any portion of the period covered by this claim?" ( ) Yes ( ) No
- Buttons: "Previous", "Cancel", "Save as Draft", "Next".
- Intermittent leave guidance (S1 p.17–18, VERBATIM): "If you plan to take your bonding leave intermittently, mark No to the question "Do you want to claim the maximum amount of benefit weeks now."" and "If you plan to take your bonding leave intermittently, mark Yes to the question "Will you work at any time during your family leave?" and indicate any pay you expect to get."
- FAQ (S13, VERBATIM): "If filing online, check "Yes" to the question "Will you work at any time during your family leave?" Then complete the other questions in Section 7."
- **There is no "continuous vs intermittent" radio and no "days per week" question in the online bonding form.** Intermittent leave is signalled through the two questions above (VERBATIM-based). The paper guide asks for a separate letter instead: "Attach a separate letter if you will be working part-time or taking leave on an intermittent basis. Be sure to include your Social Security number, name, address, phone number, regular working hours, rate of pay, and the amount of time you plan to be off work each week." (S17 VERBATIM)
- "Employer Required Vacation": as of 2025, FAQ S13: "No, as of January 1, 2025, your employer can't require you to use sick leave or any other paid time off before you get PFL benefits." (VERBATIM). The online checkbox label still read "Employer Required Vacation" in the Nov 2026 tutorial screenshot (the screenshot may be older).

### 3.11 Step 4 "Bonding Certification" — Sections 3 & 4 — S1 p.19–20, S2 p.17–18 (VERBATIM)
- H1 "Bonding Certification"; "You are currently on Step 4 Bonding Certification"
- H2 "Section 3 - Personal Information"
  - "* Child relationship:" dropdown default "Select" (in S2 p.18 the label is "*Child Relationship:")
  - "If you select foster care, adoption or guardianship, please provide the date of placement:" (MMDDYYYY)
- H2 "Section 4 - Child's Legal Name and Information" (birth/adoption)
  - "Child's Social Security Number (if available):" placeholder "(Do not enter dashes)"
  - "* Child's First Name:"; "Middle Initial:" (short box); "* Last Name:"; "Suffix:"
  - "* Date of Birth:" (MMDDYYYY)
  - "* Child's Gender:" ( ) Male ( ) Female
  - "* Is child's residence address different from your residence address?" ( ) Yes ( ) No
- **Foster variant** (S2 p.18, VERBATIM): when "Child Relationship" = "Foster Child", Section 4 becomes H2 "Section 4 - Foster Care Bonding" with "Placement Worker First and Last Name:", "Placement Worker Email:", "Placement Worker Phone Number:" placeholder "(No dashes or spaces)" + "Ext:". The child name/DOB/gender fields are not shown. This matches the April 2026 proposed rule to stop collecting foster children's PII (S24).
- **Relationship dropdown options:** NOT FOUND in full. Confirmed values: "Foster Child" (S2 p.18 screenshot) and "Other" (EDD: "If you are a same-sex, non-birth parent, please select Other as your relationship to the child." S1 p.19; S8: "Important: If you are a same-sex non-birth parent, please select Other as your relationship to the child for both online and paper applications."). The label text "If you select foster care, adoption or guardianship…" suggests there is also an adoption option and possibly "Guardianship" (INFERRED). Paper B3 options (S6, VERBATIM): "Biological Child", "Stepchild", "Foster Child", "Adopted Child", "Other". Gym suggestion (INFERRED): Biological Child / Adopted Child / Foster Child / Stepchild / Other.
- Tutorial notes (VERBATIM): "If the child's legal residence is different than yours, select Yes to enter the child's legal address on another screen." / S2: "In the Section 3 - Personal Information, select Foster Child as your relationship to the child you are bonding with and date of placement. Complete Section 4 - Foster placement worker contact information."
- The Section 3/4 screenshot shows no buttons (cropped).

### 3.12 Conditional "Child's Residence Address" — Section 6 — S1 p.21 (VERBATIM)
Only if "Is child's residence address different…" = Yes.
- H1 "Child's Residence Address"; step 4; H2 "Section 6 - Residence Address"
- radio "US" (default) / "International"; "*Address Line 1:", "Address Line 2:", "*City:", "*State:" (default "CA"), "*ZIP Code:" (two boxes, 5+4)
- Buttons "Previous", "Cancel", "Save as Draft", "Next".
- S2: "Choose US or International before filling in the address."

### 3.13 "Section 5 - Proof of Relationship" — S1 p.22 (zoomed `hi/fm22crop.png`), S2 p.19 (VERBATIM)
- H2 "Section 5 - Proof of Relationship"
- "To be eligible for Paid Family Leave benefits to bond with a new child, you must submit an approved "Proof of Relationship" document."
- "The "Proof of Relationship" must be received by the Paid Family Leave Office no later than ten (10) days from the date you submit your online bonding claim."
- Italic "Proof of Relationship document includes:" bullets: "Child's Birth Certificate", "Official letter from foster care agency", "Child's Hospital Birth Certificate", "Adoptive Placement Agreement, AD-907", "Declaration of Paternity, CS-909", "Independent Adoption Placement Agreement, AD-924", "Agency - Foster Parents Agreement, SOC - 156 page 3 only", "Other evidence of relationship"
- "*Please indicate the type of "Proof of Relationship" you plan on providing from the list of approved "Proof of Relationship" documents:" dropdown "Select"
- Italic: "Failure to submit the "Proof of Relationship" will result in claim disqualification and no payment [will be issued. Instructions for sub]mitting "Proof of Relationship" will be provided on the confirmation page." (partly hidden by the open dropdown)
- Dropdown options visible (foster context, both tutorials reuse the same image): "Select", "Foster Parents Agreement SOC-156", "Official Foster Care Agency Letter", "Other". INFERRED: the list is filtered by the chosen relationship. For birth parents the tutorial lists the accepted options as "Child's birth certificate", "Child's hospital birth certificate", "Declaration of Paternity, CS-909", "Other evidence of relationship" (S1 p.22 note). For foster/adoption: "Official letter from foster care agency", "Adoptive Placement Agreement, AD-907", "Independent Adoption Placement Agreement, AD-924", "Agency Foster Parents Agreement, SOC-156 Page 3 only", "Other evidence of relationship" (S2 p.19). Exact dropdown option strings for birth/adoption: NOT FOUND.
- Buttons "Previous", "Cancel", "Save as Draft" (hidden), "Next".
- Page order: the tutorials show Section 6 (address) before Section 5 (proof). The real order of these two sub-pages is uncertain (INFERRED: Sections 3/4 → [6 if Yes] → 5).

### 3.14 Step 5 "Declaration" part 1: "Benefit Payment Options" — Section 8 — S1 p.23 (VERBATIM)
- H1 "Benefit Payment Options"; "You are currently on Step 5 Declaration"
- H2 "Section 8 – Select Your Option"; "If you're eligible for benefits, you have three options to receive your benefit payments."
- "*Select your payment option:" ( ) "Direct Deposit" ( ) "Debit Card" ( ) "Mailed Checks"
- Checkbox: "[ ] I have reviewed the Debit Card Fees and Disclosures." (link on "Debit Card Fees and Disclosures")
- "Gather your bank routing and account numbers and select **Next** to continue."
- Buttons "Previous", "Cancel", "Save as Draft", "Next".
- Tutorial (Nov 2026): "If you chose the debit card option, select the "I have reviewed…" box". The Jan 2026 version said to tick it regardless (VERBATIM diff). INFERRED: the checkbox is required only when Debit Card is selected.

### 3.15 Direct deposit sub-flow "Enter Your Banking Information" (Money Network hosted page) — S1 p.24 (VERBATIM)
- H "Enter Your Banking Information"; "*Required Field"
- "First Name" / "Last Name" (read-only, uppercase e.g. "STORMY" "WEATHER")
- "Routing and Account Number Sample" (check image: Routing Number / Account Number / Check Number)
- "*Routing Number" helper "Routing number must be 9 digits."
- "*Account Number" helper "Account number must be 5-17 digits." (masked, "Show" toggle)
- "*Confirm Account Number" ("Show" toggle)
- "*Account Type" ( ) Checking ( ) Savings
- "Before You Submit": "If your bank does not accept direct deposit, you will receive benefit payments on a prepaid debit card."
- "*You must read and agree to the following documents": links "Direct Deposit Terms of Use (PDF)", "Prepaid Debit Card Disclosures (PDF)"; checkbox "I have read and agree to the terms of use and disclosures." Tutorial: "You must select and open the "terms of use" documents and disclosures before you can submit your information."
- Buttons "Back", "Submit" (blue). Footer: "Money Network Online Privacy Policy", "Flagstar Bank, N.A. Privacy Policy", "2024 Money Network Financial, LLC as processor on behalf of Flagstar Bank, N.A."
- Direct deposit is available only for SDI Online claims: "Direct deposit (SDI Online claims only)" (S8, S12 VERBATIM).

### 3.16 Step 5 "Declaration" part 2 — "Section 9 - Declaration" — S1 p.25, S2 p.23–24 (VERBATIM)
- H2 "Section 9 - Declaration" (S2 p.24 shows H1 "Declaration", step 5 active)
- "Read the information below and check the box if you agree. A check in the box indicates an electronic signature executed by you, and is a legally binding equivalent of traditional hand-written signatures."
- "*[ ] By my signature on this bonding certification, I authorize the medical provider, adoption agency, adoption party(ies), or foster care placement agency to disclose to the Employment Development Department all facts concerning the birth, adoption, or foster care placement of the above-named child. I understand that willfully making a false statement or concealing a material fact in order to obtain payment of benefits is a violation of California law punishable by imprisonment or fine or both. I declare under penalty of perjury that the foregoing statement, including any accompanying statements or documents, is to the best of my knowledge and belief true, correct, and complete. I agree that photocopies of this authorization shall be as valid as the original, and I understand that authorizations contained in this claim statement are granted for a period of fifteen years from the date of my signature or the effective date of the claim, whichever is later."
  - Foster variant (S2 p.24): "By my signature on this foster care bonding certification, I authorize the foster care placement agency to disclose to the Employment Development Department all facts concerning foster care placement. I understand … granted for a period of 15 years from the date of my signature or the effective date of the claim, whichever is later."
- "*[ ] By my electronic signature on this claim statement, I (1) claim Paid Family Leave benefits and certify that throughout the period covered by this claim I was bonding with the bonding recipient named above; (2) authorize EDD to release my personal information as shown on this claim to the bonding recipient; (3) authorize my employer(s) to disclose to EDD all facts concerning my employment that are within their knowledge; and (4) authorize release and use of information as stated in the Information Collection and Access section of the Important Paid Family Leave Program Information page. I understand that willfully making a false statement or concealing a material fact in order to obtain payment of benefits is a violation of California law punishable by imprisonment or fine or both. I declare under penalty of perjury that the foregoing statement, including any accompanying statements, is to the best of my knowledge and belief true, correct, and complete. I agree that photocopies of this authorization shall be as valid as the original, and I understand that authorizations contained in this claim statement are granted for a period of fifteen years from the date of my electronic signature or the effective date of the claim, whichever is later." ("Important Paid Family Leave Program Information" is a link)
- Buttons "Previous", "Cancel", "Save as Draft", "Submit".
- Tutorial: "Note: You cannot modify the form after you select Submit." (VERBATIM)

### 3.17 Post-submit survey "Paid Family Leave (PFL) Survey Questions" — S1 p.26 (VERBATIM)
- H1 "Paid Family Leave (PFL) Survey Questions"; "*Indicates Required Field"; H2 "Paid Family Leave (PFL) Survey"
- "The EDD has received your portion of your claim for Paid Family Leave benefits. There is one more step to complete before you receive your claim receipt number. Please answer the questions below and then select the "Submit" button for your receipt number."
- "*Before you filed your Paid Family Leave (PFL) claim, how did you learn about the Paid Family Leave (PFL) benefit program? Please select the response that best applies:" radios: "From a brochure I received by U.S. mail." / "From a friend or family member." / "From an SDI Online Notification." / "From my employer." / "From a social worker or hospital employee." / "None of these."
- Button "Submit" only. "New Claim" tab is highlighted.

### 3.18 "Confirmation" — S1 p.27–29 (VERBATIM)
- H1 "Confirmation"
- "IMPORTANT: Print this page for your records. If a printer is unavailable at this time, record the Form Receipt Number below. The Form Receipt Number is required to retrieve a copy of the *Paid Family Leave Claim Bonding* (DE 2501F) application. You will not be able to access your confirmation page and Form Receipt Number after this window is closed."
- "Most claims are processed and a decision is made within two weeks of the date the claim was submitted. If you have not received anything from PFL within 10 days or if you have any questions you may call 1-877-238-4373."
- Box "Confirmation Information": "Claimant Name:" "John Doe" | "Social Security Number:" "XXX-XX-XXXX" | "Date you requested to have your Paid Family Leave claim begin:" "01-21-2021" | "Receipt Number:" "R100000000032193"
- H2 "Instructions for Submitting Proof of Relationship": "To be eligible for Paid Family Leave benefits to bond with a new child you must submit an approved "Proof of Relationship" document. The "Proof of Relationship" must be received by the Paid Family Leave Office no later than ten (10) days from the date you submit your online bonding claim." Italic: "Failure to submit the "Proof of Relationship" will result in claim disqualification and no payment will be issued."
- Two boxes:
  - "Electronically": "You may attach your electronic "Proof of Relationship" now:" link "Attach my Proof of Relationship". "You may also submit your electronic Proof of Relationship at a later date by following these navigation instructions: 1. Select New Claim on the Main Menu. 2. Choose Submit Electronic Paid Family Leave Bonding Attachment."
  - "Mail": "If you are mailing a "Proof of Relationship" document it must be a photocopy. Do not mail originals. On each page include your 9-digit Social Security Number, receipt number and date you requested to have your Paid Family Leave claim begin. The receipt number can be found above." "Mail your document to: **EDD - Paid Family Leave / PO BOX 997017 / SACRAMENTO CA 95799-7017**" (ZIP exactly as shown in the screenshot. The paper forms use "SACRAMENTO CA 95899-7017", so 95799 may be a typo in the screenshot.)
- Tutorial: "Your application is not complete. The Confirmation screen provides instructions to upload the other documentation for your bonding claim." (VERBATIM)
- No Claim ID appears at submission, only the Receipt Number. The PF- Claim ID shows on the Home page once the claim is established (INFERRED from the Home tables).

### 3.19 Upload proof of relationship ("Add Bonding Document") — S1 p.30–35 (VERBATIM)
Path: Home → "New Claim" → "Paid Family Leave Benefits" page (cards Bonding/Care/Military Assist, same buttons as 3.2) → "Add Bonding Document".
- Screen "Form Attachment": "To attach a file to your successfully submitted Paid Family Leave claim form, choose the 'Select' link under the Action field. Most claims are processed and a decision is made within two weeks of the date the claim was submitted." Italic: "If you have not received anything from PFL within 10 days or if you have any questions you may call 1-877-238-4373."
  - H2 "Select Claim to Attach Document"; table "Form Name" | "Submitted Date" | "Receipt Number" | "Action"; row "DE 2501F, Claim for Paid Family Leave (PFL) Benefits - Bond with Child" | "07-01-2021" | "R100000000032193" | "Select". Button "Cancel".
- Screen "Attachment": "*Indicates Required Field"
  - H2 "Identifying Information for Previously Submitted Paid Family Leave Initial Bonding Claim": "Your Social Security Number:" "XXX-XX-0001"; "Date you requested to have your Paid Family Leave claim begin:" "01-21-2021"; "Form Receipt Number:" "R100000000032193"
  - H2 "Previously Submitted Attachments for Paid Family Leave Initial Bonding Claim": empty state "No Results Found"; after upload a table "File Name" | "Receipt Number" (e.g. "Birth Certificate.jpg" | "R100000000032195")
  - H2 "Attachment": "To attach a document, select the **Browse** button below." bullets "File size: less than 5MB" and "File type: PDF,JPG, JPEG, TIF or TIFF"
  - "*Please click the "Browse" button to browse for the document:" [No file chosen][Browse]
  - "*Do you want to attach more documents?" ( ) Yes (•) No (default No)
  - Buttons "Previous", "Cancel", "Submit"
- Behaviour (S1 p.34): "To upload another document, select Yes and then select Browse. After uploading one document, the system sends you back to the Attachment screen to continue uploading documents. When you are done uploading all documents, select No and select Submit." S2 words it "Attach another document?" (wording differs between tutorials).
- Finish (S1 p.35): "The Attachment screen confirms that the document attachment was uploaded. Save the Receipt Number for future reference. Select Submit. Your bonding application is now complete! Allow at least 14 days for us to process your application."
- File rules, VERBATIM by source:
  - Tutorial: "save the document to your computer or phone as a PDF, JPG, JPEG, TIF, or TIFF file. All file sizes must be 5MB or less." and "You must send us these documents no more than 10 days from the date you filed your claim." (S1 p.30)
  - Upload screen: "File size: less than 5MB".
  - Step 3 page (S10): "Scan and save documents as PDF, JPG, TIF, or TIFF files."
  - Continued-claim uploads (S10 step 6 / S15): "Scan and save up to 5 PDF, JPG, TIF, or TIFF files per session. File size must be less than 5MB." / "You can add up to five forms in one session."
- Upload error messages (wrong type, too large, missing file): NOT FOUND in any source.
- Care-claim Parts C/D cannot be uploaded ("The paper Part C and Part D for care claims can't be uploaded currently." S8). Not relevant to bonding.

### 3.20 Draft behaviour
- "Your draft copy will be maintained for thirty (30) calendar days. After that thirty (30) day period the draft will be deleted and you will be required to begin a new application." (S1 p.11 VERBATIM)
- "Saved Drafts" table (seen on the DI "Forms Available to Submit" page, S3 p.11, VERBATIM): "To open and complete a form that you saved, select the Form Name. Saved drafts are stored for a limited number of days and will be automatically deleted on the date indicated. To delete a draft immediately, select the checkbox and then select the Delete button." Columns "Form Name" | "Saved Date" | "Drafts will be saved until" | "Select" (checkbox); button "Delete". The "Draft" main-menu tab and the "continue your draft application" link also lead to drafts.

---

## 4. New-mother transition: DI pregnancy claim → PFL bonding via DE 2501FP

### 4.1 When and where the form appears
- "If you received Disability Insurance benefits for your pregnancy, we'll automatically send you a Claim for Paid Family Leave Benefits – New Mother (DE 2501FP) when: You have recovered from your baby's delivery. Your physician/practioner says you can return to work. Your claim has ended and your final Disability Insurance payment is issued." (S11 mothers page, VERBATIM incl. EDD typo "practioner")
- "Applied online? We'll send the DE 2501FP to your SDI Online inbox. Applied by mail? We'll mail the form to you." (S11 VERBATIM)
- "If you filed your DI pregnancy claim using SDI Online, we will send a link for the DE 2501FP to your SDI Online" [sentence ends there on the page]; "If you filed using a paper claim form, we will mail the DE 2501FP to you in a separate envelope." (S8 VERBATIM)
- "…will be located in your inbox once your Disability Insurance claim ends." (S9 VERBATIM)
- "Note: We will send you the Claim for Paid Family Leave (PFL) Benefits – New Mother (DE 2501FP) form in your SDI Online Message Center, or by mail." (S19 VERBATIM)
- "A Claim for Paid Family Leave (PFL) Benefits – New Mother (DE 2501FP) form is automatically sent to you with your final disability payment." (S3 p.24, paper)
- 2020 deck: "If you filed your DI claim using SDI Online, the Employment Development Department (EDD) will notify you by email when it is time to complete your PFL bonding form. Select the Paid Family Leave Bonding link from your account inbox to file electronically." (S22 VERBATIM)
- How long it stays available: NOT FOUND. The 41-day rule is keyed to the requested PFL start date (below).
- If the form never arrives: "If you do not receive this form, call DI at 1-800-480-3287 or PFL at 1-877-238-4373." (S17 DE 2475 VERBATIM). Nothing else official was found.

### 4.2 Screens (S3, Nov 2026; VERBATIM)
1. Home → "Select Inbox from the main menu or the Message Center."
2. **"Message Center"** (H1), "*Indicates Required Field", H2 "Inbox", "Select a link in the **Subject** column to view your message.", "**Note:** You may receive some documents by mail." Table columns: "Subject" | "Sent Date" | "Due Date" | "Type" | "Viewed" | "Claimant Name" | "Date of Birth" | "Action". Rows: "2501FP Paid Family Leave New Mother" | "07-01-2021" | "None" | "Notification" | "Yes" | "JANE DOE" | "01-25-1999" | "Delete"; and "DE 429D, Notice of Computation" | … | "Notification" | … | "Delete".
3. **"Inbox"** (H1) → H2 "Message": "Subject:" "DE 2501FP, Paid Family Leave New Mother"; "Sent Date:" "07-01-2021"; "Due Date:" "None"; "Message:" (blank); "Link to Form:" "2501FP Paid Family Leave New Mother" (link); "Claim ID:" "DI-2000-000-022" (the DI claim). H2 "Supporting Documentation": links "Important Information for Disability Insurance (DI) Claimants (DE 2515P)", "Important Information for Paid Family Leave (PFL) Claimants (DE 2515PF)", "Explanation of Notice of Computation (DE 429DI)". Button "Delete".
4. **"Forms Available to Submit Online"** (H1) → H2 "Claim Information": "Claimant Name:" "Jane Doe"; "Claim ID:" "DI-1000-XXX-XXX"; "Expected Return to Work Date:" "03-05-2018"; "Claim Effective Date:" "02-15-2018". H2 "Forms Available to Submit": "Below is a list of forms available to submit electronically. If you have received a form in the mail, return it by the due date listed on the form. Please allow 5-7 business days for your form to be processed." "If you have already submitted or mailed any of the forms listed below, do not submit a duplicate form. Submitting duplicate forms may delay the processing of your claim." "Note: "The DE 2587 Notice-Automatic Payment" will only apply to your Disability Insurance claim and should not be used if you are currently receiving Paid Family Leave benefits." "Note: It may be necessary to send some documents via US Postal Service." Link: "**Paid Family Leave Bonding**". Then H2 "Saved Drafts" (see 3.20; example row "2500A Cert for Continued Benefits" | "06-29-2018" | "07-29-2018").
   - Tutorial: "If you already submitted a bonding application, do not submit another one. It may take up to 14 days for your claim to be reviewed and processed."
5. **"Prescreening Questions"**: same two questions as 3.4. Transitioning mothers "select Yes for both questions and select Next."
6. "Information for Before You Start and After You File" (review, Next). Content not shown in the tutorial; INFERRED similar to 3.5.
7. **"Applying for Claim for Paid Family Leave (PFL) Benefits - New Mother"** (H1 and H2): "Read the information below and check the box if you agree. A check in the box indicates an electronic signature executed by you, and is a legally binding equivalent of traditional hand-written signatures." "*[ ] I have read and understand the instructions above. I understand that failure to supply any or all information may cause delay in issuing benefit checks or may cause a denial of benefits. If I make any false statement or misrepresentation or knowingly withhold a material fact to obtain or increase any benefit or payment, EDD will disqualify me from receiving benefits and/or services and may initiate criminal prosecution against me." Buttons "Previous", "Cancel", "Next".
8. **Step 1 "Initial Questions"** — 4-step bar: **"Initial Questions" → "DI Claim Information" → "Claim Information" → "Declaration"**. H2 "Section 1 - Contact Information": "Claimant Name:", "EDD Customer Account Number:", "Mailing Address:", "Phone Number:" (read-only). Text: "If your personal information has changed, select Save as Draft. To update your personal information before completing this form, select Profile. Submission of the Claim for Paid Family Leave (PFL) Benefits – New Mother, DE2501FP, is available Monday – Saturday, 6 a.m. to 6 p.m. and Sunday, 6 a.m. to 5:30 p.m." (availability hours, VERBATIM). Questions: "Is this address different from the address where you received your last payment for your Disability Insurance claim?" ( ) Yes ( ) No [no asterisk]; "* Have you stopped claiming Disability Insurance benefits?" ( ) Yes ( ) No. Buttons "Previous", "Cancel", "Save as Draft", "Next".
   - Tutorial Important: "If you are still claiming pregnancy disability benefits, do not submit this application. Complete this application after your final disability payment is issued."
9. **Step 2 "DI Claim Information"** — H2 "Section 2 - DI Claim Information": "Social Security Number:" (masked), "* Disability Insurance Claim Effective Date:" (MMDDYYYY), "* Final Date of Disability Insurance Benefits:" (MMDDYYYY). Footer text: "Do not submit this form unless you have stopped claiming Disability Insurance benefits and you are ready to claim PFL benefits to bond with your baby/babies." Tutorial: "Reminder: Do not file for bonding benefits until you have fully recovered from childbirth and received your final disability payment. If you're still claiming disability benefits, select Save as Draft and complete the application later."
10. **Step 3 "Claim Information"** (H1 "Paid Family Leave Claim Information"):
    - H2 "Section 3 - Baby Information": "If you had a multiple birth, provide information for only one baby." "*Baby's First Name:", "Baby's Middle Initial:", "*Baby's Last Name:", "Baby's Suffix:", "*Baby's Date of Birth:" (MMDDYYYY), "*Baby's Gender:" ( ) Male ( ) Female
    - H2 "Section 4 - Paid Family Leave Claim Information": "Any overlapping period between Disability Insurance and Paid Family Leave will result in a disqualification of benefits from one of the programs." "*Last Day Worked:" (MMDDYYYY); "*Do you want your Paid Family Leave claim to begin on the day after you stop claiming disability insurance benefits?" ( ) Yes ( ) No; "If "No," enter the date you want your Paid Family Leave claim to begin:" (MMDDYYYY); "*Do you want to claim the maximum amount of benefit weeks now?" ( ) Yes ( ) No; "If "No," enter the date you want to be paid through:" (MMDDYYYY)
    - H2 "Section 5 - Employer Information": "*Will you work at any time during your family leave?" ( ) Yes ( ) No; "If "Yes," enter the date you returned to work:" (MMDDYYYY); "*Will you continue to receive wages from your employer(s) during the period you are claiming Paid Family Leave benefits?" ( ) Yes ( ) No; "If "Yes," indicate type of pay" dropdown "Select" (options not shown); "Beginning Payment Date:" (MMDDYYYY); "Ending Payment Date:" (MMDDYYYY); "*Do you have more than one employer?" ( ) Yes ( ) No; "*Have you filed or do you intend to file for workers' compensation benefits?" ( ) Yes ( ) No
    - Buttons "Previous", "Cancel", "Save as Draft", "Next".
    - There is no employer name/address entry on this form (employer comes from the DI claim, INFERRED) and no proof-of-relationship section.
11. **Step 4 "Declaration"** part 1 "Benefit Payment Options" — H2 "Section 6 – Select Your Option" (same content as 3.14).
12. Direct deposit banking page if chosen (same as 3.15).
13. **"Section 7 - Declaration"**: a single checkbox — "* [ ] By my electronic signature on this claim statement, I (1) claim Paid Family Leave benefits and certify that throughout the period covered by this claim I was bonding with the bonding recipient named above; (2) authorize EDD to release my personal information as shown on this claim to the bonding recipient; (3) authorize my employer(s) to disclose to EDD all facts concerning my employment that are within their knowledge; and (4) authorize release and use of information as stated in the Information Collection and Access section of the Important Paid Family Leave Program Information page. I understand … fifteen years from the date of my electronic signature or the effective date of the claim, whichever is later." Buttons "Previous", "Cancel", "Save as Draft", "Submit". "Important: You cannot modify the application after you select Submit."
14. PFL Survey (same as 3.17) → then (S3 p.22): "New mothers who had a pregnancy-related disability claim do not need to provide proof of relationship documents for bonding. You are done!" The tutorial does not show the new-mother confirmation page (INFERRED: similar to 3.18 without the proof section).

### 4.3 Proof of relationship and benefit amount for transitioning mothers
- "Good news: If you're transitioning directly from a pregnancy disability claim, you do not need to provide proof of your relationship to your child." (S11 VERBATIM). Also S12: "Note: Mothers transitioning from a Disability Insurance pregnancy claim to a PFL bonding claim do not have to provide a proof of relationship document."
- "You will receive the same weekly benefit amount during your PFL bonding claim as the pregnancy-related DI claim." (S22, 2020 deck, VERBATIM. Treat as dated.)
- Start date: default is the day after the final DI date (paper Q3 / online Section 4 question). Otherwise the claimant enters a date. "Any overlapping period between Disability Insurance and Paid Family Leave will result in a disqualification of benefits from one of the programs." (VERBATIM)

### 4.4 Paper DE 2501FP (S7, Rev. 2 (6-20)) — fields in order (VERBATIM)
Header: "CLAIM FOR PAID FAMILY LEAVE (PFL) BENEFITS – NEW MOTHER". Pre-printed boxes: "FOR OFFICE USE ONLY", "SDI CLAIM EFFECTIVE DATE", "FINAL DATE OF SDI BENEFITS". Intro: "Our records indicate you are a new mother receiving State Disability Insurance (SDI) Benefits for a pregnancy-related disability. After your baby is born and you have recovered from your disability, you may be eligible for Paid Family Leave (PFL) benefits if you remain off work to bond with your baby. NOTE: If you wish to claim additional PFL benefits for reasons other than bonding, please call 1-877-238-4373." "If you wish to claim PFL benefits, please complete the requested items below and return this form to the PFL office within 41 days from date you want your PFL claim to begin. If you had a multiple birth, provide information for one only."
1. "Has your address or telephone number changed since you received this form? (If "Yes," correct below.)" Yes/No
2. "Have you completely recovered from your pregnancy-related disability as of the "FINAL DATE OF SDI BENEFITS" shown above?" Yes/No
3. "Do you want your PFL claim to begin on the day after the "FINAL DATE OF SDI BENEFITS" shown above" Yes/No; "If "No," enter below the date you want your PFL claim to begin ( M M | D D | Y Y Y Y )."
4. "Do you want to claim the full maximum benefit weeks now?" Yes/No; "If you answered "No," enter the date you want to end your PFL bonding claim"
5. "Will your employer require you to take paid vacation before beginning family leave?" Yes/No
6. "Will your employer continue to pay you wages during your family leave?" Yes/No
7. "Do you have more than one employer?" Yes/No
8. "Your baby's name: (FIRST | MIDDLE INITIAL | LAST)"
9. "Your baby's date of birth ( M M | D D | Y Y Y Y )"
10. "Your baby's gender" Female/Male
11. "Have you claimed – or do you plan to claim – workers' compensation benefits for any portion of the period covered by this PFL claim?" Yes/No
12. "Select your preferred payment method" "EDD Debit Card" / "Check"
Declaration + "YOUR SIGNATURE" + "DATE SIGNED". Return address "PAID FAMILY LEAVE PO BOX 997017 SACRAMENTO CA 95899-7017".

---

## 5. Paper DE 2501F (Rev. 7 (1-25)) — bonding-relevant fields (S6, VERBATIM)
Applicability (instructions): "Bonding claim: Part A, Part B, and supporting documentation." "Care claim: Part A, Part C, and Part D." "Military assist claim: Part A, Part E, and supporting documentation." Part D: "(Do not complete this part if you are bonding or participating in a qualifying event.)" Mail tutorial: "Complete either Part B or Part C – but never both sections for one claim."

**Part A – Statement Of Claimant (Care, Bonding, Or Military Assist Provider)**
- A1 "Your Social Security Number"; A2 "Your date of birth"; A3 "Language you prefer to use (If Other, Print Below)" English / Español / Other; A4 "Your Legal Name | First Name MI Last Name"; A5 "Gender Identity" Male / Female; A6 "Phone Number"; A7 "If you have worked under any other last names, enter them here (for example, a maiden name or chosen name)"; A8 "Mailing Address (to receive mail at a private mail box—not a U.S. Postal Service box—you must include the number in the "PMB#" space.)" + City, State/Prov., Zip or Postal Code, Country (if not U.S.A.); A9 "Name of your Employer", Mailing Address, City, State/Prov., Zip, "Employer's Phone Number"
- A10 "Last day you worked"; A11 "Date you want your PFL claim to start"; A12 "Date you returned or will return to work"; A13 "Did you work or will you continue to work during your family leave period?" No/Yes; A14 "Why did you or will you reduce your work hours or stop working?" "Care for family member" / "Bond with child" / "Military Assist" / "Other (explain)"; A15 "What is your usual occupation?"; A16 "Select your preferred payment method" "Debit Card" / "Check"
- A17 "Family Member's Legal Name | First Name MI Last Name (This is the person you are caring for or bonding with, or your military family member.)"; A18 "This family member is your:" Child / Spouse / Registered Domestic Partner / Parent / Parent In-Law / Grand Parent / Grand Child / Sibling / Other (Explain)
- A19 "Is any other family member ready, willing, and able and available to provide care for the same period you are claiming PFL Benefits?" (care only, INFERRED); A20 "Have you claimed or do you plan to claim workers' compensation benefits for any portion of the period covered by this claim?"; A21 "Do you have more than one employer?"; A22 "If your employer(s) continued or will continue to pay you during your family leave, indicate type of pay:" Sick / Vacation / Other (explain); A23 "May we disclose benefit payment information to your employer(s)?"; A24 "At any time during your PFL leave, were you in the custody of law enforcement authorities because you were convicted of violating a law or ordinance?"; A25 Declaration and signature (+ mark "X" with two witnesses).

**Part B – Bonding Certification (to be completed by person claiming PFL benefits to bond with a child)**
- B1 "Your Social Security Number"; B2 "Date of foster care or adoption placement"; B3 "Child named in B8 is my" "Biological Child" / "Stepchild" / "Foster Child" / "Adopted Child" / "Other"; B4 "Your Legal Last Name (needed in case pages of this claim become separated)"; B5 "Child's Social Security Number (if available)"; B6 "Child's date of birth"; B7 "Child's Gender Identity" Male / Female; B8 "Legal Name of Child | First Name MI Last Name"; B9 "Address where the child lives (if different from claimant's)"; B10 "As evidence of the relationship in B3, check one of the following and attach a copy of the document checked. (Do not send original document. It will not be returned.)" "Child's birth certificate" / "Declaration of paternity, CS-909" / "Adoptive placement agreement, AD-907" / "Independent adoption placement agreement, AD-924" / "Other"; B11 Declaration ("Original signature of bonding claimant – rubber stamp is not acceptable", "Date Signed").
- Instruction: "For question B10, you must submit a document that proves your relationship to your child. If you select "Other," the document must include your name, your child's name, and proof that you're providing care and financial support." (VERBATIM)
- DE 2475 (S17): "Birth verification must clearly show the child's name, date of birth, gender, and the name of the parent claiming benefits." "New placement of foster care or adoption documentation must verify the date the child was placed in your custody." (VERBATIM)
- Online-only: Direct Deposit. Paper A16 offers only Debit Card / Check.

---

## 6. Validation, timing rules and error messages

What I found (all VERBATIM unless marked):
- Filing window: "No earlier than the first day your family leave begins." "No later than 41 days after your family leave begins." (S10 step 2) Paper: "Submit your application within 41 days after the first day you take time off for leave or you may lose benefits." "If your application is late, include a written explanation of why." (S6)
- No future-dated claims: "Submit the claim form when you begin your family leave claim. The EDD is unable to process claims with future beginning dates." (S17). SB 1090 (2024) allows applying up to 30 days before leave, but per LAist (Apr 22 2025) it "hasn't been implemented yet, nor is there a specific timeline"; EDD ties it to EDDNext (https://laist.com/news/education/early-childhood-education-pre-k/california-early-parental-paid-leave-law-state-overhaul). Still described as not yet allowed on all EDD pages as of Dec 2026 (INFERRED from S10, which still says "No earlier than the first day").
- Start date vs child DOB: on-screen info text "The date you want your Paid Family Leave claim to begin should not be before the child's date of birth (or the Date of foster care or adoption placement)." The error text when violated: NOT FOUND.
- 12-month window: "Bonding claim benefits must be used within the 12 months after the child's date of birth or date they entered the family through foster or adoption." (S10). FAQ: "…you should file your claim no later than eight to nine weeks before the anniversary of the child entering your family." (S12)
- Max: "up to 8 weeks in a 12-month period" (S10 index). Fathers page eligibility: "Not taken the maximum eight weeks of PFL in the past 12 months."
- Start date is permanent: "You can't change your start date or base period once a valid claim is established." (S8)
- Proof deadline: "no later than ten (10) days from the date you submit your online bonding claim"; "Failure to submit the "Proof of Relationship" will result in claim disqualification and no payment will be issued." (screens 3.13/3.18)
- Duplicate claim: "We Found a Past Claim" screen (3.3); "If you already submitted an application, do not submit another one. It may take up to 14 days…"
- Draft expiry: 30 calendar days (3.20).
- Direct deposit field helpers: "Routing number must be 9 digits." "Account number must be 5-17 digits."
- Upload limits: "File size: less than 5MB"; "PDF,JPG, JPEG, TIF or TIFF".
- Online filing limits (S10 step 2): use paper if you "Do not have a valid California driver's license or ID.", "Do not have a valid Social Security number (SSN).", "Have a name longer than 12 characters, which does not fit our online form.", "Recently changed your name.", "Received an error code you cannot fix when applying online.", "Are under 18 years old."
- Registration error codes: "E311, E313, E318, ID2, or ID3" (name/DOB/CDL mismatch) (S14).
- New-mother form availability: "available Monday – Saturday, 6 a.m. to 6 p.m. and Sunday, 6 a.m. to 5:30 p.m." (S3 p.15)
- **NOT FOUND (no source quotes them):** field-level required-field error text, date-format errors, "start date more than X days in the past" errors, future-date errors, DOB-consistency errors, upload type/size error text, and session timeout text. The gym will need plausible invented wording, clearly marked as such.

## 7. After filing

- Notices (S10 step 4, VERBATIM names): "Notice of Computation (DE 429DF)" ("This form includes your potential weekly benefit amount. It does not mean you are eligible for PFL benefits."); "Electronic Benefit Payment Notification (DE 2500E)"; "Request for Eligibility Information for Paid Family Leave (DE 4366PFL)/Request for Additional Information (DE 2566)"; if ineligible "Notice of Paid Family Leave Determination (DE 2514)" + "Appeal Form (DE 1000A)"; appeal "within 30 days" (S8). Others: "Notice of Determination (DE 2517)" for denial or reduction (S6); "Notice of Overpayment Offset (DE 826)"; "Notice of Exhaustion of Paid Family Leave Benefits (DE 2525AF)"; "Notice of Automatic Payment – PFL (DE 2587F)" with a "Notice of Change in Claimant Status" section (S10 step 7). Inbox examples show "DE 429D, Notice of Computation" as a "Notification".
- Timing: "about two weeks"; "Most claims are processed and issued payments within 14 days of receiving a correctly completed application." (S6) FAQ variant: "about 14 business days" (S12).
- Payment: "We issue benefit payments to a Money Network prepaid debit card unless you select a different payment option. You can change your payment option through myEDD." (S10 step 5). Checks: "allow 7 to 10 days for delivery by US mail" (S6). "You will be paid 1/7 of your weekly benefit amount for each calendar day you're eligible" (S6). "Paid Family Leave does not have a waiting period." (S14)
- Status: "On your Home page, select your current claim ID. You will see your Claim Summary page, which shows your current claim status." (S12). Conflicting older FAQ: "Note: For the status of your PFL claim, you must call 1-877-238-4373." (S14). Claim Summary page layout: NOT FOUND, except "Upload Forms" → "PFL Upload Forms" (S15).
- Intermittent / part-time: "If you report working part-time while receiving PFL benefits, we will send you the Continued Claim Certification for Paid Family Leave Benefits (DE 2580GF)." "Your benefits will stop if you don't submit the form online or return it by mail." (S10 step 6). Forms are generally due "within 20 days of the date on the document" (S15).
- Continued-claim upload path (S15, VERBATIM): "Select the Current Paid Family Leave Claim ID link on your Home page." → "On the Claim Summary page, under Upload Forms, select PFL Upload Forms." → "On the PFL Upload Forms page, under Select a Form, choose the form type from the dropdown menu." → "Select Browse…" → "Select Yes if you want to attach another document." → "Select Submit…"
- Remaining weeks: "You must submit a Request to Re-establish a Bonding Claim for Paid Family Leave (DE 2504RE) online or by mail to get the remainder of you benefits." (S10, EDD typo "you"). Also "You can also file a new Claim for Paid Family Leave (PFL) Benefits (DE 2501F). If you have not returned to work or had a break in certification from your current bonding period, you may also extend your claim through a verbal certification by calling 1-877-238-4373." and "Important: If you use less that the full eight weeks … and return to work full time then want to restart your claim … you must file a new claim using the Claim for Paid Family Leave (PFL) Benefits (DE 2501F)." (S15; the two pages conflict a little.) Mothers page: "Both parents can apply for bonding benefits at the same time or separately." (Adoptive page)
- DE 2504RE fields (S18, VERBATIM): name, SSN, "Original claim start date", address; 1 "I certify that I am taking time off work to bond with: (Child's Name)"; 2 "My child's date of birth is"; 3 "I request my bonding benefits to begin on (date) and end on (date)"; 4 "My last day worked was (date). I expect to or did return to work on (date)."; 5 "Will you work part-time during the period you are claiming PFL benefits?"; 6 "Will you receive wages from your employer(s)…" (Vacation / Sick Leave / Other); 7 workers' comp; 8 more than one employer; 9 custody; employer name/address/phone; deadline "no later than 41 days from the date you are requesting to re-establish a bonding claim".
- Stopping: report return to work, death of the bonding recipient ("Benefits are payable through the date of death, if otherwise eligible.").

## 8. 2024–2026 changes
- Benefit rate: "about 70–90% (depending on income)" (S12, S16). Table (S16): quarterly earnings < $300 not eligible; $300–$722.49 → $50; $722.50–$16,279.90 → "90% of weekly wages"; $16,279.91–$20,931.30 → $1,127; ≥$20,931.31 → "70% of weekly wages up to a $1,765 maximum". Index page: "The minimum weekly benefit amount is $50, and the maximum is $1,765 per week." Base-period examples are given for claims "on or after January 1, 2026". (The Oct 2026 claimant overview deck still says "60 to 70 percent", which is stale.)
- No required PTO use: "as of January 1, 2025, your employer can't require you to use sick leave or any other paid time off before you get PFL benefits." (S13). The online checkbox "Employer Required Vacation" and paper DE 2501FP Q5 still appear in materials.
- Direct deposit option for SDI Online claims (Money Network page) — present in 2026 tutorials.
- Identity: myEDD + Socure identity verification for DI/PFL (Aug 2026, S23); older pages mention ID.me.
- New 7-step PFL web section (Step 1–7 pages, S10) and new "Mothers/Fathers/Adoptive-or-Foster" pages.
- Duplicate-claim "We Found a Past Claim" screen (July 2026 tutorial).
- Foster child bonding regulation change proposed Apr 2026 (S24); the online foster form already collects placement-worker contact info instead of child PII.
- Pending laws: SB 1090 early filing (30 days before leave), not implemented; AB 2054 (military assist, operative by July 1 2028 or EDDNext); AB 2292 (no doctor fees for certifications, Jan 1 2027) — Littler: https://www.littler.com/news-analysis/asap/california-revises-state-disability-and-family-leave-insurance-provisions. SB 590 "designated person" for care claims (July 1 2028) per search results (not bonding).
- San Francisco Paid Parental Leave Ordinance note appears on the mothers/fathers pages.

## 9. Gaps (could not find)
1. Full "Child relationship" dropdown option list (only "Foster Child" and "Other" are confirmed online; the paper list is a proxy).
2. Exact proof-type dropdown options for birth and adoption claims (only foster options are visible).
3. Bonding-specific "Reason for reducing work hours or stopping work" radio label (inferred "Bond with Child").
4. Dropdown options for "Specify if "Other type of pay"" and new-mother "If "Yes," indicate type of pay".
5. Any field-level validation or error message text, upload error text, and the 41-day late-filing on-screen warning (if one exists).
6. The new-mother confirmation page, and how long the DE 2501FP link stays in the Inbox.
7. Claim Summary page layout and the full list of PFL status values / pending reasons.
8. YouTube transcripts: videos identified ("How to Apply for Paid Family Leave Benefits Using SDI Online." https://youtu.be/6cUJlv5fsAU ; "How to Transfer from Disability Insurance to Paid Family Leave" https://youtu.be/H6aJGp4fEEc ; "How to Apply for Paid Family Leave by Mail" https://youtu.be/I-XjkmACE9Q), but YouTube blocked transcript retrieval ("Sign in to confirm you're not a bot").
9. Reddit was blocked (HTTP 403). Third-party walkthroughs with screenshots were not found. Claimyr forum threads exist but are anecdotal and low quality.
10. Order of the Section 6 (child address) and Section 5 (proof) sub-pages is not certain.

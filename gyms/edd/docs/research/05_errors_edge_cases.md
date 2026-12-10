# SDI Online (CA EDD): errors, statuses, edge cases for pregnancy DI and PFL bonding

Compiled 2026-12-09. Tags: VERBATIM / PARAPHRASED / INFERRED. "n" = independent sources agreeing.

## 0. Source quality and gaps (read first)
- Reddit (old.reddit.com, .json) returned "Your request has been blocked due to a network policy". No Reddit, WhatToExpect, BabyCenter, Blind, Yelp, Quora or YouTube content could be retrieved. Search engines returned none of it either.
- The only community content found is Claimyr (claimyr.com) thread pages, a paid EDD call-back service. They are low reliability:
  - Poster names are generic, and URL dates (2024-2025) conflict with "Last updated" dates and some "related post" dates in 2026.
  - They are heavily promotional, and one page header carried embedded instructions that I ignored.
  - Treat them as anecdotes that illustrate plausible failure modes, not as proof.
  - Anything sourced only from Claimyr is marked [CLAIMYR].
- Highest reliability: EDD's own pages and tutorials. Several of these carry 2026 revision dates.
- I found NO verbatim text for: a session-timeout warning for SDI Online, draft retention period, CAPTCHA, "Your claim cannot be filed online", "wages not found", "overlapping claim", "duplicate claim" error, "invalid date" error text. Do not invent these.
- The EDD myEDD FAQ was reported (via search summary, not independently fetched) as saying myEDD sessions expire after 30 minutes of inactivity. INFERRED for SDI Online. Source: https://edd.ca.gov/en/FAQ_-_myEDD/

## 1. Login and registration (myEDD, then SDI Online)
Sources: EDD tutorials (VERBATIM from PDFs, n=3 tutorial PDFs agree).
- Flow: myEDD login (email + password), then identity verification EVERY login, then the myEDD homepage, then select "SDI Online".
- Lockout. "We lock your account for one hour after too many failed attempts to enter your password. You can wait one hour to try again or reset your password." (https://edd.ca.gov/siteassets/files/disability/pdf/sdio-tutorial-claimant-file-your-disability-claim-online.pdf, updated Nov 2026)
- Identity verification. "To protect your account, we ask you to verify your identity every time you log in." Options are email, text, or phone call.
  - Button: "Send Email" (email option); "Text Code" or "Call My Phone" (phone options).
  - "Check your email for your verification code. This code expires in five minutes. Check your spam or junk folder if you do not get this email."
  - Controls: "Enter your verification code and select Submit." and "Select resend the email if you do not get a code."
- Password rules (VERBATIM, online-access tutorial, June 2023): 10 or more characters; uppercase and lowercase letters; numbers; symbols (such as !@#$).
- Email change must be confirmed within 48 hours "or you must start over". Account-creation confirmation link expires within 48 hours (https://edd.ca.gov/en/Disability/How_to_File_a_PFL_Claim_in_SDI_Online). Password-reset link expires after one hour.
- Forgot-password fallback: security question. If none is set: "last five digits of your Social Security number, California driver's license number, and date of birth". "We lock your account after too many failed attempts to answer your security question." Contact 1-800-480-3287.
- SDI Online registration: myEDD, then select "SDI Online", then "SDI Online Registration Options", then pick a customer type ("Register as a Claimant" per DE 8515). Enter legal name and DOB exactly as on the California DL/ID. The result is an "EDD Customer Account Number (EDDCAN)" shown in a "Successful Account Creation Notification" section of the "Account Setup Confirmation" page. A registration confirmation is also sent by email and mail.
- ID.me. "You may also need to complete the identity verification process through ID.me before you can finish setting up a new SDI Online account to file your claim." (VERBATIM, EDD How-to pages.)
- Socure (Oct 16, 2026 EDD blog): "Customers applying for unemployment, disability or Paid Family Leave can now verify their identity directly through Socure in myEDD. More than 80% complete verification within seconds". (VERBATIM) https://edd.ca.gov/en/newsroom/benefitting-californians/benefiting-californians-2026/More-Help-Less-Waiting-Easier-Service/
- Registration error codes (VERBATIM, https://edd.ca.gov/en/Disability/FAQ_State_Disability_Insurance_Online):
  - "E311, E313, E318, ID2, or ID3". Fix steps: check name, DOB and CDL/ID number match the card exactly; complete all required fields; if the name changed since the last benefit application, call. Help line: DI 1-800-480-3287, then language, option 2, option 4 "Online Help". PFL: 1-877-238-4373, same options.
  - Fallback: file on paper (DE 2501 or DE 2501F).
  - The search summary of the EDD registration tutorial says E311/E313/E318 mean "the information you entered does not match our records". E312 and E324 "typically mean you previously registered in myEDD and UI Online or SDI Online using a different email" (PARAPHRASED; the PDF fetch failed, so INFERRED).
- File on paper instead of online if (VERBATIM): "You do not have a valid photo identification. You do not have a valid SSN. You have a name that does not fit the space in the online form. You had a recent name change. You received an error code you cannot resolve or have any other difficulty filing an application online."
- Without a SSN the system assigns an "EDD Client Number (ECN)". The "Notice of Computation (DE 429D or 429DF)" shows the EDDCAN and ECN.
- [CLAIMYR] related-thread titles (titles only, no bodies verified): "SDI Online Error E324 - Request Can't Be Processed", "SDI Error E313 Preventing Claim Submission", "SDI ERROR E 318 when registering online", "SDI Online E311 Error: Info Doesn't Match EDD Records", "SDI Online employer address cannot be verified error when filing my disability claim", "SDI claim error due to incorrect DOB in system", "error 316", "'max callers reached' error". The DOB-in-system and employer-address-not-verified items are plausible gym scenarios.

## 2. SDI Online home and navigation
- Main menu actions (VERBATIM, online-access tutorial, 2023): "File a new claim. Continue a saved draft. Update profile information. Review claim history." Also "Inbox" ("Review messages and complete required forms") and "Profile".
- Home page personal block shows name, ID number, addresses, phone and email.
- Sections on the home page (INFERRED from the tutorial's description):
  - "Current Disability Insurance Claim", with the Claim ID as a link to the Claim Summary. Claim summary, payment history and form history are reached from here, and "send claim requests" is offered here.
  - "Pending Disability Insurance Claim Application" (claims under review). "Disability claims under review are listed below Pending Disability Insurance Claim Application and the option to send messages is not available."
  - A submitted PFL claim's information.
- Aug 2025 change: "A meaningful status now appears next to your Claim ID when you log in to myEDD and select SDI Online. When you select that status, you'll see an updated Claim Summary with helpful descriptions." (VERBATIM, https://www.edd.ca.gov/en/newsroom/benefitting-californians/2025/its-now-easier-to-check-your-disability-or-paid-family-leave-claim-status/, published Aug 4, 2025)
- Nov 2026 tutorial: from the "SDI Online Home page", select "either the New Claim link from the main menu or the Apply button", then select "Apply for Disability". The PFL page says "Select Apply for Benefits. Select Apply for PFL Bonding, Apply for PFL Care, or Apply for PFL Military Assist".
- "Request Claim Update" button on the Claim Summary. The "Request Type" dropdown (VERBATIM list): Appeal; Call in notice response; Claim effective date change; Incorrect Social Security number; Name change; Other; Protest information on DE 429D; Report med exam; Report part time work; Report delivery date; Report wages; Report you have recovered; Report you have returned to work; Request a document; Request payment history; Substitution of wages. Then "Next". The form has an "Explain Your Request" field and an "I certify" box, then "Submit". Source: https://edd.ca.gov/siteassets/files/disability/pdf/sdio-tutorial-claimant-online-access.pdf
- PFL claims have no message option in SDI Online. "Send us a message through Ask EDD. Select the category Paid Family Leave, sub-category Miscellaneous Inquiry, and topic Other (Questions)." "For the status of your PFL claim, you must call 1-877-238-4373." (FAQ, n=2.)
- Message Center / Inbox: "Select the Inbox to go to your Message Center where you can view messages about your claim or links to forms that need to be submitted." Some forms are mailed even if email is the preferred channel ("Not all forms are available online").
- DE 2500A (continued claim certification) arrives in the Inbox only if the claim is not in an automatic payment cycle ("approximately every two weeks").

## 3. Starting a DI claim: stages and fields (VERBATIM from the Nov 2026 tutorial unless noted)
URL: https://edd.ca.gov/siteassets/files/disability/pdf/sdio-tutorial-claimant-file-your-disability-claim-online.pdf. The Jan 2024 version of the same tutorial used older labels, noted below.
1. Alert: "If you already filed a disability claim in the last 60 days you will see this alert screen. It will show you the existing claim information. You can still submit a New Application, or you may select the Cancel button if you selected 'Apply' by mistake." This is the duplicate-claim guard (a warning, not a block).
2. "Application Instructions" screen, then "Next". 2024 name: "Disability Insurance Claim Filing Instructions".
3. Section 1 is prefilled (name etc.). Section 2 has any open fields. "If your personal information has changed, select Save as Draft and update your SDI Online profile before you continue."
4. "Eligibility" screen (2024: "Section 3 - Employment Information"). "Make sure all dates and information are correct to avoid a delay of benefits. You must complete the fields marked with a red asterisk (*)."
5. Employer: "Add Employer" (2024: "Add"). "You must add at least one employer to continue."
   - Search options (2024): "Begins With", "Exact", "Sounds Like". Enter the name "as shown on your W-2 or paystub".
   - Pick the match from the "Search Results" table (2024: "Select" under "Action"), or choose "Employer Not Found" (2024: "Not Found").
   - If chosen, fill "Employer Contact Information" and "Employment Information". If Not Found, fill "Section 4D - Employer Contact Information".
   - Multi-employer prompt: Nov 2026 "Do you need to add another current employer?" (2024: "Do you currently have another employer that you have not yet reported?").
6. USPS address pop-up. "The system may adjust the employer address to follow USPS standards. Select Yes to confirm the Updated Address section is correct. Select No to go back to the previous screen and re-enter the address."
7. Employer list review ("Section 4A - List of Employers"): "Select Next if everything is correct. Select Delete under the Action column if your employer's information is incorrect."
8. "Benefit Payment Options" screen (2024: Section 9). Options: Direct Deposit, Debit Card, Check.
   - Debit Card: tick "I have reviewed" for the disclosures, then Next.
   - Direct Deposit: bank info required. "You must also select and open the 'terms of use' documents and check the box that you have read them before you can submit your information." Then "Submit".
9. "Medical Authorization" page: enter the licensed health professional's name in the "Health Professional Name" field (2024: "Authorized Physician/Practitioner Name"). Tick the box confirming the "HIPPA [sic] Authorization release of information". "Next".
10. "Declaration" page: read the agreement, tick the box ("understand and agree"), "Submit". 2024 version: "select both boxes to authorize an electronic signature and release of information. Both boxes must be selected to complete your claim." So the e-signature is checkbox(es), with no typed signature. (n=1 for each version.)
    - "You cannot modify the form after you select Submit."
11. Survey page, then "Submit" (no option to skip is stated).
12. "Application Submitted" screen (2024: "confirmation screen") shows a "Receipt Number" (2024: "Form Receipt Number"). "Save this number and give it to your physician/practitioner so they can submit the medical certification. Your claim is not complete until we have your medical certification."
- Controls (VERBATIM): "Select Cancel at any time to cancel the application and return you to your SDI Online homepage." "Select Save as Draft at any time to complete the form later. Do not use your browsers 'back' button. To return to the previous page, select Previous."
- Required fields are marked with a red asterisk (*). Required-field error text seen in the wild: "Before your disability began, what was the last day you worked for this employer? Is required." [CLAIMYR, dated 5/5/2026 page, n=1; the casing "Is required." is odd but quoted as the page shows it].
- Note on the 2025 redesign. (EDD blog, May 29, 2025, https://edd.ca.gov/en/newsroom/benefitting-californians/2025/edd-simplifies-californias-online-disability-insurance-application-blog)
  - Old prompt replaced: "Date you want your Disability Insurance claim to begin if different than the date your disability began." The new prompt is a yes/no question, "Do you want your claim to start on a different date?" and a date field appears only if Yes.
  - There are "more visible reminders at the beginning and end of the application process" that the claim is not complete until the medical certification ("Part D – Physician/Practitioner's Certification") arrives.
  - Also "Help text with simple explanations", "Relabeled page headings", and a reorganized medical authorization and declaration signature page.
  - The Nov 2026 tutorial reflects this (pages are now Eligibility, Benefit Payment Options, Medical Authorization, Declaration).

## 4. Timing rules and the confusion they cause
- File "no earlier than the first day your disability begins, but no later than 49 days after your disability begins, or you may lose benefits." (VERBATIM, tutorial, n=2.)
- DI Claim Process page (VERBATIM): "No earlier than nine days after your disability begins. No later than 49 days after your disability begins." "If you have a good reason for filing late, include a letter to explain your reasons". The page itself says both "first day" (tutorial) and "nine days after" (web page), so users see conflicting guidance.
- PFL: "File your claim no earlier than the first day your family leave begins. File your claim no later than 41 days after your family leave begins to avoid disqualification." (VERBATIM.) DE 2501FP tutorial: "no later than 41 days after your family leave begins, or you may lose benefits."
- "Do not submit the same claim more than once. This will delay your claim processing." (n=3.) Tutorial: "It can take up to 14 days for your claim to be reviewed and processed."
- 7-day non-payable waiting period for DI; benefits start on the 8th day; PFL has no waiting period. (VERBATIM FAQ.)
- "You may not change the start date of your claim or adjust your base period after establishing a valid claim." The pregnancy DI base period and weekly benefit amount carry over to the PFL bonding claim.
- Duration on the pregnancy page (VERBATIM): Natural birth 6 weeks, Caesarean 8 weeks. "typically 4 weeks before your due date". PFL "typically up to 8 weeks". "You only get 8 weeks of benefits per year."
- Extension: "your licensed health professional can give an extension if you are still under medical care and unable to return to work." (VERBATIM, https://edd.ca.gov/en/Disability/FAQ_DI_Pregnancy)
- A claim needs a physician (or licensed midwife, nurse-midwife or NP for normal pregnancy) certification within 49 days.
- [CLAIMYR, anecdotal, n=2]: sick days taken before the official disability start made EDD question disability and delayed the claim by weeks. Wrong delivery method entered added about a week. The water broke early so the claimant had to call to change dates.

## 5. Physician certification and matching
- Doctor matching (VERBATIM FAQ): the receipt number matches the certification to the claim. "If you do not have your receipt number, the physician/practitioner can use the following information to match to your claim: Last four digits of your Social Security number. Your last name. Your date of birth."
- Paper route: the doctor submits "a paper certification form with your receipt number" (DE 2501 Part B, question B3 = receipt number). If the doctor will use SDI Online with a paper claim, "allow 5 business days for mailing".
- Claim not processed until both parts are received. "Your claim is not complete until a medical certification is received."
- [CLAIMYR] mismatch cases (n=1 page with 3-4 anecdotes, 11/19/2026): an agent said the certification "was showing as unmatched", and "the name on the submission didn't match my SDI Online profile exactly" or "something in the submission wasn't matching the claim". A "Request Claim Update" reply later confirmed "the certification was received and matched to my claim". A physical therapist's submission was not accepted and a corrected one from the doctor was needed. Typo-in-receipt-number cases appear (a slightly different receipt number).
- [CLAIMYR] one comment: "Neither term on SDI Online means your claim is denied or approved" (about two status words, unnamed).

## 6. Status values (VERBATIM where quoted)
Official, introduced Aug 4, 2025, shown next to the Claim ID and then in the Claim Summary:
- "No Action Needed: We received your application and medical certification. It takes about 14 days to process your claim after we receive the medical certification. Check SDI Online or your mail for updates or action items."
- "Medical certification is needed: We need a medical certification from your doctor or licensed health care professional before we can process your request. It is your responsibility to ensure your healthcare professional completes the medical certification."
- "Signature Needed: Your paper application or medical certification is missing a signature. We have returned your documents. Please return the signed documents by mail. If the medical certification was missing a signature, we have also returned it to your healthcare professional."
- The EDD says there are "dozens" of such statuses. The rest are NOT published in what I found. Gap.
- Community-reported status strings [CLAIMYR]:
  - "pending physician certification"
  - "pending medical provider form"
  - "Pending Processing"
  - "processing payment"
  - "processing"
  - "approved"
  - "active" (claim still showing active after the end date; blocked PFL)
  - "pending" (payment)
  These are paraphrased by posters and may predate the Aug 2025 relabel. n=1 to 3 each.
- Payment history values like "Paid", "Not Payable", "Waiting Period": NOT found for SDI Online. A search surfaced only UI-side values ("Not Paid", "Disqualification", "Excessive Earnings"). Mark INFERRED only if the replica needs them.
- Claim states "Active/Exhausted/Inactive/Suspended": not found.

## 7. Post-submit timeline reported
- Official: "Most claims are processed within 14 days of receipt of a completed claim." "Most benefits are issued within two weeks after a completed claim is received." Eligibility determination "up to 14 days". Notice of Computation (DE 429D) follows. Payment by direct deposit, debit card or check.
- [CLAIMYR] anecdotes: paid in 9 days; 17-21 days filing to first payment; almost 3 weeks; "pending" 10 days; 3 weeks; 5 weeks; 6 weeks; almost 2 months. After "processing payment", 1-2 business days for direct deposit or 5-7 days for a paper check. Advice repeated: wait 7-10 business days after the doctor submits before escalating. Notice of Computation about 9 days after the doctor submitted (one report).
- Certifications about every two weeks (anecdotal) for claims not in automatic payment.
- Postpartum update: after birth, EDD may request birth date and delivery method ("offered a phone call or the online portal"). A "Report delivery date" request type exists in Request Claim Update. [CLAIMYR] payments stopped or held after delivery until an updated certification / DE 2501 with the delivery date arrived (n=2 pages). A claimant reported that a due date on the certification caused EDD to assume a switch to PFL after that date and stop payments (n=1).

## 8. DI to PFL bonding (new mother)
- Official (VERBATIM, https://edd.ca.gov/siteassets/files/disability/pdf/sdio-tutorial-new-mother-pregnancy-di-to-pfl-bonding-09-26.pdf, Sept 2026):
  - "When your final disability payment is delivered and you are ready to start your Paid Family Leave baby bonding, here is how we send your application. If you applied for your disability claim: Online: We automatically send a link for the DE 2501FP application to your account inbox. By mail: We automatically mail you a Claim for Paid Family Leave (PFL) Benefits – New Mother (DE 2501FP) application."
  - Path: SDI Online, then "Inbox" or "Message Center", then the inbox item "DE 2501FP Paid Family Leave New Mother" (appears as "DE 2501FP, Paid Family Leave New Mother").
  - On the next screen, "Paid Family Leave Bonding" under "Forms Available to Submit". The Claim ID header looks like "DI-1000-XXX-XXX".
  - Prescreening: two yes/no questions. "New mothers applying for bonding benefits who are transitioning from a pregnancy-related disability claim will select Yes for both questions and select Next."
  - Screens: "Before You Start and After You File" info, then a checkbox to "authorize an electronic signature", then prefilled personal information (Save as Draft available).
  - Warning (VERBATIM): "If you are still claiming pregnancy disability benefits, do not submit this application. Complete this application after your final disability payment is issued." Also "Reminder: Do not file for bonding benefits until you have fully recovered from childbirth and received your final disability payment." "If you're still claiming disability benefits, select Save as Draft and complete the application later."
  - The claimant must "enter the dates your disability claim started and ended to ensure your bonding application is processed correctly."
  - Sections: Section 3 Baby Information; Section 4 Paid Family Leave Claim Information; Section 5 Employer Information; Section 6 payment option (direct deposit with "terms of use"); then a final e-signature plus release checkbox; "You cannot modify the application after you select Submit."; survey.
  - "New mothers who had a pregnancy-related disability claim do not need to provide proof of relationship documents for bonding."
  - PFL bonding needs no medical certification, so the receipt number is not given to a doctor.
- Other bonding (new fathers, mothers without a prior DI claim, foster/adoptive): Proof of Relationship required (birth certificate, foster care placement record, Adoptive Placement Agreement). Upload path (VERBATIM): "Select Apply for Benefits under the main menu on your home page. Select Add Bonding Document ... Select the receipt number you received when you filed Part A. Select the Browse button ... For the question 'Do you want to attach more than one document?' select Yes ... select No and then select Submit." Result: "a confirmation with a receipt number to show the attachment(s) were submitted". Or mail it. "Your claim will not be processed until all the required sections of the application are received". Source: https://edd.ca.gov/en/Disability/How_to_File_a_PFL_Claim_in_SDI_Online
- Upload size/format limits: NOT found.
- [CLAIMYR, 3/20/2026 page, n=1]: online PFL application blocked with message quoted as "stop SDI before filing" (appears to be the poster's paraphrase), because the SDI claim "is technically still showing as 'active'" after the end date. The poster reportedly found a pending final certification. Suggested fixes: wait 3-5 business days, call at 8:00 AM, use paper DE 2508 (the form number is likely wrong; the paper new-mother form is DE 2501FP). Other titles: "Denied PFL because of 'open SDI claim'", "EDD won't let me start baby bonding PFL until disability ends - system shows wrong RTW date", "PFL portal error a system exception has occurred".
- [CLAIMYR] one commenter advises starting PFL about 10 days before SDI ends (conflicts with the official "after your final disability payment"). Another says PFL (bonding) up to 8 weeks.
- Mar 5, 2026 EDD blog: the new Integrated Claims Management System (ICMS, with Deloitte) will make DI to PFL "faster, simpler, and require less re-entering of information". It is future work, not live yet.
- PFL claim status is not visible in SDI Online (call 1-877-238-4373).

## 9. Common mistakes and consequences (mix of official and anecdotal)
- Claim not complete without the medical certification (official, repeated emphasis). It stays "pending" and the status is the "Medical certification is needed" message.
- Receipt number lost: fall back to SSN last 4, last name and DOB.
- Name or DOB mismatch with the DL/ID: E311/E313/E318/ID2/ID3. Name changes: file on paper or call.
- Employer name or address: enter as on the W-2 or paystub. The search is "Begins With / Exact / Sounds Like". The "employer address cannot be verified" and USPS standardization pop-up apply.
- Filing twice: delays. The 60-day alert warns about it. Paper plus online filing: "If you already applied online, do not file a paper claim form. It can delay benefits."
- PTO and sick pay: report "Any wages you received or expect to receive from your employer (sick leave, paid time off (PTO), vacation pay, annual leave, and wages earned after you stopped working)". On paper, integrate with "other" and write in "integrate" (DE 2501 tip A26). A27 "Yes" lets the employer get payment information. Recover/return-to-work dates: "Do not enter future dates."
- Claimant answers last day worked as a future date: [CLAIMYR] reported a rejected future date and "Is required" loop; typing MM/DD/YYYY manually worked where the calendar picker failed (n=1 page, 2 commenters). Past/yesterday date workaround. Date entry supports typing and a picker (INFERRED from that thread).
- DE 2501 tip A17: "Enter the last day you worked your regular schedule before your disability started." A18: "Enter the day your disability started."
- Filing PFL before the final DI payment: instructed not to; may show "stop SDI first" style blocking (CLAIMYR).
- Delivery date and C-section: need an updated certification; the doctor controls the extension.
- Name change after the claim: use "Request Claim Update" with the "Name change" request type.
- Self-employed: DIEC elective coverage only.
- UI claim open: "You cannot receive Disability Insurance (DI), or Paid Family Leave benefits at the same time as Unemployment Insurance (UI)."

## 10. UI quirks summary
| Item | Finding |
|---|---|
| Back button | VERBATIM "Do not use your browsers 'back' button. To return to the previous page, select Previous." (n=2) |
| Save as Draft | Exists on every form page; reopen via the "Continue a saved draft" menu item. Retention period NOT found. [CLAIMYR] one poster: "its in draft so idk if they'll be able to see it". |
| Timeout | No SDI Online figure found. myEDD 30 minutes inactivity (reported via search summary, INFERRED). [CLAIMYR] "the site may time out on a long page", save progress often (anecdote). |
| Cancel | "Cancel" discards the application and returns to the home page. |
| Date format | MM/DD/YYYY typing reported to work (CLAIMYR, n=2); a calendar picker also exists. |
| Required marker | Red asterisk (*). |
| Address check | USPS standardization prompt, Yes/No (employer address). |
| E-signature | Checkbox(es) only, no typed name; the physician's name is typed in Medical Authorization. |
| Submit | Irreversible: "You cannot modify the form after you select Submit." |
| Survey | Shown after Submit and before the receipt screen. |
| CAPTCHA | None found. |
| Browser | No specific unsupported-browser message found. Anecdotal: clear cache, try incognito or another browser, disable extensions, use desktop (CLAIMYR). |
| System error | [CLAIMYR] "system exception error" on submit (n=2 titles: "SDI claim for maternity leave system exception error", "a system exception has occurred cannot be completed"). Exact page text not verified. |
| Languages | Español toggle on login. |
| Help desk | DI 1-800-480-3287 then option 2 (SDI Online Services Help Desk). PFL 1-877-238-4373. |

## 11. 2025-2026 changes
- Aug 4, 2025: meaningful claim statuses (above).
- May 29, 2025: simplified DI application (above).
- Jan 1, 2025: SB 951 raised benefit amounts, up to 90% or 70% wage replacement (EDD Oct 16, 2026 blog).
- Debit card or direct deposit (SDI Online claims only) or check; direct deposit needs the terms of use opened and checked.
- Oct 2026: Socure identity verification inside myEDD. ID.me earlier. Qmatic queue system at offices.
- Mar 5, 2026: ICMS integration planned (Deloitte, AWS).
- The "File Your Disability Claim Online" tutorial was last updated November 2026. The 2024 label set (Sections 1-10) is older. A replica should probably follow the Nov 2026 labels and note both.
- The tutorial set has monthly revisions (registration tutorial Apr, June, Aug 2026 variants). These PDFs could not be fetched as PDF: the curl for the registration PDF returned an HTML error page. They might hold the exact registration screens.

## 12. Best source URLs
1. https://edd.ca.gov/siteassets/files/disability/pdf/sdio-tutorial-claimant-file-your-disability-claim-online.pdf
2. https://edd.ca.gov/siteassets/files/disability/pdf/sdio-tutorial-new-mother-pregnancy-di-to-pfl-bonding-09-26.pdf
3. https://www.edd.ca.gov/en/newsroom/benefitting-californians/2025/its-now-easier-to-check-your-disability-or-paid-family-leave-claim-status/
4. https://edd.ca.gov/en/Disability/FAQ_State_Disability_Insurance_Online
5. https://edd.ca.gov/en/Disability/How_to_File_a_PFL_Claim_in_SDI_Online
6. https://edd.ca.gov/en/Disability/How_to_File_a_DI_Claim_in_SDI_Online
7. https://edd.ca.gov/en/Disability/FAQ_DI_Pregnancy
8. https://edd.ca.gov/siteassets/files/disability/pdf/sdio-tutorial-claimant-online-access.pdf
9. https://edd.ca.gov/siteassets/files/disability/pdf/sdio-tutorial-file-a-disability-claim.pdf (Jan 2024 labels and paper-form tips)
10. https://edd.ca.gov/en/newsroom/benefitting-californians/2025/edd-simplifies-californias-online-disability-insurance-application-blog
- Anecdotal: claimyr.com thread pages, e.g. .../EDD-SDI-pregnancy-claim-website-error-Last-day-worked-is-required-keeps-showing-despite-entering-date/2025-03-29 and .../Cant-transition-from-SDI-to-PFL-baby-bonding-system-says-to-stop-SDI-first-but-HOW/2025-03-29.

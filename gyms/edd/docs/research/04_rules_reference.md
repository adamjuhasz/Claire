# California SDI: DI (pregnancy) and PFL (bonding) rules reference, claims starting 2026

Compiled 2026-12-09. Primary sources fetched with curl (edd.ca.gov pages and PDFs, california.public.law mirror of CUIC, law.cornell.edu mirror of CCR Title 22). leginfo.legislature.ca.gov and law.justia.com sit behind a Cloudflare challenge, so statute text comes from california.public.law ("updated Jan. 1, 2023; accessed Dec. 7, 2026" on its page). Where I could not reach a source, the item is marked UNCERTAIN.

Saved copies: `/tmp/claude-0/s/930073682295/scratchpad/research/assets/rules/` (PDFs and .txt: de2501, de2501f, de2501f-sample, de2501fp, de2511d, de2515d, de2548, de2589, max-weekly-benefit-amount-2026, di-forecast-jan2026, Calculating_DI_Benefit_Payment_Amounts.html, Contribution_Rates_and_Benefit_Amounts.html). Page text dumps are in `../pages/` and statute dumps in `../statutes/`. DE 2588 and DE 2515 (plain) returned empty PDFs; DE 2515D (Rev. 68, 1-22) was used instead. A validated WBA function is in `/tmp/claude-0/s/930073682295/scratchpad/research/wba.py`.

Form revisions retrieved: DE 2501 Rev. 82 (10-24); DE 2501F Rev. 7 (1-25); DE 2501FP Rev. 2 (6-20); DE 2589 Rev. 17 (1-26).

---
## 1. Eligibility

Source: https://edd.ca.gov/en/disability/Am_I_Eligible_for_DI_Benefits/ and DE 2501 p.2.

- DI covers the worker's own non-work-related illness, injury, surgery, pregnancy or childbirth. The page says: "If eligible, you can get benefit payments for up to 52 weeks."
- Requirements (verbatim list): "Can't do your regular work for at least eight days." / "Have lost wages because of your disability." / "Are working or looking for work at the time your disability begins." / "Earned at least $300 with State Disability Insurance (SDI) deducted from your paycheck." SDI shows as "CASDI" on the paystub.
- DE 2501 says "unable to do your regular work for at least eight consecutive days". 22 CCR 2706-1(a): "continuously unemployed and disabled for a period of eight consecutive days, provided that a claimant has been examined by or under the care of a physician or practitioner during some portion of such period." https://www.law.cornell.edu/regulations/california/22-CCR-2706-1
- $300 rule, CUIC 2652: "An individual cannot establish a valid claim unless he has during his disability base period been paid wages for employment by employers of not less than three hundred dollars ($300)." It is total base period wages, not highest quarter. https://california.public.law/codes/unemployment_insurance_code_section_2652
  - UNCERTAIN: EDD's WBA table row reads "Up to $1,199.96 annual / Less than $300 highest quarter / Not eligible". That conflicts with the statute's whole-base-period test. DE 2589 starts its wage range at $75.00, which maps to $50. For the simulator, use: total BP wages < $300 means deny; highest quarter (HQ) wages of $75 to $722.49 map to $50.
- Under care: "You must be a patient of a Licensed Health Professional in the first eight days of your disability. You must remain under care and treatment to continue receiving benefits." DE 2501: "The start date of your claim can be adjusted to meet this requirement." DE 2515D: "Usually a claim cannot begin more than seven days before you were examined by or under the care of a physician or practitioner."
- Certifying practitioners (EDD page): licensed medical or osteopathic physician/practitioners; authorized medical officer of a U.S. Government facility; chiropractor; podiatrist; optometrist; dentist; psychologist; nurse practitioner or physician assistant; "Licensed midwife, nurse-midwife, or nurse practitioner for pregnancy, childbirth, or postpartum conditions consistent with the scope of their professional licensing"; accredited religious practitioner (DE 2502).
  - NP/PA may certify within scope. For disabilities other than normal pregnancy and childbirth, the NP or PA must perform a physical exam and collaborate with a physician (https://edd.ca.gov/en/disability/faqs-certifications-continued-medical/). CUIC 2708(e): https://california.public.law/codes/unemployment_insurance_code_section_2708
  - DE 2515D (older) lists "Designated psychologist" and does not list optometrist. Use the 2025-26 web page list.
- Citizenship: "Citizenship and immigration status do not affect eligibility." Applicants without an SSN must use a paper application (Step 1/Step 2 pages).
- Residence does not matter if the job is California-based and CASDI is withheld (FAQ_DI_Eligibility). https://edd.ca.gov/en/disability/FAQ_DI_Eligibility/
- Not covered or special coverage:
  - Voluntary Plan (VP) employees file with the employer. https://edd.ca.gov/en/disability/Employer_Voluntary_Plans/
  - Public entities (city, county, school, community college) are covered only if the employer or bargaining unit elected SDI. State of California workers are covered by SDI only in bargaining units 1, 3, 4, 10, 11, 14, 15, 17, 20 and 21. Excluded employees and units 2, 5, 6, 7, 8, 9, 12, 13, 16, 18 and 19 are under Nonindustrial Disability Insurance (NDI) and use DE 8501 (DI) or DE 8501F (family care). https://edd.ca.gov/en/disability/faq_di_state_employees/
  - The self-employed and sole proprietors need Elective Coverage (DIEC). Elective coverage maximum is 39 times the WBA (DE 2501).
  - Religious exemption (DE 5067): no SDI benefits if granted.
  - School employees are ineligible when receiving full wages or on a school break (unless they normally work another job or summer school during breaks).
  - Misclassified workers should still apply.
- Disqualifiers listed on DE 2501: claiming or receiving UI or PFL; disability began while committing a crime resulting in a felony conviction; workers' compensation (WC) at a weekly rate equal to or greater than the DI rate; in jail or prison because of a conviction; resident of an unlicensed or uncertified alcohol or drug facility; failing to attend an independent medical exam (IME). DE 2515D adds late filing without good cause, false statements, and receipt of full wages.
- Unemployed claimants must be "actively looking for work". CUIC 2628: no DI for any period in which the person received or is entitled to UI.
- Rehab facilities: alcohol 30 days plus 60; drug 45 plus 45 (FAQ_DI_Eligibility). Court-ordered rehab in lieu of jail is not payable.

## 2. Base period (claims beginning on or after 1/1/2026; same table in DE 2501 and DE 2589)

Source: https://edd.ca.gov/en/disability/Calculating_DI_Benefit_Payment_Amounts/ ("A base period covers 12 months and is divided into four consecutive quarters... does not include wages paid at the time your disability begins.")

| Claim begins in | Base period (12 months ending) | EDD example |
|---|---|---|
| Jan, Feb, Mar | last Sep 30 | Feb 14, 2026 uses 10/1/2024 to 9/30/2025 |
| Apr, May, Jun | last Dec 31 | Jun 20, 2026 uses 1/1/2025 to 12/31/2025 |
| Jul, Aug, Sep | last Mar 31 | Sep 27, 2026 uses 4/1/2025 to 3/31/2026 |
| Oct, Nov, Dec | last Jun 30 | Nov 2, 2026 uses 7/1/2025 to 6/30/2026 |

- Equivalent for Jan to Mar 2025 claims: 10/1/2023 to 9/30/2024. The table is unchanged year to year.
- "Claim start date" is the first day the person cannot do regular work. The start date can be later than the disability onset, but a start date cannot be changed once a valid claim is established ("You cannot change the beginning date of your claim or adjust your base period after establishing a valid claim"). Call 1-800-480-3287 before filing to choose a later date.
- Moving the start date into another calendar quarter changes the base period. Later dates are an option when base period wages are insufficient (DE 2501: "You may be able to use a later start date").
- Exceptions (EDD page and DE 2501 p.2): if you were unemployed and looking for work for 60 or more days in a quarter of the base period, wages from earlier quarters may be substituted. This also applies to military service, WC benefits received, or a labor dispute in the base period. EDD lists "special base period" for military service, industrial disability, trade dispute and long-term unemployment.
- Highest quarter wages in the base period set the WBA.
- Pregnancy: the DI claim's base period and WBA carry over to the PFL bonding claim (DI_Claim_Process page: "The base claim period for a pregnancy disability claim and the resulting weekly benefit amount is the same one that will be used for the following Paid Family Leave bonding claim for new mothers.").

## 3. Weekly Benefit Amount (SB 951)

Statute (CUIC 2655(f), DI; CUIC 3301(b)(2), PFL; both for periods commencing on or after 1/1/2025): https://california.public.law/codes/unemployment_insurance_code_section_2655 and https://california.public.law/codes/unemployment_insurance_code_section_3301

Verbatim essentials (HQW = wages in highest base period quarter):
- (A) HQW "less than $722.50, then fifty dollars ($50)".
- (C) HQW "$722.50 or more, but 70 percent or less than the state average quarterly wage": WBA = "90 percent of [HQW], divided by 13", not exceeding the WC maximum TD rate (Labor Code 4453).
- (B) HQW "more than 70 percent of the state average quarterly wage": WBA = "the greater of 70 percent of [HQW], divided by 13, but not exceeding the maximum workers' compensation temporary disability indemnity weekly benefit amount... or 63 percent of the state average weekly wage."
- Non-multiples of $1 round up to the next dollar (2655(f)(2)).
- 2655(g): "State average quarterly wage" = SAWW x 13. "State average weekly wage" = the US DOL average weekly wage for California covered employees "for the 12 months ending on March 31 of the calendar year preceding the year in which the disability occurred."

### Values

| Item | 2025 | 2026 |
|---|---|---|
| Max WBA | $1,681 (EDD NR 25-01) | $1,765 (EDD Quick Stats and Contribution Rates page) |
| Min WBA | $50 | $50 |
| Max benefit amount, DI (52 x WBA) | $87,412 | $91,780 |
| Max PFL (8 x WBA) | $13,448 | $14,120 |
| Worker contribution rate | 1.2% | 1.3% |
| Taxable wage ceiling | none (SB 951 removed it on 1/1/2024) | none |
| Max contribution | none | none |
| VP assessment rate (rate x 14%) | 0.00168 | 0.00182 |
| SAWW | $1,704 (DERIVED) | $1,789 (DERIVED) |
| 70% of SAWQ (top of 90% tier, HQW) | $15,506.40 | $16,279.90 |
| 90% of SAWQ (start of 70% tier, HQW) | $19,936.80 (exactly 19,936.81+) | $20,931.30 (70% tier starts at $20,931.31) |
| Flat middle-band WBA (63% of SAWW) | $1,074 | $1,127 |
| Annual-income equivalents (EDD) | 90% up to $62,025.60; flat $1,074 to $79,747.20 | 90% up to $65,119.60; flat $1,127 to $83,725.20 |

Sources:
- 2026: https://edd.ca.gov/en/disability/Calculating_DI_Benefit_Payment_Amounts/ and https://edd.ca.gov/en/disability/Contribution_Rates_and_Benefit_Amounts/ and https://edd.ca.gov/siteassets/files/about_edd/quick-stats/max-weekly-benefit-amount-2026.pdf (history: 2024 $1,620, 2025 $1,681, 2026 $1,765).
- 2025: https://www.edd.ca.gov/en/about_edd/news_releases_and_announcements/california-boosts-paid-family-leave-and-disability-benefits-to-record-levels-for-new-claims-filed-in-2025
- Rates: https://edd.ca.gov/siteassets/files/unemployment/pdf/january-2026-di-fund-forecast.pdf ("1.2 percent in 2025, 1.3 percent in 2026, and a projected 1.3 percent in 2027"). A web search snippet of the May 2026 forecast and a Prudential note say 1.4% for 2027. UNCERTAIN and not needed for 2026.
- SAWW is not printed by EDD. I derived it: 16,279.90 / 0.7 / 13 = 1,789.00 (2026) and 15,506.40 / 0.7 / 13 = 1,704.00 (2025). A third-party guide (benefitsusa.org) also gives $1,789 for 2026.
- 2024 and earlier: 60%/70% rates (2024 claims stay at 2024 rates; the law is not retroactive; a pregnancy claim that began in 2024 keeps the 2024 rate for its PFL bonding).

### Algorithm (validated against all 1,716 rows of DE 2589 Rev. 17, except the table's $75-$299 rows which map to $50)

```
if base_period_wages_total < 300: not a valid claim (CUIC 2652)
if HQW < 722.50: WBA = 50
elif HQW <= 0.70*SAWW*13 (16,279.90 in 2026): WBA = ceil(0.90*HQW/13)
elif HQW <= 0.90*SAWW*13 (20,931.30): WBA = 1,127            # 63% of SAWW, flat
else: WBA = min(1,765, ceil(0.70*HQW/13))                     # 2026
```
- Check: the table gives $1,126 through $16,264.44, $1,127 from $16,264.45 to $20,931.30, then $1,128 from $20,931.31. The cap of $1,765 applies at HQW $32,760.01 and above ("32,760.01 and higher = 1,765").
- UNCERTAIN: 63% x 1,789 = 1,127.07, which a strict "round up" would make $1,128. EDD's table uses $1,127. Follow the table.
- Daily rate = WBA / 7 (DE 2501: "Your daily benefit amount is your weekly benefit amount divided by seven"; "paid 1/7 of your weekly benefit amount for each calendar day you're eligible"). Round to cents.
- Max benefit amount: DI = min(52 x WBA, total wages subject to SDI in the base period) (CUIC 2653; DE 2501). PFL = 8 x WBA, also capped by total base period wages (CUIC 3301(c)); no more than 8 weeks in any 12-month period (3301(d)).
- Note: Pregnancy DI and PFL share the same base period and WBA, but they are separate maximums (52 weeks vs 8 weeks).
- Retired-cap detail: the 2026 cap of $1,765 equals the WC TD maximum set under Labor Code 4453.

### Worked examples (2026 claims)
1. HQW $10,000 (annual about $40,000): 0.9 x 10,000 / 13 = 692.31, round up to **$693**. Daily $99.00. DI max benefit min(52 x 693 = $36,036, total BP wages). PFL max 8 x 693 = $5,544.
2. HQW $18,000: falls in the flat band, **$1,127**. Daily $161.00.
3. HQW $25,000: 0.7 x 25,000 / 13 = 1,346.15, round up to **$1,347**.
4. HQW $40,000: 2,153.85, so cap **$1,765**. DI max $91,780.
5. HQW $600: **$50**. If total BP wages are $280, the claim is not valid.
6. 2025 comparison, HQW $18,000: above $15,506.40 and below $19,936.80, so flat **$1,074**.

### DE 2589 key rows (2026; Rev. 17, 1-26): HQW range to WBA
- $75.00 to $722.49 = $50; $722.50 to $736.66 = $51; $1,011.12 to $1,025.55 = $71; $1,430.01 to $1,444.44 = $100; $2,007.78 to $2,022.22 = $140; $15,498.89 to $15,513.33 = $1,074; $16,264.45 to $20,931.30 = $1,127; $20,931.31 to $20,948.57 = $1,128; $32,741.43 to $32,760.00 = $1,764; $32,760.01 and higher = $1,765. Source: https://edd.ca.gov/siteassets/files/pdf_pub_ctr/de2589.pdf (full copy saved).
- Rows are 14.44-wide ($14.44 steps) at the low end and 18.57-wide ($18.57 steps) at the 70% end (WBA step $1 = 13/0.7 = $18.571 in HQW). DE 2588 (the other chart) could not be fetched (empty PDF).

### Reductions (EDD page): prior UI/PFL/DI overpayment (25% to 100% offset per DE 2501; notice DE 826), late court-ordered child or spousal support (CUIC 2630, up to 25%), and part-time work.

## 4. DI timing and payment

- Waiting period: "The first seven days of your DI claim is a non-payable waiting period" (calendar days). "The first payable day is the eighth day of the claim." CUIC 2627(b) and 22 CCR 2627(b)-1: https://www.law.cornell.edu/regulations/california/22-CCR-2627-b-1
  - Waiting period is not repeated if a new claim for the same or a related cause is filed within 60 days of the prior disability benefit period (CUIC 2627(b)(2), 2608(a)).
  - Wages paid during the waiting period do not conflict with DI. Leave credits can be used in this period.
  - It can be served even while ineligible for other reasons, for example when receiving WC or full wages (22 CCR 2627(b)-1(c)).
- When to file: DE 2501/EDD pages: "No earlier than nine days after your disability begins. No later than 49 days after your disability begins." Filing on day 1 "could cause delays, loss of benefits, disqualification." DE 2501: "Pregnancy disability claims should not be submitted until after the eighth day following the date your licensed health professional certifies your disability."
  - The earliest date is stated as an EDD recommendation, not a statutory bar ("You can file your claim on the first day of your disability, but to avoid creating delays..."). For the simulator: filed before day 9, pend or warn, not hard deny. UNCERTAIN.
  - Example: disability begins Tue 3/3/2026. Waiting period 3/3 to 3/9. First payable day 3/10. Recommended filing window 3/12 to 4/21/2026.
- Late claim: the DE 2501 says "If your application is late, include a written explanation of why it's late" and "you may lose benefits." DE 2515D: "you may lose benefits unless you also file an explanation of the delay and your explanation is accepted as reasonable." Benefits are denied for "the amount of time a claim is late (without good cause)". The 49-day rule as written in 22 CCR/CUIC is not in the pages I could reach (22 CCR 2706-1 text does not state it). UNCERTAIN as to citation.
  - Good cause: CUIC 2706 text found today has no good-cause definition. An older (2005) version said "mistake, inadvertence, surprise, or excusable neglect" and is not confirmed for current law. UNCERTAIN.
  - PFL equivalent is statutory: CUIC 3301(e) and 22 CCR 2706-6(b): "not later than the 41st consecutive day following the first compensable day... extended by the department upon a showing of good cause." An incomplete first claim is returned and must be completed "not later than the 10th consecutive day after the date it was mailed."
- Medical certification: must reach EDD within 49 days of disability start ("so you don't lose benefits or have your claim disqualified"; physician FAQ: "as soon as possible but no later than 49 days"). Claim is not processed until both Part A and Part B are in. https://edd.ca.gov/en/disability/DI_Claim_Process/ and https://edd.ca.gov/en/disability/faq_physicians-practitioners/
- Processing: "up to 14 days", most claims in two weeks. Mail from EDD in "about two weeks". Continued claim payments within about 10 days. Checks "allow 7 to 10 days" by mail. Checks valid one year.
- Payment methods: direct deposit (SDI Online claims only, CUIC 2701(b)), Money Network debit card (default if nothing else chosen), or check. Paper claim question A39 (DE 2501) and A16 (DE 2501F) select the method.
- Continued claims: certification periods are usually two weeks (22 CCR 2706-3: each continued claim covers up to 14 days). Return within 20 days of the end date or of receipt (22 CCR 2706-3(a)).
  - Claimants on automatic payment get DE 2593 after five automatic payments (10 weeks) and must return it within 20 days.
  - Others receive DE 2500A every two weeks.
- Claim effective date: EDD says the claim begins on the disability onset date unless the claimant chooses a later date or EDD adjusts it ("unless we adjust the claim effective date", DE 2501). The Sunday adjustment mentioned in the request was NOT found in any source I could reach. UNCERTAIN; do not implement as a rule without a source.
- Changing the start date changes the base period only if it crosses a calendar quarter in the 4-quarter mapping (section 2).

## 5. Pregnancy specifics (DI)

Sources: https://edd.ca.gov/en/disability/pregnancy-leave/ ; DE 2501 Part B (B14, B15, B17, B18); https://edd.ca.gov/en/disability/faq_physicians-practitioners/

- Typical pattern: apply for DI "typically 4 weeks" before the due date, when the provider says you cannot work and you start losing wages. Recovery "typically 6-8 weeks" after birth: "Natural birth: 6 weeks / Caesarean section: 8 weeks."
- Earlier start requires certified complications, work restrictions, reduced hours or unsafe working conditions. Example complications: preeclampsia, gestational diabetes, postpartum depression, labor complications. Physician must use a valid pregnancy-related ICD code, or an occupational hazard code for job risks (lifting, standing, chemicals, pesticides).
- DE 2501 Part B asks: B15 estimated delivery date, date pregnancy ended, delivery type (vaginal or cesarean); B17 days disabled postpartum for each delivery type if not yet delivered; B18 complications for an abnormal pregnancy or delivery; B14 anticipated release date ("'unknown', 'indefinite', etc., not acceptable"); B19 ICD code required.
- Benefits are paid for the period certified by the provider ("Disability benefits will be paid for the period of time reported on your 'Physician/Practitioner's Certificate.'").
- Extension: on the final payment EDD mails the "Physician/Practitioner's Supplementary Certificate" (DE 2525XX). The doctor must return it (online or mail) within 20 days of the form date. Allow 10 business days for processing. Gap days between certifications may not be paid.
- Early or late baby: not spelled out by EDD. Benefits follow the certified period. Provider updates through DE 2525XX. UNCERTAIN on exact handling of early delivery.
- Miscarriage and stillbirth: EDD pages do not give a separate rule. Disability includes "illness or injury, whether physical or mental, including any illness or injury resulting from pregnancy, childbirth, or related medical condition" (CUIC 2626(b)(1)). Provider certifies the recovery period. PFL bonding requires a child birth or placement. UNCERTAIN on stillbirth for PFL. PFL FAQ: if the bonding child dies, report it; benefits are payable through the date of death if otherwise eligible.
- Unemployed: must be "working or looking for work" when disability begins. A UI claimant must stop certifying for UI and notify UI (cannot receive UI and DI for the same days; CUIC 2628). Switching from UI to DI makes the DI amounts reportable on a 1099-G.
- Employer pay:
  - Vacation pay: "Yes, you can receive Disability Insurance (DI) benefits at the same time" (CUIC 2656(c): vacation pay is not wages).
  - Full sick leave: no DI. Partial sick leave: full or partial DI.
  - Combined wages: https://edd.ca.gov/en/disability/integration-coordination/ . "Some employers may call it by different names: combination, integration, coordination, or supplementation." Employer wages plus DI may not exceed regular weekly wage, excluding overtime (CUIC 2656(a)). EDD example: wage $500, WBA $450, employer may add $50. DE 2503 question 5 and SDI Online Section 4D flag "Less State Disability Insurance (LSDI)". The claimant labels it "Coordinated Benefits / Integrated Benefits / Regular Pay minus DI" (DE 2501 Q A26).
  - Employers may join the LSDI/LPFL list.
- Workers' compensation: no full benefits from both. If the WC rate is lower, EDD can pay the difference; EDD may pay while WC is delayed or denied and file a lien. CUIC 2629. https://edd.ca.gov/en/disability/faq_di_workers_compensation/
- Part-time or modified duty: https://edd.ca.gov/en/disability/part-time_intermittent_reduced_work_schedule/ . Benefit equals the wage loss if that is lower than the WBA. EDD example: regular $1,000, part-time $500, WBA $600: $500 + $600 exceeds $1,000 by $100, so partial WBA $500. With part-time $300, full $600. DE 2580G is sent to part-time workers.
- Other offsets: Social Security (may reduce DI); child support (cannot be removed by the claimant).

## 6. PFL bonding specifics

Sources: https://edd.ca.gov/en/disability/Am_I_Eligible_for_PFL_Benefits/ ; https://edd.ca.gov/en/disability/pfl_claim_process/ ; https://edd.ca.gov/en/disability/faq_pfl_benefits_payments/ ; DE 2501F Rev. 7 ; CUIC 3301-3303

- Up to 8 weeks in any 12-month period; "You can break up your eight weeks." CUIC 3301(d). The 12-month period is 365 consecutive days from the first day a valid claim is established (CUIC 3302(p)).
- Bonding must occur "within one year of the birth or placement". EDD: "Bonding claim benefits must be used within 12 months after the child's date of the birth or date they entered the family through foster or adoption." File no later than "eight to nine weeks before the anniversary".
- No waiting period (PFL FAQ; integration page). A care claim needs only one day of inability to work.
- Filing: "No earlier than the first day your family leave begins. No later than 41 days after your family leave begins or you may lose benefits." Statute: 41st consecutive day following the first compensable day, extendable for good cause (CUIC 3301(e)). Example: leave begins 3/3/2026, window 3/3 to 4/13/2026.
- Processing "up to 14 days"; FAQ: "about 14 business days". Notice of Computation (DE 429DF) arrives about two weeks after filing.
- Continuous or intermittent: EDD allows splitting weeks, and says part-time work is allowed with reduced benefits. UNCERTAIN: no explicit definition of how many separate segments are allowed.
- Proof of relationship (mothers without a DI claim, fathers, adoptive and foster parents): child's birth certificate; hospital birth certificate; Declaration of Paternity (CS-909); Agency-Foster Parents Agreement (SOC 156, page 3 only) or official foster agency letter; Adoptive Placement Agreement (AD-907); Independent Adoption Placement Agreement (AD-924); "Other evidence of relationship". DE 2501F B10: copies only, originals not returned. "Other" must show the claimant's name, the child's name and proof of providing care and financial support. A same-sex non-birth parent selects "Other" as the relationship. B3 relationship options: Biological Child, Stepchild, Foster Child, Adopted Child, Other.
- Eligible bonding relationships: DE 2501F: "The child must be your own or your registered domestic partner's biological child, adopted child, or foster child." CUIC 3302(c) "Child" also includes stepchild, legal ward, child of a domestic partner, or person to whom the employee stands in loco parentis.
- Both parents may each claim up to 8 weeks (each is a separate claim with own wages). The simulator should treat each claimant independently. This rests on the law being per worker, with no source stating a combined cap. UNCERTAIN as to explicit EDD wording.
- Birth mother transition: DE 2501FP, "Claim for Paid Family Leave (PFL) Benefits - New Mother", sent "when you have recovered from your baby's delivery and we have sent your final DI payment". If filed by SDI Online, EDD sends a link to the SDI Online message center. If filed on paper, EDD mails the DE 2501FP in a separate envelope. It must be returned "no later than 41 days from the date you wish to begin your bonding claim". No proof of relationship is needed. DE 2501FP questions: 1 address changed; 2 recovered as of the "FINAL DATE OF SDI BENEFITS"; 3 start PFL the day after that date; 4 claim full maximum weeks now (or give end date); 5 will the employer require paid vacation first; 6 will the employer pay wages; 7 more than one employer; 8-10 baby's name, DOB, gender; 11 WC; 12 payment method (EDD Debit Card or Check). Header: "Our records indicate you are a new mother receiving State Disability Insurance (SDI) Benefits for a pregnancy-related disability."
- 2025 change: "No, as of January 1, 2025, your employer can't require you to use sick leave or any other paid time off before you get PFL benefits." (FAQ_PFL_Eligibility). The DE 2501FP Rev. 2 (6-20) still carries the old Q5 ("Will your employer require you to take paid vacation before beginning family leave?"), so treat Q5 as obsolete: the answer should be No. https://edd.ca.gov/en/disability/faq_pfl_eligibility/
- No job protection: "PFL provides benefit payments but not job protection. Other federal laws such as FMLA or CFRA may protect your job." Pregnancy disability leave (PDL) and CFRA are separate employment laws (CUIC 3301(a)(2)). https://edd.ca.gov/en/disability/paid-family-leave/
- Eligibility basics: unable to do regular work; wage loss; employed or looking for work when leave begins; $300 in base period with SDI withheld. FAQ for care claims says "attached to the labor market 90 days before the start of your PFL claim"; for bonding this was not stated. UNCERTAIN.
- Cannot receive UI or DI for the same period. PFL benefits are federally taxable (1099-G) and not reportable to California.
- San Francisco: employers must supplement PFL bonding under the Paid Parental Leave Ordinance.
- Statute sunset: CUIC 3301 and 3302 "remain in effect only until July 1, 2028" and are to be replaced by 3301.5/3304.5 when EDDNext is integrated. Not relevant for 2026.

## 7. Forms and notices (real titles; corrections to the request)

| No. | Title and use | Source |
|---|---|---|
| DE 2501 | Claim for Disability Insurance (DI) Benefits (EDD page); form header "Application for Disability Insurance Benefits". Part A claimant, Part B Physician/Practitioner's Certificate. | Forms page |
| DE 2501F | Claim for Paid Family Leave (PFL) Benefits (Parts A-E: claimant, bonding certification, care recipient, physician, military assist) | DE 2501F |
| DE 2501FP | Claim for Paid Family Leave (PFL) Benefits - New Mother; sent with or after the final DI payment | pfl_claim_process |
| DE 429D | Notice of Computation (DI): potential WBA; "does not confirm your eligibility" | DI_Claim_Process |
| DE 429DF | Notice of Computation (PFL). Note DE 2501F still says DE 429D; EDD web pages use DE 429DF for PFL. | pfl_claim_process |
| DE 2500E | Electronic Benefit Payment (EBP) Notification: first-payment info, also holds the exhaustion notice. | step-4 pages |
| DE 2500A | Claim for Continued Disability Benefits (continued claim certification every two weeks). NOT "Notice of Receipt". | DI_Claim_Process |
| DE 2593 | Disability Claim Continuing Eligibility Questionnaire (also titled "Continuing Eligibility Certification" on a different EDD page); after 5 automatic payments (10 weeks); return within 20 days | faqs-certifications |
| DE 2587 | Notice of Automatic Payment (has Recovery or Return to Work Certification) | step-7 page |
| DE 2525XX | Physician/Practitioner's Supplementary Certificate (DI extension); mailed with final payment; return within 20 days | step-6 page |
| DE 2525XFA | Paid Family Leave (PFL) Supplemental Claim Certification (care claims) | Forms page |
| DE 2525AF | Notice of Exhaustion of Paid Family Leave Benefits (when max is paid) | DE 2501F |
| DE 2517 | Notice of Determination (DI): denial, reduction or disqualification, with reason and period | DE 2501 |
| DE 2514 | Notice of Paid Family Leave Determination (PFL denial). Not a DI form. | step-4 PFL |
| DE 1000A | Appeal Form (DI and PFL) | Appeals page |
| DE 8517 | Notice of Determination for NDI (state employees) | Appeals page |
| DE 1000DC | Appeal for Determination of Coverage (PFL, VP denial) | FAQ_Voluntary_Plans |
| DE 2503 | Notice to Employer of Disability Insurance Claim Filed (respond within 2 working days) | Forms page |
| DE 2503F | Notice of Paid Family Leave (PFL) Claim Filed (paper only) | Forms page |
| DE 2502 / 2502F | Religious Practitioner's Certificate (DI) / Practitioner's Certification for PFL | Forms page |
| DE 4365DI | Request for Eligibility Information for Disability Insurance (identity verification; paper claims or identity not verifiable) | step-4 |
| DE 4366PFL | Request for Eligibility Information for Paid Family Leave | PFL step-4 |
| DE 2566 | Request for Additional Information | step-4 |
| DE 2580G | Continued Claim Certification for Paid Disability Benefits (part-time workers) | step-6 |
| DE 826 | Notice of Overpayment Offset | DE 2501 |
| DE 1446 | Personal Financial Statement (waiver request) | Overpayments page |
| DE 1000M | Appeal Form for overpayment | Overpayments page |
| DE 8301R | Benefit Overpayment Statement of Amount Due (monthly) | faqs-benefits-payments |
| DE 8344JUDR | Benefit Overpayment Collection Notice | Overpayments page |
| DE 2523 / 2523F | Report of Voluntary Plan Disability Claim / Family Leave Claim (employers/TPAs) | VP page |
| DE 5067 | Religious Exemption Certificate | FAQ |
| DE 8501 / 8501F | NDI claim forms (state employees) | DE 2501 / 2501F |
| DE 2588 / 2589 | DI and PFL Weekly Benefit Amounts / ...in Dollar Increments (2589 retrieved) | Calculating page |
| DE 2515D, 2511D, 2548 | DI Provisions brochure; PFL brochure; Physician/Practitioner's Guide | PDFs |

NOT FOUND or NOT SUPPORTED: DE 2547 / DE 2547A "payment notices" (no such SDI notice found; the payment notices are DE 2500E and DE 2587). DE 1857A is the employer's UI "Notice to Employees" poster (not a claimant notice). DE 4365 (plain) is a UI form; the SDI version is DE 4365DI. DE 2500A is not a Notice of Receipt. DE 2593 is a continued-eligibility form, not a questionnaire for receipt.
Also: the 2025 EDD release says PFL covers "plus 4 weeks before birth for expecting mothers". That is a loose description of the DI-before-birth period, not a PFL benefit.

## 8. Denial, pend and disqualification reasons

The real notice text (DE 2517 reason codes, SDI Online messages) is not published on public pages I could reach. The wording below is EDD's own public wording; mark exact message strings UNCERTAIN.

- Insufficient base period wages: "You must have at least $300 in wages in the base period" (EDD page). Offer a later start date or wage substitution (60 days unemployed, military, WC, labor dispute).
- Physician certification missing or late: "Your claim is not complete until your licensed health professional completes a medical certification." "We will not process your claim until both Parts A and B of your application are received." Late certification: benefits "Delayed, Denied, Reduced" (physician FAQ).
- Late claim: see section 4 (49 days DI, 41 days PFL). Denial applies to the late days unless good cause is accepted.
- Not under care: patient of a licensed health professional in the first eight days and remaining under treatment. Claim start date can be adjusted.
- Receiving full wages: "You cannot receive DI benefits if you're receiving full sick leave wages." Wages plus DI cannot exceed regular weekly wage (CUIC 2656).
- Identity not verified or wages not found: "To avoid delays, your information should match what's on file with the Department of Motor Vehicles (DMV) or Social Security Administration." Request forms DE 4365DI, DE 4366PFL or DE 2566. Name/SSN mismatches need W-2s or pay stubs. Physician records are matched by receipt number or last four of SSN.
- Voluntary Plan: EDD FAQ: "Employees covered by a VP must contact their employer to file a disability or family leave claim." If a claim is referred to a VP because coverage is unclear: "The VP carrier has 25 days to respond to our referral. We will contact you after we receive their response, but we cannot pay you benefits during the 25-day period." The exact SDI Online message is not published. UNCERTAIN. CUIC 2712: payment is made from the source where the claim was first filed, at not less than the Disability Fund rate, pending a dispute.
- Active or duplicate claim: "Do not submit the same claim more than once. This will delay your claim." Same or related condition within 60 days: continuation with no new waiting period.
- UI overlap: CUIC 2628, "You cannot receive DI and UI at the same time." PFL likewise. Also no DI and PFL for the same days.
- In custody: no DI in jail or prison after conviction (DE 2501); "Your disability began while committing a crime resulting in a felony conviction."
- Elective coverage: DIEC maximum 39 x WBA; a claimant misclassified as an independent contractor should still file.
- State employees: NDI units use DE 8501 and receive a Notice of Determination DE 8517.
- School employees: no benefits when receiving full wages or on school break with no regular extra work.
- WC: ineligible when WC weekly rate equals or exceeds the DI rate.
- IME failure: ineligible. Fraud: false statement disqualification up to 92 days plus a 30% penalty on the overpayment (DE 2501). CUIC 3305: false certification of a family member's condition carries a penalty of 25% of benefits paid.

## 9. Appeals, overpayments, penalties

- Appeals: "within 30 days of the date your notice was issued"; a late appeal needs reasons and an ALJ decides good cause. DI uses DE 2517 plus DE 1000A; PFL uses DE 2514 plus DE 1000A; NDI uses DE 8517 plus DE 1000A. If not resolved, the appeal goes to the California Unemployment Insurance Appeals Board Office of Appeals; a no-show dismisses the appeal. A letter is accepted if it has name, claim ID or EDD Customer Account Number, SSN, address, phone, reason, and signature. https://edd.ca.gov/en/disability/appeals/
- Overpayments: https://edd.ca.gov/en/claims/Benefit-Overpayments/ . A Notice of Potential Overpayment must be answered within 14 days for DI/PFL (15 days for UI). A DE 1446 Personal Financial Statement is sent for a waiver request. Notice of Overpayment or Notice of Denial of Benefits and Overpayment with DE 1000M: 30 days to appeal. Repayment: collection notice after 30 days; offset 25-100% (DE 2501); liens, tax refund intercept, lottery withholding, court action with interest. Penalties: false statement disqualification up to 92 days and +30% overpayment penalty (DE 2501; DE 2501F: "false statement disqualifications of up to 92 days... any overpayment will be increased by a 30 percent penalty"). CUIC 2122: violation punishable by up to a year in county jail, state prison, or a fine up to $20,000.
- Verbatim declaration, DE 2501 item A40: "By my signature on this application statement, I claim benefits and certify that for the period covered by this application I was unemployed and disabled. I understand that willfully making a false statement or concealing a material fact in order to obtain payment of benefits is a violation of California law and that such violation is punishable by imprisonment or fine or both. I declare under penalty of perjury that the foregoing statement, including any accompanying statements, is to the best of my knowledge and belief true, correct, and complete. By my signature on this application statement, I authorize the California Department of Industrial Relations and my employer to furnish and disclose to State Disability Insurance all facts concerning my disability, wages or earnings, and benefit payments that are within their knowledge. By my signature on this application statement, I authorize release and use of information as stated in the 'Information Collection and Access' portion of this form (see Informational Instructions, page F). I agree that photocopies of this authorization shall be as valid as the original, and I understand that authorizations contained in this claim statement are granted for a period of 15 years from the date of my signature or the effective date of the claim, whichever is later."
- Physician declaration, DE 2501 B33: "I certify under penalty of perjury that the patient is unable to perform their regular or customary work because of the listed disabling condition(s). I have performed a physical examination or treated the patient. I am authorized to certify a patient disability or serious health condition pursuant to California Unemployment Insurance Code section 2708."
- DE 2501F item A25: "By my signature on this application statement, I (1) claim Paid Family Leave Benefits and certify that throughout the period covered by this application I was providing care for, bonding with, or participating in a qualifying event with the recipient named above (2) authorize EDD to release my personal information as shown on this application to the care recipient's treating physician as they are respectively listed in Part C and Part D of this application (3) authorize my employer(s) to disclose EDD all facts concerning my employment that are within their knowledge and (4) authorize release and use of information as stated in the information collection and access portion of this form. I understand that willfully making a false statement or concealing a material fact in order to obtain payment of benefits is a violation of California law punishable by imprisonment or fine or both. I declare under penalty of perjury that the foregoing statement including any accompanying statements is to the best of my knowledge and belief true, correct, and complete. I agree that photocopies of this authorization shall be as valid as the original and I understand that authorizations contained in this application statement are granted for a period of 15 years from the date of my signature or the effective date of the application, whichever is later."
- DE 2501F Part B (bonding) B11 uses the same "I declare under penalty of perjury..." sentence, after authorizing the medical provider or agency to disclose birth/adoption/foster facts.
- DE 2501FP declaration: "By my signature on this claim statement, I (1) claim Paid Family Leave benefits and certify that throughout the period covered by this claim I was/will be bonding with my new infant; (2) authorize my employer(s) to disclose to State Disability Insurance all facts concerning my employment that are within their knowledge; and (3) authorize release and use of information as stated in the 'Information Collection and Access' portion of this form. I understand that willfully making a false statement or concealing a material fact in order to obtain payment of benefits is a violation of California law punishable by imprisonment or fine or both. I declare under penalty of perjury that the foregoing statement, including any accompanying statements, is to the best of my knowledge and belief true, correct, and complete. I agree that photocopies of this authorization shall be as valid as the original, and I understand that authorizations contained in this claim statement are granted for a period of fifteen years from the date of my signature or the effective date of the claim, whichever is later."
- Other statutes: CUIC 2101, 2116, 2122, 3305 (penalty), 1143 (cited in DE 2501F).

## 10. Identifier formats

- Claim ID: DI claims are "DI plus 10 digits" (https://edd.ca.gov/en/disability/Basics_for_Physicians-Practitioners/); PFL claims are "PFL plus 10 digits". The hyphenated display "DI-1001-234-567" in the request is not confirmed. UNCERTAIN on display punctuation; store as DI + 10 digits.
- Receipt number: "starts with R followed by 15 digits" (same page and FAQ_State_Disability_Insurance_Online). The example R1000000123456789 has 16 digits after the R, so it is wrong by one digit; use R + 15 digits. The DE 2501 B3 field shows "R" followed by digit boxes. Physicians may instead search by last four digits of SSN.
- EDD Customer Account Number (EDDCAN): "unique identification number" assigned at SDI Online registration and shown on the Notice of Computation (DE 429D/DE 429DF). Length not stated by EDD. UNCERTAIN: 10 digits per the request.
- EDD employer account number ###-####-#: from general knowledge; not confirmed by any fetched source. UNCERTAIN. The VP number is cited on appeals (DE 1000DC).
- SSN: required for claims (DE 2501 header "Enter the Social Security number used to obtain benefits on all pages"). A person with no SSN may leave the boxes blank, uses the paper form, and may submit with an ITIN. See https://edd.ca.gov/en/about_edd/benefits-and-resources-for-undocumented-workers/ (not fetched). Federal Privacy Act notice: CUIC 1253, 2627; 22 CCR 1085, 1088, 1326. Paper is needed for applicants without a valid CA driver license or ID, without a valid SSN, with a name over 12 characters, a recent name change, under 18, or an unfixable online error code.
- Physician license: "Provide the physicians/practitioner's full license number (including letters) with no spaces." (Basics page). County hospitals use the county hospital license number; government facilities use the facility license number. DE 2501 B6 license number, B7 state or country, B8 license type (sample shows "MD"), B9 specialty. Online certification needs a Department of Consumer Affairs license, myEDD registration and ID.me verification. EDD verifies the license is "active and in good standing". Specific CA formats (A123456, G12345, NP/CNM prefixes) were not published by EDD. UNCERTAIN. The NPI is not asked on DE 2501 Part B. UNCERTAIN whether SDI Online asks for it.
- Dates on paper forms: MMDDYYYY. Payment cards: Money Network. Phones: DI 1-800-480-3287; PFL 1-877-238-4373; TTY DI 1-800-563-2441; employer line 1-855-342-3645.

---
## Gaps
1. leginfo and Justia blocked; statute text is from california.public.law (mirror).
2. Exact SDI Online messages and DE 2517/DE 2514 reason wording are not published; the section 8 text is EDD's public wording only.
3. Claim effective date and Sunday adjustment: no source found.
4. 49-day regulation citation and the "good cause" definition not located; the 49-day rule is confirmed only from EDD pages and DE 2501.
5. SAWW is derived (1,704 / 1,789), not published. The $1,127 flat-band rounding follows the table, not strict rounding.
6. 2027 values are out of scope (rate rise to 1.4% reported in a snippet only).
7. DE 2588 chart and the DE 2515 (plain) brochure could not be fetched.
8. Physician license and EDDCAN formats not published.

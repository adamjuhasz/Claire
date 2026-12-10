/**
 * Option lists and fixed wording used by the simulated forms.
 *
 * Lists marked VERBATIM were read off EDD's November 2026 SDI Online tutorial
 * screenshots or current forms. Lists marked INFERRED fill a gap the public
 * material does not show; docs/FIDELITY.md lists each one.
 */

export type Opt = readonly [value: string, label: string];

/** VERBATIM (Eligibility screen). */
export const JOB_DESCRIPTIONS: readonly Opt[] = [
  ["sit10", "Mostly sitting; sometimes moving objects up to 10 lbs."],
  ["walk20", "Mostly walking or standing; sometimes moving objects up to 20 lbs."],
  ["move20", "Regularly moving objects up to 20 lbs."],
  ["move50", "Regularly moving objects up to 50 lbs."],
  ["move50plus", "Regularly moving objects more than 50 lbs."],
];

/**
 * First option VERBATIM (only one visible in the screenshot); the rest follow
 * DE 2501 question A24.
 */
export const WHY_STOPPED: readonly Opt[] = [
  ["illness", "Illness, injury, pregnancy, surgery"],
  ["layoff", "Layoff"],
  ["unpaid_leave", "Unpaid leave of absence"],
  ["quit", "Voluntarily quit or retired"],
  ["terminated", "Terminated"],
  ["other", "Other reason"],
];

/** DE 2501 A26 and the legacy online form. */
export const PAY_TYPES: readonly Opt[] = [
  ["sick", "Sick"],
  ["vacation", "Vacation"],
  ["pto", "Paid Time Off"],
  ["annual", "Annual Leave"],
  ["other", "Other Type of Pay"],
];

/** VERBATIM (PFL Section 7). */
export const PFL_PAY_TYPES: readonly Opt[] = [
  ["sick", "Sick"],
  ["vacation", "Employer Required Vacation"],
  ["other", "Other Type of Pay"],
];

/** INFERRED. The real dropdown's options are not shown in any public source. */
export const OTHER_PAY_KINDS: readonly Opt[] = [
  ["pto", "Paid Time Off"],
  ["holiday", "Holiday Pay"],
  ["bonus", "Bonus or Commission"],
  ["integrated", "Coordinated or Integrated Benefits"],
  ["other", "Other"],
];

/** Paper DE 2501F B3. Online list is only partly visible ("Foster Child", "Other"). */
export const CHILD_RELATIONSHIPS: readonly Opt[] = [
  ["biological", "Biological Child"],
  ["adopted", "Adopted Child"],
  ["foster", "Foster Child"],
  ["stepchild", "Stepchild"],
  ["other", "Other"],
];

/** Proof documents offered per relationship. Foster entries VERBATIM; others follow the on-screen list. */
export const PROOF_TYPES: Readonly<Record<string, readonly Opt[]>> = {
  biological: [
    ["birth_certificate", "Child's Birth Certificate"],
    ["hospital_birth_certificate", "Child's Hospital Birth Certificate"],
    ["declaration_of_paternity", "Declaration of Paternity CS-909"],
    ["other", "Other"],
  ],
  stepchild: [
    ["birth_certificate", "Child's Birth Certificate"],
    ["other", "Other"],
  ],
  adopted: [
    ["adoptive_placement", "Adoptive Placement Agreement AD-907"],
    ["independent_adoption", "Independent Adoption Placement Agreement AD-924"],
    ["other", "Other"],
  ],
  foster: [
    ["foster_agreement", "Foster Parents Agreement SOC-156"],
    ["foster_letter", "Official Foster Care Agency Letter"],
    ["other", "Other"],
  ],
  other: [
    ["birth_certificate", "Child's Birth Certificate"],
    ["hospital_birth_certificate", "Child's Hospital Birth Certificate"],
    ["declaration_of_paternity", "Declaration of Paternity CS-909"],
    ["other", "Other"],
  ],
};

/** VERBATIM (survey after a DI application). */
export const DI_SURVEY: readonly Opt[] = [
  ["care", "PFL provides benefits to workers who need to care for a seriously ill family member."],
  ["military", "PFL provides benefits to qualifying workers whose military family members are being deployed."],
  ["bonding", "Parents can be eligible for PFL benefits to bond with a newborn, adopted, or foster child."],
  ["new_mothers", "New mothers can be eligible for PFL bonding benefits after their pregnancy-related disability claim."],
  ["none", "I am not familiar with the PFL benefit program."],
];

/** VERBATIM (survey after a PFL application). */
export const PFL_SURVEY: readonly Opt[] = [
  ["brochure", "From a brochure I received by U.S. mail."],
  ["friend", "From a friend or family member."],
  ["notification", "From an SDI Online Notification."],
  ["employer", "From my employer."],
  ["social_worker", "From a social worker or hospital employee."],
  ["none", "None of these."],
];

/** VERBATIM (Claim Update Request, DI). */
export const DI_REQUEST_TYPES: readonly string[] = [
  "Appeal",
  "Call in Notice Response",
  "Claim Effective Date Change",
  "Incorrect Social Security Number",
  "Name Change",
  "Other",
  "Protest Information on the DE 429D",
  "Report Med ExamAppointment Date",
  "Report Part Time/Modified Work",
  "Report Pregnancy Delivery Date",
  "Report Wages",
  "Report You Have Recovered",
  "Report You Have Returned to Work",
  "Request a Document",
  "Request Payment History",
  "Substitution of Wages",
];

/** VERBATIM (Claim Update Details, PFL). */
export const PFL_REQUEST_TYPES: readonly string[] = [
  "Report Wages",
  "Report Part-Time or Modified Work",
  "Report Return to Work",
  "Change Claim Start Date",
  "Claim Question",
];

/** Paper DE 2501 A12 plus the profile tutorial's "other". */
export const LANGUAGES: readonly string[] = [
  "English",
  "Spanish",
  "Cantonese",
  "Vietnamese",
  "Armenian",
  "Punjabi",
  "Tagalog",
  "Other",
];

/** INFERRED. The online Gender Identity list is not shown; the paper form has Male / Female. */
export const GENDER_IDENTITIES: readonly string[] = ["Female", "Male", "Nonbinary", "Prefer not to say"];

/** One example is VERBATIM ("What is the food you least liked as a child?"); the rest are INFERRED. */
export const SECURITY_QUESTIONS: readonly string[] = [
  "What is the food you least liked as a child?",
  "What was the name of your first pet?",
  "What was the make of your first car?",
  "In what city did your parents meet?",
  "What was the name of your elementary school?",
  "What is the middle name of your oldest sibling?",
];

export const MONTHS: readonly string[] = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

/**
 * Status labels and their explanations. The first three explanations are
 * VERBATIM from EDD's August 2025 announcement and the Claim Summary screen;
 * "Claim Active", "Payments Stopped" and "We're processing your claim" are
 * labels seen on screenshots whose explanations are written here.
 */
export const STATUS_TEXT: Readonly<Record<string, string>> = {
  "Medical Certification Needed":
    "We need a medical certification from your doctor or licensed health care professional before we can process your request. It is your responsibility to ensure your healthcare professional completes the medical certification.",
  "No Action Needed":
    "We received your application and medical certification. It takes about 14 days to process your claim after we receive the medical certification. Check SDI Online or your mail for updates or action items.",
  "Signature Needed":
    "Your paper application or medical certification was missing a signature. We've mailed the documents back to you. Please return the signed documents by mail.\nIf the medical certification was missing a signature, we've also sent it to your health professional.",
  "We're processing your claim":
    "We received your application. It takes about 14 days to process your claim. Check SDI Online or your mail for updates or action items.",
  "Proof of Relationship Needed":
    "We need a document that shows your relationship to the child before we can process your claim. Select New Claim, then Add Bonding Document, or mail a copy. We must receive it within 10 days of the date you applied.",
  "Additional Information Needed":
    "We need more information to decide if you are eligible. We sent you a request. Respond by the due date on the request to avoid a delay or denial of benefits.",
  "Claim Active": "You are eligible for benefits. Payments are issued for the period certified on your claim.",
  "Payments Stopped":
    "You were paid up to the expected return to work date. If you were disabled beyond that date, your physician/practitioner must submit the Supplementary Certificate (DE 2525XX).",
  "Benefits Exhausted": "You have been paid the maximum benefit amount for this claim.",
  "Not Eligible":
    "We determined you are not eligible for benefits. We sent you a notice that explains why and how to appeal.",
};

/**
 * INFERRED. The Country list on the profile's International address form. The
 * tutorial shows the list closed, on "Mexico" and on "Canada"; what else it
 * offers is not shown. This is a plain list of country names without the
 * United States, which has its own form.
 */
export const COUNTRY_NAMES: readonly string[] = [
  "Afghanistan", "Albania", "Algeria", "Andorra", "Angola", "Antigua and Barbuda", "Argentina", "Armenia", "Australia", "Austria",
  "Azerbaijan", "Bahamas", "Bahrain", "Bangladesh", "Barbados", "Belarus", "Belgium", "Belize", "Benin", "Bhutan",
  "Bolivia", "Bosnia and Herzegovina", "Botswana", "Brazil", "Brunei", "Bulgaria", "Burkina Faso", "Burundi", "Cabo Verde", "Cambodia",
  "Cameroon", "Canada", "Central African Republic", "Chad", "Chile", "China", "Colombia", "Comoros", "Congo", "Costa Rica",
  "Croatia", "Cuba", "Cyprus", "Czech Republic", "Democratic Republic of the Congo", "Denmark", "Djibouti", "Dominica", "Dominican Republic", "Ecuador",
  "Egypt", "El Salvador", "Equatorial Guinea", "Eritrea", "Estonia", "Eswatini", "Ethiopia", "Fiji", "Finland", "France",
  "Gabon", "Gambia", "Georgia", "Germany", "Ghana", "Greece", "Grenada", "Guatemala", "Guinea", "Guinea-Bissau",
  "Guyana", "Haiti", "Honduras", "Hungary", "Iceland", "India", "Indonesia", "Iran", "Iraq", "Ireland",
  "Israel", "Italy", "Ivory Coast", "Jamaica", "Japan", "Jordan", "Kazakhstan", "Kenya", "Kiribati", "Kuwait",
  "Kyrgyzstan", "Laos", "Latvia", "Lebanon", "Lesotho", "Liberia", "Libya", "Liechtenstein", "Lithuania", "Luxembourg",
  "Madagascar", "Malawi", "Malaysia", "Maldives", "Mali", "Malta", "Marshall Islands", "Mauritania", "Mauritius", "Mexico",
  "Micronesia", "Moldova", "Monaco", "Mongolia", "Montenegro", "Morocco", "Mozambique", "Myanmar", "Namibia", "Nauru",
  "Nepal", "Netherlands", "New Zealand", "Nicaragua", "Niger", "Nigeria", "North Korea", "North Macedonia", "Norway", "Oman",
  "Pakistan", "Palau", "Panama", "Papua New Guinea", "Paraguay", "Peru", "Philippines", "Poland", "Portugal", "Qatar",
  "Romania", "Russia", "Rwanda", "Saint Kitts and Nevis", "Saint Lucia", "Saint Vincent and the Grenadines", "Samoa", "San Marino", "Sao Tome and Principe", "Saudi Arabia",
  "Senegal", "Serbia", "Seychelles", "Sierra Leone", "Singapore", "Slovakia", "Slovenia", "Solomon Islands", "Somalia", "South Africa",
  "South Korea", "South Sudan", "Spain", "Sri Lanka", "Sudan", "Suriname", "Sweden", "Switzerland", "Syria", "Taiwan",
  "Tajikistan", "Tanzania", "Thailand", "Timor-Leste", "Togo", "Tonga", "Trinidad and Tobago", "Tunisia", "Turkey", "Turkmenistan",
  "Tuvalu", "Uganda", "Ukraine", "United Arab Emirates", "United Kingdom", "Uruguay", "Uzbekistan", "Vanuatu", "Vatican City", "Venezuela",
  "Vietnam", "Yemen", "Zambia", "Zimbabwe",
];

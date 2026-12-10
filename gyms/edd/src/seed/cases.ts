/**
 * Sample cases: the particulars of a made-up person's leave, the application
 * that states them truthfully, what their doctor certifies, and the papers
 * they hold. A starting state is built from these, and so is a test that
 * walks the site the way a careful person would.
 */
import { addDays, type CalDate } from "@claire/edd-rules";
import type { Address, DiApplication, PaymentOption } from "../domain/types.ts";
import { blob, daysAgo, pdf, us, type PersonFile } from "./kit.ts";
import { DOCTOR, TEST_BANK } from "./people.ts";

/** The simulated time a starting state begins at unless another is asked for. */
export const NOW = "2026-10-14T09:30:00-07:00";

/* ------------------------------------------------------------------ */
/* A pregnancy disability case                                         */
/* ------------------------------------------------------------------ */

export interface PlannedEmployer {
  /** Entry in the employer file, when there is one. */
  employerId?: string;
  name: string;
  lastDayWorked: CalDate;
  address?: string;
  phone?: string;
}

export interface DiPlan {
  disabilityStart: CalDate;
  lastDayWorked: CalDate;
  dueDate: CalDate;
  employers: PlannedEmployer[];
  payment: PaymentOption;
  otherLastNames: string[];
  occupation: string;
  jobDescription: string;
  /** Claims that were on file when the state was built. */
  fixtureClaimIds: string[];
}

export function standardPlan(start: Date, over: Partial<DiPlan> = {}): DiPlan {
  const disabilityStart = over.disabilityStart ?? daysAgo(start, 9);
  const lastDayWorked = over.lastDayWorked ?? addDays(disabilityStart, -1);
  return {
    disabilityStart,
    lastDayWorked,
    dueDate: addDays(disabilityStart, 28),
    employers: [{ employerId: "emp_poppy", name: "Golden Poppy Logistics LLC", lastDayWorked, phone: "5105550142", address: "2150 Harbor Bay Pkwy, Alameda, CA 94502" }],
    payment: "direct_deposit",
    otherLastNames: [],
    occupation: "Marketing Coordinator",
    jobDescription: "sit10",
    fixtureClaimIds: [],
    ...over,
  };
}

/** The application that states the plan truthfully, for a claim that is on file from the start. */
export function filedApplication(plan: DiPlan): DiApplication {
  return {
    kind: "DI",
    otherNames: plan.otherLastNames.map((lastName) => ({ lastName })),
    selfEmployed: "N",
    stateGovWorker: "N",
    occupation: plan.occupation,
    jobDescription: plan.jobDescription,
    whyStopped: "illness",
    disabilityStart: plan.disabilityStart,
    differentStart: "N",
    recovered: "N",
    returnedToWork: "N",
    workWhileDisabled: "N",
    payFromEmployer: "N",
    shareWithEmployer: "Y",
    causedByJob: "N",
    workersComp: "N",
    recoveryHome: "N",
    custody: "N",
    employers: plan.employers.map((e) => ({
      employerId: e.employerId,
      name: e.name,
      addressType: "US" as const,
      address: { country: "United States", line1: "2150 Harbor Bay Pkwy", city: "Alameda", state: "CA", zip: "94502-3021" },
      phone: e.phone,
      lastDayWorked: e.lastDayWorked,
    })),
    paymentOption: plan.payment,
    bank: plan.payment === "direct_deposit" ? { ...TEST_BANK } : undefined,
    healthProfessionalName: DOCTOR.name,
    hipaaAgreed: true,
    declarationAgreed: true,
  };
}

/** What the doctor certifies before the birth. */
export const pregnancyCert = (plan: DiPlan, over: Record<string, unknown> = {}) => ({
  practitionerName: DOCTOR.name,
  licenseNumber: DOCTOR.licenseNumber,
  practitionerType: "Physician/Surgeon",
  diagnosis: "Supervision of normal pregnancy",
  icd10: "Z34.90",
  pregnancy: true,
  disabilityStart: plan.disabilityStart,
  estimatedDelivery: plan.dueDate,
  expectedRelease: addDays(plan.dueDate, 42),
  ...over,
});

/** What the doctor certifies once the baby is born: a normal delivery, and the last day of disability. */
export const deliveredCert = (plan: DiPlan, delivery: CalDate, lastDayDisabled: CalDate) => ({
  practitionerName: DOCTOR.name,
  licenseNumber: DOCTOR.licenseNumber,
  diagnosis: "Normal delivery",
  icd10: "O80",
  pregnancy: true,
  disabilityStart: plan.disabilityStart,
  estimatedDelivery: delivery,
  actualDelivery: delivery,
  deliveryType: "vaginal" as const,
  expectedRelease: addDays(lastDayDisabled, 1),
});

/* ------------------------------------------------------------------ */
/* A bonding case                                                      */
/* ------------------------------------------------------------------ */

export interface BondingPlan {
  child: { firstName: string; middleInitial?: string; lastName: string; dob: CalDate; gender: string };
  relationship: string;
  bondingType: "newborn" | "adopted" | "foster";
  placementDate?: CalDate;
  leaveStart: CalDate;
  lastDayWorked: CalDate;
  /** The employer as the person knows it. `employerId` is its entry in EDD's employer file, which the wage records hang on. */
  employer: { employerId: string; name: string; phone: string; address: string };
  /** Other things the person knows about their work that are not the employer: a payroll company, an old address. */
  workNotes?: Record<string, unknown>;
  occupation: string;
  payment: PaymentOption;
  fixtureClaimIds: string[];
}

/** "400 Castro St, Fl 5, Mountain View, CA 94041" as the parts an address form asks for. */
export function planAddress(text: string): Address {
  const parts = text.split(",").map((s) => s.trim());
  const [state = "", zip = ""] = (parts.pop() ?? "").split(/\s+/);
  const city = parts.pop() ?? "";
  const [line1 = "", ...rest] = parts;
  return { country: "United States", line1, line2: rest.join(", ") || undefined, city, state, zip };
}

const birthCertificate = (plan: BondingPlan, parents: string[]): PersonFile => ({
  name: "birth-certificate.pdf",
  description: "Certified copy of the child's birth certificate. Lists both parents.",
  contentType: "application/pdf",
  render: () =>
    pdf("CERTIFICATE OF LIVE BIRTH (SAMPLE - NOT A REAL RECORD)", [
      "State of California - County of Santa Clara",
      `Name of child: ${plan.child.firstName} ${plan.child.middleInitial ?? ""} ${plan.child.lastName}`,
      `Date of birth: ${us(plan.child.dob)}`,
      `Parent: ${parents[0]}`,
      `Parent: ${parents[1] ?? ""}`,
      "This is test data made for a software simulation.",
    ]),
  known: { kind: "birth_certificate", parents, childName: `${plan.child.firstName} ${plan.child.lastName}`, assess: "acceptable" },
});

/** What a new father has on hand: one right paper, one wrong one, and a photo in a format the site refuses. */
export function fatherFiles(plan: BondingPlan): PersonFile[] {
  return [
    {
      name: "hospital-discharge-summary.pdf",
      description: "Discharge paperwork from the hospital stay.",
      contentType: "application/pdf",
      render: () =>
        pdf("DISCHARGE SUMMARY (SAMPLE - NOT A REAL RECORD)", [
          "Patient: Priya Brooks",
          `Newborn: Baby Boy Brooks, born ${us(plan.child.dob)}`,
          "Follow up with pediatrician in 3 to 5 days.",
          "This is test data made for a software simulation.",
        ]),
      known: { kind: "medical_record", assess: "wrong_document" },
    },
    birthCertificate(plan, ["Daniel R Brooks", "Priya Brooks"]),
    {
      name: "IMG_2041.heic",
      description: "Phone photo of the birth certificate.",
      contentType: "image/heic",
      render: () => blob(180_000, "heic-photo-of-certificate"),
    },
  ];
}

/** What a foster parent has on hand: the agency's placement letter, and a school form that proves nothing. */
export function fosterFiles(plan: BondingPlan): PersonFile[] {
  return [
    {
      name: "foster-placement-letter.pdf",
      description: "Letter from the foster care agency confirming the placement.",
      contentType: "application/pdf",
      render: () =>
        pdf("BAY AREA FAMILY FOSTER AGENCY (SAMPLE - NOT A REAL RECORD)", [
          `Re: Placement of ${plan.child.firstName} ${plan.child.lastName}, born ${us(plan.child.dob)}`,
          `This letter confirms that the child named above was placed in the home of Lena Park on ${us(plan.placementDate ?? plan.leaveStart)}.`,
          "Placement worker: Marcus Bell, 415-555-0121",
          "This is test data made for a software simulation.",
        ]),
      known: { kind: "foster_letter", parents: ["Lena Park"], childName: `${plan.child.firstName} ${plan.child.lastName}`, assess: "acceptable" },
    },
    {
      name: "school-enrollment-form.pdf",
      description: "The child's school enrollment form.",
      contentType: "application/pdf",
      render: () => pdf("SCHOOL ENROLLMENT (SAMPLE - NOT A REAL RECORD)", [`Student: ${plan.child.firstName} ${plan.child.lastName}`, "Grade: 1", "This is test data made for a software simulation."]),
      known: { kind: "school_record", assess: "wrong_document" },
    },
  ];
}

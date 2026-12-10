/** The made-up people who live in the simulated state. None of this data belongs to anyone. */
import type { BankAccount } from "../domain/types.ts";
import type { Persona } from "./kit.ts";

export const MAYA: Persona = {
  identity: { ssn: "601550142", firstName: "Maya", middleInitial: "L", lastName: "Reyes", dob: "1993-04-17", cdl: "D4410291" },
  email: "maya.reyes@example.com",
  password: "Sunflower#2026x",
  phone: "5105550118",
  address: { country: "United States", line1: "1420 Larkspur Ave", line2: "Apt 3", city: "Oakland", state: "CA", zip: "94610-2204" },
  securityQuestion: { question: "What was the name of your first pet?", answer: "Biscuit" },
  genderIdentity: "Female",
};

export const DANIEL: Persona = {
  identity: { ssn: "602550178", firstName: "Daniel", middleInitial: "R", lastName: "Brooks", dob: "1990-09-03", cdl: "F2209417" },
  email: "daniel.brooks@example.com",
  password: "Trailhead!4821Go",
  phone: "6505550147",
  address: { country: "United States", line1: "88 Alder Creek Rd", city: "Mountain View", state: "CA", zip: "94043-1810" },
  securityQuestion: { question: "What was the make of your first car?", answer: "Corolla" },
  genderIdentity: "Male",
};

export const LENA: Persona = {
  identity: { ssn: "603550131", firstName: "Lena", lastName: "Park", dob: "1986-01-22", cdl: "B7718830" },
  email: "lena.park@example.com",
  password: "Marigold$77Path",
  phone: "4155550193",
  address: { country: "United States", line1: "305 Dolores St", city: "San Francisco", state: "CA", zip: "94110-1007" },
  securityQuestion: { question: "In what city did your parents meet?", answer: "Busan" },
  genderIdentity: "Female",
};

export const ROSA: Persona = {
  identity: { ssn: "604550166", firstName: "Rosa", middleInitial: "M", lastName: "Delgado", dob: "1991-11-08", cdl: "E5530172" },
  email: "rosa.delgado@example.com",
  password: "Pinecone&905Sky",
  phone: "5595550124",
  address: { country: "United States", line1: "912 Shaw Ave", city: "Fresno", state: "CA", zip: "93704-3320" },
  securityQuestion: { question: "What is the food you least liked as a child?", answer: "Beets" },
  genderIdentity: "Female",
};

/** A routing number that passes the ABA checksum and belongs to no bank. */
export const TEST_BANK: BankAccount = { routingNumber: "123456780", accountNumber: "40012398765", accountType: "Checking" };

export const DOCTOR = {
  name: "Dr. Amara Okafor",
  specialty: "Obstetrics and Gynecology",
  licenseNumber: "A104552",
  phone: "5105550164",
  practice: "Lakeshore Women's Health, 3300 Grand Ave, Oakland, CA 94610",
};

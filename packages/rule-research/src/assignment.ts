/**
 * What one research session is asked to find.
 *
 * Two kinds of assignment:
 *
 * - **Recheck.** Every figure the rule pack holds is asked for again, by its
 *   label and unit only. The session is not told the value we hold. What it
 *   finds is then compared with the pack by code, so a match means two
 *   separate readings agree, and a mismatch is something for a person.
 * - **Discover.** Questions the pack does not answer yet: what the law does
 *   and why (principles), and figures of programs the pack does not cover.
 *
 * An assignment names places to start, not places to stay. Which page can be
 * relied on is the model's call, and it has to say why (see `prompt.ts`).
 */
import type { IsoDate, RulePack, Unit } from "@claire/leave-rules";

export interface Question {
  /** Names the answer: a figure's id in the pack, or a new id, jurisdiction first. */
  id: string;
  kind: "figure" | "principle";
  /** What to find, in plain words. */
  ask: string;
  unit?: Unit;
}

export interface Assignment {
  id: string;
  kind: "recheck" | "discover";
  title: string;
  /** A sentence or two on the ground to cover. */
  brief: string;
  questions: Question[];
  /** Addresses to begin at. */
  seeds: string[];
}

export const CALIFORNIA_SEEDS = {
  edd: ["https://edd.ca.gov/en/disability/", "https://edd.ca.gov/en/disability/paid-family-leave/"],
  law: ["https://leginfo.legislature.ca.gov/faces/codes.xhtml", "https://govt.westlaw.com/calregs/"],
  jobProtection: ["https://calcivilrights.ca.gov/family-medical-pregnancy-leave/"],
  federal: ["https://www.dol.gov/agencies/whd/fmla", "https://www.ecfr.gov/current/title-29/part-825"],
};

/**
 * Hosts where a person signs in to EDD or files a claim. Research reads what
 * is public and has no business there, so its browser is told not to open
 * them at all.
 */
export const EDD_SIGN_IN_HOSTS = ["myedd.edd.ca.gov", "sdio.edd.ca.gov", "icam.edd.ca.gov", "portal.edd.ca.gov", "eddservices.edd.ca.gov"];

const chunks = <T>(items: T[], size: number): T[][] => Array.from({ length: Math.ceil(items.length / size) }, (_, i) => items.slice(i * size, (i + 1) * size));

/** Ask for every figure of a pack again, a few to a session, with the values left out. */
export function recheckAssignments(pack: RulePack, options: { seeds?: string[]; perSession?: number } = {}): Assignment[] {
  const questions: Question[] = pack.params.map((param) => ({ id: param.id, kind: "figure", ask: param.label, unit: param.unit }));
  return chunks(questions, options.perSession ?? 6).map((batch, index) => ({
    id: `recheck-${pack.id}-${index + 1}`,
    kind: "recheck",
    title: `Figures of ${pack.name}, part ${index + 1}`,
    brief: "Find each figure below as the law or the agency states it today. You are not told what value to expect. Find what the source says.",
    questions: batch,
    seeds: options.seeds ?? [...CALIFORNIA_SEEDS.edd, ...CALIFORNIA_SEEDS.law],
  }));
}

const principle = (id: string, ask: string): Question => ({ id, kind: "principle", ask });
const figure = (id: string, ask: string, unit: Unit): Question => ({ id, kind: "figure", ask, unit });

/**
 * What to learn about a California parent's leave beyond the figures the pack
 * holds: the law under the two EDD programs, the job protection laws, and how
 * the two meet. Pay and job protection are separate laws run by separate
 * agencies, and most mistakes come from treating them as one.
 */
export const CALIFORNIA_TOPICS: Assignment[] = [
  {
    id: "discover-us-ca-sdi-basis",
    kind: "discover",
    title: "The law under Disability Insurance and Paid Family Leave",
    brief: "California pays part of a worker's wages during pregnancy disability (Disability Insurance) and while bonding with a new child (Paid Family Leave). Find what the law itself says these programs are.",
    questions: [
      principle("us-ca.di.what-it-is", "What Disability Insurance is: which law creates it, who runs it, and what it pays for."),
      principle("us-ca.di.who-pays", "Who funds Disability Insurance and Paid Family Leave: where the money comes from."),
      principle("us-ca.di.pregnancy", "How the law treats pregnancy as a disability: what counts, and who certifies it."),
      principle("us-ca.pfl.what-it-is", "What Paid Family Leave is: which law creates it, and what a person may take it for."),
      principle("us-ca.pfl.job-protection", "Whether Paid Family Leave itself protects a person's job."),
      figure("us-ca.pfl.bonding-window-months", "Months after a child's birth or placement within which Paid Family Leave for bonding must be taken", "months"),
    ],
    seeds: [...CALIFORNIA_SEEDS.edd, ...CALIFORNIA_SEEDS.law],
  },
  {
    id: "discover-us-ca-job-protection",
    kind: "discover",
    title: "Job protection for a California parent",
    brief: "Separate laws from the pay programs decide whether a worker's job is held for them: Pregnancy Disability Leave and the California Family Rights Act in California, and the Family and Medical Leave Act in federal law. Find what each gives and who it covers.",
    questions: [
      principle("us-ca.pdl.what-it-protects", "What Pregnancy Disability Leave gives a worker, which law creates it, and which agency enforces it."),
      figure("us-ca.pdl.max-months", "Most months of Pregnancy Disability Leave a worker may take for one pregnancy", "months"),
      figure("us-ca.pdl.employer-min-employees", "Fewest employees an employer must have for Pregnancy Disability Leave to apply", "count"),
      principle("us-ca.cfra.what-it-protects", "What the California Family Rights Act gives a new parent, and which law creates it."),
      figure("us-ca.cfra.max-workweeks", "Most workweeks of California Family Rights Act leave in a 12-month period", "weeks"),
      figure("us-ca.cfra.employer-min-employees", "Fewest employees an employer must have for the California Family Rights Act to apply", "count"),
      figure("us-ca.cfra.min-hours-worked", "Hours a worker must have worked in the past 12 months to be eligible for California Family Rights Act leave", "count"),
      principle("us-ca.cfra.with-pdl", "How Pregnancy Disability Leave and California Family Rights Act leave fit together for one pregnancy: whether one uses up the other."),
      figure("us-fed.fmla.max-workweeks", "Most workweeks of Family and Medical Leave Act leave in a 12-month period for the birth of a child", "weeks"),
      figure("us-fed.fmla.employer-min-employees", "Fewest employees a private employer must have for the Family and Medical Leave Act to apply", "count"),
      principle("us-ca.leave.pay-and-job-are-separate", "How the pay programs and the job protection laws relate: whether getting one means having the other."),
    ],
    seeds: [...CALIFORNIA_SEEDS.jobProtection, ...CALIFORNIA_SEEDS.law, ...CALIFORNIA_SEEDS.federal],
  },
];

/** The message that opens a research session. */
export function assignmentMessage(assignment: Assignment, today: IsoDate): string {
  const line = (q: Question): string => `- [${q.id}] (${q.kind}${q.unit ? `, in ${q.unit}` : ""}) ${q.ask}`;
  return [
    `Today is ${today}.`,
    `Assignment: ${assignment.title}\n${assignment.brief}`,
    `What to find:\n${assignment.questions.map(line).join("\n")}`,
    "For each one, record a finding with `answers` set to the id in square brackets. One you cannot support from an official page goes in `notFound` when you finish, with what you tried.",
    assignment.kind === "recheck"
      ? "Keep to these questions. Other figures are asked for in other sessions."
      : "If you come on something else a person filing these claims should know, and an official page states it, record it too, with no `answers`.",
    `Good places to start:\n${assignment.seeds.map((url) => `- ${url}`).join("\n")}`,
  ].join("\n\n");
}

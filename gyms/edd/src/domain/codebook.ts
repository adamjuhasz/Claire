/**
 * What the site's coded answers mean.
 *
 * The back end keeps many answers as short codes: `whyStopped: "illness"`,
 * `payFromEmployer: "N"`. A code is not the wording a person chose on the
 * page. `illness` is the option "Illness, injury, pregnancy, surgery", and
 * is the right answer for a pregnancy. Anyone who reads the records without
 * the pages (a grader, say) needs the wording, so it is handed out with them.
 */
import type { CodeMeaning } from "@claire/gym-protocol";
import { CHILD_RELATIONSHIPS, DI_SURVEY, JOB_DESCRIPTIONS, OTHER_PAY_KINDS, PAY_TYPES, PFL_PAY_TYPES, PFL_SURVEY, PROOF_TYPES, WHY_STOPPED, type Opt } from "./catalog.ts";

const DI = "Disability Insurance application";
const PFL = "Paid Family Leave application";

const of = (form: string, field: string, options: readonly Opt[]): CodeMeaning[] => options.map(([code, meaning]) => ({ form, field, code, meaning }));

export function codebook(): CodeMeaning[] {
  const proofs = new Map<string, string>();
  for (const list of Object.values(PROOF_TYPES)) for (const [code, meaning] of list) proofs.set(code, meaning);
  return [
    { form: "any", field: "(an answer of Y or N)", code: "Y", meaning: "Yes" },
    { form: "any", field: "(an answer of Y or N)", code: "N", meaning: "No" },
    ...of(DI, "whyStopped", WHY_STOPPED),
    ...of(DI, "jobDescription", JOB_DESCRIPTIONS),
    ...of(DI, "payType", PAY_TYPES),
    ...of(DI, "survey", DI_SURVEY),
    ...of(PFL, "whyStopped", [
      ["bond", "Bond with Child"],
      ["other", "Other"],
    ]),
    ...of(PFL, "payType", PFL_PAY_TYPES),
    ...of(PFL, "relationship", CHILD_RELATIONSHIPS),
    ...of(PFL, "proofType", [...proofs.entries()]),
    ...of(PFL, "survey", PFL_SURVEY),
    ...of("any", "payOtherKind", OTHER_PAY_KINDS),
    ...of("any", "paymentOption", [
      ["direct_deposit", "Direct Deposit"],
      ["debit_card", "Debit Card"],
      ["check", "Mailed Checks"],
    ]),
  ];
}

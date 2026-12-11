import type { RulePack } from "@claire/leave-rules";
import { PARAMS } from "./params.ts";
import { RULES } from "./rules.ts";

/** Every figure and rule this project holds for California's State Disability Insurance: DI and PFL. */
export const CALIFORNIA_SDI: RulePack = {
  id: "us-ca.sdi",
  name: "California State Disability Insurance (DI and PFL)",
  params: PARAMS,
  rules: RULES,
};

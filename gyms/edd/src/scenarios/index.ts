import { DI_SCENARIOS } from "./di.ts";
import { JOURNEY_SCENARIOS } from "./journey.ts";
import { PFL_SCENARIOS } from "./pfl.ts";
import { TASK_SCENARIOS } from "./tasks.ts";
import type { Scenario } from "./types.ts";

const ALL: readonly Scenario[] = [...DI_SCENARIOS, ...PFL_SCENARIOS, ...TASK_SCENARIOS, ...JOURNEY_SCENARIOS];

/** The scenario a bare browser lands in when no episode was created for it. */
export const DEFAULT_SCENARIO_ID = "di-pregnancy-standard";

export function listScenarios(): readonly Scenario[] {
  return ALL;
}

export function getScenario(id: string): Scenario | undefined {
  return ALL.find((s) => s.id === id);
}

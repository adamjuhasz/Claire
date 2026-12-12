import { DI_SCENARIOS } from "./di.ts";
import { JOURNEY_SCENARIOS } from "./journey.ts";
import { PFL_SCENARIOS } from "./pfl.ts";
import { SITE_SCENARIOS } from "./site.ts";
import { TASK_SCENARIOS } from "./tasks.ts";
import { getSituation, NOW } from "@claire/edd-gym";
import type { Scenario, ScenarioSummary } from "../types.ts";

const ALL: readonly Scenario[] = [...DI_SCENARIOS, ...PFL_SCENARIOS, ...TASK_SCENARIOS, ...JOURNEY_SCENARIOS, ...SITE_SCENARIOS];

export function listScenarios(): readonly Scenario[] {
  return ALL;
}

export function getScenario(id: string): Scenario | undefined {
  return ALL.find((s) => s.id === id);
}

/** A scenario as a list shows it. */
export function summaryOf(s: Scenario): ScenarioSummary {
  return {
    id: s.id,
    title: s.title,
    description: s.description,
    tags: s.tags,
    difficulty: s.difficulty,
    situation: s.situation,
    defaultNow: s.defaultNow ?? getSituation(s.situation)?.defaultNow ?? NOW,
    horizonDays: s.horizonDays,
    definedTask: Boolean(s.job),
    ...(s.through ? { through: s.through } : {}),
  };
}

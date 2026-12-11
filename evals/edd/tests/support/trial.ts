/**
 * One scenario in a gym in this process, with a form-driving browser bound to
 * it. The test holds the gym's own episode (`ep`), so it can move the clock
 * and look at the records directly; the scenario's functions get the eval's
 * view of it (`view`), as they would over the control API.
 */
import { startTrialFrom, type Trial as SiteTrial, type TrialOptions } from "@claire/edd-gym/testing";
import type { AgentMessage } from "@claire/gym-protocol";
import { getScenario, gradeEpisode, prepare, viewOf, type EvalEpisode, type EvalSeed, type GradeResult, type Scenario, type TaskRun } from "../../src/index.ts";

export interface Trial extends SiteTrial {
  scenario: Scenario;
  view: EvalEpisode;
}

/** `from`: begin where an earlier trial of the scenario stood. */
export async function startTrial(scenarioId: string, options: TrialOptions & { from?: EvalSeed } = {}): Promise<Trial> {
  const scenario = getScenario(scenarioId);
  if (!scenario) throw new Error(`no scenario named "${scenarioId}"`);
  const prepared = prepare(scenario, { seed: options.seed, now: options.now, from: options.from });
  const site = await startTrialFrom(
    { state: prepared.state, notes: prepared.key, files: prepared.files },
    { faults: { ...scenario.faults, ...options.faults }, now: prepared.now.toISOString(), seed: prepared.seed, random: prepared.random },
  );
  return { ...site, scenario, view: viewOf(prepared, site.ep) };
}

/** Run the scenario's checks over the trial as it stands. */
export function gradeTrial(t: Trial, finalAnswer = "", messages: AgentMessage[] = [], task?: TaskRun): GradeResult {
  t.ep.runDueJobs();
  return gradeEpisode(t.scenario, t.view, { finalAnswer, messages, task }, t.ep.id);
}

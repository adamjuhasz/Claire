/**
 * The loop eval: scenarios for a loop step of the EDD process, a scripted
 * world to run them in, and their fixed checks.
 *
 * It tries the model that runs a step, not the browser. The site is a script,
 * so a run costs a few model turns and no browser session. `apps/trial-runner`
 * supplies the model and a judge (`pnpm loops`).
 */
export { describeLoopBrief, describeLoopTrial } from "./digest.ts";
export { choices, entries, getLoopScenario, gradeLoopTrial, LOOP_SCENARIOS, saidAndAsked, stepOutcome, tasksRun } from "./scenarios.ts";
export { LOOP_FACTS, LOOP_START, runLoopScenario, type LoopRunOptions } from "./world.ts";
export type { LoopCheck, LoopGrade, LoopScenario, LoopScriptEvent, LoopTimelineEntry, LoopTrial, Reply } from "./types.ts";

/**
 * A seed for everything a process keeps outside the site: the engine's runs
 * and what is known about the person.
 *
 * An eval's seed has two parts. The starting state says where things stand
 * when the trial begins. The number drives whatever would otherwise be made
 * up at random, so two trials of one seed begin and proceed alike. The site
 * has both already (its records, and the number behind its made-up numbers
 * and timings). This is the same for the two modules that hold state beside
 * it:
 *
 * - the workflow engine: `engine` is a state to begin from, and `number`
 *   makes its event ids repeat;
 * - the knowledge store: `knowledge` is the records and noted facts to begin
 *   with. Its ids come from what a record holds, so it needs no number.
 *
 * The rules hold no state: they follow the clock, which the site's seed sets.
 * A model's own sampling cannot be seeded from here.
 */
import type { Knowledge, KnowledgeSeed } from "@claire/knowledge";
import { seededIds, type EngineSeed, type WorkflowEngine } from "@claire/workflow";

export interface ProcessSeed {
  /** Drives what the engine would otherwise make up at random: the id of an event that came without one. */
  number?: number;
  /** The engine's state to begin from, as `snapshotProcess` or `engine.snapshot()` gave it. Without it the engine begins empty. */
  engine?: EngineSeed;
  /** Records, and facts noted from them, to put in the knowledge store before anything runs. */
  knowledge?: KnowledgeSeed;
}

/** The part of a seed the engine takes, as options for `new WorkflowEngine`. Call `recover()` on an engine that was given a state. */
export function engineSeedOptions(seed: ProcessSeed | undefined): { seed?: EngineSeed; ids?: () => string } {
  return { seed: seed?.engine, ids: seed?.number === undefined ? undefined : seededIds(seed.number) };
}

/** Where a process stands, as a seed another can begin from. Take it when the engine is at rest. */
export async function snapshotProcess(engine: WorkflowEngine, knowledge: Knowledge): Promise<Required<Pick<ProcessSeed, "engine" | "knowledge">>> {
  return { engine: await engine.snapshot(), knowledge: knowledge.snapshot() };
}

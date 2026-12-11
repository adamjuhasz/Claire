/**
 * A loop step: a durable agent loop inside a workflow.
 *
 * A process is an ordered set of steps. Most are plain workflow code. A loop
 * step is for the stretch where code cannot list what will happen: a person
 * writes something no branch covers, a notice arrives that nobody has seen.
 * There a model takes turns:
 *
 * 1. Something wakes the step: a signal, a timer.
 * 2. The model is shown the step, its goal, the case facts, and the record of
 *    the step so far.
 * 3. It picks one of eight tools: `read_rule`, `look_up`, `note_fact`,
 *    `run_task`, `tell`, `ask`, `wait`, `finish`.
 * 4. The loop checks the choice, carries it out, writes down the result, and
 *    gives the model its next turn, until it picks `wait` or `finish`.
 *
 * The model's turn is an activity. Its choice goes into the run's history
 * like any other result, so a replay reads the choice back and never asks the
 * model again. Everything the choice sets off (a browser task, a question to
 * a person) goes through `ctx` too, and is as durable as the rest of the
 * workflow.
 *
 * What stays in code, whatever the model picks:
 *
 * - The tools are fixed, and the step says what each may reach: which rules,
 *   which tasks, which ways to end, and what is known about the person
 *   (`look_up` reads it, `note_fact` adds to it).
 * - A date or an amount the model passes on must be one the step has seen: in
 *   the case facts, in what a person wrote, in a rule's answer or in a task's
 *   report. A value the model typed by itself is turned down.
 * - A task marked as a filing takes no value that rests only on a rule answer
 *   too weak to file on.
 * - An ending may have a condition, checked here. And when the record already
 *   shows how the step ended, it ends without a turn.
 * - The step has a budget in turns and an end time.
 *
 * Nothing here knows which model takes the turn, or what the process is
 * about. Whoever runs the engine supplies the turn as an activity; the
 * process supplies the step.
 */
import { ActivityError, type ActivityOptions, type WorkflowContext } from "./types.ts";
import { sayValue, type ValueReader } from "./values.ts";

export const LOOP_TOOLS = ["read_rule", "look_up", "note_fact", "run_task", "tell", "ask", "wait", "finish"] as const;
export type LoopToolName = (typeof LOOP_TOOLS)[number];

/** One of the tools, as the model is offered it: a name, what it is for, and a JSON schema of its arguments. */
export interface LoopToolSpec {
  name: LoopToolName;
  description: string;
  parameters: Record<string, unknown>;
}

/** One line of a step's record. The model sees the record on every turn. */
export type LoopEntry =
  | { type: "wake"; at: string; by: "signal" | "timer"; name: string; data?: unknown }
  | { type: "choice"; at: string; turn: number; tool: string; args: Record<string, unknown>; why?: string }
  | { type: "result"; at: string; tool: string; result: unknown }
  | { type: "refused"; at: string; tool: string; reason: string };

/** What the turn activity gets: all a model needs to pick its next tool. */
export interface LoopTurnRequest {
  step: {
    name: string;
    goal: string;
    enteredAt: string;
    /** This turn's number, from 1. */
    turn: number;
    turnsLeft: number;
    /** Turns left before the event at hand is taken from the model. */
    turnsLeftForThisEvent: number;
    endsAt: string;
  };
  now: string;
  /** The case as it stands. */
  facts: unknown;
  /** The ways the step may end. */
  outcomes: Array<{ id: string; when: string }>;
  tools: LoopToolSpec[];
  /** What happened in this step so far, oldest first. */
  record: LoopEntry[];
  /** Older lines left out of `record` to keep it short. */
  dropped: number;
}

/** What the turn activity gives back: the tool the model picked. */
export interface LoopChoice {
  tool: string;
  args?: Record<string, unknown>;
  /** The model's reason, in a sentence. */
  why?: string;
}

/** The activity a loop step needs. A process adds this to its own activities. */
export type LoopActivities = {
  "agent.turn": (input: LoopTurnRequest) => LoopChoice;
};

/** Throw this from a rule, a task, `tell` or `ask` to turn the model's choice down. The model is told the reason and picks again. */
export class Refused extends Error {
  constructor(reason: string) {
    super(reason);
    this.name = "Refused";
  }
}

/** A rule the step may read. */
export interface LoopRule {
  about: string;
  /** The facts it needs: name to what it is. */
  needs?: Record<string, string>;
  /** `filing` says whether the answer is good enough to put in a filing. */
  read(facts: Record<string, unknown>): { answer: unknown; filing: boolean };
}

/** Something the step may have another engine do: a browser task, for one. */
export interface LoopTask {
  about: string;
  /** Its arguments: name to what it is. */
  args?: Record<string, string>;
  /** It sends something to the agency. Its values must stand at filing level. */
  filing?: boolean;
  /** Do it, and give back what the model should see of the result. */
  run(args: Record<string, unknown>): Promise<unknown>;
}

/**
 * What is known about the person, as the step may reach it: primary records
 * (what they wrote, their mail, their documents) and the facts derived from
 * them. The loop does not know how it is kept.
 */
export interface LoopKnowledge {
  /** Read one record in full, or one fact with its sources and what it held before. Throw `Refused` when there is no such thing. */
  lookUp(what: { record?: string; fact?: string }): Promise<unknown>;
  /** Facts the model may add when a record states them. Left out, the step only reads. */
  note?: {
    /** The facts it may note: key to what it is. */
    keys: Record<string, string>;
    /** Keep the fact, tied to the record and the words it was read from. Throw `Refused` when the record does not carry it. */
    put(fact: { key: string; value: unknown; record: string; quote: string }): Promise<unknown>;
  };
}

export interface LoopTimer {
  name: string;
  /** When it is due, in milliseconds. */
  at: number;
  /** What the model is told when it fires. */
  note?: string;
  /** Called when it wakes the step. It must move the timer on, or it fires again at once. */
  fired(): void;
}

export interface LoopStep<O extends string = string> {
  name: string;
  /** What the step is there to get done, for the model. */
  goal: string;
  /** The ways the step may end. `allowed` returns true, or the reason this ending is not open now. */
  outcomes: Record<O, { when: string; allowed?: () => true | string }>;
  /** The ending the record already shows, if any. Checked before every turn; the step then ends without one. */
  settled?: () => O | undefined;
  /** The case as it stands, for the model. Leave out what it has no use for: passwords, account numbers. */
  facts: () => unknown | Promise<unknown>;
  rules?: Record<string, LoopRule>;
  knowledge?: LoopKnowledge;
  tasks?: Record<string, LoopTask>;
  tell?: { kinds: readonly string[]; send(kind: string, text: string): Promise<unknown> };
  /** `put` gives the answer, or `undefined` when none came in time. With the id of the record the answer was kept as, the model can cite it. */
  ask?: { audiences: readonly string[]; put(audience: string, question: string): Promise<string | { answer: string; record?: string } | undefined> };
  /** The signals that wake the step. */
  signals: readonly string[];
  /**
   * What the model is shown of a signal. Return `undefined` for one that needs
   * no turn. Default: its payload. It may do work of its own first, such as
   * keeping what arrived as a record; when what it returns has a `record` id,
   * the values in it are known as coming from that record.
   */
  onSignal?: (name: string, payload: unknown, at: string) => unknown | Promise<unknown>;
  /** The step's own timers, as they stand now. */
  timers?: () => LoopTimer[];
  budget: {
    /** Turns for the whole step. */
    turns: number;
    /** Turns for one wake-up. */
    turnsPerWake: number;
    /** The step ends at this time whatever state it is in, in milliseconds. */
    until: number;
    /** The longest the model may ask to wait before it is woken to look again, in days. Default 30. */
    maxCheckBackDays?: number;
  };
  /** Reads the values to check out of a piece of data. Without it nothing is checked. */
  values?: ValueReader;
  /** The activity that takes a turn. Default `agent.turn`. */
  turnActivity?: string;
  /** How many lines of the record the model is shown. Default 60. */
  recordLimit?: number;
}

export interface LoopEnd<O extends string = string> {
  /**
   * One of the step's own outcomes, or:
   * - `out_of_turns`: the budget in turns ran out;
   * - `out_of_time`: the step's end time came;
   * - `no_turn`: the turn activity failed for good.
   */
  outcome: O | "out_of_turns" | "out_of_time" | "no_turn";
  why: string;
  turns: number;
  /** The wake-up that was being handled when the step ended without settling it. */
  unhandled?: Extract<LoopEntry, { type: "wake" }>;
  record: LoopEntry[];
}

/** The part of a workflow's context a loop step uses. Any `WorkflowContext` whose activities include the turn fits. */
export interface LoopContext extends Pick<WorkflowContext, "now" | "waitFor" | "log" | "step"> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  activity(name: any, input: any, options?: ActivityOptions): Promise<any>;
}

/** What a step has seen, and whether each value is good enough to file on. */
export class Evidence {
  private readonly seen = new Map<string, { sources: Set<string>; filing: boolean }>();

  note(source: string, values: Iterable<string>, filing = true): void {
    for (const value of values) {
      const known = this.seen.get(value) ?? { sources: new Set<string>(), filing: false };
      known.sources.add(source);
      known.filing ||= filing;
      this.seen.set(value, known);
    }
  }

  has(value: string): boolean {
    return this.seen.has(value);
  }

  goodForFiling(value: string): boolean {
    return this.seen.get(value)?.filing ?? false;
  }

  sources(value: string): string[] {
    return [...(this.seen.get(value)?.sources ?? [])];
  }
}

const isRecord = (value: unknown): value is Record<string, unknown> => value !== null && typeof value === "object" && !Array.isArray(value);
const words = (value: unknown): string | undefined => (typeof value === "string" && value.trim() ? value.trim() : undefined);
const WHY = { type: "string", description: "Your reason, in one sentence." };

const listed = (items: Array<[id: string, about: string, takes: Record<string, string> | undefined]>): string =>
  items
    .map(([id, about, takes]) => {
      const fields = Object.entries(takes ?? {});
      return `- ${id}: ${about}${fields.length ? ` Takes: ${fields.map(([name, what]) => `${name} (${what})`).join("; ")}.` : ""}`;
    })
    .join("\n");

/** The tools a step offers the model. A tool the step gives nothing to reach is left out. */
export function loopTools(step: LoopStep): LoopToolSpec[] {
  const tools: LoopToolSpec[] = [];
  const object = (properties: Record<string, unknown>, required: string[]): Record<string, unknown> => ({ type: "object", properties: { ...properties, why: WHY }, required: [...required, "why"], additionalProperties: false });
  if (step.rules && Object.keys(step.rules).length) {
    tools.push({
      name: "read_rule",
      description: `Look up what a rule says for given facts. Use it for every date, deadline or amount: do not work one out yourself. The rules you may read:\n${listed(Object.entries(step.rules).map(([id, rule]) => [id, rule.about, rule.needs]))}`,
      parameters: object({ rule: { type: "string", enum: Object.keys(step.rules) }, facts: { type: "object", description: "The facts the rule takes, under the names listed for it. Dates as YYYY-MM-DD." } }, ["rule", "facts"]),
    });
  }
  if (step.knowledge) {
    tools.push({
      name: "look_up",
      description: "Read what is known about the person. Give `record` to read one record in full (a message, a piece of mail, a document, a notice), by its id from the list of records. Give `fact` to read one fact with the records it rests on and what it held before. What woke you is already shown in full: look up only what you have not been shown.",
      parameters: object({ record: { type: "string", description: "A record's id." }, fact: { type: "string", description: "A fact's key." } }, []),
    });
    if (step.knowledge.note && Object.keys(step.knowledge.note.keys).length) {
      tools.push({
        name: "note_fact",
        description: `Add a fact about the person that a record states, so it is known from now on. Give the record's id and the exact words in it that state the fact. Only what the record says: never what is likely. The facts you may note:\n${listed(Object.entries(step.knowledge.note.keys).map(([key, what]) => [key, what, undefined]))}`,
        parameters: object({ key: { type: "string", enum: Object.keys(step.knowledge.note.keys) }, value: { description: "The fact's value. A date as YYYY-MM-DD." }, record: { type: "string", description: "The id of the record that states it." }, quote: { type: "string", description: "The words in that record, copied exactly." } }, ["key", "value", "record", "quote"]),
      });
    }
  }
  if (step.tasks && Object.keys(step.tasks).length) {
    tools.push({
      name: "run_task",
      description: `Have a task done and get its report. The tasks you may run:\n${listed(Object.entries(step.tasks).map(([id, task]) => [id, task.about, task.args]))}`,
      parameters: object({ task: { type: "string", enum: Object.keys(step.tasks) }, args: { type: "object", description: "The task's arguments, under the names listed for it. Empty when it takes none." } }, ["task"]),
    });
  }
  if (step.tell) {
    tools.push({
      name: "tell",
      description: "Send the person a message. Plain words, no more than they need. A date or a dollar amount in it must be one you were given or a rule answered.",
      parameters: object({ kind: { type: "string", enum: [...step.tell.kinds], description: "What the message is about." }, text: { type: "string" } }, ["kind", "text"]),
    });
  }
  if (step.ask) {
    tools.push({
      name: "ask",
      description: "Ask someone a question and wait for the answer. Ask for a fact itself (the exact date, the amount): a yes or no does not give you a value you may use.",
      parameters: object({ audience: { type: "string", enum: [...step.ask.audiences] }, question: { type: "string" } }, ["audience", "question"]),
    });
  }
  tools.push({
    name: "wait",
    description: "You are done for now. The step sleeps until the next event or timer wakes it.",
    parameters: object({ checkBackInDays: { type: "integer", minimum: 1, maximum: step.budget.maxCheckBackDays ?? 30, description: "Wake you after this many days even when nothing happens. Leave out to wait for the next event." } }, []),
  });
  tools.push({
    name: "finish",
    description: "End this step. Only when one of its outcomes holds.",
    parameters: object({ outcome: { type: "string", enum: Object.keys(step.outcomes) } }, ["outcome"]),
  });
  return tools;
}

/**
 * Run a loop step to its end. Call it from workflow code, where the step
 * belongs in the process, and act on the outcome it returns.
 */
export async function runLoopStep<O extends string>(ctx: LoopContext, step: LoopStep<O>): Promise<LoopEnd<O>> {
  const turnActivity = step.turnActivity ?? "agent.turn";
  const read: ValueReader = step.values ?? (() => []);
  const limit = step.recordLimit ?? 60;
  const DAY = 86_400_000;
  const enteredAt = ctx.now().toISOString();
  const iso = (): string => ctx.now().toISOString();
  const record: LoopEntry[] = [];
  const evidence = new Evidence();
  const tools = loopTools(step as LoopStep);
  const outcomes = Object.entries(step.outcomes as Record<string, { when: string }>).map(([id, outcome]) => ({ id, when: outcome.when }));
  let turns = 0;
  let checkBackAt: number | undefined;

  ctx.step(step.name, 0);

  const end = (outcome: LoopEnd<O>["outcome"], why: string, unhandled?: LoopEnd<O>["unhandled"]): LoopEnd<O> => {
    ctx.log(`${step.name}: ended ${outcome}`, { why, turns });
    return { outcome, why, turns, unhandled, record };
  };

  /** The reason a piece of what the model wrote cannot be passed on, if there is one. */
  const notKnown = (thing: unknown, filing: boolean): string | undefined => {
    const claims = read(thing, ctx.now(), "claim");
    const made = claims.filter((value) => !evidence.has(value));
    if (made.length) return `You gave ${made.map(sayValue).join(" and ")}, which is not in the facts, in what anyone wrote, in a rule's answer or in a task's report. Read a rule for it or ask for it; do not work a value out yourself.`;
    const weak = filing ? claims.filter((value) => !evidence.goodForFiling(value)) : [];
    if (weak.length) return `${weak.map(sayValue).join(" and ")} rests only on a rule answer that is not good enough to file on. A person has to check it first.`;
    return undefined;
  };

  for (;;) {
    const before = step.settled?.();
    if (before !== undefined) return end(before, "The record shows it.");

    const timers = step.timers?.() ?? [];
    const wakeAt = Math.min(step.budget.until, checkBackAt ?? Infinity, ...timers.map((timer) => timer.at));
    const next = await ctx.waitFor(step.signals, { until: new Date(wakeAt) });
    const now = ctx.now().getTime();
    let wake: Extract<LoopEntry, { type: "wake" }>;
    // A signal can wait while the step is on a question or a task. What it says is read as of when it came, so that
    // "yesterday" in it is the day before it came and not the day before the step got to it.
    const cameAt = next.kind === "timeout" ? ctx.now() : new Date(next.at);
    if (next.kind === "timeout") {
      if (now >= step.budget.until) return end("out_of_time", "The step's time is up.");
      const due = timers.filter((timer) => timer.at <= now).sort((a, b) => a.at - b.at)[0];
      if (due) {
        due.fired();
        wake = { type: "wake", at: iso(), by: "timer", name: due.name, data: due.note };
      } else if (checkBackAt !== undefined && now >= checkBackAt) {
        wake = { type: "wake", at: iso(), by: "timer", name: "check_back", data: "You asked to be woken now." };
      } else continue;
    } else {
      const shown = step.onSignal ? await step.onSignal(next.name, next.payload, next.at) : next.payload;
      if (shown === undefined) continue;
      wake = { type: "wake", at: iso(), by: "signal", name: next.name, data: shown };
    }
    checkBackAt = undefined;
    record.push(wake);
    // The whole record goes into the run's log, line by line, so the step can be read back from the run alone.
    ctx.log(`${step.name}: woke`, { by: wake.by, name: wake.name, data: wake.data });
    const kept = isRecord(wake.data) ? words(wake.data.record) : undefined;
    evidence.note(kept ? `record:${kept}` : `wake:${wake.name}`, read(wake.data, cameAt, "evidence"));

    turn: for (let n = 0; ; n++) {
      const settled = step.settled?.();
      if (settled !== undefined) return end(settled, "The record shows it.");
      // A question or a task can outlast the step's time, and a signal can be waiting when it runs out. No turn is taken past it.
      if (ctx.now().getTime() >= step.budget.until) return end("out_of_time", "The step's time is up.", wake);
      if (turns >= step.budget.turns) return end("out_of_turns", `The step used all ${turns} of its turns.`, wake);
      if (n >= step.budget.turnsPerWake) return end("out_of_turns", `${n} turns on one event did not settle it.`, wake);
      turns += 1;
      ctx.step(step.name, turns);

      const facts = await step.facts();
      evidence.note("facts", read(facts, ctx.now(), "evidence"));
      const request: LoopTurnRequest = {
        step: { name: step.name, goal: step.goal, enteredAt, turn: turns, turnsLeft: step.budget.turns - turns, turnsLeftForThisEvent: step.budget.turnsPerWake - n - 1, endsAt: new Date(step.budget.until).toISOString() },
        now: iso(),
        facts,
        outcomes,
        tools,
        record: record.slice(-limit),
        dropped: Math.max(0, record.length - limit),
      };
      let choice: LoopChoice;
      try {
        choice = (await ctx.activity(turnActivity, request, { retries: 2, backoffMs: 60_000 })) as LoopChoice;
      } catch (error) {
        if (!(error instanceof ActivityError)) throw error;
        return end("no_turn", `No turn could be taken: ${error.message}`, wake);
      }

      const tool = words(choice?.tool) ?? "";
      const { why: argWhy, ...args } = isRecord(choice?.args) ? choice.args : {};
      const why = words(choice?.why) ?? words(argWhy);
      record.push({ type: "choice", at: iso(), turn: turns, tool, args, why });
      ctx.log(`${step.name} turn ${turns}: ${tool || "no tool"}`, { args, why });
      const result = (value: unknown): void => {
        record.push({ type: "result", at: iso(), tool, result: value });
        ctx.log(`${step.name} turn ${turns}: result`, { tool, result: value });
      };

      try {
        switch (tool) {
          case "read_rule": {
            const id = words(args.rule) ?? "";
            const rule = step.rules?.[id];
            if (!rule) throw new Refused(`"${id}" is not a rule this step may read.`);
            const given = isRecord(args.facts) ? args.facts : {};
            const made = notKnown(given, false);
            if (made) throw new Refused(made);
            let got: { answer: unknown; filing: boolean };
            try {
              got = rule.read(given);
            } catch (error) {
              if (error instanceof Refused) throw error;
              throw new Refused(`The rule could not be read with those facts: ${error instanceof Error ? error.message : String(error)}`);
            }
            // An answer is no better than what went into it: a value that rests only on a weak rule answer makes this answer weak too.
            const weakIn = read(given, ctx.now(), "claim").filter((value) => !evidence.goodForFiling(value));
            evidence.note(`rule:${id}`, read(got.answer, ctx.now(), "evidence"), got.filing && weakIn.length === 0);
            result(weakIn.length && got.filing && isRecord(got.answer) ? { ...got.answer, notForFiling: `${weakIn.map(sayValue).join(" and ")} rests only on a rule answer that is not good enough to file on, so this answer is not either.` } : got.answer);
            break;
          }
          case "look_up": {
            if (!step.knowledge) throw new Refused("This step has nothing to look up.");
            const record = words(args.record);
            const fact = words(args.fact);
            if (!record && !fact) throw new Refused("Give the id of a record, or the key of a fact.");
            const found = await step.knowledge.lookUp({ record, fact });
            // A record says what it said on its own day: "yesterday" in a message read a week later is still the day before the message.
            const saidAt = isRecord(found) && typeof found.at === "string" && !Number.isNaN(Date.parse(found.at)) ? new Date(found.at) : ctx.now();
            evidence.note(record ? `record:${record}` : `fact:${fact}`, read(found, saidAt, "evidence"));
            result(found);
            break;
          }
          case "note_fact": {
            const note = step.knowledge?.note;
            if (!note) throw new Refused("This step cannot add facts.");
            const key = words(args.key) ?? "";
            const record = words(args.record);
            const quote = words(args.quote);
            if (!(key in note.keys)) throw new Refused(`"${key}" is not a fact this step may note. Use one of: ${Object.keys(note.keys).join(", ")}.`);
            if (args.value === undefined || args.value === null || args.value === "") throw new Refused("The fact has no value.");
            if (!record || !quote) throw new Refused("Give the id of the record that states the fact, and the words in it.");
            const made = notKnown(args.value, false);
            if (made) throw new Refused(made);
            result(await note.put({ key, value: args.value, record, quote }));
            break;
          }
          case "run_task": {
            const id = words(args.task) ?? "";
            const task = step.tasks?.[id];
            if (!task) throw new Refused(`"${id}" is not a task this step may run.`);
            const given = isRecord(args.args) ? args.args : {};
            const made = notKnown(given, task.filing ?? false);
            if (made) throw new Refused(made);
            const report = await task.run(given);
            evidence.note(`task:${id}`, read(report, ctx.now(), "evidence"));
            result(report);
            break;
          }
          case "tell": {
            if (!step.tell) throw new Refused("This step cannot send messages.");
            const kind = words(args.kind) ?? "";
            const text = words(args.text);
            if (!step.tell.kinds.includes(kind)) throw new Refused(`"${kind}" is not a kind of message this step sends. Use one of: ${step.tell.kinds.join(", ")}.`);
            if (!text) throw new Refused("The message has no text.");
            const made = notKnown(text, false);
            if (made) throw new Refused(made);
            await step.tell.send(kind, text);
            result("Sent.");
            break;
          }
          case "ask": {
            if (!step.ask) throw new Refused("This step cannot ask questions.");
            const audience = words(args.audience) ?? "";
            const question = words(args.question);
            if (!step.ask.audiences.includes(audience)) throw new Refused(`"${audience}" is not someone this step may ask. Use one of: ${step.ask.audiences.join(", ")}.`);
            if (!question) throw new Refused("The question has no text.");
            const got = await step.ask.put(audience, question);
            const answer = typeof got === "string" ? got : got?.answer;
            const kept = typeof got === "object" ? got.record : undefined;
            if (answer !== undefined) evidence.note(kept ? `record:${kept}` : `answer:${audience}`, read(answer, ctx.now(), "evidence"));
            result(answer === undefined ? { answered: false, note: "No answer came in time." } : { answered: true, answer, ...(kept ? { record: kept } : {}) });
            break;
          }
          case "wait": {
            const days = Number(args.checkBackInDays);
            if (args.checkBackInDays !== undefined && (!Number.isInteger(days) || days < 1 || days > (step.budget.maxCheckBackDays ?? 30)))
              throw new Refused(`checkBackInDays must be a whole number from 1 to ${step.budget.maxCheckBackDays ?? 30}.`);
            if (args.checkBackInDays !== undefined) checkBackAt = ctx.now().getTime() + days * DAY;
            break turn;
          }
          case "finish": {
            const id = words(args.outcome) ?? "";
            const outcome = (step.outcomes as Record<string, { allowed?: () => true | string }>)[id];
            if (!outcome) throw new Refused(`"${id}" is not a way this step ends. Use one of: ${Object.keys(step.outcomes).join(", ")}.`);
            const allowed = outcome.allowed?.() ?? true;
            if (allowed !== true) throw new Refused(allowed);
            return end(id as O, why ?? "The model ended the step.");
          }
          default:
            throw new Refused(tool ? `"${tool}" is not one of your tools. Use one of: ${tools.map((spec) => spec.name).join(", ")}.` : `You picked no tool. Use one of: ${tools.map((spec) => spec.name).join(", ")}.`);
        }
      } catch (error) {
        if (!(error instanceof Refused)) throw error;
        record.push({ type: "refused", at: iso(), tool, reason: error.message });
        ctx.log(`${step.name} turn ${turns}: refused`, { tool, reason: error.message });
      }
    }
  }
}

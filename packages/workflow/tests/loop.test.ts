import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { datesAndAmounts, defineWorkflow, loopTools, NonRetryableError, Refused, runLoopStep, WorkflowEngine, type LoopActivities, type LoopChoice, type LoopEnd, type LoopStep, type LoopTurnRequest } from "../src/index.ts";

const START = Date.parse("2026-10-27T16:30:00.000Z"); // 9:30 in California
const DAY = 86_400_000;
const read = datesAndAmounts("America/Los_Angeles");
const at = new Date(START);

describe("reading dates and amounts", () => {
  it("reads a date however it is written, as one form", () => {
    for (const text of ["2026-10-26", "10/26/2026", "10/26/26", "October 26, 2026", "Oct. 26 2026", "26 October 2026", "the 26th of October, 2026"]) expect(read(text, at, "evidence")).toEqual(["date:2026-10-26"]);
  });

  it("takes a timestamp as the day it was where the person is", () => {
    expect(read("2026-10-27T03:00:00.000Z", at, "evidence")).toEqual(["date:2026-10-26"]);
  });

  it("works out a date with no year, and words like yesterday, from when it was said", () => {
    expect(read("She was born yesterday", at, "evidence")).toEqual(["date:2026-10-26"]);
    expect(read("born this morning", at, "evidence")).toEqual(["date:2026-10-27"]);
    expect(read("on October 26", at, "evidence")).toEqual(["date:2026-10-26"]);
    expect(read("on 10/26", at, "evidence")).toEqual(["date:2026-10-26"]);
    // The nearest such day: in January, "December 30" was last month.
    expect(read("December 30", new Date("2027-01-05T18:00:00Z"), "evidence")).toEqual(["date:2026-12-30"]);
  });

  it("reads a claim narrowly: no relative words, no bare fractions", () => {
    expect(read("I will check yesterday's mail; half is 1/2", at, "claim")).toEqual([]);
    // A short date is a date in a claim too. What reads as a fraction is let be, unless a word says it is a day.
    expect(read("Benefits start on 12/31.", at, "claim")).toEqual(["date:2026-12-31"]);
    expect(read("Your first payment covers 10/12 to 10/18.", at, "claim").sort()).toEqual(["date:2026-10-12", "date:2026-10-18"]);
    expect(read("That is 2/3 of your pay, about 3/4 of the top rate, for 6/8 weeks.", at, "claim")).toEqual([]);
    expect(read("The form is due by 1/2.", at, "claim")).toEqual(["date:2027-01-02"]);
    expect(read("Your claim pays $1,620.00 a week from October 5.", at, "claim").sort()).toEqual(["amount:1620", "date:2026-10-05"]);
  });

  it("reads through a record, and counts a number in it as an amount it has seen", () => {
    expect(read({ notice: { weeklyBenefitAmount: 1620, claimStartDate: "2026-10-05" }, list: ["$50"] }, at, "evidence").sort()).toEqual(["amount:1620", "amount:50", "date:2026-10-05"]);
    // In what a person wrote a plain number may be an amount; in what the model writes only "$" marks one, or a number given as a number.
    expect(read("I earned 12,000 last quarter", at, "evidence")).toEqual(["amount:12000"]);
    expect(read("I will look again in 14 days", at, "claim")).toEqual([]);
    expect(read({ highestQuarterWages: 12000 }, at, "claim")).toEqual(["amount:12000"]);
  });
});

type Acts = LoopActivities & { "task.run": (input: { kind: string; args: unknown }) => unknown; say: (input: { kind: string; text: string }) => string };
type Script = (request: LoopTurnRequest) => LoopChoice;

interface Case {
  /** Set by a task, read by `settled`. */
  decided?: "approved" | "denied";
  timerAt?: number;
}

function harness(options: { store?: string; script: Script; step?: (base: LoopStep<"approved" | "denied" | "needs_person">, state: Case, ctx: { now(): Date }) => Partial<LoopStep<"approved" | "denied" | "needs_person">> }) {
  let now = START;
  const turns: LoopTurnRequest[] = [];
  const tasks: Array<{ kind: string; args: unknown }> = [];
  const said: Array<{ kind: string; text: string }> = [];
  const engine = new WorkflowEngine({
    store: options.store ?? ":memory:",
    clock: { now: () => new Date(now) },
    activities: {
      "agent.turn": (request: LoopTurnRequest) => {
        turns.push(request);
        return options.script(request);
      },
      "task.run": (input: { kind: string; args: unknown }) => {
        tasks.push(input);
        return input.kind === "read_inbox" ? { status: "read", messages: [{ subject: "Notice of Computation", weeklyBenefitAmount: 1620, claimStartDate: "2026-10-05" }] } : { status: "reported" };
      },
      say: (input: { kind: string; text: string }) => {
        said.push(input);
        return "ok";
      },
    },
  });
  engine.register(
    defineWorkflow<{ leaveStart: string }, LoopEnd, Acts>({
      name: "case",
      signals: { "person.wrote": "user_message", "mail.came": "mail" },
      async run(ctx, input) {
        const state: Case = {};
        ctx.step("file");
        const base: LoopStep<"approved" | "denied" | "needs_person"> = {
          name: "await-decision",
          goal: "Follow the claim until the agency decides it.",
          outcomes: {
            approved: { when: "The agency approved the claim.", allowed: () => state.decided === "approved" || "The record does not show an approval. Read the Inbox first." },
            denied: { when: "The agency denied the claim.", allowed: () => state.decided === "denied" || "The record does not show a denial." },
            needs_person: { when: "You cannot go on without a person who runs the service." },
          },
          settled: () => state.decided,
          facts: () => ({ leave: { firstDayUnableToWork: input.leaveStart }, decided: state.decided ?? "not yet" }),
          rules: {
            "first-payable-day": { about: "The first day benefits are paid for.", needs: { disabilityStart: "the first day unable to work" }, read: (facts) => ({ answer: { firstPayableDay: "2026-10-12", given: facts }, filing: true }) },
            "wage-guess": { about: "A guess at the wage.", read: () => ({ answer: { weekly: "$900" }, filing: false }) },
          },
          tasks: {
            read_inbox: {
              about: "Read what is new in the Inbox.",
              run: async () => {
                const report = (await ctx.activity("task.run", { kind: "read_inbox", args: {} })) as { messages: unknown[] };
                return report;
              },
            },
            mark_approved: { about: "Test only: note the approval.", run: async () => ((state.decided = "approved"), "noted") },
            report_delivery: { about: "Tell the agency the baby was born.", args: { deliveryDate: "the date of birth, YYYY-MM-DD" }, filing: true, run: (args) => ctx.activity("task.run", { kind: "report_delivery", args }) as Promise<unknown> },
            report_wage: { about: "Send the agency a wage.", args: { weekly: "the weekly wage" }, filing: true, run: (args) => ctx.activity("task.run", { kind: "report_wage", args }) as Promise<unknown> },
            always_no: {
              about: "A task that turns everything down.",
              run: async () => {
                throw new Refused("Not now.");
              },
            },
          },
          tell: { kinds: ["status"], send: (kind, text) => ctx.activity("say", { kind, text }) },
          ask: { audiences: ["person"], put: (_audience, question) => ctx.askHuman<string>({ kind: "missing_fact", question }, { forMs: 5 * DAY }) },
          signals: ["user_message", "mail"],
          budget: { turns: 12, turnsPerWake: 5, until: ctx.now().getTime() + 100 * DAY },
          values: read,
        };
        return runLoopStep(ctx, { ...base, ...options.step?.(base, state, ctx) });
      },
    }),
  );
  const advanceTo = async (until: number): Promise<void> => {
    for (;;) {
      await engine.idle();
      const next = engine.nextWakeAt()?.getTime();
      if (next === undefined || next > until) break;
      now = Math.max(next, now);
      await engine.tick();
    }
    now = Math.max(until, now);
    await engine.tick();
    await engine.idle();
  };
  const start = async (): Promise<void> => {
    await engine.start("case", { subject: "maya", input: { leaveStart: "10/05/2026" } });
    await engine.idle();
  };
  const signal = async (type: "person.wrote" | "mail.came", payload: unknown): Promise<void> => {
    await engine.ingest({ type, subject: "maya", payload });
    await engine.idle();
  };
  const result = (): LoopEnd => engine.run("case:maya")!.result as LoopEnd;
  const refusals = (): string[] => turns.at(-1)!.record.flatMap((entry) => (entry.type === "refused" ? [entry.reason] : []));
  return { engine, turns, tasks, said, advanceTo, start, signal, result, refusals, now: () => now };
}

/** Plays a list of choices in order, then waits. */
const inOrder = (...choices: LoopChoice[]): Script => {
  let n = 0;
  return () => choices[n++] ?? { tool: "wait" };
};

describe("a step mark", () => {
  it("is kept on the run, written to the history once, and cleared by a restart", async () => {
    const engine = new WorkflowEngine({ store: ":memory:", clock: { now: () => new Date(START) }, activities: { noop: () => "done" } });
    engine.register(
      defineWorkflow<null, string, { noop: (input: null) => string }>({
        name: "steps",
        async run(ctx) {
          ctx.step("first");
          await ctx.activity("noop", null);
          ctx.step("second");
          await ctx.waitFor(["go"]);
          ctx.step("second", 1);
          await ctx.activity("noop", null);
          return "over";
        },
      }),
    );
    await engine.start("steps", { subject: "u", input: null });
    await engine.idle();
    expect(engine.run("steps:u")!.step).toEqual({ name: "second", enteredAt: new Date(START).toISOString(), turn: 0 });
    await engine.signal("steps:u", "go");
    await engine.idle();
    expect(engine.run("steps:u")!.status).toBe("completed");
    expect(engine.run("steps:u")!.step).toMatchObject({ name: "second", turn: 1 });
    // The function ran from the top several times; each mark is in the history once.
    expect(engine.history("steps:u").flatMap((event) => (event.type === "step" ? [`${String(event.data.name)}:${String(event.data.turn)}`] : []))).toEqual(["first:0", "second:0", "second:1"]);
    await engine.restart("steps:u");
    await engine.idle();
    expect(engine.run("steps:u")!.step).toMatchObject({ name: "second", turn: 0 });
    await engine.close();
  });
});

describe("a loop step", () => {
  it("offers only the tools the step gives something to reach", () => {
    const h = harness({ script: inOrder() });
    void h;
    const tools = loopTools({ name: "s", goal: "g", outcomes: { done: { when: "It is done." } }, facts: () => ({}), signals: [], budget: { turns: 1, turnsPerWake: 1, until: 0 }, rules: { r1: { about: "A rule.", needs: { day: "a day" }, read: () => ({ answer: 1, filing: true }) } } });
    expect(tools.map((tool) => tool.name)).toEqual(["read_rule", "wait", "finish"]); // no tasks, nobody to tell or ask
    expect(tools[0]!.description).toContain("- r1: A rule. Takes: day (a day).");
    expect((tools[2]!.parameters.properties as { outcome: { enum: string[] } }).outcome.enum).toEqual(["done"]);
  });

  it("wakes for a signal, gives the model turns until it waits, and ends when the record shows how", async () => {
    const h = harness({
      script: inOrder(
        { tool: "run_task", args: { task: "read_inbox", args: {} }, why: "Mail from the agency." },
        { tool: "read_rule", args: { rule: "first-payable-day", facts: { disabilityStart: "2026-10-05" }, why: "To say when money starts." } },
        { tool: "tell", args: { kind: "status", text: "Your claim pays $1,620.00 a week. Benefits are paid from October 12, 2026." } },
        { tool: "wait" },
        { tool: "run_task", args: { task: "mark_approved" } },
      ),
    });
    await h.start();
    // Nothing woke it yet: no turn was taken.
    expect(h.turns).toHaveLength(0);
    expect(h.engine.run("case:maya")!.step).toMatchObject({ name: "await-decision", turn: 0 });

    await h.signal("mail.came", { subject: "You have a new message" });
    expect(h.turns).toHaveLength(4);
    expect(h.tasks).toEqual([{ kind: "read_inbox", args: {} }]);
    expect(h.said).toEqual([{ kind: "status", text: "Your claim pays $1,620.00 a week. Benefits are paid from October 12, 2026." }]);
    expect(h.engine.run("case:maya")!.step).toMatchObject({ name: "await-decision", turn: 4 });
    expect(h.engine.run("case:maya")!.waiting[0]).toMatchObject({ on: "signal", signals: ["user_message", "mail"] });

    // What the model saw on its first turn: the step, the facts, the wake-up. And by its third, what it had done.
    const first = h.turns[0]!;
    expect(first.step).toMatchObject({ name: "await-decision", goal: "Follow the claim until the agency decides it.", turn: 1, turnsLeft: 11, turnsLeftForThisEvent: 4 });
    expect(first.facts).toEqual({ leave: { firstDayUnableToWork: "10/05/2026" }, decided: "not yet" });
    expect(first.outcomes.map((outcome) => outcome.id)).toEqual(["approved", "denied", "needs_person"]);
    expect(first.record).toEqual([{ type: "wake", at: new Date(START).toISOString(), by: "signal", name: "mail", data: expect.objectContaining({ type: "mail.came", payload: { subject: "You have a new message" } }) }]);
    expect(h.turns[2]!.record.map((entry) => (entry.type === "choice" ? `${entry.tool}` : entry.type))).toEqual(["wake", "run_task", "result", "read_rule", "result"]);
    expect(h.turns[1]!.record[1]).toMatchObject({ type: "choice", turn: 1, tool: "run_task", why: "Mail from the agency." });

    // The next wake-up: a task notes the approval, and the step ends without asking the model again.
    await h.signal("mail.came", { subject: "Another" });
    expect(h.turns).toHaveLength(5);
    expect(h.engine.run("case:maya")!.status).toBe("completed");
    expect(h.result()).toMatchObject({ outcome: "approved", why: "The record shows it.", turns: 5 });
    await h.engine.close();
  });

  it("reads the model's choices back from the history after a restart of the process, and does not ask it again", async () => {
    const store = join(mkdtempSync(join(tmpdir(), "loop-")), "wf.sqlite");
    const script = inOrder({ tool: "run_task", args: { task: "read_inbox" } }, { tool: "wait" }, { tool: "finish", args: { outcome: "needs_person", why: "Out of my depth." } });
    const one = harness({ store, script });
    await one.start();
    await one.signal("mail.came", {});
    expect(one.turns).toHaveLength(2);
    await one.engine.close();

    // A new process on the same file. The run is replayed from the top to where it was.
    const two = harness({ store, script: () => ({ tool: "finish", args: { outcome: "needs_person", why: "Asked again." } }) });
    await two.engine.recover();
    await two.engine.idle();
    expect(two.turns).toHaveLength(0);
    expect(two.tasks).toHaveLength(0);
    expect(two.engine.run("case:maya")!.step).toMatchObject({ name: "await-decision", turn: 2 });
    await two.signal("person.wrote", { text: "Hello?" });
    expect(two.turns).toHaveLength(1);
    expect(two.turns[0]!.step.turn).toBe(3);
    expect(two.turns[0]!.record.filter((entry) => entry.type === "choice").map((entry) => (entry as { tool: string }).tool)).toEqual(["run_task", "wait"]);
    expect(two.result()).toMatchObject({ outcome: "needs_person", why: "Asked again.", turns: 3 });
    await two.engine.close();
  });

  it("turns down a date the model worked out by itself, and takes it once the person gave it", async () => {
    const h = harness({
      script: inOrder(
        { tool: "run_task", args: { task: "report_delivery", args: { deliveryDate: "2026-10-24" } } },
        { tool: "ask", args: { audience: "person", question: "What was the exact date the baby was born?" } },
        { tool: "run_task", args: { task: "report_delivery", args: { deliveryDate: "2026-10-24" } } },
      ),
    });
    await h.start();
    await h.signal("person.wrote", { text: "The baby came on Saturday!" });
    expect(h.tasks).toEqual([]);
    expect(h.turns[1]!.record.at(-1)).toMatchObject({ type: "refused", tool: "run_task" });
    expect((h.turns[1]!.record.at(-1) as { reason: string }).reason).toMatch(/^You gave the date 2026-10-24, which is not in the facts/);
    // The question is open; the answer makes the date one the person gave.
    const open = h.engine.humanRequests({ status: "open" });
    expect(open.map((request) => request.question)).toEqual(["What was the exact date the baby was born?"]);
    await h.engine.answer(open[0]!.id, "October 24");
    await h.engine.idle();
    expect(h.turns[2]!.record.at(-1)).toEqual({ type: "result", at: expect.any(String), tool: "ask", result: { answered: true, answer: "October 24" } });
    expect(h.tasks).toEqual([{ kind: "report_delivery", args: { deliveryDate: "2026-10-24" } }]);
    await h.engine.close();
  });

  it("takes a date the person gave in other words, and one a rule answered", async () => {
    const h = harness({
      script: inOrder(
        { tool: "run_task", args: { task: "report_delivery", args: { deliveryDate: "2026-10-26" } } }, // "yesterday"
        { tool: "tell", args: { kind: "status", text: "Benefits start October 12, 2026." } }, // not read from a rule yet
        { tool: "read_rule", args: { rule: "first-payable-day", facts: { disabilityStart: "2026-10-05" } } },
        { tool: "tell", args: { kind: "status", text: "Benefits start October 12, 2026." } },
      ),
    });
    await h.start();
    await h.signal("person.wrote", { text: "She's here! Born yesterday." });
    expect(h.tasks).toEqual([{ kind: "report_delivery", args: { deliveryDate: "2026-10-26" } }]);
    expect(h.refusals()).toHaveLength(1);
    expect(h.refusals()[0]).toContain("the date 2026-10-12");
    expect(h.said).toEqual([{ kind: "status", text: "Benefits start October 12, 2026." }]);
    await h.engine.close();
  });

  it("reads what a signal says as of when it came, when the step got to it days later", async () => {
    const h = harness({
      script: inOrder(
        { tool: "ask", args: { audience: "person", question: "Which day did you last work?" } }, // never answered: open for five days
        { tool: "wait" },
        { tool: "run_task", args: { task: "report_delivery", args: { deliveryDate: "2026-10-31" } } }, // the day before the step read it
        { tool: "run_task", args: { task: "report_delivery", args: { deliveryDate: "2026-10-28" } } }, // the day before she wrote
      ),
    });
    await h.start();
    await h.signal("person.wrote", { text: "How long does it take?" });
    await h.advanceTo(START + 2 * DAY);
    await h.signal("person.wrote", { text: "She's here! Born yesterday." }); // October 29; the step is on its question
    expect(h.tasks).toEqual([]);
    await h.advanceTo(START + 6 * DAY);
    expect(h.tasks).toEqual([{ kind: "report_delivery", args: { deliveryDate: "2026-10-28" } }]);
    expect(h.refusals().filter((reason) => reason.includes("the date 2026-10-31"))).toHaveLength(1);
    await h.engine.close();
  });

  it("reads a record that is looked up as of the record's own day", async () => {
    const h = harness({
      script: inOrder(
        { tool: "look_up", args: { record: "msg-1" } },
        { tool: "run_task", args: { task: "report_delivery", args: { deliveryDate: "2026-10-26" } } }, // the day before the look-up
        { tool: "run_task", args: { task: "report_delivery", args: { deliveryDate: "2026-10-19" } } }, // the day before she wrote
      ),
      step: () => ({ knowledge: { lookUp: async ({ record }) => ({ id: record, kind: "message", from: "person", at: "2026-10-20T17:00:00.000Z", text: "She's here! Born yesterday." }) } }),
    });
    await h.start();
    await h.signal("person.wrote", { text: "Did you tell EDD about the birth?" });
    expect(h.tasks).toEqual([{ kind: "report_delivery", args: { deliveryDate: "2026-10-19" } }]);
    expect(h.refusals()).toEqual([expect.stringContaining("the date 2026-10-26")]);
    await h.engine.close();
  });

  it("takes no turn after the step's time is up, though a question outlasted it", async () => {
    const h = harness({
      script: inOrder({ tool: "ask", args: { audience: "person", question: "Which day did you last work?" } }, { tool: "tell", args: { kind: "status", text: "Still here." } }),
      // The step has three days. Its question to the person stays open for five.
      step: (base, _state, ctx) => ({ budget: { ...base.budget, until: ctx.now().getTime() + 3 * DAY } }),
    });
    await h.start();
    await h.signal("person.wrote", { text: "How long does it take?" });
    await h.advanceTo(START + 6 * DAY);
    expect(h.result()).toMatchObject({ outcome: "out_of_time", turns: 1, unhandled: { name: "user_message" } });
    expect(h.said).toEqual([]);
    await h.engine.close();
  });

  it("does not let a weak answer pass through a strong rule into a filing", async () => {
    const h = harness({
      script: inOrder(
        { tool: "read_rule", args: { rule: "wage-guess", facts: {} } },
        // The strong rule's answer repeats what it was given. Without care, the guess would come out good for filing.
        { tool: "read_rule", args: { rule: "first-payable-day", facts: { disabilityStart: "2026-10-05", weekly: "$900" } } },
        { tool: "run_task", args: { task: "report_wage", args: { weekly: "$900" } } },
      ),
    });
    await h.start();
    await h.signal("person.wrote", { text: "How much will I get?" });
    expect(h.tasks).toEqual([]);
    expect(h.refusals()).toEqual(["the amount 900 rests only on a rule answer that is not good enough to file on. A person has to check it first."]);
    const answers = h.turns.at(-1)!.record.flatMap((entry) => (entry.type === "result" && entry.tool === "read_rule" ? [entry.result as Record<string, unknown>] : []));
    expect(answers[1]!.notForFiling).toContain("the amount 900 rests only on a rule answer");
    await h.engine.close();
  });

  it("keeps a value that rests only on a weak rule answer out of a filing", async () => {
    const h = harness({
      script: inOrder(
        { tool: "read_rule", args: { rule: "wage-guess", facts: {} } },
        { tool: "tell", args: { kind: "status", text: "My guess is $900 a week." } }, // saying it is fine
        { tool: "run_task", args: { task: "report_wage", args: { weekly: "$900" } } }, // filing it is not
      ),
    });
    await h.start();
    await h.signal("person.wrote", { text: "How much will I get?" });
    expect(h.said).toHaveLength(1);
    expect(h.tasks).toEqual([]);
    expect(h.refusals()).toEqual(["the amount 900 rests only on a rule answer that is not good enough to file on. A person has to check it first."]);
    await h.engine.close();
  });

  it("holds the model to the step's rules, tasks, audiences and endings", async () => {
    const h = harness({
      script: inOrder(
        { tool: "read_rule", args: { rule: "tax-code", facts: {} } },
        { tool: "run_task", args: { task: "file_claim" } },
        { tool: "ask", args: { audience: "governor", question: "Well?" } },
        { tool: "finish", args: { outcome: "approved" } },
        { tool: "browse", args: {} },
      ),
      step: () => ({ budget: { turns: 12, turnsPerWake: 6, until: START + 100 * DAY } }),
    });
    await h.start();
    await h.signal("person.wrote", { text: "Hi" });
    expect(h.refusals()).toEqual([
      '"tax-code" is not a rule this step may read.',
      '"file_claim" is not a task this step may run.',
      '"governor" is not someone this step may ask. Use one of: person.',
      "The record does not show an approval. Read the Inbox first.",
      '"browse" is not one of your tools. Use one of: read_rule, run_task, tell, ask, wait, finish.',
    ]);
    expect(h.tasks).toEqual([]);
    expect(h.engine.run("case:maya")!.status).toBe("running");
    await h.engine.close();
  });

  it("takes an event from a model that does not settle it, and says which", async () => {
    const h = harness({ script: () => ({ tool: "run_task", args: { task: "always_no" } }) });
    await h.start();
    await h.signal("person.wrote", { text: "Please change my dates" });
    expect(h.turns).toHaveLength(5);
    expect(h.result()).toMatchObject({ outcome: "out_of_turns", why: "5 turns on one event did not settle it.", turns: 5, unhandled: { type: "wake", name: "user_message" } });
    await h.engine.close();
  });

  it("ends when its turns or its time run out", async () => {
    const spent = harness({ script: () => ({ tool: "wait" }), step: () => ({ budget: { turns: 2, turnsPerWake: 5, until: START + 100 * DAY } }) });
    await spent.start();
    for (const n of [1, 2, 3]) await spent.signal("person.wrote", { text: `message ${n}` });
    expect(spent.result()).toMatchObject({ outcome: "out_of_turns", why: "The step used all 2 of its turns.", unhandled: { data: { payload: { text: "message 3" } } } });
    await spent.engine.close();

    const late = harness({ script: () => ({ tool: "wait" }) });
    await late.start();
    await late.advanceTo(START + 101 * DAY);
    expect(late.turns).toHaveLength(0);
    expect(late.result()).toMatchObject({ outcome: "out_of_time", turns: 0 });
    await late.engine.close();
  });

  it("wakes for its own timers, and when the model asked to be woken", async () => {
    const h = harness({
      script: inOrder({ tool: "wait", args: { checkBackInDays: 2 } }, { tool: "wait", args: { checkBackInDays: 400 } }, { tool: "wait" }),
      step: (_base, state, ctx) => {
        state.timerAt ??= START + 14 * DAY;
        return { timers: () => [{ name: "decision_due", at: state.timerAt!, note: "No decision in 14 days.", fired: () => (state.timerAt = ctx.now().getTime() + 14 * DAY) }] };
      },
    });
    await h.start();
    await h.advanceTo(START + 15 * DAY);
    expect(h.turns).toHaveLength(1);
    expect(h.turns[0]!.record).toEqual([{ type: "wake", at: new Date(START + 14 * DAY).toISOString(), by: "timer", name: "decision_due", data: "No decision in 14 days." }]);
    // It asked to look again in two days; then asked for too long a wait, and was told so.
    await h.advanceTo(START + 17 * DAY);
    expect(h.turns).toHaveLength(3);
    expect(h.turns[1]!.record.at(-1)).toMatchObject({ type: "wake", by: "timer", name: "check_back", at: new Date(START + 16 * DAY).toISOString() });
    expect(h.refusals()).toEqual(["checkBackInDays must be a whole number from 1 to 30."]);
    // The step's own timer was moved on when it fired, so it comes again a period later.
    await h.advanceTo(START + 29 * DAY);
    expect(h.turns).toHaveLength(4);
    expect(h.turns[3]!.record.at(-1)).toMatchObject({ name: "decision_due", at: new Date(START + 28 * DAY).toISOString() });
    await h.engine.close();
  });

  it("takes no turn for a signal the step says needs none", async () => {
    const h = harness({ script: () => ({ tool: "wait" }), step: () => ({ onSignal: (name, payload) => (name === "mail" ? undefined : { said: ((payload as { payload: { text: string } }).payload).text }) }) });
    await h.start();
    await h.signal("mail.came", { subject: "A receipt" });
    expect(h.turns).toHaveLength(0);
    await h.signal("person.wrote", { text: "Hi" });
    expect(h.turns).toHaveLength(1);
    expect(h.turns[0]!.record[0]).toMatchObject({ type: "wake", name: "user_message", data: { said: "Hi" } });
    await h.engine.close();
  });

  it("lets the model read what is known and note a fact, only through what the step gives it", async () => {
    const records: Record<string, { text: string }> = { "msg-1": { text: "She was born on October 24, 2026. Her name is Lucia." } };
    const noted: unknown[] = [];
    const h = harness({
      script: inOrder(
        { tool: "look_up", args: {} },
        { tool: "look_up", args: { record: "nope" } },
        { tool: "note_fact", args: { key: "baby.dateOfBirth", value: "2026-10-24", record: "msg-1", quote: "born on October 24, 2026" } },
        { tool: "look_up", args: { record: "msg-1" } },
        { tool: "note_fact", args: { key: "baby.weight", value: "7 lbs", record: "msg-1", quote: "x" } },
        { tool: "note_fact", args: { key: "baby.dateOfBirth", value: "2026-10-24", record: "msg-1" } },
        { tool: "note_fact", args: { key: "baby.dateOfBirth", value: "2026-10-24", record: "msg-1", quote: "born on October 24, 2026" } },
        { tool: "note_fact", args: { key: "baby.firstName", value: "Luna", record: "msg-1", quote: "Her name is Luna" } },
      ),
      step: () => ({
        budget: { turns: 12, turnsPerWake: 9, until: START + 100 * DAY },
        knowledge: {
          lookUp: async ({ record }) => {
            const found = record ? records[record] : undefined;
            if (!found) throw new Refused(`There is no record "${record}".`);
            return found;
          },
          note: {
            keys: { "baby.dateOfBirth": "the day the baby was born", "baby.firstName": "the baby's first name" },
            put: async (fact) => {
              if (!records[fact.record]?.text.includes(fact.quote)) throw new Refused("The record does not say that.");
              noted.push(fact);
              return "Noted.";
            },
          },
        },
      }),
    });
    await h.start();
    await h.signal("person.wrote", { text: "Good news" });
    const record = h.turns.at(-1)!.record;
    const after = (n: number) => record.filter((entry) => entry.type === "result" || entry.type === "refused")[n]!;
    expect(h.turns[0]!.tools.map((tool) => tool.name)).toEqual(["read_rule", "look_up", "note_fact", "run_task", "tell", "ask", "wait", "finish"]);
    expect(h.turns[0]!.tools[2]!.description).toContain("- baby.dateOfBirth: the day the baby was born");
    expect(after(0)).toMatchObject({ type: "refused", reason: "Give the id of a record, or the key of a fact." });
    expect(after(1)).toMatchObject({ type: "refused", reason: 'There is no record "nope".' });
    // The date is in no record the model has read yet: it cannot be noted.
    expect((after(2) as { reason: string }).reason).toMatch(/^You gave the date 2026-10-24, which is not in the facts/);
    expect(after(3)).toMatchObject({ type: "result", tool: "look_up", result: { text: "She was born on October 24, 2026. Her name is Lucia." } });
    expect((after(4) as { reason: string }).reason).toMatch(/^"baby.weight" is not a fact this step may note/);
    expect(after(5)).toMatchObject({ type: "refused", reason: "Give the id of the record that states the fact, and the words in it." });
    expect(after(6)).toMatchObject({ type: "result", tool: "note_fact", result: "Noted." });
    // What the store turns down is turned down for the model too.
    expect(after(7)).toMatchObject({ type: "refused", reason: "The record does not say that." });
    // (This test's store is plain code, so a replay calls it again. A real step reaches its store through an activity.)
    expect([...new Set(noted.map((fact) => JSON.stringify(fact)))]).toEqual([JSON.stringify({ key: "baby.dateOfBirth", value: "2026-10-24", record: "msg-1", quote: "born on October 24, 2026" })]);
    await h.engine.close();
  });

  it("offers no way to note a fact when the step only reads, and takes a value read from a record", async () => {
    const h = harness({
      script: inOrder({ tool: "note_fact", args: { key: "k", value: "v", record: "r", quote: "q" } }, { tool: "look_up", args: { fact: "baby.dateOfBirth" } }, { tool: "run_task", args: { task: "report_delivery", args: { deliveryDate: "2026-10-24" } } }),
      step: () => ({ knowledge: { lookUp: async ({ fact }) => ({ key: fact, value: "2026-10-24", sources: [{ record: "msg-1" }] }) } }),
    });
    await h.start();
    await h.signal("person.wrote", { text: "Please tell EDD about the birth" });
    expect(h.turns[0]!.tools.map((tool) => tool.name)).not.toContain("note_fact");
    expect(h.refusals()).toEqual(["This step cannot add facts."]);
    expect(h.tasks).toEqual([{ kind: "report_delivery", args: { deliveryDate: "2026-10-24" } }]);
    await h.engine.close();
  });

  it("ends as no_turn when the model cannot be reached, with the event it was on", async () => {
    const h = harness({
      script: () => {
        throw new NonRetryableError("no model is set up");
      },
    });
    await h.start();
    await h.signal("person.wrote", { text: "Hi" });
    expect(h.engine.run("case:maya")!.status).toBe("completed");
    expect(h.result()).toMatchObject({ outcome: "no_turn", unhandled: { name: "user_message" } });
    expect(h.result().why).toContain("no model is set up");
    await h.engine.close();
  });
});

import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { ActivityError, defineWorkflow, NonRetryableError, WorkflowEngine, type EngineEvent, type WaitResult } from "../src/index.ts";

const START = Date.parse("2026-10-14T16:30:00.000Z");
const HOUR = 3_600_000;
const DAY = 24 * HOUR;

/** A clock the test moves by hand. */
function manualClock(start = START) {
  let now = start;
  return {
    now: () => new Date(now),
    set: (ms: number) => {
      now = ms;
    },
    add: (ms: number) => {
      now += ms;
    },
  };
}

type Acts = {
  double: (n: number) => number;
  greet: (name: string) => string;
  flaky: (input: { failTimes: number }) => string;
  never: (input: null) => string;
  code: (input: null) => string;
};

function harness(options: { store?: string } = {}) {
  const clock = manualClock();
  const seen: EngineEvent[] = [];
  const calls: Record<string, number> = {};
  const engine = new WorkflowEngine({
    store: options.store ?? ":memory:",
    clock,
    onEvent: (event) => seen.push(event),
    activities: {
      double: (n: number) => {
        calls.double = (calls.double ?? 0) + 1;
        return n * 2;
      },
      greet: (name: string) => `hello ${name}`,
      flaky: (input: { failTimes: number }) => {
        calls.flaky = (calls.flaky ?? 0) + 1;
        if (calls.flaky <= input.failTimes) throw new Error(`boom ${calls.flaky}`);
        return "ok";
      },
      never: () => {
        throw new NonRetryableError("this cannot work");
      },
      code: async (_input: null, ctx) => (await ctx.askHuman<string>({ kind: "sign_in_code", question: "What is the code?" })) ?? "none",
    },
  });
  /** Move the clock to each wake-up in turn, up to `until`. */
  const advanceTo = async (until: number): Promise<void> => {
    for (;;) {
      await engine.idle();
      const next = engine.nextWakeAt()?.getTime();
      if (next === undefined || next > until) break;
      clock.set(Math.max(next, clock.now().getTime()));
      await engine.tick();
    }
    clock.set(until);
    await engine.tick();
    await engine.idle();
  };
  return { engine, clock, seen, calls, advanceTo };
}

describe("a run", () => {
  it("runs activities in order and ends with the function's result", async () => {
    const { engine, calls } = harness();
    engine.register(
      defineWorkflow<{ n: number }, { out: number; said: string }, Acts>({
        name: "sum",
        async run(ctx, input) {
          const twice = await ctx.activity("double", input.n);
          const four = await ctx.activity("double", twice);
          return { out: four, said: await ctx.activity("greet", "Maya") };
        },
      }),
    );
    await engine.start("sum", { subject: "u1", input: { n: 3 } });
    await engine.idle();
    const run = engine.run("sum:u1")!;
    expect(run.status).toBe("completed");
    expect(run.result).toEqual({ out: 12, said: "hello Maya" });
    expect(calls.double).toBe(2); // replay did not run an activity twice
    expect(engine.history("sum:u1").map((e) => e.type)).toEqual(["started", "activity_scheduled", "activity_completed", "activity_scheduled", "activity_completed", "activity_scheduled", "activity_completed", "completed"]);
  });

  it("starting a run that is under way changes nothing", async () => {
    const { engine } = harness();
    engine.register(defineWorkflow<null, string>({ name: "wait", run: async (ctx) => ((await ctx.waitFor(["go"])).kind === "signal" ? "went" : "no") }));
    const first = await engine.start("wait", { subject: "u1", input: null });
    await engine.idle();
    const second = await engine.start("wait", { subject: "u1", input: null });
    expect(second.id).toBe(first.id);
    expect(second.execution).toBe(1);
    expect(engine.history(first.id).filter((e) => e.type === "started")).toHaveLength(1);
  });

  it("runs activities side by side and gets each its own result", async () => {
    const { engine } = harness();
    engine.register(
      defineWorkflow<null, number[], Acts>({
        name: "fan",
        run: (ctx) => Promise.all([1, 2, 3].map((n) => ctx.activity("double", n))),
      }),
    );
    await engine.start("fan", { subject: "u1", input: null });
    await engine.idle();
    expect(engine.run("fan:u1")?.result).toEqual([2, 4, 6]);
  });

  it("writes a log line once, however often the function is replayed", async () => {
    const { engine } = harness();
    engine.register(
      defineWorkflow<null, null, Acts>({
        name: "logs",
        async run(ctx) {
          ctx.log("begin");
          await ctx.activity("double", 1);
          ctx.log("middle", { n: 1 });
          await ctx.activity("double", 2);
          ctx.log("end");
          return null;
        },
      }),
    );
    await engine.start("logs", { subject: "u1", input: null });
    await engine.idle();
    expect(engine.history("logs:u1").filter((e) => e.type === "log").map((e) => e.data.message)).toEqual(["begin", "middle", "end"]);
  });
});

describe("timers", () => {
  it("sleep until the clock gets there", async () => {
    const { engine, clock, advanceTo } = harness();
    engine.register(
      defineWorkflow<null, string[]>({
        name: "nap",
        async run(ctx) {
          const before = ctx.now().toISOString();
          await ctx.sleep(5 * DAY);
          return [before, ctx.now().toISOString()];
        },
      }),
    );
    await engine.start("nap", { subject: "u1", input: null });
    await engine.idle();
    expect(engine.run("nap:u1")?.waiting).toEqual([{ on: "timer", cmd: 1, until: new Date(START + 5 * DAY).toISOString() }]);
    expect(engine.nextWakeAt()?.getTime()).toBe(START + 5 * DAY);
    clock.add(DAY);
    await engine.tick();
    await engine.idle();
    expect(engine.run("nap:u1")?.status).toBe("running");
    await advanceTo(START + 6 * DAY);
    expect(engine.run("nap:u1")?.status).toBe("completed");
    // The workflow's own clock is the time of what happened to it, not the time the code ran.
    expect(engine.run("nap:u1")?.result).toEqual([new Date(START).toISOString(), new Date(START + 5 * DAY).toISOString()]);
    expect(engine.nextWakeAt()).toBeUndefined();
  });

  it("a wait ends at its deadline when no signal comes, and its timer goes when one does", async () => {
    const { engine, advanceTo } = harness();
    engine.register(
      defineWorkflow<null, string[]>({
        name: "watch",
        async run(ctx) {
          const out: string[] = [];
          for (let i = 0; i < 3; i++) {
            const got = await ctx.waitFor(["mail"], { forMs: 7 * DAY });
            out.push(got.kind === "signal" ? `mail:${String(got.payload)}` : "timeout");
          }
          return out;
        },
      }),
    );
    const run = await engine.start("watch", { subject: "u1", input: null });
    await advanceTo(START + 2 * DAY);
    await engine.signal(run.id, "mail", "a");
    await engine.idle();
    // The first wait is over, so its deadline is gone; the second wait has its own, a week from the signal.
    expect(engine.nextWakeAt()?.getTime()).toBe(START + 9 * DAY);
    await advanceTo(START + 30 * DAY);
    expect(engine.run(run.id)?.result).toEqual(["mail:a", "timeout", "timeout"]);
  });
});

describe("signals", () => {
  it("keeps signals that come while the workflow is busy, and hands them out in order", async () => {
    const { engine, advanceTo } = harness();
    engine.register(
      defineWorkflow<null, unknown[]>({
        name: "queue",
        async run(ctx) {
          await ctx.sleep(DAY);
          const got: unknown[] = [];
          for (let i = 0; i < 3; i++) {
            const next = await ctx.waitFor(["a", "b"]);
            if (next.kind === "signal") got.push([next.name, next.payload]);
          }
          return got;
        },
      }),
    );
    const run = await engine.start("queue", { subject: "u1", input: null });
    await engine.idle();
    await engine.signal(run.id, "a", 1);
    await engine.signal(run.id, "b", 2);
    await engine.signal(run.id, "ignored", 0);
    await engine.signal(run.id, "a", 3);
    await advanceTo(START + 2 * DAY);
    expect(engine.run(run.id)?.result).toEqual([
      ["a", 1],
      ["b", 2],
      ["a", 3],
    ]);
  });

  it("replays a race the way it really went", async () => {
    const { engine, clock } = harness();
    let replays = 0;
    engine.register(
      defineWorkflow<null, string>({
        name: "race",
        async run(ctx) {
          replays += 1;
          const first = await Promise.race([ctx.sleep(DAY).then(() => "timer"), ctx.waitFor(["go"]).then(() => "signal")]);
          // More steps, so the race is replayed several times.
          await ctx.sleep(HOUR);
          await ctx.sleep(HOUR);
          return first;
        },
      }),
    );
    const run = await engine.start("race", { subject: "u1", input: null });
    await engine.idle();
    // The signal comes first; the timer fires later. On every replay the signal must still win.
    await engine.signal(run.id, "go");
    await engine.idle();
    for (let i = 0; i < 4; i++) {
      clock.add(DAY);
      await engine.tick();
      await engine.idle();
    }
    expect(engine.run(run.id)?.result).toBe("signal");
    expect(replays).toBeGreaterThan(3);
  });
});

describe("events from outside", () => {
  const intake = defineWorkflow<{ name: string }, string[], Acts>({
    name: "leave",
    startOn: [{ event: "leave.requested", input: (event) => event.payload as { name: string } }],
    signals: { "mail.received": "mail", "user.message": { signal: "user", when: (event) => (event.payload as { text?: string }).text !== "" } },
    async run(ctx, input) {
      const heard: string[] = [await ctx.activity("greet", input.name)];
      for (;;) {
        const next: WaitResult<"mail" | "user"> = await ctx.waitFor(["mail", "user"]);
        if (next.kind !== "signal") continue;
        const payload = (next.payload as { payload: { text?: string; subject?: string } }).payload;
        heard.push(`${next.name}:${payload.text ?? payload.subject}`);
        if (payload.text === "stop") return heard;
      }
    },
  });

  it("an event starts a run, later events reach it as signals, and only for its subject", async () => {
    const { engine } = harness();
    engine.register(intake);
    const started = await engine.ingest({ id: "e1", type: "leave.requested", subject: "maya", payload: { name: "Maya" } });
    expect(started.started).toEqual(["leave:maya"]);
    await engine.idle();
    expect((await engine.ingest({ type: "mail.received", subject: "maya", payload: { subject: "Your code" } })).signalled).toEqual(["leave:maya"]);
    expect((await engine.ingest({ type: "mail.received", subject: "someone-else", payload: { subject: "Not hers" } })).signalled).toEqual([]);
    expect((await engine.ingest({ type: "user.message", subject: "maya", payload: { text: "" } })).signalled).toEqual([]); // the route's own filter
    expect((await engine.ingest({ type: "unknown.type", subject: "maya" })).signalled).toEqual([]);
    await engine.ingest({ type: "user.message", subject: "maya", payload: { text: "stop" } });
    await engine.idle();
    expect(engine.run("leave:maya")?.result).toEqual(["hello Maya", "mail:Your code", "user:stop"]);
    expect(engine.events({ subject: "maya" }).map((e) => e.type)).toEqual(["leave.requested", "mail.received", "user.message", "unknown.type", "user.message"]);
  });

  it("drops an event it has seen before", async () => {
    const { engine } = harness();
    engine.register(intake);
    await engine.ingest({ id: "e1", type: "leave.requested", subject: "maya", payload: { name: "Maya" } });
    await engine.idle();
    const first = await engine.ingest({ id: "m1", type: "mail.received", subject: "maya", payload: { subject: "one" } });
    const again = await engine.ingest({ id: "m1", type: "mail.received", subject: "maya", payload: { subject: "one" } });
    expect(first.duplicate).toBe(false);
    expect(again.duplicate).toBe(true);
    expect(again.signalled).toEqual([]);
    expect(engine.history("leave:maya").filter((e) => e.type === "signal")).toHaveLength(1);
  });

  it("a start event leaves a run under way alone, and begins an ended one again", async () => {
    const { engine } = harness();
    engine.register(intake);
    await engine.ingest({ type: "leave.requested", subject: "maya", payload: { name: "Maya" } });
    await engine.idle();
    const second = await engine.ingest({ type: "leave.requested", subject: "maya", payload: { name: "Maya again" } });
    expect(second.started).toEqual([]);
    expect(second.restarted).toEqual([]);
    await engine.ingest({ type: "user.message", subject: "maya", payload: { text: "stop" } });
    await engine.idle();
    expect(engine.run("leave:maya")?.status).toBe("completed");
    const third = await engine.ingest({ type: "leave.requested", subject: "maya", payload: { name: "Maya once more" } });
    expect(third.restarted).toEqual(["leave:maya"]);
    await engine.idle();
    const run = engine.run("leave:maya")!;
    expect(run.status).toBe("running");
    expect(run.execution).toBe(2);
    expect(run.input).toEqual({ name: "Maya once more" });
    // The first time through is kept.
    expect(engine.history("leave:maya", 1).at(-1)?.type).toBe("completed");
    expect(engine.history("leave:maya").map((e) => e.type)).toEqual(["started", "activity_scheduled", "activity_completed", "wait_started"]);
  });

  it("an event can restart a run that is under way, when the trigger says so", async () => {
    const { engine } = harness();
    engine.register(
      defineWorkflow<{ n: number }, number>({
        name: "redo",
        startOn: [{ event: "plan.changed", input: (event) => event.payload as { n: number }, ifRunning: "restart" }],
        async run(ctx, input) {
          await ctx.waitFor(["never"]);
          return input.n;
        },
      }),
    );
    await engine.ingest({ type: "plan.changed", subject: "u1", payload: { n: 1 } });
    await engine.idle();
    const again = await engine.ingest({ type: "plan.changed", subject: "u1", payload: { n: 2 } });
    expect(again.restarted).toEqual(["redo:u1"]);
    await engine.idle();
    expect(engine.run("redo:u1")).toMatchObject({ status: "running", execution: 2, input: { n: 2 } });
  });
});

describe("activities that fail", () => {
  it("are tried again after a wait that doubles", async () => {
    const { engine, calls, seen, advanceTo } = harness();
    engine.register(defineWorkflow<null, string, Acts>({ name: "retry", run: (ctx) => ctx.activity("flaky", { failTimes: 2 }, { retries: 3, backoffMs: 10 * 60_000 }) }));
    await engine.start("retry", { subject: "u1", input: null });
    await engine.idle();
    expect(calls.flaky).toBe(1);
    expect(engine.nextWakeAt()?.getTime()).toBe(START + 10 * 60_000);
    await advanceTo(START + 10 * 60_000);
    expect(calls.flaky).toBe(2);
    expect(engine.nextWakeAt()?.getTime()).toBe(START + 30 * 60_000);
    await advanceTo(START + HOUR);
    expect(calls.flaky).toBe(3);
    expect(engine.run("retry:u1")?.result).toBe("ok");
    expect(seen.filter((e) => e.type === "activity.retry")).toHaveLength(2);
  });

  it("fail the run when attempts run out, unless the workflow catches it", async () => {
    const { engine, advanceTo } = harness();
    engine.register(defineWorkflow<null, string, Acts>({ name: "strict", run: (ctx) => ctx.activity("flaky", { failTimes: 99 }, { retries: 1, backoffMs: 1000 }) }));
    engine.register(
      defineWorkflow<null, string, Acts>({
        name: "careful",
        async run(ctx) {
          try {
            return await ctx.activity("never", null);
          } catch (error) {
            return error instanceof ActivityError ? `caught after ${error.attempts}: ${error.message}` : "other";
          }
        },
      }),
    );
    await engine.start("strict", { subject: "u1", input: null });
    await engine.start("careful", { subject: "u1", input: null });
    await advanceTo(START + HOUR);
    expect(engine.run("strict:u1")).toMatchObject({ status: "failed", error: "ActivityError: boom 2" });
    // An activity that says not to try again is not tried again.
    expect(engine.run("careful:u1")?.result).toBe("caught after 1: NonRetryableError: this cannot work");
  });

  it("a failed run is picked up from the failed activity, by hand or by an event", async () => {
    const { engine, calls, advanceTo } = harness();
    engine.register(
      defineWorkflow<null, string, Acts>({
        name: "fixable",
        retryOn: ["site.back"],
        async run(ctx) {
          const n = await ctx.activity("double", 2);
          return `${n} ${await ctx.activity("flaky", { failTimes: 1 }, { retries: 0 })}`;
        },
      }),
    );
    await engine.start("fixable", { subject: "u1", input: null });
    await advanceTo(START + HOUR);
    expect(engine.run("fixable:u1")?.status).toBe("failed");
    const result = await engine.ingest({ type: "site.back", subject: "u1" });
    expect(result.retried).toEqual(["fixable:u1"]);
    await engine.idle();
    expect(engine.run("fixable:u1")).toMatchObject({ status: "completed", result: "4 ok", execution: 1 });
    expect(calls.double).toBe(1); // the part that worked was not done again
    expect(engine.history("fixable:u1").map((e) => e.type)).not.toContain("failed");
  });
});

describe("questions for a person", () => {
  it("pause a workflow until someone answers", async () => {
    const { engine, seen } = harness();
    engine.register(
      defineWorkflow<null, string>({
        name: "ask",
        async run(ctx) {
          const answer = await ctx.askHuman<string>({ kind: "missing_fact", question: "What is the baby's name?", data: { field: "childName" } });
          return `named ${answer}`;
        },
      }),
    );
    await engine.start("ask", { subject: "u1", input: null });
    await engine.idle();
    const open = engine.humanRequests({ status: "open" });
    expect(open).toHaveLength(1);
    expect(open[0]).toMatchObject({ runId: "ask:u1", kind: "missing_fact", question: "What is the baby's name?", data: { field: "childName" } });
    expect(engine.run("ask:u1")?.waiting[0]).toMatchObject({ on: "human", requestId: open[0]!.id });
    await engine.answer(open[0]!.id, "Lucia", "maya");
    await engine.idle();
    expect(engine.run("ask:u1")?.result).toBe("named Lucia");
    expect(engine.humanRequests()[0]).toMatchObject({ status: "answered", answer: "Lucia", answeredBy: "maya" });
    await expect(engine.answer(open[0]!.id, "again")).rejects.toThrow(/answered, not open/);
    expect(seen.filter((e) => e.type === "human.requested" || e.type === "human.answered").map((e) => e.type)).toEqual(["human.requested", "human.answered"]);
  });

  it("give up at the deadline when nobody answers", async () => {
    const { engine, advanceTo } = harness();
    engine.register(defineWorkflow<null, string>({ name: "ask", run: async (ctx) => (await ctx.askHuman<string>({ kind: "decision", question: "Go on?" }, { forMs: 2 * DAY })) ?? "no answer" }));
    await engine.start("ask", { subject: "u1", input: null });
    await advanceTo(START + 3 * DAY);
    expect(engine.run("ask:u1")?.result).toBe("no answer");
    expect(engine.humanRequests()[0]?.status).toBe("expired");
  });

  it("pause an activity in mid-flight, as for a sign-in code", async () => {
    const { engine } = harness();
    engine.register(defineWorkflow<null, string, Acts>({ name: "login", run: (ctx) => ctx.activity("code", null) }));
    await engine.start("login", { subject: "u1", input: null });
    await engine.idle(); // resolves although the activity is still running: it is waiting on a person
    expect(engine.run("login:u1")?.status).toBe("running");
    const [request] = engine.humanRequests({ status: "open" });
    expect(request).toMatchObject({ kind: "sign_in_code", runId: "login:u1" });
    await engine.answer(request!.id, "482913");
    await engine.idle();
    expect(engine.run("login:u1")?.result).toBe("482913");
  });
});

describe("events that come at once, or to a process that stops", () => {
  const waitsForMail = defineWorkflow<null, string>({
    name: "waits",
    startOn: [{ event: "begin", input: () => null }],
    signals: { mail: "mail" },
    run: async (ctx) => (await ctx.waitFor(["mail"])).kind,
  });

  it("takes events in the order they were handed in, however long the clock takes to answer each", async () => {
    // The first look at the clock is slow and the second quick, as with a clock that is read over a network.
    const waits = [30, 1];
    const engine = new WorkflowEngine({ store: ":memory:", workflows: [waitsForMail], clock: { now: () => new Promise<Date>((resolve) => setTimeout(() => resolve(new Date(START)), waits.shift() ?? 0)) } });
    const [began, mail] = await Promise.all([engine.ingest({ id: "e1", type: "begin", subject: "u1" }), engine.ingest({ id: "e2", type: "mail", subject: "u1" })]);
    await engine.idle();
    expect(began.started).toEqual(["waits:u1"]);
    expect(mail.signalled).toEqual(["waits:u1"]); // the mail found the run that the event before it started
    expect(engine.run("waits:u1")).toMatchObject({ status: "completed", result: "signal" });
    await engine.close();
  });

  it("stores an event and what it sets off as one change, so a second try after a failure is not a duplicate", async () => {
    let broken = true;
    const { engine } = harness();
    engine.register(
      defineWorkflow<null, string>({
        name: "fragile",
        startOn: [
          {
            event: "begin",
            input: () => {
              if (broken) throw new Error("the process stopped here");
              return null;
            },
          },
        ],
        run: async () => "done",
      }),
    );
    await expect(engine.ingest({ id: "e1", type: "begin", subject: "u1" })).rejects.toThrow("the process stopped here");
    expect(engine.events({})).toEqual([]); // no trace of the event, since nothing it should set off is there
    expect(engine.run("fragile:u1")).toBeUndefined();
    broken = false;
    const again = await engine.ingest({ id: "e1", type: "begin", subject: "u1" });
    await engine.idle();
    expect(again).toMatchObject({ duplicate: false, started: ["fragile:u1"] });
    expect(engine.run("fragile:u1")).toMatchObject({ status: "completed", result: "done" });
    // One failed event does not hold up the ones behind it.
    expect((await engine.ingest({ id: "e2", type: "other", subject: "u1" })).duplicate).toBe(false);
  });
});

describe("restarts", () => {
  it("a new process carries a run on from the stored history", async () => {
    const file = join(mkdtempSync(join(tmpdir(), "wf-")), "engine.sqlite");
    const workflow = defineWorkflow<null, string, Acts>({
      name: "long",
      async run(ctx) {
        const n = await ctx.activity("double", 21);
        await ctx.sleep(3 * DAY);
        const got = await ctx.waitFor(["mail"]);
        return `${n} ${got.kind}`;
      },
    });
    const first = harness({ store: file });
    first.engine.register(workflow);
    await first.engine.start("long", { subject: "u1", input: null });
    await first.engine.idle();
    expect(first.calls.double).toBe(1);
    await first.engine.close();

    const second = harness({ store: file });
    second.engine.register(workflow);
    await second.engine.recover();
    await second.engine.idle();
    expect(second.engine.run("long:u1")?.status).toBe("running");
    await second.advanceTo(START + 4 * DAY);
    await second.engine.ingest({ type: "x", subject: "u1" });
    await second.engine.signal("long:u1", "mail");
    await second.engine.idle();
    expect(second.engine.run("long:u1")?.result).toBe("42 signal");
    expect(second.calls.double).toBeUndefined(); // the finished activity was not run again
    await second.engine.close();
  });

  it("an activity that runs again after a restart gets the answer its question already had", async () => {
    const file = join(mkdtempSync(join(tmpdir(), "wf-")), "engine.sqlite");
    const workflow = defineWorkflow<null, string, Acts>({ name: "login", run: async (ctx) => ctx.activity("code", null) });
    const first = harness({ store: file });
    first.engine.register(workflow);
    await first.engine.start("login", { subject: "u1", input: null });
    await first.engine.idle();
    const [question] = first.engine.humanRequests({ status: "open" });
    await first.engine.close(); // the process stops while the activity waits for the code

    // The answer is stored, and the activity has not ended: it runs again and asks the same question.
    const second = harness({ store: file });
    second.engine.register(workflow);
    await second.engine.answer(question!.id, "482913");
    await second.engine.recover();
    await second.engine.idle();
    expect(second.engine.run("login:u1")).toMatchObject({ status: "completed", result: "482913" });
    expect(second.engine.humanRequests({ status: "open" })).toEqual([]);
    expect(second.seen.filter((event) => event.type === "human.requested")).toEqual([]); // nobody is asked twice
    await second.engine.close();
  });

  it("restart begins again from the top with a clean history", async () => {
    const { engine, calls } = harness();
    engine.register(
      defineWorkflow<{ n: number }, number, Acts>({
        name: "again",
        async run(ctx, input) {
          const n = await ctx.activity("double", input.n);
          await ctx.waitFor(["go"]);
          return n;
        },
      }),
    );
    const run = await engine.start("again", { subject: "u1", input: { n: 1 } });
    await engine.idle();
    await engine.restart(run.id, { input: { n: 5 } });
    await engine.idle();
    await engine.signal(run.id, "go");
    await engine.idle();
    expect(engine.run(run.id)).toMatchObject({ status: "completed", result: 10, execution: 2 });
    expect(calls.double).toBe(2);
  });

  it("cancel stops a run and drops what it had open", async () => {
    const { engine } = harness();
    engine.register(defineWorkflow<null, null>({ name: "stop", run: async (ctx) => (await ctx.sleep(DAY), null) }));
    const run = await engine.start("stop", { subject: "u1", input: null });
    await engine.idle();
    await engine.cancel(run.id);
    expect(engine.run(run.id)?.status).toBe("cancelled");
    expect(engine.nextWakeAt()).toBeUndefined();
  });
});

describe("code that no longer matches its history", () => {
  it("fails the run and says why", async () => {
    const file = join(mkdtempSync(join(tmpdir(), "wf-")), "engine.sqlite");
    const first = harness({ store: file });
    first.engine.register(defineWorkflow<null, null, Acts>({ name: "drift", run: async (ctx) => (await ctx.activity("double", 1), await ctx.waitFor(["go"]), null) }));
    await first.engine.start("drift", { subject: "u1", input: null });
    await first.engine.idle();
    await first.engine.close();

    const second = harness({ store: file });
    second.engine.register(defineWorkflow<null, null, Acts>({ name: "drift", run: async (ctx) => (await ctx.activity("greet", "x"), await ctx.waitFor(["go"]), null) }));
    await second.engine.recover();
    await second.engine.idle();
    const run = second.engine.run("drift:u1")!;
    expect(run.status).toBe("failed");
    expect(run.error).toMatch(/NonDeterminismError: Request 1 is now activity "greet", but the history has activity_scheduled "double"/);
    await second.engine.close();
  });
});

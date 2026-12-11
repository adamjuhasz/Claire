/** Starting an engine from another's state, and ids that repeat. */
import { describe, expect, it } from "vitest";
import { defineWorkflow, seededIds, WorkflowEngine, type EngineSeed } from "../src/index.ts";

const START = Date.parse("2026-10-14T16:30:00.000Z");
const DAY = 86_400_000;

type Acts = { file: (input: { name: string }) => { claimId: string }; tell: (input: { text: string }) => string };

function world(options: { seed?: EngineSeed; ids?: () => string; now?: number } = {}) {
  let now = options.now ?? START;
  const calls: string[] = [];
  const engine = new WorkflowEngine({
    store: ":memory:",
    clock: { now: () => new Date(now) },
    seed: options.seed,
    ids: options.ids,
    activities: {
      file: ({ name }: { name: string }) => (calls.push(`file ${name}`), { claimId: "DI-1" }),
      tell: ({ text }: { text: string }) => (calls.push(`tell ${text}`), "ok"),
    },
    workflows: [
      defineWorkflow<{ name: string }, { claimId: string; mail: string[]; asked?: string }, Acts>({
        name: "leave",
        startOn: [{ event: "leave.requested", input: (event) => event.payload as { name: string } }],
        signals: { "mail.received": "mail" },
        async run(ctx, input) {
          ctx.step("file");
          const { claimId } = await ctx.activity("file", { name: input.name });
          ctx.step("wait");
          const mail: string[] = [];
          const first = await ctx.waitFor(["mail"], { forMs: 14 * DAY });
          if (first.kind === "signal") mail.push((first.payload as { payload: { subject: string } }).payload.subject);
          const asked = await ctx.askHuman<string>({ kind: "decision", question: "Call EDD?" }, { forMs: 3 * DAY });
          await ctx.sleep(2 * DAY);
          await ctx.activity("tell", { text: `Filed as ${claimId}.` });
          return { claimId, mail, asked };
        },
      }),
    ],
  });
  return { engine, calls, set: (ms: number) => void (now = ms), now: () => now };
}

describe("an engine's seed", () => {
  it("starts a new engine where another stood: its runs, history, timers and open questions", async () => {
    const first = world();
    await first.engine.ingest({ id: "intake", type: "leave.requested", subject: "maya", payload: { name: "Maya" } });
    await first.engine.ingest({ id: "mail-1", type: "mail.received", subject: "maya", payload: { subject: "A notice" } });
    await first.engine.idle();
    // Filed, one piece of mail in, and a question open for a person.
    expect(first.calls).toEqual(["file Maya"]);
    const seed = await first.engine.snapshot();
    expect(seed).toMatchObject({ format: 1, takenAt: new Date(START).toISOString() });
    expect(Object.fromEntries(Object.entries(seed.tables).map(([table, rows]) => [table, rows.length]))).toMatchObject({ events: 2, runs: 1, human_requests: 1 });
    // It is plain data: it survives a trip through JSON.
    const copy = JSON.parse(JSON.stringify(seed)) as EngineSeed;

    const second = world({ seed: copy });
    await second.engine.recover();
    await second.engine.idle();
    const run = second.engine.run("leave:maya")!;
    expect(run).toMatchObject({ status: "running", step: { name: "wait" } });
    expect(run.waiting[0]).toMatchObject({ on: "human", question: "Call EDD?" });
    // Nothing that was done is done again: the claim is not filed twice.
    expect(second.calls).toEqual([]);
    // An event the first engine took in is known to the second.
    expect((await second.engine.ingest({ id: "mail-1", type: "mail.received", subject: "maya", payload: { subject: "A notice" } })).duplicate).toBe(true);

    // The second goes on from there, on its own: the first is not touched.
    const open = second.engine.humanRequests({ status: "open" });
    expect(open).toHaveLength(1);
    await second.engine.answer(open[0]!.id, "Yes, call them.");
    await second.engine.idle();
    second.set(START + 2 * DAY);
    await second.engine.tick();
    await second.engine.idle();
    expect(second.engine.run("leave:maya")).toMatchObject({ status: "completed", result: { claimId: "DI-1", mail: ["A notice"], asked: "Yes, call them." } });
    expect(second.calls).toEqual(["tell Filed as DI-1."]);
    expect(first.engine.run("leave:maya")!.status).toBe("running");
    expect(first.engine.humanRequests({ status: "open" })).toHaveLength(1);
    await first.engine.close();
    await second.engine.close();
  });

  it("starts many engines from one state, each to its own end", async () => {
    const first = world();
    await first.engine.ingest({ type: "leave.requested", subject: "maya", payload: { name: "Maya" } });
    await first.engine.idle();
    const seed = await first.engine.snapshot();
    await first.engine.close();
    const results = [];
    for (const subject of ["Approved", "Denied"]) {
      const next = world({ seed });
      await next.engine.recover();
      await next.engine.ingest({ type: "mail.received", subject: "maya", payload: { subject } });
      await next.engine.idle();
      await next.engine.answer(next.engine.humanRequests({ status: "open" })[0]!.id, "No.");
      await next.engine.idle();
      next.set(START + 2 * DAY);
      await next.engine.tick();
      await next.engine.idle();
      results.push((next.engine.run("leave:maya")!.result as { mail: string[] }).mail);
      await next.engine.close();
    }
    expect(results).toEqual([["Approved"], ["Denied"]]);
  });

  it("goes into an empty store only, and says so", async () => {
    const first = world();
    await first.engine.ingest({ type: "leave.requested", subject: "maya", payload: { name: "Maya" } });
    await first.engine.idle();
    const seed = await first.engine.snapshot();
    await first.engine.close();
    const store = `${process.env.TMPDIR ?? "/tmp"}/seed-test-${process.pid}-${Date.now()}.sqlite`;
    const filled = new WorkflowEngine({ store, seed });
    await filled.close();
    expect(() => new WorkflowEngine({ store, seed })).toThrow("A seed goes into an empty store only.");
    expect(() => new WorkflowEngine({ store: ":memory:", seed: { ...seed, format: 2 as 1 } })).toThrow("reads seeds of format 1");
  });
});

describe("seeded ids", () => {
  it("gives the same ids for the same seed, others for another, and never one twice", () => {
    const take = (seed: number, count: number): string[] => {
      const next = seededIds(seed);
      return Array.from({ length: count }, next);
    };
    expect(take(7, 5)).toEqual(take(7, 5));
    expect(take(7, 5)).not.toEqual(take(8, 5));
    expect(new Set(take(1, 5000)).size).toBe(5000);
    expect(take(0, 1)[0]).toMatch(/^[0-9a-f]{16}-1$/);
  });

  it("makes an engine's event ids repeat, so two runs of one seed hold the same events", async () => {
    const ids = async (seed: number): Promise<string[]> => {
      const w = world({ ids: seededIds(seed) });
      const made = [];
      made.push((await w.engine.ingest({ type: "leave.requested", subject: "maya", payload: { name: "Maya" } })).event!.id);
      made.push((await w.engine.ingest({ type: "mail.received", subject: "maya", payload: { subject: "A notice" } })).event!.id);
      // An event that brings its own id keeps it.
      made.push((await w.engine.ingest({ id: "mine", type: "mail.received", subject: "maya", payload: { subject: "Another" } })).event!.id);
      await w.engine.idle();
      await w.engine.close();
      return made;
    };
    const first = await ids(3);
    expect(first).toEqual(await ids(3));
    expect(first[2]).toBe("mine");
    expect(first.slice(0, 2)).not.toEqual((await ids(4)).slice(0, 2));
  });
  it("goes on in the same sequence in an engine seeded from another, so no event is dropped as seen", async () => {
    const whole = world({ ids: seededIds(5) });
    const a = (await whole.engine.ingest({ type: "leave.requested", subject: "maya", payload: { name: "Maya" } })).event!.id;
    const b = (await whole.engine.ingest({ type: "mail.received", subject: "maya", payload: { subject: "A notice" } })).event!.id;
    await whole.engine.close();

    const first = world({ ids: seededIds(5) });
    expect((await first.engine.ingest({ type: "leave.requested", subject: "maya", payload: { name: "Maya" } })).event!.id).toBe(a);
    await first.engine.idle();
    const seed = await first.engine.snapshot();
    expect(seed.idsMade).toBe(1);
    await first.engine.close();

    const second = world({ seed, ids: seededIds(5) });
    await second.engine.recover();
    const result = await second.engine.ingest({ type: "mail.received", subject: "maya", payload: { subject: "A notice" } });
    expect(result.duplicate).toBe(false);
    expect(result.event!.id).toBe(b);
    expect((await second.engine.snapshot()).idsMade).toBe(2);
    await second.engine.close();
  });
});

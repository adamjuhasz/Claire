/** One browser task as a workflow of its own. */
import { describe, expect, it } from "vitest";
import { readInbox, RETRY_REQUESTED, TASK_REQUESTED, type SingleTaskInput, type TaskReport } from "../src/index.ts";
import { FACTS, HOUR, PERSON, START, world } from "./support.ts";

const task = () => readInbox({ startUrl: "http://site.test/login", facts: FACTS });
const read = { status: "read", messages: [], notes: "None new." };

describe("the single-task workflow", () => {
  it("runs the task it was sent and ends with the report", async () => {
    const w = world();
    w.answer("sdi.read_inbox", read);
    const got = await w.engine.ingest({ id: "t1", type: TASK_REQUESTED, subject: PERSON, payload: { task: task() } satisfies SingleTaskInput });
    await w.engine.idle();
    expect(got.started).toEqual(["edd.single-task:maya:t1"]);
    const run = w.engine.run("edd.single-task:maya:t1")!;
    expect(run.status).toBe("completed");
    expect((run.result as TaskReport).outcome).toEqual(read);
    // The label defaults to the task's kind; nothing was said to the person and nobody was asked.
    expect(w.tasks.map((t) => t.label)).toEqual(["sdi.read_inbox"]);
    expect(w.said).toEqual([]);
    expect(w.questions()).toEqual([]);
  });

  it("gives each request a run of its own", async () => {
    const w = world();
    w.answer("sdi.read_inbox", read);
    await w.engine.ingest({ id: "t1", type: TASK_REQUESTED, subject: PERSON, payload: { task: task(), label: "first" } });
    await w.engine.ingest({ id: "t2", type: TASK_REQUESTED, subject: PERSON, payload: { task: task(), label: "second" } });
    // The same request sent twice is one request.
    const again = await w.engine.ingest({ id: "t2", type: TASK_REQUESTED, subject: PERSON, payload: { task: task(), label: "second" } });
    await w.engine.idle();
    expect(again.duplicate).toBe(true);
    expect(w.engine.runs({ subject: PERSON, workflow: "edd.single-task" }).map((run) => run.status)).toEqual(["completed", "completed"]);
    expect(w.tasks.map((t) => t.label)).toEqual(["first", "second"]);
  });

  it("tries once more after a session with no report, then fails, and an operator's event takes it up again", async () => {
    const w = world();
    w.answer("sdi.read_inbox", new Error("no report"), new Error("no report"), read);
    await w.engine.ingest({ id: "t1", type: TASK_REQUESTED, subject: PERSON, payload: { task: task() } });
    await w.engine.idle();
    expect(w.tasks).toHaveLength(1);
    await w.advanceTo(START + HOUR);
    expect(w.tasks).toHaveLength(2);
    expect(w.engine.run("edd.single-task:maya:t1")).toMatchObject({ status: "failed", error: "ActivityError: no report" });

    const retried = await w.engine.ingest({ type: RETRY_REQUESTED, subject: PERSON });
    await w.engine.idle();
    expect(retried.retried).toEqual(["edd.single-task:maya:t1"]);
    expect(w.engine.run("edd.single-task:maya:t1")!.status).toBe("completed");
    expect(w.tasks).toHaveLength(3);
  });

  it("can be told not to try again", async () => {
    const w = world();
    w.answer("sdi.read_inbox", new Error("no report"));
    await w.engine.ingest({ id: "t1", type: TASK_REQUESTED, subject: PERSON, payload: { task: task(), retries: 0 } satisfies SingleTaskInput });
    await w.advanceTo(START + HOUR);
    expect(w.tasks).toHaveLength(1);
    expect(w.engine.run("edd.single-task:maya:t1")!.status).toBe("failed");
  });
});

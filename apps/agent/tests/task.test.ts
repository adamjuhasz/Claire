/**
 * A session for one task with a defined outcome, with a scripted model: the
 * tools it has, how a sign-in code reaches it, and how its report is checked.
 */
import { mkdtempSync } from "node:fs";
import { createServer, type Server } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { outcomes, type BrowserTask } from "@claire/browser-task";
import { fauxAssistantMessage, fauxProvider, fauxToolCall, type FauxResponseStep } from "@earendil-works/pi-ai";
import { createModels } from "@earendil-works/pi-ai/models";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { taskMessage } from "../src/prompt.ts";
import { runSession, type SessionEvent } from "../src/session.ts";

const TZ = "America/Los_Angeles";
let server: Server;
let origin = "";

beforeAll(async () => {
  server = createServer((_req, res) => {
    res.setHeader("content-type", "text/html");
    res.end("<html><head><title>Sign in</title></head><body><h1>Enter the code we sent you</h1><input id='code' name='code'><button>Verify</button></body></html>");
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  origin = typeof address === "object" && address ? `http://127.0.0.1:${address.port}` : "";
});

afterAll(async () => {
  await new Promise((resolve) => server.close(resolve));
});

const task = (): BrowserTask => ({
  kind: "test.file_form",
  title: "File the form",
  goal: "Send the form for the person below. Done means the site shows a receipt number.",
  rules: ["Use the form named Application. Do not use any other form."],
  context: { login: { email: "maya@example.com", password: "pw" }, authorizations: ["The release of health information."], leave: { firstDay: "2026-10-05" } },
  files: [{ name: "proof.pdf", description: "Proof of relationship." }],
  startUrl: `${origin}/login`,
  outcome: outcomes({ filed: { meaning: "The form was sent and a receipt number was shown.", required: ["receiptNumber"] } }, { receiptNumber: { type: "string", description: "As shown on the confirmation page." } }),
});

function textOf(message: { content: unknown }): string {
  if (typeof message.content === "string") return message.content;
  if (!Array.isArray(message.content)) return "";
  return message.content.map((part) => (part && typeof part === "object" && "text" in part && typeof part.text === "string" ? part.text : "")).join("\n");
}

function scripted(steps: FauxResponseStep[]) {
  const faux = fauxProvider();
  faux.setResponses(steps);
  const models = createModels();
  models.setProvider(faux.provider);
  const model = faux.getModel();
  return { models, model: { provider: model.provider, modelId: model.id } };
}

const call = (name: string, args: Record<string, unknown>) => fauxAssistantMessage([fauxToolCall(name, args as never)], { stopReason: "toolUse" });

describe("what a task session is told", () => {
  it("opens with the goal, the rules, the facts, the files, the outcomes and where to start", () => {
    const text = taskMessage({ task: task(), now: new Date("2026-10-14T16:30:00.000Z"), timeZone: TZ });
    expect(text).toContain("Wednesday, October 14, 2026");
    expect(text).toContain("Task: File the form\nSend the form for the person below.");
    expect(text).toContain("Rules:\n- Use the form named Application.");
    expect(text).toContain("email: maya@example.com");
    expect(text).toContain("firstDay: 2026-10-05");
    expect(text).toContain("- proof.pdf: Proof of relationship.");
    expect(text).toContain("- filed: The form was sent and a receipt number was shown. Needs: receiptNumber.");
    expect(text).toContain("- missing_information:");
    expect(text).toContain("- blocked:");
    expect(text).toContain(`Where to start: ${origin}/login`);
    expect(text).not.toContain("earlier try");
    expect(taskMessage({ task: task(), now: new Date(), timeZone: TZ, earlierTry: true })).toContain("An earlier try at this task was cut off");
  });
});

describe("a task session", () => {
  it("gets a sign-in code from its host, has a bad report sent back, and ends with a good one", async () => {
    const seen: Array<{ tools: string[]; system: string; last: string }> = [];
    const record: FauxResponseStep = (context) => {
      const c = context as unknown as { messages: Array<{ role: string; content: unknown; sections?: Record<string, string | null>; toolsAdded?: Array<{ name: string }> }>; tools?: Array<{ name: string }>; systemPrompt?: string };
      const lead = c.messages.find((m) => m.role === "system");
      const system = [c.systemPrompt ?? "", lead ? textOf(lead) : "", ...Object.values(lead?.sections ?? {})].join("\n");
      seen.push({ tools: (c.tools ?? lead?.toolsAdded ?? []).map((t) => t.name), system, last: textOf(c.messages.at(-1)!) });
      const n = seen.length;
      if (n === 1) return call("browser_open", { url: `${origin}/login` });
      if (n === 2) return call("get_verification", { kind: "code", about: "code to the email on file" });
      if (n === 3) return call("report_outcome", { status: "filed", notes: "Sent." });
      return call("report_outcome", { status: "filed", receiptNumber: "R1000000000012345", notes: "Sent the form; the site showed a receipt." });
    };
    const { models, model } = scripted([record, record, record, record]);
    const events: SessionEvent[] = [];
    const asked: unknown[] = [];
    const theTask = task();
    const result = await runSession({
      stateDir: mkdtempSync(join(tmpdir(), "claire-task-")),
      sessionId: "t1",
      input: taskMessage({ task: theTask, now: new Date("2026-10-14T16:30:00.000Z"), timeZone: TZ }),
      task: theTask,
      verification: async (request) => {
        asked.push(request);
        return { value: "482913", note: "It came by email a moment ago." };
      },
      model,
      view: "dom",
      models,
      recordShots: false,
      onEvent: (event) => events.push(event),
    });

    expect(result.error).toBeUndefined();
    expect(result.outcome).toBe("complete");
    expect(result.taskOutcome).toEqual({ status: "filed", receiptNumber: "R1000000000012345", notes: "Sent the form; the site showed a receipt." });
    expect(result.message).toBe("Sent the form; the site showed a receipt.");
    expect(result.turns).toBe(4);

    // The task role, and the task's tools: no user to ask, no session to come back to.
    expect(seen[0]!.system).toContain("You do one task on a website");
    // The report is not a retelling: the notes are for what the run's own record cannot show.
    expect(seen[0]!.system).toContain("do not retell the work or list what you entered");
    expect(seen[0]!.tools).toEqual(expect.arrayContaining(["browser_open", "get_verification", "report_outcome", "current_time"]));
    expect(seen[0]!.tools).not.toContain("ask_user");
    expect(seen[0]!.tools).not.toContain("end_session");
    // A session that does one task for a person has no code mode: the model sees every page it acts on.
    expect(seen[0]!.tools).not.toContain("codemode");
    // The code came through the host, and the first report was sent back with the reason.
    expect(asked).toEqual([{ kind: "code", about: "code to the email on file" }]);
    expect(seen[2]!.last).toContain("The code is: 482913 It came by email a moment ago.");
    expect(seen[3]!.last).toContain("The report was not accepted:\n- status filed needs receiptNumber");
    expect(events.filter((e) => e.type === "verification.asked")).toMatchObject([{ kind: "code", found: true }]);
  });

  it("is told when no code can be fetched, and a session that never reports has no outcome", async () => {
    const lasts: string[] = [];
    const step: FauxResponseStep = (context) => {
      const messages = (context as { messages: Array<{ role: string; content: unknown }> }).messages;
      lasts.push(textOf(messages.at(-1)!));
      if (lasts.length === 1) return call("get_verification", { kind: "link" });
      return fauxAssistantMessage("I could not get in.");
    };
    const { models, model } = scripted(Array.from({ length: 6 }, () => step));
    const theTask = task();
    const result = await runSession({
      stateDir: mkdtempSync(join(tmpdir(), "claire-task-")),
      sessionId: "t1",
      input: taskMessage({ task: theTask, now: new Date(), timeZone: TZ }),
      task: theTask,
      model,
      view: "dom",
      models,
      recordShots: false,
    });
    expect(lasts[1]).toContain("No link can be fetched in this run.");
    expect(lasts[2]).toContain("You stopped without calling report_outcome.");
    expect(result.outcome).toBe("stopped");
    expect(result.taskOutcome).toBeUndefined();
    expect(result.message).toBe("I could not get in.");
  });

  it("goes on from the same turn when the provider's stream breaks, without starting the session over", async () => {
    const { models, model } = scripted([
      fauxAssistantMessage("", { stopReason: "error", errorMessage: "JSON error injected into SSE stream" }),
      fauxAssistantMessage("I could not get in."),
      fauxAssistantMessage("I could not get in."),
      fauxAssistantMessage("I could not get in."),
    ]);
    const theTask = task();
    const result = await runSession({
      stateDir: mkdtempSync(join(tmpdir(), "claire-task-")),
      sessionId: "t3",
      input: taskMessage({ task: theTask, now: new Date(), timeZone: TZ }),
      task: theTask,
      model,
      view: "dom",
      models,
      recordShots: false,
    });
    expect(result.outcome).toBe("stopped");
    expect(result.error).toBeUndefined();
    expect(result.message).toBe("I could not get in.");
  }, 30_000);

  it("counts a session as broken when the provider's error ended it, whatever the model said before", async () => {
    const { models, model } = scripted([
      fauxAssistantMessage("I will create the account and file the form."),
      fauxAssistantMessage("", { stopReason: "error", errorMessage: "The request contains invalid encrypted reasoning." }),
    ]);
    const theTask = task();
    const result = await runSession({
      stateDir: mkdtempSync(join(tmpdir(), "claire-task-")),
      sessionId: "t2",
      input: taskMessage({ task: theTask, now: new Date(), timeZone: TZ }),
      task: theTask,
      model,
      view: "dom",
      models,
      recordShots: false,
    });
    expect(result.outcome).toBe("failed");
    expect(result.error).toBe("The request contains invalid encrypted reasoning.");
    expect(result.taskOutcome).toBeUndefined();
  });
});

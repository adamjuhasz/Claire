/**
 * The task profile: the tools of a session that does one task for one person.
 * It fetches a sign-in code, reads the clock, and ends with a report.
 */
import { checkOutcome, reportSchema, type BrowserTask } from "@claire/browser-task";
import { defineExtension, defineTool, type Extension } from "@earendil-works/pi-durable";
import { obj, oneOf, opt, str, unsafe, type Schema } from "@earendil-works/pi-schema";
import type { Profile } from "../profile.ts";
import { TASK_ROLE } from "../prompt.ts";

export const REPORT_TOOL = "report_outcome";

export function formatTime(instant: Date, timeZone: string): string {
  const text = new Intl.DateTimeFormat("en-US", { timeZone, weekday: "long", year: "numeric", month: "long", day: "numeric", hour: "numeric", minute: "2-digit" }).format(instant);
  return `${text} (${timeZone})`;
}

/** What a session may ask its host for when a site sends the person a sign-in code or a link. */
export interface VerificationRequest {
  kind: "code" | "link";
  /** What the site said it sent, in the agent's words. */
  about?: string;
}

export interface VerificationAnswer {
  /** The code or the link. Absent when none has arrived. */
  value?: string;
  note?: string;
}

export interface TaskToolOptions {
  task: BrowserTask;
  /** Fetches the newest code or link sent to the person. Without it, the agent is told none can be fetched. */
  verification?: (request: VerificationRequest) => Promise<VerificationAnswer>;
  now: () => Date | Promise<Date>;
  timeZone: string;
  onVerification?: (request: VerificationRequest, answer: VerificationAnswer) => void | Promise<void>;
}

/** The profile of a session that does one task on a site for one person and ends with a report in the task's format. */
export function taskProfile(options: Omit<TaskToolOptions, "now" | "timeZone">): Profile {
  return {
    name: "task",
    role: TASK_ROLE,
    tools: (host) => createTaskExtension({ ...options, now: host.now, timeZone: host.timeZone }),
    closingTool: REPORT_TOOL,
    nudge: `You stopped without calling ${REPORT_TOOL}. If more of the task can be done now, go on. If not, call ${REPORT_TOOL} with the status that fits.`,
  };
}

/** The tools of a session that does one task: fetch a sign-in code, read the clock, and end with a report. */
export function createTaskExtension(options: TaskToolOptions): Extension {
  const tools = [
    defineTool({
      name: "get_verification",
      description:
        "Get the newest code or link the site sent to the person, by email or by text message. Call it after the site says it has sent one. This is the only way to get it: you cannot open their mail.",
      parameters: obj({
        kind: oneOf(["code", "link"], { description: "code: digits to type in. link: an address to open, as in an email that confirms an account or resets a password." }),
        about: opt(str({ description: "What the site said it sent and where, for example: verification code to the email on file, or code by text to the phone ending in 0118." })),
      }),
      execute: async (args) => {
        const request: VerificationRequest = { kind: args.kind, about: args.about };
        if (!options.verification) return { output: [{ type: "text", text: `No ${args.kind} can be fetched in this run. Report that you could not sign in.` }] };
        const answer = await options.verification(request);
        await options.onVerification?.(request, answer);
        const note = answer.note ? ` ${answer.note}` : "";
        if (answer.value) return { output: [{ type: "text", text: `The ${args.kind} is: ${answer.value}${note}` }] };
        return { output: [{ type: "text", text: `No ${args.kind} has arrived.${note} If the site can send it again, have it do so once and ask again. If that fails too, report that you could not sign in.` }], isError: true };
      },
    }),
    defineTool({
      name: "current_time",
      description: "The date and time now, where the person lives.",
      parameters: obj({}),
      execute: async () => ({ output: [{ type: "text", text: formatTime(await options.now(), options.timeZone) }] }),
    }),
    defineTool({
      name: REPORT_TOOL,
      description: "End the task and report how it went. Give the status that fits, the fields that status needs, and short notes. This ends the session.",
      parameters: unsafe<Record<string, unknown>>(reportSchema(options.task.outcome) as Schema),
      execute: async (args) => {
        const check = checkOutcome(options.task.outcome, args);
        if (!check.ok) return { output: [{ type: "text", text: `The report was not accepted:\n${check.problems.map((p) => `- ${p}`).join("\n")}\nFix it and call ${REPORT_TOOL} again.` }], isError: true };
        return { output: [{ type: "text", text: "The report was taken. The session has ended." }], control: { terminate: true } };
      },
    }),
  ];
  return defineExtension({ name: "claire.task", tools });
}

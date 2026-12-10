/**
 * The tools that are not about the browser: asking the user, reading the
 * clock, and ending a session.
 */
import { defineExtension, defineTool, type Extension } from "@earendil-works/pi-durable";
import { obj, oneOf, opt, str } from "@earendil-works/pi-schema";

export const END_SESSION_TOOL = "end_session";

export interface SessionEnd {
  /** `complete`: the whole request is done. `waiting`: the agent expects to be started again. */
  status: "complete" | "waiting";
  /** What the user reads. */
  message: string;
  /** When the agent wants to look again, as an ISO 8601 time. Only with `waiting`. */
  checkBackAt?: string;
}

export interface ControlOptions {
  /** Answers a question put to the user. */
  askUser?: (question: string) => Promise<string>;
  /** The time the agent should go by. */
  now: () => Date | Promise<Date>;
  timeZone: string;
  onAsk?: (question: string, answer: string) => void | Promise<void>;
}

export function formatTime(instant: Date, timeZone: string): string {
  const text = new Intl.DateTimeFormat("en-US", { timeZone, weekday: "long", year: "numeric", month: "long", day: "numeric", hour: "numeric", minute: "2-digit" }).format(instant);
  return `${text} (${timeZone})`;
}

/** Read a time the model wrote. A bare date means 9 in the morning in the user's time zone. */
export function parseCheckBack(text: string, timeZone: string): Date | undefined {
  const trimmed = text.trim();
  const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (dateOnly) {
    // Find the UTC instant at which the wall clock in `timeZone` reads 09:00 on that day.
    const guess = Date.UTC(Number(dateOnly[1]), Number(dateOnly[2]) - 1, Number(dateOnly[3]), 9, 0, 0);
    const shown = new Intl.DateTimeFormat("en-US", { timeZone, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).formatToParts(new Date(guess));
    const part = (type: string) => Number(shown.find((p) => p.type === type)?.value ?? 0);
    const asUtc = Date.UTC(part("year"), part("month") - 1, part("day"), part("hour"), part("minute"));
    return new Date(guess - (asUtc - guess));
  }
  const parsed = new Date(trimmed);
  return Number.isNaN(parsed.getTime()) ? undefined : parsed;
}

export function createControlExtension(options: ControlOptions): Extension {
  const tools = [
    defineTool({
      name: "ask_user",
      description:
        "Ask the user one question and get their answer. Use it for a fact you need and were not told, or for a choice only the user can make. Do not ask for what you were already told.",
      parameters: obj({ question: str({ description: "One clear question, in plain words." }) }),
      execute: async (args) => {
        if (!options.askUser) return { output: [{ type: "text", text: "The user cannot be reached right now. Go on with what you know, and tell them what is open when you end the session." }] };
        const answer = await options.askUser(args.question);
        await options.onAsk?.(args.question, answer);
        return { output: [{ type: "text", text: `The user answered: ${answer}` }] };
      },
    }),
    defineTool({
      name: "current_time",
      description: "The date and time now, where the user lives.",
      parameters: obj({}),
      execute: async () => ({ output: [{ type: "text", text: formatTime(await options.now(), options.timeZone) }] }),
    }),
    defineTool({
      name: END_SESSION_TOOL,
      description:
        "End this session and leave a message for the user. Use status complete when the whole request is done and nothing is left for you. " +
        "Use status waiting when you must come back later, for example after an office has reviewed something; you are started again at check_back_at, or sooner if new mail arrives for the user.",
      parameters: obj({
        status: oneOf(["complete", "waiting"]),
        message: str({ description: "For the user: what you did, what you found, what happens next, and anything they must do themselves." }),
        check_back_at: opt(str({ description: "With status waiting: when to start you again. A date (2026-10-21) or a date and time (2026-10-21T09:00:00-07:00)." })),
      }),
      execute: async (args) => {
        if (args.check_back_at !== undefined) {
          const at = parseCheckBack(args.check_back_at, options.timeZone);
          if (!at) return { output: [{ type: "text", text: `"${args.check_back_at}" is not a date. Write it like 2026-10-21 or 2026-10-21T09:00:00-07:00.` }], isError: true };
          const now = await options.now();
          if (at.getTime() <= now.getTime()) return { output: [{ type: "text", text: `That time has passed. It is now ${formatTime(now, options.timeZone)}.` }], isError: true };
        }
        return { output: [{ type: "text", text: "The session has ended." }], control: { terminate: true } };
      },
    }),
  ];
  return defineExtension({ name: "claire.control", tools });
}

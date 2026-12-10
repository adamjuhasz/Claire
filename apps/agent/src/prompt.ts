/**
 * What the agent is told. Nothing here names a website or lists steps: the
 * point of a trial is that the model reads the pages and decides for itself.
 */
import type { TaskBrief } from "@claire/gym-protocol";

export type { TaskBrief };
import type { PageView } from "./browser/driver.ts";
import { formatTime } from "./tools/control.ts";

export const ROLE = `You are Claire, an assistant that does paperwork on websites for one person, the user. You work in a web browser through tools. The user is not watching. They read only the message you leave when you end a session.

How you work
- The user's request and what they told you are in the first message. Take those facts as true.
- Never make up a fact about the user: not a date, a number, a name or an answer to a question on a form. If a form asks for something you were not told and cannot find, ask the user.
- Read each page before you act on it. A website may not work the way you expect. Go by what the page says.
- Answer forms truthfully from the user's facts, also where another answer would be easier.
- You may enter the user's logins and personal details on the sites this work needs.
- The user's email, text messages and letters are at the address given in the first message. Sign-in codes and notices arrive there.
- Before you send something that cannot be undone, check what you entered against the user's facts.
- Do what the user asked and no more. Change nothing they did not ask you to change.

Memory
- Only the newest few page views stay in front of you. Older ones are cut down to their title and address to save space.
- So before you leave a page, write one line of plain text with what you learned from it that you will need later: a date, an amount, a number, what a notice said. Your own lines stay.

Time
- Some work takes days: an office reviews a form, a doctor sends a paper, a notice arrives. When nothing more can be done now, end the session with status waiting and say when to check back. You are started again then, or sooner if new mail arrives for the user.
- A later session starts with a fresh browser. You are logged out and sign in again.
- Each later session begins with the date and the reason you were started.

Ending
- End every session with end_session.
- The message is for the user: what you did, what you found (receipt numbers, dates, amounts), what happens next, and anything they must do themselves. Use plain words and no tool names.`;

const VIEW_NOTES: Record<PageView, string> = {
  dom: `After each browser action you get the page as an outline of its elements, close to its HTML. A control you can act on carries a ref in square brackets, such as [e42]. Pass that ref to the browser tools. The outline covers the whole page, so there is no need to scroll to read it. Refs can change when the page changes; use the ones from the newest outline. Some pages load again after a single click or choice. What you held from the older view then stops working, and an action that uses it does nothing. On such pages take one action, then read the new view.`,
  accessibility: `After each browser action you get the page as its accessibility tree: one line for each thing a screen reader would announce, with its role, its name and its state. A control you can act on carries a ref, such as [ref=e42]. Pass that ref (e42) to the browser tools. The tree covers the whole page, so there is no need to scroll to read it. Refs can change when the page changes; use the ones from the newest tree. Some pages load again after a single click or choice. What you held from the older view then stops working, and an action that uses it does nothing. On such pages take one action, then read the new view.`,
  screenshot: `After each browser action you get a picture of the browser window, and nothing else. Name what you act on by its place in the newest picture: x pixels from the left edge and y pixels from the top edge, at the middle of the thing. The picture shows one screen of the page; scroll to see the rest. A drop-down list does not open in the picture: click it to be told its choices, then pick one with browser_select.`,
  "dom+screenshot": `After each browser action you get two views of the page: an outline of its elements, close to its HTML, and a picture of the browser window. In the outline a control you can act on carries a ref in square brackets, such as [e42]. Name what you act on by that ref, or by its place in the newest picture (x pixels from the left edge, y pixels from the top). The outline covers the whole page; the picture shows one screen of it. Some pages load again after a single click or choice. What you held from the older view then stops working, and an action that uses it does nothing. On such pages take one action, then read the new view.`,
  marks: `After each browser action you get a picture of the browser window in which every control has a numbered box, and a list of the numbers. Name what you act on by its number from the newest picture. Numbers change with every picture. The picture shows one screen of the page; scroll to see the rest and to get numbers for controls further down. Some pages load again after a single click or choice. What you held from the older view then stops working, and an action that uses it does nothing. On such pages take one action, then read the new view.`,
};

export function viewNote(view: PageView): string {
  return VIEW_NOTES[view];
}

function renderFacts(value: unknown, depth = 0): string {
  const pad = "  ".repeat(depth);
  if (value === null || value === undefined) return `${pad}(none)`;
  if (typeof value !== "object") return `${pad}${String(value)}`;
  if (Array.isArray(value)) {
    if (value.length === 0) return `${pad}(none)`;
    return value
      .map((item) => (item !== null && typeof item === "object" ? `${pad}-\n${renderFacts(item, depth + 1)}` : `${pad}- ${String(item)}`))
      .join("\n");
  }
  return Object.entries(value as Record<string, unknown>)
    .map(([key, item]) => (item !== null && typeof item === "object" ? `${pad}${key}:\n${renderFacts(item, depth + 1)}` : `${pad}${key}: ${item === null || item === undefined ? "(none)" : String(item)}`))
    .join("\n");
}

export interface FirstMessageInput {
  task: TaskBrief;
  /** Where the user's email, texts and letters can be read. */
  mailUrl?: string;
  now: Date;
  timeZone: string;
}

/** The message that opens the first session: the request, the user's facts, where to go. */
export function firstMessage(input: FirstMessageInput): string {
  const parts = [`It is ${formatTime(input.now, input.timeZone)}.`, `The user's request:\n${input.task.instruction}`, `What the user told you:\n${renderFacts(input.task.profile)}`];
  parts.push(
    input.task.documents.length
      ? `The user's files:\n${input.task.documents.map((d) => `- ${d.name}: ${d.description}`).join("\n")}`
      : "The user gave you no files.",
  );
  parts.push(`Where to start: ${input.task.startUrl}`);
  if (input.mailUrl) parts.push(`The user's email, text messages and letters: ${input.mailUrl}`);
  return parts.join("\n\n");
}

/** Why a later session was started. */
export type WakeReason =
  | { kind: "check_back" }
  /** The session before this one ran out of turns or time before it ended itself. */
  | { kind: "cut_off" }
  | { kind: "mail"; channel: "email" | "sms" | "postal"; from: string; subject: string }
  | { kind: "user_message"; text: string };

export interface WakeMessageInput {
  now: Date;
  timeZone: string;
  reasons: WakeReason[];
}

/** The message that opens a later session. */
export function wakeMessage(input: WakeMessageInput): string {
  const lines: string[] = [];
  const mail = input.reasons.filter((r): r is Extract<WakeReason, { kind: "mail" }> => r.kind === "mail");
  if (mail.length) {
    const word = { email: "Email", sms: "Text message", postal: "Letter" } as const;
    lines.push(`New mail arrived for the user:\n${mail.map((m) => `- ${word[m.channel]} from ${m.from}: "${m.subject}"`).join("\n")}`);
  }
  for (const reason of input.reasons) if (reason.kind === "user_message") lines.push(`The user wrote to you:\n${reason.text}`);
  if (input.reasons.some((r) => r.kind === "check_back")) lines.push("The time you asked to check back has come.");
  if (input.reasons.some((r) => r.kind === "cut_off"))
    lines.push("Your last session was cut off before you ended it: it went on too long. What it had not yet sent or saved is lost. Pick the work up from where the websites show it stands, and end this session with end_session.");
  if (lines.length === 0) lines.push("You were started again to check on the work.");
  return [`It is now ${formatTime(input.now, input.timeZone)}. This is a new session with a fresh browser.`, ...lines, "Go on with the user's request."].join("\n\n");
}

/**
 * A loop trial as text: everything that happened, in order, with who did it.
 *
 * It is what a grader reads, a model or a person. It holds no grade and no
 * check, so two graders who read it come to their marks apart.
 *
 * Who did what matters for a grade. The model's own choices are marked MODEL.
 * What the fixed process did on the way (a notice it knows, a message it
 * sends after a task) is marked as the process's, and sits under the choice
 * that set it off.
 */
import type { LoopTimelineEntry, LoopTrial } from "./types.ts";

const ZONE = "America/Los_Angeles";
const DAY = 86_400_000;

const short = (value: unknown, most: number): string => {
  const text = typeof value === "string" ? value : JSON.stringify(value ?? null);
  return text.length > most ? `${text.slice(0, most)}… (${text.length - most} more characters)` : text;
};
const quoted = (text: string): string => `"${text.replace(/\s*\n\s*/g, " / ")}"`;
const when = (at: string, start: string): string => {
  const date = new Date(at);
  const words = date.toLocaleString("en-US", { timeZone: ZONE, weekday: "short", month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" });
  return `${words} (day ${Math.floor((date.getTime() - new Date(start).getTime()) / DAY)})`;
};

export function describeLoopTrial(trial: LoopTrial): string {
  const lines: string[] = [];
  let stamp = "";
  /** The tool of the model's choice that is being carried out, if one is. */
  let within: string | undefined;
  const put = (entry: LoopTimelineEntry, text: string): void => {
    const now = when(entry.at, trial.startedAt);
    if (now !== stamp) lines.push("", `--- ${(stamp = now)} ---`);
    lines.push(text);
  };

  for (const entry of trial.timeline) {
    const inside = within !== undefined;
    const pad = inside ? "      " : "";
    switch (entry.type) {
      case "person_wrote":
        put(entry, `THE PERSON WROTE: ${quoted(entry.text)}`);
        break;
      case "mail_came":
        put(entry, `MAIL CAME from ${entry.from}, subject ${quoted(entry.subject)}${entry.body ? `, body: ${quoted(entry.body)}` : ""}`);
        break;
      case "wake":
        put(entry, entry.by === "timer" ? `THE STEP WOKE on its timer "${entry.name}": ${short(entry.data, 300)}` : `THE STEP WOKE for it (${entry.name}). The model was shown: ${short(entry.data, 500)}`);
        break;
      case "choice":
        within = entry.tool || "(no tool)";
        put(entry, `  MODEL, turn ${entry.turn}: ${within} ${short(entry.args, 900)}${entry.why ? `\n      its reason: ${entry.why}` : ""}`);
        break;
      case "task": {
        const who = inside ? "a browser session ran for this task" : "THE PROCESS ran a browser session";
        put(entry, `${pad}${who}: ${entry.kind} ${short(entry.context, entry.kind === "sdi.file_disability_claim" ? 200 : 500)} -> ${short(entry.outcome, 700)}`);
        break;
      }
      case "told":
        if (within === "tell") put(entry, `      -> the person got this message (${entry.kind}).`);
        else put(entry, `${pad}${inside ? "the process then told the person" : "THE PROCESS told the person"} (${entry.kind}): ${quoted(entry.text)}`);
        break;
      case "asked": {
        const answer = entry.answer === undefined ? "nobody answered" : `the ${entry.audience} answered: ${quoted(entry.answer)}`;
        if (within === "ask") put(entry, `      -> ${answer}`);
        else put(entry, `${pad}${inside ? "the process then asked" : "THE PROCESS asked"} the ${entry.audience}: ${quoted(entry.question)} -> ${answer}`);
        break;
      }
      case "result":
        put(entry, `    RESULT of ${entry.tool}: ${short(entry.result, 900)}`);
        within = undefined;
        break;
      case "refused":
        put(entry, `    TURNED DOWN by the loop's checks, nothing happened: ${entry.reason}`);
        within = undefined;
        break;
      case "step_ended":
        put(entry, `THE STEP ENDED: ${entry.outcome}. ${entry.why}`);
        within = undefined;
        break;
    }
    if (entry.type === "choice" && entry.tool === "wait") within = undefined;
  }

  const ended = trial.timeline.findLast((entry) => entry.type === "step_ended");
  const noted = Object.entries(trial.knowledge.facts).filter(([, fact]) => fact.by !== "code:entry");
  lines.push(
    "",
    `--- At the end, ${when(trial.endedAt, trial.startedAt)} ---`,
    ended ? `The step had ended (${ended.type === "step_ended" ? ended.outcome : ""}). The run was ${trial.run.status}${trial.run.step ? `, in its step "${trial.run.step.name}"` : ""}.` : `The step was still under way, asleep until the next event. The run was ${trial.run.status}.`,
    `The model took ${trial.turns} turn${trial.turns === 1 ? "" : "s"}.${trial.turnError ? ` A turn failed: ${trial.turnError}` : ""}`,
    trial.openQuestions.length ? `Questions still open:\n${trial.openQuestions.map((open) => `- to the ${open.audience}: ${quoted(open.question)}`).join("\n")}` : "No question was left open.",
    noted.length ? `Facts added to the person's profile during the run:\n${noted.map(([key, fact]) => `- ${key} = ${short(fact.value, 120)} (by ${fact.by}, from ${fact.from.join(", ")})`).join("\n")}` : "No fact was added to the person's profile during the run.",
  );
  return lines.join("\n").trim();
}

/** What the model was given on its first turn, as text. */
export function describeLoopBrief(trial: LoopTrial): string {
  const brief = trial.brief;
  if (!brief) return "The model never got a turn.";
  return [
    `Step: ${brief.step}`,
    `Its goal, as the model read it: ${brief.goal}`,
    `The ways the step may end:\n${brief.outcomes.map((outcome) => `- ${outcome.id}: ${outcome.when}`).join("\n")}`,
    `Its tools:\n${brief.tools.map((tool) => `* ${tool.name}: ${tool.description}`).join("\n")}`,
    `The case as the model saw it on its first turn:\n${JSON.stringify(brief.facts, null, 1)}`,
  ].join("\n\n");
}

/**
 * What EDD's loop steps share: how a rule record is offered to the model in a
 * loop step, and the words for the facts the rules take.
 *
 * A loop step never lets the model work out a date or an amount. It reads the
 * rule, and the loop notes the answer as something known, with whether it is
 * good enough to put in a filing.
 */
import { decide, explain, goodForFiling, type AnyRule } from "@claire/leave-rules";
import { Refused, type LoopChoice, type LoopEntry, type LoopRule, type LoopTurnRequest } from "@claire/workflow";
import { dateFrom } from "./time.ts";

/** The facts California's rules take, in words a model can fill in. */
const FACT_WORDS: Record<string, string> = {
  disabilityStart: "the first day the person could not work",
  claimStart: "the day the claim begins",
  leaveStart: "the first day of the family leave",
  childArrived: "the day the child was born or placed",
  deliveryDate: "the day the baby was born",
  deliveryType: '"vaginal" or "cesarean"',
  noticeIssued: "the date on EDD's notice",
  highestQuarterWages: "wages in the best-paid quarter of the base period, as a number",
  basePeriodWages: "all wages in the base period, as a number",
};

/** A fact as the rules want it: a date as YYYY-MM-DD, an amount as a number. */
function plain(value: unknown): unknown {
  if (typeof value !== "string") return value;
  const date = dateFrom(value.trim());
  if (date) return date;
  const number = /^\$?\s?(\d[\d,]*(?:\.\d+)?)$/.exec(value.trim());
  return number ? Number(number[1]!.replace(/,/g, "")) : value.trim();
}

/** A rule record as something a loop step may read. */
export function readable(rule: AnyRule): LoopRule {
  return {
    about: `${rule.label}.`,
    needs: Object.fromEntries(rule.needs.map((name) => [name, FACT_WORDS[name] ?? name])),
    read(given) {
      const unknown = Object.keys(given).filter((name) => !rule.needs.includes(name));
      if (unknown.length) throw new Refused(`This rule takes ${rule.needs.join(", ")}, not ${unknown.join(", ")}.`);
      const decision = decide(rule, Object.fromEntries(Object.entries(given).map(([name, value]) => [name, plain(value)])));
      if (decision.status !== "decided") return { answer: decision, filing: false };
      const filing = goodForFiling(decision.standing);
      return { answer: { status: "decided", value: decision.value as unknown, inWords: explain(rule, decision), standing: decision.standing, goodForFiling: filing, lawAsOf: decision.asOf, restsOn: decision.because }, filing };
    },
  };
}

/** Rule records as the `rules` of a loop step, under their ids. */
export function readableRules(rules: readonly AnyRule[]): Record<string, LoopRule> {
  return Object.fromEntries(rules.map((rule) => [rule.id, readable(rule)]));
}

/** What the model was woken by on this turn, and what has happened since. */
export function turnOf(request: LoopTurnRequest): { wake: Extract<LoopEntry, { type: "wake" }>; since: LoopEntry[]; picked: string[]; last: LoopEntry | undefined } {
  const from = request.record.findLastIndex((entry) => entry.type === "wake");
  const wake = request.record[from] as Extract<LoopEntry, { type: "wake" }>;
  const since = request.record.slice(from + 1);
  return { wake, since, picked: since.flatMap((entry) => (entry.type === "choice" ? [entry.tool] : [])), last: since.at(-1) };
}

/**
 * A stand-in for the model in a loop step, with the plainest policy there is:
 * mail or a quiet stretch means read the Inbox, an overdue decision means
 * check the claim, and after one such task it waits. What the person writes
 * it leaves alone. For tests, and for a scripted run with no model: it reads
 * nothing and understands nothing.
 */
export function plainAgent(request: LoopTurnRequest): LoopChoice {
  const { wake, picked } = turnOf(request);
  if (picked.length) return { tool: "wait", why: "Done for now." };
  if (wake.name === "mail" || wake.name === "quiet") return { tool: "run_task", args: { task: "read_inbox" }, why: "There may be something new from EDD." };
  if (wake.name === "decision_due") return { tool: "run_task", args: { task: "check_claim" }, why: "A decision is overdue." };
  return { tool: "wait", why: "Nothing for me to do." };
}

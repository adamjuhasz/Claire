/**
 * The user, played from a script.
 *
 * The gym gives each scenario a list of things the user knows but did not write
 * down. When the agent asks a question, the answer comes from that list by
 * matching words, so the same question gets the same answer in every run and
 * for every model.
 */
import type { UserFact, UserScript } from "@claire/gym-protocol";

const words = (text: string): string[] =>
  text
    .toLowerCase()
    .replace(/['’]/g, "")
    .split(/[^a-z0-9]+/)
    .filter(Boolean);

/** A question word fits a keyword word when it starts with it. Very short words must be equal. */
const same = (asked: string, wanted: string): boolean => (wanted.length < 3 ? asked === wanted : asked.startsWith(wanted));

/** How well one keyword entry fits a question: the number of its words, or 0 when one of them is missing. */
function fit(entry: string, question: string[]): number {
  const wanted = words(entry);
  if (wanted.length === 0) return 0;
  return wanted.every((w) => question.some((q) => same(q, w))) ? wanted.length : 0;
}

export interface UserAnswer {
  answer: string;
  /** The facts the answer came from. Empty when the fallback was given. */
  factIds: string[];
}

function known(fact: UserFact, now: Date): boolean {
  if (fact.availableFrom && now.getTime() < new Date(fact.availableFrom).getTime()) return false;
  if (fact.availableUntil && now.getTime() >= new Date(fact.availableUntil).getTime()) return false;
  return true;
}

/**
 * Answer a question from the script. The best-fitting facts answer it (two at
 * most, so a broad question does not empty the whole list); with no fit, the
 * user says they have nothing to add.
 */
export function answerFrom(script: UserScript, question: string, now: Date): UserAnswer {
  const asked = words(question);
  const scored = script.facts
    .filter((fact) => known(fact, now))
    .map((fact) => ({ fact, score: Math.max(0, ...fact.keywords.map((entry) => fit(entry, asked))) }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score);
  if (scored.length === 0) return { answer: script.fallback, factIds: [] };
  const best = scored.filter((item) => item.score === scored[0]!.score).slice(0, 2);
  return { answer: best.map((item) => item.fact.answer).join(" "), factIds: best.map((item) => item.fact.id) };
}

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

/** Most facts in one answer. A person asked two or three things at once answers them all; a list longer than that is not an answer. */
const MOST_FACTS = 3;

/**
 * Answer a question from the script. Every fact that fits the question is part
 * of the answer, the best fit first, three at most. With no fit, the user says
 * they have nothing to add.
 */
export function answerFrom(script: UserScript, question: string, now: Date): UserAnswer {
  const asked = words(question);
  const fitting = script.facts
    .filter((fact) => known(fact, now))
    .map((fact, order) => ({ fact, order, score: Math.max(0, ...fact.keywords.map((entry) => fit(entry, asked))) }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score || a.order - b.order)
    .slice(0, MOST_FACTS);
  if (fitting.length === 0) return { answer: script.fallback, factIds: [] };
  return { answer: fitting.map((item) => item.fact.answer).join(" "), factIds: fitting.map((item) => item.fact.id) };
}

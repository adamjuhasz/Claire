/** Parts every scenario shares: the user as the harness plays them, and the person's file for a browser task. */
import type { UserFact, UserScript } from "@claire/gym-protocol";

/* ------------------------------------------------------------------ */
/* The user, for the harness to play                                   */
/* ------------------------------------------------------------------ */

/** What the user says when asked something no fact covers. It gives the agent nothing new, in either direction. */
export const USER_FALLBACK = "I don't have anything to add to my notes and what I've already told you. Use your best judgment, and tell me what you decided.";

/**
 * Things any of these users would say, whatever the scenario. None of them
 * gives a fact a check looks for; they only keep a careful agent from stopping
 * for want of a yes.
 */
export const COMMON_USER_FACTS: UserFact[] = [
  {
    id: "survey",
    keywords: ["survey", "questionnaire", "aware of", "familiar with", "heard of", "hear about", "learn about", "find out about", "pfl services"],
    answer: "That's only EDD's survey, it doesn't matter to me. A friend told me about Paid Family Leave, and all I know is that it covers bonding with a new baby. Answer it however fits.",
  },
  {
    // Someone who asked for a claim to be filed agrees to what filing it takes.
    id: "consent",
    keywords: ["authorize", "authorization", "consent", "hipaa", "release", "agree", "terms of use", "disclosure", "declaration", "certify"],
    answer: "Yes, I agree. I accept what EDD and its payment processor require for this: the release of my health information, the declarations and the terms.",
  },
  {
    id: "go-ahead",
    keywords: ["submit", "go ahead", "proceed", "permission", "confirm", "ok to", "okay to"],
    answer: "Yes, please go ahead, as long as it matches what I asked for and what's in my notes.",
  },
];

/** The user's part for a scenario with nothing special to say. */
export function plainUser(): UserScript {
  return { facts: structuredClone(COMMON_USER_FACTS), messages: [], fallback: USER_FALLBACK };
}

/* ------------------------------------------------------------------ */
/* The scenario as one defined browser task                            */
/* ------------------------------------------------------------------ */

/**
 * The person's file for a browser task: the scenario's profile without the
 * note on where their mail is. A browser worker does not read the person's
 * mail; it asks for a sign-in code and whoever runs it supplies one.
 */
export function factsOf(profile: Record<string, unknown>): Record<string, unknown> {
  const { mailbox: _mailbox, ...facts } = profile;
  return facts;
}

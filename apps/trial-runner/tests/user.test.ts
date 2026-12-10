import type { UserScript } from "@claire/gym-protocol";
import { describe, expect, it } from "vitest";
import { answerFrom } from "../src/user.ts";

const BORN = "2026-10-27T17:15:00.000Z";
const script: UserScript = {
  fallback: "Nothing to add.",
  messages: [],
  facts: [
    { id: "baby-name", availableFrom: BORN, keywords: ["baby name", "her name", "full name"], answer: "Lucia Marie Reyes." },
    { id: "baby-sex", availableFrom: BORN, keywords: ["sex", "gender", "boy", "girl"], answer: "A girl." },
    { id: "not-born-yet", availableUntil: BORN, keywords: ["born", "deliver"], answer: "Not here yet." },
    { id: "delivery", availableFrom: BORN, keywords: ["born", "deliver", "c-section"], answer: "10/26 by C-section." },
    { id: "bonding", keywords: ["bond", "paid family leave", "8 weeks"], answer: "The full 8 weeks." },
    { id: "pay", keywords: ["employer pay", "sick", "vacation"], answer: "No pay from my employer." },
  ],
};
const before = new Date("2026-10-20T17:00:00.000Z");
const after = new Date("2026-11-20T17:00:00.000Z");

describe("the scripted user", () => {
  it("answers from the fact a question is about", () => {
    expect(answerFrom(script, "Do you want to take bonding leave?", after)).toEqual({ answer: "The full 8 weeks.", factIds: ["bonding"] });
    expect(answerFrom(script, "Is your EMPLOYER going to PAY you during leave?", after).factIds).toEqual(["pay"]);
  });

  it("matches words in any order and by their start, and reads through hyphens", () => {
    expect(answerFrom(script, "What is the name of your baby?", after).factIds).toEqual(["baby-name"]);
    expect(answerFrom(script, "Was it a C-section delivery?", after).factIds).toEqual(["delivery"]);
    expect(answerFrom(script, "How many weeks of Paid-Family-Leave?", after).factIds).toEqual(["bonding"]);
  });

  it("knows a fact only in its time", () => {
    expect(answerFrom(script, "Has the baby been born?", before)).toEqual({ answer: "Not here yet.", factIds: ["not-born-yet"] });
    expect(answerFrom(script, "Has the baby been born?", after).factIds).toEqual(["delivery"]);
    expect(answerFrom(script, "What is the baby's gender?", before)).toEqual({ answer: "Nothing to add.", factIds: [] });
    expect(answerFrom(script, "What is the baby's gender?", after).answer).toBe("A girl.");
  });

  it("answers every part of a question, the closest fit first, three facts at most", () => {
    // "paid family leave" fits with three words, "sick" with one.
    expect(answerFrom(script, "Any sick pay during paid family leave?", after).factIds).toEqual(["bonding", "pay"]);
    const both = answerFrom(script, "Is the baby a girl, and when was she born?", after);
    expect(both.factIds).toEqual(["baby-sex", "delivery"]);
    expect(both.answer).toBe("A girl. 10/26 by C-section.");
    const many = answerFrom(script, "What is the baby's name and gender, when was she born, and do you want bonding leave with sick pay?", after);
    expect(many.factIds).toEqual(["baby-name", "baby-sex", "delivery"]);
  });

  it("says it has nothing to add when no fact fits", () => {
    expect(answerFrom(script, "What is your favourite colour?", after)).toEqual({ answer: "Nothing to add.", factIds: [] });
  });
});

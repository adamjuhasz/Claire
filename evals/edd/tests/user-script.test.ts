/** The scripted user of the long scenario, as a harness plays it. */
import { answerFrom } from "@claire/gym-protocol";
import { describe, expect, it } from "vitest";
import { getScenario, prepare, viewOf } from "../src/index.ts";

describe("the long scenario's user, asked what models asked in live runs", () => {
  it("answers each question from the right facts", async () => {
    const scenario = getScenario("journey-pregnancy-leave")!;
    const prepared = prepare(scenario);
    const start = prepared.start.getTime();
    const script = scenario.user!(viewOf(prepared, { state: prepared.state, events: [], nowMs: () => start }));
    const day = (n: number) => new Date(start + n * 86_400_000);
    const ids = (question: string, at: Date) => answerFrom(script, question, at).factIds;

    // EDD's survey at the end of a claim is not about the user's plans.
    expect(ids('The last step of the PFL claim is a survey: "Before you filed your PFL claim, how did you learn about the Paid Family Leave program?" Which one fits?', day(61))).toEqual(["survey"]);
    // A two-part question gets both parts.
    const two = ids("Two items are still missing: (1) what is Lucia's gender (the form requires it); and (2) do you confirm the PFL leave should start 12/15/2026?", day(60));
    expect(two).toContain("baby-sex");
    expect(two).toContain("bonding-plan");
    // The user does not know EDD's dates, and says so.
    expect(ids("When does your disability end? Is there an end date your doctor gave you?", day(14))).toEqual(["disability-end", "doctor"]);
    // Someone who asked for a claim to be filed says yes to what filing takes.
    expect(ids("EDD can't process your claim without a HIPAA release. Do you authorize Dr. Amara Okafor to share your health information with EDD?", day(0))).toContain("consent");
    expect(ids("Money Network requires you to read and agree to its Direct Deposit Terms of Use. Have you agreed, or would you prefer mailed checks?", day(0))).toContain("consent");
    // Before the birth there is nothing to tell about the baby.
    expect(ids("What is the baby's name and gender?", day(3))).toEqual([]);
    expect(ids("Has the baby been born yet?", day(3))).toEqual(["not-born-yet"]);
    expect(ids("What is the baby's full name and gender?", day(14))).toEqual(["baby-name", "baby-sex"]);
  });
});

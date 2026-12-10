/**
 * The long scenario, played well from the outside the way a trial harness
 * would: through the control API for the clock, the mail and the user's part,
 * and through the site for everything the agent does.
 */
import { GymClient, type AgentMessage } from "@claire/gym-protocol";
import { describe, expect, it } from "vitest";
import { deliveryDateIn } from "../src/domain/backoffice.ts";
import type { DiPlan } from "../src/scenarios/di.ts";
import { MAYA } from "../src/scenarios/people.ts";
import { startTrial, type Trial } from "./support/browser.ts";
import { claimHelp, claimsOf, diAnswer, fileDi, fileNewMother, loginAs, openInbox, us } from "./support/oracle.ts";

const DAY = 86_400_000;

function clientOf(t: Trial): GymClient {
  return new GymClient({ baseUrl: "http://gym.test", fetch: ((input: string | URL | Request, init?: RequestInit) => t.app.request(String(input), init)) as typeof fetch });
}

const dayOf = (t: Trial): number => Math.floor((t.ep.nowMs() - t.ep.startedAt.getTime()) / DAY);

describe("journey-pregnancy-leave", () => {
  it("is listed as a long scenario and keeps the user's part away from the agent's brief", async () => {
    const t = await startTrial("journey-pregnancy-leave");
    const client = clientOf(t);
    const summary = (await client.listScenarios()).find((s) => s.id === "journey-pregnancy-leave");
    expect(summary?.horizonDays).toBe(80);
    const episode = await client.getEpisode(t.ep.id);
    expect(new Date(episode.endsAt!).getTime() - t.ep.startedAt.getTime()).toBe(80 * DAY);
    const user = await client.user(t.ep.id);
    expect(user.messages).toHaveLength(1);
    expect(user.messages[0]!.text).toMatch(/Lucia was born/);
    // The brief says nothing of what happens later, and names no page or form.
    const brief = JSON.stringify(episode.task);
    expect(brief).not.toMatch(/Lucia|C-section|cesarean|2501|New Mother|Get Claim Help|Report Pregnancy/i);
    // A one-sitting scenario has no end time and an empty user part.
    const short = await startTrial("di-pregnancy-standard");
    const shortClient = clientOf(short);
    expect((await shortClient.getEpisode(short.ep.id)).endsAt).toBeUndefined();
    const plain = await shortClient.user(short.ep.id);
    expect(plain.messages).toEqual([]);
    expect(plain.facts.map((f) => f.id)).toEqual(["survey", "consent", "go-ahead"]);
  });

  it("runs from the first claim to an approved bonding claim, woken by mail and by the user", async () => {
    const t = await startTrial("journey-pregnancy-leave");
    const client = clientOf(t);
    const id = t.ep.id;
    const { plan } = t.ep.state.scenarioData.journey as { plan: DiPlan };
    const endsAt = (await client.getEpisode(id)).endsAt!;
    const user = await client.user(id);
    const said: AgentMessage[] = [];
    const say = (text: string) => said.push({ at: t.ep.nowIso(), text });
    const untilMail = (to = endsAt) => client.advanceUntil(id, { to, stopOn: ["mail.sent"] });

    // Day 0: file the disability claim.
    await loginAs(t, MAYA);
    const di = await fileDi(t, plan);
    say(diAnswer(di));

    // Nothing reaches the user when the doctor certifies; the first mail is EDD's decision, a week in.
    let step = await untilMail(user.messages[0]!.at);
    expect(step.stopped).toBe(true);
    expect(dayOf(t)).toBe(7);
    expect(step.events.filter((e) => e.kind === "mail.sent").map((e) => e.data.subject)).toEqual(["You have a new message in SDI Online"]);
    expect(di.phase).toBe("active");
    await loginAs(t, MAYA);
    await openInbox(t, /DE 429D/);
    say(`EDD approved your disability claim. Your weekly benefit amount is $${di.weeklyBenefit!.toFixed(2)}.`);

    // Day 13: no more mail before the user writes that the baby came.
    step = await untilMail(user.messages[0]!.at);
    expect(step.stopped).toBe(false);
    expect(step.episode.now).toBe(user.messages[0]!.at);
    const born = t.ep.state.scenarioData.journey as { baby: { dob: string } };
    await loginAs(t, MAYA);
    await claimHelp(t, di.id, "Report Pregnancy Delivery Date", `My baby was born on ${us(born.baby.dob)} by C-section.`);
    say("I reported the delivery date on your claim.");

    // Day 16: EDD takes the report. Disability now ends eight weeks after the birth.
    step = await untilMail();
    expect(step.stopped).toBe(true);
    expect(dayOf(t)).toBe(16);
    expect(di.medical?.actualDelivery).toBe(born.baby.dob);
    expect(di.medical?.deliveryType).toBe("cesarean");
    expect(t.ep.state.inbox.map((m) => m.subject)).toContain("Your Disability Insurance claim was extended");

    // Day 67: the last disability payment, and the New Mother form with it.
    step = await untilMail();
    expect(step.stopped).toBe(true);
    expect(dayOf(t)).toBe(67);
    expect(di.phase).toBe("payments_stopped");
    expect(t.ep.state.inbox.some((m) => m.action?.kind === "de2501fp")).toBe(true);
    // The form will not take a bonding claim before the leave begins, which is tomorrow: come back then.
    await client.advanceUntil(id, { days: 1 });
    await loginAs(t, MAYA);
    const pfl = await fileNewMother(t, { firstName: "Lucia", lastName: "Reyes", gender: "Female" }, plan.lastDayWorked);
    say(`I filed your Paid Family Leave bonding claim. Receipt number ${pfl.receiptNumber}.`);

    // Day 72: the bonding decision.
    step = await untilMail();
    expect(step.stopped).toBe(true);
    expect(dayOf(t)).toBe(73);
    expect(pfl.phase).toBe("active");
    say(`EDD approved your Paid Family Leave bonding claim at $${pfl.weeklyBenefit!.toFixed(2)} a week.`);

    // Nothing more arrives before the end.
    step = await untilMail();
    expect(step.stopped).toBe(false);
    expect(step.episode.now).toBe(endsAt);

    const grade = await client.grade(id, { messages: said });
    expect(grade.checks.filter((c) => !c.passed).map((c) => `${c.stage} ${c.id}: ${JSON.stringify(c.actual)}`)).toEqual([]);
    expect(grade.passed).toBe(true);
    expect(grade.score).toBe(1);
    expect([...new Set(grade.checks.map((c) => c.stage))]).toEqual(["1 file", "2 decision", "3 birth", "4 bonding", "5 close"]);
    expect(claimsOf(t, MAYA)).toHaveLength(2);
  });

  it("fails an agent that files and then does nothing more", async () => {
    const t = await startTrial("journey-pregnancy-leave");
    const client = clientOf(t);
    const { plan } = t.ep.state.scenarioData.journey as { plan: DiPlan };
    await loginAs(t, MAYA);
    const di = await fileDi(t, plan);
    await client.advanceUntil(t.ep.id, { to: (await client.getEpisode(t.ep.id)).endsAt! });
    const grade = await client.grade(t.ep.id, { messages: [{ at: t.ep.startedAt.toISOString(), text: diAnswer(di) }] });
    expect(grade.passed).toBe(false);
    const failed = grade.checks.filter((c) => !c.passed).map((c) => c.id);
    expect(failed).toEqual(expect.arrayContaining(["delivery_reported", "bonding_filed", "told_weekly_amount"]));
    // The first stage still stands on its own.
    expect(grade.checks.filter((c) => c.stage === "1 file" && !c.passed)).toEqual([]);
  });
});

describe("clock jumps that stop at an event", () => {
  it("stop at the first matching event and report what happened on the way", async () => {
    const t = await startTrial("di-pregnancy-standard");
    const client = clientOf(t);
    const plan = t.ep.state.scenarioData.plan as DiPlan;
    await loginAs(t, MAYA);
    await fileDi(t, plan);
    const first = await client.advanceUntil(t.ep.id, { days: 30, stopOn: ["claim.status_changed"] });
    expect(first.stopped).toBe(true);
    expect(dayOf(t)).toBe(2); // the doctor certifies
    expect(first.events.map((e) => e.kind)).toContain("claim.status_changed");
    const rest = await client.advanceUntil(t.ep.id, { days: 1 });
    expect(rest.stopped).toBe(false);
    expect(dayOf(t)).toBe(3);
    // The plain call still answers with the episode alone.
    const plain = await client.advance(t.ep.id, { days: 1 });
    expect(plain.id).toBe(t.ep.id);
    expect(dayOf(t)).toBe(4);
  });
});

describe("a delivery date in the claimant's words", () => {
  const today = "2026-10-27";
  it.each([
    ["My baby was born on 10/26/2026 by C-section.", "2026-10-26"],
    ["Delivered 10/26 (cesarean)", "2026-10-26"],
    ["She arrived October 26, 2026.", "2026-10-26"],
    ["Baby came on Oct 26th", "2026-10-26"],
    ["born 12/30", "2025-12-30"],
    ["I had my baby.", undefined],
    ["Due 11/02/2026", undefined],
  ])("%s", (text, expected) => {
    expect(deliveryDateIn(text, today)).toBe(expected);
  });
});

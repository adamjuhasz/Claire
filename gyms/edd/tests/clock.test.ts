/** The control API's clock, and how the back office reads a date out of a claimant's own words. */
import { GymClient } from "@claire/gym-protocol";
import { describe, expect, it } from "vitest";
import { deliveryDateIn } from "../src/domain/backoffice.ts";
import type { DiPlan } from "../src/seed/cases.ts";
import { MAYA } from "../src/seed/people.ts";
import { startTrial, type Trial } from "../src/testing/browser.ts";
import { fileDi, loginAs } from "../src/testing/oracle.ts";

const DAY = 86_400_000;

function clientOf(t: Trial): GymClient {
  return new GymClient({ baseUrl: "http://gym.test", fetch: ((input: string | URL | Request, init?: RequestInit) => t.app.request(String(input), init)) as typeof fetch });
}

const dayOf = (t: Trial): number => Math.floor((t.ep.nowMs() - t.ep.startedAt.getTime()) / DAY);

describe("clock jumps that stop at an event", () => {
  it("stop at the first matching event and report what happened on the way", async () => {
    const t = await startTrial("claimant");
    const client = clientOf(t);
    const plan = t.notes.plan as DiPlan;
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

/**
 * A seed taken on one gym and begun on another: the engine's part names the
 * first gym's address in its workflow input and its tasks, and has to name the
 * second's before a browser is sent anywhere.
 */
import { startGym } from "@claire/edd-gym";
import { GymClient } from "@claire/gym-protocol";
import { describe, expect, it } from "vitest";
import { getScenario, rebound, startEpisode, type EvalSeed } from "../src/index.ts";

describe("a seed begun on another site", () => {
  it("turns an address on the old site into the same address on the new one, and nothing else", () => {
    const part = {
      input: { site: { startUrl: "http://127.0.0.1:4010/myedd/s/login" } },
      // The engine keeps some columns as text: the address sits inside a string of JSON.
      history: JSON.stringify({ task: { startUrl: "http://127.0.0.1:4010/myedd/s/login" }, said: "See http://127.0.0.1:40101/other and http://127.0.0.1:4010." }),
    };
    const moved = rebound(part, "http://127.0.0.1:4010", "http://127.0.0.1:5555");
    expect(moved.input.site.startUrl).toBe("http://127.0.0.1:5555/myedd/s/login");
    expect(JSON.parse(moved.history)).toEqual({ task: { startUrl: "http://127.0.0.1:5555/myedd/s/login" }, said: "See http://127.0.0.1:40101/other and http://127.0.0.1:5555." });
    // The same site, or a seed that does not say where it was taken: left as it is.
    expect(rebound(part, "http://127.0.0.1:4010", "http://127.0.0.1:4010")).toBe(part);
    expect(rebound(part, undefined, "http://127.0.0.1:5555")).toBe(part);
  });

  it("hands the process a seed that points at the gym the trial runs on", async () => {
    const scenario = getScenario("journey-pregnancy-leave")!;
    const [one, two] = [await startGym(), await startGym()];
    try {
      expect(one.origin).not.toBe(two.origin);
      const first = await startEpisode(new GymClient({ baseUrl: one.origin }), scenario, { seed: 4 });
      expect(first.brief.startUrl.startsWith(one.origin)).toBe(true);
      // The engine's part as a run would leave it: the workflow's input, with the site's address as the first gym gave it.
      const process = { engine: { runs: [{ input: JSON.stringify({ site: { startUrl: first.brief.startUrl } }) }] } } as unknown as EvalSeed["process"];
      const seed = JSON.parse(JSON.stringify(await first.snapshot(process))) as EvalSeed;
      expect(seed.origin).toBe(one.origin);
      await first.close();

      const second = await startEpisode(new GymClient({ baseUrl: two.origin }), scenario, { from: seed });
      const held = JSON.stringify(second.seed);
      expect(held).toContain(`${two.origin}/myedd/s/login`);
      expect(held).not.toContain(one.origin);
      expect(second.seed.number).toBe(4);
      await second.close();
    } finally {
      await one.close();
      await two.close();
    }
  });
});

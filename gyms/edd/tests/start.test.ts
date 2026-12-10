import { afterEach, describe, expect, it } from "vitest";
import { GymApiError, GymClient } from "@claire/gym-protocol";
import { startGym, UnknownScenarioError, type RunningGym } from "../src/index.ts";

/**
 * The path a trial runner takes: start the gym in-process on a free port, then
 * use nothing but HTTP and the protocol client.
 */
describe("startGym", () => {
  let gym: RunningGym | undefined;

  afterEach(async () => {
    await gym?.close();
    gym = undefined;
  });

  it("serves the sites and the control API on a free port", async () => {
    gym = await startGym();
    expect(gym.port).toBeGreaterThan(0);
    expect(gym.origin).toBe(`http://127.0.0.1:${gym.port}`);

    const client = new GymClient({ baseUrl: gym.origin });
    expect((await client.health()).ok).toBe(true);
    expect((await client.listScenarios()).length).toBeGreaterThan(0);

    const episode = await client.createEpisode({ scenarioId: "di-pregnancy-standard", timeScale: 0 });
    expect(episode.enterUrl.startsWith(gym.origin)).toBe(true);

    const entered = await fetch(episode.enterUrl, { redirect: "manual" });
    expect(entered.status).toBe(302);
    expect(entered.headers.get("set-cookie")).toContain("gym_episode=");

    const login = await fetch(`${gym.origin}/myedd/s/login`);
    expect(login.status).toBe(200);
    expect(await login.text()).toContain("This is not the Employment Development Department");

    expect(await client.mail(episode.id)).toEqual([]);
    const graded = await client.grade(episode.id);
    expect(graded.passed).toBe(false);
  });

  it("runs two gyms side by side without sharing episodes", async () => {
    gym = await startGym();
    const other = await startGym();
    try {
      expect(other.port).not.toBe(gym.port);
      const episode = await new GymClient({ baseUrl: gym.origin }).createEpisode({ scenarioId: "di-pregnancy-standard" });
      const missing = new GymClient({ baseUrl: other.origin }).getEpisode(episode.id);
      await expect(missing).rejects.toBeInstanceOf(GymApiError);
    } finally {
      await other.close();
    }
  });

  it("stops serving after close", async () => {
    gym = await startGym();
    const { origin } = gym;
    await gym.close();
    gym = undefined;
    await expect(fetch(`${origin}/__gym/health`)).rejects.toThrow();
  });

  it("rejects an unknown default scenario and a port in use", async () => {
    await expect(startGym({ scenario: "no-such-scenario" })).rejects.toBeInstanceOf(UnknownScenarioError);
    gym = await startGym();
    await expect(startGym({ port: gym.port })).rejects.toMatchObject({ code: "EADDRINUSE" });
  });
});

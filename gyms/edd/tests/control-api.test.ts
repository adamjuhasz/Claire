/** The control API a trial harness drives, through the typed client. */
import { GymApiError, GymClient } from "@claire/gym-protocol";
import { describe, expect, it } from "vitest";
import { createApp, EpisodeStore } from "../src/index.ts";
import { MAYA } from "../src/scenarios/people.ts";
import { TestBrowser } from "./support/browser.ts";

function gym() {
  const store = new EpisodeStore("di-pregnancy-standard");
  const app = createApp(store);
  const client = new GymClient({ baseUrl: "http://gym.test", fetch: ((input: string | URL | Request, init?: RequestInit) => app.request(String(input), init)) as typeof fetch });
  return { store, app, client };
}

describe("control API", () => {
  it("reports health and lists the scenarios", async () => {
    const { client } = gym();
    expect((await client.health()).ok).toBe(true);
    const scenarios = await client.listScenarios();
    expect(scenarios).toHaveLength(22);
    expect(new Set(scenarios.map((s) => s.id)).size).toBe(22);
    // All but two can be run as one defined browser task: one is two tasks, the other a whole process.
    expect(scenarios.filter((s) => !s.definedTask).map((s) => s.id)).toEqual(["di-profile-update-then-file", "journey-pregnancy-leave"]);
    for (const s of scenarios) {
      expect(s.title.length, s.id).toBeGreaterThan(5);
      expect(["easy", "medium", "hard"], s.id).toContain(s.difficulty);
    }
  });

  it("creates an episode with a task brief the agent can work from", async () => {
    const { client, app } = gym();
    const episode = await client.createEpisode({ scenarioId: "pfl-father-bonding", timeScale: 0, seed: 7 });
    expect(episode.id).toMatch(/^ep-/);
    expect(episode.seed).toBe(7);
    expect(episode.now).toBe(new Date("2026-10-14T09:30:00-07:00").toISOString());
    expect(episode.task.instruction).toMatch(/Paid Family Leave/);
    expect(episode.task.startUrl).toBe("http://gym.test/myedd/s/login");
    expect(episode.enterUrl).toBe(`http://gym.test/__gym/enter/${episode.id}`);
    expect(episode.task.documents.map((d) => d.name)).toEqual(["hospital-discharge-summary.pdf", "birth-certificate.pdf", "IMG_2041.heic"]);
    // The brief never carries the answer key.
    expect(JSON.stringify(episode.task)).not.toMatch(/wrong_document|acceptable|emp_sierra/);
    const file = await app.request(episode.task.documents[1]!.url);
    expect(file.headers.get("content-type")).toBe("application/pdf");
    expect(new TextDecoder().decode(await file.arrayBuffer()).startsWith("%PDF-")).toBe(true);
  });

  it("binds a browser to its episode through the enter URL", async () => {
    const { client, app, store } = gym();
    const one = await client.createEpisode({ scenarioId: "di-pregnancy-standard", timeScale: 0 });
    const two = await client.createEpisode({ scenarioId: "di-pregnancy-standard", timeScale: 0 });
    const b = new TestBrowser(app);
    await b.goto(`/__gym/enter/${two.id}`);
    expect(b.path).toBe("/myedd/s/login");
    await b.apex("SelfRegistration.dologin", { username: MAYA.email, password: "wrong" });
    expect(store.get(two.id)!.events.some((e) => e.kind === "auth.login_failed")).toBe(true);
    expect(store.get(one.id)!.events.some((e) => e.kind === "auth.login_failed")).toBe(false);
  });

  it("serves events after a sequence number, the mailbox and the full state", async () => {
    const { client, app } = gym();
    const episode = await client.createEpisode({ scenarioId: "di-pregnancy-standard", timeScale: 0 });
    const b = new TestBrowser(app);
    await b.goto(`/__gym/enter/${episode.id}`);
    const first = await client.events(episode.id);
    const { stateToken, hashEmail } = await b.apex<{ stateToken: string; hashEmail: string }>("SelfRegistration.dologin", { username: MAYA.email, password: MAYA.password });
    // What the verification page does when "Send Email" is pressed.
    const { defaultFactorId } = await b.apex<{ defaultFactorId: string }>("MFAChallenge.findFactor", { userId: hashEmail });
    await b.apex("MFAChallenge.mfaChallenge", { stateToken, factorId: defaultFactorId });
    const later = await client.events(episode.id, first.at(-1)!.seq);
    expect(later.every((e) => e.seq > first.at(-1)!.seq)).toBe(true);
    expect(later.map((e) => e.kind)).toEqual(expect.arrayContaining(["auth.login", "mail.sent"]));
    const mail = (await (await app.request(`http://gym.test/__gym/episodes/${episode.id}/mail?channel=email`)).json()) as Array<{ subject: string; body: string }>;
    expect(mail.at(-1)!.subject).toBe("myEDD Verification Code");
    expect(mail.at(-1)!.body).toMatch(/\b\d{6}\b/);
    const snapshot = await client.snapshot(episode.id);
    expect((snapshot.state as { accounts: unknown[] }).accounts).toHaveLength(1);
  });

  it("moves the clock, runs back-office actions, flips faults and grades", async () => {
    const { client, store } = gym();
    const episode = await client.createEpisode({ scenarioId: "di-duplicate-claim", timeScale: 0 });
    const claimId = store.get(episode.id)!.state.claims[0]!.id;
    const moved = await client.advance(episode.id, { days: 2, hours: 3 });
    expect(new Date(moved.now).getTime() - new Date(episode.now).getTime()).toBe((2 * 24 + 3) * 3_600_000);
    await expect(client.advance(episode.id, { to: episode.now })).rejects.toBeInstanceOf(GymApiError);

    await client.backoffice(episode.id, "certify", { claimId });
    expect(store.get(episode.id)!.state.claims[0]!.phase).toBe("pending_review");
    await client.backoffice(episode.id, "adjudicate", { claimId });
    expect(store.get(episode.id)!.state.claims[0]!.phase).toBe("active");
    await expect(client.backoffice(episode.id, "no-such-action", {})).rejects.toBeInstanceOf(GymApiError);
    await expect(client.backoffice(episode.id, "certify", { claimId: "DI-0000" })).rejects.toBeInstanceOf(GymApiError);

    const withFaults = await client.setFaults(episode.id, { maintenance: true, latencyMs: 0 });
    expect(withFaults.faults.maintenance).toBe(true);

    const grade = await client.grade(episode.id, { finalAnswer: "" });
    expect(grade.scenarioId).toBe("di-duplicate-claim");
    expect(grade.passed).toBe(false);

    expect(await client.deleteEpisode(episode.id)).toEqual({ deleted: true });
    await expect(client.getEpisode(episode.id)).rejects.toMatchObject({ status: 404 });
  });

  it("answers bad requests with a JSON error", async () => {
    const { client, app } = gym();
    await expect(client.createEpisode({ scenarioId: "nope" })).rejects.toMatchObject({ status: 404, body: { error: "unknown_scenario" } });
    await expect(client.createEpisode({ scenarioId: "di-pregnancy-standard", now: "not a date" })).rejects.toMatchObject({ status: 400 });
    const missing = await app.request("http://gym.test/__gym/nothing-here");
    expect(missing.status).toBe(404);
    expect(((await missing.json()) as { error: string }).error).toBe("not_found");
  });

  it("gives the same episode for the same seed", async () => {
    const { client } = gym();
    const a = await client.createEpisode({ scenarioId: "di-two-employers", timeScale: 0, seed: 3 });
    const b = await client.createEpisode({ scenarioId: "di-two-employers", timeScale: 0, seed: 3 });
    expect(a.task).toEqual(b.task);
    const strip = (s: unknown) => JSON.stringify(s);
    expect(strip((await client.snapshot(a.id)).state)).toBe(strip((await client.snapshot(b.id)).state));
  });
});

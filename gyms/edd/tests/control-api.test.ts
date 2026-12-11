/** The control API a trial harness drives, through the typed client. */
import { GymApiError, GymClient } from "@claire/gym-protocol";
import { describe, expect, it } from "vitest";
import { createApp, EpisodeStore, getSituation, listSituations } from "../src/index.ts";
import { MAYA } from "../src/seed/people.ts";
import { TestBrowser } from "../src/testing/browser.ts";

function gym() {
  const store = new EpisodeStore();
  const app = createApp(store);
  const client = new GymClient({ baseUrl: "http://gym.test", fetch: ((input: string | URL | Request, init?: RequestInit) => app.request(String(input), init)) as typeof fetch });
  return { store, app, client };
}

describe("control API", () => {
  it("reports health and lists the starting states", async () => {
    const { client } = gym();
    expect((await client.health()).ok).toBe(true);
    const situations = await client.listSituations();
    expect(situations.map((s) => s.id)).toEqual(listSituations().map((s) => s.id));
    expect(new Set(situations.map((s) => s.id)).size).toBe(situations.length);
    for (const s of situations) {
      expect(s.summary.length, s.id).toBeGreaterThan(20);
      expect(Number.isNaN(new Date(s.defaultNow).getTime()), s.id).toBe(false);
    }
  });

  it("creates an episode from a named starting state, and says nothing about a task", async () => {
    const { client } = gym();
    const episode = await client.createEpisode({ situation: "new-father", timeScale: 0, seed: 7 });
    expect(episode.id).toMatch(/^ep-/);
    expect(episode.seed).toBe(7);
    expect(episode.now).toBe(new Date("2026-10-14T09:30:00-07:00").toISOString());
    expect(episode.startedAt).toBe(episode.now);
    expect(episode.startUrl).toBe("http://gym.test/myedd/s/login");
    expect(episode.enterUrl).toBe(`http://gym.test/__gym/enter/${episode.id}`);
    expect(Object.keys(episode).sort()).toEqual(["createdAt", "enterUrl", "faults", "id", "now", "seed", "startUrl", "startedAt", "timeScale"]);
  });

  it("creates an episode from records handed in, and keeps no answer key", async () => {
    const { client, store } = gym();
    const seeded = getSituation("claim-paying")!.build({ start: new Date("2026-10-14T09:30:00-07:00"), seed: 3 });
    const episode = await client.createEpisode({ state: seeded.state, now: "2026-10-14T09:30:00-07:00", timeScale: 0, seed: 3, startPath: "/mail" });
    expect(episode.startUrl).toBe("http://gym.test/mail");
    const held = (await client.snapshot(episode.id)).state as Record<string, unknown>;
    expect(held).toEqual(JSON.parse(JSON.stringify(seeded.state)));
    // What the seed knows about the state (the plan, the delivery date) stays with whoever built it.
    expect(Object.keys(held)).not.toContain("notes");
    expect(JSON.stringify(held)).not.toContain("fixtureClaimIds");
    // The episode has its own copy: changing what was sent changes nothing on the site.
    seeded.state.claims.length = 0;
    expect(store.get(episode.id)!.state.claims).toHaveLength(1);
  });

  it("has no route that knows a task or gives a grade", async () => {
    const { client, app } = gym();
    const episode = await client.createEpisode({ timeScale: 0 });
    for (const [method, path] of [["GET", "/scenarios"], ["GET", `/episodes/${episode.id}/user`], ["POST", `/episodes/${episode.id}/grade`], ["GET", `/episodes/${episode.id}/files/birth-certificate.pdf`]] as const) {
      const response = await app.request(`http://gym.test/__gym${path}`, { method });
      expect(response.status, path).toBe(404);
    }
  });

  it("binds a browser to its episode through the enter URL", async () => {
    const { client, app, store } = gym();
    const one = await client.createEpisode({ situation: "claimant", timeScale: 0 });
    const two = await client.createEpisode({ situation: "claimant", timeScale: 0 });
    const b = new TestBrowser(app);
    await b.goto(`/__gym/enter/${two.id}`);
    expect(b.path).toBe("/myedd/s/login");
    await b.apex("SelfRegistration.dologin", { username: MAYA.email, password: "wrong" });
    expect(store.get(two.id)!.events.some((e) => e.kind === "auth.login_failed")).toBe(true);
    expect(store.get(one.id)!.events.some((e) => e.kind === "auth.login_failed")).toBe(false);
  });

  it("serves events after a sequence number, the mailbox and the full state", async () => {
    const { client, app } = gym();
    const episode = await client.createEpisode({ situation: "claimant", timeScale: 0 });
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

  it("moves the clock, runs back-office actions and flips faults", async () => {
    const { client, store } = gym();
    const episode = await client.createEpisode({ situation: "claim-waiting-on-doctor", timeScale: 0 });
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

    expect(await client.deleteEpisode(episode.id)).toEqual({ deleted: true });
    await expect(client.getEpisode(episode.id)).rejects.toMatchObject({ status: 404 });
  });

  it("answers bad requests with a JSON error", async () => {
    const { client, app } = gym();
    await expect(client.createEpisode({ situation: "nope" })).rejects.toMatchObject({ status: 404, body: { error: "unknown_situation" } });
    await expect(client.createEpisode({ situation: "claimant", now: "not a date" })).rejects.toMatchObject({ status: 400 });
    await expect(client.createEpisode({ state: { accounts: [] } })).rejects.toMatchObject({ status: 400 });
    await expect(client.createEpisode({ state: {}, situation: "claimant" })).rejects.toMatchObject({ status: 400 });
    await expect(client.createEpisode({ startPath: "//elsewhere.example" })).rejects.toMatchObject({ status: 400 });
    const missing = await app.request("http://gym.test/__gym/nothing-here");
    expect(missing.status).toBe(404);
    expect(((await missing.json()) as { error: string }).error).toBe("not_found");
  });

  it("gives the same episode for the same seed", async () => {
    const { client } = gym();
    const a = await client.createEpisode({ situation: "claim-with-notices", timeScale: 0, seed: 3 });
    const b = await client.createEpisode({ situation: "claim-with-notices", timeScale: 0, seed: 3 });
    const strip = (s: unknown) => JSON.stringify(s);
    expect(strip((await client.snapshot(a.id)).state)).toBe(strip((await client.snapshot(b.id)).state));
  });

  it("lets an episode go on from another's snapshot: its records, its clock and its place in the number stream", async () => {
    const { client, store } = gym();
    const a = await client.createEpisode({ situation: "claim-with-notices", timeScale: 0, seed: 3 });
    const first = store.get(a.id)!;
    // The site makes some numbers up, as it does for a receipt or a sign-in.
    const before = [first.rng.digits(8), first.rng.digits(8)];
    const snapshot = await client.snapshot(a.id);
    expect(snapshot.random).toBe(first.rng.position);
    const next = [first.rng.digits(8), first.rng.digits(8)];

    const b = await client.createEpisode({ state: snapshot.state, now: snapshot.episode.now, timeScale: 0, seed: 3, random: snapshot.random });
    const second = store.get(b.id)!;
    expect(JSON.stringify(second.state)).toBe(JSON.stringify(snapshot.state));
    expect(second.nowIso()).toBe(snapshot.episode.now);
    // It makes up what the first would have made up next, and not the first one's numbers again.
    expect([second.rng.digits(8), second.rng.digits(8)]).toEqual(next);
    expect(next).not.toEqual(before);
    // Without the place in the stream, an episode of the same seed starts the stream over.
    const c = store.get((await client.createEpisode({ state: snapshot.state, now: snapshot.episode.now, timeScale: 0, seed: 3 })).id)!;
    expect([c.rng.digits(8), c.rng.digits(8)]).toEqual(before);

    await expect(client.createEpisode({ situation: "claimant", random: 5 })).rejects.toMatchObject({ status: 400 });
    await expect(client.createEpisode({ state: snapshot.state, random: -1 })).rejects.toMatchObject({ status: 400 });
  });
});

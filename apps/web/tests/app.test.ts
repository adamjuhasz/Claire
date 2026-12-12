import { writeFileSync } from "node:fs";
import { join } from "node:path";
import type { SessionRecord } from "@claire/orchestrator";
import { describe, expect, it } from "vitest";
import { createApp, sniff } from "../src/app.tsx";
import type { Service } from "../src/service.ts";
import { answerAll, fixedReader, person, testService } from "./helpers.ts";

/** A browser, as far as these tests need one: it keeps cookies and follows nothing by itself. */
function browser(service: Service, options: Parameters<typeof createApp>[1] = { showCodes: true }) {
  const app = createApp(service, options);
  const jar = new Map<string, string>();
  const send = async (method: string, path: string, body?: Record<string, string> | FormData, headers: Record<string, string> = {}) => {
    const response = await app.request(path, {
      method,
      headers: { cookie: [...jar].map(([name, value]) => `${name}=${value}`).join("; "), ...headers },
      body: body instanceof FormData ? body : body ? new URLSearchParams(body) : undefined,
    });
    for (const cookie of response.headers.getSetCookie()) {
      const [pair = ""] = cookie.split(";");
      const [name = "", value = ""] = pair.split("=");
      if (/max-age=0/i.test(cookie) || value === "") jar.delete(name);
      else jar.set(name, value);
    }
    return response;
  };
  return {
    jar,
    get: (path: string, headers?: Record<string, string>) => send("GET", path, undefined, headers),
    post: (path: string, body: Record<string, string> | FormData = {}, headers?: Record<string, string>) => send("POST", path, body, headers),
    async signIn(email: string) {
      await send("POST", "/sign-in", { email });
      const page = await (await send("GET", "/sign-in/code")).text();
      const code = /Your code is <b>(\d{6})<\/b>/.exec(page)![1]!;
      return send("POST", "/sign-in/code", { code });
    },
  };
}

describe("signing in on the site", () => {
  it("takes an email, shows the code page, and signs in with the code", async () => {
    const { service, mail } = testService();
    const me = browser(service);
    expect((await me.get("/cases")).headers.get("location")).toBe("/");
    const asked = await me.post("/sign-in", { email: "maya@example.com" });
    expect(asked.status).toBe(303);
    expect(asked.headers.get("location")).toBe("/sign-in/code");
    expect(mail).toHaveLength(1);
    const signed = await me.signIn("maya@example.com");
    expect(signed.headers.get("location")).toBe("/cases");
    expect(signed.headers.getSetCookie().find((cookie) => cookie.startsWith("claire_session="))).toMatch(/HttpOnly; SameSite=Lax/);
    expect((await me.get("/cases")).status).toBe(200);
    await me.post("/sign-out");
    expect((await me.get("/cases")).status).toBe(303);
  });

  it("does not show codes unless it is run that way, and marks the cookie Secure on https", async () => {
    const { service } = testService();
    const me = browser(service, { publicUrl: "https://claire.example" });
    await me.post("/sign-in", { email: "maya@example.com" }, { origin: "https://claire.example" });
    expect(await (await me.get("/sign-in/code")).text()).not.toContain("Your code is");
    const { service: two, mail } = testService();
    const app = createApp(two, { publicUrl: "https://claire.example" });
    await two.auth.sendCode("maya@example.com");
    const code = /\d{6}/.exec(mail[0]!.text)![0];
    const response = await app.request("/sign-in/code", { method: "POST", headers: { cookie: "claire_email=maya%40example.com" }, body: new URLSearchParams({ code }) });
    expect(response.headers.getSetCookie().find((cookie) => cookie.startsWith("claire_session="))).toMatch(/Secure/);
    expect(response.headers.get("strict-transport-security")).toContain("max-age");
  });

  it("refuses a form sent from another site", async () => {
    const { service } = testService();
    const me = browser(service);
    await me.signIn("maya@example.com");
    expect((await me.post("/cases", { kind: "maternity" }, { "sec-fetch-site": "cross-site" })).status).toBe(403);
    expect((await me.post("/cases", { kind: "maternity" }, { origin: "https://evil.example" })).status).toBe(403);
    expect((await me.post("/cases", { kind: "maternity" }, { "sec-fetch-site": "same-origin" })).status).toBe(303);
    expect(service.store.cases(person(service).id)).toHaveLength(1);
  });

  it("sends every page with headers that keep it private and hard to misuse", async () => {
    const { service } = testService();
    const response = await browser(service).get("/");
    expect(response.headers.get("content-security-policy")).toContain("script-src 'self'");
    expect(response.headers.get("content-security-policy")).toContain("frame-ancestors 'none'");
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(response.headers.get("x-robots-tag")).toContain("noindex");
    expect(response.headers.get("x-content-type-options")).toBe("nosniff");
    const css = await browser(service).get("/assets/app.css?v=1");
    expect(css.headers.get("cache-control")).toContain("immutable");
  });
});

describe("a case on the site", () => {
  it("is shown to its owner and looks like nothing to anyone else", async () => {
    const { service } = testService();
    const maya = browser(service);
    await maya.signIn("maya@example.com");
    const opened = await maya.post("/cases", { kind: "maternity" });
    const home = opened.headers.get("location")!.replace("/intro", "");
    expect((await maya.get(`${home}/intro`)).status).toBe(200);
    const other = browser(service);
    await other.signIn("other@example.com");
    for (const path of ["", "/intro", "/q/name", "/review", "/live", "/password"]) expect((await other.get(home + path)).status, path).toBe(404);
    expect((await other.post(`${home}/q/name`, { answer: "Not Maya" })).status).toBe(404);
    expect(service.knowledge.record(home.split("/").pop()!, "survey:name:1")).toBeUndefined();
  });

  it("walks the survey one question at a time, keeps each answer as a record, and shows problems kindly", async () => {
    const { service } = testService();
    const me = browser(service);
    await me.signIn("maya@example.com");
    const home = (await me.post("/cases", { kind: "maternity" })).headers.get("location")!.replace("/intro", "");
    const id = home.split("/").pop()!;
    expect((await me.get(`${home}/q`)).headers.get("location")).toBe(`${home}/q/id_card`);
    expect((await me.post(`${home}/q/id_card`, { _skip: "1" })).headers.get("location")).toBe(`${home}/q/name`);
    const page = await (await me.get(`${home}/q/name`)).text();
    expect(page).toContain("What is your full legal name?");
    expect(page).toContain('href="/cases/' + id + '/q/id_card"');
    expect((await me.post(`${home}/q/name`, { answer: "Maya L Reyes" })).headers.get("location")).toBe(`${home}/q/birthday`);
    expect(service.knowledge.record(id, "survey:name:1")?.text).toBe("Maya L Reyes");
    const bad = await me.post(`${home}/q/birthday`, { answer: "soon" });
    expect(bad.status).toBe(422);
    expect(await bad.text()).toContain("Please pick a day.");
    // A question that does not apply is not shown, whatever address is typed.
    expect((await me.get(`${home}/q/child_name`)).headers.get("location")).toBe(`${home}/q/birthday`);
    // What was typed into a locked field never comes back in a page.
    await me.post(`${home}/q/birthday`, { answer: "1993-04-17" });
    await me.post(`${home}/q/license`, { "part.number": "D4410291" });
    const again = await (await me.get(`${home}/q/license`)).text();
    expect(again).not.toContain("D4410291");
    expect(again).toContain("On file. Type to change it.");
    // Left as it is, a locked answer stays, and no new record is made.
    await me.post(`${home}/q/license`, { "part.number": "" });
    expect(service.knowledge.record(id, "survey:license:2")).toBeUndefined();
  });

  it("takes a photo by what it is, not by what it says it is, reads it, and asks the person to check", async () => {
    const { service } = testService({ reader: fixedReader({ "me.legalName": { value: "Maya L Reyes", quote: "REYES MAYA L" } }) });
    const me = browser(service);
    await me.signIn("maya@example.com");
    const home = (await me.post("/cases", { kind: "maternity" })).headers.get("location")!.replace("/intro", "");
    const form = (bytes: Buffer, name: string, type: string) => {
      const data = new FormData();
      data.append("file", new File([new Uint8Array(bytes)], name, { type }));
      return data;
    };
    const fake = await me.post(`${home}/q/id_card/upload`, form(Buffer.from("MZ this is a program"), "id.jpg", "image/jpeg"));
    expect(fake.status).toBe(422);
    expect(await fake.text()).toContain("Please use a photo (JPG or PNG) or a PDF.");
    const jpeg = Buffer.concat([Buffer.from("ffd8ffe000104a464946", "hex"), Buffer.from("a made-up photo")]);
    const sent = await me.post(`${home}/q/id_card/upload`, form(jpeg, "../../my id.jpg", "text/plain"));
    const doc = sent.headers.get("location")!;
    expect(doc).toMatch(/\/doc\/upl_/);
    for (let i = 0; i < 50 && ((await (await me.get(`${doc}/status`)).json()) as { status: string }).status === "reading"; i++) await new Promise((done) => setTimeout(done, 20));
    const check = await (await me.get(doc)).text();
    expect(check).toContain("Here is what we read. Is it right?");
    expect(check).toContain('value="Maya L Reyes"');
    const file = await me.get(`${doc}/file`);
    expect(file.headers.get("content-type")).toBe("image/jpeg");
    expect(Buffer.from(await file.arrayBuffer()).equals(jpeg)).toBe(true);
    expect((await me.post(doc, { "me.legalName": "Maya L Reyes" })).headers.get("location")).toBe(`${home}/q/birthday`);
    expect(sniff(Buffer.from("%PDF-1.7 ..."))).toBe("application/pdf");
    expect(sniff(Buffer.from("<html>"))).toBeUndefined();
  });

  it("shows the answers to look over, with locked ones by their last characters, and files nothing without a yes", async () => {
    const { service } = testService();
    const me = browser(service);
    await me.signIn("maya@example.com");
    const home = (await me.post("/cases", { kind: "maternity" })).headers.get("location")!.replace("/intro", "");
    const of = service.store.case(home.split("/").pop()!)!;
    expect((await me.get(`${home}/review`)).headers.get("location")).toBe(`${home}/q/id_card`);
    answerAll(service, of);
    const review = await (await me.get(`${home}/review`)).text();
    expect(review).toContain("Look it over. Then we file for you.");
    expect(review).toContain("•••••••0142");
    expect(review).not.toContain("601-55-0142");
    // A password is covered whole. Not even its last characters show.
    expect(review).toContain("myEDD password: ••••••••");
    expect(review).not.toContain("026x");
    expect(review).toContain("December 31, 2026");
    const no = await me.post(`${home}/start`, {});
    expect(no.status).toBe(422);
    expect(await no.text()).toContain("Please tick the box so we can file for you.");
    // This copy has no engine: it says so, and the case stays a draft.
    expect(await (await me.post(`${home}/start`, { agree: "yes" })).text()).toContain("cannot file claims");
    expect(service.store.case(of.id)!.status).toBe("draft");
  });

  it("shows an active case with its path, lets the owner watch a video in pieces, and no one else", async () => {
    const { service, dir } = testService();
    const me = browser(service);
    await me.signIn("maya@example.com");
    const home = (await me.post("/cases", { kind: "maternity" })).headers.get("location")!.replace("/intro", "");
    const id = home.split("/").pop()!;
    service.store.setCase(id, { status: "active", startedAt: new Date().toISOString() });
    service.store.addMessage(id, "disability_filed", "Your disability claim is filed. EDD's receipt number is R100.", new Date().toISOString());
    const plain = join(dir, "session.mp4");
    writeFileSync(plain, "0123456789abcdefghij");
    service.sessionEnded({ runId: "r", subject: id, label: "file-disability-claim", kind: "k", attempt: 1, dir, startedAt: new Date().toISOString(), endedAt: new Date().toISOString(), result: { outcome: "complete", taskOutcome: { status: "filed" }, browserSteps: 3, video: { path: plain, seconds: 61, bytes: 20, frames: 3 } }, video: plain } as unknown as SessionRecord);

    const page = await (await me.get(home)).text();
    expect(page).toContain("Your claim is with EDD.");
    expect(page).toContain("Your disability claim is filed. EDD&#39;s receipt number is R100.");
    expect(page).toContain("Filing your disability claim");
    expect(page).toContain("Has your baby arrived?");
    const live = await me.get(`${home}/live`);
    expect(page).toContain(`data-rev="${live.headers.get("x-rev")}"`);

    const video = service.store.videos(id)[0]!;
    expect((await me.get(`${home}/videos/${video.id}`)).status).toBe(200);
    const whole = await me.get(`${home}/videos/${video.id}/file`);
    expect(whole.headers.get("content-type")).toBe("video/mp4");
    expect(await whole.text()).toBe("0123456789abcdefghij");
    const piece = await me.get(`${home}/videos/${video.id}/file`, { range: "bytes=5-9" });
    expect(piece.status).toBe(206);
    expect(piece.headers.get("content-range")).toBe("bytes 5-9/20");
    expect(await piece.text()).toBe("56789");
    expect(await (await me.get(`${home}/videos/${video.id}/file`, { range: "bytes=-4" })).text()).toBe("ghij");
    expect((await me.get(`${home}/videos/${video.id}/file`, { range: "bytes=40-" })).status).toBe(416);

    const other = browser(service);
    await other.signIn("other@example.com");
    expect((await other.get(`${home}/videos/${video.id}/file`)).status).toBe(404);
    const theirs = (await other.post("/cases", { kind: "bonding" })).headers.get("location")!.replace("/intro", "");
    expect((await other.get(`${theirs}/videos/${video.id}/file`)).status).toBe(404);
  });
});

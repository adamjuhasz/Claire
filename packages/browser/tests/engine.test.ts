/**
 * Where the browser runs: on this machine by default, or in Firecrawl's cloud.
 *
 * The cloud engine is tested against a stand-in for Firecrawl's service on
 * this machine (`src/testing.ts`), so no network and no key is used. The
 * driver takes the same path it takes against the real service: it asks for
 * a session, connects over the DevTools protocol, works, and ends the session.
 */
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { BROWSER_ENGINES, BrowserDriver } from "../src/driver.ts";
import { closeFirecrawlSessions } from "../src/firecrawl.ts";
import { fakeFirecrawl, type FakeFirecrawl } from "../src/testing.ts";

const PAGE = `<!doctype html><html><head><title>Section 2627</title></head><body>
<h1>Unemployment Insurance Code</h1>
<p>He or she has been unemployed and disabled for a waiting period of seven consecutive days.</p>
<a id="next" href="/next">Next section</a></body></html>`;
const NEXT = `<!doctype html><html><head><title>Section 2628</title></head><body><h1>The next section</h1><input id="pw" type="password"></body></html>`;

let server: Server;
let origin = "";
let fake: FakeFirecrawl;
let driver: BrowserDriver | undefined;

beforeAll(async () => {
  server = createServer((req, res) => {
    res.setHeader("content-type", "text/html");
    res.end(req.url === "/next" ? NEXT : PAGE);
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  fake = await fakeFirecrawl();
});

afterEach(async () => {
  await driver?.close();
  driver = undefined;
  vi.unstubAllEnvs();
});

afterAll(async () => {
  await fake.close();
  await new Promise((resolve) => server.close(resolve));
});

describe("the browser engine", () => {
  it("is local unless told otherwise, and knows its engines by name", () => {
    expect(BROWSER_ENGINES).toEqual(["local", "firecrawl"]);
    expect(new BrowserDriver().engine).toBe("local");
    expect(new BrowserDriver({ engine: "firecrawl" }).engine).toBe("firecrawl");
    expect(() => new BrowserDriver({ engine: "elsewhere" as never })).toThrow('"elsewhere" is not a browser engine');
  });

  it("works in a Firecrawl session the same as in a local browser, and ends the session when it closes", async () => {
    const before = fake.calls.length;
    driver = new BrowserDriver({ engine: "firecrawl", firecrawl: fake.options, reading: true, blockHosts: ["sign-in.test"] });
    // Nothing is started, and nothing billed, until the browser is first used.
    expect(fake.calls).toHaveLength(before);

    await driver.open(origin);
    expect(fake.calls.slice(before)).toMatchObject([{ method: "POST", path: "/v2/interact", authorization: "Bearer fc-test-key", body: { ttl: 3600, activityTtl: 900 } }]);
    expect(fake.open.size).toBe(1);

    // The same view, the same refs, the same text read off the page.
    const view = (await driver.observe("dom")).text;
    expect(view).toContain("Unemployment Insurance Code");
    expect((await driver.pageText())?.text).toContain("a waiting period of seven consecutive days");
    const ref = /\[(e\d+)\][^\n]*id="next"/.exec(view)?.[1] ?? /(e\d+)[^\n]*id="next"/.exec(view)![1]!;
    await driver.click({ ref });
    expect((await driver.pageText())?.title).toBe("Section 2628");

    // The limits of a reading browser hold there too.
    await expect(driver.open("http://sign-in.test/login")).rejects.toThrow("This browser does not open sign-in.test");
    const next = (await driver.observe("dom")).text;
    const pw = /\[(e\d+)\][^\n]*id="pw"/.exec(next)?.[1] ?? /(e\d+)[^\n]*id="pw"/.exec(next)![1]!;
    await expect(driver.type({ ref: pw }, "secret")).rejects.toThrow("This browser only reads");

    await driver.close();
    driver = undefined;
    expect(fake.calls.at(-1)).toMatchObject({ method: "DELETE", path: "/v2/interact/fake-session-1" });
    expect(fake.open.size).toBe(0);
  });

  it("ends the sessions a stopping program left open", async () => {
    driver = new BrowserDriver({ engine: "firecrawl", firecrawl: fake.options });
    await driver.open(origin);
    expect(fake.open.size).toBe(1);
    await closeFirecrawlSessions();
    expect(fake.open.size).toBe(0);
  });

  it("starts a new session when the cloud browser goes away mid-run, and says so", async () => {
    driver = new BrowserDriver({ engine: "firecrawl", firecrawl: fake.options, reading: true });
    await driver.open(origin);
    const first = [...fake.open][0]!;

    await fake.drop();
    await vi.waitFor(() => expect(driver!.isOpen).toBe(false));

    // The next action does not fail for good: it ends the dead session, starts another, and opens the page there.
    await driver.open(`${origin}/next`);
    expect(fake.open.has(first)).toBe(false);
    expect(fake.open.size).toBe(1);
    expect((await driver.pageText())?.title).toBe("Section 2628");
    expect((await driver.observe("dom")).text).toContain("The browser was restarted");
  });

  it("says what is wrong when there is no key, or the service refuses it", async () => {
    vi.stubEnv("FIRECRAWL_API_KEY", "");
    driver = new BrowserDriver({ engine: "firecrawl", firecrawl: { apiUrl: fake.options.apiUrl } });
    await expect(driver.open(origin)).rejects.toThrow("Set FIRECRAWL_API_KEY");
    await driver.close();

    driver = new BrowserDriver({ engine: "firecrawl", firecrawl: { apiUrl: fake.options.apiUrl, apiKey: "wrong" } });
    await expect(driver.open(origin)).rejects.toThrow("Firecrawl did not start a browser (HTTP 401): Unauthorized: Invalid token");
    expect(driver.isOpen).toBe(false);
  });
});

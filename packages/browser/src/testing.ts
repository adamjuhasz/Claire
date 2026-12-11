/**
 * For tests: a stand-in for Firecrawl's Interact service on this machine.
 *
 * It answers the two calls the driver makes (start a session, end it) and
 * hands out the DevTools address of a Chromium started here. So a test can
 * run the `firecrawl` engine end to end with no network and no key: the
 * driver takes the same path it takes against the real service, and the
 * browser it lands in can reach a test server on 127.0.0.1.
 */
import { createServer, type Server } from "node:http";
import { createServer as createNetServer } from "node:net";
import { chromium, type Browser } from "playwright";
import type { FirecrawlOptions } from "./firecrawl.ts";

export interface FakeFirecrawl {
  /** What to hand the driver as `firecrawl`. */
  options: FirecrawlOptions;
  /** Every call the service got, in order: `POST /v2/interact`, `DELETE /v2/interact/<id>`. */
  calls: Array<{ method: string; path: string; authorization?: string; body?: unknown }>;
  /** Sessions started and not yet ended. */
  open: Set<string>;
  /** End the browser under every session, as the service does when a session dies. Later sessions get a new one. */
  drop(): Promise<void>;
  close(): Promise<void>;
}

function freePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const probe = createNetServer();
    probe.once("error", reject);
    probe.listen(0, "127.0.0.1", () => {
      const address = probe.address();
      const port = typeof address === "object" && address ? address.port : 0;
      probe.close(() => resolve(port));
    });
  });
}

export async function fakeFirecrawl(options: { apiKey?: string } = {}): Promise<FakeFirecrawl> {
  const apiKey = options.apiKey ?? "fc-test-key";
  let port = await freePort();
  let browser: Browser = await chromium.launch({ args: [`--remote-debugging-port=${port}`] });
  const calls: FakeFirecrawl["calls"] = [];
  const open = new Set<string>();
  let made = 0;
  const server: Server = createServer((req, res) => {
    const chunks: Buffer[] = [];
    req.on("data", (chunk: Buffer) => chunks.push(chunk));
    req.on("end", () => {
      const text = Buffer.concat(chunks).toString("utf8");
      const path = req.url ?? "";
      calls.push({ method: req.method ?? "", path, authorization: req.headers.authorization, body: text ? JSON.parse(text) : undefined });
      const send = (status: number, body: unknown): void => {
        res.writeHead(status, { "content-type": "application/json" });
        res.end(JSON.stringify(body));
      };
      if (req.headers.authorization !== `Bearer ${apiKey}`) return send(401, { success: false, error: "Unauthorized: Invalid token" });
      if (req.method === "POST" && path === "/v2/interact") {
        const id = `fake-session-${++made}`;
        open.add(id);
        return send(200, { success: true, id, cdpUrl: `http://127.0.0.1:${port}` });
      }
      const ended = /^\/v2\/interact\/([^/]+)$/.exec(path);
      if (req.method === "DELETE" && ended) {
        open.delete(decodeURIComponent(ended[1]!));
        return send(200, { success: true });
      }
      send(404, { success: false, error: "Not found" });
    });
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  const apiUrl = typeof address === "object" && address ? `http://127.0.0.1:${address.port}` : "";
  return {
    options: { apiKey, apiUrl },
    calls,
    open,
    async drop() {
      await browser.close().catch(() => undefined);
      port = await freePort();
      browser = await chromium.launch({ args: [`--remote-debugging-port=${port}`] });
    },
    async close() {
      await new Promise((resolve) => server.close(resolve));
      await browser.close().catch(() => undefined);
    },
  };
}

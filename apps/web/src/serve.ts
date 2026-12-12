/**
 * The site on a port: the pages, served over HTTP.
 *
 * The command line uses this, and so does anything that wants the real site
 * running beside it: an eval that sends a person through the pages in a
 * browser, say.
 */
import type { AddressInfo } from "node:net";
import { serve } from "@hono/node-server";
import { createApp, type AppOptions } from "./app.tsx";
import type { Service } from "./service.ts";

export interface ServeOptions extends AppOptions {
  /** Default 127.0.0.1. */
  host?: string;
  /** Default 0: a free port. */
  port?: number;
}

export interface RunningSite {
  /** Where the site answers, such as `http://127.0.0.1:4800`. */
  url: string;
  close(): Promise<void>;
}

export async function serveSite(service: Service, options: ServeOptions = {}): Promise<RunningSite> {
  const { host = "127.0.0.1", port = 0, ...pages } = options;
  if (pages.showCodes && host !== "127.0.0.1" && host !== "localhost") throw new Error("Sign-in codes are shown on the page only on 127.0.0.1.");
  const app = createApp(service, pages);
  let listening: (info: AddressInfo) => void = () => undefined;
  const ready = new Promise<AddressInfo>((resolve) => (listening = resolve));
  const server = serve({ fetch: app.fetch, hostname: host, port }, (info) => listening(info));
  const info = await ready;
  return {
    url: `http://${host}:${info.port}`,
    close: () =>
      new Promise<void>((done) => {
        server.close(() => done());
        // A browser that is still open holds its connections. They are not waited for.
        (server as { closeAllConnections?: () => void }).closeAllConnections?.();
      }),
  };
}

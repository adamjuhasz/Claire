/**
 * A browser in Firecrawl's cloud, for the driver to work in.
 *
 * Firecrawl's Interact service starts a Chromium and gives back an address
 * that speaks Chrome's DevTools protocol. The driver connects to it and works
 * the same as in a browser on this machine: the same views, the same tools,
 * the same text read off a page. Only where the browser runs differs.
 *
 * Why have it: some public sites refuse a headless browser that runs in a
 * data center, the California legislature's code site among them. They open
 * in this one.
 *
 * What goes through it: every page the session opens and everything it types.
 * So it is for work that holds no person's data, such as research on public
 * pages. A session that signs in for a person stays on the local browser.
 *
 * A session is billed by the minute, so it is closed as soon as the driver is.
 */

export interface FirecrawlOptions {
  /** The API key. Default: the environment variable `FIRECRAWL_API_KEY`. It is sent to Firecrawl and kept nowhere. */
  apiKey?: string;
  /** Where the service is. Default: `FIRECRAWL_API_URL`, or Firecrawl's own. A team that hosts Firecrawl itself names its own here. */
  apiUrl?: string;
  /** The longest a session may live, in seconds (30 to 3600). Default 3600. */
  ttlSeconds?: number;
  /** A session with nothing done in it for this long is ended, in seconds (10 to 3600). Default 900: a model may think for a while between two actions. */
  idleSeconds?: number;
}

export interface FirecrawlSession {
  id: string;
  /** The DevTools address to connect to. It lets whoever has it drive the browser, so it is never logged. */
  cdpUrl: string;
  /** End the session and stop its billing. Safe to call twice. */
  close(): Promise<void>;
}

const DEFAULT_API = "https://api.firecrawl.dev";

/** The sessions this process started and has not ended. */
const mine = new Set<FirecrawlSession>();

/**
 * End every session this process started. For a program that is being
 * stopped: a session it leaves behind is billed until its idle limit.
 */
export async function closeFirecrawlSessions(): Promise<void> {
  await Promise.all([...mine].map((session) => session.close()));
}

/** A failure to start or reach the cloud browser, worded for a log. It never holds the key. */
export class FirecrawlError extends Error {}

export async function openFirecrawlSession(options: FirecrawlOptions = {}): Promise<FirecrawlSession> {
  const key = options.apiKey ?? process.env.FIRECRAWL_API_KEY;
  if (!key) throw new FirecrawlError("The Firecrawl browser needs an API key. Set FIRECRAWL_API_KEY.");
  const api = (options.apiUrl ?? process.env.FIRECRAWL_API_URL ?? DEFAULT_API).replace(/\/+$/, "");
  const headers = { authorization: `Bearer ${key}`, "content-type": "application/json" };
  const response = await fetch(`${api}/v2/interact`, { method: "POST", headers, body: JSON.stringify({ ttl: options.ttlSeconds ?? 3600, activityTtl: options.idleSeconds ?? 900 }) }).catch((error: unknown) => {
    throw new FirecrawlError(`Firecrawl could not be reached at ${api}: ${error instanceof Error ? error.message : String(error)}`);
  });
  const answer = (await response.json().catch(() => ({}))) as { success?: boolean; id?: string; cdpUrl?: string; error?: string };
  if (!response.ok || !answer.id || !answer.cdpUrl) throw new FirecrawlError(`Firecrawl did not start a browser (HTTP ${response.status})${answer.error ? `: ${answer.error}` : "."}`);
  let closed = false;
  const session: FirecrawlSession = {
    id: answer.id,
    cdpUrl: answer.cdpUrl,
    async close() {
      if (closed) return;
      closed = true;
      mine.delete(session);
      // A session left open is ended by its own idle limit, so a failure here costs minutes, not more.
      await fetch(`${api}/v2/interact/${encodeURIComponent(answer.id!)}`, { method: "DELETE", headers }).catch(() => undefined);
    },
  };
  mine.add(session);
  return session;
}

/**
 * The engine's door to the outside: a small HTTP API.
 *
 * Whatever knows that something happened posts it here as an event: an intake
 * form, a mail hook, a chat with the person, an operator's console. The same
 * API shows the runs and the open questions and takes the answers. It binds
 * to this machine only and has no login; put it behind something that has
 * one before it leaves a developer's machine.
 *
 * Binding to this machine keeps other machines out, not the web pages open in
 * a browser on this one: any page can make that browser send a request here.
 * So a request that a page sent is refused (see `refusal`): programs on this
 * machine are the callers, and they send none of the marks a browser leaves.
 */
import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import type { IngestEvent, WorkflowEngine } from "@claire/workflow";

export interface ApiOptions {
  port?: number;
  host?: string;
}

async function body(request: IncomingMessage): Promise<Record<string, unknown>> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of request) {
    size += (chunk as Buffer).length;
    if (size > 1_000_000) throw new HttpError(413, "The request body is too large.");
    chunks.push(chunk as Buffer);
  }
  if (chunks.length === 0) return {};
  try {
    const parsed: unknown = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("not an object");
    return parsed as Record<string, unknown>;
  } catch {
    throw new HttpError(400, "The request body must be a JSON object.");
  }
}

/**
 * Why a request is not let in, if it is not.
 *
 * - The Host must be this server's own name. A page that points a name of its
 *   own at this machine reaches the port, and is known by the name it used.
 * - A browser says where a request came from (`Origin`, `Sec-Fetch-Site`).
 *   A page from anywhere else is refused, before anything is read or done.
 * - A body must be sent as JSON. A page may send text across origins without
 *   asking first, and may not send JSON.
 */
export function refusal(request: Pick<IncomingMessage, "method" | "headers">, names: ReadonlySet<string>): { status: number; error: string } | undefined {
  const header = (name: string): string | undefined => {
    const value = request.headers[name];
    return Array.isArray(value) ? value[0] : value;
  };
  const host = header("host")?.toLowerCase();
  if (!host || !names.has(host)) return { status: 403, error: "This API answers only under its own address on this machine." };
  const origin = header("origin")?.toLowerCase();
  if (origin !== undefined && !names.has(origin.replace(/^http:\/\//, ""))) return { status: 403, error: "Requests from web pages are not accepted." };
  const site = header("sec-fetch-site");
  if (site !== undefined && site !== "same-origin" && site !== "none") return { status: 403, error: "Requests from web pages are not accepted." };
  const hasBody = Number(header("content-length") ?? 0) > 0 || header("transfer-encoding") !== undefined;
  if (hasBody && !/^application\/json\b/i.test(header("content-type") ?? "")) return { status: 415, error: 'Send the body as JSON, with "content-type: application/json".' };
  return undefined;
}

class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

/** Handle one request. Split from the server so a test can call it with any engine. */
export async function handle(engine: WorkflowEngine, method: string, url: URL, read: () => Promise<Record<string, unknown>>): Promise<{ status: number; body: unknown }> {
  const parts = url.pathname.split("/").filter(Boolean).map(decodeURIComponent);
  const route = `${method} /${parts[0] ?? ""}${parts.length > 1 ? "/:id" : ""}${parts[2] ? `/${parts[2]}` : ""}`;
  const id = parts[1] ?? "";
  switch (route) {
    case "GET /health":
      return { status: 200, body: { ok: true, running: engine.runs({ status: "running" }).length, nextWakeAt: engine.nextWakeAt()?.toISOString() ?? null } };

    case "POST /events": {
      const event = await read();
      if (typeof event.type !== "string" || typeof event.subject !== "string") throw new HttpError(400, 'An event needs a "type" and a "subject".');
      return { status: 202, body: await engine.ingest(event as unknown as IngestEvent) };
    }

    case "GET /runs":
      return { status: 200, body: engine.runs({ subject: url.searchParams.get("subject") ?? undefined, workflow: url.searchParams.get("workflow") ?? undefined }) };
    case "GET /runs/:id": {
      const run = engine.run(id);
      if (!run) throw new HttpError(404, "No such run.");
      return { status: 200, body: { run, history: engine.history(id) } };
    }
    case "POST /runs/:id/retry":
      return { status: 200, body: await engine.retry(id) };
    case "POST /runs/:id/restart":
      return { status: 200, body: await engine.restart(id, (await read()) as { input?: unknown }) };
    case "POST /runs/:id/cancel":
      await engine.cancel(id);
      return { status: 200, body: engine.run(id) };

    case "GET /questions": {
      const status = url.searchParams.get("status") ?? "open";
      return { status: 200, body: engine.humanRequests(status === "all" ? {} : { status: status as "open" }) };
    }
    case "POST /questions/:id/answer": {
      const answer = await read();
      if (answer.answer === undefined) throw new HttpError(400, 'Give the "answer".');
      await engine.answer(id, answer.answer, typeof answer.by === "string" ? answer.by : undefined);
      return { status: 200, body: engine.humanRequests({}).find((request) => request.id === id) ?? null };
    }
    default:
      throw new HttpError(404, "No such route.");
  }
}

export function serveApi(engine: WorkflowEngine, options: ApiOptions = {}): Promise<{ server: Server; url: string; close: () => Promise<void> }> {
  const host = options.host ?? "127.0.0.1";
  const server = createServer((request: IncomingMessage, response: ServerResponse) => {
    const send = (status: number, value: unknown): void => {
      response.writeHead(status, { "content-type": "application/json" });
      response.end(JSON.stringify(value));
    };
    const address = server.address();
    const port = typeof address === "object" && address ? address.port : options.port;
    const refused = refusal(request, new Set([host, "127.0.0.1", "localhost", "[::1]"].map((name) => `${name.toLowerCase()}:${port}`)));
    if (refused) {
      request.resume();
      return send(refused.status, { error: refused.error });
    }
    handle(engine, request.method ?? "GET", new URL(request.url ?? "/", `http://${host}`), () => body(request)).then(
      (result) => send(result.status, result.body),
      (error: unknown) => (error instanceof HttpError ? send(error.status, { error: error.message }) : send(/not found|no such|unknown/i.test(String(error)) ? 404 : 400, { error: error instanceof Error ? error.message : String(error) })),
    );
  });
  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(options.port ?? 4700, host, () => {
      const address = server.address();
      const port = typeof address === "object" && address ? address.port : options.port;
      resolve({ server, url: `http://${host}:${port}`, close: () => new Promise<void>((done) => server.close(() => done())) });
    });
  });
}

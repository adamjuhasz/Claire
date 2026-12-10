/**
 * The engine's door to the outside: a small HTTP API.
 *
 * Whatever knows that something happened posts it here as an event: an intake
 * form, a mail hook, a chat with the person, an operator's console. The same
 * API shows the runs and the open questions and takes the answers. It binds
 * to this machine only and has no login; put it behind something that has
 * one before it leaves a developer's machine.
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

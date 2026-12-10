import type {
  AdvanceRequest,
  AdvanceResult,
  ApiError,
  CreateEpisodeRequest,
  Episode,
  EpisodeSnapshot,
  FaultConfig,
  GradeRequest,
  GradeResult,
  GymEvent,
  MailMessage,
  ScenarioSummary,
  UserScript,
} from "./types.ts";

export class GymApiError extends Error {
  constructor(
    readonly status: number,
    readonly body: ApiError | undefined,
  ) {
    super(body ? `${body.error}: ${body.message}` : `gym control API returned ${status}`);
    this.name = "GymApiError";
  }
}

export interface GymClientOptions {
  /** Origin of the gym server, e.g. `http://127.0.0.1:4010`. */
  baseUrl: string;
  /** Path the control API is mounted on. */
  controlPath?: string;
  fetch?: typeof fetch;
}

/**
 * Typed client for a gym's control API. A trial harness uses one of these per
 * gym server; each call names the episode it acts on.
 */
export class GymClient {
  readonly baseUrl: string;
  private readonly root: string;
  private readonly fetchImpl: typeof fetch;

  constructor(options: GymClientOptions) {
    this.baseUrl = options.baseUrl.replace(/\/+$/, "");
    this.root = this.baseUrl + (options.controlPath ?? "/__gym");
    this.fetchImpl = options.fetch ?? fetch;
  }

  health(): Promise<{ ok: true; gym: string; version: string }> {
    return this.call("GET", "/health");
  }

  listScenarios(): Promise<ScenarioSummary[]> {
    return this.call("GET", "/scenarios");
  }

  createEpisode(request: CreateEpisodeRequest): Promise<Episode> {
    return this.call("POST", "/episodes", request);
  }

  listEpisodes(): Promise<Episode[]> {
    return this.call("GET", "/episodes");
  }

  getEpisode(id: string): Promise<Episode> {
    return this.call("GET", `/episodes/${id}`);
  }

  deleteEpisode(id: string): Promise<{ deleted: true }> {
    return this.call("DELETE", `/episodes/${id}`);
  }

  /** Full simulated back-end state, for debugging and custom scoring. */
  snapshot(id: string): Promise<EpisodeSnapshot> {
    return this.call("GET", `/episodes/${id}/state`);
  }

  events(id: string, sinceSeq = 0): Promise<GymEvent[]> {
    return this.call("GET", `/episodes/${id}/events?since=${sinceSeq}`);
  }

  /** The simulated user's email, texts and post, oldest first. */
  mail(id: string, channel?: MailMessage["channel"]): Promise<MailMessage[]> {
    return this.call("GET", `/episodes/${id}/mail${channel ? `?channel=${channel}` : ""}`);
  }

  /** Move simulated time forward. Scheduled back-office work runs on the way. */
  advance(id: string, request: AdvanceRequest): Promise<Episode> {
    return this.call("POST", `/episodes/${id}/advance`, request);
  }

  /**
   * Move simulated time forward and get back what happened on the way. With
   * `stopOn`, the clock stops at the first matching event.
   */
  advanceUntil(id: string, request: AdvanceRequest): Promise<AdvanceResult> {
    return this.call("POST", `/episodes/${id}/advance?detail=1`, request);
  }

  /** The user's side of the episode: what they know and what they will say, for the harness to play. */
  user(id: string): Promise<UserScript> {
    return this.call("GET", `/episodes/${id}/user`);
  }

  setFaults(id: string, faults: Partial<FaultConfig>): Promise<Episode> {
    return this.call("PATCH", `/episodes/${id}/faults`, faults);
  }

  /** Run a named back-office action (gym specific), e.g. a physician certifying. */
  backoffice(id: string, action: string, params: Record<string, unknown> = {}): Promise<unknown> {
    return this.call("POST", `/episodes/${id}/backoffice/${action}`, params);
  }

  grade(id: string, request: GradeRequest = {}): Promise<GradeResult> {
    return this.call("POST", `/episodes/${id}/grade`, request);
  }

  private async call<T>(method: string, path: string, body?: unknown): Promise<T> {
    const response = await this.fetchImpl(this.root + path, {
      method,
      headers: body === undefined ? undefined : { "content-type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await response.text();
    let parsed: unknown;
    try {
      parsed = text ? JSON.parse(text) : undefined;
    } catch {
      parsed = undefined;
    }
    if (!response.ok) throw new GymApiError(response.status, parsed as ApiError | undefined);
    return parsed as T;
  }
}

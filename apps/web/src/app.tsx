/**
 * The site: every address a person's browser asks for.
 *
 * Pages are made here, on the server, and sent whole. A page works with no
 * script at all; the script only makes it smoother. Each thing a person sends
 * in ends up as a record: an answer, a photo, a message, a code.
 */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { Hono, type Context } from "hono";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import { bodyLimit } from "hono/body-limit";
import { cleanEmail, SESSION_COOKIE, SESSION_DAYS } from "./auth.ts";
import { DOCS, MAX_BYTES } from "./documents.ts";
import type { Service } from "./service.ts";
import type { Case, Upload, User } from "./store.ts";
import { question, questionsFor, SECTIONS, titleOf, type Answer, type DocKind, type Question } from "./survey/questions.ts";
import { isRef, showsTail } from "./vault.ts";
import { CaseLive, CasePage, CasesPage, CodePage, DocPage, IntroPage, KIND_NAME, Lost, QuestionPage, ReviewPage, VideoPage, Welcome, type LiveProps, type SummaryRow } from "./views/pages.tsx";
import { longDay } from "./views/ui.tsx";

export interface AppOptions {
  /** Show the sign-in code on the page. For a copy of the site with no mail service, on a machine only its owner can reach. */
  showCodes?: boolean;
  /** The address people reach the site at, such as https://claire.example. Requests that say they come from elsewhere are refused. Default: whatever host the request names. */
  publicUrl?: string;
}

type Env = { Variables: { user: User; of: Case } };
type Ctx = Context<Env>;

const here = dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const asset = (name: string): Buffer => readFileSync(join(here, "public", name));
const font = (path: string): Buffer => readFileSync(require.resolve(path));

const ICON = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><defs><linearGradient id="a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffb9a3"/><stop offset="1" stop-color="#c9b6ff"/></linearGradient></defs><rect width="32" height="32" rx="10" fill="url(#a)"/><circle cx="16" cy="15" r="5.5" fill="#fff"/><path d="M4 25c4-5 8-6 12-6s8 1 12 6v3a4 4 0 01-4 4H8a4 4 0 01-4-4z" fill="#2a2438" opacity=".9"/></svg>`;

const TOASTS: Record<string, string> = {
  sent: "Sent. We will write back here.",
  thanks: "Thank you. We are on it.",
  baby: "Congratulations! We are telling EDD now.",
  filed: "Thank you. We are starting on your claim.",
};

/** What kind of file this is, by its first bytes. What the browser says it is does not count. */
export function sniff(bytes: Buffer): string | undefined {
  const hex = bytes.subarray(0, 12).toString("hex");
  const ascii = bytes.subarray(0, 12).toString("latin1");
  if (hex.startsWith("ffd8ff")) return "image/jpeg";
  if (hex.startsWith("89504e470d0a1a0a")) return "image/png";
  if (ascii.startsWith("GIF87a") || ascii.startsWith("GIF89a")) return "image/gif";
  if (ascii.startsWith("RIFF") && ascii.slice(8, 12) === "WEBP") return "image/webp";
  if (ascii.startsWith("%PDF-")) return "application/pdf";
  if (ascii.slice(4, 8) === "ftyp" && /^(heic|heix|hevc|mif1|msf1|heim|heis)$/.test(ascii.slice(8, 12))) return "image/heic";
  return undefined;
}

export function createApp(service: Service, options: AppOptions = {}): Hono<Env> {
  const app = new Hono<Env>();
  const css = asset("app.css");
  const js = asset("app.js");
  const v = createHash("sha256").update(css).update(js).digest("hex").slice(0, 10);
  const files: Record<string, { body: Buffer; type: string }> = {
    "app.css": { body: css, type: "text/css; charset=utf-8" },
    "app.js": { body: js, type: "text/javascript; charset=utf-8" },
    "icon.svg": { body: Buffer.from(ICON), type: "image/svg+xml" },
    "fonts/figtree.woff2": { body: font("@fontsource-variable/figtree/files/figtree-latin-wght-normal.woff2"), type: "font/woff2" },
    "fonts/fraunces.woff2": { body: font("@fontsource-variable/fraunces/files/fraunces-latin-full-normal.woff2"), type: "font/woff2" },
  };
  const secure = options.publicUrl?.startsWith("https://") ?? false;
  const publicOrigin = options.publicUrl ? new URL(options.publicUrl).origin : undefined;
  /** Codes to show on the page, when the site is run that way. */
  const shown = new Map<string, string>();
  /** How many codes an address asked for in the last hour. */
  const asked = new Map<string, number[]>();

  const frame = (c: Ctx) => ({ v, email: c.get("user")?.email, toast: TOASTS[c.req.query("t") ?? ""] });
  const to = (c: Ctx, path: string) => c.redirect(path, 303);

  /* What every answer carries */

  app.use(async (c, next) => {
    if (c.req.method !== "GET" && c.req.method !== "HEAD") {
      // A form on another site must not be able to act as the person. The cookie's SameSite rule is one guard; this is the other.
      const origin = c.req.header("origin");
      const mine = publicOrigin ?? new URL(c.req.url).origin;
      const site = c.req.header("sec-fetch-site");
      // A browser of this decade says where a request came from in Sec-Fetch-Site. An older one says it in Origin.
      const foreign = site ? site !== "same-origin" && site !== "none" : origin !== undefined && origin !== mine;
      if (foreign) return c.text("This request did not come from this site.", 403);
    }
    await next();
    c.header("Content-Security-Policy", "default-src 'none'; script-src 'self'; style-src 'self'; style-src-attr 'unsafe-inline'; img-src 'self' blob:; media-src 'self'; font-src 'self'; connect-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'");
    c.header("X-Content-Type-Options", "nosniff");
    c.header("Referrer-Policy", "same-origin");
    c.header("X-Robots-Tag", "noindex, nofollow");
    c.header("Cross-Origin-Opener-Policy", "same-origin");
    c.header("Permissions-Policy", "geolocation=(), microphone=(), camera=(self)");
    if (secure) c.header("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
    if (!c.res.headers.has("Cache-Control")) c.header("Cache-Control", "no-store");
  });

  app.get("/assets/*", (c) => {
    const file = files[c.req.path.slice("/assets/".length)];
    if (!file) return c.notFound();
    // The stylesheet and the script are asked for by version, so a copy can be kept for good.
    c.header("Cache-Control", c.req.query("v") || file.type.startsWith("font/") ? "public, max-age=31536000, immutable" : "public, max-age=3600");
    return c.body(new Uint8Array(file.body), 200, { "Content-Type": file.type });
  });

  app.get("/healthz", (c) => c.text("ok"));

  /* Signing in */

  const who = (c: Ctx): User | undefined => service.auth.who(getCookie(c, SESSION_COOKIE));

  app.get("/", (c) => (who(c) ? to(c, "/cases") : c.html(<Welcome {...frame(c)} />)));

  app.post("/sign-in", async (c) => {
    const body = await c.req.parseBody();
    const typed = String(body.email ?? "");
    const email = cleanEmail(typed);
    if (!email) return c.html(<Welcome {...frame(c)} email0={typed.slice(0, 200)} problem="That does not look like an email address. Please check it." />, 422);
    const from = (c.env as { incoming?: { socket?: { remoteAddress?: string } } } | undefined)?.incoming?.socket?.remoteAddress ?? "local";
    const hourAgo = Date.now() - 3_600_000;
    const times = (asked.get(from) ?? []).filter((at) => at > hourAgo);
    const sent = times.length >= 30 ? ({ ok: false, why: "too_many" } as const) : await service.auth.sendCode(email);
    asked.set(from, [...times, Date.now()]);
    if (!sent.ok) return c.html(<Welcome {...frame(c)} email0={email} problem="We sent a few codes already. Please wait a bit, then try again." />, 429);
    if (options.showCodes) shown.set(email, sent.code);
    setCookie(c, "claire_email", email, { httpOnly: true, sameSite: "Lax", secure, path: "/sign-in", maxAge: 15 * 60 });
    return to(c, "/sign-in/code");
  });

  app.get("/sign-in/code", (c) => {
    const email = cleanEmail(getCookie(c, "claire_email") ?? "");
    if (!email) return to(c, "/");
    return c.html(<CodePage {...frame(c)} to={email} shown={options.showCodes ? shown.get(email) : undefined} />);
  });

  app.post("/sign-in/code", async (c) => {
    const email = cleanEmail(getCookie(c, "claire_email") ?? "");
    if (!email) return to(c, "/");
    const body = await c.req.parseBody();
    const result = service.auth.checkCode(email, String(body.code ?? ""));
    if (!result.ok) {
      const problem = result.why === "wrong" ? "That code is not right. Please look again." : "That code no longer works. Go back and ask for a new one.";
      return c.html(<CodePage {...frame(c)} to={email} problem={problem} shown={options.showCodes ? shown.get(email) : undefined} />, 422);
    }
    shown.delete(email);
    deleteCookie(c, "claire_email", { path: "/sign-in" });
    setCookie(c, SESSION_COOKIE, result.token, { httpOnly: true, sameSite: "Lax", secure, path: "/", maxAge: SESSION_DAYS * 24 * 60 * 60 });
    return to(c, "/cases");
  });

  app.post("/sign-out", (c) => {
    service.auth.signOut(getCookie(c, SESSION_COOKIE));
    deleteCookie(c, SESSION_COOKIE, { path: "/" });
    return to(c, "/");
  });

  /* From here on, a person must be signed in, and a case must be theirs. */

  app.use("/cases/*", async (c, next) => {
    const user = who(c);
    if (!user) return c.req.method === "GET" && !c.req.header("accept")?.includes("json") ? to(c, "/") : c.text("Please sign in again.", 401);
    c.set("user", user);
    await next();
  });
  app.use("/cases", async (c, next) => {
    const user = who(c);
    if (!user) return to(c, "/");
    c.set("user", user);
    await next();
  });
  app.use("/cases/:id/*", async (c, next) => {
    const of = service.caseOf(c.get("user"), c.req.param("id"));
    // Someone else's case and no case at all look the same from outside.
    if (!of) return c.html(<Lost {...frame(c)} />, 404);
    c.set("of", of);
    await next();
  });
  app.use("/cases/:id", async (c, next) => {
    const of = service.caseOf(c.get("user"), c.req.param("id"));
    if (!of) return c.html(<Lost {...frame(c)} />, 404);
    c.set("of", of);
    await next();
  });

  app.get("/cases", (c) => {
    const user = c.get("user");
    const cases = service.store.cases(user.id).map((of) => {
      if (of.status === "draft") {
        const state = service.survey.state(of);
        return { of, line: state.done ? "Ready for you to look over" : `Not finished yet. ${Math.round(state.progress * 100)}% done` };
      }
      return { of, line: service.view(of).headline };
    });
    return c.html(<CasesPage {...frame(c)} cases={cases} />);
  });

  app.post("/cases", async (c) => {
    const body = await c.req.parseBody();
    const kind = body.kind === "bonding" ? "bonding" : body.kind === "maternity" ? "maternity" : undefined;
    if (!kind) return to(c, "/cases");
    const of = service.open(c.get("user"), kind);
    return to(c, `/cases/${of.id}/intro`);
  });

  app.get("/cases/:id/intro", (c) => c.html(<IntroPage {...frame(c)} of={c.get("of")} />));

  /* The survey */

  /** Where the survey goes next. */
  const onward = (of: Case): string => {
    const next = service.survey.state(of).next;
    return next ? `/cases/${of.id}/q/${next.id}` : `/cases/${of.id}/review`;
  };

  app.get("/cases/:id/q", (c) => to(c, c.get("of").status === "draft" ? onward(c.get("of")) : `/cases/${c.get("of").id}`));

  const showQuestion = (c: Ctx, each: Question, extra: { problem?: string; typed?: Answer } = {}, status: 200 | 422 = 200) => {
    const of = c.get("of");
    const state = service.survey.state(of);
    const known = service.survey.known(of);
    const step = state.steps.find((one) => one.question.id === each.id);
    const before = service.survey.before(of, each.id);
    const suggestion = each.suggest?.(known);
    return c.html(
      <QuestionPage
        {...frame(c)}
        of={of}
        each={each}
        title={titleOf(each, known)}
        state={state}
        last={extra.typed ?? service.survey.last(of, each) ?? suggestion}
        answered={step?.status === "answered"}
        back={before ? `/cases/${of.id}/q/${before.id}` : `/cases/${of.id}/intro`}
        problem={extra.problem}
        from={c.req.query("from") === "review" ? "review" : undefined}
      />,
      status,
    );
  };

  app.get("/cases/:id/q/:q", (c) => {
    const of = c.get("of");
    if (of.status !== "draft") return to(c, `/cases/${of.id}`);
    const each = question(c.req.param("q"));
    // A question that does not apply to this case, given what is known, is not shown.
    if (!each || !service.survey.state(of).steps.some((one) => one.question.id === each.id)) return to(c, onward(of));
    return showQuestion(c, each);
  });

  app.post("/cases/:id/q/:q", async (c) => {
    const of = c.get("of");
    if (of.status !== "draft") return to(c, `/cases/${of.id}`);
    const each = question(c.req.param("q"));
    const step = each ? service.survey.state(of).steps.find((one) => one.question.id === each.id) : undefined;
    if (!each || !step) return to(c, onward(of));
    const body = await c.req.parseBody({ all: true });
    if (body._skip) {
      service.survey.skip(of, each.id);
      return to(c, onward(of));
    }
    const one = (value: unknown): string => (Array.isArray(value) ? String(value[0] ?? "") : typeof value === "string" ? value : "");
    let raw: Answer;
    if (each.field.type === "multi") raw = (Array.isArray(body.answer) ? body.answer : body.answer === undefined ? [] : [body.answer]).map(String);
    else if (each.field.type === "group") raw = Object.fromEntries(each.field.parts.map((part) => [part.name, one(body[`part.${part.name}`])]));
    else raw = one(body.answer);
    // A locked answer that is on file may be left as it is.
    const untouched = step.status === "answered" && ((each.field.type === "secret" && raw === "") || (each.field.type === "group" && each.field.parts.every((part) => part.kind === "secret") && Object.values(raw as Record<string, string>).every((value) => value === "")));
    if (!untouched) {
      const saved = service.survey.save(of, each.id, raw);
      if (!saved.ok) {
        // What was typed is shown again, but for what was typed into a locked field.
        const typed: Answer = each.field.type === "secret" ? "" : each.field.type === "group" ? Object.fromEntries(each.field.parts.map((part) => [part.name, part.kind === "secret" ? "" : (raw as Record<string, string>)[part.name] ?? ""])) : raw;
        return showQuestion(c, each, { problem: saved.problem, typed }, 422);
      }
    }
    return to(c, onward(of));
  });

  app.post("/cases/:id/q/:q/upload", bodyLimit({ maxSize: MAX_BYTES + 512 * 1024, onError: (c) => c.text("That file is too big. Please use one under 12 MB.", 413) }), async (c) => {
    const of = c.get("of");
    const each = question(c.req.param("q"));
    if (of.status !== "draft" || !each || each.field.type !== "doc") return to(c, onward(of));
    const body = await c.req.parseBody();
    const file = body.file;
    if (!(file instanceof File) || file.size === 0) return showQuestion(c, each, { problem: "We did not get a photo. Please try again." }, 422);
    const bytes = Buffer.from(await file.arrayBuffer());
    const mediaType = sniff(bytes);
    if (!mediaType) return showQuestion(c, each, { problem: "Please use a photo (JPG or PNG) or a PDF." }, 422);
    const taken = service.documents.take(of, each.field.doc, { name: file.name, mediaType, bytes });
    if (!taken.ok) return showQuestion(c, each, { problem: taken.problem }, 422);
    // The reading goes on after the page is sent. If it breaks, the paper is still on file and the person types the answers.
    void taken.reading.catch(() => service.store.setUpload(taken.upload.id, { status: "unread" }));
    return to(c, `/cases/${of.id}/doc/${taken.upload.id}`);
  });

  /* A paper: being read, then checked by the person */

  const uploadOf = (c: Ctx): Upload | undefined => {
    const upload = service.store.upload(c.req.param("upload") ?? "");
    return upload && upload.caseId === c.get("of").id ? upload : undefined;
  };
  const questionFor = (of: Case, upload: Upload): Question | undefined => questionsFor(of.kind).find((each) => each.field.type === "doc" && each.field.doc === upload.doc);

  const showDoc = (c: Ctx, upload: Upload, problem?: string) => {
    const of = c.get("of");
    const each = questionFor(of, upload);
    return c.html(
      <DocPage {...frame(c)} of={of} upload={upload} spec={DOCS[upload.doc as DocKind]} reading={service.documents.reading(upload)} state={service.survey.state(of)} question={each?.id ?? ""} section={each ? SECTIONS[each.section].title : ""} problem={problem} />,
      problem ? 422 : 200,
    );
  };

  app.get("/cases/:id/doc/:upload", (c) => {
    let upload = uploadOf(c);
    if (!upload) return c.html(<Lost {...frame(c)} />, 404);
    if (upload.status === "confirmed") return to(c, onward(c.get("of")));
    // A reading that never came back (the site was restarted half way) is given up on.
    if (upload.status === "reading" && Date.now() - Date.parse(upload.createdAt) > 120_000) {
      service.store.setUpload(upload.id, { status: "unread" });
      upload = service.store.upload(upload.id)!;
    }
    return showDoc(c, upload);
  });

  app.get("/cases/:id/doc/:upload/status", (c) => {
    const upload = uploadOf(c);
    return upload ? c.json({ status: upload.status }) : c.json({ status: "gone" }, 404);
  });

  app.get("/cases/:id/doc/:upload/file", (c) => {
    const upload = uploadOf(c);
    if (!upload || !/^image\/(jpeg|png|gif|webp)$/.test(upload.mediaType)) return c.notFound();
    return c.body(new Uint8Array(service.documents.bytes(upload)), 200, { "Content-Type": upload.mediaType, "Cache-Control": "private, no-store", "Content-Disposition": "inline" });
  });

  app.post("/cases/:id/doc/:upload", async (c) => {
    const of = c.get("of");
    const upload = uploadOf(c);
    if (!upload) return c.html(<Lost {...frame(c)} />, 404);
    if (of.status !== "draft" || upload.status === "confirmed" || upload.status === "reading") return to(c, onward(of));
    const body = await c.req.parseBody();
    const given = Object.fromEntries(DOCS[upload.doc as DocKind].fields.map((field) => [field.key, typeof body[field.key] === "string" ? (body[field.key] as string) : ""]));
    const kept = service.documents.confirm(of, upload, given);
    return kept.ok ? to(c, onward(of)) : showDoc(c, upload, kept.problem);
  });

  /* Looking it over, and filing */

  const summary = (of: Case): Array<{ title: string; rows: SummaryRow[] }> => {
    const known = service.survey.known(of);
    const say = (value: unknown, key = ""): string => {
      if (isRef(value)) return service.vault.masked(of.id, value, showsTail(key) ? 4 : 0);
      if (typeof value === "boolean") return value ? "Yes" : "No";
      if (Array.isArray(value)) return value.length ? value.map((item) => say(item, key)).join(", ") : "None";
      return typeof value === "string" ? longDay(value) : String(value ?? "");
    };
    const sections: Array<{ title: string; rows: SummaryRow[] }> = [];
    for (const step of service.survey.state(of).steps) {
      const each = step.question;
      let value: string;
      if (each.field.type === "doc") value = step.status === "answered" ? "Photo on file" : "No photo";
      else if (step.status === "answered") {
        value = (service.survey.words(of, each.id) ?? "").replace(/\b(\d{4}-\d{2}-\d{2})\b/g, (day) => longDay(day));
        // A locked number is shown by its last digits, so the person can tell it is the right one. A password is not shown at all.
        const locked = service.survey.locked(of, each.id);
        const holes = value.match(/\(given; kept locked\)/g)?.length ?? 0;
        if (holes > 0 && holes === locked.length)
          value = value.replace(/\(given; kept locked\)/g, () => {
            const next = locked.shift()!;
            return service.vault.masked(of.id, next.ref, showsTail(next.key) ? 4 : 0);
          });
        else value = value.replace(/\(given; kept locked\)/g, "On file, kept locked");
      }
      else if (step.status === "known") value = (each.fills ?? []).map((key) => say(known(key), key)).join(", ");
      else value = "Skipped";
      const title = SECTIONS[each.section].title;
      const section = sections.at(-1)?.title === title ? sections.at(-1)! : (sections.push({ title, rows: [] }), sections.at(-1)!);
      section.rows.push({ id: each.id, label: titleOf(each, known), value: value || "Left empty" });
    }
    return sections;
  };

  const showReview = (c: Ctx, problem?: string) => {
    const of = c.get("of");
    return c.html(<ReviewPage {...frame(c)} of={of} state={service.survey.state(of)} sections={summary(of)} consent={service.consentText} problem={problem} canFile={Boolean(service.engine)} />, problem ? 422 : 200);
  };

  app.get("/cases/:id/review", (c) => {
    const of = c.get("of");
    if (of.status === "draft" && !service.survey.state(of).done) return to(c, onward(of));
    return showReview(c);
  });

  app.post("/cases/:id/start", async (c) => {
    const of = c.get("of");
    const body = await c.req.parseBody();
    const started = await service.start(of, body.agree === "yes");
    return started.ok ? to(c, `/cases/${of.id}?t=filed`) : showReview(c, started.problem);
  });

  /* The case */

  const live = (of: Case): LiveProps & { html: string; rev: string } => {
    const props: LiveProps = {
      of,
      view: service.view(of),
      messages: service.store.messages(of.id),
      videos: service.store.videos(of.id).reverse(),
      madePassword: Boolean(service.knowledge.record(of.id, "service:new-password")),
      today: new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles" }).format(new Date()),
    };
    const html = String(<CaseLive {...props} />);
    return { ...props, html, rev: createHash("sha256").update(html).digest("hex").slice(0, 16) };
  };

  app.get("/cases/:id", (c) => {
    const of = c.get("of");
    if (of.status === "draft") return to(c, service.knowledge.records(of.id, { kind: "entry" }).length > 1 ? onward(of) : `/cases/${of.id}/intro`);
    const now = live(of);
    service.store.markSeen(of.id, new Date());
    return c.html(<CasePage {...frame(c)} {...now} />);
  });

  app.get("/cases/:id/live", (c) => {
    const of = c.get("of");
    if (of.status === "draft") return c.text("", 404);
    const now = live(of);
    c.header("X-Rev", now.rev);
    return c.html(now.html);
  });

  app.post("/cases/:id/answer/:request", async (c) => {
    const of = c.get("of");
    const body = await c.req.parseBody();
    const done = await service.answer(of, c.req.param("request"), String(body.answer ?? ""));
    return to(c, `/cases/${of.id}${done ? "?t=thanks" : ""}`);
  });

  app.post("/cases/:id/say", async (c) => {
    const of = c.get("of");
    const body = await c.req.parseBody();
    const done = await service.say(of, String(body.text ?? ""));
    return to(c, `/cases/${of.id}${done ? "?t=sent" : ""}`);
  });

  app.post("/cases/:id/baby", async (c) => {
    const of = c.get("of");
    const body = await c.req.parseBody();
    const date = String(body.date ?? "");
    const today = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles" }).format(new Date());
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(`${date}T00:00:00Z`)) || date > today) return to(c, `/cases/${of.id}`);
    const name = String(body.name ?? "").trim().slice(0, 80);
    const how = body.how === "c-section" ? "a C-section (cesarean)" : "a vaginal";
    const done = await service.say(
      of,
      `My baby was born on ${longDay(date)} (${date}). It was ${how} delivery.${name ? ` The baby's first name is ${name}.` : ""}`,
      `My baby${name ? `, ${name},` : ""} was born on ${longDay(date)}. It was ${body.how === "c-section" ? "a C-section" : "a vaginal birth"}.`,
    );
    return to(c, `/cases/${of.id}${done ? "?t=baby" : ""}`);
  });

  app.get("/cases/:id/password", (c) => {
    const of = c.get("of");
    if (!service.knowledge.record(of.id, "service:new-password")) return c.json({}, 404);
    const ref = service.knowledge.profile(of.id).facts["login.password"]?.value;
    const value = isRef(ref) ? service.vault.get(of.id, ref) : undefined;
    return value ? c.json({ value }) : c.json({}, 404);
  });

  /* Videos of the browser sessions */

  app.get("/cases/:id/videos/:video", (c) => {
    const of = c.get("of");
    const video = service.store.video(c.req.param("video"));
    if (!video || video.caseId !== of.id || !video.path) return c.html(<Lost {...frame(c)} />, 404);
    return c.html(<VideoPage {...frame(c)} of={of} video={video} />);
  });

  app.get("/cases/:id/videos/:video/file", (c) => {
    const video = service.store.video(c.req.param("video"));
    const bytes = video && video.caseId === c.get("of").id ? service.videoBytes(video) : undefined;
    if (!bytes) return c.notFound();
    const base = { "Content-Type": "video/mp4", "Accept-Ranges": "bytes", "Cache-Control": "private, no-store" };
    // A player asks for a video in pieces.
    const range = /^bytes=(\d*)-(\d*)$/.exec(c.req.header("range") ?? "");
    if (range && (range[1] || range[2])) {
      const start = range[1] ? Number(range[1]) : Math.max(0, bytes.length - Number(range[2]));
      const end = range[1] && range[2] ? Math.min(Number(range[2]), bytes.length - 1) : bytes.length - 1;
      if (start >= bytes.length || start > end) return c.body(null, 416, { "Content-Range": `bytes */${bytes.length}` });
      return c.body(new Uint8Array(bytes.subarray(start, end + 1)), 206, { ...base, "Content-Range": `bytes ${start}-${end}/${bytes.length}`, "Content-Length": String(end - start + 1) });
    }
    return c.body(new Uint8Array(bytes), 200, { ...base, "Content-Length": String(bytes.length) });
  });

  app.notFound((c) => c.html(<Lost v={v} />, 404));
  app.onError((error, c) => {
    console.error(error);
    return c.html(<Lost v={v} broken />, 500);
  });

  return app;
}

export { KIND_NAME };

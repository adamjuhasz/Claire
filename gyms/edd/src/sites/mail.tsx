/**
 * The claimant's simulated mailbox: email, text messages and postal mail in
 * one place. Verification codes, confirmation links and notices land here.
 * It is its own "site" and does not share the EDD login session.
 */
import { pacificDate } from "@claire/edd-rules";
import { Hono } from "hono";
import type { Child, FC } from "hono/jsx";
import type { MailMessage } from "../domain/types.ts";
import { showDate } from "../domain/validate.ts";
import { page, type Ctx, type SiteEnv } from "../http/context.ts";

const CHANNEL_LABEL: Record<MailMessage["channel"], string> = { email: "Email", sms: "Text / Phone", postal: "Postal Mail" };

const Frame: FC<{ title: string; children?: Child }> = ({ title, children }) => (
  <html lang="en">
    <head>
      <meta charset="utf-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1" />
      <meta name="robots" content="noindex, nofollow" />
      <title>{title} | Simulated Mailbox</title>
      <link rel="stylesheet" href="/static/site.css" />
    </head>
    <body class="mailbox">
      <div class="sim-banner" role="note" data-gym="simulation-banner">
        Simulated mailbox for testing software agents. Messages here are made up by the test environment.
      </div>
      <header>
        <a href="/mail">Mailbox</a>
        <nav>
          <a href="/mail?channel=email">Email</a> <a href="/mail?channel=sms">Text / Phone</a> <a href="/mail?channel=postal">Postal Mail</a>
        </nav>
      </header>
      <main>{children}</main>
    </body>
  </html>
);

const when = (iso: string) => {
  const d = new Date(iso);
  const time = new Intl.DateTimeFormat("en-US", { timeZone: "America/Los_Angeles", hour: "numeric", minute: "2-digit" }).format(d);
  return `${showDate(pacificDate(d))} ${time}`;
};

export function mailSite(): Hono<SiteEnv> {
  const app = new Hono<SiteEnv>();

  app.get("/", (c: Ctx) => {
    const ep = c.get("ep");
    const channel = c.req.query("channel");
    const to = c.req.query("to")?.toLowerCase();
    const messages = ep.state.mail
      .filter((m) => (!channel || m.channel === channel) && (!to || m.to.toLowerCase().includes(to)))
      .slice()
      .reverse();
    return page(
      c,
      <Frame title="Mailbox">
        <h1>{channel ? CHANNEL_LABEL[channel as MailMessage["channel"]] ?? "Mailbox" : "All Messages"}</h1>
        <table id="mail-table">
          <thead>
            <tr>
              <th scope="col">Type</th>
              <th scope="col">To</th>
              <th scope="col">From</th>
              <th scope="col">Subject</th>
              <th scope="col">Received</th>
            </tr>
          </thead>
          <tbody>
            {messages.length === 0 ? (
              <tr>
                <td colspan={5}>No messages.</td>
              </tr>
            ) : null}
            {messages.map((m) => (
              <tr class={m.read ? undefined : "unread"} data-channel={m.channel}>
                <td>{CHANNEL_LABEL[m.channel]}</td>
                <td>{m.to}</td>
                <td>{m.from}</td>
                <td>
                  <a href={`/mail/${m.id}`}>{m.subject}</a>
                </td>
                <td>{when(m.sentAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Frame>,
    );
  });

  app.get("/:id", (c: Ctx) => {
    const ep = c.get("ep");
    const m = ep.state.mail.find((x) => x.id === c.req.param("id"));
    if (!m) return c.redirect("/mail");
    m.read = true;
    return page(
      c,
      <Frame title={m.subject}>
        <p>
          <a href="/mail">Back to Mailbox</a>
        </p>
        <article data-channel={m.channel}>
          <h1>{m.subject}</h1>
          <p>
            <strong>From:</strong> {m.from}
            <br />
            <strong>To:</strong> {m.to}
            <br />
            <strong>Received:</strong> {when(m.sentAt)}
          </p>
          <pre id="mail-body">{m.body}</pre>
          {m.link ? (
            <p>
              <a class="mail-btn" href={m.link.href} id="mail-link">
                {m.link.label}
              </a>
            </p>
          ) : null}
        </article>
      </Frame>,
    );
  });

  return app;
}

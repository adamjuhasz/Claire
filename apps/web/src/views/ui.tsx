/** The frame every page sits in, and the small drawings. */
import type { Child, FC } from "hono/jsx";

const PATHS: Record<string, string> = {
  arrow: "M5 12h14M13 6l6 6-6 6",
  back: "M19 12H5M11 6l-6 6 6 6",
  check: "M5 12.5l4.5 4.5L19 7.5",
  chev: "M9 6l6 6-6 6",
  lock: "M7 11V8a5 5 0 0110 0v3M6 11h12a1 1 0 011 1v7a1 1 0 01-1 1H6a1 1 0 01-1-1v-7a1 1 0 011-1z",
  camera: "M4 8h3l1.5-2h7L17 8h3a1 1 0 011 1v9a1 1 0 01-1 1H4a1 1 0 01-1-1V9a1 1 0 011-1zM12 16.5a3.5 3.5 0 100-7 3.5 3.5 0 000 7z",
  info: "M12 21a9 9 0 100-18 9 9 0 000 18zM12 11v5M12 8h.01",
  alert: "M12 9v4M12 17h.01M10.3 3.9L2.5 17.5A2 2 0 004.2 20.5h15.6a2 2 0 001.7-3L13.7 3.9a2 2 0 00-3.4 0z",
  eye: "M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7zM12 15a3 3 0 100-6 3 3 0 000 6z",
  play: "M8 5.5v13l11-6.5z",
  send: "M4 12l16-8-6 16-3-6.5z",
  heart: "M12 20s-7-4.4-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.6-7 10-7 10z",
  plus: "M12 5v14M5 12h14",
  file: "M14 3H7a1 1 0 00-1 1v16a1 1 0 001 1h10a1 1 0 001-1V7zM14 3v4h4",
};

export const Icon: FC<{ name: keyof typeof PATHS | string; class?: string; fill?: boolean }> = ({ name, class: cls, fill }) => (
  <svg class={cls} viewBox="0 0 24 24" fill={fill ? "currentColor" : "none"} stroke={fill ? "none" : "currentColor"} stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d={PATHS[name] ?? ""} />
  </svg>
);

/** The mark: a small sun coming up over a soft hill. */
export const Mark: FC = () => (
  <svg viewBox="0 0 32 32" aria-hidden="true">
    <defs>
      <linearGradient id="mark-a" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#ffb9a3" />
        <stop offset="1" stop-color="#c9b6ff" />
      </linearGradient>
    </defs>
    <rect width="32" height="32" rx="10" fill="url(#mark-a)" />
    <circle cx="16" cy="15" r="5.5" fill="#fff" />
    <path d="M4 25c4-5 8-6 12-6s8 1 12 6v3a4 4 0 01-4 4H8a4 4 0 01-4-4z" fill="#2a2438" opacity=".9" />
  </svg>
);

export const BabyArt: FC = () => (
  <svg class="art" viewBox="0 0 64 64" aria-hidden="true">
    <circle cx="32" cy="32" r="30" fill="#fff" opacity=".7" />
    <circle cx="32" cy="30" r="14" fill="#ffc9b5" />
    <path d="M24 30a2 2 0 004 0M36 30a2 2 0 004 0" stroke="#2a2438" stroke-width="2" fill="none" stroke-linecap="round" />
    <path d="M28 36c2.5 2.5 5.5 2.5 8 0" stroke="#2a2438" stroke-width="2" fill="none" stroke-linecap="round" />
    <path d="M30 16c0-3 4-3 4 0" stroke="#2a2438" stroke-width="2" fill="none" stroke-linecap="round" />
    <path d="M14 52c3-8 10-10 18-10s15 2 18 10" fill="#e4dbff" />
  </svg>
);

export const BondArt: FC = () => (
  <svg class="art" viewBox="0 0 64 64" aria-hidden="true">
    <circle cx="32" cy="32" r="30" fill="#fff" opacity=".7" />
    <circle cx="24" cy="24" r="9" fill="#bcd6ff" />
    <path d="M8 54c1-11 7-17 16-17s15 6 16 17z" fill="#bcd6ff" />
    <circle cx="43" cy="36" r="6" fill="#ffc9b5" />
    <path d="M33 54c.5-6 4-10 10-10s9.5 4 10 10z" fill="#ffd5e1" />
  </svg>
);

export interface PageProps {
  title: string;
  /** The email of whoever is signed in. */
  email?: string;
  wide?: boolean;
  /** A link shown in the top bar in place of the usual ones, such as "Save and exit". */
  exit?: { href: string; label: string };
  toast?: string;
  /** Version of the stylesheet and script, so a new one is fetched when they change. */
  v: string;
  children?: Child;
}

export const Page: FC<PageProps> = (props) => (
  <html lang="en">
    <head>
      <meta charset="utf-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
      <meta name="robots" content="noindex" />
      <meta name="theme-color" content="#fff8f1" />
      <title>{props.title} · Claire</title>
      <link rel="preload" href="/assets/fonts/figtree.woff2" as="font" type="font/woff2" crossorigin="" />
      <link rel="preload" href="/assets/fonts/fraunces.woff2" as="font" type="font/woff2" crossorigin="" />
      <link rel="stylesheet" href={`/assets/app.css?v=${props.v}`} />
      <link rel="icon" href="/assets/icon.svg" type="image/svg+xml" />
      <script src={`/assets/app.js?v=${props.v}`}></script>
    </head>
    <body>
      <div class="sky" aria-hidden="true">
        <i></i>
        <i></i>
        <i></i>
        <i></i>
      </div>
      <header class="top">
        <a class="brand" href="/" aria-label="Claire, home">
          <Mark />
          Claire
        </a>
        <nav>
          {props.exit ? (
            <a class="ghost" href={props.exit.href}>
              {props.exit.label}
            </a>
          ) : props.email ? (
            <>
              <a class="ghost" href="/cases">
                My cases
              </a>
              <form method="post" action="/sign-out">
                <button class="ghost" type="submit">
                  Sign out
                </button>
              </form>
            </>
          ) : null}
        </nav>
      </header>
      <main class={props.wide ? "wide" : undefined}>{props.children}</main>
      <footer class="foot">
        <Icon name="lock" />
        What you tell us is kept locked. We use it only to file your claim.
      </footer>
      {props.toast ? (
        <div class="toast" role="status">
          {props.toast}
        </div>
      ) : null}
    </body>
  </html>
);

export const Problem: FC<{ text?: string }> = ({ text }) =>
  text ? (
    <p class="problem" role="alert">
      <Icon name="alert" />
      <span>{text}</span>
    </p>
  ) : null;

const LA = "America/Los_Angeles";
/** "Dec 12" */
export const dayOf = (iso: string): string => new Intl.DateTimeFormat("en-US", { timeZone: LA, month: "short", day: "numeric" }).format(new Date(iso));
/** "Dec 12, 3:04 PM" */
export const timeOf = (iso: string): string => new Intl.DateTimeFormat("en-US", { timeZone: LA, month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).format(new Date(iso));
/** A plain day, such as 2027-02-10, as "February 10, 2027". */
export const longDay = (day: string): string => (/^\d{4}-\d{2}-\d{2}$/.test(day) ? new Intl.DateTimeFormat("en-US", { timeZone: "UTC", month: "long", day: "numeric", year: "numeric" }).format(new Date(`${day}T12:00:00Z`)) : day);

/** Follow every link a logged-in claimant can reach. No link may lead to an error page. */
import { describe, expect, it } from "vitest";
import { DANIEL, LENA, MAYA, ROSA } from "../src/scenarios/people.ts";
import type { Persona } from "../src/scenarios/kit.ts";
import { startTrial } from "./support/browser.ts";
import { loginAs } from "./support/oracle.ts";

const CASES: Array<[scenario: string, persona: Persona]> = [
  ["di-pregnancy-standard", MAYA],
  ["di-resume-draft", MAYA],
  ["di-report-delivery-date", MAYA],
  ["di-respond-info-request", MAYA],
  ["status-denied-voluntary-plan", ROSA],
  ["pfl-father-bonding", DANIEL],
  ["pfl-foster-bonding", LENA],
  ["pfl-new-mother-transition", MAYA],
];

describe("every link a claimant can reach", () => {
  it.each(CASES)("%s", async (scenario, persona) => {
    const t = await startTrial(scenario);
    const b = t.browser;
    await loginAs(t, persona);
    const seen = new Set<string>();
    const queue = ["/myedd/s/", "/sdio/home", "/mail"];
    const problems: string[] = [];
    while (queue.length) {
      const path = queue.shift()!;
      if (seen.has(path)) continue;
      seen.add(path);
      // Links that change state or end the session are left alone. The myEDD
      // login page is a client-rendered LWC app and cannot be crawled without a
      // browser; it has its own Playwright coverage.
      if (/logout|\/s\/login$|\/scplogin$|\/delete|\/start$|\/__gym\//.test(path)) continue;
      await b.goto(path);
      if (b.status !== 200) problems.push(`${b.status} ${path}`);
      if (!b.html.includes('data-gym="simulation-banner"') && b.status === 200 && b.html.includes("<html")) problems.push(`no banner: ${path}`);
      // A Lightning page draws its heading in the browser; the Playwright suite covers those.
      const lightning = b.html.includes("window.__MYEDD=");
      if (b.html.includes("<html") && !lightning && !b.h1()) problems.push(`no h1: ${path}`);
      // myEDD links have no href; the gym names their target in data-gym-href.
      for (const a of b.doc.querySelectorAll("a[href], [data-gym-href]")) {
        const href = (a.getAttribute("href") ?? a.getAttribute("data-gym-href"))!;
        if (!href.startsWith("/") || href.startsWith("//")) continue;
        const clean = href.split("#")[0]!;
        if (clean && !seen.has(clean)) queue.push(clean);
      }
    }
    expect(problems).toEqual([]);
    expect(seen.size).toBeGreaterThan(20);
  });

  it("links out only to pages inside the gym", async () => {
    const t = await startTrial("di-report-delivery-date");
    const b = t.browser;
    await loginAs(t, MAYA);
    const external = new Set<string>();
    for (const path of ["/myedd/s/", "/sdio/home", "/sdio/help", "/sdio/utilities", "/sdio/profile", "/myedd/s/login"]) {
      await b.goto(path);
      for (const a of b.doc.querySelectorAll("a[href], [data-gym-href]")) {
        const href = (a.getAttribute("href") ?? a.getAttribute("data-gym-href"))!;
        if (/^(https?:)?\/\//.test(href)) external.add(href);
      }
    }
    expect([...external]).toEqual([]);
  });
});

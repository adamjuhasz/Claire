import { describe, expect, it } from "vitest";
import { PAGE_VIEW_MARK } from "../src/browser/tools.ts";
import { leaveThinkingToProvider } from "../src/thinking.ts";
import { firstMessage, wakeMessage } from "../src/prompt.ts";
import { trimOldViews } from "../src/session.ts";
import { formatTime, parseCheckBack } from "../src/tools/control.ts";

const TZ = "America/Los_Angeles";

describe("leaving the thinking level to the provider", () => {
  it("drops what the request says about reasoning, and nothing else", () => {
    // What pi-ai writes for a model named without a level: an explicit off.
    expect(leaveThinkingToProvider({ model: "x", reasoning: { effort: "none" }, messages: [1] })).toEqual({ model: "x", messages: [1] });
    expect(leaveThinkingToProvider({ model: "x", reasoning_effort: "none" })).toEqual({ model: "x" });
    // Google's own format: thinking off is a budget of zero inside config, and the rest of config stays.
    expect(leaveThinkingToProvider({ model: "g", contents: [], config: { thinkingConfig: { thinkingBudget: 0 }, automaticContinuation: false } })).toEqual({ model: "g", contents: [], config: { automaticContinuation: false } });
    expect(leaveThinkingToProvider({ model: "g", generation_config: { thinking_level: "minimal", thinking_summaries: "auto", max_output_tokens: 9 } })).toEqual({ model: "g", generation_config: { max_output_tokens: 9 } });
    expect(leaveThinkingToProvider({ model: "g", generation_config: { thinking_level: "minimal", thinking_summaries: "auto" } })).toEqual({ model: "g" });
    // Anthropic's own format: only an explicit off is dropped.
    expect(leaveThinkingToProvider({ model: "a", thinking: { type: "disabled" }, max_tokens: 9 })).toEqual({ model: "a", max_tokens: 9 });
    const adaptive = { model: "a", thinking: { type: "adaptive" } };
    expect(leaveThinkingToProvider(adaptive)).toBe(adaptive);
    // A request that says nothing about it goes out as it is.
    const plain = { model: "x", messages: [] };
    expect(leaveThinkingToProvider(plain)).toBe(plain);
    expect(leaveThinkingToProvider("not an object")).toBe("not an object");
  });
});

describe("old page views", () => {
  const view = (n: number, withImage = false) => ({
    role: "toolResult",
    toolName: "browser_click",
    content: [
      { type: "text", text: `Clicked.\n${PAGE_VIEW_MARK}\nPage: Step ${n}\nAddress: http://x/step${n}\n\nlong outline of step ${n}\nmore lines` },
      ...(withImage ? [{ type: "image", data: "AAAA", mimeType: "image/png" }] : []),
    ],
  });
  const other = { role: "toolResult", toolName: "ask_user", content: [{ type: "text", text: "The user answered: yes" }] };
  const assistant = { role: "assistant", content: [{ type: "text", text: "thinking" }] };
  const bodies = (messages: Array<{ content: Array<{ text?: string }> }>) => messages.filter((m) => m.content.some((p) => p.text?.includes("long outline"))).length;

  it("leaves a short conversation alone", () => {
    const messages = [assistant, view(1), assistant, view(2), other, view(3)];
    expect(trimOldViews(messages, 3)).toEqual(messages);
  });

  it("cuts the body of old views, keeps their title and address, and drops their pictures", () => {
    const messages = [view(1, true), view(2, true), other, view(3), view(4), view(5), view(6, true)];
    const trimmed = trimOldViews(messages, 3);
    expect(bodies(trimmed)).toBe(3);
    const first = trimmed[0]!.content;
    expect(first).toHaveLength(1);
    expect(first[0]!.text).toContain("Clicked.");
    expect(first[0]!.text).toContain("Page: Step 1");
    expect(first[0]!.text).toContain("http://x/step1");
    expect(first[0]!.text).toContain("removed to save space");
    expect(first[0]!.text).not.toContain("long outline");
    // Other tool results and the newest views are untouched.
    expect(trimmed[2]).toEqual(other);
    expect(trimmed[6]).toEqual(messages[6]);
    // The input is not changed in place.
    expect(messages[0]!.content).toHaveLength(2);
  });

  it("moves the cut in steps, so the start of the context holds still between steps", () => {
    const upTo = (n: number) => Array.from({ length: n }, (_, i) => view(i + 1));
    const kept = (n: number) => bodies(trimOldViews(upTo(n), 3));
    expect([3, 4, 5, 6, 7, 8, 9].map(kept)).toEqual([3, 4, 5, 3, 4, 5, 3]);
    // Going from 6 to 8 views leaves the first six results byte for byte the same.
    expect(trimOldViews(upTo(8), 3).slice(0, 6)).toEqual(trimOldViews(upTo(6), 3));
  });
});

describe("times", () => {
  it("reads a bare date as nine in the morning where the user lives, in summer and winter time", () => {
    expect(parseCheckBack("2026-10-21", TZ)?.toISOString()).toBe("2026-10-21T16:00:00.000Z");
    expect(parseCheckBack("2026-12-21", TZ)?.toISOString()).toBe("2026-12-21T17:00:00.000Z");
    expect(parseCheckBack("2026-10-21T14:30:00-07:00", TZ)?.toISOString()).toBe("2026-10-21T21:30:00.000Z");
    expect(parseCheckBack("next week", TZ)).toBeUndefined();
  });

  it("shows a time the way the user would say it", () => {
    expect(formatTime(new Date("2026-10-14T16:30:00.000Z"), TZ)).toBe("Wednesday, October 14, 2026 at 9:30 AM (America/Los_Angeles)");
  });
});

describe("what the agent is told", () => {
  const task = {
    instruction: "Please file my claim.",
    profile: { login: { email: "maya@example.com", password: "pw" }, work: { employers: [{ name: "Golden Poppy", lastDayWorked: "10/04/2026" }], selfEmployed: false }, otherNames: [] },
    documents: [{ name: "birth-certificate.pdf", description: "Certified copy.", url: "http://gym/files/1", contentType: "application/pdf" }],
    startUrl: "http://gym/myedd/s/login",
  };

  it("opens with the date, the request, the user's facts, files and where to start", () => {
    const text = firstMessage({ task, mailUrl: "http://gym/mail", now: new Date("2026-10-14T16:30:00.000Z"), timeZone: TZ });
    expect(text).toContain("Wednesday, October 14, 2026");
    expect(text).toContain("Please file my claim.");
    expect(text).toContain("email: maya@example.com");
    expect(text).toContain("name: Golden Poppy");
    expect(text).toContain("selfEmployed: false");
    expect(text).toContain("otherNames:\n  (none)");
    expect(text).toContain("- birth-certificate.pdf: Certified copy.");
    expect(text).toContain("Where to start: http://gym/myedd/s/login");
    expect(text).toContain("http://gym/mail");
    // The link to fetch a file belongs to the harness, not to the agent.
    expect(text).not.toContain("http://gym/files/1");
  });

  it("opens a later session with the date and every reason it was started", () => {
    const text = wakeMessage({
      now: new Date("2026-10-27T17:15:00.000Z"),
      timeZone: TZ,
      reasons: [{ kind: "mail", channel: "email", from: "noreply@edd.ca.gov", subject: "You have a new message" }, { kind: "user_message", text: "She's here!" }, { kind: "check_back" }],
    });
    expect(text).toContain("Tuesday, October 27, 2026");
    expect(text).toContain("fresh browser");
    expect(text).toContain('Email from noreply@edd.ca.gov: "You have a new message"');
    expect(text).toContain("The user wrote to you:\nShe's here!");
    expect(text).toContain("The time you asked to check back has come.");
  });
});

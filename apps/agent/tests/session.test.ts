import { describe, expect, it } from "vitest";
import { PAGE_VIEW_MARK } from "@claire/browser";
import { leaveThinkingToProvider } from "../src/thinking.ts";
import { trimOldViews } from "../src/session.ts";
import { formatTime } from "../src/tools/control.ts";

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

  it("leaves what a script printed alone, also when it printed a page", () => {
    const script = { role: "toolResult", toolName: "codemode", content: [{ type: "text", text: `Script completed\nOutput:\n\n${PAGE_VIEW_MARK}\nPage: Fees\nAddress: http://x/fees\n\nlong outline of the fees\nThe sum is 276.` }] };
    const messages = [script, view(1), view(2), view(3), view(4), view(5), view(6)];
    const trimmed = trimOldViews(messages, 3);
    expect(trimmed[0]).toEqual(script);
    // It does not count as a view either: the three newest page views stay whole.
    expect(bodies(trimmed.slice(1))).toBe(3);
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
  it("shows a time the way the user would say it", () => {
    expect(formatTime(new Date("2026-10-14T16:30:00.000Z"), TZ)).toBe("Wednesday, October 14, 2026 at 9:30 AM (America/Los_Angeles)");
  });
});

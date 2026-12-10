# agent

The execution layer: one session of the agent, working in a browser, on [Pi Durable](https://www.npmjs.com/package/@earendil-works/pi-durable).

A session gets an input (the user's request, or the reason it was started again), drives a browser through tools until nothing more can be done now, and ends by calling `end_session` with a message for the user. It does not decide when it runs next. That belongs to whatever calls it: a workflow engine in the product, the [trial runner](../trial-runner) in an eval.

```ts
import { firstMessage, runSession } from "@claire/agent";

const result = await runSession({
  stateDir: "runs/maya-leave",                      // one folder per user request
  sessionId: "s1",                                  // same id again = go on with that session
  input: firstMessage({ task, mailUrl, now: new Date(), timeZone: "America/Los_Angeles" }),
  model: { provider: "openrouter", modelId: "anthropic/claude-sonnet-5.5" },
  view: "dom",
  askUser: async (question) => "…",                 // optional
});
// result.outcome: "complete" | "waiting" | "stopped" | "failed"
// result.message, result.checkBackAt, result.turns, result.usage.costUsd, …
```

## Start, restart, resume

Everything the agent says and does is stored in `stateDir/session.sqlite`.

- **A later session** for the same `stateDir` goes on in the same conversation, so the agent remembers what it did weeks ago. Open it with `wakeMessage(...)`: the date, and why it was started (new mail, a message from the user, the check-back time it asked for).
- **A session that was cut off** (the process died) can be run again with the same `sessionId`. It picks up where it stopped. The browser is new, and the agent is told so.
- A session ends as `waiting` with an optional `checkBackAt`, or as `complete`. `stopped` means it ran out of turns or time, or answered without ending the session. `failed` means the run broke for a reason that is not the model's doing.

## Page views

The browser tools are the same in every run. What changes is what the model is shown of a page after each action. That is one setting, `view`:

| View | The model gets | It names a target by |
| --- | --- | --- |
| `dom` | an outline of the page's elements, close to its HTML, whole page | a ref, `e42` |
| `accessibility` | the accessibility tree: role, name, state of each thing | a ref, `e42` |
| `screenshot` | a picture of the window (1280 by 800) | pixel coordinates |
| `dom+screenshot` | the outline and the picture | a ref or coordinates |
| `marks` | a picture with a numbered box on every control, and a list of the numbers | a number |

Every action goes through one path (Chrome DevTools Protocol on Playwright's Chromium), whatever the view. A ref is the browser's own id for an element, so `e42` means the same element in the `dom` and `accessibility` views. Differences between views in an eval come from what the model saw, not from how its clicks were carried out.

Old page views are cut from the model's context: the newest four to seven stay whole, older ones keep their title and address. `keepViews` sets the number. The prompt tells the model so and asks it to note what it needs from a page before it leaves: a model that did not know went round in circles, reading the same three notices again and again.

## Tools

`browser_open` (with `new_tab`), `browser_look`, `browser_click`, `browser_type`, `browser_select`, `browser_press`, `browser_scroll`, `browser_back`, `browser_upload`, `browser_wait`, `browser_tabs` (list, switch, close), `list_user_files`, `ask_user`, `current_time`, `end_session`.

The prompt names no website and lists no steps (`src/prompt.ts`). The model reads the pages and decides.

A model often sends several actions in one turn. When the first one makes the page load again, the others name things from the old view. Those do nothing and say so; the first of them returns the page as it is now, so the model can go on without a wasted turn.

`BrowserOptions.hide` takes CSS selectors that the browser does not draw, in any view. The trial runner uses it to keep a gym's own "this is a test copy" notice out of the model's sight.

## Records

In `stateDir`:

- `trace.jsonl`: one line per session start, browser step (tool, arguments, time taken, error), question to the user, and session end.
- `shots/<session>-<step>.png`: the page after each browser step.
- `transcript.json`: the stored conversation, pictures left out.

## Layout

```
src/session.ts            runSession: Pi Durable harness, extensions, result
src/prompt.ts             the role text, the per-view note, first and wake messages
src/browser/driver.ts     the browser: actions and the five views
src/browser/outline.ts    DOM snapshot -> outline
src/browser/accessibility.ts   accessibility tree -> text
src/browser/tools.ts      the browser tools as a Pi extension
src/tools/control.ts      ask_user, current_time, end_session
```

Models come from `pi-ai`. `openrouter/...` needs `OPENROUTER_API_KEY`; `anthropic/...`, `openai/...` and `google/...` need the vendor's own key.

Pi Durable is marked experimental by its authors and is pinned at 1.9.0. It needs Node 22.19 or later.

The agent must not import a gym. `pnpm check:boundaries` fails if it does.

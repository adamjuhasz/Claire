# agent

The execution layer: one session of the agent, working in a browser, on [Pi Durable](https://www.npmjs.com/package/@earendil-works/pi-durable).

A session is one of two kinds.

- **A task session**: the session gets one [task](../../packages/browser-task) (a goal, rules, the facts, the outcomes it may report), does it in the browser, and ends by calling `report_outcome` with a status and its fields. This is how the [orchestrator](../orchestrator) uses the agent: the workflow has already decided what should happen.
- **A request session**: the session gets the user's request in their own words (or the reason it was started again), works until nothing more can be done now, and ends by calling `end_session` with a message for the user. The agent decides what to do; whatever calls it decides when it runs next. Nothing in this repo starts one any more: the orchestrator and the evals use task sessions only.

```ts
import { runSession, taskMessage } from "@claire/agent";

const result = await runSession({
  stateDir: "state/maya/file-disability-claim/try-1",   // one folder per try of a task
  sessionId: "task",
  task,                                                  // a BrowserTask
  input: taskMessage({ task, now: new Date(), timeZone: "America/Los_Angeles" }),
  verification: async ({ kind, about }) => ({ value: "483920" }),   // the sign-in code the site sent
  model: { provider: "openrouter", modelId: "anthropic/claude-sonnet-5.5" },
  view: "dom",
});
// result.taskOutcome: { status: "filed", receiptNumber: "…", notes: "…" }, or undefined when it ended without a report
```

A task session has no user to ask. A fact the site wants and the task lacks is a report (`missing_information`), and the workflow asks the person. A sign-in code is fetched by the host through `verification`. A report that does not fit the task's format (an unknown status, a missing field) is sent back to the model with the problems listed.

The request kind:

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

Both kinds: `browser_open` (with `new_tab`), `browser_look`, `browser_click`, `browser_type`, `browser_select`, `browser_press`, `browser_scroll`, `browser_back`, `browser_upload`, `browser_wait`, `browser_tabs` (list, switch, close), `list_user_files`, `current_time`.

A request session adds `ask_user` and `end_session`. A task session adds `get_verification` and `report_outcome` instead.

The prompt names no website and lists no steps (`src/prompt.ts`). The model reads the pages and decides. In a task session the task's own rules say which form or request the process calls for, never which buttons to press.

A model often sends several actions in one turn. When the first one makes the page load again, the others name things from the old view. Those do nothing and say so; the first of them returns the page as it is now, so the model can go on without a wasted turn.

`BrowserOptions.hide` takes CSS selectors that the browser does not draw, in any view. The trial runner uses it to keep a gym's own "this is a test copy" notice out of the model's sight.

## Records

In `stateDir`:

- `trace.jsonl`: one line per session start, browser step (tool, arguments, what the action was aimed at, the page's address, time taken, error), question to the user, and session end. What an action was aimed at is read from the page for the record alone ("radio [Did you work after your disability began?] \"No\""); the model never sees it.
- `shots/<session>-<step>.png`: the page after each browser step.

`makeTimelapse` (`src/timelapse.ts`) turns those pictures into one plain MP4, a fixed time for each step, with a caption under the page that says which step it is and what was done. `sessionFrames(stateDir)` reads a session's frames from its trace. It needs `ffmpeg` (at `FFMPEG_PATH`, or on the PATH) and says so when there is none.
- `transcript.json`: the stored conversation, pictures left out.

## Layout

```
src/session.ts            runSession: Pi Durable harness, extensions, result
src/prompt.ts             the two role texts, the per-view note, task, first and wake messages
src/browser/driver.ts     the browser: actions and the five views
src/browser/outline.ts    DOM snapshot -> outline
src/browser/accessibility.ts   accessibility tree -> text
src/browser/tools.ts      the browser tools as a Pi extension
src/tools/control.ts      ask_user, current_time, end_session, get_verification, report_outcome
src/model.ts              model names: provider/model[@thinking]
```

Models come from `pi-ai`. `openrouter/...` needs `OPENROUTER_API_KEY`; `anthropic/...`, `openai/...` and `google/...` need the vendor's own key.

Pi Durable is marked experimental by its authors and is pinned at 1.9.0. It needs Node 22.19 or later.

The agent must not import a gym. `pnpm check:boundaries` fails if it does.

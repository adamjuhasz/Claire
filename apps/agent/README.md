# agent

One session of the browser agent, on [Pi Durable](https://www.npmjs.com/package/@earendil-works/pi-durable). It gets one [task](../../packages/browser-task) (a goal, rules, the facts, the outcomes it may report), does it in a browser, and ends with a report.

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
// result.taskOutcome: { status: "filed", receiptNumber: "…", notes: "…" }, or undefined when it gave no report
```

## What to know

- **It has no user to ask.** A fact the site wants and the task lacks is a `missing_information` report. A sign-in code comes from the host through `verification`. A report that does not fit the task's format goes back to the model with the problems listed.
- **The prompt names no website and lists no steps.** The model reads the pages. The task's rules say which form the process calls for, never which buttons to press.
- **The prompt is written for a mid-range model.** Short sentences, one idea each, under a few plain headings, in the order the model meets them. A rule that is not plain on its face comes with its reason or one example, so the model can apply it to a case nobody listed. The same goes for tool descriptions, tool errors and the task's rules. Two things it spells out because cheaper models got them wrong: an answer that follows from the facts is not a guess, and one failed action is no reason to stop.
- **Everything is kept in `stateDir`**: the conversation (a session that was cut off picks up where it stopped), a trace of every browser step, and a picture of the page after each. `makeTimelapse` turns the pictures into an MP4; it needs `ffmpeg`.
- **A second kind of session** takes a request in the user's own words and ends with a message. Nothing in this repo starts one any more.

## Page views

The browser tools are the same in every run. `view` sets what the model is shown of a page after each action.

| View | The model gets | It names a target by |
| --- | --- | --- |
| `dom` | an outline of the page's elements, close to its HTML | a ref, `e42` |
| `accessibility` | the accessibility tree: role, name and state | a ref, `e42` |
| `screenshot` | a picture of the window | pixel coordinates |
| `dom+screenshot` | the outline and the picture | a ref or coordinates |
| `marks` | a picture with a numbered box on every control | a number |

Every action takes the same path through the browser whatever the view. So a difference between views in an eval comes from what the model saw, not from how its clicks were carried out.

## Where things are

`src/session.ts` runs a session, `src/prompt.ts` holds what the model is told, and `src/browser/` is the browser: the driver, the views and the tools. Each file's header says more.

Models come from `pi-ai`: `openrouter/...` needs `OPENROUTER_API_KEY`. Pi Durable is pinned at 1.9.0 and needs Node 22.19 or later.

# agent

One session of the browser agent, on [Pi Durable](https://www.npmjs.com/package/@earendil-works/pi-durable). A session is run with a profile, which says what kind of work it does. The browser itself is [`@claire/browser`](../../packages/browser).

| Profile | The session | Ends with |
| --- | --- | --- |
| Task (`task: ...`) | gets one [task](../../packages/browser-task) (a goal, rules, the facts, the outcomes it may report) and does it on a site for one person | a report in the task's format (`taskOutcome`) |
| Any other (`profile: ...`) | is told its role by the profile and gets the profile's own tools next to the browser | what its closing tool was called with (`closing`) |

The model loop, the trimming of old page views, the retries, the trace and the pictures are the same for every profile. [Rule research](../../packages/rule-research) brings the second profile: it reads public pages and ends with what it found.

A profile may let its agent start helpers (`helpers` in `src/profile.ts`): [background agents](../../packages/background-agents) that work beside it. Each is a conversation of its own in the session's store, with a browser of its own, opened when the helper first acts and closed when its work ends. A helper is told the profile's `helpers.role` in place of the profile's role, and has the tools its type names. The profile's tools learn who called through the host: `driverOf(conversationId)` gives the caller's browser and `helperOf(conversationId)` its name. The session is over when its own agent's run ends. Helpers still at work then are stopped, and `result.helpers` says what each did. The task profile has no helpers. `helpers.denyTools` names tools no helper gets, whatever its type says.

A profile may give its agent code mode (`codemode: true`): Pi Durable's `codemode` tool, which runs a script the model wrote. The script calls the agent's tools as `await tools.<name>(args)`, and only what it prints comes back to the model. The pages it read on the way do not enter the model's context. It is for a session that controls: one that starts helpers and waits for them, or looks through much to keep little. What holds, whatever the model writes:

| | |
| --- | --- |
| A script reaches the agent's tools and nothing else. | It runs in a QuickJS sandbox ([`@earendil-works/pi-codemode`](https://www.npmjs.com/package/@earendil-works/pi-codemode)), in a worker of its own: no network, no files, no clock, at most 256 MB. It cannot call other models (`models: false`). |
| A script cannot end the session. | The closing tool takes calls from the model alone (`callers: ["model"]`). The session reads its end from that call. |
| A helper has no code mode. | `codemode` is always on the helpers' deny list. |
| One browser does one thing at a time. | A script may call several browser tools at once. They wait their turn, in [`@claire/browser`](../../packages/browser). |
| A step in a script is a step. | It is in the trace, the pictures and the count of browser steps like any other. |

A script gets a tool's words, not its picture. So code mode suits a page view of words (`dom`, `aria`, `outline`), and not one the model reads from a picture. The task profile has no code mode: a session that acts for a person sees every page it acts on.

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
- **Everything is kept in `stateDir`**: the conversation (a session that was cut off picks up where it stopped), a trace of every browser step, and a picture of the page after each. With `recordVideo` the session also leaves a video of itself there.

The points above are about the task profile. `src/profile.ts` says what a profile is.

## Recording a session

`recordVideo: true` makes a session end with a video of itself: `stateDir/session.mp4`. One flag decides it. It is off by default here; the [orchestrator](../orchestrator) turns it on for every task session.

```ts
const result = await runSession({ ...options, recordVideo: true });
// result.video: { path: "/…/try-1/session.mp4", frames: 41, seconds: 26, bytes: 913402 }
// or result.videoError: "ffmpeg is not installed (set FFMPEG_PATH, or put ffmpeg on the PATH)"
```

- **What it shows.** The picture of the page after each browser step, 0.6 seconds each, with a caption that names the step and what was done. It is H.264 in an MP4, which any player and any browser shows.
- **Or the whole screen.** `recordVideo: "screen"` records the browser's screen for as long as it is open, and makes the video from that: the page as it loaded and changed, and the waits between the actions, not one picture for each action. Under the page, each step is named from the moment it was done until the next. `videoSpeed: 2` plays it at twice the speed. A tab is one recording; a session with several tabs shows them one after the other, in the order they opened. A cloud browser is not recorded this way, so its session gets the pictures.
- **Every ending gets one.** The video is made when the session ends: with its report, without one, out of time, or broken.
- **It cannot fail the session.** The video needs `ffmpeg`, looked for at `FFMPEG_PATH`, then on the PATH; the `ffmpeg` option names another. With no ffmpeg, no pictures or a failed encoding, the session ends as it would have and `videoError` says why.
- **It takes the pictures it needs.** A recorded session saves a picture after every step, whatever `recordShots` says.
- **The pictures go once the video is made.** The video takes far less room. `keepShots: true` keeps them. They also stay when no video could be made.
- **The trace names the video.** The last line of `trace.jsonl`, `session.end`, carries the result with `video` or `videoError`.
- **A session that was cut off still gets one whole video.** The run that goes on with it counts its steps on from the trace, so no picture is written over, and the video shows all of them. A session run again after it ended does nothing new, and its video stands.

`makeTimelapse` and `sessionFrames` (`src/timelapse.ts`) are the parts it is made of. A caller that wants one video of several sessions uses them itself, as the [trial runner](../trial-runner) does, and leaves `recordVideo` off.

## Where the browser runs

`browser.engine` in a session's options is `local` (the default) or `firecrawl`. See the [browser package](../../packages/browser#where-the-browser-runs). A task session for a person stays on `local`.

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

`src/session.ts` runs a session, `src/profile.ts` says what a profile is, `src/prompt.ts` holds what the task profile tells the model, and `src/tools/control.ts` holds its tools. Each file's header says more.

Models come from `pi-ai`: `openrouter/...` needs `OPENROUTER_API_KEY`. Pi Durable is pinned at 1.9.0 and needs Node 22.19 or later.

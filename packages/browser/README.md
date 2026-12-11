# @claire/browser

One browser for a model to work in. It knows nothing of tasks, people or any one site, so every kind of [agent session](../../apps/agent) shares it.

- **The driver** (`src/driver.ts`): a Chromium the model acts in through Chrome's DevTools protocol and real mouse and keyboard events.
- **Page views** (`src/outline.ts`, `src/accessibility.ts`): what the model is shown of a page after each action. The [agent's README](../../apps/agent#page-views) lists them.
- **The tools** (`src/tools.ts`): open, look, click, type, select, press, scroll, back, upload, wait, tabs, as a Pi extension.

## A browser that only reads

Research on the open web gets a narrower browser, set by three options:

| Option | Effect |
| --- | --- |
| `tools: READING_TOOLS` | The model gets no upload tool and no list of the user's files. Typing stays, for a site's search box. |
| `reading: true` | The driver types into no password field and uploads nothing. |
| `blockHosts: [...]` | Hosts the browser never talks to. An address there does not open, and a page elsewhere cannot load anything from it. A name also covers every name under it. |

`driver.pageText()` gives the active tab's text as a reader would copy it, for keeping a copy of a page that was read.

## Tests

```sh
pnpm --filter @claire/browser test
```

They run every page view against a small page in a real Chromium.

# @claire/browser

One browser for a model to work in. It knows nothing of tasks, people or any one site, so every kind of [agent session](../../apps/agent) shares it.

- **The driver** (`src/driver.ts`): a Chromium the model acts in through Chrome's DevTools protocol and real mouse and keyboard events.
- **Page views** (`src/outline.ts`, `src/accessibility.ts`): what the model is shown of a page after each action. The [agent's README](../../apps/agent#page-views) lists them.
- **The tools** (`src/tools.ts`): open, look, click, type, select, press, scroll, back, upload, wait, tabs, as a Pi extension.

## Where the browser runs

`engine` in the driver's options says where the Chromium is. Everything above it is the same either way: the views, the tools, the text read off a page.

| Engine | Where | Use it for |
| --- | --- | --- |
| `local` (default) | A Chromium on this machine. | Anything, and always a session that signs in for a person. |
| `firecrawl` | A Chromium in [Firecrawl's](https://docs.firecrawl.dev/features/interact) cloud, reached over the DevTools protocol (`src/firecrawl.ts`). | Reading public sites that refuse a headless browser in a data center. |

Every page and every keystroke of a `firecrawl` session passes through that service, so it is for work that holds no person's data. The key comes from `FIRECRAWL_API_KEY`, or from `firecrawl.apiKey`. A session is started when the browser is first used, billed by the minute, and ended when the driver closes.

```ts
new BrowserDriver();                                  // local
new BrowserDriver({ engine: "firecrawl", reading: true });
```

`@claire/browser/testing` has `fakeFirecrawl()`: a stand-in for the service on this machine, so a test can run the `firecrawl` engine with no network and no key.

## One action at a time

A browser shows one page at a time, so its tools take one action at a time. A model's calls come one after another. A script in [code mode](../../apps/agent) can make several at once, and two page loads in one tab would cut each other off. So the actions on one browser wait their turn, in the order they came, and each answers with the page as it was right after its own action. Two browsers (a session's own and a helper's) do not wait for each other.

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

They run every page view against a small page in a real Chromium, and the `firecrawl` engine against the stand-in.

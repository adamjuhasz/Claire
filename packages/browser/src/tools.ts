/**
 * The browser tools, as a Pi extension. The tool list is the same for every
 * page view; only the way a tool names its target changes (a ref, pixel
 * coordinates, or either), and what comes back after each action.
 */
import { defineExtension, defineTool, type Extension, type ToolExecutionResult } from "@earendil-works/pi-durable";
import { bool, int, num, obj, oneOf, opt, str, type Properties } from "@earendil-works/pi-schema";
import { BrowserActionError, type BrowserDriver, StaleRefError, type Observation, type PageView, type Target, viewTakesCoordinates, viewTakesRefs } from "./driver.ts";

export interface BrowserStep {
  tool: string;
  args: unknown;
  ms: number;
  ok: boolean;
  /** What the model was told, without the page view and without the line that names the target. */
  note: string;
  address?: string;
  /** What the action was aimed at, in a few words: the kind of control and its label. The model is told it after an action that worked. */
  target?: string;
}

export interface BrowserToolsOptions {
  /**
   * The browser. One driver serves every conversation that has the tools. A
   * function gives each conversation a browser of its own: it is called with
   * the id of the conversation a tool call came from.
   */
  driver: BrowserDriver | ((conversationId: string) => BrowserDriver);
  view: PageView;
  /** Called after every browser tool call, for the run's records, with the browser it ran in and the conversation that called. */
  onStep?: (step: BrowserStep, from: { driver: BrowserDriver; conversationId: string }) => void | Promise<void>;
  /** The tools the model gets. Default: all of them. `READING_TOOLS` is the set for a browser that only reads. */
  tools?: readonly BrowserToolName[];
}

export const BROWSER_TOOLS = ["browser_open", "browser_look", "browser_click", "browser_type", "browser_select", "browser_press", "browser_scroll", "browser_back", "browser_upload", "browser_wait", "browser_tabs", "list_user_files"] as const;
export type BrowserToolName = (typeof BROWSER_TOOLS)[number];
/** Every tool but the two that handle the user's files. Typing stays, for a site's search box. */
export const READING_TOOLS: readonly BrowserToolName[] = BROWSER_TOOLS.filter((name) => name !== "browser_upload" && name !== "list_user_files");

type TargetArgs = { ref?: string; x?: number; y?: number };

function targetFields(view: PageView, what: string, optional = false): Properties {
  const refs = viewTakesRefs(view);
  const points = viewTakesCoordinates(view);
  const refText = view === "marks" ? `The number on ${what} in the last picture.` : `The ref of ${what} from the last page view, such as e42.`;
  const ref = str({ description: refs && points ? `${refText} Give this, or x and y.` : refText });
  const x = num({ description: refs ? "Pixels from the left edge of the last picture. Give x and y together, in place of ref." : `Pixels from the left edge of the last picture, at the middle of ${what}.` });
  const y = num({ description: "Pixels from the top edge of the last picture." });
  if (refs && points) return { ref: opt(ref), x: opt(x), y: opt(y) };
  if (refs) return { ref: optional ? opt(ref) : ref };
  return optional ? { x: opt(x), y: opt(y) } : { x, y };
}

function readTarget(args: TargetArgs): Target | undefined {
  if (typeof args.ref === "string" && args.ref.trim() !== "") return { ref: args.ref };
  if (typeof args.x === "number" && typeof args.y === "number") return { x: args.x, y: args.y };
  return undefined;
}

function needTarget(args: TargetArgs, view: PageView): Target {
  const target = readTarget(args);
  if (target) return target;
  throw new BrowserActionError(viewTakesRefs(view) && viewTakesCoordinates(view) ? "Give a ref, or both x and y." : viewTakesRefs(view) ? "Give a ref." : "Give both x and y.");
}

/** How a tool result names what the action landed on: "Clicked: radio [Are you self employed?] "No"." */
const HIT_VERBS: Record<string, string> = { browser_click: "Clicked", browser_type: "Typed into", browser_select: "Picked from", browser_upload: "Put the file into" };

/** Starts the page view inside a tool result, so older views can be cut out of the model's context later. */
export const PAGE_VIEW_MARK = "--- page ---";

function content(note: string | undefined, observation: Observation | undefined): ToolExecutionResult["output"] {
  const text = [note, observation ? `${PAGE_VIEW_MARK}\n${observation.text}` : undefined].filter((part) => part !== undefined && part !== "").join("\n\n");
  const out: Array<{ type: "text"; text: string } | { type: "image"; data: string; mimeType: string }> = [{ type: "text", text: text || "Done." }];
  if (observation?.image) out.push({ type: "image", data: observation.image.data, mimeType: observation.image.mimeType });
  return out;
}

export function createBrowserExtension(options: BrowserToolsOptions): Extension {
  const { view } = options;
  type Caller = { conversationId?: unknown } | undefined;
  const callerId = (api: Caller): string => String(api?.conversationId ?? "");
  const driverOf = (api: Caller): BrowserDriver => (typeof options.driver === "function" ? options.driver(callerId(api)) : options.driver);

  /**
   * True after an action failed because its target came from an older page
   * view, until an action works again. A model often sends several actions in
   * one turn; when the first one reloads the page, the rest name things that
   * are gone. The first such failure shows the page as it is now, the ones
   * right after it point back to that view. Kept per browser.
   */
  const staleShown = new WeakSet<BrowserDriver>();

  /**
   * One browser does one thing at a time. A model's calls come one after another, but a script (code mode) can make
   * several at once, and two page loads in one tab cut each other off. So the actions on one browser wait their turn,
   * in the order they came. Each still answers with the page as it was right after its own action.
   */
  const turns = new WeakMap<BrowserDriver, Promise<void>>();
  const act = (tool: string, args: unknown, api: Caller, action: (driver: BrowserDriver) => Promise<string | undefined | void>, look = true): Promise<ToolExecutionResult> => {
    const driver = driverOf(api);
    const mine = (turns.get(driver) ?? Promise.resolve()).then(() => actNow(driver, tool, args, api, action, look));
    turns.set(driver, mine.then(() => undefined, () => undefined));
    return mine;
  };

  /** Run one action, then show the page as the view has it. */
  const actNow = async (driver: BrowserDriver, tool: string, args: unknown, api: Caller, action: (driver: BrowserDriver) => Promise<string | undefined | void>, look: boolean): Promise<ToolExecutionResult> => {
    const started = Date.now();
    let note = "";
    let ok = true;
    let result: ToolExecutionResult;
    // Read before the action: a click may leave the page the control was on.
    const aim = readTarget((args ?? {}) as TargetArgs);
    const target = aim ? await driver.labelOf(aim) : undefined;
    try {
      const said = await action(driver);
      note = typeof said === "string" ? said : "";
      // Say what the action landed on. A ref or a point means nothing once its page view is gone, and these
      // lines stay in the model's context: they are its own true record of what it did.
      // A click that comes back with a note was not made as asked (a drop-down, something on top): the note says what happened instead.
      const verb = tool === "browser_click" && note ? undefined : HIT_VERBS[tool];
      const hit = verb && target ? `${verb}: ${target}.` : "";
      result = { output: content([hit, note].filter(Boolean).join(" ") || undefined, look ? await driver.observe(view) : undefined) };
      staleShown.delete(driver);
    } catch (error) {
      ok = false;
      if (error instanceof StaleRefError) {
        const named = view === "marks" ? "number" : "ref";
        if (staleShown.has(driver)) {
          note = `Nothing was done. This ${named} is from an older view of the page too. Use the page view you got with the last failed action.`;
          result = { output: [{ type: "text", text: note }], isError: true };
        } else {
          note = `Nothing was done. The page changed after an earlier action, and this ${named} is from an older view of it. Here is the page as it is now. Act again with what this view shows.`;
          let now: Observation | undefined;
          try {
            now = await driver.observe(view);
          } catch {
            now = undefined;
          }
          result = { output: content(now ? note : `${note}\nCall browser_look to see the page.`, now), isError: true };
          if (now !== undefined) staleShown.add(driver);
        }
      } else {
        note = error instanceof BrowserActionError ? error.message : `The browser failed: ${error instanceof Error ? (error.message.split("\n")[0] ?? "") : String(error)}`;
        result = { output: [{ type: "text", text: `${note}\nCall browser_look to see the page as it is now.` }], isError: true };
      }
    }
    await options.onStep?.({ tool, args, ms: Date.now() - started, ok, note, address: driver.address(), target }, { driver, conversationId: callerId(api) });
    return result;
  };

  const where = view === "marks" ? "its number" : viewTakesRefs(view) && viewTakesCoordinates(view) ? "its ref or its place in the picture" : viewTakesRefs(view) ? "its ref" : "its place in the picture";

  const tools = [
    defineTool({
      name: "browser_open",
      description:
        "Go to a web address. Returns the page. By default the active tab goes there and the page it held is left. With new_tab the address opens in a new tab, which becomes the active one, and the other tabs keep their pages as they are: " +
        "use it to look something up without losing a page you are in the middle of.",
      parameters: obj({
        url: str({ description: "The full address, starting with http:// or https://." }),
        new_tab: opt(bool({ description: "Open in a new tab. Default false." })),
      }),
      executionMode: "sequential",
      execute: (args, api) => act("browser_open", args, api, (driver) => driver.open(args.url, { newTab: args.new_tab === true })),
    }),
    defineTool({
      name: "browser_look",
      description: "Look at the page in the active tab as it is now. Use it when the page may have changed without an action of yours.",
      parameters: obj({}),
      executionMode: "sequential",
      execute: (args, api) => act("browser_look", args, api, async () => undefined),
    }),
    defineTool({
      name: "browser_click",
      description: `Click something on the page, named by ${where}. Use it for links, buttons, radio buttons and tick boxes. Returns the page after the click.`,
      parameters: obj(targetFields(view, "the thing to click")),
      executionMode: "sequential",
      execute: (args, api) => act("browser_click", args, api, (driver) => driver.click(needTarget(args as TargetArgs, view))),
    }),
    defineTool({
      name: "browser_type",
      description: `Type text into a field, named by ${where}. The field's old text is replaced unless clear is false. Returns the page afterwards.`,
      parameters: obj({
        ...targetFields(view, "the field"),
        text: str({ description: "The text to type." }),
        clear: opt(bool({ description: "Replace what the field holds. Default true." })),
        submit: opt(bool({ description: "Press Enter after typing. Default false." })),
      }),
      executionMode: "sequential",
      execute: (args, api) => {
        const a = args as TargetArgs & { text: string; clear?: boolean; submit?: boolean };
        return act("browser_type", { ...a, text: a.text }, api, (driver) => driver.type(needTarget(a, view), a.text, { clear: a.clear, submit: a.submit }));
      },
    }),
    defineTool({
      name: "browser_select",
      description: `Pick a choice from a drop-down list, named by ${where}. Returns the page afterwards.`,
      parameters: obj({ ...targetFields(view, "the drop-down list"), option: str({ description: "The text of the choice, as the list shows it." }) }),
      executionMode: "sequential",
      execute: (args, api) => {
        const a = args as TargetArgs & { option: string };
        return act("browser_select", a, api, async (driver) => `Chose "${await driver.select(needTarget(a, view), a.option)}".`);
      },
    }),
    defineTool({
      name: "browser_press",
      description: "Press a key, or keys together, in the active tab. Examples: Enter, Tab, Escape, ArrowDown, Control+A. Returns the page afterwards.",
      parameters: obj({ key: str() }),
      executionMode: "sequential",
      execute: (args, api) => act("browser_press", args, api, (driver) => driver.press(args.key)),
    }),
    defineTool({
      name: "browser_scroll",
      description: "Scroll the page up or down. Returns the page afterwards.",
      parameters: obj({ direction: oneOf(["down", "up"]), pixels: opt(int({ minimum: 1, description: "How far. Default: most of one screen." })) }),
      executionMode: "sequential",
      execute: (args, api) => act("browser_scroll", args, api, (driver) => driver.scroll(args.direction, args.pixels)),
    }),
    defineTool({
      name: "browser_back",
      description: "Go back one page in the active tab, as the browser's Back button does. Returns the page.",
      parameters: obj({}),
      executionMode: "sequential",
      execute: (args, api) => act("browser_back", args, api, (driver) => driver.back()),
    }),
    defineTool({
      name: "browser_upload",
      description: "Put one of the user's files into a file field. Name the field, or leave it out when a file chooser is already open. list_user_files gives the file names. Returns the page afterwards.",
      parameters: obj({
        file: str({ description: "The file's name, from list_user_files." }),
        ...targetFields(view, "the file field", true),
      }),
      executionMode: "sequential",
      execute: (args, api) => {
        const a = args as TargetArgs & { file: string };
        return act("browser_upload", a, api, (driver) => driver.upload(readTarget(a), a.file));
      },
    }),
    defineTool({
      name: "browser_wait",
      description: "Wait a few seconds for the page to finish something, then return the page.",
      parameters: obj({ seconds: num({ minimum: 0, maximum: 15 }) }),
      executionMode: "sequential",
      execute: (args, api) => act("browser_wait", args, api, (driver) => driver.wait(args.seconds)),
    }),
    defineTool({
      name: "browser_tabs",
      description: "List the open tabs, make another tab the active one, or close a tab. A tab that is not active keeps its page, with whatever was typed into it.",
      parameters: obj({
        switch_to: opt(int({ minimum: 0, description: "The number of the tab to make active." })),
        close: opt(int({ minimum: 0, description: "The number of a tab to close." })),
      }),
      executionMode: "sequential",
      execute: (args, api) =>
        act(
          "browser_tabs",
          args,
          api,
          async (driver) => {
            if (args.close !== undefined) await driver.closeTab(args.close);
            if (args.switch_to !== undefined) await driver.switchTab(args.switch_to);
            const tabs = await driver.tabs();
            return tabs.map((t) => `${t.index}${t.active ? " (active)" : ""}: ${t.title || "(no title)"} ${t.url}`).join("\n");
          },
          args.switch_to !== undefined || args.close !== undefined,
        ),
    }),
    defineTool({
      name: "list_user_files",
      description: "List the files the user gave you. They can be uploaded with browser_upload.",
      parameters: obj({}),
      execute: async (_args, api) => {
        const files = driverOf(api).listFiles();
        return { output: [{ type: "text", text: files.length ? files.join("\n") : "The user gave no files." }] };
      },
    }),
  ];

  const offered = new Set<string>(options.tools ?? BROWSER_TOOLS);
  return defineExtension({ name: "claire.browser", tools: tools.filter((tool) => offered.has(tool.name)) });
}

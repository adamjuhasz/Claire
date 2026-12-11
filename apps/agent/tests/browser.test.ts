/**
 * The browser plugin against a small page of its own, in a real Chromium.
 * Every page view has to show the same page and lead to the same actions.
 */
import { mkdtempSync, writeFileSync } from "node:fs";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { BrowserActionError, BrowserDriver, PAGE_VIEWS, StaleRefError } from "../src/browser/driver.ts";
import { createBrowserExtension, PAGE_VIEW_MARK } from "../src/browser/tools.ts";

const FORM = `<!doctype html><html><head><title>Leave form</title><style>body{font:16px sans-serif;margin:20px} .gap{height:1400px}</style></head><body>
<h1>Apply for leave</h1>
<p>Fields marked * are required.</p>
<form method="get" action="/done">
  <label for="first">First name *</label> <input id="first" name="first" value="">
  <label for="pw">Password</label> <input id="pw" name="pw" type="password" value="hunter2">
  <label for="state">State</label>
  <select id="state" name="state"><option value="">Select</option><option value="CA">California</option><option value="NV">Nevada</option></select>
  <fieldset><legend>Have you returned to work?</legend>
    <label><input type="radio" name="returned" value="Y"> Yes</label>
    <label><input type="radio" name="returned" value="N"> No</label>
  </fieldset>
  <label><input type="checkbox" name="agree" id="agree"> I agree</label>
  <label for="proof">Proof</label> <input type="file" id="proof" name="proof">
  <div id="fancy" onclick="document.getElementById('out').textContent='fancy clicked'" style="cursor:pointer">Fancy button</div>
  <p id="out"></p>
  <input type="hidden" name="token" value="secret-token">
  <script>window.x = "script text must not show";</script>
  <div class="gap"></div>
  <button type="submit" id="go">Submit application</button>
</form></body></html>`;

/** Choices grouped the way an ASP.NET page groups them, with no fieldset, and a button that is an input. */
const GROUPS = `<!doctype html><html><head><title>Eligibility</title></head><body>
<form method="get" action="/done">
  <span id="lblSelf">*Are you self employed?</span>
  <span role="radiogroup" aria-labelledby="lblSelf"><input type="radio" name="self" id="self_0" value="Y"><label for="self_0">Yes</label><input type="radio" name="self" id="self_1" value="N"><label for="self_1">No</label></span>
  <div role="group" aria-label="How should we pay you?"><label><input type="checkbox" name="dd" id="dd"> Direct deposit</label></div>
  <input type="submit" name="ctl00$main$cmdNext" id="next" value="Next">
</form></body></html>`;

/** A page with a site's own "this is a test copy" notice, and one that loads again on every click. */
const NOTICE = `<!doctype html><html><head><title>Bank details</title></head><body>
<div data-test="notice" role="note">Practice copy. Do not enter real details.</div>
<h1>Bank details</h1>
<form method="get" action="/notice">
  <label><input type="radio" name="kind" value="c" onclick="this.form.submit()"> Checking</label>
  <label><input type="radio" name="kind" value="s" onclick="this.form.submit()"> Savings</label>
  <label for="acct">Account number</label> <input id="acct" name="acct">
  <label for="why">Explain your request</label> <textarea id="why" name="why" maxlength="255"></textarea>
</form></body></html>`;

/** A button under a "please wait" layer that covers the whole window, and a checkbox that takes no clicks itself. */
const COVERED = `<!doctype html><html><head><title>Saving</title></head><body>
<button id="save" onclick="document.getElementById('out').textContent='saved'">Save and continue</button>
<p id="out"></p>
<div id="box" aria-label="Paperless box" style="padding:12px"><input type="checkbox" id="paperless" aria-label="Go paperless" style="pointer-events:none"></div>
<div id="wait" role="status" aria-label="Please wait" onclick="this.remove()" style="position:fixed;inset:0;background:rgba(0,0,0,.4)"></div>
</body></html>`;

let server: Server;
let origin = "";
const seen: string[] = [];

beforeAll(async () => {
  server = createServer((request, response) => {
    seen.push(request.url ?? "");
    response.setHeader("content-type", "text/html");
    if (request.url?.startsWith("/done")) response.end(`<title>Done</title><h1>Received</h1><p id="q">${decodeURIComponent(request.url.split("?")[1] ?? "")}</p>`);
    else if (request.url?.startsWith("/notice")) response.end(NOTICE);
    else if (request.url?.startsWith("/groups")) response.end(GROUPS);
    else if (request.url?.startsWith("/covered")) response.end(COVERED);
    else response.end(FORM);
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

afterAll(async () => {
  await new Promise((resolve) => server.close(resolve));
});

let driver: BrowserDriver | undefined;
afterEach(async () => {
  await driver?.close();
  driver = undefined;
});

/** The ref of the control whose line in a text view holds `text`. */
function refOn(view: string, text: string): string {
  const line = view.split("\n").find((l) => l.includes(text) && /\[(?:ref=)?e\d+\]/.test(l));
  const ref = /\[(?:ref=)?(e\d+)\]/.exec(line ?? "")?.[1];
  if (!ref) throw new Error(`no ref on a line with "${text}" in:\n${view}`);
  return ref;
}

describe("page views", () => {
  it("does not start a browser until it is used", () => {
    driver = new BrowserDriver();
    expect(driver.isOpen).toBe(false);
    expect(driver.startCount).toBe(0);
  });

  it("dom: an outline of the whole page with refs on what can be acted on", async () => {
    driver = new BrowserDriver();
    await driver.open(origin);
    const { text, image } = await driver.observe("dom");
    expect(image).toBeUndefined();
    expect(text).toContain("Leave form");
    expect(text).toContain(origin);
    expect(text).toContain("Apply for leave");
    expect(text).toContain("Fields marked * are required.");
    // The submit button is far below the window and still in the outline.
    expect(text).toContain("Submit application");
    for (const name of ["first", "state", "returned", "agree", "proof", "go", "fancy"]) expect(text, name).toMatch(new RegExp(`\\[e\\d+\\][^\\n]*${name}|${name}[^\\n]*\\[e\\d+\\]`));
    expect(text).toContain("California");
    // What the page hides stays hidden, and a password is not shown.
    expect(text).not.toContain("secret-token");
    expect(text).not.toContain("script text must not show");
    expect(text).not.toContain("hunter2");
  });

  it("accessibility: roles and names, with the same refs", async () => {
    driver = new BrowserDriver();
    await driver.open(origin);
    const { text } = await driver.observe("accessibility");
    expect(text).toMatch(/heading "Apply for leave"/);
    expect(text).toMatch(/textbox "First name \*" \[ref=e\d+\]/);
    expect(text).toMatch(/radio "No" \[ref=e\d+\]/);
    expect(text).toMatch(/checkbox "I agree" \[ref=e\d+\]/);
    expect(text).toMatch(/button "Submit application" \[ref=e\d+\]/);
    expect(text).not.toContain("secret-token");
    // A ref means the same element in both text views.
    const dom = (await driver.observe("dom")).text;
    expect(refOn(text, 'button "Submit application"')).toBe(refOn(dom, "Submit application"));
  });

  it("screenshot: a picture of the window and where it is on the page", async () => {
    driver = new BrowserDriver();
    await driver.open(origin);
    const { text, image } = await driver.observe("screenshot");
    expect(image?.mimeType).toBe("image/png");
    // PNG header, then width 1280 and height 800 in the IHDR chunk.
    const bytes = Buffer.from(image!.data, "base64");
    expect(bytes.subarray(1, 4).toString()).toBe("PNG");
    expect([bytes.readUInt32BE(16), bytes.readUInt32BE(20)]).toEqual([1280, 800]);
    expect(text).toContain("Leave form");
    expect(text).toContain("The picture is 1280 by 800 pixels.");
    expect(text).toMatch(/shows pixels 0 to 800 of a page \d+ pixels tall/);
    expect(text).not.toContain("new tab");
    expect(text).not.toContain("First name");
  });

  it("dom+screenshot gives both, and marks gives numbered boxes with a legend", async () => {
    driver = new BrowserDriver();
    await driver.open(origin);
    const both = await driver.observe("dom+screenshot");
    expect(both.image).toBeDefined();
    expect(both.text).toContain("First name");
    const marks = await driver.observe("marks");
    expect(marks.image).toBeDefined();
    expect(marks.text).toMatch(/^\s*\[?1\]?[ .:)]/m);
    expect(marks.text).toMatch(/First name|first/);
    // Only what is in the window gets a number: the submit button is below it.
    expect(marks.text).not.toContain("Submit application");
    // The boxes are drawn for the picture only and are gone afterwards.
    expect((await driver.observe("dom")).text).not.toMatch(/claire-mark/i);
  });

  it("knows every view by name", () => {
    expect(PAGE_VIEWS).toEqual(["dom", "accessibility", "screenshot", "dom+screenshot", "marks"]);
  });
});

describe("actions", () => {
  it("fills and submits the form by ref", async () => {
    driver = new BrowserDriver();
    await driver.open(origin);
    let view = (await driver.observe("dom")).text;
    await driver.type({ ref: refOn(view, "first") }, "Maya");
    expect(await driver.select({ ref: refOn(view, "state") }, "California")).toMatch(/California/);
    view = (await driver.observe("accessibility")).text;
    await driver.click({ ref: refOn(view, 'radio "No"') });
    await driver.click({ ref: refOn(view, 'checkbox "I agree"') });
    view = (await driver.observe("dom")).text;
    expect(view).toMatch(/Maya/);
    await driver.click({ ref: refOn(view, "fancy") });
    expect((await driver.observe("dom")).text).toContain("fancy clicked");
    // The button is below the window; a click by ref brings it into view first.
    await driver.click({ ref: refOn(view, "Submit application") });
    const done = (await driver.observe("dom")).text;
    expect(done).toContain("Received");
    expect(done).toContain("first=Maya");
    expect(done).toContain("state=CA");
    expect(done).toContain("returned=N");
    expect(done).toContain("agree=on");
    await driver.back();
    expect((await driver.observe("dom")).text).toContain("Apply for leave");
  });

  it("shows what was typed into a text area, so nothing has to be typed twice to be sure", async () => {
    driver = new BrowserDriver();
    await driver.open(`${origin}/notice`);
    const view = (await driver.observe("dom")).text;
    expect(view.split("\n").find((l) => l.includes("textarea"))).toContain('value=""');
    await driver.type({ ref: refOn(view, "why") }, "The wages under Castillo are mine.");
    const after = (await driver.observe("dom")).text;
    expect(after.split("\n").find((l) => l.includes("textarea"))).toContain('value="The wages under Castillo are mine."');
    expect((await driver.observe("accessibility")).text).toContain("The wages under Castillo are mine.");
  });

  it("says so when a field with a length limit drops part of what was typed", async () => {
    driver = new BrowserDriver();
    await driver.open(`${origin}/notice`);
    const view = (await driver.observe("dom")).text;
    const why = { ref: refOn(view, "why") };
    expect(await driver.type(why, "Short enough.")).toBeUndefined();
    const long = `${"My only employer was Golden Poppy Logistics LLC. ".repeat(6)}The end.`;
    expect(long.length).toBeGreaterThan(255);
    const note = await driver.type(why, long);
    expect(note).toMatch(/at most 255 characters, and 302 were asked of it\. It kept 255 and dropped the rest/);
    expect(note).toContain(`It now ends: "${long.slice(225, 255)}"`);
    // Typing on at the end of a full field is told the same way.
    expect(await driver.type(why, " More.", { clear: false })).toMatch(/It kept 255 and dropped the rest/);
    // A field with no limit takes it all and says nothing.
    expect(await driver.type({ ref: refOn(view, "acct") }, "1".repeat(300))).toBeUndefined();
  });

  it("acts by pixel coordinates and by mark number", async () => {
    driver = new BrowserDriver();
    await driver.open(origin);
    const marks = (await driver.observe("marks")).text;
    const line = marks.split("\n").find((l) => /first/i.test(l) && /\d/.test(l));
    const number = /(\d+)/.exec(line ?? "")?.[1];
    expect(number, marks).toBeDefined();
    await driver.type({ ref: number! }, "Rosa");
    expect((await driver.observe("dom")).text).toMatch(/Rosa/);
    // Coordinates: scroll to the bottom and click where the submit button is.
    await driver.scroll("down", 5000);
    const box = await (driver as unknown as { pages: Array<{ locator(s: string): { boundingBox(): Promise<{ x: number; y: number; width: number; height: number } | null> } }> }).pages[0]!.locator("#go").boundingBox();
    await driver.click({ x: box!.x + box!.width / 2, y: box!.y + box!.height / 2 });
    expect((await driver.observe("dom")).text).toContain("first=Rosa");
  });

  it("tells a drop-down's choices instead of opening it, and refuses a choice that is not there", async () => {
    driver = new BrowserDriver();
    await driver.open(origin);
    const view = (await driver.observe("dom")).text;
    const ref = refOn(view, "state");
    expect(await driver.click({ ref })).toMatch(/California[\s\S]*Nevada/);
    await expect(driver.select({ ref }, "Oregon")).rejects.toBeInstanceOf(BrowserActionError);
    await expect(driver.click({ ref: "e999999" })).rejects.toBeInstanceOf(BrowserActionError);
  });

  it("takes a click on a label's text as a click on the label", async () => {
    driver = new BrowserDriver();
    await driver.open(origin);
    const view = (await driver.observe("dom")).text;
    // The words inside a label are a node of their own, numbered right after it. A model sometimes names that one.
    const label = Number(refOn(view, 'for="first"').slice(1));
    expect(await driver.labelOf({ ref: `e${label + 1}` })).toBe('label "First name *"');
    expect(await driver.click({ ref: `e${label + 1}` })).toBeUndefined();
  });

  it("uploads only the user's own files", async () => {
    const filesDir = mkdtempSync(join(tmpdir(), "claire-files-"));
    writeFileSync(join(filesDir, "birth-certificate.pdf"), "%PDF-1.4 test");
    driver = new BrowserDriver({ filesDir });
    expect(driver.listFiles()).toEqual(["birth-certificate.pdf"]);
    await driver.open(origin);
    const view = (await driver.observe("dom")).text;
    const ref = refOn(view, "proof");
    await driver.upload({ ref }, "birth-certificate.pdf");
    expect((await driver.observe("dom")).text).toContain('chosen-file="birth-certificate.pdf"');
    // The note is on the outline only; the page's own elements are left as they were.
    const page = (driver as unknown as { pages: Array<{ evaluate<T>(f: () => T): Promise<T> }> }).pages[0]!;
    expect(await page.evaluate(() => document.querySelector("#proof")!.getAttributeNames().join(","))).toBe("type,id,name");
    await expect(driver.upload({ ref }, "../../etc/passwd")).rejects.toBeInstanceOf(BrowserActionError);
    await expect(driver.upload({ ref }, "missing.pdf")).rejects.toBeInstanceOf(BrowserActionError);
  });

  it("opens a second tab and keeps the first one as it was", async () => {
    driver = new BrowserDriver();
    await driver.open(origin);
    const view = (await driver.observe("dom")).text;
    await driver.type({ ref: refOn(view, "first") }, "Maya");
    await driver.open(`${origin}/done?looked=up`, { newTab: true });
    expect((await driver.tabs()).map((t) => [t.index, t.title, t.active])).toEqual([
      [0, "Leave form", false],
      [1, "Done", true],
    ]);
    const second = await driver.observe("dom");
    expect(second.text).toContain("looked=up");
    expect(second.text).not.toContain("new tab opened");
    await driver.closeTab(1);
    // Back on the form, with what was typed still there.
    const back = (await driver.observe("dom")).text;
    expect(back).toContain("Apply for leave");
    expect(back).toMatch(/Maya/);
    await expect(driver.closeTab(0)).rejects.toBeInstanceOf(BrowserActionError);
  });

  it("starts a fresh browser with the cookies it was given", async () => {
    driver = new BrowserDriver({ cookies: [{ name: "gym_episode", value: "ep-test", url: origin }] });
    await driver.open(origin);
    const page = (driver as unknown as { pages: Array<{ evaluate<T>(f: () => T): Promise<T> }> }).pages[0]!;
    expect(await page.evaluate(() => document.cookie)).toContain("gym_episode=ep-test");
  });

  it("leaves out what it was told to hide, in every view", async () => {
    driver = new BrowserDriver();
    await driver.open(`${origin}/notice`);
    expect((await driver.observe("dom")).text).toContain("Practice copy");
    expect((await driver.observe("accessibility")).text).toContain("Practice copy");
    const plainTop = (await driver.observe("marks")).text;
    await driver.close();

    driver = new BrowserDriver({ hide: ['[data-test="notice"]'] });
    await driver.open(`${origin}/notice`);
    for (const view of ["dom", "accessibility", "marks"] as const) {
      const text = (await driver.observe(view)).text;
      expect(text, view).not.toContain("Practice copy");
      expect(text, view).toContain("Account number");
    }
    // The page still holds the notice; only this browser does not draw it.
    const page = (driver as unknown as { pages: Array<{ evaluate<T>(f: () => T): Promise<T> }> }).pages[0]!;
    expect(await page.evaluate(() => document.querySelector('[data-test="notice"]')?.textContent ?? "")).toContain("Practice copy");
    expect(await page.evaluate(() => document.querySelectorAll("style").length)).toBe(0);
    expect(plainTop).toContain("Account number");
  });

  it("refuses a ref from before the page loaded again", async () => {
    driver = new BrowserDriver();
    await driver.open(`${origin}/notice`);
    const before = (await driver.observe("dom")).text;
    const checking = refOn(before, 'value="c"');
    const account = refOn(before, 'id="acct"');
    await driver.click({ ref: checking });
    await expect(driver.type({ ref: account }, "400123")).rejects.toBeInstanceOf(StaleRefError);
  });
});

describe("browser tools", () => {
  type Out = { output: Array<{ type: string; text?: string }>; isError?: boolean };

  it("shows the page once when a batch of actions outlives a reload", async () => {
    driver = new BrowserDriver();
    const steps: Array<{ ok: boolean; note: string }> = [];
    const extension = createBrowserExtension({ driver, view: "dom", onStep: (step) => void steps.push(step) });
    const run = (name: string, args: unknown): Promise<Out> => {
      const tool = extension.tools?.find((t) => t.name === name) as unknown as { execute(args: unknown, api: unknown): Promise<Out> };
      return tool.execute(args, {});
    };
    const text = (out: Out): string => out.output.map((part) => part.text ?? "").join("\n");

    const opened = text(await run("browser_open", { url: `${origin}/notice` }));
    const checking = refOn(opened, 'value="c"');
    const savings = refOn(opened, 'value="s"');
    const account = refOn(opened, 'id="acct"');

    // Three actions sent together, all with refs from the first view. The first one loads the page again.
    const first = await run("browser_click", { ref: checking });
    expect(first.isError).toBeFalsy();
    const second = await run("browser_type", { ref: account, text: "400123" });
    const third = await run("browser_click", { ref: savings });

    expect(second.isError).toBe(true);
    expect(text(second)).toContain("Nothing was done");
    expect(text(second)).toContain(PAGE_VIEW_MARK);
    expect(text(second)).toContain("Account number");
    expect(third.isError).toBe(true);
    expect(text(third)).toContain("Nothing was done");
    expect(text(third)).not.toContain(PAGE_VIEW_MARK);

    // The view that came with the failure is good to act on.
    const fresh = refOn(text(second), 'id="acct"');
    const typed = await run("browser_type", { ref: fresh, text: "400123" });
    expect(typed.isError).toBeFalsy();
    expect(text(typed)).toContain("400123");
    expect(steps.map((s) => s.ok)).toEqual([true, true, false, false, true]);
  });

  it("records what each action was aimed at, in words a person can read", async () => {
    driver = new BrowserDriver();
    const steps: Array<{ tool: string; target?: string; address?: string }> = [];
    const extension = createBrowserExtension({ driver, view: "dom", onStep: (step) => void steps.push(step) });
    const run = async (name: string, args: unknown): Promise<string> => {
      const tool = extension.tools?.find((t) => t.name === name) as unknown as { execute(args: unknown, api: unknown): Promise<Out> };
      return (await tool.execute(args, {})).output.map((part) => part.text ?? "").join("\n");
    };
    const page = await run("browser_open", { url: `${origin}/form` });
    const typed = await run("browser_type", { ref: refOn(page, 'id="first"'), text: "Maya" });
    const picked = await run("browser_select", { ref: refOn(page, 'id="state"'), option: "California" });
    const clicked = await run("browser_click", { ref: refOn(page, 'value="N"') });
    // The model is told what each action landed on, ahead of the page view. A ref means nothing once its view is gone; these lines stay.
    expect(typed.split(PAGE_VIEW_MARK)[0]).toContain('Typed into: text "First name *".');
    expect(picked.split(PAGE_VIEW_MARK)[0]).toContain('Picked from: select "State". Chose "California".');
    expect(clicked.split(PAGE_VIEW_MARK)[0]).toContain('Clicked: radio [Have you returned to work?] "No".');
    await run("browser_click", { ref: refOn(page, 'id="agree"') });
    // The label is read before the click, which leaves the page the button was on.
    await run("browser_click", { ref: refOn(page, 'id="go"') });
    await run("browser_scroll", { direction: "down" });

    expect(steps.map((s) => s.target)).toEqual([undefined, 'text "First name *"', 'select "State"', 'radio [Have you returned to work?] "No"', 'checkbox "I agree"', 'button "Submit application"', undefined]);
    expect(steps[0]!.address).toBe(`${origin}/form`);
    expect(steps[5]!.address).toContain("/done?");
    // The page view itself carries none of these labels.
    expect(page).not.toContain("[Have you returned to work?]");

    // A question that is no fieldset's legend still names its choices, and a button input goes by its caption, not its name.
    steps.length = 0;
    const groups = await run("browser_open", { url: `${origin}/groups` });
    await run("browser_click", { ref: refOn(groups, 'id="self_1"') });
    await run("browser_click", { ref: refOn(groups, 'id="dd"') });
    await run("browser_click", { ref: refOn(groups, 'id="next"') });
    expect(steps.slice(1).map((s) => s.target)).toEqual(['radio [*Are you self employed?] "No"', 'checkbox [How should we pay you?] "Direct deposit"', 'submit "Next"']);

    // A click that was not made as asked does not claim the control. A drop-down is not clicked at all.
    const form = await run("browser_open", { url: `${origin}/form` });
    const list = (await run("browser_click", { ref: refOn(form, 'id="state"') })).split(PAGE_VIEW_MARK)[0]!;
    expect(list).toContain("was not clicked");
    expect(list).not.toContain("Clicked:");

    // Something on top of the control takes the click, and the result names that instead.
    const covered = await run("browser_open", { url: `${origin}/covered` });
    const save = refOn(covered, 'id="save"');
    const missed = await run("browser_click", { ref: save });
    expect(missed.split(PAGE_VIEW_MARK)[0]).toContain('The click did not reach it. It landed on something else at that spot: div "Please wait".');
    expect(missed.split(PAGE_VIEW_MARK)[0]).not.toContain("Clicked:");
    expect(missed.split(PAGE_VIEW_MARK)[1]).not.toContain("saved");
    // That click removed the layer. The same click now reaches the button and says so.
    const reached = await run("browser_click", { ref: refOn(missed, 'id="save"') });
    expect(reached.split(PAGE_VIEW_MARK)[0]).toContain('Clicked: button "Save and continue".');
    expect(reached.split(PAGE_VIEW_MARK)[1]).toContain("saved");

    // A click that lands on the box around a checkbox leaves the checkbox as it was, and is not called a click on it.
    const paperless = refOn(reached, 'id="paperless"');
    const boxed = await run("browser_click", { ref: paperless });
    expect(boxed.split(PAGE_VIEW_MARK)[0]).toContain('The click did not reach it. It landed on something else at that spot: div "Paperless box".');
    expect(boxed.split(PAGE_VIEW_MARK)[0]).not.toContain("Clicked:");
    const line = (view: string) => view.split("\n").find((l) => l.includes('id="paperless"')) ?? "";
    expect(line(boxed)).not.toBe("");
    expect(line(boxed)).toBe(line(reached));
  });
});

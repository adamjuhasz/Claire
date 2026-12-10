# capture-dom

A script you paste into the browser console to save the structure of the page you are looking at, with personal details removed. It exists because no archive holds the logged-in pages of SDI Online or myEDD, and the gym needs their real ids, names and classes.

It reads the page already open in your browser. It sends nothing anywhere. The result is a JSON file in your Downloads folder.

## Use

1. Log in to myEDD or SDI Online as you normally would.
2. On a page worth capturing, open DevTools (F12 or Cmd+Option+I) and go to the Console tab.
3. Paste the whole of `capture.js` and press Enter. Chrome may ask you to type `allow pasting` first.
4. A file named `edd-dom-<host>-<path>.json` downloads. Rename it if you capture the same URL in two states (for example with and without validation errors).
5. Repeat on each page. **Read each file before you share it.**

Put the files in `gyms/edd/docs/research/dom/captures/` or send them over.

## Pages worth capturing

Most useful first:

- SDI Online home (`ClaimantHome.aspx`)
- Each page of the Disability claim form, once clean and once after pressing Next with required fields empty, so the error markup is in the capture
- Each page of the Paid Family Leave bonding form, the same way
- Claim Summary and Payment History
- Inbox, and one opened message
- New Claim (`ClaimantFormsAvailableToSubmit.aspx`), Draft, Profile, History
- myEDD home after login, and My Profile

Do not submit a claim to get a capture. Cancel out of the form, or save it as a draft.

## What it keeps and removes

Kept:

- Every element's tag, `id`, `name`, `class`, `type`, `role`, `for`, ARIA and `data-*` attributes
- The wording of labels, legends, headings, buttons, links and table headers
- Radio and checkbox option values (short codes such as `Y` or `1`)
- Link and script paths, without query values
- The page's stylesheets as text (site code, not your data)

Removed:

- Everything typed into a field, and every hidden field value (including `__VIEWSTATE`)
- All other text on the page, replaced by `[text N]` where N is its length: your name, address, claim numbers, amounts, dates
- Which boxes are ticked and which options are chosen
- Dropdown option wording (it can name an employer)
- Query values in links, and long digit runs in paths
- Every digit in the wording that is kept (each becomes 9), and email addresses

## Options

Set before pasting:

```js
window.EDD_CAPTURE = { keepAllText: true };  // keep all wording; digits and emails still masked
window.EDD_CAPTURE = { css: false };         // leave out stylesheets
window.EDD_CAPTURE = { download: false };    // return the result instead of saving a file
```

`keepAllText` gives the gym the real help text and error messages, but the file will then hold your name and address wherever the page shows them. Use it on pages that show none, or edit the file by hand before sharing.

## Limits

- It does not read inside iframes; it lists them.
- It reads open shadow roots. Closed ones are invisible to any script.
- Stylesheets served from another origin cannot be read by the page, so their text is left out and only the URL is listed.
- Checked on Chromium against the gym's own pages. Not yet run on the real site.

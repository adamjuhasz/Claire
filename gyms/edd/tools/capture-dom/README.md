# capture-dom

A script you paste into the browser console to save the structure of the page you are looking at, with personal details removed. No archive holds the logged-in pages of SDI Online or myEDD, and the gym needs their real ids, names and classes.

It reads the page already open in your browser and sends nothing anywhere. The result is a JSON file in your Downloads folder.

## Use

1. Log in to myEDD or SDI Online as you normally would.
2. On a page worth capturing, open DevTools (F12 or Cmd+Option+I) and go to the Console tab.
3. Paste the whole of `capture.js` and press Enter. Chrome may ask you to type `allow pasting` first.
4. A file named `edd-dom-<host>-<path>.json` downloads. Rename it if you capture the same URL in two states, such as with and without validation errors.
5. **Read each file before you share it.**

Do not submit a claim to get a capture. Cancel out of the form, or save it as a draft.

The most useful pages: SDI Online Home, each page of the claim forms (once clean, once after pressing Next with required fields empty), Claim Summary, Payment History, the Inbox and one opened message.

## What it keeps and removes

Kept: each element's tag and attributes (`id`, `name`, `class`, ARIA, `data-*`), the wording of labels, headings, buttons and links, and the page's stylesheets.

Removed: everything typed into a field, every hidden field value, all other text on the page (your name, address, claim numbers, amounts, dates), which boxes are ticked, dropdown option wording, query values in links, and every digit in the wording that is kept.

The comment at the top of `capture.js` lists the options. One of them, `keepAllText`, keeps all wording, so the file will then hold your name and address wherever the page shows them.

## Limits

It does not read inside iframes or closed shadow roots, and it cannot read stylesheets served from another origin. It was checked on Chromium against the gym's own pages, not yet on the real site.

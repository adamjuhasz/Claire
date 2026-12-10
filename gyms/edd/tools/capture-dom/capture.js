/*
 * EDD page capture: saves the structure of the page you are looking at, with
 * your personal details removed, so the gym's HTML can be matched to the real
 * site.
 *
 * It only reads the page already open in your browser. It sends nothing
 * anywhere: the result is a file saved to your Downloads folder. Read the file
 * before you share it.
 *
 * How to run: open the page, open DevTools (F12), go to Console, paste this
 * whole file, press Enter. Repeat on each page.
 *
 * What it keeps: tags, id, name, class, type, role, aria and data attributes,
 * and the wording of labels, headings, buttons, links and table headers.
 * What it removes: everything typed or shown as a value, all other text,
 * hidden field values, link query strings, which boxes are ticked, and every
 * digit in the wording it does keep (each becomes 9).
 *
 * Options, set before pasting if wanted:
 *   window.EDD_CAPTURE = { keepAllText: true }   keep all on-page wording (digits and
 *                                                emails still masked). The file will
 *                                                then hold your name and address if the
 *                                                page shows them. Check it by hand.
 *   window.EDD_CAPTURE = { css: false }          leave out the stylesheets.
 *   window.EDD_CAPTURE = { download: false }     return the result instead of saving it.
 */
(() => {
  "use strict";
  const options = Object.assign({ keepAllText: false, css: true, download: true }, window.EDD_CAPTURE || {});

  const SKIP = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "TEMPLATE", "IFRAME", "OBJECT", "EMBED", "CANVAS", "VIDEO", "AUDIO"]);
  const UI_TEXT = new Set(["LABEL", "LEGEND", "BUTTON", "A", "H1", "H2", "H3", "H4", "H5", "H6", "TH", "CAPTION", "SUMMARY", "DT", "OPTGROUP"]);
  const KEEP_ATTR = new Set([
    "id", "name", "class", "type", "role", "for", "method", "enctype", "rel", "target", "tabindex", "lang", "dir",
    "maxlength", "minlength", "size", "rows", "cols", "pattern", "inputmode", "autocomplete", "multiple", "accept",
    "required", "disabled", "readonly", "hidden", "novalidate", "colspan", "rowspan", "scope", "headers", "min", "max", "step",
  ]);
  const WORDING_ATTR = new Set(["placeholder", "title", "alt", "aria-label", "aria-description", "aria-roledescription", "aria-placeholder"]);
  const URL_ATTR = new Set(["href", "src", "action", "formaction"]);
  const VOID = new Set(["AREA", "BASE", "BR", "COL", "HR", "IMG", "INPUT", "LINK", "META", "SOURCE", "TRACK", "WBR"]);

  const maskWording = (text) =>
    text
      .replace(/[^\s@]+@[^\s@]+\.[^\s@]+/g, "x@x.x")
      .replace(/\d/g, "9")
      .replace(/\s+/g, " ");

  const escapeText = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const escapeAttr = (s) => escapeText(s).replace(/"/g, "&quot;");

  /** Path only: no host for same-site links, no query values, no fragment. */
  const safeUrl = (value) => {
    if (/^\s*javascript:/i.test(value)) return "javascript:";
    if (/^\s*(mailto|tel|sms|data|blob):/i.test(value)) return value.trim().split(":")[0] + ":";
    try {
      const url = new URL(value, location.href);
      const names = [...new Set([...url.searchParams.keys()])];
      const query = names.length ? "?" + names.map((n) => maskWording(n) + "=").join("&") : "";
      const host = url.origin === location.origin ? "" : url.origin;
      return host + url.pathname.replace(/\d{5,}/g, (m) => "9".repeat(m.length)) + query;
    } catch {
      return "";
    }
  };

  const stats = { elements: 0, textMasked: 0, valuesDropped: 0, shadowRoots: 0, frames: 0 };

  const attributesOf = (el) => {
    const out = [];
    const tag = el.tagName;
    for (const attr of el.attributes) {
      const name = attr.name.toLowerCase();
      const value = attr.value;
      if (name === "value") {
        const type = (el.getAttribute("type") || "").toLowerCase();
        const isButton = tag === "BUTTON" || ["submit", "button", "reset"].includes(type);
        const isChoice = ["radio", "checkbox"].includes(type) || tag === "OPTION";
        if (isButton) out.push([name, maskWording(value)]);
        else if (isChoice && value.length <= 24) out.push([name, value]);
        else if (value !== "") {
          out.push([name, ""]);
          stats.valuesDropped += 1;
        }
        continue;
      }
      if (name === "checked" || name === "selected" || name === "style" || name.startsWith("on") || name === "srcset" || name === "nonce" || name === "integrity") continue;
      if (KEEP_ATTR.has(name)) out.push([name, value]);
      else if (WORDING_ATTR.has(name)) out.push([name, maskWording(value)]);
      else if (URL_ATTR.has(name)) out.push([name, safeUrl(value)]);
      else if (name.startsWith("aria-")) out.push([name, value.length <= 80 ? value : ""]);
      else if (name.startsWith("data-")) out.push([name, value.length <= 48 && !/\d{4,}/.test(value) ? value : ""]);
      else if (value === "") out.push([name, ""]); // framework scope markers and boolean attributes
    }
    return out;
  };

  const lines = [];
  const walk = (node, depth, keepText) => {
    const pad = "  ".repeat(Math.min(depth, 40));
    if (node.nodeType === Node.TEXT_NODE) {
      const text = node.nodeValue.replace(/\s+/g, " ").trim();
      if (!text) return;
      if (keepText || options.keepAllText) lines.push(pad + escapeText(maskWording(text)));
      else {
        lines.push(pad + `[text ${text.length}]`);
        stats.textMasked += 1;
      }
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    const tag = node.tagName;
    if (SKIP.has(tag.toUpperCase())) {
      if (tag === "IFRAME") {
        stats.frames += 1;
        lines.push(pad + `<iframe${node.id ? ` id="${escapeAttr(node.id)}"` : ""}${node.name ? ` name="${escapeAttr(node.name)}"` : ""} src="${escapeAttr(safeUrl(node.getAttribute("src") || ""))}"></iframe>`);
      }
      return;
    }
    stats.elements += 1;
    const lower = tag.toLowerCase();
    const attrs = attributesOf(node)
      .map(([k, v]) => (v === "" ? ` ${k}` : ` ${k}="${escapeAttr(v)}"`))
      .join("");
    if (VOID.has(tag.toUpperCase())) {
      lines.push(`${pad}<${lower}${attrs}>`);
      return;
    }
    lines.push(`${pad}<${lower}${attrs}>`);
    // Option text can name an employer or an address the user saved, so it is only kept when asked for.
    const childKeep = keepText || UI_TEXT.has(tag.toUpperCase());
    if (tag === "TEXTAREA") {
      if (node.value) stats.valuesDropped += 1;
    } else {
      if (node.shadowRoot) {
        stats.shadowRoots += 1;
        lines.push(pad + "  <!-- shadow root -->");
        for (const child of node.shadowRoot.childNodes) walk(child, depth + 2, childKeep);
        lines.push(pad + "  <!-- /shadow root -->");
      }
      for (const child of node.childNodes) walk(child, depth + 1, childKeep);
    }
    lines.push(`${pad}</${lower}>`);
  };

  walk(document.documentElement, 0, false);

  const stylesheets = [];
  for (const sheet of document.styleSheets) {
    const entry = { href: sheet.href ? safeUrl(sheet.href) : "(inline)" };
    if (options.css) {
      try {
        const text = [...sheet.cssRules].map((rule) => rule.cssText).join("\n");
        entry.css = text.length > 1_500_000 ? text.slice(0, 1_500_000) + "\n/* cut */" : text;
      } catch {
        entry.css = null; // another origin: the browser will not let the page read it
      }
    }
    stylesheets.push(entry);
  }

  const result = {
    tool: "edd-capture-dom",
    version: 1,
    capturedAt: new Date().toISOString().slice(0, 10),
    page: {
      origin: location.origin,
      path: location.pathname,
      queryNames: [...new Set([...new URLSearchParams(location.search).keys()])],
      title: maskWording(document.title),
      doctype: document.doctype ? document.doctype.name : null,
      compatMode: document.compatMode,
    },
    options: { keepAllText: options.keepAllText, css: options.css },
    stats,
    scripts: [...document.scripts].filter((s) => s.src).map((s) => safeUrl(s.src)),
    stylesheets,
    html: lines.join("\n"),
  };

  if (!options.download) return result;

  const slug = (location.hostname + location.pathname).replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "").slice(0, 120);
  const blob = new Blob([JSON.stringify(result, null, 1)], { type: "application/json" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `edd-dom-${slug}.json`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
  console.log(`Saved ${link.download}: ${stats.elements} elements, ${stats.textMasked} pieces of text masked, ${stats.valuesDropped} values removed. Read the file before sharing it.`);
  return `saved ${link.download}`;
})();

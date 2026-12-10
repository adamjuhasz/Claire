"""Unpack a Safari .webarchive for a static reference render (see layout-diff.ts).

usage: python3 -I scripts/unpack-webarchive.py <file.webarchive> <out dir>

Writes into <out dir>:
  shell.html  the page with every script removed and an empty body
  body.json   the body as a tree, built tag by tag from the saved markup
  index.json  url -> saved file and type, for each stylesheet, font and image
The body is kept as a tree because the saved markup nests elements in ways an HTML
parser would rearrange (a <p> inside a <p>, as rich text fields produce). Rebuilding
it node by node gives the same tree the live page had.

An archive holds whatever was on screen, account details included. Keep archives and
their unpacked folders out of the repository.
"""
import hashlib
import json
import os
import plistlib
import re
import sys
from html.parser import HTMLParser

VOID = {"area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"}


class Tree(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.root = {"t": "#root", "a": [], "c": []}
        self.stack = [self.root]

    def handle_starttag(self, tag, attrs):
        if tag == "script":
            return
        attrs = [[k, v] for k, v in attrs if not k.startswith("on")]
        node = {"t": tag, "a": attrs, "c": []}
        self.stack[-1]["c"].append(node)
        if tag not in VOID:
            self.stack.append(node)

    def handle_startendtag(self, tag, attrs):
        self.stack[-1]["c"].append({"t": tag, "a": [[k, v] for k, v in attrs if not k.startswith("on")], "c": []})

    def handle_endtag(self, tag):
        for i in range(len(self.stack) - 1, 0, -1):
            if self.stack[i]["t"] == tag:
                del self.stack[i:]
                return

    def handle_data(self, data):
        self.stack[-1]["c"].append(data)


def main():
    src, out = sys.argv[1], sys.argv[2]
    os.makedirs(out, exist_ok=True)
    with open(src, "rb") as f:
        archive = plistlib.load(f)
    page = archive["WebMainResource"]
    html = page["WebResourceData"].decode(page.get("WebResourceTextEncodingName") or "utf-8", "replace")
    html = re.sub(r"<script\b.*?</script>", "", html, flags=re.S | re.I)
    html = re.sub(r"<iframe\b.*?</iframe>", "", html, flags=re.S | re.I)
    html = re.sub(r'<link[^>]*rel="(?:prefetch|preload|alternate)"[^>]*>', "", html)

    opening = re.search(r"<body\b[^>]*>", html, flags=re.I)
    closing = html.lower().rfind("</body>")
    tree = Tree()
    tree.feed(html[opening.end():closing])
    with open(os.path.join(out, "shell.html"), "w", encoding="utf-8") as f:
        f.write(html[:opening.end()] + html[closing:])
    with open(os.path.join(out, "body.json"), "w", encoding="utf-8") as f:
        json.dump(tree.root["c"], f)

    index = {}
    for res in archive.get("WebSubresources", []):
        url, mime, data = res.get("WebResourceURL", ""), res.get("WebResourceMIMEType", ""), res.get("WebResourceData", b"")
        if url.startswith("data:") or "javascript" in mime:
            continue
        name = hashlib.sha1(url.encode()).hexdigest()[:16]
        with open(os.path.join(out, name), "wb") as f:
            f.write(data)
        index[url] = {"file": name, "mime": mime}
    with open(os.path.join(out, "index.json"), "w", encoding="utf-8") as f:
        json.dump({"url": page["WebResourceURL"].split("?")[0], "resources": index}, f)
    print("body nodes:", len(tree.root["c"]), "saved files:", len(index))


main()

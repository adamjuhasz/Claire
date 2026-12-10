"""Recover a component's plain stylesheet from an archived, compiled LWC module.

usage: python3 -I scripts/module-css.py <module.js> [<module.js> ...] > component.css

A compiled module holds one function per stylesheet that joins string pieces around a
scope token. Joining the pieces without the token gives the stylesheet as written. A
module that lists c/globalStyles gets that sheet first, read from globalStyles.js in
the same folder. This is text work only: the module is never run.

For the ten components that also appear in a saved live page, the output equals the
stylesheet the live page applies, rule for rule. Archived modules are not kept in the
repository.
"""
import re, sys

START = re.compile(r'function\((\w),(\w),(\w)\)\{var \w=\1\?"\["\+\1\+"\]":""(?:,\w=\1\?"\["\+\1\+"-host\]":"")?;return')
HOST = re.compile(r'\w\?(":host[^"]*"):(?:\w|\(\w\?"\["\+\w\+"-host\]":""\))\+"[^"]*"')

def body(s, i):
    """The return expression starting at i, up to the function's closing brace."""
    depth, j, n = 0, i, len(s)
    while j < n:
        ch = s[j]
        if ch in "\"'":
            j += 1
            while s[j] != ch:
                j += 2 if s[j] == "\\" else 1
        elif ch in "{[(":
            depth += 1
        elif ch in ")]":
            depth -= 1
        elif ch == "}":
            if depth == 0:
                return s[i:j]
            depth -= 1
        j += 1
    return s[i:]

LITERAL = re.compile(r'"((?:[^"\\]|\\.)*)"|\'((?:[^\'\\]|\\.)*)\'')
ESCAPES = {"n": "\n", "t": "\t"}

def plain(piece):
    return re.sub(r"\\(.)", lambda m: ESCAPES.get(m.group(1), m.group(1)), piece)

def sheets(path):
    s = open(path, encoding="utf-8", errors="replace").read()
    for m in START.finditer(s):
        expr = HOST.sub(lambda h: h.group(1), body(s, m.end()))
        css = "".join(plain(a or b) for a, b in LITERAL.findall(expr))
        css = re.sub(r'\}\s*', '}\n', css)
        yield css.strip() + "\n"

import os
for p in sys.argv[1:]:
    # A module that lists c/globalStyles applies that sheet first.
    head = open(p, encoding="utf-8", errors="replace").read(3000)
    shared = os.path.join(os.path.dirname(p), "globalStyles.js")
    if '"c/globalStyles"' in head and os.path.basename(p) != "globalStyles.js":
        for css in sheets(shared):
            sys.stdout.write(css)
    for css in sheets(p):
        sys.stdout.write(css)

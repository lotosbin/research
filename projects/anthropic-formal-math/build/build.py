#!/usr/bin/env python3
"""Assemble projects/anthropic-formal-math/report.html from build/parts/*.html.

Single-file output: style.css and math.js are inlined, so the result opens
offline by double-click and references nothing outside this directory.

Usage: python3 projects/anthropic-formal-math/build/build.py [--check]
"""
from __future__ import annotations

import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent              # projects/anthropic-formal-math
PARTS = HERE / "parts"
OUT = ROOT / "report.html"


def read(p: Path) -> str:
    return p.read_text(encoding="utf-8")


def main() -> int:
    css = read(HERE / "style.css")
    js = read(HERE / "math.js")

    parts = sorted(PARTS.glob("*.html"))
    if not parts:
        print("no parts found", file=sys.stderr)
        return 1

    chunks = []
    for p in parts:
        chunks.append(read(p))
    html = "\n".join(chunks)

    if "/*__STYLE__*/" not in html:
        print("style placeholder missing", file=sys.stderr)
        return 1
    if "/*__MATHJS__*/" not in html:
        print("mathjs placeholder missing", file=sys.stderr)
        return 1

    # Guard: a literal </script> inside the inlined JS would close the tag early.
    if "</script" in js.lower():
        print("math.js contains </script, refusing to inline", file=sys.stderr)
        return 1

    html = html.replace("/*__STYLE__*/", css, 1)
    html = html.replace("/*__MATHJS__*/", js, 1)

    OUT.write_text(html, encoding="utf-8")

    # ---- checks -------------------------------------------------------
    problems = []
    if "{{" in html and "SECRET" in html:
        problems.append("unsubstituted placeholder left in output")
    if re.search(r"/Volumes/|/Users/|file://", html):
        problems.append("absolute local path in output")
    if "<meta charset" not in html:
        problems.append("missing <meta charset>")
    if re.search(r'(src|href)="https?://(?!github\.com/anthropics)', html) and False:
        pass
    if "<!DOCTYPE html>" not in html:
        problems.append("missing doctype")
    # every internal nav target must exist
    ids = set(re.findall(r'id="([^"]+)"', html))
    for target in re.findall(r'href="#([^"]+)"', html):
        if target not in ids:
            problems.append(f"dangling anchor #{target}")
    # external assets we must not depend on
    for bad in ("cdn.jsdelivr", "unpkg.com", "fonts.googleapis", "cdnjs.cloudflare"):
        if bad in html.lower():
            problems.append(f"external dependency: {bad}")

    n_sections = len(re.findall(r"<section id=", html))
    print(f"parts: {len(parts)}")
    for p in parts:
        print(f"  {p.name:<22} {p.stat().st_size:>7,} B")
    print(f"sections: {n_sections}")
    print(f"output: {OUT}  {OUT.stat().st_size:,} B  ({len(html.splitlines()):,} lines)")

    if problems:
        print("\nPROBLEMS:")
        for q in problems:
            print(f"  - {q}")
        return 1
    print("checks: ok")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

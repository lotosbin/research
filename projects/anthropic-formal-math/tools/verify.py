#!/usr/bin/env python3
"""17 项交付自检：projects/anthropic-formal-math。

用法：python3 tools/verify.py
只依赖 Python 标准库；检查对象是本目录的 report.html、notes/、build/ 与
research/assets/anthropic-formal-math/ 快照，不联网、不编译 Lean。
"""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path

TOOLS = Path(__file__).resolve().parent
PROJECT = TOOLS.parent
RESEARCH = PROJECT.parent.parent
REPORT = PROJECT / "report.html"
NOTES = PROJECT / "notes"
BUILD = PROJECT / "build"
ASSETS = RESEARCH / "assets" / "anthropic-formal-math"
SIX = ("zeta23", "3sum-apsp", "eth", "vp-vnp", "lattices", "isp-hilbert-spaces")

results: list[tuple[int, str, bool, str]] = []


def check(n: int, title: str, ok: bool, detail: str = "") -> None:
    results.append((n, title, bool(ok), detail))


def strip_tags(s: str) -> str:
    for tag in ("script", "style", "pre", "code"):
        s = re.sub(rf"<{tag}\b[\s\S]*?</{tag}>", "", s, flags=re.I)
    return re.sub(r"<[^>]+>", "", s)


def main() -> int:
    html = REPORT.read_text(encoding="utf-8") if REPORT.exists() else ""

    # 1
    check(1, "report.html 存在且体量足够",
          REPORT.exists() and REPORT.stat().st_size > 150_000,
          f"{REPORT.stat().st_size:,} B" if REPORT.exists() else "missing")

    # 2
    check(2, "HTML 基本头部完整",
          "<!DOCTYPE html>" in html and '<meta charset="utf-8">' in html
          and 'name="viewport"' in html)

    # 3
    check(3, "样式内联，无外链 stylesheet",
          "<style" in html and not re.search(r'<link[^>]+rel=["\']stylesheet', html, re.I))

    # 4
    # 正文里的 https 链接是引证，不算依赖；依赖只指外部脚本 / 样式 / 图片 / CDN 资源。
    external_assets = re.findall(r'<(?:script|img|iframe|link)\b[^>]+(?:src|href)=["\']https?://', html, re.I)
    check(4, "无外部脚本 / CDN 依赖",
          not external_assets
          and not re.search(r'cdn\.jsdelivr|unpkg\.com|fonts\.googleapis|cdnjs\.cloudflare', html, re.I),
          f"external assets: {len(external_assets)}")

    # 5
    abs_paths = re.findall(r"/Users/|/Volumes/|file://", html)
    check(5, "无本机绝对路径", not abs_paths, f"{len(abs_paths)} hits")

    # 6
    ids = set(re.findall(r'id="([^"]+)"', html))
    hrefs = re.findall(r'href="#([^"]+)"', html)
    dangling = [h for h in hrefs if h not in ids]
    check(6, "所有页内锚点有目标", not dangling, f"{len(hrefs)} links, dangling={dangling[:3]}")

    # 7
    sections = len(re.findall(r"<section id=", html))
    check(7, "16 个报告章节齐全", sections == 16, f"{sections} sections")

    # 8
    aliases = {"3sum-apsp": "three-sum", "isp-hilbert-spaces": "isp"}
    missing_sec = [p for p in SIX if f'id="{aliases.get(p, p)}"' not in html]
    check(8, "六个子项目各有独立章节", not missing_sec, f"missing={missing_sec}")

    # 9
    check(9, "迷你 TeX 渲染器已内联",
          "function tokenize" in html and "data-math" in html
          and (BUILD / "math.js").exists())

    # 10
    visible = strip_tags(html)
    dollars = visible.count("$")
    check(10, "数学定界符成对", dollars % 2 == 0, f"{dollars} delimiters in visible text")

    # 11
    placeholders = re.findall(r"(?<!\$)\{\{[A-Z_]", html)
    check(11, "无遗留构建占位符", not placeholders, f"{len(placeholders)} hits")

    # 12
    note_alias = {"isp-hilbert-spaces": "isp"}
    note_files = [NOTES / f"{note_alias.get(p, p)}.md" for p in SIX]
    note_lines = []
    for f in note_files:
        note_lines.append(len(f.read_text(encoding="utf-8").splitlines()) if f.exists() else 0)
    check(12, "六份笔记齐全且篇幅达标",
          all(n >= 100 for n in note_lines), f"lines={note_lines}")

    # 13
    titles = ("一句话结论", "精确陈述", "证明思路", "形式化工程", "保证了什么", "疑点", "关键数字")
    allnotes = "\n".join(f.read_text(encoding="utf-8") for f in note_files if f.exists())
    missing_titles = [t for t in titles if t not in allnotes]
    check(13, "笔记七节结构齐全", not missing_titles, f"missing={missing_titles}")

    # 14
    parts = sorted((BUILD / "parts").glob("*.html"))
    check(14, "18 个构建分片与 build.py 存在",
          len(parts) == 18 and (BUILD / "build.py").exists(), f"{len(parts)} parts")

    # 15
    lean_counts = []
    for p in SIX:
        d = ASSETS / p
        lean_counts.append(len(list(d.rglob("*.lean"))) if d.exists() else 0)
    check(15, "六个项目素材快照齐全",
          all(c > 0 for c in lean_counts), f".lean counts={lean_counts}")

    # 16
    total = 0
    for f in ASSETS.rglob("comparator*.json"):
        try:
            total += len(json.loads(f.read_text(encoding="utf-8")).get("theorem_names", []))
        except Exception:
            pass
    check(16, "Comparator 名册合计 555 条", total == 555, f"counted={total}")

    # 17
    keys = ("1,329,080", "555", "385", "894,633")
    missing_keys = [k for k in keys if k not in html]
    check(17, "关键数字在报告中出现", not missing_keys, f"missing={missing_keys}")

    width = max(len(t) for _, t, _, _ in results)
    passed = 0
    for n, title, ok, detail in results:
        mark = "PASS" if ok else "FAIL"
        passed += ok
        line = f"[{n:>2}] {mark}  {title:<{width}}"
        if detail:
            line += f"  · {detail}"
        print(line)
    print(f"\n{passed}/{len(results)} checks passed")
    return 0 if passed == len(results) else 1


if __name__ == "__main__":
    raise SystemExit(main())

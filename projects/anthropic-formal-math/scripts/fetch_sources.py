#!/usr/bin/env python3
"""抓取 anthropics/formal-math 仓库的全部一手素材到 assets/anthropic-formal-math/。

用法:
    python3 scripts/fetch_sources.py            # 全量
    python3 scripts/fetch_sources.py --only zeta23

只抓文本类文件（README/Lean 源码/配置/审计文档）与 PDF；跳过 CI 与构建产物。
"""

from __future__ import annotations

import argparse
import json
import os
import subprocess
import sys
import time

REPO = "anthropics/formal-math"
API = f"https://api.github.com/repos/{REPO}"
RAW = "https://raw.githubusercontent.com/anthropics/formal-math/main"

PROJECTS = [
    "zeta23",
    "3sum-apsp",
    "eth",
    "vp-vnp",
    "lattices",
    "isp-hilbert-spaces",
]

# 只抓这些后缀；其余（CI 脚本、lock 文件）不抓
TEXT_EXT = {".md", ".lean", ".yaml", ".yml", ".toml", ".json", ".tex", ".txt", ".env"}
# 忽略的路径片段
SKIP_PARTS = {".github", ".lake", "docbuild", "test", "docs"}

MAX_TEXT_BYTES = 400_000
MAX_PDF_BYTES = 12_000_000


def api(path: str) -> list[dict]:
    url = f"{API}/contents/{path}" if path else f"{API}/contents/"
    for attempt in range(4):
        proc = subprocess.run(
            ["curl", "-sSL", "--retry", "3", "-m", "90", url],
            capture_output=True,
            text=True,
        )
        try:
            data = json.loads(proc.stdout)
        except json.JSONDecodeError:
            time.sleep(2)
            continue
        if isinstance(data, dict):
            if data.get("message") == "Not Found":
                return []
            time.sleep(2)
            continue
        return data
    return []


def download(url: str, dest: str, limit: int) -> bool:
    if os.path.exists(dest) and os.path.getsize(dest) > 0:
        return True
    os.makedirs(os.path.dirname(dest), exist_ok=True)
    proc = subprocess.run(
        ["curl", "-sSL", "--retry", "3", "-m", "180", "-o", dest, url],
        capture_output=True,
    )
    if proc.returncode != 0 or not os.path.exists(dest):
        return False
    size = os.path.getsize(dest)
    if size == 0 or size > limit:
        os.remove(dest)
        return False
    return True


def walk(prefix: str, out_dir: str, stats: dict) -> None:
    for entry in api(prefix):
        name = entry["name"]
        if name.startswith("."):
            continue
        path = entry["path"]
        if any(part in SKIP_PARTS for part in path.split("/")):
            continue
        if entry["type"] == "dir":
            walk(path, os.path.join(out_dir, name), stats)
            continue
        if entry["type"] != "file":
            continue
        size = entry.get("size", 0)
        dest = os.path.join(out_dir, name)
        if name.endswith(".pdf"):
            if size > MAX_PDF_BYTES:
                continue
            ok = download(f"{RAW}/{path}", dest, MAX_PDF_BYTES)
            stats["pdf" if ok else "fail"] = stats.get("pdf" if ok else "fail", 0) + 1
        else:
            ext = os.path.splitext(name)[1]
            if ext not in TEXT_EXT:
                continue
            if size > MAX_TEXT_BYTES:
                continue
            ok = download(f"{RAW}/{path}", dest, MAX_TEXT_BYTES)
            stats["text" if ok else "fail"] = stats.get("text" if ok else "fail", 0) + 1
        time.sleep(0.05)


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--only", nargs="*", default=None)
    # scripts/ -> project/ -> projects/ -> repo root
    repo_root = os.path.dirname(
        os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    )
    parser.add_argument(
        "--root",
        default=os.path.join(repo_root, "assets", "anthropic-formal-math"),
    )
    args = parser.parse_args()

    projects = args.only or PROJECTS
    os.makedirs(args.root, exist_ok=True)

    # 根级文件
    if not args.only:
        stats: dict[str, int] = {}
        walk("", args.root, stats)
        print("root files:", stats)

    for proj in projects:
        target = os.path.join(args.root, proj)
        stats = {}
        walk(proj, target, stats)
        print(f"{proj}: {stats}")
    return 0


if __name__ == "__main__":
    sys.exit(main())

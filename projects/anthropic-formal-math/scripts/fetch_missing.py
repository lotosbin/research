#!/usr/bin/env python3
"""补齐 fetch_sources.py 漏抓的文件：以 GitHub 递归 tree 为准，只下本地缺失的文本/PDF。

fetch_sources.py 走 contents API 逐个目录递归，单次容易被 550s 超时截断，
导致 proof/ 这类深层大目录整片缺失。本脚本一次拿到完整 tree，
算出本地差集，再用线程池并发抓 raw。

用法:
    python3 scripts/fetch_missing.py            # 全部项目
    python3 scripts/fetch_missing.py --only lattices eth
"""

from __future__ import annotations

import argparse
import concurrent.futures as cf
import json
import os
import subprocess
import sys

REPO = "anthropics/formal-math"
TREE_API = f"https://api.github.com/repos/{REPO}/git/trees/main?recursive=1"
RAW = f"https://raw.githubusercontent.com/{REPO}/main"

PROJECTS = ["zeta23", "3sum-apsp", "eth", "vp-vnp", "lattices", "isp-hilbert-spaces"]
TEXT_EXT = {".md", ".lean", ".yaml", ".yml", ".toml", ".json", ".tex", ".txt", ".env"}
# 与 fetch_sources.py 保持一致：不抓 CI 脚本、构建产物、docbuild/test/docs
SKIP_PARTS = {".github", ".lake", "docbuild", "test", "docs"}
MAX_TEXT_BYTES = 400_000
MAX_PDF_BYTES = 12_000_000


def tree() -> list[dict]:
    out = subprocess.run(
        ["curl", "-sSL", "--retry", "3", "-m", "120", TREE_API],
        capture_output=True,
        text=True,
        check=True,
    )
    return json.loads(out.stdout)["tree"]


def wanted(path: str) -> bool:
    parts = path.split("/")
    if len(parts) < 2 or parts[0] not in PROJECTS:
        return False
    if any(p in SKIP_PARTS for p in parts[1:]):
        return False
    ext = os.path.splitext(path)[1]
    return ext in TEXT_EXT or ext == ".pdf"


def fetch(job: tuple[str, str]) -> tuple[str, bool]:
    path, dest = job
    limit = MAX_PDF_BYTES if dest.endswith(".pdf") else MAX_TEXT_BYTES
    os.makedirs(os.path.dirname(dest), exist_ok=True)
    proc = subprocess.run(
        ["curl", "-sSfL", "--retry", "3", "-m", "120", f"{RAW}/{path}", "-o", dest],
        capture_output=True,
    )
    if proc.returncode != 0:
        if os.path.exists(dest):
            os.remove(dest)
        return path, False
    if os.path.getsize(dest) > limit:
        os.remove(dest)
        return path, False
    return path, True


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--only", nargs="*", default=None)
    ap.add_argument("--root", default=None)
    ap.add_argument("--workers", type=int, default=8)
    args = ap.parse_args()

    here = os.path.dirname(os.path.abspath(__file__))
    repo_root = os.path.dirname(os.path.dirname(os.path.dirname(here)))
    root = args.root or os.path.join(repo_root, "assets", "anthropic-formal-math")

    entries = tree()
    jobs: list[tuple[str, str]] = []
    for e in entries:
        if e.get("type") != "blob":
            continue
        path = e["path"]
        if not wanted(path):
            continue
        if args.only and path.split("/")[0] not in args.only:
            continue
        proj, rel = path.split("/", 1)
        dest = os.path.join(root, proj, rel)
        if not os.path.exists(dest):
            jobs.append((path, dest))

    print(f"missing: {len(jobs)} files", flush=True)
    ok = bad = 0
    with cf.ThreadPoolExecutor(max_workers=args.workers) as pool:
        for i, (path, good) in enumerate(pool.map(fetch, jobs), 1):
            ok += good
            bad += not good
            if not good:
                print(f"  FAIL {path}", flush=True)
            if i % 250 == 0:
                print(f"  {i}/{len(jobs)} done (ok={ok} fail={bad})", flush=True)
    print(f"done: ok={ok} fail={bad}")
    return 0 if bad == 0 else 1


if __name__ == "__main__":
    sys.exit(main())

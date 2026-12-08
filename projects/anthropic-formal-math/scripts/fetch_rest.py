#!/usr/bin/env python3
"""补抓 anthropics/formal-math 上游树中本地仍缺失的文件（含无扩展名文件）。

背景：早先的 fetch_sources.py / fetch_missing.py 只按扩展名白名单抓取
（.md/.lean/.yaml/.yml/.toml/.json/.tex/.txt/.env），并跳过了 docs/、test/、
docbuild/。因此 LICENSE、NOTICE、lean-toolchain、scripts/*.py|*.sh 以及
3sum-apsp/docs/、lattices/docs/ 都不在本地快照里。

本脚本用一次 GitHub git trees 递归拿到全量路径，对比本地是否存在，
只抓缺失项；无扩展名的文件按文本处理（上游这些文件都很小）。
"""
from __future__ import annotations

import concurrent.futures as cf
import json
import os
import subprocess
import sys
from pathlib import Path

REPO = "anthropics/formal-math"
BRANCH = "main"
ROOT = Path(__file__).resolve().parents[3]
DEST = ROOT / "assets" / "anthropic-formal-math"

# 这些目录体积大且与数学内容无关，仍然跳过。
SKIP_PARTS = {".lake"}
# 这些目录只有 CI 配置，仍然跳过。
SKIP_DIRS = {".github"}

MAX_TEXT_BYTES = 2_000_000
MAX_PDF_BYTES = 12_000_000


def upstream_tree() -> list[dict]:
    out = subprocess.check_output(
        ["gh", "api", f"repos/{REPO}/git/trees/{BRANCH}?recursive=1"]
    )
    return json.loads(out)["tree"]


def wanted(path: str) -> bool:
    parts = path.split("/")
    if any(p in SKIP_DIRS for p in parts[:-1]):
        return False
    if any(p in SKIP_PARTS for p in parts):
        return False
    if path.endswith(".pdf"):
        return True
    # 其余全部按文本处理（含 LICENSE / NOTICE / lean-toolchain / .py / .sh）。
    return True


def fetch(entry: dict) -> tuple[str, bool, str]:
    path = entry["path"]
    size = entry.get("size") or 0
    limit = MAX_PDF_BYTES if path.endswith(".pdf") else MAX_TEXT_BYTES
    if size > limit:
        return path, False, "too big"
    dest = DEST / path
    dest.parent.mkdir(parents=True, exist_ok=True)
    if dest.exists() and dest.stat().st_size == size:
        return path, True, "present"
    url = f"https://raw.githubusercontent.com/{REPO}/{BRANCH}/{path}"
    proc = subprocess.run(
        ["curl", "-sL", "--fail", url, "-o", str(dest)],
        capture_output=True,
    )
    if proc.returncode != 0:
        return path, False, f"curl rc={proc.returncode}"
    if dest.stat().st_size != size:
        return path, False, f"size {dest.stat().st_size} != {size}"
    return path, True, "ok"


def main() -> int:
    tree = upstream_tree()
    entries = [e for e in tree if e.get("type") == "blob" and wanted(e["path"])]
    missing = []
    for e in entries:
        p = DEST / e["path"]
        if not p.exists() or p.stat().st_size != (e.get("size") or 0):
            missing.append(e)
    print(f"upstream blobs: {len(entries)}  missing: {len(missing)}", flush=True)

    ok = fail = 0
    with cf.ThreadPoolExecutor(max_workers=8) as ex:
        for path, good, msg in ex.map(fetch, missing):
            if good:
                ok += 1
            else:
                fail += 1
                print(f"FAIL {path}: {msg}", flush=True)
    print(f"done: ok={ok} fail={fail}")
    return 1 if fail else 0


if __name__ == "__main__":
    sys.exit(main())

#!/usr/bin/env python3
"""把 assets/anthropic-formal-math/**/*.pdf 抽成同名 .txt，便于精读。"""
import os
import sys

ROOT = "/Volumes/StorageMacMini/liubinbin/lotosbin/research/assets/anthropic-formal-math"

from pypdf import PdfReader

for dirpath, _dirs, files in os.walk(ROOT):
    for f in sorted(files):
        if not f.lower().endswith(".pdf"):
            continue
        pdf = os.path.join(dirpath, f)
        txt = pdf[:-4] + ".txt"
        try:
            reader = PdfReader(pdf)
            parts = []
            for i, page in enumerate(reader.pages):
                parts.append(f"\n===== PAGE {i+1} =====\n")
                parts.append(page.extract_text() or "")
            text = "".join(parts)
        except Exception as exc:  # noqa: BLE001
            print(f"FAIL {pdf}: {exc}")
            continue
        with open(txt, "w", encoding="utf-8") as handle:
            handle.write(text)
        print(f"OK {pdf} -> {txt}  ({len(reader.pages)} pages, {len(text)} chars)")

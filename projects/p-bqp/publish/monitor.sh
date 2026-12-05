#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../../.." && pwd)"
OUT="$ROOT/assets/p-bqp/monitor"
mkdir -p "$OUT"
STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
LOG="$OUT/$STAMP.log"
{
  echo "# P=BQP 监控 $STAMP"
  echo
  echo "## 官方与权威页面状态"
  urls=(
    "https://openai.com/news/"
    "https://www.nature.com/search?q=P%3DBQP"
    "https://shtetl-optimized.blogspot.com/"
    "https://www.schneier.com/"
  )
  for u in "${urls[@]}"; do
    code=$(curl -L -sS -o /dev/null -w '%{http_code}' --max-time 20 "$u" || echo 'ERR')
    echo "- $code $u"
  done
  echo
  echo "## 新关键词线索（标题级快照；需人工复核）"
  curl -L -sS --max-time 30 'https://duckduckgo.com/html/?q=%22P%3DBQP%22+OR+%22P%3DBQP%22+OpenAI' \
    | grep -oE 'result__a[^>]*>[^<]*|result__snippet[^>]*>.*' | sed 's/<[^>]*>/ /g' | head -20 || true
} > "$LOG"
python3 - "$LOG" <<'PY'
from pathlib import Path
import sys
p=Path(sys.argv[1]); text=p.read_text()
bad=[l for l in text.splitlines() if l.startswith('- 404') or l.startswith('- ERR')]
if bad:
    print('URL_DRIFT:\n' + '\n'.join(bad))
PY
printf 'recorded %s\n' "$LOG"

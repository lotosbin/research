#!/usr/bin/env bash
# P=BQP 持续监控：检测是否出现「P=BQP 已证明」类的新证据。
# 用法: bash projects/p-bqp/publish/monitor.sh
# 输出: assets/p-bqp/monitor/<UTC时间戳>.log，并把「URL 漂移」和「疑似新证据」打到 stdout。
# 设计原则: 只做快照，不做结论。任何命中都需人工复核后再改报告。
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../../.." && pwd)"
OUT="$ROOT/assets/p-bqp/monitor"
mkdir -p "$OUT"
STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
LOG="$OUT/$STAMP.log"

{
  echo "# P=BQP 监控快照 $STAMP"
  echo
  echo "## 一、权威来源可达性"
  urls=(
    "https://openai.com/news/"
    "https://www.nature.com/search?q=P%3DBQP"
    "https://scottaaronson.blog/"
    "https://www.scottaaronson.com/blog/?feed=rss2"
    "https://www.schneier.com/"
    "https://arxiv.org/list/quant-ph/recent"
  )
  for u in "${urls[@]}"; do
    code=$(curl -L -sS -o /dev/null -w '%{http_code}' --max-time 25 "$u" 2>/dev/null || echo 'ERR')
    echo "- $code $u"
  done
  echo
  echo "## 二、Scott Aaronson 博客 RSS（最可能先发声明的一手渠道）"
  rss="$(curl -L -sS --max-time 30 'https://www.scottaaronson.com/blog/?feed=rss2' 2>/dev/null || true)"
  if [ -n "$rss" ]; then
    echo "- 最新条目标题:"
    printf '%s\n' "$rss" | grep -oE '<title>[^<]*</title>' | head -5 || echo "  （未解析到标题）"
    if printf '%s' "$rss" | grep -qiE 'P\s*=\s*BQP|BQP'; then
      echo "- ★ 命中关键词，需人工复核"
    else
      echo "- 未命中 P=BQP / BQP 关键词"
    fi
  else
    echo "- 无法获取 RSS"
  fi
  echo
  echo "## 三、公开报道线索（标题级快照，仅供检索线索）"
  curl -L -sS --max-time 30 'https://duckduckgo.com/html/?q=%22P%3DBQP%22' \
    | grep -oE 'result__a[^>]*>[^<]*' | sed 's/<[^>]*>/ /g' | head -15 || true
} > "$LOG"

python3 - "$LOG" <<'PY'
from pathlib import Path
import sys
text = Path(sys.argv[1]).read_text()
drift = [l for l in text.splitlines() if l.startswith('- 404') or l.startswith('- ERR')]
hit = '★ 命中关键词' in text
if drift:
    print('URL_DRIFT:')
    print('\n'.join(drift))
if hit:
    print('POSSIBLE_NEW_EVIDENCE: 见快照第二或第三节，请人工复核后再更新报告。')
if not drift and not hit:
    print('OK: 无 URL 漂移，未发现疑似新证据。')
PY

printf 'snapshot: %s\n' "$LOG"

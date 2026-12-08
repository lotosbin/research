#!/usr/bin/env bash
# reproduce.sh — 重新抓取原始素材 + 校验速查库完整性
#
# 用法：
#   bash reproduce.sh fetch     # 重新抓取所有来源到 assets/ai-agent-workflows/
#   bash reproduce.sh verify    # 校验 Skill 的条目完整性 / 编号唯一 / 链接可达
#   bash reproduce.sh all       # fetch + verify
#
# 说明：
# - 本机 web_search 不可用（DeepSeek API 返回 402），全部走 curl。
# - api.github.com 偶发 TLS 超时，curl 已配 --retry 3。
# - 抓取产物写在 assets/ai-agent-workflows/，不入库，可随时重建。
set -euo pipefail

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
RESEARCH_ROOT="$(cd "$HERE/../.." && pwd)"
ASSETS="$RESEARCH_ROOT/assets/ai-agent-workflows"
SKILL="${AGENT_WORKFLOWS_SKILL:-$HOME/.agents/skills/agent-workflows}"

mkdir -p "$ASSETS"

# ---------- 来源清单 ----------
# 格式:  <输出文件名>|<URL>
SOURCES=(
  # Anthropic 官方研究与工程博客
  "ma-research.html|https://www.anthropic.com/research/multi-agent-research-system"
  "ctx-eng.html|https://www.anthropic.com/research/effective-context-engineering-for-ai-agents"
  "ctx-retrieval.html|https://www.anthropic.com/research/contextual-retrieval"
  "mcp-tools.html|https://www.anthropic.com/research/writing-tools-for-agents"
  "cc-best.html|https://www.anthropic.com/engineering/claude-code-best-practices"
  "harness.html|https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents"
  # Claude Code 官方文档
  "common-workflows.html|https://code.claude.com/docs/en/common-workflows"
  "subagents.html|https://code.claude.com/docs/en/sub-agents"
  "agent-teams.html|https://code.claude.com/docs/en/agent-teams"
  "skills.html|https://code.claude.com/docs/en/skills"
  "hooks.html|https://code.claude.com/docs/en/hooks"
  "sandboxing.html|https://code.claude.com/docs/en/sandboxing"
  "memory.html|https://code.claude.com/docs/en/memory"
  "worktrees.html|https://code.claude.com/docs/en/worktrees"
  "toolsearch.html|https://code.claude.com/docs/en/mcp"
  # 其他官方文档
  "agentskills.html|https://agentskills.io"
  "a2a_topics_what-is-a2a_.html|https://a2a-protocol.org/latest/topics/what-is-a2a/"
  "a2a_topics_a2a-and-mcp_.html|https://a2a-protocol.org/latest/topics/a2a-and-mcp/"
  "acp-llms.txt|https://agentclientprotocol.com/llms.txt"
  "codex-features.html|https://developers.openai.com/codex/cli"
  "codex-config2.html|https://developers.openai.com/codex/config-reference"
  "openai-agents-guide.pdf|https://cdn.openai.com/business-guides-and-resources/a-practical-guide-to-building-agents.pdf"
  # 社区一手文章
  "12factor.raw|https://raw.githubusercontent.com/humanlayer/12-factor-agents/main/README.md"
  "langgraph.raw|https://raw.githubusercontent.com/langchain-ai/langgraph/main/README.md"
)

fetch_one() {
  local out="$1" url="$2"
  local dest="$ASSETS/$out"
  printf '  → %-34s %s\n' "$out" "$url"
  if [[ "$out" == *.pdf ]]; then
    curl -sSL --retry 3 --retry-delay 2 --max-time 120 -o "$dest" "$url"
  else
    curl -sSL --retry 3 --retry-delay 2 --max-time 90 \
      -A "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) research-agent" \
      -o "$dest" "$url"
  fi
  # HTML/文本统一再抽一份纯文本，便于 grep
  if [[ "$out" == *.html ]]; then
    local txt="${out%.html}.txt"
    if command -v pandoc >/dev/null 2>&1; then
      pandoc -f html -t plain --wrap=none "$dest" -o "$ASSETS/$txt" 2>/dev/null || true
    fi
  fi
}

cmd_fetch() {
  echo "==> 抓取 ${#SOURCES[@]} 个来源到 $ASSETS"
  local s out url
  for s in "${SOURCES[@]}"; do
    out="${s%%|*}"
    url="${s#*|}"
    fetch_one "$out" "$url" || echo "    !! 失败（不影响其余来源）: $out"
  done
  echo "==> PDF 文本提取（可选，需要 pypdf）"
  if python3 -c "import pypdf" 2>/dev/null; then
    python3 - "$ASSETS/openai-agents-guide.pdf" "$ASSETS/openai-agents-guide.txt" <<'PY'
import sys
from pypdf import PdfReader
src, dst = sys.argv[1], sys.argv[2]
r = PdfReader(src)
with open(dst, "w", encoding="utf-8") as f:
    for i, p in enumerate(r.pages, 1):
        f.write(f"\n=== page {i} ===\n")
        f.write(p.extract_text() or "")
print(f"    提取 {len(r.pages)} 页 → {dst}")
PY
  else
    echo "    跳过：pip install pypdf 后重跑"
  fi
  echo "==> 完成。素材在 $ASSETS"
}

cmd_verify() {
  echo "==> 校验 Skill: $SKILL"
  if [[ ! -d "$SKILL" ]]; then
    echo "    !! Skill 目录不存在：$SKILL" >&2
    exit 1
  fi
  local wf="$SKILL/scripts/wf.py"

  echo "  [1/5] 条目总数与编号连续性"
  python3 "$wf" list --json > /tmp/wf-list.json
  python3 - <<'PY'
import json
d = json.load(open("/tmp/wf-list.json"))
ids = [int(e["id"]) for e in d]
assert ids == list(range(ids[0], ids[0] + len(ids))), f"编号不连续: {ids}"
assert len(ids) == len(set(ids)), "编号重复"
print(f"    ✓ {len(ids)} 条，编号 {ids[0]}–{ids[-1]} 连续无重复")
PY

  echo "  [2/5] 字段完整性（类别/一句话/适用/不适用/参考）"
  python3 - <<PY
import re, sys
from pathlib import Path
ref = Path("$SKILL/references")
need = ["类别", "一句话", "关键词", "适用", "不适用", "执行步骤", "关键实现要点", "参考"]
bad = []
for p in sorted(ref.glob("*.md")):
    text = p.read_text(encoding="utf-8")
    # 与 wf.py 的 ENTRY_RE 保持一致：只认「## <编号> <标题>」，跳过「## 选型速查」这类章节
    marks = list(re.finditer(r"^##\s+([\d.]+)\s+(.+?)\s*$", text, flags=re.M))
    for i, m in enumerate(marks):
        start = m.end()
        end = marks[i + 1].start() if i + 1 < len(marks) else len(text)
        b = text[start:end]
        head = f"{m.group(1)} {m.group(2)}"
        missing = [k for k in need if f"**{k}**" not in b]
        if missing:
            bad.append((p.name, head.strip(), missing))
if bad:
    for f, h, m in bad:
        print(f"    !! {f} :: {h} 缺 {m}")
    sys.exit(1)
print(f"    ✓ 全部条目字段齐全")
PY

  echo "  [3/5] 参考链接可达"
  # 只取条目「**参考**」字段里的 URL（正文里的示例 URL 不做可达性断言）
  # 需要鉴权的 MCP server 端点会返回 401，属于预期，排除掉。
  local urls
  urls="$(python3 - "$SKILL" <<'PY'
import re, sys
from pathlib import Path
root = Path(sys.argv[1]) / "references"
out = set()
for p in sorted(root.glob("*.md")):
    text = p.read_text(encoding="utf-8")
    for m in re.finditer(r"^\*\*参考\*\*[：:]\s*$(.*?)(?=\n##\s|\Z)", text, flags=re.M | re.S):
        for u in re.findall(r"https?://[^\s)）\"\x60]+", m.group(1)):
            out.add(u.rstrip(".,;"))
for u in sorted(out):
    print(u)
PY
)"
  local fail=0 total=0
  while IFS= read -r u; do
    [[ -z "$u" ]] && continue
    # MCP server 端点需要 OAuth 鉴权，直连返回 401，属预期行为
    if [[ "$u" == *"/mcp" && "$u" != *"/docs/"* ]]; then
      echo "  -  $u  (MCP 端点，需鉴权，跳过)"
      continue
    fi
    total=$((total + 1))
    local code
    code="$(curl -sS -o /dev/null -w '%{http_code}' -L --max-time 25 "$u" || echo 000)"
    if [[ "$code" != "200" ]]; then
      echo "    !! $code  $u"
      fail=$((fail + 1))
    fi
  done <<< "$urls"
  if [[ "$fail" -gt 0 ]]; then
    echo "    ✗ $fail/$total 条链接不可达"
    exit 1
  fi
  echo "    ✓ $total 条链接全部 200"

  echo "  [4/5] 推荐可用性（冒烟测试）"
  python3 "$wf" recommend "帮我调研一个主题并给出带引用的报告" --limit 3 >/dev/null
  python3 "$wf" recommend "写代码并跑通测试" --limit 3 >/dev/null
  python3 "$wf" show 0 >/dev/null
  echo "    ✓ recommend / show 正常"

  echo "  [5/5] HTML 生成"
  python3 "$HERE/build_html.py" -o "$HERE/report.html" >/dev/null
  local n
  n="$(grep -c '<article class="card"' "$HERE/report.html" || true)"
  if [[ "$n" != "53" ]]; then
    echo "    ✗ report.html 只有 $n 张卡片（应为 53）"
    exit 1
  fi
  echo "    ✓ report.html 53 张卡片"
  echo "==> 全部校验通过"
}

case "${1:-all}" in
  fetch) cmd_fetch ;;
  verify) cmd_verify ;;
  all) cmd_fetch; cmd_verify ;;
  *) echo "用法: bash reproduce.sh [fetch|verify|all]" >&2; exit 2 ;;
esac

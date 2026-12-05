#!/usr/bin/env bash
# 新建研究目标：assets/<slug>/ + projects/<slug>/
# 用法: bash scripts/new-research.sh <slug> "<研究目标链接或主题>"
set -euo pipefail

slug="${1:-}"
target="${2:-}"

if [[ -z "$slug" ]]; then
  echo "用法: bash scripts/new-research.sh <slug> \"<研究目标链接或主题>\"" >&2
  exit 2
fi
if [[ ! "$slug" =~ ^[a-z0-9][a-z0-9-]*$ ]]; then
  echo "slug 只能用小写字母、数字和 -（例如 orca-dev）" >&2
  exit 2
fi

root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
proj="$root/projects/$slug"
asset="$root/assets/$slug"

mkdir -p "$proj" "$asset"

if [[ ! -f "$proj/README.md" ]]; then
  cat > "$proj/README.md" <<EOF
# ${slug}

- 研究目标：${target:-待补充}
- 创建日期：$(date +%F)
- 状态：进行中

## 研究问题与边界

待补充。写清要回答什么、不回答什么、验收标准是什么。

## 资产

原始材料见 \`assets/${slug}/\`（不入库）。

## 产物

- [ ] 报告 \`report.html\`
EOF
  echo "创建: $proj/README.md"
fi

echo "工作区: $proj"
echo "资产:   $asset"

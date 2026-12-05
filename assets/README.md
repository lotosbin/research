# assets/ — 研究资产

每个研究目标一个子目录：`assets/{research_target}/`。

## 放什么

- 抓取到的网页快照、HTML、截图
- 数据转储（JSON / CSV）、下载的文档与图片
- 生成过程的中间产物（如生图候选、调色板）

## 不放什么

- 报告、脚本、发布素材 → 放 `projects/{research_target}/`

## 约定

- 本目录内容**不入库**（见 `.gitignore`），可随时删除重建。
- 目录名与 `projects/` 下的同名目标一致。
- 新建用 `bash scripts/new-research.sh <slug> "<研究目标链接或主题>"`。

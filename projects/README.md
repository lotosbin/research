# projects/ — 研究工作区

每个研究目标一个子目录：`projects/{research_target}/`，是**入库**的工作区。

## 标准内容

```
projects/{research_target}/
  README.md       研究问题、边界、验收标准、状态
  report.html     对外报告（可离线打开）
  publish/        社交媒体 / 公众号发布素材
  <scripts>       抓取、构建、校验脚本
```

原始材料放 `assets/{research_target}/`，不要混进来。

## 新建

```bash
bash scripts/new-research.sh <slug> "<研究目标链接或主题>"
```

## 待迁移（提案，未执行）

现有目标仍在仓库根目录。建议分批迁移；**公开 URL 不变**（gh-pages 仍按 `<slug>/report.html` 发布）。

| 批次 | 现目录 | 迁移后 | 说明 |
| --- | --- | --- | --- |
| 1 已发布（tracked） | `xhs-wallpaper/` | `projects/xhs-wallpaper/` + `assets/xhs-wallpaper/shots/` | 报告、脚本、personas 数据留项目；截图进资产 |
| 1 | `riemann-graph/` | `projects/riemann-graph/` + `assets/riemann-graph/screenshots/` | |
| 1 | `orca-agent-ide/` | `projects/orca-agent-ide/` + `assets/orca-agent-ide/screenshots/` | |
| 1 | `ai-info-gap/` `t3-code/` `multi-agent-orchestration/` | `projects/<同名>/` | 单文件报告，直接搬 |
| 2 未发布研究目录 | `xhs_zhejiang/` `xhs-avatar-shop/` `xhs-history-research/` `xhs-tool-research/` `wechat-oa/` `pocket-city-duanqiao/` `four-beauties-validation/` `agent-harness/` `research-notes/` | 拆成 `projects/` + `assets/` | 截图、raw JSON 进资产 |
| 2 | `ai-image-gen/`（9.0G）`synthetic/` `prompt/` `AI日报/` `mcp-provider-server/` | `projects/<同名>/` + `assets/<同名>/` | 大目录先清缓存再搬 |
| 2 | `*-publish/`（xhs-wallpaper、single-html、ai-emoji、loomy、wechat-oa、skillpay） | `projects/<同名>/` | 发布流水线；含 node_modules 的不入库 |
| 3 根目录散落文件 | `ark_*.md` `aa_*.html` `dl_*` `wiki_*` `_bailian*` | `assets/ai-image-gen/` | 第三方文档 / 页面快照 |
| 3 | `*_调研.md` `*_research.md` `*-market.md` `*-rules.md` | 并入对应 `projects/<目标>/` | 报告正文 |
| 3 | `浙江人搞钱思维_研究报告.md` `digital-human-*.md` `polymarket-explained.html` | 新建对应 `projects/` | 无现成目录 |

## 迁移执行前检查

- `git status` 干净，或先提交当前改动。
- 用 `git mv` 搬 tracked 文件，保留历史。
- 搬完跑一遍发布脚本，确认 gh-pages 产物路径不变。
- 更新 `README.md` 里的链接。

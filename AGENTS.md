# 研究仓库约定

本仓库的产物形态是「研究目标 → 可发布报告」。目录约定如下，新任务一律遵守。

## 目录

| 路径 | 内容 | 是否入库 |
| --- | --- | --- |
| `assets/{research_target}/` | 原始资产：网页快照、截图、数据转储、下载的图片/PDF、第三方文档 | 否（`.gitignore`，可删除重建） |
| `projects/{research_target}/` | 工作区：报告 HTML、抓取与构建脚本、`publish/` 素材、`README.md` | 是 |
| `docs/` | 旧结构遗留长文，只读 | 是 |
| `scripts/` | 仓库级工具脚本 | 是 |

## 命名

`{research_target}` 由研究目标的链接或主题得到：

- 有链接时取域名或短名：`https://orca.dev` → `orca-dev`
- 无链接时取主题短名：`p=bqp`、`xhs-wallpaper`
- 只用小写字母、数字、`-`。不用空格、中文、下划线（历史目录除外）。
- `assets/` 与 `projects/` 下同一目标用**完全相同的名字**。

## 新建研究目标

```bash
bash scripts/new-research.sh <slug> "<研究目标链接或主题>"
```

脚本创建 `assets/<slug>/` 与 `projects/<slug>/`，并在项目的 `README.md` 写入目标、日期和状态。

## 工作流

1. 先在 `projects/<slug>/README.md` 写清研究问题、边界、验收标准。
2. 抓取、下载、截图一律写入 `assets/<slug>/`。
3. 报告与脚本只写 `projects/<slug>/`。
4. 发布时，把 `projects/<slug>/` 的产物复制到 `gh-pages` 分支的既有路径（如 `<slug>/report.html`），**公开 URL 保持不变**。
5. 交付前自检：`report.html` 可离线打开，不依赖本机绝对路径；报告内引用只指向本目录。

## 历史目录

根目录下的 `xhs-wallpaper/`、`riemann-graph/`、`orca-agent-ide/`、`t3-code/`、`multi-agent-orchestration/`、`ai-info-gap/` 等是旧结构。

- 暂时不要移动它们，也不要照抄这种结构。
- 迁移清单见 `projects/README.md` 的「待迁移」。

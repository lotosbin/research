# Anthropic formal-math：六个数学证明逐个拆开看

研究目标链接：https://github.com/anthropics/formal-math

## 研究问题

Anthropic 在 2026 年 8–12 月陆续公开六个 Lean 4 形式化数学项目（zeta23、3sum-apsp、eth、vp-vnp、lattices、isp-hilbert-spaces）。本项研究逐个回答四个问题：

1. 它证明的**到底是哪一句数学陈述**（精确到 Lean 代码与量词结构）；
2. 证明**怎么走**、形式化工程**怎么搭**；
3. 机器检查**实际上保证了什么**，尤其是 Comparator + 独立内核 nanoda 的边界；
4. **没保证什么**——`sorry` 在哪、没有机器检查的环节、与论文文字的对齐由谁做、第三方有没有真的复核。

## 边界与验收标准

- 一手素材为上游仓库 `main` 分支 2026-12-02 快照，完整镜像到 `../../assets/anthropic-formal-math/`（不入版本库，可删除重建）。
- 方法是**静态阅读与静态审计**：读源码、README、docs、Comparator 配置、CI 记录、GitHub issues、Palomar API；**不在本地编译 Lean、不运行 Comparator / nanoda**。
- 凡引用「`Your solution is okay!`」「编译 success」，均注明是上游 CI / AUDIT 记录，不是本次实测。
- 验收：`report.html` 单文件离线可开、不依赖本机绝对路径、无 CDN、无悬空锚点、窄屏无横向溢出；六份笔记逐项给出精确陈述与信任边界；`tools/verify.py` 的 17 项自检全部通过；发布到 gh-pages 既有路径 `anthropic-formal-math/report.html`，公开 URL 不变。

## 目录

| 路径 | 内容 |
| --- | --- |
| `report.html` | 最终报告，单文件（CSS/JS 内联），离线双击可读 |
| `notes/` | 六个子项目各一份深研笔记（精确陈述 / 证明思路 / 形式化工程 / 保证 / 疑点 / 数字） |
| `build/parts/` | 报告 18 个 HTML 分片（按文件名排序拼接） |
| `build/style.css` | 报告样式，内联进 `report.html` |
| `build/math.js` | 手写迷你 TeX 渲染器，内联进 `report.html`，不依赖 KaTeX/MathJax |
| `build/build.py` | 拼接与静态检查，重建 `report.html` |
| `scripts/` | 上游素材抓取脚本（GitHub Contents API / git tree / PDF 文本抽取） |
| `tools/verify.py` | 17 项交付自检 |

重建：`python3 build/build.py`。自检：`python3 tools/verify.py`。

## 关键结论（详见报告）

- 六个项目是**真的 Lean 4 形式化**：6,480 个 `.lean` / 1,329,080 行；555 条 Comparator 名册内陈述；全仓 `axiom` 自定义声明为 0；`sorry` 只出现在「可信陈述层」。
- 六者共同的信任缺口是同一件：**Lean 只能保证「陈述内部一致且被证明」，不能保证「陈述等于论文作者想说的那句话」**。这一步在六个 README 里都被作者自己写明，没有任何机器检查。
- 可信度分三档：**高**＝zeta23（人类数学家写数学 + 专家背书 + 真正提交 Palomar）；**中**＝isp / 3sum-apsp / vp-vnp / eth（各有外部复核或条件披露，但缺人背书 / 缺提交 / 缺对齐检查）；**中低**＝lattices（894,633 行、385 条陈述、四篇论文、无 Palomar 外部验收，没有人能整体复核）。
- 外部核验：独立审计确认 eth 的算术恒等式在 4,384 个参数配置零差异、vp-vnp 被移植到 OpenAI 内核并得到更强形式、isp 逐行审计认为核心无懈可击；同时 #57 对 vp-vnp 的具体批评至今未见回应，#14 指出 zeta23 的 256 整数区间包络在 Lean 之外计算且仓库没有脚本或数据文件。

## 状态

报告已完成并通过自检；已发布到 gh-pages 既有路径。素材快照时间 2026-12-02，事实核对截止 2026-12-08。

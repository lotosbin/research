# 黎曼猜想概念依赖图

本目录是 [lotosbin/research](https://github.com/lotosbin/research) 的一个研究项：
把 2026 年 11 月公布的「AI 参与证明黎曼猜想」这件事，拆成 **69 个概念、9 个步骤、5 张机制图**，
回答两个问题：这件事到底发生了什么，以及每一个名词在这份证明里起什么作用。

页面是**单文件、离线可用**，双击即可打开，不需要服务器。

```
open index.html
```

---

## 目录结构

```
riemann-graph/
├── index.html              交付页面本体（自包含：样式、脚本、公式渲染器、5 张内联 SVG 图）
├── README.md               本文件
├── build/                  生成页面用的脚本与中间产物
│   ├── patch.py            加「数学预备」层的补丁（20 个基础概念 + 依赖关系重写）
│   ├── patch_figs.py       加公式渲染器与 5 张机制图的补丁
│   ├── data.json           从页面里抽出的 NODES / STEPS / LAYERS 数据
│   ├── index.bak.html      加预备层之前的备份（49 节点版）
│   ├── app.js              早期抽出的脚本
│   └── _mj.js              迷你 TeX 渲染器（单独抽出的一份）
├── tools/                  校验与截图工具
│   ├── verify.py           一键自检，17 项检查
│   ├── shots.py            重新生成 5 张整页截图（先量高度再截图）
│   ├── frame.html          390px 移动端 iframe 包装（见下方「坑」第 4 条）
│   ├── frame2.html frame3.html
│   ├── _check.js _chk0.js  node --check 用的抽取脚本
│   └── probes/             调试期的探针快照（index.html + 追加的探针脚本）
└── screenshots/            5 张整页验证截图
    ├── v-graph.png            图谱视图（含 hero、依赖图、4 张机制图），1440×3755
    ├── v-path.png             逐步视图，1440×5231
    ├── v-dict.png             词典视图，1440×6445
    ├── v-facts.png            事实视图，1440×2823
    └── m-graph.png            移动端（按层分组的概念卡片列表），500×8974
```

---

## 校验

```bash
python3 tools/verify.py          # 17/17 通过时退出码为 0
python3 tools/shots.py           # 重新生成 screenshots/ 里的 5 张截图
```

检查项：JS 语法 → 四个视图都能显示 → 数据规模（69 节点 / 9 步骤 / 69 词典卡 / 5 图）
→ 公式确实被渲染（可见文本无残留 `$` 与 `\命令`）→ 机制图几何（文字不越出 viewBox、标签两两不重叠）
→ 点击节点能弹出面板并列出前后依赖 → 390px 下无横向溢出。

需要换 Chrome 路径时用环境变量覆盖：`CHROME="/path/to/chrome" python3 tools/verify.py`。

---

## 页面里有什么

| 视图 | 内容 |
|---|---|
| 图谱 | 10 层依赖图（预备 → 地基 → ζ 函数 → 零点 → L 函数 → theta 提升 → 重数引擎 → 收口 → 定理 → 形式化），69 节点 133 条边。点节点看定义，悬停点亮全部祖先与后代 |
| 逐步 | 9 步导读，每步含目标、通俗类比、涉及概念、自检问答 |
| 词典 | 69 个概念的定义 + 「在证明里做什么」，可搜索；每个概念另有一段展开说明，含它是什么、为什么必须、直觉、常见误区 |
| 事实 | 三层接受模型、支持方与质疑方、时间线、五条自判方法、来源 |

**5 张机制图**（画的是「机器怎么转」，不是「名词是什么」）：
Euler 乘积 → 解析延拓与临界带 → 零点密度与 2/3 壁垒 → theta 提升与矩阵复合 → 三层接受模型。

---

## 事实边界（先看这一段）

**AI 没有独立证明黎曼猜想。** 2026-11-20 公布的是：Levent Alpöge 主导、与 Claude 协作，
在 41 天内做出的一份 Lean 4 形式化证明（约 17,374,215 行、175,187 个文件，约为 Mathlib 的 8 倍），
对外只给了四页 Remark，没有论文。

三层接受模型：

- **内核层 —— 已达成。** Lean FRO 与 Mathlib Initiative 联合声明四条判据通过；Andrew Sutherland 独立编译，
  仅依赖三条公理（propext / Classical.choice / Quot.sound）、无 `sorry`；Rubinstein 编译全部模块并用
  独立检查器 nanoda 复核 1,484,729 条声明。
- **语义层 —— 未达成。** 人类可读展开稿据称超过 25 万页，Alpöge 自称「不可读的 AI 垃圾」，无人解释为什么成立。
- **社会层 —— 未达成。** 无期刊、无同行评议，Clay 数学研究所官网仍标注黎曼猜想未解决。

数学路线（据二手报道）：Euler 乘积 → 解析延拓与函数方程 → 显式公式 → 零点密度与 2/3 壁垒
→ Siegel 零点插值行列式 + theta 提升 + 矩阵复合的重数下界 → 跨特征标家族平均 → Lean 内核。
**明确未走** Hilbert–Pólya / 显式公式 + 自洽算子谱那条路线。

来源：

- <https://www.stdaily.com/web/gdxw/2026-11/22/content_617299.html>
- <https://news.sciencenet.cn/htmlnews/2026/11/575149.shtm>
- <https://www.thepaper.cn/newsDetail_forward_34547514>
- <https://app.xinhuanet.com/news/article.html?articleId=20261122050d5923ebaf4c62aa26c7221df3778e>
- <https://arxiv.org/abs/2405.20552>（Guth–Maynard 2024，新零点密度估计）
- <https://us-wikipedia.com/wiki/Alp%C3%B6ge%27s_proof_of_the_Riemann_hypothesis>

> 注意：除 Guth–Maynard 的 arXiv 论文外，上述均为中文媒体转述，**原始的 4 页 Remark 至今未公开**。
> 页面里凡属二手报道的概念，节点框用**虚线**标出。

---

## 做法与踩过的坑

1. **不用 KaTeX / MathJax。** 页面要能离线双击打开，就不能从 CDN 拉 CSS 与字体；
   KaTeX 的样式表来源不合规，MathJax 的字体也走 CDN。
   改为自写迷你 TeX→HTML 渲染器（`build/_mj.js`），`$...$` 定界，输出真实 HTML 结构
   （分式、根号、上下标、希腊字母），全部 `currentColor`，深浅色自动跟随。
2. **JS 字符串里的转义会吞掉反斜杠**：`"\zeta"` 求值等于 `"zeta"`。数据区每个数学命令都得写双反斜杠。
   做全局加倍的正则还会误伤渲染器自身的 `/\s+/g`，把 `\sum`、`\sqrt` 一起吃掉。
3. **SVG 里的 `dy` 是相对当前基线的位移**：上标用负值、下标用正值；角标是命令时要单独处理。
4. **headless Chrome 在 macOS 上的最小窗口宽是 500px**：`--window-size=390` 实际得到 innerWidth=500，
   截出来的图像是裁切而非溢出，属于假象。测移动端要用 `tools/frame.html` 包一层 iframe。
5. **肉眼不可用时的替代方案**：本机读不了渲染截图，改用几何自检 —— 遍历每个 `<text>` 的包围盒，
   换算回 viewBox 用户单位，检查越界与两两重叠（阈值 30%），再用 `getComputedStyle` 确认
   fill/stroke/opacity 真的落到主题色。这就是 `tools/verify.py` 里 `figure-geometry` 那项。
6. **插入脚本要幂等**：图被插了两遍（10 张图、marker id 冲突），清理时又因两段 CSS 注释头相同
   而被一起删光。判断重复要用「同一字符串出现次数」，不能凭印象。
7. **本地打开必须自己声明编码**：页面最初是按发布环境约定写的 HTML 片段（不写 `<html>/<head>`），
   结果**没有 `<meta charset>`**，Chrome 用系统 locale（这台机器是 GBK）去解码，
   打开就是满屏乱码。现在页面已改成**完整独立文档**（`<!DOCTYPE html>` + `<head>` + `<body>`），
   本地双击、GitHub Pages、离线打开都用同一份文件。
   已把这个坑写进 `tools/verify.py` 的检查思路：`--dump-dom` 后确认中文关键词能原样搜到。
8. **iframe 在 headless 截图里不绘制**：`tools/frame.html` 包一层 iframe 适合做**布局测量**
   （`contentDocument.scrollWidth` 能拿到真实 390px 下的排版），但截图出来是一片灰。
   要移动端截图就**直接用 500px 窗口渲染**（headless 的最小窗口宽是 500，而页面的移动断点是 520px，
   照样走移动布局）。

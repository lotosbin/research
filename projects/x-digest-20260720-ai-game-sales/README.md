# x-digest-20260720 · AI 游戏、游戏参考库、与卖东西这件事

> 调研日期 2026-12-20 ｜ 六件事 ｜ 总报告 `report.html` ｜ 分报告 `sub-reports/` ｜ 一手笔记 `notes/` ｜ 证据图 `assets/`

## 结论（先看这六条）

1. **五条推文卖的都是「一个能立刻照做的动作」，不是知识。** 收藏普遍高于点赞（161/122、354/279、519/657、1710/1298）——读者存的是「我打算做」。对五色玉匣最相关的是 @luxiya0102 那篇 7 章长文（AI 游戏为什么廉价：画风不统一 / 交互无反馈 / 动效无节奏 / 细节无标准）。
2. **GamRef 没有开源替代。** 开源的是「把截图转成 UI 结构」的工具（MIT）与 CC0 素材（Kenney）；没有人开源「已上线游戏界面库」。7 组 GitHub 关键词搜索，0 命中。
3. **自己运营 GamRef：不做。** ①对外分发他人截图无授权（GamRef 自己 terms §6 都写着「不拥有版权」）②首年成本 ¥20–35 万，而对手终身价 $59（≈¥429），回本需 500–700 个付费用户 ③我们的优势是「会做」不是「有库」。
4. **小红书卖虚拟资料：能赚，但 2026 年新人进不去。** 电子资源类目要 1000 粉 + 月流水 6000 + 执照；个人店禁售教育类；商业化笔记不推流。全网找不到一条「账号名 + 后台截图 + 可复算」的收入样本。实测时薪：虚拟资料 ¥34.3/h < B2B 定制 ¥52.5/h。
5. **学销售最短路径：三本书 + 一张异议卡 + 30 次真实触达。** 可验证标准只有一条——能问出「预算 / 决策人 / 时间表」，并对一个具体异议不降价地回应。
6. **第一件要改的事：给五色玉匣加品质门禁**（`check-quality.js`：8 项能自动查，8 项只能人工看）。

## 六件事分别在哪

| # | 事情 | 产物 |
|---|---|---|
| 1 | 五条 X 推文逐条核验 | `sub-reports/01-x-posts.html` · `notes/01-x-posts.md` |
| 2 | GamRef 的开源替代 | `sub-reports/02-gamref-alternatives.html` · `notes/02-gamref-alternatives.md` |
| 3 | 自运营 GamRef 可行性 | `sub-reports/03-gamref-feasibility.html` · `notes/03-gamref-feasibility.md` |
| 4 | 如何快速学会销售 | `sub-reports/04-learning-sales.html` · `notes/04-sales-learning.md` |
| 5 | 报告格式（左目录 + 术语卡 + 中国色 + 古琴音效） | 全部 6 个 HTML 共用 `scripts/lib/template.mjs` |
| 6 | 可直接用的改进 | `sub-reports/06-improvements.html`（正文已进各项目 spec） |

## 改进落点（研究目录只留索引）

| 项目 | 正文 |
|---|---|
| 五色玉匣 | `gamer/game/jiuzhou-wxgame/docs/specs/game-quality-gate-20260720.md` + `game/spec/wxgame/core/` 软链 |
| 记账小程序 | `jizhang/specs/009-手感与反馈四件套/spec.md` |
| 企业 AI 服务 | `sop/ai-employee-sales-sop.md` |
| 小红书内容号 | `~/.config/alma/xiaohongshu/persona.md` 的《我不知道的事》栏目 |
| skills | `~/.config/alma/skills/game-ui-quality-gate/`、`~/.config/alma/skills/zpd-daily-article/` |

## 自检（可复跑）

```bash
node scripts/build.mjs                 # 由 pages/*.mjs 渲染 6 个单文件 HTML
NODE_PATH=/opt/homebrew/lib/node_modules node scripts/check.mjs   # Playwright 验证
```

`scripts/check.mjs` 对每页验证：章节数 = 目录数、术语卡可开关、滚动高亮生效、零 JS 错误、音效峰值 ≤0.62 且零交叉率 ≤2600。
2026-12-20 实测结果：6/6 通过，峰值 0.32，零交叉率 864。

## 未取得（如实列）

- Miduowa 说的「1782 万浏览」：未拿到后台证据（同期转述写 1474 万）。
- 万维钢原视频：只有卡兹克转述。
- luxiya 第 7 章提示词与评分权重：原文是图片，未转文字，不猜。
- 小红书规则中心原文：需登录，用的是三篇一致的二手转述（已标注）。
- GamRef 用户量：未披露，「500–700 用户回本」是我们的测算。

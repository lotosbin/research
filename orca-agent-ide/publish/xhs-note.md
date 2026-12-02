# 小红书笔记

## 标题（21 字）

Agent IDE 百倍交付？调研 Orca 后我服了

## 正文

借 Agent IDE 实现百倍交付效率

调研了 orca.dev，结论：它不是又一个 IDE，也不是给 Agent 套壳，而是重新定义了「Agent 开发环境」(ADE)。

🚀 百倍效率从哪来
核心是把串行开发拆成可并行的工作流：
1️⃣ 每个 Agent 一个独立 worktree，并行作业互不踩脚
2️⃣ Coordinator 拆任务派活给多个 worker，主 Agent 整合验收
3️⃣ 人只在关键节点介入，需要拍板时 worktree 就是一个标签页
不是单个 Agent 更快，而是「串行 → 并行 + 编排」

🔍 核心能力
✅ 编排 Agent：并行跑 27 个编码 Agent（Claude Code/Codex/Grok/Cursor…），自带订阅跑在自己电脑
✅ Chat 与终端随时切换；审查 AI 产出：内联 diff 评论回喂 Agent
✅ Git 集成：以 worktree 为粒度管任务
✅ 内置浏览器 + Design Mode：点元素一键复制 HTML/样式/选择器
✅ 远程跨机器：连 SSH/云 VM，本地只是入口
✅ 自动化：定时跑（依赖升级、issue 分诊、flaky 测试清扫）
✅ Orca Bots：从 Slack/Linear/GitHub 接活，用 MCP 行动，人只最后拍板

🆚 与传统 IDE 对比
IDE 为一个人打字设计，Agent wrapper 到终端就停了
Orca 把 worktree、终端、浏览器、远程、Bot 全装进一个 App
关键差异：接活的 Bot、Coordinator 驱动 Worker、MIT 开源跨平台、CLI 反向驱动、27 个 Agent——Orca 全 ✅，IDE 基本 ❌

💡 一句话启示
「百倍交付」本质不是 Agent 跑得快，而是把串行拆成可并行的工作流：worktree 隔离 + Coordinator/Worker 编排 + CLI 反向驱动，构成自治闭环。这套「并行+编排」值得做多 Agent 交付的产品抄作业。

⚠️ 注意
「百倍」是口号，实际收益取决于任务可并行度，需实测。多 Agent 并行算力/订阅消耗大，成本要考量。

orca.dev，开源 MIT，背靠 YC

#Agent #AI编程 #IDE #效率工具 #Orca

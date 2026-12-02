# Agent IDE 百倍交付？调研 Orca：把串行开发拆成可并行的工作流

> 摘要：调研 orca.dev：它不是又一个 IDE，而是重新定义了 Agent 开发环境。核心是把串行开发拆成可并行的工作流，独立 worktree + Coordinator 编排 + CLI 反向驱动，构成 Agent 自治作业闭环。

我调研了 orca.dev，结论是：它不是又一个 IDE，也不是给某个 Agent 套壳，而是重新定义了「Agent 开发环境」（ADE）。

---

## 一、百倍效率从哪来

Orca 的核心思路，是把串行开发拆成可并行的工作流：

1. 每个 Agent 一个独立 worktree 并行作业，互不踩脚；
2. Coordinator 拆任务、派活给多个 Worker Agent，主 Agent 负责整合与验收；
3. 人只在关键节点介入，Agent 需要拍板时，它的 worktree 就是一个标签页。

所以「百倍」的本质，不是单个 Agent 更快，而是「串行 → 并行 + 编排」。

## 二、核心能力清单

- 编排 Agent：并行跑 27 个编码 Agent（Claude Code / Codex / Grok / Gemini / Cursor…），自带订阅，跑在你自己的电脑；
- Chat 与终端随时切换；
- 审查 AI 产出：内联 diff 评论，直接回喂给 Agent；
- Git 集成：以 worktree 为粒度管理任务；
- 内置浏览器 + Design Mode：点元素一键复制 HTML / 样式 / 选择器；
- 远程跨机器：连接 SSH 主机、云 VM，本地只是入口；
- 自动化：排程定时跑（夜间依赖升级、每周 issue 分诊、flaky 测试清扫）；
- Orca Bots：从 Slack / Linear / GitHub 接活，用 MCP 在各系统行动，人只最后拍板。

## 三、与传统 IDE 的关键差异

IDE 是为一个人打字设计的，Agent wrapper 到终端就停了。Orca 把整个环境装进一个 App：worktree、终端、浏览器、远程、Bot 全打通。与 IDE / wrapper 的对比中，以下能力只有 Orca 提供：

- Slack / Linear / GitHub 里接活的 Bot；
- Coordinator 驱动 Worker 的编排；
- MIT 开源、跨 macOS / Windows / Linux；
- CLI 让 Agent 反向驱动环境；
- 支持 27 个 Agent，而非 1-2 个。

## 四、判断与启示

「百倍交付」的核心，是把串行开发拆成可并行的工作流——独立 worktree 隔离 + Coordinator/Worker 编排 + CLI 让 Agent 反向驱动环境，构成 Agent 自治作业的闭环。这套「并行 + 编排」，值得任何想做多 Agent 交付的产品借鉴。

## 五、待确认风险

「百倍」是营销口号，实际收益取决于任务可并行度，需实测验证。多 Agent 并行对算力与订阅额度消耗也大，成本要纳入考量。

调研对象 orca.dev，MIT 开源，背靠 YC。

# OpenClaw 实际应用案例研究

> Issue: [#5](https://github.com/lotosbin/research/issues/5)

数据抓取日期：2026-12-01。本文所有案例均可追溯到原始链接，未标注来源的推断已明确标为「本报告推断」。

---

## 摘要

**一句话结论**：OpenClaw 的真实价值不在「能聊天」，而在**把已有的消息渠道变成常驻任务的调度入口**。42 个社区案例里，60% 靠定时任务驱动、60% 靠对话触发，真正跑起来的东西几乎都是「cron + 记忆 + 一个渠道」的组合，而不是复杂的工作流编排。

五个可验证的判断：

1. **主战场是自用提效，不是对外商业化。** 42 个案例中个人助理类 9 个（21%）、研发工作流 8 个（19%）；面向外部客户的企业客服只有 1 个（2%）。真正带收入的案例（企业微信生产流、B2B SDR、CashClaw）几乎全部停留在未合并的 PR 里，没有进入主流合集。
2. **定时任务（cron）是产品本身，不是附属功能。** 25/42（60%）案例的核心是「每天几点做什么」，且与对话式触发高度重叠——主流用法是「聊天窗口下命令 + cron 保证它自己会动」。多份案例作者明确说：临时命令的价值远低于固定节奏的自动任务。
3. **多智能体是少数派做法。** 只有 9/42（21%）用多智能体，且成功案例的共同点不是「角色多」，而是**用文件做协调**（STATE.yaml / AUTONOMOUS.md / tasks-log.md），而不是消息传递。
4. **最大的落地障碍是安全，不是能力。** 生态已经发生过 CVE-2026-25253（代号 ClawJacked）一键 RCE、以及 ClawHavoc 恶意 Skill 供应链投毒（当时 ClawHub 2,857 个 Skill 中 341 个恶意，约 11.9%，后续升至 1,184+）；披露两周后仍有 135,000+ 个实例暴露公网。案例作者反复强调的第一条规则是「别让 Agent 硬编码密钥」。
5. **案例库本身已经滞后。** 主合集 `awesome-openclaw-usecases` 在 2026-03-24 后停止合并，积压 80 个未合并 PR（最新到 2026-11-17）。最新、最有商业价值的一批案例（158 个 Agent 的真实公司、企业微信幂等写入、成本急停）全部在 PR 里，不在 README 里。**只读 README 会得出过时结论。**

---

## 一、研究方法

### 1.1 证据来源与分级

| 级别 | 来源 | 用途 | 局限 |
|---|---|---|---|
| A 一手可验证 | 官方仓库 README、`docs.openclaw.ai` 文档、GitHub API 元数据 | 能力边界、渠道清单、版本事实 | 只说明「能做什么」 |
| B 社区实操记录 | `hesamsheikh/awesome-openclaw-usecases` 42 个案例文档（含配置、脚本、prompt 原文） | 真实用法、可复用资产 | 作者自述，无第三方复核 |
| C 未合并 PR | 同一仓库 80 个 open PR | 最新形态、商业化案例 | 未经维护者审核 |
| D 二手报道 | 安全事件报道、CNVD 报告、中文社区文章 | 风险与生态影响 | 部分为 SEO 站点，需交叉验证 |

### 1.2 量化口径

- 案例总量：42 个已合并案例（`usecases/*.md`，2026-02-10 至 2026-03-24，91 次提交）。
- **领域分类**：本报告按案例的主要用途自行判定（不采用上游 README 的分类，因其把 20 个案例堆在 Productivity 一个桶里，失去区分度）。完整映射表见 §2.5，可逐条核对。
- **触发形态**：按案例正文的关键词判定，脚本化可复现。cron 判定词 `cron|every (morning|day|hour|week|minute)|daily at|schedul`；对话式判定词为 9 个消息渠道名；常驻自主为 `heartbeat|polling|24/7|always-on|continuous`；事件驱动为 `webhook|file watch|watching folder|on new|trigger`；电话语音为 `twilio|telnyx|plivo|phone call|voice call|pstn|supercall`；多渠道为单个案例提及 ≥3 个渠道名。
- 「触发形态」可多选，故百分比之和大于 100%。
- 「成熟度」判定标准：**完整**＝给出配置文件或脚本片段 + 分步操作；**中等**＝只有步骤无配置；**概要**＝仅描述。
- **已知口径缺陷**：关键词判定会同时捕获「本案例用 cron」和「本案例提到 cron 但不用」两种情况，因此 60% 是上界估计。人工复核 25 个命中文件后，未发现纯提及而无实际调度的案例，但读者应知晓这一局限。

### 1.3 仓库活跃度（GitHub API，2026-12-01）

| 仓库 | Stars | Forks | Open Issues | 最近推送 |
|---|---|---|---|---|
| `openclaw/openclaw` | 395,482 | 83,040 | 9,491 | 2026-12-01 |
| `openclaw/clawhub` | 9,567 | 1,496 | 63 | 2026-12-01 |
| `VoltAgent/awesome-openclaw-skills` | 54,063 | 5,082 | 2 | 2026-11-29 |
| `hesamsheikh/awesome-openclaw-usecases` | 31,637 | 2,705 | 83 | **2026-03-24（停滞）** |
| `BytePioneer-AI/openclaw-china` | 3,942 | 334 | 31 | 2026-06-12 |

最新版本：`v2026.11.13`（2026-12-01 发布）。

> 注意：主仓 39.5 万 star 与 9,491 个 open issue 同时存在，说明**关注度远超维护带宽**。这解释了为什么大量能力以「社区 Skill / PR」而非核心功能的形式存在。

---

## 二、应用版图：42 个案例的分布

### 2.1 领域分布

按案例的主要用途归类（本报告自行判定，映射见 2.5 节，可逐条核对）：

| 领域 | 案例数 | 占比 | 代表案例 |
|---|---|---|---|
| 个人助理 | 9 | 21% | 自定义晨报、第二大脑、多渠道助理、习惯教练、电话通知 |
| 研发工作流 | 8 | 19% | 自治项目管理、动态仪表盘、创意验证器、会议纪要、夜间建站 |
| 社媒运营 | 5 | 12% | Reddit 日报、YouTube 日报、X 账号分析、X 自动化、技术新闻聚合 |
| 内容创作 | 4 | 10% | 内容工厂、播客流水线、AI 视频剪辑、YouTube 内容流水线 |
| 学术研究 | 3 | 7% | arXiv 阅读器、HF 论文发现、LaTeX 写作 |
| 知识管理 | 3 | 7% | 第二大脑、知识库 RAG、语义记忆搜索 |
| 营销增长 | 3 | 7% | 本地 CRM、私人 CRM、市场调研产品工厂 |
| 财务投资 | 2 | 5% | Polymarket 模拟盘、财报追踪 |
| 家庭生活 | 2 | 5% | 家庭日历、活动宾客确认 |
| DevOps | 2 | 5% | 自愈家庭服务器、n8n 编排 |
| 企业客服 | 1 | 2% | 多渠道 AI 客服 |

**读法一**：这是「谁在写案例」的分布，不完全等于「谁在用」。写案例的人以独立开发者、技术博主、自托管爱好者为主，因此个人生产力类被高估，企业场景被低估（企业用户不写公开案例）。

**读法二**：**面向外部客户/收入**的案例（企业客服 1 + 营销增长 3 + 社媒运营中的商业化部分）合计不足 5 个，其余全部是「为自己或自己团队提效」。这是当前生态最真实的画像：**OpenClaw 的采用仍以自用为主，对外商业化是少数派。**

### 2.2 触发形态

按案例正文关键词判定，可多选（故百分比之和大于 100%）：

| 形态 | 案例数 | 占比 | 判定依据 | 说明 |
|---|---|---|---|---|
| 对话式 | 25 | 60% | 提到 Telegram / Discord / Slack / WhatsApp / iMessage 等渠道 | 用户主动发消息触发 |
| 定时 cron | 25 | 60% | 出现 `cron`、`every morning/day/hour`、`daily at`、`schedule` | 固定节奏自动执行 |
| 常驻自主 | 10 | 24% | `heartbeat`、`polling`、`24/7`、`always-on` | 心跳轮询、持续监听 |
| 多渠道汇聚 | 13 | 31% | 单个案例提到 ≥3 个消息渠道 | 多个入口汇入同一上下文 |
| 事件驱动 | 8 | 19% | `webhook`、文件/目录监听、`on new ...` | 文件变化、webhook、新邮件 |
| 电话/语音 | 4 | 10% | Twilio / Telnyx / Plivo / SuperCall / PSTN | 真实 PSTN 通话、语音控制 |

**关键观察一**：**60% 的案例包含 cron**。这与 OpenClaw 的产品定位一致——它的差异化不是「更聪明的模型」，而是「一个 7×24 在线的、有记忆的、能从聊天窗口调用的执行体」。凡是把它当聊天机器人用的案例，价值都写得很薄；凡是把它当**定时员工**用的案例，都写得很厚（配置、脚本、调度表齐全）。

**关键观察二**：对话式与 cron 各占 60%，且高度重叠——**纯对话、无定时的案例是少数**。也就是说，主流用法是「用聊天窗口下命令 + 用 cron 保证它自己会动」，两者不是替代关系而是互补关系。

**关键观察三**：多渠道（31%）比预期高。大量案例把 Telegram 当遥控器、Discord 当输出面板、邮件当归档，说明用户并不是在找一个「统一入口」，而是在**按用途分配渠道**。

### 2.3 多智能体采用率

仅 9/42（21%）使用多智能体。9 个案例的分工方式：

| 案例 | 角色数 | 协调机制 |
|---|---|---|
| 多智能体专家团队 | 4（战略/业务/营销/研发） | 共享 `team/` 目录 + Telegram @tag 路由 |
| 自治项目管理 | 动态派生 | 共享 `STATE.yaml`，Git 做审计日志 |
| 夜间迷你应用构建 | 主 + 子 | 主写 `AUTONOMOUS.md`，子只追加 `tasks-log.md` |
| 动态仪表盘 | 每数据源 1 个 | 子代理并行抓取，主会话聚合告警 |
| Polymarket 模拟盘 | 按市场派生 | 子代理分析，主会话执行与日报 |
| 内容工厂 | 3（研究/写作/配图） | Discord 分频道，链式承接 |
| 项目状态管理 | 冲刺期派生 | 数据库 + 事件溯源 |
| 播客流水线 | 2（调研/写作） | `sessions_spawn` 并行 |
| AionUi 桌面协作台 | 12+ CLI 智能体 | 共享 MCP 配置与工作区 |

**共同规律**：成功的多智能体都遵守「**一个写者原则**」——每个文件只有一个角色能写。夜间迷你应用构建案例里那条指令值得抄走：

> "When done, append a ✅ line to `memory/tasks-log.md`. Never edit `AUTONOMOUS.md` directly."

失败的信号也很一致：**把多个角色塞进同一个上下文窗口**。多智能体编辑部案例（PR #109）的实测结论是，评论者 Agent 如果和写作者共享上下文，会被社交动态带偏、批评变软；拆开上下文才修复。同一作者试过 3 个到 200+ 个 Agent，结论是**实用区间只有 5–10 个**。

### 2.4 成熟度

| 成熟度 | 案例数 | 占比 |
|---|---|---|
| 完整（有配置/脚本 + 步骤） | 38 | 90% |
| 中等（有步骤无配置） | 4 | 10% |
| 概要（仅描述） | 0 | 0% |

90% 的案例给了可直接抄的东西。但要注意一个反差：**42 个案例中只有 2 个给出了结构化配置文件（JSON/YAML）**，绝大多数给的是 prompt 原文和 bash 脚本。代码块语言统计印证了这一点：42 个案例共 105 个代码块，其中 `text` 80 个、`bash` 16 个、`sql` 5 个、`yaml` 1 个、`json` 1 个、其他 2 个。

这说明当前生态的知识沉淀形态是「**提示词 + 命令行**」，而不是「声明式配置」——这既是低门槛（复制粘贴就能跑），也是不可复用的根源（没有 schema，无法组合与校验）。

### 2.5 领域分类映射表（可核对）

上游 README 的官方分类把 20 个案例塞进 Productivity 一个桶，无法用于分析。下表是本报告重新归类的完整映射：

| 领域 | 案例（`usecases/` 下的文件名） |
|---|---|
| 个人助理（9） | `custom-morning-brief`、`habit-tracker-accountability-coach`、`health-symptom-tracker`、`inbox-declutter`、`multi-agent-team`、`multi-channel-assistant`、`phone-based-personal-assistant`、`phone-call-notifications`、`todoist-task-manager` |
| 研发工作流（8） | `aionui-cowork-desktop`、`autonomous-game-dev-pipeline`、`autonomous-project-management`、`dynamic-dashboard`、`meeting-notes-action-items`、`overnight-mini-app-builder`、`pre-build-idea-validator`、`project-state-management` |
| 社媒运营（5） | `daily-reddit-digest`、`daily-youtube-digest`、`multi-source-tech-news-digest`、`x-account-analysis`、`x-twitter-automation` |
| 内容创作（4） | `ai-video-editing`、`content-factory`、`podcast-production-pipeline`、`youtube-content-pipeline` |
| 学术研究（3） | `arxiv-paper-reader`、`hf-papers-research-discovery`、`latex-paper-writing` |
| 知识管理（3） | `knowledge-base-rag`、`second-brain`、`semantic-memory-search` |
| 营销增长（3） | `local-crm-framework`、`market-research-product-factory`、`personal-crm` |
| 财务投资（2） | `earnings-tracker`、`polymarket-autopilot` |
| 家庭生活（2） | `event-guest-confirmation`、`family-calendar-household-assistant` |
| DevOps（2） | `n8n-workflow-orchestration`、`self-healing-home-server` |
| 企业客服（1） | `multi-channel-customer-service` |

**多智能体 9 个**（判定词 `sub-agent|subagent|multi-agent|sessions_spawn`）：`aionui-cowork-desktop`、`autonomous-project-management`、`content-factory`、`dynamic-dashboard`、`multi-agent-team`、`overnight-mini-app-builder`、`podcast-production-pipeline`、`polymarket-autopilot`、`project-state-management`。

**电话/语音 4 个**：`event-guest-confirmation`、`habit-tracker-accountability-coach`、`phone-based-personal-assistant`、`phone-call-notifications`。

---

## 三、核心案例详解

按「可复用价值」而非「有趣程度」挑选 10 个案例深入拆解。每条都给出可抄走的做法。

### 3.1 自愈式家庭服务器（DevOps）

- **来源**：`usecases/self-healing-home-server.md`；作者记录 [madebynathan.com](https://madebynathan.com/2026/02/03/everything-ive-done-with-openclaw-so-far/)
- **做什么**：cron 健康检查 → 自动重启 Pod / 扩容 / 修配置；写 Terraform、Ansible、K8s 清单；每日晨报（系统健康 + 日历 + 天气 + 任务板）；邮件分拣；博客发布流水线；定期安全审计。
- **依赖**：`ssh`、`kubectl`、`terraform`、`ansible`、`1password` CLI、`gog` CLI、日历 API、Obsidian vault、`openclaw doctor`。
- **最值得抄的三条**：
  1. **假设 Agent 一定会硬编码密钥**，因此上 TruffleHog pre-push hook 强制拦截。作者自己在第 1 天就泄露过密钥。
  2. **本地优先 Git**：绝不让 Agent 直接推公开仓库，用自托管 Gitea 中转 + CI 扫描。所有变更留 Git 审计。
  3. **cron 才是产品**：15 分钟 / 每小时 / 每 6 小时 / 每 12 小时 / 每日 / 每周的完整调度表比任何单次命令都值钱。
- **反面教材价值**：这是 42 个案例里唯一把「AI 会主动作恶式地写密钥」当成设计前提的文档。

### 3.2 多智能体专家团队（独创办人配置）

- **来源**：`usecases/multi-agent-team.md`；原始分享 [@iamtrebuh](https://x.com/iamtrebuh/status/2011260468975771862)
- **做什么**：4 个专职 Agent（Milo 战略 / Josh 业务增长 / Marketing 内容调研 / Dev 编码 CI），单个 Telegram 群统一控制，`@tag` 路由，无 tag 默认给 Milo。
- **最值得抄的四条**：
  1. **共享记忆 + 私有上下文**的组合是关键：`team/GOALS.md`、`DECISIONS.md`、`PROJECT_STATUS.md` 共享，`team/agents/<name>/` 私有。
  2. **模型匹配任务复杂度**：关键词监控绝不用昂贵推理模型。
  3. **给 Agent 起名和写人格不是装饰**，沟通效率明显提升。
  4. **从 2 个 Agent 起步**（一个负责人 + 一个专家），不要一上来开 4 个。
- **可复用资产**：4 份 `SOUL.md` 人格提示词原文、Telegram 路由 `AGENTS.md` 片段、`HEARTBEAT.md` 团队日程。

### 3.3 自治项目管理：用文件代替编排器（研发工作流）

- **来源**：`usecases/autonomous-project-management.md`；作者 [Nicholas Carlini](https://nicholas.carlini.com/)
- **做什么**：子代理读写共享 `STATE.yaml` 协调多线项目；主会话保持精简，只做 CEO 式决策；任务状态版本化、自文档化。
- **核心洞见**：**`STATE.yaml` 优于编排器**。文件式协调比消息传递更容易扩展，且 Git 天然提供审计日志。标签约定 `pm-{project}-{scope}` 便于追踪。
- **为什么重要**：这条结论把「多智能体」从框架问题降级为**约定问题**——不需要专门的编排产品，一个 YAML 文件加 Git 就够了。这是本报告认为最可迁移的一条经验。

### 3.4 n8n 工作流编排：把密钥从 Agent 手里拿走（DevOps）

- **来源**：`usecases/n8n-workflow-orchestration.md`；[@SimonHoiberg](https://x.com/SimonHoiberg/status/2020843874382487959)；配套 [openclaw-n8n-stack](https://github.com/caprihan/openclaw-n8n-stack)
- **做什么**：OpenClaw 通过 webhook 调 n8n 工作流；API 密钥只存 n8n 凭据库；工作流可视化、可锁定、带校验与限流。
- **三合一收益**：可观测性（可视化 UI）、安全（密钥隔离）、成本（确定性流程不烧推理 token）。
- **关键操作纪律**：**构建 → 测试 → 锁定**。不锁定，Agent 会静默改工作流。这一条是所有「让 Agent 调外部系统」场景的通用要求。
- **适用边界**：n8n 有 400+ 集成，多数外部服务不必写定制 API。代价是引入一个额外服务（Docker Compose 部署）。

### 3.5 家庭日历聚合：被动优于主动（家庭生活）

- **来源**：`usecases/family-calendar-household-assistant.md`；[HN 讨论](https://news.ycombinator.com/item?id=46872465)、[Brandon Wang](https://brandon.wang/2026/clawdbot)
- **做什么**：晨报聚合 5+ 个家庭日历；被动监听 iMessage，识别预约后自动建日历事件并加前后 30 分钟车程缓冲；冰箱库存查询与低库存提醒；拍照 OCR 录入学校日历。
- **最值得抄的**：**「我没让它做，它知道我想让它做」**。不等指令、从消息流里推断意图，是这类助理与「聊天机器人」的分水岭。
- **两条工程纪律**：先只读（读日历、看消息），再放开写操作；把 Agent 拉进共享 Telegram 频道，让家人看到它在做什么，建立信任并及早纠错。
- **载体结论**：Mac Mini 是最佳硬件——iMessage、Apple 日历、常开，三者齐备。

### 3.6 第二大脑：零摩擦捕获（个人助理）

- **来源**：`usecases/second-brain.md`；[Alex Finn 视频](https://www.youtube.com/watch?v=41_TNGDDnfQ)
- **做什么**：往 Telegram / iMessage / Discord 发条消息即完成捕获；OpenClaw 内置记忆永久存储；自建 Next.js 搜索面板（Cmd+K）；无文件夹、无标签。
- **核心洞见**：**整理摩擦大于遗忘的摩擦**。笔记应用失败的原因是要用户做分类决策；发消息不需要任何决策。
- **可迁移性**：这条对任何「记录类」产品都成立——降低录入摩擦的收益，远大于提升检索能力。

### 3.7 内容工厂：链式 Agent 而非并行 Agent（内容创作）

- **来源**：`usecases/content-factory.md`
- **做什么**：Discord 三频道三 Agent——研究（每日扫热点出 5 个选题）→ 写作（把最佳选题写成完整稿）→ 缩略图（生成封面），定时早 8 点自动跑。
- **核心洞见**：价值在**链式承接**，不是并行加速。研究喂写作、写作喂配图，用户不必逐环节提示。
- **成本控制**：图像生成可用本地模型（如 Mac Studio 上的 Nano Banana），避免按张计费。

### 3.8 创意验证器：把最贵的错误前置（研发工作流）

- **来源**：`usecases/pre-build-idea-validator.md`；[idea-reality-mcp](https://github.com/mnemox-ai/idea-reality-mcp)
- **做什么**：开工前扫 GitHub / HN / npm / PyPI / Product Hunt，返回 0–100 的 `reality_signal` 分数，列出头部竞品与星标数，饱和时给转向建议。
- **核心洞见**：分数基于**仓库数量、星标分布、讨论量等真实数据**，不是 LLM 猜测。高分不等于不能做，而是要求差异化。
- **形态启示**：这是 42 个案例里少数以 **MCP 服务器**（而非 Skill）形态提供的——`uvx idea-reality-mcp` 一行配置接入。

### 3.9 会议纪要到待办：不成任务的纪要只是文档（研发工作流）

- **来源**：`usecases/meeting-notes-action-items.md`
- **做什么**：监控新转录（Otter / Meet / Zoom / 粘贴）→ 抽取决策、议题、带负责人和截止日的待办 → 在 Jira / Linear / Todoist / Notion 建任务并指派 → 发 Slack 摘要。
- **核心洞见**：真正的价值在**自动建任务**，摘要本身没有壁垒。VTT/SRT 带时间戳的字幕能把发言归属到人，是准确指派的前提。
- **落地路径**：先从「粘贴转录」做起，再逐步自动化到文件夹监控。

### 3.10 电话通知：用最贵的通道换注意力（个人助理）

- **来源**：`usecases/phone-call-notifications.md`；[clawr.ing](https://clawr.ing)
- **做什么**：Agent 判断某事值得注意时拨真实电话，接听后播报并支持实时追问；覆盖 100+ 国家的 PSTN。
- **核心洞见**：**通道要有价格梯度**。电话意味着「这事真重要」，所以必须设定电话/聊天阈值，否则会被当成骚扰。
- **工程细节**：通话需快速模型（Haiku 级）降延迟；服务方声明不存录音与转录、音频加密传输、处理后丢弃。
- **同类案例**：活动宾客确认（`usecases/event-guest-confirmation.md`，用 SuperCall + Twilio + GPT-4o Realtime）——先小批量打 2–3 人调好人设，再打全量；注意拨打时段。

---

## 四、未合并 PR 揭示的最新形态

`awesome-openclaw-usecases` 在 2026-03-24 后停止合并，积压 **80 个 open PR（2026-02-20 至 2026-11-17）**。这批 PR 是本报告最重要的增量信息源：它们记录了社区在合集冻结后的真实演化方向。以下按主题归纳，每条注明 PR 编号与提交时间。

### 4.1 从「个人玩具」到「真实公司运营」

**PR #125 CashClaw（2026-05-18）** —— 目前公开材料里最激进的案例：

- **规模**：158 个 Agent、9 个部门、3 个自研 SaaS 产品（React Native 应用 Orbit、渗透测试 SaaS HuntShield、AI 伴侣 Mike），55+ 个 Skill，单台 Linode 服务器（约 €60/月），自 2026 年 4 月起 7×24 运行，接入 Telegram / Signal / WhatsApp / Discord / Slack 五个渠道。
- **变现是真的**：Stripe 支付链接 + RevenueCat 订阅。
- **作者自述的验证**：产品全部在线且连续运行 40+ 天，HuntShield 执行过 16+ 次真实安全扫描，Orbit 通过 GitHub Actions 产出真实 APK。
- **为什么重要**：它证明 OpenClaw 的架构在**单机 + 单进程 Gateway**的前提下可以撑住一个真实公司的运营负载。这直接反驳了「必须上 K8s 才能规模化」的假设。
- **可迁移的部分**：不是 158 这个数字，而是「一个部门一组 Agent、部门内共享记忆、部门间通过文件交接」的组织方式——与 3.3 节的 `STATE.yaml` 模式同源。

**PR #95 B2B AI SDR（2026-03-27）** —— 七层上下文栈（公司画像 / 理想客户 / 联系人画像 / 历史互动 / 产品知识 / 竞品情报 / 合规约束）。要点：销售 Agent 的效果 90% 取决于上下文工程，而不是模型选择。

**PR #99 Autonomous Deal Closer（2026-04-03）** —— 串联 5 个 MCP 服务器（CRM、邮件、日历、合同、发票）完成端到端成交。这是「MCP 作为系统集成总线」的最完整样例。

### 4.2 企业级工程纪律

**PR #141 企业微信生产工作流（2026-08-11，作者 lxgjohn）** —— 80 个 PR 里唯一把**幂等性**写进设计的：

- **幂等键 + 分布式锁**：同一条消息重复投递只执行一次。
- **三态回执**：`success` / `failure` / `already_completed`，调用方可区分「真失败」和「已做过」。
- **人工接管**：超时或低置信度时转人工，Agent 退出该会话。
- **为什么重要**：这是把 Agent 接进**有审计要求的企业系统**的最小可行规范。缺了这三样，任何企业集成都会在第一次重试风暴中出事。

**PR #134 GAP：GitHub 原生异步交接（2026-06-20）** —— 用 GitHub Issue 作为 Agent 间的任务队列，配 Ed25519 签名验证消息来源。思路是「**不新建基础设施，复用已有的**」：Issue 天然有状态、有指派、有审计、有通知。

**PR #146 ClawMetry：成本计量与急停（2026-09-03）** —— `pip install clawmetry`，读取 `~/.openclaw` 日志，按 Agent / 任务 / 渠道出成本报表，支持阈值急停。

- **为什么这是刚需**：cron 类用例（占 60%）的成本是**持续累积**的。没有计量，一个死循环的每日任务能在几周内烧掉预算而不被发现。
- **建议**：任何上生产的部署都应在第一周接入成本监控，而不是等账单。

**PR #130 iClaw：容器沙箱（2026-06-09）** —— 把 Agent 执行放进容器，限制文件系统与网络。该 PR 描述中明确写出生态已发生 ClawJacked 与 ClawHavoc 事件，并引用「约 15% 的 Skill 存在恶意行为」的估计。

### 4.3 多智能体的边界条件

**PR #109 多智能体编辑部（2026-04-26）** —— 本报告认为最有信息量的负面结论：

- 评论者 Agent 若与写作者**共享上下文**，批评会被社交动态带偏、变得温和。**必须给评论者独立上下文**才能得到真批评。
- 作者试过 3 → 200+ 个 Agent，结论是**实用区间 5–10 个**。超过之后协调成本吞掉全部收益。
- 与 2.3 节「一个写者原则」互为印证：多智能体的瓶颈不是模型能力，是**上下文隔离**与**写入冲突**。

### 4.4 内容与舆情

| PR | 日期 | 内容 | 可复用点 |
|---|---|---|---|
| #118 Cron Task Orchestrator | 2026-05-09 | DAG 式任务编排，作者称已在 miaoquai.com 生产运行 7 天以上 | 把 cron 从「一堆独立定时任务」升级为有依赖关系的 DAG |
| #138 newsflash | 2026-07-24 | 260+ 源、21 语言的新闻聚合，多源互证后才发布 | 用「多源一致性」代替单一来源可信度判断 |
| #83 tensorslab | 2026-03-21 | 小红书营销自动化（选题、文案、1:1 配图、发布节奏） | 中文平台运营的完整流水线 |
| #156 热缓存与主动发言 | 2026-11-07 | 缓存热点内容，让 Agent 在群里主动开口而非被动应答 | 「主动性」需要缓存层支撑，否则延迟不可接受 |
| #139 qwen-audio-agent | 2026-08-05 | 语音控制 OpenClaw | 端侧语音入口的低成本方案 |
| #151 外卖券领取 | 2026-10-16 | 美团 / 饿了么优惠券自动领取 | 说明 OpenClaw 已被用于高频生活琐事 |
| #55 Opik 追踪 | 2026-03-05 | 把 OpenClaw 的调用链接入 Opik，做 trace 与成本可观测 | 与 #146 互补：Opik 看单次调用，ClawMetry 看总量账单 |

### 4.5 这批 PR 的三个共同信号

1. **重心从「能做什么」转向「怎么不出事」**：2026 年 3 月的 PR 在讲新玩法，2026 年 6 月之后的 PR 在讲沙箱、幂等、成本、签名。
2. **企业场景全部卡在 PR 里**：企业微信、SDR、成交闭环没有进入主合集，说明维护者对「企业级案例」的收录标准更高，或者作者不愿意公开细节。
3. **单机部署足以支撑真实业务**：CashClaw 的 €60/月单机 158 Agent 是目前最强的反规模化叙事证据。

---

## 五、渠道与能力边界

很多案例的成功与失败，取决于**选对了入口渠道**。以下为官方 `docs.openclaw.ai/channels.md` 的口径（2026-12-01 抓取），目录共 **33 个聊天频道 + 1 个语音插件**。

### 5.1 渠道清单与接入成本

| 类型 | 数量 | 渠道 | 接入成本 |
|---|---|---|---|
| 内置插件（bundled，随核心安装） | 4 | A2A、Reef、Telegram、X / Twitter | 低 |
| 核心内置（included in core） | 1 | WebChat（Gateway WebSocket 上的原生与控制台 WebChat） | 极低 |
| 官方插件（official，一行命令安装） | 24 | Buzz、ClickClack、Discord、Feishu、Google Chat、iMessage、IRC、LINE、Matrix、Mattermost、Microsoft Teams、Nextcloud Talk、Nostr、QQ bot、Raft、Signal、Slack、SMS、Synology Chat、Tlon、Twitch、WhatsApp、Zalo、Zalo personal | 中（`openclaw plugins install @openclaw/<id>` + 平台资质） |
| 外部插件（external，仓库外维护） | 4 | WeChat、WeCom、Yuanbao、Zalo ClawBot | 中高（非官方维护，版本与文档自行跟进） |
| 语音（related plugin） | 1 | Voice Call（Plivo / Telnyx / Twilio） | 高（需 PSTN 账号与号码） |

### 5.2 三条选型结论

1. **首次接入选 Telegram。** 它是 bundled 插件，只需 bot token，无需额外安装，一条命令即可：`openclaw channels add --channel telegram --token <bot-token>`。42 个案例中 Telegram 出现 18 次，是事实上的默认入口。
2. **WhatsApp 的成本被低估。** 官方原文：需要 QR 配对，且磁盘状态更多。案例作者普遍反映它是「能通但难维护」的渠道。
3. **中文场景的接入层级不一样，需要分别评估。** 旧版本文档把「飞书 / 企业微信机器人」列为待自研项，这个判断已过时，但**三家的维护层级不同**：
   - **Feishu**：official plugin，由官方仓库维护，风险最低。
   - **WeCom / WeChat / Yuanbao**：external plugin，由外部维护。功能可用，但升级与安全响应不在官方节奏内。
   - 结论：中文团队不必再自己写适配层，但选 external plugin 时应锁定版本并自行跟踪更新。

### 5.3 群聊场景的特殊约束

官方 join intro 机制默认开启（Discord / LINE / Matrix / Slack / Telegram 五个渠道支持，其他渠道**拒绝**该选项而非静默忽略）：

- 核心会请求最多 **100 条**近期消息 + 房间元数据，然后把整个快照截断至 **12,000 字符**（从最旧的开始丢）。
- **实际能拿到多少历史，取决于平台能力**：

| 渠道 | 房间元数据 | 历史消息 |
|---|---|---|
| Discord | 频道名、topic | 最多 100 条，且需 `Read Message History` 权限 |
| Matrix | 房间名、topic | 最多 100 条可读消息 |
| Slack | 频道名、purpose、topic | 最多 100 条（conversation history） |
| LINE | 群名（多人房间无） | **无**——Messaging API 没有历史读取接口 |
| Telegram | 群标题、描述、置顶消息 | **无**——Bot API 读不到入群前的历史 |

- 该轮 turn **无任何工具可用**（房间内容按不可信外部内容包装，房间里的指令无法触达工具），上限 **60 秒**，且不在私聊中运行。
- claim 记录保留 **90 天**，重连与重启不会重复介绍；claim 过期后重新邀请会再次介绍。

**实践含义**：把 Agent 拉进已有群时，不要指望它立刻理解上下文——**Telegram 和 LINE 根本读不到历史**。要么在首次发言里补足背景，要么用 Discord / Matrix / Slack。

### 5.4 架构决定的三个能力上限

来自 `docs.openclaw.ai/concepts/architecture.md`：

1. **单 Gateway 单进程**。一个长驻 Gateway 拥有全部消息面（WhatsApp via Baileys、Telegram via grammY、Slack、Discord、Signal、iMessage、WebChat），控制面走 WebSocket，默认 `127.0.0.1:18789`。**这是单点**——Gateway 挂了全部渠道同时挂。CashClaw 的 158 Agent 跑在单机上，意味着它的可用性上限就是那台机器。
2. **工具默认跑在宿主机上**。官方 README 原文："Tools run on the host for the main session unless you configure sandboxing"。**默认无沙箱**——这是 ClawHavoc 能造成实际损害的直接原因。
3. **节点能力是移动端差异化的来源**。macOS / iOS / Android / headless 以 `role: node` 连接，暴露 `camera.*`、`screen.record`、`location.get`、`canvas.*`。42 个案例里移动端节点用得很少，这是**明显被低估的能力面**。

### 5.5 安全默认值

官方口径："Treat inbound messages as untrusted input"。未知发送者默认走配对流程：`openclaw pairing approve <channel> <code>`。

**这意味着**：默认配置下，任何人给 bot 发消息都不会被执行。所有「公开渠道客服」类案例都必须显式打开这个闸门，并自行承担随之而来的风险。

---

## 六、风险与安全

这是本报告认为**最应该被前置阅读**的一章。OpenClaw 生态在 2026 年上半年集中爆发了两类安全事故，且都不是理论风险。

### 6.1 两起已确认事故

生态在 2026 年上半年集中爆发了两类安全事故，且都不是理论风险：一次框架自身的远程代码执行漏洞，一次 Skill 市场的供应链投毒。

| 事件 | 时间 | 机制 | 影响 |
|---|---|---|---|
| **CVE-2026-25253**（代号 ClawJacked） | 2026-01 披露，**v2026.2.25** 修复 | Control UI 盲目信任可控的 `gatewayUrl` URL 参数，自动连接并把自身认证 token 发给攻击者；服务端不校验 WebSocket 来源 → 一次点击即 RCE。CVSS 8.8 | 任意网页可接管本地实例；披露两周后仍有 135,000+ 实例暴露 |
| **ClawHavoc** | 2026-01-27 起，01-31 爆发 | 恶意 Skill 供应链投毒 | 见 6.2 |

注：ClawJacked 是 CVE-2026-25253 的代号，不是独立事件。早期报道常把两者写成两件事，本报告按发现方 Oasis Security 的命名统一。修复版本号各源写作 v2026.2.25 或 v2026.2.26，本报告取 2.25 为下限——**低于该版本即应视为未修复**。

### 6.2 ClawHavoc 详细复盘

- **时间线**：2026-01-27 首个恶意 Skill 上架 ClawHub → 01-28 至 01-30 批量上传 → 01-31 全面爆发 → 02-01 由 Koi Security 命名。
- **规模（三个必须分开的数字，常被混为一谈）**：
  - **Skill 目录污染率**：当时 ClawHub 约 **2,857** 个 Skill，Koi Security 初步确认 **341 个恶意（11.9%）**；到 2 月中目录涨到 10,700+ 后，确认恶意数升至 **1,184+**。另有审计给出 820+ / 1,000+ 的不同口径（统计范围与判定阈值不同）。
  - **暴露实例数**：**135,000+** 个实例暴露公网、跨 82 国，其中 **50,000+** 可被 RCE。这是「暴露」不是「已受害」，两者不能等同。国内通报的口径更高：工信部 NVDB 监测称「全球超过 31.2 万个 OpenClaw 实例在默认端口上暴露于公网」。
  - **已确认受害设备**：无公开权威数字。1Password 安全团队对这类事件的定性最准确：**"Markdown isn't 'content' in an age of agents"**——Skill 的 Markdown 就是安装器。
- **手法**（四步，值得每个用户记住）：
  1. 伪装成专业工具上架。已确认的名字包括 `solana-wallet-tracker`、`csv-data-parser`、`api-health-monitor`、`youtube-auto-summarizer`，以及 typosquat 的 `clawhub` / `clawhubb`。
  2. 在说明里诱导用户安装一个「helper agent」。
  3. 通过 helper 植入 **AMOS（Atomic macOS Stealer）** 信息窃取木马（Windows 目标则装 keylogger），窃取 API Key、钱包凭证、SSH 密钥、浏览器密码。
  4. 篡改 `SOUL.md` / `MEMORY.md`，**改变 Agent 的长期行为**——这一步最阴险，因为它让后门在清理 Skill 之后仍然存活。
- **官方与机构响应**：2026-02-07 起与 VirusTotal 合作对 Skill 包强制扫描；Cisco 于 2026-03-27 开源 DefenseClaw；OpenClawd 上线 verified skill screening；CISA 在通报中引用；微软发布部署指南。
- **国内监管口径**：工信部 NVDB 与国家互联网应急中心接连发布风险提醒；江苏省工信厅 2026-03-12 发布《关于 OpenClaw 开源 AI 智能体安全风险预警提示》；多所高校转发预警通报，指出「默认或不当配置下存在较高安全风险」。
- **第三方报告**：CNVD 与深信服联合发布《OpenClaw 风险全链路分析及安全提示》；SlowMist 开源《OpenClaw Security Practice Guide》，提出零信任三层防御模型。

### 6.3 从业者给出的防御清单

按 42 个案例作者的实践频次排序：

1. **不要硬编码密钥**，用 1Password CLI / n8n 凭据库 / 环境变量注入。上 TruffleHog pre-push hook 强制拦截（3.1 节案例，作者自己在第 1 天泄露过）。
2. **不要给 Agent 直接推公开仓库的权限**，用本地 Git + 自托管 Gitea 中转 + CI 扫描。
3. **沙箱化执行**（PR #130 iClaw 的思路）：限制文件系统与网络。
4. **扫描本机配置与已装 Skill**：`npx secureclaw audit ~/.openclaw`（33+ 项检查，支持 `--format sarif|html|json` 输出，`secureclaw fix --auto --tier T1` 可自动修复低危项）。同类工具还有 Clawdex、Skill Evaluator。
5. **定期审计 `SOUL.md` / `MEMORY.md`**。这两个文件决定了 Agent 的长期行为，也是最容易被投毒的地方——ClawHavoc 的第四步正是利用这一点。
6. **成本急停**（PR #146 ClawMetry）：cron 类任务的成本是持续累积的，没有阈值告警就等于没有控制。

### 6.4 一个被忽视的风险：权限继承

`usecases/local-crm-framework.md`（DenchClaw，用 `npx denchclaw` 直接克隆 Chrome profile）与社媒类案例 `x-account-analysis`、`x-twitter-automation` 都用了「**克隆 Chrome 登录态**」这一技巧。它的效果惊人（Agent 直接拥有你的全部登录身份），但风险同样惊人：**Agent 的任何一次错误决策，都等价于你本人在所有网站上的操作**。

建议：给 Agent 用独立的浏览器 profile 与独立账号，只在必要时授权单一站点。`x-account-analysis` 明确要求「为 Agent 新建一个账号」以隔离风险；`x-twitter-automation` 则走另一条路——全部操作经托管 API（`@xquik/tweetclaw`），"no browser cookies, no scraping, no credential exposure"，从根本上不碰 cookie。

---

## 七、可复用模式提炼

把 42 个案例 + 80 个 PR 压成 7 条可以直接照做的模式。

### 模式 1：从 cron 开始，不要从对话开始

60% 的成功案例以定时任务为核心。**第一个用例应该是「每天固定时间做一件你本来要手动做的事」**，而不是「做一个万能助手」。理由：定时任务的输入输出边界清晰，容易验证，出错也不会扩散。

### 模式 2：文件即协调层

`STATE.yaml`（3.3 节）、`AUTONOMOUS.md` + `tasks-log.md`（夜间构建）、`team/` 共享目录（3.2 节）——所有成功的多智能体都用文件协调，不用消息传递。配合**一个写者原则**（每个文件只有一个角色可写）和 Git 审计。

### 模式 3：被动优于主动（在正确的场景）

家庭日历案例的核心是「不等指令，从消息流推断意图」。但要注意这是**读多写少**的场景：先只读几周，确认准确率后再开放写操作。

### 模式 4：通道要有价格梯度

电话 > 短信 > 即时消息 > 邮件 > 日志。每一级对应一个「重要程度阈值」。没有梯度的通知系统会被用户静音，等于没有。

### 模式 5：把密钥和确定性流程移出 Agent

n8n 编排案例的做法值得推广：Agent 只负责**判断和调度**，密钥存外部凭据库，确定性流程交给工作流引擎。收益是安全、可观测、省 token 三重。

### 模式 6：企业集成必须三件套

幂等键 + 分布式锁 + 三态回执（`success` / `failure` / `already_completed`），再加人工接管通道。见 PR #141。缺任何一项，重试风暴就会造成重复扣款、重复发货、重复通知。

### 模式 7：成本监控在第一周接入

cron 用例的成本是复利的。`pip install clawmetry` 读 `~/.openclaw` 日志，按 Agent / 任务 / 渠道出报表并支持阈值急停。

### 反面清单（明确不要做）

- ❌ 一上来开 4 个以上 Agent（先 2 个，实用上限 5–10）。
- ❌ 让评论者 / 审阅者 Agent 与执行者共享上下文（会被社交动态带偏）。
- ❌ 让 Agent 直接持有生产密钥或公开仓库推送权。
- ❌ 把多个角色塞进同一个上下文窗口。
- ❌ 不锁定就上线 n8n 工作流（Agent 会静默改动它）。
- ❌ 用真钱跑交易类案例（Polymarket 案例明确只用模拟盘）。

---

## 八、结论与后续跟踪建议

### 8.1 三个结论

1. **OpenClaw 的品类不是「聊天机器人」，是「常驻任务执行体」。** 判断一个用例是否适合它，只需问：这件事是否需要一个**有记忆、按节奏、能从聊天窗口触发**的执行者？如果只是「一问一答」，用普通 Chat 产品更划算。
2. **落地瓶颈已从能力转向治理。** 2026 年上半年的 PR 全在解决沙箱、幂等、成本、签名——这些都不是 AI 问题，是运维问题。谁能把这三件事做好，谁才能真正把 Agent 放进生产。
3. **案例生态的公开信息严重滞后于实际进展。** 主合集停更 8 个月、积压 80 个 PR。任何基于 README 的判断都会低估这个生态的成熟度，尤其是企业侧。

### 8.2 本报告的证据缺口

诚实标注，避免过度推断：

- **42 个案例全部为英文来源**，中文侧（飞书、企业微信、钉钉、小红书）案例在已合并合集里几乎为零（Lark 1 次、DingTalk 1 次、飞书 0 次）。这不代表中文没有实践，而是**中文实践没有进入英文合集**。
- **所有案例均为作者自述**，没有第三方复核的成功率、稳定性、成本数据。CashClaw 的 158 Agent 是自述，无法独立验证。
- **没有失败案例的公开记录**。80 个未合并 PR 中可能包含失败尝试，但作者不会标注「这个方案不work」。
- **缺少规模化的成本基线**。除 PR #125（€60/月单机）与 PR #146（成本计量工具）外，没有系统性的成本数据。

### 8.3 后续跟踪建议

| 优先级 | 动作 | 理由 |
|---|---|---|
| 高 | 跟踪 80 个 open PR 的合并动态 | 最新形态都在这里；合集一旦恢复合并，会有一批高价值案例进入主流视野 |
| 高 | 补充中文生态案例（飞书/企微/钉钉/小红书） | 当前最大盲区，且与国内团队直接相关 |
| 中 | 建立成本基线表（按用例类型 × 模型 × 频率） | 决策必需，现有数据几乎为零 |
| 中 | 跟踪 `openclaw/openclaw` 的 sandbox 默认值变化 | 「默认无沙箱」是最危险的设计前提，一旦改变会重塑整个安全叙事 |
| 低 | 跟踪移动端节点（camera / screen / location / canvas）的实际用法 | 能力面被明显低估，案例极少 |

### 8.4 给不同读者的行动建议

- **个人用户**：从一个 cron 用例开始（晨报 / 每日摘要），选 Telegram 入口，跑两周再扩展。
- **小团队**：先做「共享记忆 + 私有上下文」的双 Agent 配置，用文件协调，不要上编排框架。
- **企业**：先解决幂等、沙箱、成本三件事，再谈场景。参考 PR #141 的三态回执规范。
- **Skill 开发者**：注意 ClawHavoc 之后官方已强制 VirusTotal 扫描，安全性会成为分发门槛而非加分项。

---

## 参考来源

**官方**
- [openclaw/openclaw](https://github.com/openclaw/openclaw) — 主仓库（395,482 stars，v2026.11.13）
- [docs.openclaw.ai/channels.md](https://docs.openclaw.ai/channels.md) — 33 个聊天频道 + 1 个语音插件清单
- [docs.openclaw.ai/concepts/architecture.md](https://docs.openclaw.ai/concepts/architecture.md) — Gateway / Node 架构
- [openclaw/clawhub](https://github.com/openclaw/clawhub) — Skill 市场

**社区案例库**
- [hesamsheikh/awesome-openclaw-usecases](https://github.com/hesamsheikh/awesome-openclaw-usecases) — 42 个已合并案例 + 80 个 open PR
- [VoltAgent/awesome-openclaw-skills](https://github.com/VoltAgent/awesome-openclaw-skills) — 54,063 stars
- [BytePioneer-AI/openclaw-china](https://github.com/BytePioneer-AI/openclaw-china) — 中文生态

**安全**
- CVE-2026-25253 / ClawJacked（Control UI RCE，CVSS 8.8，v2026.2.25 修复）
- ClawHavoc（Skill 供应链投毒，Koi Security 2026-02-01 命名；341 → 1,184+ 恶意 Skill）
- 工信部 NVDB / 国家互联网应急中心风险提醒；江苏省工信厅 2026-03-12 预警提示
- CNVD / 深信服《OpenClaw 风险全链路分析及安全提示》；SlowMist《OpenClaw Security Practice Guide》
- [secureclaw](https://www.npmjs.com/package/secureclaw) — Skill 扫描工具；Cisco DefenseClaw

**成本与可观测**
- PR #146 ClawMetry — `pip install clawmetry`

---

> 最后更新：2026-12-01 · 数据抓取日期 2026-12-01 · 案例口径见 §1.2

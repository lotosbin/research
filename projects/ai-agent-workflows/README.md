# ai-agent-workflows — AI Agent 工作流速查库

- 研究目标：收集网络上的各种 AI Agent 使用工作流，整理成可被 Agent 直接调用的速查库
- 创建日期：2026-12-07
- 完成日期：2026-12-08
- 状态：已完成（53 条工作流，5 份 reference，1 份可执行 Skill）

## 交付形态（两件，缺一不可）

1. **Skill（主交付）**：`/Users/liubinbin/.agents/skills/agent-workflows/`
   - `SKILL.md` — 入口，含路由表与推荐话术，Agent 读完即可开始推荐
   - `references/01..05-*.md` — 五大类工作流条目库（编号 0–52，全局唯一）
   - `scripts/wf.py` — 检索脚本（list / search / show / recommend / cat），免读全文
2. **本仓研究记录**（本目录）：调研方法、来源清单、核查结论、可复现命令

## 研究问题

- 业界主流的 Agent 工作流模式有哪些？各自的适用/不适用边界在哪？
- 这些模式在具体编码工具（Claude Code / Codex 等）里怎么落地成可执行命令？
- 多 Agent 编排的协议（MCP / A2A / ACP 等）分别解决哪一层的问题？
- 深度研究与检索类 Agent 有哪些可复用的流水线范式和失败门禁？
- 工具层 / 能力加载 / 沙箱安全 / 人在回路的标准做法是什么？

## 边界

- 只收「可执行」的工作流：必须有明确步骤、判据或阈值，不收概念综述。
- 每条结论必须挂到可追溯来源（一手文档 / 源码 / 官方博客）。
- 不收需要付费或本机不可用的产品作为主推路径（可作备选提及并标注）。
- 与既有研究的分工：`multi-agent-orchestration/` 是对两篇爆款文章的逐条核查（编排实现细节）；本项目是**跨来源的通用工作流速查**，两者互补不重复。

## 验收标准

- [x] `python3 scripts/wf.py list` 能列出全部条目，退出码 0
- [x] `python3 scripts/wf.py recommend "<一个真实任务描述>"` 返回 Top-N 且相关度排序合理
- [x] `python3 scripts/wf.py show <编号>` 打印的条目含「适用 / 不适用 / 执行步骤 / 关键实现要点 / 参考」
- [x] 每条条目的「参考」可访问；失效链接已标注（2026-12-08 全量 curl 校验，27 条链接全部 200）
- [x] SKILL.md frontmatter 的 description 覆盖触发词（选工作流 / 推荐模式 / 这个任务怎么做 / agent 编排方案）
- [x] `references/` 五份文件均非空，且单文件 200 行以上（实际 278–387 行）
- [x] `bash reproduce.sh verify` 全绿（编号连续 / 字段齐全 / 链接可达 / recommend 冒烟）

## 结论摘要

**收录 53 条工作流，五类：**

| 类别 | 编号 | 条目数 | 核心内容 |
| --- | --- | --- | --- |
| 基础模式 + 上下文工程 | 0–12 | 13 | 增强型 LLM / 提示链 / 路由 / 并行化 / 编排者—执行者 / 评估者—优化者 / 自主 agent；上下文工程五件套 |
| 编码工作流 | 13–22 | 10 | plan mode / 特性清单 / 进度日志 / subagent 委派 / worktree / 验证闭环 / 规则四层 / 确定性门禁 / headless / 对照规格评审 |
| 多 agent 编排 | 23–32 | 10 | 上多 agent 的判据 / Manager / Handoff / 任务列表 / mailbox / 对抗式并行 / MCP·A2A·ACP / 人在回路 / 隔离层级 / 失败模式 |
| 调研检索 | 33–42 | 10 | 查询分解 / 规模规则 / 先宽后窄 / 迭代收敛 / 引用锚定 / LLM-as-judge / RAG 流水线 / Contextual Retrieval / 工具-数据匹配 / 可观测性 |
| 工具与技能 | 43–52 | 10 | namespacing / token 效率 / 描述当提示词 / Tool Search / 三阶段披露 / frontmatter / 沙箱 / 审批 / 验证闭环 / 防注入 |

**关键判断（本项目的核心产出）：**

1. **先做最简单的方案**（条目 0）是最重要的一条——能用单次 LLM 调用 + 检索解决的，不要建 agent。
2. **多 agent 是有代价的架构选择**（条目 23）：只有任务能真正并行、且子任务之间弱依赖时才划算。Anthropic 官方明确指出多 agent **不适合**需要共享同一上下文、agent 之间依赖很多的场景。
3. **协议分工清晰不冲突**：MCP 连工具与数据（纵向加深单 agent），A2A 连 agent（横向扩展），ACP 连编辑器与编码 agent（类比 LSP）。三者是互补关系不是竞争关系。
4. **确定性门禁 vs 非确定性指令**（条目 20）：提示词与 CLAUDE.md 是「模型大概率照做」，hooks 与 deny 规则才是「一定发生/一定不发生」。**deny 规则在所有权限模式下生效，包括 bypassPermissions**——敏感文件必须用 deny 而非 ask。
5. **工具描述是写给模型的提示词**（条目 45）：改进后 Claude Sonnet 3.5 拿下 SWE-bench Verified SOTA；用 tool-testing agent 自动改写描述可让任务完成时间降 40%。
6. **评测要立刻从小样本起步**（条目 38）：约 20 条真实查询 + 单 judge 单提示词，提示词微调可把成功率从 30% 提到 80%——效应量足够大时，几条用例就能看出来。
7. **量化阈值全部来自一手来源**，不模糊化：3–5 个 subagent、subagent 内 3+ 工具并行、10% 上下文阈值（tool search）、25,000 token 工具响应上限、1,536 字符 skill 描述上限、15,000 token subagent 描述上限、200,000 token 上下文截断线、50–100 token 上下文说明。

**踩过的坑（记录以免重犯）：**

- **subagent 长任务不可靠**：最初并行派 5 个 subagent 各写一份 reference，**全部在完成前失败**，references/ 仍为空。改为「主 agent 自己 web_fetch 抓取 + 自己写文件」后一次成功。教训：并行 subagent 适合短、独立、可验证的子任务；长文档写作不可委派。
- **web_search 工具在本机失效**（DeepSeek API 返回 402 Insufficient Balance），全程改用 `web_fetch` + `curl -sSL --retry 3`。
- **api.github.com 偶发 TLS 超时**，需重试 2–3 次；raw.githubusercontent.com 正常。
- **Anthropic 文档站做过 URL 重构**：`/engineering/introducing-contextual-retrieval` 已 404，正确路径是 `/research/contextual-retrieval`；`docs.claude.com/en/docs/claude-code/*` 与 `code.claude.com/docs/en/*` 并存，前者部分路径已迁移。**全部链接在 2026-12-08 做了 curl 全量校验**。
- **中英混合检索打分要区分 token 权重**：中文单字信息量低，早期版本让「一」「个」这类字主导了排序；改为「中文单字 0.35 权重、2-gram 与英文词满权」后推荐结果合理。
- **检索质量靠四层才算稳**：① 中文单字降权 → ② 通用功能词二元组降权（一个、可以、怎么…）→ ③ IDF 降权泛用词（agent、上下文、工作流…）→ ④ 每条补 `**关键词**` 字段（覆盖用户口头说法与条目书面语的落差，如「记住项目约定」→ 条目 19）。四层叠加后「我要做一个能自动调研并写带引用报告的 agent」的 Top-1 从条目 18 变成正确的条目 37。

## 资产

原始材料（网页快照、提取的纯文本、PDF 提取结果）见 `assets/ai-agent-workflows/`（不入库，可重新抓取）。

关键素材与对应条目：

| 素材 | 内容 | 支撑条目 |
| --- | --- | --- |
| `ma-research.txt` | Anthropic 多 agent 研究系统 | 33–38, 42 |
| `ctx-retrieval.txt` | Contextual Retrieval 全文 | 39, 40 |
| `ctx-eng.txt` | 上下文工程 | 8–11 |
| `mcp-tools.txt` | 工具写作五原则 | 43–45 |
| `toolsearch.txt` | MCP Tool Search 完整文档 | 46 |
| `skills.txt` | Claude Code Skills 文档 | 47, 48 |
| `sandboxing.txt` | Claude Code 沙箱文档 | 49 |
| `hooks.txt` | Hooks 事件全集 | 20, 51 |
| `agent-teams.txt` | Agent Teams 文档 | 24–28 |
| `subagents.txt` | Subagents 文档 | 12, 16 |
| `cc-best.txt` | Claude Code 最佳实践 | 19, 20, 50, 51 |
| `harness.txt` | 长时程 agent harness | 14, 15 |
| `codex-features.txt` / `codex-config2.txt` | Codex CLI 与配置 | 21, 50, 52 |
| `12factor.raw` | 12-Factor Agents | 23, 25 |
| `langgraph.raw` | LangGraph | 23, 30 |
| `a2a*.txt` | A2A 协议 | 29 |
| `acp-intro.md` / `acp-llms.txt` | ACP 协议 | 29 |
| `agentskills.txt` | Agent Skills 开放标准 | 47 |
| `openai-agents-guide.txt` | OpenAI《A practical guide to building agents》PDF 提取 | 23, 24, 25 |

## 产物

- [x] Skill：`/Users/liubinbin/.agents/skills/agent-workflows/`（SKILL.md + 5 份 references + wf.py）
- [x] 本 README（研究问题 / 边界 / 验收 / 结论摘要）
- [x] [sources.md](sources.md) — 来源清单与逐条核查
- [x] [reproduce.sh](reproduce.sh) — 抓取与校验的可复现命令
- [ ] `report.html`（对外发布报告，本次未做——交付物是 Skill，不需要发布页）

## 后续可做

- 把 53 条再拆一层：每条补「最小可跑示例代码」。
- 接入 `claude plugin eval` 式评测：给 20 条真实任务描述，人工核对 `wf.py recommend` 的 Top-3 是否都对。
- 补开源框架对照（LangGraph / AutoGen / CrewAI / OpenAI Agents SDK）的具体 API 映射，目前只在条目 23/30 提到 LangGraph 的能力边界。

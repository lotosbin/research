# 来源清单与核查

采集日期：2026-12-07 ~ 2026-12-08
全部链接于 2026-12-08 用 `curl -sS -o /dev/null -w '%{http_code}' -L --max-time 25` 全量校验，**27 条全部 200**（另 1 条 `https://mcp.notion.com/mcp` 是 MCP server 端点，需 OAuth 鉴权，直连返回 401 属预期，已在校验脚本中排除）。

## 一手来源

### Anthropic 官方研究 / 工程博客

| URL | 采集文件 | 支撑条目 | 关键数字 |
| --- | --- | --- | --- |
| https://www.anthropic.com/research/building-effective-agents | — | 0–7 | 基础模式集（增强型 LLM / 提示链 / 路由 / 并行化 / 编排者—执行者 / 评估者—优化者 / 自主 agent）；总纲「先做最简单方案」 |
| https://www.anthropic.com/research/effective-context-engineering-for-ai-agents | `ctx-eng.txt` | 8–11 | context rot 是性能梯度非悬崖；compaction 保留架构决策/未解 bug/实现细节 + 最近 5 个文件；最安全压缩是 tool result clearing；memory tool 已公测；200,000 token 截断 |
| https://www.anthropic.com/research/multi-agent-research-system | `ma-research.txt` | 33–38, 42 | multi-agent 比单 agent Opus 4 高 **90.2%**；token 用量解释 **80%** 方差、工具调用+模型选择解释 **95%**；agent ≈ **4×** token、multi-agent ≈ **15×** token；lead 并行 **3–5** subagent、subagent 内 **3+** 工具 → 耗时最多降 **90%**；规模规则 1 / 2–4 / 10+；评测 20 条 query、30%→80% |
| https://www.anthropic.com/research/writing-tools-for-agents | `mcp-tools.txt` | 43–45, 52 | 工具五原则；ResponseFormat 206 vs 72 tokens；Claude Code 工具响应上限 **25,000 tokens**；工具描述改进 → Sonnet 3.5 拿下 SWE-bench Verified SOTA；tool-testing agent 自动改写 → 耗时降 **40%** |
| https://www.anthropic.com/research/contextual-retrieval | `ctx-retrieval.txt` | 39, 40 | Contextual Embeddings 降失败率 **35%**（5.7%→3.7%）；+ Contextual BM25 **49%**（5.7%→2.9%）；+ reranking **67%**（5.7%→1.9%）；上下文 50–100 token；每百万文档 token 约 **$1.02**；KB < 200,000 token 可直接全量入 prompt |
| https://www.anthropic.com/engineering/claude-code-best-practices | `cc-best.txt` | 19, 20, 21, 50, 51, 52 | CLAUDE.md ≤ **200 行**；`/init` `/doctor` `/doctor prompt-audit`；`.claude/rules/` 用 `paths:` frontmatter；四档验证强度；Stop hook `exit 2`、连续阻断 8 次上限（`CLAUDE_CODE_STOP_HOOK_BLOCK_CAP`）；`--max-turns` / `--max-budget-usd`；deny 规则在所有模式生效；`claude mcp add --transport http notion https://mcp.notion.com/mcp` |
| https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents | `harness.txt` | 14, 15, 18 | initializer agent 建 `init.sh` + 进度文件 + 初始 commit；特性清单用 **JSON**；claude.ai 克隆案例 **200+ 条**特性；「删改测试不可接受」约束；Puppeteer MCP 做端到端验证 |

### Claude Code 官方文档（`code.claude.com/docs/en/*`）

| URL | 采集文件 | 支撑条目 | 关键数字 / 事实 |
| --- | --- | --- | --- |
| .../common-workflows | `common-workflows.txt` | 13, 16, 17, 21 | `claude --worktree feature-auth`；`claude --permission-mode plan`（Shift+Tab 切换）；`git log --oneline -20 \| claude -p "summarize..."`；`claude --from-pr 1234`；六组 prompt 配方 |
| .../sub-agents | `subagents.txt` | 12, 16, 19 | 内置 Explore / Plan / General-purpose / Other；描述总 token > **15,000** 启动告警；Explore/Plan 不加载 CLAUDE.md 与 git status |
| .../agent-teams | `agent-teams.txt` | 24–28 | 需 `CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS=1`；任务列表 `~/.claude/tasks/{team}/`；team config `~/.claude/teams/{team}/config.json`；mailbox `~/.claude/teams/{team}/inboxes/{agent}.json`；in-process vs split-panes；队友 3–5 个起步、每个 5–6 任务；「like a scientific debate」 |
| .../skills | `skills.txt` | 47, 48, 50 | frontmatter 字段表；`description`+`when_to_use` 截断 **1,536 字符**；listing 预算 = 上下文窗口 **1%**；`disable-model-invocation`；`context: fork` + `agent` + `background`；变量替换表；claude.ai 上传只允许 6 字段 |
| .../hooks | `hooks.txt` | 20, 51 | 事件全集（SessionStart / PreToolUse / PostToolUse / SubagentStart / TaskCreated / TeammateIdle / PreCompact / WorktreeCreate / Elicitation …）；退出码 **2** = 阻止并反馈 |
| .../sandboxing | `sandboxing.txt` | 49, 52 | `@anthropic-ai/sandbox-runtime`；macOS Seatbelt、Linux bubblewrap+socat；**默认关闭**；写=工作目录+临时目录+已加目录；读≈全机（含 `~/.ssh`、`~/.aws/credentials`）；网络无直连、经本机代理按 `network.allowedDomains`（默认空）；`excludedCommands`、`allowUnsandboxedCommands: false`、`failIfUnavailable` |
| .../memory | `memory.txt` | 11 | CLAUDE.md 层级与自动记忆（`/memory`）；与条目 9 的 just-in-time 策略配合 |
| .../worktrees | `cc-worktrees.txt` | 17 | `claude --worktree <name>`；需仓库至少 1 次提交 |
| .../mcp | `toolsearch.txt` | 46, 52 | Tool Search 默认开启；`ENABLE_TOOL_SEARCH=auto` 阈值 **10%**；server instructions 上限 **4,096**、tool 描述上限 **16,384**（`CLAUDE_CODE_MAX_MCP_DESCRIPTION_LENGTH`，需 v2.1.280+）；`"anthropic/alwaysLoad": true`；`ToolSearch` 被 deny 则前置加载 |
| .../iam / .../settings / .../security | — | 50, 52 | 权限档位（bypassPermissions / auto / manual / dontAsk）；配置分层（local / project / user / managed）；deny 规则跨模式生效 |

### 其他官方文档

| URL | 采集文件 | 支撑条目 | 关键事实 |
| --- | --- | --- | --- |
| https://modelcontextprotocol.io/docs/getting-started/intro | — | 29 | 当前版本 **2026-07-28**；MCP = AI 应用的 USB-C；server 暴露 tools / resources / prompts |
| https://a2a-protocol.org/latest/topics/what-is-a2a/ | `a2a_topics_what-is-a2a_.txt` | 29 | A2A v1.0（Linux Foundation）；6 官方 SDK（Python/Go/Java/JS/.NET/Rust）；170+ 社区伙伴；MCP 纵向、A2A 横向；异步 + push notification + 不透明执行；Agent Card / SendMessage / SendStreamingMessage；`brew install a2a` |
| https://a2a-protocol.org/latest/topics/a2a-and-mcp/ | `a2a_topics_a2a-and-mcp_.txt` | 29 | A2A 与 MCP 的互补关系；解决「把 agent 包装成 tool」的低效问题 |
| https://agentclientprotocol.com/llms.txt | `acp-llms.txt` / `acp-intro.md` | 29 | ACP 类比 LSP；本地 agent = 编辑器子进程，JSON-RPC over stdio；远程 = HTTP/WebSocket（推进中）；复用 MCP 的 JSON 表示，增加 diff 展示等 agentic coding UX；announcements 含 agent-plan / elicitation / session-resume / session-compaction / subagents / permissions |
| https://agentskills.io | `agentskills.txt` | 47 | Agent Skills 开放标准（Anthropic 起源并开源）；目录 = SKILL.md + scripts/ + references/ + assets/；三阶段渐进式披露 |
| https://developers.openai.com/codex/cli | `codex-features.txt` | 21, 50, 52 | 斜杠命令 `/init` `/status` `/permissions` `/model` `/review`；`codex exec` / `resume` / `--image` / `--search` / `cloud` / `mcp`；review 4 预设且**不改工作树**；插件市场 1751 个 |
| https://developers.openai.com/codex/config-reference | `codex-config2.txt` | 21, 50, 52 | 配置优先级 7 级；`approval_policy` / `sandbox_mode` / 权限 profile；`web_search = cached`（预索引，降注入风险）；`[shell_environment_policy]` 默认过滤 KEY/SECRET/TOKEN；`[features]` 开关；`requirements.toml` 托管策略 |
| https://cdn.openai.com/business-guides-and-resources/a-practical-guide-to-building-agents.pdf | `openai-agents-guide.txt`（pypdf 提取 34 页） | 23, 24, 25, 30 | agent 三要素 = Model + Tools + Instructions；工具三型 Data/Action/Orchestration；**拆分 agent 判据 = 复杂逻辑 + 工具过载（重叠而非数量）**；多 agent 两类 = Manager / Decentralized(handoff)；guardrails 分层防御；模型选型先最强建基线 |

### 社区一手文章

| URL | 采集文件 | 支撑条目 | 关键论点 |
| --- | --- | --- | --- |
| https://github.com/humanlayer/12-factor-agents | `12factor.raw` | 23, 25 | 12 因子（自然语言转工具调用 / 自己掌控提示词与上下文窗口 / 工具即结构化输出 / 统一执行与业务状态 / 简单 API 启动暂停恢复 / 用工具调用接触人类 / 自己掌控控制流 / 把错误压缩进上下文窗口 / 小而专 / 任意入口触发 / 无状态 reducer）；框架用户典型翻车路径：选框架 → 70–80% 质量 → 发现 80% 不够 → 反推框架内部实现 → 从头重写 |
| https://langchain-ai.github.io/langgraph/ | `langgraph.raw` | 23, 30 | 低层编排框架；durable execution（断点恢复）/ human-in-the-loop（interrupts）/ 短期+长期 memory / LangSmith 追踪 |

## 二手 / 工具（不作为结论依据，仅作交叉验证）

- Claude Code 与 Codex CLI 的本地安装与帮助输出（`claude --help`、`codex --help`）用于核对 flag 名称。
- `~/Library/Application Support/ClaudeCode/` 下的本地状态目录结构（任务列表、team config、inbox 路径）用于核对条目 26–27 的落盘路径。

## 核查记录

| 检查项 | 方法 | 结果 |
| --- | --- | --- |
| 链接可达 | curl 全量，27 条（另 1 条 MCP 端点需鉴权） | 全部 200 |
| 条目字段完整 | `wf.py list` + `reproduce.sh verify` 逐文件校验 | 53 条均有五类字段 + 关键词字段 |
| 编号唯一且连续 | `wf.py list --json` | 0–52 无重复无缺号 |
| 推荐排序合理 | 6 组真实任务描述人工核对 | 通过（四轮调参：中文单字降权 → 通用二元组降权 → IDF → 关键词字段） |
| URL 重构导致的失效 | curl 校验发现 1 处 404 | 已修正：`/engineering/introducing-contextual-retrieval` → `/research/contextual-retrieval` |

## 已知的口径差异（避免误读）

- **Agent Skills 标准 vs Claude Code 扩展**：`agentskills.io` 是开放标准，Claude Code 在其上增加了调用控制（`disable-model-invocation`）、subagent 执行（`context: fork`）、动态上下文注入（`$ARGUMENTS` 等）。条目 47 讲标准，条目 48 讲 Claude Code 扩展。
- **MCP tool search 的两套上限**：server instructions 与前置加载的工具描述是 **4,096**，通过 tool search 加载的工具描述是 **16,384**。匹配时只读较短的那段，所以「要搜的词要靠前」。
- **`docs.claude.com` 与 `code.claude.com`**：同一批文档的两个域名，部分路径在迁移中。条目里统一用 `code.claude.com/docs/en/*`（2026-12-08 校验全部 200）。
- **Anthropic 的「Building Effective Agents」标注「工具生态已变」**：原文 2024-12 发布，现页面上提示应参考新的 managed-agents 页面；基础模式集本身仍然有效，条目 0–7 据此收录。

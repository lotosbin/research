# Agent Harness 图解指南：五个框架的逐条代码核查

> 副标题：TinyAgent / Pi / OpenCode / Hermes / OpenClaw 在上下文、记忆与多端架构上的真实差异
> 调研日期：2026-12-05
> 核查规模：36 条论断 —— 28 条成立 / 3 条部分成立 / 5 条不成立或存疑
> 调研对象：
> - [@jiangding01 的中文译文《Agent Harness 图解指南（译）》](https://x.com/i/article/2127949340752986112)（推文 <https://x.com/jiangding01/status/2128497770457952381>，2026-12-03 发布，12,101 浏览 / 232 赞）
> - 英文原文 Maarten Grootendorst 的 [《A Visual Guide to Agent Harnesses》](https://newsletter.maartengrootendorst.com/p/a-visual-guide-to-agent-harnesses)，首发于 Exploring Language Models，2026-12-01
> - 锁定快照：TinyAgent v0.1.1、Pi v1.2.0、OpenCode v2.0.29、Hermes `0e427d7`、OpenClaw v2026.10.3
> 方法：全文抓取译文与英文原文 → 锁定各框架指定的代码快照并克隆 → 按上下文压缩、会话存储、工具与技能、多端架构、记忆系统逐条读源码核对 → 译文措辞与实现的差异单独标注

## 一、一句话结论

**这篇指南的框架价值很高：它把「Harness 不只是模型」讲清楚，并且五个框架的选型逻辑（极简终端、解耦服务端、个人助理、全天候在线）与代码结构完全吻合。**

**但它的量化口径一半是推算值、一半是经验值，照抄会踩坑。** 最典型的三处：Pi 的「184k 触发压缩」是 `上下文窗口 − reserveTokens(16384)` 的推算结果，代码里没有 184 这个常量；Hermes 的「30-token 技能索引」实际是 58 条索引约 1115 tokens，30 token 只是单条量级；OpenClaw 的「30+ 通道」和「默认 7 个核心工具」两条都不成立。

**中文译文有一处实质性错误，需要单独标记。** 它把 Hermes 的并行子 Agent 译成「并行**只读**子智能体」，但源码只禁了 `delegate_task`、`clarify`、`memory`、`send_message`、`cronjob_manage` 五个工具，子 Agent 默认继承父工具面、可以写文件执行命令。「只读」是原文给 OpenCode 的描述，被误植到了 Hermes 上。

---

## 二、核查总表

| 译文论断 | 核查结果 | 一手证据 |
|---|---|---|
| TinyAgent 约 600 行，纯教学演示 | ⚠️ 存疑 | 配套书仓库无 tag，无法核验 v0.1.1；当前 main 快照核心模块合计 1,066 行、全仓 Python 3,833 行 |
| TinyAgent 核心循环是 ReAct | ✅ 成立 | `src/illustrated_agents/agent.py:3` `from illustrated_agents.planning import ReAct`；`planning.py` 定义 `ReAct` / `NativeReAct` |
| TinyAgent 无服务端、无聊天接入 | ✅ 成立 | 核心模块未见任何 server / HTTP 实现 |
| Pi 上下文填满到 184k tokens 触发压缩 | ⚠️ 部分成立 | `packages/coding-agent/src/core/compaction/compaction.ts:267-269` `contextTokens > contextWindow - settings.reserveTokens`；默认 `reserveTokens: 16384`，184k 是推算值 |
| Pi 保留最近 20k tokens 原样 | ✅ 成立 | 同文件 `keepRecentTokens: 20000`，`findCutPoint` 从最新消息往回累加至阈值后切分（:472） |
| Pi 早期历史交给 LLM 总结成摘要 | ✅ 成立 | `SUMMARIZATION_PROMPT` 生成结构化 checkpoint（Goal / Constraints / Progress / Key Decisions / Next Steps） |
| Pi 每轮交互写 JSONL，用 `id` 和 `parent` 串联 | ✅ 成立 | `packages/coding-agent/src/core/session/session-manager.ts` 注释「append-only trees stored in JSONL files」，条目带 `id` / `parentId` |
| Pi 提供 `edit` 工具做精准行修改 | ✅ 成立 | `packages/coding-agent/src/core/tools/edit.ts:21-30` 要求 oldText 唯一且不重叠 |
| Pi 日志截断保留末尾 2000 行 | ✅ 成立（口径需细化） | `packages/coding-agent/src/core/tools/truncate.ts:11` `DEFAULT_MAX_LINES = 2000`，作用于工具/bash 输出尾部，非会话转录本身 |
| Pi 运行中实时干预：steering 与 follow-up 分离 | ✅ 成立 | `packages/coding-agent/src/core/agent-session.ts:394` `_steeringMessages` 独立数组；`settings-defaults.ts:6-7` 两者默认 `"one-at-a-time"` |
| Pi 默认只带 `read`、`write`、`edit`、`bash` 四个工具 | ✅ 成立 | `packages/coding-agent/src/core/settings-manager.ts` `DEFAULT_TOOL_NAMES = ["read", "bash", "edit", "write"]` |
| Pi 无服务端、直接在终端运行 | ✅ 成立 | 代码结构为 CLI 型，未见服务端入口 |
| OpenCode 用 HTTP 服务端 + SQLite 持久化会话 | ✅ 成立 | `packages/server/src/process.ts:14,155` `createServer()`；`packages/core/src/database/database.ts:4,72` `sqliteLayer({ filename })` |
| OpenCode 凭 session ID 跨客户端恢复 | ✅ 成立 | `packages/server/src/routes.ts:448` `session.resume(sessionID, {})` |
| OpenCode Code Mode 让模型写脚本串联工具调用 | ✅ 成立 | `packages/codemode/src/tool.ts:68-70`「Declares one schema-described tool … through `tools.*`」 |
| OpenCode Plan 模式拦 `edit`，只放行 `plan.md` 目录 | ✅ 成立 | `packages/core/src/plugin/plan.ts:39-40` `{ action: "edit", resource: "*", effect: "deny" }` + 仅放行 plan 目录 |
| OpenCode 派只读子 Agent 找函数，只回摘要 | ✅ 成立 | `packages/core/src/tool/plugin/subagent.ts:63` 子代理结果即摘要；默认 `explore` agent，`agent/builtins.ts:155` `edit: "deny"` |
| Hermes 是个人助理架构，接入 Slack / WhatsApp 等聊天软件 | ✅ 成立 | `README.md:25`「Telegram, Discord, Slack, WhatsApp, Signal, and CLI — all from a single gateway process」 |
| Hermes 内置 50 多个工具 | ✅ 成立 | `toolsets.py:11` `_HERMES_CORE_TOOLS` 实测 52 项 |
| Hermes 内置 50 多种开箱即用技能 | ✅ 成立 | `skills/` 下实测 58 个 `SKILL.md` |
| Hermes 7 个沙箱后端 | ✅ 成立 | `tools/terminal_tool_backends.py:54` `_BUILTIN_BACKENDS` 含 local / docker / singularity / modal / daytona / vercel_sandbox / ssh |
| Hermes 有权限审批的 LLM 裁判 | ✅ 成立 | `tools/approval_smart.py:81,109,154` 用 `call_llm(...)` + `decided_by="aux_llm"` |
| Hermes `USER.md` 存人、`MEMORY.md` 存环境事实 | ✅ 成立 | `agent/background_review.py:359-373` `_MEMORY_ROUTING_BLOCK` 明确分工；`tools/memory_tool.py:348` 按 target 落盘 |
| Hermes 两段式加载技能，头部索引 + `skill_view` 按需取 | ✅ 成立（措辞需修正） | `tools/skills_tool.py:1-5,248-250` `skills_list` 只回 name/description，`skill_view` 回全文 |
| Hermes 技能索引只占 30 token | ❌ 不成立 | 58 条索引实测约 1115 tokens，单条平均约 19 tokens |
| Hermes 单次会话调用工具超过 10 次触发复盘 | ⚠️ 部分成立（口径错） | 阈值是 10 没错（`agent/agent_init.py:1381`），但计数对象是**工具调用迭代轮次**（`turn_iteration_prep.py:166-167`），触发点在每轮收尾（`turn_finalizer.py:763-769`），且要求 `skill_manage` 工具可用 |
| Hermes 并行子 Agent 执行并合并摘要 | ✅ 成立 | `tools/delegate_tool_dispatch.py:119-145` `DaemonThreadPoolExecutor(max_workers=batch.max_children)`；`delegate_tool_config.py:18` 并发上限 10 |
| Hermes 并行子智能体是**只读** | ❌ 不成立（译文错误） | `tools/delegate_tool_toolsets.py:14-23` 只禁 5 个工具，`DEFAULT_TOOLSETS = ["terminal","file","web"]`，子 Agent 可写文件执行命令 |
| OpenClaw 分 Main Session / Group Session，群聊隔离防泄漏 | ✅ 成立 | `src/infra/outbound/base-session-key.ts:18-19` `dmScope ?? "main"` / `groupScope ?? "per-group"` |
| OpenClaw 心跳每 30 分钟触发一次 | ✅ 成立 | `src/auto-reply/heartbeat.ts:26` `DEFAULT_HEARTBEAT_EVERY = "30m"` |
| OpenClaw 每 30 分钟该盯什么写在 `HEARTBEAT.md` | ❌ 不成立 | `src/config/schema.help.models.ts:149` 逐字「HEARTBEAT.md is accepted but a no-op」；规则来自内置 `HEARTBEAT_PROMPT` |
| OpenClaw 压缩前 memory flush 写每日 Markdown 日志 | ✅ 成立 | `src/config/zod-schema.agent-defaults-base.ts:186-196` 默认启用；`src/agents/agent-tools.read.ts:1077-1082` 路径模式 `memory/YYYY-MM-DD.md` |
| OpenClaw Agentic RAG：BM25 + embeddings + 30 天衰减 + MMR | ✅ 成立 | `src/agents/memory-search.ts:116-122` 四项默认全启用；实现在 `extensions/memory-core/src/memory/` 的 `keyword-query.ts` / `temporal-decay.ts:9` / `mmr.ts:14-17` |
| OpenClaw 定时「做梦」：浅/深/REM 三阶段，REM 存 `MEMORY.md` | ✅ 成立 | `src/memory-host-sdk/dreaming.ts:219` `"light" | "deep" | "rem"`；`extensions/memory-core/src/dreaming.ts:263` `"Promoted N candidate(s) into MEMORY.md."` |
| OpenClaw 接入 30 多个聊天通道 | ❌ 不成立 | `src/channels/bundled-channel-ids.generated.ts` 实测真实通道 26 个（含测试通道则 27 个） |
| OpenClaw 默认只暴露 7 个核心工具，预算留给工作区文件 | ❌ 不成立 | `src/agents/tool-catalog.ts:29,576-594` 只有 minimal / coding / messaging / full 四档 profile，不指定时默认暴露全量工具面 |

---

## 三、五个框架逐层拆解

### 3.1 TinyAgent：教学骨架，ReAct 是全部

配套书仓库 `HandsOnLLM/An-Illustrated-Guide-To-AI-Agents` 中，`src/illustrated_agents/` 的结构确实干净：`agent.py`、`llm.py`、`memory.py`、`tools.py`、`toolbox.py`、`planning.py`、`trajectory.py`，核心七个模块合计 1,066 行。

**核心循环确实是 ReAct，而且实现极短。** `agent.py` 全文 82 行：

```python
from illustrated_agents.planning import ReAct

class Agent:
    def __init__(self, planner: ReAct, memory, display, ...):
        ...
```

循环在 `planning.py` 里，`agent.py` 只负责把 `response.tool_call` 交给工具、把结果写进记忆：

```python
"assistant", response.content, tool_call=response.tool_call
self.display("tool_call", response)
```

有一点要标注：**仓库没有 tag**（`git ls-remote --tags` 为空），所以译文给出的 `v0.1.1` 快照无法在仓库内核验，「约 600 行」也无法对应到具体版本。当前 main 快照的量级（核心 1,066 行、全仓 Python 3,833 行）比 600 行大不少——书里的教学代码与仓库的完整实现（含各章脚本）不是同一份。

### 3.2 Pi：把「生产基线」做实的四个默认值

Pi 的四个默认值是它最值得抄的部分，全部可以直接验证：

| 默认值 | 值 | 位置 |
|---|---|---|
| 默认工具 | `read`、`bash`、`edit`、`write` | `packages/coding-agent/src/core/settings-manager.ts` |
| 压缩保留缓冲 | `reserveTokens = 16384` | `compaction/compaction.ts:128` |
| 压缩保留最近 | `keepRecentTokens = 20000` | `compaction/compaction.ts:129` |
| 日志尾部截断 | `DEFAULT_MAX_LINES = 2000` | `core/tools/truncate.ts:11` |

**关于「184k 触发压缩」：** 代码里没有 184 这个常量。触发判定是：

```ts
export function shouldCompact(contextTokens: number, contextWindow: number, settings: CompactionSettings): boolean {
  if (!settings.enabled) return false
  return contextTokens > contextWindow - settings.reserveTokens
}
```

默认 `reserveTokens = 16384`，所以 **184k 是 200k 上下文窗口下 `200k − 16k` 的推算值**。换成 256k 的模型，触发点就是 240k。这篇文章用具体数字讲机制很直观，但这个数字不是硬编码的，换成别的模型窗口就不对。

**steering 与 follow-up 的分离值得单独记住。** 两者各有一个独立字符串数组（`agent-session.ts:394` `_steeringMessages`、`_followUpMessages`），默认都是 `"one-at-a-time"`：

- **steering**：在活跃内层循环里注入，用来打断、改方向；
- **follow-up**：等 Agent 准备停手时才触发，用来补一句没说完的话。

同一个「运行中插话」功能拆成两条路径，语义和时机都不同，这比 TinyAgent 的单循环是实质进步。

**日志截断的口径要注意。** `truncate.ts` 的 2000 行默认值作用于**工具输出和 bash 结果的尾部**（`bash-executor.ts:132` 调用），不是会话转录本身。译文说「测试报错通常就落在日志末尾，模型一眼就能看到问题」——这个描述符合 bash 输出场景，但别把它理解成整个会话只保留最后 2000 行。

### 3.3 OpenCode：把循环从终端解耦出来，代价是自建服务端

OpenCode 的五个论断全部成立，且代码证据很直接。

**服务端 + SQLite 是真正的持久化层。** `packages/server/src/process.ts:155` 起一个 `node:http` 服务，`packages/core/src/database/database.ts:72` 用 `sqliteLayer({ filename })` 建库，drizzle 配置声明 `dialect: "sqlite"`，有 session_v2 / session_message / resume_attempts 等迁移。恢复走 `packages/server/src/routes.ts:448` 的 `session.resume(sessionID, {})`。**服务端是唯一事实源**，这也是「跨客户端恢复」能成立的根本原因——不是各端各存一份，而是各端都连同一个服务端。

**Plan 模式的实现比译文描述的更精确。** `packages/core/src/plugin/plan.ts:39-40`：

```ts
item.permissions.push({ action: "edit", resource: "*", effect: "deny" })
item.permissions.push({ action: "edit", resource: path.join(directory, "*"), effect: "allow" })
```

即：**全局禁 edit，只放行 plan 目录**。再加一个 `execute.after` hook，把 edit/write/patch 的 `Permission.BlockedError` 转成工具失败，提示「Cannot use X to modify files outside the Plan directory」。所以「切回 Build 模式后 `edit` 恢复权限」的说法成立，但拦截是资源级而非模式级判断。

**只读子 Agent 是真的只读。** 默认走 `explore` agent，`packages/core/src/agent/builtins.ts:155`：

```ts
permission: { edit: "deny", bash: "allow", task: "deny" }
```

注释明确「Use for read-only research where no file changes are required」。子代理在独立 session 里跑，结果以 `description` 摘要回主 Agent（`subagent.ts:63`），**不污染主会话上下文**。

**一处体量口径需要提醒：** 本地快照里 OpenCode 的 TS 文件合计 17,845 行，Pi 是 391,348 行。译文把两者并称为「生产级框架」，但按源码行数看差距很大——Pi 是大单体，OpenCode 是精简得多的多包结构。选型时不能只看「都是生产级」这个等价标签。

### 3.4 Hermes：个人助理架构的代价是上下文预算

Hermes 的架构论断基本全对，但**两个量化口径和一处译文错误需要修正**。

**记忆系统的两文件分工是真的，而且是显式写死在提示词里的。** `agent/background_review.py:359-373` 的 `_MEMORY_ROUTING_BLOCK` 逐字说明：

> - `USER.md` (memory tool, target='user'): who the user is — persona, preferences, communication and work style, personal details they revealed, and expectations about how you should behave.
> - `MEMORY.md` (memory tool, target='memory'): facts about the ENVIRONMENT you operate in — tool quirks, project conventions, config gotchas, paths and endpoints that matter.

并且规定「One fact goes to ONE store, never both」。落盘在 `tools/memory_tool.py:348` 按 target 分流。

**一个容易踩的细节：两者都是启动时冻结的快照。** `tools/memory_tool.py:1-6` 的 docstring 写得很清楚：

> Both enter the system prompt as a FROZEN snapshot at session start; mid-session writes hit disk but never change the prompt (prefix cache intact).

会话中途写入只落盘，不进当前提示。这对 prompt cache 友好，但意味着「改完 MEMORY.md 立刻生效」是不成立的。

**「30-token 技能索引」数量级不对。** 机制本身对（`skills_list` 只回 name/description，`skill_view` 回全文），但实测 58 条技能索引约 1115 tokens，单条平均约 19 tokens。**30 token 只是单条的量级，不是整份索引。** 按 50 个技能估预算时，应该按每条约 20 token 算，约 1000 tokens。

**复盘 agent 的触发口径要改。** 三个细节都与译文不同：

1. **计数对象是工具调用迭代轮次，不是单次 tool call。** `agent/turn_iteration_prep.py:166-167` 在 `prepare_iteration` 里 `agent._iters_since_skill += 1`，而 `prepare_iteration` 由 `conversation_loop.py:1653` **每次 API 往返调用一次**；
2. **触发点是每轮收尾，不是会话结束。** `agent/turn_finalizer.py:763-769` 在 final_response 之后判定并 spawn 后台 review；计数跨轮累计（`turn_context.py:600-601` 注释明确 `_iters_since_skill`「deliberately NOT reset」）；
3. **前置条件是 `skill_manage` 工具可用**，否则不触发。

阈值 10 本身没错（`agent_init.py:1381`），但「单次会话调用工具超过 10 次」这个描述不准确——实际是「累计 10 轮工具迭代，每轮收尾检查一次」。

**译文最硬的一处错误：Hermes 的子 Agent 不是只读的。** `tools/delegate_tool_toolsets.py:14-23`：

```python
DELEGATE_BLOCKED_TOOLS = frozenset([
    "delegate_task",   # no recursive delegation
    "clarify",         # no user interaction
    "memory",          # no writes to shared MEMORY.md
    "send_message",    # no cross-platform side effects
    "cronjob_manage",  # no scheduling more work in the parent's name
])
DEFAULT_TOOLSETS = ["terminal", "file", "web"]
```

子 Agent 默认拿 `terminal` + `file` + `web`，**可以写文件、执行命令**。源码的约束逻辑是「子集继承父工具面」（`_resolve_child_toolsets` 注释「Children never gain tools the parent lacks」），而不是降为只读。**「只读」是原文给 OpenCode 的描述，译文误植到 Hermes 上了。**

**并行执行与摘要合并是真的。** `tools/delegate_tool_dispatch.py:119-145` 用 `DaemonThreadPoolExecutor(max_workers=batch.max_children)` 并行跑，`delegate_tool_config.py:18` 默认并发上限 10，默认深度 1（扁平：parent → child，更深要配 `max_spawn_depth`）。父 Agent 只看到委派调用和摘要结果，看不到子 Agent 的中间过程（`delegate_tool.py:1-12`）。注意「审阅」只是 `output_schema` 结构校验 + 一次有界纠正重试，**没有独立审批关卡**。

### 3.5 OpenClaw：定位最宏大，但两处量化不成立

OpenClaw 的机制设计确实有独到之处，但**两条量化断言直接被代码推翻**，这是本篇最需要警惕的地方。

**会话隔离成立，但机制是配置驱动，不是字面两个硬编码会话。** `src/infra/outbound/base-session-key.ts:18-19`：

```ts
dmScope: params.cfg.session?.dmScope ?? "main",
groupScope: params.cfg.session?.groupScope ?? "per-group",
```

私信默认归入 main 键、每个群独立成键，`resolve-route.ts:277-278` 用同样的默认值派生会话键。效果与译文一致，但理解成「内置两个会话对象」会误导。

**30 分钟心跳成立，但 `HEARTBEAT.md` 是个陷阱。** `src/auto-reply/heartbeat.ts:26` `DEFAULT_HEARTBEAT_EVERY = "30m"` 没错。但心跳规则**不来自 `HEARTBEAT.md`**——`src/config/schema.help.models.ts:149` 写得逐字明确：

> Optional bootstrap files that should not be created in agent workspaces. Valid values: SOUL.md, USER.md, IDENTITY.md (**HEARTBEAT.md is accepted but a no-op**).

真正的规则载体是内置的 `HEARTBEAT_PROMPT` 与 `config.agents.defaults.heartbeat.prompt`。`HEARTBEAT.md` 是 legacy 文件，由 `src/commands/doctor-heartbeat-scratch-migration.ts:29` 迁入 cron scratch。**照译文去写 HEARTBEAT.md 来定制心跳，不会生效。**

**memory flush、Agentic RAG、Scheduled Dreaming 三条全部成立，且默认全开。**

- **memory flush**：`compaction.memoryFlush` 默认启用，写路径模式 `memory/YYYY-MM-DD.md`（`agent-tools.read.ts:1077-1082`），经 `agent-tools.ts:491-554` 落盘；
- **Agentic RAG**：`src/agents/memory-search.ts:116-122` 四项默认全启用——`hybrid.enabled: true`、`vectorWeight: 0.7`、`textWeight: 0.3`、`mmr: { enabled: true, lambda: 0.7 }`、`temporalDecay: { enabled: true, halfLifeDays: 30 }`。BM25 在 `extensions/memory-core/src/memory/keyword-query.ts`（FTS5 后端），时间衰减在 `temporal-decay.ts:9`，MMR 在 `mmr.ts:14-17`。注意插件层的 `DEFAULT_*_CONFIG` 里 `enabled: false` 只是兜底默认，实际解析配置是 true；
- **Scheduled Dreaming**：`src/memory-host-sdk/dreaming.ts:219` 定义 `"light" | "deep" | "rem"`，默认频率 `0 3 * * *`。deep 阶段提取稳定事实（`minScore 0.75`、`minRecallCount 3`、`recencyHalfLifeDays 14`），REM 阶段存持久事实，`extensions/memory-core/src/dreaming.ts:263` 逐字输出 `"Promoted N candidate(s) into MEMORY.md."`。

**「30+ 聊天通道」不成立。** `src/channels/bundled-channel-ids.generated.ts` 实测真实通道 26 个（含测试通道 `qa-channel` 则 27 个）：a2a、buzz、clickclack、discord、feishu、googlechat、imessage、irc、line、matrix、mattermost、msteams、nextcloud-talk、nostr、raft、reef、signal、slack、sms、synology-chat、telegram、tlon、twitch、whatsapp、zalo、zalouser。**26 条，未达 30+。**

**「默认 7 个核心工具」不成立，而且错得更关键。** 源码里根本没有「7 核心工具」这个概念，只有四档 profile：

```ts
export type ToolProfileId = "minimal" | "coding" | "messaging" | "full"

const CORE_TOOL_PROFILES: Record<ToolProfileId, ToolProfilePolicy> = {
  minimal:   { allow: listCoreToolIdsForProfile("minimal") },
  coding:    { allow: [...listCoreToolIdsForProfile("coding"), "bundle-mcp"] },
  messaging: { allow: [...listCoreToolIdsForProfile("messaging"), "bundle-mcp"] },
  full:      { allow: ["*"] },
}
```

（`src/agents/tool-catalog.ts:29,576-594`，四档标签在 616-619 行。）工具数实测为 minimal / coding / messaging / full 四档。**关键是：不指定 profile 时默认暴露全量工具面**——所以译文「默认只暴露 7 个核心工具，把预算留给工作区文件」与代码不符。SOUL.md 确实存在并注入系统提示（`src/agents/workspace-bootstrap.test.ts:49-101` 可见 `SOUL.md: persona/tone`），但「省预算给工作区文件」这个对立关系不成立，默认配置下工具面并不收窄。

---

## 四、译文与原文的三处偏差

**1. Hermes 子 Agent「只读」——实质性错误。**
原文给 OpenCode 的 `explore` agent 描述是 `edit: "deny"`，确实只读。译文把这条约束挪到了 Hermes 的并行子 Agent 上。Hermes 的子 Agent 只禁了 5 个工具，默认 `terminal` + `file` + `web`，可写可执行。**如果照译文去给 Hermes 配「只读子 Agent」，实际行为是可写子 Agent，这在权限设计上是反的。**

**2. 三处数字是推算或经验值，不是硬编码常量。**
- Pi 的 184k = `contextWindow − reserveTokens(16384)`，换模型窗口就变；
- Hermes 的 30-token 是单条技能索引的量级，整份 58 条约 1115 tokens；
- Hermes 的「10 次工具调用」实际是「10 轮工具迭代，每轮收尾检查，跨轮累计，且要求 `skill_manage` 可用」。

**3. 一处口径需要细化。**
Pi 的「日志截断末 2000 行」是工具/bash 输出尾部截断，不是会话转录本身。描述方向对，但适用范围要收窄。

---

## 五、可以直接抄的四条

**1. Pi 的 `reserveTokens` + `keepRecentTokens` 双参数压缩，是最值得照搬的设计。**
一个控制触发点、一个控制保留量，两个数都能配，且实现干净（`compaction.ts:126-130,267-269`）。比「固定比例触发」灵活得多，也比「硬编码阈值」更可维护。

**2. OpenCode 的「Plan 模式用资源级 deny + allow」是可复用的权限写法。**
`{ action: "edit", resource: "*", effect: "deny" }` 加一条目录级 allow，比模式判断更精确，也更容易审计。任何需要「限制写范围」的场景都能直接套。

**3. Pi 把 steering 与 follow-up 拆成两条独立路径。**
同一类「运行中插话」按时机和语义分治，而不是堆在一个消息队列里。这个粒度划分比大多数 Harness 细。

**4. OpenClaw 的 memory flush + 混合检索 + 定时 Dreaming 三件套，是「长周期在线 Agent」的完整记忆方案。**
压缩前先落盘（防丢）→ BM25 + embeddings 混合检索（查得到）→ 30 天半衰期衰减（去噪）→ MMR 去重（防重复）→ 定时三阶段 Dreaming 回填（沉淀）。**五环缺一环效果都会打折**，这是本篇最值得整体借鉴的一套设计。

---

## 六、风险与待确认

**1. TinyAgent 的版本无法核验。**
配套书仓库 `HandsOnLLM/An-Illustrated-Guide-To-AI-Agents` **没有任何 tag**（`git ls-remote --tags` 为空），译文给的 `v0.1.1` 无法在仓库内定位。「约 600 行」也无法对应到具体提交。当前 main 快照核心模块合计 1,066 行。**如果需要精确核验，需要向作者确认 v0.1.1 对应的提交或发布物。**

**2. OpenClaw 的通道数与工具数是「快照时点」值。**
核查基于 `v2026.10.3` 的 `bundled-channel-ids.generated.ts` 与 `tool-catalog.ts`。这两个都是生成文件（channel id 文件名带 `.generated`），后续版本很可能增减。**复用结论前建议重新核对当前版本的这两个文件。**

**3. OpenClaw 的 HEARTBEAT.md 已从规则载体退化为 no-op，但旧文档仍可能把它当正式配置。**
`schema.help.models.ts:149` 明确是 no-op，但代码里仍有大量测试和迁移逻辑引用它（`doctor-heartbeat-scratch-migration.ts`、`bootstrap-files.test.ts`、`system-prompt.test.ts:488` 的旧提示词）。**照旧文档配置不会生效，这是最容易踩的坑。**

**4. 规模口径差异明显，选型时不要用「都是生产级」做等价判断。**
本地快照的源码行数：Pi 391,348 行，OpenCode 17,845 行，Hermes 全仓 Python 3,833 行（另有 8,487 个 Python 文件），OpenClaw 43,236 个 TS 文件 / 52,540 个文件。**行数不是质量指标，但能反映工程量级和可维护性预期，差异大到不该忽略。**

**5. 译文的配图数与原文不一致是有意为之。**
译文声明受 X 长文 25 张配图上限约束，保留 22 张，原文共 36 张（两张纯表格图转原生表格、少量过渡示意图精简）。**需要看全部图解要读英文原文。**

---

## 附：如何复核

```bash
# 推文与原文
curl -sSL "https://api.fxtwitter.com/jiangding01/status/2128497770457952381" \
  | jq -r '.tweet.article.title, (.tweet.article.content.blocks[]?.text)'

# TinyAgent（注意：仓库无 tag，v0.1.1 无法核验）
git clone --depth 1 https://github.com/HandsOnLLM/An-Illustrated-Guide-To-AI-Agents.git /tmp/tinyagent
grep -n "ReAct" /tmp/tinyagent/src/illustrated_agents/agent.py
wc -l /tmp/tinyagent/src/illustrated_agents/{agent,llm,memory,tools,toolbox,planning,trajectory}.py

# Pi：压缩阈值、默认工具、steering/follow-up
grep -n "reserveTokens\|keepRecentTokens\|contextWindow - settings.reserveTokens" \
  /tmp/verify/pi/pi-1.2.0/packages/coding-agent/src/core/compaction/compaction.ts
grep -n "DEFAULT_TOOL_NAMES" \
  /tmp/verify/pi/pi-1.2.0/packages/coding-agent/src/core/settings-manager.ts
grep -n "_steeringMessages\|steeringMode\|followUpMode" \
  /tmp/verify/pi/pi-1.2.0/packages/coding-agent/src/core/agent-session.ts

# Pi：日志截断（作用于工具/bash 输出，非会话转录）
grep -n "DEFAULT_MAX_LINES" /tmp/verify/pi/pi-1.2.0/packages/coding-agent/src/core/tools/truncate.ts

# OpenCode：服务端、SQLite、Plan 模式、只读子 Agent
grep -n "createServer" /tmp/verify/opencode/opencode-2.0.29/packages/server/src/process.ts
grep -n "sqliteLayer" /tmp/verify/opencode/opencode-2.0.29/packages/core/src/database/database.ts
grep -n "action: \"edit\", resource: \"\*\"" /tmp/verify/opencode/opencode-2.0.29/packages/core/src/plugin/plan.ts
grep -n "edit: \"deny\"" /tmp/verify/opencode/opencode-2.0.29/packages/core/src/agent/builtins.ts

# Hermes：工具数、技能数、记忆分工、子 Agent 权限
grep -c "^" /tmp/hermes-agent-verify/toolsets.py && sed -n '11,60p' /tmp/hermes-agent-verify/toolsets.py
find /tmp/hermes-agent-verify/skills -name SKILL.md | wc -l
sed -n '359,373p' /tmp/hermes-agent-verify/agent/background_review.py
sed -n '14,23p' /tmp/hermes-agent-verify/tools/delegate_tool_toolsets.py   # 译文误为「只读」，实际可写

# Hermes：复盘触发口径（10 轮迭代、每轮收尾、需 skill_manage）
grep -n "_skill_nudge_interval" /tmp/hermes-agent-verify/agent/agent_init.py
grep -n "_iters_since_skill" /tmp/hermes-agent-verify/agent/turn_iteration_prep.py \
  /tmp/hermes-agent-verify/agent/turn_finalizer.py

# OpenClaw：心跳、HEARTBEAT.md、会话隔离
grep -n "DEFAULT_HEARTBEAT_EVERY" /tmp/openclaw-verify/openclaw/src/auto-reply/heartbeat.ts
sed -n '149p' /tmp/openclaw-verify/openclaw/src/config/schema.help.models.ts   # "HEARTBEAT.md is accepted but a no-op"
sed -n '18,19p' /tmp/openclaw-verify/openclaw/src/infra/outbound/base-session-key.ts

# OpenClaw：通道数与工具 profile（译文两条不成立）
grep -o 'channelId: "[^"]*"' /tmp/openclaw-verify/openclaw/src/channels/bundled-channel-ids.generated.ts | wc -l
sed -n '29p;576,594p' /tmp/openclaw-verify/openclaw/src/agents/tool-catalog.ts

# OpenClaw：memory flush、混合检索、Dreaming
grep -n "hybrid\|mmr\|temporalDecay" /tmp/openclaw-verify/openclaw/src/agents/memory-search.ts
grep -n "memoryFlushWritePath\|memory/YYYY-MM-DD.md" \
  /tmp/openclaw-verify/openclaw/src/agents/agent-tools.ts \
  /tmp/openclaw-verify/openclaw/src/agents/agent-tools.read.ts
grep -n "MemoryDreamingPhaseName\|light.*deep.*rem" \
  /tmp/openclaw-verify/openclaw/src/memory-host-sdk/dreaming.ts
```

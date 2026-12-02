# 多 Agent 编排工具的四层骨架：一篇爆款文章的逐条代码核查

> 调研日期：2026-12-02
> 调研对象：[Erwin Wu 的 X 长文《How to Build a Multi-Agent Orchestrator from Scratch》](https://x.com/i/article/2126531226655936512)（推文 <https://x.com/ErwinWu000/status/2127418399672463751>，2026-11-30 发布，46.1 万阅读 / 2419 赞 / 6044 收藏）
> 方法：原文与中文译本全文抓取 → 文中点名的 T3 Code、Orca、Claude Code、Codex 四个实现逐个读源码／二进制／本地数据库核对

## 一、一句话结论

**这篇文章的四层骨架（能力注入 / 通信 / 状态与容错 / 上下文交接）是真的，四个被点名的工具确实各自这样实现，可以直接拿去当设计清单。**

**但它为了讲清楚，把两条本来在收敛的技术路线写成了对立面。** 截至 2026-12，T3 Code 已经不是"纯 RPC 树"，也不是"把全部工具 schema 塞进上下文"的 MCP 实现；Orca 也不是"不用 MCP"。照文章的二分法去选型会选错。

**最实用的一条：文章说"上下文交接要在 AppThread 和 ProviderThread 之间做 delta 同步"，这个想法对，但名字是作者自己起的，T3 Code 代码里这两个类型不存在。** 真名是 `OrchestrationV2ContextHandoff`，字段 `coveredRunOrdinals` + 策略 `delta_since_target_last_seen`。照着文章的名字去搜代码，一无所获。

---

## 二、核查总表

| 文章的论断 | 核查结果 | 一手证据 |
|---|---|---|
| T3 Code 用 MCP 注入编排能力 | ✅ 成立 | `apps/server/src/mcp/toolkits/orchestrator/tools.ts:92` `Tool.make("delegate_task", …)` |
| Orca 用 CLI + Skill 注入 | ✅ 成立（仅编排面） | `orca skills get orchestration` 全文 10,272 字节，教 agent 敲 `orca orchestration …` |
| MCP 前置加载全部工具 schema，上下文开销高 | ❌ 已过时 | `apps/server/src/mcp/McpToolExposure.ts:9` 直连工具只有 4 个：`orchestrator_capabilities`/`delegate_task`/`task_status`/`tool_search` |
| Orca 邮箱存 SQLite | ✅ 成立 | `orchestration.db` 含 `messages` / `deliveries` / `mail_wake_attempts` 表 |
| Orca 挂起 worker，回信再唤醒 | ✅ 成立，但是"结束回合"不是"挂起进程" | Skill 原文：`run ask, then end your turn; Orca wakes you with the answer` |
| Claude Code 队友各一个本地 JSON inbox | ✅ 成立 | 二进制 `getInboxPath` → `<config>/teams/<team>/inboxes/<agent>.json` |
| Codex Multi-Agent V2 队列在进程内存 | ✅ 成立 | `codex-rs/core/src/agent/control/mailbox.rs:17` `Mailboxes(Mutex<Option<HashMap<ThreadId, Mailbox>>>)` |
| T3 Code 是 RPC 树，worker 之间不能通信 | ❌ 不成立 | `t3_thread_send`：`Send a message to any thread`，支持 `queue`/`steer`/`restart` |
| T3 Code 用事务性 Outbox | ✅ 成立 | `apps/server/src/orchestration-v2/EffectOutbox.ts:228` `Persist rows only. Notify workers after the surrounding transaction commits.` |
| Orca 把 Task 与 Dispatch 分离，过期 ID 丢弃 | ✅ 成立，且比文章说的更彻底 | `deliveries.status ∈ {outstanding, acknowledged, fenced}`；`worker-abandon` = fence 但保留可能还活着的资源 |
| 交接靠 AppThread / ProviderThread | ⚠️ 概念对，命名错 | 全仓 38,718 个路径，`AppThread`/`ProviderThread` 零命中 |
| 要留心 prompt cache TTL | ✅ 成立且可配置 | Orca `promptCacheTtl` / `subagentPromptCacheTtl`，默认 `5m`，可选 `1h` |

---

## 三、四层逐层拆解

### 3.1 第一层：能力注入——MCP 还是 CLI + Skill

**文章的判断是对的：MCP 派活更可靠，CLI + Skill 更省上下文。** 四处取舍（调用可靠性 / 复杂流程编排 / 接入成本 / 上下文开销）也讲得准。

T3 Code 的 MCP 做法可以直接看：

```
Tool.make("delegate_task", {
  description: "Start one child agent with only `task`. No parent history.
    Separate checkout or PR per child: `isolation:'worktree'`.
    Keep `taskId` for `task_status` and `task_cancel`. No secrets in `task`."
})
```

一句话把三件事说清了：子进程不继承父上下文、worktree 隔离、不允许传密钥。

Orca 的做法是发一个 Skill 给 agent 读。Skill 里写明身份判定和动作：

> If your prompt has a preamble with Task and Dispatch IDs, you are a worker: follow the preamble. To ask your coordinator, run `ask`, then end your turn; Orca wakes you with the answer.

还明确写了禁止项：

> Never: Poll or run watch scripts: a script's plain `check` takes your mail, so it is hidden from you and Orca has nothing to wake you with.

**这条禁令值得单独记住。** 它说明：轮询不是"效率低"，而是会**抢走本应由编排器投递的那条消息**，导致唤醒机制失效。很多自研编排器就是死在这里。

**但文章对 MCP 的批评已经过时。** 它说"MCP 会把每个注册工具的完整 JSON schema 前置塞进上下文"。T3 Code 现在的实现是延迟披露：

```ts
const DIRECT_TOOLS: ReadonlySet<string> = new Set([
  "orchestrator_capabilities", "delegate_task", "task_status", TOOL_SEARCH,
])
```

默认只直连 4 个工具，其余靠 `tool_search` 搜出来再加载，并限制 `MAX_RESULTS = 10`、`MAX_PROXY_SCHEMA_BYTES = 8_000`（注释：Antigravity 把内联 MCP 工具结果卡在 10 KB 左右）。也就是说，**"上下文开销高"是 MCP 在某一种实现下的默认值，不是协议的固有属性。** 结论应该是"选 MCP 要配延迟披露"，不是"选 MCP 就得付这份开销"。

另外两个容易误读的点：

- **Orca 并非不用 MCP。** 它有 MCP proxy（`http://localhost:8205`）、MCP server 配置和 `ORCA_MCP_TOKEN`，只是这些用于接入用户自己的工具服务器，不用于派活。
- **T3 Code 并非只有 MCP。** 仓库里还有 `apps/server/src/provider/Drivers/ClaudeSkillDispatch.ts`，两条路都在。

### 3.2 第二层：通信——RPC 执行树 vs 邮箱

三个"邮箱存在哪"的判断全对：

| 实现 | 邮箱位置 | 证据 |
|---|---|---|
| Claude Code Agent Teams | 每队友一个本地 JSON 文件 | `<config>/teams/<team>/inboxes/<agent>.json` |
| Codex Multi-Agent V2 | 进程内存 | `Mailboxes(Mutex<Option<HashMap<ThreadId, Mailbox>>>)`，指标 `PENDING_MAILBOX_MESSAGES`，无磁盘 |
| Orca | SQLite | `messages` / `deliveries` / `mail_wake_attempts` / `peer_mail_*` 表 |

Codex 那边还有个细节文章没提，但它恰好把"挂起 / 唤醒"讲得更清楚——Codex 把它做成了一个显式枚举：

```rust
pub enum MessageDeliveryMode {
    QueueOnly,   // Deliver to the mailbox without starting an idle agent.
    WakeWorker,  // Send an ordinary message, starting a turn for an idle worker.
    TriggerTurn,
}
```

V2 用 `QueueOnly`，V3 用 `WakeWorker`。**同一套邮箱，两种投递语义，差别就是"要不要为这条消息起一个新回合"。** 这比"挂起/恢复"的说法更贴近实现。

**但"T3 Code 是纯 RPC 树，worker 之间不能通信"已经不成立。** T3 有 `t3_thread_send`：

> Send a message to any thread. The target cannot run with broader modes than yours. `mode:'auto'` starts an idle thread, steers a running turn, or queues.

而且 `task_status` 的描述承认了唤醒语义：

> Do not call it on a running task before its completion wakes you. … Reading it marks it delivered.

"完成会唤醒你"、"读一次标记为已投递"——这两句就是邮箱语义。**真实的差别不在"RPC 还是邮箱"，而在寻址单位**：T3 寻址的是**线程**（持久、可再次唤醒），文章描述的 RPC 树寻址的是**一次调用句柄**（临时）。前者天然支持事后追加消息，后者不能。这个区别比二分法有用得多。

顺便修正一个流行的误解：**"挂起"在四个实现里都不是挂起进程或协程。** 它们是"结束当前回合 + 保留线程状态 + 有新消息时用新回合唤醒"。Orca 的 skill 原文写得很直白（`end your turn`），Codex 是 `WakeWorker`。理解成挂起会让人去找"怎么保存调用栈"，那条路不存在。

### 3.3 第三层：状态与容错——Outbox 与 Fencing

这是全文最扎实的一段，两个模式都真实存在。

**T3 Code 的 Outbox** 直接写在注释里：

```ts
/** Persist rows only. Notify workers after the surrounding transaction commits. */
readonly enqueue: (effects: ReadonlyArray<PendingOrchestrationEffectV2>, …)
```

配套 `claimNext` / `nextClaimableAt` / `awaitSettled(effectId)` / `pruneSettled`，效果类型含 `provider-runtime.continue`（带 `processLossCount`、`cause:"provider_exit"`）和 `provider-session.detach`（带 `handoffProviderThread`、`handoffRunId`）。这是标准的 Outbox：**先落库，提交后再通知。**

**Orca 的 Fencing 比文章描述的更细。** 文章说"过期 Dispatch ID 回来就丢掉"。实际有三态：

```sql
deliveries.status CHECK IN ('outstanding','acknowledged','fenced')
```

而且它明确区分了「逻辑上结算」和「物理上停止」：

- `worker-abandon`：fence and settle the assignment **while retaining possibly-live resources**. This does not cancel physical work or prove exit.
- `worker-stop`：无法证明 agent 已停时，退出码 1 + `stop_unknown`。
- `worker-start --retry-of`：`--retry-of must name the latest settled Dispatch of a failed or blocked Task`；同一条 `--retry-of` 链上连续三次启动失败，Dispatch 熔断、Task 失败。

**"逻辑上结算 ≠ 物理上停止"是文章漏掉的关键设计。** 分布式系统里这两件事必须分开建模，否则编排器会陷入"我以为它停了"的假象。Orca 还配了 `dispatch_contexts` 表存 `launch_token_hash` / `capability_hash` / `process_incarnation` / `capability_revoked_at` —— 用能力凭证而不是名字来证明身份，fencing 才真的安全。

### 3.4 第四层：上下文交接——命名对不上

**这是最需要更正的一节。** 文章说交接要在 `AppThread`（面向用户的账本）和 `ProviderThread`（引擎映射表，存 native session id + 同步游标）之间做 delta 同步。

思路完全正确，但 **T3 Code 仓库里没有这两个类型**（38,718 个路径零命中）。真实实现是：

```ts
// packages/contracts/src/orchestrationV2.ts:1388
export const OrchestrationV2ContextHandoff = Schema.Struct({
  threadId, targetRunId,
  fromProviderThreadIds: ProviderThreadId[],
  toProviderThreadId: ProviderThreadId,
  coveredRunOrdinals: { from, to },          // ← 这就是"游标"
  strategy: "delta_since_target_last_seen"   // ← 这就是"增量同步"
          | "fork_delta_summary" | "full_thread_summary"
          | "checkpoint_summary" | "manual_context",
  status: "pending" | "ready" | "failed" | "superseded",
  summaryMessageId, summaryText, history?, delivery?,
})
```

对应关系一目了然：`coveredRunOrdinals` 是游标，`delta_since_target_last_seen` 是增量。另外还有一组传输策略：`native_fork`（provider 原生 fork）、`portable_context`、`delta_context`、`fork_delta_context`、`checkpoint_context`。

**为什么要 delta 而不是重放？** 文章说的"重放会毁掉 prompt cache"是对的，而且它还漏了一层：重放不只毁 cache，还会**冲掉 harness 自己的工具调用记忆和文件状态**——那些东西不在对话历史里。

这条 caveat 是可配置的，不是宿命：Orca 暴露 `promptCacheTtl` / `subagentPromptCacheTtl`，默认 `5m`，能调到 `1h`（对应 `CLAUDE_CODE_PROMPT_CACHE_TTL`）。

---

## 四、文章被夸大的三处

1. **二分法过强。** "RPC 树 vs 邮箱"、"MCP vs CLI+Skill" 都被写成互斥选项。实际四家里三家在混用：T3 有 MCP 也有 Skill 派发、既有 RPC 派发也有任意线程投递；Orca 有 CLI+Skill 也有 MCP proxy。**结论应该改成"在哪一层用哪种"，而不是"选哪个"。**
2. **时效性没标注。** 文章 2026-11-30 发，我核对时（12-02）T3 的工具暴露策略就已经和文中描述不符。这类讲"当下实现"的文章最好标一个 commit 或日期。
3. **并列了不同层的东西。** 开头把 T3 Code、Orca、Paseo 并列，但 Paseo 是**控制面/遥控器**（本地 daemon + 手机/桌面/网页/CLI 客户端接管已有 coding agent，密钥留在本地），本身不做任务派发和调度。作者自己在 11-25 说过"比较了很久 T3 Code 和 Paseo，最终把主工作流迁到 Paseo"——他是把 Paseo 当日常入口，不是当编排器。并列会误导读者以为三者可替换。

---

## 五、文章漏掉的第五层：权限只能收窄

文章把"每个 agent 的权限怎么管"留给了 Part 2。但**这个机制在 T3 Code 里已经上线了**，而且设计很值得抄：

```ts
// apps/server/src/mcp/delegatedTaskModes.ts:39
export function resolveRuntimeMode(parentMode, requested, target?) { … }

// 失败时
{ code: "runtime_mode_escalation_denied",
  message: "Child runtime mode ${resolved} is broader than parent mode ${parentMode}." }
```

等级链：`approval-required(0) → auto-accept-edits(1) → auto(2) → full-access(3)`；交互模式 `plan(0) → default(1)`。**子代理只能等于或窄于父代理，不能放大。**

还有一层容易被忽略：`DispatchModeLimit` 会在**命令锁下二次校验**目标模式，注释写着"the user can raise them after preflight"。意思是预检通过不代表执行时仍然合法——用户可能在中间改了设置。**权限检查必须落在真正执行的那一刻，不能只在派发时做一次。**

---

## 六、还能补的三层（文章完全没提）

1. **多机远程编排。** T3 有 `peer/` 一整套：`PeerLinks`、`PeerForwarding`（默认等 30s、上限 45s，"return before MCP client timeouts and T3 Connect's ~100 s idle drop"）、`RemoteDelegation`、`handoff/{HandoffGit,HandoffImport,ThreadHandoff}`，还有迁移 `071_PeerLinkFence`。Orca 有 `--environment` 和配对码。**编排器一旦跨机器，等待超时和交接传输就成了主要难点**，比单机难一个量级。
2. **工具面按 agent 收窄。** `resolveAgentTools(settings, projectId, threadOverrides?)` 按项目/线程裁剪可用的 MCP server 与 skill；`hiddenFromOutsideClients` 与 `EnabledWhen` 让"派发出去的子代理看不到某些工具"。这是权限之外的第二道闸。
3. **并发与成本预算。** Codex 有 `max_concurrent_threads_per_session` 与 `control/budget.rs`，T3 有 `DispatchModeLimit`，Orca 靠 worktree 数量与 `worker-list` 控。**没有预算的编排器会在第一个跑飞的子任务上烧掉整月额度。**

---

## 七、可以直接抄的四条

1. **Task ≠ Dispatch。** 任务是一个逻辑意图，派发是一次具体尝试。任务 ID 稳定，派发 ID 每次重派都换新。所有回传都带派发 ID，过期的直接丢。加上"逻辑结算 ≠ 物理停止"的分离，容错就站得住。
2. **Outbox 而不是"写库后立刻通知"。** 状态变更和待执行的派发命令在同一个事务里提交，后台循环扫描执行。断连、崩溃、重启都不会留下"库里说在跑、实际没进程"的僵尸任务。
3. **交接用游标 + 增量，别重放。** 存 `(native session id, 已同步到第几回合)`，只补差额。重放会同时毁掉 prompt cache 和 harness 的内部状态。
4. **权限只能向下传，且在命令锁下复核。** 子代理模式不得宽于父；预检通过不等于执行时合法，落锁前再查一次。

---

## 八、风险与待确认

- **版本漂移**：本文所有行号基于 2026-12-02 的 main 分支，代码变动后会失效。复核请看文末命令，而不是只信行号。
- **Part 2 未发布**：作者 12-01 预告"第二部分明天发"，截至 12-02 时间线上只有中文译版的转发，没有第二部分。本文对"权限层"的补充来自我读代码，不是读他的续篇。
- **Codex 只核到 V2/V3 的邮箱与投递模式**，未实测其调度与预算行为。
- **未覆盖**：LangGraph、AutoGen、CrewAI 这类"编排框架"，以及 Anthropic 的 Agent SDK。文章讲的是"编排既有 coding agent"这一类，与它们不同层，不能混比。

---

## 附：如何复核

```bash
# 原文全文（无需登录 X）
curl -s https://api.fxtwitter.com/ErwinWu000/status/2127418399672463751 \
  | jq -r '.tweet.article | .title, (.content.blocks[]?.text)'

# T3 Code：能力注入与延迟披露
curl -sSL https://raw.githubusercontent.com/pingdotgg/t3code/main/apps/server/src/mcp/McpToolExposure.ts | head -30
curl -sSL https://raw.githubusercontent.com/pingdotgg/t3code/main/apps/server/src/mcp/delegatedTaskModes.ts | sed -n '39,60p'

# Orca：本地编排 skill 全文 + 数据库结构
orca skills get orchestration
sqlite3 ~/Library/Application\ Support/Orca/orchestration.db '.schema messages'

# Claude Code：队友 inbox 路径
strings ~/.local/share/claude/versions/$(claude --version 2>/dev/null | awk '{print $1}') \
  | grep -m5 'TeammateMailbox'

# Codex：邮箱在内存
curl -sSL https://raw.githubusercontent.com/openai/codex/main/codex-rs/core/src/agent/control/mailbox.rs | sed -n '1,30p'
```

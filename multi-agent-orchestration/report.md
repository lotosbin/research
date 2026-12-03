# 多 Agent 编排工具：从四层骨架到生产化

> 副标题：Erwin Wu 两篇爆款长文的逐条代码核查
> 调研日期：2026-12-02（Part 1）／2026-12-03（Part 2 与发布后追问）
> 核查规模：40 条论断 —— 26 条成立 / 8 条不成立或已过时 / 6 条部分成立
> 调研对象：
> - Part 1：[《How to Build a Multi-Agent Orchestrator from Scratch》](https://x.com/i/article/2126531226655936512)（推文 <https://x.com/ErwinWu000/status/2127418399672463751>，2026-11-30 发布，46.1 万阅读 / 2419 赞 / 6044 收藏）
> - Part 2：[《How to Build a Multi-Agent Orchestrator from Scratch (Part 2)》](https://x.com/i/article/2127766374751825920)（2026-12-02 14:25 UTC 发布，73 段，12,601 字符）
> 方法：原文与中文译本全文抓取 → 文中点名的 T3 Code、Orca、Claude Code、Codex 四个实现逐个读源码／二进制／本地数据库核对 → 对照 ACP 官方规范与 Microsoft Conductor 等外部项目交叉验证

## 一、一句话结论

**Part 1 的四层骨架（能力注入 / 通信 / 状态与容错 / 上下文交接）是真的，四个被点名的工具确实各自这样实现，可以直接拿去当设计清单。**

**但 Part 1 为了讲清楚，把两条本来在收敛的技术路线写成了对立面。** 截至 2026-12，T3 Code 已经不是"纯 RPC 树"，也不是"把全部工具 schema 塞进上下文"的 MCP 实现；Orca 也不是"不用 MCP"。照文章的二分法去选型会选错。

**Part 1 最实用的一条：文章说"上下文交接要在 AppThread 和 ProviderThread 之间做 delta 同步"，这个想法对，但名字是作者自己起的，T3 Code 代码里这两个类型不存在。** 真名是 `OrchestrationV2ContextHandoff`，字段 `coveredRunOrdinals` + 策略 `delta_since_target_last_seen`。照着文章的名字去搜代码，一无所获。

**Part 2 的层次比 Part 1 更高，也更容易照着做错。** 它讲的五件事（驱动层 MCP vs ACP、隔离三档、人类团队三实践、自动化哲学三档、外层沙箱三职责）方向都对，但**落到 T3 Code 与 Orca 的真实代码上，多数只落地了三分之一**：隔离只做了 worktree 那一档，人类团队三实践（接口先行 / 目录归属 / 合并队列）两家一条都没实现，外层沙箱三个职责里只有一个真落地。

**Part 2 里最该记住、也最容易被忽略的一句是"隔离挡不住逻辑冲突"。** 这句话被两家代码反向证实了——它们都只做了物理隔离，逻辑冲突全部留给协调者 LLM 自己判断，连任务依赖边都只有"完成"一种语义、没有"通过"。**这就是自研编排器上线后最常见的翻车点。**

**Part 2 之后补的一条更狠：这不是 Orca 和 T3 两家的问题，是整个品类的通病。** Claude Code 的 Agent Teams 早就有完整的共享任务列表、依赖边和队友派单通道——**但它的任务状态只有 `pending` / `in_progress` / `completed` 三态，没有 `blocked`、没有 `failed`**。三家三种实现，依赖边全都只认「上游完成了」，不认「上游通过了测试」。同时 worktree 隔离的也只是代码，端口、数据库、凭据三项运行时资源两家都没管。

---

## 二、Part 1 核查总表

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

## 四、Part 1 被夸大的三处

1. **二分法过强。** "RPC 树 vs 邮箱"、"MCP vs CLI+Skill" 都被写成互斥选项。实际四家里三家在混用：T3 有 MCP 也有 Skill 派发、既有 RPC 派发也有任意线程投递；Orca 有 CLI+Skill 也有 MCP proxy。**结论应该改成"在哪一层用哪种"，而不是"选哪个"。**
2. **时效性没标注。** 文章 2026-11-30 发，我核对时（12-02）T3 的工具暴露策略就已经和文中描述不符。这类讲"当下实现"的文章最好标一个 commit 或日期。
3. **并列了不同层的东西。** 开头把 T3 Code、Orca、Paseo 并列，但 Paseo 是**控制面/遥控器**（本地 daemon + 手机/桌面/网页/CLI 客户端接管已有 coding agent，密钥留在本地），本身不做任务派发和调度。作者自己在 11-25 说过"比较了很久 T3 Code 和 Paseo，最终把主工作流迁到 Paseo"——他是把 Paseo 当日常入口，不是当编排器。并列会误导读者以为三者可替换。

---

## 五、Part 1 漏掉的第五层：权限只能收窄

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

## 六、Part 1 还能补的三层

1. **多机远程编排。** T3 有 `peer/` 一整套：`PeerLinks`、`PeerForwarding`（默认等 30s、上限 45s，"return before MCP client timeouts and T3 Connect's ~100 s idle drop"）、`RemoteDelegation`、`handoff/{HandoffGit,HandoffImport,ThreadHandoff}`，还有迁移 `071_PeerLinkFence`。Orca 有 `--environment` 和配对码。**编排器一旦跨机器，等待超时和交接传输就成了主要难点**，比单机难一个量级。
2. **工具面按 agent 收窄。** `resolveAgentTools(settings, projectId, threadOverrides?)` 按项目/线程裁剪可用的 MCP server 与 skill；`hiddenFromOutsideClients` 与 `EnabledWhen` 让"派发出去的子代理看不到某些工具"。这是权限之外的第二道闸。
3. **并发与成本预算。** Codex 有 `max_concurrent_threads_per_session` 与 `control/budget.rs`，T3 有 `DispatchModeLimit`，Orca 靠 worktree 数量与 `worker-list` 控。**没有预算的编排器会在第一个跑飞的子任务上烧掉整月额度。**

---

## 七、Part 1 可以直接抄的四条

1. **Task ≠ Dispatch。** 任务是一个逻辑意图，派发是一次具体尝试。任务 ID 稳定，派发 ID 每次重派都换新。所有回传都带派发 ID，过期的直接丢。加上"逻辑结算 ≠ 物理停止"的分离，容错就站得住。
2. **Outbox 而不是"写库后立刻通知"。** 状态变更和待执行的派发命令在同一个事务里提交，后台循环扫描执行。断连、崩溃、重启都不会留下"库里说在跑、实际没进程"的僵尸任务。
3. **交接用游标 + 增量，别重放。** 存 `(native session id, 已同步到第几回合)`，只补差额。重放会同时毁掉 prompt cache 和 harness 的内部状态。
4. **权限只能向下传，且在命令锁下复核。** 子代理模式不得宽于父；预检通过不等于执行时合法，落锁前再查一次。

---

## 八、Part 2 核查总表

Part 2 于 2026-12-02 14:25 UTC 发布，73 段、12,601 字符。它把 Part 1 的"模块怎么搭"推进到"生产怎么跑"，19 条论断逐条核查如下。

| Part 2 的论断 | 核查结果 | 一手证据 |
|---|---|---|
| MCP 是向外的工具协议，ACP 是向下的控制协议 | ✅ 成立 | ACP 官方定位：编辑器与 coding agent 之间的协议，类比 LSP；T3 `packages/effect-acp/_generated/schema-v1.gen.ts` 由规范生成类型 |
| 驱动 harness 三阶段：Headless CLI → 原生 SDK → ACP | ✅ 成立 | T3 三阶段并存：`effect-codex-app-server`（原生）＋`provider-acp`（565 KB adapter）＋各家 SDK（cursor/opencode/pi/muse） |
| 旗舰 harness 走原生私有协议，其余走 ACP | ❌ 对 T3 不成立 | T3 同时有 `ClaudeAdapterV2.ts`（原生）与 `claudeAcp.ts`（Claude 走 ACP），是双路并存 |
| ACP 采纳远未完成 | ✅ 成立，且有反证 | `ProviderAdapterRegistry`：`The legacy Grok Build ACP integration was retired.`（曾被移除） |
| 编排层能拦截底层 harness 的权限回调 | ✅ 成立 | `provider-acp/clientPolicy.ts` 的 `AcpPermissionDisposition = "allow"\|"ask"\|"deny"` + `session/request_permission` |
| 隔离三档：目录锁 / worktree / worktree 进容器 | ⚠️ 两家只做了中间一档 | T3 全树 `docker`/`container` 仅 4 处命中且全不相关；Orca `orca worktree create` 无任何容器参数 |
| 目录/文件锁 + 台账 | ❌ 两家都没有 | T3 全树 `conflict` 0 命中、`writelist\|allowlist\|writable` 0 命中 |
| Contract First（接口先行，锁死共享类型文件） | ❌ 两家都没有 | 最接近的是 T3 `workflowAgent.ts` 的 `returns: Schema.Codec`（单步输出契约，不是共享接口文件） |
| 目录归属边界（CODEOWNERS 式可写路径白名单） | ❌ 两家都没有 | T3 `codeowner\|ownership` 4 处命中全不相关；Orca 无 role 概念 |
| Merge Queue（串行化合并 + 逐条 rebase + CI） | ❌ 两家都没有 | T3 `merge.?queue` 0 命中；Orca `cli/orchestration/` 内 `requiredChecks\|ci_gate\|checkRun` 0 命中 |
| 隔离挡不住逻辑冲突 | ✅ 成立，且被代码反证 | Orca 依赖边只有"完成"语义，见 11.1 |
| Orca 是 DAG 调度（混合编排） | ⚠️ 有图无调度器 | `run-create` 注释：`A Run is a namespace and home inbox. It never schedules or places workers.` |
| T3 Code 用 workflows（混合编排） | ✅ 成立，但不是 YAML DAG | `apps/server/src/workflows/workflow.ts` 从 `effect/workflow` 导入；全树只有 2 个 YAML 文件，都不是工作流 |
| Microsoft Conductor 是确定性图编排 | ✅ 成立 | github.com/microsoft/conductor，MIT，YAML + Jinja2 条件分支，编排层零 token，约 497 stars |
| Paseo 属"高自主 Prompt + Skill"档 | ✅ 成立 | paseo.sh：自托管 daemon + `/paseo`、`/paseo-handoff`、`/paseo-committee`、`/paseo-advisor` 等 skills |
| 凭据留在外层沙箱或代理层注入 | ❌ 两家都没有 | Orca `credentialProxy\|apiKeyProxy` 0 命中；T3 是 `request_secret` 一次性 secretRef |
| 按角色收窄权限与文件工具隔离 | ⚠️ 有收窄，无角色 | T3 `resolveRuntimeMode` + `resolveAgentTools` 收窄模式与工具面，但没有路径级角色白名单 |
| 拦截并统一审批流 | ⚠️ 部分成立 | Orca `approvalEnforcement` 按 agent 取 `"provider"` 或 `"orca"`；T3 在 ACP 路径上是真拦截 |
| 别第一天就过度设计 | ✅ 成立 | 与两家的实际形态一致：都只做了最小可用的那几层 |

---

## 九、驱动层：MCP 与 ACP 方向相反

Part 2 开头那段区分是全文最准确的一段，而且能直接对上官方定义。

**ACP 官方定位**（<https://agentclientprotocol.com/>）：规范编辑器/IDE 与 coding agent 之间的通信，类比 LSP。本地 agent 作为编辑器子进程走 stdio 上的 JSON-RPC，远程走 HTTP/WebSocket（远程仍在开发）；数据表示尽量复用 MCP 的 JSON 形式，并为编码场景增加 diff 等类型；面向用户文本默认 Markdown。

**MCP 向外、ACP 向下** 这个说法站得住：

- MCP：编排器当 **SERVER**，把自己的能力暴露出去，让模型来调。
- ACP：编排器当 **CLIENT**，去驱动和打断底层 harness，接管它的会话流与权限回调。

T3 Code 的 ACP 实现规模可以说明这不是概念：

| 包 | 内容 |
|---|---|
| `packages/effect-acp` | `protocol.ts` / `schema.ts` / `rpc.ts` / `compat.ts` / `_generated/schema-v1.gen.ts`（**类型由规范生成**） |
| `packages/provider-acp` | `adapter.ts`（565,066 B，导出 `ACP_PROTOCOL = "acp.ndjson-jsonrpc"`）、`clientPolicy.ts`、`clientTerminals.ts`、`elicitationForm.ts`、`mcpOverAcpBridge.ts` |
| `packages/provider-acp-registry` | `driver.ts`、`AcpRegistrySupport.ts`，以及 `claudeAcp.ts` / `copilotAcp.ts` / `devinAcp.ts` / `droidAcp.ts` / `kimiAcp.ts` / `ompAcp.ts` / `opencodeAcp.ts` 七个 agent 适配器 |

**权限回调拦截是真的**，而且是文章所说"把各家 harness 的审批请求统一收上来"的具体实现：

```ts
// packages/provider-acp/clientPolicy.ts
type AcpPermissionDisposition = "allow" | "ask" | "deny"
const isAcpMutationKind = (kind) => kind === "edit" || kind === "delete" || kind === "move"
acpPermissionDisposition(runtimePolicy, RequestPermissionRequest)   // 按 runtimeMode 分流
```

路径防护也做得很细：`resolveAcpPermissionPath` / `acpPathIsWithinRoot` / `acpCanonicalPathForContainment`（用 realpath 解符号链接，失败即拒），`MAX_ACP_CHANGED_PATHS = 256`，注释写着 `An unknown change is never approved by a folder check.` —— **改路径未知时一律不放行**，这是正确做法。

拒绝时的报错文本来自 `adapter.ts`：

> The active T3 runtime policy requires approval for `${operation}`. Request permission with `session/request_permission` before retrying.

**但"旗舰走原生、其余走 ACP"这条对 T3 不成立。** T3 对 Claude 和 Codex 是**双路并存**：

- 原生：`ClaudeAdapterV2.ts`、`CodexAdapterV2.ts`、`packages/effect-codex-app-server/`（Codex 原生 app-server 协议）
- ACP：`provider-acp-registry/claudeAcp.ts`（解析工具名 `Agent`/`Task`、解码 `{prompt, description, model, run_in_background}`、产出 `AcpAdapterV2SubagentUpdate`）

也就是说，T3 并非"Claude 只能走原生"，而是"两条都通，按场景选"。**文章的分叉策略是对的，但把它当成已定型的行业做法，早了一步。**

ACP 注册表也是真的：`packages/contracts/src/acpRegistry.ts` 里 `ACP_REGISTRY_CDN_HOSTNAME = "cdn.agentclientprotocol.com"`，图标走 `https://cdn.agentclientprotocol.com/registry/v1/latest/${agentId}.svg`，上限 `ACP_REGISTRY_MAX_AGENTS = 512`，分发形式 `binary` / `npx` / `uvx`，完整性用 `sha256` 或 `registry` 校验。**这说明 ACP 不只是协议，还有分发层。**

而"ACP 采纳远未完成"这句，代码里有反证：

> `ProviderAdapterRegistryLookupError`：`The legacy Grok Build ACP integration was retired.`

**集成过又被移除**，比"还没接"更能说明生态不稳。

Orca 这边要更小心：它有完整的 ACP client（`handleRequest` 只处理 `session/request_permission`，其余抛 `Unknown ACP client method`），但传输层是分家的——claude 走 `claude-sdk`、codex 走 `codex-app-server`、pi 走 `jsonl-rpc`，兜底才 `handleTransport:"acp"`；ACP 覆盖的是 copilot / kimi / goose / auggie / kilo / qwen-code / cline / opencode / antigravity 这一批。**而且 `cli/orchestration/` 目录里 `acp` 零命中。** 所以在 Orca 里，ACP 是 **agent 接入协议**，不是编排控制协议。文章把它写成"编排器驱动 harness 的统一控制面"，在 Orca 上只对一部分 agent 成立。

---

## 十、隔离三档：只落地了中间那档

Part 2 把隔离从窄到宽分成三档，判断合理，但**两家的实现都停在第二档**。

**T3 Code 只有 worktree。** 隔离策略是个三选一枚举：

```ts
// packages/contracts/src/orchestrationV2.ts:858
OrchestrationV2ThreadLaunchWorkspaceStrategy =
  | { type: "root", branch? }
  | { type: "existing_worktree", worktreePath, branch? }
  | { type: "worktree", baseRef, branch?, startFromOrigin?, repositories? }
```

配套 MCP 工具是 `t3_worktree_handoff`（"Move THIS thread into a new git worktree on a new branch… The move ends the live session."）、`t3_worktree_status`、`t3_worktree_list`。并发控制靠 `WorktreeBranchSync.ts` 按 worktree 路径做 KeyedLock 串行化，注释：`Each update waits on its thread's lock, so a busy thread delays only its own worktree.`

**这里有个容易读错的文件名：`apps/server/src/project/worktreeContainer.ts` 不是 Docker 容器**，它判断的是一个目录是否"只放仓库元数据 + 多个 linked worktree"的容器目录（解析 `.git` 的 `gitdir:` 文件、跑 `git worktree list --porcelain -z`）。全树 `docker` / `container` 只有 4 处命中，全部不相关。**T3 没有任何容器级隔离。**

**Orca 只有 worktree，而且默认不开。** `--worktree current|selector|new-child|new-top-level`，但 skill 原文写的是：

> Use a new Git worktree only when the user asks or sharing would conflict.

默认 `current`，即 worker 与协调者共享工作区。`orca worktree create` 有 `--base-branch` / `--branch` / `--parent-worktree` / `--no-parent` / `--setup`，**没有任何容器或沙箱参数**。

**第一档（目录锁 + 台账）两家都没有。** T3 全树 `conflict` 0 命中、`writelist|allowlist|writable` 0 命中；Orca 也没有文件锁台账。所以文章对第一档"并行度被杀死、还会在 git 暂存区和构建产物上撞车"的批评，**在实践上不成立——因为没人真的用它**。

**第三档（worktree 进容器）两家都没有。** 这一档只出现在 Microsoft Conductor 那类"确定性图编排"项目里（Docker / Azure Container Apps 执行 profile）。**文章把三档并列讲，读者容易以为这是同代产品的三个选项，实际是"一个已实现、一个已淘汰、一个还没人做"。**

---

## 十一、隔离挡不住逻辑冲突：两家都留给了 LLM

这是 Part 2 最有价值的一段，也是被代码反向证实得最彻底的一段。

文章说：即使每个 agent 一个容器，也抓不到**逻辑冲突**——后端 agent 重构了响应字段，前端 agent 还在按旧字段写调用，两边分支各自干净，合并时构建炸。然后提出人类团队的三件实践。**核查结果是：三件实践，两家一条都没实现。**

### 11.1 依赖边只有"完成"，没有"通过"

Orca 的 `tasks` 表有 `deps TEXT NOT NULL DEFAULT '[]'` 和六态状态机，SQL 层强制就绪提升：

```js
// orcad-server.js:8679-8683  插入时即判就绪
... THEN 'pending' ELSE 'ready' END
// orcad-server.js:8701      就绪提升
promoteReadyTasks: n.every(i => this.getTask(i)?.status === "completed") && …
// orcad-server.js:8670      依赖校验
Dependency task ${i} must belong to run ${t}
```

**但"完成"就是全部语义。** skill 原文写得极直白：

> A Task that succeeds unblocks its dependents **even when its report lists problems**; if a later Task should start only on good results, start it yourself after reading the report instead of making it depend on this one.

`worker_done` 的定义也是同一个口径：**finished work is succeeded even when results are bad (e.g. tests found bugs)**。

**这意味着依赖图里没有"质量门禁"这一维。** 想让下游"等测试通过再启动"，只能靠协调者 LLM 读完报告后自己决定——而这正是文章批评的"靠 prompt 求模型"。**文章说对了问题，但它给的三件实践，恰恰是两家代码里都没有的东西。**

### 11.2 Merge Queue：零实现

| 实现 | 最接近的机制 | 差在哪 |
|---|---|---|
| T3 Code | `PullRequestSyncReactor.ts`（43 KB，跟踪 mergeability / rebaseRequired / mergedAt）＋ `githubStackRebase.ts` 的 `cascadeRebaseStack` | 是**栈式 rebase** 与 PR 状态等待，不是串行化合并队列 |
| Orca | `mergeQueueRequired` 仅在 GitHub GraphQL PR 查询里透传（`mergeQueue(branch:$branch)`、`type==="MERGE_QUEUE"`） | 只是**给人看的 PR 状态**，不触发任何编排行为 |

T3 的冲突报错文本反而很说明问题：

> `GitHubStackRebaseConflictError`：`PR #N conflicts with the layer below it. M layers were rebased; resolve #N with `gh stack rebase` and push.`

**它把冲突交回给人/给 agent 手动解，而不是自动重排。** 这就是"没有合并队列"的样子。

Orca 侧更彻底：`cli/` 与 `shared/` 中 `mergequeue|merge_queue` 零命中；`cli/orchestration/` 内 `requiredChecks|statusChecks|ci_gate|checkRun` 零命中；orchestration 的 33 个动词里没有 merge / rebase / ci。**编排层根本不碰合并这件事。**

### 11.3 Contract First 与目录归属：零实现

- **Contract First**：两家都没有"先锁死共享接口文件、下游并行对着同一份契约写"的机制。最接近的是 T3 `workflowAgent.ts` 的 `returns: Schema.Codec`——但那是**单步输出契约**（校验这一步返回什么），不是**共享接口文件**。
- **目录归属边界**：T3 `codeowner|ownership` 4 处命中全不相关；Orca 没有 role 概念。两家的收窄都是**工具面**（哪些工具能调）而不是**路径面**（哪些目录能写）。

**所以 Part 2 这一段应该这样读：它描述的是"正确的下一步"，不是"现在的行业做法"。** 谁照着它以为 Orca/T3 已经解决了逻辑冲突，上线就会撞墙。

---

## 十二、自动化哲学三档：Orca 有图无调度器，T3 是代码不是 YAML

三档划分成立，但两处描述要修正。

### 12.1 Microsoft Conductor：举例成立

github.com/microsoft/conductor，MIT，Python，2026-05-14 发布。YAML 定义工作流 + Jinja2 表达式做条件分支，**编排层零 token**；支持 GitHub Copilot SDK 与 Anthropic Agents SDK；有并行执行、脚本步骤、human gates、子工作流、实时 DAG 看板。约 497 stars / 77 forks。**"确定性图编排"这一档的举例准确。**

### 12.2 Orca：有依赖图，没有调度器

这是最需要修正的一处。Orca 确实有：

- 依赖图（`deps`）与六态状态机（`pending/ready/dispatched/completed/failed/blocked`）
- SQL 层强制的就绪提升（见 11.1）
- `decision_gates` 表（`status ∈ {pending, resolved, timeout}`，带 `task_id` / `question` / `options` / `resolution`）

但**没有常驻调度器**。`run-create` 的注释就是定论：

> A Run is a namespace and home inbox. **It never schedules or places workers.**

skill 里的调度方式是**每个回合由协调者 LLM 自己取就绪任务**：

> On every wake, start the Tasks `task-list --ready` shows.

并发上限也不是硬编码的，而是 skill 的建议：一次最多约 4 个 worker（`references/parallel-start.md`）。**所以 Orca 是"状态机 + 信箱 + 租约"，不是"DAG 调度器"。** 文章把它当确定性外框举例，方向对（外层确实是确定性代码），但"调度"这个词会让人以为有个调度循环——那是 LLM 在做。

`decision_gates` 值得单独记：开 gate 会**强推任务为 blocked 并结束活跃 Dispatch**，且只能由该 Dispatch 的属主 resolve（`consumer_fenced`）；`timeout` 状态**不会自动解锁**。这是把"等人决定"做成了状态机，比"发条消息问人"可靠得多。

### 12.3 T3 Code：workflows 是 TypeScript，不是 YAML

T3 的 `apps/server/src/workflows/` 有 22 个文件，核心是 `workflow.ts`（49 KB）、`WorkflowEngine.ts`（68 KB）、`WorkflowForge.ts`（22 KB）、`workflowAgent.ts`（27 KB）。

**关键：全树只有 2 个 YAML 文件**（`apps/mobile/.swiftlint.yml`、`detekt.yml`），**都不是工作流定义**。T3 的工作流是 TypeScript 代码：

```ts
// apps/server/src/workflows/workflow.ts 文件头
// The author-facing primitives. A workflow body is replayed after a restart,
// so anything that touches the world goes through `step`; these are all a body may use.
import { Activity, DurableClock, DurableDeferred, Workflow, WorkflowEngine } from "effect/workflow"
```

**"重启后重放、所以凡是碰外部世界的事都必须走 `step`"**——这是持久化工作流的正确定义，比 YAML DAG 更强（可调试、可类型检查），但也更重。

导出的原语说明它的能力边界：`step`、`sleep`、`wait`、`waitAs`、`claim`、`journaled`、`within`、`stop`、`skip`、`text`、`title`、`tags`、`subject`，错误类型 `StepFailed` / `WorkflowStop`，以及 `RunContext` 的 `placeAsked(name, pool, size)` / `placeLeft` / `placesFreed`。

**`placeAsked` 就是并发信号量**：池化占位、`wait` 的 `kind` 可为 `"wait"|"ask"|"queue"`。这是"确定性外框控制并发"的真实机制，不是靠 prompt 限制。

`workflowAgent.ts` 的 `agent()` 把 Part 1 和 Part 2 缝在一起了：

```ts
agent({ brief, returns, model, project, environment, thread, issue,
        timeout, quiet, title, workspace, runtimeMode, interactionMode })
```

`workspace` 直接就是 10 节那个 worktree 三选一策略，`runtimeMode` / `interactionMode` 就是第五节的权限档位，`returns` 是输出契约，`quiet` 是"等唤醒"的超时语义，`CORRECTIONS = 2` 表示最多重试 2 轮。**一个函数调用就同时指定了隔离层级、权限档位、输出契约和唤醒语义**——这是全文里最值得抄的一处 API 设计。

还有 `ask()`（人机问答门，配 `AskChoice` / `AskLink` / `AskAnswer`）和 `WorkflowForge.ts` 的 `PullRequestUntil = "checks" | "merged" | "closed"`——**workflow 可以"等某个 PR 到 checks 通过/合并/关闭"再继续**。这是 T3 里最接近"质量门禁"的东西，但它等的是 **PR 状态**，不是**测试结果本身**。

触发器在 `triggers.ts`：webhook（`/api/hooks/<hookId>/<token>`，token 用常量时间比较）与定时 schedule。

**结论：文章的"混合编排"三档划分对，但 T3 那一格应写成"确定性代码外框 + 每步挂自主 agent"，不是"YAML DAG"。** 而且 T3 的外框比 Orca 硬——Orca 的"就绪→启动"是 LLM 每回合做的，T3 的是引擎做的。

---

## 十三、外层沙箱三职责：只落地了一个，而且不是沙箱

Part 2 给外层沙箱列了三个职责。核查下来，**两家都没有真正的"外层沙箱"这个进程/容器，三个职责里只有一个部分落地。**

### 13.1 凭据留在外层、由代理按策略注入 —— 两家都没有

**Orca**：`credentialProxy|apiKeyProxy` 零命中。唯一的剥离机制是 `scrubEnvironment`，而它剥的全是 **Orca 自己的路由/身份/钩子 token**：

```
ORCA_PANE_KEY / ORCA_TAB_ID / ORCA_WORKTREE_ID / ORCA_AGENT_LAUNCH_TOKEN
ORCA_AGENT_PANE / ORCA_AGENT_LAUNCH / ORCA_AGENT_HOOK_PORT / ORCA_AGENT_HOOK_TOKEN
```

而且 scoped 剥离只对 antigravity、copilot（`delete e.COPILOT_ALLOW_ALL`）、opencode 三个 agent 生效。**claude 和 codex 没有 `scrubEnvironment`** —— 用户的 API key 随环境原样进入 worker。这和文章说的"凭据留在外层"正好相反。

**T3 Code**：有 `request_secret`，但机制不同——**按请求一次性签发**，不是代理注入：

> Ask for secrets in a private card, one value per single-line input… Returns one-use `secretRef`, or `delivery: "file"` a file read only in its command, e.g. `adb pair <ip:port> "$(cat <file>)"`.

配套 `secrets/SecretRequests.ts`、`auth/ServerSecretStore.ts`、`secret-provider-core/src/server/SecretResolver.ts`、`secret-provider-onepassword`。**方向是对的（密钥不进 prompt、一次性、可只读一次），但没有 outbound proxy 层**，出站请求不会按策略注入凭据。

### 13.2 按角色收窄权限与文件工具隔离 —— 有收窄，没有角色

**Orca 没有 role 概念**（`grep -i '\brole\b'` 只有 2 处 `findEffectId(effects, kind, role)`，与权限无关）。真实机制是作用域授权：

```js
// orcad-server.js:11178  orchestration.workerStart
access: { kind: "writes", caller: "from", server: "on",
          targets: { task:"task", parent:"task", deps:"task",
                     run:"run", retryOf:"dispatch", terminal:"worker" } }
permission: "workspace"
```

`--dispatch-capability` 是**属主自证用的 bearer token**（`task-handlers.js` 读取后塞进 RPC 信封，日志里与 `--pairing-code` 一起做脱敏）。**这是"这个 Dispatch 能碰哪些实体"，不是"这个角色的 agent 能写哪些目录"。**

**T3 有模式收窄与工具面收窄**：`resolveRuntimeMode`（子不得宽于父）、`DispatchModeLimit`（命令锁下复核）、`resolveAgentTools(settings, projectId, threadOverrides?)`（按项目/线程裁剪 MCP server 与 skill）、`McpToolExposure` 的 `hiddenFromOutsideClients` / `EnabledWhen`（派出去的子代理看不到某些工具）。**但同样没有路径级角色白名单。**

文章说"在 OS 和容器层强制边界，比在 prompt 里求模型不要改代码可靠一百倍"——**这句完全正确，而且恰好指出了两家的缺口：它们都只有 prompt 层和工具层的边界，没有 OS 层的。**

### 13.3 拦截并统一审批流 —— 部分成立

**Orca**：有 `orchestration approve`（`hidden: true`）与 `deny`，服务端写入通道 `orchestration.approvalAnswer`，事件流 `orchestration.workerApprovalsSubscribe`（localOnly）。但有两个前提：

1. `approve` 的注释：`Refused unless the user turned on "Let coordinators approve worker permission prompts" in Orca's settings on the machine running the worker` —— **默认关**。
2. `deny` 的注释：`Orca picks the prompt's own refuse-once option, never a standing rule or a stop, and refuses when there is none.` —— 只能拒绝一次，不能设常驻规则。
3. `approvalEnforcement` 按 agent 取值：claude / codex / opencode 等是 `"provider"`（各家 harness 自己审批），只有部分是 `"orca"`。

**所以 Orca 的"统一审批"只对部分 agent 成立，且需要用户手动开开关。**

**T3 Code**：在 ACP 路径上是真拦截（`clientPolicy.ts` 的 allow/ask/deny + `session/request_permission`），在原生路径上由各家自己的机制处理。**比 Orca 完整，但仍不是"所有 agent 都收上来"。**

---

## 十四、Part 2 最该记住的一条

**"隔离挡不住逻辑冲突"这句话，被两家的代码反向证实了。**

它们都做了物理隔离（worktree），都没有做逻辑隔离（接口契约 / 目录归属 / 合并队列）。依赖边只有"完成"语义，`worker_done` 明确写着"测试发现 bug 也算 succeeded"。**换句话说：编排器把"并行"解决了，把"合并"留给了人。**

这解释了为什么这类工具在生产里最常见的故障不是崩溃，而是**合并阶段的一连串返工**。文章给的三件实践（Contract First / 目录归属 / Merge Queue）是正解，但**截至 2026-12，它们还只是设计建议，没有任何一家开源实现落地**。

如果你要自研编排器，**这三件的优先级应该高于任何"更聪明的调度算法"**——因为调度算法错了只是慢，合并冲突没管住是会持续烧钱返工的。

## 十五、Part 2 之后：作者回复与社区追问

Part 2 于 2026-12-02 14:25 UTC 发布后，作者在推文下回复了 27 条评论，中文社区也在同步跟进。这一节补三类内容：**作者自己说的、比文章更诚实的话**；**社区提出的三个追问**（其中两个我做了新的代码核查）；**中文版与二次创作**。

### 15.1 作者在回复里说了四句比文章更诚实的话

| 原话（英文原文） | 出处推文 | 含义 |
|---|---|---|
| `haha, that just showing you tp build one, but not a solid one` | 2128181889559330972 | **作者自认 Part 1 只是「展示怎么搭」，不是「给你一个稳的」**。有人反驳「都 50 万阅读了还叫 demo」，他没反驳，只是这句。 |
| `Absolutely. In most conditions, agent problems are just a new version of database and distributed system problems` | 2128172664770662648 | 作者把多 agent 故障**直接归约为数据库与分布式系统问题**。这正好是我前面四层骨架想表达的同一件事，但他说得比文章更准。 |
| `Most failures happen when a state shift to another` | 2128172273689596064 | 回应「多 agent 交易编排最难的是并发冷启动风暴」：作者认为**真正的坑在状态迁移，不在并发本身**。 |
| `idk...Thatzs how agent engineer call it. It sounds more like agents are living within a restricted emvironment` | 2128318243031187639 | 有人问「为什么叫 sandbox 而不是 container」，作者答这是**agent 工程师的行话**。也就是说，第十三节讲的「外层沙箱」在作者嘴里是一类**语境**，不是一套机制。 |

另有一条值得记：有人问「包-lock.json 被两个 agent 同时改是我最喜欢的新合并冲突」，作者回 `Your agents do need some restrictions`——**把第十一节那套「逻辑隔离」的建议压缩成一句话**。

被问到「有没有 Part 3 和 4」，作者答 `看看有没有灵感吧哈哈`。**截至 2026-12-03，没有 Part 3 承诺，时间线上也没有。**作者最新一条推文（2026-12-02 19:13 UTC）是把 Part 2 的核心论点单独抽出来讲：`MCP is an outward tool protocol... ACP is a downward control protocol`（1720 阅读 / 5 赞）。

### 15.2 追问一：Claude Code 明明能互相派活了，为什么还要 T3 和 Orca？

这是 @Edison_aware 在 2026-12-03 提出的追问（推文 2128331262716953063、2128320953679749608）：**「Claude Code 和 AGY 明明都能让多个 Agent 互相派活了，为什么 T3、Orca 还要再做一套编排？」**

这个问题问得很准，而且我把它查到了底——**Claude Code 的 Agent Teams 已经有一个完整的最小编排面**，之前几轮我只核到「每个队友一个本地 JSON 收件箱」，其实还有更多：

| 机制 | 代码事实 | 出处 |
|---|---|---|
| 共享任务列表 | 落盘在 `<config>/tasks/<listId>/<agent>.json`，`N0(e)=J(rt(),"tasks",t$(e))`、`D(e,n)=J(N0(e),`${t$(n)}.json`)` | 2.1.333 二进制 |
| 依赖边 | 任务结构体含 `blocks: string[]` 与 `blockedBy: string[]` | 同上，schema `tt` |
| 认领语义 | 提示词原文：找 `status: "pending"`、无 owner、`blockedBy` 为空的任务，再用 `TaskUpdate` 设 owner 认领 | 同上，TaskList / Teammate Workflow 提示 |
| 派单通道 | 认领时通过邮箱投一条 `type: "task_assignment"` 消息给被指派者，带 `assignedBy` | 同上，认领代码分支 |
| 列表作用域 | 列表 ID 取自 `CLAUDE_CODE_TASK_LIST_ID` → `sessionListId` → 团队名 → 项目名 | `Kk()` |
| 开关 | `CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS` + 灰度开关 `tengu_amber_flint` | `Ni()` |

**但它缺的东西，恰好就是 Orca 和 T3 的立身之本。**在同一份二进制里检索：`outbox` / `Outbox` / `transactional` / `dispatch_context` / `launch_token` / `capability_hash` / `AppThread` / `ProviderThread` **全部零命中**（`outbox` 的命中全是 markdown 语言名 `outbox_tray`，`fenced` 的 43 次命中全是 `fenced-code-language` 和 shell 沙箱文案，**不是消息 fencing**）。也就是说：

- 没有事务性 outbox → 没有「状态与派发同事务提交」
- 没有消息 fencing → 没有「过期派发回传直接丢弃」
- 没有 provider 会话交接 → 换 agent 就是重开上下文

**更值得玩味的是：Claude Code 的任务状态只有三态**——`status: "pending" | "in_progress" | "completed"`，**没有 `blocked`、没有 `failed`**，依赖只靠 `blocks` / `blockedBy` 两个数组表达。于是它的依赖边语义也和 Orca 完全一样：**只认「上游完成了」，不认「上游通过了测试」。**

**这就把第十一节的结论从「Orca 和 T3 两家的问题」升级成「这是整个品类的通病」。**三家三种实现（Claude Code Agent Teams、Orca 的 tasks 表、T3 Code 的 workflows），依赖边全都只有「完成」一种语义——**没有任何一家把「质量门禁」做进依赖图。**文章开的药方（Contract First / 目录归属 / Merge Queue）是唯一正确的方向，但现状比文章暗示的还要落后一档。

### 15.3 追问二：worktree 隔离的是知识工作目录，不是整个执行环境

@Edison_aware 另一条（推文 2128325563794489748）：**「给每个 Agent 分配一个 Git Worktree……但数据库呢？两个 Agent 都没碰对方的代码，却可能同时操作同一个测试数据库。因为 Worktree 隔离的是知识工作目录，不是整个执行环境。」**

**这个补充是对的，而且它补的正是第十一节的第二个缺口。**文章把隔离分成三档（目录锁 / worktree / worktree 进容器），但整篇文章没提第三个共享面：**worktree 复制的是代码，不是运行时**。核查两家的实现，运行时这一层是完全没有的：

- **端口**：T3 全树 `docker` / `container` 仅 4 处命中且全不相关；`orca worktree create` 只有 `--base-branch` / `--branch` / `--parent-worktree` / `--no-parent` / `--setup`，**没有任何容器或网络命名空间参数**。两个 worker 同时起 dev server 会撞端口。
- **数据库与缓存**：无任何隔离机制。Orca 的 `scrubEnvironment` 剥的是 Orca 自己的 token，不是数据库连接；T3 的 `request_secret` 是一次性签发，不影响连接串共享。
- **注意 T3 的 `project/worktreeContainer.ts` 不是容器**：它判断的是一个目录是否只放仓库元数据 + linked worktree（解析 `.git` 里的 `gitdir:` 文件、跑 `git worktree list --porcelain -z`），名字里的 container 是「容器」的比喻用法。

所以完整的隔离清单应该是**四条**而不是三条：**代码（worktree）、端口、数据库、凭据**。两家只做了第一条。

### 15.4 追问三：沙箱里的 agent 还能访问公网，还算隔离吗

@Edison_aware 第三条（推文 2128374606964944954）：**「沙箱里的 Agent 如果能访问公网，还算真正隔离吗？文件系统隔离、网络隔离和凭据隔离，哪一层最容易被忽略？」**

这个问题在协议层有一个现成答案，而且能解释第十三节「为什么统一审批流是可以实现的」：

**ACP 的设计把文件系统「反转」了。**agent 不能直接碰磁盘，只能通过 `fs/read_text_file` 请 client 代做（Agent Client Protocol 官方文档明确说明 agent 不直接访问文件系统）。**于是三件事全部落到 client 侧统一处理：权限判定、变更追踪、沙箱边界。**这就是「统一审批流」在协议层能成立的技术根因——不是作者想象的，是 ACP 规范给的基础。

**但网络层和凭据层两家都还没做**：T3 与 Orca 都没有 outbound proxy 层（`credentialProxy` / `apiKeyProxy` 零命中），凭据是随环境进 worker 的，公网出口也没有限制。

### 15.5 中文版、宝玉的解读，与 Orbital

- **中文版 Part 2 已出**：@Edison_aware 于 2026-12-02 15:38 UTC 发布《【译】如何从零构建一个多智能体编排器（下）》（<https://x.com/i/article/2128149711706333185>，70 段 / 4,272 字符）。**我逐条比对过，忠实无增删**：英文 `This single rule eliminates roughly 80% of integration conflicts.` 对中文「单这一条规则，就能消掉大约 80% 的集成冲突」；`supporting five or six mainstream agents meant writing and maintaining five or six separate adapter layers` 对「要支持五六个主流 Agent，就得写、还得维护五六套独立的适配层」；六个二级标题一一对应；结尾保留「⚠️ 架构上的取舍，仍然得由人来想」。
- **宝玉（@dotey）2026-12-01 09:22 发了中文解读视频**（推文 2127694846206861746，**6.5 万阅读 / 481 赞**，两段共 13 分钟）。他把四层骨架讲成中文版的四个问题：模型怎么知道能叫队友（MCP 还是命令行加 Skill）／队友之间怎么传话（调函数还是信箱）／程序崩了怎么办（事务性发件箱和派单号）／换模型会不会失忆（总账加书签，只补缺的几轮）。**作者本人转发过**（推文 2127704446536982558）。这是这套四层框架第一次被完整地译成中文语汇，也是我这份核查里「四层」这个切分最站得住脚的一次外部印证。
- **Orbital**：@Edison_aware 在推文 2128336892244668847 介绍了一个新开源项目，说它「以项目为中心而非 agent 会话为中心」。**我核实后要更正两处**：项目真身是 **zqiren/Orbital**（⭐1,225 / GPL-3.0 / Python / 2026-12-02 仍在推提交，2026-09-18 上过 Hacker News 首页，slogan `Context is yours. Agents are replaceable.`），而他转述时写的账号 `@keane42443` **在 GitHub 上不存在**（`gh api users/keane42443` 返回 404）。Orbital 把上下文存成项目目录里的普通 Markdown（`PROJECT_STATE.md` / `DECISIONS.md` / `LESSONS.md` + 任务队列 + 产出），派哪个 coding agent 都能接。**它是第四条路线：治理上下文，而不是编排 agent。**
- **AGY（Google Antigravity）**：社区追问里提到它已有 Orchestrator / Subagents / Swarm。我只查到插件层（`jtaroreh/agystack` ⭐147、`agy-agent-swarm-director`、`agy-swarm-pi` 等）与二手资料（Antigravity 2.0 的 App / `agy` CLI / SDK / 企业云共享同一 harness，含并行 Subagents 与 `/swarm` 组 PM+Coder+QA 团队）。**本机没装 agy，我没做源码核查**，因此上面把这条标为「部分成立」而不是「成立」。

### 15.6 这一轮补充核查的 9 条

| 论断 | 判定 | 一手证据 |
|---|---|---|
| Part 2 原文在 12-03 未改稿 | 成立 | 两次抓取全文按全部 block 类型拼接后逐字一致 |
| 作者自认 Part 1「不是 solid 的一个」 | 成立 | 推文回复 2128181889559330972 |
| 作者把多 agent 故障归约为数据库／分布式系统问题 | 成立 | 推文回复 2128172664770662648 |
| Claude Code Agent Teams 已有共享任务列表与依赖边 | 成立 | `<config>/tasks/<listId>/<agent>.json`；schema `blocks` / `blockedBy` |
| Claude Code Agent Teams 已有队友派单通道 | 成立 | 认领时投递 `type: "task_assignment"` 消息 |
| Claude Code 没有 outbox / fencing / provider 交接 | 成立 | `outbox`、`transactional`、`launch_token`、`AppThread`、`ProviderThread` 全零命中 |
| 依赖边只有「完成」语义是品类通病，不是 Orca 一家 | 成立 | Claude Code 状态仅三态 + Orca skill 原文 + T3 无 CI 门禁 |
| worktree 只隔离代码，不隔离端口、数据库、凭据 | 成立 | 两家无容器／网络参数；T3 的 `worktreeContainer.ts` 非 Docker |
| AGY / Antigravity 已有 Orchestrator / Subagents / Swarm | 部分成立 | 插件层与公开资料可查，本机未装，未做源码核查 |

---

## 十六、风险与待确认

- **版本漂移**：本文所有行号基于 2026-12-02/03 的 main 分支与 Orca v1.4.285，代码变动后会失效。复核请看文末命令，而不是只信行号。
- **Part 2 已发布**：作者 12-01 预告、12-02 14:25 UTC 实际发布（73 段，12,601 字符），本文第八至十四节即对其核查。原第八节"Part 2 未发布"的说明已作废。
- **Part 2 未提"第五层"**：我在第五节补的"权限只能收窄"（`resolveRuntimeMode` + `DispatchModeLimit`）在 Part 2 里**没有对应章节**——Part 2 讲的是外层沙箱的权限，不是父子代理的模式传递。这条仍是我读代码的补充，不是读他的续篇。
- **Codex 只核到 V2/V3 的邮箱与投递模式**，未实测其调度与预算行为。
- **Orca 结论基于未打包的 CLI JS 与单行主 bundle（19.4 MB）**，主 bundle 是压缩过的，字符串定位可靠但控制流推断有误差；关键结论均已用 DB schema 或 CLI 帮助文本二次确认。
- **未覆盖**：LangGraph、AutoGen、CrewAI 这类"编排框架"，以及 Anthropic 的 Agent SDK。文章讲的是"编排既有 coding agent"这一类，与它们不同层，不能混比。Part 2 提到的 Microsoft Conductor 只做了形态核实（YAML + Jinja2 + 零编排 token），未逐行读其调度器实现。
- **AGY（Google Antigravity）未做源码核查**：第十五节那条只查到插件层与二手资料，本机未装 `agy`，因此判定为"部分成立"而非"成立"。社区追问的另一半（Claude Code）已做了二进制级核查，结论可靠。
- **Orbital 的账号已更正**：社区转述写的是 `@keane42443`（`gh api` 返回 404 Not Found），真身是 `zqiren/Orbital`。**转述可能还有别的错，本文引用的一手证据均已自行复核。**
- **回复区的引语为英文原文**：第十五节表格里的作者原话我保留了英文，未做翻译，以避免转译失真；上下文用中文说明。

---

## 附：如何复核

```bash
# 原文全文（无需登录 X）—— Part 1
curl -s https://api.fxtwitter.com/ErwinWu000/status/2127418399672463751 \
  | jq -r '.tweet.article | .title, (.content.blocks[]?.text)'

# Part 2 全文
curl -s https://api.fxtwitter.com/ErwinWu000/status/2128133510900883789 \
  | jq -r '.tweet.article | .title, (.content.blocks[]?.text)'

# T3 Code：能力注入与延迟披露
curl -sSL https://raw.githubusercontent.com/pingdotgg/t3code/main/apps/server/src/mcp/McpToolExposure.ts | head -30
curl -sSL https://raw.githubusercontent.com/pingdotgg/t3code/main/apps/server/src/mcp/delegatedTaskModes.ts | sed -n '39,60p'

# T3 Code：workflows 是代码不是 YAML（全树只有 2 个 yml，都不是工作流）
curl -sSL https://raw.githubusercontent.com/pingdotgg/t3code/main/apps/server/src/workflows/workflow.ts | head -20
curl -sSL https://raw.githubusercontent.com/pingdotgg/t3code/main/apps/server/src/workflows/workflowAgent.ts | sed -n '34,60p'

# T3 Code：ACP 权限回调拦截
curl -sSL https://raw.githubusercontent.com/pingdotgg/t3code/main/packages/provider-acp/clientPolicy.ts | grep -n 'AcpPermissionDisposition\|isAcpMutationKind' | head

# Orca：本地编排 skill 全文 + 数据库结构
orca skills get orchestration
sqlite3 ~/Library/Application\ Support/Orca/orchestration.db '.schema tasks'
sqlite3 ~/Library/Application\ Support/Orca/orchestration.db '.schema decision_gates'

# Orca：确认没有 merge queue / 没有容器隔离
orca worktree create --help          # 无任何容器参数
orca orchestration run-create --help # "A Run is a namespace and home inbox. It never schedules or places workers."

# Claude Code：队友 inbox 路径
strings ~/.local/share/claude/versions/$(claude --version 2>/dev/null | awk '{print $1}') \
  | grep -m5 'TeammateMailbox'

# Codex：邮箱在内存
curl -sSL https://raw.githubusercontent.com/openai/codex/main/codex-rs/core/src/agent/control/mailbox.rs | sed -n '1,30p'

# Claude Code：Agent Teams 的共享任务列表（路径与三态状态）
strings ~/.local/share/claude/versions/$(claude --version 2>/dev/null | awk '{print $1}') \
  | grep -m3 '"tasks"'
strings ~/.local/share/claude/versions/$(claude --version 2>/dev/null | awk '{print $1}') \
  | grep -m3 'task_assignment'

# Claude Code 没有 outbox / fencing / provider 交接（应全部零命中）
for k in Outbox transactional launch_token AppThread ProviderThread; do
  printf '%s: %s\n' "$k" "$(strings ~/.local/share/claude/versions/$(claude --version 2>/dev/null | awk '{print $1}') | grep -c "$k")"
done

# 中文版 Part 2（Edison_aware 译）
curl -s https://api.fxtwitter.com/Edison_aware/status/2128151933399744855 \
  | jq -r '.tweet.article | .title, (.content.blocks[]?.text)'

# Orbital：真身是 zqiren/Orbital，转述里的 keane42443 不存在
gh api users/zqiren/Orbital --jq '.stargazers_count, .license.spdx_id, .pushed_at'
gh api users/keane42443 2>&1 | head -2
```

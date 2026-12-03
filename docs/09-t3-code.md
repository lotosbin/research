# T3 Code 调研：宿主机上的 Coding Agent 控制面

> 调研日期：2026-12-03
>
> 调研对象：pingdotgg/t3code main 分支（官方文档与源码）
>
> 调研方法：官方 README、架构文档、用户文档、源码路径和 GitHub API 一手核验
> 方法边界：未安装或运行 T3 Code；不做订阅配额、移动端体验或性能基准实测

## 一句话结论

**T3 Code 是一个运行在工作区宿主机上的 Coding Agent 控制面，不是 Agent Harness，也不是云端 Agent 集群。**

桌面、Web 和手机只是控制客户端。执行层仍在宿主机：启动 provider 进程、运行终端、读写文件、创建 Git worktree、保存 SQLite 状态，并把审批和远程连接路由给用户。

它最适合个人开发机或受控团队主机上的“远程管理多个可信 Coding Agent”。它不是不可信仓库执行沙箱，也不是多租户容器平台。

## 1. 它是什么

官方文档将 T3 Code 定义为 **open-source control plane for coding agents**。仓库本身不训练模型，也不重新实现 Agent 工具循环。

T3 Code 驱动已有 Agent：

- Claude Code
- Codex
- Grok Build
- OpenCode
- Google Antigravity
- Kiro
- Pi
- Muse Code
- fx
- ACP Registry 中的第三方 Agent

T3 不出售模型额度。用户使用已有订阅、API Key 或本地登录状态。官方 FAQ 明确写到：T3 不是 Harness；Harness 是 Claude Agent SDK、Codex App Server 那一层，把模型变成具有工具循环的 Agent。

### 核心运行形态

```text
桌面 / Web / 手机
        │ 认证 RPC / WebSocket
        ▼
T3 server（宿主机、服务器或 WSL）
  ├─ Provider adapters
  ├─ ACP / MCP
  ├─ Thread / Worktree / Git
  ├─ SQLite event + projection + outbox
  └─ Terminal / Filesystem
        │
        ▼
Claude / Codex / OpenCode / ACP Agent
```

一手证据：

- `docs/internals/01_architecture.md`
- `apps/server/src/orchestration-v2/EffectWorker.ts`
- `apps/server/src/orchestration-v2/EventSink.ts`
- `apps/server/src/persistence/initializeV2Database.ts`

## 2. 架构层次

### Server

`apps/server` 负责执行与状态的真正所有权：

- provider 子进程
- terminal
- Git 与 checkpoint
- worktree
- 文件
- SQLite 持久化
- 外部 MCP 与远程环境认证

### Client runtime

`packages/client-runtime` 管理跨桌面、Web、移动端的连接、重连与多环境状态。客户端负责平台服务和界面，不拥有宿主机的文件系统、凭据或 provider 状态。

### Contracts

`packages/contracts` 是跨客户端和服务端版本的类型化协议。客户端不能把 socket 登录误当作全部方法授权；每个 RPC 都要做单独 scope 检查。

### Providers

`packages/provider-*` 隐藏 provider 之间的协议差异。编排层读取能力，不直接耦合 provider 名称。

## 3. Thread 与 Worktree 隔离

### Thread 隔离

T3 的 thread 是持久会话和任务单位；provider 可以为不同 thread 建立独立 runtime 或原生 session。

它提供：

- 逻辑线程隔离
- provider session 隔离
- 子任务模式收紧
- Git worktree 隔离
- 进程级 provider 进程管理

源码证据：

- `apps/server/src/persistence/Migrations/004_ProviderSessionRuntime.ts`
- `apps/server/src/orchestration-v2/Subagents.ts`
- `apps/server/src/mcp/delegatedTaskModes.ts`
- `apps/server/src/orchestration-v2/DispatchModeLimit.ts`

但这里没有容器级或 OS 用户级沙箱。Thread 隔离不能阻止 Agent 通过宿主 OS 权限读写同一台机器上的文件。

### Worktree 隔离

Worktree 是 Git 原生 linked worktree，不是 Docker 容器。

源码会识别：

- bare repository
- linked worktree
- worktree container 布局
- 普通 checkout

工作目录由 Git 的 `worktree list --porcelain -z` 定位，并通过 `rev-parse --absolute-git-dir` 与 `--git-common-dir` 防止误删别的仓库。

源码证据：

- `apps/server/src/project/worktreeContainer.ts`
- `apps/server/src/vcs/worktreeRemoval.ts`

关键限制：

- worktree 隔离代码，不隔离逻辑冲突
- worktree 隔离文件，不隔离网络
- worktree 隔离进程，不隔离宿主凭据
- submodule、Git hook 和 symlink 仍受宿主环境约束

## 4. ACP 与 MCP

### ACP：接入 Coding Agent

ACP（Agent Client Protocol）是 T3 接入第三方 Agent 的协议路径。

官方文档支持：

- ACP Registry agent
- 本地 ACP executable
- ACP v2 协议协商
- ACP v1 自动回退
- 第三方 Agent 独立登录与模型选项
- 原生 session 导入

源码证据：

- `packages/provider-acp/src/server/adapter.ts`
- `packages/provider-acp/src/server/AcpSessionRuntime.ts`
- `packages/provider-acp/src/server/clientPolicy.ts`
- `packages/provider-acp-registry/src/server/AcpRegistrySupport.ts`

ACP 能力不等于安全证明。Registry agent 是第三方代码；T3 可校验安装包 SHA-256，但仍需要信任 Agent 本身。

### MCP：对外暴露工具与运行线程

MCP 是外部 Agent、终端和云助手连接 T3 的桥。

外部 MCP client 可：

- 列出项目和线程
- 启动线程
- 发消息
- 等待回复
- 读取事件
- 调用受授权的工具

源码会静态声明每个 MCP 工具的 access level，并由 handler 在运行时再次拒绝错误 audience。

源码证据：

- `apps/server/src/mcp/McpToolExposure.ts`
- `apps/server/src/mcp/McpToolAccess.ts`
- `apps/server/src/mcp/toolkits/orchestrator/tools.ts`
- `apps/server/src/auth/McpOAuth.ts`

一句话区别：**ACP 把外部或官方 Harness 接进 T3；MCP 把 T3 的线程、项目和能力暴露给外部 Agent。**

## 5. 权限模式

T3 文档定义四种模式：

| 模式 | 行为 |
|---|---|
| Supervised | 命令和文件改动需审批 |
| Auto-accept edits | 自动接受文件编辑，命令和其他动作仍可能询问 |
| Auto | 用 provider 的自动审查；风险动作询问 |
| Full access | 不等待批准地运行命令和编辑 |

新线程默认是 Full access。管理员可以通过托管策略锁定最大模式。

### 权限是组合体

权限不是单一开关，而是：

- thread runtime mode
- provider 自己的权限策略
- ACP request/permission disposition
- MCP scope
- 子任务 dispatch limit
- 管理员 maxRuntimeMode
- 执行前后的重复检查

源码证据：

- `docs/user/permission-modes.md`
- `apps/server/src/mcp/delegatedTaskModes.ts`
- `apps/server/src/orchestration-v2/DispatchModeLimit.ts`
- `packages/provider-acp/src/server/clientPolicy.ts`
- `apps/server/src/auth/RpcAuthorization.ts`

### Git push hook

低于 Full access 时，使用 T3 内置 PR 工具推送会触发 hook 审批。

T3 会：

1. 检查 `pre-push`、`reference-transaction` 和配置中的 hook
2. 把 hook 内容摘要交给用户批准
3. 默认禁用其他未批准 hook
4. 推送前再次读取 hook，防止批准后文件被篡改
5. 若 hook 改动、无法读取或启动失败，则拒绝推送

直接执行 `git push` 或 `gh pr create` 不走这套摘要审批，而要遵循 provider 的普通命令审批规则。

## 6. SQLite 状态与容错

T3 使用本地 SQLite 保存持久化状态。架构采用：

- event log
- persisted projections
- command receipts
- effect outbox
- effect worker

设计规则是：先提交数据库事务，再通知外部 effect worker；acknowledge 表示 intent 已提交，不代表 provider 已完成工作。

事件日志只保留有界 replay window，不保证能完整重建全部历史。

源码证据：

- `apps/server/src/persistence/OrchestrationEventStore.ts`
- `apps/server/src/persistence/OrchestrationCommandReceipts.ts`
- `apps/server/src/orchestration-v2/ProjectionStore.ts`
- `apps/server/src/orchestration-v2/EventSink.ts`
- `apps/server/src/orchestration-v2/EffectOutbox.ts`
- `apps/server/src/orchestration-v2/EffectWorker.ts`

SQLite 的价值是本地、可恢复、可追踪，但它不自动提供跨机器复制、数据库级安全隔离或多租户边界。

## 7. Checkpoint 与 Git refs

Turn 完成和 checkpoint 捕获是两个独立状态。

架构文档规定：

- provider turn 结束后才捕获 checkpoint
- checkpoint 使用 hidden Git refs
- checkpoint 不向用户分支新增提交
- provider 无法回退对话时，拒绝文件回退，避免对话状态与文件状态脱钩

ACP agent 通常无法 rewind 自己的原生 conversation。回退 checkpoint 会恢复文件，但下一 turn 会从保留的历史开始一个新 session。

## 8. 远程访问

宿主机运行 Agent；手机、浏览器和远程桌面只负责控制。

官方支持：

- T3 Connect
- LAN pairing
- Tailscale HTTPS
- SSH 主机管理
- WSL 环境
- Linked environments
- 移动端审批与 thread 交互
- 端口转发与预览 tunnel

### 远程安全边界

环境认证文档把凭据分成独立边界：

- 环境 session
- relay credential
- MCP OAuth
- DPoP proof key
- guest share token
- linked environment credential

关键规则：

- scoped session 只能收窄，不能在交换后扩权
- 浏览器、bearer 和 DPoP 使用不同绑定
- bearer 长期 token 不放进 WebSocket URL
- 每个 RPC 棰查自身 scope
- MCP 有独立 audience
- guest link 不能直接变成完整环境 session

官方文档要求宿主机保持在线和运行。手机不能把本地 provider 登录、文件和机器状态搬到云端。

## 9. 企业托管策略

T3 Code 支持机器级托管策略。

可以限制：

- 最大 permission mode
- 可用 provider driver
- provider 实例和环境变量
- 可连接设备类型
- T3 Connect
- webhook task
- browser cookie import
- preview tunnel
- worktree layout commands
- telemetry
- 更新频道和更新源

托管策略文件支持 macOS、Windows 和 Linux：

- macOS Device Configuration Profile
- Windows GPO 或 Registry
- Linux `/etc/t3code/policy.json`

策略加载失败、未知字段冲突或策略源冲突时，T3 会拒绝启动。

对企业采用而言，这比单纯让用户在界面里设置权限更重要。策略还必须与底层 Agent 的托管配置叠加；T3 不覆盖 provider CLI 本身的策略。

## 10. MCP 与外部 Agent 风险

外部 MCP client 被分为 read-only 或 runtime-mode ceiling。它不能拿到比授权更高的权限，也不能绕过 thread 所在环境的权限。

但读权限和执行权限仍有区别：

- `filesystem:read` 可以读取服务器 OS 用户能读取的文件
- 写操作主要限制在 workspace root
- `terminal:operate` 可以获得宿主 OS 用户的执行能力
- `orchestration:operate` 可以启动工作流或保存项目脚本
- `providers:manage` 能读取或引用 secret
- `access:write` 可以分发凭据和撤销权限

因此，`terminal:operate`、`orchestration:operate` 和远程配对不能被当作“只读客户端”。对受控环境，应尽量使用最窄 scope，并禁用不需要的远程、preview tunnel 和外部 provider。

## 11. 与 Orca 的对比

以下是技术结构对比，不是速度或用户体验结论。

| 维度 | T3 Code | Orca |
|---|---|---|
| 核心定位 | Coding Agent 控制面 | Agent 开发环境 |
| 执行宿主 | 单个长期 server owns workspace | 工作区与 worktree 环境 |
| 状态 | SQLite event/projection/outbox | 本地工作区状态与 orchestration 数据库 |
| Worktree | 原生 Git linked worktree | 原生 worktree 与工作区管理 |
| 远程 | T3 Connect、LAN、Tailscale、SSH、Linked environment | SSH、云 VM、移动伴侣与 worktree 协作 |
| ACP | 原生、宽 provider 支持 | 未在本报告作为主线核验 |
| MCP | 外部 Agent、thread、workflow、events | MCP 与 CLI 双层能力 |
| Git | PR、issue、commit、push、review、merge 集成 | worktree、终端、diff 和集成能力 |
| 企业策略 | 机器托管策略和 scope | 需另做本地策略核验 |
| 手机 | 控制 App 与审批 | 控件、通知与 worktree 回接 |
| 主要优势 | 状态机、远程、provider 适配、源码可见 | 工作区、终端、浏览器、跨工作区操作一体化 |

结论：**T3 更像持久化控制面；Orca 更像 Agent 工作区 IDE。** 两者解决的是相邻问题，不是完全相同的抽象。

## 12. 与 Claude Agent SDK 和其他 Harness 的关系

Claude Agent SDK 提供 Agent loop、工具和 SDK 级执行能力。Codex App Server 提供另一套原生运行协议。

T3 不替代它们，而是在外层：

- 启动 provider 进程
- 接收 provider 能力
- 映射权限
- 保存 thread state
- 维护 worktree 和 checkpoint
- 暴露 MCP 与远程 RPC
- 统一桌面、Web 和移动端视图

如果目标是直接嵌入自有产品，Claude Agent SDK 或 OpenAI Agents SDK 更接近 Harness。若目标是管理多个已有 Coding Agent，并从手机审批和审查代码，T3 更接近控制面。

## 13. 风险清单

### 1. 不是强隔离沙箱

T3 thread 与 worktree 不会限制宿主 OS 对文件、网络、凭据和终端的访问。

### 2. 默认 Full access

受控环境应把管理员 ceiling 限制在 Supervised 或 Auto-accept edits，并锁定 provider 配置。

### 3. 远程入口就是执行入口

T3 Connect、LAN、SSH、MCP 和 linked environment 都可能抵达宿主机能力。配对码应视为密码。

### 4. ACP Registry 是供应链入口

第三方 Agent 会运行在宿主机环境中。必须审查来源、更新、许可证和权限。

### 5. 工作区不是项目边界沙箱

项目组织边界不等于文件系统沙箱。服务器 OS 用户能读的文件可能超出当前 worktree。

### 6. 本地 Git hook 与仓库脚本仍是风险

设置和脚本可能读取宿主机环境。低权限模式下也必须为 push hook 做审批。

### 7. Worktree 和代理并发带来逻辑冲突

物理隔离不能确保接口一致、任务依赖和合并顺序。逻辑冲突仍由协调者和人处理。

## 14. 采用建议

### 推荐采用的场景

- 开发者希望统一管理 Claude、Codex 和其他 ACP Agent
- 用户需要从手机审批命令或审查 diff
- 团队已经接受受控开发机上的 Agent 全局执行权
- 仓库使用独立 worktree 做并行任务
- 需要远程服务器、WSL 或 SSH 工作流
- 希望利用 PR、issue、Git stack 等集成

### 不推荐直接采用的场景

- 需要多租户强隔离
- 运行不可信代码而没有容器或 VM
- 宿主机离线后仍要求 Agent 持续云端执行
- 需要对每个文件路径做硬角色白名单
- 需要确定性工作流、合并队列或目录冲突锁
- 需要把 Agent 进程隔离到宿主之外的硬安全边界

## 15. 最小试点方案

在个人开发机或固定团队主机上试点：

1. 安装一个 provider，例如 Claude 或 Codex。
2. 默认新线程设为 Auto-accept edits，不直接从 Full access 开始。
3. 禁用 preview tunnel 和不必要的远程能力。
4. 对 ACP Registry agent 做来源审查。
5. 启用两个真实 worktree：一个修复，一个评审。
6. 为 PR push 启用人工 hook 审批。
7. 配置托管策略，锁定 maxRuntimeMode 和 provider 实例。
8. 用共享接口、目录归属和合并检查作为逻辑冲突控制。
9. 记录磁盘占用与 worktree 自动清理效果。

验收标准：远程入口可用、审批可追踪、push hook 不可绕过、worktree 可删除、线程状态可恢复、无跨线程文件覆盖。

## 来源与时效

- 官方仓库：<https://github.com/pingdotgg/t3code>
- 官方文档：<https://github.com/pingdotgg/t3code/tree/main/docs>
- 架构文档：<https://raw.githubusercontent.com/pingdotgg/t3code/main/docs/internals/01_architecture.md>
- 权限文档：<https://raw.githubusercontent.com/pingdotgg/t3code/main/docs/user/permission-modes.md>
- ACP 文档：<https://raw.githubusercontent.com/pingdotgg/t3code/main/docs/user/providers-acp.md>
- MCP 文档：<https://raw.githubusercontent.com/pingdotgg/t3code/main/docs/user/outside-agents.md>
- 远程访问文档：<https://raw.githubusercontent.com/pingdotgg/t3code/main/docs/user/remote-access.md>
- 托管策略文档：<https://raw.githubusercontent.com/pingdotgg/t3code/main/docs/user/managed-policy.md>
- 环境认证文档：<https://raw.githubusercontent.com/pingdotgg/t3code/main/docs/internals/04_environment-auth.md>

GitHub API 在 2026-12-03 的官方元数据：

- default branch：`main`
- language：TypeScript
- stars：87574
- forks：15217
- open issues：4201
- latest release：`v0.1.13`，2026-11-26

Star 和 issue 数会随时间变化。本报告不把静态数字作为产品质量结论。

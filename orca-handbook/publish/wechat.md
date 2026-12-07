# 我把 Orca 的 72 篇官方文档读完了，整理出一份能上手的中文手册

> 摘要：Orca 不是「又一个 IDE」，也不是给 Agent 套壳。它把「跑编码 Agent」从「开一个终端」变成「管理一群各自在独立 worktree 里干活的 Agent」。这篇给出六步链路、worktree 心智模型、429 条 CLI 命令的分组速查、三种并行打法、审查循环，以及 14 个真机踩出来的坑。

官方文档没有中文版——`orca.dev/docs/zh` 是 404，仓库里也没有 `zh/` 目录。中文资料要么是二手转述，要么疑似 AI 拼凑（有一篇写的菜单名跟真实 UI 对不上）。所以我干脆把 72 篇文档全抓下来读了一遍，再在自己机器上把 CLI 真跑了一遍。

结论先放这儿：**Orca 的全部用法，可以压缩成一条链。**

```
add → worktree → agent → watch → diff → ship
```

记不住别的，先记这六个词。剩下所有功能都是这条链的加速器。

---

## 一、它到底解决什么问题

传统开发里，一个工程师一次只能开一个会话、改一个分支。你打开第二个 Agent，它和第一个改同一份文件，两边互相踩。

Orca 的答案是 git 的 `worktree`：**每个 Agent 拿到自己独立的代码检出 + 独立分支**。物理上不共享工作目录，于是并行成为可能。

但它只是**隔离检出，不是安全沙箱**。文件隔离了，端口、数据库、凭据、网络全都没隔离。这一点官方写在文档里，但很容易被忽略——而且新启动默认还会预填 `--dangerously-skip-permissions`（Claude）或 `--yolo`（多数 CLI）。要改就去 Settings → Agents → Agent Permissions 调成 Manual。

---

## 二、真正的差异在 CLI

这是我认为 Orca 跟「IDE + Agent 侧栏」最本质的区别：**Agent 能反向驱动环境**。

官方 CLI 有 **429 条命令**（`orca agent-context --json` 实测，schema v1）。Agent 可以自己：

- 开一个新 worktree
- 在别的 worktree 里起另一个 Agent
- 把任务派给 worker 并收回结果
- 驱动内置浏览器点页面、截图
- 定时跑任务
- 在没 CLI 也没 API 的时候，**后台操作桌面 App**（`computer` 命令组，实测 `input.background: true`，不抢前台焦点）

分一下命令面的构成，挺有意思：`orchestration` 32 条、`plugin` 30 条、`linear` 30 条、`bot` 24 条、`jira` 21 条……编排与集成类占了近三分之一。

**这不是一个「IDE 的 CLI」，是一个可编程的运行时。**

---

## 三、最被低估的功能：Annotate AI Diff

绝大多数人用 AI 写代码的流程是：Agent 改完 → 你读 diff → 发现三处要改 → 一条一条说。

Orca 的做法是：**悬浮到 diff 某一行 → gutter 出现 `+` → 拖选多行 → 写一整句反馈 → 攒完全部评论 → 一次 Send to agent**。

Orca 会把所有评论组成**一个带行号锚点的 prompt**。

为什么必须批量？官方文档说得很直白：逐条发送会让 Agent 来回摆动；批量让它一轮思考、一轮修订，命中率高得多。

评论还会**钉在确切行上，随编辑移动**。Agent 改完之后，评论还在原处，你可以直接对照验收。没解决的评论会自动进入下一批。

有个细节值得记：**Send Review Notes to Agent 默认没有快捷键**。去 Settings → Shortcuts 绑一个，这是性价比最高的自定义。

---

## 四、三种并行打法

**竞速**：同一句 prompt，三个 Agent，三个分支，挑赢家。官方给的理由是——不同 Agent 犯不同的错，三个都同意的地方大概率对，三个分歧的地方就是你真正没想清的部分。

**三条线**：修 bug + 依赖迁移 + 一个「可能直接丢弃」的探索。有位用了六周的开发者说了句话我很喜欢：

> Code doesn't come out of any single session faster, but nothing waits for the previous one to finish anymore.

**编排**：主 Agent 拆任务，派给多个 worker。这条是实验特性，坑最多——worker 可能起出空 task（PTY readiness 轮询约 4.5 秒超时），协调者还会被未读消息注入抢走输入焦点。

---

## 五、我在自己机器上实测了什么

不是转述，是真跑：

- **worktree 隔离**：建了个子 worktree 起 DeepSeek Harness，返回里 `baseRef`、`parentWorktreeId` 都对，父子血缘双向可查
- **Agent 回复**：读到了它的答案——「Orca 的 worktree 隔离解决的是多个 Agent 并行作业时互相踩脚……但它只隔离代码，不隔离端口、数据库、凭据，合并冲突仍留给人和队列」
- **状态备注**：`orca worktree set --comment` 只改 Orca 元数据，不动 git——这是 Agent 向人汇报进度的标准协议
- **定时任务**：用 `--disabled` 先建不启用，验证 prompt 再开
- **桌面控制权限**：accessibility 和 screenshots 都已 granted

顺便踩到几个坑，写进手册了：

- `orca agent read --session-id X` 直接报错——flag 是 `--id`
- `orca worktree current --json` 返回的顶层 `id` 是**命令响应 id**，不是 worktree 信息
- 填密码用 `--value` 会被 `ps` 看到，得用 `--value-stdin`

---

## 六、该泼的冷水

社区共识里最扎心的一句：**它让并行变便宜，但没让并行免费。**

真正的瓶颈是 review，不是并行。五个 Agent 产出五个 diff，总得有人读。每个功能都在让读得更快，没有一个让它变成可选。

其它要认的账：

- **Electron 重**：~250MB DMG，4–8 个 Agent 时空闲 RAM 400–800MB
- **内置编辑器没有 LSP**：无 hover 类型、无跨文件跳转，重度重构还得回 Cursor / VS Code
- **Chat 模式比终端多吃额度**：同一 workload 约 1.5×，恢复长会话可能一次吃掉 5 小时额度的 80%
- **上下文不互通**：同一 worktree 里 Codex 能看到文件，但不知道 Claude 说过什么；跨 worktree 完全隔离
- **发版极快**：两个月从 1.4.28x 到 1.4.29x，团队版本容易不一致

至于「百倍交付」——那是营销口号。实际收益完全取决于你的任务可并行度。

---

## 七、给想上手的人

装的时候注意：`brew install orca` 装到的是 Plotly 的同名软件，必须写全名 `brew install --cask stablyai/orca/orca`。Linux 上命令叫 `orca-ide`，因为 GNOME 的屏幕阅读器占了 `/usr/bin/orca`。

然后按六步链走一遍，先建一个 worktree、起一个 Agent、看一次 diff。别一上来就搞编排。

MIT 开源，三平台，用你自己的 Claude / Codex 订阅。

---

*完整手册（18 节、717 行，含 429 条命令分组、16 个坑、术语表）与 20 个可复制实例，见仓库 `docs/09-orca-handbook.md` 与 `docs/10-orca-recipes.md`；速查页见 lotosbin.github.io/research/orca-handbook/。*

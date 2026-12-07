# Orca 全网真实使用案例集

> 采集时间：2026-12-07 ｜ 对应 Orca **v1.4.294**（采集当日最新 release，本机 CLI 同版本）
> 对象：[stablyai/orca](https://github.com/stablyai/orca)（MIT · 创建 2026-03-17）
> 方法：GitHub issue / discussion 一手叙述 + 个人博客全文 + 中文平台实测文 + B 站视频简介 + 社区衍生仓库源码与 README；**每条都标注证据等级与可验证 URL**
> 读法：**每个案例都附「实操步骤」**（A/B/C 类与失败模式均有），命令按 CLI v1.4.294 实测语法写，可直接照抄、替换占位符。
> 配套：[使用手册](./09-orca-handbook.md) ｜ [实例集 recipes](./10-orca-recipes.md) ｜ [前期调研](./08-orca-agent-ide.md)

---

## 0. 一句话结论

翻遍 11,431 个 issue、20 篇中英文实测、870 个打 `orca-plugin` 标签的仓库之后，社区的判断高度一致：

> **Orca 的能力不是瓶颈，可靠性和成本才是。**
> 让「多个 Agent 并行」跑起来只要 10 分钟；让它在真实仓库上连续跑三天不出事，需要自己发明一整套纪律。

具体三句：

1. **编排可靠性而非能力，是核心痛点** —— 丢失派活、`ready ≠ 已开始`、消息重放、worktree 位置错，这些占据了负面反馈的绝大多数。
2. **模型额度是第一成本约束** —— 并行会成倍放大 token 消耗，社区最热的技巧都是「怎么让便宜的模型干重活」。
3. **「worktree 是沙箱」是最一致的误解** —— 它是隔离检出，不是安全边界；这条被官方文档、第三方评测、社区讨论反复强调。

---

## 1. 先看底盘：这个项目现在多大

| 指标 | 数值 | 采集方式 |
|---|---|---|
| Stars | **160,892** | `gh api repos/stablyai/orca` |
| Forks | **10,362** | 同上 |
| Open issues（含 PR） | **11,431** | 同上 |
| License | MIT | 同上 |
| 最新 release | **v1.4.294**（2026-12-07T03:19Z） | `gh api .../releases` |
| 版本节奏 | 12-04 v1.4.290 → 12-05 .291 → 12-06 .292 + .293 → 12-07 .294 | 同上，**日均 ~1 个 release** |
| 社区插件（`directory.json`） | **755** 个 | 官方插件目录 |
| 社区插件（`orca-catalog.json`） | 712 个 | 同一仓库的校验清单 |
| 打 `orca-plugin` 标签的仓库 | **870** 个 | `gh api -X GET search/repositories -f q='topic:orca-plugin'` |
| 官方插件目录（`stablyai/orca-plugins`） | 43 个 | `orca-catalog.json` |
| 预置 Agent 数 | ~45 个 | 官方 `agents/supported.mdx` |

> **注意三套插件口径不要混**：`directory.json` 755 是「收录总数」，`orca-catalog.json` 712 是当前可安装的，`topic:orca-plugin` 870 是 GitHub 上打了标签的仓库（含未被收录的）。官方自己的 `stablyai/orca-plugins` 只有 43 个——是 curated 精编集。

版本节奏快是双刃剑。社区评测者的原话（andrew.ooo，2026-11-19 复核）：

> "Daily-ship velocity = occasional rough edges."
> 建议团队**钉住版本**，别让所有人跟着 daily 更新跑。

**定性的补充证据（2026-12-07 抓取）**：仓库一句话简介已经从「Agent IDE」换成了**「run a fleet of bots」**——

> "Orca lets you run a fleet of bots with your own subscription (e.g. Claude Code, Grok, Agy, Codex). Available on desktop, mobile and remote runtime."

三个关键词值得注意：**fleet（舰队）**、**your own subscription（自带订阅）**、**remote runtime（远程运行时）**。这和手册里「worktree 心智模型 + 三种并行 + 自带额度」的观察完全一致，也解释了为什么社区案例里有那么多「多订阅 / 多机器 / 多 bot」。

---

## 2. 证据分级说明

本文所有案例标一个等级，请按等级决定信多少：

| 标记 | 含义 | 可信度 |
|---|---|---|
| 🟢 **一手指令/日志** | 作者贴了命令、报错、数字、甚至 commit hash | 最高，可复现 |
| 🔵 **官方** | 来自 Stably 员工回复或官方文档 | 高，但立场相关 |
| 🟡 **二手转述** | 「据说」「有网友」，无命令无数据 | 中，当线索看 |
| 🟠 **社区短评** | HN/Discord 一两句话，无复现脚本 | 低，当情绪样本看 |
| 🔴 **未证实** | 因果链官方未确认，或来源无法访问 | 只做反面样本，不当事实 |

---

## 3. A 类：个人 / 小团队真实用法

> 本节及以下每个案例都附**「实操步骤」**：命令按 Orca CLI v1.4.294 实测语法编写，可直接照抄，再按自己的 repo / 工单替换占位符。

### A1. 非工程师两天搭出「Claude 出规格 → Codex 实现 → Claude 审合并」流水线 🟢

来源：[issue #4397](https://github.com/stablyai/orca/issues/4397)，arinami-on-tightrope，2026-06-01。维护者 nwparker 亲自标注为「beginner first-impressions / experience narrative」。

他的完整工作流，**全部手写在 issue 里**：

1. 让 Claude 把需求写成一份 spec，落到 `docs/plans/`；
2. 让 Codex 在**自己的 worktree** 里照 spec 实现，推一个分支；
3. 让 Claude 审 diff，然后合并到 `main`。

最巧的一招是**固定汇合点**：

> 用 `git worktree list` 的**第一条输出**（永远是 main worktree）当作两个 Agent 的碰头地点，避免「到底哪个目录才是主干」的混乱。

他还记录了两个自己踩的坑，非常有代表性：

- **不知道 Claude 读 `CLAUDE.md`、Codex 读 `AGENTS.md`，而且 Orca 故意让两者分开** —— 所以他写在 `CLAUDE.md` 里的规范 Codex 完全没看到；
- **以为编排功能不存在** —— 因为 CLI 默认不在 PATH 里，编排又藏在 Settings 的实验特性里。他最后自己发明了一套「文件式 handoff」，回头才发现 `orca orchestration` 早就有了。

**实操步骤**（照做即可复现，命令为本机 v1.4.294 实测）：

```bash
# 0. 先加载版本匹配指南（必做，否则子命令会与 App 版本漂移）
orca skills get orca-cli

# 1. 定汇合点：第一条永远是主 worktree，记下来当两个 Agent 的固定碰头处
git worktree list

# 2. 主 worktree 里开一个 Claude 会话，让它把需求写成 spec
#    —— 注意 Claude 只读 CLAUDE.md，规范要写在 CLAUDE.md 里

# 3. 起一个 worker worktree，让 Codex 在里面实现
orca worktree create \
  --parent-worktree active \
  --agent codex \
  --surface chat \
  --prompt "按 docs/plans/<ticket>.md 实现，不要动其它文件，改完推分支" \
  --json

# 4. 看哪个 agent 在跑、在哪个 worktree
orca agent list --json
orca worktree ps --json

# 5. 回到主 worktree 审 diff（UI 的 diff viewer 或命令行）
orca file diff src/App.tsx --staged

# 6. 合并到 main 后，只改 Orca 的元数据（不动 git）
orca worktree set --worktree active \
  --comment "已合并 #<ticket>" \
  --workspace-status completed --json

# 7. 清理：删 worktree 并删分支
orca worktree rm --worktree "id:<repoId>::<新worktree绝对路径>" \
  --force --delete-branch --json
```

> 关键细节：`--force` 在有未跟踪文件（如 `node_modules`）时才需要；该命令**拒绝删除 active / current** 的 worktree，得先切走。

> 教训：**Orca 的编排是 opt-in 的实验特性，不是默认开着的能力**。新用户最容易在这一点上白造一遍轮子。

### A2. 手机一句中文，Codex 5 秒改完一个测试名 🟢

来源：[掘金 · 孟健AI编程](https://juejin.cn/post/7713800011574067242)，2026-11-30。

他原本用 T3 Code，连不上，换 Orca。第一件事是验证「手机能不能真的干活」：

> 手机上发：「测试名再短一点，改完告诉我。」
> Codex 工作 **5 秒**，改完 `test.js` 第 **498** 行。

第二件事更狠：Claude 额度见底了，他干脆**让 Claude 只当主控**，把活派给 Kimi / Grok / GLM：

> **42 分钟派出 17 个任务。**

实测产出（同一篇文章里给了数字）：

| Worker | 产出 |
|---|---|
| Kimi（默认 K3.1 Pro，上下文 100 万，思考「高」） | 改 **4 个文件**，相关测试 **45/45 通过**，发回 `worker_done` |
| GLM-5.4 | 改 **16 个文件** |
| Grok 4.7 | 查一个线上问题，连干 **36 分钟** |

接 GLM Coding Plan「花了 6 分钟」，因为 Orca 借道 OpenCode 接入，只需要新建一个叫 `orca` 的密钥。

他给出的规矩，我认为是全文最值钱的一句：

> **「写代码和评审必须是两家模型。」**

理由：同一个模型审自己的代码，会系统性地漏掉同一类错误。

**实操步骤**：

```bash
# 1. 给手机开配对（先在桌面端确认配对码/扫码）
orca serve --pairing-address <本机IP> --mobile-pairing

# 2. 确认手机已经配对上这台机器
orca environment list --json        # 看 pairedDeviceId 是否出现

# 3. 起一个 Codex worktree，把要改的话直接写进 --prompt
orca worktree create \
  --parent-worktree active --agent codex --surface chat \
  --prompt "测试名再短一点，改完告诉我" --json

# 4. 手机端在对应的 agent 聊天里发同一句话；
#    或在桌面用命令发（chat 用 orca_session_id）
orca agent send <orcaSessionId> "测试名再短一点，改完告诉我"

# 5. 等回复（--now 可插队到当前回合，否则排队）
orca agent wait <request-id>
orca agent read <orcaSessionId>

# 6. 进阶：Claude 只当主控，把活派给 Kimi / Grok / GLM
#    每个角色单独起 worktree，用不同 agent 跑
orca worktree create --parent-worktree active --agent kimi \
  --surface chat --prompt "<任务 1>" --json
orca worktree create --parent-worktree active --agent grok \
  --surface chat --prompt "<任务 2>" --json

# 7. 精确派活给指定 worker（用文件传任务，别用 heredoc）
orca orchestration send --to <terminalHandle> --type dispatch \
  --subject "<工单号>" --body-file task.txt --json

# 8. 每个 worker 收工要回 worker_done（failed 只表示没做完，不是结果差）
orca orchestration send --type worker_done --outcome succeeded \
  --task-id <task_id> --dispatch-id <dispatch_id> --body "<结果摘要>"
```

> 说明：42 分钟派 17 个任务的前提是**主控不写代码**，只做分派与汇总——把 Claude 的额度留给判断，执行全交给便宜模型。

### A3. 模型分层 + 本地 Ollama 守住 commit 🟢

来源：[james-carr.org](https://james-carr.org/posts/2026-09-30-current-agentic-development-setup-orca-oh-my-pi/)，2026-09-30。

他的分层配置（原文表格）：

| 角色 | 模型 |
|---|---|
| commit message | 本地 Ollama `llama3.2:3b` |
| plan | `opus-5-5:high` |
| advisor | `opus-5-5:auto` |
| default | `deepseek-flash:max` |
| task | `deepseek-flash:medium` |
| smol | `deepseek-flash:low` |

commit 用本地模型的原因，原话：

> "my diffs never leave the machine"

他对 Orca 的两句评价，一句承认局限、一句点出真爱：

> "Orca doesn't make a dent in the model bill, but it lets many worktrees run at once."
> "The Orca feature I love most is relay, which lets me run sessions from my phone."

以及那个特别好用的瞬间：

> "Plenty of times I've pulled out my phone, requested work, and then heard the dings later as PRs opened and CI gates passed."

他的派活命令长这样（注意 `--linear-issue` 直接从工单起 worktree）：

```bash
orca worktree create --linear-issue ABC-123 --name fix-race-condition
```

**实操步骤**：

```bash
# 1. 本地拉一个够写 commit message 的小模型
ollama pull llama3.2:3b

# 2. 在 Orca 的 agent 设置里给每个角色指定模型（Settings → Agents，每行 Chat|CLI）
#    commit → 本地 Ollama 端点（http://127.0.0.1:11434）
#    plan   → opus-5-5:high
#    advisor→ opus-5-5:auto
#    default→ deepseek-flash:max  /  task → medium  /  smol → low

# 3. 派执行类活时按角色起 worktree，模型由该 agent 的配置决定
orca worktree create --parent-worktree active --agent codex \
  --surface chat --prompt "<任务>" --json

# 4. commit 环节走本地模型，diff 不出机器
#    （在 worktree 里直接跑本地 agent，或把 commit message 生成交给本地端点）

# 5. 从工单直接起 worktree，一路到手机端验收
orca worktree create --linear-issue ABC-123 --name fix-race-condition --json

# 6. 手机配对后在手机端看 PR 打开 / CI 通过的通知
orca serve --pairing-address <本机IP> --mobile-pairing
```

> 他的分层本质是**把「贵的模型只放在需要判断的地方」**：计划和建议用 Opus，执行用 DeepSeek，最不重要的 commit 用本地 3B。

### A4. 手机端累计 5,065 个 Agent、359 个 PR 🟢

来源：[blog.bokvi.com](https://blog.bokvi.com/blog/orca-ade-parallel-coding-agents/)，2026-09-23。

作者贴的手机截图显示两个计数器：**5,065 agents spawned / 359 PRs created**。文章写作时项目 76,000 stars（可作为增长曲线的一个时间点锚：9 月下旬 7.6 万 → 12 月初 16 万）。

这篇的价值在**命令序列可直接抄**：

```bash
orca worktree create --repo id:<repoId> --name fix-login-race --issue 123 --json
orca terminal send --text "run the tests" --enter --json
orca terminal wait --for tui-idle --timeout-ms 30000 --json
orca snapshot --json
orca click --element @e3 --json
orca serve --pairing-address 100.64.1.20 --mobile-pairing
orca account add --agent claude
```

还有一条**没人提但极重要**的硬警告：

> **"never snapshot a machine after `orca serve` has run on it, or every VM from that image shares the same pairing keys"**
> （一旦在机器上跑过 `orca serve`，就不要再给这台机器打快照做镜像——否则每个 VM 都共享同一套配对密钥。）

这是把「远程配对」和「虚拟机镜像」两件事撞在一起时才会暴露的坑。

**实操步骤**（顺序照抄，`repoId` 先拿到）：

```bash
# 1. 拿到 repoId
orca repo list --json | jq -r '.repos[] | select(.name=="<repo>") | .id'

# 2. 起 worktree（--issue 直接关联工单）
orca worktree create --repo id:<repoId> \
  --name fix-login-race --issue 123 --json

# 3. 往 worktree 的终端里发命令
orca terminal send --text "run the tests" --enter --json

# 4. 等 TUI 静止再继续（--for tui-idle 是关键）
orca terminal wait --for tui-idle --timeout-ms 30000 --json

# 5. 看页面结构，拿到 @e3 这类元素引用
orca snapshot --json

# 6. 点元素
orca click --element @e3 --json

# 7. 开远程配对，手机端接入
orca serve --pairing-address 100.64.1.20 --mobile-pairing

# 8. 手机上注册可用的 agent 账号
orca account add --agent claude
```

> ⚠ **硬警告（原文照抄）**：**"never snapshot a machine after `orca serve` has run on it, or every VM from that image shares the same pairing keys"**。一旦这台机器上跑过 `orca serve`，就别再给它打快照做镜像。

### A5. 用 3 台电脑 + 手机，靠一个「母会话」当总控 🟠

来源：[HN 50411694](https://news.ycombinator.com/item?id=50411694)，meetingthrower。

> "remote in across **3 computers and phone**… one master session always kept alive, spin out other full sessions from that"

模式值得记：**不追求每个设备平等，而是保留一个永不关闭的主会话，其它会话都从它派生**。这样上下文、凭据、worktree 位置都在一处，不怕某台机器掉线。

**实操步骤**（把「母会话」变成可执行的约定）：

```bash
# 1. 选一台最稳的机器当母机，确认它可达
orca host list --json

# 2. 在母机上开一个主会话，**永远不要关掉这个标签**
#    —— 它的上下文、凭据、worktree 位置就是全部事实来源

# 3. 所有派生会话都挂在母会话下面，用 --parent-worktree active
orca worktree create --parent-worktree active \
  --agent codex --surface chat --prompt "<任务>" --json

# 4. 其它设备（另一台电脑 / 手机）配对进来
orca serve --pairing-address <母机IP> --mobile-pairing
# 或作为 SSH target 配对后连入

# 5. 其它设备上要派新活，发消息给母机主会话，由它再分派
orca agent send <母机主会话orcaSessionId> "新来一个工单 <ticket>，安排一下"

# 6. 跨机总览：谁在哪台机器、哪个 worktree、最近说了什么
orca worktree ps --json
```

> 要点：**不追求设备平等，只保留一个永不关闭的主会话**。某台机器掉线时，事实不散。

### A6. 「sleep the worktree」——内存不够时的土办法 🟠

来源：[HN 49234738](https://news.ycombinator.com/item?id=49234738)，BlueOrigin50。

> "sleep the worktree" 关掉终端和 Agent 省 RAM，之后 unhide 再点进去，**所有 agent 都恢复**

配合下面的「资源」章节看：Orca 在 48GB 机器上能吃到 13–14GB，这条土办法是有实际价值的。

**实操步骤**：

```bash
# 1. 先看全局，找出哪些 worktree 在吃资源、哪些 agent 还在跑
orca worktree ps --json
orca agent list --json --state working

# 2. 在 UI 侧栏里把要休眠的 worktree「sleep」（关掉它的终端标签 / 点休眠）
#    —— 关掉的是终端与 agent 进程，worktree 本身不删

# 3. 需要时再点进去（unhide）
#    —— agent 进程、回滚缓冲、标签布局都还在，直接恢复

# 4. 真的要彻底释放时，直接重启控件
#    （Orca → Quit Completely；注意整机重启/内核 panic 会杀掉所有 agent）
```

> 这条的价值在于：Orca 恢复会话是**免费**的（守护进程持 PTY，关窗口不杀进程），但**整机级事件会杀**。所以「sleep」比「重启」安全得多。

### A7. 内置浏览器批注：选中元素 → 写意见 → 回灌 Agent 🟠

来源：同一条 HN 线程，vulture916。

> "select an object(s), write a comment and send it back to the agent"

这印证了官方 Design Mode 的真实用法：**不是截图给人看，是把 DOM + 计算样式 + 源码行号打包成附件送进终端**。

### A8. 用 2 个 Claude Max + 4 个 Codex 账号摊平额度 🟢

来源：[issue #20512](https://github.com/stablyai/orca/issues/20512)。

一个 host 上注册 **2 个 Claude Max 订阅 + 4 个 Codex 账号**。这是社区应对「并行烧额度」最直接的解法：**账号级并行**，而不是模型级。

配套的还有 [`baroned1707/orca-claude-accounts`](https://github.com/baroned1707/orca-claude-accounts)（14★）——专门管多 Claude 账号切换的插件。

**实操步骤**（账号级并行是比模型级更直接的解法）：

```bash
# 1. 看已经注册了哪些账号
orca account list --json          # claude / codex / opencode / devin 各一组

# 2. 注册多份订阅（不同凭据，重复执行）
orca account add --agent claude     # → 第 1 个 Claude Max
orca account add --agent claude     # → 第 2 个 Claude Max（换凭据）
orca account add --agent codex      # × 4 个 Codex 账号

# 3. 在 Orca 的 agent / worktree 配置里，给每个 worktree 指到不同账号，
#    这样同一时刻的并行额度是叠加的，而不是共享一个池子

# 4. 装一个管多账号切换的插件
#    baroned1707/orca-claude-accounts（14★）

# 5. 触发额度时，把新 worker 派到另一个账号的 worktree 上
orca worktree create --parent-worktree active --agent codex \
  --surface chat --prompt "<任务>" --json

# 6. 随时用 worktree 总览看各 worktree 的 agent 归属
orca worktree ps --json
```

> 注意：**账号级并行只解决「并行额度」，不解决「单账号月费上限」**。它本质是把多个订阅的额度叠起来用，前提是你确实有多份订阅。

---

## 4. B 类：把 Orca 当生产线用

### B1. 对照案例：一个跑了 112 天的 5-Agent 内容工厂（**不是 Orca 用户**）🟢

来源：[discussion #681](https://github.com/stablyai/orca/discussions/681) 的评论区，jingchang0623-crypto（「妙趣AI」团队），2026-04-16 ~ 04-27。

**必须先说清**：这个团队用的是 **OpenClaw + cron**，不是 Orca。他们的经验出现在 Orca 的编排提案帖下面，属于**同类问题的独立验证**，不能算 Orca 案例。单独列出来，是因为它是全网**时间最长、数字最全**的公开记录，Orca 用户可以直接抄结论。

数字：

- **112 天**连续运行，无人工干预，5 个 Agent 分工（内容 / SEO / RSS / 监控 / GitHub）；
- 成本从 **$280/月降到 $170/月**（Coordinator 用 Opus，Builder 用便宜模型）；
- 三个踩过的坑，每条都和 Orca 用户撞的是同一个：

| 坑 | 他的原话 |
|---|---|
| Coordinator 成了瓶颈，复杂度 O(n²) | 改成「coordinator 只做高优先级决策 + 子任务自治」，吞吐量提升 **3 倍** |
| 所有 Agent 共享一个工作目录 | SEO Agent 删了 Content Agent 刚写的文章，因为觉得是「临时文件」。**「Worktree 隔离是救命稻草」** |
| 所有 Agent 都用 Sonnet | Coordinator 要强推理 → Opus；Builder 只要执行 → 便宜模型；Reviewer 要挑剔 |

他的组织形式原话（2026-04-22）：

> **"Your coordinator needs to be a dictator, not a democrat."**
> 解释：「我们试过一次让 Agent 投票。5 个 Agent 都同意了同一个计划，然后各自执行了 5 种不同的理解。」
> 附三条硬规则：**硬超时**（Agent 会无限「思考」）、**输出契约**（必须返回严格 schema 的 JSON，否则丢弃）、**重试预算**。

另一位（CorellisOrg，2026-04-16）补的一条也很实用：**依赖排序比并行更难**——真实任务有隐式依赖（API handler 需要 DB schema，测试需要 handler），要显式建 DAG，否则全是 merge conflict。

**实操步骤**（把 OpenClaw 的 112 天经验平移到 Orca 上）：

```bash
# 1. 每个 Agent 一个独立 worktree，绝不共用工作目录
orca worktree create --parent-worktree active \
  --agent codex --surface chat --prompt "<该 Agent 的任务>" --json

# 2. Coordinator 只做高优先级决策，不写代码
#    它只通过派活和收 worker_done 参与
orca orchestration send --to <workerHandle> --type dispatch \
  --subject "<子任务>" --body-file task.txt --json

# 3. 输出契约：要求 worker 只返回严格 JSON，否则丢弃重来
#    （在 --prompt 里写死 schema，比事后解析靠谱）

# 4. 硬超时：用 dispatch 看住每个 worker
orca orchestration worker-show --dispatch <dispatch_id> --json --full

# 5. 依赖排序先于并行：先建 DAG，再按依赖顺序派，避免 merge conflict
#    （API handler 依赖 DB schema、测试依赖 handler，都是隐式依赖）

# 6. 重试预算 + 熔断：同一 worker 连挂就停，别无限重试
orca orchestration worker-stop --dispatch <dispatch_id> --json

# 7. 成本层：Coordinator 用强模型，Builder 用便宜模型
#    （Opus 做决策，Builder 只要执行——这就是 $280 → $170 的来源）
```

> 为什么值钱：多数人只谈 speedup，不谈 unit economics。这是唯一一份把「成本下降 + 组织结构 + 失败清单」同时给全的公开记录。

### B2. 单个 Worker 跑 6 小时 42 分、344 轮 🟢

来源：[dperhar/orcestrationmaxxing](https://github.com/dperhar/orcestrationmaxxing)（用户自己公开的编排配置与日志仓库）。

量化数据（他仓库里的记录）：

| 指标 | 数值 |
|---|---|
| 单 worker 最长连续 | **6h42min / 344 turns** |
| 末尾每轮 context | ~**500K** |
| 期间跑测试 | **42 次** |
| review loop 单轮 | **2 小时 / 8M tokens** |
| 单工单产出 | **33 files, +1609 / −1240** |

这组数字是「长跑会撞到什么」的最好标尺：**context 逼近 500K 时，每轮成本是开局的数倍**。

**实操步骤**（怎么跑出并撑住这种长跑）：

```bash
# 1. 起一个专门跑长工单的 worker worktree
orca worktree create --parent-worktree active \
  --agent claude --surface chat --prompt "<工单内容>" --json

# 2. 打开它的终端，把任务交给它
orca terminal send --text "请实现 <工单>，改完跑测试" --enter --json

# 3. 跑测试并等它停（长任务要放宽超时）
orca terminal wait --for tui-idle --timeout-ms 120000 --json

# 4. 持续观察：看每轮 context 涨到多少、还剩多少轮
orca worktree ps --json --agent-wait
orca agent show <orcaSessionId>

# 5. context 逼近 500K 时主动收尾：让 agent 先总结进度、给出下一轮起点，
#    再 worker_done，不要硬撑到自然溢出

# 6. 自己留日志：每轮的 turn 数、测试次数、token 消耗自己落盘
#    （对齐 dperhar/orcestrationmaxxing 的记录法）
```

> 数字的意义：**context 逼近 500K 时每轮成本是开局的数倍**。长跑不是「跑得久」，是「知道什么时候该收」。

### B3. 「一个 AI 不超过一波的 35%」——反单点依赖规则 🟢

来源：[bentoneto7/orca-advanced-orquestration](https://github.com/bentoneto7/orca-advanced-orquestration)。

规则简单粗暴：**任何单个 AI 的产出不得超过一波工作的 ~35%**，逼着你把任务拆给多个 worker。目的是避免「一个 Agent 挂了整条线就断」。

**实操步骤**：

```bash
# 1. 把一波工作拆成至少 3 份（每份都要能独立完成、独立验收）

# 2. 每份起一个独立 worktree + 一个 worker，用不同的 agent/模型
orca worktree create --parent-worktree active --agent claude \
  --surface chat --prompt "<子任务 A>" --json
orca worktree create --parent-worktree active --agent codex \
  --surface chat --prompt "<子任务 B>" --json

# 3. 用 dispatch 精确派活，用 --body-file 传任务（避免 heredoc）
orca orchestration send --to <handleA> --type dispatch \
  --subject "<工单>-A" --body-file a.txt --json

# 4. 硬约束自己守：任何单个 worker 的产出不超过这一波的 35%
#    —— 大工单先拆，别把整票都塞给一个 AI

# 5. 汇总结果：逐个读回每个 worker 的回复
orca agent read <orcaSessionIdA>
orca agent read <orcaSessionIdB>
```

> 目的不是「更多并行」，而是**消除单点**：一个 Agent 挂了，整条线不会断。

### B4. 几十个 Bot + 10 多个 Bot Group 的重度用户 🟢

来源：[issue #58406](https://github.com/stablyai/orca/issues/58406)，ayu2210，2026-12-06。

已经跑到 **几十个 bot + 10 多个 bot group**，横跨四类：engineering / ops / content production / personal assistants。

但他的痛点也非常具体——**扁平列表管不动了**，要求加 folders / tags / pinned / quick search / 批量操作 / 桌面与手机同步。

> 这是「已经上岸的人」才会有的问题。它同时说明两件事：Bot 是真的能用；Bot 的规模化 UI 还没跟上。

### B5. Bot Group 一小时四十五分钟烧掉 1,446 万 token 🟢

来源：[issue #53810](https://github.com/stablyai/orca/issues/53810)，baoxiaodong，2026-12-01，1.4.284。

根因不是「Bot 太贵」，而是**缺两个控件**：Bot Group 房间**没有手动 `/compact`**（房间 UI 和 `orca bot` CLI 都没有），也**不显示成员的 context 大小**。叠加 Antigravity 高达 ~480k–510k 的自动压缩阈值，一个成员会话会长时间停在 200k–240k token 而不压缩。

实测账（原文数字）：

| 指标 | 数值 |
|---|---|
| 时长 | ~**1h45m** |
| 用户/唤醒触发 | **29 次** |
| `PLANNER_RESPONSE` 模型调用 | **98 次**（平均每触发 3.4 次，单轮最高 9 次 / 1.78M token） |
| 单请求 context | 涨到 **239,103 tokens** 仍不压缩 |
| 累计消耗 | **14,463,141 tokens**（713,275 未缓存输入 + 13,665,181 cache_read + 84,685 输出） |
| 结局 | `HTTP 429 Individual quota reached` |

**实操步骤**（把 1,446 万 token 的教训变成可执行的限额纪律）：

```bash
# 1. 先看有哪些触发器，别盲开订阅（本机实测 31 个）
orca automations trigger-options --json

# 2. 只订阅低频高价值事件，跳过高频噪声
#    高价值：github.pr_merged / github.ci_failed / linear.issue_assigned
#    高频噪声：slack.message / github.ci_passed（每次跑都唤醒，量会爆炸）

# 3. 定期给 Bot Group 成员开新会话，别让它一直涨
orca bot chats --bot <bot名> --json          # 看它最近被问了什么、说了什么

# 4. 要新会话：--chat new 会按 --subject 起一个新聊天
orca orchestration send --to bot:<bot名> --chat new \
  --type question --subject "<新任务>" --body "<任务>" --json

# 5. 撞 429 之后：先停掉 automation，别让它继续重放全量历史
orca automations list --json                 # 找这条 automation 的 id
#    （在 UI 里 disable，或用对应命令禁用它）

# 6. 等会话降温再恢复，恢复后第一件事是确认 context 大小回落
```

> 折算约 **8.4 万 token/分钟**。关键机制是**全量历史重放**——每次唤醒都把 20 万 token 的上下文重发一遍。即使 98% 走 cache_read，量级依然可怕。
> 操作建议：给 Bot Group 成员定期开新会话，或至少盯着它的 context 大小。

### B6. 把纪律写成可安装的 Skill 🟢

来源：[discussion #29082](https://github.com/stablyai/orca/discussions/29082)（whutlichao，2026-10-15）+ [whutlichao/orchestra-auto](https://github.com/whutlichao/orchestra-auto)。

他把「监督下的多 agent 编排」的失败模式整理成一张表，然后写成两个可安装 Skill（英文 + 简体中文，语义一致）：

```bash
npx skills add whutlichao/orchestra-auto --skill orchestra-auto
npx skills add whutlichao/orchestra-auto --skill orchestra-auto-zh
```

原表（照抄，因为每条都能省你一次事故）：

| 故障 | 对策 |
|---|---|
| **协调者改了 `main`** —— 新终端不等于新顶层 worktree | 每张票强制 `--worktree new-top-level`；协调者绝不在 worker worktree 或主工作副本里编辑提交 |
| **`state: ready` ≠ 回合已开始** —— 回执只说明字节写进去了 | 要每个 Agent 的启动证据（或 `turnStart: observed`）；没起来就恢复，**不要重发整个 prompt** |
| **消息有人投递，没人处理** —— 收件箱只是一堆文件会丢消息 | 按 delivery ID 原子落盘整批、去重、**整批处理完才 ack**；只有心跳的批次自动 ack |
| **worker 建议改范围，循环就接受了** —— 「顺便把那个没用的组件删了？」是范围变更 | 先分类：细节自己答；范围 / 路线分叉 / 凭据 / 付款 / 不可逆的线上数据操作交给人 |
| **巨 diff 其实是格式化重排** —— 差点用 revert 把真活干掉 | 判断异常 diff 之前**先留证** |
| **同一个门禁反复失败，无限重试** | 有界重试 + 单票级与 run 级熔断 |

**实操步骤**（直接装、直接用）：

```bash
# 1. 安装 skill（中英两版，语义一致）
npx skills add whutlichao/orchestra-auto --skill orchestra-auto
npx skills add whutlichao/orchestra-auto --skill orchestra-auto-zh

# 2. 每张票强制 new-top-level，绝不让协调者在 worker worktree 里编辑提交
orca orchestration worker-start \
  --task <task_id> --worktree new-top-level \
  --agent codex --json

# 3. 不要只看回执——要看启动证据
orca orchestration worker-show --dispatch <dispatch_id> --json --full
#   observation.agentWait 为 null = Orca 查过没等；字段缺失 = 没查过，不代表没在等

# 4. 没起来就恢复，不要重发整个 prompt
#    规格写进文件，--spec 只传一行指向它

# 5. 消息按 delivery ID 原子落盘、去重，整批处理完才 ack
#    只有心跳的批次自动 ack

# 6. worker 建议改范围时先分类：
#    细节自己答；范围 / 路线分叉 / 凭据 / 付款 / 不可逆线上数据 → 交给人

# 7. 有界重试 + 熔断：同一门禁连挂就停，单票和整个 run 都要有上限
```

他还主动承认了 Orca 的一个语义边界（维护者在讨论里确认）：

> 投递是 **at-least-once**，不保证 exactly-once effects。官方修了一版（commit `ecf1a65`），但「重复执行」这件事需要你的流程自己幂等。

### B7. 三态验收：COMPLETED / FAILED / UNVERIFIED 🟢

来源：[discussion #17239](https://github.com/stablyai/orca/discussions/17239)（"Native orchestration API for plugins"，2026-08-29）里 soul-sol 的评论。他自己说「每天跑 worker 池，这件事搞错过四次」。

原话（照抄，因为措辞本身就是规格）：

> - **COMPLETED** — the work is durably confirmed.
> - **FAILED** — it provably did not happen. Safe to retry.
> - **UNVERIFIED** — it may have happened; the host could not judge. **Never auto-retried or auto-settled.**

**实操步骤**（把三态变成编排里的硬检查）：

```bash
# 1. 给每个 gate 定义三态之一，写进工单模板
#    COMPLETED  = 已持久确认
#    FAILED     = 可证明没发生，可以安全重试
#    UNVERIFIED = 可能发生了，宿主无法判定 → 绝不自动重试、绝不自动结算

# 2. worker 回执时必须附验证证据（命令 + 实际输出），
#    没有证据的一律记 UNVERIFIED，由人来判

# 3. 用 worker_done 回执；注意语义：failed 只表示"没做完"，结果差仍算 succeeded
orca orchestration send --type worker_done --outcome succeeded \
  --task-id <task_id> --dispatch-id <dispatch_id> --body "<证据摘要>"

# 4. 把决策口留给人：需要人判断时用 escalation / question
orca orchestration send --to <handle> --type escalation \
  --subject "<工单>-需判定" --body "<描述>" --json

# 5. 权限层显式把关
orca orchestration deny --dispatch <dispatch_id> \
  --prompt "<理由>" --reason "<说明>"
```

他给的两条失败路径：

> "Collapsing UNVERIFIED into FAILED is what fires side effects twice. Collapsing it into COMPLETED is w[orse]…"

> 这是分布式系统里经典的「两将军问题」在 Agent 编排上的投影。Orca 的投递语义是 **at-least-once**（#29082 维护者已确认），所以**判定权必须留在你手里**，只有三态才能既不复跑又不误合并。
>
> 官方 `change-handoff` skill 最后一句是同一件事的另一种写法：
> **"Do not claim a check passed unless its command completed successfully in the current worktree."**

### B8. 17 个 Bot 全手动审批：24 小时点 80 次 Allow，散在 39 个聊天里 🟢

来源：[issue #57851](https://github.com/stablyai/orca/issues/57851)，MWals，2026-12-05，Orca 1.4.290，单台 macOS host。

这是一个**反 YOLO 的生产用法**样本：约 **17 个 bot**（Claude / Antigravity / Codex）**故意不开 full-access**，把权限审批当成安全要求。代价是 UX 灾难：

- 过去 24 小时：**80 次手动 "Allow"**；
- 散在 **39 个独立聊天**里（原文括号里给的是 36 Claude / 32 Antigravity / 12 Codex 的分布）；
- 手机上**完全看不到、也答不了**正在进行的工具审批。

> 这组数字把「安全 vs 效率」的取舍量化了：**不开 YOLO，就要为每一次工具调用付一次人肉点击**。团队要么接受这个成本，要么自己做集中审批队列。

**实操步骤**（在集中审批出现之前，怎么把点击量压下来）：

```bash
# 1. 把"需要审批"和"不需要审批"的活分到不同 bot：
#    低风险（读代码、跑测试）→ 可放开的 bot
#    高风险（写线上、付款、凭据）→ 严格 Manual 的 bot

# 2. 每个 bot 一个 worktree，审批上下文不混在一起
orca worktree create --parent-worktree active --agent claude \
  --surface chat --prompt "<任务>" --json

# 3. 用 Orca 的 "Approve for me"（Claude/Codex 支持）替代逐条点击，
#    但仅限低风险 bot

# 4. 手机上答不了审批 → 把需要人决策的活留在桌面端，
#    手机只用来发指令和看结果

# 5. 记录每天的审批次数，作为"该不该收紧/放开"的依据
```

### B9. Claude 多会话 + 并行 worktree + 独立 Codex reviewer，想整体搬进独立 macOS 账号 🟢

来源：[issue #58517](https://github.com/stablyai/orca/issues/58517)，amarcus10028，2026-12-06。

原文自述的用法（一句话把整套架构说全了）：

> "I'm using Orca extensively to coordinate multiple Claude Code development sessions, **parallel Git worktrees and an independent Codex reviewer**."

他想进一步做的是**环境隔离**：把工程环境放到一个非管理员的独立 macOS 账号里跑，同时继续用现有账号的 Orca 桌面界面。他列出的必须保留项很能说明生产环境真正依赖什么：原生编排与 worker 派发、多 Claude 订阅与账号切换、独立 Codex reviewer bot、本地预览、交互式权限审批、workspace 渐进迁移。

> 这条的价值：它把「reviewer 必须是独立 agent」这个实践，和「执行环境要隔离」这个安全需求放在了一起。**评审和执行分开，账号也分开**。

**实操步骤**（用 localhost SSH 做账号隔离的可行路径）：

```bash
# 1. 在独立账号里跑 orca serve（headless runtime）
orca serve --port 6768 --bind 127.0.0.1 --pairing-address 127.0.0.1

# 2. 从主账号把它当 SSH host / environment 加进来
orca host list --json

# 3. 所有 worker 都派到那个 runtime 上，主账号只做 UI 与审批
orca orchestration worker-start --task <task_id> --worktree new-child \
  --agent claude --on <隔离环境名> --json

# 4. reviewer 用另一个 agent（Codex），且跑在独立 worktree
orca worktree create --parent-worktree active --agent codex \
  --surface chat --prompt "只做 review，不改代码" --json

# 5. 逐步迁移：先把新工单派到隔离环境，老 workspace 保持不动
```

### B10. 异构三机集群（Mac Studio + MacBook Air + Linux orca serve）缺资源感知调度 🟢

来源：[issue #58534](https://github.com/stablyai/orca/issues/58534)，dante01yoon，2026-12-06。

他已经在做的事：跨 `orca serve` 配对服务器 + 本地/SSH host 编排，用 `orca host list`、`orca orchestration worker-start --on <server>`、`orca orchestration worker-list --include-remote`。缺口是**没有资源感知**：

- `orca host list --json` 只给连通性和命名，**不给动态内存 / CPU load / 活跃 worker 数**；
- 没有 per-host 准入控制，无法回答「这台机器现在还塞得下吗」。

> 这是「多机编排走到第三步」才会遇到的问题：第一台机器够用时你不需要调度器；有了三台异构机器，**派活就变成了装箱问题**。

**实操步骤**（在官方调度器出现前，自己先做一层）：

```bash
# 1. 先摸清有哪些 host、各自能不能连
orca host list --json

# 2. 看远端已有哪些 worker（含远程）
orca orchestration worker-list --include-remote --json

# 3. 用外部脚本采集各机负载（Orca 自己不给），派活前先查
#    例如 SSH 到每台跑 uptime / vm_stat / free

# 4. 按"机器能力 ↔ 任务重量"手工配对：
#    重编译/长测试 → Mac Studio
#    轻量 review    → MacBook Air
#    常驻 bot       → Linux orca serve

# 5. 用 --on 把 worker 钉到指定机器，别让它随机落
orca orchestration worker-start --task <task_id> --worktree new-child \
  --agent codex --on <机器名> --json
```

### B11. Bot 之间在 Slack 里 @ 派活，必须**同时**发一条 Orca 消息才唤醒 🟢

来源：[issue #56783](https://github.com/stablyai/orca/issues/56783)，youngyoungnuri，2026-12-04，Windows 11 + 一台 macOS host，Orca 1.4.288。

他的舰队：**一人拥有的多个 Orca bot，全是 Claude，各自一个 Orca Slack app，连同一个 Slack workspace**。bot 之间在频道/线程里 @ 对方交接工作。

实测结论很反直觉：**纯 Slack @mention 通常不会唤醒被 @ 的 Orca bot**。只有当发送方**同时**再发一条 Orca 消息（bot-to-bot）时，交接才可靠。只 @ 不发 Orca 消息 → 被 @ 的 bot 永不回应。

> 这是「多 bot 协作」最容易被忽略的一层：**Slack 是通知面，Orca 才是唤醒面**。两个面都得走。

**实操步骤**（双通道派活，别只 @）：

```bash
# 1. 每个 bot 一个独立的 Orca Slack app（别共用）
#    Slack App Configuration Token 以 xoxe- 开头，装的时候要用

# 2. bot 之间交接时，两条消息都发：
#    a) Slack 里 @ 对方（给人看、留痕）
#    b) Orca 里给对方法一条 bot 消息（真正唤醒）

# 3. 用 orchestration send 发 bot-to-bot 消息
orca orchestration send --to bot:<bot名> --type handoff \
  --subject "<交接标题>" --body "<交接内容>" --json

# 4. 确认对方真的收到了（别假设 @ 成功了）
orca bot chats --bot <bot名> --json
```

### B12. 从 herdr 迁过来，把笔记本当瘦客户端——合盖就收不到通知 🟢

来源：[issue #58999](https://github.com/stablyai/orca/issues/58999)，LucasCoderT，2026-12-07。

他的迁移动机说得很清楚：

> "In herdr the laptop is just a thin client. Everything lives and runs on the server… there is no workspace syncing because there is nothing on the laptop to sync."

在 Orca 的 Remote Orca Server 模式下，桌面 app 仍然**把自己当 host**：笔记本合盖休眠后，手机就收不到通知了——agent 还在服务器上跑，但 Claude 完成或需要人的时候没人知道。

> 这是「远程 runtime」和「瘦客户端」两种心智模型的差别：前者是**多一个 host**，后者是**只有一个 host**。

**实操步骤**（在 thin client 出现前，先保住通知）：

```bash
# 1. 让手机直连服务器，而不是经桌面中转
#    （配对时选服务器地址，别选桌面 app）

# 2. 确认手机端能看到服务器上的 agent 状态
orca environment list --json
orca worktree ps --json

# 3. 笔记本别合盖睡死：接电源、关休眠，或至少保持"仅屏幕关闭"

# 4. 关键任务的完成通知，用 bot + webhook 兜底（不依赖桌面在线）
orca automations create --name "完成通知" --trigger hourly \
  --prompt "<检查并通知>" --provider codex --repo id:<repoId> --json
```

---

## 5. C 类：造轮子——社区把 Orca 当成平台在扩展

870 个打 `orca-plugin` 标签的仓库里，下面这些**不是主题皮肤，是补能力缺口**的：

| 仓库 | ★ | 解决的问题 |
|---|---|---|
| [DueGin/orca-ensemble](https://github.com/DueGin/orca-ensemble) | 91 | lead + member 团队编排 + 共享任务板（补官方编排的「团队视图」） |
| [mswdev/orca-fleet-monitor](https://github.com/mswdev/orca-fleet-monitor) | 63 | 侧栏显示每台可达机器的实时 CPU/内存（补「多机可见性」） |
| [ahang008/orca-review-board](https://github.com/ahang008/orca-review-board) | 45 | 「待我审查」持久队列（中文作者，补 Code Review 排队） |
| [Roflochinsky/beads-orca](https://github.com/Roflochinsky/beads-orca) | 36 | 把 beads issue tracker 接进 Orca |
| [cryptosecco/orca-regia-plugin](https://github.com/cryptosecco/orca-regia-plugin) | 32 | 只读控制室，可视化「谁派活给谁」 |
| [VukanCekic/orca-council](https://github.com/VukanCekic/orca-council) | 17 | **盲测多模型委员会**：Claude / Codex / Gemini 独立作答后汇总 |
| [felix-lj-ct/orca-agent-inbox](https://github.com/felix-lj-ct/orca-agent-inbox) | 18 | 统一的 Agent 收件箱 |
| [faisalmuhammad/orca-sidequest](https://github.com/faisalmuhammad/orca-sidequest) | 14 | 临时小任务不污染主线 |
| [oscarbotteri/orca-db-studio](https://github.com/oscarbotteri/orca-db-studio) | 14 | 内置数据库浏览 |
| [addisflava/orca-llm-router](https://github.com/addisflava/orca-llm-router) | 13 | 按任务路由到不同模型（补成本） |
| [faisalmuhammad/orca-n8n](https://github.com/faisalmuhammad/orca-n8n) | 13 | n8n 工作流互操作 |
| [palulabs/orca-tycoon](https://github.com/palulabs/orca-tycoon) | 12 | 把 Agent 产出游戏化 |
| [cattfan/orca-enhance-prompt](https://github.com/cattfan/orca-enhance-prompt) | 11 | 派活前自动增强 prompt |
| [brezzashen/orca-toolkit](https://github.com/brezzashen/orca-toolkit) | 10 | 命令与配置小工具集合 |
| [SatangBudsai/orca-git-extension](https://github.com/SatangBudsai/orca-git-extension) | 8 | Git 操作增强 |
| [talayolabs/orca-docker](https://github.com/talayolabs/orca-docker) | — | **Docker 沙箱**——回应「worktree 不是沙箱」的最大缺口 |
| [Etherll/orca-usage-insights](https://github.com/Etherll/orca-usage-insights) | — | 用量与额度洞察 |
| [ablause/orca-bot-inbox](https://github.com/ablause/orca-bot-inbox) | — | Bot 收件箱 |
| [rr235/orca-task-launcher](https://github.com/rr235/orca-task-launcher) | — | 一键起任务 |
| [gaspardmoindrot/orca-worktree-load](https://github.com/gaspardmoindrot/orca-worktree-load) | — | worktree 负载可视化 |
| [JargeZ/orca-recipes](https://github.com/JargeZ/orca-recipes) | — | 配方集合 |
| [ngochuyen0393-prog/crew-kit](https://github.com/ngochuyen0393-prog/crew-kit) | — | 团队编排套件 |
| [lhjnano/orcatui](https://github.com/lhjnano/orcatui) | — | 纯 TUI 前端 |
| [Jake-Network/radar](https://github.com/Jake-Network/radar) | — | 状态雷达 |

**读这张表的正确方式**：**每一个排名靠前的插件，都对应官方的一个缺口**。

- 前四名里两个是「看得见」（fleet-monitor / regia 的派活关系图）→ 官方缺全局可见性；
- review-board / agent-inbox → 官方缺「待办队列」；
- orca-docker → 官方明确说 worktree 不是沙箱；
- llm-router / enhance-prompt → 官方不做成本路由与 prompt 优化。

官方对社区插件的态度写得很清楚（[orca-community-plugins README](https://github.com/stablyai/orca-community-plugins)）：

> **"Community plugins are checked automatically, not reviewed."**（自动校验，不人工审核）

而且做了类似 Go module / checksum db 的机制：`identities.json` 按 GitHub 数字 id 锁 owner（改名/转移要人工确认，删后重建拒收）；`releases.lock.json` 记录每个 `<id>@<version>` 首次出现的 commit 与 content hash，**first seen wins**，移动 tag 会被拒；`main` 分支拒 force-push 与删除。

**实操步骤**（装一个社区插件并验证）：

```bash
# 1. 在 Orca 里添加社区市场（Settings → Plugins → Add marketplace）
#    URL: https://github.com/stablyai/orca-community-plugins.git
#    ref: main

# 2. 浏览 / 搜索要装的插件（或用它的 repo 名直接搜）
#    本机可用：orca plugin list --json  看已装的

# 3. 安装时会要求 approval，确认 fingerprint 后再放行
#    （自动校验，不人工审核 —— 装前自己读一遍源码）

# 4. 装完确认运行状态
orca plugin list --json

# 5. 官方精编集只有 43 个，优先从这里找：
#    https://github.com/stablyai/orca-plugins
```

> ⚠ 记住官方原话：**"Community plugins are checked automatically, not reviewed."** 自动校验 ≠ 安全审计。装之前至少看一眼它申请了什么权限、往哪里发数据。

---

## 6. 反面教材：社区验证过的失败模式（这一节最省时间）

按「会花你多少时间」排序。

### 6.1 派活丢失：10 次丢 7 次，worker 停在空 prompt（已修复）🟢

来源：[issue #22652](https://github.com/stablyai/orca/issues/22652)。

- 原始报告（kaankolcu，1.4.209 macOS）：`orca orchestration worker-start --agent claude` 偶发返回 `turn_start_unobserved`，Claude worker 停在空 prompt；或者只看到 preamble，TASK 块是空的。**同一个 session 里的 Codex worker 每次都收到任务**。
- 追查者实测（2026-09-26）：**10 次里丢 7 次**。2026-09-27 换成 ~200 字符的短 spec，3 次普通调用丢 0 次，但 3 次 prepared-terminal 启动丢了 1 次——**间歇性，且不只和长 spec 有关**。每次丢失都返回 `outcome_unknown` / `turn_start_unobserved`；作者目视检查的 6 个失败案例，屏幕上都是**刚打开的 Claude Code 空输入框**（`❯ Try "fix lint errors"`）。
- maplelaef0320 定位根因：**Claude Code 启动时的 terminal-capability 探测与 Orca 粘贴 preamble 之间的时序竞态**。

**官方已修**（nwparker 回复）：Claude Code 2.1.310 起输入框先于探测绘制，#33384 让 `worker-start` 直接检测 Claude 的 ready 输入框；在 1.4.239+ 上复测，0.28–3.5 秒的各个延迟都能落住（重 CPU 负载下也是）。

社区绕法（原始报告作者给的）：

1. 规格写进**文件**，`--spec` 只传一行指向它；
2. 发现没任务，用 `orca terminal send` 重发，而不是重跑 `worker-start`。

**实操：怎么避开**（这套写法在修复后依然更稳）：

```bash
# 1. 规格写文件，--spec 只传一行指向它（避免长文本在粘贴时被截断）
printf '%s' "<任务规格>" > /tmp/task-<ticket>.txt

# 2. 起 worker，用 --worktree new-child 让它挂在当前 worktree 下
orca orchestration worker-start --task <task_id> --worktree new-child \
  --agent claude --spec /tmp/task-<ticket>.txt --json

# 3. 不要只看回执——读一次启动证据
orca orchestration worker-show --dispatch <dispatch_id> --json --full

# 4. 确认没收到任务时，往它的终端重发（而不是重跑 worker-start 换新 worktree）
orca terminal send --text "任务见 /tmp/task-<ticket>.txt，请开始" --enter --json

# 5. 升级到 1.4.239+（含 Claude Code 2.1.310）后，0.28–3.5 秒延迟都能落住
```

### 6.2 协调者被自己的通知刷屏，80–90% 的回合不是人触发的 🟢

来源：[issue #24447](https://github.com/stablyai/orca/issues/24447)（Laro，1.4.217）与 [issue #26767](https://github.com/stablyai/orca/issues/26767)（Pilseniro，Windows）。

- #24447：协调者不断被 "You have N orchestration messages. Run `orca orchestration check`…" 粘进输入框，**打断人的输入焦点**；
- #26767 更量化：**一次长 Run 里，协调者约 80–90% 的回合由自动通知触发**，而且 nudge 对 `status` / `heartbeat` 也触发、还重复。

他最终自己在后台跑：

```bash
orca orchestration check --wait --types question,escalation,worker_done
```

> 推论：**心跳和状态消息不应该唤醒协调者**。「只对需要决策的消息唤醒」是自建编排的第一条优化。

**实操：怎么避开**（把唤醒权收回来）：

```bash
# 1. 只对需要决策的消息类型唤醒协调者，心跳 / status 一律不唤醒
orca orchestration check --wait --types question,escalation,worker_done

# 2. 在协调者 agent 的设置里关掉无意义的通知推送，
#    避免 "You have N orchestration messages" 反复粘进输入框、抢走焦点

# 3. 批量回：攒一批决策一起处理，而不是每条通知都醒一次

# 4. 长 Run 期间，把协调者放在一个独立的、不会被通知打扰的会话里
```

### 6.3 开 Structured Chats 后编排直接废掉 🟢

来源：同上 #24447。

开启结构化 Chat 后，agent 在 Structured Chat tab 里**没有 terminal handle**，协调者执行命令直接报：`no_active_sender_terminal`。

同一位用户还记录了：Chat UI 消息乱序丢失、浏览器/computer use 会让 composer 丢焦点（他最后改用 Playwright 自己驱动）。

> 这条至今（12-07）仍是原生 Chat 与编排之间的结构冲突：**要结构化 UI，就得放弃一部分 CLI 语义**。

**实操：怎么避开**（别把两种模式混在一个 agent 上）：

```bash
# 1. 编排用的 agent 用 terminal（CLI）式，这样它才有 terminal handle
#    Structured Chat tab 里的 agent 没有 terminal handle，编排命令会报
#    no_active_sender_terminal

# 2. 想要结构化 UI 的，另开一个 agent，别和编排用的混

# 3. 浏览器 / computer use 会抢 composer 焦点时，
#    改用命令驱动（Playwright / orca 浏览器命令）而不是在 UI 里点

# 4. 需要人操作浏览器时，走 Design Mode 的批注回灌，别手工点
```

### 6.4 续活之后，两个 worker 同时写一个 worktree 🟢

来源：[issue #46424](https://github.com/stablyai/orca/issues/46424)。

controller 的「续活 / 复活」逻辑把一个本该结束的 worker 拉起来，结果**两个 worker 指向同一个 worktree**，互相覆盖。

配套的还有 [issue #50721](https://github.com/stablyai/orca/issues/50721)：**死信 28 小时后复活**——一条早该丢弃的消息把整条流程唤醒。

> 自建编排必须自己维护「worker 身份 ↔ worktree」的一对一不变量，别指望框架兜底。

**实操：怎么避开**（自己把不变量钉住）：

```bash
# 1. 每派一个 worker，记录它和 worktree 的绑定关系（自己落盘一张表）
#    worker_id -> worktree_path，派活时先查这张表

# 2. 接新派活前，先确认旧 worker 已经释放，别让两个 worker 指向同一个 worktree
orca worktree ps --json          # 看有没有两个 agent 落在同一个 worktree

# 3. 明确释放不再需要的 worker，别靠"续活"兜底
orca orchestration worker-release --dispatch <dispatch_id> --json

# 4. 给每个 worktree 设 precheck：开跑前检查它是不是脏的、有没有别的 worker 在写
```

### 6.5 点一下 Update，过夜的 worktree 全没了 🟢

来源：[issue #56504](https://github.com/stablyai/orca/issues/56504)，atannus，2026-12-04，Windows。

过夜编排多个 worktree，点 Orca 的 Update 重启后**只剩一个 worktree，其余 "simply gone"**。

> 操作建议：**升级前先 `orca worktree list --json` 存档**。分支还在 git 里，但 Orca 侧的元数据（评论、状态、标签布局）会丢。

**实操：怎么避开**（升级前 30 秒的备份动作）：

```bash
# 1. 升级前，把全部 worktree 的元数据导出来存档
orca worktree list --json > /tmp/worktrees-before-update-$(date +%Y%m%d-%H%M).json

# 2. 同一时间也记下每个 worktree 的分支，方便事后找回
orca worktree ps --json > /tmp/worktree-ps-before-update.json

# 3. 大版本升级避开深夜的过夜编排——升级会重启控件，
#    长跑中的 agent 进程可能被中断

# 4. 万一丢了：分支还在 git 里，用 git branch / git worktree list 找回，
#    但 Orca 侧的评论、状态、标签布局需要重建
```

### 6.6 110 个 worktree 之后，打字开始卡 🟢

来源：[issue #35660](https://github.com/stablyai/orca/issues/35660)，aftersnowing，1.4.243，Windows 10 + WSL2 over RDP，软件 GPU。

数据非常完整：

| 指标 | 升级前 | 升级后 |
|---|---|---|
| longTask p90 | 0 / 447ms | **139 / 7420ms**（约 10 倍） |
| 最差窗口 | — | **17.3 秒 / 分钟** |
| renderer private | 221MB | **680MB** |

环境：~7 个终端、3 个 Claude Code TUI、**110 个 Orca 注册 worktree**。缓解办法：删到 66 个。

**官方根因（维护者回复）**：1.4.243 引入的一条 `body:has()` CSS 规则（#33799）。移除后（#34932）style time 从 4.2s 降到 0.8s，p95 frame 从 50ms 降到 17ms。

> 这是少见的「官方给根因 + 给修复前后数字」的 issue，值得当性能调优的参照物。

**实操：怎么避开**（把 worktree 数量压在可承受范围）：

```bash
# 1. 定期盘点，别让 worktree 无限累积
orca worktree ps --json          # 看有多少个、哪些最近活跃

# 2. 对不活跃的 worktree，用 A6 的 sleep 而不是留着占资源

# 3. 已合并的立刻清掉（带 --delete-branch），别攒着
orca worktree rm --worktree "id:<repoId>::<路径>" --force --delete-branch --json

# 4. 卡顿明显时优先升级到修了 #34932 的版本（body:has() CSS 已移除）

# 5. 环境本身也要看：WSL2 over RDP + 软件 GPU 这类组合会放大渲染开销
```

### 6.7 长会话里 macOS 客户端内存一路涨到把机器吃光 🟢

来源：[issue #45761](https://github.com/stablyai/orca/issues/45761)，michael-hewitt，v1.4.264，2026-11-20。

> 标题就是结论：**"macOS client memory grows over a long session until the Mac runs out; quitting and reopening Orca frees it"**。

另一份观察（社区实测）：重启 3 分钟后 **37 个进程、约 2.8GB resident**。

> 结论：Orca 是 Electron 应用，**基础内存开销不低**，而且**长跑会单调上涨**。8GB 内存机器上跑多 worktree 会很吃力（什么值得买的评测也说「8GB 以下吃力」，安装包 188MB）。

另一个极端案例：[issue #16038](https://github.com/stablyai/orca/issues/16038)，Orca + Oh My Pi 偶发卡死最长约 **20 分钟**，48GB 机器上 Orca 吃到 **13–14GB**；最容易触发的是「Opus 5 控制 4 或 8 个 DeepSeek 4 subagent」的长时间自主编排。

用 A6 的土办法（sleep worktree）或定期 `Quit Completely` 重启控件，是目前最实际的缓解。

**实操：怎么避开**（长跑期间的内存纪律）：

```bash
# 1. 先看清内存现状，别盲猜
#    （macOS：活动监视器；或直接看 Orca 进程占用）

# 2. 长时间不盯的 worktree 一律 sleep，别开着终端挂着
#    （见 A6：sleep 后点开能恢复，比重启安全）

# 3. 内存明显上涨时，每过一段时间 Quit Completely 重启一次控件
#    —— 注意：整机重启 / 内核 panic / 硬断电会杀掉所有 agent，
#       只有"Quit"是可控的

# 4. 少同时开终端：7 个终端 + 3 个 Claude Code TUI 是很重的组合

# 5. 跑大规模自主编排（如一个强模型控制多个 subagent）时，
#    预留内存余量，别让它在最吃紧的时候崩
```

### 6.8 AMD 集显驱动：每天 17.6 万个僵尸进程（**不是 Orca 的 bug**）🟢

来源：[issue #28293](https://github.com/stablyai/orca/issues/28293)，YU-YongGeun，2026-10-13。

标题自己就做了归因：

> "Windows: tens of GB of RAM lost to kernel memory while using Orca — **AMD iGPU driver (amdkmdag.sys) leaks every exited process (not an Orca bug)**"

> 放在这里是因为它揭示了一件事：**Orca 是 PTY 密集应用**，每天创建销毁几百上千个进程。显卡/驱动/远程桌面这类环境问题会被这个频率放大成可见的泄漏。如果你在 Windows + AMD 集显上看到内存异常，先查驱动版本，别急着怪 Orca。

**实操：怎么避开**（先排除环境因素）：

```bash
# 1. Windows + AMD 集显上先查驱动版本，升级 amdkmdag.sys / 显卡驱动

# 2. 区分"Orca 的内存"和"内核内存泄漏"：
#    Orca 的占用是 renderer / 主进程，能看到；
#    内核泄漏（amdkmdag）藏在系统侧，用驱动版本来排查

# 3. 远程桌面 / WSL2 场景尽量用硬件加速，别用软件 GPU

# 4. 升级前先看 release notes，确认有没有已知的驱动类问题
```

### 6.9 Chat 视图丢了最近 10 天的消息 🟢

来源：[issue #44319](https://github.com/stablyai/orca/issues/44319)。

- session 文件 **188MB / 90,531 行 / 27 个 `compact_boundary`**；
- Chat 视图有 **16MB 的 catch-up 上限**，超过就丢。

> 长跑会话必须自己留 transcript。别把 Orca 的 Chat 视图当唯一记录。

**实操：怎么避开**（自己留一份不可丢的记录）：

```bash
# 1. 关键结论、决策、验证结果自己落盘，别只留在 Chat 视图里
#    （session 文件 188MB / 90,531 行 / 27 个 compact_boundary 时，
#     Chat 视图有 16MB catch-up 上限，超过就丢）

# 2. 需要读回时，直接按 session 读，而不是依赖 Chat 视图的渲染
orca agent read <orcaSessionId>

# 3. 长跑的工单，让 agent 每完成一步就把结论写到工作目录下的笔记里

# 4. 定期导出 / 备份 session 文件，别等它大到触发 catch-up 上限
```

### 6.10 恢复一个大会话，一口气吃掉 5 小时额度的 80% 🟢

来源：[issue #40770](https://github.com/stablyai/orca/issues/40770)，vittau，1.4.254 macOS。

恢复 ~400k Opus 5.5 + ~300k Fable 5.2 的会话，**一口气吃掉 Pro 5h 窗口约 80%**，而此前通常 <15%。

> **恢复会话 = 重新灌一遍 context = 全价计费**。这是最容易被忽略的成本陷阱。

**实操：怎么避开**（别在不经意间触发全价恢复）：

```bash
# 1. 恢复前先估一下这个会话有多大：
#    ~400k + ~300k 的会话恢复一次，会吃掉 Pro 5h 窗口约 80%

# 2. 大上下文会话，恢复前先确认这是"必须"的——
#    能从笔记 / 文件重建的，就别整段恢复

# 3. 恢复动作尽量放在额度充足的时候做，别在额度快用完时恢复

# 4. 长会话定期做 compact / 总结，把上下文压小，
#    这样下次恢复的代价小得多
```

### 6.11 同一个模型，Orca 里比终端里贵 2.9 倍（**已修复**）🟢

来源：[issue #38224](https://github.com/stablyai/orca/issues/38224)，varrcan，2026-11-04。标题即结论：

> "Chat tabs use **~1.5× more** of the Claude 5h limit than terminal tabs for the same workload"

同样的 Claude Code 2.1.303 / Opus 5.5 / effort medium / ~170k token 文件 / 90 轮短回合：

| 入口 | 5 小时额度消耗 |
|---|---|
| Orca **chat tab**（`--input-format stream-json`，`CLAUDE_CODE_ENTRYPOINT=sdk-ts`） | **6%** |
| 终端 PTY（`cli`） | **4%** |

机制（评论区的追查，上游行为）：**5 小时计量表按 entrypoint 标签加权**，headless / SDK 标签（`sdk-cli`、`sdk-ts`）对同样 token 加权 **1.6–2.9×**，交互式 `cli` 不加权。xin-san 在 1.4.255 实测 `sdk-ts` 约 **2.9×**。

社区绕过（🟢 maxijonson 用了 3 周验证有效）：把 `CLAUDE_CODE_ENTRYPOINT=orca` 写进 Orca 的 agent 环境设置，转录里 entrypoint 变成 `orca` 而非 `sdk-ts`，额度回落。

**官方已修**（nwparker 回复）：#40057 + #40548 之后，Chat 里的 Claude 进程默认就用 `CLAUDE_CODE_ENTRYPOINT=orca`。

> 这条仍有方法论价值：**同一个模型，不同入口，计费可能差 2–3 倍**。当你要评估「Orca 贵不贵」时，必须先量 baseline，否则会把上游的计费口径算到 Orca 头上。反之亦然。

**实操：怎么避开**（先量 baseline，再决定用哪种入口）：

```bash
# 1. 同一份工作，先在终端 PTY 里跑一遍，记录额度消耗作为 baseline
orca terminal send --text "<同样的任务>" --enter --json
orca terminal wait --for tui-idle --timeout-ms 30000 --json

# 2. 再在 Chat tab 里跑同样的任务，对比额度

# 3. 若 Chat 明显更贵，把入口标签显式设回 orca（社区验证过的绕过，现已默认生效）
#    在 Orca 的 agent 环境设置里写：
#    CLAUDE_CODE_ENTRYPOINT=orca

# 4. 升级到含 #40057 + #40548 修复的版本，Chat 里 Claude 默认即用该标签
```

### 6.12 「worktree 不是沙箱」——被说了三遍的事 🔴→🟢

三个独立来源，指向同一个结论：

1. **官方文档**（`agents/supported.mdx`）：新 agent 默认预填权限绕过参数——Claude `--dangerously-skip-permissions`、Codex `--dangerously-bypass-approvals-and-sandbox`、Gemini/Cursor/Crush/Kimi/... `--yolo`。并明确写：**worktree 是隔离检出，不是安全沙箱**。
2. **[discussion #29584](https://github.com/stablyai/orca/discussions/29584)**：社区提案「Container worktrees」——给每个 worktree 和它的 agent 套一个 Docker/Podman 容器（checkbox + 默认设置，支持 Orca Server）。这个提案本身就是在承认 worktree 不是安全边界。
3. **HN 评论**（[50411694](https://news.ycombinator.com/item?id=50411694) 线程，frogperson）：
   > "Orca looks neat, but also super dangerous. It **runs everything in yolo mode and actively fights staying in any sandbox** you try to put it in."

对应的补救生态：[issue #13665](https://github.com/stablyai/orca/issues/13665) 有人提 `sbx run claude`（Docker Sandbox 替代 `--dangerously-skip-permissions`）；社区已经有 [talayolabs/orca-docker](https://github.com/talayolabs/orca-docker)。

**实操：怎么避开**（别把 worktree 当安全边界）：

```bash
# 1. 先认清默认行为：新 agent 默认预填权限绕过参数
#    Claude  --dangerously-skip-permissions
#    Codex   --dangerously-bypass-approvals-and-sandbox
#    Gemini/Cursor/Kimi/... --yolo

# 2. 需要隔离时，用容器/沙箱把 agent 包起来，而不是依赖 worktree
#    例如 sbx run claude，或社区 orca-docker

# 3. 在 Settings → Agents → Agent Permissions 把默认切成 Manual，
#    按需逐个放开（已自定义参数的 agent 不受全局开关影响）

# 4. 高风险任务（动线上数据、付款、凭据）永远不交给 yolo 模式的 worker，
#    走人工审批或独立沙箱
```

### 6.13 SSH 里的 orca CLI 能操纵宿主机全部终端 🟢（已在 1.4.224 修复）

来源：[issue #23835](https://github.com/stablyai/orca/issues/23835)，paps，Linux；dsfortescue 的加详评论（2026-10-02）。

场景很典型：他们把**高风险 lane 放到一次性云 VM** 当 SSH target，用来隔离 prompt injection。结果发现：

- 在 VM 里跑 `~/.orca-relay/bin/orca host list`，**Mac 被显示成 "this machine"**；
- `orca worktree ps` 列出**全部本地 worktree 与 live pane 预览**；
- 代码路径 `wireUpRemoteOrcaCli → runRemoteOrcaCli` 显示 `terminal create/send`、`automations create` 都跑在 **Mac 的 runtime 上**。

paps 的结论：

> "I think I will have to stay with tmux for the time being."

**v1.4.224 起改为 deny-by-default + 逐 host opt-in**。但这个案例的价值在于它揭示的心智模型：**Orca CLI 的权限边界是「runtime」，不是「机器」**。你把终端放进 VM，不等于把控制面也放进 VM。

**实操：怎么避开**（认准 runtime 边界）：

```bash
# 1. 看清 CLI 到底连的是哪个 runtime——不是"哪台机器"
orca host list --json

# 2. 显式指定目标，别靠默认
#    --environment <已配对服务器>  才是真的远程 runtime
#    --host ssh:<target-id>        是 SSH 目标
orca worktree ps --environment <服务器名> --json

# 3. 高风险 lane 要隔离，就在 VM 里用 tmux 等真正的隔离工具，
#    别指望"把终端放进 VM"就等于"控制面进了 VM"
#    （paps 的原话："I think I will have to stay with tmux for the time being."）

# 4. 升级到 1.4.224+，并按 host 逐个 opt-in，别开全局放行
```

### 6.14 用 Orca 接入 Antigravity，Google 账号被停用 🟢

来源：[issue #56870](https://github.com/stablyai/orca/issues/56870)，ldw5821cn，2026-12-04。

Google AI Pro 账号因「Google Antigravity 被以违反 ToS」**暂时停用**。通知原文：

> "If you would like to use a third-party app like Hermes, OpenClaw, or OpenCode, please use a Gemini API key."

> 这不是 Orca 的 bug，是**订阅条款风险**。凡是「用第三方客户端套订阅额度」的组合，都有这一层暴露。

**实操：怎么避开**（把订阅风险和工具风险分开）：

```bash
# 1. 用 API key 而不是套订阅额度，是最稳的路
#    官方通知原文：
#    "If you would like to use a third-party app like Hermes, OpenClaw,
#     or OpenCode, please use a Gemini API key."

# 2. 接入前先看清 agent 走的是哪条认证路径
orca account list --json

# 3. 把"主账号"和"能被第三方客户端碰到的账号"分开：
#    主账号不暴露给任何 agent 客户端

# 4. 团队场景下，优先用 API key / 企业额度，条款风险由采购侧确认
```

### 6.15 内置 Monaco 只有单文件沙箱语义 🟢

来源：[issue #14872](https://github.com/stablyai/orca/issues/14872)，moishinetzer。

内置编辑器只有**沙箱化的单文件 TS worker**：hover 显示 `any`、跨文件跳转与 Find All References 无效、语义诊断全禁用。

> 结论：**Orca 的编辑器是「看和改」级别，不是 IDE**。要类型信息就跳出去用真 IDE。

**实操：怎么避开**（把编辑器和真 IDE 分工）：

```bash
# 1. 用内置编辑器读代码、改小改动、看 diff —— 够用
orca file open src/App.tsx
orca file diff src/App.tsx --staged

# 2. 需要类型信息 / 跨文件跳转 / Find All References 时，
#    跳出去用真正的 IDE（VS Code / Cursor 等）

# 3. 让 agent 承担"类型检查 / 编译"这类需要语义的工作，
#    别指望内置编辑器的 hover 和诊断
```

### 6.16 in-repo 的 `.worktrees/` 目录：官方列了 6 条反对理由 🟢

来源：[discussion #1010](https://github.com/stablyai/orca/discussions/1010)。

很多人想「把 worktree 都放进仓库里的 `.worktrees/` 好找」，官方明确反对。理由（6 条，核心是）：会污染文件监听、被工具链扫到、被误提交、干扰 `git status` 与索引性能、破坏 `.gitignore` 语义、让 worktree 嵌套在自身检出里产生递归路径问题。

> 实践建议：worktree 放在仓库**外面**（Orca 默认 `~/orca/workspaces/<repo>/<name>`）。

**实操：怎么避开**（用默认位置就行）：

```bash
# 1. 起 worktree 时不指定仓库内路径，用 Orca 默认的仓库外位置
orca worktree create --parent-worktree active --name <名字> \
  --agent codex --prompt "<任务>" --json

# 2. 已在仓库里建了 .worktrees/ 的，别在它上面跑 watch / 全量扫描工具

# 3. 确认 .gitignore 没有把 .worktrees/ 意外提交进历史
git status --porcelain | grep worktrees
```

### 6.17 新手最常撞的「配置文件分家」 🟢

来自 #4397（见 A1），但值得单独列：**Claude 读 `CLAUDE.md`，Codex 读 `AGENTS.md`，Orca 不合并它们**。

想「一次写规范、所有 agent 都遵守」，只能自己维护两份，或者在各 agent 的启动参数里指到同一份文件。

**实操：怎么避开**（要么维护两份，要么指到同一份）：

```bash
# 方案 A：维护两份，内容保持一致（靠脚本同步，别手抄）
#   CLAUDE.md  → Claude 读
#   AGENTS.md  → Codex / 其它 agent 读

# 方案 B：一份源文件，两处软链
ln -sf AGENTS.md CLAUDE.md

# 验证：确认两个 agent 都读到了同一条规则
#   在各自的 agent 里问："你读的是哪个配置文件？里面第一条规则是什么？"

# 注意：Orca 不碰这两个文件，不会帮你合并
```

---

## 7. 中文互联网的真实声音

> 说明：中文平台有大量 AI 洗稿文。下面只保留能核对到命令、数字或源码位置的。

### 7.1 一手实测（可信）

| 来源 | 作者 / 日期 | 关键数据 |
|---|---|---|
| [人人都是产品经理](https://www.woshipm.com/ai/6505993.html) | 小普，2026-12-06 | 识别 **44 种 Agent**；Codex 派活 **3 分半 / 1 文件 / 8 行**；Bot「小橙」**17 秒**出结果 |
| [技术栈](https://jishuzhan.net/article/2129124250862325762) | 技术小泽，2026-12-05 | 三 Bot 分工（通知 / 首响 / 质检）+ `SOUL.md` 配法；负面：**缺飞书 / 企微原生连接器** |
| [掘金](https://juejin.cn/post/7713800011574067242) | 孟健AI编程，2026-11-30 | 手机 5 秒改测试名；42 分钟派 17 个任务；Kimi 45/45 测试通过 |
| [掘金](https://juejin.cn/post/7715701351158939657) | Margrop，2026-12-05 | 覆盖 v1.4.269–v1.4.281；`orca automations trigger-options` 数到 **31 项**事件触发器；「四道安全防火墙」；断点自愈 |
| [掘金](https://juejin.cn/post/7696709714027708466) | RoyceLee，2026-10-15 | 三个编排故障 + 机械判据（与 B6 的 #29082 同源） |
| [掘金](https://juejin.cn/post/7713173731506765878) | Valhalla Matrix 治理实验室，2026-11-28 | **纯静态取证**：固定 commit `033e9e58b7…`，30/34,440 文件切片，不安装不执行。核心判断「**worktree 隔离 ≠ 权限隔离**」 |
| [echovic.com](https://www.echovic.com/blog/ai/personal-agent-series-02-after-the-alarm) | 青雲，2026-12-04 | 基于 v0.5.30/0.5.31 **源码级**分析；缓存命中率 **97.6%–98.9%** |

其中小普那句比喻值得记：

> 「像几个戴着降噪耳机的人拼同一张桌子干活」
> —— 说的是并行 Agent 之间「互不打扰，但要共享同一张桌子（仓库）」的本质。

孟健那句规矩再强调一次：**「写代码和评审必须是两家模型。」**

**实操步骤**（把中文平台这三个最实用的玩法落成命令）：

```bash
# ── 玩法 1：Bot 接活，17 秒出结果（小普） ──
# 1. 建一个 bot（会弹聊天审批卡片，需你确认）
orca bot create
# 2. 给它配工具/连接器
orca bot tools add
# 3. 在聊天里 @ 它派活，或直接用 chat 发
# 4. 看它最近干了什么
orca bot chats --bot <bot名> --json

# ── 玩法 2：三个 Bot 分工（通知 / 首响 / 质检）+ SOUL.md（技术小泽） ──
# 1. 三个 bot 各建一个，名字体现职责
orca bot create   # notifier
orca bot create   # first-responder
orca bot create   # reviewer
# 2. 每个 bot 目录下写 SOUL.md 定义人格与边界（~/.orca/bots/<name>/）
# 3. 用 group 把它们拉进同一个群
# 4. 注意他踩到的负面：缺飞书 / 企微原生连接器，
#    这两类 IM 目前只能走 webhook 或自建桥接

# ── 玩法 3：31 项触发器 + 四道防火墙 + 断点自愈（Margrop） ──
# 1. 先看全部触发器，按价值挑选
orca automations trigger-options --json
# 2. 建 automation，只订阅低频高价值事件
orca automations create --name "每日站会" --trigger weekdays --time 09:00 \
  --prompt "<站会提示>" --provider codex --repo id:<repoId> --json
# 3. 四道防火墙：新建子 Bot / 导入配置 → 必须弹聊天审批卡片
#    （这是默认行为，别关掉）
# 4. 断点自愈：撞限额后等琥珀条到期，automation 会自动续跑
# 5. 迁移四步零泄密：
orca bot import sources
orca bot import read      # 进模型上下文前抹除疑似密钥
orca bot import plan
orca bot import done
```

### 7.2 唱反调的声音（也要听）

- [掘金 · 一首小清哥](https://juejin.cn/post/7715045210581499944)（2026-12-03）：
  > 「最后在一线落地的真实用法，居然只是个**快捷启动器**。」
- [阿里云 · JEECG](https://developer.aliyun.com/article/1783132)（2026-11-13）：
  负面两条——「**单人工具、无团队协作**」；「**所有 worktree 共享同一个 Git 对象库**」（这条是事实，不是缺陷：worktree 本来就共享 `.git`，但也意味着磁盘不会线性翻倍）。
- [什么值得买](https://post.smzdm.com/p/a4qww05l/)（2026-07-20）：
  188MB 安装包；8GB 以下吃力；「等于多花 188MB 安装包和启动速度去换一个用不上的能力」。
- [B 站 · _Moy_](https://www.bilibili.com/video/BV1juCVzdEik/)（2026-12-06）：
  > 「Orca 的整体完成度明显比 Paseo 更高」，但**对需求低的人「过于复杂」**。

### 7.3 B 站实测视频（有实拍操作，可当教程看）

| 视频 | UP 主 | 播放 | 看点 |
|---|---|---|---|
| [BV1Py1uzPECY](https://www.bilibili.com/video/BV1Py1uzPECY/) | 云八云 | 16,856 | Bot 功能：「把『管理 Agent』这件事，也交给 Agent 了」 |
| [BV1jKTq6JEKB](https://www.bilibili.com/video/BV1jKTq6JEKB/) | 不会写代码的小高 | 11,874 | 入门综述 |
| [BV1TWC3zBEdA](https://www.bilibili.com/video/BV1TWC3zBEdA/) | AI大头兵 | 1,458 | 5 种编排模式 |
| [BV11ACMzsEv1](https://www.bilibili.com/video/BV11ACMzsEv1/) | 五里墩茶社 | 2,167 | Annotate Diff 实拍 |
| [BV1pGkSziEqA](https://www.bilibili.com/video/BV1pGkSziEqA/) | cacarroter | — | **审查修复死循环复盘**：在 `AGENTS.md` 加统一终审 + 两轮上限 |

cacarroter 那条是**很重要的失败复盘**：审查 → 修 → 再审查 → 又发现新问题，无限循环。他的解法是把「终审标准」写进 `AGENTS.md`，并硬性限制两轮。

### 7.4 中文生态的两个事实核查

- `https://orca.dev/docs/zh` → **404**，官方**没有中文文档站**；
- `https://orca.org.cn/docs` 是**非官方镜像**（页脚自述与 Stably AI 无关）；
- 但应用内 `Settings → Appearance → Language` **已内置**「中文（简体）/ 繁體中文（台灣）」。
- 知乎 / V2EX / 少数派 / 小红书：本次**未找到可验证的一手 Orca 使用案例**。V2EX 有一条对照帖 [t/1249100](https://www.v2ex.com/t/1249100)，但需登录，无法直接验证内容。

### 7.5 已排除的噪音（重要，能省你半天）

- [CSDN `weixin_44092861/article/details/162334292`](https://blog.csdn.net/weixin_44092861/article/details/162334292)：文中出现「DAG 调度 / ZeroMQ 消息总线 / Actor 模型 / cgroups v2 沙箱」——**与真实 Orca 架构完全不符**，疑似 AI 生成。
- 掘金「冬奇Lab」文中的命令写法与官方 CLI 不符：`orca snapshot/click/fill --selector`（官方是 `--element @e3`）、`--agent claude-code`（官方是 `claude`）。
- 一批「Orca 教程」类文章互相抄同一段介绍，无任何实测痕迹。

> 判据：**看它有没有贴出自己的报错或数字**。没有的，基本是洗稿。

---

## 8. HN 上的原始讨论（2026 全年）

| HN item | 内容 | 值得记的一句 |
|---|---|---|
| [47549197](https://news.ycombinator.com/item?id=47549197) | Show HN「Open Source 'Conductor + Ghostty'」（2026-03-27，21 分 10 评论） | 维护者 nwparker 亲自对比 cmux：顶层 tab、GitHub 原生集成、**非聚焦面板也显示 AI 状态**、手动标记 unread、内置文件查看器/搜索/git diff viewer、cmux 仅 Mac |
| [47549215](https://news.ycombinator.com/item?id=47549215) | 同线程 | mnogueir：**"It's been working super well for me. First tool that actually works well on Linux."** |
| [49615716](https://news.ycombinator.com/item?id=49615716) | — | mrlinx：「love orca, but they severely need mobile support」（当时还没有 relay） |
| [50367676](https://news.ycombinator.com/item?id=50367676) | — | behole：「splash some Chinese models…DeepSeek v4.1-10-17 and GLM 5.3」——**用中国模型压成本**是英文社区也在做的事 |
| [50411694](https://news.ycombinator.com/item?id=50411694) | — | 见 A5（3 电脑 + 手机 + 母会话）；同线程 baxuz：「Orca doesn't support chatview via WSL」 |

---

## 9. 英文博客的三篇长评测

| 来源 | 日期 | 核心价值 |
|---|---|---|
| [andrew.ooo](https://andrew.ooo/posts/orca-stablyai-parallel-coding-agents-ide-review/) | 2026-06-26 首发 / 2026-11-19 复核 | 唯一一篇**跨版本回访**的评测：从 7,747 stars 的 0.x 写到 v1.4.263，记录了 README 从十几个 agent 涨到 **34 个具名 CLI agent**。结论：「Daily-ship velocity = occasional rough edges」，建议**钉版本** |
| [ramonchancay.me](https://www.ramonchancay.me/blog/orca-parallel-coding-agent-fleet) | 2026-07-06 / 更新 2026-11-29 | 提出**「fleet 才是单位，不是 agent」**：同一 prompt 派四个 agent 并行（Claude/Codex/Gemini/Grok），25+ agents 常驻。核心句：**"the unit isn't the agent, it's the fleet"** |
| [blog.bokvi.com](https://blog.bokvi.com/blog/orca-ade-parallel-coding-agents/) | 2026-09-23 | 见 A4，命令序列可直接抄 + `orca serve` 快照的硬警告 |

---

## 10. 从案例里提炼的 15 条可迁移规则

不是我的观点，是上面这些人在各自环境里撞出来的：

1. **先量再信**：同一模型在 chat tab 与终端 PTY 的额度消耗曾差 1.5–2.9 倍（#38224，现已被官方修成 1×）。任何「贵不贵」的判断都要自己跑 baseline，否则容易把上游计费口径算到工具头上。
2. **规格写文件，`--spec` 只传路径**（#22652）。派活丢失时这是唯一可靠的恢复手段（该 bug 已在 1.4.239+ 修复，但这套写法本身更稳）。
3. **`ready` 不等于开始了**（#29082）。等启动证据，别等回执。
4. **心跳不该唤醒协调者**（#26767）。只对 `question` / `escalation` / `worker_done` 唤醒。
5. **worker 身份必须与 worktree 一对一**（#46424）。续活逻辑会破坏这个不变量。
6. **有界重试 + 熔断**（#29082）。同一门禁连挂三次就停下问人。
7. **巨 diff 先留证再判断**（#29082）。格式化重排会让你 revert 掉真活。
8. **写代码和评审用两家模型**（孟健）。同模型审自己会系统性漏同一类错。
9. **commit 用本地小模型**（James Carr）。`llama3.2:3b` 就够，diff 不出机器。
10. **worktree 不是沙箱**（官方 + 3 个来源）。要隔离就用 Docker / VM（#13665、orca-docker）。
11. **升级前存档 `orca worktree list --json`**（#56504）。分支在 git 里，Orca 元数据不在。
12. **别把 Chat 视图当唯一记录**（#44319）。188MB 的 session 会让 Chat 丢最近 10 天的消息。
13. **Slack 是通知面，Orca 才是唤醒面**（#56783）。bot 之间交接，`@` 和 Orca 消息两条都得发，只 @ 不会唤醒。
14. **不开 YOLO，就要为每次工具调用付一次人肉点击**（#57851）。17 个 bot、24 小时 80 次 Allow 是真实的运营成本；集中审批出现前，先把 bot 按风险分层。
15. **「多一个 host」不等于「只有一个 host」**（#58999）。远程 runtime 与瘦客户端是两种心智模型；走前者时，通知链路要单独验证（笔记本合盖会不会断）。

---

## 11. 一句话选型建议

- **单人、多订阅、想并行试**：Orca 是目前最顺的（Linux 也真的能用——HN 原话）。
- **团队协作、要权限治理**：先解决「worktree ≠ 沙箱」和「默认 yolo 参数」两件事，再看编排。
- **只要一个更好的终端**：太重了（188MB / 2.8GB 常驻 / 8GB 机器吃力）。社区的唱反调不是没道理。
- **想把 Agent 当员工排班**：Bot + automations 是目前最完整的形态，但要接受成本放大（29 次触发 = 1,446 万 token）。

---

## 12. 来源清单

**GitHub 一手（issues）**
[#4397](https://github.com/stablyai/orca/issues/4397) · [#1010](https://github.com/stablyai/orca/discussions/1010) · [#681](https://github.com/stablyai/orca/discussions/681) · [#17239](https://github.com/stablyai/orca/discussions/17239) · [#29082](https://github.com/stablyai/orca/discussions/29082) · [#29584](https://github.com/stablyai/orca/discussions/29584) · [#58100](https://github.com/stablyai/orca/discussions/58100) · [#14872](https://github.com/stablyai/orca/issues/14872) · [#13665](https://github.com/stablyai/orca/issues/13665) · [#16038](https://github.com/stablyai/orca/issues/16038) · [#20512](https://github.com/stablyai/orca/issues/20512) · [#22652](https://github.com/stablyai/orca/issues/22652) · [#23835](https://github.com/stablyai/orca/issues/23835) · [#24447](https://github.com/stablyai/orca/issues/24447) · [#26767](https://github.com/stablyai/orca/issues/26767) · [#27456](https://github.com/stablyai/orca/issues/27456) · [#28293](https://github.com/stablyai/orca/issues/28293) · [#29999](https://github.com/stablyai/orca/issues/29999) · [#35660](https://github.com/stablyai/orca/issues/35660) · [#38224](https://github.com/stablyai/orca/issues/38224) · [#40770](https://github.com/stablyai/orca/issues/40770) · [#44319](https://github.com/stablyai/orca/issues/44319) · [#45761](https://github.com/stablyai/orca/issues/45761) · [#46424](https://github.com/stablyai/orca/issues/46424) · [#50721](https://github.com/stablyai/orca/issues/50721) · [#53810](https://github.com/stablyai/orca/issues/53810) · [#56504](https://github.com/stablyai/orca/issues/56504) · [#56870](https://github.com/stablyai/orca/issues/56870) · [#58406](https://github.com/stablyai/orca/issues/58406)

**2026-12-07 补充采集的一线用法（新增）**
[#57851](https://github.com/stablyai/orca/issues/57851) 17 bot 全手动审批（80 次 Allow / 39 聊天）· [#58517](https://github.com/stablyai/orca/issues/58517) 多 Claude 会话 + 并行 worktree + 独立 Codex reviewer 的账号隔离 · [#58534](https://github.com/stablyai/orca/issues/58534) 异构三机集群缺资源感知调度 · [#56783](https://github.com/stablyai/orca/issues/56783) bot 跨 Slack @ 派活必须双通道 · [#58999](https://github.com/stablyai/orca/issues/58999) 从 herdr 迁移与瘦客户端诉求 · [#58273](https://github.com/stablyai/orca/issues/58273) headless server 当 relay hub · [#58387](https://github.com/stablyai/orca/issues/58387) Debian headless orcad 1.4.291 浏览器驱动路径 · [#58023](https://github.com/stablyai/orca/issues/58023) iOS 直连 headless serve 丢项目分组 · [#59186](https://github.com/stablyai/orca/issues/59186) Antigravity bot Home chat 重启后 context 归零

**补充渠道（找案例的方法，可复用）**
`gh api -X GET search/issues -f q='repo:stablyai/orca "orca orchestration" in:body is:issue'`（找贴了命令的用法帖）· `gh api -X GET search/issues -f q='repo:stablyai/orca "my workflow" is:issue'` · `gh api -X GET search/repositories -f q='orca stably in:readme' -f sort=updated`（找新衍生仓库）· `gh api repos/stablyai/orca --jq .description`（定位变化）

**博客**
[james-carr.org](https://james-carr.org/posts/2026-09-30-current-agentic-development-setup-orca-oh-my-pi/) · [blog.bokvi.com](https://blog.bokvi.com/blog/orca-ade-parallel-coding-agents/) · [andrew.ooo](https://andrew.ooo/posts/orca-stablyai-parallel-coding-agents-ide-review/) · [ramonchancay.me](https://www.ramonchancay.me/blog/orca-parallel-coding-agent-fleet) · [echovic.com](https://www.echovic.com/blog/ai/personal-agent-series-02-after-the-alarm)

**中文平台**
[woshipm](https://www.woshipm.com/ai/6505993.html) · [jishuzhan](https://jishuzhan.net/article/2129124250862325762) · 掘金 [7713800011574067242](https://juejin.cn/post/7713800011574067242) / [7715701351158939657](https://juejin.cn/post/7715701351158939657) / [7696709714027708466](https://juejin.cn/post/7696709714027708466) / [7713173731506765878](https://juejin.cn/post/7713173731506765878) / [7715045210581499944](https://juejin.cn/post/7715045210581499944) · [阿里云 JEECG](https://developer.aliyun.com/article/1783132) · [腾讯云](https://cloud.tencent.com/developer/article/2699848) · [什么值得买](https://post.smzdm.com/p/a4qww05l/) · B 站 BV1Py1uzPECY / BV1jKTq6JEKB / BV1TWC3zBEdA / BV11ACMzsEv1 / BV1pGkSziEqA / BV1juCVzdEik

**社区仓库**
[orca-ensemble](https://github.com/DueGin/orca-ensemble) · [orca-fleet-monitor](https://github.com/mswdev/orca-fleet-monitor) · [orca-review-board](https://github.com/ahang008/orca-review-board) · [orca-council](https://github.com/VukanCekic/orca-council) · [orchestra-auto](https://github.com/whutlichao/orchestra-auto) · [orcestrationmaxxing](https://github.com/dperhar/orcestrationmaxxing) · [orca-advanced-orquestration](https://github.com/bentoneto7/orca-advanced-orquestration) · [orca-docker](https://github.com/talayolabs/orca-docker) · [orca-workflow-skills](https://github.com/stablyai/orca-workflow-skills) · [orca-community-plugins](https://github.com/stablyai/orca-community-plugins)

**本机实测（2026-12-07，Orca CLI v1.4.294）**
`orca automations trigger-options --json` → 31 个事件触发器（slack 3 / github 22 / linear 4 / gmail 1 / calendar 1）；`orca bot --help` → 19 个子命令（create / list / chats / chats open / reply / connectors / import sources|read|plan|done / tools add|rm|connect / google-setup show|start|step|need-user|set|answer|done|fail / composio setup|events）。

---

*本文为公开资料汇总与二次核实，不代表 Stably AI 官方立场。标注 🟡🟠🔴 的内容请自行复核；标注 🟢 的内容均附命令、数字或 issue 编号，可沿链接回溯。*

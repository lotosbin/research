# Orca 全网真实使用案例集

> 采集时间：2026-12-07 ｜ 对应 Orca **v1.4.294**（采集当日最新 release，本机 CLI 同版本）
> 对象：[stablyai/orca](https://github.com/stablyai/orca)（MIT · 创建 2026-03-17）
> 方法：GitHub issue / discussion 一手叙述 + 个人博客全文 + 中文平台实测文 + B 站视频简介 + 社区衍生仓库源码与 README；**每条都标注证据等级与可验证 URL**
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

### A5. 用 3 台电脑 + 手机，靠一个「母会话」当总控 🟠

来源：[HN 50411694](https://news.ycombinator.com/item?id=50411694)，meetingthrower。

> "remote in across **3 computers and phone**… one master session always kept alive, spin out other full sessions from that"

模式值得记：**不追求每个设备平等，而是保留一个永不关闭的主会话，其它会话都从它派生**。这样上下文、凭据、worktree 位置都在一处，不怕某台机器掉线。

### A6. 「sleep the worktree」——内存不够时的土办法 🟠

来源：[HN 49234738](https://news.ycombinator.com/item?id=49234738)，BlueOrigin50。

> "sleep the worktree" 关掉终端和 Agent 省 RAM，之后 unhide 再点进去，**所有 agent 都恢复**

配合下面的「资源」章节看：Orca 在 48GB 机器上能吃到 13–14GB，这条土办法是有实际价值的。

### A7. 内置浏览器批注：选中元素 → 写意见 → 回灌 Agent 🟠

来源：同一条 HN 线程，vulture916。

> "select an object(s), write a comment and send it back to the agent"

这印证了官方 Design Mode 的真实用法：**不是截图给人看，是把 DOM + 计算样式 + 源码行号打包成附件送进终端**。

### A8. 用 2 个 Claude Max + 4 个 Codex 账号摊平额度 🟢

来源：[issue #20512](https://github.com/stablyai/orca/issues/20512)。

一个 host 上注册 **2 个 Claude Max 订阅 + 4 个 Codex 账号**。这是社区应对「并行烧额度」最直接的解法：**账号级并行**，而不是模型级。

配套的还有 [`baroned1707/orca-claude-accounts`](https://github.com/baroned1707/orca-claude-accounts)（14★）——专门管多 Claude 账号切换的插件。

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

### B3. 「一个 AI 不超过一波的 35%」——反单点依赖规则 🟢

来源：[bentoneto7/orca-advanced-orquestration](https://github.com/bentoneto7/orca-advanced-orquestration)。

规则简单粗暴：**任何单个 AI 的产出不得超过一波工作的 ~35%**，逼着你把任务拆给多个 worker。目的是避免「一个 Agent 挂了整条线就断」。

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

他还主动承认了 Orca 的一个语义边界（维护者在讨论里确认）：

> 投递是 **at-least-once**，不保证 exactly-once effects。官方修了一版（commit `ecf1a65`），但「重复执行」这件事需要你的流程自己幂等。

### B7. 三态验收：COMPLETED / FAILED / UNVERIFIED 🟢

来源：[discussion #17239](https://github.com/stablyai/orca/discussions/17239)（"Native orchestration API for plugins"，2026-08-29）里 soul-sol 的评论。他自己说「每天跑 worker 池，这件事搞错过四次」。

原话（照抄，因为措辞本身就是规格）：

> - **COMPLETED** — the work is durably confirmed.
> - **FAILED** — it provably did not happen. Safe to retry.
> - **UNVERIFIED** — it may have happened; the host could not judge. **Never auto-retried or auto-settled.**

他给的两条失败路径：

> "Collapsing UNVERIFIED into FAILED is what fires side effects twice. Collapsing it into COMPLETED is w[orse]…"

> 这是分布式系统里经典的「两将军问题」在 Agent 编排上的投影。Orca 的投递语义是 **at-least-once**（#29082 维护者已确认），所以**判定权必须留在你手里**，只有三态才能既不复跑又不误合并。
>
> 官方 `change-handoff` skill 最后一句是同一件事的另一种写法：
> **"Do not claim a check passed unless its command completed successfully in the current worktree."**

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

### 6.2 协调者被自己的通知刷屏，80–90% 的回合不是人触发的 🟢

来源：[issue #24447](https://github.com/stablyai/orca/issues/24447)（Laro，1.4.217）与 [issue #26767](https://github.com/stablyai/orca/issues/26767)（Pilseniro，Windows）。

- #24447：协调者不断被 "You have N orchestration messages. Run `orca orchestration check`…" 粘进输入框，**打断人的输入焦点**；
- #26767 更量化：**一次长 Run 里，协调者约 80–90% 的回合由自动通知触发**，而且 nudge 对 `status` / `heartbeat` 也触发、还重复。

他最终自己在后台跑：

```bash
orca orchestration check --wait --types question,escalation,worker_done
```

> 推论：**心跳和状态消息不应该唤醒协调者**。「只对需要决策的消息唤醒」是自建编排的第一条优化。

### 6.3 开 Structured Chats 后编排直接废掉 🟢

来源：同上 #24447。

开启结构化 Chat 后，agent 在 Structured Chat tab 里**没有 terminal handle**，协调者执行命令直接报：`no_active_sender_terminal`。

同一位用户还记录了：Chat UI 消息乱序丢失、浏览器/computer use 会让 composer 丢焦点（他最后改用 Playwright 自己驱动）。

> 这条至今（12-07）仍是原生 Chat 与编排之间的结构冲突：**要结构化 UI，就得放弃一部分 CLI 语义**。

### 6.4 续活之后，两个 worker 同时写一个 worktree 🟢

来源：[issue #46424](https://github.com/stablyai/orca/issues/46424)。

controller 的「续活 / 复活」逻辑把一个本该结束的 worker 拉起来，结果**两个 worker 指向同一个 worktree**，互相覆盖。

配套的还有 [issue #50721](https://github.com/stablyai/orca/issues/50721)：**死信 28 小时后复活**——一条早该丢弃的消息把整条流程唤醒。

> 自建编排必须自己维护「worker 身份 ↔ worktree」的一对一不变量，别指望框架兜底。

### 6.5 点一下 Update，过夜的 worktree 全没了 🟢

来源：[issue #56504](https://github.com/stablyai/orca/issues/56504)，atannus，2026-12-04，Windows。

过夜编排多个 worktree，点 Orca 的 Update 重启后**只剩一个 worktree，其余 "simply gone"**。

> 操作建议：**升级前先 `orca worktree list --json` 存档**。分支还在 git 里，但 Orca 侧的元数据（评论、状态、标签布局）会丢。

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

### 6.7 长会话里 macOS 客户端内存一路涨到把机器吃光 🟢

来源：[issue #45761](https://github.com/stablyai/orca/issues/45761)，michael-hewitt，v1.4.264，2026-11-20。

> 标题就是结论：**"macOS client memory grows over a long session until the Mac runs out; quitting and reopening Orca frees it"**。

另一份观察（社区实测）：重启 3 分钟后 **37 个进程、约 2.8GB resident**。

> 结论：Orca 是 Electron 应用，**基础内存开销不低**，而且**长跑会单调上涨**。8GB 内存机器上跑多 worktree 会很吃力（什么值得买的评测也说「8GB 以下吃力」，安装包 188MB）。

另一个极端案例：[issue #16038](https://github.com/stablyai/orca/issues/16038)，Orca + Oh My Pi 偶发卡死最长约 **20 分钟**，48GB 机器上 Orca 吃到 **13–14GB**；最容易触发的是「Opus 5 控制 4 或 8 个 DeepSeek 4 subagent」的长时间自主编排。

用 A6 的土办法（sleep worktree）或定期 `Quit Completely` 重启控件，是目前最实际的缓解。

### 6.8 AMD 集显驱动：每天 17.6 万个僵尸进程（**不是 Orca 的 bug**）🟢

来源：[issue #28293](https://github.com/stablyai/orca/issues/28293)，YU-YongGeun，2026-10-13。

标题自己就做了归因：

> "Windows: tens of GB of RAM lost to kernel memory while using Orca — **AMD iGPU driver (amdkmdag.sys) leaks every exited process (not an Orca bug)**"

> 放在这里是因为它揭示了一件事：**Orca 是 PTY 密集应用**，每天创建销毁几百上千个进程。显卡/驱动/远程桌面这类环境问题会被这个频率放大成可见的泄漏。如果你在 Windows + AMD 集显上看到内存异常，先查驱动版本，别急着怪 Orca。

### 6.9 Chat 视图丢了最近 10 天的消息 🟢

来源：[issue #44319](https://github.com/stablyai/orca/issues/44319)。

- session 文件 **188MB / 90,531 行 / 27 个 `compact_boundary`**；
- Chat 视图有 **16MB 的 catch-up 上限**，超过就丢。

> 长跑会话必须自己留 transcript。别把 Orca 的 Chat 视图当唯一记录。

### 6.10 恢复一个大会话，一口气吃掉 5 小时额度的 80% 🟢

来源：[issue #40770](https://github.com/stablyai/orca/issues/40770)，vittau，1.4.254 macOS。

恢复 ~400k Opus 5.5 + ~300k Fable 5.2 的会话，**一口气吃掉 Pro 5h 窗口约 80%**，而此前通常 <15%。

> **恢复会话 = 重新灌一遍 context = 全价计费**。这是最容易被忽略的成本陷阱。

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

### 6.12 「worktree 不是沙箱」——被说了三遍的事 🔴→🟢

三个独立来源，指向同一个结论：

1. **官方文档**（`agents/supported.mdx`）：新 agent 默认预填权限绕过参数——Claude `--dangerously-skip-permissions`、Codex `--dangerously-bypass-approvals-and-sandbox`、Gemini/Cursor/Crush/Kimi/... `--yolo`。并明确写：**worktree 是隔离检出，不是安全沙箱**。
2. **[discussion #29584](https://github.com/stablyai/orca/discussions/29584)**：社区提案「Container worktrees」——给每个 worktree 和它的 agent 套一个 Docker/Podman 容器（checkbox + 默认设置，支持 Orca Server）。这个提案本身就是在承认 worktree 不是安全边界。
3. **HN 评论**（[50411694](https://news.ycombinator.com/item?id=50411694) 线程，frogperson）：
   > "Orca looks neat, but also super dangerous. It **runs everything in yolo mode and actively fights staying in any sandbox** you try to put it in."

对应的补救生态：[issue #13665](https://github.com/stablyai/orca/issues/13665) 有人提 `sbx run claude`（Docker Sandbox 替代 `--dangerously-skip-permissions`）；社区已经有 [talayolabs/orca-docker](https://github.com/talayolabs/orca-docker)。

### 6.13 SSH 里的 orca CLI 能操纵宿主机全部终端 🟢（已在 1.4.224 修复）

来源：[issue #23835](https://github.com/stablyai/orca/issues/23835)，paps，Linux；dsfortescue 的加详评论（2026-10-02）。

场景很典型：他们把**高风险 lane 放到一次性云 VM** 当 SSH target，用来隔离 prompt injection。结果发现：

- 在 VM 里跑 `~/.orca-relay/bin/orca host list`，**Mac 被显示成 "this machine"**；
- `orca worktree ps` 列出**全部本地 worktree 与 live pane 预览**；
- 代码路径 `wireUpRemoteOrcaCli → runRemoteOrcaCli` 显示 `terminal create/send`、`automations create` 都跑在 **Mac 的 runtime 上**。

paps 的结论：

> "I think I will have to stay with tmux for the time being."

**v1.4.224 起改为 deny-by-default + 逐 host opt-in**。但这个案例的价值在于它揭示的心智模型：**Orca CLI 的权限边界是「runtime」，不是「机器」**。你把终端放进 VM，不等于把控制面也放进 VM。

### 6.14 用 Orca 接入 Antigravity，Google 账号被停用 🟢

来源：[issue #56870](https://github.com/stablyai/orca/issues/56870)，ldw5821cn，2026-12-04。

Google AI Pro 账号因「Google Antigravity 被以违反 ToS」**暂时停用**。通知原文：

> "If you would like to use a third-party app like Hermes, OpenClaw, or OpenCode, please use a Gemini API key."

> 这不是 Orca 的 bug，是**订阅条款风险**。凡是「用第三方客户端套订阅额度」的组合，都有这一层暴露。

### 6.15 内置 Monaco 只有单文件沙箱语义 🟢

来源：[issue #14872](https://github.com/stablyai/orca/issues/14872)，moishinetzer。

内置编辑器只有**沙箱化的单文件 TS worker**：hover 显示 `any`、跨文件跳转与 Find All References 无效、语义诊断全禁用。

> 结论：**Orca 的编辑器是「看和改」级别，不是 IDE**。要类型信息就跳出去用真 IDE。

### 6.16 in-repo 的 `.worktrees/` 目录：官方列了 6 条反对理由 🟢

来源：[discussion #1010](https://github.com/stablyai/orca/discussions/1010)。

很多人想「把 worktree 都放进仓库里的 `.worktrees/` 好找」，官方明确反对。理由（6 条，核心是）：会污染文件监听、被工具链扫到、被误提交、干扰 `git status` 与索引性能、破坏 `.gitignore` 语义、让 worktree 嵌套在自身检出里产生递归路径问题。

> 实践建议：worktree 放在仓库**外面**（Orca 默认 `~/orca/workspaces/<repo>/<name>`）。

### 6.17 新手最常撞的「配置文件分家」 🟢

来自 #4397（见 A1），但值得单独列：**Claude 读 `CLAUDE.md`，Codex 读 `AGENTS.md`，Orca 不合并它们**。

想「一次写规范、所有 agent 都遵守」，只能自己维护两份，或者在各 agent 的启动参数里指到同一份文件。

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

## 10. 从案例里提炼的 12 条可迁移规则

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

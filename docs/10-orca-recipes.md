# Orca 使用实例集：20 个可复制的打法

> 收集日期：2026-12-07 ｜ 配套《[Orca 使用手册](./09-orca-handbook.md)》
> 每条都标了来源类型：**官方**=厂商文档 ｜ **社区**=一手实测 ｜ **本机实测**=在这台 Mac 上真跑通
> 命令全部基于 Orca CLI v1.4.291 验证

---

## 一、官方五步法（所有实例的地基）

官方把 Orca 的全部用法压缩成一条链：

```
add → worktree → agent → watch → diff → ship
```

下面的实例都是这条链的变体。先记住这五个动作，再看变体。

---

## 二、并行：6 个实例

### 实例 1｜三 Agent 竞速同一任务（官方 recipe）

**场景**：一个说不清的 bug，你也不确定该用什么思路。

**为什么有效**：不同 Agent 犯不同的错。三个都同意的地方大概率对；三个分歧的地方就是你真正没想清的部分。

```bash
# 同一 start-from ref，同一句 prompt，三个不同 Agent
orca worktree create --name fix-bug   --agent claude --prompt "$(cat /tmp/task.md)" --json
orca worktree create --name fix-bug-2 --agent codex  --prompt "$(cat /tmp/task.md)" --json
orca worktree create --name fix-bug-3 --agent cursor --prompt "$(cat /tmp/task.md)" --json
```

**步骤**：
1. 三个 worktree 从同一 ref 分出
2. `Cmd-J` 逐个跳，看侧栏状态点
3. 每个 diff 都读，挑最接近的
4. 对赢家做 **Annotate AI Diff**，攒完一批再 Send
5. commit → push → PR
6. 输的两个一键删（目录 + 分支一起走）

**成本**：三份 `node_modules`，三倍订阅额度。

> 来源：官方 `/docs/recipes/parallel-agents`；社区实践者 Ramón Chancay 用同一 prompt 同时喂 Claude/Codex/Gemini/Grok 四个（[个人博客](https://www.ramonchancay.me/blog/orca-parallel-coding-agent-fleet)）。

---

### 实例 2｜日常三线并行（社区 · 六周实测）

**场景**：一个工程师同时推进多条线。

**三条线**：
1. 修一个 bug
2. 做一次依赖迁移
3. 探索一个「可能直接丢弃」的想法

各自推进互不阻塞。谁 ready 就读 diff → push → 开 PR → 删 worktree。

**原话**（Angélo Lima，IntelliJ/VS Code 老用户，用了六周）：

> Code doesn't come out of any single session faster, but nothing waits for the previous one to finish anymore.

**代价**：每个 worktree 各带一份 `node_modules`。

> 来源：https://angelo-lima.fr/en/orca-ide-agentic-development-en/

---

### 实例 3｜非工程师的 spec → 实现 → review 闭环（社区）

**场景**：不写代码的人用两个 Agent 完成一个功能。

**流程**：
1. **Claude 写实现规格** → 落到 `docs/plans/`
2. **Codex 在独立 worktree 里照规格实现** → 推分支
3. **Claude 回来 review diff** → merge 到 main

**两个关键细节**：
- 用 `git worktree list` 的**第一条输出（= main worktree）当固定汇合点**，两个 Agent 都以它为基准
- 故意把 `CLAUDE.md` 和 `AGENTS.md` 分开写——Claude 读前者，Codex 读后者，等于给两个 Agent 各自的人格设定

> 来源：GitHub issue #4397，维护者回复确认是真实体验叙事。

---

### 实例 4｜Claude 派活给 Codex worker，收件箱回流（社区 · 中文一手）

**场景**：一个人当「人类 review 层」，Claude 当协调者，Codex 当执行者。

**流程**：
1. 工作区 A 让 Claude 写倒计时并**提交**（它自己判断「子工作区从我的提交分出，Codex 才拿得到」）
2. Claude 跑 `orca orchestration worker-start` 开子 worktree、起 Codex
3. 任务书限定：只能改哪个文件、不许 push、不许合并、汇报必须带**分支名 + 提交号 + 改动摘要 + 验证方法**
4. 子 worktree 实际从主分支分出、看不到倒计时 → 靠任务书里「开工前先确认 worktree 含该提交，没有就先 `git merge`」救回来
5. 汇报经 Orca 收件箱回 Claude，再转给人，**合并由人决定**

**教训**：子 worktree 从哪个 ref 分出，不会自动带上父 worktree 的未合并提交。**任务书里必须写清基准。**

> 来源：https://www.woshipm.com/ai/6505993.html

---

### 实例 5｜OMP 当 harness，Orca 只当并行层（社区）

**场景**：你已经有自己的一套 Agent 配置，只想用 Orca 的并行与远程能力。

**两层结构**：
- **Oh My Pi（OMP）当 harness**，按角色配模型：default `deepseek/deepseek-flash:max`、plan `claude-opus-5-5:high`、commit 用本地 `ollama/llama3.2:3b`、reviewer `claude-sonnet-5-5:medium`
- **Orca 只负责并行与入口**：加 repo、建 worktree、起 agent

**任务入口直接用 ticket**：

```bash
orca worktree create --linear-issue ABC-123 --name fix-race-condition --json
```

**最爱的功能**是 relay：扫码后手机上能看终端输出、发指令、开新活。

> 来源：https://james-carr.org/posts/2026-09-30-current-agentic-development-environment-orca-oh-my-pi/

---

### 实例 6｜一屏一项目（多显示器 / macOS Spaces）

**场景**：两个完全无关的项目，不想来回切。

**做法**：每个显示器放一套完整上下文（浏览器 + DB 客户端 + inspector + Orca 各自一套）。单屏笔记本用 macOS Spaces 时同理：**1 个 space = 1 个项目**。

**折中方案**：任务 / 自动化 / 收件箱留在主窗口，副窗口只挂项目。

> 来源：GitHub issue #6074（同主题合并帖 #8377，49 条评论）。

---

## 三、审查：3 个实例

### 实例 7｜逐行评审循环（官方 recipe）

**这是 Orca 最被低估的循环。**

1. 打开 worktree 的 diff
2. 每个 hunk 问三句：**这个改动必要吗？最小吗？跟文件其它部分一致吗？**
3. 用 **Annotate AI Diff** 留评论——**写完整句子**，别写「这里不对」
4. 整个 diff 过完，点 **Send to agent** → Orca 把**所有评论组成一个带行号锚点的 prompt**
5. 看 Agent 改（状态点转黄 = 等你，绿 = 干活）
6. 评论**仍钉在原处**，Resolve 掉已修的，剩下的补 follow-up
7. 重复到干净，commit

**为什么必须批量**：逐条发送会让 Agent 来回摆动；批量让它一轮思考、一轮修订。

> 来源：官方 `/docs/recipes/review-ai-diff`、`/docs/review/annotate-ai-diff`

---

### 实例 8｜diff 里点一行，让 Agent 自己修 CI

**场景**：PR 的 CI 挂了。

**做法**：在 PR 视图里点 **Fix broken checks**——Orca 把失败的 check 名和链接直接交给 Agent。

同理，PR 的内联 review 评论也可以**回到 Agent**，不用你手动复制。

> 来源：官方 `/docs/review/github`

---

### 实例 9｜行级归属审计（谁写的这行）

**场景**：AI 改了一大片，你想知道哪些行是 AI 写的、哪些是人写的。

**做法**：`/docs/review/attribution` 提供**行级 AI/人类来源归属**，可聚焦只看 AI 改动。

---

## 四、浏览器与 Design Mode：3 个实例

### 实例 10｜点元素改样式（官方 recipe，被评测者称为「会为它装 app」的功能）

**场景**：页面上有个按钮 padding 不对。

1. 开 worktree 自带 browser pane，导航到出问题的页面
2. 开 **Design Mode**（`D` 键或工具栏 Annotate）
3. **点那个按钮**
4. 元素带着 **HTML + 邻居片段 + 计算后 CSS + 裁剪截图 + sourcemap 的源文件行号** 一起进 Agent 聊天
5. 补一句：「这个 padding 太挤，跟上面对齐」
6. Agent 改源码 → 热重载
7. **再点一次验收**

**为什么快**：不用截图、不用翻 DOM、不用复制选择器。Agent 拿到的就是人类 reviewer 想要的上下文。

> 来源：官方 `/docs/recipes/design-mode-fix`；bokvi 评测称这是他「唯一会为它装这个 app」的功能。

---

### 实例 11｜多元素意见攒一批再发

**场景**：一个页面上有 5 处要改。

**做法**：annotation tray 里先攒 5 条备注（每条可带粘贴图片），悬浮可 Edit 改评论或意图，最后一次性 Send。

- **Send / Copy 默认只给每条备注的简短摘要**
- 要带完整页面详情，在 Send 菜单选 **Include page details**（Orca 记住该面板的选择）
- **未发送的文字备注在重载或重启后还在**；关闭带未发送备注的标签会先询问
- 桌面 Agent 可在发送前用 `orca tab annotations` 读

> 来源：官方 `/docs/browser/design-mode`

---

### 实例 12｜Agent 用浏览器做端到端验证

**场景**：让 Agent 自己点页面、填表单、截图，验证改动真的生效。

```bash
orca tab create --url http://localhost:3000/checkout --json
# → result.browserPageId

orca snapshot --page <id> --interactive --json
# 只列控件和链接，带 ref（@e1 式）

orca click  --page <id> --ref @e12 --json
orca fill   --page <id> --ref @e15 --value "4242 4242 4242 4242" --json
orca screenshot --page <id> --json
```

**要点**：`snapshot --interactive` 只返回可交互元素，比整页快得多；`--delta` 拿增量。

> 来源：官方 `/docs/browser/overview` + 本机实测

---

## 五、Bot 与自动化：3 个实例

### 实例 13｜Bot 当值班助手，两个纯文本文件当长期记忆（社区 · 中文一手）

**场景**：你想要一个「每天看看哪些改动没合并」的常驻助手。

**做法**：建 Bot「小橙」，身份写：「我是 orca-lab 的值班助手，每天看哪些 worktree 改动没合并，列给小普。」

**本地落地就是一个文件夹**：
- `SOUL.md`：是谁、能改什么、不许干什么（默认「主人没点头前只读 + 汇报」）
- `MEMORY.md`：一行一条事实，带日期
- Orca 生成的说明文件

**效果**：17 秒内正确列出 2 个未合并分支，并写入「小普喜欢用中文短句汇报」。

**副作用（值得记）**：它自己改了 `SOUL.md`，加了工作方法段落。**Bot 的 memory 是可写的，要定期读一遍。**

> 来源：https://www.woshipm.com/ai/6505993.html；官方模板清单 `bots/use-cases`

---

### 实例 14｜8 个可直接交给 Bot 的活（官方）

| 在哪问 | 做什么 | 返回什么 |
|---|---|---|
| Slack | Bug investigation：起 worker 在新 worktree 复现，**写步骤**，修之前先问 | 原因 / 测试结果 / PR |
| Linear | 新 issue 分诊：查复现步骤、查重复、给标签与 owner，**关单前必问** | 分诊结论 |
| CI | 判断 flaky 还是真失败，维护 flaky 清单，周一 9 点发 | 分类报告 |
| 定时 | 工作日 9 点站会：昨天你与 Agent 干了什么 | 站会摘要 |
| PR | review：列风险改动与缺失测试，**带文件和行号**，未经允许不评论到 GitHub | 风险清单 |
| 定时 | 写 release notes：新 / 修 / 改 三组 | 发布说明 |
| 定时 | 文档与代码同步：周三 10 点查已合并 PR 与文档是否还对得上 | 漂移清单 |
| Webhook | 部署后总结（URL 泄露用 Rotate key） | 部署摘要 |

**写 bot 的第一句话必须包含四要素**：When / What / Where to report / What needs you。

> 来源：官方 `/docs/bots/use-cases`

---

### 实例 15｜定时任务：夜间依赖升级 / 每周 triage

```bash
orca automations create \
  --name "每周 Dependabot PR 巡检" \
  --trigger weekly --day 1 --time 09:00 \
  --prompt "检查所有 Dependabot PR，按风险分组，标出会破坏测试的" \
  --provider codex \
  --repo id:<repoId> \
  --precheck "gh pr list --label dependencies --json number | jq -e 'length > 0'" \
  --json
```

**要点**：
- `--precheck` 退出码非 0 就跳过本轮（记 `skipped_precheck`），不会白烧额度
- 先 `--disabled` 建好、验证 prompt 再启用
- `orca automations run <id>` 可手动触发一次

> 来源：官方 `/docs/cli/automations` + 本机实测

---

## 六、远程与移动：3 个实例

### 实例 16｜GPU 机器跑 worktree，笔记本只做编辑与审查（官方 recipe）

**场景**：模型训练 / 大编译 / 需要 GPU。

1. Settings → SSH → Add Target（填 host/user/port/key）→ **Test**
2. 确认远端有 `git`
3. 加 repo 时选 SSH target，或直接打开远端任意文件夹
4. 建 worktree → Orca 在远端跑 `git worktree add`
5. 起 Agent → **跑在远端，不在你笔记本**
6. 本地内联编辑 → Orca 流式同步到远端
7. diff / commit / push 都在本地做

**断线**：笔记本睡眠、Wi-Fi 掉，Agent 在远端继续。Orca 重连并重新 attach，滚屏回放，全屏 TUI 用渲染帧恢复而不是空白。

> 来源：官方 `/docs/recipes/remote-worktrees`、`/docs/ssh`

---

### 实例 17｜手机远程派活（社区共识）

**场景**：11pm Agent 干完了，你不想等到 9am 才知道。

**做法**：桌面配对 → 手机装 Orca → 扫码。之后：
- 看所有 worktree 与 Agent 状态
- 读聊天与终端回滚
- 发简短回复（`continue` / `yes` / 自由文本），可带图
- 跑 Quick Commands
- **Hand over** 一个 workspace 给 Agent（可带目标）
- 收「Agent 完成」推送

**社区原话**：差别就是「11pm Agent 干完」vs「9am 你才知道」。

> 来源：官方 `/docs/mobile`；bokvi 与 James Carr 的实测均点名 relay 是刚需。

---

### 实例 18｜笔记本睡眠后 Agent 继续跑（Remote Orca Server）

**场景**：长任务，但你不想让笔记本整夜开着。

**做法**：
1. 两台机器装 Orca + Tailscale，同一个 tailnet
2. 服务器（可以是 Mac mini）Settings → Remote Orca Servers → **Share this computer** → 选 Another device 与 Tailscale 地址 → **Create link**
3. 客户端 **Add server** 粘链接

之后服务器拥有 project / worktree / terminal / agent 进程，客户端只是 UI。笔记本合盖，Agent 照跑；手机重连同一会话。

**Linux 无头**：

```bash
orca-ide serve --bind <tailscale-ip> --pairing-address <tailscale-ip>
# 自重启
orca-ide serve --supervise
# 装成服务（macOS LaunchAgent / Linux systemd user unit）
orca-ide serve service install
```

> 来源：官方 `/docs/remote-servers`、`/docs/cli/reference`

---

## 七、本机实测：6 段真跑通的命令序列

> 以下全部在 macOS + Orca 1.4.291 上真实执行，输出为实际返回。

### 实测 A｜worktree 隔离是否真的生效

```bash
orca worktree create \
  --name orca-manual-demo \
  --parent-worktree active \
  --agent dsh \
  --surface chat \
  --prompt "用一句话回答：Orca 的 worktree 隔离解决了什么问题？不要展开。" \
  --json
```

返回要点：

```json
{
  "id": "ff2761da-…::/Users/liubinbin/orca/workspaces/research/orca-manual-demo",
  "branch": "refs/heads/lotosbin/orca-manual-demo",
  "baseRef": "refs/remotes/origin/main",
  "parentWorktreeId": "ff2761da-…::/Users/liubinbin/orca/workspaces/research/调研https-orca.dev",
  "createdWithAgent": "dsh",
  "workspaceStatus": "in-progress"
}
```

**结论**：独立目录 + 独立分支 + 父子血缘全部生效。

---

### 实测 B｜读 Agent 回复（注意 flag）

```bash
# 错：Unknown flag --session-id for command: agent read
# 对：
orca agent read --id 52361b96-3285-4fcf-a8a3-339a6a581915 --json
```

返回：

```json
{
  "orcaSessionId": "52361b96-3285-4fcf-a8a3-339a6a581915",
  "kind": "chat", "agent": "dsh", "state": "working",
  "entries": [
    { "kind": "message", "role": "user", "text": "用一句话回答：…" },
    { "kind": "tool", "name": "skill", "state": "completed" },
    { "kind": "tool", "name": "bash",  "state": "completed" }
  ]
}
```

**Agent 的实际回答**：

> Orca 的 worktree 隔离解决的是「多个 Agent 在同一个仓库上并行作业时互相踩脚」——每个 Agent 拿到自己独立的 Git worktree 代码检出，物理上不共享同一份工作目录，从而让并行开发成为可能（但它只隔离代码，不隔离端口、数据库、凭据，合并冲突仍留给人和队列）。

---

### 实测 C｜给 worktree 写状态备注

```bash
orca worktree set --worktree active \
  --comment "手册实测进行中：已验证 worktree create + dsh chat 启动" \
  --workspace-status in-progress --json
```

**成功写入**，且返回里能看到 `childWorktreeIds` 双向关系：

```json
{
  "comment": "手册实测进行中：…",
  "workspaceStatus": "in-progress",
  "childWorktreeIds": ["ff2761da-…::/Users/liubinbin/orca/workspaces/research/orca-manual-demo"]
}
```

> **注意**：这条命令**只改 Orca 元数据，不动 git**。这是「Agent 向人汇报进度」的标准协议——官方推荐的 checkpoint 模式。

---

### 实测 D｜终端句柄与读取

```bash
orca terminal list --json
```

```json
[
  { "handle": "term_500ac17f-d563-4a3c-9419-19beadb4e8f4", "title": "..ttps-orca.dev" },
  { "handle": "term_5c0c33eb-4421-4b99-8807-4a99fca018d4", "title": "..a-manual-demo" }
]
```

handle 格式 `term_<uuid>`。读取：

```bash
orca terminal read --terminal term_5c0c33eb-… --json
# → { "ok": true, "lines": [...] }
```

> **坑**：`orca worktree current --json` 顶层返回的 `id` 是**命令响应 id**，不是 worktree 信息。取详情用 `orca worktree show` 或 `worktree ps`。

---

### 实测 E｜建一个禁用态 automation（先验证再启用）

```bash
orca automations create \
  --name "手册示例-每日巡检" \
  --trigger weekdays --time 09:00 \
  --prompt "列出昨天合并的 PR" \
  --provider codex \
  --repo "id:ff2761da-019f-4692-851a-68f4126ba787" \
  --disabled --json
```

返回 automation id `da6f67b0-53f8-4a95-940e-b3314d60a04a`，带完整 `runContext`：

```json
{
  "name": "手册示例-每日巡检",
  "agentId": "codex",
  "runContext": {
    "kind": "workspace-run",
    "projectId": "github:lotosbin/research",
    "hostId": "local",
    "path": "/Volumes/StorageMacMini/liubinbin/lotosbin/research"
  },
  "sourceContext": {
    "kind": "task-source", "provider": "github",
    "providerIdentity": { "provider": "github", "owner": "lotosbin", "repo": "research" }
  }
}
```

**`--disabled` 是安全建法**：创建后不自动跑，验证 prompt 后再 `orca automations edit` 启用。

---

### 实测 F｜桌面控制（Computer Use）权限自检

```bash
orca computer permissions --json
```

```json
{
  "platform": "darwin",
  "helperAppPath": "/Applications/Orca.app/Contents/Resources/Orca Computer Use.app",
  "permissions": { "accessibility": "granted", "screenshots": "granted" },
  "nextStep": null
}
```

```bash
orca computer capabilities --json
```

```json
{
  "provider": "orca-computer-use-macos",
  "providerVersion": "1.0.0",
  "protocolVersion": 1,
  "supports": {
    "apps": { "list": true, "bundleIds": true, "pids": true, "launch": true },
    "input": { "background": true },
    "actions": { "setValue": true, "hotkey": true, "pressKey": true,
                 "typeText": true, "pasteText": true, "drag": true }
  }
}
```

**结论**：`input.background: true` 意味着可以**不抢前台焦点**操作其他 App。这是「没有 CLI 也没有 API 时的最后手段」。

---

## 八、反模式：这些用法会咬你

| 反模式 | 为什么错 | 正确做法 |
|---|---|---|
| 逐条发送 diff 评论 | Agent 来回摆动，命中率低 | 攒完一批，一次 **Send to agent** |
| 让两个 Agent 在**同一个** worktree 里干活 | 它们会互相覆盖文件 | 一个 worktree 一个 Agent |
| 任务书不写基准 ref | 子 worktree 可能看不到父级的未合并提交 | 任务书第一行写清 `base / branch / 必须先 merge` |
| 长活挂在 Chat 模式 | Chat 计费口径约 1.5×，恢复还可能吃掉 80% 额度 | 长活切终端 tab |
| 跑长任务时点更新 | 有报告更新后过夜编排的 worktree 全没了 | 长任务期间锁版本 |
| 靠 worktree 当安全边界 | 只隔离文件，不隔离端口/数据库/凭据/网络 | 默认开 Manual 权限；真隔离用 VM/容器 |
| 留着几十个已合并的 worktree | 拖慢跳转面板、白占磁盘 | 合并即删（一键连分支一起删） |
| 给 Bot 开放全部工具却不读 `SOUL.md` | Bot 会自己改记忆文件 | 定期读 `SOUL.md` / `MEMORY.md` |

---

## 九、社区共识（值得抄的判断）

**大家都说好用的**
- worktree 隔离确实解决「两个 Agent 抢同一个文件」
- **「它让并行变便宜，但没让并行免费」**
- 手机上派活是真需求
- Linux 上少见地能跑好（HN 原话：「First tool that actually works well on Linux.」）
- 并排看不同厂商的 diff 是它唯一不可替代的点——Cursor 3 / Claude Code 桌面版都只跑自家 Agent
- Design Mode 是「会为它装 app」的功能
- 免费 + MIT + 三平台（vs Conductor 仅 macOS、Pro $50/月；Superset 是 ELv2）

**质疑**
- Electron 重（~250MB DMG，空闲 400–800MB RAM）
- 发版太快，团队版本容易不一致
- **真正的瓶颈是 review，不是并行**：五个 Agent 产出五个 diff，总得有人读
- 上下文不互通：同 worktree 内不同 Agent 看不到彼此的对话；跨 worktree 完全隔离
- 默认全权 + 早期远端 CLI 越权，有人直接卸了回 tmux + neovim
- 单 Agent 用户用不上
- 编辑器没有 LSP

---

## 十、参考

- 官方 recipes：`/docs/recipes/parallel-agents`、`/review-ai-diff`、`/design-mode-fix`、`/jump-worktrees`、`/remote-worktrees`
- 社区：GitHub issue #4397 / #6074 / #38224 / #22652 / #23835、woshipm 中文实测、angelo-lima.fr、james-carr.org、ramonchancay.me、bokvi.com
- 配套手册：[docs/09-orca-handbook.md](./09-orca-handbook.md)

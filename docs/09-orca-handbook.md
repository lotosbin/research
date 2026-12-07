# Orca 使用手册：从装好到跑通多 Agent 并行

> 手册版本：2026-12-07 ｜ 写作时对应 **v1.4.291**，当日已升至 **v1.4.294**（本机实测）
> 对象：[orca.dev](https://orca.dev/)（Stably AI 出品，MIT 开源，背靠 Y Combinator）
> 方法：官方 72 篇文档（`https://orca.dev/docs`，正文源 `docs/site/content/docs/**/*.mdx`）+ 本机真机实测（macOS，Orca CLI，DeepSeek Harness / Claude Code 已装）
> 配套：[实例集 recipes](./10-orca-recipes.md) ｜ [真实案例集](./11-orca-real-cases.md) ｜ 速查页 HTML（`orca-handbook/index.html`）｜ [前期调研](./08-orca-agent-ide.md)

---

## 0. 三分钟读懂

Orca 是一个**桌面 App**，它把「跑编码 Agent」这件事从「开一个终端」升级为「管理一群各自在独立代码检出里干活的 Agent」。

它给你四样东西，缺一样这套流程就散：

| 你需要的 | Orca 给的 | 没有它会怎样 |
|---|---|---|
| 并行但不互相踩脚 | 每个 Agent 一个 **git worktree**（独立目录 + 独立分支） | 两个 Agent 改同一个文件，互相基于坏状态继续 |
| 知道谁在干什么 | 侧栏 **状态点**（转圈=干活、琥珀问号=等你、绿点=完成、红点=卡住） | 开一堆终端逐个 `cd` 进去看 |
| 审查产出 | **diff viewer + Annotate AI Diff**（行内评论批量回灌） | 复制粘贴 diff 到聊天框，Agent 来回摆动 |
| 反向驱动 | **Orca CLI**（`orca` 命令） | Agent 只能被驱动，不能自己开 worktree、自己派活 |

官方把整件事压缩成一句话：

```
add → worktree → agent → watch → diff → ship
```

这就是 Orca 的全部。剩下的功能都是围绕这六步的加速器。

---

## 1. 安装与第一次跑通

### 1.1 安装

```bash
# macOS（推荐，Homebrew 跟踪 stable 通道）
brew install --cask stablyai/orca/orca
```

> **坑**：必须写全名。直接 `brew install orca` 装到的是 Plotly 出的**同名无关软件**。

其它平台：GitHub Releases 下 `.dmg`（Apple Silicon / Intel）、`orca-windows-setup.exe`（x64 / ARM64）、Linux 的 `.AppImage` / `.deb` / `.rpm`。

**Linux 特别注意**：命令行工具叫 **`orca-ide`**，不叫 `orca`——因为 GNOME 的屏幕阅读器已经占了 `/usr/bin/orca`。

### 1.2 注册 CLI（关键一步）

Orca 的 CLI 随桌面 App 分发，需要先注册：

**Settings → General → Orca CLI → 注册**

验证：

```bash
orca status --json
```

正常返回（本机实测）：

```json
{
  "app": { "running": true, "pid": 614 },
  "runtime": { "state": "ready" },
  "runtimeId": "e2b3f126-e443-4d2a-b207-6a0c897b8c8c"
}
```

`runtime.state=ready` 才能用命令。若返回 `runtime_unavailable`，通常是瞬时状态，等几秒重试；`runtime_access_denied` 是沙箱拦了连接，需要提权。

### 1.3 加仓库

侧栏 **+ Add Repo** → 选本地仓库。Orca 读取 git 状态，把默认分支（通常是 `origin/main`）记为这个 repo 的 **base ref**。

之后每次建 worktree，默认从这个 base ref 分叉。

### 1.4 建第一个 worktree 并起 Agent

点 repo 名旁的 **+**，或者用 CLI：

```bash
orca worktree create \
  --name fix-login \
  --agent claude \
  --prompt "登录页在 Safari 上点了没反应，先复现再修" \
  --json
```

要点：
- **任务名留空**，Orca 会用海洋生物命名（`otter`、`narwhal`…），设置里可改前缀
- `--agent` 省略就用**默认 Agent**（Settings → Agents 里配）
- 创建是**后台进行**的：对话框立刻关掉，`git fetch` + `git worktree add` 在后台跑，侧栏出现进度行，失败可 Retry

### 1.5 观察与跳转

- 侧栏状态点：转圈 / 琥珀问号 / 绿点 / 红点
- **`Cmd-J`（macOS）/ `Ctrl-Shift-J`（Win/Linux）** 打开跳转面板，输入任务名片段回车跳过去
- 每个 worktree **保留自己的 pane 布局**，跳回来还是原样

### 1.6 审查、提交、清理

- 打开 worktree 的 diff（对比 start-from ref）
- **Annotate AI Diff**：悬浮行 → gutter 出现 `+` → 写整句反馈 → 攒完点 **Send to agent** 批量回灌
- commit / push / 开 PR
- 输掉的 worktree **一键删除**（目录和分支一起删）

---

## 2. 核心心智模型

### 2.1 worktree 是 Orca 的第一公民

一个 Orca worktree = 一个独立目录 + 一个独立分支 + 一个独立 Agent 终端。

```
repo (base ref: origin/main)
├── worktree A: fix-login   → branch lotosbin/fix-login   → Claude Code
├── worktree B: add-tests   → branch lotosbin/add-tests   → Codex
└── worktree C: try-refactor→ branch lotosbin/try-refactor→ Cursor CLI
```

关键规则：

| 规则 | 说明 |
|---|---|
| 删除 worktree 会**连分支一起删** | 有确认弹窗；git 删不掉时保留条目并提供 **Force Delete** |
| 支持**父子血缘** | `--parent-worktree active` 让子 worktree 记录父级，`childWorktreeIds` 双向可查 |
| 自己用 `git worktree add` 建的算 **external** | 需在 Non-Orca worktrees 里只 Show 才可见 |
| 本地 base 分支落后远端时可 **Sync** | 先存备份分支再移到远端 tip，Undo 可回退（浅克隆 / SSH workspace 不支持） |
| start-from 可选 | base ref / 本地分支 / 提交 SHA / 远端分支 |

**gitignored 内容怎么带进新 worktree**，三套机制：

1. **Settings → Repository → Worktree Shared Paths**（全局，APFS clone-copy 或符号链接）
2. **`orca.yaml` 的 `worktree.sharedDirectories`**（项目级，**追加**不是替换；目录必须已存在且被 gitignore）
3. **仓库根 `.worktreeinclude`**（**复制**而非链接，适合 `.env` / `.vscode/settings.json`；只支持字面路径，不支持 glob）

### 2.2 Agent session 有生命周期

一个 agent session = **一个 worktree + 一个终端 + 一个 CLI Agent 进程**。

| 指示符 | 含义 |
|---|---|
| 转圈 | working |
| 琥珀问号 | 等你（权限 / 提问），侧栏 Needs You 计数同符号 |
| 翠绿勾 / 点 | done / quiet active |
| 红点 | blocked / interrupted / failed |
| 灰点 | idle |
| 无指示 | 普通 shell，不是识别到的 agent CLI |

状态靠终端的 **OSC 标题序列 + agent hooks** 检测。hooks 可在 **Settings → Agents → Agent status hooks** 开合（CLI：`orca agent hooks status|on|off --json`）。

### 2.3 会话会恢复，但 agent 进程不一定

关 Orca 窗口**不会杀 agent**——后台守护进程持有 PTY，下次启动 warm-reattach 同一批进程。

但**整机级事件会杀死一切**：重启、OS 更新、内核 panic、硬断电。此时布局和滚动回来，agent 进程没了，在任一标签重跑即可。

想干净收工：**Quit Completely**（等价于 Settings → Terminal → Manage Sessions → Kill all sessions）。

---

## 3. 界面地图

| 区域 | 是什么 | 快捷键 |
|---|---|---|
| 侧栏 worktree 列表 | 按 project 分组，带状态点、搜索、过滤 | `Cmd-J` 跳转 |
| Tab / Pane / Split | 一个 worktree 内可任意分割，布局独立保存 | `Cmd-\` 分割等 |
| Diff viewer | 对 start-from ref 的内置 diff | `F7` / `Shift-F7` 跳改动 |
| 内置浏览器 | 每个 worktree 一个真实 Chromium | `Cmd-Option-B` 右侧开 |
| Agents feed | 跨所有 worktree 的 Agent 事件流 | 侧栏 Agents 入口 |
| Bots | Slack / Linear / GitHub 接活的常驻 Agent | 侧栏 Bots |
| Source Control | 暂存、提交、推送、开 PR、冲突解决 | — |

---

## 4. 并行策略：三种打法

### 4.1 同一任务多 Agent 竞速（最容易见效）

```bash
# 三个 worktree，同一个 start-from，同一句 prompt
orca worktree create --name fix-bug   --agent claude --prompt "$(cat task.md)" --json
orca worktree create --name fix-bug-2 --agent codex  --prompt "$(cat task.md)" --json
orca worktree create --name fix-bug-3 --agent cursor --prompt "$(cat task.md)" --json
```

然后 `Cmd-J` 逐个看 diff，挑赢家 **Annotate AI Diff** 细化，`commit → push → PR`，另两个一键删。

官方给的理由值得抄下来：

> Different agents make different mistakes. Where three agents agree, the answer is probably right. Where they split, you've found the hard part.

**成本提醒**：每个 worktree 各带一份 `node_modules`；三个 Agent 同时跑，订阅额度是三倍消耗。

### 4.2 不同任务并行（日常主力）

一个人同时推进三条线：修 bug、做依赖迁移、探索一个「可能直接丢弃」的想法。互不阻塞，谁 ready 就读 diff → push → PR → 删 worktree。

### 4.3 Coordinator / Worker 编排（进阶）

主 Agent 拆任务，派给多个 worker，自己整合验收。见第 6 节。

---

## 5. 审查：Annotate AI Diff 是核心

这是 Orca 最被低估的功能，也是最容易用错的地方。

### 5.1 留评论

1. 打开 worktree 的 diff
2. 悬浮某行 → gutter 出现 **+**
3. 拖选相邻行，或 **Shift** 扩选 → 多行评论
4. 点 `+`（或光标在行上按 `c`）→ 写反馈，**支持 markdown**
5. `Enter` 保存，`Shift-Enter` 换行，`Esc` 取消

评论**钉在确切行上，随编辑移动**。

### 5.2 批量发送（关键）

**逐条发送是错的。** 逐条会让 Agent 来回摆动；批量让反馈连贯——一轮思考、一轮修订。

审完整个 diff，点顶部 **Send to agent**，Orca 把所有评论组成**单个带行号锚点的 prompt**，弹出 **Send notes to** 菜单选 Agent。

> **默认未绑定快捷键**。去 Settings → Shortcuts 绑一个（编辑器聚焦时也生效），这是性价比最高的一个自定义。

### 5.3 验证闭环

Agent 改完后，评论**仍钉在原处**，可以直接对照验证修复。点 **Resolve** 折叠线程；**未解决的评论会进入下一次 Send 的批次**。

### 5.4 diff viewer 的实用开关

| 功能 | 位置 |
|---|---|
| combined diff（staged + unstaged + untracked） | 默认视图 |
| 图片 diff（并排 / swipe / onion-skin） | 图片文件自动 |
| HTML 预览 | 工作树中仍存在的 HTML 段落旁「眼睛」图标 |
| merge 冲突三路视图 + 内联解决 | 冲突时自动 |
| 折叠未改动区域 | diff editor actions 菜单（默认关） |
| 空白字符显示、Word Wrap | 工具栏 / Settings → General |
| 跳到下/上一个改动 | `F7` / `Shift-F7` |

---

## 6. CLI：让 Agent 反向驱动环境

这是 Orca 跟「IDE + Agent 面板」最本质的区别：**Agent 能自己开 worktree、自己起别的 Agent、自己派活。**

先拿版本匹配的指南（**这一步别跳过**）：

```bash
orca skills get orca-cli                        # 主指南
orca skills get orca-cli --reference references/browser.md   # 子参考
```

### 6.1 命令组总览

`orca agent-context --json` 返回 **429 条命令 / schema v1**。主要命令组：

| 组 | 条数 | 用途 |
|---|---|---|
| `orchestration` | 32 | Run / Task / Dispatch / 消息 / 决策门 |
| `plugin` | 30 | 插件开发与管理 |
| `linear` / `jira` | 30 / 21 | 议题系统集成 |
| `bot` | 24 | Bot 管理与 Slack/Google 连接器 |
| `emulator` / `computer` | 16 / 16 | 安卓模拟器 / 桌面电脑操作 |
| `tab` | 14 | 内置浏览器标签 |
| `agent` | 12 | Agent 会话启动、读取、发送、等待 |
| `terminal` | 11 | 终端读写、分割、等待 |
| `environment` | 11 | 配对远端环境 |
| `automations` | 10 | 定时 / 事件任务 |
| `worktree` / `repo` / `project` | 8 / 8 / 7 | 工作区管理 |
| 其余 | — | google/gmail/drive/calendar、storage、skills、serve、sheets、set、mouse、docs、artifacts、reference、account、workspace、speech、pair、intercept、host、file、cookie、auth，以及浏览器单条命令 |

### 6.2 最常用的十条

```bash
# 1. 建 worktree 并起 Agent
orca worktree create --name X --agent codex --prompt "..." --json

# 2. 在已有 worktree 里新起一个 Agent
orca agent launch --agent codex --worktree id:<repoId>::<path> --prompt "..."

# 3. 列出所有 Agent 会话
orca agent list --json

# 4. 读某个会话（注意是 --id，不是 --session-id）
orca agent read --id <orcaSessionId> --json

# 5. 给会话发消息并等它答完
orca agent send --id <orcaSessionId> --prompt "..." --json
orca agent wait <request-id> --timeout 300 --json

# 6. 给 worktree 写状态备注（人机协作的关键协议）
orca worktree set --worktree active --comment "复现了；正在验证凭据链修复" --workspace-status in-progress --json

# 7. 当前 worktree 详情
orca worktree show --worktree active --json

# 8. 终端读写
orca terminal list --json
orca terminal read --terminal term_<uuid> --json
orca terminal send --terminal term_<uuid> --text "npm test" --json
orca terminal wait --terminal term_<uuid> --for tui-idle --json

# 9. 内置浏览器
orca tab create --url https://example.com --json     # → result.browserPageId
orca snapshot --page <id> --interactive --json        # 交互元素 + ref
orca click --page <id> --ref @e12 --json

# 10. 全文搜索 Agent 会话（需在 Settings 开启）
orca search "关键词" --json
```

### 6.3 选择器语法（到处都用）

| 选择器 | 含义 |
|---|---|
| `active` / `current` | 当前 shell 所在的 Orca worktree |
| `id:<repoId>::<绝对路径>` | 精确指定，脚本里推荐这种 |
| `name:<名称>` / `path:<路径>` / `branch:<分支>` | 按名/路径/分支 |
| `issue:<number>` / `identity:<key>` / `folder:<id>` | 按 issue / 身份 / 文件夹工作区 |
| `--host local` / `--host ssh:<target-id>` / `--environment <name>` | 选机器 |

### 6.4 真实踩坑（本机实测）

| 现象 | 原因 | 正确做法 |
|---|---|---|
| `agent read --session-id X` 报 `Unknown flag` | 该命令的 flag 是 `--id` | 用 `--id`；报错里会给 `validFlags`，照抄 |
| `worktree current --json` 返回的 `id` 看起来像空的 worktree | 顶层 `id` 是**命令响应 id**，不是 worktree | 用 `worktree show` 或 `worktree ps` 取详情 |
| `worktree set` 以为会改 git | 它只改 **Orca 元数据**（comment / workspaceStatus / 未读 / 显示名） | git 操作走 Source Control 或 `git` |
| `orchestration send --body` 多行出错 | 禁用 heredoc | 用 `--body-file <path>` |
| 填密码被 `ps` 看到 | `--value` 进 argv | 用 `--value-stdin` |
| `worktree rm --worktree active` 被拒 | 删除必须给**明确**的 workspace，`active`/`current` 不被接受 | 用 `id:<repoId>::<绝对路径>` |
| `worktree rm` 报 `?? node_modules/...` 删不掉 | setup hooks 装了依赖，目录里有未跟踪文件 | 确认无误后加 `--force`（会丢弃未提交与未跟踪文件）|

---

## 7. 编排：Coordinator / Worker

> 编排是**实验特性**，需在 Settings → Experimental 打开。

老命令 `orca orchestration run` / `run-stop` / `coordinator-start|stop` **已退役，无效果**。

### 7.1 五个概念

| 概念 | 是什么 |
|---|---|
| **Run** | 一次编排的命名空间 + 协调者收件箱 |
| **Task** | 状态：`pending` / `ready` / `dispatched` / `completed` / `failed` / `blocked` |
| **Dispatch** | 一次尝试；`worker_done` 的生命周期权威 |
| **Message** | `status` / `dispatch` / `worker_done` / `escalation` / `question` / `heartbeat` |
| **Decision gate** | 阻塞任务的决策门，等人拍板 |

### 7.2 标准循环

```bash
orca orchestration run-create --objective "把结账页的税计算修对" --json
orca orchestration task-create --spec "改 tax-rules.ts，补 EU 促销码用例" --task-title "修税" --json
orca orchestration worker-start --task <taskId> --worktree new-child --agent codex --setup run --json
orca orchestration worker-show <dispatchId> --json
orca orchestration worker-read <dispatchId> --json
```

Worker 完成**必须**发 `worker_done`：

```bash
orca orchestration send --type worker_done --outcome succeeded \
  --task-id <id> --dispatch-id <id> --body-file /tmp/report.md --json
```

> `outcome: failed` **只表示没做完**；结果质量差仍算 `succeeded`——质量判定留给人。

### 7.3 消息组地址

`@all` `@idle` `@claude` `@codex` `@opencode` `@gemini` `@droid` `@grok` `@cursor` `@worktree:<id>`

> `worker_done` **不能**用组地址。

### 7.4 跨机

`orca host list` 里 `kind: environment` 的才是配对服务器。用 `--on <机器名>` 选机器，配合 `--repo id:<repoId>` 与 `--worktree new-top-level|new-child`。

### 7.5 踩坑

- `worker-start --agent claude` 可能起出空 task（PTY readiness 轮询约 4.5s 超时，bracketed paste 被丢）。**规避：规格写进文件，`--spec` 只传一行指向它；发现屏幕没任务就 `terminal send` 重发。**
- 协调者被反复注入「You have N orchestration messages…」抢焦点。**规避：常驻 `orca orchestration check --wait --types worker_done,escalation,question --timeout-ms 900000 --json`**。

---

## 8. 浏览器与 Design Mode

### 8.1 每个 worktree 一个浏览器

真实 Chromium，标签按 worktree 作用域。切 worktree 恢复标签和滚动位置。

- `Cmd-T` 新标签、`Cmd-Shift-T` 重开
- `Cmd-F` 页内查找
- 地址栏输入非 URL → 走默认搜索引擎；前缀 `?` 强制搜索
- 右键重载有 **Hard Reload**（绕缓存，调前端时有用）
- `⋯ → Open browser devtools`
- **Memory Saver**：默认 4 小时无视图后释放页面（Settings → Browser 可调）

### 8.2 Design Mode：指针 → 代码

1. 浏览器工具栏点 **Annotate**（或按 `D`）
2. 点页面上出问题的元素
3. Orca 把这个元素的 **HTML + 计算后 CSS + 裁剪截图 + sourcemap 源文件/行号** 作为一个附件送进 Agent 终端
4. 你补一句自然语言：「这个 padding 太挤，跟上面对齐」
5. Agent 改源码 → 热重载 → 再点一次验收

**多元素意见**可以先攒在 annotation tray 里一次性发。未发送的备注在重载或重启后还在。

### 8.3 Profile 隔离

Settings → Browser → Profiles 建独立身份（各 profile 独立 cookie / localStorage / cache）。适合「Agent 需要登录态」「复现会话相关 bug」「模拟多用户」。

- **Google cookies 不会被导入**——需要在 Orca 里直接登录 Google
- 每个 profile 有**独立 vault**，用 OS 安全存储加密
- 项目级 profile 选择 > 应用级；显式 `orca tab create --profile` > 两者

### 8.4 CLI 自动化循环

```
goto → snapshot → click/fill → screenshot
```

```bash
orca tab create --url https://example.com --json
# → result.browserPageId
orca snapshot --page <id> --interactive --json      # 只列控件和链接，带 ref(@e1)
orca click --page <id> --ref @e3 --json
orca exec --page <id> --command "read" --json       # 整页转 Markdown
```

恢复码：`browser_no_tab` / `browser_stale_ref` / `browser_element_not_interactable` / `browser_tab_not_found` / `browser_dialog_open(ed)` / `browser_focus_guard_unavailable` / `browser_host_unavailable`。

---

## 9. Automations：定时与事件

```bash
orca automations create \
  --name "每日巡检" \
  --trigger weekdays --time 09:00 \
  --prompt "列出昨天合并的 PR 和需要我 review 的" \
  --provider codex \
  --repo id:<repoId> \
  --json
```

- 触发：`hourly` / `daily` / `weekdays` / `weekly` / `<cron>` / `<RRULE>`
- RRULE **只支持** `FREQ=HOURLY|DAILY|WEEKLY`、`BYDAY`（仅 weekly）、`BYHOUR`（daily/weekly）、`BYMINUTE`；`INTERVAL` / `COUNT` 被拒
- `--precheck <cmd>` 退出码非 0 则跳过本轮，记 `skipped_precheck`
- `--reuse-session` 复用上次终端
- `--once --by <time>` 一次性
- 事件触发用 `--on "<source>.<event>"`（可重复）

管理：`orca automations list / show / edit / remove / run / runs / cancel-run`

---

## 10. Bots：从 Slack / Linear / GitHub 接活

**每个 bot 有名字、目的、memory、automations，住在某台电脑的一个文件夹里。**

### 10.1 创建

侧栏 **Bots → + → New bot**（从零或从 24 个模板）。

- 填名字、头像
- 「Who it is and what it does」一句话写职责
- **选它跑在哪台电脑、用哪个 Agent**——bot 固定停在那台机器

### 10.2 给第一个任务

Bot 会问候并问先做什么。用真实任务回答：

> Every morning, summarize what changed in acme/web and what needs my review.
> When CI fails on a pull request, tell me if it's flaky or real.

它会先做一小步并展示结果，然后写下职责。之后每次聊天都从同一起点开始。

### 10.3 核心哲学

> **It reports first, then acts.**

需要人拍板的进 **Needs you**；等 CI / 审查 / 部署的显示 **Waiting** 并给原因。

### 10.4 改代码时 Bot 交给 worker

worker 是跑在**全新 workspace（一个 git worktree）**里的 Agent 会话——改动不污染你的 checkout，它的 PR 回到 bot。

### 10.5 连接器

| 连接器 | 怎么找它 | 以谁的身份 | 走哪 |
|---|---|---|---|
| Slack | `@bot-name` 或私信 | Bot 自己（独立 Slack app） | Orca Cloud |
| GitHub | 在 issue / PR 里 @ 它 | 回复用 Orca app；其它工作用你账号 | Orca Cloud |
| Linear | `@Orca` 或加 `bot:` 标签 | 回复用 Orca app；其它用你 | Orca Cloud |
| Google | 不能找它，但能监听新邮件/日程 | 你（Gmail/Calendar/Drive/Docs/Sheets） | 你电脑直连 |
| Webhook | 任何工具调它的 URL | 无身份，只启动 automation | Orca Cloud |

### 10.6 8 个已验证用例

Slack 里修 bug、Linear 新 issue 分诊、盯 CI 失败、工作日站会汇总、PR review、写 release notes、文档与代码同步、响应 webhook。

---

## 11. 远程：三种跑法

| 模式 | 谁拥有 runtime | 断开后 | 适合 |
|---|---|---|---|
| **Local** | 你的桌面 | agent 继续（守护进程持 PTY） | 日常编码 |
| **SSH target** | 远端主机跑 agent 和 git worktree，编辑器/diff/UI 在本地 | agent 在主机继续，笔记本重连 | 已有仓库/工具/凭据的远程机 |
| **Remote Orca Server** | 服务器拥有 project / worktree / terminal / agent 进程，客户端只是 UI | 完整会话状态留在服务器 | 笔记本睡眠后继续、手机重连、自动化在稳定主机跑 |
| **per-workspace VM** | 每 worktree 一个一次性 VM/沙箱（BYO 云账号） | 随 VM 生命周期 | 强隔离需求 |

### 11.1 SSH

Settings → SSH → Add Target → 填 host/user/port/key → **Test** → Save。

首次连接会在主机上**自动安装自管服务**（Node 版本错或缺构建工具不再阻塞）。远端必须有 `git`。

SSH worktree 可配合 VS Code / Cursor / Zed 的 Remote SSH。

### 11.2 Remote Orca Server

最简路径：两台机器都装 Orca + Tailscale → 服务器 Settings → Remote Orca Servers → Share this computer → Create link → 客户端 Add server 粘链接。

Linux 无头：

```bash
orca-ide serve --bind <tailscale-ip> --pairing-address <tailscale-ip>
```

### 11.3 手机

iOS App Store / Google Play 装 **Orca**。桌面开配对流程拿配对码 → 手机 **Pair** 粘贴。

能做的：看所有 worktree 与 agent 状态、读聊天与终端回滚、发简短回复、跑 Quick Commands、看 Source Control 并提交、新建 workspace、把 workspace **Hand over** 给 agent、收推送通知。

---

## 12. 配置：让环境可复现

### 12.1 `orca.yaml`（仓库根）

```yaml
scripts:
  setup: pnpm install
  archive: ./scripts/cleanup.sh
setupAgentStartupPolicy: start-immediately   # 或 wait-for-setup
defaultTabs:
  - title: dev
    command: pnpm dev
    color: blue
worktree:
  sharedDirectories:
    - node_modules
environmentRecipes: []
```

**任何重复键或非法 YAML 会整体拒绝该文件。** 限制：整文件 256KiB、每字符串字段 64KiB、`defaultTabs` 256 条、`environmentRecipes` 256 条、`sharedDirectories` 取前 100 条。

配置来源：`setup` / `defaultTabs` 读**新 worktree** 的 orca.yaml；`sharedDirectories` 与 `.worktreeinclude` 读**主 checkout**。

### 12.2 MCP 服务器

Settings → MCP servers，**每台 host 一份清单**。加一次，该 host 上所有新 Agent 会话都能用；不用在每个 Agent 里重配。

- 目录一键加（GitHub / Linear / Sentry / Vercel / Notion…）
- 自定义：URL、启动命令、`mcpServers` 块、`claude mcp add …` / `codex mcp add …` 行都能粘
- **登录一次**：Orca 自己登录，所有 Agent 共用
- 「In your agents」列出各 Agent 自己配置里的服务器，可 **Move to Orca**（保留备份）

```bash
orca mcp list --json
```

### 12.3 密钥与环境变量

**Project Settings → Secrets & environment。**

关键设计：**每次终端 / Agent / hook / bot 启动时，Orca 在执行主机上解析并直接注入子进程环境——绝不把密钥值写到磁盘 `.env` 文件。**

三种密钥来源：

| 来源 | 机制 | 值存哪 |
|---|---|---|
| Value (This device) | 启动前从本地 vault 内存解密（OS keychain / Electron safeStorage） | 本机，绝不写 orca.yaml、不同步 |
| AWS Secrets Manager | 用已登录的本地 `aws` CLI 跑 `aws secretsmanager get-secret-value` | 不存 Orca |
| 1Password | 用已登录的本地 `op` 跑 `op read --no-newline op://vault/item/field` | 不存 Orca |

外部查找带 **3.5 秒 spawn 超时**，离线或慢 CLI 不阻塞终端启动。头部 **Check** 可逐主机端到端验证，每条显示 Ready / Failed 并附确切错误。

### 12.4 Hooks 与 memory

- **per-repo hooks**：Orca 读每个仓库的 `.claude/` 和 `.codex/` 配置，已有 hooks 照常跑
- **worktree setup hooks**：Settings → Repository → Hooks，worktree 创建后自动跑（`pnpm install` / `direnv allow` / 恢复 `.env`）
- **memory 文件**：`CLAUDE.md`（Claude）和 `AGENTS.md`（Codex）**Orca 不碰**，只在文件树里正常展示
- **status hooks**：Orca 管理的 hooks，负责把 working / waiting / done 报进 UI。端点写在磁盘（`{userData}/agent-hooks/endpoint.env`），重启后仍可达

### 12.5 Skills

```bash
npx skills add https://github.com/stablyai/orca --skill orca-cli --global
orca skills list
orca skills get orca-cli
orca skills get orca-cli --reference references/browser.md
```

8 个官方技能：`orca-cli`、`orchestration`、`orca-computer-use`、`orca-linear`、`orca-emulator`、`orca-emulator-android`、`orca-per-workspace-env`、`orca-plugin-authoring`。

**Orca 自己更新技能**（无需 npx/git/node/网络）：只改写「未改动的副本」；你改过的会报 "You've changed this copy" 并可 Replace（先备份到 `~/.agents/.orca-skill-backups/`）。

无头环境：`orca skills install --all` / `orca skills update --all`。

---

## 13. 安全：必须知道的三件事

### 13.1 默认是「权限绕过」模式

新启动的 Agent 默认预填各家的绕过参数：

| Agent | 默认参数 |
|---|---|
| Claude Code | `--dangerously-skip-permissions` |
| Codex | `--dangerously-bypass-approvals-and-sandbox` |
| Gemini / Cursor / Crush / Kimi / Muse / Rovo / Hermes / Copilot / Command Code | `--yolo` |
| ZCode | `--mode yolo` |

**worktree 是隔离检出，不是安全沙箱。** 它隔离文件，不隔离端口、数据库、凭据、网络。

要改：**Settings → Agents → Agent Permissions → Manual**。已自定义过参数/环境的 Agent 不受全局开关影响。

### 13.2 远端 CLI 曾经全权

SSH / 沙箱里的 `orca` CLI 曾能列举并操纵客户端本机及其他 host 的全部终端（维护者确认是 intended）。v1.4.224 起改为 **deny-by-default** + 逐 host 在 Settings → SSH Hosts → Advanced Connection opt-in。

### 13.3 第三方账号有封号风险

用 Orca 驱动 Google Antigravity 曾导致 Google AI Pro 账号被以违反 ToS 停用。该账号体系下不要这样做，改用 Gemini API key。

---

## 14. 已知限制（别踩）

| 限制 | 说明 |
|---|---|
| **内置编辑器没有 LSP** | Monaco 不是 VS Code，无 hover 类型、无跨文件跳转。重度重构用「Open in」丢给 Cursor/Zed/VS Code |
| **Chat 模式比终端多吃额度** | 同一 workload 约 1.5×（Chat 走 `--input-format stream-json`，计费口径不同）。长活优先终端 |
| **恢复长会话很贵** | Chat 恢复会把整段历史重过一遍，可能一次吃掉 5 小时额度的 ~80% |
| **Electron 体积重** | ~250MB DMG，4–8 个 agent 时空闲 RAM 400–800MB |
| **发版极快** | 两个月内从 1.4.28x 到 1.4.29x，团队版本容易不一致 |
| **文档滞后** | 官网 changelog 落后 GitHub Releases；部分功能说明与实测不符 |
| **上下文不互通** | 同一 worktree 内 Codex 能看到文件但不知道 Claude 的对话；跨 worktree 完全隔离；只有 Bot 有持久 memory |
| **更新可能丢 worktree** | 有报告过夜编排的 worktree 更新后全没了。跑长任务期间别点更新 |
| **并行不免费** | 真正的瓶颈是 review，不是并行。五个 Agent 产出五个 diff，总得有人读 |

---

## 15. 一天怎么用（推荐节奏）

**早上**
```bash
orca status --json              # 确认运行时活着
orca agent list --json          # 昨晚跑完的会话在哪
```
扫一眼 Agents feed，处理 Needs You。

**开工**
- 新任务 → 建 worktree（`Cmd-J` 跳转用起来）
- 硬任务 → 三 Agent 竞速
- 审查 → Annotate AI Diff，**攒完一批再发**

**收工**
- 合并的 worktree 立刻删（留着只会拖慢跳转面板）
- 长任务交给 Bot / Automation 过夜
- 真要走人：`Quit Completely`

---

## 16. 术语表

| 术语 | 含义 |
|---|---|
| **ADE** | Agent Development Environment，Orca 自我定位的品类 |
| **worktree** | git worktree，独立目录 + 独立分支；Orca 的第一公民 |
| **base ref** | repo 的默认分叉点，通常 `origin/main` |
| **start-from ref** | 某个 worktree 的实际分叉点，可比 base ref 更细 |
| **external worktree** | 自己用 `git worktree add` 建的，Orca 需手动 Show |
| **Run** | 一次编排的命名空间 + 协调者收件箱 |
| **Dispatch** | 一次 worker 尝试，`worker_done` 的生命周期权威 |
| **Decision gate** | 阻塞任务的决策门，等人拍板 |
| **Annotate AI Diff** | 行内评论 + 批量回灌的审查循环 |
| **Design Mode** | 点页面元素 → HTML/CSS/截图/源文件行号进 Agent |
| **Connector** | Bot 与 Slack/GitHub/Linear/Google/Webhook 的连接 |
| **Needs you** | Bot 需要人拍板的收件箱 |
| **Quick Commands** | 保存的终端命令与 Agent prompt 预设 |

---

## 17. 参考

- 官网：https://orca.dev
- 文档：https://orca.dev/docs（每页干净 Markdown：`https://orca.dev/docs/raw/<path>`）
- 全量索引：https://orca.dev/docs/llms.txt
- Changelog：https://orca.dev/changelog ｜ GitHub Releases：https://github.com/stablyai/orca/releases
- 仓库：https://github.com/stablyai/orca（MIT）
- Discord：https://discord.gg/fzjDKHxv8Q
- 插件市场：https://github.com/stablyai/orca-plugins

> 本手册无官方中文版可参考——`orca.dev/docs/zh` 返回 404，仓库也无 `zh/` 目录。术语译名由本手册自定，见第 16 节。

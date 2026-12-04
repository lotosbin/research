# Rex 调研：持久化终端、多端接管与 Agent 自动化平台

> 调研日期：2026-12-04
>
> 调研对象：Superlogical 的终端产品 Rex
>
> 调研方法：逐页核对官方文档镜像；同时复核已有隐私/快捷键/事件/Lua 笔记及部署产物；只使用抓取日期为 2026-12-04 的官方文档与本地交付材料
>
> 方法边界：未安装或运行客户端与 server，不做 GUI、网络延迟、持久化可靠性或性能基准实测；macOS 15+ 与 iOS 18+ 为任务口径，38 篇抓取文档中未明文给出该版本要求

## 一句话结论

**Rex 是一个“server 保存状态、client 接管视图、Lua/CLI/API 编排操作”的持久化终端平台，不是普通终端模拟器的简单替代品。**

Rex 把 session、window、block 之上的状态交给 server 管理，使 App、iOS、Windows Alpha 或 CLI 可以断线重连；又用 OSC 7501 与 OSC 7577 两套协议，让程序主动报告状态并在可信规则允许时恢复。对单机终端而言，它可能过重；对多机远程、长任务、Coding Agent 和基础设施操作而言，CLI、Lua、82 个 API 方法与 31 个事件构成了比 tmux/SSH 更完整的控制面。

## 三句话总结

| 维度 | 结论 |
| --- | --- |
| 运行模型 | **Server 是状态与进程所有者，client 只是附着视图**；server 无 App 连接时仍运行 shell 和程序，并保留屏幕与历史 |
| 自动化模型 | **CLI + Lua + Server API 是同一控制面**；112 个 CLI 命令、82 个 API 方法、35 个 `rex.*` Lua 条目、31 个事件组成配置、脚本、远程控制与观测接口 |
| 使用边界 | Rex 免费，适合多设备、多主机、长任务与 Agent；共享/登录模式、明文端点与恢复规则都涉及权限或信任，需要按最小暴露原则部署 |

## 1. Rex 是什么

Rex 是 Superlogical 的新型终端产品。官网给出的基本描述是：它以 libghostty 为核心，把原生终端 App 与强大的 multiplexer 合在一起。

团队是 Ghostty 背后的团队；Rex 直接构建在 libghostty之上，因此终端渲染能力与 Ghostty 同源，差异主要在持久化、分布式连接、自动化和恢复。

| 部分 | 负责内容 | 可用形态 |
| --- | --- | --- |
| **Rex Server** | 启动 shell 和程序；保存终端屏幕、历史与结构；无 App 连接时继续运行 | Mac 内置；Linux / FreeBSD / Windows Server 可装 |
| **Rex Client** | 连接一个或多个 server；展示并操控 session | Rex for Mac、Rex for iOS（iPhone/iPad）、Rex for Windows Alpha、`rex` CLI |

### 1.1 五大能力

| 能力 | 实现含义 |
| --- | --- |
| 重启时不丢内容 | Client 重启时由 server 重建同一状态；Server 重启时恢复 session、window、pane，并按三种分支恢复或重开程序 |
| 程序主动汇报状态 | OSC 7501（Program Status Protocol）让程序报告 idle/working/done/blocked/error/clear |
| 一切可脚本化 | 可用 shell、Lua、Server API、事件流、自定义 action 和远程 client action 自动化 |
| Agent 可直接操作终端 | 内置 Agent Skill 与 hook；Claude Code、Codex、OpenCode、Pi 等可打开 tab、切 pane、读取屏幕并控制 App |
| 配置完全在 Lua | 一个 `init.lua` 管键位、序列、模式、自定义 action、resume rule、host 与设置覆盖 |

### 1.2 Server 与 Client 的关系

```text
Mac / iPhone / iPad / Windows / CLI
          │ Unix socket / SSH / Tailscale / HTTP
          ▼
Rex Server
  ├─ Session / Window / Block 状态
  ├─ Shell 与子进程
  ├─ Scrollback 与 terminal state
  ├─ Configuration 与 keymap
  ├─ Lua actions 与事件
  └─ OSC 7501 / OSC 7577 协议处理
          │
          ▼
终端程序与 Agent
```

| 规则 | 说明 |
| --- | --- |
| 可同时连多个 server | 机器本地 Unix socket、SSH、Tailscale 都可以作为客户端入口 |
| Client 切换不改变 server 状态 | 关闭 App、换设备后重新打开，找到的仍是原 session |
| Server 负责持久进程 | 没有 App 时，session 中的 terminal 与程序仍可继续运行 |
| CLI 与 App 都是 client | 脚本与 Agent 的执行依据是 server API，不等同于本地终端进程 |

## 2. 平台与安装矩阵

| 平台 | 角色 | 系统要求或状态 | 安装特点 |
| --- | --- | --- | --- |
| Rex for macOS | Client + Local Server | macOS 15+（任务口径；抓取文档未明文） | Mac 本地 server 经 Unix socket通信；更新检查不能关闭 |
| Rex for iOS | iPhone/iPad Client | iOS 18+（任务口径；抓取文档未明文） | 不检查更新；崩溃与诊断受 Apple 设置控制 |
| Windows Alpha | Personal Server + Windows Client（Alpha） | Windows 10 1809+；x86-64 SSE4.2 或 ARM64 | 只支持 personal server；需 `rex server install` 建服务或用户启动项 |
| Linux | Server only | glibc ≥2.26，或 musl Alpine ≥3.21；systemd 或 OpenRC；部分发行版使用 binary | 安装脚本可加软件源；包提供 systemd/OpenRC 及登录服务配置 |
| FreeBSD | Server only | FreeBSD ≥14.0 | 安装到 `/usr/local`；官方 pkg 源与账号/PAM 配置完整 |
| Linux Client | 尚未提供 | — | 官方文档明确：正在开发，当前不可用 |

| 项目 | 数量或要求 |
| --- | --- |
| 官方文档页 | 38 篇镜像；其中 37 篇来自 `urls.txt`，另加 `what-is-rex.md` |
| Rex 定价 | 免费；Windows alpha 面向申请测试者 |

### 2.1 macOS 与 iOS

| 平台 | 结论 |
| --- | --- |
| macOS | 直接运行本地 server；App 可以同时连接本地与远程 server |
| iPhone/iPad | 可连接已配置 server；远程控制需在设置中开启 |
| Client 发现方式 | 不主动扫描局域网；只连接你添加或配置的 host |
| GUI 设置规模 | Mac 138 项；iOS 46 项；动作分别为 231 与 123 |

### 2.2 Linux

| 项目 | 内容 |
| --- | --- |
| 安装脚本 | `curl -fsSL https://pkgs.superlogical.com/rex/install.sh | sh -s -- --channel stable|preview|snapshot --tarball --dry-run` |
| 架构 | x86-64（SSE4.2）或 ARM64 |
| glibc 分支 | glibc ≥2.26，如 Ubuntu 18.04、Debian 10、RHEL 8 起 |
| musl 分支 | Alpine ≥3.21 |
| 包安装方式 | 安装脚本可把 Rex 仓库加到包管理器，使更新随系统更新 |
| 常驻方式 | systemd user/system units 或 `rex server start` |
| terminfo | 安装包提供 `xterm-rex`；可用 `rex terminfo setup` 配置本机 |

### 2.3 FreeBSD

| 项目 | 内容 |
| --- | --- |
| 最低版本 | FreeBSD ≥14.0 |
| 安装位置 | `rex` 位于 `/usr/local/bin/rex` |
| runtime 目录 | `/var/run/rex` |
| state 目录 | `/var/db/rex` |
| 系统账号 | `rex`，UID 729 |
| 启用方式 | `sysrc rex_enable=YES`；可用 `rex_umask=0007`、账号及目录变量限制安装脚本行为 |
| 升级行为 | 官方 pkg 升级不自动重启；升级后需 `service rex restart` |
| 崩溃重启 | FreeBSD 脚手架在停止后约 5 秒尝试重启，只有 `service rex stop` 会永久停用 |

### 2.4 Windows

| 项目 | 内容 |
| --- | --- |
| 最低版本 | Windows 10 1809+ |
| 架构 | x86-64（SSE4.2）或 ARM64 |
| 安装方式 | WinGet、MSI 或 Zip |
| MSI 默认目录 | `%ProgramFiles%\Rex Server` |
| 静默安装示例 | `msiexec /i rex-windows-amd64.msi /qn` |
| 自定义目录 | `INSTALLDIR="D:\Tools\Rex Server"` |
| 装后必须做的事 | 执行 `rex server install`；安装包本身不启动 server，也不安装服务 |
| 卸载顺序 | 卸载前先 `rex server uninstall`，否则服务或启动项会指向已删除文件 |

## 3. 层级模型与资源身份

| 层级 | 含义 | 标识特点 |
| --- | --- | --- |
| **Session** | 一组相关工作；无视图时仍可运行 | 可变 label；不可复用的 full ID |
| **Window** | Session 内的 tab，持有 block 布局 | 可变 label；不可复用的 full ID |
| **Block** | Window 中的一个应用；当前只支持 terminal block | 可变 label；不可复用的 full ID |
| **Client** | 一个连接到 server 的 App、设备或 CLI 进程 | 可变 label；不可复用的 full ID |

示例：`block:01a10d99-0c06-7795-bf67-798ce4c36a33`。

| 规则 | 说明 |
| --- | --- |
| ID 永不改变 | 资源生命周期内不变 |
| ID 永不复用 | 销毁资源后不会再次分配相同 ID |
| Label 可改且可重名 | CLI 目标解析先看完整 ID，再看大小写无关 label |
| 位置可作目标 | Window 按 tab 顺序；列表命令也可打印短 ID |

### 3.1 目标解析顺序

| 优先级 | 匹配方式 | 示例 |
| --- | --- | --- |
| 1 | 完整 ID | `session:01a10cf3-2655-7e48-9b9c-43dd6612bef5` |
| 2 | 大小写无关 label | `build` |
| 3 | 一基位置 | `-w 2` 表示第二个 window |
| 4 | ID 末尾 4–32 位十六进制 | `12bef5` |
| 歧义 | 不操作并退出 3 | 同名会列出所有匹配项 |

| 环境变量 | 值 |
| --- | --- |
| `REX_BLOCK` | 当前终端 block ID |
| `REX_SERVER` | 当前终端所在 server 地址 |
| `REX_CLIENT` | 默认 client；用于跨客户端动作 |
| `REX_BIN_DIR` | Rex 为终端注入的 CLI 所在目录 |

## 4. CLI 全景

官方文档的 `reference_cli.md` 共有 112 个 `### \`命令\``条目，不包含 Global Options 单独计数。

| 分组 | 命令数 | 主要职责 |
| --- | ---: | --- |
| Common Commands | 18 | 新建、列出、运行、分屏、发送、复制、捕获、打开、转发、终止 |
| Layout | 5 | 聚焦、zoom、move、swap、resize |
| Resources | 34 | session/window/block/client 查询与操作 |
| Automation | 7 | events、wait、api、actions 等自动化入口 |
| Server | 27 | server 生命周期、Tailscale、安装/卸载、config、keymap、hosts |
| Other | 21 | completion、terminfo、skill、version 等辅助能力 |
| **合计** | **112** | 見完整参考页 |

### 4.1 常用命令

| 命令 | 用途 |
| --- | --- |
| `rex new [LABEL] [-- COMMAND...]` | 创建带一个 window 和一个 terminal 的新 session |
| `rex ls` | 列出 session |
| `rex run [flags] -- COMMAND...` | 在新 block 或新 window 中运行命令 |
| `rex split [flags] [-- COMMAND...]` | 在已有 block 周围建立分屏 |
| `rex do (ACTION | SCRIPT | -e CODE)` | 运行 action、脚本或内联 Lua |
| `rex send [TEXT]` | 向 terminal 输入文本 |
| `rex send-key KEY...` | 向 terminal 发送快捷键名 |
| `rex capture` | 输出 screen 与 scrollback |
| `rex kill SESSION...` | 销毁 session |
| `rex open URL|FILE...` | 让客户端打开 URL 或文件 |
| `rex cp [-r] SOURCE... DEST` | 在本机与 server 的终端文件系统之间复制 |
| `rex forward` | 建立、本地打开、分享或关闭端口/Unix socket 转发 |

### 4.2 创建与运行标志

| Flag | 含义 |
| --- | --- |
| `-c, --cwd DIR` | 指定初始目录 |
| `--keep-open` | 命令退出后保留终端打开 |
| `--shell SHELL` | 通过指定 shell 启动；`none` 直接启动 COMMAND |
| `--interactive` | 读取 shell 的交互式启动文件 |
| `--env NAME` | 设置 `NAME=VALUE` 或复制当前 shell 的变量；会随终端保存，不适合 secret |
| `--window LABEL` | 给首个 window 命名 |
| `--label TEXT` | 给新 block 命名 |
| `--split DIRECTION` | right / left / above / below |
| `--ratio PCT` | 分屏比例，默认 50 |
| `-b, --block BLOCK` | 指定锚点或目标 block |
| `--focus` | 默认 true；false 可保留现有焦点 |
| `--json` | 输出机器可读创建结果 |
| `--wait` | 等待并返回被运行程序退出码 |

**COMMAND 通过登录 shell 环境启动，但默认不读取交互式配置。**使用 `--interactive` 会读取交互式配置；带 `--shell=none` 则绕过 shell。

### 4.3 Capture 与资源容量

| 项目 | 数值或行为 |
| --- | --- |
| 单终端 Scrollback | 约 64 MiB |
| 换算容量 | 约 100,000 行 80 列纯文本 |
| 宽终端或样式文本 | 实际行数更少 |
| 满容量策略 | 删除最旧行 |
| 输出格式 | `text`、`html`、`vt` |
| 输出尾部 | 总是带换行；可用 `--trim` 去尾部空行、`--unwrap` 合并软换行 |

### 4.4 退出码与等待语义

| Exit status | 含义 |
| --- | --- |
| 0 | 命令成功 |
| 1 | 命令失败或无法判断子进程状态 |
| 2 | 命令行无效 |
| 3 | target 未找到或歧义 |
| 4 | server 不可达 |
| 130 | 命令被中断 |

| 等待情况 | 返回行为 |
| --- | --- |
| `rex wait` | 返回 terminal child 自身退出码 |
| `rex run --wait` / `rex split --wait` | 返回被运行程序退出码，而不是 Rex 自己的状态码 |
| Block 提前关闭且无法判定 | 返回 1 |
| 开始等待时 target 已关闭 | 返回 3 |
| 状态 >255 | 按 mod 256 归一到 shell 状态范围 |

### 4.5 全局选项与环境变量

| 选项 | 默认值或作用 |
| --- | --- |
| `--autostart` | 默认 true；可关闭时由此禁用自动启动 |
| `-C, --client CLIENT` | 指定 client；或用 `REX_CLIENT` |
| `--color WHEN` | `auto` / `always` / `never`；默认 `auto` |
| `-S, --server SERVER` | host label 或地址；带端口的值一律当地址；或用 `REX_SERVER` |
| `--timeout DURATION` | 默认 10s；只约束连接与 API 请求，不约束事件流时长 |
| `-v, --verbose` | 可重复增加 verbose；结合 log level 可诊断问题 |

### 4.6 JSON 与上下文契约

| 命令或模式 | 契约 |
| --- | --- |
| 终端输出 | 若作用于创建或查询资源，常输出带缩进的 JSON |
| 管道输出 | 重定向时常改为单行 JSON，便于 `jq` |
| `rex events --json` | 每行一个完整 JSON event；每个事件处理后立即 flush，适合 NDJSON 管道 |
| `rex api call --json` | 返回机器可读描述或调用结果 |
| `rex split --json` | 包含 `anchor_block_id`、`block_ids[]`、`split_ids[]`、`revision` |
| `rex run --json` | 创建结果中的 block/window/session ID 可供后续使用 |

## 5. Server API

Rex Server API 共 **82 个方法**。

| API 分组 | 方法数 | 典型方法 |
| --- | ---: | --- |
| session | 43 | bootstrap、attach、view、new_window、new_split、resize_pane、zoom_block |
| server | 17 | status、stop、version、pairing.*、tailscale.*、apple.* |
| client | 10 | action、perform、reply、keymap、set_script、undo_close |
| hosts | 3 | list、put、remove |
| block | 3 | close、event、method |
| target | 2 | resolve、complete |
| block_creator | 1 | list |
| data | 1 | connect |
| focus_history | 1 | reverse |
| help | 1 | all |

### 5.1 CLI 入口

| 命令 | 用途 |
| --- | --- |
| `rex api list` | 列出普通方法与 block creator 方法；`-q` 只输出名字 |
| `rex api describe METHOD` | 显示参数、返回、示例与 schema |
| `rex api call METHOD [ARGS]` | 调用方法；ARGS 为一个 JSON 对象 |
| Lua 调用 | `rex.call(method, args)` 或 `rex.session.<method>(args)` |

`ARGS` 可以直接传 JSON、用 `@FILE` 从文件读取、用 `-` 从 stdin读取。Schema 来自所连接 server，永远对应其自身版本。

| 规则 | 说明 |
| --- | --- |
| JSON Schema | 输入与输出都采用 JSON Schema |
| 必填参数 | 按 `required` 校验 |
| 禁止多余字段 | `additionalProperties: false`；拼错参数会报 bad_request |
| 终端场景的 session | 不会自动用当前 session；在终端里使用 `-s "$REX_BLOCK"` 或显式传 session_id |

### 5.2 Session API 的关键特性

| 方法或特性 | 说明 |
| --- | --- |
| `session.bootstrap` | 单次完成接收事件、列 session 和 attach；适合作为新连接第一请求 |
| `event_scope=session` | 接收除 block_event 外的 session/server/生命周期事件 |
| `event_scope=all` | 额外接收 block_event 与 client 事件 |
| `preferred_session_id` | 如果存在则优先 attach，否则选择第一个可用 session |
| `attach_session_ids` | 指定或空列表控制 attach；未知和重复 ID 会被跳过 |
| 事件落后 >8 MiB | server 不跳事件，只关闭连接；客户端应关掉并重新 bootstrap |
| `session.attach_all` | 可同时 attach 多个 session |
| `session.view` | 返回 layout revision；只包含位于指定 window 的 block |

### 5.3 Client API

| 方法 | 输入或行为 |
| --- | --- |
| `client.perform` | 必须提供 client_id 与 action（最大 256 字节）；目标 client 排队执行并回答 |
| timeout | 默认 10000ms，上限 30000ms |
| 错误码 | bad_request/not_found/not_supported/refused/client_unavailable/timeout |
| 完成事件 | 向 `event_scope=all` 的连接发送 `client_performed` |
| `client.reply` | 回复 action 或 prompt 请求 |
| text prompt | 返回 `{"text":"..."}` |
| 选择 prompt | 返回 `{"ids":["..."]}` |
| cancel | 返回 `{"cancelled":true}` |
| Remote Control | App 默认只在设置开启 Remote Control 后接受其他 client 发来的动作 |

### 5.4 其他重要 API

| 方法 | 关键规则 |
| --- | --- |
| `target.resolve` | 完整 ID → label → window position → 4–32 位十六进制后缀 |
| `target.complete` | 提供目标补全候选；scope 与 context 决定搜索范围 |
| `client.keymap` | keymap 分层：defaults → account config → 客户端脚本 → overrides |
| `data.connect` | 需 session_id/block_id/data_ref_id；一次性 ticket；通过 `/api/data` 建 WebSocket |
| subprotocol | `rex.data.terminal.v1` 等；不匹配会 REJECT 0x07 |
| `server.status` | 返回 host_id、config generation/hash、Tailscale 与 pairing；pairing only 对本地 socket 调用可见 |
| Apple privacy/status | 只允许本地 Unix socket/Windows named pipe；其他连接返回 403；最多一次处理 256 个文件；相对路径一律 deny |

## 6. CLI 资源、布局与文件操作

| 资源命令族 | 示例能力 |
| --- | --- |
| `rex session` | new、ls、inspect、rename、move、kill |
| `rex window` | new、ls、inspect、focus、move、rename、close |
| `rex block` | new、ls、inspect、focus、send、send-key、capture、zoom、move、swap、stream、call、rename、close |
| `rex client` | ls、inspect、keymap、undo_close |
| `rex hosts` | list、add、edit、remove、check |
| `rex actions` | 列出 server action、client action 与 block action |

| 操作 | 常见约束 |
| --- | --- |
| `rex block capture` | 使用 block context；支持 text/html/vt 等格式 |
| `rex block stream BLOCK [DATA_REF]` | 用于读取或连接 block 数据流 |
| `rex block call METHOD [ARGS]` | 调用当前 block creator 的方法 |
| `rex forward` | 支持本地端口到远程服务、Unix socket 或 SSH agent 转发 |
| `rex cp` | server 侧绝对或相对路径需按 host 前缀写法区分；`--no-fs` server 不提供文件系统 block |

### 6.1 Hosts

Hosts 文件存在名为“home”的 host 里。

| 规则 | 说明 |
| --- | --- |
| 本机 server | 永远作为内置 host |
| 同名冲突 | 本机 host 优先 |
| 新 host | 加入 home |
| home 不在场 | 改动暂存在本机，称为 held |
| list | FROM/SOURCE 列区分 init.lua、stored、held |
| check | 状态为 reachable / not reachable from here / down |

## 7. Lua 与自定义脚本

Rex 使用 Lua 5.1；标准库一般可用，只有 `io.popen` 与 `os.execute` 明确禁止，应改用 `rex.exec`。

官方 `reference_lua.md` 包含 35 个 `### \`rex.*\``条目。

| Lua 能力 | `rex.*` 入口 |
| --- | --- |
| 键位与模式 | bind、unbind、mode、bindings、modes |
| 自定义动作 | action、invoke、client.queue |
| Session/Block 调用 | session.*、call、block.call |
| 布局 | layout.block、layout.horizontal、layout.vertical |
| 事件与定时器 | on、wait、sleep、stop、after、every |
| hosts 与 server | host、servers、server |
| 配置设置 | set |
| resume 匹配 | match.uuid/id/name/any/under |
| 外部进程 | exec、exec.start |
| JSON 与日志 | json.encode/decode、log |

### 7.1 函数作用域

| 上下文 | 规则 |
| --- | --- |
| Config at load | binding、action、host、set、exec 等可以在加载期声明 |
| Config later | 配置文件加载后只允许绑定函数和部分运行期调用，直接调用 API 要按场景允许 |
| Script at load | script 可定义 action、调用 server API、监听事件 |
| Script later | 事件处理、定时器和脚本运行期可继续调用多数 API |
| 无效组合 | `rex.sleep/wait/stop/after/every/args/session_id/block_id` 在配置顶层不存在 |

### 7.2 进程执行

| 函数 | 行为 |
| --- | --- |
| `rex.exec(argv, opts)` | 不经过 shell；可以设置 cwd、env、clear_env、stdin、timeout、stdout、stderr、text |
| 返回值 | code、signal、stdout、stderr、timed_out、ok |
| `rex.exec.start(argv, opts)` | 异步启动；返回句柄 pid/wait/write/close_stdin/kill/running |
| detach | 默认随启动者结束而停止；`detach=true` 可脱离启动者 |
| Action 限制 | 自定义 action 最多等待命令 30 秒；命令在 action 返回时被停止 |

## 8. 自定义 Action 与 Custom UI

### 8.1 `rex.action`

| 字段 | 要求 |
| --- | --- |
| `name` | 必填；只能小写字母、数字、下划线，不能含点 |
| `title` | 必填；出现在 command palette |
| `run` | 必填；签名 `function(ctx, args)` |
| `description` | 可选，长说明 |
| `category` | 默认 `Actions` |
| `keywords` | 额外搜索词 |
| `args` | JSON Schema 或简易字符串类型；尾随 `?` 表示可选 |
| `repeats` | true 时按键可重复触发 |

`ctx` 包含 `session_id`、`block_id`、`client_id`、`origin` 与 server 上下文。`origin` 可以是 key、palette、api、cli 或 script。

### 8.2 Custom UI

| UI | 能力 |
| --- | --- |
| `rex.ui.input` | 必填 title；可提供 placeholder、value、confirm、timeout |
| timeout | 默认 300 秒，上限 3600 秒 |
| `rex.ui.pick` | 可提供最多 2000 个 item；支持单选或多选 |
| item 字段 | id 必填且唯一；title、subtitle、icon、detail、selected |
| 多选 | `multiple=true`；按原 items 顺序返回 id 列表 |
| 允许自由文本 | `allow_other=true`；返回 `{text=...}`；不能与 multiple 同用 |
| 无回答 | 返回 `nil, reason`；reason 为 cancelled/timeout/no_client/unsupported/busy/failed |

图标白名单包括 `document`、`folder`、`branch`、`terminal`、`code`、`server`、`database`、`package`、`globe`、`link`、`person`、`tag`、`clock`、`star`、`gear`、`plus`。

| 限制 | 说明 |
| --- | --- |
| 可调用位置 | 只允许 action 的 `run` 函数及其直接调用的函数 |
| 禁止位置 | 直接绑定函数、`rex.on`、配置顶层、pcall/xpcall、`rex.invoke`、库回调 |
| 多设备行为 | 所有可显示的 Rex App 都会收到 prompt；第一个回答获胜；任一处取消会取消全部 |
| API 要求 | 提示机制需要 control API revision 17 |

## 9. 配置、键位、序列与模式

配置文件是 `init.lua`。

| 平台 | 默认位置 |
| --- | --- |
| macOS/Linux | `$XDG_CONFIG_HOME/rex/init.lua` 或 `~/.config/rex/init.lua` |
| Windows | `%AppData%\rex\init.lua` |
| 自定义位置 | 环境变量 `REX_CONFIG`；必须在 server 进程环境中设置，因为 server 负责读配置 |

### 9.1 配置生命周期

| 命令或行为 | 说明 |
| --- | --- |
| `rex config check [PATH]` | 加载并报告 path、exists、bindings、removals、modes、actions、settings、resume rules 与错误 |
| 退出码 | 有错误时返回 1 |
| `rex config reload` | 让 server 重新读取 init.lua；失败保留上次成功加载的 binding |
| 不监听文件变化 | 修改文件后不自动生效，必须 reload |
| 远程 reload | server 不接受远程配置 reload |
| Lua 语法错误 | 整个加载失败；错误保留文件名与行号 |
| 加载期 API | 在 config 顶层调用 session API 会 warning，因为没有 client 上下文 |

### 9.2 键位优先级

官方配置文档给出的优先级为：**Client 默认键位 → 配置文件 → App 内设置的快捷键（最高）**。

| 写法 | 含义 |
| --- | --- |
| 修饰符别名 | `cmd`=command/super/meta/win；`ctrl`=control；`alt`=opt/option |
| shift | 单独写；绑定永远按未加 shift 的键匹配 |
| 字符键 | `d`、`1`、`,` |
| 命名键 | `enter`、`escape`、`tab`、`space`、`backspace`、`delete`、left/right 等 |
| 物理键 | `[KeyA]` 使用 W3C KeyboardEvent.code |
| 区别 | `cmd+d` 与 `cmd+[KeyD]` 不同 |

示例：

```lua
rex.bind("cmd+e", "pane.zoom")
rex.bind("shift+cmd+d", "pane.split", { direction = "down" })
rex.unbind("cmd+k")
```

| binding 行为 | 说明 |
| --- | --- |
| 相同 key 替换 | 新绑定赢；跨三层也遵守冲突规则 |
| Lua 函数绑定 | 返回 true 表示已处理；false 或无返回值继续找旧绑定，最后送给终端 |
| 函数绑定限制 | 没有名字，不进 palette，也不能直接由 CLI 调用 |
| `rex.bindings(filter)` | 可按 action 等条件列出绑定；返回 key、mode、action、args、source |

### 9.3 键序列

键序列由 `>`连接，例如 `ctrl+b>c`。

| 规则 | 说明 |
| --- | --- |
| 可长序列 | `ctrl+b>shift+5`、`ctrl+x>ctrl+k>s` |
| 中途取消 | Escape 取消序列 |
| 单键冲突 | 一个键不能既启动序列又直接运行动作，新的绑定胜 |
| 删除序列 | `rex.unbind("ctrl+b>c")`只删这一条 |
| 删除前缀 | `rex.unbind("ctrl+b")`不会自动删以它开头的序列 |
| Lua 函数 | 函数可绑定序列；`ev.prefix` 是前缀键；`ev.keybinding` 是最后一个键 |

### 9.4 键模式

| 项目 | 规则 |
| --- | --- |
| mode 名 | 小写字母、数字、`_`、`-`；不能叫 `root` |
| bind语法 | `rex.bind("resize/left", "pane.resize", {direction="left"})` |
| enter/exit | `client.mode.enter`、`client.mode.exit`、`client.mode.exit_all` |
| once | true 时动作后退出模式 |
| exclusive | true 时只允许模式内绑定；默认未绑定键仍正常工作 |
| nesting | 最后进入的模式优先 |
| Escape | 默认退出模式 |
| unblock | `rex.unbind("resize/left")`会阻塞该键；带 action 名则只删除绑定并不阻塞 |

## 10. 事件与状态流

Rex 一共有 31 个事件：Session 12 / Terminal 11 / Server 8。

| 类别 | Lua 监听方式 | 事件作用域 |
| --- | --- | --- |
| Session | 直接使用 event type，如 `window_created` | 当前 session 的窗口、block、layout 与 client |
| Terminal | `terminal.child_exited` 或 `terminal.bell` 等 | terminal block 报告的状态变化 |
| Server | 直接使用 event type，如 `session_created` | 全 server 的 session、client、host、Tailscale、config 与键图 |

### 10.1 事件公共字段

| 字段 | 含义 |
| --- | --- |
| `ev.type` | terminal event 恒为 `block_event` |
| `ev.session_id` | 事件所属 session；多数 server event 没有 |
| `ev.payload` | 事件自身字段，再包一层 |
| `ev.block_id` | terminal/其他 block event 所属 block |
| `ev.creator_name` | block creator，如 `com.superlogical.terminal` |
| `ev.name` | 去掉 creator 前缀的事件名，如 `bell` |
| `ctx.session_id` / `ctx.block_id` | Lua handler 里可用作 API 调用默认 target |

### 10.2 Session 事件（12）

| Event | 含义 |
| --- | --- |
| `window_created` / `closed` / `label_changed` | window 生命周期与 rename |
| `active_window_changed` | 激活 window 变化 |
| `block_created` / `block_closed` | block 生命周期 |
| `session_label_changed` | session rename |
| `session_view_changed` | layout 的任意变化；携带单调递增 `revision` |
| `client_connected` / `disconnected` / `connection_changed` | client attach 与连接恢复状态 |
| `creator_changed` | session 可创建的 block 类型变化 |

### 10.3 Terminal 事件（11）

| Event | 含义 |
| --- | --- |
| `terminal.child_exited` | terminal 启动的 shell/command 退出；不是 shell 内每条命令都触发 |
| `terminal.pwd_changed` | cwd URL 与 owner；Shell/PWD 需配置上报 |
| `terminal.title_changed` | terminal title 与 owner |
| `terminal.bell` | 收到 bell 字符 |
| `terminal.process_changed` | foreground/ancestors/process 变化 |
| `terminal.desktop_notification` | 程序请求桌面通知 |
| `terminal.progress_report` | progress state/report |
| `terminal.clipboard_written` | 程序写入 clipboard 的文本 |
| `terminal.program_status_changed` | OSC 7501 状态记录变化 |
| `terminal.program_status_removed` | 状态记录被移除 |
| `terminal.program_resume_changed` | OSC 7577 resume record 变化 |

**records 不包含 command**，因为 event 会广播给所有 listener，而 command 可能含 secret；需要读取命令时调用 `program_resume_records` 方法。

### 10.4 Server 事件（8）

| Event | 含义 |
| --- | --- |
| `session_created` / `destroyed` | session 生命周期 |
| `client_joined` / `left` / `changed` | 客户端连接与信息变化 |
| `keymap_changed` | init.lua reload 后配置 generation/hash 变化 |
| `hosts_changed` | host 列表变化 |
| `tailscale_status_changed` | server 的 Tailscale 状态变化 |

### 10.5 CLI 事件流

| 命令 | 作用域 |
| --- | --- |
| `rex events` | session 创建、销毁与全局连接变化 |
| `rex events -s SESSION` | 一个 session 的全部事件，包括 terminal event |
| `rex events --all` | 全部事件，包括 client join/leave/change |
| `rex events --json` | NDJSON；每行一个对象、处理后 flush |

## 11. 恢复机制

Rex 对两类重启都有恢复能力：重启 client 时重新连接 server；重启 server 时恢复 session、window、block 和程序。

### 11.1 Session Restore 三分支

| 分支 | 触发条件 | 处理方式 |
| --- | --- | --- |
| Protocol Resume | 程序实现 OSC 7577，且存在可信规则允许 | 按记录启动原 resume command |
| Detect Rule | 命令行匹配内置或自定义 detect resume rule | 按 rule 重建可恢复命令 |
| Shell fallback | 以上都不可用或被拒绝 | 在退出前的工作目录重开 shell |

### 11.2 Agent 协议支持

| Program | Rex 对接状态 |
| --- | --- |
| Claude Code | 支持；Rex hook 报告 session |
| Codex | 无程序报告；Rex 有内置规则 |
| OpenCode | 无程序报告；Rex 有内置规则 |
| Gemini CLI | 无程序报告；Rex 有内置规则 |
| Copilot CLI | 无程序报告；Rex 有内置规则 |
| Crush | 无程序报告；Rex 有内置规则 |
| Pi | 从 1.6.1 起自行报告 |

### 11.3 内置 Resume Rules

| Rule | Resume command | Flags |
| --- | --- | --- |
| claude | `claude --resume <uuid>` | 44 kept、12 dropped |
| codex | `codex resume <uuid>` | None |
| copilot | `copilot --resume <uuid>` | 57 kept、10 dropped |
| crush | `crush --session <uuid>` | 8 kept、6 dropped |
| gemini | `gemini --resume <uuid>` | 20 kept、8 dropped |
| opencode | `opencode --session <id>` | None |
| pi | `pi --session <uuid>` | None |

规则分三段：

| 部分 | 用途 |
| --- | --- |
| `command` | resume 时应执行的命令前缀与 session/id 占位符 |
| `flags` | 每个 flag 是否保留；避免恢复时携带可能改变任务/权限的参数 |
| `dir` | 限定可以恢复的目录，可单目录或目录列表 |

### 11.4 信任与安全模型

| 规则 | 含义 |
| --- | --- |
| `resume.defaults` | true 时启用内置规则；false 会关闭所有内置规则并警告局部覆盖 |
| `resume.trust.<program>` | false 可关闭；dir 可限制目录 |
| `resume.trust.<program>.flags.<flag>` | false 表示不信任该 flag并丢弃；true 表示保留 |
| Report 不等于可信 | Rex 不盲从 report，而是用保存的报告与规则交叉检查 |
| 可识别进程 | `claude`、绝对路径 `/opt/homebrew/bin/claude`、npm 包裹的 `node /.../claude` 都可能匹配 |
| 沙箱限制 | 非 shell 包装的进程（sandbox）不被信任；Rex 会丢失包装信息 |
| 一次只试一次 | 已尝试恢复的 block 不会在同一次重启后重复尝试 |

### 11.5 可恢复性坑

| 场景 | 影响 |
| --- | --- |
| Claude Code 手动 export 的环境变量 | 新终端从新环境启动，手动 export 的变量会丢失 |
| server root 或 Windows SYSTEM 启动 | resume 功能关闭，避免以特权用户重启任意程序 |
| `--restore=false` | 不恢复也不保存 sessions |
| `rex server stop --discard` | 删除已保存 sessions |
| 更改规则后不能恢复 | 原进程可能被标记为 not_trusted/settings_incomplete 等原因 |

### 11.6 Program Status Protocol（OSC 7501）

| 状态 | 含义 |
| --- | --- |
| idle | 程序空闲，等待下一条指令 |
| working | 正在执行，可携带 progress |
| done | 已完成，结果待用户查看 |
| blocked | 等用户处理；kind 可为 permission/question/auth |
| error | 已失败并停止 |
| clear | 删除该 record 或指定 id 下所有 record |

关键字段包括 `state`、`id`、`kind`、`progress`、`app`、`title`、`msg`；其中 `title` 与 `msg` 是 base64 UTF-8，控制字符不可用。

| 限制 | 数值 |
| --- | --- |
| 整条 OSC 序列 | 4096 字节 |
| msg | 最多 2732 字节编码，解码 2048 字节 |
| title | 最多 256 字节编码，解码 192 字节 |
| app | 32 字节 |
| id | 最多 128 字节、每段 32 字节、最多 8 层 |
| 每 terminal record | 最多 256；至少需支持 64；满容时淘汰最久未更新的 record |

Rex 的展示包括：session picker 指示、tab header spinner、Lua `terminal.program_status_changed`。`done/error` 可在进程退出与 shell prompt 后继续存在。

### 11.7 Program Resume Protocol（OSC 7577）

| 字段 | 要求 |
| --- | --- |
| `pid` | 正整数；可以是所有者 PID，不一定是发送进程 |
| `time` | Unix epoch 秒；发送时间 |
| `mac` | 64 位十六进制 sha256 MAC；必须是最后一个 key |
| `argv` | base64 元素数组；至少一个元素；第一个为 bare name 或绝对路径 |
| `cwd` | 可选；base64 编码绝对路径 |
| `clear` | 值为 `1`；删除匹配 record |
| `need` | terminal 需要实现的功能 key 名列表 |

| 安全机制 | 实现 |
| --- | --- |
| `OSC7577_TOKEN` | 每个 pseudo-terminal 首进程环境独有的随机 token |
| hash | MAC 基于 report 剩余 body 与 token；wrong mac 被忽略 |
| token 长度 | 22–64 个字符，字符集 `[A-Za-z0-9_-]`；建议 CSPRNG |
| 隔离 | 每个 pane 独立 token；nested terminal 不继承父 token；不向其他进程暴露 |
| remote 防护 | 防止从普通输出或远程 host 注入 OSC 触发本地执行 |

## 12. 部署与远程访问

### 12.1 Server 三种模式

| 模式 | 运行账号 | 启动方式 | 生命周期 |
| --- | --- | --- | --- |
| personal | 当前用户 | 任意 Rex 命令可自动拉起；或 `rex server start` 常驻 | 最后一个 session 与 control connection 都结束约 10 秒后停止 |
| shared | 专用 `rex` 账号 | `rex.service`/`rex.socket` 按需启动 | 所有程序以 `rex` 用户运行；适合团队同机共享 |
| login | root 登录服务；实际 target 为登录用户 | `rex-login-server.service`/.socket 接收并派发 | root 负责识别与 PAM 分派；会话以目标账号权限运行 |

| 限制 | 说明 |
| --- | --- |
| shared 与 login 互斥 | 共用 `/run/rex`；启用一方会停另一方 |
| personal 可共存 | personal 可与 shared 或 login 共存 |
| Windows | 无 shared/login、无 socket activation |

### 12.2 Personal Server

| 项目 | 默认值 |
| --- | --- |
| Unix socket | `$XDG_RUNTIME_DIR/rex`，通常 `/run/user/<uid>/rex` |
| FreeBSD socket | `~/.local/state/rex/run` |
| 日志与状态 | `~/.local/state/rex` |
| 共享 home 分目录 | Linux `/etc/machine-id`；FreeBSD `kern.hostuuid` |
| 自动启动开关 | `REX_AUTOSTART=0` 完全禁止 |
| idle 停止 | 最后一个 session 与控制连接关闭约 10 秒后停止 |

| 命令 | 用途 |
| --- | --- |
| `rex server start` | 前台或已运行时常驻；已有 server 时 no-op |
| `rex server status` | 查看 server 状态 |
| `rex server logs --follow` | 实时看日志 |
| `rex server stop` | 停 server，并结束该 server 上所有 session |
| `rex server stop --discard` | 停止并删除已保存 session |

### 12.3 Shared Server

| 项目 | 建议值 |
| --- | --- |
| 系统账号 | `rex`，shell 一般设为 `/bin/bash` |
| socket | `/run/rex/server.sock` |
| state 目录 | `/var/lib/rex` |
| socket mode | 0660 |
| 访问组 | 把需要访问的用户加入 `rex` 组 |

systemd service drop-in 里保留：

```ini
ExecStart=/usr/bin/rex server run --listen /run/rex/server.sock \
  --state-dir /var/lib/rex --socket-mode 0660 --log-format text
```

| 操作 | 正确方式 |
| --- | --- |
| 启用服务 | `systemctl enable --now rex.service` |
| 停服务 | `systemctl stop rex.socket rex.service`；不要只用 `rex server stop` |
| 日志 | `journalctl -u rex.service -f` |
| SocketMode | 使用 0660；不要依赖 0666 |
| systemd | 不支持 `Accept=yes` 模型 |

### 12.4 Login Server

| 项目 | 内容 |
| --- | --- |
| accounts 文件 | `/etc/rex/accounts.jsonc`；FreeBSD `/usr/local/etc/rex/accounts.jsonc` |
| principal 示例 | `tailscale:alice@example.com`、`tailscale:tag:ci`、`tailscale:*`、`peer:1000`、`identified`、`anonymous` |
| `"*"` | 放行任意 UID≥1000；root 必须显式列；anonymous 永不能匹配也不能入 root |
| 默认匹配 | 取最具体 principal；连接身份决定分派哪个账号 |
| PAM | 默认开启；`--pam=false` 改成 shadow 查账户且不创建 PAM login session |
| reload | 修改 accounts 后 `systemctl reload rex-login-server.service`；会关闭已撤权连接，但保留账号 server/session |

### 12.5 Listener 与安全风险

| Endpoint | 适用场景 | 风险或限制 |
| --- | --- | --- |
| Unix socket | 本机 personal/shared | 默认谨慎；socket mode 默认 0600 |
| `ssh://` | SSH 远程 personal/shared | 推荐；用系统 ssh/key/agent/config；识别 SSH 登录用户 |
| built-in Tailscale | embedded tsnet | 作为 tailnet 内独立设备；需要 HTTPS/MagicDNS/Tailscale 账户 |
| Tailnet Serve | shared/login 或 tailnet address | 需要机器已有 tailscaled；识别能力取决于 listener |
| plain HTTP | 完全受控网络或专用 VPN | 非匿名模式必须配身份、强网控；`--allow-anonymous` 极危险 |
| Other VPN | WireGuard、ZeroTier 等 | 与 HTTP 一样只能依赖网络隔离与 `--allow-anonymous` |

| 端点写法 | 说明 |
| --- | --- |
| `tailnet://:7297` | 端口必填；plain HTTP over tailnet |
| `tailnet-serve:///run/rex/serve.sock` | Tailscale Serve 专用；Linux 用这个，不是 `unix://` |
| `http://10.0.0.5:7297` | 指定 VPN 网卡地址监听 |
| `:7297` | 监听所有地址；容易暴露到意外网络，只有受控环境可考虑 |
| 登录地址 | 个人可用 `ssh://alice@host`；host 自动找/启动 alice 的 personal server |

**关键：一条控制连接通常等于该 server 当前账号的完整执行权限。**

### 12.6 Tailscale 与共享

| 项目 | 规则 |
| --- | --- |
| 内置 Tailscale | `rex server start --tailscale`；设备名默认为 `rex` |
| 地址 | `https://rex.<tailnet>.ts.net` |
| 设备名覆盖 | `--tailscale-hostname NAME` |
| tagged device | 需 `--tailscale-advertise-tag tag:NAME` 与 tailnet member 许可 |
| 机器已有 tailscaled | Rex 只经本地 LocalAPI 问用户身份，不由自身建立连接 |
| 共享范围 | 默认只允许设备 owner；`--tailscale-allow-tailnet-members` 放开 tailnet members |
| Serve/address | `--tailnet-allow-identified` 放开可识别 caller |

### 12.7 Listener 默认与失败行为

| 规则 | 说明 |
| --- | --- |
| 默认 | Rex 只监听本机 Unix socket 或 Windows named pipe |
| plain HTTP + anonymous | 每个连接都获得该 server 的完整权限 |
| missing address | `--extra-listen` address 无法监听时，server 整体不启动；不会只退回 Unix socket |
| systemd/FreeBSD | VPN 地址暂不可用时，systemd/FreeBSD 每 5 秒重试，而不是启动不完整 server |
| Windows 限制 | 无 tailnet-serve/login-server endpoint，无 named socket mode |

## 13. 远程与升级细节

### 13.1 SSH

| 项目 | 内容 |
| --- | --- |
| 推荐原因 | 利用已有 SSH key/config；系统看到的是登录用户；无需额外监听网络端口 |
| 地址格式 | `ssh://[USER@]HOST[:PORT][/SOCKET]` |
| 示例 | `rex -S ssh://alice@build.example.com ls` |
| hosts 示例 | `rex hosts add build ssh://alice@build.example.com` |
| Linger | Linux 上用户 logout 会停 socket 与 kill sessions；用 `loginctl enable-linger` 保持 personal server |
| PATH | SSH 运行环境要能找到 `rex`；用户安装位于 `~/.local/bin` 时 Rex 会显式检查 |

### 13.2 Linux 升级

| 安装方式 | 升级方式 |
| --- | --- |
| apt/dnf/zypper/pacman/apk | 使用系统包管理器升级；可配合锁定频道或包版本 |
| install.sh | 支持 `stable|preview|snapshot`；包升级可能自动重启 server |
| Nix | 更新 Superlogical Rex flake；需注意 lingering 与 NixOS 服务互斥 |
| shared server | 升级可能重启 server 并结束所有程序；升级前先停敏感任务 |
| 保留配置 | accounts、PAM、drop-in 与 state 一般保留；升级前确认本地覆盖 |

### 13.3 FreeBSD 升级与发布源

| 项目 | 行为 |
| --- | --- |
| 升级命令 | `pkg upgrade`，或者官方同名包冲突时 `pkg upgrade -r rex rex` |
| 官方 repo | 官方源被标为更高版本时，普通 pkg 检查可能误报旧状态 |
| 重启 | pkg 升级不自动重启服务；执行 `service rex restart` |
| 永停 | `service rex stop` 不会在崩溃后被自动重启 |

### 13.4 Windows 升级与运行

| 项目 | 行为 |
| --- | --- |
| WinGet 源渠道 | `Superlogical.RexServer`、Preview、Snapshot；都带 `--source rex` |
| 升级注意 | 升级前先停止 server，否则可能因为文件占用而报 `Access is denied` |
| 命令示例 | `winget upgrade --id Superlogical.RexServer --source rex` |
| 服务名 | `RexServer-<SID>`，显示为 `Rex Server (PC\alice)` |
| 命名管道 | `\\.\pipe\rex-<SID>`；默认只有账号自身能连接 |
| 防火墙 | 首次监听 TCP 前要允许；点击 Cancel 会留下名为 Rex Server 的 Block 规则 |
| 生命周期 | 由 `rex` 触发约 10 秒 idle-stop；ssh 长连接由 stop；登录启动项随登出；系统服务随关机 |

## 14. Agent 与 Coding Agent 集成

Rex ships with built-in Agent Skill，可以让 Coding Agent 更快地操作终端和客户端。

| 能力 | 示例 |
| --- | --- |
| 布局终端 | 开 tab、右侧 split、缩放 pane |
| 后台启动任务 | 启动 dev server 不抢焦点，并等监听端口出现 |
| 旁跑测试 | 在 split 中执行测试，读取失败信息，再修复 |
| 控制数据库或工具 | 在相邻 pane 运行 SQL、read line 或键入命令 |
| 控制 App | 切换 Mac 的 session、放大字体、恢复布局 |
| 清理 | 关闭 Agent 自己打开的 tab/pane，但保留用户已有资源 |

### 14.1 安装与状态

| 命令 | 用途 |
| --- | --- |
| `rex skill setup` | 自动找已安装 Agent，并安装 skill 与 hook |
| `--agent` | claude/codex/opencode/pi，可重复指定 |
| `--project` | 在项目级位置安装，而不是用户级 |
| `--dry-run` | 只显示将要做什么 |
| `--force` | 覆盖 foreign skill |
| `--session-naming` | 控制 session 命名集成 |
| `--json` | 输出机器可读状态 |
| `rex skill status` | 不修改，只报告 skill/hook 状态 |
| `rex skill remove` | 删除 Rex 安装过的内容，不删除其他 skill 或用户修改 |
| `rex skill show` | 查看当前 skill 内容或状态 |

| 状态词 | 含义 |
| --- | --- |
| current | 已安装且最新 |
| outdated | 更旧或安装内容被改过；setup 会更新 |
| missing | 未安装 |
| foreign | 同名但不是 Rex 安装；除非 force 不覆盖 |
| unreadable | 文件不可读 |
| unsupported | Agent 不支持 hook 等此项 |

### 14.2 Skill 与 Hook 目录

| Agent | Skill 目录 | Hook |
| --- | --- | --- |
| Claude Code | `~/.claude/skills/rex` | `~/.claude/settings.json` |
| Codex | `~/.agents/skills/rex`（找不到 agent 时共享目录） | `~/.codex/hooks.json`，需要 `/hooks`批准 |
| OpenCode | `~/.agents/skills/rex` | 不支持 hook |
| Pi | `~/.agents/skills/rex` | 不支持 hook |

Hook 只在 session 开始时运行一次；Claude Code 只有在用户信任文件夹后才运行 hook；Codex 更新或移动 hook 后可能再次要求 `/hooks`批准。

## 15. 隐私与遥测

官方结论是：**Rex 不收集 telemetry**。它没有 usage analytics、自有崩溃上报、账号或 license 校验。

| 出站连接 | 来源与目的 |
| --- | --- |
| Mac 更新检查 | 启动时和每天一次；访问 Superlogical 更新服务器；不可关闭 |
| Remote servers | 只连接用户添加的 server；启动时重连直到移除；不扫描局域网 |
| iOS crash/feedback | Apple 共享给 Superlogical；受用户设置或 TestFlight 限制 |
| Package updates | Linux / Windows 系统包管理器或 WinGet 在用户主动升级时访问 Rex 仓库 |
| Tailscale | 只有启用内置 Tailscale 或本机 tailscaled 集成时产生 |

### 15.1 Mac 更新检查

| 项目 | 内容 |
| --- | --- |
| 是否可关闭 | 不可以 |
| 发送内容 | IP 地址与 User-Agent |
| UA 示例 | `Rex Beta/0.1.0 Sparkle/2.9.6` |
| 不发送 | account、device identifier、system profile、usage data |
| 下载行为 | 只有用户选择安装时才下载更新包 |
| local server | 本地 server 经 Unix socket通信；不监听网络、不自启 Tailscale |

### 15.2 iOS 数据与 App Store

| 项目 | 行为 |
| --- | --- |
| Self telemetry | 无 |
| Share With App Developers | 开启后 Apple 转发 crash、hang、battery/disk、App Store sessions/active devices |
| 不包含 | server 列表、名称、session layout、terminal 内容 |
| 关闭设置 | Apple 不再转发该类共享数据给 Superlogical |
| Apple 固有上报 | 下载次数始终上报 |
| TestFlight | 无论 Share With App Developers 开关如何，都会发送 crash 与反馈 |

### 15.3 Server 与 CLI

| 规则 | 说明 |
| --- | --- |
| 默认设置下 | server 和 CLI 不发出 outbound connection |
| server | 从不检查更新；升级由包管理器/Nix/WinGet 用户动作触发 |
| CLI | 只在 `--server`、`REX_SERVER`、`rex home`、`rex hosts` 等明确指定时连接远程 server |
| Tailscale | 默认关闭；开启后协调、relay、tailnet、路由器与 Let's Encrypt 可能产生网络流量 |
| 终端程序 | 程序本身的联网不属于 Rex 隐私页面范围 |

## 16. 限制与坑

| 类别 | 陷阱 |
| --- | --- |
| 平台能力 | Windows 无 shared/login、无 socket activation、无 socket-mode、无 tailnet-serve/login-server、无 terminfo setup、无 SIGHUP reopen |
| PATH 注入 | Rex 将 server 的 `rex` 目录放到 PATH 前面，但 shell 启动文件可在之后硬设 PATH；硬设后可能丢失 `rex` |
| PATH 修复 | 在 shell startup 加 `export PATH="$REX_BIN_DIR:$PATH"`；fish 可用 `fish_add_path --path --prepend --move $REX_BIN_DIR` |
| 不能用 shell alias | `-- COMMAND` 走登录 shell 环境但默认不读 interactive config；alias/function 不会自然在它眼里存在 |
| Secret 环境变量 | `--env` 会随 terminal 保存，不能作为 secret 存储方式 |
| 恢复环境 | Claude 等恢复进程在新 terminal 环境中启动；手动 export 的变量可能丢失 |
| 远程 reload | init.lua 改动后 `rex config reload` 只能在 server 本地可接受；远程 reload 被拒 |
| 配置热加载 | Rex 不监听文件变化；改 init.lua 后必须 reload |
| Reload 失败 | Lua 整体加载失败时保留上一次成功 keymap |
| API 附加字段 | `additionalProperties:false`；必须按描述传参，不能靠忽略未知字段 |
| 事件敏感性 | resume 事件不含 command，但其他事件 listener 都可收到，Clipboard 等也要谨慎 |
| plain HTTP | `--allow-anonymous` 让每个连接获得完整 server 权限，仅能用于完全受控网络 |
| 监听失败 | 只要一个 extra listener 无法绑定，server 整体不启动 |
| Tailscale Serve | 要监听 `tailnet-serve://`，不能用 `unix://` 作 extra listener |
| shared server 停止 | 停止 socket/service 时要同时 stop 两者，不要只使用 `rex server stop` |
| shared 升级 | 升级可能重启并结束所有正在运行的程序 |
| Windows 防火墙 | 首次监听被 Cancel 后会留下 Block 规则；服务要预建防火墙规则 |
| Windows Upgrade | 升级前需先停 server，否则可能因为占用返回 Access is denied |
| Agent hook | Codex 需要批准 `/hooks`；Claude Code 需要信任工作目录 |
| Custom UI 位置 | UI prompt 不能从直接绑键函数、event handler、配置顶层、pcall/库回调中调用 |

## 17. 适合谁用与不适合谁用

| 很适合 | 原因 |
| --- | --- |
| 多台设备用户 | Session 可在 Mac、iOS、Windows 与 CLI 间切换；server 保存状态 |
| 远程构建与部署者 | SSH/Tailscale/access mode 可把 dev/build/homelab 接入统一控制面 |
| 长任务运行者 | terminal 不需要因为关闭 App 而退出；可捕获屏幕与等待子进程 |
| Coding Agent 用户 | skill、hook、program status、resume protocol、screen capture、pane split 与远程 App action |
| 多主机运维者 | hosts、forward、SSH、shared/login server 与统一 Lua/API 控制 |
| 想深度定制键位的人 | 231 Mac actions、123 iOS actions、138+46 settings、Lua mode/key sequence |

| 不太适合 | 原因 |
| --- | --- |
| 只用本机的轻量终端用户 | 需要理解 server/client、状态保存和恢复规则，但收益较少 |
| 无法接受测试期产品风险的人 | 官方明确 Rex still in testing；文档可能滞后 |
| 只用 tmux/SSH 的既有工作流 | 多数基础能力都能用现有工具组合；Rex 的增量是统一状态与开放协议 |
| 不受控共享网络 | 默认只适合 Unix socket/SSH/Tailscale；plain HTTP 的 anonymous 开启后无身份边界 |

## 18. 使用建议

| 场景 | 推荐起点 |
| --- | --- |
| 个人 Mac | 使用内置 local server；先掌握 `rex ls`、`rex split`、`rex capture`、`rex do` |
| 远程 Linux | 优先 SSH；启用 linger 后再考虑 Tailscale；不要一开始开 plain HTTP |
| 团队主机 | 若所有人程序应以共同账号运行，部署 shared；若每人账号与权限独立，部署 login |
| 长任务机 | 使用 personal/shared + linger；配合 OSC 7501 状态和 `rex events` |
| Coding Agent | 先 `rex skill setup`，再只开启必要 Agent hook 与 Remote Control |
| 严格恢复策略 | 从内置 rule 开始，逐项配置 dir/flags/trust；禁用不需要的 `resume.defaults` |

## 19. 结论与产品定位

Rex 最核心的创新不是它支持多少分屏，而是它把 terminal 从“窗口中的进程”提升为“由 server 持久保存、可被多个 client 接管、可被协议和脚本观测”的资源。

它的成熟度优势是接口完整度：

- 112 个 CLI 命令覆盖资源、布局、自动化与 server 运维。
- 82 个 API 方法覆盖 session、client、host、block、Tailscale、pairing 与 data。
- 31 个事件覆盖 session、terminal 与 server。
- 35 个 Lua API 条目加上自定义 action 和 Custom UI，使脚本可以从读取屏幕到请求用户输入。
- 231 个 Mac actions、123 个 iOS actions、138 项 Mac 设置和 46 项 iOS 设置构成宽图形界面。

但它不是一个云终端托管平台或强认证平台：权限基本由连接方式决定，共享网络与 plain HTTP 需要格外谨慎；Rex 文档承认还没有完整的账号认证与授权体系，短期只能依赖 SSH、Tailscale 或网络隔离。

因此，Rex 最值得采用的切入点是：**个人和可信团队需要跨设备接管 server 上的长任务、多个 Coding Agent 与终端布局时**。

## 20. 来源清单（全部 38 个文档页）

| 序号 | 官方文档 URL |
| ---: | --- |
| 1 | https://www.superlogical.com/rex/docs/what-is-rex |
| 2 | https://www.superlogical.com/rex/docs/installation |
| 3 | https://www.superlogical.com/rex/docs/features/session-restore |
| 4 | https://www.superlogical.com/rex/docs/customize/config |
| 5 | https://www.superlogical.com/rex/docs/customize/keyboard-shortcuts |
| 6 | https://www.superlogical.com/rex/docs/customize/key-sequences |
| 7 | https://www.superlogical.com/rex/docs/customize/key-modes |
| 8 | https://www.superlogical.com/rex/docs/customize/resume-rules |
| 9 | https://www.superlogical.com/rex/docs/customize/actions |
| 10 | https://www.superlogical.com/rex/docs/customize/custom-ui |
| 11 | https://www.superlogical.com/rex/docs/automate/cli |
| 12 | https://www.superlogical.com/rex/docs/automate/agent-skill |
| 13 | https://www.superlogical.com/rex/docs/automate/lua-scripts |
| 14 | https://www.superlogical.com/rex/docs/automate/lua-events |
| 15 | https://www.superlogical.com/rex/docs/automate/shell-scripting |
| 16 | https://www.superlogical.com/rex/docs/automate/server-api |
| 17 | https://www.superlogical.com/rex/docs/build/program-status |
| 18 | https://www.superlogical.com/rex/docs/build/program-resume |
| 19 | https://www.superlogical.com/rex/docs/linux/installation |
| 20 | https://www.superlogical.com/rex/docs/freebsd/installation |
| 21 | https://www.superlogical.com/rex/docs/windows/installation |
| 22 | https://www.superlogical.com/rex/docs/windows/running |
| 23 | https://www.superlogical.com/rex/docs/linux/server-modes |
| 24 | https://www.superlogical.com/rex/docs/linux/shared-server |
| 25 | https://www.superlogical.com/rex/docs/linux/login-server |
| 26 | https://www.superlogical.com/rex/docs/linux/remote-access |
| 27 | https://www.superlogical.com/rex/docs/linux/upgrading |
| 28 | https://www.superlogical.com/rex/docs/reference/cli |
| 29 | https://www.superlogical.com/rex/docs/reference/api |
| 30 | https://www.superlogical.com/rex/docs/reference/mac-actions |
| 31 | https://www.superlogical.com/rex/docs/reference/mac-settings |
| 32 | https://www.superlogical.com/rex/docs/reference/ios-actions |
| 33 | https://www.superlogical.com/rex/docs/reference/ios-settings |
| 34 | https://www.superlogical.com/rex/docs/reference/lua |
| 35 | https://www.superlogical.com/rex/docs/reference/events |
| 36 | https://www.superlogical.com/rex/docs/reference/privacy |
| 37 | https://www.superlogical.com/rex/docs/community/discord |
| 38 | https://www.superlogical.com/rex/docs/community/community-mcp |

> 抓取日期：2026-12-04；来源：https://www.superlogical.com/rex/docs/

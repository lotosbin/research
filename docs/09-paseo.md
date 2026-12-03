# Paseo 调研：把 Agent 开发环境做成「跨设备的本地运行时」

> 调研日期：2026-12-03
> 调研对象：[paseo.sh/zh-CN](https://paseo.sh/zh-CN)（Paseo，Apache-2.0，仓库 `getpaseo/paseo`）
> 方法：官网全部文档 Markdown 端点、首页/FAQ/赞助页/Hub 页产品文案（含站点 i18n 文案文件）、GitHub API、App Store 元数据、官方托管 Hub 计费接口、仓库源码树；**未做本地安装实测**

## 一句话结论

**Paseo 是一个把「Agent 开发环境」从桌面 IDE 变成跨设备本地运行时的项目：Agent 作为普通子进程跑在你自己的机器上，桌面端 / iOS / Android / Web / CLI 五个客户端连的是同一个 daemon，中间可选一条端到端加密中继。**

它的差异化不是「又一个能跑 Claude Code 的壳」，而是三点叠加：

1. **daemon 是唯一真相源**。Agent、工作区、终端、diff、插件运行时全部归 daemon，客户端只是视图——所以手机不是「伴侣 App」，而是完整客户端。
2. **编排是 Agent 的一等公民**。Paseo 自带 MCP 工具，Agent 能自己开 worktree、拉起别的 Agent、按 ID 互发提示词、收结果；CLI 同为一等入口。
3. **产品边界收得干净**。Apache-2.0、无遥测、不强制登录、不持有各家订阅令牌。

需要盯住的一点：**治理实质由一人承担**。贡献者有 282 位、近 30 天 890 次提交，但首位作者独占 5,568 次提交，作者自述拒绝过融资、无公司无投资人——26.7k stars 的体量与单点维护之间的张力，是主要风险。另一处是**插件无沙盒**：`index.server.ts` 在子进程执行并享有 daemon 用户权限，插件是受信任代码，装第三方插件前要看清来源。

## 一、定位：与 Agent IDE / ADE 的关系

官网首页两行文案（`packages/website/src/i18n/resources/zh-CN.json` → `home`）：

> 面向 Agent 的开发环境
> 同时运行多个编程 Agent，在任何机器上。在桌前，也在手机上。

`docs/why` 写得更直接：「Paseo 是一个完整的 Agent 开发环境……**Paseo 可以替代你的 IDE**：在一个应用里把任务从第一条提示词一路推进到审查和测试。」

与「Agent IDE / ADE」的关系，三条判定：

- **它托管别人，不自造 Agent。**「Provider 是 Paseo 与某个外部 Agent CLI 之间的约定：如何启动、如何流式读取输出、如何回传输入、支持哪些模式。实际的二进制就在你的机器上，作为普通子进程运行。」（`/zh-CN/docs/providers`）你的订阅、凭据、配置、技能、MCP 服务器全部原样复用。
- **核心抽象不是聊天，是「工作区（Workspace）」**。Paseo 围绕工作区组织，而非围绕聊天。工作区 = 一个工作目录 + 可并行开的多个会话（Agent / 终端 / 浏览器 / diff）。
- **架构是客户端-服务器**，这是它能上手机的前提，也是它与「本地 IDE」的本质差别。

## 二、官网 FAQ：厂商自己划的边界

| 问 | 官方答案（要点） |
|---|---|
| 免费吗？ | 是。需自装 Agent Provider 并用你自己的凭据。语音默认本地处理。 |
| 代码会离开机器吗？ | 不会。Agent 在本地运行，照常调用各家 API。远程访问走可选 E2EE 中继、局域网直连或自建隧道。 |
| 如何运行 Provider？ | 按你平常的方式运行本机已装的 Provider，**不修改或改变其行为**。 |
| 需要桌面应用吗？ | 不需要。daemon 可无界面运行，任意客户端连接即可。 |
| 语音如何工作？ | 默认在设备本地做转写后以文本发给 Agent；也可配 OpenAI 语音服务。 |
| 会被封号吗？ | 「Paseo 使用各 Provider 官方支持的集成方式，不试图绕过其服务条款。**它不会提取令牌，也不会直接调用推理 API**。」 |

「不会封号」的技术含义值得记住：Paseo 不做 OAuth 代持、不存令牌、不直连推理 API，它只是把你本机已登录的 Agent CLI 拉起来——账号风控风险与你手工跑 `claude` 完全同级。

## 三、核心能力清单

| 能力 | 要点 |
|---|---|
| 工作区 / worktree | 三种隔离：**项目目录 / 新建 worktree / 已有 worktree**；默认落盘 `$PASEO_HOME/worktrees/<源路径哈希>/<slug>/`；创建模式 `branch-off`（默认）、`checkout-branch`、`checkout-pr`；`paseo.json` 配 `worktree.setup`/`teardown`、`scripts`（含 `"type":"service"`、`$PASEO_PORT`）、`worktree.terminals` |
| 并行任务 | 每个任务一个 worktree + 分支，可同 Provider，也可每个任务换 Provider 与模型；审查 diff 后决定合并哪个 |
| 编排 | Agent 可选 Provider/模型、委派并行、**按 Agent ID 互发提示词**、创建工作区、跨机器、建定时任务与 heartbeat；worker 出现在 Subagent 面板，主 Agent 在 worker 结束时收到通知 |
| 聊天 / 终端 / 编辑器 | 分栏：对话、文件、变更。终端随 worktree 自动开；`paseo terminal create/send-keys/capture/kill` |
| diff 审查 / PR | Command Center 的「变更」看 diff，可把意见发回 Agent，或另开一个 Agent 只审不改；`checkout-pr` 直接检出 PR 工作区；0.17.1 起支持监视 PR 与 MR |
| 内置浏览器 | **默认关闭**、按主机开启、**仅桌面端**（daemon 只做 broker，标签页由桌面应用承载）。主工具 `browser_snapshot` 返回无障碍树与 `@e3` 式引用，另有 `browser_click`、`browser_fill`、`browser_screenshot`、`browser_logs`、`browser_list_tabs`；标签页按工作区隔离 |
| 语音 | 本地优先。STT 默认 `parakeet-tdt-0.6b-v2-int8`（多语言换 v3，25 种欧洲语言自动检测），TTS 默认 `kokoro-en-v0_19`；语音 LLM 编排复用 claude/codex/opencode 的隐藏会话，也可切 `openai` |
| 定时任务 | `schedule`（每次跑新 Agent）与 `heartbeat`（定期提示同一 Agent）共用同一 cron 引擎；默认 UTC，`--timezone <IANA>`；**Archive on finish 默认开启**（键 `target.config.archiveOnFinish`） |
| 技能 skills | 四个内置编排技能：`/paseo`、`/paseo-handoff`、`/paseo-committee`、`/paseo-advisor`；安装 `npx skills add getpaseo/paseo` |
| 插件 | TypeScript 插件，可加界面/侧边栏/工作区面板/Command Center 项/斜杠命令/Composer 组件/主题/附件来源/RPC，并**把 Agent 接成 Provider**；`client/`、`server/`、`shared/` 目录即边界，**受信任、无沙盒** |
| MCP | 内置 Paseo 工具目录（Agent / 工作区 / 脚本 / 终端 / 定时任务 / 权限 / Provider / 配置 / 浏览器 / 语音），可用 `agents.providers.<id>.paseoTools.disabledTools` 按 Provider 收窄 |
| Hub | 叠在 daemon 之上的事件总线（见 §六） |
| 远程连接 | 三种传输：**中继**（E2EE，`paseo daemon pair`）、**SSH**（`ssh://user@host?daemonPort=7777`）、**Tailscale** 直连；也可 `--host 'https://app.paseo.sh/#offer=...'` |

## 四、Provider 生态与自定义接口

**原生支持 10 个**：Antigravity（经已装 `agy` CLI 走 ACP）、Claude Code、Codex、fx（Vercel Labs）、GitHub Copilot、Hoplite、Muse Code（Meta）、Oh My Pi / omp（默认关闭）、OpenCode、Pi。

**ACP 通用适配器 38 个**：任何讲 [Agent Client Protocol](https://agentclientprotocol.com) 的 Agent 都能跑，目录含 Cursor、Gemini CLI、Devin CLI、Factory Droid、Grok、Kimi Code CLI、Qwen Code、TRAE CLI、goose、Junie、GLM Agent、MiniMax Code 等。添加路径：**设置 → 主机 → Providers → + Provider**。

**自定义 Provider**（`~/.paseo/config.json` 的 `agents.providers`，Provider ID 须匹配 `/^[a-z][a-z0-9-]*$/`）：

```json
{
  "agents": {
    "providers": {
      "gemini": {
        "extends": "acp",
        "label": "Google Gemini",
        "command": ["gemini", "--acp"],
        "additionalModels": [{ "id": "gemini-2.5-pro", "label": "Gemini 2.5 Pro (preferred)" }]
      },
      "claude-nightly": {
        "extends": "claude",
        "label": "Claude Nightly",
        "command": ["/opt/claude-nightly/claude"]
      }
    }
  }
}
```

字段全集：`extends`、`label`、`command`、`env`、`options`、`models`、`additionalModels`、`disallowedTools`、`paseoTools`、`enabled`、`order`。`extends: "acp"` 时 Paseo 启动进程并发 `initialize` JSON-RPC，Agent 运行时自报能力、模式与模型。改完 `paseo reload` 即生效，不必重启 daemon。插件侧另有编程接口 `server.registerProvider(createProvider())`。

## 五、CLI（真实命令）

```bash
paseo run "fix the tests"            # 启动 Agent
paseo ls                             # 列出运行中的 Agent
paseo attach <id>                    # 流式跟踪输出
paseo send <id> "also fix linting"   # 发后续任务
paseo logs <id>                      # 视图线
paseo stop <id>
paseo usage                          # 账号配额与余额

paseo run --provider codex "refactor the API layer"
paseo run --no-wait "run the focused test suite"
paseo run --output-schema schema.json "name this branch"
paseo run --new-workspace worktree --worktree-mode branch-off \
  --new-branch feature/x --base origin/main "implement feature X"

paseo workspace create --isolation worktree --mode branch-off \
  --new-branch feature/auth --worktree-slug feature-auth --base origin/main
paseo workspace create --isolation worktree --mode checkout-pr --pr-number 2186
paseo terminal create --workspace <workspace-id> --name Development
paseo plugin add owner/slug
paseo hub login [url] ; paseo hub deploy --dry-run ; paseo hub run triage
paseo daemon pair --relay
paseo --host 'ssh://user@host?daemonPort=7777' ls -a
```

要点：`paseo run` 默认等完成，`--no-wait` 立即返回（旧 `--background` / `-d` 已弃用）；`--output-schema` 可传文件或内联 JSON Schema，但不能与 `--no-wait` 并用；`paseo send` 由 Agent 发起时默认 `queue`、人工发起时默认 `interrupt`，可用 `--behavior steer|interrupt` 改；Agent 之间互调靠环境变量 `PASEO_AGENT_ID` / `PASEO_WORKSPACE_ID` 识别；全局 `--host` / `--home` 选 daemon，冲突报 `TARGET_AMBIGUOUS`；`--json` / `--format yaml` / `-q` 支持脚本化。

## 六、TypeScript SDK

包 `@getpaseo/client`，需 Node.js 22+，daemon 默认 `ws://127.0.0.1:6767/ws`。

```ts
import { createPaseoClient } from "@getpaseo/client";
const client = createPaseoClient({ url: "ws://127.0.0.1:6767/ws" });
await client.connect();
const agent = await client.agents.create({
  config: { provider: "codex/gpt-5.5" },
  cwd: "/Users/me/dev/storefront",
  prompt: "Review the current diff and name the riskiest change.",
});
const result = await agent.waitForFinish();
```

关键 API：`createPaseoClient(config)`（`url` 必填，可选 `password`、`authHeader`、`reconnect.*`、`logger`，E2EE 传 `e2ee.enabled` / `e2ee.daemonPublicKeyB64`）、`connect()`、`close()`、`ensureConnected()`、`getConnectionState()`。

- `client.agents`：`list(options?)`、`create(options)`、`ref(id)`、`subscribe(handler)`；创建项含 `config`（`provider` 恒为 `provider/model`，另有 `modeId`、`thinkingOptionId`、`featureValues`、`systemPrompt`、`mcpServers`、`toolPolicy`）、`cwd`、`parent`、`prompt`、`env`、`outputSchema`、`labels`、`background`。
- Agent 句柄：`run()`、`send()`、`waitForFinish()`、`refresh()`、`respondToPermission()`、`commands()`（条目含 `kind: "command" | "skill"`）、`archive()`、`detach()`、`subscribe()`、`backgroundWork.list/stop/subscribe`。
- 事件：`list({ subscribe: {} })` 返回快照 + `subscriptionId` + `subscription`，回调 `{ snapshot, update, error }`；`agent.timeline.subscribe()` 的事件类型 `subscription_restored` / `error` / `replacement` / `rewind` / `timeline` / `turn_completed` / `turn_failed` / `turn_canceled`。
- 其余：`client.workspaces.open/create/ref/archive`、`client.terminals`、`client.projects`、`client.providers.waitForReady/listModels/listModes/listFeatures/diagnostic`、`client.hosts.client(serverId)`。

## 七、Hub：托管与自托管

Hub 是叠在 daemon 之上的事件总线：把 **GitHub / Linear / Slack / Discord / 定时任务 / Webhook** 映射到你机器上的 daemon，启动或继续 Agent，并与团队共享运行历史。触发器可存为仓库里的 `.paseo/triggers/*.yml`，用 `paseo hub init` 生成、`paseo hub deploy` 校验并安装。

- **托管版**（hub.paseo.sh）：**Free 方案默认 1 席位 + 每月 50 次执行，无需绑卡、不会过期**；Pro 方案 `$15/席位/月`、执行与席位均不限量，席位只计 Hub 成员与待邀请者，仅通过 GitHub/Slack/Discord 触发的人不计席位。两个方案都含托管的 GitHub、Linear、Slack、Discord、定时任务与入站 webhook。
- **自托管**（Apache-2.0，独立仓库 `getpaseo/hub`）：`npx @getpaseo/hub` 一条命令，默认 `http://localhost:3000`，内嵌 PGlite 数据库存 `$XDG_DATA_HOME/paseo-hub`；设 `DATABASE_URL` 切 PostgreSQL；需公开 HTTPS 的功能（GitHub webhook、Linear OAuth、入站 webhook）要设 `PASEO_HUB_APP_URL`；镜像 `ghcr.io/getpaseo/hub:latest`，自带 Docker Compose（Hub + PostgreSQL）与 Caddy HTTPS 示例。

边界提醒：Hub **不为编程 Agent 提供沙盒隔离**；daemon 仍在你自己的机器上跑 Agent，用你现有的订阅、模型与技能，Hub 只负责决定何时调用。

## 八、移动端与桌面端差异

iOS / Android 是**原生完整应用**：「让你在手机上使用 Agent、文件、终端和 diff。**内置浏览器在桌面应用中运行。**」差异集中在两点：

1. **移动端没有浏览器自动化**——标签页由桌面应用承载，daemon 只把工具调用路由过去，没有已连接桌面端时直接报错。
2. **连接方式不同**——移动端走中继（配对链接 `https://app.paseo.sh/#offer=...`，公钥只在 URL fragment，浏览器从不把 fragment 发给服务器）或 Tailscale；Unix 套接字模式仅 CLI 可用。

App Store 实测：`Paseo - Remote Coding Agents`，版本 **0.18.2**（2026-11-30 发布），评分 4.93（121 条评价），免费，需 iOS 16.4+，包体约 117 MB。测试版走 TestFlight（加入码 `Y5HpSQjJ`）。

## 九、下载与版本

**当前稳定版 v0.18.2（2026-11-30），最新测试版 v0.19.0-beta.1（2026-12-02）**。桌面平台提供 macOS DMG/ZIP、Windows EXE、Linux AppImage/DEB/RPM；Android 可从 Google Play 或 GitHub APK 安装；iOS 在 App Store 公开分发，最低 iOS 16.4；官方文档未核实公开 TestFlight 通道。桌面端和发布清单通过独立的 `latest.yml` / `beta.yml` 更新通道区分稳定版与 Beta。

```bash
brew install --cask paseo
npm install -g @getpaseo/cli && paseo
nix run github:getpaseo/paseo
```

**不强制登录**：Paseo 本体不需要账号、不收集遥测。唯一需要账号的是托管 Hub。daemon 可选设密码（bcrypt 存 `config.json`，仅 `/api/health` 免鉴权），绑定非 localhost 时建议设置。

## 十、商业模式

Paseo 本体免费开源，**成本由赞助 + 托管 Hub 覆盖**。赞助页原话：「Paseo 是一个独立项目，每天有数万名开发者在使用。它由一个人全职维护……没有投资人、没有董事会，背后也没有公司。为了保持这一点，我拒绝过融资邀约。」「开发工作由赞助和可选的托管服务 Paseo Hub 支付。」

- 赞助渠道：GitHub Sponsors / Open Collective / Buy Me a Coffee。
- 企业赞助 **$500/月**：Logo 出现在 paseo.sh 首页与文档（自称每月约 100,000 访客）、GitHub README（约 30,000 访客）、Discord（约 2,700 名成员）与 X 公告。
- **唯一付费项是托管 Hub 的 Pro 方案**（$15/席位/月）。

## 十一、更新节奏与近 3 个月主要变化

版本节奏极快，近三个月从 0.8.0 到 0.19.0-beta.1：0.8.0(9/10) → 0.9.0(9/22) → 0.10.0(9/28) → 0.11.0(10/7) → 0.12.0(10/19) → 0.13.0(10/24) → 0.14.0(10/29) → 0.15.0(11/3) → 0.16.0(11/16) → 0.17.1(11/21) → 0.18.0(11/27) → 0.18.2(11/30) → 0.19.0-beta.1(12/2)。

- **0.19.0-beta.1**（12-02）：对话中切换 Provider；排队消息重启不丢失（对话与队列移到主机侧）；一键开关 Agent 工具（编排/定时任务/PR 监控/浏览器分组，默认开启）；设置 → 设备列出已连接客户端；插件评分卡；**破坏性变更：CLI 与 daemon 需 Node.js 22.16.0+**；新增 `paseo hub run`。
- **0.18.x**（11-27~11-30）：重新设计的模型选择器、文件操作与筛选、蝴蝶应用图标、实时用量更新、原生 ACP 提问卡片、OMP 后台任务、插件 HTTP 隧道；0.18.0 加远程工作区浏览器代理、按设备通知偏好、Agent 配置文件系统提示词。
- **0.17.x**（11-21~11-27）：批量归档工作区、全面支持 Tailscale、回合与会话统计、使用现有 worktree、在 Paseo 中更新 Provider、Provider 配额预测、**监视 PR 与 MR**、Agent 消息排队等待。
- **0.16.0**（11-16）：后台任务、内置插件库、命令中心标签页、插件侧边栏视图、插件 Composer 控件、fx Provider、重建移动端聊天、移动端键盘快捷键、平板触控控件。

发布分两通道：Stable 18 小时渐进推送 + 24 小时更新冷却；Beta 即时推送（`npm install -g @getpaseo/cli@beta`）。博客仅两篇（2026-05-28「我对 Electron 的看法错了」、2026-03-29「你好，世界」），近 3 个月无新文。

## 十二、安全与隐私的实际边界

**传输加密成立，但中继不是完全可信的第三方。** 手机与 daemon 形成两跳拓扑：手机 ↔ relay ↔ daemon。daemon 出站连官方托管 relay（`relay.paseo.sh:443`），中继入口经 Cloudflare Durable Object 转到 Fly.io 上的 Elixir relay。中继可见 IP、时序、帧大小、`serverId`/`connectionId` 与明文握手中的公钥，无法见会话明文。

密钥由 daemon 首次运行生成：持久 Curve25519 密钥对存 `$PASEO_HOME/daemon-keypair.json`（0600）。配对链接用 `https://app.paseo.sh/#offer=...` 的 URL fragment 分发静态公钥，服务器不会收到 fragment。Noise `NK` 握手完成后，帧使用 ChaChaPoly 加密并有递增计数器。

**有一项已披露、影响结论的严重缺陷。** GitHub Security Advisory `GHSA-2xhx-c69r-qj4j`（critical，CVSS 9.8，2026-08-23）确认：legacy 实现接受全零低阶 Curve25519 公钥，X25519 会得到全零共享密钥，`tweetnacl.box.before` 会把它变成与 daemon 私钥无关的常量密钥。被攻破或恶意中继因此可建立攻击者控制的加密通道，读对话与代码、控制 Agent、改删文件。受影响版本为 v0.3.1、v0.4.0 与 main；修复版 v0.5.0；当前页面未披露独立 CVE 编号。

- daemon 密码只能保护 HTTP/WebSocket 访问，**不能缓解中继伪造握手**。
- legacy NaCl `box` 回退随机生成 nonce，但没有防重放；录制会话可重放。
- `daemon.relay.requireProtectedSecurity` 默认未强制开启，迁移期仍可能回退到 legacy。
- 当前仓库虽声称无遥测，也没有分析或崩溃 SDK；但 daemon 会把 Agent 完成、权限请求或状态通知经 Expo Push API 发到 `exp.host`，通知正文最多截至 4000 字符，再经 Expo 与 APNs/FCM 中转。它不是遥测，但确实是文案之外的第三方数据通道。

**本机信任边界比工作区边界更宽。** Agent 与终端以 daemon 用户身份运行；daemon 文件 API 可读取该用户可读的任意文件，工作区路径不是 OS 隔离。手机丢失、配对链接泄露或中继握手被利用，都会直接放大为远程控制本机 shell 的风险。

## 十三、工程实现与生态（仓库取证）

以下均为代码与仓库元数据确证，不属文档自述。

**daemon 怎么拉起 Agent。** `packages/server/src/server/agent/providers/acp-agent.ts` 直接 `import { ChildProcess } from "node:child_process"`，用 `spawnProcess()` 拉起子进程后再与 `@agentclientprotocol/sdk` 的 `ClientSideConnection` 建 ACP 连接，并以 `rejectOnProcessFailure` / `terminateWithTreeKill` 管进程退出。内置 Provider 分两条路：**原生 SDK 直连**（`providers/claude/`、`codex/app-server-agent.ts`、`opencode-agent.ts`、`omp/`）与 **ACP 适配**（`copilot-acp-agent.ts`、`cursor-acp-agent.ts`、`kimi/kiro/trae-acp-agent.ts`、`generic-acp-agent.ts`）。客户端与 daemon 之间的协议由 `packages/protocol` 用 zod 定义，运行时做入站校验。

**worktree 隔离就是原生 git。** `packages/server/src/utils/worktree.ts:1968` 执行的正是 `git worktree add`，辅以 `git rev-parse --git-common-dir`、`git worktree list --porcelain` 做归属校验，并写 `paseo/worktree.json` 元数据标记（标记单独不构成归属证明）。

**编排的载体是 MCP 工具目录。** `packages/server/src/server/agent/tools/tool-metadata.ts` 是工具注册表，orchestration 组含 `create_agent`、`send_agent_prompt`、`list_agents`、`get_agent_status`、`create_workspace`、`list_hosts` 等，按 group / scope / permission 门禁；`mcp-server.ts` 以 `McpServer({ name: "agent-mcp" })` 批量 `registerTool`。MCP 只是适配器之一——这正是「Agent 反向驱动环境」的代码根。

**插件不沙箱。** 清单文件为 `paseo-plugin.json`（`id`、`requirements.paseo`、可选 `build`）。`docs/plugins.md` 明确 `index.server.ts` 在子进程执行、`index.client.tsx` 在每个连接的 app 内执行，**server 侧代码享有 daemon 用户权限**。来源支持本地目录、npm 与远程 registry；仓库 `plugins/` 内置 19 个插件（antigravity、goose、hermes、muse、fx 等 provider，及多个 usage-source）。

**中继是 TypeScript + Elixir 双实现。** `packages/relay/src/noise/index.ts` 实现 Noise Protocol Framework rev 34 的 `Noise_NK_25519_ChaChaPoly_SHA256`（`@noble/curves` x25519），另留 legacy X25519 + NaCl `box` 模式；`packages/relay/wrangler.toml` 指向 Cloudflare Workers，自定义域 `relay.paseo.sh`（Durable Object + SQLite，upstream 为 fly.io）。官方中继服务另有 **Elixir** 版 `getpaseo/paseo-relay`（分布式、协议兼容）。

**技术栈与体量。** TypeScript 58.1M 字节，另有 Kotlin 1.18M、Objective-C 0.85M、C++ 0.82M，均来自自研 Expo 原生模块。移动端为 **Expo + React Native 0.86.3**（非 Tauri），含自研 `expo-two-way-audio` 与 `react-native-enriched-markdown`；桌面端为 **Electron 44.2.0** 把 Expo 导出的 web 端包壳（构建脚本先 `expo export --platform web`）。仓库创建于 2025-10-13，最新 push 2026-12-03。

**活跃度。** Stars 26,782、forks 3,300；**贡献者 282 人**，但首位作者 `boudra` 独占 5,568 次提交（`paseo-bot[bot]` 920、`github-actions[bot]` 104）；**近 30 天 890 条提交、近 7 天 361 条**。open issues 975 + open PRs 999；PR 默认关闭，单 PR 生产代码上限约 3000 行，功能请求须走 Discussions。

**生态。** `getpaseo` 组织共 9 仓：核心 `paseo`、Elixir 中继 `paseo-relay`（168★）、自托管 Hub `hub`（90★）、插件注册表 `plugins`（33★），另有 `import`、`claude-code-entrypoint-env`、`agy-auto-compact` 与两个 Rust 项目。第三方只在插件/中继层，不触及核心代码：zenhongtu/paseo-relay（Go，227★，**未声明许可证**）、Jecvay/paseo-dsh-direct（79★，MIT）、oliexe/paseo-bots（77★，MIT）、tiezbro/paseo-agy-acp（75★，Apache-2.0）、robbin/paseo-antigravity（61★）。

## 十三、需要盯住的核查项

| 项 | 结论 | 依据 |
|---|---|---|
| 开源许可 | 属实。`LICENSE` 为 Apache-2.0，版权人为个人 **Mohamed Boudra**，并声明第三方组件沿用其各自许可。GitHub API 标为 `Other / NOASSERTION` 只因非标准前言导致检测失配，根 `package.json` 亦写 `"license": "Apache-2.0"` | `getpaseo/paseo/main/LICENSE` + `package.json` |
| 无遥测 | 未在源码树中发现 telemetry / analytics / Sentry / PostHog 等模块；文档多处声明不收集遥测 | 仓库树检索 + `/zh-CN/docs/security` |
| 「30 多个 Agent」 | 口径不一：文档目录共 **48 个**（原生 10 + ACP 38），官网产品页仅给 **43 个**独立落地页。首页「另外 30 多个」是保守说法 | `/zh-CN/docs/supported-providers` |
| 中继「无法读取流量」 | 设计成立：Curve25519 持久密钥对存 `$PASEO_HOME/daemon-keypair.json`（0600），Noise `NK` 握手（X25519 + `ChaCha20-Poly1305` + SHA-256），握手完成前忽略所有命令；中继只能看到 IP、时间、消息大小、会话 ID。旧版回退 NaCl `box` 无防重放，需设 `daemon.relay.requireProtectedSecurity: true` 强制 Noise | `/zh-CN/docs/security` |
| 单人维护 | **实质成立、口径需校准**。282 位贡献者、近 30 天 890 次提交，但首位作者独占 5,568 次提交，治理与发布节奏实质由一人承担；README 徽章指向个人 X 账号 `@moboudra`，赞助页自述一人全职维护、拒绝过融资 | GitHub contributors / commits API + README + `/zh-CN/sponsor` |
| 插件隔离 | **无沙盒**。`index.server.ts` 子进程执行并享有 daemon 用户权限，插件是受信任代码，不是可任意安装的第三方扩展 | `docs/plugins.md` |
| 浏览器自动化 | **桌面端专属**，移动端不可用；默认关闭，需按主机显式开启 | `/zh-CN/docs/browser` |

## 十四、一句话取舍

适合的人：已经在本机用 CLI 跑多个 Agent、想把「并行 worktree + 编排 + 随时从手机接管」打包成一个开箱可用环境，并且接受关键开发环境实质由一人维护。不适合的人：需要厂商兜底支持、需要云端托管 Agent、要在移动端做浏览器自动化，或要往 daemon 里装不受信任的第三方插件（它没有沙盒）。

# 小红书笔记

## 标题（22 字）

读完了 Orca 全部 72 篇文档，我总结了这份手册

## 正文

终于把 Orca 搞明白了，写份能上手的中文手册

官方没中文文档（docs/zh 是 404），中文教程有的菜单名跟真实界面对不上，干脆自己啃了 72 篇官方文档 + 在自己 Mac 上把 CLI 全跑了一遍。

🎯 一句话记住全部
add → worktree → agent → watch → diff → ship
就这六个词，所有功能都是它们的加速器。

🧠 核心心智模型
每个 Agent 一个独立 git worktree = 独立目录 + 独立分支 + 独立终端
好处：三个 Agent 并行干活，物理上不共享工作目录，不互相踩脚
⚠️ 但注意：它是隔离检出，不是安全沙箱。端口/数据库/凭据/网络全没隔离
而且新启动默认预填 --dangerously-skip-permissions，记得去设置里改 Manual

⚡ 真正的差异在 CLI
429 条命令。Agent 能自己开 worktree、自己起别的 Agent、自己派活、驱动浏览器、定时跑任务，甚至后台操作桌面 App（不抢前台焦点）
这不是「IDE 的 CLI」，是可编程的运行时

💡 最被低估的功能：Annotate AI Diff
在 diff 某行留评论 → 攒完全部 → 一次 Send to agent
Orca 把所有评论组成一个带行号锚点的 prompt
为什么必须批量？逐条发会让 Agent 来回摆动，批量它才能一轮思考一轮修订
评论还钉在行上随编辑移动，改完直接对照验收

🔀 三种并行打法
1️⃣ 竞速：同一 prompt 三个 Agent，挑赢家。不同 Agent 犯不同错，分歧处就是你没想清的地方
2️⃣ 三条线：修 bug + 依赖迁移 + 可能丢弃的探索，互不阻塞
3️⃣ 编排：主 Agent 拆任务派 worker（实验性，坑最多）

🕳️ 我实测踩的坑
❌ agent read --session-id → 报错，flag 是 --id
❌ worktree current 返回的 id 是命令响应 id，不是 worktree
❌ 填密码用 --value 会被 ps 看到，要用 --value-stdin
❌ brew install orca 装到的是 Plotly 的同名软件，要写全名
❌ Linux 上命令叫 orca-ide，不是 orca

🧊 该泼的冷水
社区最扎心一句：它让并行变便宜，但没让并行免费
真正的瓶颈是 review，不是并行——五个 Agent 产出五个 diff，总得有人读
还有：Electron 重（~250MB）、编辑器没 LSP、Chat 模式比终端多吃 1.5 倍额度

📌 建议上手路径
先建一个 worktree → 起一个 Agent → 看一次 diff
别一上来就搞编排

MIT 开源，macOS/Windows/Linux 都能跑，用你自己的 Claude / Codex 订阅

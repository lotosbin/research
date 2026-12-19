# 02 · 来源与证据等级

采集：2026-12-19（Asia/Shanghai）。

## 一手来源

| # | 内容 | 链接 |
|---|---|---|
| 1 | @AIDuckLabs 推文（含视频 + 11 个章节时间点）2026-12-19 07:00 CST | https://x.com/AIDuckLabs/status/2134061153743708503 |
| 2 | 视频本体（X 原生 amplify_video，1920×1080 / 1280×720 / 640×360 / 480×270） | https://video.twimg.com/amplify_video/2134043579546812416/vid/avc1/480x270/0-BoSALlpI-fwXMd.mp4?tag=29 |
| 3 | 视频元数据（fxtwitter 公开接口）：duration 1772.064s = 29:32 | https://api.fxtwitter.com/AIDuckLabs/status/2134061153743708503 |
| 4 | Lauren Tan X 主页（简介 "Grok @Bot Super Overlord at @SpaceXSI"，49.7 万关注者） | https://x.com/poteto |
| 5 | 她 2026-12-07 的「software factory 这个词该消失」帖 | https://x.com/poteto/status/2130046873268334977 |
| 6 | 她 2026-11-06「你不需要软件工厂」帖 | https://x.com/poteto/status/2118613050462728659 |
| 7 | 她 2026-10-16「inverse pyramid of trusting agents」帖 | https://x.com/poteto/status/2104744961904394699 |
| 8 | 她 2026-11-14 的 AI Engineer 演讲《All Code Is Slop (Except Mine)》推文 | https://x.com/poteto/status/2121673563489140863 |

## 二手汇编（核对用）

| 内容 | 链接 | 用途 |
|---|---|---|
| poteto.fyi · Agent Engineering & Prompt Field Manual（2026-12-06 快照） | https://poteto.fyi/en/ | 39 条 prompt、8 篇文章、9 场访谈的汇编 |
| poteto.fyi /interviews | https://poteto.fyi/en/interviews/ | 11,000 PR / 0.5% revert / 3,000 PR 每人；金字塔 v2 的采访版 |
| poteto.fyi /articles | https://poteto.fyi/en/articles/ | 《Loops You Can Trust》 等 8 篇 |
| poteto.fyi /pstack | https://poteto.fyi/en/pstack/ | pstack 60 skills / 24 principles |
| pstack README | https://github.com/cursor/plugins/tree/main/pstack | pstack 官方说明 |
| cursor/plugins 的 poteto-mode skill | https://github.com/cursor/plugins/blob/main/pstack/skills/poteto-mode/SKILL.md | 她的 agent 工作风格 |

## 转写方法与误差

1. 下载 480p MP4（16.5 MB）→ `ffmpeg -vn -ac 1 -ar 16000 audio.wav`
2. 切成 6 段 × 300s → `mlx-whisper`（模型 `mlx-community/whisper-large-v3-turbo`，本地缓存）
3. 合并成 `01-transcript.txt`（按分钟合并行 + `[MM:SS]` 时间戳）
4. 第 3 段尾部（~19:55–20:05）转写进入复读（连发 "you know"）→ 用 18:40–20:10 的片段重转替换；合并时把复读串折叠成 `...`
5. 明显同音错已按语境修正（报告正文引文按听感核对）：
   - "potato pyramid" → poteto pyramid
   - "low truss thing" → low trust loop
   - "Asian" → agent
   - "pros" → prose
   - "graphbot / GopBot / GrokBot" → Grok Bot
   - "hella expensive" 原话保留

## 视频章节（推文给的 11 个时间点，与转写对齐）

| 时间 | 推文标题 | 转写里对应 |
|---|---|---|
| 0:00 | the engineer's job is moving down the stack | 「gardening」开场 + Dune 框架 (00:00) |
| 1:12 | why everyone suddenly wants a software factory | 为什么工厂概念诱人 (01:00–03:00) |
| 3:04 | don't automate a bad loop | 糟糕的闭环 (03:04) |
| 8:15 | a factory is just an automation | 「工厂只是自动化」+ routine (08:15–08:58) |
| 8:58 | only automate a high-trust loop | 高信任才自动化 (08:58–09:52) |
| 9:52 | verification at scale: fuzzing + property tests | fuzzing / 属性测试 / Bombadil (09:52–13:38) |
| 13:38 | poteto pyramid: why prose is hella expensive | 金字塔 v2 + token / eval / 人审成本 (13:38–20:39) |
| 20:39 | a factory = a trigger in a loop | 「a factory is a trigger and a loop」(20:39–21:08) |
| 21:08 | observability = triggers | monitor/alert、修车店例子 (21:08–24:44) |
| 24:44 | don't be a buy-hard | 5000 美元球拍段子 (24:44–26:10) |
| 26:10 | build the product first | do things that don't scale / mute the word factory (26:10–29:32) |

## 引用的数字（带口径）

| 数字 | 出处 | 口径 |
|---|---|---|
| 29:32（1772s） | fxtwitter media.duration | 视频时长 |
| 7,291 查看 / 82 赞 / 141 转发 | X 推文页抓取时 | 2026-12-19 23:20 左右 |
| 49.7 万关注者 | x.com/poteto | 抓取时 |
| 「100% 的代码由 Grok Bot 软件工厂交付，每月 2,000+ PR」 | @AIDuckLabs 推文引述 Lauren Tan | 自述，转引 |
| 11,000 PR / 月、回滚率 ~0.5%、每人 3,000 PR | poteto.fyi 访谈页（Latent Space 2026-12-04） | 团队自报 |
| 新功能占比 <20% | 同上 | 团队自报 |

## 待核实 / 没做的

- 视频的「原始录制场合」未确认（推文没写出处；她说是「my talk」）。
- 「Grok Build formerly known as Cursor」是转写原文（08:32）；是否指 Cursor 被收购改名，未独立核实。
- Antithesis / Bombadil 的开源状态与用法未单独核实（只按她的讲述引用）。
- TLA+、Bombadil 的官方文档未抓（本次不涉及事实判断）。

# 00 · 一手来源清单与原始数据

> 全部条目都在 2026-12-19 24:00–2026-12-20 02:10 之间实际请求过（curl / WebFetch / Playwright）。
> 状态码或返回特征是当时实测值，重抓可能变化。

## A. 五条推文（fxtwitter 公开接口）

| 文件 | 请求 | 关键返回 |
|---|---|---|
| `notes/raw/miduowa.json` | `curl https://api.fxtwitter.com/Miduowa/status/2134232302171660437` | views 71191 / likes 122 / bookmarks 161；2 张图 |
| `notes/raw/nana.json` | `curl https://api.fxtwitter.com/nana_ai_diary/status/2134228748329525467` | views 18971 / likes 279 / bookmarks 354 |
| `notes/raw/crtv.json` | `curl https://api.fxtwitter.com/crtvTeknologist/status/2134072410643013779` | views 23383 / likes 657 / bookmarks 519；25s 1080×1080 mp4 |
| `notes/raw/luxiya.json` | `curl https://api.fxtwitter.com/luxiya0102/status/2134149834861093084` | views 9118 / likes 90 / bookmarks 124；article id 2134139517489831936（body 字段为空） |
| `notes/raw/mentalium.json` | `curl https://api.fxtwitter.com/mentalium_/status/2133984213963526447` | views 88682 / likes 1298 / bookmarks 1710；6 张 2048×2560 |

## B. 被引用的原文章

| 文件 | 请求 | 返回 |
|---|---|---|
| `notes/raw/eladgil.html` / `eladgil.txt` | `curl -sL https://blog.eladgil.com/p/ai-10x-in-2027` | **200**，312,435 bytes；正文 20,231 字符；含 "The 99%, 1%, 0.0001% of AI" 一节 |
| `notes/raw/luxiya-article.md` | `curl https://r.jina.ai/https://x.com/luxiya0102/status/2134149834861093084` | 9,700 bytes；全文 7 章 + 8 张配图链接 |
| （失败记录）| `curl https://r.jina.ai/https://x.com/i/article/2134139517489831936` | 被登录墙拦，跳 `/i/jf/onboarding/web` |
| （失败记录）| `curl https://cdn.syndication.twimg.com/tweet-result?id=2134149834861093084` | `{"error":"Forbidden."}` |

## C. 学术引用（Crossref API）

| DOI | 返回标题 | 刊物 / 日期 |
|---|---|---|
| 10.1073/pnas.2422633122 | Generative AI without guardrails can harm learning: Evidence from high school mathematics | PNAS · 2025-06-25 |
| 10.1111/j.1467-9280.2006.01693.x | Test-Enhanced Learning | Psychological Science · 2006-03 |

## D. GamRef 与替代品（详见 `notes/02-gamref-alternatives.md`）

| 目标 | 请求 | 结果 |
|---|---|---|
| gamref.com | GET / | 200，140,682 bytes |
| /api/mcp | GET / POST initialize | 405（Allow: POST）／401 Unauthorized（OAuth 2.1） |
| /pricing | GET | $5.99 七天 / $9 月 / $49 年 / $59 终身 |
| /terms | GET | §5 禁止抓取镜像；§6 版权归权利人、GamRef 不拥有 |
| gameuidatabase.com | GET / | 403（Cloudflare）；robots 信号 `ai-train=no, use=reference` |
| kenney.nl/support | GET | CC0 原文（public domain, commercial ok, no attribution required） |
| godotengine.org/asset-library/api/asset | GET | 200 JSON，字段 `cost` 即 license |
| mobbin.com/pricing | GET | 200，Pro $10/月、Team $16/席/月 |
| mobiledesignlibrary.com | GET | 连接失败（curl 000） |

## E. 图片与视频证据（`assets/`）

| 文件 | 内容 | 我怎么用 |
|---|---|---|
| `miduowa/1.jpg`、`2.jpg` | GPT 输出截图：浪费时间的 4 条 / 合计 8,990 元的计划 / 最扎心的评价 | 证明配图是二手分析、不是文章截图 |
| `nana/1.jpg` | 卡兹克 X 帖 + 微信对话 + 小红书正文（3,199 赞 / 3,894 收藏 / 481 评论） | 证明「原始提示词只有一句话」 |
| `mentalium/1-6.jpg` | 6 张信息图，19 节 | 逐张读完，见 `notes/01` 的逐图表 |
| `crtv/1-540p.mp4`、`contact.jpg` | 25 秒视频（原始 1080×1080 15.8MB，已转 540p/1.1MB 存档；原始直链见 notes/raw/crtv.json）；9 帧拼图 | 逐帧读出「撕口/视差/虹彩/刻度」四件套 |
| `shot-hero.png`、`shot-report.html.png` 等 | 报告渲染截图（Playwright） | 验证排版与目录高亮 |

## F. 报告自检

```bash
node scripts/build.mjs
NODE_PATH=/opt/homebrew/lib/node_modules node scripts/check.mjs
```

2026-12-20 02:12 实测：6/6 PASS，JS_ERRORS 0，音效峰值 0.32，零交叉率 864。

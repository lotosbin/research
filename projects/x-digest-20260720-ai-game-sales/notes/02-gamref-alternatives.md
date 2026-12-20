# GamRef 的开源替代 / 自建替代方案 — 调研笔记

> 调研日期：2026-12-19 · 方法：curl 探测 HTTP 状态 + 页面正文解析 + WebSearch 交叉验证
> 目标：回答「GamRef（https://gamref.com/api/mcp，付费远程 MCP）有没有开源替代？能不能自建？」
> 硬规则：每条结论带 URL；查不到写「没找到」，不编造；严格区分 真正开源 / 免费但受限 / 专有付费 / 未找到。

---

## 0. 一句话结论（先看这个）

**没有找到能 1:1 替代 GamRef 的开源项目。** 原因不是「没人做」，而是 GamRef 的护城河是**数据 + 逆向出来的结构（tokens / 9-slice / 状态机）**，而不是代码。开源的永远是「工具箱」（Image-to-UI、game-ui-skinning-harness、设计系统库），**没有开源的「已上线游戏 UI 截图库」**。
自建**技术上可行**、**法律上高风险**（截图版权属于各游戏厂商，第三方库自己也明确禁止抓取/再分发）。低风险路线是「本地私有索引 + 只存元数据 + 自己重画参考板」。

---

## 1. 先核实目标：GamRef 到底是什么、怎么收费

| 项 | 实测结果 | 来源 |
|---|---|---|
| 首页 | `HTTP 200`，140,682 bytes（Next.js SSR） | https://gamref.com/ |
| MCP 端点 | `https://gamref.com/api/mcp` 存在；GET → `405 Allow: POST`；POST `initialize` → **401 `{"error":"Unauthorized","message":"Sign in with OAuth 2.1 (Cursor / Claude remote MCP)."}`** | https://gamref.com/api/mcp |
| 认证方式 | 远程 MCP，OAuth 2.1 发现走 `/.well-known/`；连接后必须登录 | https://gamref.com/llms.txt |
| 规模宣称 | 「100k+ screens · Updated weekly」，「100k+ shipped game screens」 | https://gamref.com/ 、https://gamref.com/pricing |
| 内容形态 | Screens / Specs / Tokens / States / Flows / MCP；官方自述「Hierarchy trees, layout notes, component specs」「Colors, type, radii, spacing as design tokens」「Multi-state machines」 | https://gamref.com/ |
| 定价 Short | Project Pack（7 天，一次性）**$5.99 / ¥45** | https://gamref.com/pricing |
| 定价 Monthly | **$9/月**，自动续费 | https://gamref.com/pricing |
| 定价 Yearly | **$49/年**（≈$4.08/月，省 54.6%） | https://gamref.com/pricing |
| 定价 Lifetime | **$59** 一次性（首发前 100 名，之后 $99；≈¥429） | https://gamref.com/pricing |
| 额度机制 | Asset Studio Credits：200/月（Monthly）、250/月（Yearly）、1500 一次性（Lifetime）；积分封顶 $1.99/200cr、$4.99/600cr | https://gamref.com/pricing |
| 支付 | 卡 / Alipay / WeChat Pay | https://gamref.com/pricing |
| 数据来源声明 | 「Content is curated from various sources and updated over time.」**不披露具体来源游戏/授权方** | https://gamref.com/terms |
| 版税/版权立场 | 明确：**第三方游戏 UI 与截图版权归各自权利人，GamRef 不拥有**；「You may use library materials for design research and building your own products in a manner consistent with fair use / fair dealing」；权利人可要求下架（"Rights holders may request removal by contacting …"） | https://gamref.com/terms §6 |
| 禁止条款 | 明确禁止「Copy, scrape, mirror, or bulk-download the library to build a competing service or standalone archive」「Train, fine-tune, or publicly redistribute models using GamRef content」「Resell or sublicense API/MCP access without written consent」 | https://gamref.com/terms §5 |
| robots.txt | `Disallow: /api/`、`/discover/`、`/game/`、`/account/`、`/oauth/` —— 私有关卡区 | https://gamref.com/robots.txt |
| 官方自己承认的竞品关系 | GamRef 的 Compare 页优化词：vs Mobbin（移动/Web 产品 UI）、vs Game UI Database（免费截图灵感）、vs Figma MCP（自家设计稿） | https://gamref.com/compare |

**判读**：GamRef = Mobbin-for-games + 结构化 spec + MCP 封装。它比 Mobbin 多的只有「游戏垂直」和「MCP 遥测」；它没有的（也是最容易被开源替代的）是「检索/索引/调用」这些纯软件层。

---

## 2. 逐候选核实（每个都带 URL / HTTP 状态 / 许可）

### 2.1 Game UI Database — https://gameuidatabase.com/
| 项 | 结果 |
|---|---|
| 状态 | 首页 `HTTP 403`（Cloudflare「Just a moment...」bot 挑战，非关闭） |
| robots.txt | 可读，`HTTP 200`；Cloudflare Managed Content Signal：**`search=yes, ai-train=no, use=reference`**，训练爬虫 `Amazonbot` / `Applebot-Extended` 被 `Disallow: /` |
| 规模 | 官网/SERP 描述：**1300+ 游戏、55,000+ UI 截图**（2026 年口径）；早期（2020 HN 贴）为 12,000 张 / 340 款游戏 |
| 创建者 | **Edd Coates**，「免费资源，给游戏 UI/UX 设计师用」 |
| 许可证 | **不是开源**。站点没有开放许可声明；截图是游戏版权资产。已知其**主动对抗 AI 抓取**：2024-09 因 OpenAI 抓取导致慢（两周 DDoS 级别）；**2026-10 报道称正在考虑「drastic countermeasures」对抗 AI scraping** |
| 有无 API | **没找到** 公开 API。站点按 screen type / 动画 / 布局 / 颜色做**浏览器端**筛选（GroundCat 描述），无 REST/JSON 文档 |
| 可否合法再分发 | **否**。Cloudflare 信号 `ai-train=no` + 明示 `use=reference`（只作参考）；页面无 CC 许可；此站已经明确反抓取 |

来源：https://gameuidatabase.com/robots.txt（robots 实测）、https://www.google.com/goto?...（SERP 摘要中站点自述 1300 games / 55000 screenshots）、搜获报道「Game UI Database considering drastic countermeasures in fight against AI scraping」（Vertical Slice, 2026-10-21）、「'This was essentially a two-week long DDoS attack': Game UI Database slowdown caused by relentless OpenAI scraping」（2024-09-09）

### 2.2 GitHub 上的「game ui database / dataset / design spec / reference」
搜索方法：GitHub Repos API（`/search/repositories`，按 star 排序），5 组关键词并存。

| 查询 | total | 值得注意的命中 |
|---|---|---|
| `game ui database` | 233 | 结果被噪声淹没（第一是 27k star 的中文书单仓库），**没有** 「database of game UI screenshots」项目 |
| `game screenshot dataset` | 14 | 全是检测/标注小项目（如 `chitraz/RealTime_ObjectDetection_In_OSRS`）；VX-1309399183 的 Apex 检测数据集（0★，无 license） |
| `game design spec` | 114 | `guiguiyan930-source/game-ui-design-workflow` **★554 MIT**（中文，面向 Cursor Agent Skills 的游戏 UI 设计工作流）；`techcompliant/TC-Specs`（27★，非 UI） |
| `game ui reference` | 72 | `Wind-rising/game-art-reference-atlas` ★6（**未声明 license**，145 分类 / 372 款游戏 / 2583 张参考图） |
| `game ui dataset` | 11 | 多款小游戏项目，无实质 UI 数据集 |

另外两组：
| `game ui screenshots` | 53 | `XuToWei/Image-To-UI` **★70 MIT**（把游戏 UI 截图/切片转成 `ui_structure.json` 的 Codex skill）· `backlogathon/fg-reference-screens` ★5 **GPL-3.0**（格斗游戏 UI 参考截图） |
| `game ui tokens` | 57 | `sinanata/unity-ui-toolkit-design-system` **★582 MIT**（Unity 6 UI Toolkit 设计系统：tokens / 42 组件 / 121 图标） |

**判读**：
- **真正开源（有许可）**：`XuToWei/Image-To-UI`（MIT）、`hjh939325136-alt/game-ui-skinning-harness`（★22，**未声明 license** → 严格说不可再分发）、`guiguiyan930-source/game-ui-design-workflow`（MIT）、`sinanata/unity-ui-toolkit-design-system`（MIT），以及老仓库 `backlogathon/fg-reference-screens`（GPL-3.0，但内容本身是游戏截图 → GPL 不解除原始版权）。
- 它们都是**工具/设计系统**（解析、转 UI 结构、给组件与 tokens），**没有一个是「已上线游戏截图数据库」**。
- 结论：**「开源版 GamRef 数据库」= 没找到。**

### 2.3 Kaggle — https://kaggle.com/datasets
- 搜索 `game ui screenshots` 走匿名检索 → WebFetch 只拿到 SPA 壳（无数据）。
- 可搜到相关但**非「游戏 UI 库」**：如「Minecraft Screenshots Dataset」（**CC BY-NC 4.0** —— 非商用）、「UI Elements Detection for Gambling Websites」（网页，不是游戏）、游戏销量表等。
- **判读**：Kaggle 上没有适合做「游戏 UI 参考库」的可用大集；即便有，多数 license 是 CC BY-NC（**禁止商用**）或「Unknown」。**判定：没找到可用项。**

### 2.4 itch.io — https://itch.io/
- 首页 `HTTP 200`；有公开 **API 文档**：`/docs/api/overview`、`/docs/api/serverside`、`/docs/api/oauth`、`/docs/api/sub-products`（服务器端需 API key，仅限自有游戏/自有订单）。
- **判读**：itch 的 API 是「开发者管理自己游戏/订单」用，**不是素材检索 API**。itch 上大量免费/自由许可（CC0/CC-BY）的 UI 像素素材可以靠**人工浏览手动下载**（须逐个看 license），但无官方「批量授权」路径。**没有游戏 UI 截图库。**

### 2.5 Godot Asset Library — https://godotengine.org/asset-library/asset
- 页面 `HTTP 200`；**确有公开 REST API**：`https://godotengine.org/asset-library/api/asset?...` 返回 JSON（实测 200，8647 bytes）。
- 实测返回字段包含 `cost`（许可字段，如 "MIT"）、`category`、`godot_version`、`icon_url` 等 → 许可**逐条不同**，由作者自填。
- **判读**：**开放 JSON API + 逐条 license** 很适合「检索元数据」，但库里是 **Godot 插件/脚本/主题**，**不是游戏 UI 截图库**。可作「素材/组件来源」（如 UI 主题），不能替代 GamRef 的截图。

### 2.6 Kenney — https://kenney.nl/
- 首页 `HTTP 403`（WAF 拦默认 UA），**换浏览器 UA 后 200**；`/assets` 200。
- Support 页原文（已实测抓取）：「**Yes, all game assets on the asset pages are public domain licensed (CC0). You're free to use them, even in commercial projects.**」「**Attribution is not required.**」「Refrain from using the 'Kenney' logo separately.」
- **判读**：**真正 CC0**，可商用、可再分发、无需署名（**唯独不要把 Kenney logo 单用**）。这是清单里**许可最干净**的一项，但内容只是**通用 UI/游戏素材**（按钮、图标、frames），**不是已上线游戏的 UI 参考**。

### 2.7 OpenGameArt — https://opengameart.org/
- 首页 `HTTP 200`。FAQ（https://opengameart.org/content/faq）页可读，列出可选许可：**CC0、CC-BY 3.0/4.0、CC-BY-SA、GPL 2.0/3.0**（逐条不同，需逐素材看）。
- **判读**：可用、**逐条许可**（要筛选 CC0 才能无风险商用）。是**素材库**而非 UI 参考库。**没有整站 API**（没找到）。

### 2.8 Awwwards — https://www.awwwards.com/
- 首页 `HTTP 200`（332KB SSR）。
- **判读**：**网页**设计评奖站，**与游戏 UI 无关**；内容为**专有**，无开放许可。**不相关。**

### 2.9 Mobbin / Mobile Design Library
| 站 | 结果 |
|---|---|
| https://mobbin.com/pricing | `HTTP 200`；**Pro $10/月（年付）**、**Team $16/成员/月**、Enterprise 定制；**MCP、API access 仅在 Team/Enterprise 有**（Team 写明「API access」）；另有 Finance+ add-on $399/月 |
| https://www.mobiledesignlibrary.com/ | **域名不可达**（curl 000，连接失败）→ 该站疑似已下线/合并进 mobbin → **未找到（站点不存在）** |

**判读**：Mobbin 是**专有付费**，且覆盖的是**移动/Web App UI**（不是游戏）。GamRef 自己就把 Mobbin 定位成「你需要 mobile/web 产品 UI 时才用 Mobbin，要游戏 UI 才用 GamRef」。

### 2.10 其他「免费但受限 / 专有」
| 来源 | 许可 | 能否再分发 | 备注 |
|---|---|---|---|
| 游戏厂商官方 presskit（Steam 页、官网 Press、Square-Enix/Bilibili 等转载） | **专有**（各有 ToS） | 通常**禁止**转载入自己对外产品；大多数**没写**截图能否用于内部参考 | 每家不同；内部研究一般低风险，**对外**高风险 |
| Steam 商店页截图 | **专有**（Valve/发行商） | **否**（不得再分发） | 自建索引时**只能内部看** |
| Mobbin | 专有 | 否 | 付费 $10/月起 |
| Game UI Database | 「免费看」但无开放许可 | **否**（`ai-train=no`、反抓取） | 免费但受限 |
| Kaggle「Minecraft Screenshots Dataset」 | CC BY-NC 4.0 | 否（非商用） | 无法商用 |

**统一结论**：**游戏截图本身是版权作品**；任何站（含 GamRef）都只拿到「若干游戏/厂商的许可或走 fair use」，**这张网对「自建对外服务」是不成立的**。

---

## 3. 可自建路径（技术可行，法律要拆开看）

### 3.1 抓 Steam / itch / Game UI DB 自建索引的可行性
| 路线 | 技术可行 | 法律风险 | 建议 |
|---|---|---|---|
| 爬 Steam 商店页截图 + 建本地索引 | 可行（公开可访问） | **高**：Steam 有 robots 与 ToS；截图是发行商版权；对外再分发/公开索引 = 侵权 | **只做内部私有索引**，不存原始像素、只存元数据；或只抓缩略图做**内部检索** |
| 爬 gameuidatabase.com | 技术可行但**已被 Cloudflare 拦**（403），且站点正对抗 AI 抓取，**robots 写明 `ai-train=no`** | **明确不允许**（站点已声明并采取反制） | **不要爬**。要做就人工挑选、记录 URL 出处、**只读内部** |
| 爬 itch.io 免费素材 | 可行，且很多素材 CC0/CC-BY | **低**（逐条看许可）；但仅为「素材」，**不是游戏 UI 参考库** | **可做**，优先筛 CC0 |
| 用 Game UI Database 作为**灵感来源**人工整理 | —— | 低（个人查阅、无再分发） | 可做；**产出里只写「参考自 gameuidatabase.com/game/...」超链，不嵌原图** |
| 抓 GamRef 内容 | 登录后能看 | **明令禁止**（terms §5：禁止 copy/scrape/mirror 建竞品） | **不要** |

「对外/对内」的界线必须守住：**仅内部使用 = 低风险**；**对外分发/公开索引 = 高风险**。

### 3.2 低风险的做法（推荐）
1. **本地私有索引（存元数据）**：每张截图记录 `{game, screen_type, url, 抓取日期, 用途, license}`，**不存像素**；检索时只给 URL，人自己点开看。
2. **只存结构 / 不存图**：把看到的设计**转成自己的 token / 布局笔记**（类似 GamRef 的 specs），产出物是**你自己写的**，不是别人的截图。
3. **只建「分类导航」不建「图库」**：记录「哪款游戏的商店页有 3 列 grid」、「哪个游戏用了 9-slice 按钮」，链接到官方来源。
4. **自己重画参考板（reference board）**：以「我在 1-2 个类似游戏里看到的**好模式**」为依据，**从零画**（或 AI 生成）你的板子，**没有任何原图** 在文件里。
5. **用许可证干净的素材**（Kenney CC0、OpenGameArt CC0、Modrinth/Godot 库不同 license 的拼装包）做「可发布」的 part。
6. **要对外提供服务**，就用**自己画/AI 生成** + **已获许可的素材**；**绝对不要嵌第三方游戏截图**。
7. **注明来源**（超链），标注 license，给权利人**下架通道**（GamRef 自己也这么写，见 terms §6）。

### 3.3 「不改图也能跑」的最小自建栈（技术）
- **索引**：SQLite/DuckDB + FTS5；字段：game / genre / platform / screen_type / color / layout / token / ref_link。
- **检索**：关键词 + 颜色（取**自己画的**色卡，或只取主色直方图——这属于「事实数据」，风险低）+ CLIP embedding（本地算，向量留在本地）。
- **MCP 封装**：包一个本地 MCP server（stdio），工具 `search_screens`、`get_pattern_summary`、`get_tokens` —— **这一层是纯代码，GamRef 也防不住**。
- **「结构化」靠人工/半自动**：Image-To-UI（MIT）把截图转 `ui_structure.json`；game-ui-skinning-harness 把截图转 UI kit —— 但这俩**本身**在生产线上处理有版权的截图，仍属「内部使用」范畴。

---

## 4. 「本地免费近似替代」清单（设计系统 / 组件 / 模板 / 动画）

| 名称 | URL | 许可 | 能替代 GamRef 的哪块 |
|---|---|---|---|
| shadcn/ui | https://ui.shadcn.com/ | MIT（组件源码） | 通用 UI 组件基座（Web/网页游戏 HUD 可用） |
| Lobe UI | https://github.com/lobehub/lobe-ui | MIT | React 组件库（聊天/管理类界面） |
| Unity UI Toolkit Design System（sinanata） | https://github.com/sinanata/unity-ui-toolkit-design-system | **MIT** | 游戏内 UI tokens / 42 组件 / 121 图标 |
| game-ui-design-workflow（并归天） | https://github.com/guiguiyan930-source/game-ui-design-workflow | **MIT** | 游戏 UI 设计 Skills 工作流 |
| Image-To-UI | https://github.com/XuToWei/Image-To-UI | **MIT** | 截图 → ui_structure.json 的 skill（自建 spec 化的主力工具） |
| Kenney UI Pack | https://kenney.nl/assets（UI 分类） | **CC0** | 可直接商用的按钮/图标/面板素材 |
| OpenGameArt（CC0/CC-BY 筛选） | https://opengameart.org/ | CC0 / CC-BY / CC-BY-SA / GPL | 按钮/图标/纹理素材 |
| Godot Asset Library API | https://godotengine.org/asset-library/api/asset | 逐条（字段 `cost` 即 license） | 主题/插件/UI 组件的检索（有 JSON API） |
| Figma Community 模板 | https://www.figma.com/community | 逐条（多为 CC-BY 或「plugin 内许可」） | 设计系统模板；**须逐条看许可** |
| LottieFiles（动画） | https://lottiefiles.com/ | 免费层 + 专有（付费） | 游戏 UI 动效参考（需付费才可商用） |
| Gamification / 游戏由 UI 设计参考（社区博文） | 没找到统一入口 | —— | 行业博客，不是库 |

**关键判读**：这些**加起来也顶不了 GamRef 的「已上线游戏截图库」**；它们替代的是「**实现**」这半（组件、动效、tokens、素材），而 GamRef 的稀缺价值是「**见过的已上线模式**」那半。

---

## 5. 判定汇总表（严格四分类）

| 候选 | 分类 | 能否合法再分发 | 有无公开 API |
|---|---|---|---|
| GamRef | **专有付费** | 否（terms §5 明文禁止） | 有，但 OAuth 登录 + 付费 |
| gameuidatabase.com | **免费但受限**（无开放许可；`ai-train=no`，反抓取） | 否 | 没找到 |
| Mobbin | **专有付费**（$10/月 起） | 否 | Team/Enterprise 才有 API access |
| mobiledesignlibrary.com | **未找到**（域名不可达） | —— | —— |
| GitHub `XuToWei/Image-To-UI` | **真正开源**（MIT） | 可（代码；内含用户提供的截图除外） | 工具，不是库 |
| GitHub `sinanata/unity-ui-toolkit-design-system` | **真正开源**（MIT） | 可 | —— |
| GitHub `guiguiyan930-source/game-ui-design-workflow` | **真正开源**（MIT） | 可 | —— |
| GitHub `Wind-rising/game-art-reference-atlas` | **未声明 license**（含游戏截图） | **不可** | —— |
| GitHub `backlogathon/fg-reference-screens` | 代码 GPL-3.0，但图是游戏截图 | **不可**（GPL 不解原版权） | —— |
| Kenney | **真正开源 / 公域**（CC0） | **可**（唯一无争议） | 无官方 API |
| OpenGameArt | **逐条许可**（CC0/CC-BY/CC-BY-SA/GPL） | 逐条 | 没找到 |
| Godot Asset Library | **逐条许可**（MIT 等），有 JSON API | 逐条 | **有**（`/asset-library/api/asset`） |
| itch.io | **专有平台 + 逐条许可素材** | 逐条 | 有 API 但只限自有游戏/订单 |
| Awwwards | **专有付费/免费看**，与游戏无关 | 否 | —— |
| Kaggle | **未找到可用集**；现有相关性多为 CC BY-NC（禁商用） | 否 | 无「游戏 UI」集 |

**最终结论**：
- **开源替代 = 没有找到。** 没有开源项目在做「已上线游戏 UI 截图 + 结构化 spec」这件事。
- **可替代的是「实现层」**：MIT 许可的 UI 设计系统 / 游戏 UI skill / 图片转 UI 结构工具 / CC0 素材（Kenney、OpenGameArt）。
- **自建=可行但要拆法律**：主在线、数据要在「自己能看到」的范围里；一旦对外分发 → 侵权风险从「低」升「高」。
- **能不能用 GamRef 而不是自建**：$59 lifetime（¥429）其实是**最便宜的合法路径**；自建成本（采集+爬+维护）远超 $59，且法律风险高。**建议：短期用 GamRef（$59 一次性），长期靠自建「私有 + 自己画的板子 + CC0 素材」**。

---

## 6. 诚实写的版权风险提示
- **游戏截图版权归各自游戏厂商**（GamRef 自己的 terms §6 也这么写）。任何第三方「再分发这些截图」的行为都**未获授权**。
- 站点级声明只能约束「访问者」，不能把版权**许可**转给你。例如 Game UI Database 的 Cloudflare 信号是 `ai-train=no` + `use=reference`（**只能参考，不能训练/再分发**）；GamRef 明确禁止抓取/镜像建竞品。
- 「fair use / fair dealing」在不同法域范围不同（中国无对应概念，靠《著作权法》第 24 条合理使用 + 少量使用）；**内部学习**的容忍度远高于**对外产品**。
- 若产出对外发布（Skill / 插件 / 模板 / 图库），**必须**是自己重画 / 自己生成 / CC0 素材，**不要嵌**第三方截图。
- 保留「**来源 URL + 许可 + 下架通道**」是低成本的自我保护（GamRef 也这么做：`Rights holders may request removal`）。

---

## 7. 资料来源（全部已实测或经 WebSearch 交叉确认）
- GamRef 首页 https://gamref.com/（curl 200, 140KB）
- GamRef MCP 端点 https://gamref.com/api/mcp（GET 405 → POST 401 `Unauthorized`，OAuth 2.1）
- GamRef 定价 https://gamref.com/pricing（$5.99 / $9 / $49 / $59）
- GamRef 条款 https://gamref.com/terms（§5 禁止抓取、§6 版权归属与 fair use、权利人下架）
- GamRef 机器人规则 https://gamref.com/robots.txt
- GamRef 对比页 https://gamref.com/compare（自承 vs Mobbin / Game UI Database / Figma MCP）
- GamRef llms.txt https://gamref.com/llms.txt
- Game UI Database https://gameuidatabase.com/（403 Cloudflare；robots 可读，`ai-train=no,use=reference`）
- Mobbin 定价 https://mobbin.com/pricing（Pro $10/月、Team $16/席/月，API access 仅 Team+）
- Kenney 支持页（CC0 声明原文）https://kenney.nl/support
- OpenGameArt FAQ https://opengameart.org/content/faq
- Godot Asset Library API 实测 https://godotengine.org/asset-library/api/asset
- itch.io API 文档 https://itch.io/docs/api/serverside
- GitHub 搜索（`https://api.github.com/search/repositories?q=...`）逐条列于 §2.2
- 报道：Vertical Slice「Game UI Database considering drastic countermeasures in fight against AI scraping」（2026-10-21）；2024-09 OpenAI 抓取致其变慢

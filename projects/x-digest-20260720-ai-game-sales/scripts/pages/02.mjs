export default {
  id: "02",
  file: "sub-reports/02-gamref-alternatives.html",
  kicker: "分报告 二 · 竞品与替代",
  title: "GamRef 有没有开源替代：没有。能替代的是「实现」，不是「阅历」",
  subtitle: "逐个核实 14 个候选的数据来源与许可证，并实测了 GamRef 自己的定价、条款与 MCP 端点。答案很干脆：开源的那半是工具箱，稀缺的那半是别人的截图。",
  meta: "实测 2026-12-19 · curl 状态码 / terms 原文 / GitHub API / Crossref",
  sections: [
    { id: "verdict", title: "一句话结论", html: `
<p><strong>没找到能 1:1 替代 GamRef 的开源项目。</strong>原因不是没人做，而是它的护城河是<em>数据 + 逆向出来的结构</em>，不是代码。开源世界里全是「怎么把截图变成 UI 结构」的<span class="term" data-term="mcp">MCP</span>工具与设计系统，<strong>没有一个是「已上线游戏界面库」</strong>。</p>
<div class="kpi">
<div><b>0</b><span>开源同类库</span></div>
<div><b>4</b><span>真开源工具（MIT）</span></div>
<div><b>1</b><span>无争议素材库（CC0）</span></div>
<div><b>$59</b><span>GamRef 终身价（≈¥429）</span></div>
</div>
<p>换句话说：<strong>「检索/索引/调用」这一层谁都能写；「别人已经上线过的界面」这一层谁都不开源。</strong></p>
` },

    { id: "what", title: "先核实 GamRef 到底是什么", html: `
<table>
<thead><tr><th>项</th><th>实测结果</th><th>证据</th></tr></thead>
<tbody>
<tr><td>首页</td><td>HTTP 200，140,682 bytes（Next.js 服务端渲染）</td><td><a href="https://gamref.com/">gamref.com</a></td></tr>
<tr><td>MCP 端点</td><td>GET → <code>405 Allow: POST</code>；POST initialize → <strong>401 Unauthorized</strong>，要求 <span class="term" data-term="mcp">OAuth 2.1</span> 登录</td><td><a href="https://gamref.com/api/mcp">/api/mcp</a></td></tr>
<tr><td>规模宣称</td><td>「100k+ screens · Updated weekly」</td><td>首页 / pricing</td></tr>
<tr><td>内容形态</td><td>Screens / Specs / Tokens / States / Flows / MCP；自述「层级树、布局说明、组件规格」「颜色/字号/圆角/间距作为 <span class="term" data-term="token">design token</span>」「多状态机」</td><td>首页</td></tr>
<tr><td>定价</td><td>7 天 $5.99 ｜ 月 $9 ｜ 年 $49 ｜ <strong>终身 $59</strong>（首发 100 名，之后 $99）</td><td><a href="https://gamref.com/pricing">/pricing</a></td></tr>
<tr><td>支付</td><td>卡 / 支付宝 / 微信支付</td><td>/pricing</td></tr>
<tr><td>数据来源声明</td><td>「Content is curated from various sources and updated over time.」<strong>不披露具体来源游戏与授权方</strong></td><td><a href="https://gamref.com/terms">/terms</a></td></tr>
<tr><td>版权立场</td><td>明文：<strong>第三方游戏 UI 与截图版权归各自权利人，GamRef 不拥有</strong>；权利人可要求下架；允许「设计研究与自建产品（符合 fair use）」</td><td>/terms §6</td></tr>
<tr><td>禁止条款</td><td>禁止 copy / scrape / mirror / 批量下载建竞品或独立归档；禁止用其内容训练模型；禁止转售 API</td><td>/terms §5</td></tr>
<tr><td>robots.txt</td><td><code>Disallow: /api/ /discover/ /game/ /account/ /oauth/</code></td><td>/robots.txt</td></tr>
</tbody>
</table>
<p><strong>判读</strong>：GamRef ≈「游戏版 Mobbin」+ 结构化 <span class="term" data-term="spec">Spec</span> + MCP 封装。它多出来的只有「游戏垂直」和「MCP 遥测」。</p>
` },

    { id: "cands", title: "14 个候选，逐个核实", html: `
<p>四类分开写：<strong>真开源</strong>（有明确许可）/ <strong>免费但受限</strong>（能看，不能拿）/ <strong>专有付费</strong> / <strong>没找到</strong>。每一项都实际请求过页面或 API。</p>

<h3>① 游戏 UI 参考站</h3>
<table>
<thead><tr><th>候选</th><th>分类</th><th>实测</th></tr></thead>
<tbody>
<tr><td>Game UI Database<br><a href="https://gameuidatabase.com/">gameuidatabase.com</a></td><td><strong>免费但受限</strong></td><td>首页 403（Cloudflare 挑战）；robots 可读，Cloudflare 内容信号为 <code>ai-train=no, use=reference</code>；规模 1300+ 游戏 / 55,000+ 截图；<strong>无公开 API</strong>；已报道正在对抗 AI 抓取（2026-10）</td></tr>
<tr><td>Mobbin<br><a href="https://mobbin.com/pricing">mobbin.com</a></td><td><strong>专有付费</strong></td><td>Pro $10/月、Team $16/席/月；API access 仅 Team 及以上；覆盖的是移动/Web App，<strong>不是游戏</strong></td></tr>
<tr><td>mobiledesignlibrary.com</td><td><strong>没找到</strong></td><td>域名不可达（curl 返回 000）</td></tr>
<tr><td>Awwwards</td><td><strong>专有</strong></td><td>200，但是「网页」评奖站，与游戏 UI 无关</td></tr>
</tbody>
</table>

<h3>② GitHub 上有没有「游戏 UI 截图库」</h3>
<p>用仓库搜索 API 跑了 7 组关键词（<code>game ui database</code> / <code>game screenshot dataset</code> / <code>game design spec</code> / <code>game ui reference</code> / <code>game ui dataset</code> / <code>game ui screenshots</code> / <code>game ui tokens</code>）。结果很一致：命中的全是<strong>工具与设计系统</strong>，不是数据集。</p>
<table>
<thead><tr><th>仓库</th><th>许可</th><th>它是什么</th></tr></thead>
<tbody>
<tr><td>XuToWei/Image-To-UI</td><td><strong>MIT</strong></td><td>把游戏 UI 截图/切片转成 <code>ui_structure.json</code> 的 skill——自建 spec 化的主力工具</td></tr>
<tr><td>sinanata/unity-ui-toolkit-design-system</td><td><strong>MIT</strong></td><td>Unity 6 UI Toolkit 设计系统：tokens / 42 组件 / 121 图标</td></tr>
<tr><td>guiguiyan930-source/game-ui-design-workflow</td><td><strong>MIT</strong></td><td>面向 Cursor Agent 的游戏 UI 设计工作流</td></tr>
<tr><td>Wind-rising/game-art-reference-atlas</td><td><strong>未声明许可</strong>（内含游戏截图）</td><td>145 分类 / 372 款游戏 / 2583 张参考图 —— <strong>没许可 = 不可再分发</strong></td></tr>
<tr><td>backlogathon/fg-reference-screens</td><td>代码 GPL-3.0，图是游戏截图</td><td>格斗游戏 UI 参考图 —— <strong>GPL 不解原始版权</strong></td></tr>
</tbody>
</table>

<h3>③ 素材库（能合法用，但不是「已上线界面」）</h3>
<table>
<thead><tr><th>候选</th><th>许可</th><th>能否商用再分发</th></tr></thead>
<tbody>
<tr><td><a href="https://kenney.nl/">Kenney</a></td><td><strong><span class="term" data-term="cc0">CC0</span></strong>（官网 Support 页原文：public domain licensed (CC0), free to use even in commercial projects, attribution not required）</td><td><strong>能</strong>——清单里唯一无争议的一项。但只是通用素材，不是别人的界面</td></tr>
<tr><td><a href="https://opengameart.org/">OpenGameArt</a></td><td>逐条：CC0 / CC-BY / CC-BY-SA / GPL</td><td>逐条判断，CC0 才安全</td></tr>
<tr><td><a href="https://godotengine.org/asset-library/asset">Godot Asset Library</a></td><td>逐条，字段 <code>cost</code> 即许可；<strong>有 JSON API</strong>（实测 200）</td><td>逐条；适合检索元数据，不是截图库</td></tr>
<tr><td><a href="https://itch.io/">itch.io</a></td><td>平台专有 + 素材逐条</td><td>有 API，但只限「自有游戏/订单」，不是素材检索 API</td></tr>
</tbody>
</table>

<h3>④ 数据集</h3>
<p>Kaggle 上没有可用的「游戏 UI」大集；能搜到的相关集多为 <strong>CC BY-NC</strong>（禁止商用）或许可不明。<strong>判定：没找到。</strong></p>
` },

    { id: "build", title: "可自建路径：技术可行，法律要拆开", html: `
<table>
<thead><tr><th>路线</th><th>技术</th><th>法律</th><th>建议</th></tr></thead>
<tbody>
<tr><td>爬 Steam 商店页截图建索引</td><td>可行</td><td><strong>高</strong>：截图是发行商版权，对外再分发=侵权</td><td>只做<strong>私有</strong>索引，不存像素</td></tr>
<tr><td>爬 Game UI Database</td><td>技术上可行但已被 Cloudflare 拦（403），站点正对抗 AI 抓取</td><td><strong>明确不允许</strong>（<code>ai-train=no</code>）</td><td><strong>不要爬</strong></td></tr>
<tr><td>抓 itch.io 免费素材</td><td>可行</td><td><strong>低</strong>（逐条看许可）</td><td><strong>可做</strong>，优先 CC0</td></tr>
<tr><td>抓 GamRef 内容</td><td>登录后能看</td><td><strong>明令禁止</strong>（terms §5）</td><td><strong>不要</strong></td></tr>
</tbody>
</table>
<p>界线只有一句：<strong>仅内部使用 = 低风险；对外分发 = 高风险。</strong>中国《著作权法》第 24 条的<span class="term" data-term="fairuse">合理使用</span>是封闭列举，没有「做检索库对外卖」这一项。</p>

<h3>低风险做法（我推荐的四条）</h3>
<ol>
<li><strong>本地私有索引，只存元数据</strong>：<code>{game, screen_type, url, 抓取日期, license}</code>，不存像素；检索只给链接。</li>
<li><strong>只存结构，不存图</strong>：把看到的设计转成<em>自己写的</em> token 与布局笔记——产出物是原创的。</li>
<li><strong>自己重画参考板</strong>：以「我在两款类似游戏里看到的好模式」为依据，从零画或 AI 生成，文件里没有原图。</li>
<li><strong>对外只用 CC0 素材 + 自产内容</strong>，并保留「来源 URL + 许可 + 下架通道」。</li>
</ol>
<p>技术上最小的自建栈：SQLite FTS5 做关键词检索 + 本地 CLIP 向量做相似检索 + 一个 stdio 的 MCP server 暴露 <code>search_screens</code> / <code>get_pattern_summary</code> / <code>get_tokens</code>。<strong>封装层是纯代码，本来就不构成壁垒。</strong></p>
` },

    { id: "local", title: "本地免费近似替代：能顶「实现」那一半", html: `
<table>
<thead><tr><th>来源</th><th>许可</th><th>顶得住哪一块</th></tr></thead>
<tbody>
<tr><td>Unity UI Toolkit Design System（上面那个仓库）</td><td>MIT</td><td>游戏内 UI 的 token 与组件规格</td></tr>
<tr><td>Image-To-UI</td><td>MIT</td><td>把截图转成结构 JSON（自建 spec 的主力）</td></tr>
<tr><td>Kenney UI Pack</td><td>CC0</td><td>可直接商用的按钮/图标/面板</td></tr>
<tr><td>shadcn/ui、Lobe UI</td><td>MIT</td><td>网页类 HUD / 后台界面组件</td></tr>
<tr><td>Godot Asset Library API</td><td>逐条</td><td>主题与 UI 组件的元数据检索</td></tr>
<tr><td>LottieFiles</td><td>免费层 + 专有</td><td>动效参考（商用需付费）</td></tr>
</tbody>
</table>
<p>还有一项我们其实已经有了：本机装的 <code>gamref-game-design</code> skill，里面写了七条不依赖 MCP 的通行做法（一击一个主意、结算页是停顿不是菜单、常驻只留三样、奖励要有层级差……）。它顶不了「库」，但能顶「下笔前先按行业共识审一遍」。</p>
<p>但要说清楚：<strong>这些加起来也顶不了 GamRef 的核心价值</strong>。它们替代的是「怎么实现」，替代不了「别人已经验证过的界面长什么样」。后者只能靠阅历，不能靠开源。</p>
` },

    { id: "risk", title: "必须如实说的版权风险", html: `
<ul>
<li>游戏截图版权归各游戏厂商。GamRef 自己的 terms §6 就写着「不拥有」——<strong>这不是授权，是风险自留</strong>。</li>
<li>站点级声明只约束访问者，不能把版权许可转给你。Game UI Database 的信号是 <code>use=reference</code>，意思是<strong>只能看，不能拿</strong>。</li>
<li>「fair use / fair dealing」在不同法域范围不同，中国没有对应概念，靠第 24 条少量使用。<strong>内部学习</strong>的容忍度远高于<strong>对外产品</strong>。</li>
<li>若对外发布（skill / 插件 / 模板 / 图库），<strong>必须</strong>是自己重画、自己生成或 CC0 素材，不能嵌第三方截图。</li>
</ul>
<div class="note">这一节不是免责声明，是决策依据：它直接决定了下一节的结论——我们不做 GamRef 的克隆。</div>
` }
  ],
  footNote: `<p>完整清单（含 HTTP 状态码、GitHub 搜索命中数、每条 URL）见 <code>notes/02-gamref-alternatives.md</code>，227 行。</p>`
};

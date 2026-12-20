export default {
  id: "report",
  file: "report.html",
  kicker: "总报告 · 2026-12-20",
  title: "AI 游戏、游戏参考库、与卖东西这件事",
  subtitle: "五条推文、一个我们没有的数据库、一门被算法关上的生意。结论先行：三条「不做」，五条「改」，每一条都指得到一手证据。",
  meta: "六件调研 · 外链逐个实测 · 2 篇论文经 Crossref 核验",
  sections: [
    { id: "bottom", title: "结论先行", html: `
<div class="kpi">
<div><b>0</b><span>GamRef 的开源同类</span></div>
<div><b>不做</b><span>自运营 GamRef</span></div>
<div><b>¥34.3/h</b><span>虚拟资料真实时薪</span></div>
<div><b>¥52.5/h</b><span>B2B 定制真实时薪</span></div>
<div><b>5</b><span>条可落地改进</span></div>
</div>
<ol>
<li><strong>五条推文的价值都不在「知识」，在「一个能立刻照做的动作」。</strong>收藏数普遍高于点赞（161/122、354/279、519/657、1710/1298），读者存的是「我打算做」。其中对五色玉匣最相关的是 luxiya 那篇 7 章长文，它把「AI 游戏为什么廉价」拆成四个可修的病因。</li>
<li><strong>GamRef 没有开源替代。</strong>开源的是「把截图转成结构」的工具（MIT）与 CC0 素材；没有人开源「已上线游戏界面库」。它的护城河是数据与阅历，不是代码。</li>
<li><strong>我们自己做 GamRef：不做。</strong>法律上不能对外分发他人截图；经济上首年成本 ¥20–35 万，而对手把价格钉在 <strong>$59 终身（≈¥429）</strong>，回本要 500–700 个付费用户；战略上我们的优势是「会做」不是「有库」。</li>
<li><strong>小红书卖虚拟资料：能赚，但 2026 年新人进不去。</strong>类目要求 1000 粉 + 月流水 6000 + 执照；个人店禁售教育类；商业化笔记不推流。我们找遍全网<strong>找不到一条带账号名 + 后台截图的收入样本</strong>。这门生意是头部通吃、长尾为零。</li>
<li><strong>学销售的最短路径是三本书 + 一张异议卡 + 30 次真实触达。</strong>可验证的标准只有一条：能在一次真实对话里问出<strong>预算 / 决策人 / 时间表</strong>，并对一个具体异议<strong>不降价</strong>地回应。</li>
<li><strong>第一件要改的事：给五色玉匣加一个「品质门禁」</strong>（<code>check-quality.js</code>）。不是加功能，是把「质感」变成 8 项能自动查、8 项只能人工看的清单——没有门禁，之前做的美术会慢慢退化回去。</li>
</ol>
` },

    { id: "tweets", title: "一 · 五条推文：逐条核到了什么", html: `
<table>
<thead><tr><th>推文</th><th>核心主张</th><th>最有价值的一条</th></tr></thead>
<tbody>
<tr><td><a href="https://x.com/Miduowa/status/2134232302171660437">@Miduowa</a><br>71,191 浏览</td><td>把一篇长文丢给 AI，逼它给自己做分层 + 30 天变现计划</td><td><strong>扒到了原文</strong>：不是中文文章，是 Elad Gil 的《AI 10X in 2027》，马斯克回复 "Sounds about right"；文章确有「99% / 1% / 0.0001%」一节，但只是全文一小段</td></tr>
<tr><td><a href="https://x.com/nana_ai_diary/status/2134228748329525467">@nana_ai_diary</a><br>18,971 浏览</td><td>结合维果茨基<span class="term" data-term="zpd">最近发展区</span>，每天让 AI 写一篇你不知道的事</td><td>配图暴露了矛盾：原始提示词只有一句话，长版本是二次包装。<strong>它是内容选题机器，不是学习机器</strong></td></tr>
<tr><td><a href="https://x.com/crtvTeknologist/status/2134072410643013779">@crtvTeknologist</a><br>23,383 浏览</td><td>25 秒视频：撕开镭射卡包，卡片倾斜时产生<span class="term" data-term="parallax">视差</span></td><td><strong>抽卡的爽感可以不靠数值，只靠材质与视差</strong>：撕口 + 分层位移 + 虹彩边框 + 稀有度刻度，四件套在 Canvas 2D 里都能做</td></tr>
<tr><td><a href="https://x.com/luxiya0102/status/2134149834861093084">@luxiya0102</a><br>9,118 浏览</td><td>7 章长文：AI 游戏为什么有廉价感</td><td>四个病因（画风不统一/交互无反馈/动效无节奏/细节无标准）+ <strong>「一个游戏真正的品质，往往是被最差的体验环节拉低」</strong> + 「Agent 不应该自己给自己打高分」</td></tr>
<tr><td><a href="https://x.com/mentalium_/status/2133984213963526447">@mentalium_</a><br>88,682 浏览</td><td>6 张图、19 节：如何用 AI 学任何东西</td><td>唯一带学术引用的一条：GPT 练习时 <strong>+48%</strong>、拿走工具考试 <strong>−17%</strong>（PNAS 2025，DOI 已核）；<strong>「无援助得分」</strong>是唯一可验证的「学会了」</td></tr>
</tbody>
</table>
<p>细节见 <a href="sub-reports/01-x-posts.html">分报告一</a>。这里只说一句共同点：<strong>它们卖的都是动作，不是观点。</strong>这正是我们内容号最缺的东西。</p>
` },

    { id: "gamref", title: "二 · GamRef 有没有开源替代：没有", html: `
<p><span class="term" data-term="grf">GamRef</span> 是游戏版的 Mobbin + 结构化 <span class="term" data-term="spec">Spec</span> + <span class="term" data-term="mcp">MCP</span> 封装：10 万+ 已上线游戏界面截图，加上层级树、<span class="term" data-term="token">design token</span>、多状态机。</p>
<h3>四个关键事实（全部实测）</h3>
<ul>
<li>MCP 端点存在，但 GET 返回 <code>405</code>，POST 返回 <strong>401</strong>，必须 OAuth 登录——不是免费接口。</li>
<li>定价 7 天 $5.99 / 月 $9 / 年 $49 / <strong>终身 $59</strong>。这个终身价把整个品类的天花板钉住了。</li>
<li>条款 §6 自己写着：<strong>第三方游戏 UI 与截图的版权归各自权利人，GamRef 不拥有</strong>。</li>
<li>GitHub 搜 7 组关键词：命中全是「把截图转成 UI 结构」的工具（MIT），<strong>没有一个是「已上线游戏界面库」</strong>。</li>
</ul>
<h3>四分类清单（严格区分）</h3>
<table>
<thead><tr><th>类别</th><th>代表</th><th>能再分发吗</th></tr></thead>
<tbody>
<tr><td>真开源（MIT）</td><td>Image-To-UI、Unity UI Toolkit Design System、game-ui-design-workflow</td><td>代码可以；里面的截图不行</td></tr>
<tr><td>真开源 + 无争议素材（<span class="term" data-term="cc0">CC0</span>）</td><td>Kenney（官网原文：public domain, commercial ok, attribution not required）</td><td><strong>可以</strong></td></tr>
<tr><td>免费但受限</td><td>Game UI Database（<code>ai-train=no, use=reference</code>，正在对抗 AI 抓取）</td><td>不能</td></tr>
<tr><td>专有付费</td><td>GamRef、Mobbin（$10/月起）</td><td>不能</td></tr>
</tbody>
</table>
<p>另外要记一笔：<strong>我们本机已经装了一个 <code>gamref-game-design</code> skill</strong>，里面有七条不依赖 MCP 的通行做法（一击一个主意、结算页是停顿不是菜单、常驻只留三样…）。所以「本地免费近似替代」这一项，我们已经有了一个可用版本。</p>
<p>另外，法律风险必须说清：抓取并再分发受版权保护的游戏截图，可能构成侵权；中国《著作权法》第 24 条的<span class="term" data-term="fairuse">合理使用</span>是封闭列举，没有「做检索库对外卖」。<strong>内部看＝低风险，对外分发＝高风险。</strong></p>
<p>细节见 <a href="sub-reports/02-gamref-alternatives.html">分报告二</a>。</p>
` },

    { id: "feas", title: "三 · 自运营 GamRef：不做（三条理由任一单独成立）", html: `
<table>
<thead><tr><th>角度</th><th>结论</th><th>关键数字</th></tr></thead>
<tbody>
<tr><td>数据与法律</td><td>拿得到，不能对外用</td><td>版权归厂商；无「UI 截图商用授权」这种商品；合理使用不覆盖</td></tr>
<tr><td>成本</td><td>首年 ¥20–35 万</td><td>采集 ¥1.5 万 + 打标 ¥1.3–6.6 万 + 结构化 ¥10–20 万 + 维护 ¥4,000/月；需 <strong>500–700 个付费用户</strong>回本</td></tr>
<tr><td>差异化</td><td>优势在「会做」，不在「有库」</td><td>中国色审美、微信小游戏上线经验、1400+ 断言自检——全是能力，不是数据</td></tr>
<tr><td>变现</td><td>五条路径只做三条</td><td>不做：订阅、卖截图库 skill；做：品质验收 skill、企业交付附赠、内部品质门禁</td></tr>
</tbody>
</table>
<p><strong>一句话</strong>：买它的检索能力（$59 ≈ ¥429），卖我们的判断力。这是唯一算得过账的组合。</p>
<p>细节见 <a href="sub-reports/03-gamref-feasibility.html">分报告三</a>。</p>
` },

    { id: "sales", title: "四 · 学销售：三本书、一张异议卡、30 次触达", html: `
<h3>先纠错（否则会买错书）</h3>
<ul>
<li>《产品的视角》作者是<strong>后显慧</strong>，不是梁宁；梁宁的书是《真需求》。</li>
<li>Hormozi <strong>没有</strong>《Grand Slam Offer》这本书——它是《$100M Offers》里的框架。</li>
<li>「小切口」出自王梦珂《爆款》，是内容原则，不是杨昌的销售方法论。</li>
</ul>
<h3>三本书各解决一件事</h3>
<table>
<thead><tr><th>书</th><th>解决</th><th>只记一件事</th></tr></thead>
<tbody>
<tr><td>$100M Offers（Hormozi）</td><td>定价</td><td><span class="term" data-term="valueeq">价值等式</span>：四个变量任一改善都能提价，而不是只能降价</td></tr>
<tr><td>Never Split the Difference（Voss）</td><td>异议</td><td><span class="term" data-term="tactical">战术同理心</span>：用「我该怎么把它做到你的预算内」把难题还回去</td></tr>
<tr><td>SPIN Selling（Rackham）</td><td>提问</td><td>决定大单成败的是「影响」类问题，不是关系好坏</td></tr>
</tbody>
</table>
<h3>虚拟资料这笔账</h3>
<p>规则层面 2026 年已关门：电子资源类目要 1000 粉 + 月流水 6000 + 执照；个人店禁售教育类；商业化笔记不推流。我们的实测：虚拟资料 <strong>¥34.3/h</strong>，B2B 定制 <strong>¥52.5/h</strong>，小工具 ¥2.9/h，小程序流量主 ¥1.0/h。</p>
<blockquote><p>虚拟资料「能赚钱」是存量盘的事实；「能新入场」是伪命题。<strong>别把它当收入线，把它当内容素材与作品集。</strong></p></blockquote>
<h3>差异化一句话</h3>
<p><strong>「别人卖资料，我们卖一张能被验收的交付单。」</strong>换品类，价格锚就从 ¥9.9 跳到 ¥6,800。</p>
<p>细节（含 30 天逐日表与四级验收）见 <a href="sub-reports/04-learning-sales.html">分报告四</a>。</p>
` },

    { id: "do", title: "五 · 五条线要改什么", html: `
<table>
<thead><tr><th>项目</th><th>第一件事</th><th>验收</th></tr></thead>
<tbody>
<tr><td>五色玉匣</td><td>Art Bible 文件化 + <code>check-quality.js</code>（8 项自动 / 8 项人工）+ 反馈四件套 + 抽卡四段视差</td><td>静态扫描禁裸色值；新套件绿；抽卡四段总时长 800–1000ms</td></tr>
<tr><td>记账小程序</td><td>卡片三拍（0.96→1.02→高光）+ 四件套覆盖四个入口 + 轻视差</td><td><code>node scripts/check.js</code> 新增 8 项全绿；真机 0 console error</td></tr>
<tr><td>企业 AI 服务</td><td>报价单加「一行时薪」；21 题验收加「关掉 AI 再做一遍」</td><td>报价单三档都有时薪；验收单有「无援助得分」列</td></tr>
<tr><td>小红书内容号</td><td>新栏目《我不知道的事》+ 标题去「汇报化」</td><td>连续 3 天产出；每篇 1 个可点来源</td></tr>
<tr><td>skills</td><td><code>game-ui-quality-gate</code>（可售）+ <code>zpd-daily-article</code></td><td>对真实界面跑一遍：每条判定带证据，且给出一条「不通过」</td></tr>
</tbody>
</table>
<p>正文已写进各项目自己的 spec。索引见 <a href="sub-reports/06-improvements.html">分报告五</a>。</p>
` },

    { id: "method", title: "六 · 方法与证据：哪些是实测，哪些是二手", html: `
<table>
<thead><tr><th>结论</th><th>证据等级</th><th>来源</th></tr></thead>
<tbody>
<tr><td>五条推文的原文与数据</td><td><strong>一手</strong></td><td>fxtwitter 公开接口返回的 JSON（存 <code>notes/raw/</code>）</td></tr>
<tr><td>被疯传的原文章</td><td><strong>一手</strong></td><td>blog.eladgil.com 正文（curl 200 / 312KB）</td></tr>
<tr><td>两篇论文（Bastani 2025 / Roediger 2006）</td><td><strong>一手</strong></td><td>Crossref API 返回标题、刊物、日期</td></tr>
<tr><td>GamRef 定价、条款、MCP 端点</td><td><strong>一手</strong></td><td>curl 实测状态码 + terms 原文</td></tr>
<tr><td>GitHub 有无同类库</td><td><strong>一手</strong></td><td>仓库搜索 API，7 组关键词</td></tr>
<tr><td>许可证（MIT / CC0 / 未声明）</td><td><strong>一手</strong></td><td>仓库 LICENSE 与官网原文</td></tr>
<tr><td>小红书电子资源类目门槛</td><td>二手（方向可信）</td><td>三篇互相一致的转述；<strong>未拿到规则中心原文</strong></td></tr>
<tr><td>虚拟资料收入样本</td><td><strong>没找到</strong></td><td>按「账号名 + 后台截图 + 可复算」三条筛，0 命中</td></tr>
</tbody>
</table>
<p>方法上有一条自我约束：<strong>凡是图片里的信息，我都逐张看过；凡是图片里的文字（如 luxiya 第 7 章的提示词），如果没有文字版，我就写「没取得」，不猜、不 OCR 凑字数。</strong></p>
` },

    { id: "gap", title: "七 · 未取得与存疑（如实列出）", html: `
<ul>
<li><strong>「1782 万浏览」</strong>：Miduowa 的说法，我没拿到 X 后台证据；同期转述帖写的是 1474 万。</li>
<li><strong>万维钢原视频</strong>：只有卡兹克在 X 上的转述，未找到原始链接。</li>
<li><strong>luxiya 第 7 章的可交 Codex 提示词</strong>：原文是图片，未转文字。</li>
<li><strong>luxiya 评分权重表的具体数值</strong>：同上，不引用具体数字。</li>
<li><strong>小红书规则中心原文</strong>：需登录，用的是三篇一致的二手转述（已在分报告四标注）。</li>
<li><strong>个人主体能否接蒲公英定制商单</strong>：未核实。</li>
<li><strong>GamRef 的用户量</strong>：未披露，所以「回本需要 500–700 个用户」这个数字是<em>我们的测算</em>，不是它的实际用户数。</li>
</ul>
<p>这些不影响上面任何一条结论的成立——因为结论都用的是多来源交叉后的方向，而不是单点数字。</p>
` }
  ],
  footNote: `<p>分报告：<a href="sub-reports/01-x-posts.html">一 五条推文</a> · <a href="sub-reports/02-gamref-alternatives.html">二 开源替代</a> · <a href="sub-reports/03-gamref-feasibility.html">三 自运营评估</a> · <a href="sub-reports/04-learning-sales.html">四 学销售</a> · <a href="sub-reports/06-improvements.html">五 改进清单</a>。一手笔记在 <code>notes/</code>，图片证据在 <code>assets/</code>。</p>`
};

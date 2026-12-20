export default {
  id: "01",
  file: "sub-reports/01-x-posts.html",
  kicker: "分报告 一 · X 内容调研",
  title: "五条推文：它们卖的都是「一个可以立刻照做的动作」",
  subtitle: "逐条核验原文、扒到被疯传的那篇文章、读完一篇 7 章长文、逐张读完 6 张学习图，并给每条标了「哪一句能迁移到我们身上」。",
  meta: "抓取 2026-12-19 · fxtwitter 公开接口 · 图片 8 张 / 视频 1 段 25 秒",
  sections: [
    { id: "how", title: "怎么核的，核到什么程度", html: `
<p>五条推文全部用 <code>curl -s https://api.fxtwitter.com/&lt;user&gt;/status/&lt;id&gt;</code> 拿原始 JSON（存在 <code>notes/raw/*.json</code>），不用任何第三方转述。区别在于「读到多深」：</p>
<table>
<thead><tr><th>推文</th><th>读到的深度</th><th>没做到的</th></tr></thead>
<tbody>
<tr><td>@Miduowa</td><td>原文 + 两张配图（GPT 输出）+ <strong>扒到被引用的原文章全文</strong></td><td>「1782 万浏览」这个数字没拿到后台证据</td></tr>
<tr><td>@nana_ai_diary</td><td>原文 + 配图（含卡兹克 X 帖 + 小红书正文数据）</td><td>万维钢原视频链接没找到</td></tr>
<tr><td>@crtvTeknologist</td><td>下载 1080×1080 视频，抽 9 帧逐帧看</td><td>技术实现栈是推断，作者没说</td></tr>
<tr><td>@luxiya0102</td><td><strong>全文 7 章读完</strong>（r.jina.ai 抓推文页绕过登录墙）</td><td>第 7 章提示词是图片、评分权重是图片，<strong>不猜</strong></td></tr>
<tr><td>@mentalium_</td><td><strong>6 张信息图逐张读完</strong>，19 节全部记录</td><td>无（两个学术引用已用 Crossref 核验）</td></tr>
</tbody></table>
<p>四张图、六张图、一段视频都真的看了，不是为了凑数——下面每条结论都能指到具体帧或具体段落。</p>
` },

    { id: "t1", title: "一 · Miduowa：把一篇长文变成一次自我审计", html: `
<p><strong>核心主张</strong>：不要去「学 AI 用法」，先搞清楚自己在哪一层。她把一篇长文丢给 GPT，加一段话逼它说实话，产出物是一份带金额的计划。</p>
<p><strong>原文关键词句</strong>：「我属于 99%、1% 还是 0.0001% 的 AI 用户？哪些用法在浪费时间？2027 年之前，我靠 AI 能赚多少钱？给我制定一份具体的 30 天变现计划。<em>别哄我，只说实话。</em>」</p>

<h3>扒到了她说的那篇文章</h3>
<p>不是中文文章，是 <strong>Elad Gil 2026-12-17 的长文《AI 10X in 2027》</strong>（<a href="https://blog.eladgil.com/p/ai-10x-in-2027">blog.eladgil.com</a>，curl 实测 200 / 312KB，正文已存本地）。马斯克在那条推文下回复 <strong>"Sounds about right"</strong>——这是「连马斯克都转发」的出处。</p>
<p>文章里确实有一节标题就叫 <strong>The 99%, 1%, 0.0001% of AI</strong>，原话三句：</p>
<blockquote>
<p>"Most people - the 99% of AI, who will use chatGPT or Claude and Muse or Instinct."</p>
<p>"The 1% of AI will be massively accelerated. These are people who go AI native and adopt tools aggressively."</p>
<p>"There will also be the 0.0001% of AI - people who work at the 2 or 3 or 4 big SOTA labs and have early model access."</p>
</blockquote>
<p>但要注意：<strong>这一节只是全文的一小段</strong>。全文主线是「能力指数增长 vs 传播线性增长」造成两个鸿沟——理解鸿沟（实验室领先湾区 AI 六个月，领先科技圈一年，领先世界更久）和部署鸿沟。分层只是这个论点的副产品。</p>

<h3>配图是被二次加工的，别当原文看</h3>
<p>两张配图是 GPT 的输出，不是文章截图。里面那份「合计 8,990 元」的计划是这么拆的：商业合作 5 单 × 800 元 + 数字产品 100 份 × 19.9 元 + 联盟推广 2,000 元，并且自己加了一句「这是挑战目标，实际收入也可能为零」。</p>
<p><strong>这正是这条推文最值得学的地方</strong>：它没有停在「醍醐灌顶」，而是逼出一个<em>可被证伪的数字结构</em>。8,990 元大概率是编的，但「三条收入腿 + 每腿的单价 × 数量」这个框架可以照搬。</p>

<h3>可迁移性（逐条给判断）</h3>
<table>
<thead><tr><th>对象</th><th>能不能用</th><th>怎么用</th></tr></thead>
<tbody>
<tr><td>企业 AI 服务</td><td><strong>能，但要换问法</strong></td><td>把「我在哪一层」换成「我们公司现在哪一步还在用人手做、AI 已经能做的」。它给的是自审框架，不是话术</td></tr>
<tr><td>记账小程序 / 五色玉匣</td><td>不能</td><td>这是个人能力自审，与产品无关</td></tr>
<tr><td>小红书内容号</td><td><strong>能，是现成的选题</strong></td><td>「我把 99%/1%/0.0001% 那篇文章丢给 AI，让它给我算了一份 30 天计划，结果它说我最大的问题是……」——带截图，天然有钩子</td></tr>
</tbody>
</table>
<div class="note"><strong>说实话的那一段</strong>：这条推文对我们的真正价值不是「AI 分层」，是它的最后一句自评——「你每天研究别人做出来的 AI 产品，免费帮他们获取流量，却还没有一个真正属于自己的产品」。这句话放在我们身上要改一个字：我们有自己的产品，但<strong>还没有一个真正卖出去的产品</strong>。</div>
` },

    { id: "t2", title: "二 · nana_ai_diary：一条内容选题机器，不是学习机器", html: `
<p><strong>核心主张</strong>：人问不出「自己不知道自己不知道」的东西，所以让 AI 主动投喂<em>认知盲区</em>，每天一篇。</p>
<blockquote><p>「请基于你对我的了解，结合维果茨基的「<span class="term" data-term="zpd">最近发展区</span>」理论，每天为我写一篇拓展我认知边界的文章。主动探索那些我尚未掌握、但经过适当引导和独立思考就能理解的知识，动态调整学习难度，通过案例、反问和跨学科联想，引导我深入思考。」</p></blockquote>

<h3>配图里藏着一条矛盾</h3>
<p>配图是张手机截图：X 上 <strong>数字生命卡兹克（@Khazix0918）</strong> 的帖子 + 一张微信对话 + 小红书正文。图里给的是<strong>两个版本</strong>：</p>
<ul>
<li>卡兹克的版本，就是上面那段长提示词；</li>
<li>但他说「万维钢老师在一个视频里分享」的<strong>原始 prompt 极简</strong>：「以后你每天给我写一篇文章，题材不限，讲一些你觉得我可能不知道的事。」</li>
</ul>
<p>也就是说：<strong>长版本是二次加工的包装</strong>。原始想法一句话就能说完，加上「维果茨基」「最近发展区」两个术语之后，它变得像方法论了。</p>
<p>另外，nana 说这个提示词「竟然没在 X 上发过」——但配图本身就是卡兹克的 X 帖（显示「1 分钟」前），所以这句话在她发帖时已经不再成立。</p>

<h3>数据说明它是什么</h3>
<p>配图里的小红书正文：<strong>3,199 赞 / 3,894 收藏 / 481 评论</strong>。收藏高于点赞——读者存的不是「我学会了」，是「我以后也这么用」。</p>

<h3>可迁移性</h3>
<table>
<thead><tr><th>对象</th><th>判断</th><th>说明</th></tr></thead>
<tbody>
<tr><td>我们自己学东西</td><td><strong>能，但要配「无援助得分」</strong></td><td>只读 AI 写的文章会掉进「学习错觉」（见第五条推文：练习时 +48%、考试 −17%）。正确用法是读完立刻关掉、白纸复述</td></tr>
<tr><td>小红书内容号</td><td><strong>能，是最省力的日更栏目</strong></td><td>「每天让 AI 给我写一篇我不知道的事」本身就是内容：把 AI 写的东西 + 我的反驳 + 一个可验证的点做成一条。栏目名可以就叫《我不知道的事》</td></tr>
<tr><td>企业 AI 服务</td><td>勉强能</td><td>把「认知盲区」换成「你公司里 AI 还没碰的那三个流程」，是售前破冰的一种问法</td></tr>
</tbody>
</table>
<div class="note"><strong>判它为「半真」的原因</strong>：<span class="term" data-term="zpd">最近发展区</span>是真理论，但没有任何证据表明「AI 每天写一篇」能扩大它。真正的 ZPD 需要<em>你动手、卡住、被给一个最小提示</em>——那恰好是第五条推文在做的事。这条推文把「输入」当成了「学习」。</div>
` },

    { id: "t3", title: "三 · crtvTeknologist：抽卡的爽感可以不靠数值，只靠材质", html: `
<p><strong>原文只有一句</strong>：「Ripping packs for parallax cards is extremely therapeutic.」（撕开视差卡包极其治愈。）<strong>657 赞 / 519 收藏 / 25 秒视频</strong>——赞藏比接近 1:0.8，说明大家想学怎么做。</p>

<h3>9 帧逐帧读出来的四件套</h3>
<table>
<thead><tr><th>元素</th><th>看到的具体样子</th><th>技术本质</th></tr></thead>
<tbody>
<tr><td>镭射包装袋</td><td>锯齿状撕口、粉↔青渐变铝箔、撕开瞬间袋口翘起</td><td>一张虹彩渐变贴图 + 撕口路径动画</td></tr>
<tr><td><span class="term" data-term="parallax">视差</span>卡面</td><td>倾斜卡时，前景人物与背景楼宇<strong>以不同幅度位移</strong>，高光扫过</td><td>双层图 + <code>translateZ</code> 分层 + 3D tilt</td></tr>
<tr><td>虹彩边框</td><td>边框颜色随角度从粉→青→绿变化</td><td>一层 <code>conic-gradient</code> + <code>mix-blend-mode</code></td></tr>
<tr><td>稀有度刻度</td><td>卡片上方十格菱形，最后一格高亮</td><td>纯 UI，不是 3D</td></tr>
</tbody>
</table>

<h3>为什么这条对我们最「便宜」</h3>
<p>五色玉匣已经是 Canvas 2D 程序化美术，<strong>不能</strong>上真 3D。但上面四件套里，只有「视差」需要分层，其余三件在 2D 里都能做：撕口是路径动画、虹彩是渐变旋转、刻度是绘制。也就是说，<strong>抽卡观感升级不需要换引擎</strong>。</p>
<p>这和我们已有的经验对得上：三星（AAA 升级）里已经做过「粒子 + 聚光引导 + 音效」，唯独<strong>卡面本身的「材质感」没做过</strong>。这条推文补的正是这块。</p>

<h3>可迁移性</h3>
<table>
<thead><tr><th>对象</th><th>判断</th><th>具体做法</th></tr></thead>
<tbody>
<tr><td>五色玉匣</td><td><strong>强相关，已写成规格</strong></td><td>抽卡出卡的 0.6 秒里加「包装撕开 → 卡面升起 → 倾斜视差 → 稀有度刻度点亮」四段；见 <code>game-quality-gate-20260720.md</code> 第三节</td></tr>
<tr><td>记账小程序卡牌图鉴</td><td>能</td><td>卡牌详情页支持手指倾斜（陀螺仪或 touchmove 位移映射）做轻视差，成本低</td></tr>
<tr><td>小红书内容号</td><td>能</td><td>「我做了一张会跟着你手机倾斜的卡」——视频型笔记的天然素材</td></tr>
</tbody>
</table>
` },

    { id: "t4", title: "四 · luxiya0102：AI 游戏为什么有廉价感（全文 7 章）", html: `
<p>这条最相关，所以读完了全文。原文标题《为什么 AI 做出来的游戏，总有一股廉价感？》，<strong>9,118 浏览 / 124 收藏</strong>。全文共 7 章，下面按原文顺序提炼，关键句尽量保留原话。</p>

<h3>01 四个病因</h3>
<ol>
<li><strong>美术风格不统一</strong>：角色一种画风、场景另一种、UI 第三种。「每张素材单独看都不错，但放在一起就显得很割裂。」</li>
<li><strong>交互缺少反馈</strong>：「玩家知道自己点击成功了，却感受不到操作的愉悦。」</li>
<li><strong>动效缺少节奏</strong>：「动画只是让物体动起来，而不是帮助玩家感受到动作的力量。」</li>
<li><strong>细节缺少打磨</strong>：字体、间距、阴影、材质、光照、音效没有统一标准。</li>
</ol>
<blockquote><p>「一个游戏真正的品质，往往不是被最好的素材决定，而是被最差的体验环节拉低。」</p></blockquote>

<h3>02 先建 <span class="term" data-term="artbible">Art Bible</span>，再生成素材</h3>
<p>她给的反例提示词是「帮我设计一套精美的 3D 卡通游戏素材，商业级品质，视觉效果高级」，然后追问一句：<strong>「什么叫高级？」</strong> AI 每次理解都不同，于是三批素材三种风格。解法是先出<em>风格参考板</em>（角色三视图、配色、材质、光照、UI 样式），确认后再批量生产。</p>
<p><strong>这句话可以直接贴在我们墙上</strong>：「不要让 AI 每次重新决定游戏长什么样，而是让它在已经确定的设计体系内工作。」</p>

<h3>03 精品感是克制，不是堆特效</h3>
<p>她点出了 AI 的通病：「让它优化一个按钮，它可能增加渐变、描边、阴影和高光。」然后给<span class="term" data-term="attention">注意力层级</span>：第一眼核心玩法 → 第二眼当前目标 → 第三眼辅助功能。</p>

<h3>04 手感可以工程化</h3>
<p>同一个「点车」动作，普通实现是「点击 → 移动 → 消失」；好实现拆成七拍：「点击响应 → 轻微缩放 → 启动 → 平滑移动 → 到达 → 产生反馈 → 播放音效」。她同时提醒：<strong>动效不是越多越好</strong>，长动画会拖慢操作；简单操作要轻快、重要操作要有力度、特殊奖励要有仪式感。并建议把点击/消除/连击/失败/通关封装成可复用组件。</p>

<h3>05 把审美变成可执行的检查标准</h3>
<p>四组清单：美术（统一/配色/材质/割裂）、交互（响应/反馈/误触/动画是否影响操作）、动效（节奏/冲击力/粒子是否过多/是否有不必要的等待）、整体（首页吸引力/第一关是否易懂/通关成就感/是否愿意继续）。<strong>她也明确说</strong>：权重是初期参考值、不是行业标准；评分不能替代真实玩家测试；程序能查「UI 是否溢出、资源是否加载失败、帧率是否达标」，但查不出「好不好玩」。</p>

<h3>06 五个 Agent 分工</h3>
<p>视觉设计 / 交互体验 / 素材生产 / 质量验收 / 主控。最要紧的一句：</p>
<blockquote><p>「<strong>Agent 不应该自己给自己打高分。</strong>验收最好结合自动化测试、固定截图、规则检查和人工试玩。」</p></blockquote>
<p>闭环：发现问题 → 分析原因 → 制定方案 → 执行修改 → 自动验收 → 人工体验 → 更新设计规范。每次优化都要沉淀可复用的设计资产。</p>

<h3>07 一段可以直接交给 Codex 的提示词</h3>
<p class="note">原文这一章的内容是<strong>一张图片</strong>，没有文字版。我没有 OCR、也没有猜——<strong>这一段我没有拿到</strong>。要的话得回去截图逐字读，我把它列进「未取得」。</p>

<h3>可迁移性（对我们最相关的一条）</h3>
<p>我们五色玉匣其实已经踩过其中三条：</p>
<table>
<thead><tr><th>她的诊断</th><th>我们的现状</th><th>缺口</th></tr></thead>
<tbody>
<tr><td>美术风格不统一</td><td>已经用「玉青 + 中国色 + 程序化水墨」收敛过一轮</td><td>没有成文的 Art Bible，颜色靠记忆</td></tr>
<tr><td>交互缺少反馈</td><td>背包/灵/镇妖录都接了音效与粒子</td><td>没有「反馈清单」，新加的按钮默认不带反馈</td></tr>
<tr><td>动效缺少节奏</td><td>有 tween、有过场、有聚光引导</td><td>没有时长与缓动的统一规范</td></tr>
<tr><td>细节缺少打磨</td><td>——</td><td>字体/间距没有 <span class="term" data-term="token">token</span> 化</td></tr>
<tr><td>品质验收靠感觉</td><td>有 31 套件 / 1400+ 断言，但都是<strong>逻辑</strong>断言</td><td><strong>缺「体验断言」</strong>——这是最大的空白</td></tr>
</tbody>
</table>
<p>所以我们把她的第 05、06 章直接做成了可执行的规格（见总报告第六节与 <code>game-quality-gate-20260720.md</code>）。</p>
` },

    { id: "t5", title: "五 · mentalium_：唯一带学术引用的那张图", html: `
<p>88,682 浏览 / 1,710 收藏 / 1,298 赞，6 张信息图、19 节。这是五条里<strong>信息密度最高、也是唯一给了可核验文献</strong>的一条。</p>

<h3>开头那个实验，决定了后面所有方法</h3>
<p>用基础 GPT 聊天工具做练习的学生，<strong>练习时比对照组高 48%</strong>；把工具拿走考试，<strong>低 17%</strong>。另一组用「只给提示的导师」，考试成绩与对照组<strong>统计上无差异</strong>。</p>
<p>来源我核了：Bastani et al. (2025), PNAS, doi:10.1073/pnas.2422633122，标题 <em>Generative AI without guardrails can harm learning: Evidence from high school mathematics</em>。</p>
<blockquote><p>规则：<strong>「在你要一个解释之前，先决定没有它你要能做什么。」</strong></p></blockquote>

<h3>19 节里真正能照做的 6 条</h3>
<table>
<thead><tr><th>#</th><th>方法</th><th>可照做的动作</th></tr></thead>
<tbody>
<tr><td>01</td><td>学习错觉</td><td>对照表：开着对话时你会「读懂解法/看懂证明/认识单词/跑通代码」；关掉对话你要能「写出第一步/论证一步/造句/修坏版本」</td></tr>
<tr><td>03</td><td>找知识缺口</td><td>要三道递增难度的题，纸上做，圈出第一个<strong>你解释不了的第一步</strong></td></tr>
<tr><td>08</td><td>遗忘曲线</td><td>重读 vs 回忆：5 分钟后重读 83% / 回忆 71%（重读领先 12 点）；<strong>一周后重读 40% / 回忆 61%（反超 21 点）</strong>。来源 Roediger &amp; Karpicke (2006), Psychological Science，doi:10.1111/j.1467-9280.2006.01693.x</td></tr>
<tr><td>09</td><td>间隔重复</td><td>Day 1/2/4/8/15，每次任务都写明「不看笔记做」：追踪重复词 → 重建循环 → 处理空文件 → 改数票 → 调试坏计数器</td></tr>
<tr><td>15</td><td>逃离教程地狱</td><td>依赖梯度：复制 → 填空 → 重建 → 改编。记录「你<strong>无援助</strong>完成到哪一档」</td></tr>
<tr><td>19</td><td>30 天计划</td><td>节奏：1–7 补基础、8–14 回忆纠错、15–21 做小项目、22–29 变条件、<strong>30 无援助新测试</strong></td></tr>
</tbody>
</table>

<h3>它给了「学会了」的唯一可验证口径</h3>
<blockquote><p>「<span class="term" data-term="zpd30">无援助得分</span> = 通过的用例数 ÷ 尝试的用例数」；「30 天那天，关掉对话，打开空白页，展示你能做什么。」</p></blockquote>
<p>这一条和第四条推文的「Agent 不应该自己给自己打高分」是同一个道理：<strong>验收必须在「没有帮助」的条件下进行</strong>。我们的 21 题验收制其实就是这个逻辑——只是我们还没把它用到自己身上。</p>

<h3>可迁移性</h3>
<table>
<thead><tr><th>对象</th><th>判断</th><th>做法</th></tr></thead>
<tbody>
<tr><td>学销售（第 4 件事）</td><td><strong>强相关，已直接采用</strong></td><td>30 天计划不用「打卡」，用「无援助得分」：能不能不看笔记把一个异议回应完整说出来</td></tr>
<tr><td>企业 AI 服务</td><td><strong>强相关</strong></td><td>21 题验收制加一条：<em>培训后关掉 AI，让客户员工自己做一遍</em>，这才是「人机协同」能否落地</td></tr>
<tr><td>五色玉匣</td><td>弱相关</td><td>新手引导可以借用「先做预测再看结果」，但优先级低于美术</td></tr>
</tbody>
</table>
` },

    { id: "sum", title: "五条合起来说明什么", html: `
<p>把五条并排放，会看到一个非常一致的结构：<strong>它们都在卖「一个动作」，不在卖知识</strong>。</p>
<ul>
<li>一个自审提示词（Miduowa）</li>
<li>一个每天能跑的写作任务（nana）</li>
<li>一段 25 秒、看完就想做的质感（crtv）</li>
<li>一份能勾选的验收清单（luxiya）</li>
<li>一套 30 分钟就能跑的练习流程（mentalium）</li>
</ul>
<p>数据支持这个判断：收藏普遍高于点赞（161/122、354/279、519/657、1710/1298）。<strong>收藏是「我打算做」的动作，点赞只是「我认同」。</strong></p>
<p>对我们的直接含义：小红书内容不要再写「我理解了什么」（工作汇报），要写「你可以照着做的这一步」。这和我们 12-11 复盘出的结论<strong>完全一致</strong>——标题要不是汇报、要是钩子。这次是从五条英文/中文推文的收藏数据里，第二次独立验证同一个结论。</p>
` }
  ],
  footNote: `<p>本页所有链接与数据来自 <code>notes/01-x-posts.md</code> 与 <code>notes/raw/</code>；图片证据在 <code>assets/</code>。未取得的三项（1782 万浏览数字、万维钢原视频、luxiya 第 7 章提示词原文）已在正文标注。</p>`
};

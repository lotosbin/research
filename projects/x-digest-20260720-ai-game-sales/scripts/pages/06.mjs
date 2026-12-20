export default {
  id: "06",
  file: "sub-reports/06-improvements.html",
  kicker: "分报告 五 · 落地",
  title: "能直接用的改进：五条线，每条都有验收口径",
  subtitle: "正文已分别写进各项目自己的 spec（研究目录只留这份索引）。每条都回答三个问题：改什么、为什么（引哪条结论）、怎么验收。",
  meta: "落地 2026-12-20 · 正文位置见每节末尾",
  sections: [
    { id: "rule", title: "先说落点规则", html: `
<p>按股东定的规矩：<strong>研究目录只留索引，改进正文放进对应项目自己的 spec</strong>，避免两处维护漂移。</p>
<table>
<thead><tr><th>项目</th><th>正文位置</th></tr></thead>
<tbody>
<tr><td>五色玉匣（微信小游戏）</td><td><code>gamer/game/jiuzhou-wxgame/docs/specs/game-quality-gate-20260720.md</code>（并在 <code>game/spec/wxgame/core/</code> 建软链）</td></tr>
<tr><td>记账小程序</td><td><code>jizhang/specs/009-手感与反馈四件套/spec.md</code></td></tr>
<tr><td>企业 AI 服务</td><td><code>sop/ai-employee-sales-sop.md</code></td></tr>
<tr><td>小红书内容号</td><td><code>~/.config/alma/xiaohongshu/persona.md</code>（栏目）+ 本机 skill <code>zpd-daily-article</code></td></tr>
<tr><td>skills</td><td><code>~/.config/alma/skills/game-ui-quality-gate/</code></td></tr>
</tbody>
</table>
` },

    { id: "game", title: "一 · 五色玉匣：把「质感」变成可跑的验收门", html: `
<p><strong>依据</strong>：分报告一第四节的四个病因 + 五个 Agent 分工；分报告一第三节的视差卡包四件套。</p>

<h3>改 1：Art Bible 文件化，并且禁止裸色值</h3>
<ul>
<li><strong>改什么</strong>：把现在散在 <code>draw.js</code> / <code>content.js</code> 里的颜色、字号、圆角、动画时长收进 <code>js/core/theme.js</code>，成为唯一真源。</li>
<li><strong>为什么</strong>：「角色一种画风、场景另一种、UI 第三种」的根因是<em>没有单一来源</em>。AI 写代码时每次自己决定颜色，就会出现第三种画风。</li>
<li><strong>怎么验收</strong>：静态扫描断言——除 <code>theme.js</code> 外，全仓不允许出现 <code>#RRGGBB</code> 字面量（白名单：<code>theme.js</code>、测试脚本、注释）。这条断言本身就是防退化的锁。</li>
</ul>

<h3>改 2：新套件 <code>check-quality.js</code>——8 项能自动查的，8 项只能人工</h3>
<table>
<thead><tr><th>能自动查（写进套件）</th><th>只能人工（写进清单）</th></tr></thead>
<tbody>
<tr><td>UI 元素是否越界/重叠（已有程序化布局断言可复用）</td><td>首页是否足够吸引人（<span class="term" data-term="attention">注意力层级</span>第一眼对不对）</td></tr>
<tr><td>每个可点元素是否有反馈（四件套齐全）</td><td>第一关是否容易理解</td></tr>
<tr><td>动画时长是否超预算（<span class="term" data-term="tween">补间</span>太长会拖慢操作）</td><td>通关是否有成就感</td></tr>
<tr><td>同屏粒子数上限（≤24）</td><td>是否愿意继续玩</td></tr>
<tr><td>资源加载失败是否降级</td><td>配色是否协调（需人眼）</td></tr>
<tr><td>帧率是否达标（静止 20 / 动画 60）</td><td>材质与光照是否一致</td></tr>
<tr><td>字号/间距是否来自 <span class="term" data-term="token">token</span></td><td>是否存在素材割裂</td></tr>
<tr><td>颜色是否越出色板</td><td>动效节奏对不对（需看）</td></tr>
</tbody>
</table>
<p>这条设计直接抄 luxiya 的提醒：<strong>程序能查「UI 是否溢出、资源是否加载失败、帧率是否达标」，查不出「好不好玩」</strong>。所以清单必须分成两半，不能假装全都自动化了。</p>

<h3>改 3：反馈四件套（任何可点元素都要有）</h3>
<p><strong>按下缩放 0.96 → 音效 → 位移/视差 → 结果文案</strong>。这是把「点击 → 执行」升级成「点击 → 有回应的七拍」最小可行版本。验收：<code>check-fx</code> 加断言，遍历所有 hit 区域，缺任一件即失败。</p>

<h3>改 4：抽卡四段（视差卡包）</h3>
<p>撕袋（0–180ms，锯齿路径 + 虹彩渐变）→ 卡面升起（180–480ms）→ 倾斜<span class="term" data-term="parallax">视差</span>（480–760ms，双层 <code>translate</code> + 扫光）→ 稀有度刻度点亮（760–900ms）。<strong>全程 0.9 秒</strong>，超过 1.2 秒就会变成「等待」。验收：录制 60fps 帧序列，逐帧检查四段是否存在、总时长在 800–1000ms。</p>

<h3>改 5：五 Agent 分工写进流程，并锁死「验收不许自评」</h3>
<p>视觉 / 交互 / 素材 / 验收 / 主控。硬规则：<strong>验收 Agent 的输出必须引用 <code>check-quality.js</code> 的 JSON，不允许写「我认为已达标」</strong>。这条来自 luxiya 原话「Agent 不应该自己给自己打高分」，也和我们自己的历史教训一致（158 条断言全绿却漏掉运行时错误）。</p>
<p class="note">正文：<code>gamer/game/jiuzhou-wxgame/docs/specs/game-quality-gate-20260720.md</code></p>
` },

    { id: "jz", title: "二 · 记账小程序：先修手感，不修功能", html: `
<p><strong>依据</strong>：分报告一第四节的「手感可工程化」与「反馈四件套」；分报告一第三节的卡片视差。</p>
<table>
<thead><tr><th>改什么</th><th>为什么</th><th>怎么验收</th></tr></thead>
<tbody>
<tr><td>卡片三拍：按下缩放 0.96（90ms）→ 抬起回弹 1.02（180ms）→ 高光扫过（320ms）</td><td>「玩家知道自己点击成功了，却感受不到操作的愉悦」——我们抽卡页现在是「点了就出结果」，中间没有一拍</td><td>WXML 里加 <code>hover-class</code> + 动画类；截图三帧（按下/回弹/高光）</td></tr>
<tr><td>反馈四件套覆盖到记账主按钮、FAB、抽卡、签到</td><td>同上；也是我们「黄金标准」里「不能点了没反应」的具体化</td><td><code>node scripts/check.js</code> 新增 8 项断言，遍历四个入口的 <code>bindtap</code> 是否都有对应视觉态</td></tr>
<tr><td>抽卡详情页加轻<span class="term" data-term="parallax">视差</span>（手指倾斜/位移映射，幅度 ≤6px）</td><td>crtv 那条证明「材质与视差」是抽卡爽感的主要来源，不需要真 3D</td><td>真机拖动截图对比，位移幅度在 0–6px 且不抖动</td></tr>
<tr><td>字号/间距 token 化（<code>app.wxss</code> 变量）</td><td>「细节缺少打磨：字体、间距、阴影没有统一标准」</td><td>静态扫描：页面 wxss 不出现裸 <code>px</code> 字号（白名单：1px 边框）</td></tr>
</tbody>
</table>
<p><strong>不做的事</strong>：不加新功能、不改抽卡概率、不动 1.4.4 提审版本。手感是「改法不改数」，风险最低、体感最强。</p>
<p class="note">正文：<code>Yuanjingtech/jizhang/specs/009-手感与反馈四件套/spec.md</code></p>
` },

    { id: "sale", title: "三 · 企业 AI 服务：把「验收」变成销售武器", html: `
<p><strong>依据</strong>：分报告四的第 ③④ 节（差异化 + 30 天计划）。</p>
<table>
<thead><tr><th>改什么</th><th>为什么</th><th>怎么验收</th></tr></thead>
<tbody>
<tr><td>报价单加「一行时薪」：把我们实测的形态时薪写进提案</td><td>Challenger 的 Teach：别人讲「怎么做」，我们能讲「做完之后每小时赚多少」。这是唯一别人拿不到的数据</td><td>报价单模板里三档各有一行时薪，且数字能指回实测记录</td></tr>
<tr><td>21 题验收加一条「<strong>关掉 AI 再做一遍</strong>」，记无援助得分</td><td>PNAS 那个实验：用 GPT 练习时 +48%、考试 −17%。客户员工能自己复现，才叫落地</td><td>验收单上有一列「无援助得分」，客户当场勾</td></tr>
<tr><td>异议卡三条（太贵 / 考虑下 / 我自己能做），全部用校准问题，不降价</td><td>Voss：降价等于承认定价虚。校准问题把难题还给对方</td><td>录音回放：出现「主动降价」次数 = 0</td></tr>
<tr><td>新增免费诊断钩子：用「你公司里 AI 还没碰的三个流程」开场</td><td>nana 那条的「认知盲区」换成客户版，是最省力的破冰</td><td>前 3 通电话里至少 2 通对方主动说出一个流程</td></tr>
</tbody>
</table>
<p class="note">正文：<code>Yuanjingtech/sop/ai-employee-sales-sop.md</code></p>
` },

    { id: "xhs", title: "四 · 小红书内容号：新栏目《我不知道的事》", html: `
<p><strong>依据</strong>：分报告一第二节（nana 的 ZPD 提示词）+ 第五节（无援助得分）+ 分报告四第 ② 节（品类判断）。</p>
<table>
<thead><tr><th>改什么</th><th>为什么</th><th>怎么验收</th></tr></thead>
<tbody>
<tr><td>新栏目：每天让 AI 写一篇「你可能不知道的事」，我加一段反驳或验证</td><td>收藏 > 点赞 的内容结构（3199 赞 / 3894 收藏）说明读者要的是「可以照做/可以存」的东西；这条栏目零采访成本</td><td>连续 3 天产出；每篇必须有 1 个可点开的原始来源</td></tr>
<tr><td>标题一律写「钩子」不写「汇报」</td><td>五条推文的收藏数据是第二次独立验证（第一次是我们 12-11 自己三篇 16/2/2 曝光的复盘）</td><td>标题里不出现「我做了/我用了/我测了」开头；改为冲突或数字</td></tr>
<tr><td>不碰虚拟资料/教育类；只发过程内容</td><td>2026-02 类目门槛 + 2026-04 教育类禁售 + 商业化笔记不推流</td><td>发布前对照红线清单逐条打勾</td></tr>
</tbody>
</table>
<p class="note">正文：<code>~/.config/alma/xiaohongshu/persona.md</code> 新增栏目段落；生成器 skill <code>zpd-daily-article</code>。</p>
` },

    { id: "skills", title: "五 · skills：把「判断力」封装成可售件", html: `
<p><strong>依据</strong>：分报告三的结论——不做截图库，卖「品质验收」这项能力。</p>
<table>
<thead><tr><th>skill</th><th>它替用户做什么</th><th>怎么验收</th></tr></thead>
<tbody>
<tr><td><strong>game-ui-quality-gate</strong></td><td>给定一款游戏/一个界面，输出：四组检查清单的逐条判定 + 自动项的命令 + 人工项的截图位 + 加权得分 + 修复优先级。核心规则：<strong>不许自己打分，必须贴证据</strong></td><td>对一个真实界面跑一遍：输出里每条判定都带「依据（截图坐标/命令输出/文件行号）」，且给出一条「不通过」</td></tr>
<tr><td><strong>zpd-daily-article</strong></td><td>每天产出一篇「你不知道的事」，带一个可核验来源 + 一个反问 + 一个 5 分钟能做的动作</td><td>跑一次：文章里至少 1 个真实 URL，且结尾有「关掉本文你能做什么」</td></tr>
</tbody>
</table>
<p>可售性：<code>game-ui-quality-gate</code> 的内容 100% 自产（清单 + 评分表 + 提示词 + 我们自己的截图规范），<strong>零第三方截图</strong>，因此可以作为 SkillPay 候选（建议 ¥99–299，带 8 题验收）。</p>
<p class="note">正文：<code>~/.config/alma/skills/game-ui-quality-gate/SKILL.md</code>、<code>~/.config/alma/skills/zpd-daily-article/SKILL.md</code></p>
` },

    { id: "order", title: "如果只做一件：先做哪个", html: `
<p>按「改动小 × 体感强 × 有验收」排序：</p>
<ol>
<li><strong>五色玉匣的 <code>check-quality.js</code></strong>：它是唯一能防止「以后每次加功能都掉质感」的东西。没有门禁，前面所有美术工作都会慢慢退化。</li>
<li><strong>记账小程序的卡片三拍</strong>：改动最小（几个 class），体感最直接。</li>
<li><strong>企业 AI 服务的「一行时薪 + 无援助得分」</strong>：改的是文档，但直接决定下一单能不能报上价。</li>
</ol>
<p>不建议先做的是「抽卡四段视差」——它最漂亮，但工作量最大，且没有门禁的话做完也不知道算不算达标。</p>
` }
  ],
  footNote: `<p>每条改进的验收方式都写成可执行的检查（脚本名 / 截图要求 / 录音回放），不用「感觉更好」这种口径。</p>`
};

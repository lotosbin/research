export default {
  id: "03",
  file: "sub-reports/03-gamref-feasibility.html",
  kicker: "分报告 三 · 决策",
  title: "我们自己做 GamRef？不做。三条理由，任一条单独成立",
  subtitle: "四笔账：数据与法律、成本、差异化、变现。算完之后结论很硬——这件事不是「难」，是「单位经济从一开始就是负的」。",
  meta: "测算 2026-12-19 · 人力按 ¥100/h 折算 · GamRef 定价实测",
  sections: [
    { id: "head", title: "先看清这生意的价格天花板", html: `
<p>GamRef 的定价是：7 天 $5.99 / 月 $9 / 年 $49 / <strong>终身 $59</strong>。最后那个数字是全部结论的起点——<strong>它把「游戏 UI 参考库」这个品类的价格钉死在 ¥429 以内</strong>。</p>
<p>一个产品敢卖终身 $59，说明它的边际成本接近于零，也说明它不指望靠订阅养活团队。我们如果进场，面对的是一个<strong>对手已经把价格压到地板、且自己也不赚钱</strong>的市场。</p>
` },

    { id: "legal", title: "① 数据与法律：能拿到，但不能对外用", html: `
<table>
<thead><tr><th>问题</th><th>答案</th></tr></thead>
<tbody>
<tr><td>截图能不能拿到</td><td>技术上能（Steam、itch 页面公开）；<strong>法律上不能对外用</strong></td></tr>
<tr><td>版权归谁</td><td>各游戏厂商。GamRef 自己也不拥有（terms §6 原文）</td></tr>
<tr><td>有没有「UI 截图商用授权」这类商品</td><td><strong>没找到</strong>。没有任何厂商卖这个</td></tr>
<tr><td><span class="term" data-term="fairuse">合理使用</span>能覆盖吗</td><td>中国《著作权法》第 24 条是封闭列举，<strong>没有「做检索库对外卖」这一项</strong></td></tr>
<tr><td>别人怎么活的</td><td>「只展示 + 权利人可申请下架 + 自认不拥有版权」——<strong>风险自留，不是授权</strong></td></tr>
</tbody>
</table>
<p>关键判断：我们是一家<strong>要签合同、要开发票、要长期存在</strong>的公司。去当那个「自认不拥有版权」的一方，等于把公司放在一个随时可被下架或起诉的位置上。<strong>这一条单独就足以否掉「对外卖截图库」。</strong></p>
` },

    { id: "cost", title: "② 成本：首年 20–35 万，回本要 500–700 个付费用户", html: `
<p>把「10 万张截图 + 结构化 <span class="term" data-term="spec">Spec</span>」拆成最小成本模型（人力按 ¥100/h 保守折算）：</p>
<table>
<thead><tr><th>环节</th><th>量</th><th>效率假设</th><th>成本</th></tr></thead>
<tbody>
<tr><td>采集</td><td>10 万张</td><td>脚本 2000 张/h → 50h，含反爬与清洗 ×3</td><td>≈ ¥15,000</td></tr>
<tr><td>打标（类型/布局/色彩）</td><td>10 万张</td><td>人工 150 张/h → 666h；半自动可降到 1/5</td><td>¥13,000–66,000</td></tr>
<tr><td>结构化 <span class="term" data-term="spec">Spec</span></td><td>1,000–2,000 款</td><td>每款 1–2h</td><td>¥100,000–200,000</td></tr>
<tr><td>存储 + 检索 + <span class="term" data-term="mcp">MCP</span> 封装</td><td>——</td><td>一次性</td><td>¥8,000–15,000</td></tr>
<tr><td>维护（每周更新、下架处理）</td><td>长期</td><td>40h/月</td><td>¥4,000/月</td></tr>
<tr><td><strong>首年合计</strong></td><td></td><td></td><td><strong>¥20–35 万</strong></td></tr>
</tbody>
</table>
<p>按 $49/年、$59 终身算，回本需要 <strong>约 500–700 个付费用户</strong>。GamRef 自己的用户量<strong>没有公开披露</strong>（我标为未知，不猜）。</p>
<div class="note">这不是「投入换规模」，是「投入换一个被 $59 钉死天花板的生意」。更要命的是：我们要花 600–900 小时——<strong>按每周 15 小时算，是 40–60 周</strong>。而同期的主业（企业 AI 服务）一单就是 ¥9,800。</div>
` },

    { id: "diff", title: "③ 差异化：我们的优势全在「会做」，不在「有库」", html: `
<table>
<thead><tr><th>我们有的</th><th>是不是护城河</th><th>为什么</th></tr></thead>
<tbody>
<tr><td>中国色审美（米白/天青/玉青/朱砂/鎏金/竹青/黛蓝/缃色）</td><td><strong>半条</strong></td><td>对中国风游戏有稀缺性，但这个细分市场小到撑不起一个库</td></tr>
<tr><td>微信小游戏真实上线经验（备案、类目、安全区、包体、审核红线）</td><td><strong>半条</strong></td><td>全世界做 GamRef 的人不碰微信小游戏——这是我们<strong>唯一的一手经验</strong></td></tr>
<tr><td>程序化美术（Canvas 2D 零素材、AI 水墨、古琴泛音合成）</td><td><strong>半条</strong></td><td>是「我们的做法」，不是「可检索的数据」</td></tr>
<tr><td>31 套件 / 1400+ 断言的自检体系 + 浏览器可视化验收</td><td><strong>★这条最值钱</strong></td><td>但它卖的形态是 <strong>skill</strong>，不是库</td></tr>
</tbody>
</table>
<p><strong>结论</strong>：这些优势全部指向「我们知道怎么把 AI 游戏做到能过审、不廉价」，而不是「我们有一堆别人的截图」。<strong>能力可以产品化，截图不行。</strong></p>
` },

    { id: "money", title: "④ 变现：五条路径，只做三条", html: `
<table>
<thead><tr><th>路径</th><th>算账</th><th>结论</th></tr></thead>
<tbody>
<tr><td>A. 直接卖订阅（复制 GamRef）</td><td>天花板 $59 终身 → 需 500–700 付费用户回本</td><td><strong>不做</strong></td></tr>
<tr><td>B. 在 SkillPay 卖「游戏 UI 参考库」</td><td>内容仍是别人的截图 → 侵权风险；且买断制最低 ¥0.01，价格战无底线</td><td><strong>不做</strong></td></tr>
<tr><td>C. 在 SkillPay 卖「<strong>游戏 UI 品质验收</strong> skill」</td><td>内容 100% 自产（清单 + 评分表 + 提示词 + 自画参考板），零版权风险；对标站内 skill 成交价帯 ¥19.9–59.8，我们卖贵在「带验收」</td><td><strong>做</strong>（已落成本地 skill）</td></tr>
<tr><td>D. 作为企业交付的附赠能力</td><td>塞进 ¥9,800 验收制包里的「游戏/互动组件品质验收」模块（对着单客 <span class="term" data-term="ltv">LTV</span> ¥26,600 算，边际成本≈0）；一份 skill 可复用 N 次，边际成本≈0</td><td><strong>做</strong>（已写进销售 SOP）</td></tr>
<tr><td>E. 内部使用：五色玉匣的品质门禁</td><td>直接提升唯一在跑的那款游戏的质感</td><td><strong>做</strong>（已写进游戏规格）</td></tr>
</tbody>
</table>
` },

    { id: "final", title: "结论与已经落地的三件事", html: `
<blockquote><p><strong>不做 GamRef 的克隆。</strong>三条理由，任一条单独成立：法律上不能对外分发他人截图；经济上单位模型为负；战略上我们的差异化是「会做」不是「有库」。</p></blockquote>
<p>在只有 15 小时/周的约束下，选错一次就是三个月。所以不做「库」，做「能力」：</p>
<ol>
<li><strong>私有参考索引</strong>：只存 URL + 元数据 + 自己写的结构笔记，不存像素、不对外。</li>
<li><strong>把「品质验收」做成可售 skill</strong>：<code>~/.config/alma/skills/game-ui-quality-gate</code>（检查清单 + 评分表 + 多 Agent 分工 + 不许自己打分）。</li>
<li><strong>把「微信小游戏上线经验」当交付证据</strong>写进销售页：这是别人抄不走的一手经验。</li>
</ol>
<p>顺带一句：如果只是想「用」，$59 终身（≈¥429）比我们自己造便宜 500 倍。<strong>买它的检索能力，卖我们的判断力</strong>——这是唯一算得过账的组合。</p>
` }
  ],
  footNote: `<p>测算过程与假设见 <code>notes/03-gamref-feasibility.md</code>。人力按 ¥100/h 折算，属保守值。</p>`
};

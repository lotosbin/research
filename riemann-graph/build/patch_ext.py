#!/usr/bin/env python3
# 给「格点与格」节点加一份展开说明（EXT 机制：任意节点都可挂深度内容）
import io, sys, re

P = "index.html"
s = io.open(P, encoding="utf-8").read()
orig = s

EXT_HTML = r"""
<h5>四个零件</h5>
<ul>
<li><b>基与矩阵</b>：$L = A\,\mathbb{Z}^{n}$，$A$ 的每一列是一个基向量。同一个格有无穷多组基，换基等于乘一个整数行列式为 $\pm 1$ 的矩阵。</li>
<li><b>Gram 矩阵</b>：$G = A^{*}A$，记下所有基向量两两的内积。格的长度与角度信息全在 $G$ 里。</li>
<li><b>余体积</b>：$\mathrm{covol}(L) = \sqrt{\det G} = |\det A|$，即基本胞腔的体积。它就是格点的平均密度——每单位体积有 $1/\mathrm{covol}(L)$ 个点。整件事里最有用的一个数。</li>
<li><b>覆盖半径</b>：格点到最近格点的最远距离。用格点去逼近连续对象时，误差不会超过它。</li>
</ul>
<h5>两个例子</h5>
<p>$\mathbb{Z}^{2}$ 是标准方格：基 $(1,0),(0,1)$，$G = I$，余体积 1，密度 1。</p>
<p>六角格 $A_{2}$ 是平面上最密的格：基 $(1,0),(\tfrac{1}{2},\tfrac{\sqrt{3}}{2})$，余体积 $\tfrac{\sqrt{3}}{2} \approx 0.866$，密度 $1.155$。同样面积里它塞的点比方格多——这就是「格有疏密之分」。</p>
<h5>格点计数：误差项的形状和黎曼猜想一样</h5>
<p>问 $\mathbb{Z}^{2}$ 里半径 $R$ 的圆内有多少格点：</p>
<p>$N(R) = \pi R^{2} + E(R)$</p>
<p>主项 $\pi R^{2}$ 就是「面积乘密度」，真正的难题在误差 $E(R)$。已知最好的界是 $E(R) = O(R^{131/208})$，指数约 $0.63$；猜想是 $1/2 + \varepsilon$。</p>
<p>看清这个形状：主项来自密度，误差项指数卡在 $0.63$，猜想值 $0.5$。这与本图里「零点密度卡在 $2/3$、黎曼猜想要求 $1/2$」是同一个结构——用密度估计去逼近一个 $1/2$ 型的边界。两者在技术上是近亲。</p>
<h5>对偶格：格与格之间的配对</h5>
<p>$L^{*} = \{y : \langle x,y\rangle \in \mathbb{Z}\ \text{对一切}\ x \in L\}$。$\mathbb{Z}^{2}$ 的对偶还是它自己；稠密格的对偶稀疏，反之亦然：$\mathrm{covol}(L)\cdot\mathrm{covol}(L^{*}) = 1$。</p>
<p>对偶的作用是换元。Poisson 求和把「在 $L$ 上求和」换成「在 $L^{*}$ 上求和」：</p>
<p>$\sum_{x \in L} f(x) = \tfrac{1}{\mathrm{covol}(L)} \sum_{y \in L^{*}} \hat{f}(y)$</p>
<p>当 $f$ 在 $L$ 上难算、在 $L^{*}$ 上好算，这一步就把问题解开。落到 theta 函数上就是模变换 $\theta(-1/z) = \sqrt{z/i}\,\theta(z)$：左边发散的地方，右边收敛。这是解析延拓能铺满复平面的同一个机制。</p>
<h5>偶格</h5>
<p>若对一切 $x \in L$ 有 $\langle x,x\rangle \in 2\mathbb{Z}$，称 $L$ 为偶格。$E_{8}$ 格是偶的、幺模的（余体积 1），它的 theta 级数是权 4 的模形式——Viazovska 证明 8 维最密球堆积用的正是这个。</p>
<p>这解释了本图里「偶点与奇偶性」为什么连到「格点与格」：theta 级数按奇偶分成两支，提升时只取其中一支，取哪一支决定哪些格对真的贡献。</p>
<h5>在黎曼猜想这条链上的四处用处</h5>
<ol>
<li><b>theta 是格上的和</b>：$\Theta_{L}(z) = \sum_{x \in L} e^{\pi i z |x|^{2}}$。一维的 $\theta(z) = \sum_{n \in \mathbb{Z}} e^{\pi i n^{2} z}$ 就是最简单的格 $\mathbb{Z}$。</li>
<li><b>格类把无限维积分压成有限项</b>：Hermite 格按局部等价分类，只有有限多个格类；提升时本该是无限维的那个积分，被写成「有限个格类之和」。这是能写进 Lean 的前提——无限的东西没法机器核验。</li>
<li><b>余体积就是平均密度</b>：每一级提升都要估计误差，而误差的量级由格点的平均密度决定。密度估不准，重数下界就压不住误差项。</li>
<li><b>矩阵复合是格上的卷积核</b>：单步提升写成一个矩阵，矩阵元是 theta 在格对上的导数；复合提升就是矩阵相乘。「每提升一级，整除性乘一次」翻译成格的语言就是：格的密度逐级相乘。</li>
</ol>
<h5>为什么这座桥重要</h5>
<p>格同时有两副面孔：几何上是离散点集，代数上是二次型与矩阵，分析上是傅里叶对偶的载体。</p>
<p>这条路线要做的，恰恰是把「素数」这种纯算术对象，搬到「格与自守形式」这套既有几何又有分析的语言里。格就是搬运的起点。</p>
"""

# 1) 插入 EXT 常量（放在 META 之前）
assert "const EXT = {" not in s
# 注意：EXT_HTML 会进 JS 模板字面量，反斜杠必须成对转义，否则 \t 会被当成 TAB、\s 会被吞掉
EXT_HTML = EXT_HTML.replace("\\", "\\\\")

ext_js = (
    "const EXT = {\n"
    "  lat: {\n"
    "    t: \"展开：四个零件、两个例子，以及格在这条链上的四处用处\",\n"
    "    h: `" + EXT_HTML.strip() + "`\n"
    "  }\n"
    "};\n\n"
)
anchor = "const META = new Set("
assert s.count(anchor) == 1
s = s.replace(anchor, ext_js + anchor, 1)

# 2) 插入 extHtml 辅助函数（放在 mjHtml 之后）
helper = (
    "\nfunction extHtml(id, open){\n"
    "  const x = EXT[id];\n"
    "  if (!x) return \"\";\n"
    "  return `<details class=\"ext\"${open ? \" open\" : \"\"}><summary>${x.t}</summary>"
    "<div class=\"extbody\">${mjHtml(x.h)}</div></details>`;\n"
    "}\n"
)
anchor2 = "\n\"use strict\";"
assert s.count(anchor2) == 1
s = s.replace(anchor2, helper + anchor2, 1)

# 3) 面板里插入展开说明（默认展开）
old = '    <div class="sect"><h4>定义</h4><p class="body">${mjHtml(n.d)}</p></div>\n'
assert s.count(old) == 1
s = s.replace(old, old + '    ${extHtml(n.id, true)}\n', 1)

# 4) 词典卡片里插入展开说明（默认收起）
old2 = '<div><p>${mjHtml(n.d)}</p><p class="role">${mjHtml(n.r)}</p></div>'
assert s.count(old2) == 1
s = s.replace(old2, '<div><p>${mjHtml(n.d)}</p><p class="role">${mjHtml(n.r)}</p>${extHtml(n.id, false)}</div>', 1)

# 5) 词典搜索把展开内容也纳入检索
old3 = 'const hit = n => !q || (n.zh.join("") + n.en + n.d + n.r).toLowerCase().includes(q);'
assert s.count(old3) == 1
s = s.replace(old3, 'const hit = n => !q || (n.zh.join("") + n.en + n.d + n.r + (EXT[n.id] ? EXT[n.id].h : "")).toLowerCase().includes(q);', 1)

# 6) CSS
css = """
/* ---------- 展开说明 ---------- */
.ext{margin-top:16px; border-top:1px solid var(--line-soft); padding-top:12px}
.ext summary{
  cursor:pointer; font-family:var(--font-mono); font-size:10.5px; letter-spacing:.1em;
  color:var(--accent); text-transform:uppercase; list-style:none;
}
.ext summary::-webkit-details-marker{display:none}
.ext summary::before{content:"\\25AB  "; color:var(--muted)}
.ext[open] summary::before{content:"\\2212  "}
.ext summary:hover{color:var(--fg)}
.extbody{margin-top:12px; font-size:13.5px; line-height:1.75}
.dcard .extbody p, .panel .extbody p{color:var(--fg)}
.extbody h5{
  font-family:var(--font-mono); font-size:10.5px; letter-spacing:.1em; color:var(--muted);
  text-transform:uppercase; margin:18px 0 6px;
}
.extbody h5:first-child{margin-top:0}
.extbody p{margin:6px 0}
.extbody ul, .extbody ol{margin:6px 0; padding-left:20px}
.extbody li{margin:6px 0}
.extbody b{font-weight:600}
"""
anchor3 = "\n</style>"
assert s.count(anchor3) == 1
s = s.replace(anchor3, css + anchor3, 1)

io.open(P, "w", encoding="utf-8").write(s)
print("patched, %d -> %d bytes" % (len(orig), len(s)))

#!/usr/bin/env python3
# 给「零点计数」加展开说明，并订正该节点措辞里的一处不准确
import io

P = "index.html"
s = io.open(P, encoding="utf-8").read()
orig = s

COUNT_HTML = r"""
<h5>它只做一件事：数高度</h5>
<p>把 $\zeta$ 的非平凡零点按虚部排队，数一数虚部落在 $0$ 到 $T$ 之间的有多少个：$N(T)=\#\{\rho:0<\operatorname{Im}\rho<T\}$。</p>
<h5>把公式拆开</h5>
<p>$\frac{T}{2\pi}\log\frac{T}{2\pi e} = \frac{T}{2\pi}\log\frac{T}{2\pi} - \frac{T}{2\pi}$。</p>
<ul>
<li><b>主体</b> $\frac{T}{2\pi}\log\frac{T}{2\pi}$：零点的总量按 $T\log T$ 增长。</li>
<li><b>$-\frac{T}{2\pi}$</b>：$s=1$ 处那个极点的账（留数为 1）。公式里那个 $e$ 就是这么来的，因为 $\log\frac{T}{2\pi e}=\log\frac{T}{2\pi}-1$。</li>
<li><b>$O(\log T)$</b>：误差。比主项小得多，所以这是条渐进公式，相对误差 $O(1/T)$。</li>
</ul>
<h5>换成密度看</h5>
<p>对主项求导，得到高度 $T$ 附近的零点密度：$\frac{dN}{dT}\approx\frac{1}{2\pi}\log\frac{T}{2\pi}$。那个 log 的含义就是：每升高一个单位高度，多出来的零点个数。</p>
<p>高度 $T=100$ 时，$N(T)$ 主项约 28（实际 29），零点在高度处的平均间距约 2.3；到 $T=10^{6}$，$N(T)$ 主项约 175 万，平均间距约 0.52。零点在变密，但密得很慢。</p>
<h5>它从哪来</h5>
<p>标准路线是辐角原理：$N(T)=\frac{\theta(T)}{\pi}+1+S(T)$。$\theta(T)$ 是 $\zeta$ 沿临界线从 $s=\tfrac12+2i$ 走到 $s=\tfrac12+iT$ 时累积转过的辐角，以圈计；每转一圈就跨过一条零点线，多一个零点。</p>
<p>$\theta(T)$ 的主项由函数方程与 Stirling 公式给出：$\Gamma(s/2)$ 的阶乘展开贡献 $T\log T$ 量级的相位，$s=1$ 的极点贡献常数修正。剩下的 $S(T)$ 是振荡余项，$|S(T)|\lesssim O(\log T)$，行为近乎随机——这就是那个 $O(\log T)$。</p>
<p>另一条路是显式公式：把 $N(T)$ 和素数计数 $\psi(x)$ 写进同一个式子，两边的振荡来自同一批零点。</p>
<h5>最关键的一点：$N(T)$ 分辨不出黎曼猜想</h5>
<p>黎曼猜想说的是<em>位置</em>：所有非平凡零点的实部都等于 $\tfrac12$。而 $N(T)$ 只说<em>数量</em>，对实部一无所知。</p>
<p>把全部零点的实部整体往左挪一挪，哪怕违反对称性，$N(T)$ 一个数都不会变。所以「用 $N(T)$ 证 RH」这条路是堵死的。</p>
<p>$N(T)$ 的真正作用是当校准尺：任何关于零点的断言——密度、间距、显式公式的余项有多准——都必须先和它对齐。零点「很多」是确定的；零点「在哪里」才是问题。</p>
<h5>于是要换计数方式</h5>
<p>这就是从「零点计数」走到「零点密度」的那一步：$N(\sigma,T)=\#\{\rho:\operatorname{Re}\rho\ge\sigma,\ 0<\operatorname{Im}\rho\le T\}$。</p>
<p>黎曼猜想等价于：对每个 $\sigma>\tfrac12$，$N(\sigma,T)=0$。第 4 步的类比在这里最好用——不是去证明「这间屋子里没有人」，而是证明「人占据的面积是零」。面积为零才等价于没有人。</p>
<p>密度是能被不等式逼近的量，所以策略变成：证一个下界 $N(\sigma,T)\gtrsim T^{2(1-\sigma)}$（对 $\sigma>\tfrac12$），然后去证 RH 就必须把这个下界打成 0。1940 年 Ingham 到 2024 年 Guth–Maynard，密度指数从 0.6 改到 0.52——离需要的 $\tfrac12$ 还差一线，但仍然只是密度，不是猜想。</p>
"""

# 反斜杠必须成对：EXT 内容进的是 JS 模板字面量
COUNT_HTML = COUNT_HTML.replace("\\", "\\\\")

# 1) 在 EXT 里加 count 条目
anchor = "\n  }\n};\n"
assert s.count(anchor) == 1, s.count(anchor)
entry = (
    "\n  },\n"
    "  count: {\n"
    "    t: \"展开：数高度、密度视角、来源，以及它为什么证不了 RH\",\n"
    "    h: `" + COUNT_HTML.strip() + "`\n"
    "  }\n};\n"
)
s = s.replace(anchor, entry, 1)

# 2) 订正该节点「在证明里做什么」里的措辞：密度不是线性增长
old_r = '"r": "它说明零点足够多、密度随高度线性增长。任何“零点很少”的论断都必须先和它对齐。"'
assert s.count(old_r) == 1
new_r = r'"r": "它说明零点足够多：总量按 $T\\log T$ 增长，局部分布密度按 $\\log T$ 增长。任何“零点很少”的论断都必须先和它对齐。"'
s = s.replace(old_r, new_r, 1)

io.open(P, "w", encoding="utf-8").write(s)
print("patched, %d -> %d chars" % (len(orig), len(s)))

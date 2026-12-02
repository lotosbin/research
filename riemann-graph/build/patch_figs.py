# -*- coding: utf-8 -*-
import io
p = "index.html"
s = io.open(p, encoding="utf-8").read()

CSS = """
/* ---------------- 机制图 ---------------- */
.mechfig{margin:40px 0 0}
.mechfig svg{display:block; width:100%; height:auto; background:var(--surface); border:1px solid var(--line-soft); border-radius:14px}
.mechfig .t{font-size:13px; font-weight:600; fill:var(--fg)}
.mechfig .s{font-size:11px; fill:var(--muted)}
.mechfig .l{font-size:12px; fill:var(--fg)}
.mechfig .ar{font-size:11px; font-weight:600; fill:var(--accent)}
.mechfig .box{fill:var(--surface); stroke:var(--line); stroke-width:1}
.mechfig .box2{fill:var(--surface-2); stroke:var(--line); stroke-width:1}
.mechfig .fill{fill:var(--accent); opacity:.09}
.mechfig .fill2{fill:var(--accent); opacity:.22}
.mechfig .line{stroke:var(--muted); stroke-width:1.1; fill:none}
.mechfig .dash{stroke:var(--accent); stroke-width:1.4; stroke-dasharray:5 4; fill:none}
.mechfig .dot{fill:var(--accent)}
.mechfig .good{fill:var(--accent); font-weight:600; font-size:12px}
.mechfig .bad{fill:var(--risk); font-weight:600; font-size:12px}
.mechfig .grid{stroke:var(--muted); stroke-width:.9; fill:none}
.mechfig figcaption{font-size:13px; color:var(--muted); margin-top:10px; line-height:1.75}
.fighead{font-size:18px; margin-top:44px; margin-bottom:6px}
.figlead{font-size:13px; color:var(--muted); margin:0 0 6px; line-height:1.7}
"""

FIGS_14 = """
    <h3 class="fighead">关键机制图解</h3>
    <p class="figlead">依赖图回答「需要知道什么」，下面四张图回答「每一步的机器是怎么转的」。</p>

    <figure class="mechfig">
      <svg viewBox="0 0 620 240" role="img" aria-label="欧拉乘积机制：把全体整数的倒数和，按唯一分解改写成全体素数的乘积。">
        <defs>
          <marker id="mf1" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M0,0 L10,5 L0,10 Z" style="fill:var(--accent)"/>
          </marker>
        </defs>
        <rect class="box" x="16" y="28" width="180" height="168" rx="12"/>
        <text class="t" x="30" y="58">所有整数的倒数和</text>
        <text class="l" x="30" y="92">Σ 1/n</text>
        <text class="l" x="60" y="81" font-size="10">s</text>
        <rect class="box2" x="30" y="108" width="14" height="52" rx="3"/>
        <rect class="box2" x="50" y="126" width="14" height="34" rx="3"/>
        <rect class="box2" x="70" y="138" width="14" height="22" rx="3"/>
        <rect class="box2" x="90" y="148" width="14" height="12" rx="3"/>
        <text class="s" x="30" y="196">逐项衰减</text>
        <line class="line" x1="196" y1="112" x2="292" y2="112" stroke="var(--accent)" stroke-width="1.6" marker-end="url(#mf1)"/>
        <text class="ar" x="244" y="102" text-anchor="middle">唯一分解</text>
        <rect class="box" x="208" y="132" width="190" height="58" rx="10"/>
        <text class="l" x="220" y="156" font-size="12">12 = 2² · 3</text>
        <text class="l" x="220" y="174" font-size="12">18 = 2 · 3²</text>
        <rect class="box" x="330" y="28" width="200" height="168" rx="12"/>
        <text class="t" x="344" y="58">所有素数的乘积</text>
        <text class="l" x="344" y="92">∏</text>
        <text class="l" x="352" y="99" font-size="10">p</text>
        <text class="l" x="362" y="92">(1−p</text>
        <text class="l" x="388" y="81" font-size="10">−s</text>
        <text class="l" x="400" y="92">)</text>
        <text class="l" x="408" y="81" font-size="10">−1</text>
        <rect class="box2" x="344" y="114" width="168" height="20" rx="8"/>
        <text class="l" x="428" y="128" font-size="11" text-anchor="middle">1/(1−2^(−s))</text>
        <rect class="box2" x="344" y="142" width="168" height="20" rx="8"/>
        <text class="l" x="428" y="156" font-size="11" text-anchor="middle">1/(1−3^(−s))</text>
        <rect class="box2" x="344" y="170" width="168" height="20" rx="8"/>
        <text class="l" x="428" y="184" font-size="11" text-anchor="middle">1/(1−5^(−s))</text>
      </svg>
      <figcaption>欧拉乘积：整数侧逐项衰减的和，被改写成素数侧逐个因子的积。左边越往后越小、右边每个因子都小于 1 并趋近 1，两种描述等价，这是整张图的地基。</figcaption>
    </figure>

    <figure class="mechfig">
      <svg viewBox="0 0 620 250" role="img" aria-label="解析延拓与临界带：原始级数只在实部大于 1 时有定义，延拓把定义域铺满复平面，而零点只可能落在临界带里。">
        <defs>
          <marker id="mf2" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M0,0 L10,5 L0,10 Z" style="fill:var(--accent)"/>
          </marker>
        </defs>
        <line class="line" x1="470" y1="22" x2="150" y2="22" stroke="var(--accent)" stroke-width="1.6" marker-end="url(#mf2)"/>
        <text class="ar" x="310" y="14" text-anchor="middle">解析延拓：把定义域铺满整个复平面，且延拓唯一</text>
        <rect class="fill2" x="386" y="40" width="144" height="170"/>
        <rect class="fill" x="99" y="40" width="287" height="170"/>
        <line class="dash" x1="243" y1="40" x2="243" y2="210"/>
        <line class="line" x1="99" y1="40" x2="99" y2="210"/>
        <line class="line" x1="70" y1="125" x2="530" y2="125"/>
        <circle class="dot" cx="243" cy="62" r="3.6"/>
        <circle class="dot" cx="243" cy="86" r="3.6"/>
        <circle class="dot" cx="243" cy="110" r="3.6"/>
        <circle class="dot" cx="243" cy="134" r="3.6"/>
        <circle class="dot" cx="243" cy="158" r="3.6"/>
        <circle class="dot" cx="243" cy="182" r="3.6"/>
        <text class="s" x="108" y="58">临界带 0 < Re s < 1</text>
        <text class="s" x="392" y="58">Re s > 1 的定义域</text>
        <text class="s" x="251" y="58">Re s = 1/2</text>
        <text class="s" x="251" y="102">零点（示意，非等比）</text>
        <text class="s" x="534" y="129">Re s</text>
        <text class="s" x="93" y="52" text-anchor="end">Im s</text>
      </svg>
      <figcaption>横轴是实部 Re s，纵轴是虚部 Im s。右侧色带是原始级数本来有定义的地方；延拓把函数铺满整个复平面，但因为函数方程与增长估计，非平凡零点只能落在 0 < Re s < 1 这条带里——黎曼猜想说的是它们全在带中央的虚线上。</figcaption>
    </figure>

    <figure class="mechfig">
      <svg viewBox="0 0 620 250" role="img" aria-label="零点密度与 2/3 壁垒：能计到的零点占比随实部阈值下降，旧方法止步于 2/3，黎曼猜想要求推到 1/2。">
        <rect class="fill" x="101" y="45" width="106" height="165"/>
        <path class="line" d="M101,67.5 L134,78 L167,90 L207,105 L240,123 L282,147 L328,174 L374,192 L421,202.5 L468,207 L530,209.3" stroke="var(--accent)" stroke-width="1.8"/>
        <line class="dash" x1="101" y1="45" x2="101" y2="210"/>
        <line class="dash" x1="207" y1="45" x2="207" y2="210"/>
        <line class="line" x1="70" y1="210" x2="530" y2="210"/>
        <line class="line" x1="70" y1="45" x2="70" y2="210"/>
        <circle class="dot" cx="207" cy="105" r="4"/>
        <text class="s" x="101" y="37" text-anchor="middle">RH 要求 1/2</text>
        <text class="s" x="207" y="37" text-anchor="middle">旧方法止步 2/3</text>
        <text class="s" x="154" y="200" text-anchor="middle">尚未跨过的差距</text>
        <text class="s" x="215" y="101">Ingham 1940</text>
        <text class="s" x="290" y="108">能数到的零点随 σ 下降</text>
        <text class="s" x="70" y="236">σ（零点实部的下界）</text>
        <text class="s" x="16" y="128" text-anchor="middle" transform="rotate(-90 16 128)">零点占比</text>
      </svg>
      <figcaption>σ 是零点实部的下界：σ 越大，“算作零点”的门槛越严，能计到的零点越少。旧方法 1940 年把 σ 压到 2/3，2024 年 Guth–Maynard 压到 13/25；黎曼猜想要求压到 1/2。图上两竖线之间那片阴影，就是至今没能跨过去的一段。</figcaption>
    </figure>

    <figure class="mechfig">
      <svg viewBox="0 0 700 250" role="img" aria-label="theta 提升与矩阵复合：theta 求和被写成矩阵，复合提升就是矩阵相乘，重数逐级累积。">
        <defs>
          <marker id="mf4" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M0,0 L10,5 L0,10 Z" style="fill:var(--accent)"/>
          </marker>
        </defs>
        <rect class="box" x="16" y="52" width="140" height="64" rx="12"/>
        <text class="t" x="28" y="76">theta 求和</text>
        <text class="s" x="28" y="94">格上的和</text>
        <rect class="box" x="206" y="52" width="150" height="64" rx="12"/>
        <text class="t" x="218" y="76">提升核</text>
        <text class="s" x="218" y="94">格对 · 导数</text>
        <rect class="box" x="396" y="52" width="112" height="64" rx="12"/>
        <text class="t" x="420" y="74">M₁</text>
        <rect class="box" x="552" y="52" width="112" height="64" rx="12"/>
        <text class="t" x="576" y="74">M₂</text>
        <rect class="grid" x="419" y="84" width="14" height="8"/><rect class="grid" x="435" y="84" width="14" height="8"/><rect class="grid" x="451" y="84" width="14" height="8"/>
        <rect class="grid" x="419" y="94" width="14" height="8"/><rect class="grid" x="435" y="94" width="14" height="8"/><rect class="grid" x="451" y="94" width="14" height="8"/>
        <rect class="grid" x="419" y="104" width="14" height="8"/><rect class="grid" x="435" y="104" width="14" height="8"/><rect class="grid" x="451" y="104" width="14" height="8"/>
        <rect class="grid" x="575" y="84" width="14" height="8"/><rect class="grid" x="591" y="84" width="14" height="8"/><rect class="grid" x="607" y="84" width="14" height="8"/>
        <rect class="grid" x="575" y="94" width="14" height="8"/><rect class="grid" x="591" y="94" width="14" height="8"/><rect class="grid" x="607" y="94" width="14" height="8"/>
        <rect class="grid" x="575" y="104" width="14" height="8"/><rect class="grid" x="591" y="104" width="14" height="8"/><rect class="grid" x="607" y="104" width="14" height="8"/>
        <line class="line" x1="156" y1="84" x2="206" y2="84" stroke="var(--accent)" stroke-width="1.6" marker-end="url(#mf4)"/>
        <text class="ar" x="181" y="72" text-anchor="middle">积分</text>
        <line class="line" x1="356" y1="84" x2="396" y2="84" stroke="var(--accent)" stroke-width="1.6" marker-end="url(#mf4)"/>
        <text class="ar" x="376" y="72" text-anchor="middle">写成矩阵</text>
        <line class="line" x1="508" y1="84" x2="552" y2="84" stroke="var(--accent)" stroke-width="1.6" marker-end="url(#mf4)"/>
        <text class="ar" x="530" y="72" text-anchor="middle">相乘</text>
        <line class="line" x1="530" y1="116" x2="530" y2="146" stroke="var(--accent)" stroke-width="1.6" marker-end="url(#mf4)"/>
        <text class="ar" x="540" y="138">重数累积</text>
        <rect class="box2" x="16" y="146" width="648" height="54" rx="12"/>
        <text class="l" x="330" y="179" text-anchor="middle" font-size="12.5">复合提升 = M₂ · M₁：每级贡献一个因子，零点处消失阶数按「阶数 × 权重」累积</text>
      </svg>
      <figcaption>每一步提升都把一个 theta 求和改写成矩阵：矩阵的元是 theta 函数在格对上的导数，复合提升就是矩阵相乘。于是“零点处这个量消失得多深”被逐级累积成重数下界，而重数下界正是压住误差项、让整除性成立的地方。</figcaption>
    </figure>
"""

FIG5 = """
    <figure class="mechfig">
      <svg viewBox="0 0 700 200" role="img" aria-label="三层接受模型：内核层已达成，语义层与社会层未达成。">
        <defs>
          <marker id="mf5" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M0,0 L10,5 L0,10 Z" style="fill:var(--accent)"/>
          </marker>
        </defs>
        <rect class="box" x="16" y="28" width="204" height="124" rx="14"/>
        <text class="t" x="32" y="58">① 内核层</text>
        <text class="good" x="32" y="84">已达成</text>
        <text class="s" x="32" y="108">代码编译通过</text>
        <text class="s" x="32" y="126">无 sorry · 仅三条公理</text>
        <text class="s" x="32" y="144">独立内核复核</text>
        <line class="line" x1="220" y1="90" x2="246" y2="90" stroke="var(--accent)" stroke-width="1.6" marker-end="url(#mf5)"/>
        <text class="ar" x="233" y="78" text-anchor="middle">过了</text>
        <rect class="box" x="264" y="28" width="204" height="124" rx="14"/>
        <text class="t" x="280" y="58">② 语义层</text>
        <text class="bad" x="280" y="84">未达成</text>
        <text class="s" x="280" y="108">无人解释为何成立</text>
        <text class="s" x="280" y="126">25 万页，读不完</text>
        <text class="s" x="280" y="144">没有人类可读证明</text>
        <line class="line" x1="468" y1="90" x2="494" y2="90" stroke="var(--accent)" stroke-width="1.6" marker-end="url(#mf5)"/>
        <text class="ar" x="481" y="78" text-anchor="middle">卡住</text>
        <rect class="box" x="512" y="28" width="172" height="124" rx="14"/>
        <text class="t" x="528" y="58">③ 社会层</text>
        <text class="bad" x="528" y="84">未达成</text>
        <text class="s" x="528" y="108">无期刊与同行评议</text>
        <text class="s" x="528" y="126">Clay 仍标未解决</text>
        <text class="s" x="528" y="144">奖项与共识未发生</text>
      </svg>
      <figcaption>把「证明」拆成三道关：机器层面是否真对（内核层，已过）、人能否读懂并相信它为何成立（语义层，没过）、学界是否接受并把它写进教科书（社会层，没过）。目前只过了第一道。</figcaption>
    </figure>

"""

a1 = ".bandkey.dim"
assert s.count(a1) == 1, s.count(a1)
i = s.index(a1)
j = s.index("</p>", i) + 4
s = s[:j] + FIGS_14 + s[j:]

a2 = '<div class="twocol">\n      <div class="box">\n        <h3>支持方怎么说</h3>'
assert s.count(a2) == 1, s.count(a2)
s = s.replace(a2, FIG5 + a2)

a3 = "</style>"
assert s.count(a3) == 1
s = s.replace(a3, CSS + a3)

io.open(p, "w", encoding="utf-8").write(s)
print("CSS + 5 figures written; bytes:", len(s.encode("utf-8")))

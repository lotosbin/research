import json, re

PATH = '/tmp/riemann-graph/index.html'
s = open(PATH, encoding='utf-8').read()
d = json.load(open('/tmp/riemann-graph/data.json', encoding='utf-8'))
NODES, STEPS, LAYERS = d['NODES'], d['STEPS'], d['LAYERS']
OLD_STEPS = [dict(x) for x in d['STEPS']]
byid = {n['id']: n for n in NODES}

# ---------------------------------------------------------------- 新的预备层
def N(id, zh, en, col, row, deps, d_, r_):
    return {"id": id, "zh": zh, "en": en, "layer": 0, "col": col, "row": row,
            "deps": deps, "step": 0, "tag": "std", "d": d_, "r": r_}

BASE = [
N("ints", ["数与整除"], "Integers and divisibility", 0, 0, [],
  "自然数、整除、互素；欧几里得算法；模 n 的剩余类 Z/nZ，运算按 n 取模。",
  "Dirichlet 特征就是 Z/nZ 上的一个乘法字符；而“整除”是整份证明的算术语言——重数下界说的其实是某物被整除。"),
N("limits", ["极限与连续"], "Limits and continuity", 1, 0, ["ints"],
  "极限的 ε–δ 定义；连续函数；介值定理；闭区间上连续函数有界且能取到最值。",
  "密度函数、迹公式里被积函数的连续性、显式公式里逐项取极限的合法性，都从这两条出发。"),
N("seq", ["数列与收敛"], "Sequences and convergence", 2, 0, ["ints", "limits"],
  "数列；单调有界原理；柯西列；收敛数列在加减乘除与复合下仍然收敛。",
  "“零点密度”“素数密度”“N(T) 的渐近”都是收敛数列的极限语言：先写出一串部分和，再问它趋于什么。"),
N("series0", ["级数"], "Infinite series", 3, 0, ["seq", "limits"],
  "级数收敛 = 部分和数列收敛；绝对收敛与条件收敛；几何级数与调和级数；收敛级数可逐项加减、乘积用柯西乘积；条件收敛级数可以重排成任意和（Riemann 重排定理）。",
  "ζ(s) = Σ n⁻ˢ 就是级数。重排定理解释了为什么不能靠“对原级数直接加减”做证明——必须先解析延拓，延拓之后求和顺序才安全。"),
N("asy", ["渐近记号"], "Asymptotic notation", 4, 0, ["limits"],
  "f = O(g) 表示 |f/g| 有界；f = o(g) 表示比值趋 0；f ~ g 表示比值趋 1；Θ、≪ 分别表示同阶与远小于。",
  "整份证明的措辞语言：“误差 O(log T)”“N(T) ~ (T/2π)log(T/2πe)”“比值 ≪ 1”。看不懂这句，就看不懂定理在说什么。"),
N("deriv", ["导数与微分"], "Differentiation", 5, 0, ["limits", "ints"],
  "导数的极限定义；线性、链式法则、乘积法则；微分 df = f′(x)dx；泰勒展开 f(x) = Σ f⁽ᵏ⁾(x₀)/k! · (x−x₀)ᵏ + o((x−x₀)ᵏ)。",
  "theta 函数在格对上的“导数”正是提升矩阵元的来源；泰勒展开给出“消失阶数”的度量，而消失阶数正是后面重数的度量。"),
N("holo0", ["复变函数", "与柯西定理"], "Complex analysis and Cauchy", 7, 0, ["cx", "deriv", "limits"],
  "复可导 ⇒ 满足柯西–黎曼方程 ⇒ 解析；柯西积分定理（解析函数在闭区域上的积分为零）与柯西积分公式 f(z₀) = (1/2πi)∮ f(z)/(z−z₀)dz；留数。",
  "解析延拓、零点的局部结构、用留数算 ζ 的值，都从这里出发。它也是“复数”这一层真正开始干活的地方。"),
N("power", ["幂级数", "与解析展开"], "Power series", 8, 0, ["holo0"],
  "解析函数在每一点附近等价于一个收敛幂级数；收敛半径；解析函数由局部值唯一决定。",
  "“知道一小片就知道全部”的严格形式——这就是解析延拓能成立、而普通实函数不能的原因。"),
N("fourier0", ["傅里叶级数", "与变换"], "Fourier series", 9, 0, ["deriv", "cx", "limits"],
  "把周期函数展开成三角级数；傅来叶系数由内积给出；Parseval 恒等式；卷积定理。",
  "theta 求和、显式公式、迹公式、离散傅来叶变换，全都在“卷积 / 变换”的语言里描述。"),
N("norm", ["范数与不等式"], "Norms and inequalities", 10, 0, ["limits", "deriv"],
  "向量范数；Cauchy–Schwarz；Minkowski；Hölder；Young 不等式；L^p 空间；完备性与压缩映射原理。",
  "误差估计里到处是 Cauchy–Schwarz；L^p 平均出现在密度估计里；压缩映射原理是 AI agent 反复自我修正还能收敛的原因。"),
N("set", ["集合、映射", "与双射"], "Sets and maps", 0, 1, [],
  "集合运算；函数是集合之间的映射；单射、满射、双射与逆映射；像与原像。",
  "“一族 L 函数”“把格按局部等价分类”都是集合语言；双射对应可逆的步骤：Euler 乘积、可逆矩阵、可逆提升。"),
N("vec", ["向量空间", "与维数"], "Vector spaces", 1, 1, ["set"],
  "线性组合；相关与无关；基与维数；子空间；商空间；复化。",
  "自守表示是某个向量空间的表示；格类 = 商空间里的等价类；矩阵是线性映射的坐标写法。"),
N("grp", ["群与群同态"], "Groups and homomorphisms", 2, 1, ["set"],
  "运算的结合律、单位元、逆元；子群；群同态及其核与像；商群；群作用。",
  "Dirichlet 特征、酉群、离散格、模群 GL(2,Z) 都从这里来；theta 提升本质上是群之间的同态。"),
N("mat", ["矩阵"], "Matrices", 3, 1, ["vec"],
  "矩阵是线性映射的坐标写法；矩阵乘法 = 映射复合；行列式刻画可逆性；秩；转置与逆矩阵；相似与对角化。",
  "复合提升 = 矩阵相乘——这正是重数逐级累积的机制；行列式的整除性是重数下界的载体。"),
N("inner", ["内积、正交", "与特征值"], "Inner products and eigenvalues", 4, 1, ["mat"],
  "内积空间；共轭转置与 Hermite 矩阵；正交归一；实对称矩阵可正交对角化；特征值与特征向量；自伴算子有实谱。",
  "U(n) 是保持内积的群；Hermite 格的对偶恰好是它自己的 1/2 缩放；“自伴谱”那条被否定的路线用的正是这套语言。"),
N("lat", ["格点与格"], "Lattice points and lattices", 5, 1, ["vec", "grp"],
  "格 = 离散加法子群 L = A·Zⁿ；Gram 矩阵 G = A* A；covolume = |det G|^{1/2}；覆盖半径；格点计数（Gauss 圆问题）。",
  "theta 是格上的和；格类 = 局部等价分类；余体积就是格点的平均密度；覆盖半径出现在误差估计里。"),
N("parity", ["偶点", "与奇偶性"], "Even points and parity", 6, 1, ["lat", "mat"],
  "偶函数 f(−z) = f(z)、奇函数 f(−z) = −f(z)；偶格指 Gram 矩阵对角元全为偶数；theta 级数按奇偶分成偶部与奇部；二次型取整值的奇偶性（Gauss 定理）。",
  "theta 级数只含偶次幂，提升时只取偶部或奇部中的一支。“偶点”指的就是这个奇偶分解里的偶部分——它决定了提升过程中哪些格对会真正贡献。"),
N("dual", ["对偶"], "Duality", 7, 1, ["lat", "mat", "fourier0"],
  "对偶格 L* = { y : ⟨x,y⟩ ∈ Z 对一切 x ∈ L }；配对 ⟨·,·⟩ 与商 L/L*；傅来叶对偶原理（Poisson 求和就是 L 与 L* 的配对）；抽象地，对偶 = 用配对把一个对象换成另一个对象。",
  "Poisson 求和、跷跷板恒等式、迹公式都是“对偶换元”：把难算的一侧换成好算的一侧。"),
N("meas", ["测度与积分"], "Measure and integration", 8, 1, ["limits", "set"],
  "把长度推广成测度；可测集与可测函数；Lebesgue 积分；Fubini 定理（交换积分次序）；单调收敛定理。",
  "自守形式在商空间上的积分就是 Haar 测度积分；显式公式里“对零点求和”靠 Fubini 换成“对 x 积分”。"),
N("prob", ["概率与期望"], "Probability and expectation", 9, 1, ["meas"],
  "概率空间与随机变量；期望；方差；独立性；大数律。",
  "迹公式里的“迹”就是一个平均；密度估计里的二阶矩就是方差；Guth–Maynard 的“新值估计”本质上是在控制高次矩。"),
]

# ---------------------------------------------------------------- 现有节点：换层、换列、换依赖
COL = {
 "series":(2,1), "cx":(0,6), "holo":(1,7), "cont":(1,8), "fourier":(1,9),
 "group":(1,2), "haar":(1,3), "prime":(2,0), "zeta":(2,2), "euler":(2,3),
 "pnt":(2,4), "gamma":(2,5), "feq":(2,6), "zero":(3,5), "rh":(3,4),
 "count":(3,6), "critical":(3,7), "density":(3,8), "free":(3,9), "explicit":(3,10),
 "stepanov":(4,6), "dirchar":(4,2), "dirl":(4,3), "siegel":(4,4), "grh":(4,5),
 "automorphic":(4,8), "theta":(5,6), "unitary":(5,5), "lift":(5,7), "seesaw":(5,8),
 "trace":(5,9), "barrier":(6,9), "siegeldet":(6,5), "lattice":(6,6), "matrix":(6,7),
 "mult":(6,8), "covol":(6,10), "average":(6,11), "positivity":(7,9), "closeline":(7,10),
 "grhproof":(7,11), "theorem":(8,8), "lean":(9,2), "mathlib":(9,3), "axioms":(9,4),
 "agent":(9,5), "kernel":(9,6), "align":(9,8), "understand":(9,7),
}
DEPS = {
 "cx":["ints"], "holo":["cx","holo0"], "cont":["holo"], "fourier":["holo","dual","fourier0"],
 "group":["grp","vec"], "haar":["meas","grp"], "series":["series0","prime"], "prime":["ints"],
 "zeta":["series","prime"], "euler":["prime","zeta"], "pnt":["euler","cont"], "gamma":["cont"],
 "feq":["gamma","euler","fourier"], "zero":["cont","feq"], "rh":["zero"], "count":["zero","gamma"],
 "critical":["count"], "density":["count"], "free":["density"], "explicit":["fourier","zero","pnt"],
 "stepanov":["holo"], "dirchar":["grp"], "dirl":["dirchar","zeta"], "siegel":["dirl"],
 "grh":["dirl","rh"], "automorphic":["grp","haar","holo"], "theta":["fourier","gamma","parity"],
 "unitary":["inner","grp","haar","lat"], "lift":["theta","unitary","automorphic"],
 "seesaw":["lift","unitary","automorphic"], "trace":["automorphic","haar","prob"],
 "barrier":["density","free"], "siegeldet":["siegel","stepanov"],
 "lattice":["unitary","siegeldet","lat","mat"], "matrix":["lattice","lift","mat"],
 "mult":["matrix"], "covol":["haar","lattice","norm"],
 "average":["barrier","mult","dirchar","seesaw"], "positivity":["explicit","mult"],
 "closeline":["density","positivity","average"], "grhproof":["average","dirl"],
 "theorem":["rh","closeline","grhproof"], "lean":[], "mathlib":["lean"], "axioms":["lean"],
 "agent":["mathlib","lean"], "kernel":["axioms","theorem","lean"],
 "align":["mathlib","theorem"], "understand":["kernel","agent","align"],
}

NEW = []
for n in NODES:
    o = {"id": n["id"], "zh": n["zh"], "en": n["en"], "layer": n["layer"] + 1,
         "col": n["col"], "row": 0, "deps": n["deps"], "step": n["step"], "tag": n["tag"],
         "d": n["d"], "r": n["r"]}
    if n["id"] in COL:
        o["layer"], o["col"] = COL[n["id"]]
    if n["id"] in DEPS:
        o["deps"] = DEPS[n["id"]]
    NEW.append(o)

# cx / series 文案更新
for o in NEW:
    if o["id"] == "cx":
        o["d"] = "a+bi 的四则运算；模 |z| = √(a²+b²)；共轭 z̄；极形式 z = re^{iθ}；欧拉公式 e^{iθ} = cos θ + i sin θ。复平面把两个实数变成一个点。"
        o["r"] = "ζ 的自变量是复数；猜想的结论是复平面上的一条竖线；离散傅来叶变换的相位、格在 Cⁿ 中的推广都从这里来。"
    if o["id"] == "series":
        o["d"] = "对 s > 1，ζ(s) = Σ n⁻ˢ。更一般地 Σ χ(n)/nˢ 称为 Dirichlet 级数；这里的 χ 是模 q 的剩余类上的函数。"
        o["r"] = "它既是 ζ 的定义式，也是 Dirichlet L 函数的模板——同一个模版，换一个 χ，就得到一族 L 函数。"

NODES = BASE + NEW

# ---------------------------------------------------------------- 层
LAYERS = [
 {"n":0, "name":"预备：算术 · 分析 · 代数 · 几何 · 测度", "rows":2},
 {"n":1, "name":"地基：复分析 · 群 · 测度"},
 {"n":2, "name":"ζ 函数与素数"},
 {"n":3, "name":"零点 · 显式公式 · 密度"},
 {"n":4, "name":"L 函数 · 特征 · 自守形式"},
 {"n":5, "name":"theta 与提升"},
 {"n":6, "name":"重数引擎"},
 {"n":7, "name":"收口"},
 {"n":8, "name":"定理"},
 {"n":9, "name":"形式化与 AI"},
]

# ---------------------------------------------------------------- 步骤
BASE_IDS = [b["id"] for b in BASE]
STEP0 = {
 "n": 0,
 "title": "预备：先把地基看懂",
 "goal": "知道级数、复数、导数、矩阵、格、测度这些词，在整条证明里各自负责什么。",
 "prose": [
  "图谱最底层的 21 个节点没有数学深度，但每个都能用一句话说清。后面的每个引理都站在它们上面——跳过这一层，上面每根箭头都会变成黑箱。",
  "其中四个是承重的：级数（ζ 就是一串无穷和）、复数（零点落在复平面上）、格与对偶（theta 求和是格与对偶格的配对）、矩阵（复合提升就是矩阵相乘）。",
  "其余的先当词汇表用：读到一个不认识的名词，就回到词典视图查它在这条证明里负责什么。"
 ],
 "analogy": ["这一层相当于数学的字母表。你不需要会写诗，但每个字都得认得。"],
 "nodes": BASE_IDS,
 "q": "这些预备概念真的需要先学吗？",
 "a": "不需要会做题，只需要知道它们是什么、彼此什么关系。本图谱把 21 个预备节点放在最底，它们是全部依赖的起点。"
}
EXTRA = {
 1: ["ints", "seq", "series0"],
 2: ["cx", "holo0", "power", "limits", "deriv"],
 4: ["asy"],
 5: ["grp", "dirchar"],
 6: ["mat", "inner", "lat", "parity", "dual", "meas", "fourier0"],
 7: ["norm"],
}
STEPS = [STEP0]
for st in OLD_STEPS:
    for k in EXTRA.get(st["n"], []):
        if k not in st["nodes"]:
            st["nodes"].append(k)
    STEPS.append(st)

# ---------------------------------------------------------------- 输出 JS
def emit(arr, indent="  "):
    out = []
    for o in arr:
        out.append(indent + json.dumps(o, ensure_ascii=False))
    return "[\n" + ",\n".join(out) + "\n]"

js_layers = "const LAYERS = " + emit(LAYERS) + ";"
js_nodes = "const NODES = " + emit(NODES) + ";"
js_steps = "const STEPS = " + emit(STEPS) + ";"

s = re.sub(r'const LAYERS = \[.*?\n\];', lambda m: js_layers, s, count=1, flags=re.S)
s = re.sub(r'const NODES = \[.*?\n\];', lambda m: js_nodes, s, count=1, flags=re.S)
s = re.sub(r'const STEPS = \[.*?\n\];', lambda m: js_steps, s, count=1, flags=re.S)

# ---------------------------------------------------------------- 几何：支持层内多行
old_geo = """const NODE_W = 108, NODE_H = 44, COL_GAP = 118, X0 = 74, Y0 = 56, ROW_GAP = 132;

function pos(node){
  return { x: X0 + node.col * COL_GAP, y: Y0 + node.layer * ROW_GAP };
}"""
new_geo = """const NODE_W = 108, NODE_H = 44, COL_GAP = 118, X0 = 74, Y0 = 56, ROW_GAP = 132;

const LSTART = (function(){
  const m = {}; let acc = 0;
  LAYERS.forEach(L => { m[L.n] = acc; acc += (L.rows || 1); });
  m.__total = acc;
  return m;
})();
const MAXCOL = NODES.reduce((a, n) => Math.max(a, n.col), 0);
const levelOf = n => LSTART[n.layer] + (n.row || 0);

function pos(node){
  return { x: X0 + node.col * COL_GAP, y: Y0 + levelOf(node) * ROW_GAP };
}"""
assert old_geo in s
s = s.replace(old_geo, new_geo)

old_band = """  // 层带：左侧 L0..L8 编号 + 极淡的隔行底色 + 细分隔线
  LAYERS.forEach(L => {
    const y = Y0 + L.n * ROW_GAP;
    if (L.n % 2 === 1) {
      svg.appendChild(el("rect", {x:40, y:y-14, width:1352, height:ROW_GAP-4, fill:"var(--surface-2)", opacity:".34"}));
    }
    svg.appendChild(el("line", {x1:40, y1:y-14, x2:1392, y2:y-14, class:"bandline"}));
    const t = el("text", {x:32, y:y + NODE_H/2 + 3, class:"bandname"});
    t.textContent = "L" + L.n;
    svg.appendChild(t);
  });"""
new_band = """  // 层带：左侧 L0..L9 编号 + 极淡的隔行底色 + 细分隔线（层可含多行）
  const VB_W = X0 + (MAXCOL + 1) * COL_GAP + 46;
  const VB_H = Y0 + LSTART.__total * ROW_GAP + 46;
  svg.setAttribute("viewBox", `0 0 ${VB_W} ${VB_H}`);
  LAYERS.forEach(L => {
    const y = Y0 + LSTART[L.n] * ROW_GAP;
    const h = (L.rows || 1) * ROW_GAP;
    if (L.n % 2 === 1) {
      svg.appendChild(el("rect", {x:40, y:y-14, width:VB_W-80, height:h-4, fill:"var(--surface-2)", opacity:".34"}));
    }
    svg.appendChild(el("line", {x1:40, y1:y-14, x2:VB_W-40, y2:y-14, class:"bandline"}));
    const t = el("text", {x:32, y:y + h/2 + 3, class:"bandname"});
    t.textContent = "L" + L.n;
    svg.appendChild(t);
  });"""
assert old_band in s
s = s.replace(old_band, new_band)

old_edge = """      const a = pos(byId.get(dep)), b = pos(n);
      let pts;
      if (Math.abs(a.y - b.y) < 1){
        // 同层：相邻两格直接水平连；中间隔着别的节点时，走本行下方的总线
        const yc = a.y + NODE_H/2;
        if (b.col - a.col <= 1){
          pts = [{x:a.x + NODE_W + 2, y:yc}, {x:b.x - 4, y:yc}];
        } else {
          const key = n.layer + ":" + dep;
          const k = busCount.get(key) || 0;
          busCount.set(key, k + 1);
          const bus = a.y + NODE_H + 9 + (k % 3) * 5;
          pts = [{x:a.x + NODE_W + 2, y:yc}, {x:a.x + NODE_W + 10, y:yc},
                 {x:a.x + NODE_W + 10, y:bus}, {x:b.x - 12, y:bus},
                 {x:b.x - 12, y:yc}, {x:b.x - 4, y:yc}];
        }
      } else {
        const x1 = a.x + NODE_W/2, y1 = a.y + NODE_H + 1;
        const x2 = b.x + NODE_W/2, y2 = b.y - 4;
        if (Math.abs(x1 - x2) < 1.5){
          pts = [{x:x1,y:y1}, {x:x2,y:y2}];
        } else {
          const midY = y1 + (y2 - y1) * 0.5;
          pts = [{x:x1,y:y1}, {x:x1,y:midY}, {x:x2,y:midY}, {x:x2,y:y2}];
        }
      }"""
new_edge = """      const a = pos(byId.get(dep)), b = pos(n);
      const la = levelOf(byId.get(dep)), lb = levelOf(n);
      let pts;
      if (Math.abs(a.y - b.y) < 1){
        // 同一行：相邻两格直接水平连；中间隔着别的节点时，走本行下方的总线
        const yc = a.y + NODE_H/2;
        if (b.col - a.col <= 1){
          pts = [{x:a.x + NODE_W + 2, y:yc}, {x:b.x - 4, y:yc}];
        } else {
          const key = la + ":" + dep;
          const k = busCount.get(key) || 0;
          busCount.set(key, k + 1);
          const bus = a.y + NODE_H + 9 + (k % 3) * 5;
          pts = [{x:a.x + NODE_W + 2, y:yc}, {x:a.x + NODE_W + 10, y:yc},
                 {x:a.x + NODE_W + 10, y:bus}, {x:b.x - 12, y:bus},
                 {x:b.x - 12, y:yc}, {x:b.x - 4, y:yc}];
        }
      } else if (Math.abs(lb - la) === 1){
        // 相邻层：在两层之间的空档折一次
        const x1 = a.x + NODE_W/2, y1 = a.y + NODE_H + 1;
        const x2 = b.x + NODE_W/2, y2 = b.y - 4;
        if (Math.abs(x1 - x2) < 1.5){
          pts = [{x:x1,y:y1}, {x:x2,y:y2}];
        } else {
          const midY = y1 + (y2 - y1) * 0.5;
          pts = [{x:x1,y:y1}, {x:x1,y:midY}, {x:x2,y:midY}, {x:x2,y:y2}];
        }
      } else {
        // 跨多层：沿列间空隙下降，不穿过中间的节点
        const x1 = a.x + NODE_W/2, y1 = a.y + NODE_H + 1;
        const x2 = b.x + NODE_W/2, y2 = b.y - 4;
        const gkey = Math.round(a.x);
        const k = gutterCount.get(gkey) || 0;
        gutterCount.set(gkey, k + 1);
        let gx = a.x + NODE_W + 5 + (k % 3) * 2;
        if (gx > VB_W - 50) gx = a.x - 6;
        pts = [{x:x1,y:y1}, {x:gx,y:y1}, {x:gx,y:y2-24}, {x:x2,y:y2-24}, {x:x2,y:y2}];
      }"""
assert old_edge in s
s = s.replace(old_edge, new_edge)
s = s.replace("  const busCount = new Map();", "  const busCount = new Map();\n  const gutterCount = new Map();")

# ---------------------------------------------------------------- CSS：svg 宽度自适应
s = s.replace(".graphbox svg{display:block; width:1400px; max-width:none; height:auto}",
              ".graphbox svg{display:block; width:100%; min-width:1180px; max-width:1530px; height:auto}")

# ---------------------------------------------------------------- 文案
s = s.replace("<span>49 CONCEPTS · 2026</span>", "<span>69 CONCEPTS · 2026</span>")
s = s.replace("这份图谱把它拆成 49 个概念", "这份图谱把它拆成 69 个概念")
s = s.replace("从复数开始，经过零点、L 函数、theta 提升，最后落到内核检查。",
              "从数、极限、级数、复数这些地基开始，经过零点、L 函数、theta 提升，最后落到内核检查。")
s = s.replace("viewBox=\"0 0 1400 1210\" role=\"img\" aria-label=\"黎曼猜想证明的概念依赖图：九层，从复数与素数到 Lean 定理与形式化验证。\"",
              "role=\"img\" aria-label=\"黎曼猜想证明的概念依赖图：十层，从数与极限等预备知识，到 Lean 定理与形式化验证。\"")
s = s.replace("<p class=\"bandkey\"><b>L0</b> 地基 · <b>L1</b> ζ 与素数 · <b>L2</b> 零点与显式公式 · <b>L3</b> L 函数与自守形式 · <b>L4</b> theta 与提升 · <b>L5</b> 重数引擎 · <b>L6</b> 收口 · <b>L7</b> 定理 · <b>L8</b> 形式化</p>",
              "<p class=\"bandkey\"><b>L0</b> 预备（算术·分析·代数·几何·测度）· <b>L1</b> 地基 · <b>L2</b> ζ 与素数 · <b>L3</b> 零点与显式公式 · <b>L4</b> L 函数与自守形式 · <b>L5</b> theta 与提升 · <b>L6</b> 重数引擎 · <b>L7</b> 收口 · <b>L8</b> 定理 · <b>L9</b> 形式化</p>")
s = s.replace("与导读的对应：第 1–2 步走 L0–L1，第 3–4 步走 L2，第 5 步走 L3，第 6–7 步走 L4–L6，第 8 步走 L7–L8。",
              "与导读的对应：第 0 步走 L0，第 1–2 步走 L1–L2，第 3–4 步走 L3，第 5 步走 L4，第 6–7 步走 L5–L7，第 8 步走 L8–L9。")
s = s.replace("<h2>八步，从素数走到内核</h2>", "<h2>九步，从预备走到内核</h2>")
s = s.replace("每一步只解决一个问题。", "第 0 步是地基，其后每一步只解决一个问题。")
s = s.replace('STEP ${String(s.n).padStart(2,"0")} / 08',
              'STEP ${String(s.n).padStart(2,"0")} / ${String(STEPS.length-1).padStart(2,"0")}')

open(PATH, 'w', encoding='utf-8').write(s)
print("nodes", len(NODES), "steps", len(STEPS), "layers", len(LAYERS))
print("edges", sum(len(n["deps"]) for n in NODES))
ids = {n["id"] for n in NODES}
bad = [(n["id"], dp) for n in NODES for dp in n["deps"] if dp not in ids]
print("missing deps:", bad)
cols = {}
for n in NODES:
    k = (n["layer"], n["row"])
    cols.setdefault(k, []).append((n["col"], n["id"]))
for k, v in sorted(cols.items()):
    cs = [c for c, _ in v]
    assert len(cs) == len(set(cs)), (k, v)
print("col conflicts: none")

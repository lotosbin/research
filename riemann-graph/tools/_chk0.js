
/* ---------------- 公式排版：一个极小的 TeX→HTML 渲染器（无外部依赖） ---------------- */
const SYM = {
  sum:"∑",prod:"∏",int:"∫",oint:"∮",partial:"∂",infty:"∞",approx:"≈",sim:"∼",simeq:"≈",equiv:"≡",ll:"≪",leq:"≤",le:"≤",geq:"≥",ge:"≥",ne:"≠",neq:"≠",eq:"=",propto:"∝",mapsto:"↦",
  in:"∈",ni:"∋",notin:"∉",subset:"⊂",supset:"⊃",cup:"∪",cap:"∩",forall:"∀",exists:"∃",nabla:"∇",
  cdot:"·",times:"×",pm:"±",mp:"∓",to:"→",rightarrow:"→",leftarrow:"←",Rightarrow:"⇒",Leftarrow:"⇐",
  circ:"∘",star:"∗",cdots:"⋯",dots:"…",ldots:"…",langle:"⟨",rangle:"⟩",langle0:"⟨",rangle0:"⟩",
  alpha:"α",beta:"β",gamma:"γ",delta:"δ",epsilon:"ε",varepsilon:"ε",zeta:"ζ",eta:"η",theta:"θ",
  iota:"ι",kappa:"κ",lambda:"λ",mu:"μ",nu:"ν",xi:"ξ",pi:"π",varpi:"ϖ",rho:"ρ",varrho:"ρ",sigma:"σ",
  varsigma:"ς",tau:"τ",upsilon:"υ",phi:"φ",varphi:"φ",chi:"χ",psi:"ψ",omega:"ω",Gamma:"Γ",Delta:"Δ",
  Theta:"Θ",Lambda:"Λ",Xi:"Ξ",Pi:"Π",Sigma:"Σ",Phi:"Φ",Psi:"Ψ",Omega:"Ω"
};
const FN = {log:"log",ln:"ln",lg:"log",sin:"sin",cos:"cos",tan:"tan",exp:"exp",max:"max",min:"min",
  det:"det",dim:"dim",ker:"ker",arg:"arg",Re:"Re",Im:"Im"};
const esc = s => String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");

function renderMath(src){
  const S = String(src).replace(/\s+/g," ");
  let i = 0;
  const body = stop => {
    let out = "";
    while (i < S.length){
      const c = S[i];
      if (c === "}" && stop) break;
      if (c === "\\"){ i++; out += cmd(); continue; }
      if (c === "^" || c === "_"){ i++; out += script(c === "^"); continue; }
      if (c === "{"){ i++; out += body(true); i++; continue; }
      if (c === "$"){ i++; out += "$"; continue; }
      out += esc(c); i++;
    }
    return out;
  };
  const arg = () => {
    if (S[i] === "{") { i++; const a = body(true); i++; return a; }
    if (S[i] === "}" || S[i] === "^" || S[i] === "_" || S[i] === " ") return "";
    const c = S[i]; i++; return esc(c);
  };
  const script = sup => {
    if (i >= S.length) return "";
    if (S[i] === "{") { i++; const a = body(true); i++; return sup ? "<sup>" + a + "</sup>" : "<sub>" + a + "</sub>"; }
    if (S[i] === "}" || S[i] === "^" || S[i] === "_") return sup ? "<sup></sup>" : "<sub></sub>";
    if (S[i] === "\\") { i++; const a = cmd(); return sup ? "<sup>" + a + "</sup>" : "<sub>" + a + "</sub>"; }
    const c = S[i]; i++; return sup ? "<sup>" + esc(c) + "</sup>" : "<sub>" + esc(c) + "</sub>";
  };
  const cmd = () => {
    let name = "";
    while (i < S.length && /[a-zA-Z]/.test(S[i])) { name += S[i]; i++; }
    if (!name) { if (S[i] === " ") i++; return " "; }
    if (name === "frac") return "<span class=\"frac\"><span class=\"num\">" + arg() + "</span><span class=\"den\">" + arg() + "</span></span>";
    if (name === "tfrac" || name === "dfrac") return "<span class=\"frac\"><span class=\"num\">" + arg() + "</span><span class=\"den\">" + arg() + "</span></span>";
    if (name === "sqrt"){
      let root = "";
      if (S[i] === "[") { i++; while (S[i] && S[i] !== "]"){ root += S[i]; i++; } i++; }
      return "<span class=\"sqrt\"><span class=\"rad\">" + arg() + "</span></span>" + (root ? "<sup>[" + esc(root) + "]</sup>" : "");
    }
    if (name === "text" || name === "mathrm" || name === "operatorname" || name === "mathbb"){
      const a = arg();
      return name === "mathbb" ? "<span class=\"bb\">" + a + "</span>" : a;
    }
    if (name === "overline" || name === "bar" || name === "vec" || name === "hat"){
      const cls = name === "overline" ? "ov" : "bar";
      return "<span class=\"" + cls + "\">" + arg() + "</span>";
    }
    if (name in SYM) return SYM[name];
    if (name in FN) return "<span class=\"op\">" + FN[name] + "</span>";
    if (name === "left" || name === "right" || name === "big" || name === "Big" || name === "bigg" || name === "Bigg") return "";
    if (name === "," || name === ";" || name === "!") return " ";
    if (name === " ") return " ";
    return esc(name);
  };
  return body(false);
}

function mjHtml(text){
  return String(text).replace(/\$([^$]+)\$/g, (m, t) => "<span class=\"mj\">" + renderMath(t) + "</span>");
}

"use strict";

/* ---------------- 数据 ---------------- */

const LAYERS = [
  {"n": 0, "name": "预备：算术 · 分析 · 代数 · 几何 · 测度", "rows": 2},
  {"n": 1, "name": "地基：复分析 · 群 · 测度"},
  {"n": 2, "name": "ζ 函数与素数"},
  {"n": 3, "name": "零点 · 显式公式 · 密度"},
  {"n": 4, "name": "L 函数 · 特征 · 自守形式"},
  {"n": 5, "name": "theta 与提升"},
  {"n": 6, "name": "重数引擎"},
  {"n": 7, "name": "收口"},
  {"n": 8, "name": "定理"},
  {"n": 9, "name": "形式化与 AI"}
];

const NODES = [
  {"id": "ints", "zh": ["数与整除"], "en": "Integers and divisibility", "layer": 0, "col": 0, "row": 0, "deps": [], "step": 0, "tag": "std", "d": "自然数、整除、互素；欧几里得算法；模 n 的剩余类 Z/nZ，运算按 n 取模。", "r": "Dirichlet 特征就是 Z/nZ 上的一个乘法字符；而“整除”是整份证明的算术语言——重数下界说的其实是某物被整除。"},
  {"id": "limits", "zh": ["极限与连续"], "en": "Limits and continuity", "layer": 0, "col": 1, "row": 0, "deps": ["ints"], "step": 0, "tag": "std", "d": "极限的 ε–δ 定义；连续函数；介值定理；闭区间上连续函数有界且能取到最值。", "r": "密度函数、迹公式里被积函数的连续性、显式公式里逐项取极限的合法性，都从这两条出发。"},
  {"id": "seq", "zh": ["数列与收敛"], "en": "Sequences and convergence", "layer": 0, "col": 2, "row": 0, "deps": ["ints", "limits"], "step": 0, "tag": "std", "d": "数列；单调有界原理；柯西列；收敛数列在加减乘除与复合下仍然收敛。", "r": "“零点密度”“素数密度”“N(T) 的渐近”都是收敛数列的极限语言：先写出一串部分和，再问它趋于什么。"},
  {"id": "series0", "zh": ["级数"], "en": "Infinite series", "layer": 0, "col": 3, "row": 0, "deps": ["seq", "limits"], "step": 0, "tag": "std", "d": "级数收敛 = 部分和数列收敛；绝对收敛与条件收敛；几何级数与调和级数；收敛级数可逐项加减、乘积用柯西乘积；条件收敛级数可以重排成任意和（Riemann 重排定理）。", "r": "$\\zeta(s)=\\sum_{n\\ge1}n^{-s}$ 就是级数。重排定理解释了为什么不能靠“对原级数直接加减”做证明——必须先解析延拓，延拓之后求和顺序才安全。"},
  {"id": "asy", "zh": ["渐近记号"], "en": "Asymptotic notation", "layer": 0, "col": 4, "row": 0, "deps": ["limits"], "step": 0, "tag": "std", "d": "f = O(g) 表示 |f/g| 有界；f = o(g) 表示比值趋 0；f ~ g 表示比值趋 1；Θ、≪ 分别表示同阶与远小于。", "r": "整份证明的措辞语言：“误差 $O(\\log T)$”“$N(T)\\sim\\frac{T}{2\\pi}\\log\\frac{T}{2\\pi e}$”“比值 $\\ll 1$”。看不懂这句，就看不懂定理在说什么。"},
  {"id": "deriv", "zh": ["导数与微分"], "en": "Differentiation", "layer": 0, "col": 5, "row": 0, "deps": ["limits", "ints"], "step": 0, "tag": "std", "d": "导数的极限定义；线性、链式法则、乘积法则；微分 $df=f'(x)\,dx$；泰勒展开 $f(x)=\\sum_k\\frac{f^{(k)}(x_0)}{k!}(x-x_0)^k+o((x-x_0)^k)$。", "r": "theta 函数在格对上的“导数”正是提升矩阵元的来源；泰勒展开给出“消失阶数”的度量，而消失阶数正是后面重数的度量。"},
  {"id": "holo0", "zh": ["复变函数", "与柯西定理"], "en": "Complex analysis and Cauchy", "layer": 0, "col": 7, "row": 0, "deps": ["cx", "deriv", "limits"], "step": 0, "tag": "std", "d": "复可导 ⇒ 满足柯西–黎曼方程 ⇒ 解析；柯西积分定理（解析函数在闭区域上的积分为零）与柯西积分公式 $f(z_0)=\\frac{1}{2\\pi i}\\oint\\frac{f(z)}{z-z_0}\,dz$；留数。", "r": "解析延拓、零点的局部结构、用留数算 ζ 的值，都从这里出发。它也是“复数”这一层真正开始干活的地方。"},
  {"id": "power", "zh": ["幂级数", "与解析展开"], "en": "Power series", "layer": 0, "col": 8, "row": 0, "deps": ["holo0"], "step": 0, "tag": "std", "d": "解析函数在每一点附近等价于一个收敛幂级数；收敛半径；解析函数由局部值唯一决定。", "r": "“知道一小片就知道全部”的严格形式——这就是解析延拓能成立、而普通实函数不能的原因。"},
  {"id": "fourier0", "zh": ["傅里叶级数", "与变换"], "en": "Fourier series", "layer": 0, "col": 9, "row": 0, "deps": ["deriv", "cx", "limits"], "step": 0, "tag": "std", "d": "把周期函数展开成三角级数；傅里叶系数由内积给出；Parseval 恒等式；卷积定理。", "r": "theta 求和、显式公式、迹公式、离散傅里叶变换，全都在“卷积 / 变换”的语言里描述。"},
  {"id": "norm", "zh": ["范数与不等式"], "en": "Norms and inequalities", "layer": 0, "col": 10, "row": 0, "deps": ["limits", "deriv"], "step": 0, "tag": "std", "d": "向量范数；Cauchy–Schwarz；Minkowski；Hölder；Young 不等式；L^p 空间；完备性与压缩映射原理。", "r": "误差估计里到处是 Cauchy–Schwarz；L^p 平均出现在密度估计里；压缩映射原理是 AI agent 反复自我修正还能收敛的原因。"},
  {"id": "set", "zh": ["集合、映射", "与双射"], "en": "Sets and maps", "layer": 0, "col": 0, "row": 1, "deps": [], "step": 0, "tag": "std", "d": "集合运算；函数是集合之间的映射；单射、满射、双射与逆映射；像与原像。", "r": "“一族 L 函数”“把格按局部等价分类”都是集合语言；双射对应可逆的步骤：Euler 乘积、可逆矩阵、可逆提升。"},
  {"id": "vec", "zh": ["向量空间", "与维数"], "en": "Vector spaces", "layer": 0, "col": 1, "row": 1, "deps": ["set"], "step": 0, "tag": "std", "d": "线性组合；相关与无关；基与维数；子空间；商空间；复化。", "r": "自守表示是某个向量空间的表示；格类 = 商空间里的等价类；矩阵是线性映射的坐标写法。"},
  {"id": "grp", "zh": ["群与群同态"], "en": "Groups and homomorphisms", "layer": 0, "col": 2, "row": 1, "deps": ["set"], "step": 0, "tag": "std", "d": "运算的结合律、单位元、逆元；子群；群同态及其核与像；商群；群作用。", "r": "Dirichlet 特征、酉群、离散格、模群 GL(2,Z) 都从这里来；theta 提升本质上是群之间的同态。"},
  {"id": "mat", "zh": ["矩阵"], "en": "Matrices", "layer": 0, "col": 3, "row": 1, "deps": ["vec"], "step": 0, "tag": "std", "d": "矩阵是线性映射的坐标写法；矩阵乘法 = 映射复合；行列式刻画可逆性；秩；转置与逆矩阵；相似与对角化。", "r": "复合提升 = 矩阵相乘——这正是重数逐级累积的机制；行列式的整除性是重数下界的载体。"},
  {"id": "inner", "zh": ["内积、正交", "与特征值"], "en": "Inner products and eigenvalues", "layer": 0, "col": 4, "row": 1, "deps": ["mat"], "step": 0, "tag": "std", "d": "内积空间；共轭转置与 Hermite 矩阵；正交归一；实对称矩阵可正交对角化；特征值与特征向量；自伴算子有实谱。", "r": "U(n) 是保持内积的群；Hermite 格的对偶恰好是它自己的 1/2 缩放；“自伴谱”那条被否定的路线用的正是这套语言。"},
  {"id": "lat", "zh": ["格点与格"], "en": "Lattice points and lattices", "layer": 0, "col": 5, "row": 1, "deps": ["vec", "grp"], "step": 0, "tag": "std", "d": "格 = 离散加法子群 $L=A\,\\mathbb{Z}^n$；Gram 矩阵 $G=A^{*}A$；余体积 $=\\sqrt{\\det G}$；覆盖半径；格点计数（Gauss 圆问题）。", "r": "theta 是格上的和；格类 = 局部等价分类；余体积就是格点的平均密度；覆盖半径出现在误差估计里。"},
  {"id": "parity", "zh": ["偶点", "与奇偶性"], "en": "Even points and parity", "layer": 0, "col": 6, "row": 1, "deps": ["lat", "mat"], "step": 0, "tag": "std", "d": "偶函数 f(−z) = f(z)、奇函数 f(−z) = −f(z)；偶格指 Gram 矩阵对角元全为偶数；theta 级数按奇偶分成偶部与奇部；二次型取整值的奇偶性（Gauss 定理）。", "r": "theta 级数只含偶次幂，提升时只取偶部或奇部中的一支。“偶点”指的就是这个奇偶分解里的偶部分——它决定了提升过程中哪些格对会真正贡献。"},
  {"id": "dual", "zh": ["对偶"], "en": "Duality", "layer": 0, "col": 7, "row": 1, "deps": ["lat", "mat", "fourier0"], "step": 0, "tag": "std", "d": "对偶格 $L^*=\{y:\\langle x,y\\rangle\\in\\mathbb{Z}\\text{ 对一切 }x\\in L$；配对 $\\langle\\cdot,\\cdot\\rangle$ 与商 $L/L^*$；傅里叶对偶原理（Poisson 求和就是 L 与 L* 的配对）；抽象地，对偶 = 用配对把一个对象换成另一个对象。", "r": "Poisson 求和、跷跷板恒等式、迹公式都是“对偶换元”：把难算的一侧换成好算的一侧。"},
  {"id": "meas", "zh": ["测度与积分"], "en": "Measure and integration", "layer": 0, "col": 8, "row": 1, "deps": ["limits", "set"], "step": 0, "tag": "std", "d": "把长度推广成测度；可测集与可测函数；Lebesgue 积分；Fubini 定理（交换积分次序）；单调收敛定理。", "r": "自守形式在商空间上的积分就是 Haar 测度积分；显式公式里“对零点求和”靠 Fubini 换成“对 x 积分”。"},
  {"id": "prob", "zh": ["概率与期望"], "en": "Probability and expectation", "layer": 0, "col": 9, "row": 1, "deps": ["meas"], "step": 0, "tag": "std", "d": "概率空间与随机变量；期望；方差；独立性；大数律。", "r": "迹公式里的“迹”就是一个平均；密度估计里的二阶矩就是方差；Guth–Maynard 的“新值估计”本质上是在控制高次矩。"},
  {"id": "series", "zh": ["Dirichlet", "级数"], "en": "Dirichlet series", "layer": 2, "col": 1, "row": 0, "deps": ["series0", "prime"], "step": 1, "tag": "std", "d": "对 $s>1$，$\\zeta(s)=\\sum_{n\\ge1}n^{-s}$。更一般地 $\\sum_n\\chi(n)n^{-s}$ 称为 Dirichlet 级数；这里的 χ 是模 q 的剩余类上的函数。", "r": "它既是 ζ 的定义式，也是 Dirichlet L 函数的模板——同一个模版，换一个 χ，就得到一族 L 函数。"},
  {"id": "cx", "zh": ["复数", "复平面"], "en": "Complex numbers", "layer": 0, "col": 6, "row": 0, "deps": ["ints"], "step": 2, "tag": "std", "d": "$a+bi$ 的四则运算；模 $|z|=\\sqrt{a^2+b^2}$；共轭 $\\bar z$；极形式 $z=re^{i\\theta}$；欧拉公式 $e^{i\\theta}=\\cos\\theta+i\\sin\\theta$。复平面把两个实数变成一个点。", "r": "ζ 的自变量是复数；猜想的结论是复平面上的一条竖线；离散傅里叶变换的相位、格在 $C^n$ 中的推广都从这里来。"},
  {"id": "holo", "zh": ["全纯函数"], "en": "Holomorphic function", "layer": 1, "col": 7, "row": 0, "deps": ["cx", "holo0"], "step": 2, "tag": "std", "d": "在每一点复可导的函数叫全纯。它自动无穷次可导，并且局部能写成幂级数——这种刚性实函数没有。", "r": "证明里“解析”二字的所有威力都来自这条刚性：知道一小片，就知道全部。"},
  {"id": "cont", "zh": ["解析延拓"], "en": "Analytic continuation", "layer": 1, "col": 8, "row": 0, "deps": ["holo"], "step": 2, "tag": "std", "d": "若两个全纯函数在一个有聚点的集合上相等，它们处处相等。于是可以把只在半个平面收敛的级数唯一地扩展出去。", "r": "$\\sum_n n^{-s}$ 只在 $\\operatorname{Re}s>1$ 收敛。没有延拓，ζ 在临界带里根本不存在，猜想也无从陈述。"},
  {"id": "fourier", "zh": ["Poisson 求和"], "en": "Poisson summation", "layer": 1, "col": 9, "row": 0, "deps": ["holo", "dual", "fourier0"], "step": 2, "tag": "std", "d": "对合适的函数，格点上的求和等于对偶格点上的求和：$\\sum_n f(n)=\\sum_n\\hat f(n)$。", "r": "theta 函数的模变换（进而 ζ 的函数方程）就是一行 Poisson 求和。显式公式也来自同一个对偶。"},
  {"id": "group", "zh": ["群与表示"], "en": "Groups and representations", "layer": 1, "col": 2, "row": 0, "deps": ["grp", "vec"], "step": 5, "tag": "std", "d": "表示是把抽象对称性写成矩阵；特征是一维表示，即同态 χ: G → ℂ×。", "r": "Dirichlet 特征提供 L 函数的“族”；酉群的表示是 theta 提升的两端。现代路线整个活在表示论语言里。"},
  {"id": "haar", "zh": ["Haar 测度", "余体积"], "en": "Haar measure, covolume", "layer": 1, "col": 3, "row": 0, "deps": ["meas", "grp"], "step": 6, "tag": "std", "d": "在群上积分需要一个平移不变的测度；离散子群的商空间体积有限，叫余体积。", "r": "自守形式的积分、迹公式的几何侧、误差项里的 covolume 估计，全都靠它。"},
  {"id": "prime", "zh": ["素数"], "en": "Primes", "layer": 2, "col": 0, "row": 0, "deps": ["ints"], "step": 1, "tag": "std", "d": "只能被 1 和自己整除、且大于 1 的整数。算术基本定理：每个整数分解唯一。", "r": "唯一分解就是 Euler 乘积的全部内容。没有它，ζ 与素数之间就没有桥。"},
  {"id": "zeta", "zh": ["ζ 函数"], "en": "Riemann zeta function", "layer": 2, "col": 2, "row": 0, "deps": ["series", "prime"], "step": 1, "tag": "std", "d": "$\\zeta(s)=\\sum_{n\\ge1}n^{-s}$，最初只在 $\\operatorname{Re}s>1$ 绝对收敛。", "r": "故事的主角。猜想说的就是它零点的位置。"},
  {"id": "euler", "zh": ["Euler 乘积"], "en": "Euler product", "layer": 2, "col": 3, "row": 0, "deps": ["prime", "zeta"], "step": 1, "tag": "std", "d": "$\\zeta(s)=\\prod_p(1-p^{-s})^{-1}$。左边是全体整数的和，右边是全体素数的积。", "r": "这一步把分析对象和素数焊在一起。此后对 ζ 做分析，就等于对素数做陈述。"},
  {"id": "pnt", "zh": ["素数定理"], "en": "Prime number theorem", "layer": 2, "col": 4, "row": 0, "deps": ["euler", "cont"], "step": 3, "tag": "std", "d": "$\\pi(x)\\sim\\frac{x}{\\log x}$，等价地 $\\psi(x)\\sim x$（ψ 是按 $\\log p$ 加权的素数计数）。", "r": "它是“$\\zeta$ 在 $\\operatorname{Re}s=1$ 上没有零点”的推论。猜想是把同一句话加强到 $\\operatorname{Re}s=1/2$。"},
  {"id": "gamma", "zh": ["Gamma 函数"], "en": "Gamma function", "layer": 2, "col": 5, "row": 0, "deps": ["cont"], "step": 2, "tag": "std", "d": "$\\Gamma(s)=\\int_0^\\infty t^{s-1}e^{-t}\,dt$，满足 $\\Gamma(n)=(n-1)!$，在复平面上亚纯、只有单极点。", "r": "函数方程里的 Γ 因子来自 theta 的 Mellin 变换；零点计数公式里的 log Γ 项也来自它。"},
  {"id": "feq", "zh": ["函数方程"], "en": "Functional equation", "layer": 2, "col": 6, "row": 0, "deps": ["gamma", "euler", "fourier"], "step": 2, "tag": "std", "d": "令 $\\xi(s)=\\pi^{-s/2}\\Gamma(s/2)\\zeta(s)$，则 $\\xi(s)=\\xi(1-s)$。ζ 在 s 与 1−s 处的值被锁死。", "r": "对称轴正是 Re s = 1/2。猜想的“位置”不是人为选的，是函数方程逼出来的。"},
  {"id": "zero", "zh": ["非平凡零点"], "en": "Nontrivial zeros", "layer": 3, "col": 5, "row": 0, "deps": ["cont", "feq"], "step": 3, "tag": "std", "d": "$\\zeta$ 在 $0<\\operatorname{Re}s<1$ 内的零点，关于实轴对称，也关于 $\\operatorname{Re}=1/2$ 对称。前几个虚部是 14.1347、21.0220、25.0109……", "r": "猜想只谈这些点。平凡零点 −2, −4, … 不影响素数分布。"},
  {"id": "rh", "zh": ["黎曼猜想"], "en": "Riemann Hypothesis", "layer": 3, "col": 4, "row": 0, "deps": ["zero"], "step": 3, "tag": "std", "d": "所有非平凡零点都满足 $\\operatorname{Re}\\rho=1/2$。", "r": "待证命题本身。形式化之后，它只是一个 Prop，不含任何证明思路。"},
  {"id": "count", "zh": ["零点计数"], "en": "Zero counting N(T)", "layer": 3, "col": 6, "row": 0, "deps": ["zero", "gamma"], "step": 4, "tag": "std", "d": "$N(T)=\#\{\\rho:0<\\operatorname{Im}\\rho<T\}=\\frac{T}{2\\pi}\\log\\frac{T}{2\\pi e}+O(\\log T)$，即 Riemann–von Mangoldt 公式。", "r": "它说明零点足够多、密度随高度线性增长。任何“零点很少”的论断都必须先和它对齐。"},
  {"id": "critical", "zh": ["线上零点", "比例"], "en": "Proportion on the line", "layer": 3, "col": 7, "row": 0, "deps": ["count"], "step": 4, "tag": "std", "d": "Hardy–Littlewood 证明临界线上有无穷多零点；Conrey 证到至少 40%，此后推到约 41.7%。", "r": "这条路线能不断逼近 100%，但永远不给 100%。它标出了局部方法的天花板。"},
  {"id": "density", "zh": ["零点密度", "N(σ,T)"], "en": "Zero-density estimate", "layer": 3, "col": 8, "row": 0, "deps": ["count"], "step": 4, "tag": "std", "d": "N(σ,T) 数的是 Re ρ ≥ σ 的零点个数。黎曼猜想等价于：对每个 $\\sigma>1/2$，$N(\\sigma,T)=0$。", "r": "证明不是直接说“没有零点”，而是说“密度为零”。密度是能被不等式逼近的量。"},
  {"id": "free", "zh": ["零点自由区"], "en": "Zero-free region", "layer": 3, "col": 9, "row": 0, "deps": ["density"], "step": 4, "tag": "std", "d": "形如“当 $\\operatorname{Re}s>1-\\frac{c}{\\log t}$ 时 $\\zeta(s)\\ne 0$”的区域。", "r": "经典路线（Vinogradov–Korobov）给出自由区，却永远差最后一步到 1/2。走到尽头就是 2/3 壁垒。"},
  {"id": "explicit", "zh": ["显式公式"], "en": "Explicit formula", "layer": 3, "col": 10, "row": 0, "deps": ["fourier", "zero", "pnt"], "step": 3, "tag": "std", "d": "$\\psi(x)=x-\\sum_\\rho\\frac{x^\\rho}{\\rho}-\\log 2\\pi-\\tfrac{1}{2}\\log(1-x^{-2})$。素数计数 = 主项 − 每个零点贡献的一次振荡。", "r": "全篇的翻译词典。猜想的等价形式是：所有振荡项的模都是 $x^{1/2}$，误差最小。"},
  {"id": "stepanov", "zh": ["Stepanov 方法"], "en": "Stepanov method", "layer": 4, "col": 6, "row": 0, "deps": ["holo"], "step": 5, "tag": "std", "d": "构造一个辅助多项式或辅助函数，用它的导数、次数与整除性，给零点或有理点的个数上界。", "r": "Weil 对曲线黎曼猜想的初等证明走这条路。Alpöge 的关键改写被称为“不带重数的 Stepanov 方法”。"},
  {"id": "dirchar", "zh": ["Dirichlet 特征"], "en": "Dirichlet character", "layer": 4, "col": 2, "row": 0, "deps": ["grp"], "step": 5, "tag": "std", "d": "同态 χ: (ℤ/nℤ)× → ℂ×，再延拓成完全乘性函数。", "r": "一个 χ 给一个 L 函数，所有 χ 给一族。跨族平均需要的就是这族。"},
  {"id": "dirl", "zh": ["Dirichlet", "L 函数"], "en": "Dirichlet L-function", "layer": 4, "col": 3, "row": 0, "deps": ["dirchar", "zeta"], "step": 5, "tag": "std", "d": "$L(s,\\chi)=\\sum_n\\chi(n)n^{-s}$，有 Euler 乘积 $\\prod_p(1-\\chi(p)p^{-s})^{-1}$，以及与 ζ 同型的函数方程。", "r": "广义黎曼猜想的对象，也是“用一族函数换更多信息”的入口。"},
  {"id": "siegel", "zh": ["Siegel 零点"], "en": "Siegel zero", "layer": 4, "col": 4, "row": 0, "deps": ["dirl"], "step": 5, "tag": "std", "d": "$L(s,\\chi)$ 在实轴上非常靠近 1 的实零点 $\\beta$。它一旦存在，误差项就会失控。", "r": "反着用：既然它这么特殊，就可以拿它当探针构造辅助对象。这是整个证明的起点。"},
  {"id": "grh", "zh": ["广义黎曼猜想"], "en": "Generalized RH", "layer": 4, "col": 5, "row": 0, "deps": ["dirl", "rh"], "step": 5, "tag": "std", "d": "所有本原 Dirichlet 特征 χ 的 L(s,χ)，其非平凡零点都在 Re s = 1/2。", "r": "Alpöge 声称同一方法也给出了它。这比单个 ζ 更能说明方法不是巧合。"},
  {"id": "automorphic", "zh": ["自守形式"], "en": "Automorphic forms", "layer": 4, "col": 8, "row": 0, "deps": ["grp", "haar", "holo"], "step": 6, "tag": "std", "d": "在离散群作用下按固定因子变换的函数；等价地，是某群的自守表示。Hecke 算子作用其上，特征值编码算术，并满足 Ramanujan–Petersson 型的界。", "r": "theta 提升的两端都是自守表示。L 函数的现代定义就来自这里。"},
  {"id": "theta", "zh": ["theta 函数"], "en": "Theta function", "layer": 5, "col": 6, "row": 0, "deps": ["fourier", "gamma", "parity"], "step": 6, "tag": "std", "d": "$\\theta(z)=\\sum_{n\\in\\mathbb{Z}}e^{\\pi i n^{2}z}$，满足 $\\theta(-1/z)=\\sqrt{z/i}\,\\theta(z)$。它是热核在格上的迹。", "r": "提升的核。所有“把信息从一层搬到另一层”的机器都由它驱动。"},
  {"id": "unitary", "zh": ["酉群与", "Hermitian 格"], "en": "Unitary groups, Hermitian lattices", "layer": 5, "col": 5, "row": 0, "deps": ["inner", "grp", "haar", "lat"], "step": 6, "tag": "std", "d": "U(n) 是保持 Hermitian 形式的群；Hermitian 格按局部等价分类，格对给出局部因子。", "r": "提升的两端是 U(n) 与 U(n+1)。“格类”让无限维积分变成有限项求和。"},
  {"id": "lift", "zh": ["theta 提升"], "en": "Theta lift", "layer": 5, "col": 7, "row": 0, "deps": ["theta", "unitary", "automorphic"], "step": 6, "tag": "std", "d": "用 theta 级数作积分核，把群 H 的自守形式映成群 G 的自守形式。Howe 对偶给出对应关系。", "r": "证明的传输带：把 Siegel 零点附近的信息逐级送到更高的酉群。"},
  {"id": "seesaw", "zh": ["跷跷板恒等式"], "en": "Seesaw identities", "layer": 5, "col": 8, "row": 0, "deps": ["lift", "unitary", "automorphic"], "step": 6, "tag": "std", "d": "Langlands 函子性的一类恒等式：两条不同的提升路径复合，得到同一个自守表示。", "r": "用来把提升产生的积分换算成可计算的对象。没有它，误差项无法估计。"},
  {"id": "trace", "zh": ["迹公式"], "en": "Trace formula", "layer": 5, "col": 9, "row": 0, "deps": ["automorphic", "haar", "prob"], "step": 6, "tag": "std", "d": "Arthur–Selberg 迹公式：谱侧（自守表示的迹）等于几何侧（轨道积分之和）。", "r": "控制“提升之后还剩下多少东西”的会计工具。重数下界要在谱侧读出来。"},
  {"id": "barrier", "zh": ["2/3 壁垒"], "en": "The 2/3 barrier", "layer": 6, "col": 9, "row": 0, "deps": ["density", "free"], "step": 4, "tag": "std", "d": "只用单一家族的先验估计，零点密度最多推到 σ ≥ 2/3；再往下，现有不等式全部失效。", "r": "1940 年 Ingham 之后所有方法的共同墙。Guth–Maynard 2024 把密度指数从 0.6 推到 0.52，仍是密度，不是 RH。"},
  {"id": "siegeldet", "zh": ["Siegel 零点", "插值行列式"], "en": "Siegel-zero interpolation determinant", "layer": 6, "col": 5, "row": 0, "deps": ["siegel", "stepanov"], "step": 6, "tag": "report", "d": "用 Siegel 零点构造的行列式：辅助函数在指定点的高阶消失，被编码成行列式的秩亏损。", "r": "引擎的点火器。它把“零点”变成“可以逐级累加的重数”。Alpöge 的说法是“不带重数的 Stepanov 方法”。"},
  {"id": "lattice", "zh": ["格类与格对"], "en": "Lattice classes and pairs", "layer": 6, "col": 6, "row": 0, "deps": ["unitary", "siegeldet", "lat", "mat"], "step": 6, "tag": "report", "d": "Hermitian 格按局部等价分类。提升的每一步写成有限个格类之和，每个格对贡献一个局部因子。", "r": "把无限求和压成有限项。这是能写进 Lean 的前提。"},
  {"id": "matrix", "zh": ["矩阵元复合"], "en": "Matrix-element composition", "layer": 6, "col": 7, "row": 0, "deps": ["lattice", "lift", "mat"], "step": 6, "tag": "report", "d": "单步提升写成一个矩阵，矩阵元是 theta 函数在格对上的导数；复合提升就是矩阵相乘。", "r": "矩阵乘法让“每提升一级，整除性乘一次”。这就是重数的来源。"},
  {"id": "mult", "zh": ["重数下界"], "en": "Multiplicity lower bound", "layer": 6, "col": 8, "row": 0, "deps": ["matrix"], "step": 6, "tag": "report", "d": "复合提升之后，零点处的消失阶数至少是（微分阶数 × 权重）量级；素数幂的贡献被这一项压住。", "r": "证明的核心不等式。它把“分析估计”换成了“代数计数”。"},
  {"id": "covol", "zh": ["分母与", "余体积"], "en": "Denominators and covolume", "layer": 6, "col": 10, "row": 0, "deps": ["haar", "lattice", "norm"], "step": 6, "tag": "std", "d": "每一级提升都会引入分母（来自格的自同构群）和余体积，必须证明它们不会指数爆炸。", "r": "误差项的第二块。任何“主项赢了”的论证，都要先赢下这一块。"},
  {"id": "average", "zh": ["跨族平均"], "en": "Cross-family averaging", "layer": 6, "col": 11, "row": 0, "deps": ["barrier", "mult", "dirchar", "seesaw"], "step": 7, "tag": "report", "d": "在多个特征标族（或多个格族）之间做平均，再用整除与同余关系把平均后的下界搬回单个对象。", "r": "破墙的手段：把 2/3 推到 1/2。"},
  {"id": "positivity", "zh": ["正性与", "误差符号"], "en": "Positivity", "layer": 7, "col": 9, "row": 0, "deps": ["explicit", "mult"], "step": 7, "tag": "std", "d": "显式公式的误差项必须被一个定号的量控制住，否则上下界无法闭合。", "r": "重数下界之所以有用，是因为它给的是“至少这么多”，方向正好对。"},
  {"id": "closeline", "zh": ["从密度", "到逐点"], "en": "From density to pointwise", "layer": 7, "col": 10, "row": 0, "deps": ["density", "positivity", "average"], "step": 7, "tag": "std", "d": "若对每个 $\\sigma>1/2$，$N(\\sigma,T)$ 的增长都被主项吸收，则所有非平凡零点都在 $\\operatorname{Re}=1/2$ 上。", "r": "收口的一步：把“统计上没有”变成“逐个没有”。"},
  {"id": "grhproof", "zh": ["GRH 推广"], "en": "Generalized case", "layer": 7, "col": 11, "row": 0, "deps": ["average", "dirl"], "step": 7, "tag": "report", "d": "同一套构造对每个本原特征逐族重做一遍，得到所有 L(s,χ) 的零点位置。", "r": "方法普适性的检验，也是“这不是巧合”的证据。"},
  {"id": "theorem", "zh": ["RH 定理", "（Lean）"], "en": "The theorem, in Lean", "layer": 8, "col": 8, "row": 0, "deps": ["rh", "closeline", "grhproof"], "step": 8, "tag": "std", "d": "Mathlib 中的 Prop 定义外加一条以它为结论的定理。Sutherland 核对过：陈述没有被替换。", "r": "交付物。注意它是一个类型检查通过的项，不是一篇论文。"},
  {"id": "lean", "zh": ["Lean 4"], "en": "Lean 4", "layer": 9, "col": 2, "row": 0, "deps": [], "step": 8, "tag": "std", "d": "建立在依赖类型论上的证明助手：命题是类型，证明是项，由一个很小的内核逐条检查。", "r": "让“1737 万行”从不可读变成可机器复核。"},
  {"id": "mathlib", "zh": ["Mathlib"], "en": "Mathlib", "layer": 9, "col": 3, "row": 0, "deps": ["lean"], "step": 8, "tag": "std", "d": "Lean 的数学库，约 210 万行，已含 ζ 的解析延拓、函数方程，以及 RH 的陈述定义。", "r": "证明的地基，也是“陈述对齐”的参照物。这份证明的体量约为 Mathlib 的八倍。"},
  {"id": "axioms", "zh": ["公理与 sorry"], "en": "Axioms and sorry", "layer": 9, "col": 4, "row": 0, "deps": ["lean"], "step": 8, "tag": "std", "d": "Lean 允许三条标准公理（propext、Classical.choice、Quot.sound）；sorry 是留给未填证明的洞。", "r": "核验的关键指标：无 sorry，且 #print axioms 只列出这三条。"},
  {"id": "agent", "zh": ["AI 证明 agent"], "en": "AI proof agent", "layer": 9, "col": 5, "row": 0, "deps": ["mathlib", "lean"], "step": 8, "tag": "std", "d": "一个能读 Mathlib、写 Lean、看报错、自己改的循环。它把一次证明拆成成千上万次可验证的小步。", "r": "它负责搜索与形式化；人类负责选方向、判断值不值得做。41 天里 20 个里程碑打通了大半。"},
  {"id": "kernel", "zh": ["独立内核"], "en": "Independent kernel", "layer": 9, "col": 6, "row": 0, "deps": ["axioms", "theorem", "lean"], "step": 8, "tag": "std", "d": "除 Lean 内核外，还有 nanoda、comparator、con-leche 等独立检查器；字节级可复现编译能排除环境差异。", "r": "把“我相信 Anthropic 的机器”换成“我自己跑一遍”。"},
  {"id": "align", "zh": ["陈述对齐"], "en": "Statement alignment", "layer": 9, "col": 8, "row": 0, "deps": ["mathlib", "theorem"], "step": 8, "tag": "std", "d": "形式化命题是否真的等于人话里的 RH：量词、定义域、“非平凡”的界定，每一处都可能被偷换。", "r": "形式化数学最大的隐性风险，也是联合声明里专门列出的第一条判据。"},
  {"id": "understand", "zh": ["形式化", "≠ 理解"], "en": "Verification is not understanding", "layer": 9, "col": 7, "row": 0, "deps": ["kernel", "agent", "align"], "step": 8, "tag": "std", "d": "内核通过只证明“存在一个证明项”。它不产生直觉，也不产生可读的论证结构。", "r": "目前的状态：证明存在，理解缺席。把它压缩到人类可读，是下一项工作。"}
];

const HUB = new Set(["zeta","euler","zero","explicit","density","lift","mult","theorem","rh"]);

const STEPS = [
  {"n": 0, "title": "预备：先把地基看懂", "goal": "知道级数、复数、导数、矩阵、格、测度这些词，在整条证明里各自负责什么。", "prose": ["图谱最底层的 21 个节点没有数学深度，但每个都能用一句话说清。后面的每个引理都站在它们上面——跳过这一层，上面每根箭头都会变成黑箱。", "其中四个是承重的：级数（ζ 就是一串无穷和）、复数（零点落在复平面上）、格与对偶（theta 求和是格与对偶格的配对）、矩阵（复合提升就是矩阵相乘）。", "其余的先当词汇表用：读到一个不认识的名词，就回到词典视图查它在这条证明里负责什么。"], "analogy": ["这一层相当于数学的字母表。你不需要会写诗，但每个字都得认得。"], "nodes": ["ints", "limits", "seq", "series0", "asy", "deriv", "cx", "holo0", "power", "fourier0", "norm", "set", "vec", "grp", "mat", "inner", "lat", "parity", "dual", "meas", "prob"], "q": "这些预备概念真的需要先学吗？", "a": "不需要会做题，只需要知道它们是什么、彼此什么关系。本图谱把 21 个预备节点放在最底，它们是全部依赖的起点。"},
  {"n": 1, "title": "一个函数，怎么能代表所有素数", "goal": "理解 Euler 乘积为什么是整件事的起点。", "prose": ["素数分布是乘性的：每个整数只有一种分解方式。把 $n^{-s}$ 对全体 $n$ 求和，唯一分解就自动把“和”变成“积”。", "s 是一个旋钮。s 越大，大整数被压得越狠，级数越容易收敛；s 靠近 1，大数重新浮起来，级数发散——那正是调和级数，也等于“素数有无穷多”。", "所以 ζ 不是随便造的函数。它是全体素数的一次打包，而且打包方式可逆。"], "analogy": ["每个素数是一根弦，s 决定你听它的哪一段泛音。ζ 是把所有弦的泛音叠在一起得到的频谱。"], "nodes": ["prime", "euler", "zeta", "series", "ints", "seq", "series0"], "q": "为什么 s = 1 时 ζ 发散，能推出素数有无穷多？", "a": "若素数有限，Euler 乘积是有限个因子，$s\\to1$ 时每个因子 $\\to\\infty$ 但乘积有限（因为 $\\prod_p(1-1/p)^{-1}$ 是有限的数）。实际 $\\zeta(s)\\to\\infty$，矛盾。"},
  {"n": 2, "title": "为什么必须跑到复平面", "goal": "理解解析延拓与函数方程，以及 1/2 是从哪来的。", "prose": ["原始级数只在 $\\operatorname{Re}s>1$ 活着。要谈“零点”，先得让函数在临界带里有定义——这一步叫解析延拓，而且延拓是唯一的。", "延拓之后，再补一个 $\\Gamma$ 因子，得到 $\\xi(s)=\\pi^{-s/2}\\Gamma(s/2)\\zeta(s)$，它满足 $\\xi(s)=\\xi(1-s)$。", "这个方程是一面镜子，镜面在 Re s = 1/2。猜想说零点都落在镜面上——位置不是人选出来的，是方程逼出来的。"], "analogy": ["函数方程像一张对折的纸：1/2 是折痕。猜想说的是，所有的墨水点都印在折痕上。"], "nodes": ["cx", "holo", "cont", "gamma", "fourier", "feq", "holo0", "power", "limits", "deriv"], "q": "为什么 ζ 在 −2, −4, −6 处等于 0？", "a": "这些是平凡零点。Γ(s/2) 在 s = −2, −4, … 处有极点，被 ζ(s) 的零点抵消，函数方程才能成立。它们和素数分布无关。"},
  {"n": 3, "title": "零点就是误差的音叉", "goal": "把“零点的实部”翻译成“素数计数的误差”。", "prose": ["显式公式是整件事的翻译词典：$\\psi(x)=x$ 减去对每个零点的一次求和。主项是 $x$，每个零点 $\\rho$ 贡献一个 $\\frac{x^\\rho}{\\rho}$ 的振荡。", "振幅的指数就是 $\\operatorname{Re}\\rho$。如果 $\\operatorname{Re}\\rho=1/2$，这一项的模是 $\\sqrt{x}$，这是允许的最小误差。如果某个零点跑到 $\\operatorname{Re}=0.6$，就多出一个 $x^{0.6}$ 的振荡，误差变大。", "于是“零点在哪”等价于“素数计数能准到什么程度”。猜想就是最乐观的那种可能。"], "analogy": ["素数计数是一条直线加上很多正弦波。零点给出每个波的频率与衰减率；实部决定衰减得多快。"], "nodes": ["zero", "rh", "count", "explicit", "pnt", "critical"], "q": "为什么 Re s = 1 上绝对不能有零点？", "a": "那会让主项 x 都被扰动，素数定理直接失效。1896 年 Hadamard 与 de la Vallée Poussin 正是证明了这一点，才拿下素数定理。"},
  {"n": 4, "title": "难在哪：密度与 2/3 那堵墙", "goal": "理解为什么不能“逐个检查零点”，以及人们退而求其次在证什么。", "prose": ["零点有无穷多个，而且越来越密：N(T) 大约按 T log T 增长。想逐个证明它们在线上，没有指望。", "于是先证密度：数一数 Re ρ ≥ σ 的零点有多少个，记作 N(σ,T)。猜想等价于对每个 σ > 1/2，这个计数为零。", "所有经典方法都在这里撞墙：单一家族的估计只能推到 σ ≥ 2/3。2024 年 Guth 与 Maynard 把密度指数从 0.6 改到 0.52，是 1940 年以来最大的进展——但它仍然是密度，不是猜想。"], "analogy": ["不是去证明“这间屋子里没有人”，而是证明“人占据的面积是零”。面积为零，才等价于没有人。"], "nodes": ["density", "free", "barrier", "critical", "count", "asy"], "q": "2/3 这个数字是从哪冒出来的？", "a": "它来自二阶矩估计的临界指数：当零点密度指数低于 2/3 时，大值估计还能用；一旦要越过它，就需要新的矩估计——这正是 Guth–Maynard 动的地方。"},
  {"n": 5, "title": "L 函数：把一面镜子变成一堵镜墙", "goal": "理解广义黎曼猜想与 Siegel 零点为什么是入口。", "prose": ["Dirichlet 特征把“模 $n$ 的周期结构”变成“乘性权重”。每个特征给一个 L 函数，它们共享同一套函数方程，所以猜想可以整族陈述。", "Siegel 零点是 $L(s,\\chi)$ 在实轴上非常靠近 1 的实零点。它罕见、讨厌，会破坏误差项的一致性——但它的结构极强。", "整个证明的起点就在这里：不去躲避这个例外，而是把它当作探针，构造一个辅助对象。"], "analogy": ["普通零点像墙上一枚松动的钉子；Siegel 零点是一枚已经钉进墙里的钉子——可以直接往上挂东西。"], "nodes": ["dirchar", "dirl", "grh", "siegel", "stepanov", "group", "grp"], "q": "为什么 Siegel 零点会让误差项失控？", "a": "它让 L(1,χ) 异常小。类数公式里 L(1,χ) 在分母上，于是类数异常大，所有依赖一致性的估计都要放宽，误差项被放大。"},
  {"n": 6, "title": "theta 提升：把零点变成重数", "goal": "理解引擎的机制：为什么逐级提升能让整除性累积。", "prose": ["theta 函数是核。用它对一个自守形式做积分，就得到另一个群上的自守形式——这就是提升。", "关键是把提升离散化：每一步写成有限个格类之和，每一项是一个矩阵，矩阵元是 theta 在格对上的导数。", "复合提升就是矩阵相乘。矩阵乘法让每一级贡献一次因子，于是零点处的消失阶数按“阶数 × 权重”累积——这就是重数下界。再用 Stepanov 式的辅助行列式，把这个重数变成可计算的整除条件。", "最后要付两笔账：分母不能爆炸，格余体积的误差要可控。"], "analogy": ["像把一张图反复复印再叠加：每叠一次，细线就深一层。叠加的次数就是重数，越深越难被噪声抹掉。"], "nodes": ["theta", "lift", "unitary", "haar", "lattice", "matrix", "mult", "covol", "trace", "seesaw", "siegeldet", "automorphic", "mat", "inner", "lat", "parity", "dual", "meas", "fourier0"], "q": "为什么强调“不带重数”的 Stepanov 方法？", "a": "经典 Stepanov 数的是零点的个数，重数信息被浪费掉了。Alpöge 的改写改成数重数：同一个点消失得越深，贡献越大，这正是后面压住误差项所需要的。"},
  {"n": 7, "title": "从 2/3 推到 1/2", "goal": "理解最后一段为什么必须“跨族”。", "prose": ["单一家族的估计停在 2/3。要越过去，就把多个特征标族放在一起平均：平均后的量有更好的下界。", "但平均会把你要的那一个族抹平。所以还要用整除与同余关系，把平均值“搬回”单个族——这一步依赖各族共享同一个函数方程，偏差是相关的，不是独立的。", "配合正性（误差项必须定号），误差被压到 1/2，收口完成：密度为零，于是逐点为零。"], "analogy": ["一支温度计不准，一百支的平均能定出真值；再用物理约束把平均值绑回你要的那一支。"], "nodes": ["average", "positivity", "closeline", "grhproof", "barrier", "norm"], "q": "平均为什么不会把信息抹掉？", "a": "因为各族不是独立对象：它们共享同一个函数方程与同一套局部因子。偏差之间存在刚性关联，平均之后仍然能反解出单族的界。"},
  {"n": 8, "title": "Lean 与 AI：证明变成了一个可执行对象", "goal": "分清“编译通过”“独立复核”“人类理解”“学界接受”四件事。", "prose": ["Lean 把命题变成类型，把证明变成项。内核只看一件事：这个项的类型是不是那个命题。它不读论文，也不需要信任作者。", "这次交付的是 175,187 个文件、17,374,215 行，约等于八个 Mathlib。核验的四个要点是：陈述来自 Mathlib 的标准定义、代码能编译、无 sorry、只依赖三条标准公理。", "但陈述对齐是人的工作：如果“非平凡”被写错，内核照样通过。而理解是另一件事——内核是会计，不是建筑师。"], "analogy": ["内核保证每一笔账都对，不保证这栋楼有人住得进去。"], "nodes": ["lean", "mathlib", "axioms", "agent", "kernel", "align", "understand", "theorem"], "q": "如果形式化陈述写错了，内核会报错吗？", "a": "不会。内核只检查“证明项的类型是否等于给定的命题”。命题本身是否符合人话里的 RH，需要人逐条对照定义——这就是陈述对齐。"}
];

const ZEROS = [14.134725,21.022040,25.010858,30.424876,32.935062,37.586178,40.918719,43.327073,
  48.005151,49.773832,52.970321,56.446248,59.347044,60.831779,65.112544,67.079811,
  69.546402,72.067158,75.704691,77.144840,79.337375,82.910381,84.735493,87.425275,
  88.809111,92.491899,94.651344,95.870634,98.831194,101.317851];

const TIMELINE = [
  {t:"1859", k:true, x:"黎曼在八页论文里把素数计数写成对零点的求和，猜想首次出现。"},
  {t:"1896", x:"Hadamard 与 de la Vallée Poussin 各自证明 $\\zeta$ 在 $\\operatorname{Re}s=1$ 上无零点，素数定理落地。"},
  {t:"1940", x:"Ingham 给出 3/5 的零点密度指数。此后八十年，这条线几乎没动。"},
  {t:"1974", x:"Montgomery 研究零点对关联，Dyson 认出它与随机矩阵的 GUE 统计同型。"},
  {t:"1989", x:"Conrey 证明至少 40% 的非平凡零点在临界线上。"},
  {t:"2004", x:"Gourdon 把数值验证推进到前 $10^{13}$ 个零点——全部在线上，但这不构成证明。"},
  {t:"2024-05", k:true, x:"Guth 与 Maynard 发表 Dirichlet 多项式大值估计，密度指数从 0.6 改进到 0.52。"},
  {t:"2026-10-06", x:"OpenAI 公开 722 篇 AI 数学手稿，其中包括把零点实部压到 7/8 的“准黎曼猜想”。同日，Alpöge 启动与 Claude 的探索。"},
  {t:"2026-11-15", x:"据报一天之内打通 20 个里程碑中的 8 个。"},
  {t:"2026-11-20", k:true, x:"Alpöge 在深圳“黎曼诞辰 200 周年”研讨会开幕当天公布结果：14 个压缩分卷，约 1737 万行 Lean。"},
  {t:"2026-11-21", k:true, x:"Lean FRO 与 Mathlib 发布联合声明，列出四条判据，全部通过。"},
  {t:"2026-11-22", x:"MIT 的 Andrew Sutherland 公布独立编译与公理审计结果。Clay 研究所仍标注未解决。"}
];

/* ---------------- 工具 ---------------- */

const byId = new Map(NODES.map(n => [n.id, n]));
const children = new Map(NODES.map(n => [n.id, []]));
NODES.forEach(n => n.deps.forEach(p => {
  if (!byId.has(p)) console.warn("unknown dep", p);
  else children.get(p).push(n.id);
}));

const layerName = l => (LAYERS.find(x => x.n === l) || {name:""}).name;
const nm = n => n.zh.join(" · ");

/* ---------------- 首屏图 ---------------- */

(function drawStrip(){
  const svg = document.getElementById("strip");
  if (!svg) return;
  const NS = "http://www.w3.org/2000/svg";
  const el = (t, a) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); return e; };
  const L = 48, R = 532, T = 30, B = 250;
  const X = re => L + ((re + 0.35) / 1.7) * (R - L);
  const Y = im => B - (im / 110) * (B - T);
  const mono = "var(--font-mono)";

  // 临界带
  svg.appendChild(el("rect", {x:X(0), y:T, width:X(1)-X(0), height:B-T, fill:"var(--surface-2)"}));
  // 带边界
  svg.appendChild(el("line", {x1:X(0), y1:T, x2:X(0), y2:B, stroke:"var(--line)", "stroke-width":1}));
  svg.appendChild(el("line", {x1:X(1), y1:T, x2:X(1), y2:B, stroke:"var(--line)", "stroke-width":1}));
  svg.appendChild(el("line", {x1:L, y1:B, x2:R, y2:B, stroke:"var(--line)", "stroke-width":1}));
  // 网格
  [25,50,75,100].forEach(im => {
    svg.appendChild(el("line", {x1:X(0), y1:Y(im), x2:X(1), y2:Y(im), stroke:"var(--line-soft)", "stroke-width":1}));
    const t = el("text", {x:X(0)-8, y:Y(im)+3.5, "text-anchor":"end", "font-size":10.5, "font-family":mono, fill:"var(--muted)"});
    t.textContent = im;
    svg.appendChild(t);
  });
  // 临界线
  svg.appendChild(el("line", {x1:X(0.5), y1:T, x2:X(0.5), y2:B, stroke:"var(--accent)", "stroke-width":2}));
  // 零点
  ZEROS.forEach(im => svg.appendChild(el("circle", {cx:X(0.5), cy:Y(im), r:2.9, fill:"var(--accent)"})));
  // x 轴标签
  [[0,"0"],[0.5,"1/2"],[1,"1"]].forEach(([re, lab]) => {
    const t = el("text", {class: re===0.5 ? "" : "opt", x:X(re), y:B+18, "text-anchor":"middle", "font-size":10.5, "font-family":mono, fill: re===0.5 ? "var(--accent)" : "var(--muted)"});
    t.textContent = lab;
    svg.appendChild(t);
  });
  const rl = el("text", {class:"opt", x:L, y:B+34, "font-size":10.5, "font-family":mono, fill:"var(--muted)"});
  rl.textContent = "实部 Re(s) ——";
  svg.appendChild(rl);
  // 标注
  const a1 = el("text", {x:X(0.5)+8, y:T+13, "font-size":10.5, "font-family":mono, fill:"var(--accent)"});
  a1.textContent = "临界线 Re(s)=1/2";
  svg.appendChild(a1);
  const a2 = el("text", {class:"opt", x:X(0)+7, y:T+13, "font-size":10.5, "font-family":mono, fill:"var(--muted)"});
  a2.textContent = "临界带";
  svg.appendChild(a2);
  const a3 = el("text", {class:"opt", x:X(0)-8, y:T+4, "text-anchor":"end", "font-size":10.5, "font-family":mono, fill:"var(--muted)"});
  a3.textContent = "Im(s)";
  svg.appendChild(a3);
})();

/* ---------------- 图谱 ---------------- */

const NODE_W = 108, NODE_H = 44, COL_GAP = 118, X0 = 74, Y0 = 56, ROW_GAP = 132;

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
}

(function drawGraph(){
  const svg = document.getElementById("gsvg");
  if (!svg) return;
  const NS = "http://www.w3.org/2000/svg";
  const el = (t, a) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); return e; };

  // 层带：左侧 L0..L9 编号 + 极淡的隔行底色 + 细分隔线（层可含多行）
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
  });

  // 箭头标记
  const defs = el("defs", {});
  const marker = el("marker", {id:"arw", viewBox:"0 0 8 8", refX:"7.4", refY:"4",
    markerWidth:"5.5", markerHeight:"5.5", orient:"auto"});
  marker.appendChild(el("path", {d:"M0,0 L8,4 L0,8 Z", class:"arrowhead"}));
  defs.appendChild(marker);
  svg.appendChild(defs);

  // 圆角折线：points 为正交折点序列
  function rounded(points, r){
    let d = `M${points[0].x},${points[0].y}`;
    for (let i = 1; i < points.length - 1; i++){
      const p0 = points[i-1], p1 = points[i], p2 = points[i+1];
      const v1 = {x:p1.x-p0.x, y:p1.y-p0.y}, v2 = {x:p2.x-p1.x, y:p2.y-p1.y};
      const l1 = Math.hypot(v1.x, v1.y) || 1, l2 = Math.hypot(v2.x, v2.y) || 1;
      const rr = Math.min(r, l1/2, l2/2);
      const a = {x:p1.x - v1.x/l1*rr, y:p1.y - v1.y/l1*rr};
      const b = {x:p1.x + v2.x/l2*rr, y:p1.y + v2.y/l2*rr};
      d += ` L${a.x},${a.y} Q${p1.x},${p1.y} ${b.x},${b.y}`;
    }
    const last = points[points.length-1];
    return d + ` L${last.x},${last.y}`;
  }

  // 边：正交走线，长边共用一个中间横向母线
  const edgeLayer = el("g", {});
  svg.appendChild(edgeLayer);
  const busCount = new Map();
  const gutterCount = new Map();
  NODES.forEach(n => {
    n.deps.forEach(dep => {
      const a = pos(byId.get(dep)), b = pos(n);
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
      }
      edgeLayer.appendChild(el("path", {d:rounded(pts, 7), class:"edge", "marker-end":"url(#arw)",
        "data-from":dep, "data-to":n.id}));
    });
  });

  // 节点
  const nodeLayer = el("g", {});
  svg.appendChild(nodeLayer);
  NODES.forEach(n => {
    const {x, y} = pos(n);
    const g = el("g", {class:"node" + (n.tag === "report" ? " report" : "") + (HUB.has(n.id) ? " hub" : ""), "data-id":n.id, tabindex:"0", role:"button"});
    g.setAttribute("aria-label", nm(n) + "，" + n.en);
    g.appendChild(el("rect", {x, y, width:NODE_W, height:NODE_H, rx:6}));
    const lines = n.zh;
    lines.forEach((line, i) => {
      const t = el("text", {x:x + NODE_W/2, y: y + (lines.length === 1 ? 28 : 20 + i*15)});
      t.textContent = line;
      g.appendChild(t);
    });
    nodeLayer.appendChild(g);
  });
})();

/* ---------------- 高亮 / 选择 ---------------- */

const svgEl = document.getElementById("gsvg");
let selected = null;

function collect(startId){
  const up = new Set([startId]), down = new Set([startId]);
  const stack = [startId];
  while (stack.length){
    const id = stack.pop();
    (byId.get(id)?.deps || []).forEach(p => { if (!up.has(p)) { up.add(p); stack.push(p); } });
  }
  const stack2 = [startId];
  while (stack2.length){
    const id = stack2.pop();
    (children.get(id) || []).forEach(c => { if (!down.has(c)) { down.add(c); stack2.push(c); } });
  }
  return {up, down, all:new Set([...up, ...down])};
}

function highlight(id){
  if (!svgEl) return;
  if (!id){ svgEl.classList.remove("focusing"); svgEl.querySelectorAll(".on,.off").forEach(e => e.classList.remove("on","off")); return; }
  const {all} = collect(id);
  svgEl.classList.add("focusing");
  svgEl.querySelectorAll(".node").forEach(g => {
    const on = all.has(g.dataset.id);
    g.classList.toggle("on", on);
    g.classList.toggle("off", !on);
  });
  svgEl.querySelectorAll(".edge").forEach(p => {
    const on = all.has(p.dataset.from) && all.has(p.dataset.to);
    p.classList.toggle("on", on);
    p.classList.toggle("off", !on);
  });
}

function chip(id){
  const n = byId.get(id);
  if (!n) return "";
  return `<button class="chip" data-goto="${id}">${nm(n)}</button>`;
}

function renderPanel(id){
  const n = byId.get(id);
  const panel = document.getElementById("panel");
  if (!n || !panel) return;
  const ups = n.deps.map(chip).join("");
  const downs = (children.get(id) || []).map(chip).join("");
  const step = STEPS.find(s => s.n === n.step);
  const tagHtml = n.tag === "report"
    ? `<span class="tag rep">只见过二手报道</span>`
    : `<span class="tag std">标准数学</span>`;
  panel.innerHTML = `
    <div class="ph">
      <div>
        <h3>${nm(n)}</h3>
        <div class="en">${n.en}</div>
      </div>
      <button class="close" aria-label="关闭">×</button>
    </div>
    <div class="tagrow"><span class="layer">L${n.layer} · ${layerName(n.layer).split("：")[0]}</span>${tagHtml}${step ? `<button class="chip" data-step="${step.n}">第 ${step.n} 步：${step.title}</button>` : ""}</div>
    <div class="sect"><h4>定义</h4><p class="body">${mjHtml(n.d)}</p></div>
    <div class="sect"><h4>在证明里做什么</h4><p class="role">${mjHtml(n.r)}</p></div>
    <div class="sect"><h4>前置 · ${n.deps.length}</h4><div class="chips">${ups || '<span class="body" style="color:var(--muted)">无，这是起点。</span>'}</div></div>
    <div class="sect"><h4>引出 · ${(children.get(id)||[]).length}</h4><div class="chips">${downs || '<span class="body" style="color:var(--muted)">本图在此收束。</span>'}</div></div>
  `;
}

function selectNode(id, open = true){
  if (!byId.has(id)) return;
  selected = id;
  svgEl?.querySelectorAll(".node").forEach(g => g.classList.toggle("sel", g.dataset.id === id));
  renderPanel(id);
  const panel = document.getElementById("panel");
  if (open){
    panel?.classList.add("open");
    highlight(id);
  } else {
    highlight(null);
  }
}

function closePanel(){
  document.getElementById("panel")?.classList.remove("open");
}

document.getElementById("panel")?.addEventListener("click", e => {
  if (e.target.closest(".close")) closePanel();
});
document.addEventListener("keydown", e => {
  if (e.key === "Escape") closePanel();
});

if (svgEl){
  svgEl.addEventListener("click", e => {
    const g = e.target.closest(".node");
    if (g) selectNode(g.dataset.id);
  });
  svgEl.addEventListener("keydown", e => {
    const g = e.target.closest(".node");
    if (g && (e.key === "Enter" || e.key === " ")){ e.preventDefault(); selectNode(g.dataset.id); }
  });
  svgEl.addEventListener("mouseover", e => {
    const g = e.target.closest(".node");
    if (g) highlight(g.dataset.id);
  });
  svgEl.addEventListener("mouseout", e => {
    if (!e.target.closest(".node")) return;
    const open = document.getElementById("panel")?.classList.contains("open");
    highlight(open ? selected : null);
  });
}

document.addEventListener("click", e => {
  const go = e.target.closest("[data-goto]");
  if (go){ selectNode(go.dataset.goto); return; }
  const st = e.target.closest("[data-step]");
  if (st){ showView("path"); setTimeout(() => document.getElementById("step-" + st.dataset.step)?.scrollIntoView({behavior:"smooth", block:"start"}), 40); }
});

/* ---------------- 移动端图谱 ---------------- */

(function drawMobile(){
  const box = document.getElementById("graphmobile");
  if (!box) return;
  box.innerHTML = LAYERS.map(L => {
    const items = NODES.filter(n => n.layer === L.n).map(n => `
      <button class="gm-card" data-goto="${n.id}">
        <b>${nm(n)}${n.tag === "report" ? '<i class="gm-tag">二手</i>' : ""}</b>
        <span>${n.r}</span>
      </button>`).join("");
    return `<div class="gm-band"><h4>${L.n} · ${L.name}</h4>${items}</div>`;
  }).join("");
})();

/* ---------------- 逐步 ---------------- */

(function drawSteps(){
  const box = document.getElementById("steps");
  if (!box) return;
  box.innerHTML = STEPS.map(s => `
    <article class="step" id="step-${s.n}">
      <div class="num">STEP ${String(s.n).padStart(2,"0")} / ${String(STEPS.length).padStart(2,"0")}</div>
      <h3>${s.title}</h3>
      <p class="goal">${s.goal}</p>
      <div class="prose">${s.prose.map(p => `<p>${mjHtml(p)}</p>`).join("")}</div>
      <div class="analogy"><b>直觉</b>${s.analogy[0]}</div>
      <div class="rowlabel">涉及概念</div>
      <div class="chips">${s.nodes.map(chip).join("")}</div>
      <details class="check">
        <summary>自检：${s.q}</summary>
        <div class="ans">${mjHtml(s.a)}</div>
      </details>
    </article>`).join("");
})();

/* ---------------- 词典 ---------------- */

function drawDict(filter){
  const box = document.getElementById("dictlist");
  if (!box) return;
  const q = (filter || "").trim().toLowerCase();
  const hit = n => !q || (n.zh.join("") + n.en + n.d + n.r).toLowerCase().includes(q);
  const groups = LAYERS.map(L => {
    const list = NODES.filter(n => n.layer === L.n && hit(n));
    if (!list.length) return "";
    const cards = list.map(n => `
      <div class="dcard">
        <div><h4>${nm(n)}</h4><div class="den">${n.en}${n.tag === "report" ? " · 二手" : ""}</div></div>
        <div><p>${mjHtml(n.d)}</p><p class="role">${mjHtml(n.r)}</p></div>
      </div>`).join("");
    return `<section class="dictgroup"><h3>${L.n} · ${L.name}</h3>${cards}</section>`;
  }).join("");
  box.innerHTML = groups || '<p class="empty">没有匹配的概念。试试“零点”“theta”“公理”。</p>';
}

document.getElementById("search")?.addEventListener("input", e => drawDict(e.target.value));

/* ---------------- 时间线 ---------------- */

(function drawTimeline(){
  const ol = document.getElementById("timeline");
  if (!ol) return;
  ol.innerHTML = TIMELINE.map(t => `
    <li class="${t.k ? "key" : ""}">
      <time>${t.t}</time>
      <p>${mjHtml(t.x)}</p>
    </li>`).join("");
})();

/* ---------------- 视图切换 ---------------- */

const VIEWS = ["graph","path","dict","facts"];

function showView(v, push){
  if (!VIEWS.includes(v)) v = "graph";
  VIEWS.forEach(x => {
    const sec = document.getElementById("view-" + x);
    if (sec) sec.hidden = (x !== v);
  });
  document.querySelectorAll("nav button").forEach(b => b.setAttribute("aria-selected", String(b.dataset.view === v)));
  if (v === "dict") drawDict(document.getElementById("search")?.value);
  if (push !== false && location.hash !== "#" + v) history.replaceState(null, "", "#" + v);
  document.getElementById("panel")?.classList.remove("open");
  window.scrollTo(0, 0);
}

document.querySelectorAll("nav button").forEach(b => b.addEventListener("click", () => showView(b.dataset.view)));
window.addEventListener("hashchange", () => showView(location.hash.slice(1), false));

/* ---------------- 初始化 ---------------- */

drawDict("");
showView(location.hash.slice(1) || "graph", false);
highlight(null);

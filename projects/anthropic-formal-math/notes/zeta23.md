# zeta23 — 黎曼 ζ 超过 2/3 的零点是单零且在临界线上（Lean 4 形式化深研）

研究对象：`anthropics/formal-math` 仓库 `zeta23/` 子目录，对 Levent Alpöge 与 Ralph Furman 论文
《More than two thirds of the zeros of the Riemann zeta function are simple and on the critical line》
（arXiv:2608.13637）的完整 Lean 4 / Mathlib 形式化。

素材位置：`assets/anthropic-formal-math/zeta23/`（README.md、AUDIT.md、formalization.yaml、
Challenge.lean、ChallengeDeps.lean、Solution.lean、comparator.json、comparator-xiprime.json、Zeta23/）。

## 一句话结论

**这是六个项目里唯一一个「人类数学家写数学、AI 写形式化、人类专家审阅背书」的项目**，也是唯一真正提交了
Palomar 登记的项目。可信陈述面只有约 23 行 `sorry`，背后是 103,032 行的完整证明开发，
`#print axioms` 全部只依赖 Lean 的三个标准公理，Comparator 两配置均打印 `Your solution is okay!`。
数学本身的正确性风险被形式化压到极低，剩下唯一不可机器检查的环节是「数学对 Lean 陈述是否忠实」——
这一点由作者（Alpoge、Furman）亲自审阅背书，而不是由机器保证。

## 精确陈述（形式化版本）

符号约定（README「What is proved」原文，`ChallengeDeps.lean` 里 15 个定义就是全部定义，无一多余）：

- `N(T₁,T₂)`：ζ 在 0 < Re ρ < 1 内、`T₁ < Im ρ ≤ T₂` 的零点个数，**计重数**
- `N₀*(T₁,T₂)`：临界线 Re ρ = 1/2 上**不同**零点个数
- `N₀ˢ`：在线上且**单重**的零点个数
- `N_d`：**不同**零点总数（不限于在线上）
- 记 `N(T) := N(0,T)`

所有计数函数直接由 Mathlib 的 `riemannZeta`、`analyticOrderAt`（重数）、`DirichletCharacter.LFunction`（定理 E）定义。
`liminf_{T→∞} X(T)/N(T) ≥ c` 被形式化成 ε-形式：`∀ ε > 0, ∃ T₀, ∀ T ≥ T₀, (c − ε)·N(T) ≤ X(T)`。

定理 A–E（**A–E 是仓库自己的编号**；arXiv 版里 B/C 对应论文定理 A(i)/A(ii)，D 是随附的
Montgomery–Taylor 窗口改进，E 是论文定理 B，A 是论文附录 A 的旁证；`formalization.yaml`
的 `alignment.statements` 逐条记录了对应关系）：

| 仓库编号 | 论文陈述 | Lean 名（`Challenge.lean` / `Solution.lean`） | 底层 `Zeta23` 定理 |
|---|---|---|---|
| **A** | liminf N₀*(T,2T)/N(T,2T) ≥ 2/3，且 liminf N₀*(T)/N(T) ≥ 2/3 | `two_thirds_on_critical_line`(`_cumulative`) | `Zeta23.thmA₀`(`_cumulative`)（`Zeta23/Final.lean`） |
| **B** | liminf N₀ˢ/N ≥ 2/3：至少 2/3 的零点是单零且在临界线上（dyadic 与 cumulative） | `two_thirds_simple_on_critical_line`(`_cumulative`) | `Zeta23.thmB₀_mult`(`_cumulative`)（`Zeta23/FinalMult.lean`） |
| **C** | liminf N_d/N ≥ 5/6（dyadic 与 cumulative） | `five_sixths_distinct`(`_cumulative`) | `Zeta23.thmC₀_mult`(`_cumulative`) |
| **D** | 最优（Montgomery–Taylor）窗口下：liminf N₀*(T,2T)/N(T,2T) ≥ 2 − 1/c₁*（= 0.67250…），N₀ˢ 同界（dyadic 与 cumulative），N_d ≥ (3 − 1/c₁*)/2（= 0.83625…） | `montgomery_taylor_on_critical_line`、`montgomery_taylor_simple_on_critical_line_mult`(`_cumulative`)、`montgomery_taylor_distinct_mult`(`_cumulative`) | `Zeta23.ThmD.thmD₀`（`Zeta23/ThmD/Final.lean`）、`thmD₀_simple_mult`、`thmD₀_dist_mult`（`Zeta23/ThmD/Mult.lean`） |
| **E** | 对每个 q > 1 的 primitive Dirichlet 特征 χ，A/B/C/D 对 L(s,χ) 零点的对应版本 | `dirichlet_two_thirds_on_critical_line`、`dirichlet_two_thirds_simple_on_critical_line`、`dirichlet_five_sixths_distinct`、`dirichlet_montgomery_taylor_on_critical_line`、`dirichlet_montgomery_taylor_*_mult` | `Zeta23.ThmE.thmE_A₀`、`thmE_B₀_mult`、`thmE_C₀_mult`；`Zeta23.ThmDE.thmE_D₀`、`thmE_D₀_simple_mult`、`thmE_D₀_dist_mult` |

常数 `c₁* = √2·tan ϑ/(1 + ϑ·tan ϑ)`，`ϑ = 1/√2`（= 0.75329…），是定理 D 的 Montgomery–Taylor 常数。
常数在 Lean 里写成闭式：`2 / 3`、`5 / 6`、`2 - 1 / cMT`、`3 / 2 - cMT⁻¹ / 2`；docstring 里的十进制展开**不属于**形式陈述。

**定理 C 的一个具体分歧**（README 原文明确记录）：仓库里 5/6 是用 §3 的秩–迹不等式取参数 `c = 3` 得到的
（`Zeta23.ZeroSide.ZeroBlockData.mult_three`，`Zeta23/ZeroSide/Mult.lean`）；论文正文是从 Proposition 4.5(iii) 取 `c = 2` 得到的。
两条路线得到同一个常数，但这不是逐字翻译。

**计数方向的强方向性**（README「Reading notes for the statements」）：每个不等式**左侧**的 `N(T₁,T₂)` 计重数，
**右侧**的 `N₀*`、`N₀ˢ`、`N_d` 计不同点。这是更难的方向，也是结果看起来「2/3」而不是「1/2」的原因。

**超出 A–E 的两个独立主题**（都有各自的可信陈述文件或单独的 `#print axioms` 审计，**都不属于 Palomar 提交**）：

1. **ξ′ 的零点**（`Zeta23/XiPrime/`，Comparator 主题 `XiPrime`，`Challenge/XiPrime.lean` 6 条，`comparator-xiprime.json`）：
   - 无条件地，(T, 2T] 内 ξ′ 的零点至少 0.85838 是单零且在临界线上，至少 0.92919 是不同零点（flat 窗口；quartic 窗口为 0.86864 / 0.93432）
   - ξ′ 的所有零点都在开临界带内
   - Re s ≥ 1 上 Re ξ′/ξ > 0
   - Lean 名：`Zeta23.XiPrime.xiDeriv_simple_on_line`(`_cumulative`、`_quartic_std`)，在 `Zeta23/XiPrime/Final.lean`
   - 方法：把定理 B 的论证换成 ξ′，即对 Farmer–Gonek(–Lee)/Montgomery 的 ξ′ 论证应用秩–迹装置
2. **bandwidth-one ceiling**（`Zeta23/PairCeiling/`，**没有** Comparator 主题，只有 `#print axioms` 审计）：
   - 稳定性不等式：对定理 B 所用的每类证书 `(c₀, r)`（`r ∈ C¹[0,1]`，`r′` 在可数集外可导且导数可积），若它对某个配置有效，
     则有 `c₀ + ∫₀¹ r(x)·x dx ≤ p + |r(1)|·|D(1)| + |r′(1)|·|E(1)| + (sup|E|)·∫₀¹|r″|`
     （`Zeta23.PairCeiling.ceiling_stability`，`Zeta23/PairCeiling/Stability.lean`，两次分部积分）
   - 在显式 256 周期 law 上的实例：任何 bandwidth-one 证书最多证到**单零比例 0.6818287 + 2.55·10⁻⁶·(|r′(1)| + ∫|r″|)**
     （`ceiling_law256`、`ceiling_law256_decimal`、`ceiling_nearCUE_signed`、`ceiling_law256_signed`；文件 `NearCUE.lean`、`RowCert.lean`、`LawN256.lean`、`CeilingLaw256.lean`、`Signed.lean`）
   - **唯一的显示假设**是 `EnclOK`：law 的 form factor `S(j)`（j = 1…256）落在 `LawN256.lean` 记录的 256 个整数区间内
     （该区间由 Lean 之外用区间算术、从精确有理证书算出，sha256 `cc3de9917db4d14d844630a4e97dda8387fd6e257e52b6967f430b8914584eb8`，可向作者索取）
   - 区间包络之后的一切都在内核里由 `decide` 检查：255 条 near-CUE 行不等式 `|256·S(j) − j| ≤ 3·10⁻⁴⁰`（0 < j < 256）、边界界 `|D(1)| ≤ 0.82395317`、边项符号；解析不等式在 Lean 里证明

另证：秩–迹证书（「Lemma R」）是**紧**的——对带整数重数 `m_j ≤ c` 的在线上原子、正交向量、加上 `b` 个特征值 `c` 的对块，
`2c·tr(P+Q) − ‖P+Q‖_F² = Σ_j k_c(m_j) + c²·b`，即该不等式只用这些量无法再改进
（`Zeta23.ZeroSide.TightMult.lemmaR_tight`，`Zeta23/ZeroSide/TightMult.lean`；论文附录引用）。

## 证明思路（分步）

**问题本质**：黎曼 ζ 的非平凡零点有无穷多个。历史上 Montgomery（1973）证明「**猜想** ζ 的绝大多数零点在临界线上」；
这个猜想至今未证。本论文要做的是**无条件**地证明：有**至少 2/3** 的零点（计重数）是单零且在线上，并且至少 5/6 的零点是不同的。
这是一个「把概率性/条件性结果变成无条件、并给出量化比例」的解析数论结果。

**关键装置：秩–迹不等式（§3，`Zeta23/LinAlg/`，namespace `RHLinalg`）**：
- von Neumann 迹不等式（Hermitian 矩阵）
- Sylvester 惯性定律的两个方向
- 秩–迹不等式（rank–trace inequality）
- Weyl 界

这个装置把「零点侧」（zero side）的计数问题转化为一个**有限维线性代数**的迹/秩约束问题，
使得证书可以被有限地验证。Lemma R 的紧性证明说明这个方向本身的极限在哪里。

**证明的两个侧面**（README「Layout of the proof development」给出的完整目录结构）：
- **零点侧** `Zeta23/ZeroSide/`、`Tail/`：块结构（block structure）与尾部界（paper §§2、6）
- **素数侧** `Zeta23/PrimeSideA/`、`PrimeSideB/`、`Poisson.lean`、`Taper/`：Gram 矩阵的迹（paper §§4–5）
- **装配** `Zeta23/Assembly/`、`Main.lean`：证书的装配（paper §6）

**所需的全部解析输入都在仓库里被证明**，README 明说 "Nothing is assumed"：
- `Zeta23/WeilEF/`、`ExplicitFormula*`：Weil 显式公式（轮廓积分、Landau 引理、零点和的极限）—— ζ 与 primitive Dirichlet L 函数各一套
- `Zeta23/RvM/`：Riemann–von Mangoldt 零点计数公式（幅角原理、Backlund 界经 Jensen、局部零点计数）
- `Zeta23/GammaFacts/`、`Zeta23/Analytic/`：竖线上的 Γ′/Γ 估计（Stirling 型）及其他分析
- `Zeta23/Chebyshev.lean`、`Zeta23/FromPNTPlus/`：Chebyshev–Mertens 素数和估计
- `Zeta23/MV/`：Montgomery–Vaughan 广义 Hilbert 不等式

**常数的来路**：B–E 的重数感知常数（2/3 单零、5/6 不同）由 §3 的秩–迹不等式对**重数感知的零点侧**取参数 `c = 2`（单零）与 `c = 3`（不同零点）得到，
（`Zeta23/ZeroSide/Mult.lean`、`Zeta23/Assembly/SeamMult.lean`、`Zeta23/FinalMult.lean`）。
定理 D 的最优窗口常数来自 `Zeta23/ThmD/Functional.lean` 里的一个变分问题。

**更弱的 Cauchy–Schwarz 形式**：仓库 v1.0 曾单独陈述 `N₀ˢ/N ≥ 1/2`、`N_d/N ≥ 3/4`、以及最优窗口下的 `2c₁* − 1`（= 0.50659…）与 `c₁*`（ζ 与 L(s,χ) 各一套）。
这些现在都**不再作为陈述出现**——因为当前每条都被「同一计数函数、更大常数」的对应陈述蕴含；
但 `Zeta23` 库里仍然证明它们（`Zeta23.thmB₀`、`Zeta23.thmC₀`、`Zeta23.ThmD.thmD₀_simple` 等，在 `Zeta23/Final.lean`、`ThmD/Final.lean`、`ThmE/Final.lean`、`ThmDE/Final.lean`；
同族的 A–C 在 Cauchy–Schwarz 形式下、同名（在 `Zeta23` namespace 内）见 `Zeta23/Unconditional.lean`）。

## 形式化工程

**规模**：326 个 `.lean` 文件 / 103,032 行。Lean `v4.33.0-rc2`，Mathlib commit `51e6992efd06126df61a496bebf8f49482a4e129`（即 Mathlib 的 tag `v4.33.0-rc2`）。

**Lake 包结构**（`lakefile.toml`）：库 `Zeta23`、`ChallengeDeps`、`Challenge`、`Solution`；末尾的三个 `[[lean_lib]]` 使
`ChallengeDeps` / `Challenge` / `Solution`（以及它们的 `*.XiPrime` 子模块）能以裸名被解析，这是 Comparator 要求的。

**可信/不可信的分离**（这是 Palomar 模板的核心，也是整个设计最讲究的地方）：

| 文件 | 角色 | 可信？ |
|---|---|---|
| `ChallengeDeps.lean` | 计数函数（`riemannZeta` / `DirichletCharacter.LFunction` / `analyticOrderAt` / `N` / `N₀*` / `N₀ˢ` / `N_d`）与定理 D 常数 `c₁*`，**只用 Mathlib 定义**；字符级内联进 `Challenge.lean` | **是**——需人读（15 个定义） |
| `Challenge.lean` | 17 条定理陈述，`:= by sorry`；只 import Mathlib | **是**——需人读 |
| `Solution.lean` | 同样 17 条陈述，委托 `Zeta23` 库给出证明 | 否（由 Comparator 检查） |
| `comparator.json` | Comparator 配置（17 个定理名、三个允许公理）——**这就是提交 Palomar 的配置** | **是** |
| `Challenge/XiPrime.lean`、`ChallengeDeps/XiPrime.lean`、`Solution/XiPrime.lean`、`comparator-xiprime.json` | 第二主题（ξ′ 的零点，6 条） | challenge 文件是，solution 不是 |
| `scripts/PrintAxioms.lean`、`scripts/PrintAxioms/XiPrime.lean`、`scripts/PrintAxioms/PairCeiling.lean` | 陈述的 `#print axioms`（PairCeiling 没有可信陈述文件，因为它的定理带有显示假设 `EnclOK`） | — |

**「一行主题一个配置」的布局约定**（README「Layout convention: one topic per configuration」逐条列出）：
每组额外结果都是一个**主题** `<Topic>`，自带 `Challenge/<Topic>.lean`（只 import Mathlib、定义层逐字内联、陈述 `:= by sorry`，可信）、
`ChallengeDeps/<Topic>.lean`（只有陈述需要超越 `ChallengeDeps.lean` 的概念时才有，Mathlib-only 定义、逐字复制对应 `Zeta23` 定义，可信）、
`Solution/<Topic>.lean`（陈述逐字相同、委托 `Zeta23` 证明，不可信）、`comparator-<topic>.json`、`scripts/PrintAxioms/<Topic>.lean`。

可信侧的规则（原文）：只 import Mathlib，**绝不** `import Zeta23…`；定理名在根 namespace、全局唯一且有描述性；
`Zeta23` 以定义形式携带的常数（`HD`、`GD`、`cStar`、窗口常数等）在 challenge 里写成闭式 Mathlib 形式，由 solution 侧的一个 lemma 桥接；
陈述写成 `ChallengeDeps` 计数函数上的 ε-形式，把 `Zeta23` 定理的每个假设（如 `1 < q`、`χ.IsPrimitive`）写成显式绑定；
**一条陈述只有在它委托的 `Zeta23` 定理是 `sorry`-free 且 `#print axioms` 为标准三公理时，才能进入 challenge 文件**；
deps 模块只包含其 challenge 陈述的依赖闭包中的定义。

**引用溯源**：`Zeta23/` 的 docstring 里带方括号的标签（`[prop:PP]`、`[eq:tr2]`、`[thm:E]`、`[lem:R]`）对应论文源码里相应陈述与方程的 LaTeX 标签，
用于标识一个声明形式化了论文的哪一步。`Zeta23/XiPrime/` 下形如 `[XF′ Lemma 6.1]`、`[XF′ Thm 8.2]`、`[XF′ (Z3)]` 的标签指作者关于 ξ′/ξ 显式公式与双迹转移的技术补充（**该补充不在本仓库中**），这些标签只记录溯源，实际依赖的是每个 docstring 所引入的 Lean 陈述。

**移植与归属**：`Zeta23/FromPNTPlus/` 移植自 [PrimeNumberTheoremAnd](https://github.com/AlexKontorovich/PrimeNumberTheoremAnd)（Apache 2.0），
每个文件带上游文件名与 commit、上游版权与许可、本地修改的头注释，上游文本（含其非形式注释）未作其他编辑；`NOTICE` 与 `LICENSE` 记录。
`Zeta23/LinAlg/` 是独立产出的自包含开发（namespace `RHLinalg`），没有外部上游。

**作者分工**（README「Provenance and attribution」原文）：**"all Lean code in this repository — `Zeta23/LinAlg/` included — was written by Claude (Anthropic)"**；
论文作者（Levent Alpöge、Ralph Furman）写了被形式化的数学、指导了形式化、审阅了其输出，**没有手写任何 Lean**；Eric Easley 统筹 Lean 工作（见论文致谢）。
`formalization.yaml`（`project.authors`、`automation`、`review`）与 `AUDIT.md` 记录了同一说法。

## 这个形式化到底保证了什么

**机器保证的部分**：
1. `Challenge.lean` 里的 17 条陈述（含 ξ′ 主题共 23 条）被 `Solution.lean` **逐字、逐常数**地证明——Comparator 会检查「陈述中每个提到的常数必须一致」，
   这是比「同名即认为同一陈述」更强的检查。
2. 证明**只**使用 Lean 的三个标准公理 `propext`、`Classical.choice`、`Quot.sound`，没有 `sorryAx`、没有项目专属公理。
3. 证明在两个**独立编写的内核**里重放：Lean 自己的内核，以及独立的 `nanoda` 内核；且在 `landrun` 沙箱里运行。
4. `Zeta23/` 下**零** `sorry`、**零**新 `axiom` 声明——这是 `lake build` 与 `AUDIT.md` 共同确认的。

**人必须自己读的**（README「Reading notes for the statements」原文给出）：Mathlib 对 `riemannZeta`、`DirichletCharacter.LFunction`、`analyticOrderAt`、`Set.ncard`、`finsum` 的定义；
可信文件 `Challenge.lean`（它只 import Mathlib，内联的定义层就是 `ChallengeDeps.lean` 的内容）；Lean 内核；以及 Comparator 自己的假设（其 README）。
**"`Zeta23/` 下没有任何东西需要被阅读，才能知道证明了什么。"**——这是这套设计最想达到的效果。

**机器不保证、需要人背书的部分**：`Challenge.lean` 的陈述是否就是论文所主张的。README 与 `formalization.yaml` 都明确这一点：
`formalization.yaml` 的 `fidelity.divergences` 与 README 逐条记录了已知分歧（定理 C 的 5/6 走 `c = 3` 而非论文的 `c = 2`、Cauchy–Schwarz 形式从提交陈述中移除、
`ChallengeDeps` 内联后的定义层命名对齐等）。**这个「陈述是否忠于论文」的环节由论文作者本人审阅背书**（见下），而不是由机器检查——
这一点在六个项目里是独一无二的。

**诚实的不完美记录**（`AUDIT.md`）：某个 revision 的 Comparator 运行是**在没有 landrun 沙箱（pass-through 桩）、`nanoda` 关闭**的条件下完成的，
而且 comparator 二进制与匹配的 `lean4export` 是针对本仓库工具链（v4.33.0-rc2）重新构建的，为此需要给 comparator 的 `Lean4Checker` 依赖打一行补丁
（`Kernel.Environment.addDeclCore` 多了一个 `maxRecDepth` 参数，设为 Lean 默认值 512）；该次还跑通了 comparator 的测试套件（11 个项目，含所有负例：
陈述不匹配、非法公理、类型不匹配、olean 篡改，全部被正确拒绝）。
`AUDIT.md` 同时写明：**"A fully sandboxed run with nanoda enabled, on an era-matched comparator build, remains the authoritative check."**
后面两个 revision 的 Comparator 运行才是真沙箱 + nanoda 开启（`config.json` 17 条 299 秒、`config-xiprime.json` 301 秒），并另有**第二方在另一台机器上的独立重跑**通过（暖 Mathlib 缓存、混合年代的 comparator 二进制、假 landrun、nanoda 关闭、Lean 默认内核重放，两个配置都是 `Your solution is okay!`、exit 0、23 条 `#print axioms` 全部标准三公理）。

## 疑点、风险、未完成

1. **唯一的显示假设 `EnclOK` 是外部输入**。bandwidth-one ceiling 的定理里，唯一显示的假设是 `EnclOK`——即 form factor `S(j)` 落在 256 个整数区间内，
   这些区间由 Lean **之外**的区间算术从精确有理证书算出。这不是「在 Lean 里证明的假设」，而是一条**需要读者信任的外部证据**（sha256 可向作者索取）。
   区间之后的一切（255 条 near-CUE 行不等式、`|D(1)| ≤ 0.82395317`、边项符号）确实在内核里由 `decide` 检查，但**入口的区间包络本身不在内核里**。
   这是整套形式化里唯一一处「机器信任链上有一个外部锚点」的地方，报告必须点名。
2. **定理 C 的常数来源与论文不同**（`c = 3` vs `c = 2`），虽然结果相同。这是「陈述忠于论文」这条链上一个真实的、已被作者记录在案的偏离。
3. **`Zeta23/XiPrime/` 的技术补充不在仓库里**：docstring 里大量 `[XF′ …]` 标签指向一份未包含的技术补充，溯源信息有，但无法在仓库内核对。
4. **Palomar 登记状态**：`formalization.yaml` 写的是提交方式与元数据，但本报告检索 Palomar 注册表快照（覆盖 1325/2297 条结果）时**未见 `anthropics/*` 的任何登记条目**。
   即「已按模板准备好并提交」与「注册表里能看到」之间存在落差，需如实写「截至检索未见登记」。
5. **journal peer review 尚未进行**（`formalization.yaml` 原文明确），且该结果是解析数论的重大进展，需要独立时间检验。
6. **`Zeta23/FromPNTPlus/` 是移植代码**：依赖上游项目的非形式注释与实现，虽然带归属头，但移植的保真度本身不由本仓库的 Comparator 检查。
7. **不可复现的外部依赖**：`lake exe cache get` 需要预编译 Mathlib 缓存；若平台无缓存或离线，需从源码构建 Mathlib，README 说这要**数小时 CPU 时间**——
   读者想自己重跑 Comparator 的门槛不低。

## 关键数字清单

| 项目 | 数值 |
|---|---|
| Lean 文件数 / 行数 | 326 / 103,032 |
| 可信陈述（`Challenge.lean`） | 17 条，全部 `:= by sorry` |
| ξ′ 主题陈述（`Challenge/XiPrime.lean`） | 6 条，全部 `:= by sorry` |
| 合计 Comparator 比较的陈述 | 23 条 |
| `ChallengeDeps.lean` 定义数 | 15（且「就是陈述所依赖的全部定义，无一多余」） |
| 提交 Palomar 的 Comparator 配置 | `comparator.json`（17 条）；`comparator-xiprime.json` **不提交** |
| 定理 A/B 常数 | 2/3 在线上（含累计）、2/3 单零且在线上 |
| 定理 C 常数 | 5/6 不同零点 |
| 定理 D 常数 | `2 − 1/c₁*` = 0.67250…；`(3 − 1/c₁*)/2` = 0.83625…；`c₁* = √2·tan ϑ/(1 + ϑ·tan ϑ)`，`ϑ = 1/√2` = 0.75329… |
| Cauchy–Schwarz 形式常数（已从提交陈述移除、库中仍证） | `N₀ˢ/N ≥ 1/2`、`N_d/N ≥ 3/4`、`2c₁* − 1` = 0.50659…、`c₁*` |
| ξ′ 主题常数 | 0.85838 单重且在线上；0.92919 不同；quartic 窗口 0.86864 / 0.93432 |
| bandwidth-one ceiling 上限 | 0.6818287 + 2.55·10⁻⁶·(|r′(1)| + ∫|r″|) |
| ceiling 区间包络 | 256 个整数区间；255 条 near-CUE 行不等式 `|256·S(j) − j| ≤ 3·10⁻⁴⁰`；`|D(1)| ≤ 0.82395317` |
| 工具链 | Lean `v4.33.0-rc2` / Mathlib commit `51e6992efd06126df61a496bebf8f49482a4e129` |
| `lake build` 规模（AUDIT.md） | 9016 jobs（含 Mathlib 依赖闭包） |
| Comparator 耗时（真沙箱 + nanoda） | `comparator.json` 299 s；`comparator-xiprime.json` 301 s |
| 较早 revision 的 Comparator 耗时（无沙箱 / nanoda 关） | 220 s / 209 s / 214 s |
| 新 `axiom` 声明数 | 0（全仓库） |
| `#print axioms` 结果 | 23/23 全部为 `[propext, Classical.choice, Quot.sound]` |
| 外部精确有理证书 sha256 | `cc3de9917db4d14d844630a4e97dda8387fd6e257e52b6967f430b8914584eb8` |

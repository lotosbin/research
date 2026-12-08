# vp-vnp：《VP ≠ VNP over every field》单点深研笔记

素材根目录：`assets/anthropic-formal-math/vp-vnp/`（论文 `paper.pdf` / `paper.txt`，Lean 形式化 `Statement.lean` / `Challenge.lean` / `Solution.lean` / `Paper.lean` / `Paper/` / `Nc/` / `NS1/` / `Ov/`）。

**阅读方法标注约定**：下文用三个标记区分信息来源——
- **【原话】** = 论文（`paper.txt`）或 README 的原文引述，尽量给出 `paper.txt` 行号或 PAGE 标记；
- **【形式陈述】** = Lean 文件里的形式化声明，给出 `文件:行号`；
- **【解读】** = 本笔记作者的推断、归纳或背景判断，非素材原文。

---

## 一句话结论

**【原话】** 论文声称：对每个域，Hamiltonian cycle 多项式的电路、以及特征 ≠2 时 permanent 的电路，对所有足够大的 m 都需要多于 `m^(c (log m)^(1/3))` 个门，近似电路同样成立；因此 **VP 是 VNP 的真子集**，且 **VNP 不包含于 VP 的闭包**（README:3）。**【原话】** 但 README:5 与论文第 3 节都明确声明：结果由内部研究用 Claude 模型发现，论文与 Lean 形式化都由 AI 模型写成，**"no human mathematician has checked the proof"**。**【解读】** 这是一条"AI 发现 + AI 形式化 + 内核级自检"的完整链路，形式化把"证明过程有漏洞"的风险压到很低，但没有对"定理陈述是否忠实于论文主张、定理本身是否正确"提供任何人类背书。

---

## 精确陈述（形式化版本）

本节全部为 **【形式陈述】**，来源 `vp-vnp/Statement.lean`（共 98 行，`import Mathlib` 为唯一 import，`Statement.lean:6`），`namespace Statement`、`universe u`、`open MvPolynomial`（`Statement.lean:14-18`）。

### 电路与两个多项式

**`Computes`**（`Statement.lean:23-27`）：`f` 有至多 `s` 个门的算术电路——存在序列 `l : ℕ → MvPolynomial V R`，每个 `k < s` 的 `l k` 是变量 `X v`、常数 `C a`、或两个更早项（可相同）的和或积，且某 `k < s` 满足 `l k = f`。注释明确"变量与常数都算门"。**【解读】** 这是论文 1.3 节"arithmetic circuit 是多项式列表"的直接翻译；论文 1.3 还注明，只数加减乘除会把门数差一个至多 3 的因子（`paper.txt:210`），该因子在论文与 Lean 中都**未形式化**（见 Appendix Q "Not in Lean"，`paper.txt:3810` 附近）。

**`perm`**（`Statement.lean:30-31`）：`perm F m = ∑ σ : Equiv.Perm (Fin m), ∏ i, X (σ i, i)`，即通用 m×m 矩阵的 permanent（**【形式陈述】**）。**【原话】** 论文用 `PERM_m = ∑_{σ∈S_m} ∏_i x_{i,σ(i)}`（`paper.txt:35-39`）。

**`hc`**（`Statement.lean:35-36`）：`hc F m = ∑ σ : Equiv.Perm (Fin m) with σ.IsCycleOn Set.univ, ∏ i, X (i, σ i)`，即所有单循环置换之和（Hamiltonian cycle polynomial）。**【原话】** 论文写"the second sum runs over the (m−1)! cyclic permutations"（`paper.txt:46`）。

### `Beyond` 与三个主命题

**`Beyond`**（`Statement.lean:39`）：

```lean
def Beyond (c : ℝ) (m s : ℕ) : Prop := (m : ℝ) ^ (c * Real.logb 2 m ^ (1 / 3 : ℝ)) < s
```

注释为 "More than `m ^ (c * (log₂ m) ^ (1/3))` gates"。**【解读】** `s` 是电路门数下界，`Beyond c m s` 断言门数 `s` **严格大于** `m^{c·log₂(m)^{1/3}}`；由于 `log₂` 与底数 `m` 都是非负的，该函数在 m 足够大时超多项式。

**`MainTheorem`**（`Statement.lean:44-46`）：

```lean
def MainTheorem : Prop :=
  ∃ c : ℝ, 0 < c ∧ ∀ p : ℕ, ∃ m₀ : ℕ, ∀ (F : Type u) [Field F] [CharP F p], ∀ m ≥ m₀, ∀ s : ℕ,
    (Computes (hc F m) s → Beyond c m s) ∧ (p ≠ 2 → Computes (perm F m) s → Beyond c m s)
```

注释（`Statement.lean:41-43`）为："存在绝对常数 `c > 0`，且对每个特征 `p` 各有一个 `m₀`，使每个特征 `p` 的域、每个 `m ≥ m₀`，`hc m` 的每个电路、以及当 `p ≠ 2` 时 `perm m` 的每个电路都有多于 `m ^ (c * (log₂ m) ^ (1/3))` 个门。"

**量词结构（关键，需讲清楚）**：`∃ c > 0`，然后 **`∀ p : ℕ, ∃ m₀`**，再 **`∀ F [Field F] [CharP F p]`**。即 **`m₀` 按特征 p 逐个取值，而不是对全体域统一取一个 `m₀`**。**【解读】** 这与论文 Theorem M.3 的措辞一致（`paper.txt:63-66`、`paper.txt:3273` 附近）：`m₀` 可以随特征 p 变化，因为收缩情形的常数依赖整数 `μ`，而 `μ` 随 p 变化且证明不给 `μ` 的具体值（`paper.txt:410-414`）。两个后果：(1) `c` 是**绝对常数**，与域、特征无关；(2) 特征 2 时 `p ≠ 2` 分支前提为假，permanent 那条界**自动平凡成立**（Lean 实现里对应分支取 `m₀ = 0`，见 `Solution.lean:29-31` 与 `Paper/Fields.lean:87-100` 的 `by_cases hne : p = 2`）。这正对应论文 1.1 节的说明：特征 2 下 permanent 等于 determinant，而 determinant 有多项式规模电路，定理不适用于该情形（`paper.txt:67-69`）。

**`Approximates`**（`Statement.lean:53-55`）：

```lean
def Approximates {F : Type u} {V : Type} [Field F] (f : MvPolynomial V F) (s : ℕ) : Prop :=
  ∃ q : MvPolynomial V (LaurentSeries F), Computes q s ∧
    ∀ (d : V →₀ ℕ) (i : ℤ), i ≤ 0 → (coeff d q).coeff i = if i = 0 then coeff d f else 0
```

注释（`Statement.lean:50-52`）："`f` 被至多 `s` 个门的电路近似：在 `ε` 的 Laurent 级数上有一个电路算出某个 `q = f + ε * g`，`g` 的系数是 `ε` 的幂级数；`a.coeff i` 是级数 `a` 中 `ε^i` 的系数。"**【解读】** 这一定义的技术要点：把"近似电路"表达为**在形式 Laurent 级数域 `k((ε))` 上的普通电路**，要求输出 `q` 的 `ε^0` 系数恰好等于 `f`、且所有 `ε^i`（`i < 0`）系数为 0（即 `q = f + ε·g`，`g ∈ k[[ε]]`）。这样做是为了让"闭包/边界复杂度"（border complexity）的陈述在**任意域**上都可以直接形式化，而不必引入 Zariski 闭包或实数极限。**【原话】** 论文 Definition N.1 给出同一定义，并补充："Over an algebraically closed field, `f` is approximated with `L` gates if and only if it lies in the Zariski closure of the polynomials that have circuits with `L` gates [Ald84, Bür04], but we do not use this fact"（`paper.txt:3394` 附近）。**【原话】** 论文 1.1 节还解释为何用形式级数：实数情形下令 `ε→0` 即得到逐系数收敛的极限，常数如 `1/ε` 在极限中会爆炸，故定义用形式级数以覆盖任意域（`paper.txt:75-84`）。

**`MainTheoremApprox`**（`Statement.lean:58-60`）：结构与 `MainTheorem` 同型，只把 `Computes` 换成 `Approximates`，注释为"同一界，对只近似的电路"。

### Valiant 类的三个定义与两个分离命题

**`Family`**（`Statement.lean:65-73`）：结构体，字段 `vars : ℕ → Type`（第 n 个多项式的变量集）、`[fin : ∀ n, Fintype (vars n)]`、`poly : ∀ n, MvPolynomial (vars n) F`，并 `attribute [instance] Family.fin`。**【解读】** 用结构体承载"每个 n 变量有限"这一正则性条件，便于把 `VP`/`VNP` 定义为多项式族的集合。

**`VP`**（`Statement.lean:76-78`）：

```lean
def VP (F : Type u) [CommSemiring F] : Set (Family F) :=
  {f | ∃ a : ℕ, ∀ n, Fintype.card (f.vars n) ≤ n ^ a + a ∧ (f.poly n).totalDegree ≤ n ^ a + a ∧
    Computes (f.poly n) (n ^ a + a)}
```

注释为"变量数、次数、电路规模都以 n 的多项式为界"。**【原话】** 论文 1.3 节的定义同义（`paper.txt:166-168`）。

**`VPBar`**（`Statement.lean:81-83`）：`VP` 的闭包，仅把 `Computes` 换成 `Approximates`，注释为"The closure of VP: the same with approximating circuits."

**`VNP`**（`Statement.lean:87-90`）：

```lean
def VNP (F : Type u) [CommSemiring F] : Set (Family F) :=
  {f | ∃ (r : ℕ → ℕ) (g : ∀ n, MvPolynomial (f.vars n ⊕ Fin (r n)) F),
    ({ vars := fun n => f.vars n ⊕ Fin (r n), poly := g } : Family F) ∈ VP F ∧
      ∀ n, f.poly n = ∑ e : Fin (r n) → Bool, aeval (Sum.elim X fun i => if e i then 1 else 0) (g n)}
```

注释为"`f n = ∑ g n (x, e)`，对某 VP 族 `g` 在 `r n` 个比特的所有向量 `e` 上求和"。**【原话】** 论文 1.3 节写 `f_n(x) = ∑_{e∈{0,1}^{r(n)}} g_n(x, e)`（`paper.txt:169`）。

**`Separation`**（`Statement.lean:93`）：`def Separation : Prop := ∀ (F : Type u) [Field F], VP F ⊂ VNP F`，注释为 "**VP ≠ VNP**: over every field VP is a proper subset of VNP."（注意 `⊂` 是 Lean 的真子集符号）。

**`SeparationClosure`**（`Statement.lean:96`）：`def SeparationClosure : Prop := ∀ (F : Type u) [Field F], ¬ VNP F ⊆ VPBar F`，注释为"Over every field VNP is not contained in the closure of VP."

**【形式陈述】三个主命题的映射**（据 `Solution.lean` 与 `Paper/`）：
- `Solution.mainTheorem : MainTheorem.{u}` 由 `Paper.thm_allfields.{u}` 得到（`Solution.lean:26-31`）；
- `Solution.mainTheoremApprox : MainTheoremApprox.{u}` 由 `Paper.thm_approx.{u}.1` 得到（`Solution.lean:39-44`）；
- `Solution.separation : Separation.{u}` 由 `Paper.cor_allclasses F` 得到（`Solution.lean:34-36`）；
- `Solution.separationClosure : SeparationClosure.{u}` 由 `Paper.thm_approx.{u}.2` 得到（`Solution.lean:47-48`）；
- 另有 `Solution.permanent_over_real`（`Solution.lean:51-53`）对应论文正文实数情形 `Paper.thm_main`。

**【原话】** 论文 Appendix Q 明确：`MainTheorem` 即 Theorem M.3，`MainTheoremApprox` 即 Theorem N.5 的第一个断言，`Separation` 即 Corollary M.4，`SeparationClosure` 即 Theorem N.5 的第二个断言；`permanent_over_real` 即 Theorem L.1（`paper.txt:3567-3572`）。

---

## 证明思路（分步）

### 要证的下界，以及它为何足以分离 VP 与 VNP

**【原话】** 论文摘要：对实数域上 m×m 矩阵的 permanent，"every arithmetic circuit that computes the permanent ... has more than m^(c (log m)^{1/3}) gates, for some constant c > 0 and all sufficiently large m"；同一界对特征 ≠2 的域与 Hamiltonian cycle 多项式成立（`paper.txt:6-10`）。**【原话】** 论文 1.1 节给出"We produce a lower bound of 2^Ω((log m)^{4/3}), which is superpolynomial and thus separates VP from VNP"（`paper.txt:51-52`）。

**【解读】** 下界写作 `m^{c(log m)^{1/3}}`，等价于 `2^{c(log m)^{4/3}}`（**【形式陈述】** `Paper/Rate.lean:515-526` 的 `thm_main_form` 精确证明了该恒等式 `m^{c·log₂(m)^{1/3}} = 2^{c·log₂(m)^{4/3}}`）。它是 **quasipolynomial**（超多项式、但远小于任何指数），而目前 permanent / HC 的**最好上界是指数级** `2^{O(m)}`（**【原话】** `paper.txt:52-53`）。之所以这个下界足以分离 VP 与 VNP：**【原话】** `PERM_m` 与 `HC_m` 属于 VNP（前者由 Ryser 公式，`paper.txt:170-172`；后者是 VNP-complete，对所有域，`paper.txt:54-55`），而 VP 族要求电路规模多项式有界（`Statement.lean:76-78`），超多项式下界直接说明它们不在 VP 中，故 VP ⊂ VNP 为真子集。

### 技术路线：两种情形 + 共享工具

**【原话】** 论文第 2 节把证明分成 **flat case（平坦情形）** 与 **contracting case（收缩情形）**，由 **Theorem 2.2 (`thm_alt`)** 保证对每个域至少一个成立（`paper.txt:190-191`、`paper.txt:275-276`）。两个假设是关于域的，由 **Definition 2.1 (`def_cases`)** 给出（`paper.txt:193-210`、`paper.txt:254-256`）：

- **Contracting hypothesis**：存在整数 `μ ≥ 2` 与实数 `s`（`1 ≤ s`、`s² < μ`），对 `Mat_μ(F₂)` 上每个 spectral point `φ`，有 `E_{a,W: rk W = μ} d_φ(a, a+W)² ≤ s² · E_{a,W: rk W = 1} d_φ(a, a+W)²`。
- **Flat hypothesis**：对欧氏空间每个有限子集 `V` 与每个 `ε > 0`，存在 `V` 上的 spectral point `φ` 与 `c ≥ 0`，使 `|c·d_φ(u,v) − ‖u−v‖| ≤ ε`。

**【原话】** 论文明确："We do not know which of the two hypotheses holds, even over R, nor do we show that the two are mutually exclusive"（`paper.txt:277-278`）。**【原话】** "The field enters only through the tensors"（`paper.txt:257`）。

**【原话】核心机制（各节主引理，来自 paper.txt 标题与正文）**：

- **共享工具（Section 2.2 / Appendix A–C）**：spectral point（`def_spectral`）、wire、rank 变距离（`lem_hubs`，`paper.txt:368-379` 的式 (2.3)）、两条交叉线恒等式（`prop_identity`，图 2，`paper.txt:339-342`）、交叉不等式（`prop_crossing`）、价格的非正曲率（`thm_cn`，Bruhat–Tits 不等式，`paper.txt:401-405`）、CAT(0) 空间（Appendix O）。
- **平坦情形（Section 2.3 / Appendix E）**：构造"完全网络"多项式 `f_{k,ℓ}`（式 (2.1)，`paper.txt:283-294`，求和指标是给完全图每条边分配 `ℓ` 位串）；`PERM_m` 的电路代入得到 `f_{k,ℓ}` 的同规模电路（**`lem_fkl_perm`**，`paper.txt:425-427`，这是平坦情形唯一使用 permanent 处）；用欧氏配置与 `k^{3/2}` 量级的下界（`prop_flat_rate`，`paper.txt:449-450`）得 `log L ≥ ℓ k^{3/2}/16`（`paper.txt:450`），取 `k = r², ℓ = 100r` 得 `log L` 为 `r⁴ = (log m)^{4/3}` 量级（`paper.txt:452-455`）。**【原话】** Theorem E.11 给出显式常数：平坦情形下每个电路门数多于 `2^{(log m)^{4/3}/1600²}`（`paper.txt:2018-2019`）。
- **收缩情形（Section 2.4 / Appendix F–K）**：**【原话】** "Here the argument is indirect."（`paper.txt:456-457`）Steps 1–3 先在不使用电路与 permanent 的前提下证明：任意带权非确定程序的计算可切成短片段、并由快速程序列出（`thm_poincare`、`thm_duality`、`thm_laws`、`thm_tree`）；Step 4 是 **cutting theorem（`thm_cut`）**；Step 5 假设 `PERM_m` 有 `v^a` 门电路，经 **`cor_clauses`** 代入得到 Φ（式 (2.2)，所有短非确定程序带权运行之和，`paper.txt:297-306`）的电路，再用 **`lem_lowdeg`** 看电路内部，得到"accelerator"（`def_acc`、`lem_circuit`），最后用**对角化论证**否定其存在（**`thm_noacc`**，`paper.txt:514-516`，取 `V = 1 + V` 矛盾）。**【原话】** 收缩情形给出更强下界 `2^{c (log m)² / log log m}`（`thm_contracting`，`paper.txt:411-412`）。
- **permanent 只进入两处**：`lem_fkl_perm`（平坦）与 `cor_clauses` / `lem_circuit`（收缩），都通过 Valiant 完全性定理的 clause-sum 代入（**【原话】** `paper.txt:307-312`，图 1 中两个标 `P` 的箭头）。**电路也只在两处被"看内部"**：`lem_balanced`（平坦，分解各门的多项式）与 `lem_lowdeg`（收缩，求低次部分）（**【原话】** `paper.txt:313-324`，图 1 中两个标 `C` 的箭头）。

**【原话】为何对每个特征 p 分别取 m₀ 是必要的**：平坦情形的常数是绝对的（`thm_flat_rate` 显式，`paper.txt:410`）；收缩情形的常数（包括 `m₀`）依赖整数 `μ`，而证明不给 `μ` 的值，因此 Theorem 1.1 不给出 `m₀` 的值（**【原话】** `paper.txt:411-414`）。**【原话】** 特征 2 的例外来自"the permanent coincides with the determinant; since the determinant has polynomial-size circuits, the theorem does not apply there"（`paper.txt:67-69`）。而 `HC_m` 的构造不需要元素 `1/2`，其归约（**`prop_hc_grid`** / `cor_clauses_hc`）在所有域成立（**【原话】** `paper.txt:541-543`）。**【解读】** 这解释了 `MainTheorem` 中 `(p ≠ 2 → Computes (perm F m) s → ...)` 的蕴涵结构，以及 `m₀` 为何按 `p` 而非按域取值。

### 为什么这不解决 P vs NP

**【原话】** 摘要："Algebraic circuits must work for all inputs in the field and its extensions – not just 0 and 1 – thus our superpolynomial bound does not apply to Boolean circuits"（`paper.txt:11-13`）。**【原话】** 引言："we resolve the latter problem, but not the former"（`paper.txt:26-27`）；"We show that VP ≠ VNP over all fields, but the P vs NP problem remains open"（`paper.txt:30-31`）。**【原话】** 1.3 节解释：算术电路必须对所有域元素及扩域正确，而 Boolean 电路只需对 0/1 正确，故本文结果对 NP-完全问题是否有快速算法"say nothing"（`paper.txt:173-179`）。**【原话】** 另一方向也有限："It has been shown that proving VP = VNP over an appropriate field would imply that P/poly = NP/poly ... but no implication in the other direction is known"（`paper.txt:28-31`）。**【解读】** 读者误读风险最高的一点：VP ≠ VNP 是**代数电路模型**下的分离，与 P ≠ NP 的 Boolean 电路/图灵机模型不是同一命题，本文既不证明也不否证后者。

---

## 形式化工程

### 规模（修正后）

**【形式陈述 / 实测统计】** 全量 **324 个 `.lean` 文件 / 72,932 行**（`find . -name "*.lean"` 与 `wc -l` 实测）。**注**：本笔记早期素材快照为残缺的 284 文件 / 63,259 行（因抓取超时缺文件），现已补全；补入的文件集中在 `Nc/Tow/`（如 `Load.lean`、`Load0..Load4.lean`、`Net.lean`、`Ok.lean`、`Path.lean`、`PlaceE.lean`、`Plan.lean`、`Rank.lean`、`Relay.lean`、`Slp0..Slp5.lean`、`Tree.lean`）以及 `Nc/Uni/`、`Nc/Grp/` 等。已核对：新补文件的模块注释与既有结论**不冲突**——`Nc/Tow/` 是"tower plan"（塔计划）的构造与断言，对应收缩情形 Step 3 的 `thm_tree`（"laws write the value of every network of tensors joined by wires as a sum of values of tree networks"，`paper.txt:470-472`），并非新的归约目标；归约目标仍为平坦情形的 `f_{k,ℓ}` 与收缩情形的 Φ。

各目录实测（**【实测统计】**）：

| 目录 | `.lean` 文件数 | 行数 | 内容 |
| --- | --- | --- | --- |
| `Paper/` | 43 | 17,448 | 论文各节编号陈述的 Lean 形式与证明 |
| `Nc/` | 236 | 46,094 | 最大模块：电路、permanent、情形与类 |
| `NS1/` | 29 | 7,308 | accelerator 与常数环/级数机制 |
| `Ov/` | 11 | 1,855 | 抽象张量/谱点/规范的演算 |
| 根目录 | 4 | 215 | `Statement.lean`(98)、`Challenge.lean`(33)、`Solution.lean`(55)、`Paper.lean`(29) |
| `scripts/` | 1 | 12 | `PrintAxioms.lean` |
| **合计** | **324** | **72,932** | |

### 三个库各自是什么

**【原话 / 说明】** `paper.txt` **全文不出现** `NS1`、`Nc`、`Ov` 这三个名字（grep 计数为 0），论文只在 Appendix Q 描述"the Lean development"。以下角色归属是**【解读】**，依据是各文件顶部的模块注释（module docstring）：

- **`NS1/`**：**【形式陈述】** 模块注释标题为 "Accelerators and changes of the ring of constants"（`NS1/Main.lean:9`）。包含"sum machines"（`NS1/Machine.lean`，二进制树、公式语言、`run`、`Ev`）、"weighted functions computed by formulas"（`NS1/Comp.lean`）、预算/求值/切分（`Budget.lean`、`Eval.lean`、`EvalThm.lean`、`Interp.lean`、`OneCut.lean`、`Postpone.lean`、`Step.lean`、`Scale.lean`），以及近似 accelerator（`Approx*.lean`）。**【解读】** 对应论文收缩情形的 Step 4–5 与 Appendix N.3–N.4（accelerator、切分、近似 accelerator），`NS1/Diag.lean` 对应 `thm_noacc` 的对角化。
- **`Nc/`**：**【形式陈述】** `Nc/Final/CClasses.lean` 定义 `Nc.Family`、`Nc.VP`、`Nc.VNP`（模块注释 "The classes VP and VNP"）。包含 `Nc/SlpCalc.lean`（straight-line program 演算）、`Nc/Perm*.lean`（permanent 的系数、格和、仿射代入）、`Nc/Hc/`（Hamiltonian cycle 的格完全性）、`Nc/CaseI/`（平坦情形的 `f_{k,ℓ}`、hub、下界）、`Nc/Price/`（价格/谱点/交叉）、`Nc/Flag/`、`Nc/Tower/`、`Nc/Tow/`、`Nc/Grp/`（程序）、`Nc/Dl/`、`Nc/Acc/`、`Nc/End/`、`Nc/Rate/`。**【解读】** 它是论文各节证明的直接载体，`Nc` 的最终类经 `Solution.lean:20-23` 的 `toNc`/`ofNc` 与 `Statement.lean` 的 `Family` 互转。
- **`Ov/`**：**【形式陈述】** `Ov/Core/Tensor.lean` 是 "Tensors over a finite set of parties"（定义 local maps、restrictions、sums of restrictions、products、powers、push-forwards、spectral points），`Ov/Core/Basic.lean` 是 "Restrictions and sums of restrictions: the basic calculus"，`Ov/Core/Spec.lean` 是 "Spectral points: the basic calculus"，`Ov/Duality/Abstract.lean` 是 "Gauges on a commutative monoid with a covering relation"。**【解读】** 对应论文 Section 2.2 的张量/谱点/价格抽象层（`Ov.Core` 对应 Appendix A 的 `def_spectral` 等，`Ov.Duality` 对应 `prop_gauge`、`thm_duality`）。

**【形式陈述】`Paper.lean` 的角色**：纯 import 列表，**无任何定义或定理**（`Paper.lean:1-29`），依次 `import Paper.Prices`、`Crossing`、`Curvature`、`Alternative`、`Grids`、`Flat`、`Groups`、`Laws`、`Tower`、`Universal`、`Runnet`、`Heavy`、`HeavyProg`、`Pieces`、`Tree`、`Cuts`、`Scales`、`ApproxScales`、`Convex`、`Rate`、`HcGrid`、`Transfer`、`Fields`、`Approximate`。**【解读】** 它是论文的"总入口"，把论文各节/附录的陈述与证明聚合到 `Paper` 命名空间；`Solution.lean` 通过 `Paper.thm_allfields`、`Paper.thm_approx`、`Paper.cor_allclasses`、`Paper.thm_main` 直接复用这些陈述。

### Comparator 配置

**【形式陈述】** `comparator.json`（18 行）：`challenge_module = "Challenge"`，`solution_module = "Solution"`，`theorem_names` 为 `["Solution.mainTheorem", "Solution.mainTheoremApprox", "Solution.separation", "Solution.separationClosure", "Solution.permanent_over_real"]`，`definition_names = []`，`permitted_axioms = ["propext", "Quot.sound", "Classical.choice"]`，`enable_nanoda = true`。

**【形式陈述】** `lakefile.toml`（31 行）：`name = "vp-vnp"`，`defaultTargets = ["Statement", "Challenge", "Solution", "Paper"]`，`[leanOptions] autoImplicit = false`，`require mathlib git mathlib4 rev=0df444a360eaa60ab8c11dca51a86af692955474`；`lean_lib` 依次为 `Challenge`、`NS1`、`Nc`、`Ov`、`Paper`、`Solution`、`Statement`。

**【原话】** README 给出的检查流程：`lake exe cache get` → `lake build` → `lake env lean scripts/PrintAxioms.lean`；构建只应打印 `Challenge.lean` 的 sorry 警告；最后一条命令除 `propext`、`Classical.choice`、`Quot.sound` 外不应给出任何 axiom；更完整的检查是 CI 的 `bash ../.github/scripts/comparator-check.sh`（Linux），Comparator 用 `Challenge.lean` 比较陈述并用第二套独立内核 `nanoda` 重新检查证明（README:17-25）。**【形式陈述】** `scripts/PrintAxioms.lean`（12 行）对五个定理逐一 `#print axioms`。

### Axiom 审计

**【原话】** 论文第 3 节："The Lean proof assumes nothing beyond Mathlib. ... contains no sorry outside Challenge.lean, which states the theorems for checking, and uses no axioms other than propext, Classical.choice and Quot.sound."（`paper.txt:552-555`）。**【原话】** Appendix Q.1：开发使用 Lean 4.33.1 与 Mathlib commit `0df444a360eaa60ab8c11dca51a86af692955474`，不用 `native_decide`、不声明 axiom，唯一 `sorry` 在 `Challenge.lean`；Comparator 用 Lean 内核与独立内核 `nanoda` 复检（`paper.txt:3573-3584`）。**【实测】** 全库 `grep -rn "sorry"` 仅命中 `Challenge.lean`（6 处，全部为 `by sorry`，对应 5 个定理；`Challenge.lean:17-31`）。**【形式陈述】** `Challenge.lean` 只 `import Statement`（`Challenge.lean:6`），注释说明"本文件不被任何文件 import"（`Challenge.lean:9`）。

---

## 这个形式化到底保证了什么

**【原话】** README:5 的原文（逐字）：

> The result was discovered by an internal research Claude model. This folder holds the paper and its Lean 4 formalization. Both were written by AI models, and no human mathematician has checked the proof.

**【原话】** 论文第 3 节原文（逐字）：

> The proofs in this paper were found and written by AI. No human mathematician has checked the proofs. They have been formalized and verified in Lean 4 [Lean, Mathlib].

**【原话】** 论文 Appendix Q.1 原文（逐字）：

> Whether the statements say what is meant was judged only by AI readers. No human mathematician has checked the development, the statement file or the proofs.

**【原话】** README:15 的原文（逐字）：

> Lean checks the proofs, but no machine checks that this file says what is claimed.

**【解读】这是本节最重要的判断。** 验证链条上存在三个**独立**的环节，形式化只保证其中第一个环节：

1. **Lean 内核保证**：`Solution.lean` 的五个定理确实推出了 `Statement.lean` 里写明的 `MainTheorem` / `MainTheoremApprox` / `Separation` / `SeparationClosure` / `permanent_over_real`。这是内核级保证，且被 Comparator + `nanoda` 第二套独立内核复检。**这个环节的风险被压到很低**——只要内核实现无误，"证明过程的每个逻辑步骤"不会出错，`sorry` 只存在于不被 import 的 `Challenge.lean`。
2. **陈述忠实性未保证**：`Statement.lean` 是否**准确翻译**了论文的 Theorem M.3 / N.5 / Corollary M.4 / L.1，没有任何机器检查，只有 AI 读者判断（**【原话】** 上引 Appendix Q.1 第三句）。**关键后果**：如果 `Statement.lean` 被形式化成**弱于**论文主张的东西（例如某个量词顺序、某个边界条件被弱化），Lean 依然会成功，因为 Lean 只验证"证明证明了陈述"，不验证"陈述等于论文主张"。**【原话】** 论文自己也承认这一差距，并让 Appendix Q.3 逐条列出文本与 Lean 的差异（`paper.txt:3591` 起）。
3. **数学正确性未保证**：论文本身的数学（两个情形假设的合理性、`thm_alt` 的证明、`thm_noacc` 的对角化等）没有人类数学家检查。形式化**不降低**"定理本身是错的"或"论文证明有根本性漏洞"的风险——它只是把"证明有漏洞"和"定理陈述被弱化"这两类风险与内核验证做了分离。

**【解读】** 综上，本形式化的可保证范围是："**若** `Statement.lean` 忠实于论文、**且**论文的数学正确，**则** 论文的定理成立。"形式化提供的是这个"若"字后面那部分的高置信度，对"若"字前面那两部分不提供任何人类背书。

---

## 疑点、风险、未完成

### "no human mathematician has checked the proof"

**【原话】** 见上节三处引文（README:5、`paper.txt:547-548`、`paper.txt:3588-3589`）。**【解读】** 这句话的含义不是"证明不可信"，而是**验证责任尚未转移**：当前仅有 AI 生成的论文、AI 生成的 Lean 与 AI 判断的陈述忠实性，人类在验证链条上处于缺位状态。**【原话】** README 还标注 "Research artifact. Not maintained and not accepting contributions."（README:7），即官方不承诺维护、也不接受外部审校。

### 70 页、主体证明在附录

**【形式陈述 / 实测】** `paper.txt` 共 3,852 行、70 个 `===== PAGE N =====` 标记（PAGE 1–PAGE 70）。**【原话】** 论文第 1 页："The full proofs are in the associated Lean release and in the appendix"（`paper.txt:59`）；README 亦称"The full proof is its appendix"（README:11）。**【原话】** 论文说明正文与附录的分工：Sections 1–2 是导览（"This section describes the proof informally"，`paper.txt:185-186`），Appendix A–L 是实数情形的完整证明，Appendix M 推广到所有域与 Hamiltonian cycle，Appendix N 推广到近似电路，Appendix O 是 CAT(0) 空间的预备事实，Appendix P 是术语表，Appendix Q 是 Lean 开发说明（**【原话】** `paper.txt:901-904`）。**【解读】** 这意味着正文只提供路线图与结论，真正的证明细节（各条引理的完整推导）全部压在附录，读者若要独立复核，必须逐条对照附录与 Lean 文件；Appendix Q.3 的"文本 vs Lean 差异表"是这一复核的入口，但也说明两者并不逐字一致。

### 已知的经典障碍：论文文本能找到依据的部分

**【原话】** 论文 1.2 节明确讨论了障碍与本文证明的关系：

- **Rank 方法**："Rank methods cannot give strong lower bounds for the rank of tensors [EGOW18, GMOW19]. In the flat case we use, instead of ranks, functionals in a variant of Strassen's asymptotic spectrum [Str88, WZ26], which we call spectral points."（`paper.txt:143-146`）——**本文绕开 rank 方法，改用谱点**。且所用谱点**不显式**，仅由佐恩引理保证存在（**【原话】** `paper.txt:148-150`，对应 **`prop_gauge`**）。
- **代数自然证明（algebraic natural proofs）**：**【原话】** "Algebraically natural proofs [FSV18, GKSS17], the analogue of the natural proofs of Razborov and Rudich [RR97], may be unable to prove superpolynomial lower bounds for general circuits, and there is evidence in both directions [CKRST20, KRST22]."（`paper.txt:150-152`）。**【原话】** "In the contracting case no property of polynomials other than low degree is used, and the argument ends in a diagonalization."（`paper.txt:153-154`）。
- **相对化与代数化（relativization / algebrization）**：**【原话】** "We have not analysed how it relates to relativization and algebrization [BGS75, AW09]."（`paper.txt:154-155`）。**【解读】** 即论文自己**没有**分析其证明与相对化/代数化障碍的关系，这一点是未完成项而非已解决项。
- **几何复杂性理论（GCT）**：**【原话】** "Our proof does not follow this programme, since it uses neither representation theory nor orbit closures (Section 2)"（`paper.txt:126-127`）；但 **【原话】** Theorem 1.4 的推论确实触及该纲领的目标："the permanent is not approximated by determinants of polynomial size, which over C was conjectured by Mulmuley and Sohoni [MS01] in the language of orbit closures"，且这是"the one numbered statement of this paper that is not formalized in Lean"（**【原话】** `paper.txt:128-131`，即 **Remark N.6**，`paper.txt:3462-3466`）。

**【解读】** 除上述论文明确讨论的障碍外，关于"自然证明障碍 / 相对化 / 代数化"在一般意义上是否使本类下界失效，属**报告作者的背景判断**，依据是：论文文本自身只给出上述三条具体陈述，并未宣称已排除这些障碍，且明确承认未分析相对化与代数化。**其余无法从素材中取证的部分，标注为「未核实」。**

### 与 P vs NP 的关系（避免误读）

见「证明思路」末节。**【原话】** 摘要末句与引言末句均强调"does not settle that conjecture"、"the P vs NP problem remains open"（`paper.txt:10-11`、`paper.txt:30-31`）。**【解读】** 必须明确：本文分离的是**代数电路类** VP 与 VNP，不是 Boolean 电路/图灵机类的 P 与 NP；且已知方向是"VP = VNP 蕴含 P/poly = NP/poly"，反向蕴含未知（**【原话】** `paper.txt:28-31`）。因此本文既不能被读作"P ≠ NP 的证明"，也不能被读作对 P vs NP 有任何直接结论。

### 其他未完成 / 未核实项

- **【原话】** `m₀` 不可有效化，`1/3` 指数未声称最优：**【原话】** "The constant m₀ in our theorems is not effective, and we do not claim that the exponent 1/3 is optimal."（`paper.txt:3256`）；要使 `m₀` 有效，需判定处于哪种情形，且收缩情形还需 `μ`、`s` 的具体值（**【原话】** `paper.txt:3256-3262`）。
- **【原话】** 无法判定哪种情形成立，也未证明二者互斥（**【原话】** `paper.txt:277-278`）。
- **【原话】** Appendix Q.3 列出多项文本与 Lean 的差异，包括：Lean 中 `C`、`a`、`α` 为自然数；`perm` 的求和写法与论文不同（经置换逆替换后一致）；Lemma F.3 使用显式数值而非论文中的数字；`_printed` 后缀定理对应论文中的多项式写法；近似情形平坦界的分母为 14 而论文 Proposition E.10 为 16 等（`paper.txt:3688` 起）。**【解读】** 这些差异本身是论文作者主动披露的，读者需注意"形式化成功"不等于"与论文逐字一致"。
- **【原话】** 未形式化的内容包括：Remark N.6、Definition A.1 后的 flattening rank 示例、Theorem D.2 证明后的几个备注、A.5 证明中 `r` 也是极限这一事实、以及门数两种计数法之间的 3 倍因子（**【原话】** Appendix Q "Not in Lean"，`paper.txt:3847-3850`）。
- **【原话】** 论文 1.2 节指出，permanent 的下界对多项式恒等测试的去随机化有后果，但**未展开**："Lower bounds for the permanent have consequences for the derandomization of polynomial identity testing [KI04], but we have not worked out what our bound gives there."（`paper.txt:156-157`）。
- **【形式陈述】** `MainTheorem` 的量词结构使 `m₀` 依赖 `p`；**【解读】** 这意味着"对每个特征 p 分别取 m₀"是定理的固有结构，而非可简化掉的技术细节（见「精确陈述」一节）。

---

## 关键数字清单

以下数字全部来自本地文件或实测统计，未使用外部资料。

| 数字 | 值 | 来源 / 说明 |
| --- | --- | --- |
| `.lean` 文件数 | **324** | 全库实测（修正后；早期残缺快照为 284） |
| `.lean` 总行数 | **72,932** | 全库实测（修正后；早期残缺快照为 63,259） |
| 论文页数 | **70 页** | `paper.txt`，PAGE 1–PAGE 70 标记 |
| 下界指数 | **1/3**（`m^{c·(log₂ m)^{1/3}}`） | `Statement.lean:39`；论文 `paper.txt:6`、`paper.txt:67` |
| 等价指数形式 | **2^{c·(log m)^{4/3}}**（论文写作 `2^Ω((log m)^{4/3})`） | `paper.txt:51`；恒等式见 `Paper/Rate.lean:515-526` |
| 平坦情形显式常数 | **1/1600²** | **【形式陈述】** `Paper/Fields.lean` 中 `thm_allfields` 取 `c = 1 / 1600 ^ 2`；**【原话】** `paper.txt:2019` |
| 平坦情形内部界 | `log L ≥ ℓ k^{3/2}/16`，取 `k = r², ℓ = 100r` 得 `r⁴ = (log m)^{4/3}` | **【原话】** `paper.txt:450`、`paper.txt:452-455` |
| 收缩情形下界 | `2^{c·(log m)²/log log m}`（更强） | **【原话】** `paper.txt:411-412`；**【形式陈述】** `Paper/Fields.lean:57-62`、`Paper/Scales.lean:158` |
| 常数 c 的存在性形式 | `∃ c : ℝ, 0 < c ∧ ...`，且 `∀ p : ℕ, ∃ m₀ : ℕ` | **【形式陈述】** `Statement.lean:44-46`、`Statement.lean:58-60` |
| Lean 版本 / Mathlib commit | **Lean 4.33.1** / `0df444a360eaa60ab8c11dca51a86af692955474` | **【原话】** `paper.txt:553-554`、`paper.txt:3573-3575`；**【形式陈述】** `lakefile.toml` |
| 允许的 axioms | **propext、Classical.choice、Quot.sound** | **【形式陈述】** `comparator.json`、`scripts/PrintAxioms.lean`；**【原话】** README:23、`paper.txt:555` |
| `sorry` 数量 / 位置 | **6 处，全部在 `Challenge.lean`** | 实测 `grep -rn "sorry"`；`Challenge.lean:17-31` |
| `Statement.lean` 行数 | **98** | `Statement.lean` |
| `Challenge.lean` / `Solution.lean` / `Paper.lean` 行数 | **33 / 55 / 29** | 实测 `wc -l` |
| `Statement.lean` 的 import | **仅 `import Mathlib`** | `Statement.lean:6` |
| 主命题数（`Solution.lean` 定理） | **5** | `Solution.lean:26,39,34,47,51` |
| `mainTheorem` 的常数 | **c = 1/1600²**（绝对常数） | **【形式陈述】** `Paper/Fields.lean` 中 `⟨1 / 1600 ^ 2, by norm_num, ...⟩` |
| 目录规模 | `Paper/` 43 文件 17,448 行；`Nc/` 236 文件 46,094 行；`NS1/` 29 文件 7,308 行；`Ov/` 11 文件 1,855 行；根 4 文件 215 行；`scripts/` 1 文件 12 行 | 实测 |
| 未形式化的编号陈述 | **1 条：Remark N.6**（determinantal complexity 推论） | **【原话】** `paper.txt:131`、`paper.txt:3462-3466`；Table 3 标 "not formalized"（`paper.txt:3701`） |
| 全项目规模对照（供总报告） | zeta23 326 / 103,032；3sum-apsp 434 / 102,310；eth 1052 / 152,420；**vp-vnp 324 / 72,932**；lattices 4328 / 894,633；isp-hilbert-spaces 16 / 3,753 | 由 lead 提供的六项目对照（`文件数 / 行数`） |

**【解读】** 在六项目对照中，vp-vnp 的规模（324 / 72,932）处于中等偏小位置，明显小于 `lattices` 与 `eth`，与 `zeta23` 接近；其特殊之处不在规模，而在**验证责任的缺失**（无人类检查、无维护承诺），而非形式化工程量本身。

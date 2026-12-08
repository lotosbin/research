# isp-hilbert-spaces — ℓ² 上不变子空间问题的反例（Lean 4 形式化深研）

**研究对象**：`anthropics/formal-math` 仓库 `isp-hilbert-spaces/` 子目录。论文
《A counterexample to the invariant subspace problem on ℓ²》，作者署名 **Claude, Anthropic**
（`paper.txt` PAGE 1 标题下即 "CLAUDE / ANTHROPIC"），完整 Lean 4 / Mathlib 形式化。

**素材位置**：`assets/anthropic-formal-math/isp-hilbert-spaces/`
（`paper.txt`、`paper.tex`、`paper.pdf`、`README.md`、`DEVIATIONS.md`、`comparator.json`、
`lakefile.toml`、`lake-manifest.json`、`lean-toolchain`、`Challenge.lean`、`Statement.lean`、
`Solution.lean`、`Minimal.lean`、`Minimal/`（11 个文件）、`scripts/PrintAxioms.lean`）。

**标注约定**（全文严格执行）：

- **(a)** = 论文 / README / DEVIATIONS.md 的**原话**（引用给 `paper.txt` 的 PAGE 标记或 `文件:行号`）；
- **(b)** = Lean 文件里的**形式陈述**（给 `文件:行号`，声明名照抄）；
- **(c)** = **我的解读 / 判断**（可能出错，读者应独立复核）。

未在本地文件中核实的信息一律写「未核实」。

---

## 一句话结论

**这是六个项目里规模最小、人工复核成本最低、但数学含量最高的一个**：5 页论文 ↔ 16 个 `.lean`
文件 / 3,753 行 Lean，Lean 内核 + 独立 `nanoda` 内核 + Comparator 三重机器检查覆盖了整条证明链，
连**定理陈述本身**都被单独抽出成一个只 import Mathlib 的 24 行 `Challenge.lean` 交给 Comparator 比对；
论文的数学内容（§2 块、Lemma 3.1、Lemma 3.2 三部分、§4 tower 构造、§5 Fibers/Splitting/Limit）
逐条对应到 Lean 声明，`DEVIATIONS.md` 116 行逐项登记了形式化与论文的全部差异——但这**不是同行评审**，
论文在 Hexagon 上仍是 "link to appear"，README 明写 "Research artifact. Not maintained and not
accepting contributions."，因此总报告应把它写成「机器可验证 + 待独立人工背书」，而不是「已确立的定理」。

---

## 精确陈述（形式化版本）

三个命题全部在 `Statement.lean`（38 行，`import Mathlib`，`namespace Statement`）里。

### `OnL2` —— 论文 Theorem 1.1（(b) `Statement.lean:21-22`）

```lean
def OnL2 : Prop := ∃ T : L2 →L[ℂ] L2, ∀ M : Submodule ℂ L2,
    IsClosed (M : Set L2) → (∀ x ∈ M, T x ∈ M) → M = ⊥ ∨ M = ⊤
```

中文精确重述：**存在**一个有界线性算子 `T : ℓ²(ℕ,ℂ) → ℓ²(ℕ,ℂ)`，使得 ℓ² 的**每一个闭线性子模**
`M`（即闭子空间）在满足「`T` 把 `M` 映进 `M`」（不变性）时，**只能**是 `⊥`（零空间）或 `⊤`（全空间）。
注意陈述只要求 `M` 闭；`M` 非平凡（`M ≠ ⊥` 且 `M ≠ ⊤`）且不变就立即矛盾。

空间本身：**(b)** `abbrev L2 : Type := ↥(lp (fun _ : ℕ => ℂ) 2)`（`Statement.lean:17`）——Mathlib 的
`lp`（2-范数下的平方可和序列），论文里的 `ℓ² = ℓ²(ℕ,ℂ)`（(a) `paper.txt` PAGE 1: "Here ℓ2 = ℓ2(N,C )"）。

### `ISP` —— 不变子空间问题的通常形式（(b) `Statement.lean:27-29`）

```lean
def ISP : Prop := ∀ (H : Type) [NormedAddCommGroup H] [InnerProductSpace ℂ H] [CompleteSpace H]
  [TopologicalSpace.SeparableSpace H], ¬ FiniteDimensional ℂ H → ∀ T : H →L[ℂ] H,
  ∃ M : Submodule ℂ H, IsClosed (M : Set H) ∧ M ≠ ⊥ ∧ M ≠ ⊤ ∧ ∀ x ∈ M, T x ∈ M
```

中文精确重述：**对每一个**复 Hilbert 空间 `H`，只要 `H` 是（i）完备的（`CompleteSpace`）、
（ii）可分的（`TopologicalSpace.SeparableSpace`）、（iii）无限维的（`¬ FiniteDimensional ℂ H`），
则**每一个**有界线性算子 `T : H → H` 都**存在**一个闭子模 `M`，它**同时**是闭的、`M ≠ ⊥`、`M ≠ ⊤`、
且对 `T` 不变。

这三条前提与 (a) `paper.txt` PAGE 1 的定义逐字对应："The invariant subspace problem asks whether every
bounded linear operator on a separable infinite-dimensional complex Hilbert space has a closed invariant
subspace other than `{0}` and the whole space."

### `HilbertSpaceForm` —— 存在形式（(b) `Statement.lean:32-36`）

```lean
def HilbertSpaceForm : Prop :=
    ∃ (H : Type) (_ : NormedAddCommGroup H) (_ : InnerProductSpace ℂ H) (_ : CompleteSpace H),
      TopologicalSpace.SeparableSpace H ∧ ¬ FiniteDimensional ℂ H ∧
      ∃ T : H →L[ℂ] H, ∀ M : Submodule ℂ H,
        IsClosed (M : Set H) → (∀ x ∈ M, T x ∈ M) → M = ⊥ ∨ M = ⊤
```

中文精确重述：**存在某个**完备、可分、无限维的复 Hilbert 空间 `H`，以及 `H` 上的一个有界线性算子 `T`，
使得 `H` 的每个闭不变子模只能是 `⊥` 或 `⊤`。这与 `ISP` 是**量词对偶**关系：`ISP` 是「∀H∀T∃M」，
`HilbertSpaceForm` 是「∃H∃T∀M」，所以 `¬ISP` 在逻辑上**强于** `HilbertSpaceForm`（后者的证明
`IspMinimal.theorem` 只是把 `H` 取成 ℓ² 的特例）。(c) 注意 `ISP` 的量词次序是
「先 `∀H`、带上 `¬FiniteDimensional` 前提，再 `∀T`」，所以 `not_ISP` 的证明必须对**任意** `H`
（包括有限维的）都能从 `ISP` 里取出 `T` 与 `M`，再与 ℓ² 的反例合并。

### `onL2 → not_ISP` 的逻辑（(b) `Solution.lean:22-29`）

```lean
theorem not_ISP : ¬ ISP := by
  intro h
  obtain ⟨T, hT⟩ := IspMinimal.exists_no_invariant_subspace
  have := IspMinimal.ℓ2_separable
  obtain ⟨M, h1, h2, h3, h4⟩ := h L2 IspMinimal.ℓ2_not_finiteDimensional T
  rcases hT M h1 h4 with h | h
  · exact h2 h
  · exact h3 h
```

**(c) 逻辑链条**：

1. `ISP` 成立 ⇒ 对 `H := L2`（`L2` 的 `NormedAddCommGroup`/`InnerProductSpace ℂ`/`CompleteSpace` 实例
   由 Mathlib 提供，`ℓ2_separable` 与 `ℓ2_not_finiteDimensional` 由 `Minimal/Main.lean:45-66` 现证：
   可分性用 `lp.single` 张成的稠密子空间，不可分性用无限标准正交系）以及 `¬FiniteDimensional ℂ L2`，
   `ISP` 断言**存在**闭不变子模 `M`，且 `M ≠ ⊥`、`M ≠ ⊤`。
2. 而 `onL2` 断言：ℓ² 上**这个** `T` 的**每一个**闭不变子模都 `= ⊥` 或 `= ⊤`。把 `M` 喂进去，
   得到 `M = ⊥ ∨ M = ⊤`。
3. 两个断言对同一个 `M` 冲突：`h2 : M ≠ ⊥` 与 `h3 : M ≠ ⊤` 分别否掉两个分支。
4. 故 `ISP` 为假，即 `¬ ISP`。

**(c) 为什么「ℓ² 上的反例」就足以否定 ISP**：因为 `ISP` 的全称量词覆盖**所有**可分无限维复
Hilbert 空间，而 ℓ²(ℕ,ℂ) 就是这样一个空间——它同时满足完备、可分、无限维。(c) 更强的一点：
即使 ISP 只被表述成「存在某个 H、某个 T 有非平凡闭不变子空间」（即 `HilbertSpaceForm` 的否定），
ℓ² 的反例也同样够用。**唯一**需要 ℓ² 特殊性的地方是 `ISP` 要求 `H` 是**复**的（复结构在
`InnerProductSpace ℂ H` 里）、**可分**的（`ℓ2_separable`）、**无限维**的（`ℓ2_not_finiteDimensional`），
这三条在 `Minimal/Main.lean:45-66` 里现证，代价只有 22 行。

三条定理与 `Challenge.lean` 的对应（(b) `Challenge.lean:15-22`，全部 `:= by sorry`）：

```lean
theorem onL2 : OnL2 := by sorry
theorem not_ISP : ¬ ISP := by sorry
theorem hilbert_space_form : HilbertSpaceForm := by sorry
```

**(c)** `Challenge.lean` 的 docstring 说明了它的角色：(a) "What is claimed: the theorems of
Solution.lean, with sorry in place of their proofs, for the tool Comparator. This file imports
Statement.lean alone, and that file imports Mathlib alone. Nothing imports this file."
——「可信陈述」与「可信证明」被物理隔离：Comparator 比较的是 `Challenge.lean` 的 `sorry` 陈述与
`Solution.lean` 的真实证明是否**同一陈述**，而不是比较两个文件名的相似度。

---

## 证明思路（分步）

论文只有 5 页，整个证明是四层结构：(c) **§2 建立代数装置 → §3 给出「一步放大」的引理
（Lemma 3.1 + 3.2） → §4 把「一步」迭代成无穷塔并取极限 → §5 假设存在不变子空间、用
Fibers/Splitting/Limit 三步导出矛盾**。以下每步给出 (a) 论文原话、(b) Lean 对应、(c) 解读。

### 1. Block：有限维幂零算子带循环向量（§2，paper.txt PAGE 2）

**(a) 原文**："A block `(K, t)` is a Hilbert space `K` of dimension `d ≥ 1` with `t ∈ B(K)`,
`t^d = 0`, and a cyclic vector `e` (so `e, te, ..., t^{d−1}e` is a basis, not necessarily orthogonal).
Then `ran t^k = span{t^j e : j ≥ k}` has dimension `d−k` and equals `ker t^{d−k}` (it lies in it,
and both have dimension `d−k`). Every `v ≠ 0` is `t^k p(t)e` with `p(0) ≠ 0`; `p(t) = p(0)(1 − Y)`
with `Y ∈ tC[t]` nilpotent, so `p(t)` is invertible in `C[t]`. Hence `v ∈ ran t^m` iff `m ≤ k`, and
`C[t]v = ran t^k`. **(B)**"

**(c) 为什么 rank t^k = d−k**：`{e, te, ..., t^{d−1}e}` 是基，`ran t^k = span{t^j e : j ≥ k}` 显然含
`d−k` 个基向量且落在 `ker t^{d−k}` 里，而 `ker t^{d−k}` 也有 `d−k` 维，所以相等。(c) 事实 (B) 是
后面 Reach 的全部动力：**在块的内部**，任何非零向量 `v` 的多项式轨道 `C[t]v` 恰好是一个幂次范围
`ran t^k`——这既给出上界（`C[t]v` 不会超出某个 `ran t^k`），也给出下界（`C[t]v ⊇ ran t^k`，
因为 `p(t)` 可逆）。**关键点是 (B) 的下界方向**：它保证「用多项式作用」可以把任意向量「拉回来」到
某个幂次范围里。

**(b) Lean 形式**：`IsBlock` 被表述为**循环向量的湮灭理想**：

```lean
def IsBlock (t : K →L[ℂ] K) (d : ℕ) : Prop :=
  ∃ x0 : K, (∀ ξ : K, ∃ f : ℂ[X], aeval t f x0 = ξ) ∧
    ∀ f : ℂ[X], aeval t f x0 = 0 ↔ X ^ d ∣ f
```
（`Minimal/Blocks.lean:42-44`）。由它**导出**：`IsBlock.pow_eq_zero : t^d = 0`（`Blocks.lean:382`）、
`IsBlock.finrank_eq : finrank ℂ K = d`（`Blocks.lean:400`）。(b) 论文 (B) 的两个事实
（`ran t^k = ker t^{d−k}` 与 `C[t]v = ran t^k`）**没有**被单独陈述；形式化只保留了证明真正用到的
消费形式 `IsBlock.reach`（`Blocks.lean:445-448`）：

```lean
theorem IsBlock.reach {T : K →L[ℂ] K} {Q : ℕ} (h : IsBlock T Q) (k : ℕ) (hk : 2 * k + 1 ≤ Q)
    (ξ v : K) (hξ : ∀ w : K, (T ^ k) w ≠ ξ) (hv : (T ^ k) v = 0) :
    ∃ S ∈ Alg2 T, S ξ = v
```

(c) 解读：`reach` 的意思是「若 `ξ` 不在 `ran T^k` 里（即 `T^k` 的像不含 `ξ`）、且 `T^k v = 0`、
且 `2k+1 ≤ dim`，则存在 `T²C[T]` 中的算子 `S` 把 `ξ` 送到 `v`」。这正是论文 §3 Lemma 3.2(b) 里
「由 (B) 得 `I(S)v = S²C[S]v = ran S^{k+2} ⊇ ran S^{Q−k} = ker S^k`」的**结论**，
而中间的推导是证明内容，不是被检验的对象。

### 2. `I₁(t)`、`L(t)` 与估计 (1)（§2）

**(a) 原文**（PAGE 2）："Let `I(t) = t²C[t]` and `I₁(t) = {A ∈ I(t) : ‖A‖ ≤ 1}`. As `t², ..., t^{d−1}`
are independent (apply them to `e`), each `A ∈ I(t)` is uniquely `p_A(t)t²` with `p_A = Σ_{i<d−2} c_i z^i`,
and `A ↦ Σ(i+1)|c_i|` is a norm on the finite-dimensional space `I(t)`; let `L(t)` be the larger of `1`
and its maximum on the compact set `I₁(t)`. For contractions `X, Y` on the same space,
`X^k − Y^k = Σ_{i<k} X^i(X−Y)Y^{k−1−i}` gives `‖X^k − Y^k‖ ≤ k‖X−Y‖`; summing over the terms of
`p_A` (and using `i + 2 ≤ 2(i + 1)`), for `A ∈ I₁(t)` and `L = L(t)`:
`‖p_A(X)‖ ≤ L`, `‖p_A(X) − p_A(Y)‖ ≤ L‖X−Y‖`, `‖p_A(X)X² − p_A(Y)Y²‖ ≤ 2L‖X−Y‖`. **(1)**"

**(c) 这三条估计的作用**：它们是「**小扰动下多项式算子也小扰动**」的定量版本。
`I₁(t)` 是「允许的多项式算子」的单位球：任何 `t²` 的多项式、且范数 ≤ 1。第一条说
`p_A(X)` 本身有界；第二、三条说当 `X` 与 `Y` 相差 `‖X−Y‖` 时，`p_A(X)` 与 `p_A(Y)`（以及
`p_A(X)X²` 与 `p_A(Y)Y²`）相差 `O(L‖X−Y‖)`。(c) 这是整个证明的「 Lipschitz 预算」：
后面 tower 每抬一层，误差只放大一个 `L` 倍，而 `L` 被 `γ_{n+1} = 24 L_n τ_{n+1}` 精确计入。

**(b) Lean 形式**：

- `Alg2 t = {A | ∃ f : ℂ[X], A = aeval t (X ^ 2 * f)}`（`Blocks.lean:47-48`）= 论文的 `t²C[t]`；
- `I1 t = {A | A ∈ Alg2 t ∧ ‖A‖ ≤ 1}`（`Blocks.lean:51`）；
- 权重：`l1 p = Σ|c_i|`（`Blocks.lean:54`）、`ell p = Σ i|c_i|`（`Blocks.lean:57`），
  论文的 `Σ(i+1)|c_i|` = `l1 p + ell p`；
- `CoeffBound t L`（`Blocks.lean:61-62`）：`1 ≤ L ∧ ∀ A ∈ I1 t, ∃ p, A = aeval t (X^2 * p) ∧ l1 p + ell p ≤ L`；
- `Lconst t`（`Blocks.lean:342`）= `Classical.choose (exists_coeffBound t)`，`one_le_Lconst : 1 ≤ Lconst t`（`Blocks.lean:347`）；
- 估计 (1) 三条：`norm_aeval_le_of_coeff`（`Blocks.lean:259`）、`norm_aeval_sub_le_of_coeff`（`Blocks.lean:264`）、
  `norm_aeval_X2_sub_le_of_coeff`（`Blocks.lean:270`）；
- 额外一条（论文 §5 Limit 步用到的「(1) + (4) ⇒ ‖q(T) − Â‖ ≤ 4L_Nτ_{N+1}」的骨架）：
  `norm_aeval_intertwine`（`Blocks.lean:237`），即 `‖p(A)W − W p(B)‖ ≤ ell p · ‖AW − WB‖`。

**(c) 解读 `Lconst` 与论文 `L(t)` 的差别**：`L(t)` 是「`I₁(t)` 上权重函数的最大值与 1 的较大者」；
`Lconst t` 是 `exists_coeffBound` 的一个**见证**（由 `Classical.choose` 从基础库 `exists_bound_submodule`
的紧致性论证取得），(a) DEVIATIONS.md R7 明确说 "`Lconst t` is some bound ≥ 1, **in fact ≥ the paper's
L(t)**"。(c) 也就是说 Lean 里的常数只会更**大**，而所有用到 `L` 的地方都是「误差 ≤ 某量」的**上界**，
更大的 `L` 让误差上界更松——但 `L` 同时出现在 `γ_{n+1} = 24 L_n τ_{n+1}` 与 `τ_{n+1}` 的选取里，
更大的 `L` 会迫使 `τ_{n+1}` 更小、塔长得更慢。**结论不变**。(c) 另一处差别：
论文断言 `p_A` 的**唯一性**与 `deg p_A < d−2`，`CoeffBound` 两者都没断言（(a) DEVIATIONS F4）；
这不影响任何估计，因为估计只用 `Σ(i+1)|c_i| ≤ L` 这一条。

### 3. Lemma 3.1（乘子）：如何造出「几乎可交换」的 `u` 序列

**(a) 原文**（PAGE 2）："**Lemma 3.1 (multipliers).** For `d ≥ 1` and `τ ∈ (0, 1]` there are `D ≥ 2d + 1`
and complex `u_0 = −1`, `u_{D−1} = 1`, `|u_j| ≤ τ` otherwise, with `∏_j(1 − u_j z) ≡ 1 (mod z^d)`.
Proof. Fix an integer `ν ≥ dτ^{−d}`. The series `(1−w)^{−1/ν} = Σ_k h_k w^k` satisfies
`(1−w)(Σ_k h_k w^k)^ν = 1`, `h_0 = 1` and `0 < h_k = (1/ν)∏_{j=1}^{k−1}(j + 1/ν)/k! ≤ 1/ν` for `k ≥ 1`.
So the truncation `g = Σ_{m<d} c_m z^m` of `Σ_k h_k z^{2k}` has `c_0 = 1`, `|c_m| ≤ 1/ν` for `m ≥ 1`, and
`(1 − z²)g^ν ≡ 1 (mod z^d)`. Write `g = ∏_{i=1}^{d−1}(1 − λ_i z)` (the non-zero `λ_i` are the reciprocals
of the roots of `g`, with multiplicity). If `|λ_i| > τ`, then `g(1/λ_i) = 0` gives
`1 ≤ Σ_{1≤m<d}|c_m||λ_i|^{−m} < dτ^{−d}/ν ≤ 1`, a contradiction; so `|λ_i| ≤ τ`.
Take `u_0 = −1`, then `ν` copies of each `λ_i`, then `2d − 1` zeros, then `u_{D−1} = 1`: the product is
`(1 − z²)g^ν`, and `D = ν(d−1) + 2d + 1`. □"

**(c) 这条引理为什么是整个构造的钥匙**：后一步要构造一个新算子 `y`，它在第 `j` 个「槽」（slot）里
是 `u_j t` 加上一个来自槽 `j−1` 的小移位。要让 `y` 与 `x = t ⊗ 1` **可交换**、要让
`∏(y − u_i x) = 0`、要让 `y^D = 0`，就需要 `∏_j(1 − u_j z) ≡ 1 (mod z^d)`：即 `y` 的「特征多项式」
在 `z^d` 意义下是 `1`，使得 `y − u_i x` 这族算子形成一条「上升链」。而 `u_0 = −1`、`u_{D−1} = 1`
是**边界条件**：它们保证 `y` 在首尾两个槽上分别带 `−t` 和 `+t`，从而 `y` 能把「槽 0 的信息」
传到「槽 D−1 的信息」（这正是 Reach 要用的方向）；`|u_j| ≤ τ` 保证 `y` 仍然是「小」的（`‖y‖ ≤ 2`）。
`τ` 越小 → `ν` 越大 → `D` 越大 → 塔的每层膨胀越快，但误差越小。

**(b) Lean 形式**（`Minimal/Lemma1.lean:297-300`）：

```lean
theorem exists_multipliers (q : ℕ) (r : ℝ) (hr : 0 < r) :
    ∃ d : ℕ, 2 * q ≤ d ∧ 1 ≤ d ∧ ∃ u : Fin (d + 1) → ℂ, u 0 = -1 ∧ u (Fin.last d) = 1 ∧
      (∀ t, t ≠ 0 → t ≠ Fin.last d → ‖u t‖ ≤ r) ∧
      (X : ℂ[X]) ^ q ∣ (∏ t, (1 - C (u t) * X)) - 1
```

**(c) 索引对照**（(a) DEVIATIONS.md R1 / 文件头）：Lean 的 `q` = 论文的 `d`；Lean 的 `d` = 论文的 `D − 1`；
Lean 的 `r` = 论文的 `τ`。`2*q ≤ d` 即 `D ≥ 2d+1`；`X^q ∣ (∏(1 − u_t X)) − 1` 就是论文的
`∏_j(1 − u_j z) ≡ 1 (mod z^d)`。(b) 实现用 Mathlib 的
`PowerSeries.binomialSeries ℂ (−1/ν)`（(a) DEVIATIONS R1: "as Mathlib's `PowerSeries.binomialSeries ℂ (−1/ν)`"），
截断 `G` 后取 `g(z) = G(−z²)`，再在 ℂ 上分解为 `∏(1 − ρ⁻¹ z)`。

**(c) 与论文的三处偏差**（(a) DEVIATIONS.md R1，逐条）：

1. **界更紧**：论文用 `dτ^{−d}/ν`，Lean 用 `N'·τ^{−2N'}/ν`，其中 `N' = ⌊(d−1)/2⌋` 是 `g` 的
   非恒定项个数（因为 `g` 只含偶次幂）。⇒ **`ν` 的门槛是 `N'τ^{−2N'}` 而不是论文的 `dτ^{−d}`**。
2. **因此 `D` 不同**：Lean 只保留非零的 `λ_i`，得到的 `D` **不是**论文的 `ν(d−1) + 2d + 1`。
   (c) 但 `D` 不进入任何陈述——`exists_multipliers` 只承诺 `2q ≤ d`（即 `D ≥ 2d+1`），而 `D ≥ 2d+1`
   才是后续（`Q = dD ≥ d(2d+1) ≥ 2d²+d`）真正用到的。
3. **τ 的范围**：论文假设 `τ ∈ (0,1]`，Lean 允许任意 `r > 0`，实现里用 `τ = min r 1` 跑（`Lemma1.lean:302-303`）；
   另 `d = 0` 被允许且平凡（(a) DEVIATIONS R1 最后一句）。

(c) 判断：**这三条都不改变结论**。第 1、2 条只影响 `D` 的具体大小，而下游只用 `D ≥ 2d+1`；
第 3 条只是把论文的前置条件显式化，且 `min r 1` 只会让 `u` 更小 ⇒ 结论更弱但仍成立。

### 4. Lemma 3.2(a)：把 `K_n` 放大成 `K_n^D`（论文 §3 PAGE 2–3）

**(a) 原文**（PAGE 2）："Take `D ≥ 2d+1 ≥ 3` and `u_j` from Lemma 3.1, `Q = dD`, `x = t ⊗ 1` and
`(yv)_j = u_j t v_j + τ v_{j−1}` (`v_{−1} = 0`). Both `xy` and `yx` send `v` to `(u_j t²v_j + τtv_{j−1})_j`,
so they commute; `x^d = 0`, `‖x‖ ≤ 1`, and `‖y‖ ≤ max_j|u_j|‖t‖ + τ ≤ 2`. `y^D = 0`."
然后（PAGE 2–3）："`y − u_i x` maps `F_i = {v : v_j = 0 for j < i}` into `F_{i+1}`; the factors commute,
so `∏_i(y − u_i x) = 0`. Expanding, this product is `Σ_k f_k x^k y^{D−k}` where `Σ_k f_k z^k = ∏_j(1 − u_j z)`,
which equals `y^D` by Lemma 3.1 and `x^d = 0`."

**(c) 解读**：把一个块 `K` 复制成 `D` 份正交和 `K^D`（`Pw d K`，Lean 的 `D = d+1`），在每份里放
`x = t ⊗ 1`（在每份里都作用 `t`），再叠一个「把第 `j−1` 份的信息以权重 `τ` 挪到第 `j` 份」的
小移位，得到 `y`。`y` 的移位项把**槽 0 与槽 D−1 联系起来**（虽然只有一步，但配合 `u_j` 的
`−1`/`+1` 边界，使得 `y^d` 的第 0 个槽与第 `D−1` 个槽分别携带 `−t` 与 `+t`）。
`∏(y − u_i x) = 0` 是「链式上移」：每个因子把「最低非零槽」往右推一格，于是乘积为零。

**(a) 构造 `S`（PAGE 3）**："Put `g_ij = x^i y^j[e]_0` (`= 0` if `i ≥ d` or `j ≥ D`). Their span is invariant
under `x, y`, contains slot 0 (the `[t^i e]_0`), and with slot `j < D−1` contains `(y − u_j x)[b]_j = τ[b]_{j+1}`;
so the `Q` vectors `g_ij`, `i < d, j < D`, are a basis. Let `R g_{d−1,j} = g_{0,j+1}` and `R g_ij = 0` for
`i < d−1`. The `g_ij` and `R` are defined without reference to `ε`, so we may now choose `ε > 0` with
`ε‖R‖ ≤ τ`; put `S = x + εR`. Then `S g_ij = g_{i+1,j}` for `i < d−1` and `S g_{d−1,j} = ε g_{0,j+1}`
(as `x g_{d−1,j} = 0`), so by induction `S^{i+dj}[e]_0 = ε^j g_ij` for `0 ≤ i < d, i + dj ≤ Q`.
Hence `S^Q` kills every `S^m[e]_0`, so `S^Q = 0` and `(K^D, S)` is a block with cyclic vector `[e]_0`;
and `S^d g_ij = ε g_{i,j+1} = ε y g_ij` (both sides vanish for `j = D−1`), i.e. **`S^d = εy`**."

**(c) 解读 `S` 的设计**：这是整个证明里最精细的一步。`R` 被定义为「把 `g_{d−1,j}` 送到 `g_{0,j+1}`、
其余 `g_ij` 送到 0」，于是 `S = x + εR` 的幂作用有漂亮的闭式 `S^{i+dj}[e]_0 = ε^j g_ij`：
每 `d` 步，`g_ij` 就「升一级」并带上 `ε` 的因子。关键后果是
**`S^d = εy ≠ 0` 但 `S^Q = 0`**：(c) 换句话说，`S` 并不是幂零算子「加了个小扰动」那么简单——
它的 `d` 次幂是一个**非零**算子 `εy`，而 `y` 本身有移位项，所以 `S` 的幂零指数恰好是 `Q = dD`，
但 `S^d` 却不消失。(c) 这正是「每个块内部都不平凡」的技术来源：块内部的 `ran S^k` 是一条**真链**
（`S^d ≠ 0` 让链不会在第 `d` 步断开），从而单靠块结构无法找到非平凡不变子空间。

**(a) (a) 的结论**："(a) `‖S − x‖ = ε‖R‖ ≤ τ` and `‖S‖ ≤ ‖t‖ + τ ≤ 1`."

**(b) Lean 形式**（`Minimal/Lemma2Setup.lean`）：

- `yOp T u η`（`Lemma2Setup.lean:61-62`）= `yDiag T u + η • shift d K`，即论文的
  `(yv)_j = u_j t v_j + η v_{j−1}`（Lean 里用一般复权重 `η`，`lemma2` 最后取 `η = τ`；
  (a) DEVIATIONS R4: "The algebra is done with a general complex shift weight `η`, `‖η‖ ≤ τ`, in place of
  the paper's `η = τ`, and `lemma2` sets `η = τ`."）；
- `yOp_commute`（`:143`）= 论文的 `xy = yx`；
- `homogenise`（`:117`）+ `yOp_pow_eq_zero`（`:180`）= 论文的 `∏(y − u_i x) = 0` 与 `y^D = 0`；
- `span_lift_yOp`（`:276`）= 论文的「`g_ij` 构成基」；
- `exists_chain`（`:330`）= 论文的 `R` 的定义与 `S^{i+dj}[e]_0 = ε^j g_ij`；
- `exists_S`（`:427-430`）：

```lean
theorem exists_S (T : K →L[ℂ] K) (q : ℕ) (hT : IsBlock T q) (hq : 1 ≤ q)
    (u : Fin (d + 1) → ℂ) (hu : (X : ℂ[X]) ^ q ∣ (∏ t, (1 - C (u t) * X)) - 1) (η : ℂ) (hη : η ≠ 0) :
    ∃ R : Pw d K →L[ℂ] Pw d K, ∀ ε : ℂ, ε ≠ 0 →
      IsBlock (lift d T + ε • R) (q * (d + 1)) ∧ (lift d T + ε • R) ^ q = ε • yOp T u η
```

(c) 注意 Lean 保留了论文的一处**内部步骤**作为陈述（`S^q = εy`），而 `S^{i+dj}[e]_0 = ε^j g_ij`
被降格为证明内部的引理（(a) DEVIATIONS R2: "the paper's `S^{i+dj}[e]_0 = ε^j g_ij` is the internal step
(h2/h3 in the proof) by which cyclicity is shown, **not a stated conclusion**"）。

### 5. Lemma 3.2(b)「Reach」：块内部能「区分任意两个向量」

**(a) 原文**（PAGE 2）：

> (b) **Reach.** If `‖v‖, ‖w‖ ≤ 2` and `‖V⁻v‖, ‖V⁺w‖ ≥ 1/2`, some `A ∈ I₁(S)` has `Re⟨Av, w⟩ ≥ µ`.

证明（PAGE 3）："`S^d = εy`... As `(yη)_0 = −tη_0` and `t^d = 0`, vectors in `ran S^{d²}` vanish in slot 0.
As `y[b]_{D−1} = [tb]_{D−1}`, slot `D−1` lies in `ker S^{d²} = ran S^{Q−d²}`. For `v, w` as in (b),
`v_0 ≠ 0` and `w_{D−1} ≠ 0`. By (B) for the block `(K^D, S)` (as `v ∉ ran S^{d²}`), `I(S)v = S²C[S]v = ran S^{k+2}`
with `k < d²`, which contains `ran S^{d²+1} ⊇ ran S^{Q−d²}` because `Q − d² ≥ d² + d`. So some
`A_0 ∈ I(S)` has `A_0 v = [w_{D−1}]_{D−1}`, and `⟨A_0 v, w⟩ = ‖w_{D−1}‖² > 0`, so `A_0 ≠ 0` and
`A_0/‖A_0‖ ∈ I₁(S)`. Thus `φ(v, w) = max_{A∈I₁(S)} Re⟨Av, w⟩` is positive on the set of pairs in (b).
It is continuous, as `|φ(v,w) − φ(v′,w′)| ≤ ‖v−v′‖‖w‖ + ‖v′‖‖w−w′‖`, and that set is compact and
non-empty (it contains `v = w = ([b]_0 + [b]_{D−1})/√2`, `‖b‖ = 1`); let `µ` be the minimum of `φ` on it."

**(c) 解读 Reach 的机制**：(c) `ran S^{d²}` 里的向量在槽 0 上为零（因为 `S^d = εy` 而 `(yη)_0 = −tη_0`，
而 `t^d = 0`），所以若 `v_0 ≠ 0` 则 `v ∉ ran S^{d²}`；由事实 (B)，`S²C[S]v = ran S^{k+2}`（`k < d²`），
于是它**包含** `ran S^{Q−d²} = ker S^{d²}`，而 `ker S^{d²}` 里的向量在槽 `D−1` 上是 `[tb]_{D−1}` 型的——
所以可以专门造一个 `A_0` 把 `v` 送到槽 `D−1` 的 `[w_{D−1}]_{D−1}` 上，`⟨A_0 v, w⟩ = ‖w_{D−1}‖² > 0`。
(c) 一句话：**Reach 说「只要 `v` 在「低槽端」、`w` 在「高端」，就能用一个允许的多项式算子把 `v` 变成
`w` 的某个正交投影，从而产生一个正的内积」**。这是整个反例的发动机——因为在 §5 里，
任何假设存在的不变子空间 `M` 都会被用来构造这样的「正内积」，而正内积与不变性矛盾。
`µ` 是「区分能力」的**统一下界**；`φ` 的最小值保证了它对所有满足条件的 `(v,w)` 一致有效。

**(b) Lean 形式**：`Minimal/Lemma2Reach.lean`（133 行）：

- `qual_reach`（`:42`）= 论文的「代数部分」：`V⁻ξ ≠ 0 ∧ V⁺η ≠ 0 ⇒ ∃ S ∈ Alg2 T, ⟪η, Sξ⟫ ≠ 0`。
  (a) DEVIATIONS R3: "it applies `IsBlock.reach` with `k = d²`, whose hypothesis `2d² + 1 ≤ Q` it derives
  from `D ≥ 2d + 1` (the paper uses `Q − d² ≥ d² + d`; both follow from `D ≥ 2d + 1, Q = dD`)"。
- `reach_of_qual`（`:86-91`）= 论文的「紧致性部分」：

```lean
theorem reach_of_qual ... (h : ∀ ξ η : E, Pm ξ ≠ 0 → Pp η ≠ 0 → ∃ S ∈ Alg2 T, ⟪η, S ξ⟫_ℂ ≠ 0) :
    ∃ μ : ℝ, 0 < μ ∧ ∀ ξ η : E, ‖ξ‖ ≤ 2 → ‖η‖ ≤ 2 → 1 / 2 ≤ ‖Pm ξ‖ → 1 / 2 ≤ ‖Pp η‖ →
      ∃ S ∈ I1 T, μ ≤ (⟪η, S ξ⟫_ℂ).re
```

**(c) 与论文的差异（(a) DEVIATIONS R3）**：论文用「连续函数 `φ(v,w) = max_{A∈I₁(S)} Re⟨Av,w⟩` 在紧集上取
最小值」；Lean **不引入** `φ`，而是构造递增的开集
`U_n = {(v,w) : ∃ A ∈ I₁(S), Re⟨Av,w⟩ > 1/(n+1)}`（`Lemma2Reach.lean:100-101`），
用 `elim_directed_cover`（`:125`）取一个有限的覆盖，取 `µ = 1/(n+1)`。
另外 Lean 在代数部分先得到 `⟨ζ, Aξ⟩ ≠ 0` 再用 `rescale_phase` 旋转相位成正值
（(a) DEVIATIONS R7: "the Lean first gets `⟨A₀v, w⟩ ≠ 0` and rotates the phase (`rescale_phase`) where the
paper has a positive value directly"）。

**(c) 判断：不影响结论。** 论文的 `µ` 是 `φ` 在紧集上的最小值（存在且 `> 0`），Lean 的 `µ = 1/(n+1)`
只是**更小**但同样 `> 0` 的统一下界。**唯一需要注意的是 `µ` 越小，后续的 `γ_{n+1} ≤ 2^{−n−3}µ_n`
会迫使 `τ_{n+1}` 更小**——但这只让塔长得更慢，不影响任何不等式的成立。

### 6. Lemma 3.2(c)「Split」：把块内的算子「抬」到块外的算子

**(a) 原文**（PAGE 2）："(c) **Split.** For `A_± ∈ I₁(t)` some `G ∈ I₁(S)` has
`‖G − A₋ ⊕ 0 ⊕ ⋯ ⊕ 0 ⊕ A₊‖ ≤ 24Lτ`."

证明（PAGE 3）："Let `σ = E₊ − E₋` and `Z = xσ`. As `σ` commutes with `x` and `σ² ± σ = 2E±`,
`Z² ± xZ = 2x²E±`. As `y − Z` is `v ↦ (0, u_1tv_1, ..., u_{D−2}tv_{D−2}, 0) + τ(0, v_0, ..., v_{D−2})`,
`‖y − Z‖ ≤ 2τ`. So `‖y² − Z²‖ = ‖y(y−Z) + (y−Z)Z‖ ≤ 6τ`, `‖Sy − xZ‖ = ‖S(y−Z) + (S−x)Z‖ ≤ 3τ`,
and `W± = ½(y² ± Sy)` has `‖W± − x²E±‖ ≤ 9τ/2`, with `W± = ½(ε^{−2}S^{2d} ± ε^{−1}S^{d+1}) ∈ I(S)`.
For `A± ∈ I₁(t)` with `p± = p_{A±}`, put `G₀ = Σ± p±(S)W± ∈ I(S)` and
`C = Σ± p±(x)x²E± = A₋ ⊕ 0 ⊕ ⋯ ⊕ 0 ⊕ A₊`. Then
`G₀ − C = Σ±[p±(S)(W± − x²E±) + (p±(S) − p±(x))x²E±]`, so (1) for the contractions `S, x` gives
`‖G₀ − C‖ ≤ 2(9/2 + 1)Lτ ≤ β := 12Lτ`. As `‖C‖ ≤ 1`, `G = G₀/(1 + β) ∈ I₁(S)` and `‖G − C‖ ≤ β‖G‖ + β ≤ 24Lτ`. □"

**(c) 解读 Split 的机制**：(c) `Z = xσ` 是「把 `x` 只保留在首尾两个槽」的算子，于是 `y − Z` 只剩
中间的槽和移位项，**很小**（`≤ 2τ`）。用 `y² ± Sy` 构造 `W±`，使得 `W± ≈ x²E±`（误差 `≤ 9τ/2`），
即 `W±` 近似「只在端点槽上作用 `x²` 的算子」。于是 `p±(S)W±` 近似 `p±(x)x²E± = A± ⊕ 0 ⊕ ⋯ ⊕ 0`。
**这正是「Split」这个名字的含义**：把一个作用在单个块上的算子 `A₋`（或 `A₊`）**劈开**成
「只占首槽 / 只占尾槽」的算子，误差 `24Lτ`。(c) 在 §5 里，Split 的作用是**逐层抬升**：
Fibers 在第 `n` 层造出的 `A_s`，要靠 Split 一层层往上搬到第 `N` 层，每层代价 `γ`。

**(b) Lean 形式**（`Minimal/Lemma2Split.lean`，382 行）：

- `sigma`（`:103`）、`Zop`（`:106`，= `xσ`）、`Wop`（`:113`）、`x2E`（`:109`）；
- `Z_sq_add_smul_xZ`（`:161`）= 论文的 `Z² ± xZ = 2x²E±`；
- `norm_y_sub_Z_le`（`:203`）= 论文的 `‖y − Z‖ ≤ 2τ`；`norm_yOp_le_two`（`:192`）= 论文的 `‖y‖ ≤ 2`；
- `Wop_mem`（`:230`）= 论文的 `W± = ½(ε^{−2}S^{2d} ± ε^{−1}S^{d+1}) ∈ I(S)`；
- `norm_W_sub_le`（`:251`）= 论文的 `‖W± − x²E±‖ ≤ 9τ/2`；
- `split`（`:310-317`）：

```lean
theorem split (hd : 1 ≤ d) (t : K →L[ℂ] K) (ht : ‖t‖ ≤ 1) (u : Fin (d + 1) → ℂ)
    (hu0 : u 0 = -1) (hul : u (Fin.last d) = 1) (τ : ℝ) (hτ1 : τ ≤ 1)
    (hu : ∀ j, j ≠ 0 → j ≠ Fin.last d → ‖u j‖ ≤ τ) (η : ℂ) (hη : ‖η‖ ≤ τ)
    (S : Pw d K →L[ℂ] Pw d K) (hS : ‖S - lift d t‖ ≤ τ) (hS1 : ‖S‖ ≤ 1)
    {q : ℕ} (hq : 1 ≤ q) {ε : ℂ} (hε : ε ≠ 0) (hpow : S ^ q = ε • yOp t u η)
    (L : ℝ) (hL : CoeffBound t L) (Ap Am : K →L[ℂ] K) (hAp : Ap ∈ I1 t) (hAm : Am ∈ I1 t) :
    ∃ G ∈ I1 S, ‖G - sepOp d Ap Am‖ ≤ 24 * L * τ
```

**(c) 注意 `sepOp d Ap Am` 的参数顺序是「先 + 后 −」**（(a) DEVIATIONS.md 开头：「`A₋ ⊕ 0 ⊕ ⋯ ⊕ 0 ⊕ A₊`
is `sepOp d A₊ A₋`」），而论文写的是 `A₋ ⊕ 0 ⊕ ⋯ ⊕ 0 ⊕ A₊`（(a) `paper.txt` PAGE 2）。
(c) 这是**命名约定**而非数学差异：`sepOp` 的定义是 `coord (fun j => if j = Fin.last d then Ap else if j = 0 then Am else 0)`
（`Minimal/Slots.lean:92`），(c) 语义完全对应论文的 `A₋ ⊕ 0 ⊕ ⋯ ⊕ 0 ⊕ A₊`。

**(c) 判断：Lemma 3.2 的常数与论文完全一致**——(a) DEVIATIONS R4 明确说 "follows the paper, constants
included (`‖y − Z‖ ≤ 2τ`, `‖y‖ ≤ 2`, `Z² ± xZ = 2x²E±`, `W± ∈ S²ℂ[S]` from `S^d = εy`,
`‖W± − x²E±‖ ≤ ½(6τ + 3τ)`, `‖G₀ − C‖ ≤ 2(9/2 + 1)Lτ ≤ β = 12Lτ`, `G = G₀/(1 + β)`, `‖G − C‖ ≤ 24Lτ`)"。
**这是形式化最可信的部分之一**：`24` 这个决定全局误差预算的常数被逐项核对过。

**(b) Lemma 3.2 的组装**（`Minimal/Lemma2.lean:45-57`）：

```lean
theorem lemma2 {K : Type} [NormedAddCommGroup K] [InnerProductSpace ℂ K] [FiniteDimensional ℂ K]
    (t : K →L[ℂ] K) (q : ℕ) (ht : IsBlock t q) (hq : 1 ≤ q) (τ : ℝ) (hτ : 0 < τ)
    (hn : ‖t‖ + τ ≤ 1) :
    ∃ d : ℕ, 2 ≤ d ∧ ∃ (S : Pw d K →L[ℂ] Pw d K) (μ : ℝ), 0 < μ ∧
      IsBlock S (q * (d + 1)) ∧
      -- (a)
      ‖S - lift d t‖ ≤ τ ∧ ‖S‖ ≤ 1 ∧
      -- (b) Reach
      (∀ v w : Pw d K, ‖v‖ ≤ 2 → ‖w‖ ≤ 2 → 1 / 2 ≤ ‖Vminus d K v‖ → 1 / 2 ≤ ‖Vplus d K w‖ →
        ∃ A ∈ I1 S, μ ≤ (⟪w, A v⟫_ℂ).re) ∧
      -- (c) Split
      (∀ Ap Am : K →L[ℂ] K, Ap ∈ I1 t → Am ∈ I1 t →
        ∃ G ∈ I1 S, ‖G - sepOp d Ap Am‖ ≤ 24 * Lconst t * τ)
```

(c) 与论文的三点差别（(a) DEVIATIONS F4）：① 多了「块的大小 `q*(d+1)`」作为结论（论文在证明文字里用
`Q = dD`，Lean 里 `D = d+1`，故 `Q = q*(d+1)`）；② 假设写成「S 的那些性质（`‖S−x‖ ≤ τ`、`‖S‖ ≤ 1`、
`S^q = εy`）」而不是「引理里的那个 S」；③ `d ≥ 1` 被写成 `2 ≤ d`。

### 7. Tower 构造（§4）

**(a) 原文**（PAGE 4 开头，PAGE 3 末尾）："Let `K_0 = ℂ`, `T_0 = 0`, `τ_0 = µ_0 = 1`. Given the block
`(K_n, T_n)` and `µ_0, ..., µ_n > 0`, choose in this order: `L_n = L(T_n)`; then `0 < τ_{n+1} ≤ τ_n/2` with
`γ_{n+1} := 24L_nτ_{n+1} ≤ 2^{−n−3} min(µ_0, ..., µ_n)`; then, by Lemma 3.2 for `(K_n, T_n)` and
`τ = τ_{n+1}` (inside which `D` and the `u_j`, then `R`, then `ε`, then `S`, then `µ` are chosen),
`K_{n+1} = K_n^{D_n}`, `T_{n+1} = S`, `µ_{n+1} = µ`. The hypothesis of Lemma 3.2 holds at each step by
induction: `τ_m ≤ 2^{−m}` and (a) give `‖T_n‖ + τ_{n+1} ≤ Σ_{1≤m≤n+1} τ_m < 1`.
For `m > n`, `γ_m ≤ 2^{−m−2}µ_n`, so `Σ_{m>n} γ_m ≤ µ_n/4`. **(2)**"

"Embed `K_{m−1} ⊂ K_m` isometrically by `b ↦ ([b]_0 + [b]_{D−1})/√2`, with the step's own `D = D_m`. With
`V±_m : K_m → K_{m−1}` the maps `V±` of the step to level `m`, `V±_m b = b` (`b ∈ K_{m−1}`),
`½ Σ± ‖V±_m v‖² = ‖v_0‖² + ‖v_{D−1}‖² ≤ ‖v‖²` (`v ∈ K_m`). **(3)**"

"The completion of `⋃K_m` is separable and, as `dim K_{m+1} ≥ 3 dim K_m`, infinite-dimensional; so it is
unitarily equivalent to `ℓ²`. We fix such an equivalence and regard `K_0 ⊂ K_1 ⊂ ⋯` as subspaces of `ℓ²`;
the coordinates of `ℓ²` play no role below. Let `P_m` be the orthogonal projection onto `K_m`;
`P_m ξ → ξ` for all `ξ ∈ ℓ²`, as the `K_m` increase and their union is dense."

**(c) 解读：为什么这个构造能同时保住「幂零 + 循环向量」和「逼近极限」**

- **保住「块」的性质**：Lemma 3.2(a) 保证 `S` 是 `K_n^D` 上的**块**（有循环向量、`S^Q = 0`），
  所以每一层 `K_n` 都是块，`T_n` 都是幂零带循环向量——这正是 README 摘要里说的
  "nilpotent operators `T_n` with cyclic vectors on finite-dimensional spaces `K_0 ⊂ K_1 ⊂ ⋯`"。
- **保住「逼近极限」**：Lemma 3.2(a) 还保证 `‖S − t ⊗ 1‖ ≤ τ`。这一步是**结构性的关键**：
  `S` 在**每一份拷贝**里都几乎就是 `T_n`，只差 `εR`（`ε‖R‖ ≤ τ`）。所以 `T_{n+1}` 与
  「`T_n` 在每份拷贝里重复作用」这个参照算子只差 `τ_{n+1}`。于是
  `‖T̂_{n+1} − T̂_n‖ = ‖T_{n+1} − T_n ⊗ 1‖ ≤ τ_{n+1}`，塔的「层间误差」是**可求和**的，
  于是 `T̂_n` 在算子范数下 Cauchy，极限 `T` 存在。
- **两者的张力**（(c) 这是本构造的全部艺术）：如果 `S = t ⊗ 1` 完全不扰动，那么 `K_{n+1}` 就是
  `D` 份互不相干的 `K_n` 的正交和，「不变子空间」显然存在（任取一份拷贝）。
  扰动 `εR` 恰恰是**破坏这种直和结构**的东西：它让 `S` 在不同拷贝之间「串起来」，
  而 §3 的 Lemma 3.1/3.2 保证这种串联**足够弱**（`ε‖R‖ ≤ τ`）以至于塔仍然收敛、
  **又足够强**（`S^d = εy ≠ 0`）以至于每层内部不产生平凡的不变子空间。
- **(a) 嵌入 `b ↦ ([b]_0 + [b]_{D−1})/√2` 的作用**：把 `K_{m−1}` 放进 `K_m` 的**首尾两个槽**，
  并让两者的权重各为 `1/√2`，这样 (a) 的 (3) 式 `½ Σ± ‖V±_m v‖² ≤ ‖v‖²` 才成立——
  它保证「任何向量投影到首尾两槽后，能量不增加」，这是 §5 里 Fibers 步骤的**能量守恒**来源。
  (c) 特别注意 `V⁻` 与 `V⁺` 是**从高一层到低一层**的取槽映射：`V⁻_m` 取槽 0、`V⁺_m` 取槽 `D−1`，
  再乘 `√2`；论文的 `V±`（在 Lemma 3.2 内部）是**从低到高**的嵌入。二者方向相反，用意不同。

**(b) Lean 形式**：

- `Minimal/Construction.lean`：`structure Level`（`:36-52`，字段 `K, T, q, block, τ, μ, μmin`，
  含不变量 `norm_T : ‖T‖ + τ ≤ 1` 与 `μmin_le : μmin ≤ μ`）；`baseLevel`（`:57-73`）= 论文的
  `K_0 = ℂ, T_0 = 0, τ_0 = µ_0 = 1`；`structure Link n a b`（`:77-95`，把两层之间的全部结论打包）；
  `Level.exists_next`（`:99-162`）实现论文的递归，关键一行（`:104`）：

```lean
  set τ' : ℝ := min (a.τ / 2) ((1 / 2) ^ (n + 3) * a.μmin / (24 * Lconst a.T)) with hτ'
```

  即论文「先选 `L_n`，再选 `0 < τ_{n+1} ≤ τ_n/2` 使 `γ_{n+1} ≤ 2^{−n−3} min(µ_0..µ_n)`」的**显式版本**
  （(a) DEVIATIONS F3: "`Level.exists_next` takes `τ_{n+1} = min(τ_n/2, 2^{−n−3}µmin_n/(24L_n))` explicitly"）。
  同文件 `:119` 给出 `q := a.q * (d + 1)`（新的块大小），`:126` 给出嵌入
  `(Vmap d a.K).toLinearMap`（= `b ↦ ([b]_0 + [b]_{D−1})/√2`），`:128-134` 证明
  `inter`（`‖S(Vb) − V(Tb)‖ ≤ τ'‖b‖`），`:135-143` 证明 `aeval_le`（用估计 (1)），
  `:159-162` 证明 `rank_lt`（`finrank ℂ (Pw d K) = finrank ℂ K * (d+1) > finrank ℂ K`）。
- `levelSeq`（`:165-167`）用 `Classical.choice` 做递归；`linkSeq`（`:170`）；`μmin_le_μ`（`:173`）；
  `tower : Tower`（`:187-213`）把所有字段对上；`exists_tower : Nonempty Tower`（`:216`）。
- `Minimal/Tower.lean`：`structure Tower`（`:60-109`）= 论文 §4 构造交付的**全部事实**（见下），
  `Tower.gam`（`:120-122`）= 论文的 `γ`（`γ_0 = 0`，`γ_{n+1} = 24 Lconst (T n) τ(n+1)`），
  `Tower.sum_gam_le`（`:152-153`）= 论文 (2) 的**有限形式**：

```lean
theorem sum_gam_le (n k : ℕ) :
    ∑ j ∈ Finset.range k, 𝔗.gam (n + 1 + j) ≤ 𝔗.μ n * (1 / 4 - (1 / 2) ^ (k + 2))
```

  (a) DEVIATIONS F3: "(2), `Σ_{m>n} γ_m ≤ µ_n/4`, is proved in the finite form
  `Σ_{j<k} γ_{n+1+j} ≤ µ_n(¼ − 2^{−k−2})`"。
- `Minimal/Slots.lean`：`Pw d K = PiLp 2 (fun _ : Fin (d+1) => K)`（`:31`，即 `D = d+1` 份拷贝）、
  `prj`（`:38`）、`sing`（`:47`）、`coord`（`:51`）、`lift`（`:55`，= `t ⊗ 1`）、`shift`（`:59`）、
  `Vminus`（`:70`）、`Vplus`（`:74`）、`Eminus`（`:78`）、`Eplus`（`:83`）、`Vmap`（`:88`）、
  `sepOp`（`:92`）；`Vminus_Vmap`（`:279`）、`Vplus_Vmap`、`pyth_V`（`:299-300`，= 论文的 (3)）、
  `inner_sepOp_V`（`:329-331`，= `⟪ζ, sepOp v⟫ = (⟪V⁺ζ, A₊V⁺ξ⟫ + ⟪V⁻ζ, A₋V⁻ξ⟫)/2`）、
  `norm_lift_le`（`:222`，论文的 "A ⊗ 1 … with the same norm" 的**不等式版本**）。

### 8. 极限 `T`（§4 末）：为什么 `‖T‖ ≤ 1`

**(a) 原文**（PAGE 4）："For `A ∈ B(K_n)`, `A ⊗ 1` extends `A` (it maps `([b]_0 + [b]_{D−1})/√2` to
`([Ab]_0 + [Ab]_{D−1})/√2`) with the same norm; iterating, `A` extends to `Â ∈ B(ℓ²)`,
`A ↦ Â` is an isometric unital homomorphism, and `Â = A ⊗ 1 ⊗ ⋯ ⊗ 1`. (On each `K_m`, `m > n`, `Â` is
`A ⊗ 1 ⊗ ⋯ ⊗ 1`, as opposed to the extension of `A` by zero.) By (a), `‖T̂_{n+1} − T̂_n‖ = ‖T_{n+1} − T_n ⊗ 1‖ ≤ τ_{n+1}`,
so `T = lim T̂_n` exists in norm and `‖T‖ ≤ 1`, `‖T − T̂_n‖ ≤ 2τ_{n+1}`. **(4)**"

**(c) `‖T‖ ≤ 1` 的推理链**：(c) 由 Lemma 3.2(a) 归纳得 `‖T_n‖ ≤ 1`（因为 `‖S‖ ≤ ‖t‖ + τ ≤ 1`，
且 `‖T_0‖ = 0 ≤ 1`）；`T̂_n` 是 `T_n` 的（保范）延拓，故 `‖T̂_n‖ ≤ 1`；`T̂_n → T` 在算子范数下，
故 `‖T‖ = lim‖T̂_n‖ ≤ 1`。(c) 这就是「**T 是压缩（contraction）**」的来源，README 摘要也说
"The operator is a contraction"。

**(c) `‖T − T̂_n‖ ≤ 2τ_{n+1}` 的推理**：`‖T̂_{n+1} − T̂_n‖ ≤ τ_{n+1}`，故
`‖T − T̂_n‖ ≤ Σ_{m>n} τ_{m+1}`，而 `τ_m ≤ 2^{−m}`（(a) 论文 PAGE 3: "`τ_m ≤ 2^{−m}`"），
故 `Σ_{m>n} τ_{m+1} ≤ Σ_{m>n} 2^{−m−1} = 2^{−n−1} ≤ 2τ_{n+1}`。(c) 论文用的是**范数极限**，
Lean 用的是**强极限**（见下），这是形式化与论文最实质的一处差异。

**(b) Lean 形式**（`Minimal/Limit.lean`，600 行）：

- `abbrev ℓ2 : Type := lp (fun _ : ℕ => ℂ) 2`（`:47`）；
- `structure IsEmbed`（`:56`）+ `exists_embed`（`:128-131`）= 论文「取 `⋃K_m` 的完备化并用酉等价
  认作 `ℓ²`」的**直接版本**：直接造相容等距映射 `J n : K_n → ℓ²`（`J (n+1) ∘ V n = J n`、并集稠密），
  用嵌套正交基实现（`Lemma2Reach` 之外的 `embed_extend`/`embed_e_orthonormal`/`embed_single`/`embed_iso`）；
- `proj`（`:194`，= `J (adj J x)`，即论文的 `P_m`）、`norm_sub_proj_le`（`:201`）、`norm_proj_le`（`:212`）；
- `Tower.exists_compress`（`:256-257`）= **T_n 按零延拓**（`J_n T_n J_n*`），(a) 这是与论文的
  `T̂_n = A ⊗ 1 ⊗ ⋯ ⊗ 1` **不同**的算子（(a) `Limit.lean:254-255` 的 docstring: "The operator
  `J_n T_n J_n*` on `H`, i.e. `T_n` extended by zero (the paper's `T̂_n` instead acts as
  `T_n ⊗ 1 ⊗ ⋯ ⊗ 1` on each `K_m`, `m > n`; see the module docstring and DEVIATIONS.md, F1)"）；
- `Tower.exists_limit_op`（`:270-272`）：

```lean
theorem exists_limit_op (J : ∀ n, 𝔗.K n →ₗᵢ[ℂ] H) (hJ : IsEmbed 𝔗.V J) :
    ∃ T : H →L[ℂ] H, ‖T‖ ≤ 1 ∧
      ∀ n (v : 𝔗.K n), ‖T (J n v) - J n (𝔗.T n v)‖ ≤ 2 * 𝔗.τ (n + 1) * ‖v‖
```

  (b) 证明用 `cauchySeq_tendsto_of_complete` 在**强拓扑**下取极限（`:281-325`），`‖T‖ ≤ 1` 由
  `le_of_tendsto'`（`:319-322`）从逐点范数界得到；
- `structure IsLimit`（`:341-345`）= Limit 步真正需要的关于 `T` 的全部信息：
  `norm_le : ‖T‖ ≤ 1`；`aeval_inter : ‖q(T)(J_n v) − J_n(q(T_n)v)‖ ≤ 2(ell q · τ_{n+1})‖v‖`；
  `aeval_norm : ‖q(T)‖ ≤ ‖q(T_n)‖ + 2(ell q · τ_{n+1})`。
  (a) `Limit.lean:338-340` 说明这两条**正是**论文的 `‖q(T) − Â‖ ≤ 4L_Nτ_{N+1}` 与 `‖Â‖ ≤ 1`
  在 `Â` 不构造时所需的替代物。

### 9. 反证三步：Fibers / Splitting / Limit（§5）

**(a) 原文**（PAGE 4）："*Proof.* Let `M` be a closed subspace of `ℓ²` invariant under `T`, `{0} ≠ M ≠ ℓ²`;
take unit vectors `ξ ∈ M`, `ζ ⟂ M`, so `⟨q(T)ξ, ζ⟩ = 0` for all polynomials `q`. Fix `n ≥ 1` with
`a = P_{n−1}ξ`, `b = P_{n−1}ζ` within `1/8` of `ξ, ζ`; so `7/8 ≤ ‖a‖, ‖b‖ ≤ 1`. Put `µ = µ_n`.
For `N ≥ n` let `v = P_Nξ`, `w = P_Nζ`, `δ_N = ‖ξ − v‖ + ‖ζ − w‖ → 0`; as `a, b ∈ K_N`,
`‖v−a‖ = ‖P_N(ξ−a)‖ ≤ 1/8` and `‖w−b‖ ≤ 1/8`."

**Fibers**（PAGE 4–5）："For `s ∈ {±}^{N−n}` let `V^s = V^s_{n+1} ⋯ V^s_N : K_N → K_n`, and let `E_s` be the
mean over `s`. Applying (3) level by level, `E_s‖V^s u‖² ≤ ‖u‖²` and `V^s a = a`, so
`E_s‖V^s v − a‖² = E_s‖V^s(v−a)‖² ≤ 1/64`; by Chebyshev, `‖V^s v − a‖ ≥ 1/4` for at most a quarter
of the `s`, and likewise for `w, b`. For the remaining `s` (at least half), `‖V^s v‖ ≤ 5/4` and, as
`V⁻_n a = a` and `‖V⁻_n‖ = √2`, `‖V⁻_n V^s v‖ ≥ 7/8 − √2/4 > 1/2`; likewise for `w` with `V⁺_n`.
So Reach (for the step to level `n`) gives `A_s ∈ I₁(T_n)` with `Re⟨A_s V^s v, V^s w⟩ ≥ µ`;
put `A_s = 0` for the other `s`. Then `C = E_s(V^s)^*A_s V^s` has `Re⟨Cv, w⟩ = E_s Re⟨A_s V^s v, V^s w⟩ ≥ µ/2`."

**Splitting**（PAGE 5）："For any family `A_s ∈ I₁(T_n)`, with `C = E_s(V^s)^*A_s V^s`, there is `A ∈ I₁(T_N)`
with `‖A − C‖ ≤ ρ_N := Σ_{n<m≤N} γ_m`. We induct on `N`. For `N = n` take `A = C`. For `N > n`,
sort by `s_N`: since `½(V⁻)^*BV⁻v = [Bv_0]_0` and `½(V⁺)^*BV⁺v = [Bv_{D−1}]_{D−1}`,
`C = C₋ ⊕ 0 ⊕ ⋯ ⊕ 0 ⊕ C₊` with `C±` of the same form at level `N−1`. Replacing `C±` by the
`A± ∈ I₁(T_{N−1})` given by the induction hypothesis costs `max_±‖A± − C±‖ ≤ ρ_{N−1}`, and Split
(Lemma 3.2(c), with `L = L_{N−1}`, `τ = τ_N`) gives `A = G` at a further cost `γ_N`;
`ρ_{N−1} + γ_N = ρ_N`."

**Limit**（PAGE 5）："Take `A` from Splitting for the family of Fibers; as `‖v‖, ‖w‖ ≤ 1`,
`Re⟨Av, w⟩ ≥ µ/2 − ρ_N`. Write `A = p_A(T_N)T_N²` and `q = z²p_A`; then `Â = q(T̂_N)`, and (1), (4) give
`‖q(T) − Â‖ ≤ 4L_Nτ_{N+1} ≤ γ_{N+1}`. As `‖Â‖ ≤ 1`, `Âv = Av` and `‖ξ‖ = ‖ζ‖ = 1`,
`|⟨Âξ, ζ⟩ − ⟨Av, w⟩| ≤ δ_N` and `|⟨(q(T) − Â)ξ, ζ⟩| ≤ γ_{N+1}`. By (2),
`Re⟨q(T)ξ, ζ⟩ ≥ µ/2 − ρ_N − γ_{N+1} − δ_N ≥ µ/4 − δ_N > 0` for large `N`, a contradiction. □"

**(c) 三步各自的角色**（这是全篇的收束，值得说清楚）：

- **反证的起点**：若 `M` 是非平凡闭不变子空间，取 `ξ ∈ M`（单位）、`ζ ⟂ M`（单位）。`M` 不变 ⇒
  `q(T)ξ ∈ M` 对一切多项式 `q` ⇒ **`⟨q(T)ξ, ζ⟩ = 0` 对一切 `q`**。于是整个证明的任务变成：
  **证明存在某个 `q` 使 `Re⟨q(T)ξ, ζ⟩ > 0`**。
- **Fibers（造一族「几乎正交」的算子）**：把从 `K_N` 到 `K_n` 的 `N−n` 次嵌入按符号串 `s ∈ {±}^{N−n}`
  组合成 `V^s`。(3) 式（能量不增）保证「`V^s` 把 `v` 送到的位置离 `a` 的距离平均很小」，
  于是**至少一半**的 `s` 满足 `‖V^s v − a‖ < 1/4`（Chebyshev / 二次矩），而对这些 `s`，
  `‖V⁻_n V^s v‖ ≥ 7/8 − √2/4 > 1/2`，正好落进 **Reach** 的适用条件。于是每个「好」的 `s`
  都能拿到一个 `A_s ∈ I₁(T_n)` 使 `Re⟨A_s V^s v, V^s w⟩ ≥ µ`。把这些 `A_s` 平均成
  `C = E_s(V^s)^*A_s V^s`，就得到 `Re⟨Cv, w⟩ ≥ µ/2`。(c) 直观地说：**Fibers 是用「符号串的随机选取」
  把不同拷贝「平均掉」，从而造出一个在低层就有效的算子 `C`**。
- **Splitting（把算子抬到高层）**：`C` 定义在 `K_n` 上，但我们要的是作用在 `K_N` 上的算子。
  Splitting 按 `s_N`（最高层的符号）排序：`C = C₋ ⊕ 0 ⊕ ⋯ ⊕ 0 ⊕ C₊`，其中 `C±` 是低一层的同型算子；
  递归地把 `C±` 换成 `A± ∈ I₁(T_{N−1})`（代价 `ρ_{N−1}`），再用 **Split**（Lemma 3.2(c)）
  把它合成为 `A = G ∈ I₁(T_N)`（代价 `γ_N`）。于是 `‖A − C‖ ≤ ρ_N = Σ_{n<m≤N} γ_m`。
  (c) 直观地说：**Splitting 是「分层抬升 + 每次抬升的误差预算 `γ`」，而 (2) 式保证总预算 `ρ_N ≤ µ_n/4`**。
- **Limit（把算子变成 `T` 的多项式）**：`A ∈ I₁(T_N)` 意味着 `A = p_A(T_N)T_N²`，取 `q = z²p_A`，
  则 `q(T̂_N) = Â`。用 (1)、(4) 得 `‖q(T) − Â‖ ≤ 4L_Nτ_{N+1} ≤ γ_{N+1}`，且 `‖Â‖ ≤ 1`。
  于是
  `Re⟨q(T)ξ, ζ⟩ ≥ Re⟨Av, w⟩ − |⟨Âξ,ζ⟩ − ⟨Av,w⟩| − |⟨(q(T)−Â)ξ,ζ⟩| ≥ µ/2 − δ_N − γ_{N+1}`。
  再用 (2) `ρ_N ≤ µ_n/4` 与 `γ_{N+1} → 0`，得 `≥ µ/4 − δ_N > 0`（`N` 足够大），**与 `⟨q(T)ξ,ζ⟩ = 0` 矛盾**。
  (c) 三个误差项的分工：`ρ_N`（抬升误差，被 (2) 压到 `µ/4`）、`γ_{N+1}`（`q(T)` 与 `Â` 的差）、
  `δ_N`（`ξ, ζ` 被有限维截断的误差，`→ 0`）。最终留给矛盾的是 `µ/4` 这个正的余量。

**(b) Lean 形式**：

- `Tower.fibers`（`Minimal/Tower.lean:412-416`）：

```lean
theorem fibers (b k : ℕ) (a0 b0 : 𝔗.K b) (ha1 : ‖a0‖ ≤ 1) (ha2 : 7 / 8 ≤ ‖a0‖)
    (hb1 : ‖b0‖ ≤ 1) (hb2 : 7 / 8 ≤ ‖b0‖) (v w : 𝔗.K (b + 1 + k))
    (hv : ‖v - 𝔗.up (b + 1) k (𝔗.V b a0)‖ ≤ 1 / 8) (hw : ‖w - 𝔗.up (b + 1) k (𝔗.V b b0)‖ ≤ 1 / 8) :
    ∃ A : (Fin k → Bool) → (𝔗.K (b + 1) →L[ℂ] 𝔗.K (b + 1)),
      (∀ s, A s ∈ I1 (𝔗.T (b + 1))) ∧ 𝔗.μ (b + 1) / 2 ≤ (⟪w, 𝔗.Cop (b + 1) k A v⟫_ℂ).re
```

  (b) 符号串类型是 `Fin k → Bool`（`true` = `+`），顶层的符号在索引 0；(a) DEVIATIONS R5:
  "sign strings `s : Fin k → Bool` carry the top level at index 0"；
- `Tower.splitting`（`:374-376`）：

```lean
theorem splitting (b k : ℕ) (A : (Fin k → Bool) → (𝔗.K b →L[ℂ] 𝔗.K b))
    (hA : ∀ s, A s ∈ I1 (𝔗.T b)) :
    ∃ A' ∈ I1 (𝔗.T (b + k)), ‖A' - 𝔗.Cop b k A‖ ≤ 𝔗.rho b k
```

  其中 `rho b k = Σ_{j<k} γ_{b+1+j}`（`:365`）；`Tower.Cop`（`:343`）= 论文的
  `C = E_s(V^s)^*A_sV^s`（按顶符号排序递归定义），`Tower.inner_Cop`（`:349`）证明平均公式；
- `Tower.limit_step`（`Minimal/Limit.lean:451-456`）：

```lean
theorem limit_step (J : ∀ n, 𝔗.K n →ₗᵢ[ℂ] H) (hJ : IsEmbed 𝔗.V J) (T : H →L[ℂ] H)
    (𝔗.IsLimit J T) (ξ ζ : H) (hξ : ‖ξ‖ = 1) (hζ : ‖ζ‖ = 1)
    (horth : ∀ q : ℂ[X], ⟪ζ, aeval T q ξ⟫_ℂ = 0) (b : ℕ)
    (hb1 : ‖ξ - proj (J b) ξ‖ ≤ 1 / 8) (hb2 : ‖ζ - proj (J b) ζ‖ ≤ 1 / 8) (k : ℕ) :
    𝔗.μ (b + 1) / 4 ≤
      2 * (‖ξ - proj (J (b + 1 + k)) ξ‖ + ‖ζ - proj (J (b + 1 + k)) ζ‖)
```

  (b) 这是论文最后一个不等式的**逆否形式**（(a) DEVIATIONS R6: "The displayed inequality is proved in
  contrapositive form — assuming `⟨q(T)ξ, ζ⟩ = 0` for all `q` it concludes `µ/4 ≤ 2δ_N`"），
  **且带 `2δ_N` 而论文是 `δ_N`**（见「疑点」一节）；
- `Tower.no_invariant_subspace`（`:568-570`）：

```lean
theorem no_invariant_subspace (J : ∀ n, 𝔗.K n →ₗᵢ[ℂ] H) (hJ : IsEmbed 𝔗.V J) (T : H →L[ℂ] H)
    (hT : 𝔗.IsLimit J T) (M : Submodule ℂ H) (hM : IsClosed (M : Set H))
    (hinv : ∀ x ∈ M, T x ∈ M) : M = ⊥ ∨ M = ⊤
```

  证明（`:571-596`）逐行对应论文：取 `ξ ∈ M` 单位、`ζ ∈ Mᗮ` 单位（`:577-578`）、
  `hq : ∀ q, ⟪ζ, aeval T q ξ⟫ = 0`（`:580-581`，用 `aeval_mem` 说明 `M` 对多项式封闭）、
  `proj_tendsto` 取 `b` 使 `P_b ξ`、`P_b ζ` 在 `1/8` 内（`:583-586`）、
  `limit_step` 给出 `µ/4 ≤ 2δ_N`（`:595`）、最后 `linarith` 与 `δ_N → 0` 矛盾（`:596`）。

**(c) `aeval_mem` 的作用**（(c) 论文没有显式写出但必需）：`M` 不变 ⇒ `T^n ξ ∈ M` ⇒
`q(T)ξ ∈ M` 对一切多项式 `q`。Lean 把它写成 `aeval_mem T M hinv q ξ hξM`（`Limit.lean:581`）。

---

## 形式化工程

### 规模（(c) 本地实测，`wc -l`）

| 文件 | 行数 | 文件 | 行数 |
|---|---|---|---|
| `Minimal/Limit.lean` | 600 | `Minimal/Blocks.lean` | 474 |
| `Minimal/Tower.lean` | 508 | `Minimal/Lemma2Setup.lean` | 441 |
| `Minimal/Lemma2Split.lean` | 382 | `Minimal/Slots.lean` | 363 |
| `Minimal/Lemma1.lean` | 355 | `Minimal/Construction.lean` | 218 |
| `Minimal/Lemma2Reach.lean` | 133 | `Minimal/Lemma2.lean` | 85 |
| `Minimal/Main.lean` | 81 | `Statement.lean` | 38 |
| `Solution.lean` | 35 | `Challenge.lean` | 24 |
| `Minimal.lean` | 6 | `scripts/PrintAxioms.lean` | 10 |

- **`.lean` 文件 16 个 / 3,753 行**（含 `scripts/PrintAxioms.lean` 的 10 行）。
  若只数库文件（根目录 + `Minimal/`）则 **15 个 / 3,743 行**。(c) 这解释了两个常见说法的差异：
  早先流传的「15 文件 / 3,729 行」是**漏抓 `Challenge.lean` 的残缺快照**（`Challenge.lean` 24 行）。
  论文：`paper.pdf` = **5 页**（`kMDItemNumberOfPages = 5`），`paper.txt` = 16,622 字节 / 229 行。

### 版本与依赖（(a) README「Versions」+ `lean-toolchain` + `lake-manifest.json`）

- Lean **`leanprover/lean4:v4.34.1`**（`lean-toolchain` 文件内容逐字如此；README 同）；
- Mathlib **commit `d13f23b723b8a846827a245b89c10fc7d3f11612`**（tag `v4.34.1`），见 `lake-manifest.json`；
- (a) 论文 §6 同："The development uses Lean 4.34.1 and Mathlib at commit `d13f23b7`."

### 「论文 §节 ↔ Lean 文件 ↔ 主声明」对照表（(a) README「How the files follow the paper」，逐行复用）

| paper | Lean file | main declarations |
|---|---|---|
| §2: blocks; I₁(t); L(t); the estimates (1); fact (B) | `Minimal/Blocks.lean` | `IsBlock`, `Alg2` (= t²ℂ[t]), `I1`, `CoeffBound`, `Lconst`, `norm_aeval_le_of_coeff`, `norm_aeval_sub_le_of_coeff`, `norm_aeval_X2_sub_le_of_coeff`, `IsBlock.reach` |
| §2: notation on K^D ([b]_j, A ⊗ 1, V⁻, V⁺, E₋, E₊, A₋ ⊕ 0 ⊕ ⋯ ⊕ 0 ⊕ A₊); §4: the embedding b ↦ ([b]_0+[b]_{D−1})/√2 and (3) | `Minimal/Slots.lean` | `Pw`, `sing`, `prj`, `lift` (= t ⊗ 1), `Vminus`, `Vplus`, `Eminus`, `Eplus`, `Vmap`, `sepOp` (= A₋ ⊕ 0 ⊕ ⋯ ⊕ 0 ⊕ A₊), `Vminus_Vmap`, `pyth_V`, `inner_sepOp_V` |
| Lemma 3.1 (multipliers) | `Minimal/Lemma1.lean` | `exists_multipliers` |
| Lemma 3.2, its proof up to (a): x, y, y^D = 0, the basis g_ij, R, S = x + εR, S^d = εy | `Minimal/Lemma2Setup.lean` | `yOp`, `yOp_commute`, `homogenise`, `yOp_pow_eq_zero`, `span_lift_yOp`, `exists_chain`, `exists_S` |
| Lemma 3.2(b) Reach | `Minimal/Lemma2Reach.lean` | `qual_reach`, `reach_of_qual` |
| Lemma 3.2(c) Split | `Minimal/Lemma2Split.lean` | `Zop`, `Wop`, `Z_sq_add_smul_xZ`, `Wop_mem`, `norm_W_sub_le`, `split` |
| Lemma 3.2 assembled | `Minimal/Lemma2.lean` | `lemma2` |
| §4: what the construction delivers, as a record, with (2); §5: Fibers, Splitting | `Minimal/Tower.lean` | `Tower`, `Tower.sum_gam_le`, `Tower.Vs` (V^s), `Tower.Cop` (C = E_s (V^s)* A_s V^s), `Tower.fibers`, `Tower.splitting` |
| §4: the construction (K_0 = ℂ, T_0 = 0, the recursion, (3)) | `Minimal/Construction.lean` | `baseLevel`, `Level.exists_next`, `levelSeq`, `tower` |
| §4: the K_m as subspaces of ℓ², P_m, T and (4); §5: Limit; Theorem 1.1 for any tower | `Minimal/Limit.lean` | `exists_embed`, `proj`, `Tower.exists_limit_op`, `Tower.limit_step`, `Tower.no_invariant_subspace` |
| Theorem 1.1 | `Minimal/Main.lean`; `Statement.lean`, `Solution.lean` | as above |

(a) README 的结语："In brief: Lemma 3.1, Lemma 3.2 and the Fibers / Splitting / Limit argument follow the
paper's route, with the paper's constants in Lemma 3.2 and §4."

### Comparator + nanoda（(a) README「2. Check the proofs.」）

- 检查命令（README 原文）：

  ```
  lake exe cache get
  lake build
  lake env lean scripts/PrintAxioms.lean
  ```

  "The build prints sorry warnings from `Challenge.lean` only, which states the theorems without proofs for
  the fuller check. The last command should name no axiom other than `propext`, `Classical.choice` and
  `Quot.sound`."
- (a) "The fuller check is the one this repository's CI runs, `bash ../.github/scripts/comparator-check.sh`
  (Linux): Comparator compares the statements with `Challenge.lean` and re-checks the proofs with a second,
  independently written kernel, `nanoda`."
- (b) `comparator.json`：

```json
{
  "challenge_module": "Challenge",
  "solution_module": "Solution",
  "theorem_names": ["Solution.onL2", "Solution.not_ISP", "Solution.hilbert_space_form"],
  "definition_names": [],
  "permitted_axioms": ["propext", "Quot.sound", "Classical.choice"],
  "enable_nanoda": true
}
```

  (c) `enable_nanoda: true` ⇒ 证明会被**独立编写的第二内核**重放，不只依赖 Lean 自己的内核。
  (c) `definition_names: []` 说明三条定理的陈述里**不含**任何自定义定义，全部用 Mathlib 的
  `lp`、`Submodule`、`IsClosed`、`ContinuousLinearMap` 表述——这让 Comparator 的「陈述比对」
  不需要比对自定义常量，歧义空间最小。

### axiom 审计

- (b) `Minimal/Main.lean:80-81`：`#print axioms IspMinimal.exists_no_invariant_subspace` 与
  `#print axioms IspMinimal.theorem`；
- (b) `scripts/PrintAxioms.lean`（10 行）`import Solution` 后打印
  `Solution.onL2` / `Solution.not_ISP` / `Solution.hilbert_space_form` 三条；
- (a) 论文 §6："It contains no `sorry`, declares no axioms, and its theorems depend on no axioms other than
  `propext`, `Classical.choice` and `Quot.sound`. Besides Lean's own kernel, two external checkers of Lean
  kernel exports, `con-leche` and its Rust port `con-ron`, accepted the export of the main theorems."
- (c) 本地静态核查：`grep -rn "sorry" *.lean Minimal/*.lean` 只命中 `Challenge.lean` 的 **3 处**
  （`:16`、`:19`、`:22`），`Minimal/` 与 `Statement.lean`/`Solution.lean` **零 sorry**。
  (c) 但**未核实**：本次没有运行 `lake build` 与 `lake env lean scripts/PrintAxioms.lean`（任务禁止编译），
  因此「`#print axioms` 实际只列出三个标准公理」这一点**依赖于 README / 论文 §6 的陈述**，未在本机复现。
  同理 `con-leche`/`con-ron` 的外部复核结果同样**未核实**（本地无相关工具与日志）。

### 与其他五个项目的规模差距（(c) 本地实测 `find -name "*.lean" | wc -l` 与 `wc -l`）

| 项目 | `.lean` 文件 | 行数 |
|---|---|---|
| `isp-hilbert-spaces/` | **16** | **3,753** |
| `vp-vnp/` | 324 | 72,932 |
| `zeta23/` | 326 | 103,032 |
| `3sum-apsp/` | 434 | 102,310 |
| `eth/` | 1,052 | 152,420 |
| `lattices/` | 4,328 | 894,633 |

(c) **解读**：

1. **平均文件长度在六个项目里几乎相同**（isp 约 235 行/文件，`lattices` 约 207，`zeta23` 约 316，
   `eth` 约 145）。所以本项目的「小」**不是**因为 Lean 写得紧凑，而是因为**模块数只有 16 个**——
   也就是它的数学内容本身就只有这么多。
2. **5 页论文 ↔ 3,753 行 Lean**，比例约 **750 行 Lean / 页论文**。这在形式化项目里是**异常高**的密度
   （一般形式化是每页论文几百到上千行 Lean，但那些论文通常有大量独立的辅助引理）；
   原因是本论文**极度浓缩**：把 §2–§5 全部压进 5 页，每一步都只留证明主干。
3. **人工复核成本**：要独立核验这个项目，人需要读 5 页论文 + 3,753 行 Lean；
   对照 `lattices/` 的 894,633 行，**低了两个数量级**。
   (c) 这意味着「Lean 证明与论文是否忠实」这一唯一无法机器检查的环节，
   在本项目上的核查成本远低于其他五个。
4. (c) **但要注意不要把「规模小」读成「内容浅」**：本项目是六个里**唯一一个纯数学定理**
   （其余是算法复杂度、格密码、零点分布），而它的数学后果是**否定一个百年开放问题**。
   规模小 = 复核便宜，不 = 风险低。

---

## 这个形式化到底保证了什么

### 机器保证的部分（(c) 基于本地文件结构与 Comparator 配置的推断）

1. **证明链完整**：`Solution.onL2` / `Solution.not_ISP` / `Solution.hilbert_space_form`
   （`Solution.lean:18/22/32`）**无 `sorry`**、无自定义 `axiom`，从 `Minimal/` 的 3,700 余行
   出发，经 Lean 内核检查（并按 `comparator.json` 的 `enable_nanoda: true` 经独立内核 `nanoda` 重放）。
2. **陈述与证明的对应**：Comparator 用 `Challenge.lean`（只 `import Statement`，而 `Statement.lean`
   只 `import Mathlib`）的 `sorry` 陈述作为「可信陈述」，比对 `Solution.lean` 的真实证明。
   (c) 这一步堵住了「把结论偷塞进假设」的漏洞：`Challenge.lean` 与 `Solution.lean` 声明**同名**
   （`Solution.onL2` 等），但 `Challenge.lean` 里的 `OnL2`/`ISP`/`HilbertSpaceForm` 来自 `Statement.lean`，
   而 `Statement.lean` 与 `Minimal/` 没有任何共享的隐藏定义——`Statement.lean` 只 import Mathlib。
3. **公理封闭**：允许的公理只有 `propext`、`Classical.choice`、`Quot.sound`（`comparator.json` 的
   `permitted_axioms`，与论文 §6 一致）。
4. **局部一致性**：每个 Lean 文件的头部 docstring 都**逐字引用论文对应段落**，
   文件间的依赖是 `Blocks → Slots → Lemma1 → Lemma2Setup → {Lemma2Reach, Lemma2Split} → Lemma2
   → Tower → {Construction, Limit} → Main → Solution`，与 README 的对照表一致。
   (c) 也就是说，即便完全不看论文，读者也能从 Lean 文件头知道每个定理对应论文的哪一段。

### 需要人读的部分

1. **「Lean 陈述 = 论文陈述」**。(a) README 原文把这点讲得非常明确：

   > "Lean checks the proofs, but **no machine checks that `Statement.lean` says what the paper says**;
   > the file is short so that a reader can check this."

   (c) 这是本项目**唯一**无法机器化的环节：Comparator 只保证「证明与 `Statement.lean` 一致」，
   不保证「`Statement.lean` 与论文一致」。人工核验的入口是 `Statement.lean` 的 38 行 + `README.md`
   的对照表 + `DEVIATIONS.md` 的 116 行——成本很低。
2. **数学本身的正确性**。形式化保证的是「在给定假设下，这条不等式链成立」，
   但**不保证这些假设的来源是论文的论证**。例如 `IsBlock` 被表述为「循环向量的湮灭理想」，
   论文的 `ran t^k = ker t^{d−k}` 与 (B) 都没有被独立陈述（(a) DEVIATIONS R2），只保留了消费形式
   `IsBlock.reach`。(c) 因此「`IsBlock.reach` 真的蕴含论文的 (B)」这一步，需要读 `Blocks.lean:445`
   之后的证明（用多项式整除 + Bézout，见 (a) DEVIATIONS R7），这是一次**真正的数学阅读**。
3. **`Tower` 记录与论文 §4 构造的对应**。(a) DEVIATIONS F2 指出 `Tower` 的字段与论文 §4 交付的
   事实一一对应，但 (c) 读者需要**逐字段**核对 20 余个字段（`τ_half`、`γ_le`、`norm_T`、`inter`、
   `aeval_le`、`Vm_V`、`Vp_V`、`pyth`、`reach`、`split`、`rank_lt` …）确实由
   `Construction.lean` 对**实际构造**证明。
4. **论文本身的可读性与说服力**。(c) 论文 5 页，其中 §3 的 Lemma 3.2 证明（约 1.5 页）密度极高，
   `g_ij` 基、`R` 的定义、`S^{i+dj}[e]_0 = ε^j g_ij` 的归纳、`W±` 的构造、误差 `2(9/2+1)Lτ ≤ 12Lτ`
   都需要读者自己推一遍才能信任。

### 论文 §6 与 README 关于形式化的原话（逐字）

(a) 论文 §6（`paper.txt` PAGE 4 末–PAGE 5）：

> "The argument has been formalized in Lean 4 [Lean] on top of the library Mathlib [Mathlib]. The
> formalization follows this paper item by item: blocks and the estimates (1), Lemma 3.1, the three parts
> of Lemma 3.2, the construction with (2)–(4), and the steps Fibers, Splitting and Limit each have named
> Lean counterparts. **The places where the Lean proof or the form of a statement differs from this text
> are recorded in a file, `DEVIATIONS.md`.** The main difference is that the operators `Â` are not built.
> The embeddings `K_n → ℓ²` come from nested orthonormal bases; `T` is obtained as the strong limit of the
> operators `T_nP_n` (that is, `T_n` extended by zero) rather than as the norm limit of the `T̂_n`; the
> second estimate in (4) is proved on `K_n` only; and the Limit step uses the corresponding estimate for
> `q(T)` on `K_N` and the bound `‖q(T)‖ ≤ 2`, at the cost of a constant (`2δ_N` in place of `δ_N`).
> The development uses Lean 4.34.1 and Mathlib at commit `d13f23b7`. It contains no `sorry`, declares no
> axioms, and its theorems depend on no axioms other than `propext`, `Classical.choice` and `Quot.sound`.
> Besides Lean's own kernel, two external checkers of Lean kernel exports, `con-leche` and its Rust port
> `con-ron`, accepted the export of the main theorems."

(a) README「Lean proof」第 1 段（同上已引）与「2. Check the proofs.」：

> "The result was discovered by an internal Claude research model. This folder holds the paper and its Lean 4
> formalization, also written by an internal Claude research model. **Anthropic researchers read and confirmed
> the paper's argument and worked with Claude to improve the presentation.**"
>
> "Research artifact. Not maintained and not accepting contributions."

(a) 论文末尾的 AI usage statement（`paper.txt` PAGE 5）：

> "This proof was produced on 14 November 2026 by an internal Claude research model inside Claude Tag.
> Anthropic researchers read and confirmed the argument and worked with Claude to improve the presentation."

(c) **解读**：论文 §6 与 README **主动、逐条**披露了形式化与论文的全部差异，并把它归到
`DEVIATIONS.md`。这在六个项目里是罕见的透明度。(c) 但要点在于：
**「Anthropic researchers read and confirmed the paper's argument」——被人类审阅的是「论文的论证」，
不是那 3,753 行 Lean**。而且这条背书来自 Anthropic 内部、与被审对象有利益关系，
**不构成外部同行评审**。

---

## 疑点、风险、未完成

### A. `DEVIATIONS.md` 逐条差异清单（(a) 原文 + (c) 我的判断）

| 编号 | (a) 差异 | (c) 是否改变结论 |
|---|---|---|
| **F1** | **`Â` 未构造**；空间/`P_m`/`T` 的构造方式不同。论文 §4：「the completion of `⋃K_m` is unitarily equivalent to `ℓ²`; an equivalence is fixed... `A ↦ Â` an isometric homomorphism `B(K_n) → B(ℓ²)`, with `Â` acting as `A ⊗ 1 ⊗ ⋯ ⊗ 1` on each `K_m`; `T = lim T̂_n` in norm, `‖T − T̂_n‖ ≤ 2τ_{n+1}` (4); in the Limit step `‖q(T) − Â‖ ≤ 4L_Nτ_{N+1}`. Lean (Minimal/Limit.lean)：「the argument is written for any complete space `H` with isometries `J_n : K_n → H`, `J_{n+1} ∘ V_n = J_n`, of dense union, and `H` is then taken to be `ℓ²(ℕ, ℂ)`, with the `J_n` built from nested orthonormal bases (so each `K_m` becomes the span of the first `dim K_m` unit vectors; no completion or unitary-equivalence step); `P_m = J_m J_m*`; `T` is the strong limit of the operators `J_m T_m J_m*` (`T_m` extended by zero), with `‖T‖ ≤ 1` and `‖T(J_n b) − J_n(T_n b)‖ ≤ 2τ_{n+1}‖b‖`... The operators `Â` and the homomorphism property are not constructed」 | **不改变结论，但这是最实质的一处路线差异。** 论文的 `Â` 机制（`A ↦ Â` 等距幺同态）是把「低层的算子」提升到「全空间」的**代数**通道；Lean 改为「在有限维层上算估计」+「取强极限」。两者都提供论文 Limit 步需要的两条事实：`q(T)` 在 `K_N` 上与 `q(T_N)` 相距 `O(τ_{N+1})`，以及 `‖q(T)‖` 的上界。代价是常数变差（见 R6）。 |
| **F1′** | **嵌入用嵌套正交基，而非「完备化 + 酉等价」** | **不改变结论，且更直接。** 论文需要一个存在性论证（`⋃K_m` 的完备化可分且无限维 ⇒ 与 `ℓ²` 酉等价）；Lean 直接对**给定的** `K_n` 与相容等距 `V_n` 造出 `J_n : K_n → ℓ²`（`exists_embed`，`Limit.lean:128`），并要求 `J (n+1) ∘ V n = J n`（相容性）与并集稠密。(c) 由于论文的塔结构（`V` 的复合、`V±`）都被 `J` 兼容地搬运，论文证明里所有「在 `K_m` 上」的陈述都能原样搬运。(c) 唯一要注意的是：论文的 `T̂_n` 依赖 `Â` 的**代数**同态性质（`Â` 在每个 `K_m` 上是 `A ⊗ 1 ⊗ ⋯ ⊗ 1`），而 Lean 的 `J_m T_m J_m*` 是**按零延拓**——这两者不同（`Limit.lean:254-255` 明确标注），正是 R6 中常数变差的根源。 |
| **F1″** | **`T` 是强极限而非范数极限**；论文 (4) 的第二个估计只在 `K_n` 上证 | **不改变结论。** (c) 证明只需要 `q(T)` 在 `K_N` 上的行为（`IsLimit.aeval_inter`、`aeval_norm`），不需要全空间的范数极限。`exists_limit_op` 在 `‖T‖ ≤ 1` 与逐点估计上给出足够信息。 |
| **R3** | **`µ` 由有限子覆盖产生，而非 `φ` 的最小值** | **不改变结论。** (c) 论文的 `µ = min φ > 0`；Lean 的 `µ = 1/(n+1) > 0` 只更小。Reach 的**内容**（(b) 论文的 (b) 逐字：「conclusion (b) is the paper's verbatim」）不变。**下游影响**：`γ_{n+1} ≤ 2^{−n−3} min(µ_0..µ_n)` 使更小的 `µ` 迫使更小的 `τ_{n+1}`，塔更长，但所有不等式仍成立（(2) 对任意 `µ_n > 0` 都成立）。 |
| **R5** | **Fibers 的计数折成一条逐点不等式**：论文用两次 Chebyshev +「至少一半的 `s` 好」；`Tower.fibers` 改为对**每个** `s` 都有 `Re⟨A_s V^s v, V^s w⟩ ≥ µ(1 − 16‖V^s v − a‖² − 16‖V^s w − b‖²)`，再与 `E_s‖V^s v − a‖² ≤ 1/64` 平均 | **不改变结论，且常数完全相同。** (a) DEVIATIONS R5 自称："Same estimate, same constants (`¼`, `5/4 ≤ 2`, `7/8 − √2/4 > ½`, `µ/2`)"。(c) 我核对了 Lean 里的常数：`µ(1 − 16·(1/64) − 16·(1/64)) = µ(1 − 1/4 − 1/4) = µ/2` ✓，与论文的 `µ/2` 一致。 |
| **R6** | **Limit 步最后的不等式出来是 `2δ_N` 而论文是 `δ_N`** | **不改变结论。** (a) DEVIATIONS R6: "the paper uses `‖Â‖ ≤ 1`, and since `Â` is not built here (F1) the term is bounded through `‖q(T)‖ ≤ 1 + γ_{N+1} ≤ 2` instead. **Harmless** (`δ_N → 0` gives the contradiction either way)". (c) 核对：`limit_step` 的结论是 `µ_{b+1}/4 ≤ 2(‖ξ − P_Nξ‖ + ‖ζ − P_Nζ‖) = 2δ_N`（`Limit.lean:455-456`）；`no_invariant_subspace` 用 `Tendsto (fun k => 2*(...)) atTop (𝓝 0)` 与 `ge_of_tendsto'` 得 `µ/4 ≤ 0`，与 `µ > 0` 矛盾（`Limit.lean:591-596`）。✓ |
| **F2** | **证明写在一个抽象 `record Tower` 上**：`Tower`（`Minimal/Tower.lean:60-109`）的字段就是 §4 构造交付的事实；Fibers/Splitting/Limit 写成对该记录的定理；`Construction.lean` 负责为**实际构造**逐字段证明。Split (c) 在记录里以**双线性形式**携带，`Tower.split_op` 再转回算子范数 | **不改变结论；反而是优点，但增加一个人工核对面。** (c) 好处：§4 与 §5 之间只有**一个显式接口**，读者可以逐字段确认「§5 用到的每一条事实，§4 确实交付了」；坏处：(a) DEVIATIONS F2 指出记录里的 `split` 是双线性形式版本，需要 `inner_sepOp_V`（`Slots.lean:329-331`）与 `Tower.split_op`（`Tower.lean:332`）两次转换。(a) F2 自己也说："The two operators agree on `K_{n+1} = K_n^D`; only the packaging passes through bilinear forms." (c) 转换的正确性可由这两个定理直接读出。 |
| **R1** | Lemma 3.1 的 `ν` 门槛用 `N'τ^{−2N'}`（`N' = ⌊(d−1)/2⌋`）而非论文的 `dτ^{−d}`；因此 `D` 也不同于论文的 `ν(d−1)+2d+1`；`D` 不进入陈述 | **不改变结论。** 下游只用 `D ≥ 2d+1`。 |
| **R2** | §2 的 `ran t^k = ker t^{d−k}` 与 (B) **未被单独陈述**；只保留消费形式 `IsBlock.reach` 与 `IsBlock.finrank_eq`；`S^{i+dj}[e]_0 = ε^j g_ij` 是证明内部步骤而非结论 | **不改变结论**（(a) F5: "Nothing extra is claimed. The Theorem is the paper's."）。(c) 代价是「(B) 的推导」要从 `Blocks.lean:445` 之后的证明（多项式整除 + Bézout）里读，而不是作为公理直接引用。 |
| **R4** | Split 的代数用一般复权重 `η`（`‖η‖ ≤ τ`）代替论文的 `η = τ`，`lemma2` 最后取 `η = τ` | **不改变结论**（推广后特化）。 |
| **R7** | 若干「小的路线差异」：`span_lift_yOp` 用三角归纳代替论文的「不变 + 含槽 0 + `(y−u_jx)[b]_j = τ[b]_{j+1}`」论证；`exists_chain` 先得 `S^d = εy` 再由 `S^Q = (εy)^D = 0`（论文反过来）；`exists_coeffBound` 用坐标而非紧致性；`rescale_phase` 代替论文的正值；若干等式只证为不等式（`‖A±‖` 的 max 等式、`‖A ⊗ 1‖` 的等号、`‖V±‖ = √2`、(3) 的中间等号、`dim K_{m+1} ≥ 3 dim K_m`） | **不改变结论。** (c) 唯一值得盯的是 `dim K_{m+1} ≥ 3 dim K_m` → Lean 只证 `finrank ℂ K_n < finrank ℂ K_{n+1}`（`Tower.rank_lt`），够用（只需无限维）。 |
| **F3** | 递归记账：Lean 把 `τ_{n+1}` 显式取成 `min(τ_n/2, 2^{−n−3}µmin_n/(24L_n))`，并把 `µmin_n = min(µ_0..µ_n)` 作为字段携带；(2) 用有限形式 `Σ_{j<k} γ_{n+1+j} ≤ µ_n(¼ − 2^{−k−2})` | **不改变结论。** |
| **F4** | 假设减弱 / 结论增加：`Lemma 3.1` 对 `d ≥ 0`、`τ > 0` 成立且额外记录 `D ≥ 2`；`IsBlock` 改写为湮灭理想表述；`CoeffBound` 不断言 `p_A` 的唯一性与次数上界；`lemma2` 额外携带块的大小 `q*(d+1)`；Lemma 3.2(c) 的假设写成「S 的那些性质」；若干引理带多余的前提 `[FiniteDimensional ℂ K]` | **不改变结论**（都是「多假设 ⇒ 少假设」或「多结论」）。 |
| **F5** | "Nothing extra is claimed. The Theorem is the paper's." | — |

**(c) 我的总判断**：**逐条看下来，DEVIATIONS.md 登记的全部差异都属于「技术路线替换」或「常数松弛」，
没有一条触及证明的逻辑骨架**（块 → Lemma 3.1 → Lemma 3.2 → tower → 极限 → 三步反证）。
唯一在**数学内容**上真正"绕了一层"的是 **F1（`Â` 未构造）**：它把论文的「代数同态提升」通道
换成了「有限维估计 + 强极限」通道，代价是 `2δ_N`。而这一处的替换**恰好被 `IsLimit` 的两个字段
（`aeval_inter`、`aeval_norm`）完整承担**——即论文 Limit 步用到的两条事实（`‖q(T) − Â‖ ≤ 4L_Nτ_{N+1}`
与 `‖Â‖ ≤ 1`）在 Lean 里被这两条**更强或相当**的估计替代。(c) 因此我的判断是：
**差异不改变结论**。但这是一个「我的判断」，不是机器结论——机器只验证了 Lean 侧的证明，
没有验证「Lean 侧的替代估计确实覆盖了论文 Limit 步的全部用途」。

### B. 其他风险与未完成事项

1. **无同行评审**。(c) `paper.tex`/`paper.pdf` 是 arXiv 式的自排版稿；README 写
   "[Hexagon](https://hexagonmath.org/) link to appear"（(a) README L11）——**尚未发表**。
   (c) 这是本项目最大的单点风险：一个否定百年开放问题的结果，如果证明里有任何一处实质错误，
   形式化只会忠实地把错误也形式化掉。
2. **"Anthropic researchers read and confirmed" 是内部背书**。(c) 被审阅的是**论文的论证**，
   而非 3,753 行 Lean；且审阅者与被审对象同属 Anthropic。**不是**外部同行评审。
3. **同题材存在「相反结论」的预印本**。(a) 论文 §7："In 2023, two preprints by Enflo [Enf23] and
   Neville [Nev23] announced **a positive solution** of the invariant subspace problem on Hilbert space,
   which is the opposite conclusion to Theorem 1.1." (c) 也就是说，公开文献里同时存在
   「ISP 在 Hilbert 空间上有正例」和「有反例」两类声称。(c) **我未核实**这两个预印本的接受状态；
   报告里应当只陈述「论文如此记录」这一事实。
4. **论文的灵感来源也是 AI 生成的**。(a) 论文 §7："On November 5, 2026, while working on this proof,
   Claude read a construction from OpenAI's October 2026 result on hyperinvariant subspaces [Xie26, §9.4.3].
   Claude took inspiration from the construction of [OAI26]... Their construction separates the blocks with
   projections that commute with the operator, which an operator without invariant subspaces cannot have;
   we instead couple copies of a block by small perturbations, chosen so that polynomials in `T` can still
   act almost independently on them."
   (c) 这段自述很有信息量：**作者自己记录了与 OpenAI 那份构造的关键差异**（那份用交换投影分离块，
   而有非平凡不变子空间的算子不允许有这类投影；本工作改用「小扰动耦合」）。(c) 这既是可信度信号
   （作者主动做技术区分），也是风险信号（两者的关键构件都是 AI 产出的）。
5. **`DEVIATIONS.md` 是自审，不是第三方审计**。(a) 它自称："This file lists **every place found** where
   the *proof route* or the *form of a statement* differs from the paper, so that the difference between what
   Lean checks and what the text says can be weighed item by item."
   (c) 「every place found」= **由发现这些差异的同一流程自己找的**。它是**诚实且详尽**的（116 行，
   逐条给出 Lean 文件:行号），但仍是自审；**未核实**是否存在它没登记的差异。
6. **本机未复现机器检查结果**。(c) 任务禁止编译，因此 `lake build` 成功、`#print axioms` 的实际输出、
   Comparator 打印 `Your solution is okay!`、`nanoda`/`con-leche`/`con-ron` 的结果，
   本次**全部依赖 README 与论文 §6 的陈述，未在本机复现**。
7. **"Research artifact. Not maintained and not accepting contributions."** (a) README L7。
   (c) 意味着没有维护承诺、没有 bug 修复流程、没有对外答疑；这是「快照式」证据。
8. **背景判断（(c)）**：ISP 在 **Banach 空间**上早有反例——(a) 论文 §1："For Banach spaces the answer is
   negative: Enflo [Enf87] and Read [Rea84, Rea85] constructed bounded operators without non-trivial closed
   invariant subspaces, Read's examples including one on `ℓ¹`, while on the space of Argyros and Haydon
   [AH11] every bounded operator has one. In the other direction, Lomonosov's theorem [Lom73] gives a
   non-trivial closed invariant subspace, indeed a hyperinvariant one, for every non-scalar operator that
   commutes with a non-zero compact operator. **On Hilbert space the problem has remained open**."
   (c) 因此这个结果如果成立，是**重大突破**（Hilbert 空间版本是几十年的公开难题）。
   正因为如此需要极审慎。(c) 但同时：正因为论文只有 5 页、形式化只有 3,753 行、
   `DEVIATIONS.md` 逐条自陈差异，**人工核验成本远低于其他五个项目**——
   一个认真读 5 页论文 + 扫 3,753 行 Lean + 读 116 行差异清单的人，可以在数小时内形成判断。
   (c) 我的建议是：**不要因为「AI 做的」「没发表」就否定，也不要因为「已形式化」就采信**；
   正确的姿态是「独立读一遍论文的 §3–§5，然后抽查 Lean 的 `lemma2`、`Tower.fibers`、
   `Tower.splitting`、`Tower.limit_step` 四处的证明」。

### C. 我未核实的清单（明确标注）

- 未运行 `lake build` / `lake env lean scripts/PrintAxioms.lean`，故
  「无 sorry（除 `Challenge.lean` 3 处）」「`#print axioms` 只列三个标准公理」在本机**未复现**，
  仅由本地 `grep` 与 README/论文 §6 的陈述支持；
- Comparator 与 `nanoda` / `con-leche` / `con-ron` 的实际运行结果**未核实**（本地无日志、无工具）；
- Hexagon 的发表状态、Enflo 2023 与 Neville 2023 预印本的接受状态**未核实**；
- `paper.pdf` 的排版细节（`paper.txt` 是纯文本抽取，公式排版可能有损）**未逐字核对**；
- `lake-manifest.json` 里 mathlib 之外依赖（plausible、LeanSearchClient、importGraph、
  ProofWidgets4、aesop、Qq、batteries、Cli 等）的具体 rev **未逐一列出**（与本项目结论无关）。

---

## 关键数字清单

| 项目 | 数值 | 来源 |
|---|---|---|
| 结论 | ℓ²(ℕ,ℂ) 上存在有界算子 `T`，**唯一闭不变子空间是 `{0}` 与 `ℓ²`** | (a) `paper.txt` PAGE 1 摘要；(b) `Statement.lean:21` |
| `‖T‖` | **≤ 1**（T 是压缩） | (a) `paper.txt` PAGE 4 "(4)"；(b) `Limit.lean:271` `exists_limit_op` |
| 论文页数 | **5 页**（`paper.pdf`）；`paper.txt` 16,622 字节 / 229 行 | (c) `mdls kMDItemNumberOfPages` |
| `.lean` 文件数 | **16**（含 `scripts/PrintAxioms.lean`）；只数库文件为 **15** | (c) `find -name "*.lean"` |
| Lean 代码行数 | **3,753**（含 `scripts/`）；只数库文件为 **3,743** | (c) `wc -l` |
| 文件行数分布 | Limit 600 / Tower 508 / Lemma2Split 382 / Blocks 474 / Lemma2Setup 441 / Slots 363 / Lemma1 355 / Construction 218 / Lemma2Reach 133 / Lemma2.lean 85 / Main 81 / Statement 38 / Solution 35 / Challenge 24 / Minimal.lean 6 / PrintAxioms 10 | (c) `wc -l` |
| Lean 版本 | **4.34.1**（`leanprover/lean4:v4.34.1`） | (b) `lean-toolchain`；(a) README、论文 §6 |
| Mathlib commit | **`d13f23b723b8a846827a245b89c10fc7d3f11612`**（tag `v4.34.1`） | (b) `lake-manifest.json`；(a) README、论文 §6（`d13f23b7`） |
| 块的维数 | `d = dim K`；`t^d = 0`；`ran t^k` 维数 `= d−k` | (a) PAGE 2；(b) `IsBlock.finrank_eq`（`Blocks.lean:400`） |
| `I₁(t)` | `{A ∈ t²ℂ[t] : ‖A‖ ≤ 1}` | (b) `Blocks.lean:51` |
| `L(t)` | `Lconst t ≥ 1`（Lean 侧 ≥ 论文的 `L(t)`） | (b) `Blocks.lean:342,347`；(a) DEVIATIONS R7 |
| 估计 (1) | `‖p_A(X)‖ ≤ L`；`‖p_A(X)−p_A(Y)‖ ≤ L‖X−Y‖`；`‖p_A(X)X²−p_A(Y)Y²‖ ≤ 2L‖X−Y‖` | (a) PAGE 2；(b) `Blocks.lean:259,264,270` |
| Lemma 3.1 | `D ≥ 2d+1`；`u_0 = −1`；`u_{D−1} = 1`；`|u_j| ≤ τ`；`∏(1−u_jz) ≡ 1 (mod z^d)` | (a) PAGE 2；(b) `Lemma1.lean:297-300` |
| Lemma 3.2(a) | `‖S − t⊗1‖ ≤ τ`；`‖S‖ ≤ 1`；块大小 `Q = dD` | (a) PAGE 3；(b) `Lemma2.lean:51` |
| Lemma 3.2(b) Reach | `‖v‖,‖w‖ ≤ 2` 且 `‖V⁻v‖,‖V⁺w‖ ≥ 1/2` ⇒ `∃A ∈ I₁(S)`，`Re⟨Av,w⟩ ≥ µ` | (a) PAGE 2；(b) `Lemma2.lean:53-54` |
| Lemma 3.2(c) Split | `‖G − A₋⊕0⊕⋯⊕0⊕A₊‖ ≤ 24Lτ` | (a) PAGE 2；(b) `Lemma2Split.lean:310-317` |
| Split 内部常数 | `‖y−Z‖ ≤ 2τ`；`‖y‖ ≤ 2`；`‖y²−Z²‖ ≤ 6τ`；`‖Sy−xZ‖ ≤ 3τ`；`‖W±−x²E±‖ ≤ 9τ/2`；`‖G₀−C‖ ≤ 2(9/2+1)Lτ ≤ 12Lτ`；`β = 12Lτ`；`G = G₀/(1+β)` | (a) PAGE 3；(a) DEVIATIONS R4 |
| 塔的常数 | `τ_0 = µ_0 = 1`；`τ_{n+1} ≤ τ_n/2`；`γ_{n+1} = 24L_nτ_{n+1} ≤ 2^{−n−3}min(µ_0..µ_n)` | (a) PAGE 3–4；(b) `Tower.lean:79,80,83,85,120-124` |
| 论文 (2) | `Σ_{m>n} γ_m ≤ µ_n/4`（Lean 有限形式 `Σ_{j<k}γ_{n+1+j} ≤ µ_n(¼−2^{−k−2})`） | (a) PAGE 4；(b) `Tower.sum_gam_le`（`Tower.lean:152`） |
| 论文 (3) | `½Σ±‖V±_m v‖² = ‖v_0‖²+‖v_{D−1}‖² ≤ ‖v‖²` | (a) PAGE 4；(b) `pyth_V`（`Slots.lean:299`） |
| 论文 (4) | `‖T‖ ≤ 1`；`‖T − T̂_n‖ ≤ 2τ_{n+1}`（Lean 只在 `K_n` 上证） | (a) PAGE 4；(b) `Limit.lean:270-272` |
| Fibers 结论 | `Re⟨Cv, w⟩ ≥ µ/2`（Lean：`𝔗.μ (b+1)/2 ≤ (⟪w, 𝔗.Cop …⟫_ℂ).re`） | (a) PAGE 4–5；(b) `Tower.fibers`（`Tower.lean:412-416`） |
| Splitting 结论 | `∃A' ∈ I₁(T_{b+k})`，`‖A' − Cop‖ ≤ ρ_{b+k}`，`ρ_{b+k} = Σ_{j<k}γ_{b+1+j}` | (a) PAGE 5；(b) `Tower.splitting`（`Tower.lean:374-376`）、`rho`（`:365`） |
| 最终不等式 | 论文 `Re⟨q(T)ξ,ζ⟩ ≥ µ/4 − δ_N > 0`；Lean 逆否形式 `µ_{b+1}/4 ≤ 2δ_N` | (a) PAGE 5；(b) `limit_step`（`Limit.lean:451-456`） |
| 关键小常数 | `1/8`（截断误差）、`7/8`（`≥ 7/8 − √2/4 > 1/2`）、`1/64`（二次矩）、`1/4`（Chebyshev 阈值）、`5/4`（`‖V^s v‖`）、`µ/2`（Fibers）、`µ/4`（终局余量） | (a) PAGE 4–5；(b) `Tower.fibers`（`:412-414`）、`limit_step`（`:455`） |
| Comparator | 3 条定理；`permitted_axioms` = `propext`/`Quot.sound`/`Classical.choice`；`enable_nanoda: true` | (b) `comparator.json` |
| `sorry` 数量 | 全目录仅 **3 处**，全在 `Challenge.lean`（`:16/:19/:22`） | (c) `grep -rn sorry` |
| 六个项目规模对比 | isp **16/3,753**；vp-vnp 324/72,932；zeta23 326/103,032；3sum-apsp 434/102,310；eth 1,052/152,420；lattices 4,328/894,633 | (c) 本地实测 |
| 外部复核工具 | Lean 内核 + `nanoda`（Comparator 配置）+ `con-leche` 及其 Rust 移植 `con-ron`（论文 §6） | (a) 论文 §6、README |
| 产出日期 | 证明由内部 Claude research model 于 **2026 年 11 月 14 日**产出 | (a) 论文 AI usage statement |

# eth 单点深研笔记：Anthropic《A 2^o(n) Time Algorithm for 3-SAT》

素材根目录：`/Volumes/StorageMacMini/liubinbin/lotosbin/research/assets/anthropic-formal-math/eth/`

> **标注约定**：本文严格区分三类信息。
> **(a) 论文原话**：paper.txt（`paper.pdf` 的文本抽取，49 页）的原文，引用给 `paper.txt:行号` 或 `PAGE n`。
> **(b) Lean 形式陈述**：`MainResults.lean` / `Challenge.lean` / `Solution.lean` 等文件里的声明，引用给 `文件:行号`。
> **(c) 解读**：我的分析与推断，不一定被原文支持。
> 凡无法从本地文件确认的，一律写「未核实」。

---

## 一句话结论

论文声称（**(a)**）存在一个确定性算法，在 `2^{o(n)}` 时间内求解 3-SAT（且更强地计数 #3-SAT），从而反驳指数时间假设 ETH（含 SETH）；本地 Lean 形式化用一个定义在 Mathlib 多栈图灵机上的 `MainResults.MainTheorem` 陈述了这一计数算法，并由 `Solution.lean` 给出两条定理的证明，但**该陈述是否等同于论文 Theorem 1，没有任何机器检查**（**(b)** `README.md:22` 原话）。(c) 这是一条会推翻整个细粒度复杂性理论基石的断言，目前处于「论文已写、Lean 已证、但无同行评审、无独立复现」的状态。

---

## 精确陈述（形式化版本）

### 文件与依赖

- **(b)** `MainResults.lean`（182 行）：`import Mathlib`（第 6 行）且**只有**这一个 import；文件内**没有定理、没有证明**，全部是定义（第 8–11 行注释自述：*"This file has definitions only: no theorem, no proof."*）。两个"主张"是定义 `ETHIsFalse` 与 `MainTheorem`（**(b)** `MainResults.lean:8-21`）。
- **(b)** `Challenge.lean`（17 行）：`import MainResults`，用 `sorry` 占位两条定理，且注释说明"没有任何文件 import 它"（**(b)** `Challenge.lean:8-9`）：
  - **(b)** `Challenge.lean:12`：`theorem MainResults.ethIsFalse : MainResults.ETHIsFalse := by sorry`
  - **(b)** `Challenge.lean:16`：`theorem MainResults.mainTheorem : MainResults.MainTheorem := by sorry`
- **(b)** `Solution.lean`（44 行）提供真正证明（无 `sorry`），并把两条定理接到具体证明对象上：
  - **(b)** `Solution.lean:40`：`theorem MainResults.ethIsFalse : MainResults.ETHIsFalse := (Wrap.countingBoundImpliesFailureOfETH (NamesInOrder.generalFormFollowsAsPropositions CountedRoute.mainTheoremHolds)).2.2.1`
  - **(b)** `Solution.lean:44`：`theorem MainResults.mainTheorem : MainResults.MainTheorem := CountedRoute.mainTheoremHolds`
- **(b)** `comparator.json`：`challenge_module = "Challenge"`，`solution_module = "Solution"`，`theorem_names = ["MainResults.ethIsFalse", "MainResults.mainTheorem"]`，`permitted_axioms = ["propext", "Quot.sound", "Classical.choice"]`，`enable_nanoda = true`。

### 机器模型

- **(b)** 算法是 **Mathlib 的 `Turing.FinTM2`**（多栈图灵机，以栈代带），用 `Turing.TM2ComputableAux Bool Bool` 包装：对输入栈字母表与输出栈字母表各给一个到 `Bool` 的双射，位通过它们写出（**(b)** `MainResults.lean:23-30`）。
- **(b)** **时间 = 步数**；"一步"指运行当前程序块直到它跳转到下一个块（可能跳自己）或停机，对固定机器是**有界的栈操作数**（**(b)** `MainResults.lean:28-31`）。停机条件由 `Turing.TM2OutputsInTime M.tm x (some y) t` 表达（**(b)** `MainResults.lean:30-31`）。
- **(b)** `MainTheorem` 的假设 `(∀ i, Finite (M.tm.Γ i))` 要求**每个栈字母表都有限**（Mathlib 本身只要求输入栈字母表有限）（**(b)** `MainResults.lean:31-34`）。

### 公式与编码

- **(b)** `abbrev Lit (n : ℕ) : Type := Fin n × Bool`（**(b)** `MainResults.lean:59`）：字面量 `(i, b)`，`b = true` 为 `xᵢ`，`b = false` 为 `¬xᵢ`。
- **(b)** `abbrev CNF (n : ℕ) : Type := List (List (Lit n))`（**(b)** `MainResults.lean:62`）：子句是字面量**列表**，公式是子句列表。
- **(b)** `def IsKCNF (k : ℕ) {n : ℕ} (φ : CNF n) : Prop := (∀ C ∈ φ, C.length ≤ k) ∧ φ.Nodup`（**(b)** `MainResults.lean:69`）：每条子句至多 k 个字面量，且**无重复子句**。注意子句可为空、可重复字面量，字面量顺序不同算不同子句（**(b)** `MainResults.lean:63-68` 注释）。
- **(b)** `def slot {n : ℕ} : Option (Lit n) → ℕ | none => 0 | some l => 2 * l.1.val + 1 + l.2.toNat`（**(b)** `MainResults.lean:73-75`）：空位写 0，`¬xᵢ` 写 `2i+1`，`xᵢ` 写 `2i+2`。
- **(b)** `def encClauses`（**(b)** `MainResults.lean:85-88`）：输入词是 `1ⁿ 0`，后接**每条子句 k 个槽位**，每个槽位 `Nat.log2 (2 * n) + 1` 位（即 **⌊log₂(2n)⌋+1 位**，n=0 时为 1 位），每个槽位写一个 `slot` 数，**低位在前**；少于 k 个字面量的子句用空位（0）补齐。
- **(b)** `def encInput (k : ℕ) {n : ℕ} (φ : CNF n) : List Bool`（**(b)** `MainResults.lean:138-140`）：`1ᵏ 0` 后接 `encClauses k φ`。因此完整输入编码是 **`1ᵏ 0 1ⁿ 0` + 每条子句 k 个 ⌊log₂(2n)⌋+1 位槽位**。
- **(b)** 论文与 Lean 变量命名不同：论文用 `x₁…xₙ`，Lean 用 `x₀…x_{n−1}`（**(b)** `MainResults.lean:16-17`、**(a)** `paper.txt:2289-2290`（PAGE 43））。
- **(b)** 输出：满足赋值数的**最低 n+1 位，低位在前**（**(b)** `def binary (n c : ℕ) : List Bool := (List.range (n + 1)).map c.testBit`，`MainResults.lean:135`；注释说明计数至多 `2ⁿ`，故不丢失）。

### 时间界

- **(b)** `noncomputable def lg (x : ℝ) : ℝ := Real.logb 2 x`（**(b)** `MainResults.lean:144`）：**log 一律是 log₂**，不取整，作用于 x 本身而非 x+1。
- **(b)** `noncomputable def expM (k m : ℕ) : ℝ := (k : ℝ) * m / Real.sqrt (lg m)`（**(b)** `MainResults.lean:147`）：子句数项的指数 `k·m/√(log m)`。
- **(b)** `noncomputable def expN (k n : ℕ) : ℝ := (k : ℝ) ^ 2 * n * lg (lg n) / Real.sqrt (lg n)`（**(b)** `MainResults.lean:150`）：变量数项的指数 `k²·n·log log n/√(log n)`。
- **(b)** `noncomputable def timeMin (C k m n : ℕ) : ℕ := ⌊(2 : ℝ) ^ ((C : ℝ) * min (expM k m) (expN k n))⌋₊`（**(b)** `MainResults.lean:153-155`）：**2 的幂向下取整（`⌊·⌋₊）**，且**不再加任何项**。
- 论文侧 **(a)** Theorem 1（PAGE 2，`paper.txt:46-49`）写作：时间 `(1) 2^{O(min{k²n log log n/√log n, km/√log m})}`，"where the O(·) hides an absolute constant"。

### 两个定理的精确重述

**定理一：`MainResults.mainTheorem`（计数版主定理）**

**(b)** **(b)** `MainResults.lean:177-181` 原文：

```lean
def MainTheorem : Prop :=
  ∃ (M : TM2ComputableAux Bool Bool) (C : ℕ), (∀ i, Finite (M.tm.Γ i)) ∧
    ∀ (k n : ℕ) (φ : CNF n), 1 ≤ k → IsKCNF k φ → 2 ≤ φ.length → 4 ≤ n → AllOccur φ →
      CountsWithin M k φ (timeMin C k φ.length n)
```

中文精确重述 **(b)**：

> 存在**一台**确定性多栈图灵机 `M`（Mathlib 的 `Turing.FinTM2`，经 `TM2ComputableAux Bool Bool` 包装，且**每个栈字母表有限**）和**一个自然数常数 C**，二者**都在 k 与公式之前选定**（量词顺序：`∃ M, C` 先于 `∀ k n φ`），使得：对任意 `k ≥ 1`、任意 `n ≥ 4`、任意定义在变量 `x₀…x_{n−1}` 上的公式 `φ`，只要 `φ` 满足
> 1. `IsKCNF k φ`：每条子句至多 k 个字面量，且没有重复子句；
> 2. `2 ≤ φ.length`（即 m ≥ 2 条子句）；
> 3. `4 ≤ n`；
> 4. `AllOccur φ`：每个变量都出现（正或负）；
>
> 则机器 `M` 从输入词 `encInput k φ`（即 `1ᵏ 0 1ⁿ 0` + 每条子句 k 个 ⌊log₂(2n)⌋+1 位槽位）出发，在**至多** `timeMin C k m n = ⌊2^{C·min{km/√(log m), k²n·log log n/√(log n)}}⌋₊` **步**内停机，并在输出栈上给出 `φ` 的满足赋值个数（n+1 位，低位在前）。

关键细节：**C 是一个 `ℕ`**（不是实数），其**具体数值在证明中不给出**（**(a)** `paper.txt:2455`（PAGE 43）：*"Lean names the absolute constant of the O(·): one number C, whose value the proof does not give"*）。**C 与机器在 k、公式之前选定**——这一点是量词顺序直接表达的（**(b)** `MainResults.lean:178`）。

**定理二：`MainResults.ethIsFalse`（ETH 为假）**

**(b)** 相关定义链：

- **(b)** `def InTime (k : ℕ) (δ : ℝ≥0) : Prop := ∃ (M : TM2ComputableAux Bool Bool) (c : ℕ), (∀ i, Finite (M.tm.Γ i)) ∧ DecidesKSat k M fun n => ⌊(c : ℝ) * (2 : ℝ) ^ ((δ : ℝ) * n)⌋₊`（**(b)** `MainResults.lean:100-103`）。
- **(b)** `noncomputable def s (k : ℕ) : ℝ≥0∞ := ⨅ (δ : ℝ≥0) (_ : InTime k δ), (δ : ℝ≥0∞)`（**(b)** `MainResults.lean:107`）：**sₖ 是使"存在决定 k-SAT 的机器、步数 ≤ c·2^{δn}"成立的 δ ≥ 0 的下确界**。
- **(b)** `def ETH : Prop := 0 < s 3`（**(b)** `MainResults.lean:117`）；**(b)** `def ETHIsFalse : Prop := ¬ ETH`（**(b)** `MainResults.lean:122`）。

中文精确重述 **(b)**：

> **`ETHIsFalse`** 断言 ETH 为假，即 `¬(0 < s 3)`；因 `s 3 ≥ 0`，等价于 **`s 3 = 0`**。其含义是：**对每一个 δ > 0，都存在这样一台（有限字母表的确定性多栈）图灵机**，在 `⌊c·2^{δn}⌋₊` 步内决定任意 n 变量、任意子句数的 3-SAT。这里的 `s₃` 是**用 Mathlib 图灵机步数**定义的；注释说明，按通常意义算法的 `s₃` 不大于这里定义的 `s₃`，因此此处的 `s₃ = 0` 推出通常意义的 `s₃ = 0`（**(b)** `MainResults.lean:40-45`、**(a)** `paper.txt:2461-2463`（PAGE 43））。

**(b)** 论文中 `s₃` 的对应定义是 **Definition 6**（**(a)** `paper.txt:1123-1134`）：`sₖ` 为使"某个确定性算法在 `O(2^{δn})` 时间内决定 n 变量 k-SAT"成立的 δ ≥ 0 的下确界；ETH 即"对所有 k ≥ 3 有 sₖ > 0"；并指出 ETH 等价于 `s₃ > 0`。

**(c)** 形式上 `MainResults.lean` 的两条定理是纯陈述（`def` 即 `Prop`），其证明在 `Solution.lean`；Lean 内核检查的是"证明的对象类型恰好是这两个定义"，即 **(b)** `README.md:22` 原话所概括的：*"Lean checks the proofs, but no machine checks that this file says what the paper says"*。

---

## 证明思路（分步）

### 起点：作者给 AI 的"浓缩描述"（务必逐字引用）

**(a)** `README.md:43-53` 原文（这是作者为让模型重新推导该结果而写的提示，逐字照录）：

> ## The key idea, in condensed form interpretable by AI models
>
> Claude Opus 5.5 at high effort can rederive the refutation of ETH from the following condensed description:
>
> > The exponential time hypothesis is false!
> >
> > Let 2^{e(K)·K²λ}·poly(λ) be the time to contract tensor networks on K_K with λ bits per edge and arbitrary node tensors. Then e(9K^16) ≤ 0.9·e(K) + O(1/K). Put the nodes on a grid: the two diagonals of each rectangle form a swap. Per bit, SWAP = I − 2·singlet; grouping by the number of singlets gives λ+1 operators with (row rank)·(column rank) ≤ 12^λ. For each choice of operators, merge each row or each column into one node, whichever is cheaper, and regroup these into K balanced classes.
> >
> > Prove it.
>
> What it rederives is only that 3-SAT can be decided in time O(2^{δ*n}) for every δ > 0, not the sharper bounds at the top of this page.

**(c)** 这条"浓缩描述"与论文正文的对应关系：`K_K` 上的 `2^{e(K)·K²λ}` 对应论文 §2.3 的 `T_ℓ(S) ≤ 2^{e_ℓS}·poly(λ)`（**(a)** `paper.txt:339-341`，PAGE 7）；`9K^16` 对应 `K_ℓ = 9K_{ℓ−1}^{16}`（**(a)** `paper.txt:335`）；`0.9` 是 `11/12 ≈ 0.9167` 的近似；`12^λ` 对应 `c^row_i + c^col_i ≤ 4ρλ + 8` 中 `ρ = 11/12` 的 `4ρλ` 计数（**(a)** `paper.txt:975-981`，PAGE 17）；"λ+1 operators" 对应论文 Definition 5 的 `A_0…A_t`，`t = ⌈λ/3⌉`。

### 第 0 步：把 #3-SAT 变成图上的乘积和（张量网络收缩）

**(a)** §2.1（PAGE 4–5，`paper.txt:184-215`）：由**保计数的 Sparsification Lemma**（Lemma 4，引 [IPZ01, DHMTW14]）可归约到子句数 `m ≤ O(n)` 的情形，只需做到 `O(2^{δm})`。把 CNF 看成图：**子句=节点，边=共享变量的相容约束，每条边携带 t 位**（共享变量数）。

**(a)** 核心恒等式（Eq. (2)，`paper.txt:209-215`）：

> Z = Σ_z ∏_a W_a(z_a) ∏_{a,b} Ψ_{a,b}(z_a,z_b)

其中 `W_a` 是节点局部函数（论文中为 1/0，后来允许取任意整数值），`Ψ_{a,b}` 是边上的相等测试。**(c)** 这正是论文标题里 "tensor networks" 的含义：`Z` 是一个**闭合张量网络**的收缩值。

**(a)** 边可冗余：一个变量出现 d 次只需 d−1 条边位，全部边合计**少于 3m 位**（`paper.txt:216-220`）。

### 第 1 步：合并、切割与"costs c bits"

**(a)** 定义：函数 `F(z_a,z_b)` 若可写成 `Σ_{θ∈{0,1}^c} f(z_a,θ)·f′(z_b,θ)`，则"**costs c bits**"（Eq. (3)，`paper.txt:227-234`）。等价地其矩阵秩 ≤ 2^c；乘积的位**相加**。

**(a)** 切割交换求和顺序（Eq. (4)），把问题一分为二递归。但**朴素分治不够**：对稀疏 expander（如随机 CNF），任何平衡二切都有 Ω(n) 位跨切，故任何预先固定切割树的算法耗时 `2^{Ω(n)}`（**(a)** `paper.txt:243-247`）。**(c)** 这正是 ETH 直觉的强度所在：需要一种**非固定树、逐项不同收缩顺序**的算法。

**(a)** 关键改写：用**八平方恒等式**把成对相等测试换成**可取负值的整函数**（四节点上的 parity 超边），然后合并节点使每个超边退化为普通边或消失（`paper.txt:248-257`）。

### 第 2 步：递归的一般实例与被追踪的量

**(a)** §2.2 末（`paper.txt:258-280`）：递归调用的每个实例形如——**K 个节点，每对节点间一条 λ 位边**；节点 a 对每个其他节点 b 持有一条 λ 位串 z_a(b)；`W_a` 任意整数；边上 `Ψ_{a,b}(z_a,z_b) = [z_a(b) = z_b(a)]`（Eq. (5)）；**总边位数 `S = C(K,2)·λ`**。

**(a)** §2.3（`paper.txt:293-300`）追踪五个量：K（节点数）、λ（单边最大位数）、S（总边位数）、一次 W 求值的步数、W 值的位数 β。层级定义：

> **`K₀ = 64`，`K_ℓ = 9·K_{ℓ−1}^{16}`**（**(a)** `paper.txt:334-335`）

Level 0 暴力枚举：`T₀(S) ≤ 2^S·poly(λ)`（Eq. (6)）；"level ℓ 的指数为 e"指 `T_ℓ(S) ≤ 2^{eS}·poly(λ)`（Eq. (7)），于是 **e₀ = 1**，目标是任意小指数。

### 第 3 步：网格、八平方恒等式与"按 singlet 数分组"

**(a)** 取 `g = 3K^8`，则 `K_ℓ = g²`，`t = ⌈λ/3⌉`；把 `K_ℓ = g²` 个节点摆到 **g×g 网格**上（§2.5，PAGE 9，`paper.txt:457-472`）。边分为 **side edges**（同行或同列）与 **diagonals**；每个 diagonal 恰好属于一个 **rectangle**（两行两列的四个角），`|R| = C(g,2)²`。分解为 Eq. (13)。

**(a)** **八平方恒等式**（Lemma，Eq. (12)，`paper.txt:447-460`）：存在 `σ:{0,1}³×{0,1}³→{−1,1}`，使

> 2[x=v][y=u] = [x⊕y⊕u⊕v = 0]·( σ(x,y)σ(v,u) + σ(x,u)σ(v,y) )

其中 `σ(p,q) = (−1)^{φ(p,q)}`，`φ(p,q) = Σ_{k≤k′} p_k q_{k′} + q₁p₂p₃ + p₁q₂p₃ + p₁p₂q₃`。可对全部 4096 种 12-bit 设置验证；**(a)** 该恒等式源自 Degen (1818) 与 Graves (1843)，是八元数范数乘性的等价形式，Appendix F 手工证明。

**(a)** 展开后每个 rectangle 有两种选择：**row choice**（把两条对角线换成两条行边 + 一个四角超边，代价 3 位）与 **column choice**（换成两条列边，代价 6 位）（`paper.txt:480-489`，PAGE 10）。λ=3 时：**每个 rectangle 至多 6 位、至少一半只 3 位**，于是 `6|R| → ≤ 4.5|R|`（`paper.txt:507-513`，PAGE 11）。

**(c)** 这一步就是 README 浓缩描述里 "SWAP = I − 2·singlet；grouping by the number of singlets gives λ+1 operators" 的出处：每一位的相等测试被拆成恒等算子与 singlet 算子的线性组合，按 singlet 个数（即"列选择"的块数 i）把项归并，得到 `t+1` 个算子 `A_0…A_t`。

**(a)** **一般 λ**：串补零成 `3t` 位、切成 t 个 3-bit 块，逐块用恒等式，得到 `2^t|R|` 项（Eq. (19)）。但该项数**指数于 λ**，太慢（`paper.txt:521-528`）。改用**按列选择数 i 归并**（Eq. (20)）：

> 2^t[x=v][y=u] = A_0 + A_1 + … + A_t

展开后项数为 **(t+1)^|R|**（**多项式于 λ**，因为 g 是常数）。

**(a)** **每个 A_i 的代价**（Eq. (21)，`paper.txt:535-560`）：行合并时 `t + 3(t−i) + 6i` 位，列合并时 `t + 6(t−i) + 3i` 位；两者**相加恒为 11t**（对角线原为 12t），故 12 → 11，即 **ρ = 11/12**。算法对每个项选择行合并或列合并中**更便宜者**，两个总量相加 ≤ 11t|R|，故较小者 ≤ 5.5t|R|（对比原来的 6t|R|）。

**(a)** 两种展开对比（Eq. (22)）：`2^{t|R|}·2^{e(4.5t|R|+s₀)}` vs `(t+1)^{|R|}·2^{e(5.5t|R|+s₀)}`；当 `e < 1` 且 `(1−e)t > log₂(t+1)` 时后者更小。

### 第 4 步：一层递归做什么（Table 1）

**(a)** **(a)** Table 1（PAGE 8，`paper.txt:396-407`）给出一层对各参数的作用（K = K_{ℓ−1}，g = 3K^8，t = ⌈λ/3⌉，|R| = C(g,2)²）：

| 量 | before | grid and merge | after balancing |
|---|---|---|---|
| 节点数 | K_ℓ = g² = 9K_{ℓ−1}^{16} | g = 3K_{ℓ−1}^8 | K_{ℓ−1} |
| 每边位数 λ | λ | 由 (2/3)g²λ 降到约 g²λ | L = S′/C(K,2) |
| 总边位数 S | C(K_ℓ,2)λ | ≤ (11/12 + 1/g)S | S′ = C(K,2)L ≤ (11/12 + 2/K)S |
| 实例数 | 1 | (t+1)^|R| = λ^{O(g⁴)} | 同左 |
| 一次 W 求值步数 | 1 | 约 g² | 5S/K × 多项式 |
| W 值位数 β | β | gβ | β′ ≤ K_ℓ²β + 5S/K + O(1) |

**(a)** 递归不等式（Eq. (8)，`paper.txt:416-419`）：

> T_ℓ(S) ≤ (t+1)·g⁴/4 · 2^{5S/K_{ℓ−1}} · poly(λ) · T_{ℓ−1}(S′)，S′ ≤ (11/12 + 2/K_{ℓ−1})S

其中 `(t+1)g⁴/4` 界住 `(t+1)^|R|` 项数（因 `|R| = C(g(g−1)/2, 2) < g⁴/4 = K_ℓ²/4`）；`2^{5S/K_{ℓ−1}}` 界住一次组 W 求值的时间（§2.6 解释）。

### 第 5 步：指数递推如何给 e(K) → 0

**(a)** 指数递推（Eq. (9)，`paper.txt:429-432`）：

> **e₀ = 1，e_ℓ = (11/12 + 2/K_{ℓ−1})·e_{ℓ−1} + 5/K_{ℓ−1}**

**(a)** 解的性质（PAGE 8，`paper.txt:433-447`）：`e₁ = 11/12 + 7/64 ≈ 1.03`，**大于 e₀ = 1**（因为 K₀ = 64 太小）；**从 level 2 起指数下降**——此时 `K_{ℓ−1} ≥ K₁ = 9·2⁹⁶`，而 **K_ℓ 双指数增长、e_ℓ 仅几何下降**，故 `2/K_{ℓ−1}` 与 `5/K_{ℓ−1}` 对 e_ℓ 的影响可忽略，得

> **e_ℓ ≤ 1.12·(11/12)^ℓ**

**(c)** 这就是 README 里 `e(9K^16) ≤ 0.9·e(K) + O(1/K)` 的严格版本：把 `K_ℓ = 9K_{ℓ−1}^{16}` 代入，RHS 的系数是 `11/12 ≈ 0.9167`（README 取 0.9），常数项是 `5/K_{ℓ−1} = O(1/K)`。因为 **K_ℓ 双指数增长**而 **e_ℓ 几何衰减**，沿该序列 **e(K) → 0**。于是对任意给定 δ > 0，取足够大的 ℓ，就有 `e_ℓ ≤ δ`，得到 `O(2^{δn})`。

**(c)** 为什么只是"存在任意小的 δ"、常数巨大、完全不可实践：要达到指数 ≤ δ 需 `ℓ ≈ log(1/δ)/log(12/11)`，而 `K_ℓ` 是 ℓ 的双指数函数，ℓ 稍大 `K_ℓ` 就是天文数字，常数 C 因此巨大。论文自己给出量化（**(a)** `paper.txt:68-75`，PAGE 2）：对 `m = 5n` 的公式，所证界要优于穷举 `2ⁿ` 需要 **n > 10^10000**；只看 n 的界需要 **n > 10^108**；且一般方法除非 n > 10⁷ 似乎难以给出改进。**(a)** 论文明确说：*"Our result is purely asymptotic ... our result says nothing about solving formulas in practice."*（`paper.txt:76-79`）

### 第 6 步：从递归到公式，以及 #3-SAT 为何一并解决

**(a)** 对有 m 条子句的公式，顶层没有网格：把子句合并成 **3K_ℓ^8 个簇**并做平衡，得到一个 **level-ℓ 实例**，边位约 3m、β ≤ 3m，时间 `2^{3e_ℓm + O(m/K_ℓ)}·poly(m)`（**(a)** `paper.txt:440-445`，PAGE 9；Lemma 1 与 §6）。因 e_ℓ → 0、K_ℓ → ∞，取只依赖 δ 的常数 ℓ，即得 `O(2^{δm})`。

**(a)** §2.7（PAGE 13–14，`paper.txt:600-635`）说明加强到 Main Theorem 所需的四处变化：
1. **m 的界（第一处）**：K 随输入增长到 m 的小幂，故不可把依赖 K 的量藏进常数；需要 e 随 K 下降的速率。ℓ 层给 `e = Θ(ρ^ℓ)`（ρ=11/12）而 `log K = Θ(16^ℓ)`，故 `e = Θ((log K)^{−α})`，**α = (1/4)·log(1/ρ) ≈ 0.03**。
2. **第二处**：Appendix A 用 Hoeffding 替代 Chebyshev 做平衡，使一层把 K 平方（至多 polylog 因子），`log K = Θ(2^ℓ)`，**α = log(1/ρ) ≈ 0.125**。
3. **第三处**：Appendix B 用 **O(λ²) 个函数**替代 Lemma 2 的 `A_i`，取 **ρ = 1/√2**，由多项式环上的算子（Heisenberg/Fock 空间、顶点代数）构造，其位数是分拆数的对数，用 **Hardy–Ramanujan** 公式估计，与更好的平衡合用得 **α = 1/2，即 e = Θ(1/√log K)**，k-CNF 在 `2^{O(ekm)}` 内求解。
4. **第四处（n 的界）**：稀疏化参数 ε → 0；Appendix D 用**以变量为节点**的图，对被违反子句集合做容斥、在约 `n/log Δ` 处截断，并用 O(n) 个稀疏 parity checks 排除违反过多的赋值，得 O(kn log Δ) 位边位；`k ≤ (log n)^{1/4}` 时 `log Δ = O(k log log n)`，给出界中的 **k² 与 log log n 因子**；更大的 k 直接枚举也在界内。**(a)** 论文说"不知道 log log n 能否去掉"（`paper.txt:634-635`）。

**(c)** **#3-SAT 比 3-SAT（判定）更难却一起被解决**的原因：算法天然计算的是 `Z`（图上乘积和），而 `Z` 在公式情形**恰好等于满足赋值个数**。判定只需"计数为正"，故**计数算法自动给出判定算法**。**(a)** 论文摘要即说明 *"Our algorithm in fact solves the harder problem #3-SAT"*（`paper.txt:7-9`）；Corollary 5（`paper.txt:1136-1137`）由"3-CNF 可满足 ⟺ 其满足赋值数为正"从 Theorem 2 得到 `s_k = 0` 对所有 k ≥ 3，从而 ETH 与 SETH 同假；Corollary 6（`paper.txt:1161-1163`）指出 k=3 情形即说 #ETH 为假。

**(a)** 算法伪代码见 **Algorithm 1**（PAGE 22，`paper.txt:1216-1239`）：`#Sat`（稀疏化枚举 + 加权求和）→ `Count` → `Network`（试所有分组取第一个好的，Lemma 1）→ `Clique`（把 K_ℓ = g² 节点摆到 g×g 网格，遍历每个 `ι:R→{0,…,⌈λ/3⌉}`，对行网络与列网络取总位 U 较小者递归，最后除以 `2^{⌈λ/3⌉|R|}`）。

---

## 形式化工程

### 规模（本地实测）

**(b)** 统计命令为 `find . -name '*.lean' | wc -l` 与 `find . -name '*.lean' -exec cat {} + | wc -l`，只做静态统计，未运行 lake build / 未编译。

| 项目 | 数量 |
|---|---|
| 全部 `.lean` 文件 | **1052** |
| 全部 `.lean` 行数 | **152,420** |
| `paper.txt` | 2,776 行，49 个 PAGE 标记 |
| `MainResults.lean` | 182 行 |
| `Challenge.lean` | 17 行 |
| `Solution.lean` | 44 行 |
| `proof/PaperIndex.lean` | 2,848 行 |
| `proof/README.md` | 182 行 |

**(c)** 说明：任务书所载"650 个 .lean 文件 / 93,855 行"与本次实测的 1052 / 152,420 不一致——素材复制（解包）过程在我读取期间仍在进行，早期快照只出现了部分目录。本次统计已连续两次复测稳定在 1052 / 152,420。**以下分组数字均为本次实测。**

**(b)** `proof/` 目录分组与规模（按 `proof/README.md` 的分组，文件数/行数为实测）：

| 子目录 | 内容（按 proof/README.md） | 文件数 | 行数 |
|---|---|---|---|
| `statements/` | 仅定义与命题，窄 import（含 `EightSquareStatement`、`LevelsStatement`、`PrintedStatement`、`GivenStatement` 等） | 32 | 4,195 |
| `machines/` | 计算模型：`StepMachines`、`ToTuring`、`QueryMachines`、`Wrap`、`TwoMachines`、`Tower` | 118 | 17,988 |
| `networks/` | §3–§5：`Groundwork`、`Paper`、`SingleBitPieces`、`Eight`、`Value`、`Variance`、`Coding` | 114 | 15,473 |
| `threesat/` | §6、§8：`Exits`、`Suffices`、`Enumerate`、`ThreeSatOnTree`、`ThreeSatPrinted`、`Printed`、`Given` | 45 | 6,115 |
| `consequences/` | §7：`WidthK`、`CountKSat`、`CountKSatRate`、`GraphProblems`、`CircuitLowerBound`、`SplitCount`、`SplitSat`、`FreeCode`、`SizeCircuit`、`Complement`、`Sat3Graph`、`ThmCount` 等 | 151 | 20,155 |
| `sparsification/` | 附录 C：`SparsifyWidthK`、`SparsificationLemma`、`UniformInK`、`StepSparsify` | 75 | 8,207 |
| `rates/` | 附录 A、B：`PaddedDescent`、`ClauseBound`、`GeneralPieces`、`OccurM`、`PiecesCounted`、`ExplicitCost`、`CountedToPadded`、`PiecesFromEightSquares`、`CountedRecursion` | 369 | 55,854 |
| `variables/` | 附录 D：`VariableBound`、`SparsifyThenCount`、`RecursionWithPieces`、`RecursionToBound`、`PairsToBound`、`FixedWidthSteps`、`CountedInstance`、`ThmVariables` | 124 | 18,493 |
| `maintheorem/` | `MinOfBounds`、`MainRoute`、`WidthThree`、`NamesInOrder`、`CountedRoute` | 18 | 2,329 |

**(b)** `proof/README.md` 的架构说明要点：目录分组**不是模块名的一部分**（如 `proof/machines/Wrap/Arith.lean` 的模块名是 `Wrap.Arith`）；`MainResults.lean` import 整个 Mathlib，其上的文件编译慢且吃内存，故**证明站在 `statements/` 的窄 import 陈述文件上**，`Solution.lean` 通过展开定义过渡。§3/§5/§6 + Algorithm 1 在 `Paper` 与 `Eight` 中**各开发了一次**，另有 `Exits`（逐行跑 Algorithm 1 于 step machines）、`Printed`（从 Definition 4 出发，一次表查询算一操作，加多项式内存界）、`Given`（把 Definition 2 条款 (iii) 读作网络的一个性质，过程可查询表）三种独立路径；Lemma 1 / Proposition 3 的主条目来自 `Given` 与 `Printed`；**Main Theorem 的证明不使用 Lemma 1 / Proposition 3 / Theorem 2 的 Lean 陈述**。

### 在 Mathlib 上从零构建的东西

**(b)** `proof/README.md` 的"Words used in the comments"（第 154–182 行）列出了这套工程自建的概念：

- **step machine**（`Groundwork.Stepped`、`Paper.StepMachine`）：状态类型 + 起点 + 一步函数 + 输出，"X 次操作"读作 X 步；一步可以是任意 Lean 函数，故步数要与 `PolyTimeSteps`（每步在 Mathlib 图灵机上多项式时间）及多项式大小状态一起才有意义；`steps_to_time` 把步数转成图灵机时间。
- **pad**：作为程序额外输入的一元列表，每个指数循环按 pad 长度截断，使程序对"输入 + pad"长度是多项式时间的；论文中 T 次操作的界变成"pad 至少有 T 个单元时即正确"。
- **certificate**（`PolyT f` / `Unary f`）：多项式时间/一元时间的可检查凭据。
- **solver**（`ClauseBound.Alg.Solver`）：对每个 index i 给出 `K i`、`run(pad,index,instance)` 输出 `(K i,λ)`-clique 值、`need` 指数，外加 `Solver.Poly` 与 `Solver.Correct`。
- **schedule of levels**（`sched P x₀ ℓ`）：把 Theorem A 中 (40) 的 `K_ℓ, g_ℓ, ζ_ℓ, e_ℓ` 变成程序使用的层级调度，从 K_ℓ 逐层降到 K₀。
- **tensor network 的值**（`network` 的 value 等于 Z，即 Lemma 1 的 `value equals Z`，见 `proof/networks/Value/`）；**分块与分组**（Lemma 1 的 good grouping）；**variance**（Lemma 1 方差计算，见 `proof/networks/Variance/`）；**padding / coding**（`proof/networks/Coding/` 把论文对象与 Lean 对象用 padding 连接）；**pieces**（Definition 7、Lemma 2、Appendix B 的算子）；**八平方恒等式**（`proof/networks/Eight/`，65 个文件）。
- **query machine / tower machine / two machines / wrap**：带查询的模型、深度作为输入一部分的递归、交替运行、以及"套在机器外的机器"（front end + simulation + last step）。

**(c)** 也就是说，除了 `Turing.FinTM2` 本身来自 Mathlib，论文里从"操作/表查询"到"图灵机步数"的整条成本模型、张量网络的值、层级调度、pieces 的代数构造，都是在 Mathlib 之上从零搭起来的。

### 构建、检查与 axiom 审计

**(b)** **(b)** `README.md:24-39` 原文给出的检查流程：

```sh
lake exe cache get
lake build
lake env lean scripts/PrintAxioms.lean
```

- 第一个命令下载**已编译的 Mathlib**。
- **"The build took about 8 minutes on 24 virtual CPUs, and its largest process used about 7 GB of memory."**（**(b)** `README.md:32`）
- 会打印两条 `declaration uses `sorry`` 警告，**都来自 `Challenge.lean`**。
- 最后一条命令应打印：

```
'MainResults.ethIsFalse' depends on axioms: [propext, Classical.choice, Quot.sound]
'MainResults.mainTheorem' depends on axioms: [propext, Classical.choice, Quot.sound]
```

即**只依赖 Lean 的三条标准公理**。Lean 版本 `v4.33.1`，Mathlib 同样 `v4.33.1`，均已固定（**(b)** `README.md:39`）。

**(b)** **axiom 审计**有两份脚本：`scripts/PrintAxioms.lean`（对两条定理 `#print axioms`）与 `scripts/PrintAxiomsIndex.lean`（对 `PaperIndex.lean` 的**每个条目** `#print axioms`，共数百条 `#print` 指令）。**(b)** `scripts/PrintAxioms.lean` 的注释自述：*"This is a convenience for a reader, and not a check of files that one does not trust, because the command runs inside Lean with the library imported. Comparator does not depend on that."*

**(b)** **Comparator + nanoda**：**(b)** `README.md:41`：*"The fuller check is the one this repository's CI runs, `bash ../.github/scripts/comparator-check.sh` (Linux): Comparator also compares the theorems' statements with `Challenge.lean` and re-checks the proofs with a second, independently written kernel, `nanoda`."* 即 Comparator 把 `Solution.lean` 的定理陈述与 `Challenge.lean` 的陈述比对，并用**独立编写的第二内核 nanoda** 复检证明。**(c)** 注意：比较的是 **Challenge 与 Solution 之间**的一致性（两条定理的陈述与类型是否吻合），**不是**与论文陈述的一致性。

---

## 这个形式化到底保证了什么

**(b)** 能被机器保证的，严格限于：

1. `MainResults.lean` 中两个定义的**类型正确性**与彼此关系（文件只 import Mathlib，无证明）。
2. `Solution.lean` 中两条定理的**证明确实具有类型 `MainResults.ETHIsFalse` 与 `MainResults.MainTheorem`**——即 Lean 内核检查的是"**证明证明了 MainResults.lean 里的陈述**"。
3. Comparator + nanoda 复检：`Solution.lean` 的陈述与 `Challenge.lean` 的陈述一致，且证明在独立内核下也成立（**(b)** `README.md:41`、`comparator.json`）。
4. axiom 审计：两条定理只依赖 `propext`、`Classical.choice`、`Quot.sound`（**(b)** `README.md:34-37`）。

**(b)** **不能被机器保证的，且是最重要的一条**——**(b)** `README.md:22` 原话：

> *"Lean checks the proofs, but no machine checks that this file says what the paper says; the file is kept short so that a reader can check this."*

**(c)** 换言之：**`MainResults.lean` 是否等于论文的 Theorem 1，没有任何机器检查**。它依赖人工/AI 比对。**(a)** Appendix E 把差异明确列出（见下节），并在 `paper.txt:2493-2495`（PAGE 44）给出结论性原话：

> *"AI models, not a mechanical check, compared the Lean proof with the printed one; because of these differences the strictest of them count it as a different proof of the same statement, along the printed route."*

**(b)** **(b)** `proof/PaperIndex.lean` 的角色就是这条人工/AI 比对的索引：它对论文每一条编号陈述给出一个 `alias`（`alias PaperIndex.X := 原名`），**Lean 自身检查对应物存在**（**(b)** `PaperIndex.lean:187-195`），并在注释中说明差异。

**(b)** 另外有**两步从 Lean 陈述到论文陈述的过渡明确不在 Lean 证明内**（**(a)** `paper.txt:2468-2475`，PAGE 44）：

- *"writing the formula as this word, in time polynomial in n and its length"*（把公式写成这个输入词，需多项式时间）；
- *"simulating Mathlib's machine on a word RAM, with a bounded number of operations for each step"*（在 word RAM 上模拟 Mathlib 机器，每步有限次操作）。

这两点被作者称为"标准事实"，未形式化。

**(c)** 即使两条陈述与论文**完全一致、且证明全部正确**，结论也只是**渐近的**：

- **对 P vs NP 无影响**：**(a)** 论文原话 *"our result does not bear on the P vs NP question directly, nor does it yield any practical algorithms for NP-complete problems"*（`paper.txt` PAGE 1，摘要之后；`paper.txt:41` 附近）；它反驳的是 ETH/SETH，不是"P ≠ NP"或"P = NP"。
- **对实践算法无影响**：**(a)** README 原话 *"The result is purely asymptotic and says nothing about solving formulas in practice."*（**(b)** `README.md:5`）；**(a)** 论文说明要优于穷举需 n > 10^10000（m=5n）或 n > 10^108（仅 n 的界），*"Brute force enumeration is already impractical for n = 100, so the improvement of our result does not appear in practical settings."*
- **对某些强假设不构成反驳**：**(a)** 论文明确说 *"Theorem 1 does not refute the Orthogonal Vectors hypothesis, which SETH implies and on which many lower bounds in fine-grained complexity rest"*（`paper.txt:57-60`）。

**(c)** 还要注意：Lean 陈述里的 `C` 是一个自然数，**其值在证明中不给出**（**(a)** `paper.txt:2455`），因此形式化证明的是"**存在**某个 C"这一存在性命题，不是任何可计算的常数。

---

## 疑点、风险、未完成

### 最大的风险：结论若成立将推翻细粒度复杂性理论的基础假设

**(c)** **(a)** 论文自己指出：在一次由 Claude 执行的文献检索中，**找到超过 800 篇**论文只在 ETH、或只在蕴含 ETH 的假设（如 SETH、Gap-ETH）下证明至少一条自己的结果（**(a)** `paper.txt:57-66`，PAGE 2）：

> *"In a literature search carried out by Claude, we found more than 800 papers that prove at least one result of their own only under ETH or under a hypothesis that implies it, such as SETH or Gap-ETH; we did not count results that are also proved under a hypothesis that we do not refute, such as Orthogonal Vectors."*

**(c)** ETH 是细粒度复杂性大量下界结果的基石。因此学界对这类断言的审查标准会极高——不是"是否有 Lean 证明"，而是"数学是否正确、常数与构造是否经得起独立检验"。**(c)** 本笔记无法独立验证数学内容（未运行编译、未逐行推演 Appendices A–D），只能如实报告证据链。

### 当前状态：无同行评审、无独立复现

- **(b)** **(b)** `README.md:13`：论文条目为 *"**[paper.pdf](paper.pdf)**: *A 2<sup>o(n)</sup> Time Algorithm for 3-SAT*, by Claude (Anthropic). **[Hexagon](https://hexagonmath.org/) link to appear.**"* —— 即**发表链接"即将出现"，尚未正式发表**。
- **(b)** **(b)** `README.md:9`：*"Research artifact. Not maintained and not accepting contributions."*
- **(a)** 论文首页（PAGE 1）无期刊/会议信息，作者署名仅为 **CLAUDE / ANTHROPIC**；未检索到任何同行评审或独立复现的记录（**未核实**）。
- **(a)** **(a)** `paper.txt:81-85`（PAGE 2，Provenance）：*"The core algorithm was found on October 16 by an internal Claude research model with 14M output tokens and no human input. Anthropic researchers worked with Claude to improve the presentation, resulting in this paper. Independently and concurrently, an internal model at OpenAI claims to have proven a similar result [Ope26]."*
- **(b)** **(b)** `README.md:7`：*"The result was discovered by an internal research Claude model. This folder holds the paper and its Lean 4 formalization, which was written by AI models."*

### 论文自身列出的局限与差异

**(a)** **(b)** Appendix E（PAGE 43–44，`paper.txt:2455-2495`）列出的**陈述差异**（"Differences from the printed statements"）：

- Lean **给 O(·) 的绝对常数命名**（一个数 C，其值证明不给），且把范围 **k ≥ 1、m ≥ 2、n ≥ 4** 显式写出（论文 Theorem 1 把这些留给 O(·)，Corollary 11 才有这些范围）。
- 论文在 **word RAM** 模型计时；Lean 数 **Mathlib 机器步数**（含读输入），一步执行到下一个 `goto`/halt，对固定机器是有界的栈操作数。
- 界**向下取整**。
- 输入是**固定词**：`1ⁿ0`，每条子句 k 个 ⌊log(2n)⌋+1 位槽位，每槽位写 `2i+2`（xᵢ）、`2i+1`（¬xᵢ）或 0，低位在前；Main Theorem 前再加 `1ᵏ0`。**k 是输入的一部分**，可大于最长子句长度。
- 变量叫 `x₀,…,x_{n−1}` 而非 `x₁,…,xₙ`。
- 论文中子句是**非空字面量集合**、公式是**子句集合**；Lean 中子句是**字面量列表**、公式是**无重复子句的列表**（子句可空、可重复字面量，同字面量不同顺序算不同子句）。
- ETH 是 `s₃ > 0`，其中 `s₃` 用 Mathlib 机器定义；与 Definition 6 的 `s₃` 等价。

**(a)** **(b)** Appendix E 列出的**证明差异**（"Differences in the proof"，`paper.txt:2480-2492`）：

1. **交替运行的代价**：在 Mathlib 机器上，把两个算法交替运行（取先停者）代价是**常数幂**（加上输入长度），而论文是**常数因子**。
2. **表写出 + 时间预算**：在应用 Theorem D(a) / Theorem A(c) 之前，每个按操作计数的算法被改成**接收写出来的表（而非查询）**加一段**空白符号串作为时间预算**，且必须在该串约有 `2^{e′_ℓ K²λ}·(K(λ+B))^{O(K²)}` 个符号时正确回答；论文没有这一步。
3. **pieces 的时间条款**：Appendix B 的 pieces 通过**写出约 `2^{cλ}` 个符号再一步完成**来满足 Definition 7 的时间条款；Lean 对 Definition 7 的内存界是指数于 λ，故对词上操作，印刷的 c 只能在常数变大的情况下成立。
4. **Theorem A(b) 的归纳**：证明只把 Lemma 8 用到"调用给定算法"为止，并**从递归深度顶部固定界**做归纳。
5. **常数替换**：上一步之后，Theorem D(a) 在 `[e_ℓ, 2e_ℓ]` 中的数 `e′_ℓ` 上应用，常数以 **`2C₀ + 1`** 替代 `C₀`。

**(a)** 另外，**(b)** `PaperIndex.lean:205-220` 补充：Lean 的成本模型中一个 **operation 是一次表查询或一次"对整个状态的多项式时间函数"步骤**，并**增加状态大小界**（Definition 4 是多项式、Theorem D(a) 假设中就是 (57) 本身、Definition 7 是指数于 λ）。

**(c)** **(a)** Appendix E 还提到一处**未核对**：在 Appendix C 的步骤 5 中，*"Lean's own analysis of Appendix C's procedure replaces Calabro's cited results [Cal09], with thresholds we take to be Calabro's, **not checked against the dissertation**"*（`paper.txt:2491-2493`）。**(c)** 即作者自述所采用的 Calabro 阈值**未与原始学位论文核对**。

**(b)** 计数 vs 判定的对应差异（**(b)** `PaperIndex.lean:221-239`）：论文的 Theorem 2、Lemma 4、Algorithm 1 是**计数**；Lean 里 `proof/threesat` 及部分 `consequences/machines/networks/Coding/Eight` 做的是**判定**版本——`Count` 照论文计数，但 Algorithm 1 第 1–4 行在某个公式计数为正时答"可满足"（`Exits`/`Printed`/`Given` 在第一个这样的公式处），而论文是求和。Lemma 4 在 Lean 只传到"公式可满足当且仅当列表中至少一个可满足"；论文多出的两条性质对 Lean 自己的分支过程**单独证明**。论文的**计数版 Theorem 2** 在 Lean 中是 Corollary 6 条目前半部分的 **k=3 情形**（`FromPrinted.SplitCount.countingCorollary`），**有独立证明**。

### 关于模型身份：未披露

**(b)** **(b)** `README.md:7` 只写 *"an internal research Claude model"*；**(a)** `paper.txt:83` 写 *"an internal Claude research model"*。**具体是哪个模型、版本、是否公开，本地文件均未披露——未核实。** 唯一的具体信息是 **(a)** `paper.txt:83` 的 *"14M output tokens"* 与发现日期 **October 16**。**(b)** **(b)** `README.md:45` 提到 *"Claude Opus 5.5 at high effort can rederive the refutation of ETH from the following condensed description"*——这只是说明该浓缩描述可被 Claude Opus 5.5 重新推导，**不等于**原发现所用模型就是 Opus 5.5（**(c)**）。

**(c)** 另外，**(a)** 论文称结果的"Provenance"是 AI 模型无人类输入发现核心算法，且 Lean 形式化也由 AI 模型书写（**(b)** `README.md:7`）；而**陈述与论文的对应关系由 AI 模型比对、非机械检查**（**(a)** `paper.txt:2493-2495`）。**(c)** 这是评估该证据链时必须考虑的一环：关键比对环节本身不是机器检查。

### 其他未完成 / 不确定

- **未核实**：`paper.pdf` 是否与 `paper.txt` 完全一致（本笔记只使用文本抽取版 `paper.txt`）。
- **未核实**：除本地快照外是否存在更新版本（本地快照在读取期间仍在变化，早期为 650 文件 / 93,855 行，最终稳定为 1052 文件 / 152,420 行）。
- **未核实**：论文中 `[Ope26]`（OpenAI 声称的类似结果）的具体内容，本地无该文献。
- **(a)** 论文自己承认的**开放问题**：Appendix D 的 `log log n` 因子**能否去掉，不知道**（`paper.txt:634-635`）。

---

## 关键数字清单

**时间界**
- **(a)** 论文 Theorem 1：`2^{O(min{k²n log log n/√log n, km/√log m})}`，O(·) 藏一个绝对常数（`paper.txt:46-49`，PAGE 2）。
- **(b)** Lean `MainTheorem`：`⌊2^{C·min{km/√(log m), k²n·log log n/√(log n)}}⌋₊`，log 为 log₂，向下取整、不加项（**(b)** `MainResults.lean:147-155`）。
- **(b)** **(b)** `README.md:3`：算法以 `2^{O(n log log n / √log n)}` 时间求解 #3-SAT。
- **(b)** **(b)** `README.md:53`：浓缩描述只能重新推导出"对每个 δ > 0，3-SAT 可在 `O(2^{δn})` 时间判定"，**推导不出**更锐的界。

**递归不等式与指数**
- **(b)** **(b)** `README.md:49`：`e(9K^16) ≤ 0.9·e(K) + O(1/K)`；`(row rank)·(column rank) ≤ 12^λ`。
- **(a)** 论文：**`e₀ = 1`，`e_ℓ = (11/12 + 2/K_{ℓ−1})·e_{ℓ−1} + 5/K_{ℓ−1}`**；**`e₁ = 11/12 + 7/64 ≈ 1.03`**；**`e_ℓ ≤ 1.12·(11/12)^ℓ`**（`paper.txt:432-447`，PAGE 8）。
- **(a)** **`K₀ = 64`，`K_ℓ = 9·K_{ℓ−1}^{16}`**，`g = 3K^8`，`t = ⌈λ/3⌉`（`paper.txt:334-335`、`paper.txt:394-395`）。
- **(a)** ρ 的取值：`ρ = 11/12`（Lemma 2，附录 B 改进为 **`ρ = 1/√2`**）；指数衰减的 α 依次为 **≈ 0.03、≈ 0.125、1/2**（`paper.txt:605-624`，PAGE 13）。
- **(a)** Lemma 1 的界：`C₁·2^{e(U+gP/K)+2gP/K}·(P+B)^{C₁}·τ` 次操作（`paper.txt:857-860`，PAGE 15）。
- **(a)** Theorem 2：对每个 δ > 0，确定性算法在 `O(2^{δn})` 时间内计算 3-CNF 的满足赋值数（`paper.txt:174-178`，PAGE 4）。
- **(a)** Theorem A 的 (40)：`x₀ ≥ 18`，`K₀ = 2^{x₀}`，`ζ_ℓ = 2^{−ℓ−5}`，`g_ℓ = 2^{3ℓ+x₀}K_ℓ`，`K_{ℓ+1} = g_ℓ²`，`e₀ = 1/2`，`e_{ℓ+1} = (ρ+3ζ_ℓ)e_ℓ + 3/K_ℓ`，且 `1/2·ρ^ℓ ≤ e_ℓ ≤ 0.85ρ^ℓ`（**未核实**逐字，见 `paper.txt` 附录 A 区域）。

**文件规模（本地实测，未编译）**
- 全部 `.lean`：**1052 个文件 / 152,420 行**（任务书所载 650 / 93,855 为素材复制中的早期快照）。
- `paper.txt`：**2,776 行 / 49 页**；`MainResults.lean` **182 行**；`Challenge.lean` **17 行**；`Solution.lean` **44 行**；`proof/PaperIndex.lean` **2,848 行**；`proof/README.md` **182 行**。
- 最大的分组：`rates/` **369 文件 / 55,854 行**；`consequences/` **151 文件 / 20,155 行**；`variables/` **124 文件 / 18,493 行**。

**编译资源与检查**
- **(b)** **(b)** `README.md:32`：构建**约 8 分钟 / 24 vCPU / 峰值内存约 7 GB**。
- **(b)** Lean **v4.33.1**，Mathlib **v4.33.1**（**(b)** `README.md:39`）。
- **(b)** axiom：`propext`、`Classical.choice`、`Quot.sound` 三条标准公理（**(b)** `README.md:34-37`）。

**此前最好界**
- **(a)** 确定性 3-SAT：**`O(1.328^n)`** [Liu18]（`paper.txt:25-27`，PAGE 1）；附录 G 写作 **`O(1.32793^n)`，即 `O(2^{0.4092n})`**（`paper.txt:2529-2531`，PAGE 45）。
- **(a)** 随机 3-SAT：**`O(1.308^n)`** [PPSZ05, Her14, SS17, HKZZ19, Sch21]（`paper.txt:25-27`）；附录 G 写作 **`O(2^{0.3874n})`**（`paper.txt:2528-2529`）。
- **(a)** 计数 #3-SAT 此前界：**`O(1.6423^n)`** [Kut07]（`paper.txt:110-111`，PAGE 3）。
- **(a)** 以 m 计：`1.2226^m` 乘公式长度多项式 [Hir00, Yam05, CXZ21]；以总文字数 L 计：`O(1.0638^L)` [PX23]（`paper.txt:112-114`）。

**其他硬数字**
- **(a)** 文献检索发现 **800+ 篇**论文仅在 ETH 或蕴含 ETH 的假设下证明结果（`paper.txt:57-66`）。
- **(a)** 实际意义阈值：`m = 5n` 时要优于穷举需 **n > 10^10000**；仅 n 的界需 **n > 10^108**（`paper.txt:68-75`）。
- **(a)** 核心算法发现于 **October 16**，用 **14M output tokens**，无人类输入（`paper.txt:81-83`）。
- **(a)** 八平方恒等式需验证 **4096** 种 12-bit 设置（`paper.txt:454-456`）；历史为 **Degen 1818 / Graves 1843**（`paper.txt:458-460`）。
- **(a)** Theorem D(b) 的显式界：`2^{Ck²n log log n/√log n}`；Corollary 11 的界：`min{2^{C·km/√log m}, 2^{C·k²n log log n/√log n}}`（**未核实**逐字，见 `paper.txt` 附录 D 区域）。

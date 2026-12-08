# lattices 单点深研笔记

> 素材：`assets/anthropic-formal-math/lattices/`（Anthropic 公开仓库 `anthropics/formal-math` 的子项目 lattices）。四篇格问题／格密码论文及它们的 Lean 4 形式化；论文与形式化均由 AI 写出（README.md:5）。
> 标注约定：**(a)**＝论文/README 原话；**(b)**＝Lean 文件里的形式陈述；**(c)**＝我的解读。
> 后期补抓：`docs/departures.md`（3,742 字节）与 `docs/INDEX.md`（196,998 字节）已在补抓后获得，见「疑点、风险、未完成」一节中带 (补抓后) 标记的条目。只做静态阅读与统计，未编译。

## 一句话结论

四篇格问题／格密码论文的主定理（含被引结果）被全部形式化为**量子 word RAM 上程序的命题**，经 Comparator 在 Lean kernel 与独立内核 nanoda 下检查 **385 条定理（132 主 + 190 进一步 + 63 机器）**；机器只保证「陈述内部自洽且被证」，而「陈述与论文文字是否一致」由 **AI 自己**比对——这是最关键的信任缺口；且所有算法对 ML-KEM／ML-DSA 的实际参数不可用。**(a)(b)(c)**

## 精确陈述（形式化版本）

### 论文 1：`ModuleLWETheorem`（README 指定的示例，**(b)**）

README.md:32-38 原文，源文在 `PaperDefs/P01/Cases.lean:494-499`：

```lean
def ModuleLWETheorem : Prop :=
  ∃ program : QuantumProgram, ∃ c : ℕ, ∀ rank ≥ (1 : ℕ),
    ∀ᶠ n : ℕ in largePowersOfTwo, ∀ noise ≥ 1, ∀ q ∈ Set.Icc (11 * rank * noise ^ 2 * n) (2 ^ n),
      ForAllButFraction (2 ^ (-(n : ℝ) / (240 * rank))) fun A : Fin rank → Fin rank → Fin n → Fin q =>
        program.SolvesEveryInstance (moduleLWE A noise) (told := [n, rank, rank])
          (time := 2 ^ (c * rank ^ 8 * n.log2 ^ 2))
```

逐句解释其量词结构（依赖定义均在 `Cases.lean`，**(b)**）：

- `∃ program : QuantumProgram, ∃ c : ℕ`：存在性先成立。`QuantumProgram` 定义于 `Cases.lean:83`（`abbrev QuantumProgram : Type 1 := Prog (Adjoin Empty) Empty`，docstring「A program of the machine with gates, measurements and coins, and no oracle」）。程序与常数 `c` 在一切尺寸、输入之前被选定，这正是 README/PaperDefs 反复强调的「programs are chosen before sizes and inputs」（PaperDefs/README.md）。
- `∀ rank ≥ (1 : ℕ)`：对任意秩（module lattice 的秩）。
- `∀ᶠ n : ℕ in largePowersOfTwo`：`largePowersOfTwo` 定义于 `Cases.lean:86`（`Filter.atTop.map (2 ^ ·)`，docstring「For all `n = 2^a` with `a` large enough」）。`∀ᶠ` 是 Filter 的最终（eventually）语义：不是「对所有 n」，而是**对一切充分大的 2 的幂 n**。
- `∀ noise ≥ 1`：对任意噪声界。
- `∀ q ∈ Set.Icc (11 * rank * noise ^ 2 * n) (2 ^ n)`：模数落在区间 `[11·rank·noise²·n, 2ⁿ]`，下界是多项式量、上界是指数量。
- `ForAllButFraction (2 ^ (-(n : ℝ) / (240 * rank))) ...`：`ForAllButFraction` 定义于 `Cases.lean:89-90`（`Nat.card {x // ¬holds x} ≤ fraction * Fintype.card α`，docstring「For all `x` but at most this fraction of them」）。即**除至多比例 `2^(-n/(240·rank))` 的实例外**，陈述对矩阵 `A` 都成立；该比例随 n 指数衰减，是可忽略比例（negligible）。
- `fun A : Fin rank → Fin rank → Fin n → Fin q =>`：实例是 `rank×rank`、系数取自 `Fin n`、模 `q` 的方阵，即 `moduleLWE A noise` 的实例集。
- `program.SolvesEveryInstance (moduleLWE A noise) (told := [n, rank, rank])`：`SolvesEveryInstance` 定义于 `Cases.lean:98`（`∀ x, 2 / 3 ≤ problem.successProb program told time x`，docstring「wins on every instance within `time` steps with probability at least `2/3`, over its coins and its measurements」）。即**每个实例**上以 ≥2/3 概率在时限内求出 secret。
- `(time := 2 ^ (c * rank ^ 8 * n.log2 ^ 2))`：时间界。`c·rank⁸·(log₂ n)²` 使时间是 `2^{O(rank⁸·log²n)}`：对每个**固定 rank** 是关于 n 的 quasi-polynomial，但 rank 与指数幂耦合。**(c)**

同一文件还给出八条短陈述（**(b)**）：`RotationTheorem`（`Cases.lean:440`，`2^(c·rank.log2²)·squareBits^c`）、`UnitVectorsFromGramTheorem`（:449）、`ModuleSISTheorem`（:461，`2^(c·columns⁸·n.log2²)`）、`ModuleLWEGeneral.AllRanksTheorem`（:475）、`MLKEMLike.KeyRecoveryInFamiliesTheorem`（:511，`2^(c·n.log2²)`，失败比例 `2^(-n/2¹⁷)`）、`MLKEMLike.MessageRecoveryInFamiliesTheorem`（:523，`2^(-n/2¹⁹)`）、`MLDSALike.KeyRecoveryInFamiliesTheorem`（:540，`2^(-n/2¹⁵)`）。

论文 1 另一条代表主定理：**Theorem 1.1**（印刷编号，`PaperDefs/P01/PartOne.lean` 的 `Theorem_1_1`；短形式 `Cases.lean:440 RotationTheorem`）：对每个与 `ℤ^m` 等距的格（由 `β` 位的 Gram 矩阵给出），存在一个量子程序以 `2^(O(log²m))·β^O(1)` 步找到其正交归一基，对每个秩 m。**(b)**

### 论文 2：`Theorem_A` 与 `Theorem_C`（**(b)**）

- `Theorem_A`（`PaperDefs/P02.lean:289-297`）：`∃ (C : ℕ) (P₁ P₂ : PolyOracleProgram), ∀ (n m q βsq : ℕ) [NeZero q] (δ : ℚ)`，在 `2≤n, 1≤m, 2≤q, 1≤βsq, 0<δ≤1, C·√βsq·√(n·logb 2 n) ≤ q` 下，若 oracle 以 ≥δ 概率求解 `SIS (n,m,q,√βsq)`，则 P₁ 以 ≥`1-2^(-n)` 概率求出 `AllSublattices n (C√βsq√(n logb(nm/δ))) (C√βsq√n) ((δ/(nm))^C)`，P₂ 求出 `CVP (n-1) (C√βsq√(n logb(nm√βsq/δ)))`。中文重述：**在模数足够大的前提下，经典 oracle 归约把「求逼近极小元滤过的向量」与「秩 n−1 的 CVP」从 SIS 归约出来**。
- `Theorem_C`（`P02.lean:340-351`）：`∃ C, TheoremCWith C`，其中 `TheoremCWith C`（:340-344）对任意标准门集 `𝒢`，给定 LWE circuit 与 `AdmissibleNumbers`（`2≤n ∧ n≤k ∧ 1≤m ∧ 2≤q ∧ 0<α<1 ∧ 0<δ≤1 ∧ 2√n ≤ α·q`，:331-332），量子算法以 ≥`1-2^(-n)` 概率求出逼近极小元滤过的向量，因子为 `C n √(logb 2 (n·m·ln(2/α)/δ))/α`。

### 论文 3：`Theorem_A` 与 `Theorem_20_1`（**(b)**）

- `Theorem_A`（`PaperDefs/P03.lean:322-`）：`∃ C, ∀ 𝒢, 𝒢.Standard → ∃ A : TwoForms, ...`，给定对宽度 `τ` 高斯噪声的区分电路 `D`，量子算法以 1/2 概率找到 `L*` 中范数 ≤ `C √n ln(2n/δ)/√τ2` 的非零对偶向量，至多 `C n⁷ δ⁻¹ ln³(2n/δ)` 次相干调用。**(b)**
- `Theorem_20_1`（`P03.lean:396-`）：`∃ C₀, ∀ K ≥ 1, ∀ ε ∈ (0,1), ∃ C, ...`，在 `q=2^l`、`log(1/α)` 足够大、`l ≤ k^K`、秩 n 介于 `N_*/K` 与 `K·N_*` 之间时，LWE 与 `SIVP` within `2^((1±ε)ϑn)` 量子等价；其中 `criticalRank k q α = 2·k·logb 2 q / logb 2 (1/α)`（`P03.lean:382`）、`hermiteExponent k q α = logb 2 (1/α)² / (4·k·logb 2 q)`（:385，`2^ϑ` 是 basic dual attack 的 root Hermite factor）。**(b)**

### 论文 4：`Theorem_1_2` 与 `Corollary_1_4a`（**(b)**）

- `Theorem_1_2`（`PaperDefs/P04.lean:212-`）：`∀ c ≥ 1, ∃ algorithm : PolyOracleProgram, ∃ C : ℕ, ∀ x : Parameters, x.Bounded c →`，给定对 `LWE_(kn, m, q, α)` 优势 ≥1/p 的 test oracle，算法以 ≥2/3 概率判定 `λ₁(L) ≤ d` 或 `λ₁(L) > C·√n·x.factor T₀·d`，时间关于 `n·⌈log₂ n⌉^k` 与输入长度多项式；`factor T₀ = √(k·n)·T₀·(T₀/α)^(1/k)`（`P04.lean:99`）。**(b)**
- `Corollary_1_4a`（`P04.lean:227-`）：`∀ c ≥ 1, ∀ k ≥ 1, EncryptionFromGapSVP c (fun _ => k) fun n => n^(1+1/k) · log n^(1+2/k)`——Regev 方案模数 `2ⁿ`、维数 `kn` 对经典 PPT 对手 IND-CPA，除非 GapSVP 在无穷多秩上可在 `C·n^(1+1/k)·(ln n)^(1+2/k)` 内求解。**(b)**

## 证明思路（分步）

### 论文 1：galactic 含义与核心想法

- **"galactic" 不是比 quasi-polynomial 更大的一档复杂度类**，而是工程性称呼。**(a)** 论文 1 PAGE 13（`papers/01-quasi-polynomial-quantum-algorithms.txt:606`）原文：「The algorithms are galactic, that is, asymptotically fast but too slow for inputs of realistic size; in particular, they are not practical for the parameter sets of cryptographic standards.」同页举例：秩 m=1024、对偶范数界 12m 时，Theorem 5.2 的电路每次执行准备约 `2^840` 份 class state。**(a)**
- 摘要（PAGE 1）给出的主工具是**在任意秩 m 的积分格的对偶上采样离散高斯（宽度可低至 O(√m)）**，并由该采样器求出 `ℤ^m` 任意旋转的正交归一基、把格分解为不可分解的正交直和项、在分圆域理想格上以多项式因子逼近最短向量；对幂次分圆环上多对数秩的模格，以维数的线性因子逼近 SVP/SIVP/CVP，并解随机 Module-LWE 与 NTRU 最密秩一子模。**(a)**
- **(c)** 论文文本中没有出现「quantum LLL」或「dequantization」作为核心方法的表述；LLL 只作为算法内部的经典子程序出现（如 :469、:2383-2394、:3112 等）。论文自列的「New results」是：class state 这一对象、把距离 1/2 的译码归约到范数一向量的计算、以及一个**无 LWE oracle、准多项式时间的 Regev 迭代步类比**（PAGE 21-22）。**(a)**

### 论文 2：search SVP → SIS/SIVP，量子下 → LWE/GapSVP

- 核心机制是**极小元滤过（minima filtration，Definition 1.2）**：多数归约先求出逼近该滤过的向量，这些向量即以同因子解 SVP/SIVP/SMP/SAP。**(a)**（`P02.lean` 头 :14-17「Most reductions find vectors that approximate the filtration by minima」）
- 关键突破是把 Ajtai 迭代与 Regev 迭代**延伸到 smoothing parameter 以下**的宽度（摘要，PAGE 1）。**(a)**
- `Theorem_A` 给出经典归约：search SVP/SMP/SIVP/SAP within `Õ(β√n)` → SIS（`n` 行、范数界 `β≤poly(n)`、模数 `q≥Õ(β√n)`）；`Theorem_B` 给出同秩 SIVP 与 Hermite-SVP 归约；`Theorem_C` 给出量子归约 search SVP within `Õ(n/α)` → LWE（`αq≥2√n`）；`Corollary 18.2` 给出量子 search→decision 归约到 GapSVP。**(a)(b)**
- **相比已有文献**：摘要与引言明确说这**回答了 Lyubashevsky–Micciancio 关于能否把密码学建立在 search SVP/CVP 最坏情形难度上的提问**（`02-...txt:83-88`，PAGE 3），并把 search-to-decision 归约（`[Reg04,§4.1]`、`[LM09,§1.2]`、`[Ben23, Open Problem 4.5]`）与维数保持的 SVP→SIVP 归约（`[Sim22, Problem 7]`，即 Theorem B(b)）补上。**(a)**

### 论文 3：对偶攻击逆命题与 SIVP↔LWE 量子等价

- Part 1 证明**对偶攻击的逆命题**：给定区分 `τ` 宽高斯噪声（模固定秩 n 格）与均匀分布的电路，量子算法找到范数 `Õ(√n)/τ` 的非零对偶向量；反过来范数 `O(√(log n))/τ` 的对偶向量给出区分器（`Abstract_converse`，`P03.lean:332-`）。**(a)(b)**
- Part 2 用它做归约：`Theorem B` 把 SIVP within `Õ(n^(5/4))α^{-1/2}` **量子**归约到 LWE（维数 k、噪声率 α、模数 `q=2^l ≥ Õ(n^(5/2))/α`，秩 n 至约 `2k log q / log(n^(5/2)/α)`）；`Theorem 20.1` 在小噪声率下把 LWE 与 SIVP within `2^((1±ε)ϑn)` 量子等价。**(a)(b)**
- **相比已有文献**：引言 PAGE 3 说此前 SIVP/GapSVP → LWE 的归约因子是 `1/α` 乘多项式因子（`[Reg09, PRSD17]`、`[BLP+13]`、`[GINX16]`），本篇把因子降到 **α^{-1/2} 乘多项式因子**，且应用的秩接近 `2k log q / log(1/α)`，与反向归约的因子、秩在多项式因子与接近 1 的因子内吻合。**(a)** `Abstract_exponents` 进一步给出黑箱归约的指数下界（除非 `SVP_{poly(n)}` 可在量子时间 `n^{O(log n)}` 内解）。**(a)**

### 论文 4：GapSVP → decision LWE 的经典自适应归约

- 两条**经典**归约（first reduction / Section 6，second reduction / Section 7）：`Theorem 1.2` 把秩 n 的 GapSVP within `Õ(knα^{-1/k})` 归约到维数 `kn`、噪声率 α、模数 `q≥2^{n/2}/α` 的 decision LWE，时间 `n^{O(1)}(ln n)^{O(k)}`；`Theorem 1.3` 对**子格最小归一化行列式 nd_min 的 gap 问题**给出同型归约，因子 `Õ(k√n α^{-1/k})`、时间 `n^{O(k)}`（`P04.lean:212-`、:219-）。**(a)(b)**
- `k=1` 的情形「due to Peikert for search LWE and to Peikert, Regev and Stephens-Davidowitz for decision LWE」（摘要，PAGE 1）。**(a)**
- **相比已有文献**：摘要与引言 1.1 说，已发表的多项式时间归约给 PKE 的因子是**经典 `Õ(n²)`（Peikert）与量子 `Õ(n^{1.5})`（Regev）**，而找到更小因子的归约是 **Bennett 提出的开放问题的一部分**（`[Ben23, Open Problem 4.1]`，`04-...txt:20-21, :39`）。本篇把因子改进为 `Õ(knα^{-1/k})`；`Corollary 8.3` 反向给出决策 LWE 维数 `Θ(n² log n / log log n)` 在经典下**至少和** GapSVP within `n(log n)^{3/2+δ}` 一样难。**(a)**

## 形式化工程

- **规模（修正后，已重新核验）**：lattices 全目录 **4328 个 `.lean` 文件 / 894,633 行**。**(b)**
- 分层行数（本快照实测，**(b)**）：

| 目录 | `.lean` 文件数 | 行数 |
|---|---|---|
| `CryptoDefs/`（机器、资源、问题） | 7 | 1,035 |
| `ConsistencyDefs/`（图灵机、电路、类） | 6 | 367 |
| `PaperDefs/`（主定理） | 17 | 6,717 |
| `PaperDetails/`（进一步陈述） | 169 | 13,892 |
| `Challenge/`（每条陈述一条 `theorem` + `sorry`） | 3 | 1,217 |
| `Solution/`（import 证明，自身不加东西） | 3 | 84 |
| `proof/`（`Crypto/`、`CryptoConsistency/`、`QLStatement/`、`QL/`、`CryptoMeta/`、`QLMeta/`） | 4,118 | 870,854 |
| `scripts/`（`PrintAxioms.lean`） | 1 | 406 |

- **陈述计数（README，**(a)**）**：主定理 **132 条**（`PaperDefs/`）、中间定理/remark/详细形式 **190 条**（`PaperDetails/`）、机器定义标准 P/BPP/PSPACE/BQP 等 **63 条定理**（`Challenge/Machine.lean`），合计 385。**(b)** 交叉验证：三份 Comparator 配置的 `theorem_names` 分别为 **63 / 185 / 137**，63+185+137=385，且 185+137=322=132+190。**(b)**
- **Comparator 三配置**：`comparator-machine.json`、`comparator-paper1.json`、`comparator-papers2to4.json`，均为 `permitted_axioms = ["propext","Quot.sound","Classical.choice"]`、`enable_nanoda = true`。**(a)(b)** README.md:58：三配置耗时约 **60、40、5 分钟**、内存最高 **14 GB**；验证 `Solution/` 恰证 `Challenge/` 的陈述、只依赖三公理，并在 Lean kernel 与独立内核 **nanoda** 重放。**(a)**
- **构建资源（README.md:56，**(a)**）**：`lake build` 约**一个多小时**、**12 核**、**12 GB 内存**、**21 GB 磁盘**。`Only Challenge/ contains sorry`（本快照实测：除 `Challenge/` 外全树 `sorry` 计数为 0，**(b)**）。README.md:56 的 `PrintAxioms.lean` 打印每条被比较定理背后的公理：`propext`、`Classical.choice`、`Quot.sound`。**(a)**
- Mathlib 版本：`leanprover/lean4:v4.34.1` / Mathlib `d13f23b7`（父仓库 README 表与 `lakefile.toml`）。**(a)(b)**
- 全量六项目规模对照（lead 提供，**(a)**）：zeta23 326 文件 / 103,032 行；3sum-apsp 434 / 102,310；eth 1052 / 152,420；vp-vnp 324 / 72,932；**lattices 4328 / 894,633**；isp-hilbert-spaces 16 / 3,753。lattices 是六个项目中规模最大的。

## 这个形式化到底保证了什么

- **机器检查能保证的（**(a)(b)**）**：(1) 每条陈述是一个 Lean 命题，`Challenge/` 里用 `sorry` 占位、`Solution/` 给出真正证明；(2) 证明只依赖 `propext`、`Classical.choice`、`Quot.sound` 三公理，并经 Lean kernel 与独立内核 nanoda 双重重放；(3) 声明与定义所在的模块（`CryptoDefs/`、`PaperDefs/`、`PaperDetails/`、`ConsistencyDefs/`、Mathlib）自洽。README.md:60 列出「读者必须信任的东西」：陈述与其所用定义（`CryptoDefs/`、`PaperDefs/`、`PaperDetails/`、`ConsistencyDefs/`、Mathlib）、`Challenge/`、配置文件与检查器，以及末行所述 `proof/` 中的陈述。
- **机器检查不能保证的**：**陈述与论文文字是否一致不由内核保证**。README.md:60 原句（**(a)**，关键信任缺口）：*"That the statements say what the papers say is for the reader to judge; AI readers have compared them with the text."* 即「陈述是否说出论文所说的话，由读者判断；是 AI 读者把它们与文本比对过了」。**(c)** 这条把最关键、最不可机械化的一环（论文↔Lean 语义对齐）外包给了 AI 自身的比对，而非独立第三方。
- **「假设无猜想、无已发表定理」的分量（README.md:20，**(a)**）**：*"They assume no conjecture and no published theorem: the cited results that the proofs use are formalized as well, with their proofs."* 即被引结果不是当黑箱假设，而是连同证明一起形式化。**(c)** 这显著降低了「借来的引理有误」这一常见风险，也意味着 `proof/QL/Cited/` 与 `proof/QLStatement/Cited/` 承担了大量额外工作量，这可能解释 lattices 的规模为何远超其他五个项目。

## 疑点、风险、未完成

- **`docs/departures.md`（补抓后已获得，逐条差异可核验）**：文件 44 行，分「In all papers / Paper 1 / Paper 2 / Paper 3 / Paper 4 / The machine / Not formalized」七节。**(a)(b)**
  - **通用（In all papers）**：(1) **时间**——陈述按 `CryptoDefs/` 的机器**步数**计数，而论文 1 按**位运算与门**计数，论文 1 的显式指数在陈述里改写为步数；(2) **算法**——`PaperDefs/` 只陈述「存在具有印刷性质与界的程序」，而「显式程序遵循印刷算法」这一条写在 `proof/QLStatement/`：它记录印刷值、按顺序发出印刷调用与随机选择，**其间的工作未被固定**；(3) **被引子程序**——论文引用了任务却未给算法的场合（Hermite 标准形、多项式根、从随机比特采样），程序改用**作者自研方法**，且 [RSD24] 的逆向 Minkowski 定理改由 [LRR26] 的证明得到；(4) **门集**——程序跑在 X、H、S、T、CNOT、Toffoli 上，程序写出的电路用印刷门集或任一标准门集；(5) **输入**——实数以有理数或有限位小数表示；(6) **常数**——每条陈述有各自常数，"充分大"在显式程序里有明确值（有些非常大）。
  - **论文 1**：Part 2 的假设 (Sampler) 已被 discharge，故不出现在陈述中；Corollary 9.9 与 Theorem D (b) 的验证者是某个 sound 多项式时间验证器，`…_detailed` 形式把它绑到 Theorem A；"条件于 advice string"的界（1.5、30.6、38.4、38.5）对**每个可行 advice string** 陈述；`P01/Cases.lean` 有成功率 2/3 的简化形式（对 9.1 是对实例取平均），其关于方形 Module-LWE 与 ML-KEM / ML-DSA 类方案的陈述把抽象与 Section 12.5 具体化，阈值（方案类为 n ≥ 2²⁹ 或 2³⁰）是论文未命名的；Ducas–van Woerden 的两个猜想被读作"需要 2^Θ(n) 时间"。
  - **论文 2**：Corollary 9.1 之后的等价性被陈述为**两个方向**，且只说存在合适的 m 与 q；量子算法是跑电路的经典程序（Section 19.1），量子机上的形式在 `PaperDetails/`。
  - **论文 3**：Theorem A 与 Corollary 5.2 的机器时间有额外的**多对数因子**，相干调用按第二个写电路的程序计数；Theorems B、20.1 及 Part 2 其他量子归约的时间是写电路的程序的时间，**一次调用算一步**，机器上的程序在 `…_detailed` 形式里；19.4 与 20.1 (b)(c) 的 LWE 求解器是程序而非电路；Definition 21.1 那样的归约是**确定性的**。
  - **论文 4**：Theorem 1.2 的时间 (n (ln n)^k)^O(1) 写成 `n ⌈log₂ n⌉^k` 的幂，且程序被告知这个数；摘要里的 Õ(·) 与 n^(1+1/k+o(1)) 由 1.2/1.3/1.4 的显式因子代表；Remark 7.17 保留 Bost 的问题作为假设（与印刷一致）。
  - **机器**：`Challenge/Machine.lean` 把无 oracle 的程序与图灵机、一致电路在多项式因子内挂钩；经典 oracle 程序在 `proof/QL/Consistency/`；带 oracle 的量子程序、论文 1 的 oracle 程序与期望时间**只在机器上定义**。
  - **未形式化**：论文 1 的 Remark 25.20（开放问题）与论文 4 的 Remark 6.4（heuristic）、证明纲要与文献比较；`INDEX.md` 给出每个编号条目在哪里被陈述。
- **`docs/INDEX.md`（补抓后已获得，196,998 字节）**：编号条目 → Lean 位置的对照表，是逐条核验的入口。**(b)**
- **README 明确列出的偏离（README.md:44，**(a)**）**：(1) 运行时间按机器步数计，故某些界与印刷版**差对数因子**；(2)「程序执行印刷算法」指它**按顺序记录印刷值、做印刷调用与随机选择**，并非逐条代码等价；(3) 论文引用而未给出定义的子程序，**用作者自研的替代**；(4) **两条 remark（一条 heuristic、一条含 open questions）未形式化**；(5) **论文 4 的 Remark 7.17 如论文一样 conditional on an open question**。**(c)** 其中「自研子程序替代」意味着证明路径可能与论文原证明不同，是阅读时最需留意的点；`departures.md` 第 (3) 条印证了这一点。
- **对 ML-KEM / ML-DSA 实际参数不可用（README.md:40，**(a)**）**：*"The results are asymptotic, and the algorithms are not practical for the parameter sets of ML-KEM and ML-DSA."* 论文 1 PAGE 13 亦明言（**(a)**）。**(c)** 避免读者误以为这些结果「攻破」了实用格密码；`MLKEMLike.*`、`MLDSALike.*` 只说明对**把标准参数族外推到极大 n** 的渐近族存在量子攻击。
- **不提交 Palomar（**(a)**）**：父仓库 README.md:14 原文：「`lattices/` is not submitted to Palomar for now. It has no `formalization.yaml`, and CI verifies it only in a manual run (`workflow_dispatch`, projects = `lattices`), at tool pins of its own (`.github/pins/lattices.env`).」本快照确认 lattices 根目录**无 `formalization.yaml`**、**无 `.github/`**（工具 pin 在仓库根 `.github/pins/lattices.env`），但**有 `lean-toolchain`**（`leanprover/lean4:v4.34.1`）。**(b)** **(c)** 意义：它**没有走 Palomar 自动接受流程**（该流程要求 `formalization.yaml` 并做自动校验），仅由人工 `workflow_dispatch` 触发验证，因此「机器检查」的权威性与可复现门槛与其他提交 Palomar 的项目不同，读者需自行评估。
- **与 2026-12-05 Anthropic/OpenAI 关于密码学的联合声明的关系**：本仓库文本（README、`PaperDefs` 头、论文）**不含任何关于该联合声明的内容**（grep `OpenAI` / `joint statement` / `2026-12-05` 无结果）。**(b)** 可据仓库支持的事实仅为：这些格密码结果由「内部研究 Claude 模型」发现、论文与形式化均由 AI 写成（README.md:5），且其算法对 ML-KEM/ML-DSA 参数不可用（README.md:40）。其余关系与解读**属报告作者的背景，未核实**。
- **其他未核实项**：论文 2/3/4 引言中「相对已有文献改进」的完整措辞（已按摘要与引言 PAGE 1-3 摘取，但未通读全文，个别表述为未核实）。

## 关键数字清单

- **规模**：lattices **4328 个 `.lean` 文件 / 894,633 行**；其中 `proof/` 占 4118 文件 / 870,854 行（约 97%）。
- **陈述**：**132 条主定理**（`PaperDefs/`）+ **190 条进一步陈述**（`PaperDetails/`）+ **63 条机器定理**（`Challenge/Machine.lean`）= **385 条**；Comparator 名册 63+185+137=385。
- **四篇论文主/进一步陈述**（README 表）：论文 1 **81 / 104**；论文 2 **24 / 35**；论文 3 **19 / 35**；论文 4 **8 / 16**。
- **论文页数**：论文 1 **283 页**、论文 2 **114 页**、论文 3 **95 页**、论文 4 **49 页**（据 `.txt` 的 `PAGE` 标记）。
- **时间界（形式化版）**：论文 1 `2^(c·rank⁸·n.log2²)`（Module-LWE）与 `2^(c·n.log2²)`（ML-KEM/ML-DSA 族）；论文 4 `n·⌈log₂n⌉^k` 与 `n^k` 的多项式。
- **构建/校验资源**：`lake build` **约 1 小时多 / 12 核 / 12 GB 内存 / 21 GB 磁盘**；Comparator 三配置 **约 60 / 40 / 5 分钟，最高 14 GB 内存**；仅三公理 `propext`、`Classical.choice`、`Quot.sound`。
- **`CryptoDefs/` 约 1,000 行**（实测 1,035 行）——量子 word RAM 机器、资源、问题定义所在。
- **六项目对照**：lattices **4328 / 894,633**，为六个子项目之最（eth 1052 / 152,420 次之）。

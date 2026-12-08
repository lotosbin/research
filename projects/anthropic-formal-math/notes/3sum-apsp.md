# 3sum-apsp：Alman–Vassilevska Williams《Truly Subquadratic 3SUM and Truly Subcubic APSP》的 Lean 4 形式化

- 素材根目录：`assets/anthropic-formal-math/3sum-apsp/`
- 论文：Josh Alman, Virginia Vassilevska Williams, *Truly Subquadratic 3SUM and Truly Subcubic APSP via Triangles in Sparse Lopsided Graphs*（arXiv:2610.06783，README 明确「follows version 1 of the paper on arXiv (arXiv:2610.06783v1)」）。
- 本文只做静态阅读与统计，未运行 `lake build` / 编译。
- 标注约定：**(a)** = 论文/README 原话；**(b)** = Lean 文件里的形式陈述；**(c)** = 我的解读。

## 一句话结论

**(b)** 五个 headline claims 全部集中在 `EndStatement.lean` 这一个不 import 任何文件、不含任何证明的 139 行文件里，声明的是「存在 word RAM 程序，在指数级时间界内、对**所有实例、所有规模**求解 3SUM / Exact Triangle / (min,+)-product / APSP / Zero-Weight k-Clique」；**(a)** 该 README 把论文的数学结果归于 Alman 与 Vassilevska Williams，但**并未把这份 Lean 形式化的作者署名给 Claude**（详见「疑点、风险、未完成」）；**(c)** 形式化通过「小程序语言 → 已证正确的编译器 → 步数定理」把论文的算法落到一个明确的 word RAM 上，指数只改进千分之几（`n^1.9992`、`n^2.99942`），而 Comparator 只保证「Solution 证的正是 Challenge 的陈述」，**不**机器检查「Challenge 的陈述是否等于论文命题」。

## 精确陈述（形式化版本）

### 机器模型与量词顺序（**(b)** `EndStatement.lean`）

- 指令集（`EndStatement.lean:16-25`，`inductive Instr`）：共 **9 类**，每条计 1 步——`one`（把常数 1 写入 cell）、`add`/`sub`/`mul`（两个 cell 在模 `2^W` 下运算后写回）、`load`（按「带符号值」取地址）、`store`、`bltz`（若某 word 为负则跳转到程序内固定位置）、`accept`、`reject`。**(a)** README:57 原话：内存以整数（含负数）为地址，存 W 位 word；**没有除法、没有移位、没有位运算、除 1 外没有其他常数**。
- 内存与运行（`EndStatement.lean:29-42`）：`exec P t pc m` 是 fuel 索引的大步语义；越过程序末尾即 `reject`；`loadWords`（`:45-47`）把输入 `ws` 放在 cell 0,1,2,…，其余为 0。
- 复杂度记法（`EndStatement.lean:48-51`，`def BigO`）：核心 Lean 无分数幂，故 `T(n)=O(n^r)` 被写成两边同时取 `r.den` 次幂：`∃K, ∀n≥2, T n ^ r.den ≤ K * n ^ r.num.toNat`。注释举例：`r = 1.9992 = 2499/1250` 即 `T(n)^1250 ≤ K·n^2499`。
- 问题与「求解」的通用定义：`structure Problem`（`:54-58`，含 `Instance`、`input`、`yes`、`output`）；`Problem.SolvedBy`（`:61-63`）要求把规模 `n` 放在 cell 0、输入紧随其后，程序在 `t` 步内停机、给出正确裁决与输出（输出从 `1 + input.length` 起的 cell 读出）；**(c)** 这落实了「every instance, every size」。
- **「所有实例、所有规模」与量词顺序**（`Problem.SolvedInTime`，`EndStatement.lean:67-70`）——量词顺序是 **`∀ κ ∃ P b T`**，即先对「输入数值绝对值指数 κ」全称，再存在**一个**程序、**一个**字长阈值 `b`、**一个**时间界 `T`：
  ```lean
  def Problem.SolvedInTime (Q : Problem) (r : Rat) : Prop :=
    ∀ κ : Nat, ∃ (P : List Instr) (b : Nat) (T : Nat → Nat), BigO T r ∧
      ∀ (n : Nat) (x : Q.Instance n),
        (∀ a ∈ Q.input x, a.natAbs ≤ n ^ κ) →
        ∀ W ≥ b * (Nat.log2 n + 1), Q.SolvedBy x P W (T n)
  ```
  **(a)** README:55 原话：对每个指数 κ，存在一个程序、一个数 b、一个时间界 `T(n)=O(n^r)`，**在每一个规模 n（含 n=0）的每一个实例上、在每一个不少于 `⌊log₂ n⌋+1` 位的字长下**，程序必须在 `T(n)` 步内以正确答案停机。**(c)** 该定义把论文的「O(log n) 位字、数值绝对值多项式界」显式化：`W ≥ b·(⌊log₂ n⌋+1)` 对应 O(log n) 位字，`a.natAbs ≤ n^κ` 对应绝对值多项式界。

### 五个 headline claims（**(b)**，全部在 `EndStatement.lean`，声明名为 `endStatement_*`）

| # | Lean 声明名（`EndStatement.lean` 行） | 问题（中文） | 指数/界 | 对应论文条目（**(a)** README:32-36 表） |
|---|---|---|---|---|
| 1 | `Theorem_19`（`:85-86`） | Exact Triangle | `O(n^(3 − ε_T))`，`ε_T = 0.0017`（`:82`） | Theorem 19 |
| 2 | `Theorem_22_3SUM`（`:95-96`） | 3SUM | `O(n^1.9992)` | Theorem 22 |
| 3 | `Theorem_22_MinPlus`（`:106-107`） | (min,+)-product | `O(n^2.99942)` | Theorem 22 |
| 4 | `Theorem_22_APSP`（`:125-126`） | APSP | `O(n^2.99942)` | Theorem 22 |
| 5 | `Corollary_39_ZeroWeight`（`:136-137`） | Zero-Weight k-Clique（所有 `k ≥ 3`） | `O(n^(k − ε_T·⌊k/3⌋))` | Corollary 39 |

**(b)** 各问题的具体形式：
- `ExactTriangle`（`:76-79`）：输入为三个 `n×n` 整数矩阵 `wAB,wBC,wAC`，`yes` 为「存在 `a,b,c` 使 `wAB a b + wBC b c + wAC a c = 0`」（三部完全图上的零三角形）。
- `ThreeSum`（`:89-92`）：输入 `n` 个整数，`yes` 为「存在**三个互不相同**的位置 `i,j,k` 使 `x i + x j + x k = 0`」。
- `MinPlusProduct`（`:99-103`）：输入两个 `n×n` 整数矩阵 `A,B`，逐项输出「`(A·B)[i,j]` 的最小值」：要求存在 k 取等、且对所有 k 不大于。
- `APSP`（`:116-122`）：输入 0/1 边矩阵 + 权重（无边为 0），实例带有「无负环」约束（`∀ i d, Path w i i d → 0 ≤ d`，`Path` 定义于 `:110-112`，**允许重复顶点**）；每个 `(i,j)` 用两个 cell 输出「是否存在路径（flag）」与「最短距离」。
- `ZeroWeightKClique (k)`（`:129-133`）：输入 `k²` 个 `n×n` 权重块，`yes` 为「存在顶点选择 `v : Fin k → Fin n`，使 `∑_{j} ∑_{i<j} w i j (v i) (v j) = 0`」；**(c)** 该定义即「总边权为零的 k-clique」。

**(b)** 关键点 5 的指数写法：`def Corollary_39_ZeroWeight : Prop := ∀ k ≥ 3, (ZeroWeightKClique k).SolvedInTime (k - ε_T * (k / 3 : Nat))`（`:136-137`）。**(c)** `(k / 3 : Nat)` 是自然数除法，即向下取整 `⌊k/3⌋`，与 **(a)** README:36 的 `O(n^{k−0.0017⌊k/3⌋})` 一致——**weight zero 情形**就是「判定是否存在总权重为 0 的 k-clique」，界对每个 `k ≥ 3` 成立。

**(b)** 值得注意的是 Theorem 22 在 `PaperStatements.lean` 里其实印出**两套**指数（**(a)** README:59 原话：Theorem 22 对每个问题印两个数——经 Theorem 5 的路线是 3SUM `1.99923`、(min,+)/APSP `2.99949`；经 Corollary 26 的路线是 `1.9992` 与 `2.99942`；**五个 headline claims 取的是 Corollary 26 路线较小的那两个数**）。对应声明：`Theorem_22_first`（`PaperStatements.lean:3894`）、`Theorem_22_second`（`:3905`）、`Theorem_22_threeSum`（`:3918`）。

## 证明思路（分步）

### 1. 为什么「稀疏不对称图上的三角形」能同时加速 3SUM 与 APSP（**(c)** 综合 **(a)**/**(b)**）

- **核心动机**：论文标题即结论——用「稀疏、不对称（lopsided）图上的三角形」这一中间结构，同时把 3SUM 压到次平方、APSP/(min,+)-product 压到次立方。**(b)** Exact Triangle 是枢纽：`Theorem_19`（Exact Triangle 次立方）一旦成立，通过归约链（Theorem 21）即可传播到 3SUM、min-plus、APSP（**(b)** `PaperStatements.lean` 中 Theorem 22 的三段式陈述）。
- **lopsided 图是什么**（**(b)** `PaperStatements.lean` 中 Definition 13/14，`LopInstance`/`lopCount`/`lopDetect`）：一个**无权、无向的三部图**，两部 A、B 各 `n` 个顶点，中间部 M **至多 D 个顶点**；`M×A` 与 `M×B` 的边任意，`W ⊆ A×B` 是待查的 query pair 集合。**(c)** 因为中间部只有 D 个点，判定/计数「经过 M 的三角形」可以写成一个**薄矩阵乘积**（`N×D` 乘 `D×N` 矩阵乘积，只需求 W 中的位置）——这正是 `ofMatrices`（`X`、`Y` 为 0/1 矩阵，`W` 为查询集）与脚注 8 所说 `#Lop-AE-SparseTri` 的等价形式。相关分块与容量定义：`pairIndex`、`rankIn`、`chunk`、`queryCap n D := ⌊n²/√D⌋₊`（**(b)** `PaperStatements.lean`，约 `:855-905`）。
- **Exact Triangle 作为中间问题**：Exact Triangle 是「三部完全图、整数边权、是否存在零权三角形」。**(b)** Theorem 17（`PaperStatements.lean:1551`；程序侧 `Programs/Sec3/Theorem17/Claim.lean`）把「每个 Lop-AE-SparseTri 的求解器」转成「Exact Triangle 的求解器」，其时间上界（`bound17`）为 `4ng(T + C·n²/√D) + C(κ n³ log n/g + MM(n)·D^{3/2} + n²·D·g)`；参数取 `D` 为不超过 `n^{1/18}` 的最大 4 的幂、`g := ⌈D^{1/36}⌉`，或 `D := ⌊n^{1/18}⌋`、`g := ⌈D^{0.0315}⌉`（**(b)** `Programs/Sec3/Theorem17/ClaimAtParameters.lean` 头注）。**(c)** 即：先把「找零三角形」归约到「在稀疏中间部 M 上做薄乘积」，再用薄乘积的次立方算法。

### 2. 递归 / 分块结构（**(b)** 库文件注释）

- **Section 2 的递归**（`ThreeSumApsp/Sec2/Recursion.lean` 头注）：`Full` 在「按变量串索引的数组」上递归；**计数**为左串、右串各 `7^L`（`card_leftStr`、`card_rightStr`），递归树深度 `k` 有 `10^k` 个顶点（`card_vertex`），系数 `φ_λ(s)`、`ψ_λ(t)` 取值 `{0, ±1}`（`abs_phi_le_one`、`abs_psi_le_one`）。**(c)** 这是「Thin Matrix Product」（Theorem 5）的算法主体。
- **分块 / tiling**（`ThreeSumApsp/Sec2/Tiling.lean` 头注）：把 `N×D×N` 乘积切成 `K₀² ≤ K ≤ 4K₀²` 个块、`K₀ = ⌊√K⌋`，一个 tile 是一次 `Full` 运行；**编码总数为 `O(N²/D^{1/18})`**（方程 (6)），运行访问的叶子总数也是 `O(N²/D^{1/18})`（**(b)** `Programs/Sec2/Theorem5.lean` 头注）。**(c)** `D^{1/18}` 这个分母正是「指数只改进千分之几」的来源。

### 3. 为什么指数只能改进千分之几（**(c)** 解读）

- 收益来自薄矩阵乘积中的 `D^{1/18}` 因子（**(b)** `Theorem5` 的时间界 `O(N² log²D/D^{1/18})`），而 `D ≈ n^ε` 且 ε 必须取极小值（`D = n^{1/18}` 级别的 ε）。**(c)** 因此节省的指数量级约与 ε/18 同阶，而递归与分块的开销吃掉了绝大部分收益，最终：
  - Exact Triangle 只得到 `3 − ε_T = 3 − 0.0017`；
  - 3SUM 得到 `2 − δ/2`（δ = 1/648 时 `≈ 1.99923`，δ = 0.00175 时取整为 `1.9992`）；
  - (min,+)/APSP 得到 `3 − δ/3`（δ = 1/648 时 `≈ 2.99949`，δ = 0.00175 时取 `2.99942`）。
- **(b)** **(c)** 的边界佐证：`Theorem_22_threeSum`（`PaperStatements.lean:3918`）只把 3SUM 做到 `2 − 1/1296` 与 `2 − 0.00175/2`（多对数因子后），而 3SUM 的 headline 指数是 `1.9992`，二者都是千分级改进。**(a)** README:61 也明确「时间界的常数未优化，它们很大，且多数定理不给数值」。

### 4. 形式化如何把「程序」落到机器上（**(b)** 库文件注释 + **(a)** README:130-134）

- **小程序语言**（`ThreeSumApsp/Lang/Syntax.lean` 头注）：一个带过程与递归的小型命令式语言 `Light`，整数变量、内存、`+ − ×`、比较（`<`、`=`）、`if`/`while`、过程调用。**每执行一个操作计 1 步**（每个常数、变量、运算与 load、比较、赋值、store、分支、调用、返回）；运行受 `word`/`space`/`depth` 三重限制，越界即该运行**不存在**。**(a)** README:132 原话即此。
- **编译器**（`ThreeSumApsp/Lang/Compiler/`，尤其 `WholeProgram.lean`）：`compileProgram` 把 Light 程序编译成 `EndStatement` 的 word RAM。**(b)** 核心定理 `compileProgram_correct`（`ThreeSumApsp/Lang/Compiler/WholeProgram.lean:224-229`）陈述：若 Light 程序 `P` 的 `p0` 在限制内 `c` 步结束，则编译后的程序在 `ramSteps P dec c` 步内给出裁决，且结果保持、内存布局不变。**(b)** 步数界定义：`def _root_.Light.ramSteps (P) (dec) (c) := startCost P dec + stepsPerStep (dispPos P dec) * c`（`:107-108`），其中 `startCost P dec := dispPos P dec + frameSize P + 13`（`:104`）。**(b)** 文档串（`:14-15`）原话：`ramSteps P dec c = c₀ + K c`，`c₀` 与 `K` **只依赖程序 P 的文本（与 `dec`）**。
- **(a)** README:132 原话：「A compiler translates a program to the machine, and a theorem says that a run of c steps becomes a run of at most A·c + A steps, where A depends on the text of the program only.」**(c)** 这正是「步数计数」的定理，使论文的算法运行时间可以以「步数」在形式化机器上被严格证明，而不是在真实硬件上测量。
- **机器层**（`ThreeSumApsp/Machine/`）：`Steps.lean` 定义 `InRange`、`wd`、`Cfg`、`step`、`Steps`、`exec_succ_of_step`、`exec_of_steps`、`exec_mono`、`CodeAt`、`Straight`/`effect` 及各指令的步数引理、`AgreeOutside` 等；`Realized.lean` 用 `RealizedWithin`/`Realized` 把「任意阅读 M 的运行时间」接到 word RAM 程序（`c·T + c` 步）；`Solving.lean` 证明 `Solves`/`IsDataStructure` 的单调性。

## 形式化工程

### 分层与规模（**(b)** 实测统计，仅 `grep`/`wc`/`read`）

- **434 个 `.lean` 文件，共 102,310 行**（`find . -name '*.lean' | wc -l` = 434；`find . -name '*.lean' -exec cat {} + | wc -l` = 102,310）。**(b)**
- 分层（文件数 / 行数）：
  - `ThreeSumApsp/Programs/`：**191 文件 / 52,645 行**（主体，程序实现）；
  - `ThreeSumApsp/Spec/`：38 / 7,875；`ThreeSumApsp/Sec2/`：14 / 3,400；`ThreeSumApsp/Sec3/`：22 / 4,850；`ThreeSumApsp/Sec4/`：16 / 4,448；`ThreeSumApsp/Sec5/`：12 / 2,516；
  - `ThreeSumApsp/RunningTimes/`：29 / 3,876；`ThreeSumApsp/TimeClaims/`：7 / 1,552；`ThreeSumApsp/Util/`：28 / 4,345；
  - `ThreeSumApsp/Lang/`：42 / 9,033（其中 `Lang/Compiler/` 10 / 2,518，`Lang/Lib/` 15 / 2,946）；`ThreeSumApsp/Machine/`：5 / 842；`ThreeSumApsp/ModelChecks/`：3 / 324；`ThreeSumApsp/Statements/`：4 / 584；`ThreeSumApsp/ConditionalTimes/`：5 文件。
  - 顶层：`EndStatement.lean`（139 行）、`PaperStatements.lean`（4,194 行）、`Challenge/`（2 文件 / 348 行）、`Solution/`（2 文件 / 20 行）、`ThreeSumApsp.lean`（23 行）。
- **依赖规则**（**(a)** README:154、**(b)** `scripts/README.md`、**(c)** 实跑）：`ThreeSumApsp/Sec2.lean` **只** import 文件夹 `ThreeSumApsp/Sec2/` 里的文件、不 import 其他；`layers.py --check` 按 `MAY_IMPORT` 表检查各文件夹的 import 顺序，并检查 `ThreeSumApsp.lean` 能到达每个文件。**(b)** `scripts/README.md` 对 `layers.py` 的说明原话："It is a help for keeping the layout; **it checks nothing about the mathematics.**" **(补抓后实跑)** `python3 scripts/layers.py --check` **退出码 0、无 breach**。MAY_IMPORT 表自底向上为：`Util: ""` → `Sec: Util` → `ConditionalTimes: Util Sec` → `TimeClaims: Util Sec` → `Spec: Util Sec` → `Machine: Util` → `Lang: Util Machine` → `Programs: Util Sec TimeClaims Spec Machine Lang` → `RunningTimes: … Programs` → `Statements: … RunningTimes` → `ModelChecks: Util Sec Machine Statements`。实测各层实际 import 数：Sec→Util 30；ConditionalTimes→Util 1、Sec 2；TimeClaims→Util 4、Sec 4；Spec→Util 21、Sec 17；Machine→Util 4；Lang→Util 11、Machine 3；Programs→Util 7、Sec 25、TimeClaims 4、Spec 45、Machine 0、Lang 92；RunningTimes→Util 2、Sec 8、TimeClaims 6、Spec 1、Machine 3、Lang 10、Programs 32；Statements→Util 0、Sec 5、Machine 2、Lang 1、RunningTimes 3；ModelChecks→Util 1、Machine 2、Statements 1。
- **`docs/` 目录（补抓后已获得，8 个文件）**：README 引用的 `docs/INDEX.md`、`docs/PROGRAMS.md`、`docs/FILES.md`、`docs/REMARKS.md`、`docs/MACHINE.md`、`docs/VERIFYING.md`、`docs/paper-items.json`、`docs/programs.json` **现已全部抓取到本地**，字节数依次为 35,633 / 99,230 / 39,049 / 76,203 / 88,607 / 23,063 / 31,970 / 2,823。**(补抓后)** 下面此前标注「本地缺失」的结论现已可逐条核验。

### Challenge / Solution 分工与 Comparator（**(a)** README:92-112 + **(b)** 实测）

- **(b)** `Challenge/EndStatement.lean` 恰有 **5 个 `theorem`**（每个 `:= by sorry`），名为 `endStatement_theorem_19`、`endStatement_theorem_22_3SUM`、`endStatement_theorem_22_MinPlus`、`endStatement_theorem_22_APSP`、`endStatement_corollary_39_zeroWeight`（`:58-80`）；`Challenge/PaperStatements.lean` 恰有 **132 个 `theorem`**。
- **(b)** 两份 Comparator 配置：`comparator-endstatement.json` 的 `theorem_names` 为上述 5 个；`comparator-paperstatements.json` 的 `theorem_names` 为 **132 个**，`definition_names` 为**空**。**(a)** README:108 解释空的原因：`definition_names` 是给 Comparator README 所称「definition holes」用的（挑战方希望「留空定义由 solution 填充」），而 `Challenge/` 的文件**只声明定理**，所以没有需要列出的定义。
- **(a)** README:102-108：Comparator 是 Lean Focussed Research Organization 的 [Comparator](https://github.com/leanprover/comparator)（tag v4.33.0）；两份配置在全新 clone 中分别运行，先在沙箱内编译 `Challenge` 与 `Solution`，然后在 Lean 的 elaborator **之外**验证：**(a)** (i) 每个列出的定理在两边有**完全相同的陈述**（作为 Lean term），且陈述中提到的每个定义在两边也相同；(ii) 证明除 `propext`、`Quot.sound`、`Classical.choice` 外不依赖任何公理，故不依赖 `sorry`；(iii) 证明依赖的一切通过 Lean kernel，并（按配置要求）通过**第二个独立 kernel `nanoda`**。
- **(b)** 对照：`PaperStatements.lean` 中除 5 个 headline claims 外，还有 `Agreement_*` 声明（`:3703-3778`，共 **9 个**：`Agreement_exactTriangle`、`Agreement_minPlusProduct`、`Agreement_apsp_noNegativeCycle`、`Agreement_apsp_output`、`Agreement_rowByRow`、`Agreement_cliqueWeight`、`Agreement_solves`、`Agreement_bigO`、`Agreement_solvedInTime`），用于核对两个文件中「同一概念各自定义的说法一致」（**(a)** README 称这类为 `Agreement_` 前缀、被比较的定义）。
- **(b)** **nanoda 二次内核**：`comparator-paperstatements.json` 的 `enable_nanoda` 为 `true`，即对 PaperStatements 的比对额外要求通过 `nanoda` 这个独立 kernel（**(a)** README:106）。

### 可信文件清单（**(a)** README:80-90、**(b)** `lakefile.toml`）

- **(b)** `lakefile.toml` 声明五个 `lean_lib`，其中 `EndStatement`、`PaperStatements` 是**可信（trusted）**层，`ThreeSumApsp`、`Solution` 为**非可信**（证明层），`Challenge` 为可信的「陈述层（含 `sorry`）」。**(a)** README:80-90 的「What a reader must trust」列出需信任的对象：五个 claim 只需读 `EndStatement.lean`（其核心库只用到整数、自然数、有理数、列表、位向量）；其他陈述只需读 `PaperStatements.lean`（只 import Mathlib 与 `EndStatement`），且「陈述与证明从它 import 同一定义，Comparator 确认两边相同，而**没有任何工具能判断它们是否等于论文所说的话**」；其余需信任的是 Lean 内核、三条公理 `propext`/`Classical.choice`/`Quot.sound`、检查流程本身，以及 PaperStatements 用到的 Mathlib 定义。
- **(a)** README:154 提到 `scripts/index.py` 会写出 `INDEX.md`、`PROGRAMS.md`、`FILES.md` 以及 `REMARKS.md` 的最后一节（数据源 `docs/paper-items.json`、`docs/programs.json`）；**其他文档没有脚本生成**。**(补抓后)** `scripts/` 已完整抓取到 5 个脚本 + README：`generate.py`（12,895 字节，读 `Challenge/` 生成 `comparator-*.json` 与 `PrintAxioms.lean`）、`index.py`（29,364 字节）、`layers.py`（3,751 字节）、`check.sh`（1,083 字节）、`PrintAxioms.lean`（7,398 字节）、`README.md`（5,622 字节）。**(b)** `scripts/README.md` 记录 `generate.py` 的解析规则：只读简单形式的 `Challenge/` 文件，命令必须在第 0 列、其内容缩进，定理须形如 `theorem NAME ... := by sorry`（或 `:= sorry`），内部不得有第二个声明、第二个 `sorry`、第二个 `:=`，也不得出现 `COMMAND` 名单中的词与符号（`variable`、`open`、`@[`、`#eval` 等）；`#s` 记法也在名单内，以 `run_`、`add_`、`register_` 开头的非限定名也需写命名空间，否则脚本会停手报错。**(b)** `check.sh` 原话："It fails on an error and on a warning outside `Challenge/`. **It does not run Comparator.**"

## 这个形式化到底保证了什么

1. **Comparator 保证的东西**（**(a)** README:102-108 + **(b)** 配置实测）：Comparator 比对 `Challenge/` 与 `Solution/` 中同名定理，确认**(i)** 陈述逐字相同（作为 Lean term）、被提及的定义相同，**(ii)** 证明不依赖 `sorry` 与额外公理，**(iii)** 依赖内容通过 Lean kernel（及 nanoda）。**(a)** 换言之，它机器保证了「**Solution 所证明的，正是 Challenge 所陈述的**」。
2. **它不保证的东西**（**(a)** README 原话）：**「没有任何工具能判断它们是否说了论文所说的话」**（README:85 语境）。**(c)** 也就是说，「`Challenge/` 的陈述是否等于论文的命题」这一层**没有任何机器检查**——论文命题到 Lean 陈述的转写由作者人工完成，由 `PaperStatements.lean` 的 docstring 逐条引用论文原句（**(a)** README:126 说 docstring 引用论文句子、引用经作者许可），并以 `NOTE` 标记与印刷文本不符之处。
3. **运行时间是形式化机器上的步数，不是真实硬件**（**(c)**，由 **(b)** 定义支撑）：`SolvedInTime` 定义的是 word RAM 上 `exec` 的**步数**，BigO 用整数幂表述，编译器定理把 Light 语言的步数线性放大。**(a)** README:61 明确「claims 说的是程序存在；证明描述程序，但程序里并非一切都被计算出来」，时间界常数未优化且很大。

## 疑点、风险、未完成

- **⚠ 作者分工（需向用户明确）**：**(a)** 3sum-apsp 的 `README.md` **从未提到 Claude 或 Anthropic 作为该形式化的作者**；它只写「This formalization accompanies the paper *Truly Subquadratic 3SUM and Truly Subcubic APSP via Triangles in Sparse Lopsided Graphs* **by Josh Alman and Virginia Vassilevska Williams**」，并说该形式化「states results of the paper as theorems of Lean 4, in the paper's notation and numbering, and proves these theorems」。**(a)** 父仓库 `anthropics/formal-math/README.md` 的表格对 3sum-apsp 只写「(Alman–Vassilevska Williams, arXiv:2610.06783)」，**没有**像 `eth/`、`vp-vnp/`、`lattices/`、`isp-hilbert-spaces/` 等兄弟条目那样写「(Claude, …)」。**(b)** 但归属证据是硬的：`NOTICE` 明写 "ThreeSumApsp: a Lean 4 formalization of … / **Copyright 2026 Anthropic, PBC** / This product is licensed under the Apache License, Version 2.0"；全部 `.lean` 文件头为 "Copyright (c) 2026 Anthropic, PBC. All rights reserved."；`LICENSE` 为 Apache-2.0 全文。**(b)** `NOTICE` 还写明：Lean 文件注释与本产品文档**引用了论文的陈述与句子**，该等引用经论文作者许可以 Apache-2.0 收录；依赖 Lean 4 与 mathlib4（按 `lake-manifest.json` 固定版本拉取，不含在本产品内），其中 `ThreeSumApsp/Util/PrimesInWindow.lean` 的 4 个证明改自 mathlib4 的 `Mathlib/NumberTheory/Bertrand.lean`（作者 Patrick Stevens、Bolton Bailey，Apache 2.0）。**(c)** 结论：**「论文由人类数学家 Alman 与 Vassilevska Williams 撰写、Lean 形式化由 Anthropic 发布」是确证的**；但「**Lean 代码由 Claude 写出**」这一点，**3sum-apsp 的 README 里没有明文**，与 `zeta23/` 的 README 有一句直白的 "all Lean code in this repository … was written by Claude (Anthropic)" 形成对比。要确认只能看作者在 PR #28 的说明或 GitHub 账号活动——**属未核实**。
- **⚠ `docs/` 目录（补抓后已获得，8 个文件）**：README 承诺逐节记录分歧的 `docs/REMARKS.md`（76,203 字节）、机器模型的 `docs/MACHINE.md`（88,607 字节）、逐条对照的 `docs/INDEX.md`（35,633 字节）、可信文件清单 `docs/FILES.md`（39,049 字节）、验证说明 `docs/VERIFYING.md`（23,063 字节）、程序清单 `docs/PROGRAMS.md`（99,230 字节），以及数据源 `docs/paper-items.json`、`docs/programs.json`。**(补抓后)** 下面几条此前标注「本地缺失」的结论现已可核验。
- **REMARKS 记录的内容类型**（**(a)** README:158-160 + **(补抓后)** `docs/REMARKS.md` 首节原文）：`docs/REMARKS.md` 逐节记录与印刷文本的**分歧**，「多数是论文未明说的假设、在两种读法之间的选择、以及把 `n^μ`、`n/d` 这类量**朝某个方向取整**为整数的方式；有些步骤需要一个论文未印出的论证或假设；论文的任何界都**没有改变**」。REMARKS 开篇即声明："None of the differences affects a result of the paper or changes one of its bounds." **(b)** 佐证：`PaperStatements.lean` 中确有 **34 个以 `NOTE.` 开头的注释段落**（`grep -c "^NOTE\. "`），例如 `D ≥ 1` 被假设、`n^τ` 向下取整（`hintSize`）、空间被解释为「预处理后数据结构所占内存范围」等。**(补抓后)** REMARKS 的最后一节「Every NOTE」由 `scripts/index.py` 生成，其余部分无脚本生成。
- **(补抓后) REMARKS 的「What is not proved」一节（可逐条核验）**：明确列出未证或仅条件式证明的论文条目——**(1) 真实输入与 Section 5.1**：Theorem 35 与 Theorem 2 的真实输入一半是关于 real RAM 上 Las Vegas 算法的；Corollary 38 与 Lemma 37 输入是实数；「机器只有整数字、无随机比特，故这些运行时间在任何机器上都未被证明」；Theorem 34 虽为整数输入，但**依赖于 Theorem 33（论文证了、此处未证）**，且其界含矩阵乘法的指数 μ（此处未定义），故其运行时间也未被证明。**(2) 三个条件引理**：它们是库中的引理而非陈述，只检查论文从一条运行时间句子到下一条的演绎，「三条都不证明任何运行时间，也都不是论文的定理」；每条演绎的起点都是假设。**(3) Theorem 33 与被引结果**：Theorem 33「论文证了，此处未证，仅作假设出现」；Lemma 36 重述 [CVX22] 的随机化归约，作为运行时间句子时仅作假设。**(4) Theorem 17 与 21 的印刷形式**：它们不是关于机器程序的陈述，因为程序无法被直接当子程序调用；Theorem 17 在不给运行时间的情况下陈述（`theorem_17`），Theorem 21 的部分同理；库为调用任意求解器的语言程序证明了两个版本。**(5) [VW13] 与 [VW18] 的程序不与原文比对**：论文引用 Theorem 21 的归约与 Corollary 39 证明中的 [VW13] 归约时未给证明；[CH20] 的构造跟随该论文的证明（有修改），但 [VW13]/[VW18] 的程序是本形式化自建的构造，**未与那两篇论文的构造比对**。**(6) 矩阵乘法的指数**（ω、α、μ 与矩形指数）未定义，论文用到其界处一律写成显式假设或数字；Corollary 40 中「[vdBNS19] 的三个猜想之一失败」意为「用任意实数替换矩形指数、只要求满足 Corollary 40 指名的下界，则程序达到比猜想允许的更小指数」，而「真实指数满足这些下界」未被证明。**(7) 引理与证明内部的运行时间句子**（如 Lemma 29 的第二句、Section 2.4.4 与 Theorem 30 证明中的成本段落）没有自己的陈述。**(8) 论文称为「被反驳」的假设**（3SUM、APSP、Exact Triangle、k-Clique 等）未定义，只陈述运行时间；[vdBNS19] 的猜想是例外。**(9) 顶点数多于 n^{1/18} 且不超过 n^{0.12} 的三角形问题**（Section 1.1 的 "for every ε < 0.1204"）未证；到 n^{1/18} 为止是 Corollary 16，超过则 Theorem 25 与 Corollary 32 只对方阵陈述。**(10) 经由论文只点名而未证明的归约所得的推论**：Section 1.2 的 "More new algorithms" 清单、Corollary 39 之后的 "also on general graphs"、Section 5.4 末的 Conjecture 5.7 变体。**(11) 判定问题的搜索版本**，以及两个规模陈述中 N = 0 或 D = 0 的实例。**(12) Remark 12** 无数学主张，**Remark 23**（3XOR）只用一句话指出方法不给证明；**图 1、2、5、8** 无自己的主张；**图 7** 画出 Lemma 11 的计数，其图注有两处 remark 未陈述；**图 9** 只是 Section 4.2 定义的小例子，无陈述。
- **(补抓后) Section 2 的差异条目（抽样）**：**(1) Lemma 10 第二条主张**带额外假设 `0 < L ∨ U ≠ ∅`（论文中 L ≥ m ≥ 1 蕴含它），`Pruned.called_iff` 带 `1 ≤ k ∨ U.Nonempty`。**(2) Section 2.4.2 的 Pruned**：Lean 中 S_λ = ∅ 的项返回零数组，故求和恒有十项。**(3) Section 2.4.3 的 m ≤ L 未被陈述**（论文由 L = 19m 与 L ≥ 10m 蕴含），Lean 把它写成假设并作为 layout 结构的字段，承载它的陈述是 `sec2_card_outStr_of_leaf` 与 `eq_5_ratio`。**(4) 叶的序 d 取值范围**：论文中 0 ≤ d ≤ m，Lean 中叶的序是整数值，`card_filter_order_eq` 带假设 d ≤ m。**(5) Lemma 11 证明中的严格不等式**需要 m ≥ 1，`sum_alpha_small_orders_lt` 带 `1 ≤ m`。**(6) Section 2.3.3/2.3.4 的字符串与行列的对应**：Lean 把这些双射做成 layout 结构的字段，并对每个 layout 证明所有铺砌引理。**(7) Section 2.4.4 的 N**：论文对原规模与补齐规模用同一个字母，Lean 区分。**(8) Section 2.4.4 的小假设**见 `K_le_pow`、`abs_bandArrayL_le`、`abs_bandArrayR_le` 处的 NOTE。另有「Left out on purpose」一节列出无 Lean 对应物的段落（Strassen 的 7^L = N^{log₂7} < N^{2.81} 只保留 log₂7 < 2.81 的引理 `logb_two_seven_lt`；脚注 6 的 border-rank 形式；若干近似备注；"The private leaf contributes to no other output string"）。
- **(补抓后) `docs/MACHINE.md` 的三部分结构**：Part 1 描述机器、如何在机器上「求解」、输入如何布局、怀疑者该查什么；Part 2 从一个主张追到机器，描述小程序语言及其到机器的编译器与证明；Part 3 走遍程序：哪个程序支撑哪个陈述、routine 与论文步骤如何对应、在哪里偏离论文及其原因。文件开篇声明 "Only Part 1 has to be read in order to believe a statement."、"No bound of the paper changes."。Part 1 还给出一张**论文字母 ↔ Lean 字母**对照表（ν→κ、w→η、新增 c/c₀、b 为字长斜率），并声明 "log" 指自然对数、ε* = ln 4/(5 ln 10)。
- **(补抓后) `docs/VERIFYING.md` 的四部分与两个判定**：Part 1 概念——程序（`Stmt` 的 skip/set/store/;;/ite/while/call/for 简写）、状态与步数与限制（`Limits` 的 word/space/depth）、两个判定 `Ends`（文本在 T 步内结束于满足 Q 的状态）与 `Meets`（过程 p 在深度 d、参数 vals、内存 μ 下结束于满足 R 的结果，docstring 称其为过程的 **contract**）、`Seg`（列表从地址 a 起存放）、`SameOutside`。规则形如 `Ends.setToThen`，把目标拆成对各部分的子目标并附两个副条件（求值在限制内且给出 z；时间足够），"Both have default proofs"。关键设计（原文）：**"Time is handed on, not added up."**——规则要求单条语句成本至多 T 并把 T 减去该成本留给其余部分，因此**证明里不写任何单条语句的步数计数**。调用规则只给调用者被调者的 contract，故调用者的证明不依赖被调者的函数体。文件开篇即声明："You need not trust it: Lean checks every theorem that is mentioned here, and the statements of `EndStatement.lean` and `PaperStatements.lean` speak of the word RAM only, not of the notions below."
- **舍入方向的选择**（**(a)** README:160 + **(b)** 实例）：`PaperStatements.lean` 中 `hintSize τ n := ⌊(n:ℝ)^τ⌋₊` 的注释明确「论文把 `n^τ` 当整数，这里向下取整」；多处 `NOTE` 记录为假设（如 `D ≥ 1`、`N ≥ 1`、`τ₂ < 1`）。**(补抓后)** `docs/REMARKS.md` 的「Differences / Running times」小节逐条记录了这类取整方向的选择，并明确「论文的任何界都没有改变」。
- **论文未印出论证的步骤**（**(a)** README:160）：上述 REMARKS 记录「Some steps need an argument or a hypothesis that is not printed」。**(补抓后)** `docs/REMARKS.md` 的「What is not proved」一节把这类条目逐条列出（详见上文第 5 条）。
- **Corollary 40「没证」的准确含义（需更正前提）**：**(b)** `Challenge/PaperStatements.lean` **确实包含** Corollary 40 的三个定理（`Corollary_40_times`、`Corollary_40_general_times`、`Corollary_40_fail`，对应 `PaperStatements.lean:4086-4120`），且它们在 Comparator 的 132 条比对名单内，即**已形式化并已证**。**(a)** 未证的不是定理本身，而是其**前提**：README:12 表格在「with the bounds as printed」后加注「(for Corollary 40 see 'What is not proved')」，README:73 原话：矩阵乘法指数 `ω`、`α`、`μ` 与**矩形指数****未定义**，论文凡用到其界处都写成显式假设或数值；Corollary 40 说「[vdBNS19] 的三个猜想之一失败」在形式化中的含义是——**把矩形指数换成任意实数、只要求满足 Corollary 40 所列下界**，然后程序达到比猜想更小的指数；**「真实指数满足这些下界」并未被证明**。**(c)** 因此准确表述是：**Corollary 40 已证，但它是条件式的，其「真实指数满足下界」这一前提未证**；用户前提「Corollary 40 没证」不完全准确。
- **其余未完成/未证项**（**(a)** README:67-78）：条件引理（`ThreeSumApsp/ConditionalTimes/`，共 5 文件，含 Theorem 34/35、Corollary 38）只证明运行时间主张之间的**演绎**，不证明任何运行时间，Comparator 不比较它们；**任何机器上均未证**：真实输入的运行时间（Theorem 35、Lemma 36/37、Corollary 38、Theorem 2 的真实输入半）、Section 5.1（Theorem 33、34）、Theorem 17 与 21 **印刷形式**的运行时间；Theorem 33 只作为假设（未证）、Lemma 36 的随机化归约 [CVX22] 只作为假设；`ModelChecks/`（3 文件）是「对模型的检查」，注释明示**没有任何陈述依赖它们**（**(b)** `ThreeSumApsp/ModelChecks/`）。
- **「README records no run of the tool」的含义**（**(a)** README:110 原话，完整句为「**This README records no run of the tool.**」）：**(c)** 指该 README **没有记录任何一次 Comparator 的实际运行**——即没有任何一条「我们运行过 Comparator 并得到通过」的结果被写入这份文档。**(a)** 佐证：README:112 说明 `scripts/check.sh`（约 10 分钟、8 核）运行 `generate.py --check`、`index.py --check --names`、`layers.py --check`、`lake build` 等，但**明确说「The script does not run Comparator」**。**(c)** 风险：读者无法从 README 确认 Comparator 是否真的被成功执行过，只能信任作者对工具行为的描述。

## 关键数字清单

- **文件规模**：**434** 个 `.lean` 文件 / **102,310** 行（实测）。
- **`EndStatement.lean`**：**139** 行，import 数为 **0**，证明数为 **0**，声明数 20（含 9 类指令、`exec`、`loadWords`、`BigO`、`Problem`、`SolvedBy`、`SolvedInTime`、5 个 Problem、5 个 headline claim）；5 个 headline 声明分别在 `:85-86`、`:95-96`、`:106-107`、`:125-126`、`:136-137`。
- **`PaperStatements.lean`**：**4,194** 行；`def` 总数 **362**，含 `: Prop` 的声明 183；`Agreement_` 声明 9 个（`:3703-3778`）；以 `NOTE.` 开头的注释段落 **34** 个。
- **Challenge / Solution**：`Challenge/EndStatement.lean` **5** 个 `theorem`，`Challenge/PaperStatements.lean` **132** 个 `theorem`；`Solution/` 共 2 文件 20 行（每文件 import 证明、不新增内容）。
- **Comparator**：`comparator-endstatement.json` `theorem_names` = **5**；`comparator-paperstatements.json` `theorem_names` = **132**、`definition_names` = **[]（空）**、`permitted_axioms` = `[propext, Quot.sound, Classical.choice]`、`enable_nanoda` = `true`。
- **五个 headline 指数**：Exact Triangle `3 − 0.0017`；3SUM `1.9992`；(min,+)-product `2.99942`；APSP `2.99942`；Zero-Weight k-Clique `k − 0.0017·⌊k/3⌋`。
- **Theorem 22 两套指数**（**(a)** README:59）：Theorem 5 路线 `1.99923`（3SUM）/ `2.99949`（min-plus、APSP）；Corollary 26 路线 `1.9992` / `2.99942`。
- **支撑常量**：`ε_T = 0.0017`（`EndStatement.lean:82`）；`BigO` 举例 `1.9992 = 2499/1250`（`EndStatement.lean:48-51`）；Theorem 17 参数 `D` 为不超过 `n^{1/18}` 的最大 4 的幂、`g = ⌈D^{1/36}⌉`（或 `D = ⌊n^{1/18}⌋`、`g = ⌈D^{0.0315}⌉`）；brute force 上界 `100 n³ + 100` 步（`Programs/Sec3/Theorem19/BruteForceClaim.lean`）。
- **机器与编译**：word RAM 指令 **9** 类；`ramSteps P dec c = startCost P dec + stepsPerStep (dispPos P dec) * c`，`startCost = dispPos + frameSize + 13`（`ThreeSumApsp/Lang/Compiler/WholeProgram.lean:104,107-108`）；编译定理 `compileProgram_correct` 在 `:224-229`。
- **层文件数**：`Programs/` **191** 文件（52,645 行，最大层）；`Lang/` 42、`Spec/` 38、`Util/` 28、`RunningTimes/` 29、`Sec3/` 22、`Sec4/` 16、`Sec2/` 14、`Sec5/` 12、`Machine/` 5、`ModelChecks/` 3、`ConditionalTimes/` 5、`TimeClaims/` 7、`Statements/` 4。
- **层数（MAY_IMPORT 表）**：**12 层**，自底向上 `Util → Sec → {ConditionalTimes, TimeClaims, Spec, Machine} → Lang → Programs → RunningTimes → Statements → ModelChecks`（详见上文「依赖规则」条）。**(补抓后实跑)** `scripts/layers.py --check` 退出码 0、无 breach。

## 附：素材完整性（补抓后已全部就位）

本地素材现已与上游 `anthropics/formal-math` 提交 `main` 完全对齐（3sum-apsp 456 个文件，全部 size 一致；仅仓库级 `.github/` 7 个文件按设计跳过）。本笔记原先标注「本地缺失 / 未核实」的条目（`docs/` 8 个文件、`scripts/` 5 个脚本 + README、`LICENSE`、`NOTICE`、`lean-toolchain`）**均已抓取并逐条核验**，正文中相应位置已改为「(补抓后)」标记。仍存的未核实项只有两处，且都**不是文件缺失**：(1) `docs/REMARKS.md` 的「What is not proved」清单中若干条目所依赖的**论文原文**未随仓库提供，需读者自行对照 arXiv:2610.06783；(2) `docs/INDEX.md`/`docs/PROGRAMS.md` 声明「哪条陈述对应论文哪一条」，这层对应关系**同样没有机器检查**。

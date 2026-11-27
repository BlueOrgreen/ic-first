# 49 - OCV 设计原理入门（OCV / AOCV / POCV）

> 专题入门 · 约 40–50 分钟 · **Signoff 进阶 · 面试高频** · 配合 [48 - PVT](./48-pvt-入门.md)、[09 - 时序路径 §CPPR](./09-flip-flop-timing-check-and-path.md#25-common-path-与-cppr)、[notes/Liberty 库 §5](./notes/01-lib-library-guide.md) 阅读

[← PVT 概念入门](./48-pvt-入门.md) | [返回索引](./README.md) | [下一篇：CRPR 概念解析 →](./50-crpr-入门.md)

> 本文整理自吾爱IC社区「OCV 设计原理」专题（2022-03-30），结合 Max-Min vs POCV 分布图、SOCV 定义图重写。

---

## 学习目标

- 理解 **OCV（On-Chip Variation）** 为何存在、解决什么问题
- 掌握传统 OCV 的 **全局 derate** 思路与 `set_timing_derate` 用法直觉
- 理解 **AOCV / SBOCV** 如何按 path depth、path distance 细化 derate
- 理解 **POCV / SOCV** 的统计模型（正态分布、μ、σ）
- 知道 **CPPR** 与 Common Path 的关系
- 能对比 OCV → AOCV → POCV 的演进与悲观度差异

---

## 1. 为什么需要 OCV？

### 1.1 片内偏差（On-Chip Variation）

**PVT** 描述的是 **不同芯片、不同环境** 之间的变化（见 [48 - PVT](./48-pvt-入门.md)）。

但即使 **同一块 die** 上，不同位置的晶体管也会有 **变快或变慢** 的现象——这就是 **OCV（On-Chip Variation，片内变化）**。

```
同一颗 die 上：
  左上角 NAND2  → delay = 0.052ns
  右下角 NAND2  → delay = 0.048ns   ← 同类型单元，不同位置有偏差
```

| 概念 | 范围 | 例子 |
|------|------|------|
| **PVT** | 芯片之间、环境之间 | SS corner vs FF corner |
| **OCV** | **同一 die 内部** | 相邻两个 INV 快慢不同 |

**如果不建模 OCV：** STA 只用 `.lib` 标称 delay，会 **过于乐观** → 流片后 setup/hold 失败。

---

## 2. 英文基础概念速查

| 英文 | 中文 | 说明 |
|------|------|------|
| **OCV** | On-Chip Variation | 片内工艺偏差 |
| **Derate** | 降额 / 悲观修正 | 在标称 delay 上乘系数，加大 margin |
| **Timing Derate** | 时序降额 | STA 中对 cell/net delay 施加的倍数 |
| **Launch** | 发射 | 数据出发的 FF / 时钟沿 |
| **Capture** | 捕获 | 数据到达的 FF / 时钟沿 |
| **Data Path / Data Line** | 数据路径 | Launch Q → Capture D 的组合逻辑段 |
| **AOCV** | Advanced OCV | 按路径深度、物理距离细化的 OCV |
| **SBOCV** | Stage-Based OCV | Cadence 叫法，与 AOCV 同类 |
| **POCV** | Parametric OCV | 参数化 / 统计 OCV |
| **SOCV** | Statistical OCV | Synopsys 叫法，与 POCV 同类 |
| **CPPR** | Clock Path Pessimism Removal | 移除时钟公共路径上的重复悲观 |
| **CRPR** | Clock Reconvergence Pessimism Removal | CPPR 的 Synopsys 旧称，常混用 |
| **LVF** | Liberty Variation Format | `.lib` 中携带 σ 等 variation 数据的格式 |
| **μ (mu)** | 均值 | 正态分布中心，≈ 标称 delay |
| **σ (sigma)** | 标准差 | 偏差离散程度 |
| **Nominal Delay** | 标称延迟 | `.lib` 无 variation 时的典型 delay |

---

## 3. 传统 OCV（On-Chip Variation）

### 3.1 核心思路

OCV 在 timing path 上设置 **统一的 derate（降额系数）**，使分析比理想情况 **更悲观**，以覆盖生产中的 variation。

| 特点 | 说明 |
|------|------|
| **全局统一** | 同类型 path 用同一套 derate，不区分深度、距离 |
| **悲观度较高** | 所有 cell 都按最坏情况放大，容易 over-pessimistic |
| **实现简单** | 一条 `set_timing_derate` 命令即可 |

### 3.2 Derate 数值含义

**Derate** = 在标称 delay 上乘的倍数。

**Setup 分析示例：**

| 路径段 | Derate 示例 | 效果 | 为何更悲观 |
|--------|------------|------|-----------|
| **Launch clock** | 1.1 | delay × 1.1，**变慢** | 数据更晚出发 → setup 更难 |
| **Capture clock** | 0.9 | delay × 0.9，**变快** | 捕获沿更早到 → setup 更难 |
| **Data path** | 1.1 | delay × 1.1，**变慢** | 数据更晚到达 → setup 更难 |

```
Setup 要证明：数据在捕获沿之前到达
→ Launch 越慢、Data 越慢、Capture 越快 → 越难满足 → derate 往这个方向调
```

**Hold 分析** 则相反方向：Launch 要快、Capture 要慢、Data 要快。

### 3.3 实现方式

| 方式 | 说明 |
|------|------|
| **微小差异 PVT 库** | 在主 PVT 库之外，用略快/略慢的 corner 库模拟 variation |
| **`set_timing_derate`** | PrimeTime 等工具的全局/分段 derate 命令 |

```tcl
# 示例直觉（具体值以 foundry 文档为准）
set_timing_derate -early 0.9  [get_clocks ...]   ;# capture 方向
set_timing_derate -late  1.1  [get_clocks ...]   ;# launch 方向
set_timing_derate -late  1.1  [get_cells ...]    ;# data path
```

### 3.4 Common Path 与 CPPR

Launch 和 Capture 的时钟路径有一段 **重叠（Common Path）**：

```
时钟源 ── Common Path ──┬── Launch 独有段 ──→ Launch FF CLK
                        └── Capture 独有段 ──→ Capture FF CLK
```

做 OCV 时，Common Path 上的悲观 margin 可能被 **launch 和 capture 各加一次**（重复悲观）。

**CPPR（Clock Path Pessimism Removal）** 会移除这部分重复悲观，使 slack 更接近真实。

详见 [09 - 时序路径 §2.5](./09-flip-flop-timing-check-and-path.md#25-common-path-与-cppr)。

---

## 4. AOCV（Advanced OCV / SBOCV）

### 4.1 传统 OCV 的问题

传统 OCV 对整条 path 用 **统一 derate**——太粗放：

- 路径只有 2 级逻辑，和路径有 20 级逻辑，用同一个 derate → **过悲观**
- 物理上挨着的 cell 和相距很远的 cell，用同一个 derate → **不精确**

### 4.2 AOCV 改进

**AOCV（Advanced OCV）** = 在传统 OCV 基础上，考虑：

| 维度 | 英文 | 说明 |
|------|------|------|
| **路径深度** | Path Depth / Stage | cell 在整条时序路径中所处的 **逻辑级数** |
| **物理距离** | Path Distance | cell/net 在版图上跨越的 **物理距离** |

Cadence 工具中常叫 **SBOCV（Stage-Based OCV）**——与 AOCV **是同一类东西**，只是厂商命名不同。

### 4.3 AOCV Derate Table

Foundry 或工具提供 **AOCV 表**，按 depth / distance 查 derate：

```
Path Depth（级数）：
  1~3 级  → derate = 1.02
  4~8 级  → derate = 1.05
  9+ 级   → derate = 1.08   ← 级数越多，累积 variation 越大

Path Distance（物理距离）：
  < 100μm  → derate = 1.02
  100~500μm → derate = 1.05
  > 500μm  → derate = 1.08
```

**直觉：** 路径越长、cell 越多、物理跨度越大 → 统计上 variation 累积越多 → derate 越大。但比 OCV 统一 1.1 **更精细、更少过度悲观**。

### 4.4 实现

| 输入 | 说明 |
|------|------|
| **AOCV 表文件** | Foundry 提供，工具 `read_aocvm` 读取 |
| **仿真数据** | 基于不同逻辑深度、物理距离的 SPICE/硅数据拟合 |

---

## 5. POCV / SOCV（统计 OCV）

### 5.1 从「方波」到「钟形曲线」

![Max-Min Delay 模式 vs POCV Statistical Delay 模式：均匀分布 vs 正态分布](./assets/ocv-maxmin-vs-pocv-statistical.png)

| 模式 | 分布形状 | 含义 |
|------|----------|------|
| **Max-Min Delay（传统 OCV）** | **矩形（均匀）** | delay 在 Min~Max 之间等可能，取最坏 = Max |
| **POCV Statistical Delay** | **正态（钟形）** | delay 最高概率在 **μ（期望）** 附近，两端概率低 |

**关键直觉：**

- 传统 OCV：假设 delay 可能到 Max，且概率一样 → **很悲观**
- POCV：大多数 cell 的 delay 集中在 **μ** 附近，极端 Max 概率很低（3σ 外仅 0.3%）→ **更 realistic、更少 over-design**

### 5.2 SOCV 定义

![What Is Statistical OCV (SOCV)? 定义与正态分布概率区间](./assets/socv-statistical-ocv-definition.png)

**SOCV（Statistical On-Chip Variation）** = Synopsys 对 POCV 的叫法，**与 POCV 同类**。

> SOCV is a variation modeling technique that computes the impact of **local process variations** on the delay and slew of each instance in the design at a given global variation corner. SOCV propagates the **sigma of arrival and required times** through the timing graph and then computes **statistical characteristics of slack** at all timing pins.

**人话：**

1. 每个 cell 的 delay 不是固定值，而是 **带 σ 的分布**
2. 把 arrival / required time 的 **σ 沿 timing graph 传播**
3. 在每个 pin 上算 **slack 的统计特性**（均值、方差）

### 5.3 正态分布与 3σ

| 区间 | 覆盖概率 |
|------|----------|
| **μ ± 1σ** | 68.2% |
| **μ ± 2σ** | 95.4% |
| **μ ± 3σ** | **99.7%** |

POCV Signoff 通常要求覆盖到 **3σ 或更高**（foundry 规定），保证 99.7% 的芯片不会时序失败。

### 5.4 为何 POCV 比 OCV 更适合先进工艺？

| 问题 | OCV 局限 | POCV 优势 |
|------|----------|----------|
| **超低压（Vdd ≈ Vth）** | 统一 derate 效率低 | 统计模型更准 |
| **Slew / Load 依赖** | 粗粒度 margin | LVF 按 arc 给 σ，跟 slew/load 相关 |
| **过度悲观** | 短路径也被大 derate | 按统计累积，短路径 margin 更小 |

### 5.5 两种参数来源与计算方式

原文提到两种算 delay variation 的途径：

#### 方式一：`.lib` 中提供 σ（LVF 格式）

Foundry 在 **Liberty Variation Format（LVF）** 的 `.lib` 里，为每条 timing arc 提供 **absolute variation**（delay、slew、check 的 σ），作为 input slew 和 output load 的函数。

```
路径总 variation（直觉，RSS 合成）：
  σ_path ≈ √(σ₁² + σ₂² + ... + σₙ²)

Setup 悲观 delay（直觉）：
  D_late ≈ μ + k × σ_path        （k 由 foundry 定，如 3）
```

> **公式 (1)**：以 `.lib` / LVF 中的 **σ** 为基础，沿 path 做统计合成。具体公式以 Foundry Signoff 文档为准。

#### 方式二：`read_aocvm` 读取 POCV 参数文件（含系数 C）

工具通过 `read_aocvm` 加载 Foundry 提供的 **AOCVM / POCV 参数文件**，其中包含系数 **C** 等参数，结合 path depth、distance 计算 effective derate。

```
Effective derate（直觉）：
  derate = f(C, depth, distance, ...)
```

> **公式 (2)**：以参数文件中的 **C** 为基础查表/计算。不同 EDA 厂商、Foundry 公式略有差异，**以 signoff deck 为准**。

| 对比 | LVF（σ in .lib） | AOCVM 文件（参数 C） |
|------|-----------------|---------------------|
| 数据载体 | `.lib` 内嵌 variation | 独立 aocvm 文件 |
| 粒度 | 每条 arc 的 σ | depth/distance 表 + 系数 |
| 工具命令 | 读 lib 时自动识别 LVF | `read_aocvm` |

---

## 6. 三代方法对比总表

| | **OCV** | **AOCV / SBOCV** | **POCV / SOCV** |
|--|---------|------------------|-----------------|
| **悲观方式** | 全局统一 derate | 按 depth + distance 查表 | 正态分布 μ ± kσ |
| **悲观度** | 最高（过设计） | 中等 | 最低（最 realistic） |
| **输入** | `set_timing_derate` 或微差异库 | AOCV 表 | LVF `.lib` 或 AOCVM 文件 |
| **CPPR** | 需要 | 需要 | 需要 |
| **典型工艺** | 较老节点 | 28nm~ | 16nm 以下 Signoff 主流 |
| **厂商叫法** | OCV | AOCV（Synopsys）/ SBOCV（Cadence） | POCV / SOCV（Synopsys） |

```mermaid
flowchart LR
    OCV["OCV<br/>统一 derate"]
    AOCV["AOCV<br/>depth + distance"]
    POCV["POCV<br/>μ ± kσ 统计"]

    OCV -->|"更精细"| AOCV
    AOCV -->|"更 realistic"| POCV
```

---

## 7. 在 Signoff 流程中的位置

```
Post-route STA：
  网表 + SDC + .lib（含 LVF σ）+ SPEF
       + 正确 PVT corner
       + OCV/AOCV/POCV 策略（foundry 规定）
       + CPPR on/off（foundry 规定）
  → Setup/Hold 签核报告
```

| 阶段 | OCV 相关 |
|------|----------|
| **综合** | 可能用简化 OCV 或典型角 |
| **P&R 内置 STA** | 常用简化策略，WNS 可能偏乐观 |
| **Signoff STA** | **必须**用 foundry 规定的 full OCV/POCV + CPPR |

详见 20 - Signoff 入门、[21 - STA 输入文件](./21-sta-input-files-入门.md)。

---

## 8. 与后端工程师的关系

| 场景 | 你要做什么 |
|------|-----------|
| **读 Timing Report** | 看清 OCV/POCV 是否开启、CPPR 是否 on |
| **P&R WNS 够了但 Signoff 不过** | 常见原因：Signoff 用了更严 OCV/POCV |
| **Data Setup** | 加载正确 `.lib`（含 LVF）、aocvm 文件 |
| **Debug 违例** | 对比 OCV on/off 的 slack 差，判断是真违例还是 margin 问题 |
| **与前端沟通** | 频率目标是否在 POCV + SS corner 下仍可达 |

---

## 9. 面试速答

**Q：什么是 OCV？为什么需要？**

> On-Chip Variation，同一 die 上不同位置晶体管快慢不同。STA 需在标称 delay 上加 derate margin，避免流片后时序失败。

**Q：OCV 的 derate 怎么理解？**

> 在标称 delay 上乘系数。Setup 时 launch/data 用 >1 变慢、capture 用 <1 变快，使分析更悲观。

**Q：AOCV 和 OCV 区别？**

> AOCV 按 path depth（逻辑级数）和 path distance（物理距离）查表给不同 derate，比 OCV 统一值更精细、更少过度悲观。Cadence 叫 SBOCV。

**Q：POCV / SOCV 是什么？**

> 把 delay 建模为正态分布，中心是 μ（标称），离散程度是 σ。沿 timing graph 传播 σ，算 slack 统计特性。比 OCV 更 realistic，先进工艺 Signoff 主流。

**Q：CPPR 是什么？**

> Clock Path Pessimism Removal。去掉 launch/capture 时钟公共路径上重复加的 OCV 悲观，改善 slack。

**Q：为什么 P&R 里 timing 过了 Signoff 还不过？**

> Signoff 用 post-route SPEF、完整 corner、POCV/OCV 策略，比 P&R 内置 STA 更严更准。

---

## 10. 自检清单

- [ ] 能区分 PVT（片间）与 OCV（片内）
- [ ] 能解释 setup 时 launch derate >1、capture derate <1 的含义
- [ ] 知道 `set_timing_derate` 是 OCV 的实现方式之一
- [ ] 能说出 AOCV 的两个维度：path depth、path distance
- [ ] 知道 SBOCV = AOCV（Cadence），SOCV = POCV（Synopsys）
- [ ] 能解释 Max-Min（矩形）vs POCV（正态）分布的差异
- [ ] 知道 μ、σ、3σ（99.7%）的含义
- [ ] 知道 LVF 和 `read_aocvm` 两种参数来源
- [ ] 知道 CPPR 解决 Common Path 重复悲观
- [ ] 知道 Signoff 必须用 foundry 规定的 OCV/POCV 策略

---

## 11. 延伸阅读

| 文档 | 说明 |
|------|------|
| [48 - PVT 概念入门](./48-pvt-入门.md) | PVT corner 与多套 .lib |
| [09 - 时序路径 §CPPR](./09-flip-flop-timing-check-and-path.md#25-common-path-与-cppr) | Common Path 与 CPPR 详解 |
| [14 - Launch/Capture Path](./14-launch-capture-path-入门.md) | Launch/Capture 时钟路径 |
| [notes/Liberty 库 §5](./notes/01-lib-library-guide.md) | Corner、OCV、多套 .lib |
| 20 - Signoff 入门 | Signoff STA 与 OCV 要求 |
| [21 - STA 输入文件](./21-sta-input-files-入门.md) | OCV/POCV 在 STA 输入中的位置 |
| [07 - 面试题 Q14](./07-interview-questions.md) | OCV 面试题 |
| [50 - CRPR 概念解析入门](./50-crpr-入门.md) | Setup/Hold 算例、CRPR 计算 |
| [15 - SDC 入门](./15-sdc-入门.md) | `set_timing_derate` 与 SDC 约束 |

---

## 参考来源

- 吾爱IC社区 · IC后端训练营（第 29 期）· OCV 设计原理专题（2022-03-30）
- Synopsys · Statistical OCV (SOCV) 培训示意图

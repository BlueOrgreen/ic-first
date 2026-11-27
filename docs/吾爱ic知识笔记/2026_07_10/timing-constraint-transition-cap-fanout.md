# Timing Constraint：Transition、Cap、Fanout 基础概念

> 日期：2026-07-10  
> 来源：学习问答整理

---

## 问题

给我讲一讲 Timing Constraint 中 **transition**、**cap**、**fanout** 的基础概念，同时它们之间如何相互制约来限制 timing 的。

---

## 解答

这三个概念分两层理解：**物理量**（STA 怎么算 delay）和 **约束**（SDC 怎么限制设计）。它们通过一条因果链相互制约，最终影响 setup/hold 等时序结果。

---

## 1. 三个概念分别是什么

### 1.1 Transition（转换时间 / Slew）

信号从一个逻辑电平**翻转到另一个**所花的时间，通常量 **10% VDD → 90% VDD**（具体阈值由 `.lib` 定义）。

```
陡峭（slew 小）:     平缓（slew 大）:
    ╱‾‾               ╱‾‾‾‾‾‾
   ╱                 ╱
  ╱                 ╱
```

| 项目 | 说明 |
|------|------|
| **物理含义** | 边沿有多「陡」 |
| **Liberty 字段** | `input_net_transition`、`rise_transition` / `fall_transition` |
| **SDC 约束** | `set_max_transition` |

```tcl
set_max_transition 0.5 [all_clocks]
set_max_transition 0.1 -clock_path [all_clocks]
```

**为什么重要**：slew 是 NLDM 查表的**横轴之一**；上一级 output transition 就是下一级的 input transition，会**链式传播**。

---

### 1.2 Cap（Capacitance / 负载电容）

某个输出 pin 要驱动多大的电容，即 **Output Load**：

```
output load = Σ(下游 input pin 的 capacitance) + 互连线寄生电容
```

```
        ┌─────────┐
   ────→│  INV    │────→ 下游 pin 电容
        │         │      + 连线电容
        └─────────┘
              ↑
         output load
```

| 项目 | 说明 |
|------|------|
| **物理含义** | 输出要对多少电容充/放电 |
| **Liberty 字段** | 每个 input pin 的 `capacitance`；查表纵轴 `total_output_net_capacitance` |
| **SDC 约束** | `set_max_capacitance` |

```tcl
set_max_capacitance 0.2 [all_outputs]
```

**为什么重要**：负载越大 → 充放电越慢 → **cell delay 更大**，output transition 也更慢。

---

### 1.3 Fanout（扇出）

一个 net 的驱动端后面**接了多少个负载**（通常指下游 input pin 的个数）。

```
        ┌─────────┐
   ────→│  INV    │────→ FF1.D
        │         │────→ FF2.D
        └─────────┘────→ NAND.A
              ↑
         fanout = 3
```

| 项目 | 说明 |
|------|------|
| **物理含义** | 一个门要驱动几个下游 |
| **SDC 约束** | `set_max_fanout`（综合 / CTS 阶段更常见） |

```tcl
set_max_fanout 32 [get_nets clk_tree*]
```

**为什么重要**：fanout 本身不是查表变量，但它**直接决定 cap 有多大**——fanout 越大，pin cap 累加越多，wire load model 也会估更长的线。

---

## 2. 核心公式：delay 由 slew + load 决定

工业界默认的 NLDM 模型：

```
cell delay   = f(input transition, output load)
output slew  = g(input transition, output load)
```

查 `.lib` 二维表：

```
         output load (cap) ↑
              │   ┌───┬───┬───┐
              │   │   │   │   │  cell delay
              │   ├───┼───┼───┤
              │   │   │   │   │
              └───┴───┴───┴───┴──→ input transition (slew)
```

同一颗 `INV_X1`：

| 情况 | 典型结果 |
|------|----------|
| 输入边沿陡 + 负载轻 | delay 小 |
| 输入边沿缓 + 负载重 | delay 大 |

---

## 3. 三者如何相互制约

它们的关系可以画成一条链：

```mermaid
flowchart LR
    A[Fanout ↑] --> B[Pin Cap ↑]
    B --> C[Output Load ↑]
    D[Wire 变长] --> C
    C --> E[Cell Delay ↑]
    C --> F[Output Transition ↑]
    F --> G[下一级 Input Transition ↑]
    G --> E
    E --> H[整条 Path Delay ↑]
    H --> I[Setup Slack ↓]
```

### 3.1 Fanout → Cap

```
fanout = 3  →  load ≈ cap(pin1) + cap(pin2) + cap(pin3) + wire_cap
fanout = 20 →  load 可能是 3 的数倍 + 更长的连线电容
```

综合早期没有真实布线时，**Wire Load Model 按 fanout 估 net 长度**，fanout 大 → 估的线更长 → wire cap 更大。所以 `set_max_fanout` 本质是在**间接限制 load**。

### 3.2 Cap → Transition

负载重时，驱动 cell 对电容充放电更吃力：

- output transition 变慢（边沿变缓）
- 本级 cell delay 变大

### 3.3 Transition → 后续所有级的 Delay

STA 沿 path **一级一级往后算**：

```
Launch FF ──→ INV ──→ NAND ──→ ... ──→ Capture FF
              │         │
         slew₀,load₁  slew₁,load₂
              │         │
         delay₁,slew₁ delay₂,slew₂
```

每一步：

1. 上一级 output slew → 本级 input transition
2. 算本级 output load（cap）
3. 查表 → cell delay + output transition
4. 累加 delay，slew 传给下一级

**关键后果**：前面一级 transition 变大，后面所有门的 delay 都可能被拖累——俗称 **slew degradation（slew 退化）**。

---

## 4. 作为 Timing Constraint，它们限制什么

这三者属于 **Timing DRC（设计规则类检查）**，和 setup/hold 不同层，但会深刻影响时序：

| 约束 | 查什么 | 违反后果 |
|------|--------|----------|
| `set_max_transition` | 信号 slew 不能超过上限 | delay 模型不准、SI 变差、FF setup/hold margin 缩小 |
| `set_max_capacitance` | pin 负载不能超过驱动能力 | 波形劣化、delay 过大 |
| `set_max_fanout` | 一个 net 不能驱动太多负载 | 综合 / CTS 会插 buffer、选更大 drive strength |

### 4.1 和 Setup/Hold 的关系

| | Setup/Hold | Trans/Cap/Fanout |
|---|-----------|------------------|
| **层次** | 路径级 deadline（来不来得及） | 设计规则（波形 / 负载是否健康） |
| **检查方式** | Slack = Required − Arrival | 实际值 vs 约束上限 |
| **因果关系** | 被 delay 直接影响 | 通过影响 delay 间接影响 setup/hold |

举例：一条 reg2reg path setup 违例，根因可能是：

```
fanout 太大 → cap 太大 → delay 大 + transition 慢
→ 后续门 delay 连锁增大 → arrival 太晚 → setup slack 为负
```

修 timing 的常见手段也对应这三者：

| 问题 | 常见修复 |
|------|----------|
| **fanout 大** | 插 buffer 拆分负载，或换 X2/X4 更大驱动 |
| **cap 大** | upsize driver，或缩短布线 |
| **transition 慢** | 加强驱动、优化 clock tree、限制 `-clock_path` 的 max transition |

---

## 5. 完整例子

假设 `U1/Z` 驱动 3 个 FF 的 D 端（fanout = 3）：

```
Step 1: 算 load
  load = cap(FF1.D) + cap(FF2.D) + cap(FF3.D) + wire_cap
       ≈ 0.001 + 0.001 + 0.001 + 0.002 = 0.005 pF

Step 2: 查 U1 的 .lib（假设 input transition = 0.05 ns）
  → cell delay = 0.08 ns
  → output transition = 0.12 ns

Step 3: 0.12 ns 作为下一级 input transition
  → 下一级 delay 比 0.05 ns 输入时更大

Step 4: 若 load 超过 set_max_capacitance → DRC 违例
        若 output transition 超过 set_max_transition → DRC 违例
        若 delay 累加后 setup slack < 0 → setup 违例
```

若 fanout 变成 20，load 可能翻倍还多，同一颗 X1 门 delay 和 transition 都会显著恶化——这就是三者**联合限制 timing** 的机制。

---

## 6. 一句话总结

| 概念 | 一句话 |
|------|--------|
| **Transition** | 边沿有多陡；查表输入，且会链式传给下游 |
| **Cap** | 输出要驱动多大负载；查表输入，直接决定 delay |
| **Fanout** | 驱动几个下游；通过累加 pin cap 和 wire cap 间接决定 load |

**制约关系**：

```
Fanout → Cap → Delay ↑ + Transition ↑ → 下游 Delay 再 ↑ → Setup 更难满足
         ↑
    Max Cap / Max Fanout 约束在这里卡脖子

Transition 自身也被 Max Transition 约束，防止 slew 退化失控
```

可以把它们理解为：**setup/hold 是「考试及格线」，transition/cap/fanout 是「保证计算和波形可信的前提条件」**。DRC 不过，setup/hold 的数字也可能不可信；DRC 过了但 setup 不过，就要从 fanout/cap/transition 这条链上找根因。

---

## 延伸阅读

| 文档 | 说明 |
|------|------|
| [18 - Cell Delay、Slew 与 Load 入门](../../18-cell-delay-slew-load-入门.md) | NLDM 查表、链式传播 |
| [22 - STA 检查类型入门](../../22-sta-checks-入门.md) | Max Transition / Max Capacitance DRC |
| [Data Transition 和 Clock Transition 的区别与设置](../2026_08_20/data-transition-vs-clock-transition.md) | 同一个 slew，两套限值；`set_max_transition -clock_path/-data_path` 与 `set_clock_transition` 的区别 |
| [51 - 后端术语 §10](../../51-backend-glossary-入门.md) | Transition、Cell Delay 术语 |
| [notes/01-lib-library-guide §3](../../notes/01-lib-library-guide.md) | `.lib` 中 capacitance 与 transition 字段 |

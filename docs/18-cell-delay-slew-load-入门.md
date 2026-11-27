# 18 - Cell Delay、Input Transition 与 Output Load 入门

> 专题入门 · 约 30–45 分钟 · 配合 03 - 时序基础 阅读

← 时序基础 | [返回索引](./README.md) | [下一篇：Setup/Hold 入门 →](./39-setup-hold-入门.md)

---

## 学习目标

- 理解「cell delay 由 input transition 和 output load 决定」这句话的含义
- 能区分 input transition（slew）、output load、cell delay 三个概念
- 知道 STA 为什么用查表而不是固定 delay
- 理解 delay 如何沿 timing path 链式传播
- 能看懂课件图：**Timing Arc**、**Tr/Tf**、load/slew 与 delay 的关系
- 能关联 setup/hold、drive strength、`.lib` 等相邻概念

---

## 1. 一句话定义

| 概念 | 一句话 |
|------|--------|
| **Input Transition** | 输入信号边沿有多陡（slew） |
| **Output Load** | 输出 pin 后面要驱动多大的电容 |
| **Cell Delay** | 输入开始跳变 → 输出完成跳变的时间，由 **slew + load** 查表得出 |

**核心公式（直觉版）：**

```
cell delay   = f(input transition, output load)
output slew  = g(input transition, output load)
```

> 「output」在这里不是泛指输出端，而是 **output load capacitance（输出负载电容）**。

---

## 2. 这句话到底在说什么

工业界常说：

> **一个 cell 有多快，不是固定常数，而是由「输入边沿有多陡」和「输出后面拖了多少电容」共同决定。**

同一个 `INV_X1`：

| 情况 | 典型结果 |
|------|----------|
| 输入边沿陡 + 负载轻 | delay 小（如 0.02ns） |
| 输入边沿缓 + 负载重 | delay 大（如 0.15ns） |

扇出、线长、前级门快慢都会变，所以 `.lib` 用**二维查表**，不给每个门贴一个死数字。

---

## 3. Input Transition（输入转换时间 / Slew）

### 3.1 定义

信号从一个逻辑电平**翻转到另一个**所花的时间。Liberty 里常叫 `input_net_transition`。

```
陡峭（slew 小）:     平缓（slew 大）:
    ╱‾‾               ╱‾‾‾‾‾‾
   ╱                 ╱
  ╱                 ╱
```

### 3.2 要点

| 要点 | 说明 |
|------|------|
| 物理含义 | 波形边沿有多陡（常测 10%→90% 或 20%→80%） |
| slew 小 | 边沿快，输入「干脆」 |
| slew 大 | 边沿慢，输入「拖泥带水」 |
| 常见误区 | 不是「多等一会儿再算」的额外等待，而是描述**输入波形形状** |

### 3.3 为什么影响 delay

门内部晶体管要跟着输入切换。输入边沿越慢，门「反应过来并开始推输出」的过程通常越慢 → **cell delay 往往更大**。

---

## 4. Output Load（输出负载）

### 4.1 定义

这个 cell 的输出 pin 要驱动多大的电容。

```
output load = Σ(下游 pin 的输入电容) + 互连线的寄生电容
```

```
        ┌─────────┐
   ────→│  INV    │────→ 下游 pin 电容
        │         │      + 连线电容
        └─────────┘
              ↑
         output load
```

### 4.2 负载从哪来

| 来源 | 例子 |
|------|------|
| **下游 pin 电容** | `.lib` 里每个 input pin 的 `capacitance` 字段 |
| **连线寄生** | pre-route：wire load model 估算；post-route：SPEF 真实 RC |

### 4.3 为什么影响 delay

输出要对负载电容充/放电。负载越大 → 充放电越慢 → **delay 更大**，输出 slew 也更慢。

这和 01 - 数字逻辑基础 §5 的直觉一致：**负载越大（扇出大）→ 延迟越大**。

---

## 5. 两个变量如何决定 Cell Delay：NLDM 查表

工业界默认模型叫 **NLDM**（Non-Linear Delay Model）：用 **slew + load** 二维表查 delay。

```
         output load ↑
              │   ┌───┬───┬───┐
              │   │   │   │   │  cell delay (ns)
              │   ├───┼───┼───┤
              │   │   │   │   │
              └───┴───┴───┴───┴──→ input slew
```

查表得到两样东西：

1. **cell delay** — 这一级的延迟
2. **output transition** — 输出 slew，传给下一级当 input transition

### 5.1 `.lib` 里典型字段

| 字段 | 含义 |
|------|------|
| `variable_1 : input_net_transition` | 查表横轴 = 输入 slew |
| `variable_2 : total_output_net_capacitance` | 查表纵轴 = 输出 load |
| `cell_rise` / `cell_fall` | 不同方向的 delay 表 |
| `rise_transition` / `fall_transition` | 输出 slew 表 |
| `capacitance`（input pin） | 给**上一级**算 load 用 |

### 5.2 简化 Liberty 示例

```text
cell (INV_X1) {
  pin (A) { capacitance : 0.001; }
  pin (Y) {
    timing () {
      related_pin : "A";
      timing_sense : negative_unate;
      cell_rise(tpl_7x7) { values ("..."); }
      cell_fall(tpl_7x7) { values ("..."); }
      rise_transition(tpl_7x7) { values ("..."); }
      fall_transition(tpl_7x7) { values ("..."); }
    }
  }
}
```

---

## 6. 沿 Timing Path 链式传播

STA 不是每个门贴固定 delay，而是**一级一级往后算**：

```
Launch FF CLK→Q ──→ INV ──→ NAND ──→ ... ──→ Capture FF D
                    │         │
               slew₀,load₁  slew₁,load₂
                    │         │
               delay₁,slew₁ delay₂,slew₂
```

每一步：

1. 用**上一级输出的 slew** 作为本级的 `input transition`
2. 算本级的 `output load`（下游 pin 电容 + 连线寄生）
3. 查 `.lib` → 得 **cell delay** + **output transition**
4. 累加 delay，把 output transition 传给下一级

**重要后果：** 前面一级变慢（slew 变大），后面所有门的 delay 都可能被拖累。

在 Reg-to-Reg 路径里：

```
Arrival = T_clk_launch + CLK→Q + Σ(cell delay) + Σ(wire delay)
```

详见 [13 - Data Path 入门](./13-data-path-入门.md)、[09 - 时序路径深入](./09-flip-flop-timing-check-and-path.md)。

---

## 7. 相关基础概念

### 7.1 Cell Delay 本身

从**输入 pin 开始跳变**，到**输出 pin 完成跳变**的时间。

- `cell_rise`：与输入上升相关的那次输出跳变
- `cell_fall`：与输入下降相关的那次输出跳变
- rise 和 fall **通常不相等**（充放电路径不对称）

### 7.2 timing_sense（反相）

决定查哪张表、输入 rise 对应输出 fall 还是 rise：

| timing_sense | 含义 | 典型单元 |
|--------------|------|----------|
| `positive_unate` | 输入升 → 输出升 | BUF、AND |
| `negative_unate` | 输入升 → 输出降 | INV、NAND |
| `non_unate` | 不确定 | XOR |

详见 [notes/01-lib-library-guide §3.2](./notes/01-lib-library-guide.md) 及 [11 §4.2](./11-cell-delay-and-input-transition.md#42-timing_sense多输入门查哪条弧)。

### 7.3 Drive Strength（X1 / X4）

同一逻辑、不同驱动强度 → 同样 load 下 delay 不同。X 越大，推负载越强，delay 通常越小。详见 [notes/01-lib-library-guide §3.2](./notes/01-lib-library-guide.md)。

### 7.4 Wire Delay

cell delay 之外还有**连线 delay**（尤其 post-route 来自 SPEF）。完整路径 = cell delay + wire delay。

### 7.5 Setup / Hold 也依赖 slew

FF 的 setup/hold 约束本身也是 **slew + load 查表**，不是固定值。

### 7.6 `.lib` vs SDF

| | `.lib` | SDF |
|---|--------|-----|
| 性质 | **模板**：任意 slew/load 下这个单元多快 | **结果**：实例布线后的具体 delay |
| 用途 | 综合、签核 STA | 仿真 back-annotation |

---

## 8. 课件图：Cell Delay 的两因素、Timing Arc 与 Tr/Tf

![Cell Delay：Output Load + Transition Time 决定 delay；反相器 Timing Arc 与 Tr/Tf 波形](./assets/cell-delay-load-slew-timing-arc-slide.png)

课件用 **反相器（INV）** 讲清 cell delay 的物理直觉——这是 STA 路径上 **每一个标准单元** 都要算的基本块。

### 8.1 决定 Cell Delay 的两个因素

课件开头点明：**信号穿过逻辑门（timing arc）的 delay 不是常数**，由两个外部电特性决定：

| 因素 | 英文 | 物理含义 |
|------|------|----------|
| **输出负载** | **Output Load** | 输出 pin **Z** 要驱动的总电容：连线寄生 + 下游门输入电容 |
| **转换时间** | **Transition Time（Slew）** | 输入信号 **A** 翻转有多「陡」——从低电平到高电平（或反向）所花时间 |

**两条核心规律（课件底部总结）：**

| 规律 | 直觉 |
|------|------|
| **Load 越大 → Delay 越大** | 晶体管要对更大的「电容桶」充/放电，输出翻转更慢 |
| **Transition 越大（边沿越慢）→ Delay 越大** | 输入拖泥带水，门内部晶体管更长时间处于半导通态，输出开始有效翻转更晚 |

对应公式直觉（与 §1 一致）：

```
cell delay = f(input transition, output load)
```

### 8.2 什么是 Timing Arc（时序弧）？

课件在反相器符号 **A → Z** 内画箭头，标注 **Combinational Timing Arc**：

```
输入 A ──→ [  INV  ] ──→ 输出 Z
              ↑
         Timing Arc（A→Z）
```

| 概念 | 含义 |
|------|------|
| **Timing Arc** | 单元内 **从某个输入 pin 到某个输出 pin** 的传播路径 |
| **组合逻辑弧** | 如 INV 的 A→Z；AND 有 A→Z、B→Z 两条弧 |
| **STA 用法** | 沿路径逐级查 **每条弧** 的 delay 并累加 |

详见 [notes/Liberty 库 §4.6](./notes/01-lib-library-guide.md)。

### 8.3 波形图：Delay 怎么量？Tr 与 Tf

课件给出 **A（输入）** 与 **Z（输出）** 两条波形（反相关系）：

```
A（输入）  ‾‾‾|_____|‾‾‾
              ↓     ↑
Z（输出）  ____|‾‾‾‾‾|____
              ↑     ↓
           A↓→Z↑  A↑→Z↓
```

波形上的 **小叉（×）** 标记 delay 的测量点。Liberty 库通常规定为 **50% Vdd**（具体以 `.lib` 头部 `input_threshold` / `output_threshold` 为准，见 [48 - PVT §7.2.1](./48-pvt-入门.md#721-课件图library-smic13_tt-头部逐行解读)）。

| 符号 | 含义 | `.lib` 对应 |
|------|------|-------------|
| **Tr（Rise Delay）** | 输入 **A 下降到 50%** → 输出 **Z 上升到 50%** 的时间 | `cell_rise` 查表 |
| **Tf（Fall Delay）** | 输入 **A 上升到 50%** → 输出 **Z 下降到 50%** 的时间 | `cell_fall` 查表 |

**反相器（negative_unate）：**

- 输入 **下降** → 输出 **上升** → 查 **`cell_rise`**
- 输入 **上升** → 输出 **下降** → 查 **`cell_fall`**

Tr 与 Tf **通常不相等**（PMOS/NMOS 驱动能力不对称）。

### 8.4 Output Load 包含什么？

```
        ┌─────────┐
   A ──→│   INV   │──→ Z ──┬── 连线寄生电容（SPEF）
        └─────────┘        └── 下游 pin 输入电容（.lib capacitance）
                    ↑
              Output Load（总电容）
```

| 来源 | Pre-route | Post-route Signoff |
|------|-----------|-------------------|
| 下游 pin 电容 | `.lib` 的 `capacitance` | 同左 |
| 连线电容 | Wire Load Model 估算 | **SPEF 真实提取** |

Load 越大 → 充放电越慢 → **Tr、Tf 都变大**。

### 8.5 Transition Time 如何影响 Delay？

| 输入 A 的 transition | 对 INV 的影响 |
|----------------------|---------------|
| **小（边沿陡）** | 门快速切换 → Tr/Tf **较小** |
| **大（边沿缓）** | 门长时间「半开半关」→ Tr/Tf **较大** |

上一级若 slew 很大，本级的 input transition 就大 → 查 `.lib` 得到更大 delay → 输出 slew 也更大 → **链式拖累后续所有门**（见 §6）。

### 8.6 与 PVT Corner（SS 慢角）的关系

本图解释的是 **单个 cell 的 delay 机理**。在 **SS + 低电压 + 高温** 慢角下：

| PVT 因素 | 对图中两因素的影响 |
|----------|-------------------|
| **低电压** | 晶体管驱动电流减小 → 同样 load 下充放电更慢 → **delay ↑** |
| **高温** | 经典工艺迁移率降低 → 同样 load 下更慢 → **delay ↑** |
| **SS 工艺** | 晶体管本身更慢 → Tr/Tf 表内数值整体偏大 |

因此 **Setup 签核在慢角**：路径上每个 timing arc 的 Tr/Tf 取最大值，数据最晚到达。详见 [48 - PVT §6](./48-pvt-入门.md#6-为什么-delay-最大时sta-要查-setup深入)、[39 - Setup/Hold §12](./39-setup-hold-入门.md#12-pvt-corner-与-setuphold-签核)。

### 8.7 本图 → 查表（衔接下一节）

本图回答 **「delay 由什么决定、怎么量」**；下一节 §9 课件 **Step 2** 回答 **「具体怎么查二维表算数值」**：

```
本图（机理）                    §9（计算）
─────────────────              ─────────────────
Output Load 越大 delay 越大  →  index_2（load 轴）越大，表值越大
Transition 越大 delay 越大   →  index_1（slew 轴）越大，表值越大
Tr / Tf 波形测量             →  cell_rise / cell_fall 查表
Timing Arc A→Z               →  related_pin : "A"
```

---

## 9. STA 图解：Step 2 — Cell Delay Calculation

> 来自 Static Timing Analysis 课件：**Cell Delay 如何用查表算出来**。路径分类见 [41 - STA Step 1：Timing Paths](./41-sta-timing-paths-入门.md)。

![STA Step 2：Cell Delay Calculation — 反相器 + Input Transition / Output Load 查表](./assets/sta-cell-delay-lookup-table.png)

### 9.1 课件在讲什么

STA 算一条 timing path 时，对每个标准单元都要算 **cell delay**。课件 **Step 2** 专门讲这一步：

| 要点 | 说明 |
|------|------|
| **Post-layout** | 布局布线完成后，用 **extracted real** 的 net 寄生（真实 RC）参与计算 |
| **查表法** | Cell delay 通常用 **Lookup Table**，不是固定常数 |
| **两个索引** | **Input Transition** + **Output Load** |
| **同时算 output transition** | 输出 slew 也用同样方式查表，传给下一级 |

### 9.2 左图：反相器 + 负载

```
输入 A ──→ [ INV ] ──→ 输出 Y ──→ 负载 0.4 fF
              ↑
         input transition
         （输入边沿多陡）
```

- 输入在 **0.0 ns** 开始上升
- 输出后面挂 **0.4 fF** 电容 → 这就是本级的 **output load**
- 紫色弧线：信号从输入传到输出的 **propagation delay**（即 cell delay）

### 9.3 右图：Cell Delay 查表（NLDM 实例）

课件中的二维表（单位 **ps**）：

| input transition ↓ \ output load → | **0.2** | **0.3** | **0.4** | **0.5** |
|-------------------------------------|---------|---------|---------|---------|
| **0** | 3 | 4.5 | 6 | 7 |
| **0.1** | 5 | 8 | 10.7 | 13 |

**读表示例：**

| 条件 | 查表过程 | cell delay |
|------|----------|------------|
| input transition = **0.1**，output load = **0.2** | 行 0.1 × 列 0.2 | **5 ps** |
| input transition = **0.1**，output load = **0.3** | 行 0.1 × 列 0.3 | **8 ps** |
| input transition = **0**，output load = **0.4** | 行 0 × 列 0.4 | **6 ps** |

若本例反相器 load = **0.4 fF**，input transition = **0.1** → delay = **10.7 ps**。

### 9.4 从表里能读出什么规律

| 规律 | 例子（同一行 input transition = 0.1） |
|------|--------------------------------------|
| **load 越大，delay 越大** | 0.2→5 ps，0.3→8 ps，0.4→10.7 ps，0.5→13 ps |
| **input transition 越大（边沿越慢），delay 越大** | load=0.4 时：0→6 ps，0.1→10.7 ps |

→ 与 §5 NLDM 直觉、§8 两因素规律完全一致：**slew 大 + load 大 = delay 大**。

### 9.5 STA 工具实际在做什么

对路径上每一个 cell：

```
1. 取 input transition（上一级 output transition，或 FF 的 CLK→Q 输出 slew）
2. 算 output load（下游 pin cap + 互连寄生，post-layout 来自 SPEF）
3. 在 .lib 的 cell_rise/cell_fall 表里查 delay
4. 在 rise_transition/fall_transition 表里查 output transition → 传给下一级
5. 累加 delay，继续算下一个 cell
```

Pre-route 时 load 里的互连部分是 **估算**；Post-route 用 **真实 extracted parasitic**，课件强调的就是后者。

更多模型对比见 [40 - 延迟计算模型入门](./40-delay-calculation-models-入门.md)。

---

## 10. 数值直觉例子（补充）

假设某 NAND 查表（示意，非课件原表）：

| input slew | output load | cell delay |
|------------|-------------|------------|
| 0.05ns（陡） | 0.01pF（轻） | 0.03ns |
| 0.20ns（缓） | 0.01pF（轻） | 0.06ns |
| 0.05ns（陡） | 0.05pF（重） | 0.08ns |
| 0.20ns（缓） | 0.05pF（重） | 0.15ns |

→ **slew 大 + load 大 = delay 最大**（setup 最坏情况常往这个方向找）。

修 hold 时插 buffer：不只是「多等一会儿」，而是**增大 load、slew 和 delay**，把 arrival 往后推。

---

## 11. 与 Setup / Hold 的关系

| 违例类型 | 常见原因 | 与 delay 的关系 |
|----------|----------|-----------------|
| **Setup** | 数据路径太慢 | cell delay + wire delay 太大，arrival 太晚 |
| **Hold** | 数据路径太快 | cell delay 太小，arrival 太早 |

Cell delay 决定数据**什么时候到达** D 端；setup/hold 是 FF 对 D 的**时序约束**。

---

## 12. 一张总图

```
上一级 output slew ──→ 本级 input transition ──┐
                                              ├──→ 查 .lib 表
本级 output load（pin 电容 + 连线）───────────┘
                        │
                        ├── cell delay（累加到路径）
                        └── output slew（传给下一级）
```

---

## 13. 一句话总结

| 概念 | 一句话 |
|------|--------|
| **Input transition** | 输入边沿多陡（slew），查表横轴之一 |
| **Output load** | 输出要驱动多大电容，查表纵轴之一 |
| **Cell delay** | f(slew, load) 查表结果，不是常数 |
| **链式传播** | 本级 output slew → 下一级 input transition |
| **NLDM** | 用 slew + load 二维表建模 delay 的标准模型 |

---

## 14. 面试速答

**Q：Cell delay 由什么决定？**

> 主要由 **input transition time（slew）** 和 **output load capacitance** 决定，通过 `.lib` 二维查表（NLDM）给出。STA 沿路径逐级传播 slew 和 delay。

**Q：Input transition 和 cell delay 什么关系？**

> Input transition 是查表的输入之一，影响本级 cell delay；查表同时输出 **output transition**，作为下一级的 input transition。

**Q：Tr 和 Tf 是什么？**

> 单元传播延迟的两个方向。Tr（rise delay）：输入下降到 50% Vdd → 输出上升到 50% Vdd；Tf（fall delay）：输入上升到 50% → 输出下降到 50%。反相器输入降、输出升时查 `cell_rise`（Tr）；反之查 `cell_fall`（Tf）。

**Q：Timing Arc 是什么？**

> 标准单元内从某个输入 pin 到某个输出 pin 的传播路径，如 INV 的 A→Z。STA 沿每条 arc 查 delay 并累加。

---

## 15. 自检清单

- [ ] 能解释 Output Load、Transition Time 如何影响 cell delay
- [ ] 能说出 Timing Arc、Tr、Tf 的含义
- [ ] 能区分 `cell_rise`（Tr）与 `cell_fall`（Tf）
- [ ] 能区分 input transition、output load、cell delay
- [ ] 能说出查表的两个轴：slew 和 load
- [ ] 能解释 STA 如何链式传播 output transition
- [ ] 知道「output」在这里指 output load，不是泛指输出端
- [ ] 能读懂 `cell_rise`、`cell_fall`、`timing_sense` 的含义
- [ ] 知道 setup 看 max delay、hold 看 min delay
- [ ] 能区分 `.lib` 与 SDF 的用途
- [ ] 能对照 STA 课件查表：给定 input transition + output load，读出 cell delay

---

## 16. 推荐学习顺序

```
03 时序基础（STA、setup/hold）
         ↓
18 本篇（slew + load 白话入门）  ← 你在这里
         ↓
11 Cell Delay 专题（.lib 字段、Corner、NLDM vs CCS）
         ↓
notes/01-lib-library-guide（库全貌）
```

---

## 17. 延伸阅读

| 资源 | 说明 |
|------|------|
| [11 - Cell Delay 与 Input Transition](./11-cell-delay-and-input-transition.md) | 本篇深入版：完整 `.lib`、Corner、NLDM vs CCS |
| [notes/01-lib-library-guide](./notes/01-lib-library-guide.md) | Liberty 库全貌、drive strength、面试题 |
| [13 - Data Path 入门](./13-data-path-入门.md) | cell delay 在 Data Path 中的位置 |
| 03 - RTL 综合与时序基础 | SDC、STA 入门 |
| [39 - Setup 与 Hold 入门](./39-setup-hold-入门.md) | Ts/Th 公式、Launch/Latch Edge |
| [40 - 延迟计算模型入门](./40-delay-calculation-models-入门.md) | NLDM/CCS/WLM 等模型对比 |
| [07 - 面试基础题](./07-interview-questions.md) | 后端常问概念题 |

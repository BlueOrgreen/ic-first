# 11 - Cell Delay 与 Input Transition

> 专题深入 · 配合 03 - RTL 综合与时序基础 与 [Liberty 库详解](./notes/01-lib-library-guide.md) 阅读  
> 白话入门请先读 [18 - Cell Delay、Slew 与 Load 入门](./18-cell-delay-slew-load-入门.md)

← 综合与时序 | [返回索引](./README.md) | [延迟计算模型 →](./40-delay-calculation-models-入门.md)

---

## 学习目标

- 理解 **cell delay**（单元延迟）和 **input transition**（输入转换时间 / slew）分别是什么
- 明白 STA 为什么用 **slew + load** 查表，而不是给每个门贴固定 delay
- 能读懂 `.lib` 里 `cell_rise`、`cell_fall`、`rise_transition` 等字段
- 知道 delay 如何沿 timing path **链式传播**，以及与 setup/hold 的关系

---

## 1. 两个概念分别是什么

### 1.1 Input Transition（输入转换时间 / Slew）

信号从一个逻辑电平**翻转到另一个**所花的时间。Liberty 里常叫 `input_net_transition`。

| 要点 | 说明 |
|------|------|
| 物理含义 | 波形有多「陡」——通常从 10% 到 90%（或 20% 到 80%，视库定义） |
| slew 小 | 边沿快，波形陡 |
| slew 大 | 边沿慢，波形缓 |
| 常见误区 | 它不是「多等一会儿再算 delay」的额外等待，而是描述输入波形本身的形状 |

### 1.2 Cell Delay（单元延迟）

信号从**输入 pin 开始跳变**，到**输出 pin 完成跳变**之间的时间。

| Liberty 字段 | 含义 |
|--------------|------|
| `cell_rise` | 与输入上升相关的那次输出跳变延迟 |
| `cell_fall` | 与输入下降相关的那次输出跳变延迟 |
| `rise_transition` | 输出上升沿的 slew（给下一级当 input transition） |
| `fall_transition` | 输出下降沿的 slew |

---

## 2. 核心关系：delay 是查表结果，不是常数

Liberty 不跑 SPICE，而是用 **查表（Look-Up Table, LUT）** 近似单元行为。NLDM（Non-Linear Delay Model）是最常见的二维查表模型。

### 2.1 两个查表自变量

| 自变量 | Liberty 字段 | 物理含义 |
|--------|-------------|----------|
| 横轴 | `input_net_transition` | 输入 slew |
| 纵轴 | `total_output_net_capacitance` | 输出负载（下游 pin 电容 + 互连寄生） |

```
         output load ↑
              │   ┌───┬───┬───┐
              │   │   │   │   │  cell delay (ns)
              │   ├───┼───┼───┤
              │   │   │   │   │
              └───┴───┴───┴───┴──→ input slew
```

查表得到：

```
cell delay   = f(input slew, output load)
output slew  = g(input slew, output load)
```

### 2.2 物理直觉

- **slew 大** → 门内部晶体管切换更慢 → cell delay 通常更大
- **load 大** → 输出要充/放电更多电容 → cell delay 通常更大，输出 slew 也更慢

> 门的工作速度，既取决于**后面拖了多少电容**，也取决于**输入边沿够不够陡**。所以 Liberty 必须同时建模 slew 和 load。

STA 课件 **Step 2: Cell Delay Calculation** 的反相器查表示例见 [18 - Cell Delay §9](./18-cell-delay-slew-load-入门.md#9-sta-图解step-2--cell-delay-calculation)；两因素与 Tr/Tf 波形见 [§8](./18-cell-delay-slew-load-入门.md#8-课件图cell-delay-的两因素timing-arc-与-trtf)。

---

## 3. STA 沿路径怎么链式计算

STA 不是给每个门贴一个固定 delay，而是**一级一级往后传**：

```
                    ┌─────────┐      ┌─────────┐      ┌─────────┐
Launch FF CLK→Q ──→ │  INV    │ ──→ │  NAND   │ ──→ │  ...    │ ──→ Capture FF D
                    └─────────┘      └─────────┘      └─────────┘
                         │                │
                    查表输入:          查表输入:
                    slew₀, load₁      slew₁, load₂
                         │                │
                    输出:               输出:
                    delay₁, slew₁       delay₂, slew₂
```

每一步：

1. 拿**上一级输出的 slew** 作为本级的 `input transition`
2. 算本级的 `output load`（扇出 pin 电容 + 互连寄生）
3. 查 `.lib` → 得 **cell delay** + **output transition**
4. 累加 delay，把 output transition 传给下一级

因此：**前面门变慢（slew 变大），后面所有门的 delay 都可能被拖累**——长组合逻辑路径上很常见。

### 3.1 在 Reg-to-Reg 路径中的位置

一条 Reg-to-Reg 路径上，STA 累加：

1. Launch FF 的 **CLK→Q delay**
2. 中间所有组合逻辑门的 **cell delay**
3. **连线 delay**（post-route 来自 SPEF）
4. Capture FF 的 **setup / hold** 要求

```
Arrival Time = T_clk_launch + CLK→Q + Data Path delay
```

其中 **Data Path delay** = 各级 cell delay + wire delay。详见 [09 - 触发器、Timing Check 与时序路径](./09-flip-flop-timing-check-and-path.md)。

---

## 4. `.lib` 里长什么样

下面是一段**教学用**的简化 Liberty 片段（非真实 foundry 数据）：

```text title="Liberty (.lib) 示例"
library (demo_ff_0p9v_25c) {
  delay_model : table_lookup;

  lu_table_template (tpl_7x7) {
    variable_1 : input_net_transition;
    variable_2 : total_output_net_capacitance;
    index_1 ("0.01, 0.02, ...");
    index_2 ("0.001, 0.002, ...");
  }

  cell (INV_X1) {
    area : 0.532;
    pin (A) { direction : input; capacitance : 0.001; }
    pin (Y) {
      direction : output;
      function : "A'";
      timing () {
        related_pin : "A";
        timing_sense : negative_unate;
        cell_rise(tpl_7x7) { values ("0.015, ..."); }
        cell_fall(tpl_7x7) { values ("0.012, ..."); }
        rise_transition(tpl_7x7) { values ("0.018, ..."); }
        fall_transition(tpl_7x7) { values ("0.016, ..."); }
      }
    }
  }
}
```

### 4.1 字段读法

| 字段 | 含义 |
|------|------|
| `variable_1` | 查表横轴 = input slew |
| `variable_2` | 查表纵轴 = output load |
| `cell_rise` / `cell_fall` | 两张 7×7 表，分别对应不同方向的 delay |
| `rise_transition` / `fall_transition` | 输出 slew，传给下一级 |
| `timing_sense : negative_unate` | A 升 → Y 降；A 降 → Y 升（反相器） |
| `capacitance : 0.001` | 该 pin 的输入电容，用于算**上一级**的 load |

### 4.2 timing_sense：多输入门查哪条弧

| timing_sense | 含义 | 典型单元 |
|--------------|------|----------|
| `positive_unate` | 输入升 → 输出升；输入降 → 输出降 | BUF、AND（单输入翻转时） |
| `negative_unate` | 输入升 → 输出降；输入降 → 输出升 | INV、NAND（单输入翻转时） |
| `non_unate` | 输入怎么变，输出都可能变 | XOR |

STA 对**实际发生翻转的那条弧**查表，不会把所有输入盲目加一遍。

### 4.3 Rise / Fall 为什么要分开

数字信号有上升沿和下降沿，晶体管充放电路径不对称：

- `cell_rise` ≠ `cell_fall`（通常）
- `rise_transition` ≠ `fall_transition`（通常）

Setup 一般看 **max delay**（慢 corner + 最坏弧），Hold 看 **min delay**（快 corner + 最快弧）。同一条路径，rise 和 fall 的 slack 可能不同。

---

## 5. Output Load 怎么来（简述）

查表时的 `total_output_net_capacitance` 来自：

```
output load = Σ(下游 pin 输入电容) + 互连寄生电容
```

| 阶段 | load 来源 |
|------|-----------|
| 综合早期（pre-route） | `.lib` 里 pin `capacitance` + wire load model 估算 |
| 布线后（post-route） | SPEF 里的真实互连寄生 |

pin 上的 `capacitance` 字段因此很重要：它决定**上一级**查表时 load 轴取哪个值。

---

## 6. 与 Setup / Hold 的关系

Cell delay 决定数据**什么时候到达** D 端；setup/hold 是 FF 对 D 的**时序约束**。约束本身也依赖 slew：

> setup / hold 同样是 **slew + 相关 pin load** 查表，和 cell delay 同一套建模思路。

| 违例类型 | 常见原因 | 与 delay 的关系 |
|----------|----------|-----------------|
| **Setup** | 数据路径太慢 | cell delay + wire delay 太大，arrival 太晚 |
| **Hold** | 数据路径太快 | cell delay 太小，arrival 太早 |

修 hold 时插 delay buffer，不只是「多等一会儿」，而是**增大 load、slew 和 delay**，让 arrival time 往后推。

---

## 7. 和其他「delay」概念的区别

| | Cell delay + Input transition（STA） | Verilog `#delay` | SDF |
|--|--------------------------------------|------------------|-----|
| 来源 | `.lib` 查表 | 手写仿真延时 | P&R/STA 跑完后导出 |
| 粒度 | 单元模板，任意 slew/load 可插值 | 无物理意义 | 实例级已算好的 delay |
| 用途 | 综合、签核 STA | 仿真波形 | 仿真 back-annotation |
| 是否综合 | 决定真实时序 | 综合后忽略 | 不参与综合 |

**`.lib` 是模板**（「任意 slew/load 下这个单元多快」）；**SDF 是结果**（「这个实例在当前布线后实际是 0.087ns」）。

---

## 8. Corner 与延迟变化

同一单元在不同 PVT corner 下 delay 不同。Foundry 提供多套 `.lib`：

| 分析类型 | 常用 corner | 原因 |
|----------|-------------|------|
| **Setup 检查** | Slow corner（ss + 高温 + 低 Vdd） | 单元最慢，路径 delay 最大 |
| **Hold 检查** | Fast corner（ff + 低温 + 高 Vdd） | 单元最快，短路径易 hold 违例 |

先进工艺还会在标称 delay 上加 OCV/AOCV/POCV margin，模拟工艺偏差。详见 [49 - OCV 设计原理入门](./49-ocv-入门.md)、[48 - PVT 概念入门](./48-pvt-入门.md)、[Liberty 库详解](./notes/01-lib-library-guide.md) 第 5 节。

---

## 9. NLDM vs CCS（了解即可）

完整模型对比见 [40 - 延迟计算模型入门](./40-delay-calculation-models-入门.md)（含 ECSM、SPDM、Wire Load、Elmore 等）。

| 模型 | 全称 | 特点 |
|------|------|------|
| **NLDM** | Non-Linear Delay Model | 用 slew + load 查 delay/slew 表，综合/STA 默认 |
| **CCS** | Composite Current Source | 用 pin 电流波形建模，对先进节点、SI 更准确 |

面试一句话：NLDM 用 delay/slew 二维表；CCS 用电流曲线，28nm 以下 signoff  increasingly 用 CCS。

---

## 10. 面试速答

**Q：Cell delay 由什么决定？**

> 主要由 **input transition time（slew）** 和 **output load capacitance** 决定，通过 `.lib` 里的二维查表（NLDM）给出。Load 来自下游 pin 电容和互连寄生。STA 沿路径逐级传播 slew 和 delay。

**Q：Input transition 和 cell delay 什么关系？**

> Input transition 是查表的输入之一，影响本级 cell delay 大小；查表同时输出 **output transition**，作为下一级的 input transition，形成链式计算。

**Q：为什么 delay 不能是固定值？**

> 因为门速度同时取决于输入边沿陡度和输出负载大小，固定值无法覆盖不同扇出、不同路径深度、布线前后的真实情况。

---

## 11. 自检清单

- [ ] 能区分 input transition（slew）和 cell delay
- [ ] 能说出查表的两个 axis：slew 和 load
- [ ] 能解释 STA 如何链式传播 output transition
- [ ] 能读懂 `cell_rise`、`cell_fall`、`timing_sense` 的含义
- [ ] 知道 setup 看 max delay、hold 看 min delay
- [ ] 能区分 `.lib`、SDF、Verilog `#delay` 的用途

---

## 12. 延伸阅读

| 资源 | 说明 |
|------|------|
| [18 - Cell Delay、Slew 与 Load 入门](./18-cell-delay-slew-load-入门.md) | 本篇白话入门版 |
| 03 - RTL 综合与时序基础 | SDC、STA 入门 |
| [09 - 触发器、Timing Check 与时序路径](./09-flip-flop-timing-check-and-path.md) | 路径分类、slack 公式 |
| [01 - Liberty 库详解](./notes/01-lib-library-guide.md) | `.lib` 全貌、Corner、面试题 |
| [07 - 面试基础题](./07-interview-questions.md) | 后端常问概念题 |

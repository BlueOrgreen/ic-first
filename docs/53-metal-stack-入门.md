# 53 - Metal Stack 入门（金属层叠与绕线规划）

> 专题入门 · 约 35–45 分钟 · **面试高频** · 配合 [16 - Floorplan](./16-floorplan-入门.md)、[28 - VDD/VSS](./28-vdd-vss-入门.md)、[23 - Cortex-A7](./23-cortex-a7-mpcore-架构入门.md) 阅读

[← VDD 与 VSS 入门](./28-vdd-vss-入门.md) | [返回索引](./README.md) | [下一篇：Logic Equivalence 入门 →](./29-logic-equivalence-入门.md)

> 本文整理自吾爱IC社区 Metal Stack 专题，以 TSMC 28nm ARM Cortex-A7 实现（1P10M5x2y2z）为例重写。

---

## 学习目标

- 读懂工艺 **Metal Stack** 命名（如 `1P10M5x2y2z`）每个字段的含义
- 理解 **Poly、Metal、RDL/AP** 各是什么、各自用途
- 知道 **Signal / Power / Clock** 通常如何分配金属层
- 能回答面试题：「为什么选这套 stack？」「哪些层可用于绕线？」
- 建立 Metal Stack 与 **成本、绕线资源、IR Drop** 的关联直觉

---

## 1. 一句话定义

**Metal Stack（金属层叠）** = Foundry 提供的 **Poly + 多层 Metal + 可选 RDL** 的完整布线「菜单」，决定芯片有多少层可以走线、每层有多厚多宽、成本多少。

**类比：** 像盖楼时的「楼层规划」——层数越多造价越高，但高层适合走粗管道（电源），低层靠近房间（标准单元）适合细线（局部信号）。

---

## 2. Metal Stack 在流程中的位置

```
工艺 Design Manual
    ↓
选定 Metal Stack（如 1P10M5x2y2z）
    ↓
Tech LEF / ITF / QRC — 每层 metal 的 DRC 规则、R/C 参数
    ↓
Floorplan / Powerplan — 规划哪层走 power mesh
    ↓
P&R Routing — signal / clock 分配 preferred routing layer
    ↓
Signoff DRC / IR Drop
```

Tech LEF 文件名常直接体现 stack，例如（TSMC 28nm）：

```text
tsmcn28_10lm5X2Y2ZUTRDL.VHV.tlef
         ↑     ↑ ↑ ↑
         10层M 5x 2y 2z + UTRDL
```

详见 [37 - Row 与 Site 入门](./37-row-site-入门.md)、[32 - Data Setup 入门](./32-data-setup-入门.md)。

---

## 3. 命名拆解：1P10M5x2y2z

以训练营 **ARM Cortex-A7 @ TSMC 28nm** 采用的 **`1P10M5x2y2z`** 为例：

| 字段 | 含义 | 对应层次 |
|------|------|----------|
| **1P** | 1 层 **Poly**（多晶硅，栅极层） | FEOL 前道，有源区上画 transistor gate |
| **10M** | **10 层 Metal**（M1–M10） | BEOL 后道，互连布线主战场 |
| **5x** | **5× 类型 x**：1 倍最小线宽金属层 | **M1–M6**（6 层，均为 1× min width） |
| **2y** | **2× 类型 y**：2 倍最小线宽金属层 | **M7–M8**（更宽、更厚） |
| **2z** | **2× 类型 z**：8 倍最小线宽金属层 | **M9–M10**（最宽、最厚） |

> Foundry 命名中的 `5x`/`2y`/`2z` 是 **工艺套餐代号**，数字表示该 tier 有几层 metal；`x/y/z` 表示 **相对最小线宽的倍数**。具体层号映射以 Design Manual 为准，上表来自 A7 项目说明。

### 3.1 层叠示意（自底向上）

```
                    ┌─────────────────┐
                    │  AP / RDL       │  ← 铝垫层，主要用于 bump/bonding
                    ├─────────────────┤
  最厚、低电阻  →   │  M10  (z)       │
                    │  M9   (z)       │  ← 8× min width
                    ├─────────────────┤
                    │  M8   (y)       │
                    │  M7   (y)       │  ← 2× min width
                    ├─────────────────┤
                    │  M6             │
                    │  M5             │
                    │  M4             │  ← 1× min width
                    │  M3             │
                    │  M2             │
                    │  M1             │  ← 紧贴 std cell，power rail 所在
                    ├─────────────────┤
  FEOL            │  Poly (1P)      │
                    │  OD / Base      │
                    └─────────────────┘
```

| 层级类型 | 典型特点 |
|----------|----------|
| **M1–M2** | 最靠近 std cell；M1 有 **Power Rail**，可用绕线资源少 |
| **M3–M6** | 常规 **信号绕线** 主力层 |
| **M7–M10** | 更宽更厚，**R 小、C 大**；适合 **Power / Clock** |
| **RDL (AP)** | 最厚；主要用于 **IO bump**，一般不做信号绕线 |

---

## 4. RDL / AP 层是什么？

| 术语 | 全称 | 说明 |
|------|------|------|
| **RDL** | Redistribution Layer | 重布线层，位于 **Top Metal 之上** |
| **AP** | Al Pad | 铝垫层（铜工艺中 top copper 之上再加一层 **Al**，铝较软便于 **bonding**） |

**为什么需要 RDL？**

- 铜较硬，仅靠顶层铜无法可靠做 wire bonding
- Pad 区域需要在 top metal 上再铺一层 **Al 铝垫** 供封装打线
- Flip chip 场景下，RDL 用于把 IO 重布到 **bump** 位置

**能用来绕线吗？**

- 工艺上 **可以**（多一层 DRL 与 top metal 的 via mask 即可）
- 工程上 **一般不推荐**：
  - RDL 最厚，走不了几根线就容易 **DRC 违规**
  - 设计初衷是 **bump / bonding**，不是通用 routing 层
  - 信号线几乎不用这层

---

## 5. 为什么要选 1P10M5x2y2z？

### 5.1 选型考量

| 因素 | 说明 |
|------|------|
| **绕线需求** | Cortex-A7 规模较大，需要足够 metal 层消化 congestion |
| **Power / IR Drop** | 高层 metal 厚、电阻低，利于 power 走线和 IR 控制 |
| **Clock 质量** | 高层可设 **NDR**（非默认绕线规则），降低串扰和 delay |
| **成本** | **层数越多 → 掩膜/工艺步骤越多 → 成本越高** |

训练营选 **1P10M5x2y2z**，是在 A7 绕线压力与可用绕线资源之间的平衡。

### 5.2 低成本替代方案

| Stack | 对比 |
|-------|------|
| **1P10M5x2y2z** | 10 层 M，绕线资源充裕，成本较高 |
| **1P8M5x2zu** | 8 层 M，低成本方案；具体项目须评估 congestion 后确定 |

> 实际项目没有「万能最优 stack」，需在 **成本 vs 绕线能力 vs PI** 之间做 trade-off。

---

## 6. 各层用途：Signal / Power / Clock 如何分配

### 6.1 一般原则

| 用途 | 推荐层次 | 原因 |
|------|----------|------|
| **Power** | **最上面 1–2 层 metal** | 厚、宽 → **电阻低** → **IR Drop 小** |
| **Clock** | **中高层 metal（NDR）** | 宽线、大间距 → 降低 **串扰** 和 **延迟不确定性** |
| **Signal** | **中间层为主** | 绕线资源与密度平衡 |
| **M1 / M2** | **尽量不用作信号绕线** | std cell 内部已大量占用；M1 布满 **power rail** |

### 6.2 A7 Block 实例（1P10M5x2y2z）

本训练营 Cortex-A7 **Block 级**实现的分层规划：

| 层次 | 用途 | 说明 |
|------|------|------|
| **M10** | 预留给 **Top Power Mesh** | Block 还需向上与 Top 层打 power mesh，故 M10 不单做普通 power stripe |
| **M8、M9** | **Power 走线** | 两层 z-tier metal 承担 block 内 power 分发 |
| **M5–M8** | **Clock 走线** | 满足 NDR 规则，降低 crosstalk / delay；也可收窄为 **M7–M8** |
| **M3–M7**（及余下） | **Signal 绕线** | 常规信号线主力层 |
| **M1、M2** | **尽量避免 signal** | 资源紧张，易 DRC 问题 |

```mermaid
flowchart TB
    subgraph top [高层 — 低电阻]
        M10["M10: Top Power Mesh 预留"]
        M9["M9: Power"]
        M8["M8: Power + Clock"]
    end
    subgraph mid [中层 — Clock / Signal]
        M7["M7: Clock + Signal"]
        M6["M6: Signal"]
        M5["M5: Clock + Signal"]
    end
    subgraph low [低层 — 靠近 Cell]
        M4["M4: Signal"]
        M3["M3: Signal"]
        M2["M2: 慎用 Signal"]
        M1["M1: Power Rail / 慎用"]
    end
    top --> mid --> low
```

### 6.3 为什么 M1 / M2 不适合信号绕线？

| 层 | 现状 |
|----|------|
| **M1** | 每行 std cell 的 **VDD/VSS Power Rail** 占据大量 track；整个 core 布满 M1 power rail 后，**可用 track 极少** |
| **M2** | std cell 内部已大量使用 M1/M2 做局部互连，**与 signal routing 争抢资源** |

在绕线资源 **充足** 时，工程惯例是 **信号从 M3 起绕**，把 M1/M2 留给 cell 内部和 power。强行用 M1 绕 signal 容易触发 **DRC spacing / short** 问题。

> Power Rail 与 Row 关系见 [28 - VDD/VSS 入门](./28-vdd-vss-入门.md)、[16 - Floorplan 入门](./16-floorplan-入门.md)。

---

## 7. Metal Stack 与 IR Drop / RC

| 关系 | 说明 |
|------|------|
| **层越高层越厚** | 单位长度 **R 越小** → 同样电流下 **IR Drop 越小** |
| **Power 用高层** | 是 Power Integrity 的基本策略，见 [46 - IR Drop 入门](./46-ir-drop-入门.md) |
| **Signal 用低中层** | R/C 平衡；过高层 C 大，可能增加 delay |
| **ITF / QRC** | 每层 metal 的 R/C 须与 stack 匹配，见 [47 - RC 模型入门](./47-rc-model-入门.md) |

---

## 8. 面试高频 Q&A

### Q1：`1P10M5x2y2z` 每个字段什么意思？

**答：** 1 层 Poly；10 层 Metal（M1–M10）；其中 M1–M6 为 1× 最小线宽（x tier），M7–M8 为 2×（y tier），M9–M10 为 8×（z tier）。另有一层 AP/RDL 用于 bump。

### Q2：为什么要选这套 Metal Stack？

**答：** 根据设计规模、congestion 预期、Power/Clock 质量要求和 **成本** 综合评估。A7 选 10 层 M 是为绕线资源；低成本项目可能选 1P8M5x2zu。

### Q3：哪些层可用于绕线？

**答：** M1–M10 均可布线，但 **分工不同**：M1/M2 资源少、慎用 signal；M3–M6 主力 signal；M7–M10 偏 power/clock；RDL 原则上可绕但不推荐。

### Q4：Signal 和 Power 如何分层？

**答：** Power 优先 **最高 1–2 层**（电阻低、IR Drop 小）；Clock 用 **中高层 + NDR**；Signal 用 **中间层**；M1/M2 留给 cell 内部和 power rail。

### Q5：RDL 是什么？能走信号吗？

**答：** Redistribution Layer，top metal 上的铝垫层，主要用于 IO bump/bonding。技术上可加 via 走线，但 DRC 难、容量极小，信号线基本不用。

---

## 相关文档

| 主题 | 文档 |
|------|------|
| Power Rail / VDD-VSS | [28 - VDD/VSS 入门](./28-vdd-vss-入门.md) |
| IR Drop 与高层 Power | [46 - IR Drop 入门](./46-ir-drop-入门.md) |
| Floorplan / Powerplan | [16 - Floorplan 入门](./16-floorplan-入门.md) |
| Cortex-A7 项目背景 | [23 - Cortex-A7 MPCore 架构入门](./23-cortex-a7-mpcore-架构入门.md) |
| P&R 与 Routing | [12 - P&R 入门](./12-pnr-入门.md) |
| RC 与互连延迟 | [47 - RC 模型入门](./47-rc-model-入门.md) |
| NDR / 术语 | [51 - IC 后端术语速查](./51-backend-glossary-入门.md) |

---

## 自测

1. `1P10M5x2y2z` 中 `2z` 对应哪几层 metal？线宽相对 min width 是多少倍？
2. 为什么 Power 优先走最高几层 metal？
3. M1 层为什么不适合大量 signal 绕线？
4. RDL 的主要用途是什么？为什么不推荐走 signal？
5. 10 层 M 和 8 层 M stack 的主要 trade-off 是什么？

<details>
<summary>参考答案（先自测再展开）</summary>

1. **M9–M10**；**8 倍**最小线宽（z tier）。
2. 高层 metal **更厚更宽**，单位长度电阻 **R 更小**，同样电流下 **IR Drop 更小**。
3. M1 被 std cell **Power Rail（VDD/VSS）** 大量占用，可用 routing track 极少；与 cell 内部 M1 走线争抢资源，易 DRC 违规。
4. RDL 是 top metal 上的 **铝垫层**，用于 **IO bump / wire bonding**；线太粗、DRC 约束严、容量极小，不适合 signal。
5. **10M** 绕线资源更丰富、congestion 更小，但 **掩膜/工艺成本更高**；**8M** 成本低，但须评估是否绕得通。

</details>

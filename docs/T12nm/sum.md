# T12nm ARM A55 ananke_core Implementation

> 日期：2026-09-14（2026-09-15 补充项目背景 / A75 SNUG 对照 / 目标）  
> 来源：课件截图整理  
> 阶段：T12nm · Floorplan / 项目概览

---

## 项目背景

![项目背景](./images/t12nm-project-background.png)

| # | 要点 | 说明 |
|---|------|------|
| 1 | **先进工艺** | 课件强调点（蓝线下划）；对应本专题 **TSMC 12nm** |
| 2 | **SoC 高端 CPU** | **A55 + A76** 大小核结构（big.LITTLE） |
| 3 | **更优的 PPA** | 追求更好的 Power / Performance / Area |

> 本页 `ananke_core` 对应其中的 **A55** 小核实现；大核侧为 **A76**。

---

## 目标

![目标](./images/t12nm-goals.png)

| # | 目标 | 说明 |
|---|------|------|
| 1 | **熟悉先进工艺制程和版图** | 课件红线下划强调 |
| 2 | **掌握 T12nm 工艺的数字 IC 后端实现全流程** | Floorplan → Signoff 一条龙 |
| 3 | **熟悉掌握低功耗 UPF flatten flow 物理实现** | 低功耗电源域 / flatten 实现 |
| 4 | **掌握高性能 ARM A55 CPU 的 PPA 优化** | 对应本专题 `ananke_core` |

投递目标（课件红字）：

> **投递中后端设计实现工程师岗位**

---

## 项目背景（对照）：ARM Cortex-A75 CPU & NonCPU（SNUG）

![A75 / NonCPU Designs and Libraries](./images/snug-a75-noncpu-project-background.jpg)

> SNUG China 课件表：**ARM Cortex-A75 CPU and NonCPU**（标题里 **A75** 被圈出）。工艺为 **TSMC 16nm FFC**，作先进工艺 / MCMM / 库选型对照，非本专题 12nm ananke 本体。

| Design | Detail |
|--------|--------|
| **Config** | Crypto；NEON & FP Unit |
| **Clock Gating** | ~250 architectural **ICG** |
| **Process** | **TSMC 16nm FFC**；**11 Layer + AP**；routing 在 **M2–M9** |
| **Libraries / memories** | ARM **POP IP**（TSMC 16nm FFC）；data：**SVT/LVT/ULVT** · **C24/C20/C18/C16**；clock：**ULVT C16** |
| **PVT corners MCMM** | 见下表 |
| **DFT Strategy** | Scan compression |
| **UPF** | **3** 个 power domain；需要 **LS**、**ELS** |

### PVT / RC（MCMM）

| 用途 | RC | PVT（课件原文 → 手改） |
|------|-----|------------------------|
| **Setup** | **RC Max** | ~~TT~~ → 手写 **FF** / **1.0v** / **85c** |
| **Setup & Power** | （同表） | **TT** / **0.8v** / **85c** |
| **Hold** | **RC Min** | **FFGNP** / **1.05v** / **125c** |

### Floorplan 分区（右图）

| 色块 | 模块 |
|------|------|
| 绿 | **DENGINE** |
| 黄 | **CORE** |
| 蓝 | **DSIDE** |
| 红 | **ISIDE** |
| 黑小方块 | Memory / SRAM 等宏 |

走线提示（与「哪些层做 PG / signal / clock」相关）：本例 **signal routing 在 M2–M9**；**11L + AP**；具体 PG / clock 层分工课件未在本表展开。

---

## 原图（ananke_core 规格）

![T12nm A55 ananke_core Implementation](./images/t12nm-a55-ananke-core-implementation.jpg)

---

`6T: 6track 384`

`9T: 9track 576` 576 / 64 = 9

> 含义与优缺点见：[6Track / 9Track](./import_design/track-6t-9t.md)。

---

## 一句话

**TSMC 12nm · ARM A55 `ananke_core`** 后端实现概览：约 **52w instance**、**21 个 Memory**，目标 **@2.5GHz**（`tt0p8v+cctypic125`），多时钟域；图中右侧有 **PSO 域**（`PD_PSO`，TU=70.8%）。

---

## 规格要点

| 项 | 内容 |
|----|------|
| **工艺 / 设计** | T12nm · ARM **A55** · **ananke_core** |
| **Track / Metal Stack** | **9Track** · `11M_2Xa1Xd3Xe2Y2R_UTRDL_`**H576** |
| **规模** | **52w** Instance · **21** 个 Memory |
| **Corner / 频率** | **tt0p8v+cctypic125** **@2.5GHz** |
| **时钟域** | `core_clk`、`sclk`、`gic_clk`、`periphclk`、`atclk`（多时钟域） |

图左下方另写对照（常见 6Track 配置）：

> **6Track** `11M_2Xa1Xd3Xe2Y2R_UTRDL_H384`

| | **本页主配置** | **对照** |
|--|----------------|----------|
| Track | **9Track** | 6Track |
| UTRDL 高度码 | **H576** | H384 |

---

## Floorplan 图注

右侧为 `ananke_core` 版图示意：

| 标注 | 含义（按图） |
|------|----------------|
| 大片红色区域 + 手写 **off** | 主区域（关机 / always-off 侧，课件手写） |
| 右侧灰块 + 手写 **on** | 可开关 / always-on 相关区域 |
| **`PD_PSO(TU=70.8%)`** | Power Domain + **PSO**；TU=70.8%；框/CutBox 见 [Floorplan 大小指定](./floorplan/floorplan-size-cutbox-pd-pso.md)；L 形初始化见 [任意多边形 Floorplan](./floorplan/rectilinear-floorplan-init.md) |
| 四周橙色竖条 | **Memory / Macro** 摆放（约对应 21 个 Memory 的分区摆放）；原则与 ToolBox 见 [Macro 摆放](./floorplan/macro-placement.md)；Halo / Blockage 见 [Block Halo](./floorplan/block-halo-placement-blockage.md) |

Place 前 **cell edge spacing**（via 包边 / `M1.EN.9`）：[cell edge 约束](../吾爱ic知识笔记/drc/m1-en9-cell-edge-spacing.md)

**TCD / ICOVL**（工艺校准 dummy + PO/OD overlay）：[TCD / ICOVL Cell](./floorplan/tcd-icovl-cell.md)

**保存 Floorplan**（`saveFPlan` / `defOut`）：[保存 Floorplan](./floorplan/save-floorplan.md)

示意：

```
┌─────────────────────────────────┐
│  Memory …          Memory …     │
│                                 │
│     主区（手写 off）    │ on │   │
│                         │PD_PSO│  │
│                         │70.8%│  │
│  Memory …    Memory …（侧栏）   │
└─────────────────────────────────┘
```

---

## 那些层用于 PG、那些层用于 signal、那些层用于 clock net

（待补。上表 A75 例：routing **M2–M9**，总 **11L+AP**。）

---

## 为什么用 tt

> 让 **PPA 更好看**，而且更贴近真实芯片工作场景。

对照上表：课件 Setup 一行原写 **TT/1.0v/85c**，现场手改倾向 **FF**；**Setup & Power** 仍用 **TT/0.8v/85c**。讲「为什么用 tt」时，多指偏真实工作点 / 好看 PPA 的分析角，与 hold 用的 **FFGNP + RC Min** 不要混。

---

## 一句话（可背）

> **目标：先进工艺与版图 · T12nm 全流程 · UPF flatten · A55 PPA → 投递中后端实现岗。本核 ananke_core：9T H576 · 52w / 21 Mem · @2.5GHz · PD_PSO TU=70.8%。**

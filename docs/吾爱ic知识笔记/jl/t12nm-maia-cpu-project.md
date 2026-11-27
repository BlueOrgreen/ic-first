# 项目经历：TSMC 12nm 6Track · ARM maia_cpu 后端实现

> 日期：2026-09-14  
> 来源：截图整理（原笔记 2024-05-02）  
> 阶段：简历 / 项目描述 · Floorplan → Signoff

---

## 原图

![T12nm maia_cpu 项目要点](./images/t12nm-maia-cpu-project-highlights.png)

---

## 一句话

**基于 TSMC 12nm 6Track 的 ARM maia_cpu（A72）数字 IC 后端实现**（Floorplan → Signoff），主频约 **2.5 GHz**，面积约 **1.12 mm²**。

---

## 项目规格（红字目标）

| 项 | 内容 |
|----|------|
| **工艺 / Track** | TSMC **12nm**，**6Track** |
| **设计** | ARM **A72** · **maia_cpu** |
| **Metal Stack** | `11M_2Xa1Xd3Xe2Y2R_UTRDL_H384_CPODE` |
| **频率 / Corner** | **@2.5GHz** · **tt1v25c** + **rccworst** |
| **面积** | **1.12 mm²** |
| **范围** | Floorplan → Signoff |

可背串：

> T12nm ARM A72 maia_cpu · 11M_2Xa1Xd3Xe2Y2R_UTRDL_H384_CPODE @2.5GHz tt1v25c + rccworst · 1.12mm²

---

## 掌握要点（按流程归类）

### 工艺与标准单元

| # | 要点 |
|---|------|
| 1 | 熟悉常见先进工艺 **N7 / S8 / T12 / T16** 等下的 **标准单元 layout** |
| 2 | 了解 **TSMC 16nm** 与 **TSMC 12nm** 的 **PPA** 表现 |
| 3 | 掌握 **TSMC 12nm 6Track / 9Track** 在数字 IC 后端实现阶段的细节 |

### Metal Stack / Color / 特殊层

| # | 要点 |
|---|------|
| 4 | 熟悉 TSMC 12nm **`11M_2Xa1Xd3Xe2Y2R_UTRDL_H384_CPODE`** Metal Stack 的 layout 结构 |
| 5 | 掌握 **P48 Layer** 创建方法，以及 **special DRC region** 创建方法 |
| 6 | 熟悉 **pre-color** 与 **post-color** 在后端实现阶段的不同要点 |

### Floorplan / Memory / 数据流

| # | 要点 |
|---|------|
| 7 | 掌握 **T12nm memory** 摆放原则与方法 |
| 8 | 熟悉 **ARM A72** CPU **数据流**结构，按数据流不断调整各 module 分布 |
| 9 | 熟练掌握 Floorplan / Powerplan 后的 **Calibre DRC** 检查方法 |

### Powerplan / 物理 Cell / Place 约束

| # | 要点 |
|---|------|
| 10 | 熟练掌握 T12nm Powerplan 电源网络的 **via pillar** 打法（**有 / 无 power switch cell** 两套方案） |
| 11 | 熟练掌握 T12nm **TCD**、**Clamp Cell** 添加的原则、方法与注意事项（[TCD / ICOVL](../../T12nm/floorplan/tcd-icovl-cell.md)） |
| 12 | 熟练掌握 T12nm **place 前**定义 **cell edge 类型** 与 **cell edge spacing** 约束的方法（[M1.EN.9 笔记](../drc/m1-en9-cell-edge-spacing.md)） |
| 13 | 熟练掌握 ARM CPU 系列设计的各种 **PPA 优化**方法 |

### Routing / ChipFinish / DRC

| # | 要点 |
|---|------|
| 14 | 熟练掌握 **Innovus Physical DRC** Violation 分析及优化方法 |
| 15 | 熟悉掌握 **chipfinish** 阶段添加 **via1** 的方法 |
| 16 | 熟练掌握 **Macro 出 pin** 的 routing DRC 处理方法，以及 **12nm 常见 DRC Violation** 修复方法 |

### Timing Signoff / 物理验证

| # | 要点 |
|---|------|
| 17 | 熟练掌握 T12nm **Timing Signoff** 流程及 **Timing ECO** 流程 |
| 18 | 熟练掌握 T12nm **Calibre Dummy Insertion** 流程，以及 Calibre **DRC / ERC / LVS** 检查与修复方法 |

---

## 流程位置（对照）

```
工艺 / Track / Metal Stack / Color / P48
        ↓
Floorplan（数据流 + Memory）+ Powerplan（via pillar ± PSO）
        ↓
Calibre DRC（FP/PP 后早查）+ TCD / Clamp + cell edge 约束
        ↓
Place → Route → Physical DRC / Macro pin DRC
        ↓
ChipFinish（含 via1）→ Timing Signoff / Timing ECO
        ↓
Calibre Dummy + DRC / ERC / LVS
```

---

## 一句话（可背）

> **T12nm 6T A72 maia_cpu：2.5GHz / 1.12mm²；从 stack·color·memory·via pillar，到 DRC·via1·Timing ECO·Dummy/LVS，一条龙到 Signoff。**

---

## 相关笔记

- [Powerplan 任务](../powerplan/powerplan-task.md)
- [StarRC 任务](../starrc/starrc-task.md)
- [PT 任务](../pt/pt-task.md)
- [Metal Stack · 1P10M](../2026_07_12/metal-stack-1p10m.md)
- [ChipFinish](../chipFinish/what-is-chipfinish.md)
- [T12nm：M1.EN.9 via 包边与 cell edge spacing](../drc/m1-en9-cell-edge-spacing.md)
- [T12nm：TCD / ICOVL Cell](../../T12nm/floorplan/tcd-icovl-cell.md)

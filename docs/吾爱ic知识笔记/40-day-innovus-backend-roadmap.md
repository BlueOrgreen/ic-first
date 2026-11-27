# 40 天从完全零基础到入门精通数字后端攻略（Innovus 篇）

> 来源：吾爱 IC 训练营  
> 工具推荐：Cadence Innovus

[← 吾爱 IC 知识笔记目录](./README.md) | [35 - 数字 IC 设计全流程](../35-digital-ic-design-flow-入门.md) | 04 - 后端流程与签核

---

## 行业入门定义

经常也有小伙伴说「我已经入门了」，但只会跑 flow、点下 runall 就结束，不知道如何看 log 和 report——其实这种情况**并非真的入门**。

那要达到什么状态，才算进入数字 IC 后端实现的大门？可以从以下 7 个指标自评：

| # | 指标 | 说明 |
|---|------|------|
| 1 | **基本概念** | 了解后端实现中的各种基本概念；面试常考 |
| 2 | **全流程** | 熟悉 PR → PV 完整流程；从综合 netlist 到 DRC/LVS clean，理论上可直接 Tapeout |
| 3 | **各阶段步骤** | 熟悉每个阶段的步骤及意义；结合 log 解读理解工具为何这么做 |
| 4 | **Timing Report** | 能看懂 timing report；必须学会 |
| 5 | **基本优化方法** | 熟悉 Timing / Congestion / Route 的基本优化；面试高频 |
| 6 | **简单 TCL** | 会编写简单 TCL 脚本（模块面积估算等） |
| 7 | **独立完成 block** | 能独立完成简单 block 的整个实现流程 |

训练营覆盖从综合后 netlist 到物理验证 DRC/LVS clean 的全流程。建议：**先从理论上了解每个流程做什么，再结合服务器上的 flow 边做边理解**，对 flow 中主要命令争取知道其内涵。

---

## PR Flow 的目标

整个 PR flow 是为了做出符合 **timing signoff** 和 **physical signoff** 标准的数据。

| 签核类型 | 包含内容 | 示例要求 |
|----------|----------|----------|
| **Timing Signoff** | setup、hold、removal、recovery、max transition、max cap 等 | 频率至少 900 MHz；DRV 满足 TSMC timing signoff |
| **Physical Signoff** | DRC、LVS、IR Drop 等 | 全部 clean |

工具功能很强，但不了解你的设计，无法自动满足所有需求——**工程师要在 flow 里引导工具**，而不是无脑 runall。

### Flow 需要工程师介入的典型场景

| 现象 | 分析与引导 |
|------|------------|
| 局部 high pin density → local congestion | 给该区域 cell 加 **cell padding** |
| Route 后 DRC 多，因 density 太高 | 适当扩面积，重跑 flow；面积够不够要靠 report + 经验判断 |
| 默认按时钟划分 timing group，优化不理想 | 细化 timing group，给不同 group 设不同 effort |
| 某阶段 timing 突然变差 | 工具只出 report，差异分析要自己做；如 CTS opt 后变差可能是 **useful skew**，可通过 `optMode` 关闭 |
| Route opt 后 timing 变差 | 可能是 placement 模块分布不合理 + crosstalk；可对指定 module 加 **region** 引导 placement |

> 跑命令很简单，但结果往往不如预期。Flow 的核心是**加入 guide，让工具为你的需求服务**。

---

## Innovus 核心命令（整体掌握）

Innovus flow 主要用到以下几个命令。学习路径建议：

```
1. 整体上掌握这几个命令
        ↓
2. 学习每个命令配套的 option
        ↓
3. 结合实际项目问题，了解工具行为与实战优化方法
```

### 命令一览

| 命令 | 阶段 | 做什么 |
|------|------|--------|
| `init_design` | Design Import | 读入 library、配置 MMMC、读入 netlist 和 SDC |
| （手工 + 脚本） | Floorplan / Powerplan | 摆 memory、做 powerplan；无单一自动命令 |
| `place_opt_design` | Placement | coarse/refine placement + timing/congestion/DRV/area/power 优化 |
| `ccopt_design` | CTS | 时钟树综合 + PostCTS 时序优化 |
| `routeDesign` | Route | 按逻辑连接关系实现物理 metal 连接 |
| `optDesign` | 各阶段优化 | 带不同 option 的时序优化；route 后常做 `optDesign -postRoute` |

### `init_design`

读入 library，配置 MMMC 文件，读入 design 的 netlist 和 constraint（SDC）。

Floorplan / Powerplan 阶段主要是手工摆 memory 和用脚本做 powerplan，没有单一命令自动完成。

详见 [32 - Data Setup 入门](../32-data-setup-入门.md)、[Floorplan 任务清单](./floorplan/floorplan-tasks.md)、[Powerplan 任务清单](./floorplan/powerplan-tasks.md)。

### `place_opt_design`

一个命令完成：

- coarse placement、refine placement  
- timing、congestion、DRV、area、power 等方面优化  

Placement 阶段要关注 **Density**、**Overflow**、**DRV** 等指标，见 [Summary Report 解读](./2026_07_16/summary-report-drv-density-overflow.md)。

### `ccopt_design`

包含时钟树综合和 PostCTS 时序优化，等效于：

```tcl
ccopt_design -cts
optDesign -postCTS
```

拆成两步的好处：做完 CTS 可直接分析时钟树质量，方便早期发现问题。

详见 [24 - CTS 入门](../24-cts-入门.md)、[NDR 与时钟树综合](./2026_07_13/ndr-in-cts.md)。

### `routeDesign`

按设计的逻辑连接关系实现物理 metal 连接。

### `optDesign`

各阶段带不同 option 做时序优化。Route 后通常再做 `optDesign -postRoute`。

---

## 推荐学习路径对照

| 训练营能力 | 本仓库对应文档 |
|------------|----------------|
| 基本概念 | [51 - 后端术语速查](../51-backend-glossary-入门.md)、[面试汇总](../面试汇总/README.md) |
| 全流程 | [35 - 数字 IC 设计全流程](../35-digital-ic-design-flow-入门.md)、04 - 后端流程 |
| Floorplan / Powerplan | [Floorplan 任务](./floorplan/floorplan-tasks.md)、[Powerplan 任务](./floorplan/powerplan-tasks.md) |
| Placement / CTS / Route | [12 - P&R 入门](../12-pnr-入门.md)、[24 - CTS 入门](../24-cts-入门.md) |
| Timing Report | [41 - STA Timing Paths](../41-sta-timing-paths-入门.md)、[09 - FF Timing Check](../09-flip-flop-timing-check-and-path.md) |
| DRV / Congestion | [Transition/Cap/Fanout](./2026_07_10/timing-constraint-transition-cap-fanout.md)、[Summary Report](./2026_07_16/summary-report-drv-density-overflow.md) |
| TCL | [34 - TCL 入门](../34-tcl-入门.md) |
| Signoff | 20 - Signoff 入门、[25 - Physical Verification](../25-physical-verification-入门.md) |

---

## 为什么推荐 Innovus

0 基础建议优先选 **Innovus flow**：

- GUI 界面较好，初学者可通过界面操作学习和做项目  
- ICC2 很多脚本命令在 GUI 中找不到；即便有对应界面，选项也多，难以无脑操作  

---

## 延伸阅读

- [吾爱 IC 培训笔记（一）](./2026_07_09/one-2026-07-09.md) — Block 级实现全流程
- [吾爱 IC 培训笔记（三）](./2026_07_13/three-2026-07-13.md) — Floorplan / Powerplan / Placement / CTS
- [40 天学习路线总览](../ic-digital-backend-learning-roadmap.md)

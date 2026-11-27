# Placement 阶段：做什么、看什么（Timing + Physical）

> 日期：2026-07-21  
> 来源：学习问答整理

---

## 问题（原文）

> 把 std cell 摆放到 core 区域，基于 timing 的 constraint 和物理的 constraint 做 placement，最后的结果要关心 timing（看 setup、drv）和 physical（这里不看 drc，看 congestion map 和 density map）怎么样；congestion 代表的是 early global route 的结果。

请解析这句话：针对 **Placement** 阶段——在干什么、约束是什么、结果看什么。

---

## 解答概要

**Placement** = 在已定好的 **core** 里，按 **时序约束 + 物理约束**，把 **标准单元（std cell）** 摆到合法位置（进 row / site）。

收工时重点看两类结果：

| 维度 | 看什么 | 本阶段通常不看什么 |
|------|--------|-------------------|
| **Timing** | **Setup**、**DRV** | （Hold 多在 CTS 后更认真看） |
| **Physical** | **Congestion map**、**Density map** | **不看版图 DRC**（那是 PG/Route/Calibre 的主场） |

其中 **Congestion** 来自 **Early Global Route（eGR）** 的试绕结果，不是最终 Detail Route。

一句话：

> **Placement = 在 core 里按时序和物理约束摆 std cell；验收看 setup/DRV + congestion/density，不靠 DRC。**

---

## 1. 「把 std cell 摆放到 core 区域」

| 词 | 含义 |
|----|------|
| **std cell** | INV、NAND、DFF 等标准单元（相对已摆好的 Macro） |
| **core 区域** | Floorplan 定好的标准单元可摆区（row 所在范围） |
| **摆放** | 给每个 instance 合法坐标与朝向，并 **legalize** 对齐 site |

前置通常已完成：

```
Floorplan（die/core、macro、IO、halo…）
    ↓
Powerplan（PG 网络 + 连通/short/DRC 等）
    ↓
Placement  ← 本阶段：填 std cell
```

Macro 一般在 Floorplan 已 Fixed；Placement 主要动 **std cell**。见：[Innovus 摆 Macro](../floorplan/innovus-macro-ip-memory-placement.md)

---

## 2. 基于两类 Constraint 做 Placement

### 2.1 Timing constraint（时序约束）

主要来自 **SDC**，例如：

- 时钟周期、uncertainty  
- input/output delay  
- false path / multicycle 等  

Placer / `place_opt_design` 会尽量让关键路径的 cell **靠近**、缩短 data path，改善 **setup**。

### 2.2 物理 constraint（物理约束）

例如：

| 约束 | 作用 |
|------|------|
| **Row / Site** | cell 必须落在合法格子上 |
| **Placement blockage / Halo** | 禁摆区、Macro 周围保护区 |
| **Fence / Region / Guide** | 模块聚在指定区域 |
| **Utilization / density 目标** | 别塞太满 |
| **Power rail / 已有 PG** | 摆完要对齐取电（后续 sroute） |

工具在 **时序想挤在一起** 和 **物理不能重叠、不能堵死通道** 之间折中。

Innovus 常见：`placeDesign` / `place_opt_design`（边摆边做 timing/DRV 向优化）。

---

## 3. 最后结果要关心什么

### 3.1 Timing：看 Setup、DRV

| 看项 | 含义 | 为什么 Placement 就关心 |
|------|------|------------------------|
| **Setup** | 数据能否在捕获沿前稳定（WNS/TNS） | 摆得远 → 线长/delay 大 → setup 差 |
| **DRV** | max_tran / max_cap / max_fanout 等 **电气规则** 违例 | 负载过大、slew 太差，后续 CTS/Route 更难救 |

说明：

- 这里的 **DRV ≠ 版图 Calibre DRC**；是 SDC/库定义的电气设计规则违例。  
- **Hold** 在 Placement 也会报，但时钟树未建完前，hold 图景不完整，培训常强调先盯 **setup + DRV**。

相关：[Setup WNS/TNS](../2026_07_19/setup-wns-tns.md)、[Summary：DRV/Density/Overflow](../2026_07_16/summary-report-drv-density-overflow.md)

### 3.2 Physical：看 Congestion map、Density map（不看 DRC）

原文强调：**这里不看 DRC**。

| 看项 | 含义 |
|------|------|
| **Density map** | 各处 std cell 有多密；过密 → 难插 buffer、局部拥塞、legalize 难 |
| **Congestion map** | 各处预估绕线有多堵（H/V overflow 等） |

为什么 Placement **不把 DRC 当主验收**：

- 信号金属大多还没 Detail Route，版图 DRC 不完整  
- PG 的 DRC 应在 **Powerplan** 已收敛  
- Placement 阶段物理健康度，主要靠 **密度 + 拥塞预估**

版图 DRC 主战场：Powerplan / Route 后 / **Calibre 验收**。见：[Powerplan 查 DRC](../powerplan/powerplan-drc-purpose.md)、[verify_drc](../../命令集合/verify-drc.md)

---

## 4. Congestion 代表的是 Early Global Route 的结果

原文：

> congestion 代表的是 early global route 的结果

含义：

```
Placement（或 place_opt）过程中 / 之后
        ↓
Early Global Route（eGR）—— 虚拟试绕
        ↓
Congestion map / Overflow（H%、V%）
```

| | Early Global Route | 正式 Global / Detail Route |
|--|--------------------|----------------------------|
| 何时 | Placement / CTS / opt 中 | Route 阶段 |
| 做什么 | 按 Gcell 估 Demand vs Capacity | 真正规划/画金属 |
| 输出 | **Congestion / Overflow** | 真实布线 + 再查 DRC 等 |

因此看 congestion map = 在问：

> **按现在的摆法，线大概绕不绕得通？**  

不是在看最终布线几何，也不是在看 Calibre DRC。

详解：[Early Global Router](../2026_07_18/early-global-router.md)

---

## 5. 整句串起来（对照原文）

| 原文片段 | 解析 |
|----------|------|
| 把 std cell 摆放到 core | Placement 的对象与区域 |
| 基于 timing + 物理 constraint | SDC 时序 + blockage/row/density 等 |
| 结果关心 timing：setup、drv | 时序与电气规则是否健康 |
| 结果关心 physical：congestion、density map | 拥塞预估与摆放密度 |
| 这里不看 drc | 不做版图 DRC 主验收 |
| congestion = eGR 结果 | 来自 Early Global Route 试绕 |

```
输入：网表 + SDC + Floorplan/Powerplan 后的物理框
        ↓
place / place_opt（timing + 物理约束）
        ↓
输出验收：
  Timing  → Setup、DRV
  Physical → Density map、Congestion map（← eGR）
```

---

## 6. 面试一句话

> Placement 在 core 内按时序与物理约束摆 std cell；看 setup/DRV 和 density/congestion（congestion 来自 early global route），本阶段不以版图 DRC 为主要验收指标。

---

## 延伸阅读

- [Early Global Router](../2026_07_18/early-global-router.md)
- [Summary Report：DRV / Density / Overflow](../2026_07_16/summary-report-drv-density-overflow.md)
- [Setup WNS/TNS](../2026_07_19/setup-wns-tns.md)
- [Placement Blockage 和 Halo](../2026_07_16/placement-blockage-and-halo.md)
- [Floorplan 要做哪些事情](../floorplan/floorplan-tasks.md)
- [Powerplan 后 Verify / DRC](../powerplan/powerplan-drc-purpose.md)
- [35 - 数字 IC 设计全流程](../../35-digital-ic-design-flow-入门.md)
- [12 - P&R 入门](../../12-pnr-入门.md)

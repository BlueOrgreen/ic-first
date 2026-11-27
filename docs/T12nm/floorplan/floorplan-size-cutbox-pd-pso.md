# Floorplan 大小指定：`floorPlan` / CutBox / PD_PSO

> 日期：2026-09-16  
> 来源：课件截图整理（吾爱IC · TSMC12nm A55 后端训练营）  
> 阶段：T12nm · Floorplan  
> 设计：`ananke_core`

---

## 原图

![Floorplan 大小指定：CutBox 与 PD_PSO](./images/floorplan-size-cutbox-pd-pso.jpg)

---

## 一句话

> 先用 **`floorPlan`** 定 die/core 尺寸与边距，再用 **`setObjFPlanBox`** 划 **PD_PSO** 区域，用 **`addObjFPlanCutBox`** 切掉不给（或特殊处理）的 **CutBox**。

---

## 命令转录

```tcl
floorPlan -site core -d 652.95 652.608 2.34 2.304 2.34 2.304 -flip s

addObjFPlanCutBox cell ananke_core "499.95 499.968 652.95 652.608"

setObjFPlanBox Group PD_PSO 2.34 2.304 652.95 652.608

addObjFPlanCutBox Group PD_PSO "497.7 392.784 652.95 652.608"
```

---

## 逐条含义

### 1. `floorPlan`：定整体大小

```tcl
floorPlan -site core -d 652.95 652.608 2.34 2.304 2.34 2.304 -flip s
```

| 部分 | 含义（按课件常用口径） |
|------|------------------------|
| `-site core` | 使用名为 `core` 的 SITE（与 9T 等库一致） |
| `-d W H …` | 定 **宽 × 高** 及四周 **core 到 die 边距**（本例宽约 **652.95**、高约 **652.608**；边距 **2.34 / 2.304**） |
| `-flip s` | Row 翻转模式（与项目 place 惯例一致） |

→ 先画出整颗 `ananke_core` 的 floorplan 外框。

### 2. `addObjFPlanCutBox cell …`：在 cell 上切 CutBox

```tcl
addObjFPlanCutBox cell ananke_core "499.95 499.968 652.95 652.608"
```

| 部分 | 含义 |
|------|------|
| **CutBox / PlanCutBox** | 在 floorplan 里 **切掉一块区域**（图中橙框打叉的 cut box） |
| `cell ananke_core` | 作用对象为顶层 cell |
| `"x1 y1 x2 y2"` | 矩形：**右上角一带**（约 499.95,499.968 → 652.95,652.608） |

### 3. `setObjFPlanBox Group PD_PSO`：划 PSO 电源域框

```tcl
setObjFPlanBox Group PD_PSO 2.34 2.304 652.95 652.608
```

| 部分 | 含义 |
|------|------|
| **PD_PSO** | Power Domain + **PSO**（Power Shut Off）组 |
| 坐标 | 与 core 边距对齐的大框（从约 2.34,2.304 到 die 右上） |

与 [sum.md](../sum.md) 中 **`PD_PSO(TU=70.8%)`** 为同一概念。

### 4. `addObjFPlanCutBox Group PD_PSO`：在 PSO 域内再切一块

```tcl
addObjFPlanCutBox Group PD_PSO "497.7 392.784 652.95 652.608"
```

在 **PD_PSO** 组内再切 CutBox（图中红框手写 **PSO** 一带），用于域内布局/排除区细化。

---

## 图示直觉

```
┌─────────────────────────────┐
│  core / die（floorPlan -d） │
│                    ┌──cut──┐│  ← 橙：cell 级 CutBox
│                    │   X   ││
│              ┌─────┴──PSO──┤│  ← 红：PD_PSO 相关区 / CutBox
│              │      X      ││
│              └─────────────┘│
└─────────────────────────────┘
```

---

## 和项目的关系

| 项 | 对应 |
|----|------|
| 设计 | T12nm **A55 `ananke_core`** |
| 电源域 | **PD_PSO**（可关断域） |
| 总览 | [sum.md · Floorplan / PD_PSO](../sum.md) |
| L 形 / 任意多边形初始化 | [任意多边形 Floorplan 初始化](./rectilinear-floorplan-init.md) |
| Macro 手动摆放 | [Macro 摆放](./macro-placement.md) |
| Placement Blockage / Halo | [Block Halo：Floorplan 就要加](./block-halo-placement-blockage.md) |
| 低功耗背景 | [面试 · Power Domain](../../面试汇总/22-low-power-design-power-domain.md) |

---

## 面试速答

**Q：Floorplan 大小和 PSO 区域怎么指定？**  
> 用 `floorPlan -site … -d …` 定整体尺寸与边距；`setObjFPlanBox Group PD_PSO …` 划 PSO 域；`addObjFPlanCutBox` 切 CutBox，把不需要进标准 placement 的角区裁掉或单独处理。

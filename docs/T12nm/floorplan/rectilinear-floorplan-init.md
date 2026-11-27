# 任意多边形 Floorplan 初始化

> 日期：2026-09-16  
> 来源：课件截图整理（吾爱IC · TSMC12nm A55 后端训练营）  
> 阶段：T12nm · Floorplan  
> 设计：`ananke_core`

---

## 原图

![任意多边形 Floorplan 初始化](./images/rectilinear-floorplan-init-ananke.jpg)

---

## 一句话

> 先用顶点列表定义 **rectilinear（直角多边形）** die 外形，再调 **`proc_create_rectilinear_block_boundary`**，按 `-boundary` + `-core2die` 初始化 `ananke_core` 的 L 形 floorplan。

---

## 命令转录

```tcl
set block_boundary {{1079.52 800.976} {846.816 800.976} {846.816 1108.512} {0 1108.512} {0 0} {1079.52 0}}

proc_create_rectilinear_block_boundary -block_name ananke_core -boundary $block_boundary -core2die 2.4
```

> **转录注记**：课件标题为「任意多边形 Floorplan 初始化」；过程名按仓库既有脚本记为 `proc_create_rectilinear_block_boundary`（见命令集合笔记）。

---

## 逐条含义

### 1. `set block_boundary`：顶点列表

| 顶点（按序） | 坐标 |
|--------------|------|
| 1 | `1079.52 800.976` |
| 2 | `846.816 800.976` |
| 3 | `846.816 1108.512` |
| 4 | `0 1108.512` |
| 5 | `0 0` |
| 6 | `1079.52 0` |

六个点围成 **直角多边形**（典型 L / 缺角外形），不是单纯矩形 `floorPlan -d`。

### 2. `proc_create_rectilinear_block_boundary`：按边界建 floorplan

| 选项 | 本例 | 含义 |
|------|------|------|
| `-block_name` | `ananke_core` | 作用 block |
| `-boundary` | `$block_boundary` | 上一步顶点列表 |
| `-core2die` | `2.4` | core 到 die 边距 |

过程内部会：按 boundary 定外形 → 用 core2die 缩边 → `floorPlan` 初始化 → 对缺角区域 `addObjFPlanCutBox`（细节见命令集合完整脚本）。

---

## 和项目的关系

| 项 | 对应 |
|----|------|
| 设计 | T12nm **A55 `ananke_core`** |
| 矩形 + CutBox / PD_PSO | [Floorplan 大小指定](./floorplan-size-cutbox-pd-pso.md) |
| 过程实现（cortexa7core 例） | [直角多边形 Block 边界脚本](../../命令集合/rectilinear-block-boundary.md) |
| 总览 | [sum.md · Floorplan](../sum.md) |
| Macro 手动摆放 | [Macro 摆放](./macro-placement.md) |

---

## 面试速答

**Q：非矩形（L 形）floorplan 怎么初始化？**  
> 用顶点列表 `set block_boundary {{x y} …}` 描述直角多边形外形，再 `proc_create_rectilinear_block_boundary -block_name … -boundary $block_boundary -core2die …` 建 die/core，缺角由过程内部 CutBox 挖出。

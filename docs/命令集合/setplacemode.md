# `setPlaceMode`（Placement 策略设置）

> 工具：Cadence Innovus  
> 来源：学习截图命令整理  
> 阶段：Placement 之前（`place_opt_design` 前）

---

## 截图

![setPlaceMode：scan / congEffort / uniform_density](./images/setplacemode.png)

---

## 命令（完整）

```tcl
setPlaceMode -place_global_reorder_scan false -place_global_ignore_scan true

setPlaceMode -congEffort high
# 可选：low / medium / high

setPlaceMode -place_global_uniform_density true
```

---

## 一句话

`setPlaceMode` 用来配置 **怎么摆** std cell：本课件三条分别管 **scan 是否参与/重排**、**拥塞优化力度**、**密度是否拉匀**；配完再跑 `place_opt_design`。

---

## 1. Scan chain 相关

```tcl
setPlaceMode -place_global_reorder_scan false -place_global_ignore_scan true
```

| 选项 | 取值 | 作用 |
|------|------|------|
| `-place_global_reorder_scan` | `false` | Global placement **不**做 scan chain **重排**（不按 scan 顺序去优化单元次序） |
| `-place_global_ignore_scan` | `true` | 摆放时 **先忽略** scan 连线的影响，优先按功能/时序路径来摆 |

**为什么这样设：**  
Scan 链往往很长、拐很多，若 placement 过度迁就 scan，容易把功能时序/拥塞搞差。课件做法是：**先忽略 scan、也不 reorder**，把 std cell 按主路径摆好；scan 相关可留到后续专门 reorder / 优化。

---

## 2. Congestion effort

```tcl
setPlaceMode -congEffort high
# 还可选：low、medium
```

| 选项 | 作用 |
|------|------|
| `-congEffort` | 告诉 placer：为缓解 **routing congestion** 愿意花多少力气 |
| `low` / `medium` / **`high`** | 力度从低到高；课件圈出 **high** = 更积极避拥塞 |

**作用：** effort 越高，工具越倾向拉开热点、改善 routability；可能略增 runtime，有时也会和最短线长/极致时序有折中。拥塞紧时优先 `high`。

---

## 3. Uniform density

```tcl
setPlaceMode -place_global_uniform_density true
```

| 选项 | 作用 |
|------|------|
| `-place_global_uniform_density true` | Global placement 追求 **密度更均匀**，减少局部堆太挤 |

**作用：** 降低 Density Map 上的「大片红」热点，给后续插 buffer、布线留空间；可能略增部分 net length，但有利于 congestion / legalize。

---

## 流程位置

```
setPlaceMode（本页三条）
        ↓
place_opt_design
        ↓
结果查看：timing / congestion / density
```

---

## 相关文档

- [PlaceMode 详解（吾爱笔记）](../吾爱ic知识笔记/placement/place-mode-detail.md)
- [Place 阶段要注意什么](../吾爱ic知识笔记/placement/place-stage-checklist.md)
- [Placement 任务](../吾爱ic知识笔记/placement/placement-task.md)
- [timeDesign -preCTS](./timedesign-prects.md)
- [Net 长与 Transition / Buffer](../吾爱ic知识笔记/2026_08_04/net-long-transition-buffer.md)

# Module Constraint：Soft Guide / Guide / Region / Fence

> 日期：2026-07-27  
> 来源：课程笔记 / Cadence 资料整理

---

## 问题

优化 Timing 时常用的几种 **Module Constraint**（soft guide、guide、region、fence）分别是什么？Placer 怎么用它们？

---

## 解答

Floorplan / Placement 阶段，可用模块级约束引导 placer，把相关逻辑聚在一起或关进指定区域，从而缩短关键路径、改善 timing。约束由松到严大致为：

**soft guide → guide → region → fence**

实务项目里最常用的是 **region** 和 **fence**。

![Module Constraints 对照表](./images/module-constraints-softguide-fence.png)

---

## 1. 各类型对照

| 类型 | Attribute | Placer 行为 |
|------|-----------|-------------|
| **None** | None | 模块未预摆，可在 core 里自由漂；也可手动摆或读 floorplan |
| **Soft Guide / Cluster** | SoftGuide | 类似 guide，但 **不绑死位置**；同 soft guide 的 instance **更倾向聚在一起** |
| **Guide** | Guide | 模块已预摆在 core；placer **尽量尊重** 这个预摆位置（偏“建议”） |
| **Region** | Region | 该模块 **所有 instance 必须进 region**；**允许** 其他模块的 cell 也摆进同一区域 |
| **Fence** | Fence / Floating Fence | 该模块 **所有 instance 必须进 fence**；**不允许** 其他模块 instance 进来（独占） |

补充：

- 有固定坐标的是普通 **fence**
- **Floating fence**：有“围栏”属性，但 **位置未钉死**，可再浮动调整

---

## 2. 松紧程度怎么记

```
松 ←————————————————————————→ 严

None  SoftGuide  Guide  Region  Fence
 自由聚   倾向聚   尊重预摆  必须进区    必须进区且独占
                         （可混摆）    （不许外人）
```

| 对比 | Region | Fence |
|------|--------|-------|
| 本模块 cell | 必须在区内 | 必须在区内 |
| 其他模块 cell | **可以**进来 | **不可以**进来 |
| 典型用途 | 引导功能块大致落点，又留点灵活度 | 严格隔离（时钟岛、敏感区、电源域边界等） |

---

## 3. 和 Timing 的关系

| 约束 | 对 Timing 的帮助 |
|------|------------------|
| Soft Guide / Guide | 相关逻辑靠近 → 缩短净长、减延时 |
| Region | 强制功能块落在指定通道附近（如靠近 IO / Macro pin） |
| Fence | 隔离关键模块，避免被别的逻辑冲散或挤占 |

一句话：

> **用 soft guide/guide 轻轻推；用 region 把模块关进一片区域但仍可混摆；用 fence 做成独占禁区。**

---

## 延伸阅读

- [Floorplan 要做哪些事情](../floorplan/floorplan-tasks.md)
- [Placement 看 Timing / Physical](../placement/placement-timing-physical-checks.md)
- [Innovus 摆 Macro / IP / Memory](../floorplan/innovus-macro-ip-memory-placement.md)

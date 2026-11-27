# PlaceMode 详解：Scan / congEffort / Uniform Density / Legalize Gap

> 日期：2026-09-10  
> 来源：学习问答整理  
> 阶段：Placement（`place_opt_design` 前）  
> 关联：[Place 阶段要注意什么](./place-stage-checklist.md)（PlaceMode 一行的展开）

---

## 问题

PlaceMode 要注意 scan 是否 ignore、`congEffort`、uniform density、legalize gap——分别是什么、为什么这么设？

---

## 一句话

> `setPlaceMode` 告诉 placer「怎么摆」：**scan 先 ignore、不 reorder**；**congEffort high** 躲拥塞；**uniform density** 拉匀密度；**legalize gap** 落格时留缝。

---

## 课件常见写法

```tcl
setPlaceMode -reset
setPlaceMode -place_global_ignore_scan true
setPlaceMode -place_global_reorder_scan false
setPlaceMode -congEffort high
setPlaceMode -place_global_uniform_density true
setPlaceMode -place_detail_legalization_inst_gap 2
# 常一并出现：
setPlaceMode -place_detail_use_check_drc true
```

命令级原文也可对照：[setplacemode.md](../../命令集合/setplacemode.md)、[placement-command](../../命令集合/placement-command.md)。

---

## 1. Scan：是否 ignore / 是否 reorder

```tcl
setPlaceMode -place_global_ignore_scan true
setPlaceMode -place_global_reorder_scan false
```

| 选项 | 课件取值 | 含义 |
|------|----------|------|
| **`ignore_scan`** | `true` | Global place **先当 scan 网不存在**，主要按功能/时序连线来聚 cell |
| **`reorder_scan`** | `false` | **不**按 scan 链顺序去重排 instance |

**为什么：**  
Scan 链很长、拐很多，若 placer 拼命迁就 scan，功能关键路径会被拉散，timing/拥塞都可能变差。

```
ignore_scan = true：
  先按 reg2reg / 关键 data 摆好
  scan 线可以暂时绕、长一点 → 以后再 scan reorder / DFT 专项优化

ignore_scan = false：
  摆的时候就要照顾 scan 连通
  → 可能牺牲功能时序换「scan 好看」
```

**记忆：** Place 阶段优先 **功能时序**；scan 先 ignore、不 reorder，是常见稳妥打法。

---

## 2. `congEffort`：拥塞优化力度

```tcl
setPlaceMode -congEffort high
# low / medium / high
```

| 取值 | 倾向 |
|------|------|
| **low** | 少管拥塞，偏短线长 / 快收敛 |
| **medium** | 折中 |
| **high** | 更积极拉开热点、改善可布性（课件常用） |

**在干什么：**  
Placer 结合 early global route 估 demand/capacity；effort 高 → 更愿意为 routability 牺牲一点理想线长或 runtime。

| 场景 | 建议 |
|------|------|
| Macro 多、通道窄、以前 overflow 高 | **high** |
| 很空、overflow 一直极低 | medium 也够，high 也不伤大局 |
| 一味 high | 可能略增线长、runtime；和极致 setup 有时折中 |

**和验收的关系：** effort 是「摆的时候多用力」；跑完仍要看 **overflow / hotspot**，不达标还得调 density、channel、Region。

---

## 3. Uniform density：密度拉匀

```tcl
setPlaceMode -place_global_uniform_density true
```

| | 含义 |
|--|------|
| **`true`** | Global place 追求 **局部密度更均匀**，少出现「一块挤爆、一块空」 |
| **`false`** | 更跟连线/时序走，局部可能堆得很密 |

**为什么要匀：**

```
过密热点 → 难插 buffer / clock cell
         → legalize 难
         → congestion 差
均匀一点 → CTS/Route/ECO 有落脚点
```

代价：部分 net 可能略变长；Place 阶段通常 **可布性 + 余量** 比极致最短更重要。

对照验收：看 **Density Map** 是否大片红，而不只看平均 density%。

---

## 4. Legalize gap：合法化间隙

```tcl
setPlaceMode -place_detail_legalization_inst_gap 2
```

| 部分 | 含义 |
|------|------|
| **legalization** | Detail place：把 cell **对齐 row/site、消重叠**，落到合法位置 |
| **`inst_gap 2`** | 合法化时 instance 之间尽量留 **间隙 2**（单位随工具/工艺设定） |

**直觉：**

```
gap 很小：cell 可贴很紧 → util 高，后面难插 buf
gap = 2：落格时多留缝 → 略降局部密度，给 ECO/buffer 留空
```

注意：

- 这是 **detail/legalize** 策略，和 global 的 uniform density 互补：一个管「别扎堆」，一个管「落格时留缝」。
- gap 过大 → 浪费面积；过小 → 后面插 cell 难。课件 **2** 是折中。

常配：

```tcl
setPlaceMode -place_detail_use_check_drc true
```

detail 时做与摆放相关的检查（仍不是 Calibre 全芯片金属 DRC）。

---

## 四者怎么一起理解

```
ignore scan + 不 reorder  →  别被 scan 带偏功能摆放
congEffort high           →  摆的时候就躲布线热点
uniform density           →  别局部堆死
legalize gap              →  落格时再留一点缝
        ↓
place_opt_design
        ↓
看：setup / DRV / overflow / density map
```

| 旋钮 | 主要防什么 |
|------|------------|
| Scan ignore | 功能时序被 scan 绑架 |
| congEffort | Route overflow |
| uniform density | 密度热点 |
| legalize gap | 插不进 buffer / ECO |

在总览里的位置：见 [Place 阶段要注意什么 · PlaceMode](./place-stage-checklist.md#摆的时候要注意什么)。

---

## 面试速答

**Q：PlaceMode 里 scan / congEffort / uniform density / legalize gap 各管什么？**  
> Scan ignore+不 reorder：先按功能时序摆。congEffort high：积极躲拥塞。uniform density：拉匀密度。legalize gap：落格留缝给后续插 cell。

---

## 相关文档

- [Place 阶段要注意什么](./place-stage-checklist.md)（本篇所属总览）
- [`setPlaceMode` 命令页](../../命令集合/setplacemode.md)
- [Placement 脚本](../../命令集合/placement-command.md)
- [`place_opt_design`](./place-opt-design.md)
- [Placement：congestion / density](./placement-task.md)

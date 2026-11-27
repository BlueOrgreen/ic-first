# Placement Blockage 和 Halo

> 日期：2026-07-16  
> 来源：学习问答整理

---

## 问题

讲解 placement blockage 和 halo。

---

## 解答

**Placement Blockage** 和 **Halo** 都是 Floorplan 里用来控制「标准单元往哪放」的物理约束；功效上很像 hard blockage，但绑定对象和移动行为不同。

---

## 1. Placement Blockage（摆放阻挡）

在设计里画一块区域，告诉 placer：**这块地能不能放 std cell、能放多少**。目的是按设计意图引导 placement，而不是让工具随便塞满。

常见三种类型（Innovus 口径）：

| 类型 | 行为 | 典型用途 |
|------|------|----------|
| **Hard** | 区域内 **不能摆任何** std cell | Macro 周边通道、预留走线走廊、禁止区 |
| **Soft** | 只能摆 **buffer / inverter** | 给 CTS、timing ECO 留插 buffer 的空间 |
| **Partial** | 可摆任意 cell，但按设定比例压 **density** | 局部 dens 太高 → 缓解 routing congestion |

```tcl
create_placement_blockage -name blk_core_left \
  -area {50 50 200 200} -type hard
```

要点：blockage 是 **画在坐标上的固定区域**，不跟某个 macro 绑定；macro 挪走了，这块 blockage 还在原地。

术语速查中的定义：

> 引导 placement 的物理约束：Hard = 不能摆任何 std cell；Soft = 只能摆 buffer 和 inverter；Partial = 可摆任意 cell，但按比例控制 density。

---

## 2. Halo（光环 / Block Margin）

挂在 **Macro（如 SRAM、IP）** 四周的缓冲区：halo 宽度内 **不放标准单元**，给 pin 进出和绕线留通道。

```tcl
create_halo -halo_x 5.0 -halo_y 5.0 [get_cells u_sram]
```

为什么需要：Macro 四周若 std cell 贴太紧 → 局部密度高、pin escape 困难 → **routing congestion**。Halo 就是专门给 macro 留的「呼吸空间」。

尺寸权衡：

- **太小** → macro 周边 congest
- **太大** → 面积浪费、utilization 虚高、甚至 die 变大

---

## 3. 核心区别：功效相近，生命周期不同

| | Placement Blockage | Halo |
|--|-------------------|------|
| 作用 | 禁摆 / 限摆 / 控密度 | 等同 hard：周边不放 cell |
| 绑定 | 固定坐标区域 | 绑定到某个 **macro instance** |
| 移动 | Macro 移动，blockage **不跟着走** | Macro 移动，halo **跟着走** |
| 典型场景 | 通道、corner、密度控制、soft 留 buffer 区 | Memory / Hard IP 四周留走线空间 |

一句话：

> Halo 与 **hard placement blockage** 功效一致；给 memory 加 Halo 后，memory 移动时 Halo 会跟着；普通 blockage 没有这个特性。

---

## 4. 和相关概念别混

- **Routing Blockage**：管的是 **能不能走线**，不是摆 cell
- **Obstruction**：写在 Macro **LEF** 里的不可用区，工具读 LEF 自动识别，不是你手动画的 blockage

---

## 5. Floorplan 里怎么用

Macro 摆完后通常会：

1. 给每个 memory/IP 设 **Halo**（随 macro 一起动，改 floorplan 省事）
2. 在 channel、窄缝、预留区加 **Placement Blockage**（hard / soft / partial 按目的选）
3. 看 congestion：局部 congest 往往先查 **halo 够不够**、macro 间距够不够

面试常答：**Halo = 跟 macro 走的 hard 禁摆带；Blockage = 固定坐标上的摆放约束，可 hard/soft/partial。**

---

## 延伸阅读

- [吾爱 IC 培训笔记（三）§2 Placement Blockage / Halo](../2026_07_13/three-2026-07-13.md)
- [51 - 后端术语速查 · Placement Blockage](../../51-backend-glossary-入门.md#placement-blockage)
- [03 - PnR 物理概念 · L3 Blockage / Halo](../../面试汇总/03-pnr-physical-concepts-die-to-stripe.md)
- [本目录 · Macro 的定义](./macro-definition.md)
- [Hard/Soft/Partial/Halo 四种约束详解（含两家工具口径差异）](../floorplan/blockage-types-and-halo.md)

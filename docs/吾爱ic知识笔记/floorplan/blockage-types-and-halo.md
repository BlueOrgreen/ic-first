# Hard / Soft / Partial Blockage 与 Halo 有什么区别？

> 日期：2026-08-18  
> 来源：学习问答整理

---

## 问题

讲讲 hard blockage、soft blockage、partial blockage、halo。

---

## 解答

四个都是 floorplan 阶段控制「std cell 往哪摆」的物理约束。核心区别在两个维度：**禁止强度不同**、**是否跟着 macro 走**。

```
                 禁止强度递减
hard ──────► soft ──────► partial ──────► (无 blockage)
绝对禁摆     只许 INV/BUF(Innovus)   限量摆放

halo：不是画在 die 上的独立区域，
      是贴在 macro 身上的"随动禁区"
```

| 类型 | 对 std cell 的约束 | 典型用途 |
|------|------|------|
| **Hard** | 完全禁摆，连优化/CTS 阶段要插的 buffer 也挡 | 预留走线走廊、电源 ring/stripe 通道、给后续 macro 占座 |
| **Soft** | **两家工具口径不同**，见 §2 | 引导性约束 / 给 buffer 留空间 |
| **Partial** | 可以摆，但区域 density 封顶（如 ≤30%） | 压局部密度、缓解 congestion、给 ECO 留余量 |
| **Halo** | macro 四周一圈禁摆（效果相当于 hard），且**随 macro 移动** | macro pin 出线通道 + 隔离带 |

---

## 1. Hard Blockage（硬阻碍）

固定在 die 坐标系上的矩形，**任何 std cell 都不许落进来**，包括后面 CTS、timing 优化要插的 buffer / decap / tie cell。

用途本质是"占座"——这块地现在没东西，但将来有主：

- 预留给后面才放进来的 macro / 模拟 block
- 电源 ring、stripe 要经过的通道，提前禁摆避免和 cell 打架
- 挡住 placer 往窄通道里硬塞 cell

```tcl
# Innovus
createPlaceBlockage -type hard -box {x1 y1 x2 y2}

# ICC2 / DC
create_placement_blockage -type hard -area {x1 y1 x2 y2}
```

---

## 2. Soft Blockage（软阻碍）——注意两家口径不同！

**同一个词，Cadence 和 Synopsys 的定义不一样**，面试或跨工具协作先对口径：

| 工具 | Soft 的含义 | 直观理解 |
|------|------------|----------|
| **Innovus（Cadence）** | 区域内**只允许摆 buffer / inverter**，其他 std cell 禁摆 | "这片留给插 buffer 用" |
| **ICC / ICC2 / DC（Synopsys）** | **初次摆放阶段禁摆**，legalize / 优化阶段允许把 cell 放进来 | "初摆别用，优化真需要可以放" |

```tcl
# Innovus：soft 区域内只许 INV/BUF
createPlaceBlockage -type soft -box {x1 y1 x2 y2}

# ICC2：初摆禁、优化可放
create_placement_blockage -type soft -area {x1 y1 x2 y2}
```

**本项目（Innovus）按"只许 INV/BUF"理解。** 想达到 Synopsys 那种"软引导"效果，用 partial 更接近。

什么时候用 soft（Innovus 口径）：长线需要插 buffer 的位置、CTS buffer 走廊，怕被普通逻辑 cell 占掉——soft 保证这片地永远留给 buffer。

> 部分工具/版本还有 **macro_only** 等扩展类型（只许摆 macro、挡 std cell），遇到再查手册，经典三分类记牢即可。

---

## 3. Partial Blockage（部分阻碍）

不禁止摆放，但给区域的 **placement density 设上限**：`-density 30` = 这片最多摆满 30%。

三种里最"讲道理"：不是不许来，是别太挤。典型场景：

- 试摆后某区域 congestion 偏高 → partial 压密度，把 cell 往外推
- macro pin 边上的窄通道，怕 cell 堵住 pin access
- 给后期 ECO 留插 cell 的空间（别让初期摆满）

```tcl
# Innovus
createPlaceBlockage -type partial -density 30 -box {x1 y1 x2 y2}

# ICC2
create_placement_blockage -type partial -density 30 -area {x1 y1 x2 y2}
```

---

## 4. Halo（保护圈）

**Halo 不是画在 die 上的独立对象，而是贴在 macro / instance 上的间隔要求（keepout margin）**——macro 挪到哪，禁区跟到哪。这是它和前三种最本质的区别：**blockage 是"地"的属性，halo 是"物"的属性。**

作用：

- **保证 macro pin 有出线通道**：macro 边上贴满 std cell 的话，pin 附近绕线资源和 pin access 立刻爆
- **隔离**：不同电压域之间、数字与模拟之间留隔离带
- 避免 std cell 挤在 macro 边缘造成局部 congestion 热点

```tcl
# Innovus：四边各留 8μm，左 下 右 上（可不对称，如 {10 8 10 8}）
addHaloToBlock {8 8 8 8} -allBlock

# DC / ICC 对应 set_keepout_margin
```

各边可以不等宽：pin 多的一侧、要出线的一侧留宽些，背面留窄些，省面积。

尺寸权衡（两边都疼）：

- **太小** → macro 周边 congest、pin escape 困难
- **太大** → 面积浪费、周围 utilization 被动升高，**congestion 转移到 halo 边界外**

---

## 5. 三个容易混的点

1. **Placement blockage ≠ routing blockage**。这四个只管"cell 摆不摆"，不挡绕线。挡某层金属绕线的是 routing blockage（Innovus `createRouteBlk`）。技巧：试摆评估时把未来 stripe 位置画成 routing blockage，逼近平真实拥塞。

2. **Halo 太大是双刃剑**。halo 越大 pin access 越好，但这片面积全浪费，congestion 会转移到 halo 边界外——这就是「Halo 太大 / channel 太窄 → congestion 爆」的机制。

3. **Hard 连 buffer 都挡**。如果挡的区域正好在长线需要插 buffer 的位置，会逼 net 绕远、伤 timing。要禁普通 cell 但留 buffer 空间，用 soft（Innovus）；要软性限流，用 partial。

---

## 6. 核心区别：Blockage 与 Halo 的生命周期

| | Placement Blockage | Halo |
|--|-------------------|------|
| 作用 | 禁摆 / 限摆 / 控密度 | 等同 hard：周边不放 cell |
| 绑定 | **固定坐标区域** | 绑定到某个 **macro instance** |
| 移动 | macro 移动，blockage **不跟着走** | macro 移动，halo **跟着走** |
| 典型场景 | 通道、预留区、密度控制 | Memory / IP 四周留走线空间 |

---

## 面试一句话

> **Halo = 跟 macro 走的 hard 禁摆带；Blockage = 固定坐标上的摆放约束**——hard 全禁、soft 在 Innovus 里只许 buffer/inverter（Synopsys 是初摆禁优化放）、partial 按 density 限量。

---

## 相关笔记

- [Placement Blockage 和 Halo（旧笔记）](../2026_07_16/placement-blockage-and-halo.md)
- [Floorplan 要做哪些事情](./floorplan-tasks.md)（§5.4 addHaloToBlock）
- [Floorplan 好坏为何靠 Placement 检验？](./floorplan-check-via-placement.md)
- [Innovus 怎么摆 Macro / IP / Memory](./innovus-macro-ip-memory-placement.md)

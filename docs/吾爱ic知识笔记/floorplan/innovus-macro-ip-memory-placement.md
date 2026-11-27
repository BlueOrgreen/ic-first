# Floorplan：Innovus 里怎么摆 Macro / IP / Memory

> 日期：2026-07-21  
> 来源：学习问答整理

---

## 问题

Floorplan 阶段摆放 Macro、IP、Memory，在 Innovus 里怎么操作？

---

## 解答

在 Innovus 里，**Memory / Hard IP / PLL** 一般都属于 **Macro（`cell.subClass = block`）**。Floorplan 阶段先摆定并锁死，再给标准单元留空。

常用三种方式：**GUI 拖摆、Tcl 定点、脚本相对摆放**。

一句话：

> **大块先摆 → pin 朝向对 → `place_status fixed` → 再加 Halo**；关键 Memory/IP 不靠自动 placer 随便漂。

---

## 0. 前置条件

1. 已 `init_design` / 读入 netlist + LEF（含 Macro LEF）  
2. 已定 Die / Core：`floorPlan` / Specify Floorplan  
3. Macro 实例已在网表里，坐标常是 **未摆或堆在原点**

先找出所有 Macro：

```tcl
select_obj [dbGet top.insts.cell.subClass block -p2]
# 或只看名字
dbGet [dbGet top.insts.cell.subClass block -p2].name
```

相关：[命令集合 · 选中 Block 并写出 DEF](../../命令集合/select-block-defout-selected.md)

---

## 1. GUI 操作（上手最快）

| 步骤 | 做什么 |
|------|--------|
| 1 | 打开 **Floorplan** 视图 |
| 2 | 选中 Macro（点选，或用上面的 `select_obj`） |
| 3 | **Move / 拖拽** 到目标位置；注意 **pin 朝向**（朝向逻辑区或 IO） |
| 4 | 需要时改 **Orientation**（R0 / R90 / R180 / MX / MY…） |
| 5 | 摆完设为 **Fixed**（禁止后续 placer 乱动） |
| 6 | 周围加 **Halo / Placement Blockage** |

口诀：**大块先摆 → pin 朝向对 → Fixed → 再 Halo。**

---

## 2. Tcl：按坐标摆放（可复现、可进脚本）

```tcl
# placeInstance <实例名> <x> <y> <朝向>
placeInstance u_sram0  100.0  200.0  R0
placeInstance u_pll    500.0  200.0  R90

# 摆完锁死（Floorplan 阶段推荐）
dbSet [dbGet top.insts.name u_sram0 -p].place_status fixed
# 或对当前选中批量：
dbSet selected.place_status fixed
```

朝向常见：`R0` `R90` `R180` `R270` `MX` `MY` `MX90` `MY90`（以手册/库为准）。

也可改 box（部分流程用）：

```tcl
setObjFPlanBox Instance u_sram0 100.0 200.0 300.0 400.0
```

（`llx lly urx ury`；是否 snap 到 manufacturing grid 按项目规范。）

---

## 3. 相对摆放 / 成组（Memory 阵列常用）

多块 SRAM 常「贴边、成列、留通道」：

```tcl
# 相对已有 instance / 边界摆（语法随版本略有差异，以 help 为准）
relativeFloorplan -ref_obj u_sram0 -obj u_sram1 -dir R -gap 5
```

原则：

| 原则 | 原因 |
|------|------|
| **Pin 朝向逻辑 / 总线** | 缩短关键数据路径 |
| **Macro 之间留 channel** | 给 route / 电源留走廊 |
| **避免摆成「墙」** | 不要堵死东西向或南北向主通道 |
| **对称 / 成对** | 双 port 或成组 SRAM 常均衡线长 |

摆放原则总览见：[Macro 的定义](../2026_07_16/macro-definition.md)

---

## 4. Halo（摆完几乎必做）

```tcl
# 选中 Macro 后加 place halo（命令名随版本：createPlaceHalo / create_place_halo）
createPlaceHalo -insts [dbGet top.insts.cell.subClass block -p2] \
  -halo_deltas {2 2 2 2}   ;# 左下右上，单位 μm，按项目定

# 或 createPlaceBlockage 在 macro 周围画禁摆区
```

Halo = 禁止 std cell 贴太近，留给 Macro pin 出线。详见 [Placement Blockage 和 Halo](../2026_07_16/placement-blockage-and-halo.md)。

---

## 5. 自动摆 Macro（辅助，不是替代规划）

Innovus 有 **Concurrent Macro Placement / mixed place**（术语 CMP）：可同时试摆 macro + std cell。

| 适合 | 不适合 |
|------|--------|
| Macro 多、要快速初稿 | 关键 Memory / PLL 仍常要人工定点 + Fixed |

实务：**关键 IP/Memory 手工或脚本定点；其余可自动再微调。**

---

## 6. 推荐操作顺序

```
specifyFloorplan / floorPlan（定 die、core）
    ↓
选中 Macro（select_obj … subClass block）
    ↓
GUI 拖 或 placeInstance 定点 + 设朝向
    ↓
place_status → fixed
    ↓
createPlaceHalo / blockage，留通道
    ↓
（可选）defOut -selected macros.def 备份 Macro 位置
    ↓
再做 IO / Powerplan → placeDesign
```

备份选中 Macro：

```tcl
select_obj [dbGet top.insts.cell.subClass block -p2]
defOut -selected macros.def
```

---

## 7. Memory / IP / Macro：操作上有区别吗？

| 称呼 | Innovus 里通常 | 操作差异 |
|------|----------------|----------|
| **Memory（SRAM 等）** | Macro / block | 命令相同；常成组、注意总线方向 |
| **Hard IP / PLL** | Macro / block | 命令相同；另注意模拟电源、隔离 |
| **Soft IP / 子模块** | 可能是 hierarchical block | 顶层已切好时，边界 pin 常已定 |

**摆放命令层面基本一样**；差别在约束（电源、噪声、pin 朝向、通道），不在「点哪个菜单」。

层次化边界 pin 见：[「pin 摆好和形状是顶层切好的」](./top-cut-pin-placement-shape.md)

---

## 8. 面试一句话

> Floorplan 先用 GUI 或 `placeInstance` 把 Macro/Memory/IP 摆到坐标并设朝向，`place_status fixed` 锁死，再加 Halo；std cell 由后续 `placeDesign` 填空隙。关键大块不靠自动 placer 随便漂。

---

## 延伸阅读

- [Floorplan 要做哪些事情](./floorplan-tasks.md)
- [Macro 的定义](../2026_07_16/macro-definition.md)
- [Placement Blockage 和 Halo](../2026_07_16/placement-blockage-and-halo.md)
- [命令集合 · 选中 Block 并写出 DEF](../../命令集合/select-block-defout-selected.md)
- [16 - Floorplan 入门](../../16-floorplan-入门.md)
- [51 - 后端术语速查 · CMP](../../51-backend-glossary-入门.md)

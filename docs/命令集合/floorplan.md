# Floorplan 脚本：`02_create_floorplan`（两张图）

> 日期：2026-09-10  
> 来源：截图识别整理（picture-tcl）+ 解析  
> 阶段：init_design 之后 → Floorplan（进 Placement 前）  
> 设计：`cortexa7core`  
> 工具：Cadence Innovus

---

## 截图

**图 1：** restore → setDontUse → floorPlan / defIn / halo → endcap 变量

![Floorplan 脚本 前半](./images/floorplan-script-part1.png)

**图 2：** addEndCap → WellTap → verify → saveDesign

![Floorplan 脚本 后半](./images/floorplan-script-part2.png)

---

## 完整脚本（两图合并）

```tcl
setMultiCpuUsage -localCpu 2
restoreDesign ../save/init_design.enc.dat cortexa7core

#===== setDontUse =====
#setDontUse [dbget head.libCells.name *] false
set dontuse_cell [list \
DEL* \
BHD* \
CK* \
DCCK* \
*D24BWP* \
*D20BWP* \
*D0BWP* \
G* \
INVD21* \
]

foreach cell $dontuse_cell {
  foreach libraryname [dbget head.libCells.name $cell] {
    echo "setDontUse $libraryname true"
    setDontUse $libraryname true
  }
}

#===== Floorplan =====
floorPlan -site core -s 700 840 1 1 1 1
defIn ../input/floorplan_macro.def
addHaloToBlock {2 2 2 2} -allBlock

#===== EndCap =====
set endcap_right "BOUNDARY_LEFTBWP40P140"
set endcap_left "BOUNDARY_RIGHTBWP40P140"
set endcap_top "BOUNDARY_LEFTBWP40P140 FILL2BWP40P140"
set endcap_bottom "BOUNDARY_LEFTBWP40P140 FILL2BWP40P140"

setEndCapMode -reset
setEndCapMode \
  -rightEdge $endcap_right \
  -leftEdge $endcap_left \
  -topEdge $endcap_top \
  -bottomEdge $endcap_bottom \
  -prefix ENDCAP \
  -boundary_tap true
addEndCap

set_well_tap_mode \
  -rule 30 \
  -bottom_tap_cell TAPCELLBWP40P140 \
  -top_tap_cell TAPCELLBWP40P140
addWellTap -cell TAPCELLBWP40P140 -cellInterval 60 -prefix WELLTAP

verifyWellTap \
  -cell TAPCELLBWP40P140 \
  -rule 30 \
  -wellCutCell {BOUNDARY_LEFTBWP40P140 BOUNDARY_RIGHTBWP40P140 FILL2BWP40P140} \
  -report WellTapCheck.rpt

saveDesign ../save/floorplan.enc

set rundate [clock format [clock seconds] -format %Y_%m_%d_%I:%M_%p]
echo "END : 02_create_floorplan $rundate" >> ../report/runtime.log
close
```

> 注记：`foreach` / `setEndCapMode` 选项顺序按截图整理；`endcap_right`/`left` 与 BOUNDARY_LEFT/RIGHT 对应按图中字面。

---

## 脚本分段一览

| 段 | 做什么 |
|----|--------|
| `restoreDesign` | 从 `init_design` 恢复 |
| `setDontUse` | 禁用 DEL/时钟类/过大过小驱动等 cell |
| `floorPlan` + `defIn` + `addHaloToBlock` | 定 core、读入 macro DEF、给所有 block 加 halo |
| EndCap 变量 + `setEndCapMode` + `addEndCap` | 行端 / 边界 endcap |
| **`set_well_tap_mode` + `addWellTap` + `verifyWellTap`** | **加 WellTap 并检查**（下文详解） |
| `saveDesign` + log | 存 `floorplan.enc`，记 runtime |

---

## 脚本里如何加 WellTap

WellTap（well tap / tapcell）用来把 **N-well 接到 VDD、P-sub/P-well 接到 VSS**，防止 latch-up，并满足 foundry 对 tap 最大间距的规则。本脚本分 **三步：设规则 → 插入 → 验证**。

### 步骤 1：`set_well_tap_mode`（定规矩）

```
set_well_tap_mode \
  -rule 30 \
  -bottom_tap_cell TAPCELLBWP40P140 \
  -top_tap_cell TAPCELLBWP40P140
```

| 选项 | 本例 | 含义 |
|------|------|------|
| **`-rule 30`** | 30 | 间距规则：tap 相关最大距离约 **30**（单位多为 μm，以工艺/库为准）——验证时也按此 rule 查 |
| **`-bottom_tap_cell`** | `TAPCELLBWP40P140` | 靠下（如 FS 行）用的 tap 型号 |
| **`-top_tap_cell`** | 同上 | 靠上（如 N 行）用的 tap 型号 |

这里只是 **配置模式**，还没有往版图里插 cell。

### 步骤 2：`addWellTap`（真正插入）

```
addWellTap -cell TAPCELLBWP40P140 -cellInterval 60 -prefix WELLTAP
```

| 选项 | 本例 | 含义 |
|------|------|------|
| **`-cell`** | `TAPCELLBWP40P140` | 插入的 tap 库单元 |
| **`-cellInterval 60`** | 60 | 沿 row **每隔约 60** 插一颗（插入步长） |
| **`-prefix WELLTAP`** | WELLTAP | 实例名前缀，方便识别 / select |

**直觉：**

```
core 里各 std cell row
  │
  ├─ WELLTAP ──(≈60)── WELLTAP ──(≈60)── WELLTAP …
  │
满足 foundry：任意逻辑管附近不太远就要有 tap
```

**`cellInterval 60` 与 `rule 30` 的关系（怎么理解）：**

- **rule 30**：DRC/验证口径——「tap 覆盖距离不能超过 30」一类约束。
- **cellInterval 60**：插入时相邻 tap 中心距约 60；若从中间往两边算，半距约 30，常用来 **对齐 rule 30**（具体以库手册为准，不同 flow 可能 interval=2×rule）。
- 本脚本：**插的时候用 60 铺点，查的时候用 rule 30 验收**。

顺序上：**先 `addEndCap`，再 `addWellTap`**——边界 endcap / boundary 先占位，tap 在剩余 row 空位里按间隔铺。

### 步骤 3：`verifyWellTap`（验收）

```
verifyWellTap \
  -cell TAPCELLBWP40P140 \
  -rule 30 \
  -wellCutCell {BOUNDARY_LEFTBWP40P140 BOUNDARY_RIGHTBWP40P140 FILL2BWP40P140} \
  -report WellTapCheck.rpt
```

| 选项 | 含义 |
|------|------|
| `-cell` | 按哪种 tap 去查 |
| `-rule 30` | 按 30 的规则检查是否超距 |
| **`-wellCutCell {…}`** | 哪些 cell 会 **切断 well 连续性**（如 BOUNDARY_LEFT/RIGHT、FILL2）；验证时要把它们当「well 断点」考虑，避免误判 |
| `-report WellTapCheck.rpt` | 写出检查报告 |

不过 → 看 rpt，补 tap / 调 interval / 查 endcap 是否把 well 切乱。

### WellTap 流程小结

```
set_well_tap_mode（rule 30 + top/bottom 用哪颗 tap）
        ↓
addWellTap（TAPCELL…，间隔 60，前缀 WELLTAP）
        ↓
verifyWellTap（rule 30 + wellCutCell + 出 rpt）
        ↓
saveDesign floorplan.enc
```

一句话：

> **先设 tap 规则与型号 → `addWellTap` 按间隔插入 → `verifyWellTap` 按 rule/wellCut 验收。**

---

## 相关笔记

- [Floorplan 要做哪些事情](../吾爱ic知识笔记/floorplan/floorplan-tasks.md)
- [Tapcell 与 Latch-up](../吾爱ic知识笔记/2026_07_19/tapcell-latchup.md)
- [Halo / Blockage](../吾爱ic知识笔记/floorplan/blockage-types-and-halo.md)
- [Floorplan 经 Placement 自检](../吾爱ic知识笔记/floorplan/floorplan-check-via-placement.md)
- [setDontUse（Floorplan 前）](../吾爱ic知识笔记/floorplan/setDontUse-before-floorplan.md)

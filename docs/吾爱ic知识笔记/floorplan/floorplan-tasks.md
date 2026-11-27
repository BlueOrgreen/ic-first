# Floorplan 要做哪些事情

> 日期：2026-07-16  
> 来源：学习问答整理

---

## 问题

Floorplan 要做哪些事情？

---

## 解答

**Floorplan（布局规划）** 是 P&R 的第一步：在摆标准单元之前，先定芯片的**物理骨架**。定错后面很难救。

```
综合网表（只有逻辑连接，没有坐标）
        ↓
   Floorplan  ← 定骨架（面积、macro、IO、约束）
        ↓
   Powerplan  ← 建电源网（ring/stripe/mesh）
        ↓
   Placement → CTS → Routing
```

**和 Powerplan 的边界：** 正式流程里 **Floorplan 和 Powerplan 是相邻两步**（见 04 - 后端流程）。Ring / Stripe / Mesh 属于 **Powerplan**；Floorplan 只定「骨架」，不建完整供电网络。实务上两步常紧挨着、甚至迭代几轮，但概念上要分开。

---

## 1. Floorplan 主要要做的事

按常见实操顺序：

| 步骤 | 做什么 | 一句话 |
|------|--------|--------|
| 1 | **Die / Core 尺寸** | 芯片多大、标准单元区多大（含 utilization） |
| 2 | **Core2Die / Core2IO 边距** | core 相对 die、相对 IO 留多少边 |
| 3 | **Macro / Memory / IP 摆放** | SRAM、PLL 等大块放哪、pin 朝哪 |
| 4 | **Halo / Blockage / 通道** | 禁摆区、走线走廊、密度控制 |
| 5 | **IO Port 摆放** | 信号从芯片边缘哪边进出 |
| 6 | **Endcap / Tapcell** | 防 latch-up、row/macro 边界封口 |

培训笔记 Floorplan 清单（§3）：

1. 模块 / 芯片尺寸定义  
2. Core2Die / Core2IO  
3. Memory / IP 摆放  
4. Halo / Placement Blockage / Routing Blockage  
5. IO Port 摆放  
6. Endcap / Tapcell 添加  

> **注意：** 培训 PPT 把 Floorplan 和 Powerplan 分成两章（§3 / §4）。**Ring / Stripe / Mesh 在 Powerplan 做**，不在 Floorplan 任务清单里。

### 吾爱IC总结回答（记住这个即可）：

`Floorplan` 主要做一下事情

1. 指定 芯片/模块的尺寸大小
2. 摆放 Macro / io port
3. 添加 Halo / Placement Blockage / Routing Blockage
4. 添加 EndCap / Tap Cell
4. 添加 power switch cell

---

## 2. Floorplan 与 Powerplan 怎么衔接

```
Floorplan（定骨架）
    → 摆 Macro（定通道）
    → 分配 IO
    → Powerplan（建 Ring / Stripe / Mesh）  ← 独立一步
    → 反查 Die Size（电源占金属、macro 占面积 → 不够就加大或调利用率）
```

| 阶段 | 任务 | 一句话 | 类比 |
|------|------|--------|------|
| **Floorplan** | Die Size | 芯片多大 | 城市边界 |
| **Floorplan** | Core Area | 标准单元能摆的区域 | 住宅区 |
| **Floorplan** | Macro Placement | SRAM、PLL 等大块 IP 放哪 | 大型建筑 |
| **Floorplan** | IO Position | 信号 pin 从芯片边缘哪出去 | 城市出入口 |
| **Powerplan** | Ring / Stripe / Mesh | VDD/VSS 怎么供电 | 电网 |
| **Floorplan** | Others | 通道、blockage、利用率等 | 道路与禁区规划 |

口诀：**先定有多大 → 大块放哪 → 信号从哪进出 →（Powerplan）电怎么送到每个 cell**；Floorplan 与 Powerplan 通常要迭代 2–3 轮。

联动关系：

| 联动 | 说明 |
|------|------|
| **Macro → Die Size** | macro 越大，core 可用面积越小，die 可能要加大 |
| **Macro → IO** | SRAM 读数据口应靠近接 DDR/总线的 IO 侧 |
| **IO → Die Size** | IO ring 占边缘一圈，pad 越多 die perimeter 越长 |
| **Power Mesh → 布线** | Powerplan 的 stripe 越密，高层金属被占越多 → 信号 route 拥塞 |
| **Die Size → 全部** | die 太小则 macro、电源、IO 全挤在一起 |

---

## 3. 还会顺带考虑的

- **Routing Channel**：macro 之间主动留走廊  
- **早期时钟规划**：预留 clock trunk，别让 macro 挡住主时钟走向  
- **Region / Fence / Guide**：引导模块内 cell 聚在指定区域  
- **多电源域**（进阶）：voltage island、level shifter 区域  

Powerplan 是 Floorplan 之后的**独立一步**，但实务上两步绑得很紧：macro/IO 定好后马上建电源网，且 stripe 密度会反过来影响 die 面积和布线拥塞，所以常一起迭代。

---

## 4. 面试一句话

> **Floorplan** 确定 die size、macro 摆放、IO 分配、halo/blockage、tap/endcap。  
> **Powerplan**（紧接其后）建 ring/stripe/mesh，保证供上电、供足电。  
> 两步定的是物理骨架和供电网络，直接影响后续 congestion、时序和 IR Drop。

**为什么最重要：** 后面 Placement、CTS、Route 都在这个框里做。Macro 挡路、电源太弱、die 太小等问题，后期很难靠局部优化救回来。

---

## 5. 执行

#### 5.1 定义芯片/模块的尺寸大小

用 Innovus `floorPlan` 定 **Die / Core** 并按 SITE 生成 std cell **Row**。命令名大小写敏感，写作 **`floorPlan`**。

常见写法（按 Die 尺寸）：

```tcl
floorPlan -site core -d 800 709 1 1 1 1
#          │     │    │  │   │  └─┴─┴─┴─ Core2Die：左 下 右 上
#          │     │    │  │   └─ Die 高度
#          │     │    │  └─ Die 宽度
#          │     │    └─ -d：按 Die 尺寸指定
#          │     └─ SITE 名（来自 Tech LEF，可用 dbGet head.sites.name 确认）
#          └─ 按该 site 建 row
```

| 参数 | 含义 |
|------|------|
| `-site core` | 用名为 `core` 的 SITE 生成 Row（高/宽对齐由 LEF 定义） |
| `-d 800 709` | **Die** 宽 × 高（单位通常 μm） |
| `1 1 1 1` | Core 相对 Die 的边距：左 / 下 / 右 / 上 |

结果示意：Die ≈ `800 × 709`；Core 宽 ≈ `800−1−1=798`，高 ≈ `709−1−1=707`。四周空隙常留给 IO / power ring。

**三种尺寸模式（必须带其中一个开关，不能把数字直接跟在 `-site` 后面）：**

| 开关 | 写法示例 | 含义 |
|------|----------|------|
| **`-d`** | `floorPlan -site core -d 800 709 1 1 1 1` | 指定 **Die** 宽高 + 四边距 |
| **`-s`** | `floorPlan -site core -s 800 709 1 1 1 1` | 指定 **Core** 宽高 + 四边距（Die = Core + 边距） |
| **`-r`** | `floorPlan -site core -r 0.8 0.7 10 10 10 10` | 按 **长宽比 + 利用率** 反推面积（教程更常见） |

```tcl
# 易错：缺少 -d/-s/-r，语法不完整
# floorPlan -site core 800 709 1 1 1 1

# 报错时先查 SITE 名是否存在、是否已 init_design
dbGet head.sites.name
```

#### 5.2 Floorplan setting 之前：setDontUse

在定 die/core 等 Floorplan setting 之前，先对延迟单元、时钟单元、极端驱动强度等打 `setDontUse`，避免后续 place/opt 乱用。

详见：[Floorplan setting 前为何要 setDontUse？](./setDontUse-before-floorplan.md)

相关：[37 - Row 与 Site](../../37-row-site-入门.md)

---

#### 5.3 导入已有 Floorplan / Macro：`defIn`

```tcl
defIn ../../input/floorplan/macro.def
```

| 部分 | 说明 |
|------|------|
| **`defIn`** | 读入 **DEF**（Design Exchange Format），把 DEF 里的物理信息写入当前 design DB |
| **`../../input/floorplan/macro.def`** | DEF 文件路径（相对当前工作目录） |

DEF 里通常含：**Die / Core** 边界、**Macro / std cell** 坐标与朝向、**Pin / Net** 连接，有时还有 blockage、row、部分布线。从文件名 `macro.def` 看，多半是 **只含 Macro 摆放** 的 floorplan DEF（常由 `defOut -selected macros.def` 导出）。

**什么时候用：**

1. 已有 floorplan，不想从零 `floorPlan`
2. 复用上一版或他人导出的 macro 位置
3. `init_design` 之后，把 macro 坐标灌进当前设计

典型顺序：

```tcl
init_design
defIn ../../input/floorplan/macro.def   # 导入 macro 位置
# 再 floorPlan / 摆 IO / powerplan ...
```

**注意：**

- 需先 **`init_design`**，且 netlist、LEF 已读入；DEF 里的 cell 名须与网表一致
- 若 DEF 含 die/core，可能覆盖当前 floorplan 设定
- 路径是相对路径，取决于 **source 脚本时的 cwd**

相关：[init_design 输入与输出](./init-design-输入输出.md)、[Innovus 摆 Macro](./innovus-macro-ip-memory-placement.md)

---

#### 5.4 给所有 Macro 加 Halo：`addHaloToBlock`

```tcl
addHaloToBlock {8 8 8 8} -allBlock
#              │         └─ 对 design 中所有 block（Macro）生效
#              └─ 四边 Halo 宽度：左 下 右 上（单位通常 μm）
```

| 部分 | 含义 |
|------|------|
| **`addHaloToBlock`** | 在 Macro（block）四周加 **Halo**：禁止 std cell 贴太近的缓冲区 |
| **`{8 8 8 8}`** | 左 / 下 / 右 / 上各 **8**（μm）；也可写成不对称，如 `{10 8 10 8}` |
| **`-allBlock`** | 对当前设计里 **所有** Macro/block 统一加 Halo（不必先 select） |

**作用：** Macro pin 需要出线通道；Halo 避免 placer 把 std cell 贴到 Macro 边上，减轻局部 congestion。口诀：**摆完 Macro → Fixed → 再加 Halo**。

常见等价/相关写法（版本不同命令名可能不同）：

```tcl
# 只对选中的 Macro
addHaloToBlock {8 8 8 8}

# 或 createPlaceHalo（部分 flow）
createPlaceHalo -insts [dbGet top.insts.cell.subClass block -p2] \
  -haloSize {8 8 8 8}
```

删除 endCap

```tcl
deselectAll
select_obj [dbGet top.insts.name ENDCAP* -p]
editDelete -selected
deselectAll
```

相关：[Placement Blockage 和 Halo](../2026_07_16/placement-blockage-and-halo.md)、[Innovus 摆 Macro](./innovus-macro-ip-memory-placement.md)

---

#### 5.5 添加 IO Port

![添加 IO Port](./images/io-port-placement.png)


#### 5.6 先添加 EndCap 在添加 TapCell



## 延伸阅读

- [16 - Floorplan 入门](../../16-floorplan-入门.md)
- [吾爱 IC 培训笔记（三）§3 Floorplan](../2026_07_13/three-2026-07-13.md)
- [Placement Blockage 和 Halo](../2026_07_16/placement-blockage-and-halo.md)、[Hard/Soft/Partial/Halo 四种约束详解](./blockage-types-and-halo.md)
- [Macro 的定义](../2026_07_16/macro-definition.md)
- [Powerplan 要做哪些事情](./powerplan-tasks.md)
- [Powerplan：Ring / Stripe / Pin / Rail](../2026_07_16/powerplan-ring-stripe-pin-rail.md)
- [「pin 摆好和形状是顶层切好的」含义](./top-cut-pin-placement-shape.md)
- [Innovus 怎么摆 Macro / IP / Memory](./innovus-macro-ip-memory-placement.md)
- [Floorplan setting 前为何要 setDontUse？](./setDontUse-before-floorplan.md)
- [Floorplan 好坏为何靠 Placement 检验？](./floorplan-check-via-placement.md)
- [init_design 输入与输出](./init-design-输入输出.md)
- [Tapcell 与 Latch-up](../2026_07_19/tapcell-latchup.md)

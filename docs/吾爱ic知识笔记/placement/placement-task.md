
# Placement

> 阶段笔记 · 课件 + 实操整理

![Placement 概览：目标与 setPlaceMode](./images/placement-overview-placemode.png)

---

## 大纲（课件）

- 它是什么？
- PlaceMode 设置
- scan chain reorder
- `place_opt_design`
- 结果查看

---

## 它是什么？

**Placement** = 把所有 **标准单元（std cell）** 摆进 **core** 区域，并尽量同时满足：

| 目标 | 说明 |
|------|------|
| 摆进 core | 所有 std cell 落到合法 row / site 上 |
| **时序** | 满足 setup、max_transition 等 |
| **Net length 较短** | 关键连线别拉太长 |
| **Congestion 合理** | 布线拥塞可控（overflow 等） |
| **Cell Density 合理** | 密度别局部过挤（Density Map 无大片红） |

---

## 做什么事情？

1. 设置脚本（OCV derate、**PlaceMode** 等）

2. 做 placement 放置 std cell（`place_opt_design`）

3. 检查 timing / 修复 timing

4. congestion / density 分析（结果查看）

---

## Place 前的设置脚本（课件指令：OCV / Derate / Uncertainty）

「做什么事情」第 1 步 **设置脚本** 分两半：先设**时序分析环境**（本节，课件脚本第 9–20 行），再设 **PlaceMode**（下一节），设完才跑 `place_opt_design`。

![设置脚本：OCV Analysis 与 Timing Derate](./images/placement-setup-ocv-derate.png)

### OCV Analysis（第 9–11 行）

```tcl
# OCV Analysis
setAnalysisMode -analysisType onChipVariation -cppr both
setDelayCalMode -siAware true
```

| 选项 | 含义 |
|------|------|
| `-analysisType onChipVariation` | 时序分析切到 **OCV（On-Chip Variation）** 模式：同一颗芯片上不同位置的实际工艺有偏差，delay 按 **early（偏快）/ late（偏慢）** 两套系数分别算，把这片内偏差盖住 |
| `-cppr both` | **CPPR**（Clock Path Pessimism Removal）：launch / capture 走的**公共时钟路径段**，OCV 下一边按早、一边按晚，重复扣了悲观；CPPR 把这段扣回来（both = rise / fall 都处理） |
| `setDelayCalMode -siAware true` | delay 计算打开 **SI（串扰）** 感知 |

### Timing Derate（第 13–17 行）

```tcl
# Timing Derate
set_analysis_view -setup {cortexa7core_view_cmax} -hold {cortexa7core_view_cmax}
set_timing_derate -delay_corner {cortexa7core_corner_cmax} -early 0.952 -late 1.048 -clock
set_timing_derate -delay_corner {cortexa7core_corner_cmax} -late 1.081 -data
set_timing_derate -delay_corner {cortexa7core_corner_cmin} -early 1 -late 1.151 -clock
```

| 选项 | 含义 |
|------|------|
| `set_analysis_view -setup/-hold {view}` | 指定 **setup / hold 检查各用哪个 analysis view**（view = delay corner + constraint mode 的组合）；图中两个都指 `cmax` view（按图转录；也有项目 hold 指 cmin view，跟签核策略走） |
| `-delay_corner {corner}` | 这条 derate 挂在哪个 **delay corner** 上（cmax = 慢角，cmin = 快角） |
| `-early` / `-late` | delay 乘的系数：early 管偏快路径（hold 侧），late 管偏慢路径（setup 侧）——**OCV 偏差的大小就是由这些系数体现的** |
| `-clock` / `-data` | 只作用于**时钟路径** / **数据路径** |

三行 derate 的读法（数值是课件示例，不同项目不一样，不用背）：

| 行 | corner | 对象 | early / late | 用意 |
|----|--------|------|--------------|------|
| 15 | cmax | clock | 0.952 / 1.048 | 慢角下时钟路径的上下界（约 ±5%） |
| 16 | cmax | data | late 1.081 | setup 检查：数据路径再放余量 |
| 17 | cmin | clock | 1 / 1.151 | 快角下时钟路径的 derate |

### Constraint Mode / Uncertainty（第 19–20 行）

```tcl
set_interactive_constraint_modes [all_constraint_modes -active]
set_clock_uncertainty -setup 0.180 [get_clocks CLKIN]
```

| 命令 | 含义 |
|------|------|
| `set_interactive_constraint_modes [all_constraint_modes -active]` | 把后续约束命令的作用对象切到**所有激活的 constraint mode**（MMMC 多模式场景，不切的话命令只落在一个 mode 上） |
| `set_clock_uncertainty -setup 0.180 [get_clocks CLKIN]` | 给 `CLKIN` 加 **0.180 ns 的 setup uncertainty**：预留给 skew + jitter 的 margin。**PreCTS 时钟树还没建，这笔 margin 开得大；CTS 后一般会换小** |

> 本节（分析环境）＋ 下一节（`setPlaceMode`）合起来，才是第 1 步「设置脚本」的完整输入。

---

## PlaceMode 设置（课件指令）

摆放前用 `setPlaceMode` 配策略，再跑 `place_opt_design`。

### Scan chain

```tcl
setPlaceMode -place_global_reorder_scan false -place_global_ignore_scan true
```

| 选项 | 含义 |
|------|------|
| `-place_global_reorder_scan false` | **不做** global 阶段的 scan chain 重排 |
| `-place_global_ignore_scan true` | placement 时 **先忽略** scan 连线影响（按功能/时序为主来摆） |

对应大纲里的 **scan chain reorder**：这里显式关掉 reorder、并 ignore scan。

### Congestion effort

```tcl
setPlaceMode -congEffort high
# 可选：low / medium / high
```

| 取值 | 含义 |
|------|------|
| `low` / `medium` / **`high`** | 工具为缓解拥塞投入的力度；课件强调用 **high** |

### Density 均匀

```tcl
setPlaceMode -place_global_uniform_density true
```

让 global placement 更追求 **密度均匀**，减少局部过密热点。

### 典型顺序

```
setPlaceMode（scan / congEffort / uniform_density …）
        ↓
place_opt_design
        ↓
结果查看：timing + congestion + density
```

---

## Placement 之后会看 input_floating

![place 后检查 input floating（Innovus 终端截图）](./images/check-input-floating.png)

/home_new/top_data/scripts/check_input_floating.tcl

```tcl
innovus 67> source /home_new/top_data/scripts/check_input_floating.tcl
innovus 68> tproc_check_input_floating input_floating.rpt
```

【回显】`Check 100000 pins ... ...`

---

## Placement 之后看报告

`place_opt_design` / timing 优化结束后，先看工具打出来的 **`optDesign Final Summary`**（placement timing 优化结束后的 report）：

![optDesign Final Summary：timing / DRV / density / overflow](./images/optdesign-final-summary.png)

### 报告里看什么

| 区块 | 本例 / 含义 |
|------|-------------|
| **标题** | `optDesign Final Summary` = placement timing 优化结束后的汇总 |
| **Setup view** | `Setup views included: dtmf_view_setup` → 本次 setup 用的 analysis view |
| **Timing report** | Setup 表：WNS / TNS / Violating Paths（按 all、reg2reg、default…） |
| **DRV** | max_cap / max_tran / max_fanout / max_length 的 Real 违例 |
| **Density** | 整体 density 值（本例 **49.748%**） |
| **Routing Overflow** | overflow 大小（本例 **0.01% H**、**0.00% V**） |

### 本例数字速读

| 项 | 数值 | 怎么看 |
|----|------|--------|
| Setup WNS (all) | **+0.031 ns** | 正 slack，setup 已满足 |
| TNS / Violating Paths | **0** | 无 setup 违例 |
| max_cap / max_tran / max_length | Real = **0** | 这类 DRV 干净 |
| max_fanout | Real **135**，Worst Vio **-56** | 仍有 fanout 问题，后续可再 opt / 插 buffer |
| Density | **49.748%** | 整体密度适中 |
| Overflow | **0.01% H / 0.00% V** | ≪ 1%，拥塞健康 |

> **Placement 之后看报告：** 一眼扫 **setup 是否收敛 → DRV 还剩什么 → density / overflow 是否可接受。**

相关：[Summary：DRV / Density / Overflow](../2026_07_16/summary-report-drv-density-overflow.md)

09.04 做完 placement 后的本次数值：[Placement 后 timeDesign -preCTS（2026-09-04）](./placement-timedesign-prects-0904.md)

---

## 3. 检查 timing / 修复 timing

### 3.1 检查内容（Setup 汇总）

Placement 后跑 PreCTS 时序，先看 **Setup mode** 汇总表（按 path group 拆开）：

![Setup 时序汇总：WNS / TNS / Violating Paths](./images/prects-timing-summary.png)

| 指标 | 含义 |
|------|------|
| **WNS** | Worst Negative Slack，最差那条 path 的 slack；负 = 违例 |
| **TNS** | Total Negative Slack，所有违例 path 的负 slack 之和；反映问题总量 |
| **Violating Paths** | setup 违例条数 |
| **All Paths** | 该 group 总 path 数 |

常见 path group：

| Group | 含义 |
|-------|------|
| `reg2reg` | 寄存器 → 寄存器 |
| `in2reg` | 输入 port → 寄存器 |
| `reg2out` | 寄存器 → 输出 port |
| `mem2reg` / `reg2mem` | 与 memory 相关 |
| `reg2cg` | 寄存器 → 时钟门控 |

本例（Setup）要点：

| Group | WNS (ns) | TNS (ns) | Violating Paths |
|-------|----------|----------|-----------------|
| **all** | -0.122 | -8.784 | 519 |
| **reg2reg** | -0.012 | -0.531 | 316 |
| **in2reg** | **-0.122** | **-8.258** | 203 |
| reg2out | 0.000 | 0.000 | 1 |
| mem2reg | -0.001 | -0.002 | 3 |

**判读（PreCTS 经验阈值：WNS 在 −100ps / −0.1ns 以内一般可接受）：**

| Group | WNS | 相对 −100ps | 怎么看 |
|-------|-----|-------------|--------|
| **reg2reg** | −0.012ns（约 −12ps） | 远小于 100ps | 违例条数虽多（316），但很浅，通常可接受 / 后续易修 |
| **in2reg** | −0.122ns（约 −122ps） | 略超 100ps | 拖住整体 all 的 WNS（−0.122）和大部分 TNS（−8.258） |
| **all** | −0.122ns | 略超阈值 | setup 尚未完全按 −100ps 标准干净，主因在 `in2reg` |

→ 一句话：整体 setup 还差一点；**`reg2reg` 可先放**（WNS 很小），优先盯 **`in2reg`**（最差 WNS + 最大 TNS）。

### 3.2 如何检查（指令）

```tcl
# Placement 后 PreCTS 时序 + DRV + slack 报告
timeDesign -preCTS -idealClock -pathReports -drvReports -slackReports \
  -numPaths 50 -prefix preCTS -outDir ../report
```

| 选项 | 作用 |
|------|------|
| `-preCTS` | CTS 前阶段 |
| `-idealClock` | 理想时钟（尚未建树） |
| `-pathReports` / `-slackReports` / `-drvReports` | path / slack / DRV 报告 |
| `-numPaths 50` | 每类报告最差 50 条 |
| `-outDir ../report` | 报告目录 |

也可再细看某一 group（例如最差 5 条）：

```tcl
report_timing -path_group in2reg -max_paths 5
report_timing -path_group reg2reg -max_paths 5
```

#### 版图高亮某条 path（两点之间）

`report_timing` **alone 只出文字报告，不会在版图高亮**。要从 launch `Q` 到 capture `D` 画线路径，需要：写出 machine-readable 文件 → 载入 → `highlight_timing_report`。

```tcl
# 1) 出 machine-readable 报告并写入文件
report_timing \
  -from u_cortexa7noram/u_ca7biu/u_write_arbiter/wbuf_slot_bls_reg_3__6_/Q \
  -to   u_cortexa7noram/u_ca7biu/u_write_arbiter/wbuf_drain_256bit_reg/D \
  -machine_readable > 0728

# 2) 载入
load_timing_debug_report 0728

# 3) 高亮第 1 条 path
highlight_timing_report -path 1

# 4) 可选：缩放到高亮
win
```

| 步骤 | 作用 |
|------|------|
| `report_timing … -machine_readable > 0728` | 算两点间 path，写成 debug 文件 |
| `load_timing_debug_report 0728` | 读进 GUI |
| `highlight_timing_report -path 1` | **版图高亮**该 path |
| `win` | 视图 fit 到当前高亮 |

换别的 path 时只改 `-from` / `-to`（pin 名以网表为准）。命令集合全文：[placement-command · path 高亮](../../命令集合/placement-command.md)。

相关：[timeDesign -preCTS](../../命令集合/timedesign-prects.md)

### 3.3 如何分析 / 修复思路

1. **先看汇总表**：WNS/TNS 是否为负 → 有无 setup 违例。
2. **定位最差 group**：本例先盯 **`in2reg`**（拖 WNS/TNS），再看 **`reg2reg`**（违例条数多、较浅，往往更好修）。
3. **打开 path 报告 / 版图高亮**：对最差 path 看 data path 过长、transition 差、placement 过远等；用上一节脚本在版图里看走向。
4. **修复方向（PreCTS）**：
   - `in2reg`：查 `set_input_delay` / 输入驱动是否合理，必要时改约束或优化近 IO 逻辑
   - `reg2reg`：`place_opt_design` / sizing / buffering / 调整 placement
   - 修完再跑一遍 `timeDesign -preCTS`，对比 WNS/TNS/Violating Paths

### 3.4 修复 DRC / DRV 违例（脚本）

项目脚本里常见如下几行（图中可能带 `#` 注释，需要时去掉注释再跑）：

![setOptMode / optDesign -preCTS -drv](./images/optdesign-prects-drv.png)

```tcl
# 打开优化时自动修 DRC、fanout/load 类 DRV
setOptMode -fixDrc true -fixFanoutLoad true

# 先专修 DRV（max transition / max cap / max fanout 等）
optDesign -preCTS -drv

# 再做 PreCTS 综合优化（DRV + setup 时序）
optDesign -preCTS
```

| 命令 | 作用 |
|------|------|
| `setOptMode -fixDrc true` | 优化时尝试修 **DRC** |
| `setOptMode -fixFanoutLoad true` | 优化时尝试修 **fanout / load** 相关 DRV |
| `optDesign -preCTS -drv` | PreCTS 阶段 **只盯 DRV** |
| `optDesign -preCTS` | PreCTS 常规优化（DRV + timing） |

建议顺序：先 `-drv` 清 DRV，再 `optDesign -preCTS` 收时序；修完复跑 `timeDesign -preCTS` 看 WNS/TNS/DRV 报告。

4. congestion / density 分析

`为什么要做 congestion / density 分析`

在Placement 和Pre-CTS阶段 看布线拥塞（congestion）。工具常报告 **Routing Overflow**（某方向上走线需求超过可用 track 的比例）：

![Routing Overflow：0.11% H / 0.00% V](./images/routing-overflow.png)

```text
Routing Overflow: 0.11% H and 0.00% V
```

| 字段 | 含义 |
|------|------|
| **Routing Overflow** | 布线资源溢出比例（需求 > 供给的程度） |
| **H** | 水平方向 overflow |
| **V** | 垂直方向 overflow |

**判读：** 这里代表 congestion；**不大于 1% 一般就没问题**，后续 global / detail route 通常还能收敛。本例 `0.11% H`、`0.00% V`，远低于 1%，拥塞健康。

若明显大于 1%，需查 hotspot（macro 间距、channel、density），再调整 floorplan / placement / blockage。

> `28nm工艺` congestion 不大于 1% 基本没什么问题

### Density Map（密度图）是什么

**Density Map** = 把 core 划成很多小格子（bin），用颜色标出每个格子里 **标准单元占了多少面积**（局部 cell density / utilization）。

和 Summary 里一个总的 `Density: xx%` 不同：

| | 整体 Density | Density Map |
|--|--------------|-------------|
| 看什么 | 一个平均利用率数字 | **哪里密、哪里空** 的空间分布 |
| 用途 | 判断 die 是否整体过挤 | 找 **密度热点**、指导加 blockage / 挪 macro |

```
Core 区域
┌────────────────────────────┐
│ 淡色 = 松（易布线、易插 buffer）│
│ 深色 = 挤（legalize 难、拥塞易涨）│
└────────────────────────────┘
```

**为什么 Placement 要看它**

- 过密 → 难插 buffer / sizing、局部 congestion 升高、legalize 困难  
- 过稀 → 面积浪费，时序 path 可能被拉长  
- 常和 **Congestion Map** 对照：密度热点附近往往也是 overflow 热点

**怎么在 Innovus 看（GUI）**

- 菜单 / 工具栏打开 **Density Map**（或 Cell Density 显示）  
- 颜色图例一般：浅 → 低密度，深/红 → 高密度  

**怎么判读（经验）**

| 现象 | 含义 | 常见处理 |
|------|------|----------|
| 局部一片很深 | 摆太挤 | Partial blockage、降局部 density、拉开 macro |
| Macro 缝/channel 很深 | 通道被 std cell 堵满 | 加大 halo / channel，或 Soft/Hard blockage |
| 整体均匀偏浅 | 还有余量 | 正常；可与目标 utilization 对照 |
| 深色区叠高 overflow | 密度→拥塞联动 | 先疏密度，再指望 route 收敛 |

> **经验口诀：只要不出大片红的，density 就没问题。**

解析：

- Density Map 里 **红 / 深红** = 局部利用率很高（摆得很挤）
- **零星小红点**、或只有很薄一条边沿偏红 → 通常可接受，后续还能插 buffer、微调
- **大片连成区域的红** → 说明一整块过密，容易带高 congestion、难 legalize / 难优化，需要处理（blockage、拉开 macro、降 util）
- 判读时盯的是「有没有成片热点」，不是追求整张图完全没有暖色

**和 Congestion 的关系（合记）**

```
Density Map  →  单元摆得挤不挤（物理占用）
Congestion   →  线绕得通不通（early global route 预估）
```

密度高更容易抬高 overflow，但两者不是同一指标：有时 density 不高却因 pin 多、电源网占轨导致 congestion 差。

相关：[Placement 时序与物理检查](./placement-timing-physical-checks.md)、[Summary：DRV / Density / Overflow](../2026_07_16/summary-report-drv-density-overflow.md)


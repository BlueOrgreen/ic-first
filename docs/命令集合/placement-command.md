# Placement 脚本 `04_placeopt.tcl`：OCV / path group / place_opt / preCTS

> 工具：Cadence Innovus  
> 来源：学习截图整理（多段连续）  
> 阶段：Powerplan 完成后 → Placement → preCTS 检查

---

## 截图

![Placement 前：OCV、derate、path group 集合](./images/placement-preplace-ocv-pathgroup.png)

---

## 完整脚本（按图转录）

```tcl
set_multi_cpu_usage -localCpu 4

restoreDesign ../save/powerplan.enc.dat cortexa7core

#=OCV Analysis
setAnalysisMode -analysisType onChipVariation -cppr both
setDelayCalMode -siAware true

#=Timing Derate
set_analysis_view -setup {cortexa7core_view_cmax} -hold {cortexa7core_view_cmin}
set_timing_derate -delay_corner {cortexa7core_corner_cmax} -early 0.952 -late 1.048 -clock
set_timing_derate -delay_corner {cortexa7core_corner_cmax} -late 1.081 -data
set_timing_derate -delay_corner {cortexa7core_corner_cmin} -early 1 -late 1.151 -clock

set_interactive_constraint_modes [all_constraint_modes -active]
set_clock_uncertainty -setup 0.150 [get_clocks CLKIN]

set report_timing_format [list timing_point arc cell fanout load slew incr_delay delay arrival total_derate ]
setOptMode -timeDesignNumPaths 100
set_table_style -no_frame_fix_width

# Group path
# Reset all existing path groups ...
reset_path_group -all
### get sequentials
set reg [filter_collection [all_registers ] "is_integrated_clock_gating_cell != true"]
set inp [all_inputs]
set out [all_outputs]
set mem [get_cells -q -hier -filter "@is_hierarchical == false && @is_macro_cell == true"]
set ckgating [filter_collection [all_registers] "is_integrated_clock_gating_cell == true"]

set ignore_path_groups [list in2reg reg2out feedthr]
```

> 图中前半在 `ignore_path_groups` 处截断；**后续段落已按续图补全**（`group_path` → `place_opt_design` → `saveDesign`）。

---

## 分段解析

### 1. 并行与恢复设计

```tcl
set_multi_cpu_usage -localCpu 4
restoreDesign ../save/powerplan.enc.dat cortexa7core
```

| 命令 | 含义 |
|------|------|
| `set_multi_cpu_usage -localCpu 4` | 本机用 **4 核** 加速 |
| `restoreDesign …/powerplan.enc.dat cortexa7core` | 从 **Powerplan 存档** 恢复设计；顶层模块名 `cortexa7core` |

→ Placement 从 **已做完 Powerplan** 的状态接着做，不必从头 init。

---

### 2. OCV / SI 分析模式

```tcl
#=OCV Analysis
setAnalysisMode -analysisType onChipVariation -cppr both
setDelayCalMode -siAware true
```

| 命令 | 含义 |
|------|------|
| `setAnalysisMode -analysisType onChipVariation` | 打开 **OCV（片上波动）** 分析 |
| `-cppr both` | **Common Path Pessimism Removal**，launch/capture 公共时钟路径去悲观（两边都考虑） |
| `setDelayCalMode -siAware true` | 延时计算考虑 **SI（串扰）** |

→ 实现阶段 STA/opt 按更接近签核的波动与噪声模型来看。

---

### 3. Analysis View 与 Timing Derate

```tcl
set_analysis_view -setup {cortexa7core_view_cmax} -hold {cortexa7core_view_cmin}
set_timing_derate -delay_corner {cortexa7core_corner_cmax} -early 0.952 -late 1.048 -clock
set_timing_derate -delay_corner {cortexa7core_corner_cmax} -late 1.081 -data
set_timing_derate -delay_corner {cortexa7core_corner_cmin} -early 1 -late 1.151 -clock
```

| 命令 | 含义 |
|------|------|
| `set_analysis_view -setup …_cmax -hold …_cmin` | **setup 用 cmax view**，**hold 用 cmin view**（慢角建、快角持） |
| `set_timing_derate … -clock`（cmax） | 时钟路径 early **0.952(加到Capture上)** / late **1.048（加到launch上）**（缩短/拉长时钟延时做悲观） |
| `set_timing_derate … -data`（cmax） | 数据路径 late **1.081（launch的data）**（数据侧再加晚延时 derate） |
| `set_timing_derate … -clock`（cmin） | hold 角时钟 early **1** / late **1.151（加到Capture上）** |

→ 用 **derate 系数** 模拟工艺/片上波动，让 placement/opt 更严，减少后面 PT 才爆。这个系数会在sign off的foundry文档记录

---

### 4. 约束模式、Uncertainty、报告格式

```tcl
set_interactive_constraint_modes [all_constraint_modes -active]
set_clock_uncertainty -setup 0.150 [get_clocks CLKIN]

set report_timing_format [list timing_point arc cell fanout load slew incr_delay delay arrival total_derate ]
setOptMode -timeDesignNumPaths 100
set_table_style -no_frame_fix_width
```

| 命令 | 含义 |
|------|------|
| `set_interactive_constraint_modes …` | 对当前 **active constraint mode** 可交互改约束 |
| `set_clock_uncertainty -setup 0.150 [get_clocks CLKIN]` | 给 **CLKIN** 设 setup uncertainty **0.15 ns**（实现比签核更严的常见做法） |
| `set report_timing_format […]` | 定制 `report_timing` 列：点、arc、cell、fanout、load、slew、增量/累计 delay、arrival、**total_derate** 等 |
| `setOptMode -timeDesignNumPaths 100` | `timeDesign` / opt 相关报告路径数上限 **100** |
| `set_table_style -no_frame_fix_width` | 表格输出样式（无框、定宽），方便读报告 |

---

### 5. Path Group 准备：清空并建集合

```tcl
reset_path_group -all

set reg [filter_collection [all_registers ] "is_integrated_clock_gating_cell != true"]
set inp [all_inputs]
set out [all_outputs]
set mem [get_cells -q -hier -filter "@is_hierarchical == false && @is_macro_cell == true"]
set ckgating [filter_collection [all_registers] "is_integrated_clock_gating_cell == true"]

set ignore_path_groups [list in2reg reg2out feedthr]
```

| 命令 / 变量 | 含义 |
|-------------|------|
| `reset_path_group -all` | **清空**已有 path group，避免旧组干扰 |
| `reg` | 所有寄存器，**排除 ICG**（普通 FF） |
| `inp` | 所有 **input** port |
| `out` | 所有 **output** port |
| `mem` | **Macro / memory**（叶子 macro cell） |
| `ckgating` | **ICG**（integrated clock gating）单元 |
| `ignore_path_groups` | 列出后续可能 **忽略/不主优化** 的组名：`in2reg`、`reg2out`、`feedthr` |

→ 为后面按 **reg2reg / reg2mem / …** 分组优化做准备；IO 相关组常放进 ignore，优先收敛内部时序。

---

## 续：Path Group 创建与优化力度（图续 1）

![group_path + setPathGroupOptions + ignore hold](./images/placement-group-path-effort.png)

### 完整脚本（本段）

```tcl
### create path groups
group_path -name reg2reg -from $reg -to $reg
group_path -name mem2reg -from $mem -to $reg
group_path -name mem2cg -from $mem -to $ckgating
group_path -name reg2mem -from $reg -to $mem
group_path -name mem2mem -from $mem -to $mem
group_path -name reg2cg -from $reg -to $ckgating
group_path -name in2reg -from $inp
group_path -name reg2out -to $out
group_path -name feedthr -from $inp -to $out

### set weight
setPathGroupOptions reg2reg -effortLevel high
setPathGroupOptions reg2cg -effortLevel high
setPathGroupOptions mem2cg -effortLevel high
setPathGroupOptions reg2mem -effortLevel high
setPathGroupOptions mem2reg -effortLevel high
setPathGroupOptions mem2mem -effortLevel high
setPathGroupOptions in2reg -effortLevel low
setPathGroupOptions reg2out -effortLevel low
setPathGroupOptions feedthr -effortLevel low

#setPathGroupOptions? $name? -effortLevel $effort -weight $weight -slackAdjustment $slack_adj
puts "ignore path groups for hold : \{$ignore_path_groups\} ."
setOptMode -ignorePathGroupsForHold $ignore_path_groups
```

### 解析：创建 Path Group

| 组名 | 命令要点 | 路径类型 |
|------|----------|----------|
| **reg2reg** | `-from $reg -to $reg` | FF → FF（核心） |
| **mem2reg** | `-from $mem -to $reg` | Memory → FF |
| **mem2cg** | `-from $mem -to $ckgating` | Memory → ICG |
| **reg2mem** | `-from $reg -to $mem` | FF → Memory |
| **mem2mem** | `-from $mem -to $mem` | Memory → Memory |
| **reg2cg** | `-from $reg -to $ckgating` | FF → ICG |
| **in2reg** | `-from $inp` | 输入口出发（多到寄存器） |
| **reg2out** | `-to $out` | 到输出口 |
| **feedthr** | `-from $inp -to $out` | 输入直通输出 |

### 解析：effort high / low

| effort | 组 | 策略 |
|--------|-----|------|
| **high** | reg2reg、reg2cg、mem2cg、reg2mem、mem2reg、mem2mem | **内部/存储相关**优先使劲优化 |
| **low** | in2reg、reg2out、feedthr | **IO/feedthrough** 少花力气（常与 chip 级约束有关） |

### 解析：Hold 忽略部分组

```tcl
setOptMode -ignorePathGroupsForHold $ignore_path_groups
# 即忽略：in2reg reg2out feedthr（见上文 ignore_path_groups）
```

→ 做 **hold opt** 时不优先抠这三组 IO 相关 path，避免被边界 path 干扰内部 hold 收敛。

---

## 6、PlaceMode / place_opt / Tie / preCTS 报告（图续 2）

![setPlaceMode、place_opt_design、addTieHiLo、timeDesign](./images/placement-placemode-placeopt.png)

### 完整脚本（本段）

```tcl
# Place Mode
setPlaceMode -reset
setPlaceMode -place_global_ignore_scan true
setPlaceMode -place_global_reorder_scan false
setPlaceMode -place_global_place_io_pins false
setPlaceMode -place_detail_legalization_inst_gap 2
setPlaceMode -place_detail_use_check_drc true

# global route layer
setDesignMode -bottomRoutingLayer 2 -topRoutingLayer 9

setDesignMode -process 28

place_opt_design

reportCongestion -overflow -hotSpot

#===== Add Tie Cell =====
setTieHiLoMode -prefix Tie -maxFanout 8 -cell "TIEHBWP40P140 TIELBWP40P140" -maxDistance 30
addTieHiLo

saveDesign ../save/placement.enc

timeDesign -preCTS -idealClock -pathReports -drvReports -slackReports \
  -numPaths 50 -prefix preCTS -outDir ../report/preCTS

#setOptMode -fixDrc true -fixFanoutLoad true
#optDesign -preCTS -drv
#optDesign -preCTS
```

### 解析：PlaceMode

| 命令 | 含义 |
|------|------|
| `setPlaceMode -reset` | 先恢复默认再设 |
| `-place_global_ignore_scan true` | 全局摆放 **忽略 scan 连接** |
| `-place_global_reorder_scan false` | **不**在 place 时重排 scan chain |
| `-place_global_place_io_pins false` | **不**自动摆 IO pin |
| `-place_detail_legalization_inst_gap 2` | legalize 时 instance 间隙 **2** |
| `-place_detail_use_check_drc true` | detail place 时做 DRC 相关检查 |

详解也可对照：[setPlaceMode](./setplacemode.md)

### 解析：DesignMode / 执行

| 命令 | 含义 |
|------|------|
| `setDesignMode -bottomRoutingLayer 2 -topRoutingLayer 9` | 信号布线层约 **M2～M9**（估拥塞/资源） |
| `setDesignMode -process 28` | 工艺 **28nm** |
| **`place_opt_design`** | **Placement + 时序/拥塞等优化**（本段核心） |
| `reportCongestion -overflow -hotSpot` | 看 overflow / 热点拥塞 |

### 解析：Tie Cell / 存档 / 时序

| 命令 | 含义 |
|------|------|
| `setTieHiLoMode … TIEH/TIEL … -maxFanout 8 -maxDistance 30` | 配置常量 0/1 的 Tie 单元 |
| `addTieHiLo` | 插入 TieHI/TieLO |
| `saveDesign ../save/placement.enc` | 保存 placement 结果 |
| `timeDesign -preCTS -idealClock …` | **理想时钟**下 preCTS 时序/DRV/slack 报告 → `../report/preCTS` |

后面三行 `optDesign -preCTS` 等为 **注释掉**，本段未再跑额外 preCTS opt。

---

## 续：`checkPlace` / `refinePlace`（摆放检查与合法化）

`place_opt_design` 之后（以及 ECO 插 cell、手工挪 cell 之后），常再确认摆放是否**合法**。两命令分工不同：

| 命令 | 干什么 | 什么时候用 |
|------|--------|------------|
| **`checkPlace`** | **检查**摆放合法性：重叠、出 row、不合法 site、部分密度相关问题等；结果可进 Violation Browser（**checkPlace DRC**） | place / refine / ECO 后验收 |
| **`refinePlace`** | **增量 legalize / 微调摆放**：把不合法或受影响的 instance 重新落到合法 row/site，尽量少动其它 cell | `checkPlace` 有问题后；插 buffer / ECO 后；进 CTS 前再保险一轮 |

> `checkPlace` 偏 **placement legality**，和 Calibre / `verify_drc` 的金属几何 DRC **不是同一套规则**。

### 常用脚本

```tcl
# 先查摆放是否合法
checkPlace

# 有重叠 / 非法 site 等时，做一轮增量合法化
refinePlace

# 再查一遍，确认清干净
checkPlace
```

ECO / Interactive 插完 buffer 后常见：

```tcl
refinePlace
# 必要时再 ecoRoute
checkPlace
```

### 解析

| 命令 | 含义 |
|------|------|
| `checkPlace` | 跑摆放检查；有违例时看终端汇总或 **Violation Browser → checkPlace DRC** |
| `refinePlace` | 增量 placement / legalize，消除重叠、把 cell 拉回合法位置 |

建议顺序：**`checkPlace` →（有问题再）`refinePlace` → `checkPlace`**。`place_opt_design` 内部通常已 legalize，但 ECO、手工改、row 异常时仍应显式再跑。

相关：[Violation Browser：checkPlace DRC](../吾爱ic知识笔记/2026_08_08/violation-browser-drc-types.md)、[CTS 前 legalize 排查](../吾爱ic知识笔记/排查记录/cts-ccopt-segv-placedb-legalize.md)

---

## 续：可选 preCTS opt（注释）与收尾存档（图续 3）

![注释掉的 optDesign 与 saveDesign preCTS](./images/placement-prects-save-end.png)

### 完整脚本（本段）

**placementent后 修drv和timing的指令**

```tcl
setOptMode -fixDrc true -fixFanoutLoad true
optDesign -preCTS -drv
optDesign -preCTS

#timeDesign -preCTS -idealClock -pathReports -drvReports -slackReports \
#  -numPaths 50 -prefix preCTS_opt -outDir ../report/preCTS

setOptMode -fixDrc true -fixFanoutLoad true
optDesign -preCTS -incr

#timeDesign -preCTS -idealClock -pathReports -drvReports -slackReports \
#  -numPaths 50 -prefix preCTS_opt_incr -outDir ../report/preCTS

saveDesign ../save/preCTS.enc

set rundate [clock format [clock seconds] -format %Y_%m_%d_%I:%M_%p]
echo "END : 04_placeopt $rundate" >> ../report/runtime.log
```

### 解析

| 内容 | 含义 |
|------|------|
| `#optDesign -preCTS` 等 | **未启用**的二次/增量 preCTS 优化与再出报告 |
| `#setOptMode -fixDrc/-fixFanoutLoad` | 若打开，opt 时修 DRC/fanout load |
| **`saveDesign ../save/preCTS.enc`** | 本步结束存档（即使中间 opt 注释掉也会存当前态） |
| `echo … >> runtime.log` | 把 **04_placeopt** 结束时间写入 runtime 日志 |

→ 需要更狠的 preCTS 收敛时，可去掉注释再跑 `optDesign` + `timeDesign`。

---

## 续：对 timing 报告里的最差 path 单独报时序 + 版图高亮（图续 4）

![report_timing -machine_readable：单报一条 path 供 GUI 高亮](./images/placement-report-timing-highlight.png)

`timeDesign -preCTS` 的汇总 / path 报告只给数字；要看清**这条 path 为什么差**，把报告里最差 path 的起点 / 终点抄下来，按下面流程：**出报告 → 载入 → 高亮**（仅 `report_timing` **不会**在版图里高亮）。

### 完整脚本（本段）

```tcl
# 1) 两点之间出 machine-readable 报告并写入文件（文件名自定，如 0728）
report_timing \
  -from u_cortexa7noram/u_ca7biu/u_write_arbiter/wbuf_slot_bls_reg_3__6_/Q \
  -to   u_cortexa7noram/u_ca7biu/u_write_arbiter/wbuf_drain_256bit_reg/D \
  -machine_readable > 0728

# 2) 载入 timing debug 报告
load_timing_debug_report 0728

# 3) 高亮报告中的第 1 条 path（版图里画出这条线路径）
highlight_timing_report -path 1

# 4) 可选：视图缩放到当前高亮
win
```

（实操会话提示符示例：`innovus 41>` / `42>` / `43>`；pin 名以网表为准，常见为 `…_reg_3__6_/Q` 这类双下划线。）

### 解析

| 部分 | 含义 |
|------|------|
| `report_timing` | 报**单条** timing path 的详细报告（逐级 delay / slew / arrival） |
| `-from …/wbuf_slot_bls_reg_3__6_/Q` | 起点：**launch 寄存器的 Q 输出脚** |
| `-to …/wbuf_drain_256bit_reg/D` | 终点：**capture 寄存器的 D 输入脚** |
| **`-machine_readable > 0728`** | 机器可读格式并**重定向到文件**（后面 load 要用） |
| `load_timing_debug_report 0728` | 把报告读进 GUI timing debug |
| `highlight_timing_report -path 1` | **真正在版图上高亮**第 1 条 path |
| `win` | 可选，把视图 fit 到当前高亮 |

### 高亮之后看什么

| 形态 | 说明 | 对策 |
|------|------|------|
| path 横跨大半个 die | launch / capture 摆得太远，线 delay 占大头 | 摆放问题：挪 cell / 依赖工具 clustering，严重则回 floorplan |
| path 集中但绕来绕去 | 局部拥塞 / density 热点逼着 detour | 疏局部密度、加 channel / blockage |
| 就在附近、逻辑级数很多 | 逻辑深度问题，不是摆放 | 给该组加 effort / weight（见上文 path group），或回综合 |

→ 对应 [Placement 任务 §3.3「打开 path 报告定位」](../吾爱ic知识笔记/placement/placement-task.md)：**报告给数字，高亮给直觉。**

---

## 在流程里的位置

```
Powerplan 完成并 saveDesign（powerplan.enc）
        ↓
restore + OCV/SI + derate + uncertainty + 收集 reg/mem/…
        ↓
group_path + effort high/low + ignore hold 的 IO 组
        ↓
setPlaceMode → place_opt_design → congestion → addTieHiLo
        ↓
（建议）checkPlace → refinePlace → checkPlace
        ↓
save placement.enc → timeDesign -preCTS
        ↓
（可选）optDesign -preCTS …
        ↓
report_timing … -machine_readable > 文件 → load_timing_debug_report → highlight_timing_report -path 1（版图高亮）
        ↓
save preCTS.enc → 写 runtime.log
```

相关概念笔记：[Placement 任务](../吾爱ic知识笔记/placement/placement-task.md)、[setPlaceMode](./setplacemode.md)、[Tie Cell](../吾爱ic知识笔记/2026_08_01/tiecell-and-addTieHiLo.md)、[timeDesign -preCTS](./timedesign-prects.md)、[Violation Browser / checkPlace](../吾爱ic知识笔记/2026_08_08/violation-browser-drc-types.md)、[OCV](../吾爱ic知识笔记/2026_07_23/ocv-aocv-pocv.md)、[Innovus vs PT Uncertainty](../吾爱ic知识笔记/starrc/innovus-vs-pt-uncertainty-consistency.md)

---

## 高亮 Path 后可以看下这条path的 fannout


```
source /home_new/top_data/scripts/report_logic_depth.tcl

report_logic_depth [report_timing \
  -from u_cortexa7noram/u_ca7biu/u_write_arbiter/wbuf_slot_bls_reg_3__6_/Q \
  -to   u_cortexa7noram/u_ca7biu/u_write_arbiter/wbuf_drain_256bit_reg/D -collection]

22 4: 22颗cell 4颗Inv
```

如果为 22 12 则有12颗inv，说明插入太多inv来解 trans 问题，说明floorplan摆得不好


---

case： 做完 place看 place的 trans report时，看到有条net的fanout 多
先 `selectNet xxx` 高亮这条net 然后通过 eco 插入 buf 来接 fanout

或者通过 增大cell的驱动

---

## place 后建议做 input_floating 检查

```
source /home_new/top_data/scripts/check_input_floating.tcl
tproc_check_input_floating input_floating.rpt
```

## 一句话

> **04_placeopt：恢复 powerplan → 设 OCV/derate/path group（内部 high、IO low）→ `place_opt_design` →（`checkPlace` / `refinePlace`）→ Tie → preCTS `timeDesign` → 存 `placement.enc`/`preCTS.enc`；额外 `optDesign -preCTS` 在脚本里默认注释。**

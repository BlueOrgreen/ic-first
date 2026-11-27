# PostCTS 脚本（两张图）：时序环境 → setup 优化 → hold 修复 → 存档

> 工具：Cadence Innovus  
> 来源：学习截图命令整理（两张连续截图）  
> 阶段：CTS（`ccopt_design` 建树）完成之后、Routing 之前 —— PostCTS 优化  
> 设计：`cortexa7core`

---

## 截图

**图 1（前半）：恢复设计 → 时序环境（derate / OCV / propagated clock / uncertainty）→ setup 优化**

![PostCTS 脚本 前半](./images/postcts-script-part1.png)

**图 2（后半）：hold 修复模式 → hold 优化 → 存档**

![PostCTS 脚本 后半](./images/postcts-script-part2.png)

---

# 一、总：全部指令汇总

## 1.1 完整脚本（两图按执行顺序合并）

```tcl
# ───────────────────────── 图 1：恢复设计与时序环境 ─────────────────────────
restoreDesign ../save/CTS.enc.dat cortexa7core        # ★ 图中此行 OCR 存疑，见「存疑与校正」

#Timing Derate
set_analysis_view -setup {cortexa7core_view_cmax} -hold {cortexa7core_view_cmin}
set_interactive_constraint_modes {all_constraint_modes -active};
set_propagated_clock [all_clocks]

set_clock_uncertainty -setup 0.12 [all_clocks]
set_clock_uncertainty -hold   0.05 [all_clocks]

setAnalysisMode -analysisType onChipVariation -cppr both
setDelayCalMode -engine default -siAware true

#Timing Derate
set_analysis_view -setup {cortexa7core_view_cmax} -hold {cortexa7core_view_cmin}
set_timing_view -delay_corner {cortexa7core_corner_cmax} -early 0.952 -late 1.048 -clock   # ★ 存疑
set_timing_derate -delay_corner {cortexa7core_corner_cmax} -late 1.0081 -data             # ★ 存疑
set_timing_derate -delay_corner {cortexa7core_corner_cmin} -early 1 -late 1.151 -clock

# ───────────────────────── 图 1：setup 优化 ─────────────────────────
timeDesign -postCTS -pathReports -drvReports -slackReports -numPaths 50 \
    -prefix postCTS_before_opt -outDir ../report/postCTS

setOptMode -fixDrc true -fixFanoutLoad true
optDesign -postCTS -setup

timeDesign -postCTS -pathReports -slackReports -numPaths 50 \
    -prefix postCTS_opt_setup -outDir ../report/postCTS

timeDesign -postCTS -hold -pathReports -slackReports -numPaths 50 \
    -prefix postCTS_opt_setup -outDir ../report/postCTS

# ───────────────────────── 图 1 末尾：为 hold 修复准备两个 Tcl 变量 ─────────────────────────
set hold_fix_list [list BUFFD1BWP40P140 BUFFD2BWP40P140 ]

set ignore_group [list in2reg reg2out feedthr]

# ───────────────────────── 图 2：hold 修复 ─────────────────────────
setOptMode -fixHoldOverlap auto \
    -fixHoldAllowSetupTnsDegrade true \
    -fixHoldAllowResizing true \
    -fixHoldOnExcludedClockNets false \
    -holdFixingCells $hold_fix_list \
    -holdTargetSlack 0 \
    -holdSlackFixingThreshold -0.20 \
    -ignorePathGroupsForHold $ignore_group \
    -reclaimArea default \
    -setupTargetSlack 0.04 \
    -postRouteAreaReclaim holdAndSetupAware

setOptMode -fixDrc true -fixFanoutLoad true
timeDesign -postCTS -pathReports -slackReports -numPaths 50 -prefix postCTS_opt_setup_hold \
    -outDir ../report/postCTS -hold
timeDesign -postCTS -hold -pathReports -slackReports -numPaths 50 -prefix postCTS_opt_setup_hold \
    -outDir ../report/postCTS

saveDesign ../save/postCTS.enc
```

## 1.2 指令分类清单（共 17 类）

| # | 指令 | 类别 | 一句话作用 |
|---|------|------|-----------|
| 1 | `restoreDesign` | 流程衔接 | 从 CTS 存档恢复设计，postCTS 从这里接着做 |
| 2 | `set_analysis_view` | 时序环境（MMMC） | setup 用 cmax 慢角、hold 用 cmin 快角 |
| 3 | `set_interactive_constraint_modes` | 时序环境 | 后续约束命令作用到所有激活的 constraint mode |
| 4 | `set_propagated_clock` | 时序环境 | 时钟 ideal → propagated，**postCTS 的标志命令** |
| 5 | `set_clock_uncertainty`（setup/hold 各一） | 时序环境 | CTS 后收紧 margin：setup 0.12、hold 0.05 |
| 6 | `setAnalysisMode` | 分析模式 | OCV 分析 + CPPR 双向悲观去除 |
| 7 | `setDelayCalMode` | 分析模式 | 延迟计算引擎 + SI（串扰）感知 |
| 8 | `set_timing_view` ★ | derate | cmax 角 clock 路径 ±4.8% derate（存疑，见校正） |
| 9 | `set_timing_derate`（2 条） | derate | cmax 角 data 放大；cmin 角 clock 单边放大 15.1% |
| 10 | `timeDesign -postCTS`（5 次调用） | 分析报告 | 优化前基线 / setup 优化后 / hold 优化后 复查 |
| 11 | `setOptMode -fixDrc -fixFanoutLoad` | 优化设置 | 优化时允许修 DRV 和 fanout load |
| 12 | `optDesign -postCTS -setup` | 优化执行 | **postCTS setup 优化核心命令** |
| 13 | `set hold_fix_list` | 优化准备（Tcl） | hold 修复专用 buffer 白名单（BUFFD1/D2） |
| 14 | `set ignore_group` | 优化准备（Tcl） | hold 优化要忽略的 path group（IO/直通路径） |
| 15 | `setOptMode -fixHold…`（11 个选项） | 优化设置 | hold 修复全套策略 |
| 16 | `select_obj [dbGet top.insts.name *PHC]` | 检查 | 选中 hold 修复插入的 buffer，数一数插了多少 hold buf |
| 17 | `saveDesign` | 流程衔接 | postCTS 结果存档，交给 routing |

> 执行主线：**恢复 → 配环境 → 看基线 → 修 setup → 复查 → 配 hold 策略 → 修 hold → 复查 → 数 hold buf → 存档**。

---

# 二、分：逐条指令解析

## 2.1 `restoreDesign ../save/CTS.enc.dat cortexa7core`

| 要点 | 说明 |
|------|------|
| 作用 | 把 CTS 阶段 `saveDesign` 存下的 `.enc.dat` 目录重新加载进 Innovus |
| `cortexa7core` | 恢复时指定的顶层 cell 名 |
| 衔接 | 上一阶段（placement）恢复的是 `powerplan.enc.dat`，本阶段恢复的是 **CTS 完成后** 的存档 —— 树已建好，从这里开始做 postCTS 优化 |

## 2.2 `set_analysis_view -setup {cortexa7core_view_cmax} -hold {cortexa7core_view_cmin}`

MMMC（多模式多角）分析视图选择：

| 参数 | 含义 |
|------|------|
| `-setup {…_view_cmax}` | **setup 分析用 cmax（慢角）** —— 单元延迟最大，一个周期内数据最难跑完 |
| `-hold {…_view_cmin}` | **hold 分析用 cmin（快角）** —— 数据跑得最快，最容易"冲过头" |

> 为什么相反：setup 怕数据慢（launch 后到不了），hold 怕数据快（旧数据还没稳就被送走），所以分别取最坏角。

## 2.3 `set_interactive_constraint_modes {all_constraint_modes -active};`

- 把「交互式约束模式」设为 **所有处于激活状态的 constraint mode**。
- 后续 `set_clock_uncertainty`、`set_propagated_clock` 等约束类命令都会作用到这些 mode 上，保证各 mode 口径一致。
- `[all_constraint_modes -active]`（placement 脚本里是方括号）：`[]` 是 Tcl 命令替换 —— 相关：[Tcl：`[]` 与 `$` 展开](./tcl-brackets-and-dollar-expand.md)

## 2.4 `set_propagated_clock [all_clocks]` ⭐

**PostCTS 阶段最重要的开关**：

| 之前（PreCTS） | 之后（PostCTS） |
|----------------|-----------------|
| 时钟按 **ideal** 处理：零延迟、skew≈0 | 时钟按 **propagated** 传播：沿真实时钟树逐级算延迟 |

- CTS 已把 buffer/走线插好，时钟网络延迟此刻起**真实参与 STA**，latency / skew 都是有物理意义的数。
- `[all_clocks]`：对所有时钟生效（Tcl 命令替换取出时钟对象集合）。
- 相关：[PreCTS 与 PostCTS](../吾爱ic知识笔记/2026_07_14/prects-postcts.md)

## 2.5 `set_clock_uncertainty -setup 0.12 [all_clocks]` / `-hold 0.05 [all_clocks]`

| 阶段 | uncertainty | 原因 |
|------|-------------|------|
| Placement（PreCTS） | setup **0.150**（单值，对 CLKIN） | 树还没建，margin 里要**预扣一整笔 skew** |
| PostCTS（本图） | setup **0.12**、hold **0.05**（分开设，对 all_clocks） | skew 已由 propagated 时钟真实算出，margin 只需留 jitter + 少量余量 |

- setup 的 uncertainty 含 jitter（周期性抖动），hold 检查不受 jitter 影响天（同一沿前后），所以 hold 值更小。
- 这正是 [cts-task.md §1.1](../吾爱ic知识笔记/cts/cts-task.md) 里说的："PreCTS 这笔 margin 开得大；CTS 后换成按实测 skew 的较小值"。

## 2.6 `setAnalysisMode -analysisType onChipVariation -cppr both`

| 参数 | 含义 |
|------|------|
| `-analysisType onChipVariation` | 用 **OCV**（片上偏差）分析：同一路径上不同 cell/线按 PVT 偏差加 derate，而不是单一角一刀切 |
| `-cppr both` | **Clock Path Pessimism Removal**，对 launch 和 capture **共用时钟路径段**去除重复计的悲观量，setup/hold 两个方向都做 |

> CPPR 相关：[CRPR 入门](../50-crpr-入门.md)。图 1 与 placement 脚本用的是同一套 OCV + CPPR 配置。

## 2.7 `setDelayCalMode -engine default -siAware true`

| 参数 | 含义 |
|------|------|
| `-engine default` | 延迟计算用默认引擎 |
| `-siAware true` | 延迟计算**考虑 SI（串扰）**：相邻网络翻转对延迟的影响计入 STA，时钟/关键信号更真实 |

## 2.8 derate 三行（`set_timing_view` ★ / `set_timing_derate` ×2）

derate = 给延迟乘一个系数模拟 OCV 偏差：**>1 放大（悲观）、<1 缩小**。

```tcl
set_timing_view    -delay_corner {…_cmax} -early 0.952 -late 1.048 -clock   # ★ 存疑
set_timing_derate  -delay_corner {…_cmax} -late 1.0081 -data                # ★ 存疑
set_timing_derate  -delay_corner {…_cmin} -early 1 -late 1.151 -clock
```

| 行 | corner | 对象 | early / late | 时序意图 |
|----|--------|------|--------------|----------|
| 1 | cmax（慢角） | clock 路径 | early **0.952** / late **1.048** | setup 检查：capture 时钟往快算（0.952）→ 留给数据的时间更少，更悲观 |
| 2 | cmax | data 路径 | late **1.0081** | setup 检查：数据路径放大 → 更难在一个周期内跑完 |
| 3 | cmin（快角） | clock 路径 | early **1** / late **1.151** | hold 检查：launch 时钟不缩（数据尽早发出）、capture 时钟放大 15.1%（更晚到）→ 旧数据更易被"追上"，最坏 hold |

> **读写法**：early 系数作用于 min/shortest 路径计算，late 作用于 max/longest；setup 用 late(data) vs early(capture clock)，hold 用 early(data) vs late(capture clock)。这张表正是把两个最坏方向都 derate 出来。

## 2.9 `timeDesign -postCTS …`（共 5 次调用）

`timeDesign` = Innovus 内做时序分析并出报告。5 次调用按时间点分三组：

| 调用 | 参数差异 | 时机 | 看什么 |
|------|----------|------|--------|
| ① `-prefix postCTS_before_opt`，带 `-drvReports` | 优化**前**基线 | setup 优化前 | postCTS 起点：setup/hold/DRV 全貌 |
| ② `-prefix postCTS_opt_setup` | `optDesign -setup` 之后 | setup 优化后 | setup 改善多少 |
| ③ 同前缀 + `-hold` | 紧随 ② | setup 优化后 | **setup 优化常把 hold 弄差**，先看一眼 |
| ④⑤ `-prefix postCTS_opt_setup_hold`，`-hold` | hold 修复后 | 最后 | hold 修复效果 + setup 有没有被牺牲 |

| 公共选项 | 含义 |
|----------|------|
| `-postCTS` | 分析场景：CTS 之后（propagated 时钟口径） |
| `-pathReports` | 出详细 timing path 报告 |
| `-drvReports` | 出 DRV 报告（max_tran / max_cap 等），仅基线那次带 |
| `-slackReports` | 出 slack 汇总 |
| `-numPaths 50` | 每类报告列最差 50 条 path |
| `-prefix …` | 报告文件名前缀，区分时间点 |
| `-outDir ../report/postCTS` | 报告统一写到上级 `report/postCTS/` |
| `-hold` | 这次分析 **hold**（不带则默认分析 setup） |

> 节奏就是：**改一步 → 报一次 → 确认 → 再改**。前缀命名（before_opt / opt_setup / opt_setup_hold）就是给报告对齐用的。

## 2.10 `setOptMode -fixDrc true -fixFanoutLoad true`

设置 `optDesign` 的优化行为：

| 参数 | 含义 |
|------|------|
| `-fixDrc true` | 优化过程中允许修 **DRV** 违例（transition / capacitance 等） |
| `-fixFanoutLoad true` | 允许修 **fanout load** 违例（插 buffer 分担扇出） |

图 1、图 2 各出现一次 —— 每次 `optDesign`/hold 优化前都重新确认这组开关。

## 2.11 `optDesign -postCTS -setup` ⭐

**PostCTS setup 优化核心命令**：

- `-postCTS`：优化场景为 CTS 后（时钟真实 propagated）。
- `-setup`：本轮以 **setup（max path）** 为目标 —— sizing、搬 cell、重构逻辑插 buffer，把 WNS/TNS 往正推。
- 在它前后各有一次 `timeDesign`，正是"基线 → 优化 → 复查"的闭环。

## 2.12 `set hold_fix_list [list BUFFD1BWP40P140 BUFFD2BWP40P140 ]`

纯 Tcl：定义变量 `hold_fix_list`，内容是两个**小驱动 buffer** 的单元名。

| 要点 | 说明 |
|------|------|
| `set 名 值` / `[list …]` | Tcl 定义列表变量；后面 `$hold_fix_list` 展开引用 |
| BUFFD1 / BUFFD2 | TSMC 28HPC+ 库（bwp40p140 是库代号、非 40nm）里的 ×1 / ×2 驱动 buffer —— **驱动弱 = 延迟大**，恰好用来给数据路径"垫"延迟 |
| 用途 | 传给 2.14 的 `-holdFixingCells`：修 hold 只允许插这两种 cell，避免工具乱用大 buffer |

## 2.13 `set ignore_group [list in2reg reg2out feedthr]`

定义 hold 优化要**忽略的 path group** 名单：

| group | 路径类型 | 为什么 hold 优化先不管 |
|-------|----------|----------------------|
| `in2reg` | 输入端口 → 寄存器 | 输入侧延迟主要由外部/IO 决定，常靠 set_input_delay 口径与后段处理 |
| `reg2out` | 寄存器 → 输出端口 | 输出侧同理，交给 IO 时序/后段 |
| `feedthr` | 直通路径（in→out，不过寄存器） | 组合直通，一般靠约束（set_max_delay 等）控制 |

> 与 placement 脚本里的 `ignore_path_groups`（同名三个组）一脉相承：分组思想见 [Placement 前脚本](./placement-command.md)。

## 2.14 `setOptMode -fixHold…`（hold 修复策略，11 个选项）⭐

hold 修复的"总开关面板"，一行行拆：

| 选项 | 值 | 含义 |
|------|-----|------|
| `-fixHoldOverlap auto` | auto | hold 修复与其它目标（setup/DRV）发生重叠冲突时**自动权衡**处理 |
| `-fixHoldAllowSetupTnsDegrade true` | true | **允许为修 hold 适当牺牲 setup TNS**（hold 必须修干净，setup 略退可接受） |
| `-fixHoldAllowResizing true` | true | 允许通过 **sizing（换驱动强度）** 修 hold，不只靠插 buffer |
| `-fixHoldOnExcludedClockNets false` | false | 被 exclude 的时钟网络上的 sink **不做** hold 修复（尊重例外） |
| `-holdFixingCells $hold_fix_list` | BUFFD1/D2 | **修 hold 只准用白名单里的 buffer**（展开 2.12 定义的变量） |
| `-holdTargetSlack 0` | 0 | hold 修复目标：slack ≥ 0（修到不违例即止） |
| `-holdSlackFixingThreshold -0.20` ★ | -0.20 | **200ps 经验线**：圈定交给工具硬修 hold 的范围 —— 小违例让工具插 buf；**>200ps 的大违例不让工具硬插**（治标不治本，代价爆炸），走重新长树 / ECO。详见 [CTS hold 排查经验](../吾爱ic知识笔记/cts/cts-task.md) |
| `-ignorePathGroupsForHold $ignore_group` | 三个组 | hold 优化**跳过** in2reg / reg2out / feedthr（展开 2.13 的变量） |
| `-reclaimArea default` | default | 优化中面积回收用默认策略 |
| `-setupTargetSlack 0.04` | 0.04 | setup 目标留 **0.04 的正余量**（不是修到 0 就停），给后续 routing 阶段的恶化留缓冲 |
| `-postRouteAreaReclaim holdAndSetupAware` | … | postRoute 的面积回收要**兼顾 hold 和 setup**，不会为省面积把时序修坏 |

> 两个 target 的读法：`-holdTargetSlack 0`（hold 修到 0）+ `-setupTargetSlack 0.04`（setup 留 0.04 保险）+ `-holdSlackFixingThreshold -0.20`（200ps 经验线，>200ps 不让工具硬插 buf，改走重新长树/ECO）—— 一收一放，控制修复力度。

## 2.15 `select_obj [dbGet top.insts.name *PHC]`（数 hold buf）

> 实操补充（非两张截图内容）：hold 优化跑完后，选中并统计工具插入的 hold buffer。

**一句话**：把设计中名字匹配 `*PHC` 的实例（hold 修复插入的 hold buffer）全部选中 —— 日志回显选中个数，就是这次修 hold 一共插了多少个 hold buf。

**拆解**

| 组成 | 含义 |
|------|------|
| `dbGet top.insts.name` | 取 top 下所有 instance 的名字列表 |
| `*PHC` | 名字匹配模式：只取名字含 `PHC` 的 —— 本流程 hold 修复插入单元的命名特征 |
| `select_obj [...]` | 把匹配到的对象设为选中（GUI 高亮，后续可用 `selected` 引用） |

`[]` 是 Tcl 命令替换，内层 `dbGet` 的结果直接作为 `select_obj` 的参数 —— 相关：[Tcl：`[]` 与 `$` 展开](./tcl-brackets-and-dollar-expand.md)

**怎么读数量**

```tcl
select_obj [dbGet top.insts.name *PHC]   ;# 执行后 log 回显选中对象个数
llength [dbGet selected]                 ;# 显式取选中个数
dbGet selected.name                      ;# 列出这些 hold buf 的名字

# 不选中、直接数：
llength [dbGet top.insts.name *PHC]

# 更稳的指针写法（-p2 返回对象指针）：
select_obj [dbGet top.insts.name *PHC -p2]
```

> `-p2` 返回对象指针的用法见 [选中 Block 并写出 DEF](./select-block-defout-selected.md) · [dbGet selected.boxes](./dbget-selected-boxes.md)

**怎么用这个数（经验）**

| 现象 | 解读 |
|------|------|
| 数量适中，hold 修干净 | 正常收工 → `saveDesign` |
| 数量暴涨（成千上万）、局部扎堆 | **修过头的信号**：工具在硬垫大违例 —— 对应 [cts-task §3.4.2 的 200ps 经验线](../吾爱ic知识笔记/cts/cts-task.md)：>200ps 不该让工具硬插，回去**重新长树 / ECO**，而不是继续加 buf |

GUI 里看选中对象的分布，还能直接定位"哪一片插了一堆 hold buf"（往往是慢分支 / congestion 区）。

---

## 2.16 `saveDesign ../save/postCTS.enc`

- 把 postCTS 优化后的设计（含真实时钟树 + 所有优化结果）存成 `.enc` 存档目录。
- 下一个阶段 **Routing** 就从这里 `restoreDesign` 接着做 —— 与开头"从 `CTS.enc.dat` 恢复"首尾呼应，形成 `save → restore` 的阶段接力。

---

# 三、存疑与校正（OCR 识别说明）

截图为手写/课件截图，以下 4 处按上下文做了校正/标注，**以原图为准**：

| 图 | 识别原文 | 校正/推断 | 依据 |
|----|----------|-----------|------|
| 图 1 首行 | `timeDesign ..save/CTS.enc.dat cortexa7core` | `restoreDesign ../save/CTS.enc.dat cortexa7core` | 与 placement 脚本 `restoreDesign ../save/powerplan.enc.dat cortexa7core` 完全同构；且 timeDesign 不可能带存档路径参数 |
| 图 2 | `-holdFixingCells should_fix_list` | `$hold_fix_list` | 变量恰在图 1 末尾定义；`$hold` 手写体极易读成 `should` |
| 图 2 | `-holdsSlackFixingThreshold` | `-holdSlackFixingThreshold` | Innovus 选项命名规范，多识别出一个 s |
| 图 1 | `set_timing_view … -early 0.952 -late 1.048 -clock` / `-late 1.0081 -data` | 疑为 `set_timing_derate`，data 值疑为 **1.081** | 与 placement 脚本逐字对比：同 design 的 derate 三连中，`-early 0.952 -late 1.048 -clock` 一行在 placement 里是 `set_timing_derate`；cmax data late 在 placement 为 1.081 |

另外：图 1 中 `#Timing Derate` + `set_analysis_view` 这组出现了两次（derate 前后又各设一次 view），转录如实保留 —— 重复设置同名参数无害，可视为强调/课件排版。

---

# 四、流程位置

```
placement（04_placeopt：restoreDesign powerplan.enc.dat）
        ↓  saveDesign
CTS（create_ccopt_clock_tree_spec → ccopt_design 建树）
        ↓  saveDesign ../save/CTS.enc.dat
【本脚本】restoreDesign CTS.enc.dat
        ├─ 时序环境：view / constraint mode / propagated clock / uncertainty / OCV / derate
        ├─ timeDesign 基线（postCTS_before_opt）
        ├─ optDesign -postCTS -setup → timeDesign 复查（setup + hold）
        ├─ hold 策略（setOptMode -fixHold…）→ timeDesign 复查（setup_hold）
        ├─ select_obj [dbGet top.insts.name *PHC] 数 hold buf 数量
        └─ saveDesign ../save/postCTS.enc
        ↓
Routing（routeDesign …）
```

## 与 placement 阶段脚本的差异（对照记）

| 项 | Placement（[04_placeopt](./placement-command.md)） | PostCTS（本图） | 原因 |
|----|---------------------------------------------------|-----------------|------|
| 时钟 | ideal（`timeDesign -preCTS -idealClock`） | **`set_propagated_clock`** 真实时钟 | 树已建好 |
| uncertainty | setup 0.150（对 CLKIN，单值） | setup 0.12 / hold 0.05（对 all_clocks，分开） | skew 真实化，margin 收紧且 setup/hold 拆开 |
| 优化命令 | `place_opt_design` | `optDesign -postCTS -setup` + hold 修复 | 阶段目标不同 |
| 新增变量 | `ignore_path_groups`（path group 划分） | `hold_fix_list` / `ignore_group`（hold 专用） | hold 修复要限定 buffer 与范围 |

---

## 相关文档

- [CTS 阶段做什么（总览）](../吾爱ic知识笔记/cts/cts-task.md) —— 本脚本是其中「Post-CTS 优化」一节的落地命令
- [timeDesign -preCTS](./timedesign-prects.md) —— 同一命令在 PreCTS 的用法对比
- [Placement 前脚本（OCV/derate/path group）](./placement-command.md) —— 同一套 derate/view 在 placement 阶段的写法
- [report_clock_timing -type latency](./report-clock-timing-latency.md) · [report_ccopt_clock_tree_structure](./report-ccopt-clock-tree-structure.md) —— CTS 后看树的报告
- [hold 时序排查](../吾爱ic知识笔记/2026_07_19/hold-wns-tns-optdesign.md) —— CTS 后 hold 修复实战

# PostCTS：恢复 CTS → 环境 → setup 优化（脚本截图）

> 日期：2026-09-09  
> 来源：截图识别整理（picture-tcl）+ 解析  
> 阶段：CTS 完成之后、Routing 之前（PostCTS）  
> 设计：`cortexa7core`  
> 工具：Cadence Innovus

---

## 原图

![PostCTS opt setup 脚本](./images/postcts-opt-setup-script.png)

---

## 命令转录

```tcl
restoreDesign ../save/CTS.enc.dat cortexa7core

#Timing Derate
set_analysis_view -setup {cortexa7core_view_cmax} -hold {cortexa7core_view_cmin}

set_interactive_constraint_modes [all_constraint_modes -active];
set_propagated_clock [all_clocks]

set_clock_uncertainty -setup 0.12 [all_clocks]
set_clock_uncertainty -hold 0.05 [all_clocks]

setAnalysisMode -analysisType onChipVariation -cppr both
setDelayCalMode -engine default -siAware true

#Timing Derate
set_analysis_view -setup {cortexa7core_view_cmax} -hold {cortexa7core_view_cmin}
set_timing_derate -delay_corner {cortexa7core_corner_cmax} -early 0.952 -late 1.048 -clock
set_timing_derate -delay_corner {cortexa7core_corner_cmax} -late 1.081 -data
set_timing_derate -delay_corner {cortexa7core_corner_cmin} -early 1 -late 1.151 -clock

timeDesign -postCTS -pathReports -drvReports -slackReports -numPaths 50 -prefix postCTS_before_opt -outDir ../report/postCTS

setOptMode -fixDrc true -fixFanoutLoad true
optDesign -postCTS -setup

timeDesign -postCTS -pathReports -slackReports -numPaths 50 -prefix postCTS_opt_setup -outDir ../report/postCTS
timeDesign -postCTS -hold -pathReports -slackReports -numPaths 50 -prefix postCTS_opt_setup -outDir ../report/postCTS

set hold_fix_list [list BUFFD1BWP40P140 BUFFD2BWP40P140 ]
set ignore_group [list in2reg reg2out feedthr]
```

> 本截图止于 hold 修复前的变量准备；后续 `setOptMode` / `optDesign -postCTS -hold` 见 [postcts-command.md](../../命令集合/postcts-command.md)。

---

## 解析：脚本在干什么

### 流程一览

```
restoreDesign（CTS 存档）
        ↓
分析环境：view / propagated clock / uncertainty / OCV+CPPR / SI
        ↓
timing derate（cmax / cmin）
        ↓
timeDesign（opt 前基线）
        ↓
optDesign -postCTS -setup
        ↓
timeDesign setup + hold（看 opt 后）
        ↓
准备 hold_fix_list / ignore_group（给下一截 hold 修）
```

### 1. 恢复设计

| 命令 | 含义 |
|------|------|
| `restoreDesign ../save/CTS.enc.dat cortexa7core` | 从 **CTS 存档** 拉回设计（树已建好） |

### 2. 时序分析环境

| 命令 | 含义 |
|------|------|
| `set_analysis_view -setup …_cmax -hold …_cmin` | setup 用慢角、hold 用快角（CTS 后常用少而精的 view） |
| `set_interactive_constraint_modes […]` | 约束作用到所有 active constraint mode |
| `set_propagated_clock [all_clocks]` | 时钟改为 **propagated**（真实树延迟），不再 ideal |
| `set_clock_uncertainty -setup 0.12` | setup uncertainty **0.12 ns**（相对 preCTS 常收紧） |
| `set_clock_uncertainty -hold 0.05` | hold uncertainty **0.05 ns** |
| `setAnalysisMode … onChipVariation -cppr both` | 开 **OCV**，**CPPR** 两边都开（去公共路径悲观） |
| `setDelayCalMode … -siAware true` | 延迟计算考虑 **SI** |

### 3. Timing Derate

| 命令 | 含义 |
|------|------|
| cmax `-early 0.952 -late 1.048 -clock` | 慢角：时钟 early/late 系数 |
| cmax `-late 1.081 -data` | 慢角：data late derate（setup 更悲观） |
| cmin `-early 1 -late 1.151 -clock` | 快角：时钟 derate（hold 相关） |

注释写了两次 `#Timing Derate`；中间又设了一次 `set_analysis_view`，与开头相同。

### 4. Opt 前报告 → 只修 setup → 再报

| 命令 | 含义 |
|------|------|
| `timeDesign -postCTS … -prefix postCTS_before_opt` | **优化前** postCTS 基线（含 DRV） |
| `setOptMode -fixDrc true -fixFanoutLoad true` | opt 时尝试修 DRC / fanout·load |
| `optDesign -postCTS -setup` | **本段核心：只做 setup 优化** |
| `timeDesign … -prefix postCTS_opt_setup` | opt 后再报 **setup** |
| `timeDesign -postCTS -hold …` | 同一 prefix 下再报 **hold**（看修 setup 后 hold 变怎样） |

报告目录：`../report/postCTS`。

### 5. 为 hold 修复准备变量（本图末尾）

| 变量 | 内容 | 用途 |
|------|------|------|
| `hold_fix_list` | `BUFFD1BWP40P140`、`BUFFD2BWP40P140` | 修 hold 时只用这些 **小驱动 buffer** |
| `ignore_group` | `in2reg`、`reg2out`、`feedthr` | hold opt 时 **忽略** 这些 path group |

与经验「hold 只用小 buf、IO 相关组可 ignore」一致，完整 hold `setOptMode` 在命令集合续图。

---

## 面试 / 复习要点

> PostCTS 先 **propagated + 收紧 uncertainty + OCV/derate**，再 `timeDesign` 基线，然后 **`optDesign -postCTS -setup`**；hold 另开一轮并用白名单 buf。先 setup 再 hold，避免 hold 插 buf 反噬 setup。

---

## 相关文档

- [PostCTS 脚本全文（含 hold）](../../命令集合/postcts-command.md)
- [CTS 建树脚本](../cts/cts-command.md)
- [cts-task：Post-CTS / hold](../cts/cts-task.md)
- [PreCTS 与 PostCTS](../2026_07_14/prects-postcts.md)
- [hold 模式 + report_timing -to buf](../postCTS-opt/setanalysismode-hold-report-timing.md)
- [修 Setup 方法](../setup_opt/fix-setup-violation.md)
- [CTS Analysis View](../cts/index.md)

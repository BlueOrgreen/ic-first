# PostRoute Opt：Route 后时序优化脚本

> 日期：2026-09-12  
> 来源：截图识别整理（picture-tcl）+ 解析  
> 阶段：Routing 完成之后（PostRoute / route-opt）  
> 设计：`cortexa7core`  
> 工具：Cadence Innovus

---

## 原图

![PostRoute opt 脚本](./images/route-opt-postroute-script.jpg)

---

## 命令转录

```tcl
set rundate [clock format [clock seconds] -format %Y_%m_%d_%I:%M_%p]
echo "START : 08_routeopt $rundate" >> ../report/runtime.log
setMultiCpuUsage -localCpu 4
restoreDesign ../save/route.enc.dat cortexa7core

setExtractRCMode -engine postRoute
setAnalysisMode -analysisType onChipVariation -cppr both
setDelayCalMode -engine default -siAware true

set_analysis_view -setup {cortexa7core_view_cmax} -hold {cortexa7core_view_cmin}
set_timing_derate -delay_corner {cortexa7core_corner_cmax} -early 0.952 -late 1.048 -clock
set_timing_derate -delay_corner {cortexa7core_corner_cmax} -late 1.081 -data
set_timing_derate -delay_corner {cortexa7core_corner_cmin} -early 1 -late 1.151 -clock

timeDesign -postRoute -pathReports -drvReports -slackReports -numPaths 50 -prefix postRoute_before_opt -outDir ../report/postRoute

setOptMode -fixDrc true -fixFanoutLoad true
optDesign -postRoute -setup
saveDesign ../save/postRoute_opt_setup.enc
timeDesign -postRoute -pathReports -slackReports -numPaths 50 -prefix postRoute_opt_setup -outDir ../report/postRoute
timeDesign -postRoute -hold -pathReports -slackReports -numPaths 50 -prefix postRoute_opt_setup -outDir ../report/postRoute

setOptMode -fixDrc true -fixFanoutLoad true
optDesign -postRoute -hold
#optDesign -postRoute -hold -incr
timeDesign -postRoute -pathReports -slackReports -numPaths 50 -prefix postRoute_opt_setup_hold -outDir ../report/postRoute
timeDesign -postRoute -hold -pathReports -slackReports -numPaths 50 -prefix postRoute_opt_setup_hold -outDir ../report/postRoute

saveDesign ../save/postRoute_final.enc
set rundate [clock format [clock seconds] -format %Y_%m_%d_%I:%M_%p]
echo "END : 08_routeopt $rundate" >> ../report/runtime.log
```

**转录注记：** OCR 对 `clock format`、花括号、`numPaths`（30/50）及部分长 `timeDesign` 行有误识；上块已按同流程 [routing-task.md](./routing-task.md) / [postCTS opt 脚本](../postCTS-opt/postcts-opt-setup-script.md) 拼回可复用形式。`#optDesign -postRoute -hold -incr` 在图中为注释行，照录保留。

---

## 解析：脚本在干什么

### 流程一览

```
START 日志 + restoreDesign（route.enc）
        ↓
抽取 / 分析环境：postRoute RC、OCV+CPPR、SI-aware
        ↓
view（cmax/cmin）+ timing derate
        ↓
timeDesign（opt 前基线 postRoute_before_opt）
        ↓
optDesign -postRoute -setup → save postRoute_opt_setup
        ↓
timeDesign setup + hold（看修 setup 后）
        ↓
optDesign -postRoute -hold（可选 -incr 已注释）
        ↓
timeDesign setup + hold（postRoute_opt_setup_hold）
        ↓
save postRoute_final + END 日志
```

### 1. 开场与恢复

| 命令 | 含义 |
|------|------|
| `echo "START : 08_routeopt …"` | 记本段开始时间到 `runtime.log` |
| `setMultiCpuUsage -localCpu 4` | 本地 4 核 |
| `restoreDesign ../save/route.enc.dat cortexa7core` | 从 **Route 存档** 拉回（布线已完成） |

### 2. PostRoute 时序 / RC / SI 环境

| 命令 | 含义 |
|------|------|
| `setExtractRCMode -engine postRoute` | 用 **postRoute** 抽取引擎（金属几何更接近真实） |
| `setAnalysisMode … onChipVariation -cppr both` | 开 **OCV**，**CPPR** 两边开 |
| `setDelayCalMode … -siAware true` | 延迟计算 **考虑 SI/串扰**（delta delay） |
| `set_analysis_view -setup …_cmax -hold …_cmin` | setup 慢角、hold 快角 |
| `set_timing_derate …` | 与 Route 段相同的 cmax/cmin clock·data derate |

> 与「串扰会不会让 delay 变大」对应：这里开了 **`-siAware true`**，分析里会带上串扰引起的 delay 增减。

### 3. Opt 前基线

| 命令 | 含义 |
|------|------|
| `timeDesign -postRoute … -prefix postRoute_before_opt` | **优化前** 报告（含 path / DRV / slack）→ `../report/postRoute` |

### 4. 先修 Setup

| 命令 | 含义 |
|------|------|
| `setOptMode -fixDrc true -fixFanoutLoad true` | opt 时尝试修 **DRC**、fanout/load |
| `optDesign -postRoute -setup` | **本段第一核：postRoute setup 优化** |
| `saveDesign …/postRoute_opt_setup.enc` | 存 setup-opt 中间档 |
| `timeDesign`（setup + hold，prefix `postRoute_opt_setup`） | 看修 setup 后两边时序 |

### 5. 再修 Hold → 终档

| 命令 | 含义 |
|------|------|
| 再次 `setOptMode -fixDrc …` | hold 轮同样允许修 DRC / fanout |
| `optDesign -postRoute -hold` | **hold 优化** |
| `#optDesign … -hold -incr` | 增量 hold 可选，本脚本 **注释掉未跑** |
| `timeDesign`（prefix `postRoute_opt_setup_hold`） | setup+hold 终报 |
| `saveDesign …/postRoute_final.enc` | **route-opt 终档** |
| `echo "END : 08_routeopt …"` | 结束时间写入 runtime.log |

经验顺序与 DMSA/PostCTS 一致：**先 setup，再 hold**（插 hold buf 会吃 setup）。

---

## 面试 / 复习要点

> PostRoute opt：从 `route.enc` 恢复 → **postRoute 抽 RC + OCV/CPPR + SI-aware** → derate → 基线 `timeDesign` → **`optDesign -postRoute -setup`** → 再 **`-hold`** → `postRoute_final`。SI 开着才能把串扰 delta delay 算进优化。

---

## 相关文档

- [Routing 主脚本（07_route）](./routing-task.md)
- [PostCTS opt 脚本](../postCTS-opt/postcts-opt-setup-script.md)
- [Setup / Hold Corner](../../面试汇总/25-setup-hold-corners.md)
- [SI / Crosstalk](../2026_07_14/si-analysis-crosstalk.md)
- [修 Setup](../setup_opt/fix-setup-violation.md) · [修 Hold](../hold_opt/fix-hold-violation.md)
- [Routing DRC 数量级](./routing-drc-count-strategy.md)
- [`set_timing_derate` 笔记（同目录 routing-task）](./routing-task.md)


## Routing

drc 不要超过100

routing 面积不够要么调整floorplan 要么调整面积

`routing 命令`

```
setMultiCpuUsage -localCpu 4
restoreDesign ../save/postCTS.enc.dat cortexa7core
setNanoRouteMode -routeAutoTuneOptionsForAdvancedDesign true
setNanoRouteMode -routeWithViaOnlyForStandardCellPin 1:1 -routeWithViaInPin 1:1
setNanoRouteMode -routeTopRoutingLayer 9
setNanoRouteMode -routeBottomRoutingLayer 2
setNanoRouteMode -routeWithTimingDriven true
setNanoRouteMode -routeWithSiDriven true
setNanoRouteMode -routeSiEffort high
setNanoRouteMode -drouteFixAntenna true
setNanoRouteMode -routeInsertAntennaDiode true
setNanoRouteMode -routeAntennaCellName "ANTENNABWP40P140"
setNanoRouteMode -drouteUseMultiCutViaEffort medium
setNanoRouteMode -drouteMinSlackForWireOptimization 0.1
setNanoRouteMode -drouteEndIteration 70
set_interactive_constraint_modes [all_constraint_modes -active]
set_clock_uncertainty -setup 0.0900 [get_clocks CLKIN]
set_clock_uncertainty -hold 0.0500 [get_clocks CLKIN]
set_analysis_view -setup {cortexa7core_view_cmax} -hold {cortexa7core_view_cmin}
set_timing_derate -delay_corner {cortexa7core_corner_cmax} -early 0.952 -late 1.048 -clock
set_timing_derate -delay_corner {cortexa7core_corner_cmax} -late 1.081 -data
set_timing_derate -delay_corner {cortexa7core_corner_cmin} -early 1 -late 1.151 -clock
routeDesign -globalDetail
saveDesign ../save/route.enc
set rundate [clock format [clock seconds] -format %Y_%m_%d_%I:%M_%p]
echo "END : 07_route $rundate" >> ../report/runtime.log

```


## DFM

线宽变大、线间距变大、多孔


## set_timing_derate

可以对 cell_check、 cell_delay、 net_delay、 不同的 delay_corner

一开始 set_timing_derate 系数我们不知道（还没跑PT），可以根据 sign off的标准适当过约，先做一版本，然后在对对比PR和PT两边效果，然后再去调整 derating，甚至可以设置更多的 analysis_view



## route后 做一下 verifyDRC

![Verify DRC — Basic](./images/verify-drc-basic.png)

![Verify DRC — Advanced](./images/verify-drc-advanced.png)

出现spacing问题，通过挪cell来解决，娜完cell后要做eco routing, 然后重新verify drc

`如何做 eco routing`

```
ecoRoute
```

补充：也可输入 `check palce`
输出结果要求 unplace = 0， 不能有 overlap instantance

---

## StarRC 抽 SPEF → PT 算 net delay

### 为什么不在 Innovus 做签核级 RC 抽取？

Route / route-opt 阶段 Innovus 自己也会抽 RC 做时序，但 **Signoff 验收不认 P&R 内部抽取**。

| | Innovus 内抽 RC | StarRC → SPEF → PT |
|--|-----------------|---------------------|
| 用途 | 实现阶段估 timing / 驱动 opt | **Signoff** 算 net delay |
| 模型 | 工具内置 / 实现向 | Foundry **StarRC 工艺模型**（`.nxtgrd` 等） |
| 交付 | 一般不作为签核 SPEF | 输出 **SPEF**，PT 读入算互连延迟 |

口诀：**P&R 里抽 RC 够用来优化；签核 net delay 必须用 StarRC（同类签核抽取器）按 foundry 模型出的 SPEF，再交给 PT。**

```
Innovus Route 完成
    → 写出 DEF（含 net 走线、cell 位置）
    → StarRC（.cmd + Tech LEF + Cell LEF + map + nxtgrd）
    → SPEF（.spef.gz）
    → PT 读 SPEF 算 net delay / 做签核 STA
```

### 抽取 RC 需要的输入文件

| 输入 | 作用 |
|------|------|
| **DEF** | 本设计物理结果：net 走线、cell 位置、via 等 |
| **Tech LEF（.tlef）** | 工艺层、规则（metal stack） |
| **Cell / Macro LEF** | std cell、Memory 等 **出 pin / 外形** |
| **MAPPING_FILE（star.map）** | LEF/DEF 层名 ↔ StarRC 工艺层映射 |
| **TCAD_GRD_FILE（.nxtgrd）** | 该 **corner** 的工艺抽取模型（如 cworst_T） |

输出：对应 corner 的 **SPEF**（本例 `cortexa7core_cworst_T_125.spef.gz`），供 PT 算 net delay。

### 图 1：`star_cworst_T_125.cmd`（cworst @ 125°C）

![StarRC star_cworst_T_125.cmd](./images/starrc-star-cworst-t-125-cmd.png)

```text
TOP_DEF_FILE: ../../innovus/data/cortexa7core.def
LEF_FILE: /data//tech/tsmcn28_10lm5X2Y2ZUTRDL.VHV.tlef
LEF_FILE: /data/lib/lef/tcbn28hpcplusbwp40p140.lef
LEF_FILE: /data/lib/lef/tem5n28hpcplvta1024x32m4swso_110a.lef
LEF_FILE: /data/lib/lef/tem5n28hpcplvta128x20m4swso_110a.lef
LEF_FILE: /data/lib/lef/tem5n28hpcplvta128x30m4swso_110a.lef
LEF_FILE: /data/lib/lef/tem5n28hpcplvta192x43m4swso_110a.lef
LEF_FILE: /data/lib/lef/tem5n28hpcplvta2048x36m8swso_110a.lef
LEF_FILE: /data/lib/lef/tem5n28hpcplvta512x31m4swso_110a.lef

MAPPING_FILE:    /data/tech/starrc/star.map
TCAD_GRD_FILE:   /data/tech/starrc/cln28hpc+_1p10m+ut-alrdl_5x2y2z_cworst_T.nxtgrd
NETLIST_FILE:    ../spef/cortexa7core_cworst_T_125.spef.gz
NETLIST_FORMAT:  spef
NETLIST_COMPRESS_COMMAND: gzip -q -f
OPERATING_TEMPERATURE: 125

NUM_CORES: 4

*METAL_FILL_GDS_FILE: NO_READY_YET
*GDS_LAYER_MAP_FILE:  NO_READY_YET

CASE_SENSITIVE: YES
BUS_BIT: []
HIERARCHICAL_SEPARATOR: /
EXTRACTION: RC
COUPLE_TO_GROUND: NO
COUPLING_REL_THRESHOLD: 0.03
COUPLING_ABS_THRESHOLD: 1e-15
REDUCTION: YES
NETS: *
REMOVE_FLOATING_NETS: NO
REMOVE_DANGLING_NETS: NO
```

**转录注记：** 路径里 `/data//` 与图中一致（双斜杠）；Tech LEF 名 OCR 曾误成 `101m`，已按 `10lm5X2Y2Z` 拼回。`*METAL_FILL_GDS_FILE` / `*GDS_LAYER_MAP_FILE` 在图中为注释掉、尚未就绪。

### 本 cmd 在说什么（对照）

| 字段 | 本例含义 |
|------|----------|
| `TOP_DEF_FILE` | 设计 DEF：`cortexa7core.def` |
| `LEF_FILE`（多行） | 先 **Tech LEF**，再 std cell LEF + 各 Memory LEF |
| `MAPPING_FILE` | `star.map` 层映射 |
| `TCAD_GRD_FILE` | **cworst_T** 角的 `.nxtgrd`（与文件名 `star_cworst_T_125` 对应） |
| `NETLIST_FILE` | 输出 SPEF：`…_cworst_T_125.spef.gz` |
| `OPERATING_TEMPERATURE: 125` | 工作温度 125°C |
| `EXTRACTION: RC` | 抽 R + C |
| `NETS: *` | 全网抽取 |
| `COUPLING_*_THRESHOLD` | 耦合电容写入 SPEF 的阈值门槛 |

### 相关

- [StarRC make/run](../starrc/starrc-make-run-bc.md)
- [PostRoute Opt（SI-aware）](./route-opt-task.md)
- [Setup/Hold Corner · cmax/cmin](../../面试汇总/25-setup-hold-corners.md)


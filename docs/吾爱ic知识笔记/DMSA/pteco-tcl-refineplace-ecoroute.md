# Innovus `pteco.tcl`：PT DMSA ECO 落地（截图识别）

> 日期：2026-09-14  
> 来源：截图识别整理（picture-tcl）+ 学习流程口述  
> 工具：Cadence Innovus（`pteco.tcl` / `10_pteco`）← Synopsys PT DMSA `change_*.tcl`  
> 阶段：Signoff ECO 闭环（DMSA ↔ Innovus ↔ RC ↔ PT）

---

## 迭代闭环（本脚本在中间）

图片中的命令把 **PT 里做完 DMSA 打出的 ECO** 转成 **Innovus 可执行命令**，再 `refinePlace`、`ecoRoute`，存盘后做 **RC 抽取**，再回 **PT** 看 timing：

```
PT DMSA（fix_eco_* → write_changes → change_*.tcl）
        ↓
Innovus：source pteco.tcl（本页两张图）
  · pt2ins 转换 + source change_*_enc.tcl
  · refinePlace
  · checkPlace → ecoRoute
  · saveDesign
        ↓
RC 抽取（StarRC 等 → SPEF）
        ↓
再进 PT 看 timing
        ↓
未搞定 → 继续 DMSA → 再跑本页 pteco.tcl …
搞定   → chipFinish
```

> **未搞定就继续做 DMSA，做完 DMSA 后再执行本页的 `pteco.tcl`，迭代到进 PT 后 timing 没问题才算完成，之后做 chipFinish。**

上游四步见：[run_dmsa.tcl 四步实录](./run-dmsa-tcl-four-steps.md)；`ecoRoute` 含义见：[ecoRoute 是什么](../eco/ecoroute.md)。

---

## 图 1：删 filler → PT→Innovus 转换 → refinePlace

![pteco.tcl：pt2ins + refinePlace](./images/pteco-tcl-pt2innovus-refineplace.png)

```tcl
deleteFiller -prefix DeCap
deleteFiller -prefix Filler

setEcoMode -batchMode true -updateTiming false -refinePlace false
setEcoMode -LEQCheck true

source ../scripts/pt2ins.tcl
#tproc_transfer_pt_eco_script_to_innovus ../../pt/dmsa_leakage_hold/cortexa7core_WC_ss/change_trans.tcl ../scripts/change_trans_enc.tcl 1 1
tproc_transfer_pt_eco_script_to_innovus ../../pt/dmsa_leakage_hold/cortexa7core_WC_ss/change_setup.tcl ../scripts/change_setup_enc.tcl 1 1
tproc_transfer_pt_eco_script_to_innovus ../../pt/dmsa_leakage_hold/cortexa7core_WC_ss/change_hold.tcl ../scripts/change_hold_enc.tcl 1 1

setEcoMode -honorFixedStatus true
setEcoMode -honorFixedNetWire true
##
setEcoMode -reset
##--
setEcoMode -refinePlace true
set eco_mode [getEcoMode -quiet -nonDefault]
Puts "Current Non-default ECO mode: $eco_mode"
refinePlace -preserveRouting true

setEcoMode -reset
##-
## Check Place
##--
```

> **转录注记（图 1）**
> - `change_trans.tcl` 那一行在图中为**注释**（未转 transition ECO）；当前生效的是 **setup** 与 **hold** 两条 `tproc_transfer_…`。
> - 过程名按图中拼写转录为 `tproc_transfer_pt_eco_script_to_innovus`（由 `source ../scripts/pt2ins.tcl` 提供）。
> - `Puts` 首字母大写照图保留（Innovus Tcl 里常见大小写不敏感）。
> - 图末停在 `## Check Place` 注释；`checkPlace` / `ecoRoute` 见下图。

| 块 | 在闭环里干什么 |
|----|----------------|
| `deleteFiller` | 清 DeCap/Filler，给 ECO 新 cell 腾位 |
| `source pt2ins.tcl` + `tproc_transfer_…` | 把 PT DMSA 的 `change_*.tcl` 转成 Innovus 侧 `change_*_enc.tcl` 并落地 |
| `refinePlace -preserveRouting true` | 新/改 cell 合法落位，尽量保已有绕线 |

---

## 图 2：checkPlace → ecoRoute → saveDesign

![pteco.tcl：checkPlace + ecoRoute + save](./images/pteco-tcl-checkplace-ecoroute-save.png)

```tcl
setEcoMode -reset
##---
## Check Place
##--
checkPlace
###if routing guide added or pg added ,need to check drc first before ecoRout
#
##-I
## ECO| route
##-
setNanoRouteMode -routeWithEco true
setNanoRouteMode -drouteEndIteration 20
setNanoRouteMode -routeWithSiDriven false
setNanoRouteMode -routeWithTimingDriven false
ecoRoute
##--
## Save design
set rundate [clock format [clock seconds] -format %Y_%m_%d_%I:%M_%p]
saveDesign ../save/eco_$rundate.enc
saveDesign ../save/eco.enc
set rundate [clock format [clock seconds] -format %Y_%m_%d_%I:%M_%p]
echo "END : 10_pteco $rundate" >> ../report/runtime.log
```

> **转录注记（图 2）**
> - 与图 1 末尾 `## Check Place` 衔接；本图从再次 `setEcoMode -reset` 起做检查与增量绕线。
> - 注释行 `… before ecoRout`、`## ECO| route` 等**照图保留**（含拼写/标点）。
> - `clock format … -format %Y_%m_%d_%I:%M_%p`：图中 `%` 格式串按常见时间戳写法拼回；若与现场脚本不一致以 `pteco.tcl` 为准。
> - 先 `saveDesign ../save/eco_$rundate.enc`（带时间戳备份），再 `saveDesign ../save/eco.enc`（当前步产物，供后续 RC）。
> - `echo "END : 10_pteco …"` 标明本步脚本名为 **`10_pteco`** 一类 flow 步骤。

| 块 | 在闭环里干什么 |
|----|----------------|
| `checkPlace` | ECO 落位后查摆放合法性 |
| `ecoRoute` | 增量布线，把 ECO 连线落到金属 |
| `saveDesign` | 存盘 → 下一步 RC 抽取 → 再进 PT 验 timing |

---

## 相关笔记

- [run_dmsa.tcl 四步命令实录](./run-dmsa-tcl-four-steps.md) —— 上游 PT DMSA 打 `change_*.tcl`
- [DMSA 与 ECO：`run_dmsa.tcl` 四步（含解析）](../eco/dmsa-eco-flow.md)
- [ecoRoute 是什么、做了什么](../eco/ecoroute.md)
- [芯片 DMSA 是修什么的](../pt/dmsa-what-it-fixes.md)
- [ChipFinish 实操命令实录](../chipFinish/chipfinish-commands.md) —— timing 收敛后的收尾
- [starrc 下 `make run_bc` / `run_wc`](../starrc/starrc-make-run-bc.md) —— 存盘后 RC → 回 PT

# DMSA：`run_dmsa.tcl` 四步命令实录（截图识别）

> 日期：2026-09-13  
> 来源：截图识别整理（picture-tcl）  
> 工具：Synopsys PrimeTime（DMSA）  
> 阶段：Signoff / Timing·Leakage ECO  
> 流程顺序（用户标注）：① leakage → ② setup → ③ max_transition → ④ hold

---

## 说明

本页为 DMSA 脚本截图的**命令转录**，只整理命令本身；含义与顺序原理见 [DMSA 与 ECO：`run_dmsa.tcl` 四步](../eco/dmsa-eco-flow.md)。

截图窗口从上往下裁切，**文件头若干 `set_pt_dont_use` 行未完整入镜**（常见还有 `*/DCCK*`、`*/*D24BWP*`、`*/*D20BWP*` 等，以现场 `run_dmsa.tcl` 为准）。

---

## 图：run_dmsa.tcl（leakage → setup → tran → hold）

![run_dmsa.tcl 四步](./images/run-dmsa-tcl-leakage-setup-tran-hold.png)

### 准备：dont_use / false path /（注释掉的）前段 DRC

```tcl
set_pt_dont_use */*D0BWP*
set_pt_dont_use */G*
set_pt_dont_use */INVD21*

remote_execute {set_false_path -setup -hold -to [all_outputs]}
remote_execute {set clock_ports [filter_collection [get_attribute [get_clocks] sources] object_class==port]}
remote_execute {set_false_path -setup -hold -from [remove_from_collection [all_inputs] $clock_ports ]}

#fix_eco_drc -type max_capacitance -buffer_list {BUFFD1BWP40P140 BUFFD2BWP40P140 BUFFD3BWP40P140 BUFFD4BWP40P140 BUFFD6BWP40P140 BUFFD8BWP40P140 BUFFD12BWP40P140}
#fix_eco_drc -type max_transition -buffer_list {BUFFD1BWP40P140 BUFFD2BWP40P140 BUFFD3BWP40P140 BUFFD4BWP40P140 BUFFD6BWP40P140 BUFFD8BWP40P140 BUFFD12BWP40P140}
#fix_eco_drc -type max_fanout -buffer_list {BUFFD1BWP40P140 BUFFD2BWP40P140 BUFFD3BWP40P140 BUFFD4BWP40P140 BUFFD6BWP40P140 BUFFD8BWP40P140 BUFFD12BWP40P140}
```

### 1. 先优化 leakage

```tcl
remote_execute {write_changes -reset}
fix_eco_power -pattern_priority {BWP40P140HVT BWP40P140 BWP40P140LVT} -setup_margin 0.03
remote_execute {write_changes -format icc2tcl -output change_leakage.tcl}
```

### 2. 修 setup

```tcl
remote_execute {write_changes -reset}
#fix_eco_timing -type setup -method size_cell -current_library -verbose
fix_eco_timing -type setup -method size_cell -verbose
remote_execute {write_changes -format icc2tcl -output change_setup.tcl}
```

### 3. 修 max_transition

```tcl
remote_execute {write_changes -reset}
fix_eco_drc -type max_transition -methods size_cell -verbose -setup_margin 0.03
remote_execute {write_changes -format icc2tcl -output change_trans.tcl}
```

### 4. 修 hold

```tcl
remote_execute {write_changes -reset}
fix_eco_timing -type hold -buffer_list {BUFFD1BWP40P140 BUFFD2BWP40P140} -method insert_buffer -verbose -setup_margin 0.03
remote_execute {write_changes -format icc2tcl -output change_hold.tcl}
```

### 收尾报告

```tcl
remote_execute {write_changes -reset}
remote_execute { report_constraint -all_violators -nosp > con_final2.rpt }
```

> **转录注记**
> - 小节标题（1～4）为按用户标注拆分，**不是**原图注释行。
> - 窗口顶部 `set_pt_dont_use` 未完整显示；入镜可见末三行：`*/*D0BWP*`、`*/G*`、`*/INVD21*`。
> - 前三行 `fix_eco_drc`（max_cap / max_tran / max_fanout）在图中为**注释掉**状态；buffer 列表因窗口折行，已拼回一行（与同脚本另一截图对照补全 `BUFFD8…` / `BUFFD12…`）。
> - setup 块有一行带 `-current_library` 的写法被注释，当前生效的是无 `-current_library` 的 `size_cell -verbose`。
> - 各步 `write_changes -output change_*.tcl` 包在 `remote_execute { … }` 内；`fix_eco_*` 本体未包在 `remote_execute` 里（照图转录）。

---

## 相关笔记

- [DMSA 与 ECO：`run_dmsa.tcl` 四步（含解析）](../eco/dmsa-eco-flow.md)
- [芯片 DMSA 是修什么的](../pt/dmsa-what-it-fixes.md)
- [Memory Hold 大 · DMSA 插 Buf 后 Clock ECO 做短](../pt/memory-hold-dmsa-clock-eco-shorten.md)
- [ecoRoute 是什么、做了什么](../eco/ecoroute.md)

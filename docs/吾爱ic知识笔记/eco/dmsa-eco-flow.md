# DMSA 是什么：多角 ECO 与 `run_dmsa.tcl` 流程

> 日期：2026-09-06  
> 来源：实操脚本截图（`run_dmsa.tcl`）+ 学习问答整理  
> 工具：Synopsys PrimeTime（DMSA）  
> 路径示意：`…/pt/dmsa_leakage_hold/run_dmsa.tcl`  
> 阶段：Signoff / Timing·Leakage ECO

---

## 问题

1. 图中 DMSA 脚本主要流程是什么？  
2. **DMSA 是什么？为了解决什么问题？和 ECO 什么关系？**

---

## 一句话

> **DMSA = Distributed Multi-Scenario Analysis：一台 master PT 带着多个 worker，同时看多 mode/多 corner。**  
> 用来在 **多角一致** 的前提下做 `fix_eco_*`，再用 `write_changes` 打出 ECO Tcl 回 P&R——避免「修了这个角、弄坏那个角」的来回打乒乓。

---

## 1. DMSA 是什么

| 词 | 含义 |
|----|------|
| **D**istributed | 分布式：多个 PT 进程（worker） |
| **M**ulti-**S**cenario | 多场景：每个 worker 常对应一个 **mode × corner**（或一组 scenario） |
| **A**nalysis | 分析（以及其上的 ECO 决策） |

架构直觉：

```
          ┌─ worker：setup corner A / mode1
master ───┼─ worker：setup corner B / mode2
  PT      ├─ worker：hold corner …
          └─ …
                ↑
     remote_execute { … }  下发到各 worker
```

- **单进程 PT**：一次通常盯一个（或少数）scenario，改网表后容易在别的角又爆。  
- **DMSA**：改一刀之前，master 能按各 worker 的时序/约束一起评估，**多角一起收敛**。

---

## 2. 为了解决什么问题

| 痛点 | DMSA 怎么对症 |
|------|----------------|
| 工艺有很多 **PVT / RC / mode** | 一次会话覆盖多 scenario |
| 修 setup 伤 hold、修 hold 伤 setup | `fix_eco_*` 带 `-setup_margin` 等，跨角权衡 |
| 修了 ss 又坏 ff（**ping-pong**） | 多 worker 同时可见，减少反复 tape ECO |
| ECO 要可落地到 Innovus/ICC2 | `write_changes -format icc2tcl` 出变更脚本 |

**不是**替代 P&R，也 **不是**替代单次 `report_timing` 排查；它是 **多角 STA + 自动/半自动 ECO 决策** 的环境。

---

## 3. 和 ECO 的关系

```
Signoff STA（常在 DMSA 里）
        ↓
fix_eco_power / fix_eco_timing / fix_eco_drc   ← 在 PT 里算「怎么改 cell/net」
        ↓
write_changes -format icc2tcl → change_*.tcl  ← ECO 变更清单
        ↓
Innovus/ICC2：source ECO → legalize / refinePlace → ecoRoute
        ↓
再抽 SPEF → 再进 PT/DMSA 验证
```

| 概念 | 角色 |
|------|------|
| **ECO** | 工程变更：改网表/版图（size、插 buffer、换 Vt…） |
| **DMSA** | 做这类 ECO **决策与校验** 时用的 **多 scenario PT 环境** |
| **`fix_eco_*`** | PT 里自动找修复手段的命令（在 DMSA 下经 `remote_execute` 跑） |
| **`write_changes`** | 把 PT 里累计的改动写成 P&R 可 source 的 Tcl |

一句话：

> **ECO 是「改什么」；DMSA 是「在多角下安全地决定怎么改、并导出 change 脚本」。**

相关手工修法还可对照：[PT 查 path / NDR](../pt/pt-command.md)、[缩短 launch clock](../pt/setup-shorten-launch-clock.md)。

---

## 4. 本脚本主流程（你总结的 4 步）

![run_dmsa.tcl 截图](./images/run-dmsa-tcl.png)

```
1. 优化 leakage（fix_eco_power）
        ↓
2. fix_eco_timing 修 setup
        ↓
3. 修完 setup → 修 transition（fix_eco_drc max_transition）
        ↓
4. 修完 transition → 再修 hold（fix_eco_timing -type hold）
```

**为何这个顺序（经验口径）：**

| 顺序 | 原因 |
|------|------|
| **先 leakage** | 在还有 setup margin 时尽量换 HVT 降漏电；后面修 timing 再按需加回驱动/LVT |
| **再 setup** | 先把「来不及」收住；后面插 buffer 修 hold 会吃 setup |
| **再 transition** | 边沿/DRV 用 sizing 等修，并留 `-setup_margin`，少砸已修好的 setup |
| **最后 hold** | 插 buffer 加延迟；必须带 **setup_margin**，且 setup/tran 相对稳定后再做 |

每步典型套路：`remote_execute { write_changes -reset }` → `fix_eco_*` → `write_changes … -output change_xxx.tcl`。

---

## 5. 脚本要点解析（按块）

> 下列命令按截图整理；个别 dont_use 通配以图为准，引用前与现场 `run_dmsa.tcl` 核对。

### 5.1 准备：dont_use / false path

```tcl
set_pt_dont_use */DCCK*
set_pt_dont_use */D24BWP*
set_pt_dont_use */D20BWP*
set_pt_dont_use */D0BWP*
set_pt_dont_use */G*
set_pt_dont_use */INVD21*

remote_execute {set_false_path -setup -hold -to [all_outputs]}
# 以及：除 clock port 外，对 input 设 false path 等（见图）
```

| 作用 | 说明 |
|------|------|
| `set_pt_dont_use` | ECO 时不要用这些 cell（过大驱动、特殊单元等） |
| `set_false_path …` | 收窄优化范围（如 IO），让 ECO 盯内部 path |

中间注释掉的 `fix_eco_drc`（max_cap / max_tran / max_fanout）表示 **可选/改到后面再做**。

### 5.2 ① 优化 leakage

```tcl
remote_execute {write_changes -reset}
remote_execute {
  fix_eco_power -pattern_priority {BWP40P140HVT BWP40P140 BWP40P140LVT} -setup_margin 0.03
}
write_changes -format icc2tcl -output change_leakage.tcl
```

| 部分 | 含义 |
|------|------|
| `fix_eco_power` | 功耗向 ECO（此处偏 **leakage / Vt swap**） |
| `-pattern_priority {HVT → RVT → LVT}` | 优先换成更省电的 Vt 档（能换 HVT 先换） |
| `-setup_margin 0.03` | 至少留 **30 ps** setup 余量，避免换慢 cell 把 setup 换爆 |
| `change_leakage.tcl` | 导出给实现工具的变更 |

### 5.3 ② 修 setup

```tcl
remote_execute {write_changes -reset}
remote_execute {
  fix_eco_timing -type setup -method size_cell -verbose
}
write_changes -format icc2tcl -output change_setup.tcl
```

| 部分 | 含义 |
|------|------|
| `-type setup` | 盯 setup 违例 |
| `-method size_cell` | 主要靠 **放大/换更快 cell** 减 delay |

### 5.4 ③ 修 transition

```tcl
remote_execute {write_changes -reset}
remote_execute {
  fix_eco_drc -type max_transition -methods size_cell -verbose -setup_margin 0.03
}
write_changes -format icc2tcl -output change_trans.tcl
```

| 部分 | 含义 |
|------|------|
| `fix_eco_drc -type max_transition` | 修 **max_tran（slew）** 类 DRV |
| `-methods size_cell` | 用 sizing 改善驱动/边沿 |
| `-setup_margin 0.03` | 修 DRV 时不把 setup 吃光 |

### 5.5 ④ 修 hold

```tcl
remote_execute {write_changes -reset}
remote_execute {
  fix_eco_timing -type hold \
    -buffer_list {BUFFD1BWP40P140 BUFFD2BWP40P140} \
    -method insert_buffer -verbose -setup_margin 0.03
}
write_changes -format icc2tcl -output change_hold.tcl
```

| 部分 | 含义 |
|------|------|
| `-type hold` | 盯 hold |
| `-method insert_buffer` | **插 buffer** 加 data path 延迟 |
| `-buffer_list {…}` | 只用列出的 buffer，避免乱插 |
| `-setup_margin 0.03` | 插完仍留 setup 余量，防 hold 修好 setup 又炸 |

### 5.6 收尾报告

```tcl
remote_execute { report_constraint -all_violators -nosp > con_final2.rpt }
```

（`-nosp` 为图中写法，常等价于报告不折行类选项；以当前 PT 手册为准。）

---

## 6. `remote_execute` / `write_changes` 记一下

| 命令 | 作用 |
|------|------|
| `remote_execute { … }` | 在 **各 DMSA worker** 上执行括号内命令（多角一起动） |
| `write_changes -reset` | 清空 PT 里已记录的 change 缓冲，开始记本步 ECO |
| `write_changes -format icc2tcl -output xxx.tcl` | 写出实现侧可 source 的 ECO 脚本 |

---

## 面试 / 复习速答

**Q：DMSA 是什么？**  
> PrimeTime 的分布式多 scenario 分析：master + 多 worker 同时覆盖多 mode/corner。

**Q：解决什么问题？**  
> 多角签核下 ECO 打乒乓——修一角坏另一角；要一次改动能在多角下站得住。

**Q：和 ECO 关系？**  
> DMSA 是环境；`fix_eco_*` + `write_changes` 产出 ECO Tcl；P&R 落地后再抽参回 PT 验证。

**Q：本脚本四步顺序？**  
> **leakage → setup → transition → hold**（hold 最后插 buffer，并带 setup_margin）。

---

## 相关笔记

- [ecoRoute 是什么、做了什么](./ecoroute.md) —— DMSA `write_changes` 落地后的增量布线
- [PT：constraint→timing→NDR](../pt/pt-command.md)
- [PT：缩短 Launch Clock 修 Setup](../pt/setup-shorten-launch-clock.md)
- [阈值电压 LVT/RVT/HVT](../2026_09_05/threshold-voltage-lvt-rvt.md) —— `fix_eco_power` 的 Vt 优先级
- [Course：write_changes / Timing ECO](../2026_08_08/course.md)
- [培训笔记：ECO 与 write_changes](../2026_07_09/one-2026-07-09.md)

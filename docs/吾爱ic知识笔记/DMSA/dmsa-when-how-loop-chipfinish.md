# DMSA：怎么做、何时做、做完处理什么；以及与 Route→RC→PT 闭环

> 日期：2026-09-15  
> 来源：学习问答整理  
> 阶段：Route 之后 → PT Signoff → DMSA ECO → chipFinish

---

## 问题 1

DMSA 是怎么做的？什么时候做？做完以后要处理什么？有什么用？

---

## 解答 1

### 有什么用

**DMSA** = Distributed Multi-Scenario Analysis：PrimeTime **master + 多 worker**，同时看多 **mode × corner**，再决定怎么改 cell，避免「修了这个角、弄坏那个角」。

| 修什么 | 不修什么 |
|--------|----------|
| 签核多角下的 **leakage / setup / DRV / hold** | 几何 **DRC**、Floorplan、正式长布线 |

> ECO 是「改什么」；DMSA 是「在多角下安全地决定怎么改、并导出 change 脚本」。

### 什么时候做

典型在 **post-route 签核 STA 之后、chipFinish 之前**：

```
Route
  → StarRC 出 SPEF（shorts/open clean）
  → PT：反标、check_timing、setup/hold/DRV…
  → 仍有违例要多角修
        ↓
      做 DMSA
```

### 怎么做（`run_dmsa.tcl` 四步）

| 顺序 | 命令 | 修什么 |
|------|------|--------|
| 1 | `fix_eco_power` | **Leakage**（换 HVT 等） |
| 2 | `fix_eco_timing -type setup` | **Setup**（多 `size_cell`） |
| 3 | `fix_eco_drc`（如 max_transition） | **DRV** |
| 4 | `fix_eco_timing -type hold` | **Hold**（插 buffer，带 `setup_margin`） |

每步套路：`write_changes -reset` → `fix_eco_*` → `write_changes … change_*.tcl`。

为何这个顺序：先在有 setup margin 时降漏电；先收 setup，再修边沿；**hold 最后**（插 delay 会吃 setup）。

### 做完以后要处理什么

```
PT DMSA → change_leakage / setup / trans / hold.tcl
        ↓
Innovus pteco.tcl：pt2ins 转换 → refinePlace → checkPlace → ecoRoute → saveDesign
        ↓
重抽 RC（StarRC → SPEF）
        ↓
再进 PT 验 timing
```

不能只停在 PT 打出的 Tcl；必须 **落地版图 + 重抽寄生** 后再签核。

---

## 问题 2

是不是做完 Route 后抽取 RC → 给 PT signoff，发现 timing 有问题就可以做 DMSA；做完后继续 RC → PT，不断循环，直到没有 timing 问题后再做 chipFinish？

---

## 解答 2

**对，主线就是这样**，补一点：DMSA 和再抽 RC 之间，还要先在 **Innovus 把 ECO 落到版图**。

```
Route
  → 抽 RC（SPEF）
  → PT signoff
  → 有 timing 问题 → DMSA（出 change_*.tcl）
  → Innovus 落地（pteco：refinePlace / ecoRoute）
  → 再抽 RC
  → 再 PT
  → ……循环到 timing OK
  → chipFinish
```

| 要点 | 说明 |
|------|------|
| 何时可开 DMSA | Route + RC + PT 签核后，**timing（及要看的 DRV 等）仍有问题** |
| DMSA 后下一步 | **先 pteco 落地**，再 RC，再 PT（不是 DMSA 完直接抽 RC） |
| 何时 chipFinish | 循环到 **PT 签核过** 之后 |

> 未搞定就继续 DMSA → 再跑 `pteco.tcl` → RC → PT；搞定后再 chipFinish。

---

## 一句话（可背）

> **DMSA 在签核多角下决定怎么改 timing/功耗；做完必须 Innovus 落地 + 重抽 SPEF + 回 PT 验，迭代到过再 chipFinish。**

---

## 相关笔记

- [芯片 DMSA 是修什么的](../pt/dmsa-what-it-fixes.md)
- [`run_dmsa.tcl` 四步命令实录](./run-dmsa-tcl-four-steps.md)
- [`pteco.tcl` 落地闭环](./pteco-tcl-refineplace-ecoroute.md)
- [DMSA 与 ECO 四步（含解析）](../eco/dmsa-eco-flow.md)
- [ecoRoute](../eco/ecoroute.md)

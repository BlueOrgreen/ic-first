# 看 WNS / TNS：path group 与 DRV 报告分析

> 日期：2026-08-04  
> 来源：学习报告截图整理  
> 阶段：Placement / PreCTS（optDesign / timeDesign 类 Setup 汇总）

---

## 问题

看 WNS 和 TNS；重点看 WNS 里的 **reg2reg、mem2mem、mem2reg、reg2cg、reg2mem**，并结合整张报告（含 DRV）做分析。

---

## 报告截图

![Setup WNS/TNS path group + DRVs](./images/wns-tns-pathgroups-drv.png)

---

## 1. 先记指标含义

| 指标 | 含义 |
|------|------|
| **WNS** | Worst Negative Slack：最差那条 path 的 slack；**负 = 违例** |
| **TNS** | Total Negative Slack：所有违例 path 负 slack 之和；反映问题**总量** |
| **Violating Paths** | setup 违例条数 |
| **All Paths** | 该 group 总 path 数 |

经验阈值（PreCTS，与 Placement 笔记一致）：**WNS 在 −100ps（−0.1ns）以内往往可先接受**；再结合 TNS、违例条数判断要不要猛修。

---

## 2. Setup 全表数字（本例）

| Group | WNS (ns) | TNS (ns) | Violating Paths | All Paths |
|-------|----------|----------|-----------------|-----------|
| **all** | **−0.163** | **−134.329** | **6702** | 51273 |
| reg2reg | −0.073 | −66.872 | 4254 | 47902 |
| in2reg | −0.101 | −69.341 | 2879 | 8600 |
| reg2out | −0.079 | −6.343 | 324 | 1002 |
| default | 0.000 | 0.000 | 0 | 0 |
| feedthr | N/A | N/A | N/A | N/A |
| mem2mem | N/A | N/A | N/A | N/A |
| mem2reg | 0.013 | 0.000 | 0 | 2192 |
| reg2cg | 0.492 | 0.000 | 0 | 22 |
| reg2mem | **−0.163** | −1.279 | 44 | 1449 |

---

## 3. 重点 path group 分析

### 3.1 reg2reg（寄存器 → 寄存器）

| 项 | 数值 |
|----|------|
| WNS | **−0.073 ns**（约 −73ps） |
| TNS | **−66.872 ns** |
| 违例 | **4254 / 47902** |

**判读：**

- WNS **小于 100ps**，按 PreCTS 经验可算「违例不深」
- 但 **TNS 很大、条数很多** → 大量浅违例，总量重
- 主战场之一：继续 `optDesign` / sizing / buffering / 拉近相关逻辑

### 3.2 mem2mem（Memory → Memory）

| 项 | 数值 |
|----|------|
| 全部 | **N/A** |

**判读：** 当前设计/分组里 **没有**（或未统计到）mem↔mem 路径，可忽略；不是“已收敛”。

### 3.3 mem2reg（Memory → 寄存器）

| 项 | 数值 |
|----|------|
| WNS | **+0.013 ns** |
| TNS | 0 |
| 违例 | **0** |

**判读：** **已满足**，本阶段不是优先项。

### 3.4 reg2cg（寄存器 → 时钟门控）

| 项 | 数值 |
|----|------|
| WNS | **+0.492 ns** |
| TNS | 0 |
| 违例 | **0** |

**判读：** margin 很充足，**健康**；ICG 相关 setup 本报告无压力。

### 3.5 reg2mem（寄存器 → Memory）

| 项 | 数值 |
|----|------|
| WNS | **−0.163 ns**（约 −163ps） |
| TNS | −1.279 ns |
| 违例 | **44 / 1449** |

**判读：**

- WNS = **全表 all 的最差**（−0.163），**超过 100ps 阈值**
- 违例条数不多（44），TNS 也不算巨大 → **少量但较深** 的问题
- 优先打开 **reg2mem** 最差 path：看是否到 memory 的 setup 约束紧、线长、驱动不足

---

## 4. 和 all / 其它 group 的关系

| 观察 | 说明 |
|------|------|
| **all WNS = reg2mem WNS = −0.163** | 整体最差由 **reg2mem** 拖住 |
| **all TNS ≈ −134** | 主要来自 **reg2reg（−67）+ in2reg（−69）**，不是 reg2mem |
| **in2reg** | WNS −0.101，刚踩在约 100ps 线上，TNS 也大，IO 约束/输入通路要盯 |
| **reg2out** | WNS −0.079，浅违例，条数 324 |

**策略一句话：**

> **修深度：先盯 reg2mem（拖 WNS）；修广度：盯 reg2reg + in2reg（拖 TNS/条数）。**  
> mem2reg / reg2cg 本报告可先放。

---

## 5. DRV 表

| DRV | Real 违例 | Worst Vio | 判读 |
|-----|-----------|-----------|------|
| max_cap | 0 | 0 | 干净 |
| **max_tran** | **3 nets（4 terms）** | **−0.064** | 少量 transition 违例 |
| max_fanout | 0 | 0 | 干净 |
| max_length | 0 | 0 | 干净 |

**判读：** DRV 整体较轻；先对这 3 条 max_tran 做 **sizing / 插 buffer**，避免 tran 差继续拖垮 data path delay。  
（相对 timing 的 6702 条 setup 违例，DRV 不是当前最大瓶颈。）

---

## 6. 综合结论与下一步

| 优先级 | 对象 | 原因 |
|--------|------|------|
| P0 | **reg2mem** | 决定 all WNS（−163ps） |
| P1 | **reg2reg** | 违例最多、TNS 很大 |
| P1 | **in2reg** | TNS 很大，WNS≈−100ps |
| P2 | max_tran（3 条） | 清 DRV，护时序 |
| — | mem2reg / reg2cg | 已过 |
| — | mem2mem | N/A |

建议动作：

```tcl
report_timing -path_group reg2mem -max_paths 50
report_timing -path_group reg2reg -max_paths 50
# 修 max_tran / setup：optDesign -preCTS -drv 后再 optDesign -preCTS
```

复跑后对比：all / reg2mem 的 **WNS**，以及 reg2reg / in2reg 的 **TNS、Violating Paths**。

---

## 7. 一句话总结

> 本报告 setup **未收敛**：最差在 **reg2mem（WNS −0.163）**；量大在 **reg2reg + in2reg**。  
> **mem2reg / reg2cg 已过**；**mem2mem 无数据**。DRV 仅少量 **max_tran**。

---

## 相关文档

- [Placement 任务 · 看报告 / timing](../placement/placement-task.md)
- [Setup WNS/TNS](../2026_07_19/setup-wns-tns.md)
- [Summary：DRV / Density / Overflow](../2026_07_16/summary-report-drv-density-overflow.md)
- [Clock Path 与 Data Path](./clock-path-and-data-path.md)

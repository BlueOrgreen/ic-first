# Placement 后 timeDesign -preCTS 报告（2026-09-04）

> 日期：2026-09-04  
> 来源：截图识别整理（picture-tcl）  
> 阶段：Placement / PreCTS

---

## 说明

2026-09-04 做完 placement 后的两张实操截图：

- **图 1**：`timeDesign -preCTS` 的 **timeDesign Summary**（命令与数字照录）
- **图 2**：`reportCongestion -overflow -hotSpot`（命令照录 + 解析）

---

## 图 1：timeDesign Summary

![2026-09-04 placement 后 timeDesign -preCTS 汇总](./images/placement-timedesign-prects-0904.jpg)

```tcl
innovus 103> timeDesign -preCTS -idealClock -pathReports -drvReports -slackReports -numPaths 50 -prefix preCTS -outDir ../report/preCTS
```

【回显】Setup view：`cortexa7core_view_cmax`

| Setup mode | all | reg2reg | in2reg | reg2cg | reg2mem | in2mem | reg2out / default |
|------------|-----|---------|--------|--------|---------|--------|-------------------|
| WNS (ns) | −0.010 | −0.007 | −0.010 | −0.005 | −0.001 | 1.128 | 0.000 / N/A |
| TNS (ns) | −0.259 | −0.208 | −0.010 | −0.039 | −0.001 | — | — |
| Violating Paths | 151 | 127 | 2 | 21 | 1 | — | — |
| All Paths | 32656 | — | — | — | — | — | — |

| DRVs | Real / Nr nets(terms) | Real / Worst Vio | Total / Nr nets(terms) |
|------|----------------------|------------------|------------------------|
| max_cap | 0 | 0.000 | 1 |
| max_tran | 0 | 0.000 | 0 |
| max_fanout | 708 | −43 | 733 |
| max_length | 0 | 0.000 | 0 |

```
Density: 56.576%
Routing Overflow: 0.01% H   0.01% V

Total CPU time: 15.09 sec
Total Real time: 15.0 sec
Total Memory Usage: 3835.445312 Mbytes
```

报告目录：`../report/preCTS`

结束后提示符：`innovus 104>`

> **转录注记**
> - 命令行按原图拼成一行（未改选项顺序）。
> - Setup 表里 `reg2out` / `default` / `in2mem` / `mem2reg` 的 TNS、Violating Paths、All Paths，以及各 group 的 All Paths（除 `all` 外）在截图里未完整读清，表中记为 `—`，未补数。
> - `in2mem` WNS `1.128`、`reg2out`/`default` 的 `0.000` / `N/A` 按可见单元格照录。

---

## 图 2：reportCongestion -overflow -hotSpot

![2026-09-04 placement 后 congestion / hotSpot](./images/placement-reportcongestion-hotspot-0904.jpg)

```tcl
innovus 104> reportCongestion -overflow -hotSpot
```

【回显】

```
Total Usage: 19.8% H, 18.3% V
  (2.259e+06um H, 1.834e+06um V)  (2509925 H, 2037902 V)

Total Overflow: 152
  78 (0.01% H), 74 (0.01% V)
```

| Remain | H | H % | V | V % |
|--------|---|-----|---|-----|
| −5 | 1 | ~0.00% | 0 | 0.00% |
| −4 | 4 | ~0.00% | — | — |
| −1 | ~30 | ~0.01% | — | — |
| 5 | 672940 | **97.07%** | 656504 | **94.70%** |

| HotSpot | 数值 |
|---------|------|
| max hotspot (normalized) | 0.00 |
| total hotspot (normalized) | 0.00 |

```
Local HotSpot Analysis: normalized max congestion hotspot area = 0.00
```

> **转录注记**
> - Remain 表中间行（−3〜4，以及部分 V 列）窗口里未完整读清，记为 `—` / 约数，未补全。
> - 提示符接在图 1 的 `innovus 104>` 之后，与当日会话顺序一致。

### 解析

这条命令看的是 placement 之后 **Early Global Route** 估出来的可绕性：全局 overflow + 局部 hotspot。`Overflow = Demand − Capacity`（需求 track − 可用 track）。

| 看什么 | 本图数字 | 怎么读 |
|--------|----------|--------|
| **Total Usage** | 19.8% H / 18.3% V | 全局只用了约两成走线资源，余量很大 |
| **Overflow** | 152（78 H / 74 V）→ **0.01% H / 0.01% V** | 和 图 1 Summary 里的 `Routing Overflow: 0.01% H  0.01% V` 对得上 |
| **Remain < 0** | −5〜−1 只有个位数〜几十格 | 真正「需求 > 供给」的 Gcell 极少 |
| **Remain = 5** | H **97.07%**、V **94.70%** | 绝大部分格子还剩 ≥5 条 track，很空 |
| **HotSpot** | normalized max / total **0.00** | 没有成片聚集的拥塞热点 |

和本仓库口径对照：

- Placement 笔记：28nm **overflow 不大于 1%** 一般没问题（本例 0.01%）
- 术语表：overflow **1.5% 内**大概率可绕通；最差 5 个 hotspot 都 **< 150** 就认为没有严重聚集。本图归一化 hotspot 已经是 **0.00**

一句话：**overflow 可忽略、没有 hotspot，placement 的 physical / 可绕性这边是干净的。** 后面 route 主要盯 timing / DRV（图 1 里 max_fanout 708 还在），不是拥塞。

若以后 overflow 明显 > 1%，或 hotspot 分数起来，再查 macro 间距、channel、density 热点，回头改 floorplan / placement / blockage。

---

## 相关笔记

- [Placement 任务](./placement-task.md) —— 本阶段大纲；「Placement 之后看报告」
- [Placement 阶段：做什么、看什么](./placement-timing-physical-checks.md) —— setup / DRV / congestion / density
- [Placement 后：Setup 判据与 DRV](./placement-drv-max-tran-cap.md) —— WNS 50ps 分界、max_tran / max_cap
- [WNS/TNS path group 报告分析](../2026_08_04/wns-tns-pathgroup-report-analysis.md)
- [Summary：DRV / Density / Overflow](../2026_07_16/summary-report-drv-density-overflow.md)
- [timeDesign -preCTS](../../命令集合/timedesign-prects.md)
- [Placement 脚本 · reportCongestion](../../命令集合/placement-command.md)

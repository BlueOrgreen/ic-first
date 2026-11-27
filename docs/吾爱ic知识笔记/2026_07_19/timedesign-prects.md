# timeDesign -preCTS 这条命令是什么意思

> 日期：2026-07-19  
> 来源：学习问答整理

---

## 问题

```tcl
timeDesign -preCTS -pathReports -drvReports -slackReports \
  -numPaths 50 -prefix DTMF_CHIP_preCTS -outDir timingReports
```

这个指令是什么意思？

---

## 解答

这是 Innovus 里的 **时序分析 / 出报告** 命令：在 **PreCTS** 阶段做一次 STA，并把 path、DRV、slack 等报告写到指定目录。

---

## 1. 整句在干什么

| 部分 | 含义 |
|------|------|
| `timeDesign` | 跑时序分析，生成 timing report |
| `-preCTS` | 按 **CTS 之前** 的模型分析（时钟多为理想 / uncertainty 预算） |
| `-pathReports` | 输出 **path** 级时序路径报告 |
| `-drvReports` | 输出 **DRV** 报告（max_tran / max_cap / max_fanout 等） |
| `-slackReports` | 输出 **slack** 汇总报告（WNS/TNS 等） |
| `-numPaths 50` | 每类报告最多列出 **50** 条路径 |
| `-prefix DTMF_CHIP_preCTS` | 报告文件名前缀 |
| `-outDir timingReports` | 报告写到 `timingReports/` 目录 |

---

## 2. 各选项拆解

### `timeDesign`

Innovus 内建的 timing 检查命令（不是 PT 那种 signoff STA，但用于 PR 各阶段看时序是否收敛）。常见于 Placement 后、CTS 前/后、Route 后。

### `-preCTS`

告诉工具：当前是 **PreCTS** 阶段。

- 时钟树还没建好  
- skew 多用 `set_clock_uncertainty` 等预算代替  
- 用来判断 **Placement 后、进 CTS 前** 时序是否已经基本 OK  

对应笔记：PreCTS = CTS 之前，时钟理想化 / 用 uncertainty 预算。见 [PreCTS 与 PostCTS](../2026_07_14/prects-postcts.md)。

### `-pathReports` / `-drvReports` / `-slackReports`

| 开关 | 报告内容 |
|------|----------|
| `-pathReports` | 具体 timing path（launch → data → capture） |
| `-drvReports` | Design Rule Violations：transition、capacitance、fanout 等 |
| `-slackReports` | 各 path group 的 WNS、TNS、违例数等汇总 |

### `-numPaths 50`

每个视图/类别最多报 **50** 条最差路径，避免报告过大。

### `-prefix` / `-outDir`

生成类似：

```
timingReports/DTMF_CHIP_preCTS_*.rpt
```

`DTMF_CHIP` 是设计名，`preCTS` 标明阶段，方便和 postCTS / postRoute 报告区分。

---

## 3. 在流程里什么时候用

```
place_opt_design
    ↓
timeDesign -preCTS ...     ← 本条：看 Placement 后时序
    ↓
ccopt_design               ← 再建时钟树
    ↓
timeDesign -postCTS ...    ← CTS 后再查一遍
```

目的：进 CTS 前先确认 setup/DRV 是否已有大问题；若 PreCTS 已经很差，先修 Placement，别急着建树。

---

## 4. 面试一句话

> `timeDesign -preCTS ...` = 在 CTS 前对当前设计做时序分析，并输出 path / DRV / slack 报告到 `timingReports/`，前缀 `DTMF_CHIP_preCTS`，最多看 50 条路径。

---

## 延伸阅读

- [PreCTS 与 PostCTS](../2026_07_14/prects-postcts.md)
- [Summary Report：DRV / Density / Overflow](../2026_07_16/summary-report-drv-density-overflow.md)
- [吾爱 IC 培训笔记（三）](../2026_07_13/three-2026-07-13.md)（`timeDesign` 命令）
- [41 - STA Timing Paths 入门](../../41-sta-timing-paths-入门.md)

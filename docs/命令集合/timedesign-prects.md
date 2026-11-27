# `timeDesign -preCTS`（Placement 后时序检查）

> 工具：Cadence Innovus  
> 来源：学习截图命令整理  
> 阶段：Placement 之后、CTS 之前（PreCTS）

---

## 截图

![timeDesign -preCTS 命令](./images/timedesign-prects.png)

---

## 命令

```tcl
timeDesign -preCTS -idealClock -pathReports -drvReports -slackReports -numPaths 50 -prefix preCTS -outDir ../report
```

---

## 一句话

对 **PreCTS** 阶段做一次时序/DRV 分析：按 **理想时钟** 算，并输出 path / DRV / slack 报告到 `../report`，文件名前缀 `preCTS`。

---

## 拆解

| 选项 | 含义 |
|------|------|
| `timeDesign` | Innovus 内做时序分析并出报告 |
| `-preCTS` | 分析场景定为 **CTS 之前**（Placement 后） |
| `-idealClock` | 时钟按 **理想时钟** 处理：无真实插树延迟、skew≈0（PreCTS 常规做法） |
| `-pathReports` | 出详细 **timing path** 报告 |
| `-drvReports` | 出 **DRV** 报告（max transition / max capacitance 等） |
| `-slackReports` | 出 **slack** 汇总报告 |
| `-numPaths 50` | 每类检查报告最差的 **50** 条 path |
| `-prefix preCTS` | 报告文件名加前缀 `preCTS`，便于区分阶段 |
| `-outDir ../report` | 报告写到上一级目录的 `report/` |

---

## 为什么 PreCTS 要用 `-idealClock`

此时还没建时钟树，真实 latency / skew 未知。用理想时钟可以：

- 先看 **数据通路** 是否大体收敛  
- 避免把「还没做 CTS」造成的时钟不确定性当成真实问题  

真正的时钟 skew/latency 要等 **PostCTS / PostRoute** 再用传播时钟（propagated clock）看。

---

## 输出大概在哪

报告目录：`../report/`（相对当前 Innovus 工作目录）。

典型文件名会带 `preCTS` 前缀，例如 path / slack / drv 相关 `.rpt`（具体文件名以工具版本为准）。

---

## 流程位置

```
place_opt_design（摆单元 + 优化）
        ↓
timeDesign -preCTS -idealClock …   ← 本命令
        ↓
CTS / clock_opt
        ↓
timeDesign -postCTS …
```

---

## 相关文档

- [吾爱笔记 · PreCTS 与 PostCTS](../吾爱ic知识笔记/2026_07_14/prects-postcts.md)
- [吾爱笔记 · Placement 任务](../吾爱ic知识笔记/placement/placement-task.md)

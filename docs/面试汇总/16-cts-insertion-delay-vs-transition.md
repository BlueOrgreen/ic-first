# 16 - Target Insertion Delay ≠ Max Transition（概念辨析）

> 面试向 · 易混对辨析 · 配合 [07 - Timing Report：Latency 与 CTS](./07-timing-report-latency-cts.md)、[18 - CTS 的 tree 怎么调](./18-cts-tree-tuning.md) 阅读

[← 面试汇总目录](./README.md) | [上一篇：Place/CTS/Route Timing 一致性](./15-place-cts-route-timing-consistency.md) | [返回文档索引](../README.md)

---

## 原始问题

> CTS 建树时的 target insertion delay 我理解就是 clock 的 max transition，是吗？

---

## 一句话答案

**不是：insertion delay（latency）是时钟从根到叶的路径传播延迟，管"什么时候到"；transition（slew）是节点上时钟边沿的斜率，管"边沿长什么样"——前者是 CTS 的 target，后者是 DRV 约束，两个量纲不同的东西。**

---

## 一、对比表

| | **Insertion delay（latency）** | **Transition（slew）** |
|---|---|---|
| 是什么 | 时钟**路径的传播延迟**：从时钟根（定义点）到某个 flop 的 CK pin，一路 buffer/线累计走了多久 | 时钟**边沿自己的斜率**：某个节点上电平从低爬到高有多快（如 30%~70% 的时间） |
| 对象 | 一条**路径**（根→叶） | 一个**节点上的波形** |
| 回答的问题 | "时钟边沿**几点钟到**这个 flop" | "边沿**爬得多快**" |
| CTS 里的角色 | **target**（目标之一：树建多深） | **DRV 约束**（max transition：边沿不许太慢） |

```
时钟根 ●───buf───buf───buf───● flop1 CK pin
      └────────────────────┘
        这段的累计延迟 = insertion delay（路径属性）

某个节点上的时钟波形：
      ┌─────┐
     /      │   ← 这条边的上升时间 = transition（波形属性）
    /       │
───┴───────┴───
```

一句话区分：**insertion delay 管"什么时候到"，transition 管"边沿长什么样"**。

---

## 二、有联系，但不是一回事

- transition 慢 → 沿路每个 buffer 的 cell delay 变大 → **insertion delay 跟着变大**。所以 max transition 是**约束**，insertion delay 是约束之下的**结果 / 目标**；
- CTS 建树时同时管三件事：**树多深（target latency）、树多平（target skew）、边沿多好（max transition）**——三个并列的旋钮，不是同一个。

---

## 三、上下文澄清

"target insertion delay 要对齐 placement 阶段的假设"指的是：preCTS 阶段 ideal clock 用 `set_clock_latency` 给了个**估计的 insertion delay**，CTS 建出来的**实际树深**要和这个估计同量级——postCTS 切 propagated 时 timing 才不会整体漂移。这说的是**路径延迟量级对齐**，跟 transition 无关。

报告命令也能分开看：latency 用 `report_clock_timing -type latency`，skew 用 `-type skew`，transition 是 timing report 里的 slew 值 / `check_timing` 的 DRV 项。

---

## 面试一句话版

> insertion delay 是时钟从根到叶的路径延迟（管到达时刻），transition 是边沿斜率（管波形质量）；前者是 CTS 的 target，后者是 DRV 约束——transition 慢会推大 insertion delay，但两者不是一个量。

---

## 相关笔记

- [07 - Timing Report：Latency 与 CTS](./07-timing-report-latency-cts.md) —— latency 在报告里怎么看
- [18 - CTS 的 tree 怎么调](./18-cts-tree-tuning.md) —— 两个 target 都在旋钮清单里
- [report_clock_timing -type latency](../命令集合/report-clock-timing-latency.md) —— 实操命令
- [CTS 概念串讲](../吾爱ic知识笔记/cts/basic.md) —— skew / skew group / useful skew

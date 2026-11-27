# 15 - Place / CTS / Route 的 Timing 一致性怎么调

> 面试向 · 流程全局观题型 · 配合 [12 - 不同阶段 clock uncertainty](./12-clock-uncertainty-by-stage.md)、[PreCTS 与 PostCTS](../吾爱ic知识笔记/2026_07_14/prects-postcts.md)、[Innovus vs PT Uncertainty](../吾爱ic知识笔记/starrc/innovus-vs-pt-uncertainty-consistency.md) 阅读

[← 面试汇总目录](./README.md) | [上一篇：温度反转效应](./14-temperature-inversion.md) | [返回文档索引](../README.md)

---

## 原始问题

> place，cts 和 route 的 timing 一致性是如何调整的？

---

## 一句话答案

**一致性问题的根源是三个阶段"知道的信息量"不同（时钟 ideal→propagated、RC 估计→提取）；调整的本质 = 让估计贴近现实 + 在估计里预埋递减的 margin：时钟线切 propagated、uncertainty 降档，数据线等真实 RC、hold 集中 postroute，实现比签核略严，每阶段 timeDesign 对表。**

---

## 一、为什么会不一致：信息精度台阶

| 阶段 | 时钟模型 | 互连延迟 | 状态 |
|------|----------|----------|------|
| Place（preCTS） | **ideal clock**：insertion delay 用估计值，uncertainty 含预估 skew | **估计 RC**（按摆位算 virtual route） | 全是估计，最乐观 |
| PostCTS | **propagated clock**：真实 clock tree，skew / latency 变真 | 仍估计 RC | 时钟落地 |
| PostRoute | propagated | **extracted RC**（真实寄生） | 最接近签核 |

如果 placement 阶段的估计和后面"落地"的差距大，每往前一步 timing 就掉一截——**一致性就是控制这个落差**。

---

## 二、调整手段：时钟、数据两条线 + margin 设计

### ① 时钟线的台阶切换

- **preCTS**：`set_clock_latency -source` 给一个**估计的 insertion delay**，`set_clock_uncertainty` 给大值（jitter + 预估 skew + margin）；
- **CTS 后**：切 `set_propagated_clock`（真实树），**去掉估计 latency**；uncertainty **降一档**（skew 已是真的，减掉预估 skew，只剩 jitter + margin）；
- 关键耦合：CTS 建树时的 **target insertion delay / skew 要对齐 placement 阶段的假设**——否则树一长、latency 大变，setup 全漂。

### ② 数据线：估计 RC → 提取 RC

- placement 优化时就带着**基于实际摆位的估计 RC**（virtual route），不是拍脑袋的 wireload；
- route 后 extract 出真实寄生，`optDesign -postRoute` 用它修残留 violation；
- **hold 修复集中在 postroute**——RC 没变真之前修 hold 容易白修或修过头。

### ③ Margin 递减收敛（一致性的核心设计）

- uncertainty 台阶：preCTS 大 → postCTS 小 → postroute 更接近签核值；
- **实现工具比签核工具略严**：Innovus 里 uncertainty 比 PT 收紧约 10~20 ps——预防"实现过了、签核挂了"的跨工具不一致；
- placement 的优化 target 留出余量给 CTS / route 消耗（展开见 [17](./17-placement-margin-for-cts-route.md)）。

### ④ 阶段间"对表"

每阶段 `timeDesign` 抓 WNS / TNS（分 path group）对比上一阶段：落差在预期内（每步掉一点是正常的）就继续；**掉得反常就回上一阶段查**——比如 CTS 后 setup 大掉 → 树太长 / skew 失控 → 回 placement 收 cluster 或重做 CTS，而不是硬在后面修。

---

## 30 秒面试版收口

> 三阶段一致性靠"信息精度台阶"管理：时钟从 ideal 加大 uncertainty 起步，CTS 后切 propagated、uncertainty 降档；互连从摆位估计 RC 到 route 后提取 RC，hold 放到 postroute 集中修；同时实现工具比签核略严 10~20 ps 留跨工具余量。每阶段用 timeDesign 对表，掉量反常就回上一阶段，而不是在最后硬修。

---

## 相关笔记

- [12 - 不同阶段 clock uncertainty](./12-clock-uncertainty-by-stage.md) —— uncertainty 台阶的具体数值依据
- [17 - Placement 留余量给 CTS/Route](./17-placement-margin-for-cts-route.md) —— 本篇 ③ 的展开
- [PreCTS 与 PostCTS](../吾爱ic知识笔记/2026_07_14/prects-postcts.md) —— 阶段划分与 uncertainty 差异
- [Innovus vs PT Uncertainty](../吾爱ic知识笔记/starrc/innovus-vs-pt-uncertainty-consistency.md) —— 跨工具 margin
- [timeDesign -preCTS](../命令集合/timedesign-prects.md) / [PostCTS 脚本](../命令集合/postcts-command.md) —— 对表用的报告命令

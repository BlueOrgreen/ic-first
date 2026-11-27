# 17 - Placement 优化 Target 留余量给 CTS / Route 消耗

> 面试向 · 承接 [15 - Place/CTS/Route Timing 一致性](./15-place-cts-route-timing-consistency.md) 的 margin 展开 · 配合 [12 - 不同阶段 clock uncertainty](./12-clock-uncertainty-by-stage.md) 阅读

[← 面试汇总目录](./README.md) | [上一篇：Target Insertion Delay ≠ Max Transition](./16-cts-insertion-delay-vs-transition.md) | [返回文档索引](../README.md)

---

## 原始问题

> 给解释下 placement 的优化 target 留出余量给 CTS/route 消耗。

---

## 一句话答案

**placement 阶段看到的 timing 是最乐观的，后面 CTS / route 各收一笔"现实税"——优化时用正的 target slack + 大一号的 preCTS uncertainty + 物理资源余量把税提前存进去，让 postRoute 正好贴线过，而不是每步都爆一次。**

---

## 一、为什么后面一定会"吃"掉一段

| 往后走一步 | 进来的"现实" | timing 怎么变 |
|------------|--------------|----------------|
| placement → postCTS | 真实时钟树替换 ideal 估计：insertion delay 变真、skew 出现、clock buffer 插进来占资源挤数据路径 | setup 掉一截 |
| postCTS → postRoute | 提取 RC 替换估计 RC（估计通常偏乐观）、congestion 绕线 detour、via 增多、DRV 修复 | setup 再掉一截 |

如果 placement 把 WNS 修到 **0** 才收手，后面任何一点 degradation 都直接变负——而 postroute 阶段手里只剩细粒度 ECO，修起来又贵又难，通常只能回头重跑 placement，白白多一轮迭代。

理想的样子是一个**递减瀑布**（数字示意）：

```
placement 收口   WNS = +0.15   ← 留的余量
postCTS          WNS = +0.06   ← 树进来吃掉一截
postRoute        WNS =  0.00   ← 真实 RC 再吃一截，刚好收口
```

余量 = 后两步预计掉量之和，刚好被消耗完，最后一步贴着 0 过线——这是 [timing 一致性](./15-place-cts-route-timing-consistency.md)的完整形态。

---

## 二、余量怎么"留"——三个层面

| 手段 | 做法 | 说明 |
|------|------|------|
| **target slack** | 优化目标不设 0，设正值（Innovus 如 `setOptMode -setupTargetSlack 0.15`） | 最直接的预算控制；hold 方向慎用（别过早修 hold） |
| **uncertainty 台阶**（最主要） | preCTS 的 uncertainty 给大（jitter + 预估 skew + margin），postCTS 降档 | 工具按"更严的假设"去修，真实树进来比假设好，余量自动兑现 |
| **物理资源余量** | util 别拉满、congestion 留余量（`congEffort`）、给 clock buffer / detour 留通道 | CTS 的 buffer、route 的绕线都要占地方；placement 挤太满，后面想插也插不进 |

留多少看**历史数据**：每轮迭代统计本项目 postCTS / postRoute 的典型掉量（28nm 量级一般是每步十几到几十 ps），下一轮 placement 的 target 就照这个和去留。

---

## 一句话版

> placement 的 0 slack 是假 0——后面两步各要收一笔"现实税"；优化时用正的 target slack + 大一号的 preCTS uncertainty 把税提前存进去，让 postRoute 正好贴线过，而不是每步都爆一次。

---

## 相关笔记

- [15 - Place/CTS/Route Timing 一致性](./15-place-cts-route-timing-consistency.md) —— 本篇所属的上层框架
- [12 - 不同阶段 clock uncertainty](./12-clock-uncertainty-by-stage.md) —— uncertainty 台阶的数值依据
- [Placement 前脚本](../命令集合/placement-command.md) / [timeDesign -preCTS](../命令集合/timedesign-prects.md)

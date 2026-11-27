# 19 - Place 阶段预留 Margin 是怎么做的

> 面试向 · 承接 [17 - Placement 留余量给 CTS/Route](./17-placement-margin-for-cts-route.md) 的实操版（概念 → 具体怎么做）· 配合 [12 - 不同阶段 clock uncertainty](./12-clock-uncertainty-by-stage.md)、[Placement 脚本 04_placeopt](../命令集合/placement-command.md) 阅读

[← 面试汇总目录](./README.md) | [上一篇：CTS 的 tree 怎么调](./18-cts-tree-tuning.md) | [返回文档索引](../README.md)

---

## 原始问题

> place 阶段预留 margin 是怎么做的？

---

## 一句话答案

**Margin 不是单独一条命令，而是几层"让工具看到比真实更差的 timing"叠出来的：uncertainty 台阶（给 CTS）+ derate/OCV/SI 悲观口径（给 PT 签核）+ 可选的 `setupTargetSlack`（字面余量）+ 物理资源余量（给 clock buffer 和绕线）——本质都是让工具把情况看得比真实更糟，等真实进来时正好贴线。**

以自己的 `04_placeopt.tcl` 为例，前三层其实已经埋在脚本里。

---

## 一、第一层：uncertainty 台阶（给 CTS 的主余量）

```tcl
set_clock_uncertainty -setup 0.150 [get_clocks CLKIN]
```

- 这 0.15 ns 里装的是 **jitter + 预估 skew + margin**；
- 工具按"更严的时钟假设"优化（看到的 timing 比真实差）→ 修得更狠 → **余量存进去**；
- CTS 之后真实树进来、uncertainty 降档（减掉预估 skew 那块），存的余量兑现——"存进去 → 释放"的闭环。

## 二、第二层：derate 系数（跨工具 margin，给 PT 签核的）

```tcl
set_timing_derate -delay_corner …cmax -early 0.952 -late 1.048 -clock
set_timing_derate -delay_corner …cmax -late 1.081 -data
set_timing_derate -delay_corner …cmin -early 1 -late 1.151 -clock
```

OCV derate 把 launch 拉慢、capture 拉快（对 setup 更悲观）。实现阶段比签核严；签核时 derate 用 foundry 文档的规范值，通常更松——**松出来的就是余量**，防"实现过了、PT 签核挂"。

## 三、第三层：悲观模型贴近签核（防口径差）

```tcl
setAnalysisMode -analysisType onChipVariation -cppr both
setDelayCalMode -siAware true
```

SI-aware、OCV+CRPR——实现阶段算 delay 的口径尽量和签核一致；**口径差本身就是看不见的负 margin**。

## 四、可选的显式旋钮

```tcl
setOptMode -setupTargetSlack 0.1    ;# 优化目标不是 0，是 +0.1
```

最"字面意义"的留余量：工具收口直接奔 +0.1 slack 去。hold 方向的 `-holdTargetSlack` 慎用——preCTS 修 hold 容易白修。

## 五、物理余量（timing margin 之外的另一半）

| 脚本动作 | 留的资源余量 |
|----------|--------------|
| `setDesignMode -bottomRoutingLayer 2 -topRoutingLayer 9` | 层范围给足，拥塞估计才真实 |
| `setPlaceMode -place_detail_legalization_inst_gap 2` | legalize 留 cell 间隙 |
| `reportCongestion -overflow -hotSpot` | place 后**检查**拥塞余量——有热点说明余量已被吃光，route 要绕 |
| （floorplan 决定）util 不拉满 | CTS 的 clock buffer、route 的 detour 都要有地方放 |

---

## 一句话版

> Place 的 margin 三层"悲观"（uncertainty 台阶 / derate / OCV+SI 口径）加一个可选 target slack，再配物理资源余量——工具把情况看得比真实糟多少，真实进来时就有多少缓冲。

---

## 相关笔记

- [17 - Placement 留余量给 CTS/Route](./17-placement-margin-for-cts-route.md) —— 本篇的概念篇（为什么留、留多少）
- [15 - Place/CTS/Route Timing 一致性](./15-place-cts-route-timing-consistency.md) —— margin 所在的上层框架
- [12 - 不同阶段 clock uncertainty](./12-clock-uncertainty-by-stage.md) —— 台阶数值依据
- [Placement 脚本 04_placeopt](../命令集合/placement-command.md) —— 本篇脚本的完整转录与解析
- [Innovus vs PT Uncertainty](../吾爱ic知识笔记/starrc/innovus-vs-pt-uncertainty-consistency.md) —— 跨工具 margin

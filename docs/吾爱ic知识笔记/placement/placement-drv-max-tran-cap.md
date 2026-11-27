# Placement 后的检查：Setup Timing 判据与 DRV 指标

> 日期：2026-08-18  
> 来源：学习问答整理

---

## 问题

1. Placement 后要检查 **setup timing** 和 **DRV** 是否符合预期——timing violation 怎么判断要不要修？
2. DRV 检查看哪些指标？**max_transition** 出现违例可能是什么原因？

---

## 解答

### 总览：placement 收工检查两件事

| 检查项 | 看什么 | 判据 / 处理 |
|--------|--------|------------|
| **Setup timing** | WNS（最差负时序裕量） | \|WNS\| ≤ **50ps** 先不管，等 PT 阶段再修；超出则 `optDesign -incr` 优化 |
| **DRV** | max_cap / max_transition / max_length / max_fanout | **max_cap、max_transition 是硬指标**，必须清干净 |

（physical 侧的 congestion map / density map 见：[Placement 阶段：做什么、看什么](./placement-timing-physical-checks.md)）

---

## 1. Setup timing：看 WNS，50ps 是分界线

| WNS 情况 | 处理 | 理由 |
|----------|------|------|
| 违例在 **50ps 以内** | **不用管**，等 PT 阶段检查出 violation 再修 | placement 的时序是预估口径，小波动后面自然会变，追着修没意义 |
| 违例**超出 50ps** | `optDesign -incr` 增量优化 | 已是真问题， placer 摆位 / size swap / 插 buffer 能救 |

**为什么 50ps 内可以先放：**

- placement 阶段没有真实绕线，delay 基于**预估 RC（virtual route）**，时钟也还是理想/初估状态——这个口径下 ±50ps 量级的 violation，到 CTS / route 之后可能变大也可能自己消失
- 签核口径在 **PT（PrimeTime）**：那边报出来的 violation 才是要真修的
- 所以策略是：**placement 只拦"明显的坏"（>50ps），小尾巴留给签核前统一处理**

```tcl
# Innovus：在已有 placement 基础上增量优化（不推倒重来）
optDesign -incr
```

50ps 是**经验阈值**（项目/导师口径），不是工具规定；不同项目 margin 要求不同，跟自己项目的约定走。

---

## 2. DRV 检查：四个指标，两个硬的

| 指标 | 含义 | 软硬 |
|------|------|------|
| **max_cap** | net 上总电容不超限 | **硬指标** |
| **max_transition** | 信号翻转时间（slew）不超限 | **硬指标** |
| **max_length** | net 连线长度不超限 | 相对软，引导性 |
| **max_fanout** | 一个 driver 带的 load 数不超限 | 相对软，可配置 |

**硬指标 = 库里写死的 limit，签核要清零；软指标更多是引导工具往好的方向摆。**

### 报告怎么读：Nr nets / (terms) / Real / Total / Worst Vio

`optDesign` / `timeDesign` 汇总里的 DRV 表长这样（课程项目报告示例）：

```text
DRVs          | Real                     | Total
              | Nr nets(terms) Worst Vio | Nr nets(terms)
--------------+--------------------------+----------------
max_cap       | 57 (57)        -0.034    | 59 (59)
max_tran      | 0 (0)          0.000     | 0 (0)
max_fanout    | 645 (645)      -43       | 670 (670)
max_length    | 0 (0)          0         | 0 (0)

Density: 60.391%
```

`Nr` = **Number of**（……的个数）：

| 标签 | 含义 |
|------|------|
| **Nr nets** | 该类检查**违例的 net 条数** |
| **(terms)** | 括号里 = **违例 terminal（pin）个数**。一条 net 可能挂多个违例 pin，所以两个数可能不等；本例恰好相等——max_cap 看的是 driver 总负载，一条 net 一个输出端，天然 1 net ↔ 1 term |
| **Real** | **真实违例**：按当前实际摆放（已 legalize）坐实的，工具真正要修的 |
| **Total** | **Real + Estimated**：再算上按预估口径（virtual route / 估算 RC）报出的疑似违例，真绕线后可能消失也可能坐实（有的报告把 Estimated 单列，含义相同） |
| **Worst Vio** | 最差一条的**超限量**（负值 = 超了多少；cap 按电容量、fanout 按个数、tran 按时间） |

本例速读：

| 检查 | Real / Total | 怎么看 |
|------|--------------|--------|
| max_tran / max_length | 0 / 0 | 干净 |
| max_cap | 57 / 59（Worst −0.034） | 有违例但很浅；2 条只是预估口径（59 − 57） |
| **max_fanout** | **645 / 670（Worst −43）** | 大头：最差一条超 **43 个负载** → 典型 **HFN**（reset / scan_enable / test_mode），处理见第 6 节 |

同一份汇总下面还会打 **Density**（本例 60.391%）和 **Routing Overflow**。physical 侧判据：

- **Routing Overflow 不大于 1% 即没有问题**（H / V 方向，28nm 经验口径）——后续 global / detail route 一般能收敛
- 明显超 1% 再查 hotspot（macro 间距、channel、blockage）
- Density 看的是 Density Map **有没有成片红**，不是单看总数字

详见 [Placement（阶段笔记）：congestion / density 一节](./placement-task.md)。

---

## 3. 先看本质：max_cap / max_tran 怎么算出来的

Placement 阶段还没有真实绕线，用的是**预估 RC（virtual route）**：

```
总电容 ≈ 所有 load 的 pin cap + 预估线电容
transition ≈ f(驱动强度, 总电容)   ← 驱动电阻 × 总电容量级
```

所以违例原因逃不出三类：**负载太大、驱动太弱、线太长（或预估太悲观）**。

概念基础见：[Timing Constraint：Transition / Cap / Fanout](../2026_07_10/timing-constraint-transition-cap-fanout.md)

---

## 4. max_transition 违例的常见原因（按出现频率排）

两大直接来源：**floorplan 导致的**（macro 摆得差、距离远）、**面积不够 route detour 绕长线**（die 小、拥塞把线挤远）。

| 原因 | 违例特征 | 说明 |
|------|----------|------|
| **高扇出网络（HFN）没处理** | 集中在 reset / scan_enable / test_mode / enable 这类 net | 一个 driver 挂几十上百个 load，pin cap 累加直接爆 max_cap，slew 跟着恶化爆 max_tran。**数量最多的违例基本来自这里** |
| **floorplan 导致的长连线** | 在 macro↔macro、macro↔IO 的连线上 | macro 摆得差、channel 窄，driver 与 load 距离远，预估线电容大 |
| **面积不够 → route detour** | 拥塞区域附近 | die/core 太小、局部太挤，线被迫绕远，长度和电容一起涨 |
| **don't_use 限制太严** | 全网零星分布，工具"没药可选" | 把大驱动 buffer（X8/X16）或某 Vt 档屏蔽了，opt 只能挑小 cell 硬扛。相关：[setDontUse](../floorplan/setDontUse-before-floorplan.md) |
| **端口约束缺失** | 紧贴输入/输出 port | 没做 `set_driving_cell` / `set_input_transition` / `set_load`，端口 slew 默认值不合理 |
| **优化没跑或被锁住** | place 后没跑 opt 就检查 | 只做了粗放置；或 net/instance 上有 `don't_touch` / `size_only`，工具不许插 buffer、不许换 size |
| **预估悲观** | 个位数、margin 很小 | placement 的 RC 模型偏保守、detour 估计偏大，post-route 可能自己消失——但不能指望它消失 |

---

## 5. 排查三步

```
1. report：Innovus 用 timeDesign -drv（报 max_tran / max_cap / max_fanout）
2. 归类：把违例 net 拉出来看 —— 是 HFN？是 port 附近？是 macro 长连线？还是 detour？
3. 定性：个位数 → 交给 opt 修；成百上千 → 系统性问题，找根因
```

---

## 6. 修复（对症下药）

| 手段 | 做法 | 适用 |
|------|------|------|
| **让工具修（第一选择）** | `optDesign -incr`（增量）/ `optDesign -preCTS`（新流程 `place_opt_design`），必要时 `setOptMode -effort high`；修复手段就是插 buffer + size swap | 少量、零星违例；setup 超 50ps 同样先走这步 |
| **HFN：常量信号直接消掉** | 功能模式下 `set_case_analysis 0` 掉 test_mode / scan_enable → 从分析里消失，**零成本减违例第一招** | 违例集中在测试控制类 net |
| **HFN：真高扇出网络** | 确认没被 `don't_touch` 锁住，交给 opt 做 buffer 树，必要时手工/脚本搭 | reset 等真实 HFN |
| **放开 don't_use** | 确认 target library 里有足够强度的 buffer 可选 | 工具"没药可选"时 |
| **补端口约束** | `set_driving_cell` / `set_input_transition` / `set_load` 补齐 | 违例贴着 port |
| **回头改 floorplan** | 违例集中在 macro 之间 / macro↔IO 长连线、或 detour 造成的 → 挪 macro、加宽 channel、必要时加 die，比让 opt 硬插一串 buffer 有效，还省面积功耗 | 摆放/面积问题，不是 DRV 问题 |

---

## 7. 与 Floorplan 评估的关系

在"试摆评估 floorplan"的语境下，max_tran / max_cap 违例是一份**诊断信号**：

- 集中在 **macro 之间 / macro 到 IO** → floorplan 问题（距离 / channel），改摆放
- 集中在 **detour / 拥塞区** → 面积问题，die 或 channel 不够
- 集中在 **HFN** → 正常现象，交给正式 place_opt 处理
- **端口相关** → 约束问题，补 SDC

见：[Floorplan 好坏为何靠 Placement 检验](../floorplan/floorplan-check-via-placement.md)

---

## 一句话

> **Setup 看 WNS：50ps 以内先放（预估口径不准，等 PT 签核口径再修），超出就 `optDesign -incr`；DRV 看 max_cap / max_tran / max_length / max_fanout 四项，其中 max_cap 和 max_transition 是硬指标必须清零。max_tran 违例多来自 HFN 和长线——长线要么是 floorplan 摆得差，要么是面积不够被迫 detour。报告里 Nr nets = 违例 net 条数（括号 terms = 违例 pin 个数）；Routing Overflow 不大于 1% 即没有问题。**

---

## 相关笔记

- [Placement 阶段：做什么、看什么（Timing + Physical）](./placement-timing-physical-checks.md)
- [Placement（阶段笔记：指令 + 报告判读）](./placement-task.md)
- [Setup WNS/TNS](../2026_07_19/setup-wns-tns.md)
- [Timing Constraint：Transition / Cap / Fanout 基础](../2026_07_10/timing-constraint-transition-cap-fanout.md)
- [Data Transition 和 Clock Transition 的区别与设置](../2026_08_20/data-transition-vs-clock-transition.md)
- [Summary Report：DRV / Density / Overflow](../2026_07_16/summary-report-drv-density-overflow.md)
- [Floorplan 好坏为何靠 Placement 检验](../floorplan/floorplan-check-via-placement.md)
- [setDontUse 与 target library](../floorplan/setDontUse-before-floorplan.md)

# 13 - postCTS 的 path 怎么 qualify + all_fanin / all_fanout

> 面试向 · 承接 [06 - Timing 怎么分析](./06-timing-analysis-problematic-paths.md) 的 postCTS 专版 · 配合 [24 - CTS 入门](../24-cts-入门.md)、[07 - Timing Report：Latency 与 CTS](./07-timing-report-latency-cts.md)、[52 - Clock Skew](../52-clock-skew-入门.md) 阅读

[← 面试汇总目录](./README.md) | [上一篇：不同阶段 clock uncertainty](./12-clock-uncertainty-by-stage.md) | [返回文档索引](../README.md)

---

## 原始问题

> 怎么分析 CTS（postCTS）之后的 path？怎么判断它 quali/真问题值不值得修？

---

## 一句话答案

**CTS 之后时钟从 ideal 变真实（latency/skew 实测、uncertainty 变小、hold 冒出来、还被 CCOpt 打了 useful skew），所以 qualify 一条 path 的判据和 preCTS 不同：先把负 slack 的 path 过「五道门」，再用 all_fanin / all_fanout 追扇入/扇出找根因，最后才决定是改约束还是改实现。**

---

## 一、postCTS 的语境变了

| 与 preCTS 的区别 | 对判定的影响 |
|------------------|--------------|
| 时钟**已 propagate**（set_propagated_clock） | skew/latency 从报告里实测，不再是 uncertainty 预算 |
| **uncertainty 变小**（setup 只剩 jitter+margin） | 同样的 slack 在 postCTS 更像「真实时序」 |
| **hold 大量冒出来** | postCTS 主战场是 **hold**，不是 setup |
| **CCOpt 打了 useful skew** | 有些 skew 是**故意**设计的，不能当 bug 盲目修平 |
| 有 **ICG / 门控分支** | clock gating check、reg2cg 类路径要单独判 |

---

## 二、qualify 的通用工作流（自上而下）

```
① 全局：postCTS 的 setup / hold 分开看 WNS、TNS、违例条数
        ↓
② 分组：reg2reg / reg2cg(ICG) / in2reg / reg2out、按 clock、按 path group
        ↓
③ 单条：report_timing 拆 Launch/Capture clock path + data path，找 cell/net 谁主导
        ↓
④ 归因：约束问题 → 改 SDC；实现问题 → ECO / sizing / buffer / 挪位 / 改 floorplan
```

工具侧：Innovus `timeDesign -postCTS` / `report_timing`；PT `report_timing` / `report_constraint`。

---

## 三、核心：负 slack 的 path 先过「五道门」

看到一条负 slack，**先别急着修**，按顺序判：

### 门 1 · 它是 setup 还是 hold？这个阶段该不该盯它？
- **postCTS 的 hold 违例 = 真问题**，必须修（短路径过快，硅上稳态会出错）。
- **postCTS 的 setup 还大负** —— 多半是 CTS 前没收敛干净的尾巴，或结构 / floorplan 问题，不是插几根 buffer 就能救。

### 门 2 · 时钟路径如实了吗？
- 报告 clock 段有没有 **`(propagated)`**？uncertainty / latency / skew 是否按 postCTS 口径（明显比 preCTS 小）。
- 若仍是 ideal / uncertainty 很大 → 分析口径还在 preCTS，**别当成 postCTS 结论**。

### 门 3 · 这条 skew 是「自然」还是「useful skew」？
- postCTS 时钟树被 CCOpt 调过，capture 偏晚 / launch 偏快**可能是故意的**（为救 setup/hold）。
- 判据：用 `report_ccopt_clock_tree_structure` 看这条 path 的 launch/capture clock arrival 差，是否挂在**同一棵不平衡树**或**点对点树（Total FF:1）**上。

### 门 4 · 约束配不配这个 path？
- 该设 `set_false_path` / `set_multicycle_path` / `set_clock_groups`（异步）的，设了吗？
- 漏设会造出**假违例**——这时修实现是白费力。
- **CDC / 异步当同步查** → 走 CDC 方法论，不是普通 ECO。
- **ICG enable 路径（reg2cg）** → 查 `report_clock_gating_check`，en 在敏感窗口内变化才有毛刺问题。

### 门 5 · delay 是 cell 主导，还是 DRV 打肿的？
- **max_tran / max_cap 严重爆** → delay 不可信，**先修 DRV**（sizing / 插 buffer）再看 slack。
- net delay 主导 → 摆太远 / 绕线绕远 / 拥塞，回到 placement / floorplan。

---

## 四、一句话原则

> **签核路径上的负 slack（postCTS 的 hold、reg2reg setup）= 真问题；约束漏设/误设造成的负 slack = 先修约束；阶段还不适用的指标 = 别用错力气。**

postCTS 最实用的两条：

- **hold 差 + 该入 skew group 的 sink 没对齐** → 查时钟树结构（长枝、`Total FF:1` 点对点树），是树的问题 → 做短/做长，而非硬插 buffer。
- **setup 差 + 高逻辑级数** → 大概率该回 RTL / floorplan；ECO 插 buffer 只能救小尾巴。

---

## 五、可直接抄的检查命令

```tcl
# Innovus：postCTS 一遍出数据
timeDesign -postCTS -pathReports -drvReports -slackReports -numPaths 50

# 打开单条 path，看 launch/capture + data path 谁主导
report_timing -path_type full_clock_expanded -max_paths 20 -slack_lesser 0

# 时钟树结构 → 判断 skew 来自不平衡/长枝
report_ccopt_clock_tree_structure -show_sinks -expand_below_logic -file clock_tree.rpt

# 门控时钟检查
report_clock_gating_check
```

---

## 六、all_fanin / all_fanout：追扇入/扇出、找根因

这两个是 **Synopsys PT / DC** 的**集合（collection）命令**，返回某个点（pin/net）的**扇入锥 / 扇出锥**里的对象，用来「顺着一条 path 往外/往里看」。

### 命令与常用选项

```tcl
all_fanin  <collection>   # 该点的扇入锥里所有 pin/net
all_fanout <collection>   # 该点的扇出锥里所有 pin/net

# 常用选项
-flat                    # 跨层次拍平（穿模块）
-startpoints_only        # 只要锥里的起点（launch FF / 端口）
-endpoints_only          # 只要锥里的终点（capture FF / 端口）
-only_cells              # 只要单元（不要 pin/net）
-through <pins>          # 只保留经过指定点的路径
```

| 选项 | 作用 |
|------|------|
| `-flat` | 扇入/扇出跨子模块时拍平，看到完整引脚级锥 |
| `-startpoints_only` | 快速拿到 cone 的**发射端**（起点寄存器/端口） |
| `-endpoints_only` | 快速拿到 cone 的**捕获端**（终点寄存器/端口） |
| `-only_cells` | 只要 cell，适合数负载/级数，不带连线的噪 |

### 在 path qualify 里怎么用

| 场景 | 命令 | 判断什么 |
|------|------|----------|
| **DRV / cap 根因** | `all_fanout [get_pins BUF1/Z]` | 看这个点带了多少负载、驱动到哪些单元 → 决定 upsizing / 插 buffer |
| **setup 逻辑深度** | `all_fanin -flat -startpoints_only [get_pins U_reg/D]` | 列出发射端，看 cone 范围与级数 → 该不该加 pipeline / 回 RTL |
| **path 是否可达（真问题）** | `all_fanin [get_pins U2/D]` | 确认某点真在另一点的 cone 里，排除约束制造的虚 path |
| **时钟树 / ICG 扇出** | `all_fanout [get_pins ICG1/GCK]` | 看它门控了多少 FF、子树范围 → 是否同一 skew group、是否点对点树 |
| **cross talk 对象** | `all_fanin` / `all_fanout <net>` | 找与某 net 相关的 aggressor / victim 点 |

> 实用组合：先 `all_fanout` 看出负载（电容/DRV），再 `all_fanin -startpoints_only` 回溯到发射端，两端对上就知道这条 path 的锥有多大、该在哪一级动手。

---

## 口述 30 秒版

> CTS 之后时钟变成真实的 latency/skew，uncertainty 变小，hold 会冒出来，而且 CCOpt 可能故意打了 useful skew。所以我看到负 slack 不会直接修，先过五道门：是 setup 还是 hold、时钟是否真的 propagated、这条 skew 是不是故意设计的、约束有没有漏 false path/multicycle/异步、delay 是不是被 DRV 打肿的。然后再用 all_fanin、all_fanout 顺着 path 追扇入扇出，定位是逻辑级数多、负载电容大还是摆得远，最后才决定是改 SDC 还是 ECO。

---

## 延伸阅读

- [06 - Timing 怎么分析 / 什么 Path 有问题](./06-timing-analysis-problematic-paths.md) —— 通用版，本篇是它的 postCTS 专版
- [07 - Timing Report：Latency 与 CTS](./07-timing-report-latency-cts.md) —— propagated latency 判据
- [12 - 不同阶段 clock uncertainty](./12-clock-uncertainty-by-stage.md) —— postCTS 的 uncertainty 组成
- [report_ccopt_clock_tree_structure](../命令集合/report-ccopt-clock-tree-structure.md) —— 后 CTS 时钟树结构报告
- [24 - CTS 入门](../24-cts-入门.md) / [52 - Clock Skew 入门](../52-clock-skew-入门.md)

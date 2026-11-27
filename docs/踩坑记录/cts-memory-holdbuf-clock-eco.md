# CTS 后：memory 周围 hold buf 插太多——不重跑 CTS，用 clock ECO 把树做短

> 日期：2026-08-27 · 更新：2026-08-27（增补 reg2mem hold 报告实例）  
> 来源：实操踩坑记录  
> 阶段：PostCTS（hold 修复 / clock ECO）

---

## 问题

CTS 做完后，发现**某个 memory 周围插的 hold buf 特别多**。

分析：**hold buf 多是"果"不是"因"**——做完 CTS 后这个 memory 的 hold 比较差（违例多/深），工具按 hold 修复策略硬插了一串 hold buf 垫数据延迟。

---

## 现象与根因

| 层级 | 内容 |
|------|------|
| 表象 | memory 周围 hold buf 密集 |
| 直接原因 | 该 memory 的 **hold 比较差** → 工具硬插 buf 补数据路径延迟 |
| 深层根因 | 该 memory 的 **clock tree 太长**（latency 大）→ 相对 launch 端 skew 大 → hold 违例 |

对照 hold 公式（`T_launch + T_data(min) ≥ T_capture + T_hold`）：memory 的时钟路径长 = **capture 沿晚到** → skew（T_capture − T_launch）大 → hold 冒险 → 工具只能拿 hold buf 硬垫。

---

## 解决思路：两种方案，本次走第二种

| 方案 | 做法 | 适用 |
|------|------|------|
| ① 重新 CTS | 重跑时钟树，收紧 skew / 开 useful skew | 树整体有问题时，代价大 |
| ② **Clock ECO（本次）** | **只把这个 memory 的 tree 做短**，hold 自然改善，不用插那么多 hold buf |定点救单个 sink，不动全局 |

---

## 实操步骤

```
# ① 报该 memory 时钟脚的 latency，-verbose 展开整条 clock path
report_clock_timing -to <memory>/CLK -type latency -verbose
```

| 步骤 | 动作 | 目的 |
|------|------|------|
| ① 定位 | `report_clock_timing -to <memory>/CLK -type latency -verbose` | 看该 sink 的 latency 和**逐级 clock inverter** 的路径展开 |
| ② 找目标 | 根据时序报告，确定可以**跳过（跳级）哪些 clock inverter**、挂到哪一级更近的分支上 | 树结构可佐证：`report_ccopt_clock_tree_structure`（见[命令集合](../命令集合/report-ccopt-clock-tree-structure.md)） |
| ③ 摆 path / clock ECO | 不能重新 CTS 时：**摆 path**、通过 **clock eco 把当前 memory 摆放到目标 clock inverter**（挂到更近分支） | **tree 变短 → latency 降 → skew 缩 → hold 改善** |
| ④ 复查 | `timeDesign -postCTS … -hold`；数 hold buf 是否减少 | 同时确认与该 memory 相关的 reg2mem / mem2reg **setup 没被改坏**（latency 变了，两侧时序都动） |

---

## 注意点

1. 需要查看负载，fanout 多不建议
查看负载的脚本

```
source innv_alias.tcl
load CTS_ccl_a_inv_01678/ZN
```

2. 还需要看接入到的目的 inv 距离这个memory远不远

希望是距离memory近一点

---

## 机理（补充理解）

```
修前：  root ─ inv ─ inv ─ inv ─ inv ─► memory/CLK   ← 树长，capture 晚到，skew 大
                 (launch FF 挂在前级)                      → hold 差 → 硬插一串 hold buf

修后：  root ─ inv ─┬─ inv ─ inv ─ inv ─► (其余 sink)
                    └─────────────────►  memory/CLK      ← 跳级挂靠，树短
                                                          → latency/skew 缩 → hold 自愈
```

- **做短树 = 让 capture 沿早到**，直接吃掉 skew，比在数据路径垫延迟治本；
- 少插 hold buf 的附带收益：省面积/功耗/DRV，且 postCTS 插的 buf 到 route 阶段还有被重排拆掉的风险；
- 这正是 [CTS hold 排查经验 §3.4.2](../吾爱ic知识笔记/cts/cts-task.md) 里「**>200ps 大 hold 不让工具硬插，走重新长树 / ECO**」的 ECO 路线实例。

---

## 实例：reg2mem hold 违例报告——为什么「拖长 beginpoint」也能救 hold

同一次 `timeDesign -postCTS -hold` 跑出的另一条实测路径：**reg2mem，slack = −0.102**。它佐证了上面的机理，并引出同一公式下的**对偶解法：拖长 beginpoint**。

![reg2mem hold 违例报告](./images/cts-memory-holdbuf-clock-eco-report.jpg)

### 报告关键数字（补充理解，按报告原文整理）

| 报告字段 | 数值 | 含义 |
|---|---|---|
| Path Group / View | `reg2mem` / `cortexa7core_view_cmin` | reg→memory 路径；hold 查快角（cmin） |
| Beginpoint | `…dataram_wdata_prearb[i]_ic1_reg_71_/Q` | launch FF（leading edge of `CLKIN`） |
| Endpoint | `u_idata_bank0_h/D[35]` | memory 数据脚 |
| Beginpoint Arrival Time | **−0.232** | launch 时钟到达（Source Insertion Delay −0.239 + Drive Adj 0.007） |
| Other End Arrival Time | **0.040** | capture 时钟到达 memory/CLK |
| 数据路径 delay | **≈0.287** | Arrival 0.055 − launch(−0.232) |
| Required Time | **0.157** | 0.040 + Hold 0.083 + CPPR 0.017 + Uncertainty 0.050 |
| Arrival Time | 0.055 | 新数据实际到达 D[35] |
| **Slack** | **−0.102** | 新数据到早了 0.102ns，旧数据被提前冲掉 |

病灶与本篇完全同源：**launch −0.232 / capture 0.040 → skew 0.272**，中间只垫了 0.287 的数据路径，hold 窗口顶不住——又是「数据太快 + 时钟不等长」的叠加（§3.4.1 的 ①②）。

### 为什么拖长 beginpoint 有效

```
hold slack = ( T_launch + T_data ) − ( T_capture + T_hold + T_unc )
              ↑时钟侧    ↑数据侧     ↑时钟侧     ↑库给死   ↑约束给死
```

「拖长 beginpoint」= **把 launch 端时钟路径拉长 Δ**（FF 挂到树更深的分支 / clock path 加延迟）→ 新数据从 Q 出发整体推后 Δ → Arrival 变成 0.055 + Δ，而 capture 侧纹丝不动（Required 仍 0.157）：

```
修前：  launch(−0.232) ──数据 0.287──► 到达 0.055 ◄─ 比 Required 0.157 早 0.102 → 违例
        capture(0.040) ──► Required 0.157（Hold 0.083 + CPPR 0.017 + Unc 0.050）

修后：  launch(−0.232+Δ) ────────────► 到达 0.055+Δ ≥ 0.157 → slack ≥ 0
        capture 侧不动，Required 仍是 0.157（本例 Δ ≥ 0.102 即收敛）
```

**等价于在数据路径上垫了 Δ 的延迟，但一次时钟侧改动覆盖该 FF 扇出的全部路径**。与上面两种修法对比：

| 修法 | 动的哪一项 | 特点 |
|---|---|---|
| 数据路径插 hold buf | T_data ↑ | **逐条 path 插**，面积 / 功耗 / DRV 代价 |
| **做短 capture 树（本篇主解法）** | T_capture ↓ | 定点救单个 capture sink（memory） |
| **拖长 beginpoint（本节）** | T_launch ↑ | **一次改动救该 FF 发出的所有 path** |

### 代价与复查（补充理解）

拖长该 FF 的时钟 Δ，对它相关的时序是**双向影响**：

| 路径方向 | hold | setup |
|---|---|---|
| 该 FF **发出**的 path（本例 reg2mem） | **变好 Δ** ✓ | **变差 Δ** ⚠ |
| **进入**该 FF 的 path | **变差 Δ** ⚠ | 变好 Δ ✓ |

→ clock ECO 拖完 beginpoint，必须 `timeDesign -postCTS` **setup / hold 一起复查**（与本篇步骤 ④ 同一句提醒）。

### 报告里另外三个值得记的细节

1. 时钟树 cell 全是 `CKND6/12BWP40P140LVT`——**LVT（低阈值）单元用在时钟树上**：开关快、压 latency，代价是漏电大（Vt 档位见[标准单元命名解读](../54-standard-cell-naming-入门.md)）；
2. **Analysis View = cmin**：hold 查快角，与 PostCTS 脚本 `set_analysis_view -hold {…cmin}` 的口径一致（见[PostCTS 脚本](../命令集合/postcts-command.md)）；
3. **Path Group = reg2mem** 不在 `-ignorePathGroupsForHold {in2reg reg2out feedthr}` 名单里 → 这类路径的 hold 会被认真检查，树不等长藏不住。

---

## 经验总结

| 要点 | 内容 |
|------|------|
| 现象 | memory 周围 hold buf 插得特别多 |
| 根因 | 该 memory 的 **clock tree 太长 → skew 大 → hold 差**，工具硬垫 buf |
| 修复 | **clock ECO**：`report_clock_timing -type latency -verbose` 看路径 → 跳过若干级 clock inverter，把 memory 摆/挂到更近分支 → 树短 → hold 自愈 |
| 对偶解法 | 同一公式反向动 **T_launch**：**拖长 beginpoint**（launch FF 挂到更深分支 / 时钟路径加延迟）同样缩 skew 救 hold，一次改动覆盖该 FF 全部扇出 path；但会吃掉其发出路径的 setup |
| 复查 | hold 改善 + hold buf 减少；**同时盯 setup**（latency 变动影响双向时序） |

一句话：

> **hold buf 插得多，先别怪工具——看这个 sink 的树是不是太长；不重跑 CTS 也能救：报 latency、跳级挂树（clock ECO），把树做短，hold 自己就回来了。**

---

## 相关笔记

- [CTS hold 排查经验（§3.4）](../吾爱ic知识笔记/cts/cts-task.md) —— hold 大的原因与 200ps 经验线（重新长树 / ECO 两条路）
- [report_clock_timing -type latency（命令集合）](../命令集合/report-clock-timing-latency.md) —— 步骤 ① 用的命令拆解
- [report_ccopt_clock_tree_structure（命令集合）](../命令集合/report-ccopt-clock-tree-structure.md) —— 看长枝 / 点对点树
- [PostCTS 脚本（命令集合）](../命令集合/postcts-command.md) —— hold 修复策略与 §2.15 数 hold buf（`select_obj [dbGet top.insts.name *PHC]`）；`-ignorePathGroupsForHold` 只跳过 in2reg / reg2out / feedthr
- [标准单元命名解读](../54-standard-cell-naming-入门.md) —— 报告里时钟树 cell `CKND*BWP40P140LVT` 的 LVT = 低阈值电压档
- [Beginpoint / Endpoint 释义](../吾爱ic知识笔记/2026_08_20/beginpoint-endpoint-in-timing-report.md) —— 报告头两行引脚与各字段的归属解读
- [Routing 后：channel 里 hold buf 塞太多 → D/Z pin 设 dont_touch](./routing-channel-holdbuf-dont-touch.md) —— 同样「hold buf 扎堆」的另一解法（姊妹篇）
- [hold buf 插多了会影响 routing 吗](../吾爱ic知识笔记/routing/hold-buf-impact-on-routing.md) —— hold buf 多的物理后果与四种应对手段（机理篇）
- [Powerplan：channel 中 VSS 大量 violation](./powerplan-channel-vss-via.md) —— 同为 memory 间 channel 的坑

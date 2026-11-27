# 方案 2：缩短 Launch Clock Path 修 Setup Violation

> 日期：2026-09-06  
> 来源：实操截图整理（picture-tcl）+ 解析  
> 工具：Synopsys PrimeTime（`pt_shell`）  
> 阶段：STA 修 setup（与「NDR / 改 data net」并列的另一套手法）

前置排查（找违例、细看 path）：[PT 命令实录 · constraint→timing→NDR](./pt-command.md)

---

## 问题 / 说法

对到 `u_tlb_bank10/A[6]` 的 setup 违例（slack −0.005），除了改 data path / NDR，还可以：

> **把 launch 寄存器那一侧的 clock tree（launch path）做短**——launch 时钟更早到 → 数据更早发出 → arrival 变小 → setup 变好。

但必须先确认：**别人打到这颗 launch FF 的 path（它当 capture）还有没有 setup 余量**；做短它的时钟会让它作为 capture 时 required 变紧。

---

## 一句话

> **缩短 launch clock → 数据更早出发，利于本 path 的 setup；先用 `-to <该 FF>/D` 确认捕获侧有 margin，再用 `-path_type full_clock` 看完整时钟树，跳过部分 inv/buf 做短。**

对偶手法（**做长 capture**）与打开报告脚本见：[Setup 负 slack · full_clock 与做长 Capture](./setup-full-clock-lengthen-capture.md)。

---

## 原理（为何能修 setup）

本例违例 path（见 [pt-command](./pt-command.md) 图 3）：

| | 本例 |
|--|------|
| Launch FF | `…/mbist_en_reg`（时钟脚 **CP**） |
| Endpoint | `…/u_tlb_bank10/A[6]` |
| Slack | −0.005 |

```
Launch 时钟延迟 ↓（做短 launch tree）
        ↓
Launch FF 更早被打到 → Q 更早翻 → Data Arrival ↓
        ↓
Slack = Required − Arrival  ↑（setup 变好）
```

副作用：同一颗 FF 若还是**别的 path 的 capture**，它的 capture latency 也会变小 → 那些 path 的 setup **变紧**。所以要先查到 `/D` 的 setup 是否还有余量。

---

## 步骤总览

```
图1：在违例 path 上定位 launch FF 的 CP（准备做短的 clock sink）
        ↓
图2：report_timing -to <该 FF>/D   （它当 capture 时有没有 setup margin）
        ↓
图3：若 slack MET 且余量够 → 可以做短
        ↓
图4：report_timing -to <原 endpoint> -path_type full_clock → 看完整 clock tree
        ↓
跳过部分 inv/buf（CTS ECO / useful skew / 改连接等，按项目手法）把 launch 做短
```

---

## 1. 图 1：选中 Launch 的 CP

在到 `A[6]` 的 setup 报告里，高亮 launch 寄存器时钟脚：

![违例 path 中高亮 mbist_en_reg/CP](./images/setup-shorten-launch-path-highlight-cp.png)

| 点 | 含义 |
|----|------|
| `…/mbist_en_reg/CP` | **Launch** 时钟到达点；clock network delay 本例约 **0.364** |
| 后面 `/Q` → 组合逻辑 → `A[6]` | Data path；arrival 合计约 **1.100** |

→ 方案 2 动的是：**到这颗 CP 的 clock tree 长度/级数**，不是先动 data net（那是 [方案 1 向：NDR](./pt-command.md)）。

---

## 2. 图 2：查「别人打到这里」的 setup 余量

把同一颗 FF 当成 **capture**，看进 `/D` 的 setup：

```tcl
pt_shell> report_timing -to u_cortexa7noram/u_ca7tlb/mbist_en_reg/D
```

![report_timing -to mbist_en_reg/D](./images/setup-shorten-launch-check-d-cmd.png)

| 为何查 `/D` | 说明 |
|-------------|------|
| 做短 CP 上的时钟 | 这颗 FF 的 **capture latency 也会变短** |
| 进 D 的 path | setup 窗口变紧；必须先有 **正 slack 余量** 才敢做短 |

---

## 3. 图 3：结果 —— 有 margin，可以做短

![到 mbist_en_reg 的 in2reg setup：slack +0.134 MET](./images/setup-shorten-launch-d-margin-met.png)

本例摘要：

| 项 | 值 |
|----|-----|
| Startpoint | `scu_mbist_en_i`（`VCLK`） |
| Endpoint | `…/mbist_en_reg`（`CLKIN`） |
| Path group | **in2reg** |
| Path type | max（setup） |
| Data arrival | 0.990 |
| Data required | 1.124 |
| **Slack** | **+0.134 (MET)** |

**结论：** 作为 capture 时还有约 **134 ps** setup 余量 → **允许**把到 `mbist_en_reg/CP` 的 launch clock **做短一截**（幅度不要吃光这点 margin，并再复跑相关 path）。

若这里已经 VIOLATED 或余量极小 → **不要**用「做短这颗 FF 的时钟」修下游 setup，改走 data path / NDR / 别的 sink。

---

## 4. 图 4：输出完整 clock tree，准备跳过 inv/buf

对原来的违例终点，用 **full_clock** 把 launch/capture 时钟树展开：

```tcl
pt_shell> report_timing -to u_ca7caches_tlb_rams/u_tlb_bank10/A[6] \
    -path_type full_clock -nets > rpt2
pt_shell> sh gvim rpt2 &
```

![full_clock 报告写出 rpt2 并 gvim 打开](./images/setup-shorten-launch-full-clock-rpt.png)

| 选项 | 作用 |
|------|------|
| `-path_type full_clock` | 展开 **完整 launch / capture 时钟路径**（各级 clock buf/inv），便于找可跳过的级数 |
| `-nets` | 带上网名，方便回 Innovus 对线 |
| `> rpt2` | 报告落盘 |
| `sh gvim rpt2 &` | 后台打开查看 |

### 做短时做什么

在 **launch** 侧 clock path 上：

- 找出可合并/可旁路的 **inv、buf** 级数；
- 用项目允许的手法 **跳过部分 inv/buf**（CTS ECO、改 net 连接、`insertion_delay` 引导、useful skew 等——以现场流程为准）；
- 目标：减小到 `mbist_en_reg/CP` 的 **clock network delay**（本例原先约 0.364），从而降低 data arrival。

做完后建议复跑：

```tcl
# 原违例 path 是否好转
report_timing -to u_ca7caches_tlb_rams/u_tlb_bank10/A[6] -nets -input_pins

# capture 侧余量是否仍够
report_timing -to u_cortexa7noram/u_ca7tlb/mbist_en_reg/D
```

---

## 和方案 1（data net / NDR）怎么选

| | **方案 1**（见 [pt-command](./pt-command.md)） | **方案 2**（本文） |
|--|-----------------------------------------------|-------------------|
| 动什么 | Data path 上 RC 大的 net（如 `n2581`） | Launch **clock tree** |
| 典型手段 | NDR、抬高层、buffer | 跳过 inv/buf、做短 launch |
| 先决条件 | 版图确认线阻容问题 | **到该 FF `/D` 的 setup 有余量** |
| 风险 | 拥塞 / 布线资源 | 伤其它以该 FF 为 capture 的 path |

两条可互补：先 NDR 清 data 大 delay，或先确认 margin 再做短 launch。

---

## 命令速查

```tcl
# 1) 已知违例终点时，先看 path（含 launch CP）
report_timing -to u_ca7caches_tlb_rams/u_tlb_bank10/A[6] -nets -input_pins

# 2) 检查 launch FF 当 capture 时的 setup margin
report_timing -to u_cortexa7noram/u_ca7tlb/mbist_en_reg/D

# 3) 展开完整时钟树，准备做短
report_timing -to u_ca7caches_tlb_rams/u_tlb_bank10/A[6] \
    -path_type full_clock -nets > rpt2
sh gvim rpt2 &
```

---

## 相关笔记

- [PT：constraint→timing→选 net→NDR（方案 1 向）](./pt-command.md)
- [CTS · insertion_delay 正数做短 tree](../cts/cts-command.md)
- [CTS 概念：Skew / Useful Skew](../cts/basic.md)
- [面试 · Timing 问题 Path](../../面试汇总/06-timing-analysis-problematic-paths.md)
- [面试 · Latency 与 CTS](../../面试汇总/07-timing-report-latency-cts.md)

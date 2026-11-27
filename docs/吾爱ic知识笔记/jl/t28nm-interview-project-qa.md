# T28nm 面试问答：模块时序 / 自做比例 / 节点·规模·主频

> 日期：2026-10-12  
> 来源：学习问答整理  
> 阶段：面试 · 项目经历（T28 / T12nm）

---

## 问题

1. 做过什么模块的时序？哪些是自己做的全流程，哪些是别人带的？带教比例和自己做的比例是什么样？
2. 项目用的是哪个工艺节点？芯片规模多大？主频是多少？
3. （追问）Cortex-A7 Core 是模块名称吗？

---

## 一句话

> 数字都从自己项目报告里来：**28nm `cortexa7core` 九成自己跑通全流程，12nm 进阶项目六四开**；节点/规模/主频每个数都要能挂出一个「为什么」——比例不是考点，**比例背后的坑故事才是**。

---

## 事实底牌（先背这个）

| 项目 | 工艺 | 设计 | 主频 / 目标角 | 规模 |
|------|------|------|--------------|------|
| **T28 lab（全流程）** | TSMC 28nm · 1P10M | `cortexa7core`（A7） | signoff 目标 ≥900MHz（攻略口径，**以 lab SDC 为准**） | 1498 pins；preCTS WNS −0.010ns、overflow 0.01% |
| **T12nm 进阶 ①** | TSMC 12nm | `ananke_core`（A55） | @2.5GHz · tt0p8v+cctypic125 | **约 52 万 instance、21 个 Memory**；die ≈653×653μm；PD_PSO 域 TU=70.8% |
| **T12nm 进阶 ②** | TSMC **12nm 6Track** · 11M_2Xa1Xd3Xe2Y2R_UTRDL | `maia_cpu`（A72） | **@2.5GHz** · tt1v25c+rccworst | **1.12 mm²** |

实际做过的**时序模块**（有笔记证据）：

| 模块 / 组 | 做过什么 |
|-----------|----------|
| `u_ca7tlb` → `u_tlb_pagewalk` | TLB 页表遍历的 clock latency 排查（[CTS 命令](../cts/cts-command.md)） |
| `u_ca7caches_tlb_rams` | cache/TLB SRAM 接口：reg2mem / mem2reg / mem2mem 组；idata_bank1 slew 违例 |
| reg2reg | 全块寄存器间 setup |
| reg2cg | ICG（clock gating）检查 |
| Memory hold | Thold 大 → hold buf 多 → clock ECO 做短（[案例](../hold_opt/case-memory-thold-large-shorten-clock.md)） |
| DMSA | 多角 ECO：leakage → setup → max_tran → hold |

---

## Q1 口径：自己做的 vs 带教

> 28nm 的 `cortexa7core` 是我从 floorplan 到 chipFinish **完整自己跑通**的——floorplan / powerplan / place / CTS / route / post-route opt、StarRC 抽 SPEF、PT 签核、DMSA 做 ECO，每一步都是自己敲的脚本；老师的作用是**卡住时点拨**——比如 powerplan 漏 globalNetConnect 出 25 个 VDD Open、hold buf 插多反噬 routing，都是老师指方向、我自己定位修掉。
>
> 12nm 的 `ananke_core` 和 `maia_cpu` 是进阶项目：**流程主体自己复现**，**工艺强相关部分以带为主**——pre/post color、P48 layer、special DRC region、via pillar 有无 power switch 两套方案、TCD/Clamp 添加原则，这些是 12nm 特有的，跟着导师做。
>
> 比例：28nm 项目**九成自己**；12nm 项目**六四开**（自己六）。而且每一步能说清**为什么那么设**——CTS target_skew 20ps 放宽到 39ps、实际 49ps；insertion 0.335/0.384/0.366ns；NDR 主干 M5–M8 线宽间距 ×2 降 RC 和 crosstalk。

**潜规则**：比例数字不是考点，面试官拿它判断你**有没有独立扛过坑**。每个比例背后挂一个「坑 + 定位过程」故事，现成的：

- [Powerplan VDD Open×25（漏 globalNetConnect）](../排查记录/powerplan-vdd-open-missed-globalnetconnect.md)
- [假 DRC 5 万条](../../踩坑记录/routing-drc-50k-fake-pg-globalnetconnect.md)
- [Memory hold 树做短](../hold_opt/case-memory-thold-large-shorten-clock.md)
- [PostRoute setup WNS 弱驱动](../../踩坑记录/postroute-setup-wns-weak-drive-slew.md)

---

## Q2 可背串：节点 / 规模 / 主频

> 主项目 **TSMC 12nm 6Track**，做过两颗 CPU block：**A72 `maia_cpu`，2.5GHz，1.12mm²**，11 层金属加 UTRDL，签核 tt1v25c+rccworst；**A55 `ananke_core`，约 52 万 instance、21 个 Memory，目标 2.5GHz**，带 PSO 可关断域，多时钟域。基础流程在 **TSMC 28nm `cortexa7core`** 上完整练的。

### 追问预警

| 可能追问 | 弹药 |
|----------|------|
| 2.5GHz 什么概念 | period 400ps；对照 T28 insertion ~0.38ns 理解时钟树占比 |
| 为什么用 tt 角 | [T12nm sum](../../T12nm/sum.md)：tt 偏真实工作点 / PPA 分析角；hold 用 FFGNP + RCmin，别混 |
| skew / latency 多少 | T28 实测 skew 49ps、insertion 0.335~0.384ns（[t28.md](./t28.md)）；12nm 具体数以报告为准 |
| ananke 为啥 52 万 instance 21 个 mem | 顺着 TLB / cache 数据流讲：IFU / DCU 各自 SRAM 成组（[Macro 验收](../floorplan_opt/placement-timing-check-macro.md)） |

---

## Q3：Cortex-A7 Core 是模块名吗

**分两层**：**Cortex-A7** 是 ARM 的处理器 IP 名（授权来的 RTL）；**`cortexa7core`** 是 T28 lab 网表的 **top module（顶层设计名）**——做的是这颗 core 的 **block 级实现**。它内部还有子模块：

```
cortexa7core                    ← top（做 P&R 的这颗 block）
 └─ u_cortexa7noram             ← noram 版本的核
     └─ u_ca7tlb                ← TLB（查过 clock latency）
         └─ u_tlb_pagewalk      ← 页表遍历
 └─ u_ca7caches_tlb_rams        ← cache/TLB SRAM（修过 slew 违例）
```

面试口径：

> 「我做的是 **block 级全流程**，block 是 Cortex-A7 的 core（`cortexa7core`）；**时序按 path group 和子模块看**——TLB、cache RAM 的 reg2mem/mem2reg，全块的 reg2reg、reg2cg。」

一句话：**`cortexa7core` = top 设计名；TLB / cache / pagewalk 才是「模块」**。被问「做过什么模块的时序」答后者，别只报 top 名。

---

## 诚实提醒

1. **maia 的 instance / gate 数仓库没记**——被追问就「按面积 1.12mm²、6T 库反推量级」，别报具体数。
2. **T28 的 900MHz 是攻略文档口径**——面试前翻一眼 lab 的 `create_clock` period 确认。

---

## 相关文档

- [T28 项目参数（CTS）](./t28.md)
- [T12nm maia_cpu 项目要点](./t12nm-maia-cpu-project.md)
- [面试 01 · 后端项目经历指标](../../面试汇总/01-后端项目经历指标.md) —— 同类问题的系统版
- [转行离职话术](../../面试-软/index.md)
- [PT 命令与 NDR 排查](../pt/pt-command.md)

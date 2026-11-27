# Physical Signoff：物理签核是什么、这个阶段做什么

> 日期：2026-10-14  
> 来源：学习问答整理  
> 阶段：Signoff · Physical（DRC / LVS / ERC / IR / EM）

---

## 问题

什么是 physical signoff？这个阶段做了什么？

---

## 一句话

> **Physical Signoff（物理签核）** = 流片前对**版图（GDS）**做的物理级最终验收：用 foundry 认可的工具和完整规则 deck，证明芯片**能按工艺规则制造出来（DRC）、造出来电路和网表一致（LVS/ERC）、电供得上（IR/EM）、良率有保障（density/fill）**。与 Timing Signoff 并列，是 PR flow 的两大出口标准——**两个都 clean 才能 tape-out**。

---

## 与 Timing Signoff 的分工

Timing Signoff 管「跑得快」，Physical Signoff 管「造得出」：

| | **Timing Signoff** | **Physical Signoff** |
|---|-------------------|---------------------|
| 证明什么 | 跑得快（setup/hold/DRV 达标） | 造得出、造得对、供得上电 |
| 分析对象 | 网表 + **SPEF**（寄生） | **GDS**（版图几何） |
| 主工具 | **PrimeTime** / Tempus | **Calibre**（DRC/LVS/ERC）+ RedHawk / Voltus（IR/EM） |
| 依据 | Signoff SDC + 全 corner | **Foundry 给的 rule deck** |

---

## 检查项清单

| 检查 | 查什么 | 不过的后果 |
|------|--------|-----------|
| **DRC** | 线宽 / 间距 / via / 密度等制造硬规则（全 deck，非 P&R 内置简化版） | **不能流片**，foundry 拒收 |
| **LVS** | 版图连通性 vs 网表拓扑一致 | 功能对不上 |
| **ERC** | 电学规则：短路、floating gate、isolated net | 功能 / 可靠性风险 |
| **Antenna** | 长金属积累电荷损伤栅氧 | 良率 / 可靠性 |
| **Density / Fill** | 各层金属密度满足 foundry 窗口（dummy insertion 补） | 良率（CMP 平坦化） |
| **IR Drop / EM** | 电源压降超标 → 门变慢；电流密度 → 金属迁移 | 性能漂移 / 长期失效 |

FinFET 节点下这块越来越重：[T12nm 工艺笔记](../../T12nm/gongyi.md)——**N12 起 Calibre 签核规则量暴涨，还要分 same/diff-mask 的 color 间距**。

---

## 这个阶段具体做了什么（实操流程）

```
ChipFinish（filler / decap / dummy 插完）
        ↓
merge GDS：设计 GDS + 标准单元/SRAM 库 GDS → merged
        ↓
Calibre DRC / LVS / ERC 跑全 deck → report
        ↓ 有 violation
修：ecoRoute 改线 / 加 via / 调 fill → 重跑
        ↓ clean
RedHawk / Voltus 跑 IR/EM → hotspot 加密 mesh / 插 decap
        ↓
（并行：StarRC → PT Timing Signoff）
        ↓ 双 clean
最终 GDSII → Foundry（Tape-out）
```

### 项目实操证据

| 动作 | 对应笔记 |
|------|----------|
| merge GDS 供 Calibre | [Calibre merge.tcl / filemerge](../calibre/merge-tcl-filemerge.md) |
| ChipFinish 验证序列（`verify_*` 含 `-noAntenna` 取舍） | [ChipFinish 命令实录](../chipFinish/chipfinish-commands.md) |
| filler vs dummy 各保什么 | [插 filler 和插 dummy](../chipFinish/filler-cell-vs-dummy-metal.md) |
| DRC 违例排查（假 DRC 5 万条） | [假 DRC 排查](../../踩坑记录/routing-drc-50k-fake-pg-globalnetconnect.md) |
| DRC 能否忽略的判断（DIODMY / OD.S.14） | [ChipFinish 后两类 DRC](../排查记录/chipfinish-drc-diodmy-ods14.md) |
| Floorplan 阶段早查 base layer DRC | [Base Layer DRC 与 checkPlace](../drc/floorplan-base-layer-drc-checkplace.md) |
| IR Drop 签核 | [IR Drop 与 CDC](../基本概念/ir-drop-and-cdc.md) |
| SPEF 来源（Timing 侧并行线） | [StarRC 任务](../starrc/starrc-task.md)、[PT 任务](../pt/pt-task.md) |

---

## 关键区别：implementation DRC ≠ signoff DRC

P&R 里 Innovus 也报 DRC，但那是 **implementation 检查**——指导迭代、规则可能简化；**Signoff 必须用 Calibre + foundry 全 deck**，结果才是 tape-out 依据。

floorplan / place 阶段的 Calibre DRC 是「**早查早防**」（前道几何错越早发现越便宜），不能替代最终签核。修完 signoff 违例要**重跑**对应检查，直到 clean——典型迭代见 [DMSA 闭环到 chipFinish](../DMSA/dmsa-when-how-loop-chipfinish.md)。

---

## 面试速答

**Q：什么是 Physical Signoff？做了什么？**
> 流片前对版图的最终物理验收，和 Timing Signoff 并列：Calibre 跑 foundry 全 deck 的 DRC/LVS/ERC，查 antenna 和密度（fill），RedHawk/Voltus 签 IR Drop 和 EM。对象是 merge 后的 GDS。P&R 里 Innovus 的 DRC 只是 implementation 级简化检查，签核必须独立工具跑全规则。修完重跑直到 clean，和 timing 双 clean 才出 GDS tape-out。

**Q：Timing Signoff 和 Physical Signoff 的区别？**
> 一个管快一个管造：Timing 用 PT 吃 SPEF 查 setup/hold/DRV；Physical 用 Calibre 吃 GDS 查 DRC/LVS/ERC/antenna/density，加 RedHawk 查 IR/EM。两者并行迭代，全 clean 才 tape-out。

---

## 相关文档

- 20 - Signoff 入门（主线系统版） —— 签核体系总览：STA/DRC/LVS/Antenna/DFM/IR 全清单
- [培训笔记（一）§七 Physical Signoff](../2026_07_09/one-2026-07-09.md) —— DRC/ERC/LVS 课件原图
- [40 天 Innovus 入门攻略](../40-day-innovus-backend-roadmap.md) —— timing / physical signoff 双出口标准
- [ChipFinish 是什么](../chipFinish/what-is-chipfinish.md)
- [IR Drop 与 CDC](../基本概念/ir-drop-and-cdc.md)

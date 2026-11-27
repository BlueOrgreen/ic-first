# ChipFinish 是什么：何时做、做什么、目的是什么

> 日期：2026-07-21  
> 来源：学习问答整理

---

## 问题

ChipFinish 是什么？这一阶段什么时候做、做什么、目的是什么？

---

## 解答

**ChipFinish（芯片收尾）** = P&R 主流程里 **布线 / 布线后优化做完之后** 的收尾阶段：把版图物理上「填完整」，并导出交付数据。

一句话：

> **ChipFinish = 实现收尾：把缝填好、该备的 cell 备好，再导出网表/版图，交给提取与验收。**

---

## 1. 什么时候做

在流程里的位置：

```
Floorplan → Powerplan → Place → CTS → Route → RouteOpt / Post-route 优化
                                                    ↓
                                              ChipFinish   ← 这里
                                                    ↓
                              RC 提取 → STA Signoff → Calibre DRC/LVS …
```

**前提大致是：**

- 信号已布完，时序 / DRC / SI 等 **实现侧基本收敛**  
- 标准单元位置 **不再大挪**（否则 filler 白插）

| 时机 | 说明 |
|------|------|
| **不要太早** | Placement / CTS 还在狂插 buffer 时插 filler 没意义 |
| **不要当成最终签核** | ChipFinish 之后还有 StarRC、PT、**Calibre** 等验收 |

培训流程对照：[吾爱培训笔记（一）Overview](../2026_07_09/one-2026-07-09.md)、04 - 后端流程

---

## 2. 做什么（常见清单）

培训笔记里 ChipFinish 核心两块：**插物理填充类单元 + 输出数据**。

| 类别 | 典型工作 |
|------|----------|
| **插 Filler** | 填 std cell 空隙，保证 rail / well 连续 |
| **插 Decap**（常一起） | 去耦，改善电源噪声 |
| **Spare / ECO cell** | 预留门，方便后期金属 ECO |
| **（项目相关）** | 部分 metal fill、antenna diode 等收尾项 |
| **数据输出** | 最终 **netlist、DEF、GDS**（以及后续抽 SPEF 用的设计） |

Innovus 侧常见动作示例：`addFiller …`，再 `saveDesign` / `streamOut` 等写出交付物。

培训原文要点（§ Chip Finish）：

1. 插 DCAP cell & Filler cell  
2. 绕线后相关数据输出（网表、SPEF、GDS 等交付物）

见：[培训笔记（三）· Chip Finish](../2026_07_13/three-2026-07-13.md)

---

## 3. 目的是什么

| 目的 | 说明 |
|------|------|
| **物理完整性** | Row 无缝、供电轨不断，满足制造对连续/密度的基本要求 |
| **可制造 / 可交付** | 版图达到「可以交下一环节」的状态，而不只是逻辑布通 |
| **给 Signoff 留干净底稿** | 抽 RC、STA、Calibre 用的是收尾后的设计 |
| **给 ECO 留余地** | Spare / ECO cell 降低后期改功能的成本 |

---

## 4. 和前后阶段怎么区分

| 阶段 | 重心 |
|------|------|
| **Route / RouteOpt** | 把线布对、时序 / DRC / SI 收敛 |
| **ChipFinish** | 填缝、备 ECO、**导出** |
| **Signoff（PT / Calibre）** | 时序与物理规则 **验收** |

注意：ChipFinish **不等于** 做完所有 foundry dummy fill。有的 OD / metal dummy 在顶层或专用 fill 流程，所以 ChipFinish 后 Calibre 仍可能报部分密度类 DRC。

相关排查：[ChipFinish 后 DIODMY / OD.S.14](../排查记录/chipfinish-drc-diodmy-ods14.md)  
Innovus DRC vs Calibre 验收：[verify_drc](../../命令集合/verify-drc.md)

---

## 5. 面试一句话

> ChipFinish 在 Route 收敛之后做，主要插 filler / decap / spare 并导出 netlist / DEF / GDS，目的是物理收尾、满足制造与交付，为后续 RC 提取和 Signoff 提供完整设计。

---

## 延伸阅读

- [培训笔记（一）· ChipFinish 在全流程中的位置](../2026_07_09/one-2026-07-09.md)
- [培训笔记（三）· Chip Finish](../2026_07_13/three-2026-07-13.md)
- [35 - 数字 IC 设计全流程 · ChipFinish](../../35-digital-ic-design-flow-入门.md)
- 04 - 后端流程与签核
- [面试汇总 · Filler / Decap / Spare](../../面试汇总/03-pnr-physical-concepts-die-to-stripe.md)
- [Decap cell](../2026_07_19/decap-cell.md)
- [插 filler 和插 dummy 分别解决什么](./filler-cell-vs-dummy-metal.md) —— filler 管「断不断」（N-Well/rail 连续），dummy 管「匀不匀」（metal density）
- [ChipFinish 实操命令实录（截图识别）](./chipfinish-commands.md) —— addFiller / saveNetlist / defOut / streamOut 全流程脚本
- [命令集合 · verify_drc（含 Calibre 验收）](../../命令集合/verify-drc.md)

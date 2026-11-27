# 芯片 DMSA 是修什么的

> 日期：2026-09-13  
> 来源：学习问答整理  
> 阶段：PT / Signoff / ECO

---

## 问题

芯片 DMSA 是修什么的？

---

## 一句话

> **DMSA 修的是签核阶段、多 corner / 多 mode 下的时序和电气违例**（leakage → setup → DRV → hold），不是版图 DRC，也不是替代 P&R。

---

## 它是什么

**DMSA** = Distributed Multi-Scenario Analysis：PrimeTime 一台 master 带着多个 worker，同时看各个 **mode × corner**，再决定怎么改 cell，避免「修了 ss 又坏 ff」。

| 概念 | 角色 |
|------|------|
| **DMSA** | 多 scenario 下做 STA + ECO **决策与校验** 的环境 |
| **ECO** | 真正改网表/版图（size、插 buffer、换 Vt） |
| **`fix_eco_*`** | PT 里自动找修复手段 |
| **`write_changes`** | 打出 ECO Tcl，回 Innovus 再 `ecoRoute` 落地 |

> ECO 是「改什么」；DMSA 是「在多角下安全地决定怎么改、并导出 change 脚本」。

---

## 实际修哪几类

你们 `run_dmsa.tcl` 里常见四步：

| 顺序 | 命令 | 修什么 |
|------|------|--------|
| 1 | `fix_eco_power` | **Leakage**（能换 HVT 先换） |
| 2 | `fix_eco_timing -type setup` | **Setup** |
| 3 | `fix_eco_drc`（max_transition 等） | **DRV**（边沿 / cap / fanout） |
| 4 | `fix_eco_timing -type hold` | **Hold**（常插 buffer） |

**为何这个顺序：** 先在还有 setup margin 时降漏电；先收 setup，再修边沿；hold 最后做（插 delay 会吃 setup），并带 `setup_margin`。

---

## 不修什么

| 不归 DMSA | 仍在哪修 |
|-----------|----------|
| Calibre / Innovus **几何 DRC**（via space、short、Cut_EOL…） | P&R / Violation Browser |
| Floorplan、正式布线 | Innovus |
| 大 hold 在 Memory 旁狂插 buf 把 channel 堵死 | 改做短 capture 树（回 CTS 或 Clock ECO） |

---

## 面试速答

**Q：芯片 DMSA 是修什么的？**  
> DMSA 是 PrimeTime 多角分析环境，用来在多 mode/corner 下一并修 leakage、setup、DRV（transition 等）和 hold，导出 ECO 回 P&R 落地。它不修版图几何 DRC。大 hold 别只靠它狂插 buf，Memory 旁会堵线。

---

## 相关文档

- [DMSA 与 ECO：`run_dmsa.tcl` 四步](../eco/dmsa-eco-flow.md)
- [ecoRoute 是什么、做了什么](../eco/ecoroute.md)
- [Memory Hold 大 · DMSA 插 Buf 后 Clock ECO 做短](./memory-hold-dmsa-clock-eco-shorten.md)
- [Hold 怎么修](../hold_opt/fix-hold-violation.md)
- [Setup 怎么修](../setup_opt/fix-setup-violation.md)

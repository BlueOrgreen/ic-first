# FEOL 和 BEOL 是什么意思

> 日期：2026-07-13  
> 来源：学习问答整理

---

## 问题

FEOL 和 BEOL 是什么意思？

---

## 解答

**FEOL** 和 **BEOL** 是芯片制造流程中对两个阶段的划分，按工艺顺序来记：**先 FEOL，后 BEOL**。

---

## 1. FEOL — Front-End Of Line（前道）

**FEOL = 在硅片上做晶体管**，相当于芯片的「地基」。

主要包含：

- **OD**（有源区 / Active Area）
- **POLY**（多晶硅栅极）
- **NPLUS / PPLUS**（源漏注入）
- **CO**（Contact，连接晶体管与上层金属）

对应笔记里的 **Base Layer**：标准单元里真正产生逻辑功能的器件都在这一层。Metal Stack 命名里的 **1P**（1 层 Poly）就属于 FEOL。

---

## 2. BEOL — Back-End Of Line（后道）

**BEOL = 在晶体管之上做互连**，把各个管子连起来，并供电。

主要包含：

- **M1, M2, M3 … M10** 等金属层
- **Via**（层间通孔）
- 电源/地线、信号走线、Clock 树等

对应笔记里的 **Metal Layer**。PR 阶段主要打交道的是这一层——LEF 里的 pin 位置、布线 track、VDD/VSS rail 都在 BEOL。

---

## 3. 一句话对比

| | FEOL（前道） | BEOL（后道） |
|---|---|---|
| **做什么** | 造晶体管 | 连晶体管 |
| **核心层** | OD、Poly、Contact | Metal、Via |
| **后端关注** | 标准单元内部结构（GDS 全貌） | Place & Route、布线、供电 |
| **视图** | Layout View 里的 transistor 细节 | Abstract/LEF View 里的 pin 和 OBS |

---

## 4. 和后端工作的关系

结合 [16 - Floorplan 入门](../../16-floorplan-入门.md) 与 LEF/GDS 相关笔记里的内容：

- **LEF / Abstract View**：只给 P&R 看 BEOL 信息（pin 在哪、cell 多大、哪里不能走线）
- **GDS / Layout View**：FEOL + BEOL 全都有，是 tape-out 时的完整版图

PR 阶段主要用 LEF（BEOL 抽象），merge 阶段用 GDS（FEOL + BEOL 全貌）。

---

## 5. 层叠示意（自底向上）

```
                    ┌─────────────────┐
                    │  AP / RDL       │  ← 铝垫层，主要用于 bump/bonding
                    ├─────────────────┤
  BEOL（后道）  →   │  M10 … M1       │  ← 互连布线主战场
                    ├─────────────────┤
  FEOL（前道）  →   │  Poly (1P)      │
                    │  OD / Base      │  ← 晶体管所在
                    └─────────────────┘
```

---

## 相关文档

- [51 - IC 后端基本概念与专业术语速查](../../51-backend-glossary-入门.md)
- [53 - Metal Stack 入门（金属层叠与绕线规划）](../../53-metal-stack-入门.md)
- [16 - Floorplan §7.5 Tap / Endcap / Filler](../../16-floorplan-入门.md#75-tap-cell--endcap--filler)

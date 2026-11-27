# 插 filler 和插 dummy 分别解决什么

> 日期：2026-08-29  
> 来源：学习问答整理  
> 阶段：Chip Finish

---

## 原话

> 插 filler 和插 dummy？  
> 插 filler 是为了让 N-Well 连接起来，插 dummy 是为了解决 Metal 的 density 满足 foundry 的要求。

---

## 一句话

两个都是「物理填空」，但**填的对象和目的不同**：**filler 填的是 std cell row 里的空隙**（器件层，保 N-Well / implant / rail 连续）；**dummy 填的是金属层的空白**（CMP 密度，满足 foundry 的 density 规则）。

---

## 1. Filler：填 std cell 行的空隙

| 项 | 说明 |
|----|------|
| 为什么必须填 | place / opt 之后 row 里留有空隙 → **N-Well / implant 断开**（well 连续性 DRC 违例），M1 **power rail（follow pin）也会断**——foundry 要求单元行连续无缝 |
| 填的是什么 | **无逻辑功能的空单元**（`FILL1 / FILL2 / FILL4…` 不同宽度拼缝），内部只有 well / implant / rail，没有信号 pin |
| 命令 | `addFiller -cell {FILL1 FILL2 FILL4 …} -prefix FILL`（ECO 前常删掉、ECO 后重加） |
| 姊妹单元 | **Decap**——带去耦电容的「加强版 filler」，填缝时优先用（见[Decap Cell](../2026_07_19/decap-cell.md)） |

---

## 2. Dummy：填金属层的空白

| 项 | 说明 |
|----|------|
| 为什么必须填 | **CMP（化学机械抛光）** 要求每层金属密度落在窗口内；布线后大片空白区密度太低 → 抛光不均（dishing / erosion）→ 良率下降 → **foundry 的 min / max density 规则** |
| 填的是什么 | **无电气连接的金属形状**（浮空），纯粹垫密度；广义的 dummy 还包括 **OD（有源区）dummy** 等非金属层 |
| 命令 | `addMetalFill`（按 tech file 里的 density 规则布） |
| 时机与注意 | route 之后、signoff DRC 之前；**fill 会改变寄生** → fill 后重抽 RC 复查 timing（timing-aware fill） |

---

## 3. 对比表

| | **Filler** | **Dummy（metal fill）** |
|--|-------------|--------------------------|
| 填什么 | std cell row 的空隙 | 金属层（以及 OD 等）的空白区域 |
| 所在层面 | 器件层（front-end：well / implant） | 金属 / 后端层 |
| 目的 | **N-Well / implant / rail 连续** | **metal density 满足 foundry 要求** |
| 电气属性 | 接 VDD / VSS，无逻辑 | 完全浮空，无任何连接 |
| 命令 | `addFiller` | `addMetalFill` |
| 阶段 | place / opt 后（ECO 前删、后补） | route 后、signoff DRC 前 |

---

## 4. 机理展开（补充理解）

- **filler 解决的是「单元行必须无缝」**：工艺上 well / implant 是靠相邻单元拼起来的，中间空一格就断；所以哪怕 placement 再干净，最后也要 filler 铺满——它填的是**器件层的连续性**；
- **dummy 解决的是「抛光要均匀」**：CMP 是物理磨平，局部金属密度不均 → 磨多磨少不一致 → 表面不平、线宽漂移；dummy 无电气功能但带来一点寄生，所以 fill 完要复查 timing——它填的是**后端层的均匀性**；
- 一句话记忆：**filler 管「断不断」，dummy 管「匀不匀」**。

---

## 相关笔记

- [Chip Finish 是什么](./what-is-chipfinish.md) —— 本阶段总览
- [ChipFinish 实操命令实录（截图识别）](./chipfinish-commands.md) —— decap / filler 两段 `addFiller` 的实际脚本
- [Decap Cell](../2026_07_19/decap-cell.md) —— filler 的姊妹单元与 `addFiller` 写法、filler vs Decap 对比
- [ChipFinish DRC：DIODMY_L / OD.S.14](../排查记录/chipfinish-drc-diodmy-ods14.md) —— OD dummy 不足的 DRC 实例（dummy 不只金属层）
- [19 - DFM 入门](../../19-dfm-入门.md) —— density / dummy fill 的 DFM 背景

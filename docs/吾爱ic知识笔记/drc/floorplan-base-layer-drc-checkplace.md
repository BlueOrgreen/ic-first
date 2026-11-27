# Floorplan：Base Layer DRC 与 `checkPlace`

> 日期：2026-09-06  
> 来源：学习问答整理  
> 阶段：Floorplan / Placement

---

## 问题

Floorplan 阶段检查 base layer DRC 是什么？怎么通过脚本 `checkPlace` 来检查？

---

## 一句话

> Floorplan 要早查 **Base Layer（前道）几何** 别踩 foundry 规则；再用 **`checkPlace`** 查 **摆放合法性**（重叠 / 出 row / 非法 site）。  
> 两者都可能叫 “DRC”，但规则对象不同。

---

![Poly number in cell row：偶数 poly / ≥10 site 通道](./images/poly-number-in-cell-row.jpg)

## 1. 检查 Base Layer DRC

**Base Layer ≈ FEOL**：OD/有源区、Poly、Well、implant 等「地基」层，不是 M1 以上的信号金属。

Floorplan 里已经摆了：

- Macro / Memory（自带完整 base 几何）
- Well tap、endcap、有时还有其它 physical cell

这些会在 die 上留下真实的 OD/Poly/Well 形状。此时查 **base layer DRC**，就是看：

| 典型问题 | 例子 |
|----------|------|
| Macro 靠太近 | OD/well 间距不够 |
| Tap / endcap 间距、对齐 | 不满足 foundry well tap 规则 |
| 与边界 / 其它硬核冲突 | enclosure、spacing 违例 |

**为何在 Floorplan 就查：**  
Base 层流片后很难靠改金属 ECO 救；Macro/tap 布局定早了，后面 place/route 很难大挪。早查早改 halo、间距、tap 策略。

和后面金属 DRC 的分工：

| 阶段 | 更常查什么 |
|------|------------|
| **Floorplan** | Base layer + 硬核/physical cell 相关 |
| **Powerplan / Route** | PG、信号金属 spacing/short 等 |
| **Calibre signoff** | 完整 foundry deck（base + metal 都查） |

工具侧可能是 Innovus 里开相关 verify / 看 Violation，或对当前版图跑一层 base 相关检查；最终仍以 **Calibre rule** 为准。概念上：**Floorplan 先把「地基」别踩坏。**

---

## 2. 用脚本 / 命令 `checkPlace` 检查

```tcl
checkPlace
# 有问题再：
refinePlace
checkPlace
```

| | 说明 |
|--|------|
| **查什么** | **摆放合法性**：重叠、出 row、不合法 site、部分密度/place 类问题 |
| **结果** | 终端汇总，或 Violation Browser 里的 **checkPlace DRC** |
| **不是什么** | **不是** Calibre 那套金属/完整几何 DRC；是 **placement legality** |

Floorplan / Place 后都可能跑：Macro、tap、endcap、后来 std cell 是否都合法落在 site/row 上。

建议顺序：

```
摆完 Macro / tap / endcap（或 place 后）
        ↓
checkPlace          ← 有没有非法摆放
        ↓（有违例）
refinePlace         ← 增量合法化
        ↓
checkPlace          ← 再确认干净
```

---

## 两者怎么配合

| 检查 | 管什么 | 一句话 |
|------|--------|--------|
| **Base layer DRC** | 前道几何会不会违 foundry 规则 | Macro/tap 的「硅上层」别撞车 |
| **`checkPlace`** | cell 有没有合法摆上 | 有没有重叠、出格子 |

> Floorplan：**地基（base）别 DRC + 摆放（checkPlace）要合法**；金属大戏留给 powerplan/route/Calibre。

---

## 面试速答

**Q：Floorplan 查 base layer DRC 和 `checkPlace` 分别查什么？**  
> Base layer DRC 查 OD/Poly/Well 等前道几何（Macro/tap 间距等）；`checkPlace` 查摆放合法性（重叠、出 row、非法 site）。不是同一套规则。

---

## 相关文档

- [Violation Browser：NanoRoute / Verify / checkPlace DRC](../2026_08_08/violation-browser-drc-types.md)
- [Placement：`checkPlace` / `refinePlace`](../../命令集合/placement-command.md)
- [FEOL / Base Layer 基本概念](../2026_07_13/feol-beol-basic-concepts.md)
- [Floorplan 要做哪些事情](../floorplan/floorplan-tasks.md)
- [Floorplan 经 Placement 自检](../floorplan/floorplan-check-via-placement.md)
- [M1.EN.9：Via 包边与 cell edge spacing](./m1-en9-cell-edge-spacing.md)

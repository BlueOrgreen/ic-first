# add Tie Cell 的作用是什么

> 日期：2026-07-29  
> 来源：学习问答整理  
> 阶段：Placement

---

## 问题

`add Tie cell` 的作用是什么？

---

## 解答

**`addTieCell` 的作用：给需要固定电平的信号插 Tie 单元，提供逻辑 1 / 逻辑 0，而不是把 net 直接接到 VDD/VSS。**

| 单元 | 输出 | 典型名 |
|------|------|--------|
| Tie-high | 恒为 1 | `TIEHI` / `TIEH` |
| Tie-low | 恒为 0 | `TIELO` / `TIEL` |

---

## 1. 为什么要插，不能直接接电源？

网表里常有 pin 要恒 0/1（未用输入、DFT、配置脚等）。若 **直接把信号 net 接到 VDD/VSS**：

- 易触发 **antenna / ESD / 工艺规则** 问题
- 电源轨与信号网混接，PV/工具也不推荐

所以用 **Tie cell**：内部从电源取恒定电平，对外是合法的信号输出，再接到那些 pin。

---

## 2. 在流程里的位置

一般在 **Placement 前后**（常和 `place_opt_design` 同阶段）做 `addTieCell`，把悬空/需 tie 的输入接到 TIEHI/TIELO。

---

## 3. 一句话总结

> **Tie cell = 专门「造」逻辑 0/1 的标准单元；`addTieCell` 就是把该 tie 的口都接上它。**

---

## 相关文档

- [54 - 标准单元命名入门](../../54-standard-cell-naming-入门.md)（Tie Cell 命名）
- [Placement 任务](../placement/placement-task.md)

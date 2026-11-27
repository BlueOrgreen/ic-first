# sroute（Special Route）是什么作用

> 日期：2026-07-21  
> 来源：学习问答整理

---

## 问题

scroute / sroute 是什么作用？

（口语里常写成 scroute，Innovus 命令一般是 **`sroute`**。）

---

## 解答

**`sroute`（Special Route）** = 专用网络布线，Powerplan 语境下最常见的是 **follow-pin（跟针）**：把 **标准单元的 PG pin（VDD/VSS）** 自动接到本行的 **Power Rail** 上——供电的「最后一跳」。

一句话：

> **Stripe/Rail 把电铺到行上；`sroute` 把每个 std cell 的电源脚焊到这条轨上。**

---

## 1. 在 PDN 里的位置

```
Power Pin（IO Pad）
    ↓
Power Ring
    ↓
Power Stripe / Mesh（高层粗线）
    ↓ via
Power Rail（通常 M1，沿 row）
    ↓  sroute / follow-pin   ← 本命令
Std Cell 的 VDD/VSS pin
```

口诀对照：[Power Ring / Stripe / Pin / Rail](../2026_07_16/powerplan-ring-stripe-pin-rail.md)  
**Pin 进门 → Ring 圈边 → Stripe 送中 → Rail 贴行 →（sroute）Cell 取电。**

---

## 2. 做什么、不做什么

| 做 | 不做 |
|----|------|
| 连接 **电源/地** 等 special net | 不当普通信号的 `routeDesign` |
| 跟 pin、贴 rail（follow pin） | 不负责逻辑信号详细布线 |
| 让 cell **真正接到电** | 不替代 Ring / Stripe / Via 的搭建 |

没有 `sroute`：stripe/rail 可能已画好，但 cell 仍可能 **电气上没接到电**。

---

## 3. 流程上何时跑

```
Floorplan（定骨架、摆 Macro）
    ↓
Powerplan：打 Ring / Stripe / Mesh / Via
    ↓
Placement（cell 进 row，PG pin 对齐 rail）
    ↓
sroute（follow pin）← 打通 cell ↔ rail
    ↓
信号布线（Global / Detail Route）等
```

Powerplan 任务清单里，**Sroute / Follow Pin** 是独立一项，见 [Powerplan 要做哪些事情](../floorplan/powerplan-tasks.md)。

---

## 4. 和「打 PG」「打 global」的区别

| 说法 | 含义 |
|------|------|
| **打 PG** | 建整套电源地网（Ring/Stripe/Rail…） |
| **`sroute`** | PG 里的一步：cell PG pin ↔ Rail |
| **打 global**（布线） | 信号网的 Global Route，与 sroute 不同 |

---

## 5. 面试一句话

> `sroute` 是 Special Route，Powerplan 里常用 follow-pin，把 std cell 的 VDD/VSS pin 接到 row 上的 Power Rail；属于供电最后一跳，不是信号详细布线。

---

## 延伸阅读

- [Powerplan：Ring / Stripe / Pin / Rail](../2026_07_16/powerplan-ring-stripe-pin-rail.md)
- [Powerplan 要做哪些事情](../floorplan/powerplan-tasks.md)
- [28 - VDD 与 VSS 入门](../../28-vdd-vss-入门.md)
- [51 - 后端术语速查 · Power Rail / sroute](../../51-backend-glossary-入门.md)
- [Floorplan · M1 pin 与 PG pin](../floorplan/m1-pin-and-pg-pin.md)

# Follow Pin 为何在 M1 横向，并接纵向 M8 而非横向 M9

> 日期：2026-07-28  
> 来源：学习问答整理

---

## 问题

在 Powerplan 设置 **follow pin** 时，会把它设在 **M1**，而且 follow pin 是 **横向** 的，会跟 **纵向的 M8**（上的 VDD/VSS）连接，而不会跟 **横向的 M9**（上的 VDD/VSS）连接。——这是为什么？

---

## 解答

这个理解基本正确，可以概括成：

> **Follow pin 在 M1 横着跟 row；取电来自与它交叉的纵向高层（如 M8），不是同向的横向 M9。**

---

## 0. 先分清：PG Pin 与 Follow Pin

这两个常一起出现，但不是同一个东西。

### PG Pin（Power/Ground Pin）

**单元上的电源脚 / 地脚**（VDD、VSS，也可能有 VVDD、VSSIO 等）。

| 点 | 说明 |
|----|------|
| 是什么 | Cell / Macro **LEF 里定义的引脚**（有层、形状、位置） |
| 常见层 | Std cell 多在 **M1**（上下边，对齐 row 的 VDD/VSS） |
| 谁提供 | **标准单元库**，不是 Powerplan 画出来的 |
| 干什么 | Cell 从这里 **取电、接地**；不是数据/时钟那种信号脚 |

一句话：**PG pin = cell 身上的电源/地接线端子。**

详见：[M1 pin 与 PG pin](../floorplan/m1-pin-and-pg-pin.md)

### Follow Pin

Powerplan / `sroute` 里的一种 **特殊布线动作**（常叫 follow-pin / 跟针）：

| 点 | 说明 |
|----|------|
| 是什么 | 沿 row 生成的 **M1 电源轨金属**（或把 pin 焊到已有 rail 上） |
| 常见层 | **M1**，方向与 row 一致（横向） |
| 谁做出来 | Powerplan 阶段 **`sroute`（follow pin）** |
| 干什么 | 把每个 std cell 的 **PG pin** 接到本行 **Power Rail**——供电「最后一跳」 |

一句话：**Follow pin = 沿着 pin/rail 把电接到每个 cell PG pin 上的那步布线。**

详见：[sroute（Special Route）](../2026_07_21/sroute-special-route.md)

### 两者关系

```
高层 Stripe（如 M9 横 → M8 纵）
        ↓ via
M1 Power Rail / Follow-pin 金属   ← follow pin 做出来的“轨”
        ↓ 电气重合 / sroute 连接
Std Cell 的 PG pin（VDD/VSS）     ← 库里自带的“脚”
```

| | PG Pin | Follow Pin |
|--|--------|------------|
| 属性 | **引脚**（库定义） | **布线动作 / 轨金属**（工具生成） |
| 有无几何 | LEF 里已有 | `sroute` 后才有（或加粗已有 rail） |
| 口语 | 「电源脚」 | 「跟针 / 跟 pin 走」 |

口诀：**PG pin 是脚；follow pin 是把脚焊到电源轨上的那道工序（及生成的 M1 轨）。**

---

## 1. 为什么 Follow Pin 在 M1、而且是横向

| 点 | 原因 |
|----|------|
| **层用 M1** | Std cell 的 **PG pin 多在 M1**；row 上的 power rail 也常是 M1 |
| **方向横向** | Row 是横的，VDD/VSS rail **沿 row 左右走**，跟 pin 对齐 |

`sroute follow pin` 做的是：**把每个 cell 的 VDD/VSS pin 焊到本行 M1 rail 上**（供电最后一跳），不是去直接接高层 stripe。

相关：[sroute（Special Route）](../2026_07_21/sroute-special-route.md)、[M1 pin 与 PG pin](../floorplan/m1-pin-and-pg-pin.md)

---

## 2. 为什么接纵向 M8，不接横向 M9

高层电源一般按 **层方向交替** 做 mesh：

```
M9  横向 stripe（VDD/VSS）     ← 和 M1 rail 同向
        ↕ via
M8  纵向 stripe（VDD/VSS）     ← 和 M1 rail 垂直交叉
        ↕ via 堆栈 …
M1  横向 follow-pin / rail     ← 跟 pin
```

| 层 | 方向 | 和 M1 rail 的关系 |
|----|------|-------------------|
| **M1 follow pin** | 横 | 贴着 row |
| **M8** | 纵 | 与 M1 **十字交叉** → 交叉点打 via → **直接给每条 rail 送电** |
| **M9** | 横 | 与 M1 **平行** → 不交叉，**不能**靠“压在同一根横线上”给整条 M1 rail 供电 |

工程上的供电路径是：

> **M9（横）给 M8（纵）供电 → M8 再经 via 落到各条横向 M1 rail / follow pin**  
> 不是 M9 直接去“贴”M1。

M9 和 M1 同向时，中间必须有 **垂直层（如 M8）当桥**，否则网格交不上、via 落点也对不齐。

---

## 3. 整条路径一句话

```
Pad / Ring
    → M9 横 stripe
    → via
    → M8 纵 stripe
    → via 堆栈 …
    → M1 横 rail / follow-pin
    → cell PG pin
```

口诀对照：[物理供电路径](./physical-power-path.md)  
**Pin 进门 → Ring 圈边 → Stripe 送中 → Via 下落 → Rail 贴行 → sroute 进脚。**

本问题补充的一点是：**落到 M1 rail 的那一跳，来自与 rail 垂直的 stripe（例：M8），而不是与 rail 平行的 stripe（例：M9）。**

> 注：具体用哪一层做纵/横 stripe，以项目 metal stack 与 Powerplan 脚本为准；这里的 M8/M9 是常见示例。

---

## 延伸阅读

- [物理供电路径](./physical-power-path.md)
- [sroute（Special Route）](../2026_07_21/sroute-special-route.md)
- [Powerplan：Ring / Stripe / Pin / Rail](../2026_07_16/powerplan-ring-stripe-pin-rail.md)
- [M1 pin 与 PG pin](../floorplan/m1-pin-and-pg-pin.md)
- [Powerplan 要做哪些事情](../floorplan/powerplan-tasks.md)

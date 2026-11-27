# Special Route 与 Signal Route 分别是什么

> 日期：2026-09-06  
> 来源：学习问答整理  
> 阶段：Powerplan / Route

---

## 问题

special route 和 signal route 分别是什么？

---

## 一句话

> **Special route（`sroute`）布电源地等专用网；Signal route 布普通逻辑信号网。**  
> Powerplan 用 special；信号靠后面的 signal / detail route。

---

## 对照表

| | **Special route（`sroute`）** | **Signal route（信号布线）** |
|--|------------------------------|------------------------------|
| **布什么** | **专用网**：主要是 **电源/地（PG）**，有时含部分特殊结构 | **逻辑信号网**（data、控制等普通 net） |
| **典型内容** | follow-pin：把 std cell 的 VDD/VSS pin 接到 M1 rail；PG via 等 | 按 timing/拥塞在 signal layer 上走金属 + via |
| **何时做** | 多在 **Powerplan**（rail / stripe 之后） | 多在 **Route** 阶段（CTS 后常见；clock 常在 CTS 里先布） |
| **线的样子** | 宽、规则、跟 PDN 结构走 | 细密、绕障碍、跟 path 走 |
| **Innovus** | `sroute` | `routeDesign` / detail route 等 |

---

## 直觉

```
Special route：把「电」接到每个 cell 的电源脚（PDN 最后一跳）
Signal route：把「信号」从 A 的输出接到 B 的输入
```

Special 在 PDN 里的位置（示意）：

```
Power Pin / Ring / Stripe
        ↓ via
Power Rail（常 M1）
        ↓  sroute / follow-pin   ← special route
Std Cell VDD/VSS pin
```

---

## 和时钟布线别混

| 类型 | 说明 |
|------|------|
| **Special** | PG 专用 |
| **Clock route** | 时钟网，常在 **CTS** 的 Clock Routing 里做（可带 NDR） |
| **Signal route** | 其余逻辑信号，Route 阶段 |

---

## 面试速答

**Q：special route 和 signal route 区别？**  
> Special 布电源地等专用网（如 `sroute` follow-pin）；Signal 布逻辑信号。一个保供电，一个传数据。

---

## 相关文档

- [sroute（Special Route）详解](../2026_07_21/sroute-special-route.md)
- [Power Ring / Stripe / Pin / Rail](../2026_07_16/powerplan-ring-stripe-pin-rail.md)
- [M1 pin 与 PG pin](../floorplan/m1-pin-and-pg-pin.md)
- [CTS：clock net 真实 routing](../cts/cts-command.md)

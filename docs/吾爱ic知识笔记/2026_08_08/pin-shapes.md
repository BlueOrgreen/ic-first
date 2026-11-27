# Pin Shapes 是什么

> 日期：2026-08-09  
> 来源：学习问答整理

---

## 问题

Pin shapes 是什么？

---

## 解答

**Pin shapes** = 单元（std cell / macro / IO）在版图上 **引脚的金属几何形状**：在哪一层、什么矩形/多边形、多大面积——路由器真正要「焊」上的那块金属。

### 它是什么

| 层面 | 含义 |
|------|------|
| **Pin（名字）** | 逻辑/电气口，如 `A`、`Y`、`VDD` |
| **Pin shape** | 这个口在 LEF 里画好的 **物理金属块**（layer + geometry） |

没有 shape，工具只知道「有个脚叫 A」，不知道该往哪块金属上连线。

```
Cell 边界
┌─────────────────┐
│                 │
│    ┌──┐  ← pin shape（如 M1 上的小矩形）
│    │A │     属于 pin「A」
│    └──┘
└─────────────────┘
        ↕ route / sroute
     信号线或 PG rail
```

### 从哪来

主要在 **LEF** 里由库定义，例如：

- 信号脚：常在 M1/M2，供 NanoRoute 打线
- **PG pin**：常在 M1，和 Power Rail 对齐，供 `sroute` 接电

Macro/IO 的 pin shape 可能更大、多层，方便 stripe 或信号对接。

### 和相关概念的区别

| 概念 | 指什么 |
|------|--------|
| **Pin** | 端口名 + 电气属性 |
| **Pin shape** | 端口的 **几何外形**（接线段） |
| **Net** | 多个 pin 之间的逻辑连接 |
| **Wire / route** | 把 pin shape 连起来的金属 |

口语「看 pin shapes」= 在 GUI 里打开 pin 金属显示，检查有没有 shape、有没有和 rail/stripe 对上、有没有 floating。

### 一句话

> **Pin shape = 引脚在版图上的金属落点；有名字还不够，有 shape 才能真正布线/接电。**

---

## 相关笔记

- [M1 pin 与 PG pin](../floorplan/m1-pin-and-pg-pin.md)
- [Global Net Connect 与信号/PG](./global-net-connect-signal-vs-pg.md)
- [物理供电路径](../powerplan/physical-power-path.md)
- [sroute（Special Route）](../2026_07_21/sroute-special-route.md)

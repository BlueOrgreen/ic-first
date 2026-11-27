# M1 pin 与 PG pin 是什么意思

> 日期：2026-07-21  
> 来源：学习问答整理

---

## 问题一：M1 的 pin 指什么意思？

---

## 解答一

**M1 的 pin** = 定义在 **Metal 1（第一层金属）** 上的 **引脚几何**——信号脚或电源脚的金属形状落在 M1。

### 拆开读

| 词 | 含义 |
|----|------|
| **M1** | 工艺里最靠近扩散区/多晶的一层互连金属（Metal 1） |
| **pin** | cell / macro / port 上的连接点（LEF 里有层、形状、坐标） |

合在一起：**这个脚的金属 pad 在 M1 上**，Router / sroute 要在 M1（或经 via 转到别的层）才能接到它。

### 最常见两种

**1）标准单元信号 pin 在 M1**

很多库的 std cell 输入/输出 pin 画在 **M1**：

```
Std cell
  pin A、ZN 的 shape → Metal1
Router 从 M1 pin 拉出信号线（可再 via 到 M2/M3…）
```

**2）PG pin 在 M1（和 Power Rail / sroute 强相关）**

Std cell 的 **VDD/VSS pin** 也常在 **M1**，和 row 上的 **M1 Power Rail** 对齐；`sroute` 在 M1 上把 pin 贴到 rail。

```
M1 Power Rail（沿 row）
    ↕ sroute
M1 上的 cell PG pin
```

培训里说「落到 M1 rail、接 M1 pin」，指的就是这层。

### 和「高层 pin」对比

| 说法 | 含义 |
|------|------|
| **M1 pin** | 脚在 Metal1，多见于 std cell |
| **高层 pin**（如 M3/M4…） | Macro / IO / 部分库把 pin 放在更上层，布线从那一层进出 |

Macro 的 signal pin 不一定在 M1；**「M1 的 pin」特指层属性是 M1 的那些脚**。

### 一句话

> **M1 pin = 引脚金属形状做在 Metal1 上**；对 std cell 来说，信号脚和电源脚都很常见，电源脚还要和 M1 rail + `sroute` 配合取电。

---

## 问题二：PG pin 指什么意思？

---

## 解答二

**PG pin** = **Power/Ground pin**，单元上的 **电源脚和地脚**（通常是 VDD、VSS，也可能有 VVDD、VSSIO 等）。

### 拆开

| 词 | 含义 |
|----|------|
| **PG** | Power + Ground |
| **pin** | cell / macro 上的引脚 |

合起来：不是数据/时钟那种信号脚，而是 **取电、接地** 用的脚。

### 和信号 pin 对比

| | **信号 pin** | **PG pin** |
|--|--------------|------------|
| 例子 | `A`、`ZN`、`D`、`CK` | `VDD`、`VSS` |
| 连什么 | 逻辑 net → 信号布线 | 电源地网 → rail / stripe / sroute |
| 作用 | 传 0/1 | 给晶体管供电 |

### 在流程里

```
LEF 里定义 cell 的 PG pin（层、形状，常在 M1）
    ↓
Placement：cell 进 row，PG pin 对齐 Power Rail
    ↓
sroute：把 PG pin 接到 rail
    ↓
电流：Stripe → Rail → PG pin → 单元内部
```

Macro 也有 PG pin，接到专用电源或 stripe，不一定走 std cell 那套 follow-pin。

### 一句话

> **PG pin = 单元的电源/地引脚**；信号走信号 pin，电走 PG pin。

---

## 二者关系（合记）

| 说法 | 强调什么 |
|------|----------|
| **PG pin** | 脚的 **功能**：电源/地 |
| **M1 pin** | 脚的 **所在金属层**：在 Metal1 |

常叠在一起说：**「M1 上的 PG pin」** = 电源地脚，且形状在 M1，和 M1 Power Rail + `sroute` 对接。

```
PG pin（功能：供电）
    └── 常落在 M1（层：M1 pin）
            ↕ sroute
        M1 Power Rail
```

---

## 延伸阅读

- [sroute（Special Route）](../2026_07_21/sroute-special-route.md)
- [Powerplan：Ring / Stripe / Pin / Rail](../2026_07_16/powerplan-ring-stripe-pin-rail.md)
- [Powerplan 要做哪些事情](./powerplan-tasks.md)
- [Port / Pin / Net 基本概念](../2026_07_21/port-pin-net-basics.md)
- [28 - VDD 与 VSS 入门](../../28-vdd-vss-入门.md)

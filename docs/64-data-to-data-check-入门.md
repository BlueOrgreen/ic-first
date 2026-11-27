# 64 - Data To Data Check 入门

> 专题入门 · 约 25–35 分钟 · 配合 [15 - SDC](./15-sdc-入门.md)、[39 - Setup/Hold](./39-setup-hold-入门.md)、[22 - STA 检查类型](./22-sta-checks-入门.md) 阅读

[← Time Borrowing 入门](./63-time-borrowing-入门.md) | [返回索引](./README.md) | [下一篇：STA 检查类型 →](./22-sta-checks-入门.md)

> 课件来源：Coachip · Introduction to Static Timing Analysis · **Data To Data Checks**  
> 本文整理自 Data To Data Check 课件幻灯片，结合 SDC 约束与波形图重写。

---

## 学习目标

- 理解 **Data To Data Check** 是什么、与常规 Setup/Hold 有何不同
- 能区分 **Related Pin** 与 **Constrained Pin** 的角色
- 会写 **`set_data_check`** 的 setup / hold 约束
- 能从波形图读出 setup/hold 窗口与违例含义
- 知道典型应用场景（I2C、握手、异步控制信号等）

---

## 1. 一句话总览

**Data To Data Check（数据对数据检查）** 是 STA 里一种 **两个数据 pin 之间** 的时序检查——**不是** 传统的「时钟沿 vs 数据」关系。

| | 常规 Setup/Hold | Data To Data Check |
|--|-----------------|-------------------|
| **参考对象** | **Clock** 边沿 | 另一个 **Data** 信号的边沿 |
| **被检查对象** | Data pin | 另一个 Data pin |
| **SDC** | `create_clock` + 自动推导 | **`set_data_check`** 显式声明 |
| **典型场景** | Reg-to-Reg | 总线协议、握手、异步控制 |

**人话：** 普通 setup/hold 是「数据能不能赶上时钟班车」；data to data check 是「信号 A 变化时，信号 B 有没有提前/保持够久」——A 在这个检查里 **扮演时钟的角色**。

---

## 2. 课件图总览

![Data To Data Check：SDA/SCTRL 框图与 setup/hold 波形](./assets/data-to-data-check-slide.png)

幻灯片包含三部分：

| 区域 | 内容 |
|------|------|
| **左侧文字** | `set_data_check` 语法、setup/hold 含义 |
| **右上框图** | SDA（Related pin）、SCTRL（Constrained pin） |
| **右下波形** | SDA 边沿前后 SCTRL 的 setup 2.1ns / hold 1.5ns 窗口 |

---

## 3. 核心概念：Related Pin vs Constrained Pin

```
        ┌─────────────────┐
 SDA ──→│  Related pin    │  ← 在这个检查里「像时钟」
        │  (Clock 角色)   │
        ├─────────────────┤
SCTRL ─→│ Constrained pin │  ← 被检查「像数据」
        │  (Data 角色)    │
        └─────────────────┘
```

| 术语 | 英文 | 角色 | 课件例子 |
|------|------|------|----------|
| **相关引脚** | **Related Pin** | 参考边沿的来源，**当作 clock** | **SDA** |
| **被约束引脚** | **Constrained Pin** | 被检查稳定性的 pin，**当作 data** | **SCTRL** |

> **注意 `-from` / `-to` 方向：**  
> `-from` = Related pin（参考）  
> `-to` = Constrained pin（被检查）

---

## 4. SDC 语法

课件示例：

```tcl
set_data_check -from SDA -to SCTRL -setup 2.1
set_data_check -from SDA -to SCTRL -hold  1.5
```

### 4.1 命令格式

```tcl
set_data_check
    -from  related_pin      ;# 相关引脚（参考边沿，像 clock）
    -to    constrained_pin  ;# 被约束引脚（像 data）
    -setup value             ;# setup 时间（可选）
    -hold  value             ;# hold 时间（可选）
    [-rise | -fall]          ;# 参考边沿极性（可选）
    [-clock clock_name]      ;# 关联时钟域（可选，工具相关）
```

### 4.2 参数含义（课件例子）

| 约束 | 命令 | 含义 |
|------|------|------|
| **Setup 2.1ns** | `-setup 2.1` | SCTRL 须在 SDA **边沿之前** 稳定 ≥ 2.1ns |
| **Hold 1.5ns** | `-hold 1.5` | SCTRL 须在 SDA **边沿之后** 保持 ≥ 1.5ns |

课件原文：

> The setup data check implies that **SCTRL should arrive at least 2.1ns prior to the edge of the related pin SDA**. Otherwise it is a data to data setup check violation.

---

## 5. 波形解读

### 5.1 Setup Check（建立时间）

```
SDA (Related):     ______|‾‾|______
                           ↑ 参考边沿（上升沿）
SCTRL (Constrained):
Setup 窗口:        ←── 2.1ns ──→|
                   [须在此窗口内稳定]
违例区:            XXXX          ← SCTRL 在窗口内变化 → Violation
```

**规则：** SCTRL 必须在 SDA 边沿到来 **之前至少 2.1ns** 就已经稳定。若在 2.1ns 窗口内还在跳变 → **data to data setup violation**。

### 5.2 Hold Check（保持时间）

```
SDA (Related):     ______|‾‾|______
                           ↑ 参考边沿
SCTRL (Constrained):
Hold 窗口:                  |←── 1.5ns ──→
                            [须保持 stable]
违例区:                     XXXX          ← 边沿后太快变化 → Violation
```

**规则：** SDA 边沿之后，SCTRL 还必须 **保持至少 1.5ns** 不变。若边沿后太快变化 → **data to data hold violation**。

### 5.3 与常规 Setup/Hold 对比

```
常规 DFF Setup/Hold:
  CLK ────|↑|────────────
  D   ────────[稳定窗口]──→ 在 CLK 沿前/后稳定

Data To Data Check:
  SDA ────|↑|────────────   ← Related pin 边沿代替 CLK
  SCTRL ──[稳定窗口]────────→ 在 SDA 沿前/后稳定
```

---

## 6. 关键规则（课件要点）

1. **用 `set_data_check` 约束声明** data to data 检查关系。
2. **Related pin 的边沿** 是被约束 pin 的 **参考时刻**（类似 clock active edge）。
3. **Data to data setup check** 在 **与 launch edge 相同的边沿** 上执行（课件原文：*performed on the same edge as the launch edge*）。
4. Setup 违例：constrained pin 在 related pin 边沿 **前** 的稳定时间不够。
5. Hold 违例：constrained pin 在 related pin 边沿 **后** 的保持时间不够。

---

## 7. 为什么需要 Data To Data Check？

常规 STA 默认只查 **clock ↔ data** 路径。但有些接口 **两个信号都是 data**，它们之间的相对时序由 **协议规范** 决定，而不是系统时钟。

### 典型场景

| 场景 | Related pin | Constrained pin | 说明 |
|------|-------------|-----------------|------|
| **I2C / 类似总线** | SDA | SCL 或控制信号 | 数据相对时钟/控制线稳定 |
| **握手协议** | `req` | `ack` | ack 须在 req 变化后一定时间有效 |
| **异步复位/控制** | 控制信号 A | 控制信号 B | 两路控制信号间的顺序约束 |
| **IP 接口 spec** | 参考 pin | 数据 pin | datasheet 给出 tSU/tH 相对关系 |

**人话：** 协议手册写「B 必须在 A 上升沿前 2.1ns 稳定」——这不是 clock 约束，要用 **`set_data_check`** 告诉 STA。

---

## 8. 与相关检查的区别

| 检查类型 | 参考 | 被检查 | SDC |
|----------|------|--------|-----|
| **Setup/Hold** | Clock 边沿 | DFF 的 D | `create_clock` |
| **Recovery/Removal** | Clock 边沿 | 异步 RST/SET | 库 arc + 约束 |
| **Data To Data** | **Data pin 边沿** | **另一个 Data pin** | **`set_data_check`** |
| **Input/Output Delay** | Clock | Port | `set_input/output_delay` |

Data To Data Check **不是** false path，也 **不是** multi-cycle path——它是 **独立的 timing arc**，只是参考源从 clock 换成了 data pin。

---

## 9. STA 报告里怎么认

违例报告可能出现类似：

```
*** DATA CHECK VIOLATION ***
Check Type: setup (data to data)
From Pin:   SDA (related)
To Pin:     SCTRL (constrained)
Required:   2.1
Actual:     1.8
Slack:      -0.3
```

| 字段 | 含义 |
|------|------|
| **From Pin** | Related pin（参考边沿） |
| **To Pin** | Constrained pin（被检查） |
| **Check Type** | setup 或 hold |
| **Slack < 0** | 违例 |

---

## 10. 完整例子走读（课件数值）

### 约束

```tcl
set_data_check -from [get_ports SDA] -to [get_ports SCTRL] -setup 2.1
set_data_check -from [get_ports SDA] -to [get_ports SCTRL] -hold  1.5
```

### Setup 分析

```
要求：SCTRL 在 SDA ↑ 之前 ≥ 2.1ns 稳定
若 SCTRL 到达/变化时刻距 SDA ↑ 只有 1.8ns → Slack = 1.8 - 2.1 = -0.3ns → 违例
```

### Hold 分析

```
要求：SCTRL 在 SDA ↑ 之后 ≥ 1.5ns 保持
若 SCTRL 在边沿后 0.8ns 就变化 → Slack = 0.8 - 1.5 = -0.7ns → 违例
```

### 修法（工程直觉）

| 违例 | 修法 |
|------|------|
| **Setup 违例** | 让 SCTRL 路径 **更快**（减 delay、挪 logic、upsize） |
| **Hold 违例** | 让 SCTRL 路径 **更慢**（插 delay buffer） |
| **约束本身不对** | 核对 IP datasheet，修正 `-setup`/`-hold` 数值 |

---

## 11. 概念关系图

```mermaid
flowchart LR
    subgraph sdc [SDC 约束]
        CMD["set_data_check<br/>-from SDA -to SCTRL"]
    end

    subgraph pins [引脚角色]
        RP[Related Pin SDA<br/>像 Clock]
        CP[Constrained Pin SCTRL<br/>像 Data]
    end

    subgraph checks [STA 检查]
        SU[Setup: SCTRL 在 SDA 沿前稳定]
        HO[Hold: SCTRL 在 SDA 沿后保持]
    end

    CMD --> RP --> SU
    CMD --> CP --> SU
    RP --> HO
    CP --> HO
```

---

## 12. 面试速答

**Q：Data To Data Check 是什么？**

> 两个 data pin 之间的 setup/hold 检查。Related pin 的边沿当参考（像 clock），Constrained pin 是被检查的数据。用 `set_data_check` 声明。

**Q：`-from` 和 `-to` 分别是什么？**

> `-from` 是 Related pin（参考边沿）；`-to` 是 Constrained pin（被检查 pin）。课件例：`-from SDA -to SCTRL`。

**Q：和常规 setup/hold 有何不同？**

> 常规 setup/hold 参考 clock 边沿；data to data check 参考 **另一个 data pin 的边沿**，用于协议/接口类相对时序。

**Q：Setup 2.1 是什么意思？**

> Constrained pin（SCTRL）必须在 Related pin（SDA）边沿到来 **之前至少 2.1ns** 稳定，否则 setup 违例。

---

## 13. 自检清单

- [ ] 能解释 Related pin 与 Constrained pin 的角色
- [ ] 能写出 `set_data_check` 的 setup 和 hold 约束
- [ ] 能从波形读出 setup/hold 窗口与违例
- [ ] 能区分 data to data check 与常规 clock-data setup/hold
- [ ] 知道典型应用场景（总线协议、握手、IP 接口 spec）
- [ ] 能在 STA 报告中识别 data check violation

---

## 14. 延伸阅读

| 文档 | 内容 |
|------|------|
| [39 - Setup/Hold 入门](./39-setup-hold-入门.md) | 常规 setup/hold 公式与波形 |
| [15 - SDC 入门](./15-sdc-入门.md) | SDC 约束体系 |
| [22 - STA 检查类型](./22-sta-checks-入门.md) | 各类 timing check 全景 |
| [61 - 特殊时序检查·多时钟](./61-特殊时序检查-多时钟-入门.md) | 另一类特殊 STA |
| [63 - Time Borrowing](./63-time-borrowing-入门.md) | Latch 路径特殊检查 |
| [17 - IO Position](./17-io-position-入门.md) | 接口 pin 与 IO timing |

---

## 参考来源

- Coachip · Introduction to Static Timing Analysis · Slide 13 - Data To Data Checks
- Synopsys Design Constraints（SDC）· `set_data_check` 命令

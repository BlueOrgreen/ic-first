# 28 - VDD 与 VSS 入门（电源与地）

> 专题入门 · 约 30–45 分钟 · 配合 [16 - Floorplan 入门](./16-floorplan-入门.md) 与 [27 - Power Integrity 入门](./27-power-integrity-入门.md) 阅读

[← IR Drop 入门](./46-ir-drop-入门.md) | [返回索引](./README.md) | [下一篇：Metal Stack 入门 →](./53-metal-stack-入门.md)

---

## 学习目标

- 理解 VDD 和 VSS 分别是什么、在芯片里扮演什么角色
- 掌握标准单元如何通过 Power / Ground Rail 接入 VDD/VSS
- 知道多电压域、模拟电源（VDDA/VSSA）等常见变体
- 理解后端工程师在 Powerplan 阶段要为 VDD/VSS 做什么
- 能区分 VDD/VSS 与信号 net、时钟 net 的本质差异

---

## 1. 一句话定义

| 名称 | 一句话 |
|------|--------|
| **VDD** | 芯片的**电源正极**，给所有单元「供电」的高电位参考 |
| **VSS** | 芯片的**地/电源负极**，低电位参考，电流的「回路终点」 |

**类比：**

- **VDD** = 水塔（提供水压/电压）
- **VSS** = 下水道（水/电流流回去的地方）
- **信号线** = 水龙头的开关（控制逻辑 0/1）

没有 VDD/VSS，晶体管无法工作，芯片就是「断电的电路板」。

---

## 2. 从电路直觉理解

### 2.1 CMOS 单元为什么需要 VDD 和 VSS？

CMOS 门由 **PMOS** 和 **NMOS** 组成（详见 [43 - PMOS 与 CMOS 入门](./43-pmos-cmos-入门.md)）：

```mermaid
flowchart TB
    VDD["VDD（高电平电源）"]
    PMOS["PMOS 上拉管"]
    OUT["输出 Y"]
    NMOS["NMOS 下拉管"]
    VSS["VSS（地）"]

    VDD --> PMOS --> OUT
    OUT --> NMOS --> VSS
```

| 晶体管 | 接什么 | 作用 |
|--------|--------|------|
| **PMOS** | 源极接 **VDD** | 输出拉高到逻辑 1 |
| **NMOS** | 源极接 **VSS** | 输出拉低到逻辑 0 |

电流路径直觉：

```
输出从 0→1：VDD → PMOS → 输出电容充电
输出从 1→0：输出电容 → NMOS → VSS 放电
```

**关键：** VDD 和 VSS 不是「装饰」，而是每个门工作的**能量来源和回路**。

### 2.2 逻辑电平与 VDD 的关系

在典型 CMOS 工艺中（以 1.0V 工艺为例）：

| 电平 | 电压范围（近似） | 含义 |
|------|------------------|------|
| **逻辑 1** | 接近 VDD（如 0.8V ~ 1.0V） | 高电平 |
| **逻辑 0** | 接近 VSS（如 0V ~ 0.2V） | 低电平 |

`.lib` 库文件中的 cell delay、功耗都基于**标称 VDD**（如 1.0V）标注。实际 VDD 因 IR Drop 偏低时，cell 会变慢——这是后端必须关心 VDD 质量的原因。

---

## 3. 标准单元里的 VDD / VSS

### 3.1 Row（行）结构

标准单元摆在 **Row** 里，每行上下各有一条电源轨道：

```
  ═══════════════════════════════  ← VDD rail（power，上方）
  ┌──┐ ┌────┐ ┌──┐ ┌──────┐ ┌──┐
  │  │ │    │ │  │ │      │ │  │   ← 标准单元（高度固定）
  └──┘ └────┘ └──┘ └──────┘ └──┘
  ═══════════════════════════════  ← VSS rail（ground，下方）
```

| 要素 | 说明 |
|------|------|
| **VDD rail** | 该行所有 cell 共享的上轨，通常在 M1 金属层 |
| **VSS rail** | 该行所有 cell 共享的下轨 |
| **cell 的 VDD/VSS pin** | 单元版图上的电源引脚，必须与 rail 物理连接 |
| **N-well / P-substrate** | 阱/衬底也需正确偏置（通常 NWELL→VDD，PWELL→VSS） |

详见 [12 - P&R §2.1](./12-pnr-入门.md#21-标准单元standard-cell) 与 [27 - Power Integrity §4.3](./27-power-integrity-入门.md#43-标准单元如何接入对应原图)。

### 3.2 相邻 Row 之间

```
Row 0:  VDD ═══ [cells] ═══ VSS
                          ↕（VSS 与下一行 VDD 可能共享或通过 via 连接）
Row 1:  VDD ═══ [cells] ═══ VSS
Row 2:  VDD ═══ [cells] ═══ VSS
```

**所有 row 的 VDD 最终汇入 Power Mesh / Stripe，所有 VSS 同理，再连到 IO Pad。**

这句话说的是：**每一行 cell 只吃「家门口」的 Row Rail，但 Row Rail 自己要从芯片边缘把电送进来**。可以分成 **由外向内** 四层来记：

![VDD/VSS 供电路径：Row Rail → Power Mesh/Stripe → Power Ring → IO Pad（俯视 + 剖面）](./assets/vdd-vss-row-to-pad-path.svg)

| 层级 | 是什么 | 人话 |
|------|--------|------|
| **① IO Pad** | 芯片边缘的电源/地焊盘 | 封装把 **PCB 上的电** 送进芯片的「插座」 |
| **② Power Ring** | 沿 Core 边界绕一圈的粗电源环 | 把 Pad 的电流 **先兜到 Core 四周** |
| **③ Power Stripe / Mesh** | 进入 Core 内部的粗金属条或网格 | 像 **主干道**，把电从四周 **铺到每一行附近** |
| **④ Row Rail（M1）** | 每行 std cell 上下各一条细轨 | 像 **胡同口**，该行所有 cell 的 PG pin **贴在这条轨上** |
| **⑤ Cell VDD/VSS pin** | 标准单元版图上的电源引脚 | 每个门真正 **取电/回流** 的端口 |

**VDD 走法（由外向内）：**

```
PCB → IO Pad(VDD) → Power Ring → Power Stripe/Mesh → via ↓ → Row VDD rail → cell VDD pin
```

**VSS 完全对称（电流最终要回到地 Pad）：**

```
cell VSS pin → Row VSS rail → via ↑ → VSS Mesh/Stripe → Power Ring → IO Pad(VSS) → PCB
```

#### 俯视：Row 与 Mesh 怎么接上？

```
芯片边缘
┌── VDD Pad ── VSS Pad ── VDD Pad ─────────────────┐
│  ╔════════════════ Power Ring ════════════════╗  │
│  ║  ═════ VDD Stripe（横向粗线，多层）═════   ║  │
│  ║  │ │ │  VSS 竖向 strap（与 VDD 交叉成网）  ║  │
│  ║  ─── Row0 VDD rail ─ [cell][cell][cell]   ║  │  ← 每行一对细轨
│  ║  ─── Row0 VSS rail ─────────────────────   ║  │
│  ║  ─── Row1 VDD rail ─ [cell][cell] ...     ║  │
│  ║  ─── Row1 VSS rail ─────────────────────   ║  │
│  ╚═══════════════════════════════════════════╝  │
└──────────────────────────────────────────────────┘
```

- **横向** 一排排 Row：cell 只和 **本行的 VDD/VSS rail** 相连（Placement 后 sroute / follow-pin 自动贴轨）。
- **纵向** 在 Row rail 与 Stripe 交叉处打 **via**，把 M1 上的 rail **挂到** 更粗的 Mesh/Stripe 上。
- 很多 Row 的 rail 通过 Mesh **汇成一片电网**，再经 Ring **回到边缘 Pad**。

#### 常见困惑

| 疑问 | 解答 |
|------|------|
| Row rail 已经有一根 VDD 了，为什么还要 Mesh？ | 一根 M1 细轨 **电阻大、载流小**，撑不起全芯片电流；Mesh 用 **高层粗金属** 低电阻配送，Row rail 只做「最后一百米」。 |
| VDD 和 VSS 的 Mesh 会混在一起吗？ | **不会**。VDD、VSS 是 **两套独立网络**，在版图上分开走线，DRC 禁止短路。 |
| 「汇入」是电流还是物理线？ | 两者都是：物理上 rail 通过 via **并入** Mesh；电流从 Pad **经 Mesh 分流** 到各行 cell，翻转后再 **经 VSS Mesh 汇回** VSS Pad。 |

更完整的 Power Ring / Stripe / Mesh 规划见 [16 - Floorplan §6](./16-floorplan-入门.md#6-power-mesh--power-plan电源规划)；金属层分工见 [53 - Metal Stack 入门](./53-metal-stack-入门.md#62-a7-block-实例1p10m5x2y2z)（高层 metal 常分配给 Power）。

---

## 4. VDD / VSS 从封装到单元

> 分层示意图见 [§3.2 供电路径图](#32-相邻-row-之间)（俯视 + 剖面）。

```mermaid
flowchart TB
    PKG["封装/PCB 电源"]
    PAD["IO Pad<br/>VDD / VSS"]
    RING["Power Ring"]
    STRIPE["Power Stripe / Mesh"]
    RAIL["Row Rail（M1）"]
    CELL["标准单元 VDD/VSS pin"]

    PKG --> PAD --> RING --> STRIPE --> RAIL --> CELL
```

| 层次 | 作用 |
|------|------|
| **IO Pad** | 芯片边缘的 VDD/VSS 引脚，从封装引入电流 |
| **Power Ring** | 沿 core 边界绕一圈，把 pad 的电流引进来 |
| **Power Stripe / Mesh** | 粗金属条/网格，把电送到芯片内部 |
| **Row Rail** | 每行 cell 直接接入的细电源轨 |
| **Cell pin** | 每个门的 VDD/VSS 引脚 |

**后端在 Floorplan / Powerplan 阶段** 就要规划这条路径。详见 [16 - Floorplan §6](./16-floorplan-入门.md#6-power-mesh--power-plan电源规划)。

---

## 5. 常见命名变体

实际芯片不只有一对 VDD/VSS：

| 名称 | 典型用途 |
|------|----------|
| **VDD** | 数字核心电源（如 1.0V） |
| **VSS** | 数字地（0V） |
| **VDDA** | 模拟电路电源（干净、低噪声） |
| **VSSA** | 模拟地（与数字 VSS 分开，避免噪声） |
| **VDDIO** | IO 单元电源（如 1.8V，电平与 core 不同） |
| **VSSIO** | IO 地 |
| **VDDG** | 门控/特殊域电源 |

### 5.1 为什么要分多个 VDD/VSS？

| 原因 | 例子 |
|------|------|
| **电平不同** | Core 1.0V，IO 1.8V/3.3V |
| **噪声隔离** | 数字大电流开关噪声不污染模拟/PLL |
| **低功耗** | 不同模块用不同电压（multi-VDD） |
| **可靠性** | ESD 保护、Power clamp 接在特定 VDD/VSS 对之间 |

后端 Floorplan 要为每个电压域规划独立的 **Power Mesh** 和 **Level Shifter** 区域。

---

## 6. VDD/VSS 与信号 Net 的区别

| | VDD / VSS | 信号 Net（如 `clk`、`data`） |
|---|-----------|---------------------------|
| **作用** | 供电、提供参考电位 | 传递逻辑信息 |
| **电压** | 相对固定（配电） | 在 0/1 之间翻转 |
| **连接对象** | 几乎所有 cell 的电源 pin | 逻辑 pin（input/output） |
| **后端处理** | Powerplan 建网 | Placement + Route |
| **金属层** | 专用粗金属（高层为主） | 信号层（M1~Mx） |
| **DRC 规则** | 更宽的线宽、更大 via | 常规间距/线宽 |

**口诀：** 信号线是「传信息」，VDD/VSS 是「传能量」。

---

## 7. 后端工程师要关心的 VDD/VSS 问题

### 7.1 PG Network Connectivity（连通性）

每个 cell 的 VDD/VSS pin 必须物理连上电源轨。

| 问题 | 后果 |
|------|------|
| VDD pin 悬空 | 单元不工作 |
| VSS 断开 | 无回路，功能异常 |
| VDD 与 VSS 短路 | 芯片报废、大电流 |

### 7.2 IR Drop（VDD 压降）

```
Pad 处 VDD = 1.0V
芯片中心 VDD = 0.92V（经过电源网络电阻后掉了 80mV）
→ .lib 按 1.0V 标的 delay 不再准确，cell 变慢
```

详见 [46 - IR Drop 入门](./46-ir-drop-入门.md)、[27 - Power Integrity §6](./27-power-integrity-入门.md#6-ir-drop-analysis压降分析)。

### 7.3 EM（电迁移）

VDD/VSS 的 **Stripe / Ring** 承载全芯片大电流，线太窄 → 电流密度过大 → 长期可靠性问题。

### 7.4 Well Tap Cell 与 Latch-up

完整机理见 [44 - MOS 终端与 N-Well §4–§5](./44-mos-gate-sd-nwell-入门.md#4-latch-up闩锁详解)。

| 概念 | 说明 |
|------|------|
| **Latch-up（闩锁）** | 寄生 SCR 触发，VDD–VSS 大电流，可能烧毁芯片 |
| **Well Tap Cell** | 把 VDD→NWELL、VSS→substrate，维持阱偏置、**防 latch-up** |
| **NWELL** | 必须接 VDD |
| **PWELL / P-sub** | 必须接 VSS |

**为何 row 有 VDD/VSS rail 还要 Tap？** Power rail 给 MOS 的 **S 端** 供电；**NWELL/substrate（Body）** 需单独 contact 连接，否则阱电位漂移 → latch-up 风险。

Foundry 规定 **max tap spacing**；Placement 后工具批量 `addTapCell`。Floorplan 阶段需规划 tap 与 endcap。详见 [16 - Floorplan §7.5](./16-floorplan-入门.md#75-tap-cell--endcap--filler)。

### 7.5 电源 Pad 分布

VDD/VSS pad 应沿芯片边缘**均匀穿插**，避免某一侧供电弱导致局部 IR Drop 大。详见 [17 - IO Position 入门](./17-io-position-入门.md)。

---

## 8. 电流回路直觉

一个标准单元翻转时，电流不是「消失」，而是形成回路：

```
VDD（电源）→ cell 内部晶体管 → 输出负载电容 → VSS（地）→ 回到电源
```

高翻转区域（时钟树、总线）同时有大量 cell 充放电 → 瞬时电流 I 很大 → **IR Drop 和 EM 风险**集中在 VDD/VSS 网络上。

这就是为什么 [24 - CTS 入门](./24-cts-入门.md) 完成后要特别关注 PI：时钟树是 VDD 上的大电流消费者。

---

## 9. 在 Signoff 中的检查

| 检查 | 与 VDD/VSS 的关系 |
|------|-------------------|
| **PG Connectivity** | 每个 cell 是否连上 VDD/VSS |
| **IR Drop** | VDD 到达 cell 的电压是否足够 |
| **EM** | VDD/VSS 金属线电流密度是否超标 |
| **ERC** | VDD/VSS 是否意外短路 |
| **LVS** | 版图与网表的电源连接是否一致 |
| **Antenna** | 长金属线积累电荷，需通过二极管接到 VDD/VSS 释放 |

详见 20 - Signoff 入门 与 [25 - Physical Verification 入门](./25-physical-verification-入门.md)。

---

## 10. 面试速答

**Q：VDD 和 VSS 分别是什么？**

> VDD 是芯片电源正极，给单元提供工作电压；VSS 是地/电源负极，作为低电位参考和电流回路。两者构成每个 CMOS 门的供电基础。

**Q：标准单元怎么接 VDD/VSS？**

> 每个 cell 有 VDD 和 VSS pin，分别连到所在 row 的上方 VDD rail 和下方 VSS rail。Row rail 通过 via 连到 Power Stripe/Mesh，最终连到 IO Pad。

**Q：VDD/VSS 和信号线有什么区别？**

> VDD/VSS 是配电网络，电压相对固定，给所有单元供电；信号线传递逻辑 0/1，由 Placement 和 Route 处理。后端对它们的规划方式完全不同。

**Q：IR Drop 和 VDD 有什么关系？**

> 电流流过 VDD 网络的电阻产生压降，导致 cell 实际得到的 VDD 低于标称值，单元变慢，严重时功能失效。

**Q：为什么要分 VDDA/VSSA？**

> 模拟电路对电源噪声敏感，单独供电/接地可避免数字大电流开关噪声干扰 PLL、ADC 等模拟模块。

---

## 11. 自检清单

- [ ] 能解释 VDD 和 VSS 各自的角色
- [ ] 能画出标准单元 row 中 VDD rail / VSS rail 的位置
- [ ] 能口述从 Pad 到 Cell 的 VDD/VSS 供电路径
- [ ] 能区分 VDD/VSS 与信号 net 的后端处理方式
- [ ] 知道 VDDA/VSSA、VDDIO 等多电源的用途
- [ ] 知道 Tap Cell 与阱偏置的作用
- [ ] 能说明 IR Drop 如何影响 VDD 质量

---

## 12. 延伸阅读

| 资源 | 说明 |
|------|------|
| [27 - Power Integrity 入门](./27-power-integrity-入门.md) | PG 网络、IR Drop、EM 专题 |
| [16 - Floorplan §6 Power Mesh](./16-floorplan-入门.md#6-power-mesh--power-plan电源规划) | VDD/VSS 网络规划 |
| [17 - IO Position 入门](./17-io-position-入门.md) | 电源 Pad 分布 |
| [12 - P&R §2.1 标准单元](./12-pnr-入门.md#21-标准单元standard-cell) | Row 与 rail 直觉 |
| 01 - 数字逻辑 §5 CMOS | 晶体管级直觉 |
| [43 - PMOS 与 CMOS 入门](./43-pmos-cmos-入门.md) | PMOS/NMOS、PUN/PDN 详解 |
| [44 - MOS 终端与 N-Well 入门](./44-mos-gate-sd-nwell-入门.md) | Gate/S/D、NWELL 偏置 |
| [25 - Physical Verification 入门](./25-physical-verification-入门.md) | PG short、ERC、Antenna |
| [07 - 面试题 Q23](./07-interview-questions.md) | IR Drop 面试题 |

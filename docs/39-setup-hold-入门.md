# 39 - Setup 与 Hold 入门（建立/保持时间）

> 专题入门 · 约 40–50 分钟 · **校招高频** · 配合 03 - 时序基础、[14 - Launch/Capture Path](./14-launch-capture-path-入门.md) 阅读

[← Cell Delay、Slew 与 Load 入门](./18-cell-delay-slew-load-入门.md) | [返回索引](./README.md) | [下一篇：延迟计算模型 →](./40-delay-calculation-models-入门.md)

> 本文整理自吾爱IC社区 Setup/Hold 时序分析专题，结合手绘时序图重写。

---

## 学习目标

- 能用**自己的话**解释 Setup Time 和 Hold Time
- 理解 **Launch Edge** 与 **Latch Edge** 的含义
- 掌握 Setup/Hold 的**公式推导**与物理直觉
- 明白为什么 Setup 公式里有 **Tc（时钟周期）**，Hold 公式里没有
- 知道 Setup 决定**最高频率**，Hold 通常与时钟频率**无关**
- 知道 **Setup 在 SS + 高温 + 低电压（delay 最大）** 签核、Hold 在快角签核的原因（详见 [48 篇 §6–§7](./48-pvt-入门.md#6-为什么-delay-最大时sta-要查-setup深入)）

---

## 1. 校招必问：先建立直觉

Setup 和 Hold 是数字 IC 时序分析的**基石**。建议还不扎实的同学把本篇和 [14 - Launch/Capture Path 入门](./14-launch-capture-path-入门.md) 一起反复看。

**一句话对比：**

| | Setup（建立时间） | Hold（保持时间） |
|--|-------------------|------------------|
| **问的是** | 数据在时钟沿**之前**要稳定多久 | 数据在时钟沿**之后**还要稳定多久 |
| **和谁有关** | **Launch 沿 + Latch 沿**（跨一个时钟周期） | **只有 Latch 沿**（同一沿前后） |
| **公式里有没有 Tc** | **有** | **没有** |
| **决定什么** | 最高工作频率 | 短路径、时钟 skew |
| **后端常见度** | 违例更常见，是 timing 关键 | 相对少见，但修起来棘手 |

---

## 2. 定义（英文 + 自己的话）

### 2.1 Setup Time（建立时间）

**英文（IC 语境）：**

> Setup time is defined as the minimum amount of time **before** the clock's active edge by which the data must be stable for it to be latched correctly.

**自己的话：**

> 在**采样时钟沿到来之前**，数据需要保持稳定的**最短时间**。

### 2.2 Hold Time（保持时间）

**英文（IC 语境）：**

> Hold time is the minimum amount of time **after** the clock's active edge during which the data must remain stable.

**自己的话：**

> 在**采样时钟沿到来之后**、**下一次数据变化之前**，数据需要保持稳定的**最短时间**。

### 2.3 注意：不要和「Hold-up Time」混淆

原文中 Hold 的英文定义若写成 *"power supply hold-up time"*，那是**电源掉电后维持输出电压**的概念，**不是** IC 时序里的 Hold Time。

| 术语 | 领域 | 含义 |
|------|------|------|
| **Hold Time（保持时间）** | 数字 IC / STA | 时钟沿后数据还要稳定多久 |
| **Hold-up Time（维持时间）** | 电源设计 | 断电后电源还能撑多久 |

后文讨论的 Hold，一律指 **触发器保持时间**。

---

## 3. 重点：Setup 有 Tc，Hold 没有 Tc

### 3.1 Setup —— 两个沿之间的故事

Setup 描述的是 **1 个时钟周期内** 发生的事：

```
Launch Edge（发射沿）          Latch Edge（采样沿）
      │                              │
      │←────────── Tc ──────────────→│
      │                              │
   REG1 发射数据                   REG2 采样数据
```

- **发射沿**：REG1 在时钟沿把数据从 Q 推出去
- **采样沿**：REG2 在**下一个**时钟沿采样 D
- 两者之间相差约 **1 个时钟周期 Tc**（不考虑 jitter）

所以 Setup 公式里会出现 **Tc**。

### 3.2 Hold —— 只有采样沿的故事

Hold 关心的是 **同一次采样沿** 前后：

```
        Latch Edge
            │
            ▼
    ────────┼──────── 本次数据要保持稳定
            │
            │←── Th ──→│
            │          下一次数据到来
```

- 从始至终围绕 **采样沿（Latch Edge）**
- **没有发射沿参与**
- 所以公式里 **没有 Tc**

---

## 4. 时序图与电路（总览）

![Setup 与 Hold 时序分析：REG1→组合逻辑→REG2，含 Launch/Latch Edge](./assets/setup-hold-timing-diagram.png)

上图包含两部分：

**上半部分 — 电路结构：**

```
        Clk
         │
    ┌────┴────┐
    │         │
  Tclk1     Tclk2
    │         │
  REG1 ──comb──→ REG2
    │  Tco Tdata │
    Q ─────────→ D
```

**下半部分 — 时序波形：**

| 信号 | 含义 |
|------|------|
| `clk` | 时钟源 |
| `REG1.clk` | 时钟到 REG1（延迟 Tclk1） |
| `REG1.Q` | REG1 输出（CLK 后 Tco 变化） |
| `REG2.D` | 到达 REG2 的数据（再延迟 Tdata） |
| `REG2.clk` | 时钟到 REG2（延迟 Tclk2） |

图中标注：

- **Launch Edge**：有效时钟的第一个上升沿（REG1 发射）
- **Latch Edge**：有效时钟的第二个上升沿（REG2 采样）
- **data valid**：数据稳定可用的时间窗口
- **Ts**：Setup Time 要求
- **Th**：Hold Time 要求

---

## 5. 名词解释

| 符号 / 名词 | 含义 |
|-------------|------|
| **Launch Edge（发射沿）** | 有效时钟的第一个上升沿，REG1 在此时发射数据 |
| **Latch Edge（采样沿）** | 有效时钟的第二个上升沿，REG2 在此时采样数据 |
| **Tc / Tclk** | 时钟周期 |
| **Tclk1** | 时钟源到 REG1 时钟端的延迟（Launch Clock Path） |
| **Tclk2** | 时钟源到 REG2 时钟端的延迟（Capture Clock Path） |
| **Tco** | 寄存器 CLK→Q 延迟（Clock-to-Out） |
| **Tdata** | REG1 与 REG2 之间组合逻辑 + 布线延迟 |
| **Tdelta / Tskew** | 两寄存器时钟到达差 = Tclk2 − Tclk1 |
| **T1** | 数据路径总延迟 = Tco + Tdata（REG1→REG2 D 端） |
| **Ts** | Setup Time 要求（FF 本身特性，来自 .lib） |
| **Th** | Hold Time 要求（FF 本身特性，来自 .lib） |
| **Tsetup_slack** | 建立时间余量，**须 > 0** |
| **Thold_slack** | 保持时间余量，**须 > 0** |

> Launch / Capture 时钟路径详见 [14 - Launch/Capture Path 入门](./14-launch-capture-path-入门.md)。

### 5.1 为什么时钟布局很重要

Tclk1、Tclk2 取决于时钟树布线。时钟源到各寄存器的路径不同 → **skew** 不同 → 直接影响 Setup/Hold。

FPGA 设计中常推荐用 **PLL 输出时钟**，而不是自己随意分频/generate clock，原因之一就是时钟质量与 skew 可控。

---

## 6. Setup Time 分析

### 6.1 问题

在 **Latch Edge 到达之前**，数据要提前多久稳定？即计算 **Ts 是否满足**。

### 6.2 关键时刻

| 事件 | 时间 |
|------|------|
| **采样沿到达 REG2** | Tlatch = Tc + Tclk2 |
| **第一次数据到达 REG2.D** | Tarrive = Tclk1 + Tco + Tdata |

### 6.3 公式推导

```
Ts（要求）= Tlatch − Tarrive
          = (Tc + Tclk2) − (Tclk1 + Tco + Tdata)
          = Tc + Tclk2 − Tclk1 − Tco − Tdata
```

化简：

```
Ts = Tc + Tdelta − T1
```

其中：

```
Tdelta = Tskew = Tclk2 − Tclk1
T1     = Tco + Tdata
```

不化简也完全可以，直接代入数值计算。

### 6.4 物理直觉

| 因素 | 对 Setup 的影响 |
|------|-----------------|
| **Tc 越大** | Ts 越容易为正 → 对设计**有利**（频率越低越宽松） |
| **T1 越大**（关键路径越长） | Ts 越小 → 对设计**不利** |
| **Tdelta（skew）** | 影响两沿的相对位置，需结合符号看 |

**结论：**

> **Setup 决定最大时钟频率**；**关键组合路径延迟 T1** 决定 Setup 是否违例。

### 6.5 Setup Slack

```
Tsetup_slack = Tarrive 之前可用于满足 Ts 的余量
             = Tlatch − Tarrive − Ts（要求）
```

**Tsetup_slack > 0** → Setup 满足 ✅

---

## 7. Hold Time 分析

### 7.1 问题

在 **Latch Edge 到达之后**、**第二次数据到来之前**，本次数据还要保持多久？

### 7.2 关键时刻

| 事件 | 时间 |
|------|------|
| **第一次采样沿到达 REG2** | Tlatch = Tc + Tclk2 |
| **第二次数据到达 REG2.D** | Tdata2 = Tclk1 + Tco + Tdata + Tc |

第二次数据 = 第一轮数据在**下一个 Launch 沿**再次发射，经过同样路径，所以要在 T1 基础上 **再加一个 Tc**。

### 7.3 公式推导

```
Th（要求）= Tdata2 − Tlatch
          = (Tclk1 + Tco + Tdata + Tc) − (Tc + Tclk2)
          = Tclk1 + Tco + Tdata − Tclk2
          = T1 − Tdelta
```

**注意：最终形式里没有 Tc** —— 两次 Tc 相消了。

### 7.4 物理直觉

| 因素 | 对 Hold 的影响 |
|------|----------------|
| **时钟频率 Tc** | 公式化简后**无关** |
| **T1 越大**（路径越长） | Th 越大 → 对 Hold **有利** |
| **Tdelta（skew）** | skew 不利时可能引发 Hold 违例 |

**结论：**

> **Hold 与时钟频率无关**；短路径 + 大 skew 更容易 Hold 违例。工程中时钟树通常设计较好，**Hold 问题相对少见，Setup 才是 timing 的关键**。

### 7.5 Hold Slack

```
Thold_slack = Tdata2 − Tlatch − Th（要求）
            = 下一次数据到来前，超出 Th 要求的余量
```

**Thold_slack > 0** → Hold 满足 ✅

---

## 8. Setup vs Hold 对照总表

| | **Setup** | **Hold** |
|--|-----------|----------|
| 数据稳定窗口 | 时钟沿**之前** | 时钟沿**之后** |
| 涉及的时钟沿 | Launch + Latch（跨周期） | 仅 Latch |
| 公式含 Tc | ✅ 是 | ❌ 否（化简后） |
| 与频率关系 | **有关**——决定 Fmax | **无关** |
| 路径越长 | 越不利 | 越有利 |
| 常见违例 | 更常见 | 相对少见 |
| 常见修法 | 降频、pipeline、换快单元 | 插 buffer、调 CTS skew |

---

## 9. 最高工作频率（面试常考）

给定电路参数，求 **最高工作频率 Fmax**：

1. 由 Setup 约束反推最大允许 Tc
2. `Fmax = 1 / Tc_min`
3. 需保证 Tsetup_slack ≥ 0

典型思路：

```
Tc ≥ T1 − Tdelta + Ts（要求）
Fmax = 1 / Tc_min
```

具体数值题需代入 Tclk1、Tclk2、Tco、Tdata、Ts 计算——建议结合 [07 - 面试基础题](./07-interview-questions.md) 练习。

---

## 10. 面试速答

**Q：Setup 和 Hold 分别是什么？**

> Setup：采样沿之前数据要保持稳定的最短时间。Hold：采样沿之后、下一次数据到来之前，数据要保持稳定的最短时间。

**Q：为什么 Setup 公式有 Tc，Hold 没有？**

> Setup 是发射沿到采样沿跨一个时钟周期的事，所以有 Tc。Hold 只看同一次采样沿前后，下一次数据多一个 Tc，化简后 Tc 抵消。

**Q：哪个决定最高频率？**

> Setup。Hold 与时钟频率无关。

**Q：Setup 违例和 Hold 违例怎么修？**

> Setup：降频、减组合逻辑层级、pipeline、换快单元、优化布线。Hold：插 delay buffer、调整时钟 skew。

---

## 11. 自检清单

- [ ] 能用自己的话解释 Setup 和 Hold
- [ ] 能区分 Launch Edge 和 Latch Edge
- [ ] 能写出 Ts = Tc + Tdelta − T1 和 Th = T1 − Tdelta
- [ ] 知道 Setup 有 Tc、Hold 化简后无 Tc 的原因
- [ ] 知道 Tsetup_slack、Thold_slack 须大于 0
- [ ] 知道 Setup 决定 Fmax，Hold 与频率无关
- [ ] 能解释为什么 delay 最大时 STA 查 Setup、delay 最小时查 Hold（§12）
- [ ] 知道 SS、WC、Operating Conditions 三者的关系

---

## 12. PVT Corner 与 Setup/Hold 签核

> 完整推导、Operating Conditions 与 Multi-corner STA 见 [48 - PVT 概念入门 §6–§7](./48-pvt-入门.md#6-为什么-delay-最大时sta-要查-setup深入)。

### 12.1 为什么 delay 最大时查 Setup？

**Setup 检查的是：数据能不能在采样沿之前及时到达。**

```
Setup Slack = Required Time − Arrival Time
            = (Capture 时钟 + T_period − T_setup) − (Launch 时钟 + T1)
```

其中 **T1 = Tco + Tdata** 是数据路径 delay。**T1 越大，Slack 越小，Setup 越难满足。**

因此 STA 在 **delay 最大** 的条件下签核 Setup：

| 条件 | 典型值 | 效果 |
|------|--------|------|
| Process **SS** | NMOS 慢 + PMOS 慢 | 门最慢 |
| Voltage **min** | Vdd−10% | 充放电慢 |
| Temperature **max** | 125°C | 经典工艺下变慢 |

**三者叠加 → 路径 delay 最大 → 数据最晚到达 → Setup 最容易违例。**

若在「最慢、最倒霉」的 corner 下 Setup 仍满足，则在所有更快 corner 下一定更安全 —— 这就是 Signoff 用 **SS + min V + max T** 查 Setup 的原因。

### 12.2 为什么 Hold 查相反的 corner？

Hold 检查的是：**采样沿之后，旧数据还要稳定多久，不能被下一拍数据冲掉。**

- delay **最小**（FF + 高 V + 低温）→ 下一拍数据**来得最早** → Hold 最容易违例
- Hold **与时钟频率无关**，降频救不了 Hold

| 检查 | 签核 corner | 一句话 |
|------|-------------|--------|
| **Setup** | 最慢（SS + 低 V + 高温） | 怕数据**来不及** |
| **Hold** | 最快（FF + 高 V + 低温） | 怕数据**太早到** |

### 12.3 与本篇公式的对应

| 本篇公式 | 慢角影响 | 快角影响 |
|----------|----------|----------|
| `Tsetup_slack = Tc + Tdelta − T1 − Ts` | T1 ↑ → slack ↓ | T1 ↓ → slack ↑ |
| `Thold_slack = T1 − Tdelta − Th` | T1 ↑ → slack ↑ | T1 ↓ → slack ↓ |

所以：**Setup 和 Hold 必须分别在 delay 最大、最小的 Operating Conditions 下签核**，不能只在典型角 TT 上检查。

---

## 13. 延伸阅读

| 文档 | 说明 |
|------|------|
| [48 - PVT 概念入门 §6–§7](./48-pvt-入门.md#6-为什么-delay-最大时sta-要查-setup深入) | 慢角查 Setup 深入推导、Operating Conditions 与 STA |
| 03 - RTL 综合与时序基础 | Setup/Hold 系统入门 |
| [14 - Launch/Capture Path 入门](./14-launch-capture-path-入门.md) | Tclk1、Tclk2、skew |
| [52 - Clock Skew 概念及影响入门](./52-clock-skew-入门.md) | 正负 skew 对 Setup/Hold 的影响、波形分析 |
| [09 - 触发器与时序路径](./09-flip-flop-timing-check-and-path.md) | Slack 公式、STA 报告 |
| [22 - STA 检查类型入门](./22-sta-checks-入门.md) | Setup/Hold 检查类型 |
| [63 - Time Borrowing 入门](./63-time-borrowing-入门.md) | Latch 路径的 Closing Edge 与时间借用 |
| [18 - Cell Delay、Slew 与 Load](./18-cell-delay-slew-load-入门.md) | Tco、Tdata 的组成 |
| [07 - 面试基础题](./07-interview-questions.md) | 时序相关面试题 |

---

## 参考来源

- 吾爱IC社区 · Setup/Hold 时序分析专题

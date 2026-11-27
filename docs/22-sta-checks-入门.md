# 22 - STA 检查类型入门（Types of STA Checks）

> 专题入门 · 约 30–45 分钟 · 配合 [09 - 时序路径深入](./09-flip-flop-timing-check-and-path.md) 与 20 - Signoff 入门 阅读

[← STA 输入文件](./21-sta-input-files-入门.md) | [返回索引](./README.md) | [下一篇：Cortex-A7 MPCore →](./23-cortex-a7-mpcore-架构入门.md)

---

## 学习目标

- 能列举 STA 主要检查类型及各自检查什么
- 能区分 setup/hold 与 recovery/removal
- 知道 Path Type（max/min）与检查类型的对应关系
- 了解 clock gating、min pulse width 等 signoff 常见项
- 能在 STA 报告中识别检查类型

---

## 1. 一句话总览

**STA 不只查 setup/hold**，还会对数据路径、时钟、异步控制、IO 等做多种 **Timing Check**。

```
STA Checks
├── 数据路径：Setup / Hold
├── 异步控制：Recovery / Removal
├── 时钟相关：Gating、Min Pulse Width、Min Period
├── 设计规则：Max Transition、Max Capacitance
└── 约束类：False Path、Multi-cycle、Data Check
```

Signoff 报告里通常按 **Violation Type** 或 **Path Type** 分类列出。

---

## 2. 核心分类表

| 检查类型 | 英文 | 查什么 | Path Type | 典型 Corner |
|----------|------|--------|-----------|-------------|
| **建立时间** | Setup | 数据能否在 capture 沿前稳定 | **max** | Slow |
| **保持时间** | Hold | 数据是否到得太早 | **min** | Fast |
| **恢复时间** | Recovery | 异步复位**释放**后距时钟沿够久 | max | Slow |
| **移除时间** | Removal | 异步复位**有效**与时钟沿关系 | min | Fast |
| **时钟门控建立** | Clock Gating Setup | 使能信号相对门控时钟 | max | Slow |
| **时钟门控保持** | Clock Gating Hold | 使能信号保持 | min | Fast |
| **最小脉宽** | Min Pulse Width | 时钟/数据脉宽不能太窄 | min | Fast |
| **最小周期** | Min Period | 时钟周期不能比 cell 允许的更短 | max | Slow |
| **最大转换时间** | Max Transition | 信号边沿不能太缓 | max | — |
| **最大电容** | Max Capacitance | 负载不能超过驱动能力 | max | — |

---

## 3. Setup / Hold（最核心）

### 3.1 检查对象

**同步 DFF 的 D 端** —— Reg-to-Reg、Input-to-Reg 等数据路径。

### 3.2 区别

| | **Setup** | **Hold** |
|---|-----------|----------|
| **问什么** | 数据能不能在 capture 沿**之前**赶到 | 数据会不会在 capture 沿后**太快**变化 |
| **Path Type** | **max**（最慢路径） | **min**（最快路径） |
| **Slack 方向** | Required − Arrival | Arrival − Required |
| **违例后果** | 频率上不去 | 功能错误（与频率无关） |
| **难收敛 Corner** | Slow | Fast |

### 3.3 公式（Reg-to-Reg）

```
Setup:  Arrival = T_clk_launch + CLK→Q + Data Path
        Required = T_clk_capture + T_period − setup
        Slack = Required − Arrival

Hold:   Arrival = T_clk_launch + CLK→Q + Data Path
        Required = T_clk_capture + hold
        Slack = Arrival − Required
```

详见 [09 - 时序路径深入 §3](./09-flip-flop-timing-check-and-path.md#三timing-check时序检查)。

### 3.4 STA 报告标识

```
Path Type:  max (setup)
Path Type:  min (hold)
```

---

## 4. Recovery / Removal（异步复位/置位）

### 4.1 检查对象

**异步复位（rst_n）或异步置位** 与 **时钟沿** 的关系。

| 检查 | 场景 | 直觉 |
|------|------|------|
| **Recovery** | 复位**刚释放** → 下一个时钟沿 | 释放后要给 FF 足够时间「醒来」，再采样 |
| **Removal** | 复位**仍有效** → 时钟沿到来 | 复位不能离时钟沿太近，否则 metastability |

```
Recovery：rst_n 从 0→1 释放 ──→ 必须稳定足够久 ──→ 才能安全遇到 CLK ↑
Removal： rst_n=0 有效 ──→ 不能与 CLK ↑ 冲突 ──→ 复位窗口要满足
```

### 4.2 与 Setup/Hold 的关系

- 都写在 `.lib` 的 FF timing arc 里（见 [notes/01-lib-library-guide §4.3](./notes/01-lib-library-guide.md)）
- 异步复位路径常设 `set_false_path`，但 **recovery/removal 仍要查**
- 查的是 **RST/SET pin → CLK**，不是 D 端数据路径

### 4.3 STA 报告

```
Check Type: recovery_rising
Check Type: removal_rising
```

---

## 5. Clock Gating Checks（时钟门控）

### 5.1 检查对象

**ICG（Integrated Clock Gating）** 单元 —— 使能 EN 与门控时钟 GCK 的时序。

| 检查 | 说明 |
|------|------|
| **Gating Setup** | EN 必须在 GCK 某边沿前稳定 |
| **Gating Hold** | EN 必须保持足够久 |

低功耗设计里 clock gating 极常见；使能时序不对 → 毛刺时钟 → FF 误触发。

### 5.2 与 SDC

门控时钟常需 `create_generated_clock` 描述 GCK 与源时钟关系。

---

## 6. Min Pulse Width（最小脉宽）

### 6.1 检查什么

时钟或数据信号的高/低电平**宽度**不能窄于 cell 要求。

```
CLK:  _|‾|_|‾|_     ✅ 脉宽够
CLK:  _|_|_|_|_     ❌ 太窄，FF 可能识别不了
```

### 6.2 常见场景

- 时钟树 glitch、CTS 问题
- 组合逻辑产生的窄脉冲
- **min** 检查，Fast corner 更严

---

## 7. Min Period（最小周期）

检查时钟**周期**不能比库单元允许的最短周期更短 —— 即频率不能高于 cell 物理极限。

与 **Setup** 相关但不同：

| | **Setup** | **Min Period** |
|---|-----------|----------------|
| **层次** | 整条 path 的到达时间 | 单个 clock pin 的周期约束 |
| **关系** | 路径太长 → setup 违例 | 周期太短 → min period 违例 |

---

## 8. Max Transition / Max Capacitance（设计规则类）

不属于 setup/hold，但是 **Signoff STA 常跑的设计约束**：

| 检查 | 说明 | 违反后果 |
|------|------|----------|
| **Max Transition** | 信号边沿 slew 不能超过上限 | 延迟模型不准、SI 变差 |
| **Max Capacitance** | pin 负载电容不能超过驱动能力 | 波形劣化、可靠性 |

常通过 SDC 设置：

```tcl
set_max_transition 0.5 [all_clocks]
set_max_capacitance 0.2 [all_outputs]
```

---

## 9. IO 时序检查

本质仍是 **setup/hold**，但路径端点是 pad：

| 路径类型 | 检查 |
|----------|------|
| **Input-to-Reg** | 外部数据进芯片 → FF D 端 setup/hold |
| **Reg-to-Output** | FF Q → 输出 pad setup/hold |

依赖 SDC 的 `set_input_delay` / `set_output_delay`（见 [15 - SDC 入门](./15-sdc-入门.md)、[17 - IO Position 入门](./17-io-position-入门.md)）。

---

## 10. 约束类：查或不查、查几次

这些不是 cell 物理 arc，而是 **SDC 告诉 STA 怎么查**：

| 类型 | SDC | 效果 |
|------|-----|------|
| **False Path** | `set_false_path` | **不查**（异步复位、测试模式等） |
| **Multi-cycle Path** | `set_multicycle_path` | 允许多周期才采样，放宽 setup |
| **Generated Clock** | `create_generated_clock` | 定义分频/门控时钟的检查基准 |
| **Data Check** | `set_data_check` | 两个 data pin 之间的 setup/hold（见 [64 篇](./64-data-to-data-check-入门.md)） |
| **Case Analysis** | `set_case_analysis` | 固定某 pin 为 0/1，剪枝路径 |
| **Time Borrowing** | （Latch 路径，工具自动分析） | Latch 透明期跨周期借用时间（见 [63 篇](./63-time-borrowing-入门.md)） |

**Data To Data Check** 用 `set_data_check` 声明：Related pin 边沿作参考（像 clock），Constrained pin 被检查（像 data）。

**Time Borrowing** 不是 SDC 约束项，而是 Latch 电平敏感带来的 STA 检查。

详见 [09 §2.6](./09-flip-flop-timing-check-and-path.md#26-时序路径分类大全)。

---

## 11. CDC 与 STA

> **同步多时钟**（分频/倍频，有固定相位）仍可用 Setup/Hold 枚举沿配对；**Figure 8-26 快→慢 Setup4** 详见 [61 - 特殊时序检查·多时钟](./61-特殊时序检查-多时钟-入门.md)。

跨时钟域路径 **不能单靠普通 setup/hold** 解决：

| 做法 | STA 侧 |
|------|--------|
| 双触发器同步器 | 常设 false path 或专用 CDC 约束 |
| 异步 FIFO | 格雷码 + 独立约束 |
| 未处理 CDC | Signoff 可能报 **no clock** 或 **unconstrained path** |

见 03 - 时序基础 §6 CDC。

---

## 12. Path Type：max vs min

STA 对每条路径常跑两类分析：

| Path Type | 对应检查 | 含义 |
|-----------|----------|------|
| **max** | Setup、Recovery、Gating Setup… | 找**最慢**情况（delay 最大） |
| **min** | Hold、Removal、Gating Hold、Min Pulse… | 找**最快**情况（delay 最小） |

同一条 Reg-to-Reg 路径，rise/fall 弧的 slack 可能不同；Signoff 要 **所有 relevant arc 都过**。

---

## 13. Signoff 报告里怎么认

```
*** SETUP VIOLATION ***
Path Type: max
Startpoint: reg_a
Endpoint:   reg_b
Slack: -0.05

*** HOLD VIOLATION ***
Path Type: min
Slack: -0.02

*** RECOVERY VIOLATION ***
Pin: rst_n on DFF_X1

*** CLOCK GATING CHECK ***
Cell: ICG_X1
```

PrimeTime 等工具还会汇总：

```
WNS (Worst Negative Slack) — setup
TNS (Total Negative Slack)
Hold WNS / TNS
No. of violating paths
```

---

## 14. 按检查对象分类（总图）

```
                    ┌─ Setup / Hold ─────────→ DFF D 端（数据路径）
                    │
STA Timing Checks ──┼─ Recovery / Removal ───→ DFF RST/SET（异步控制）
                    │
                    ├─ Clock Gating ─────────→ ICG EN vs GCK
                    │
                    ├─ Min Pulse / Min Period → CLK / 数据脉宽与周期
                    │
                    ├─ Max Trans / Max Cap ──→ 设计规则（slew、负载）
                    │
                    └─ IO Timing ────────────→ Pad ↔ FF（仍是 setup/hold）
```

---

## 15. 面试速答

**Q：STA 主要有哪些检查类型？**

> 核心是 **setup/hold**（数据路径）；异步复位有 **recovery/removal**；低功耗有时钟 **gating check**；还有 **min pulse width**、**min period**、**max transition/capacitance** 等。IO 路径本质也是 setup/hold。

**Q：Setup 和 Recovery 区别？**

> Setup 查同步 D 端数据相对时钟沿；Recovery 查异步复位**释放**到时钟沿的时间，防止复位刚释放就被采样。

**Q：max path 和 min path 分别对应什么？**

> max 对应 setup 类（怕太慢）；min 对应 hold 类（怕太快）。

---

## 16. 一句话总结

| 检查 | 一句话 |
|------|--------|
| **Setup** | 数据能不能赶上 capture 沿（max） |
| **Hold** | 数据会不会太快（min） |
| **Recovery/Removal** | 异步复位释放/有效与时钟沿 |
| **Clock Gating** | 门控使能与时钟 |
| **Min Pulse Width** | 脉宽不能太窄 |
| **Max Trans/Cap** | 边沿和负载设计规则 |

---

## 17. 自检清单

- [ ] 能列举至少 6 种 STA 检查类型
- [ ] 能区分 setup/hold 与 recovery/removal
- [ ] 知道 max path 与 min path 各对应哪类检查
- [ ] 知道 clock gating check 是什么
- [ ] 能说明 false path 与 multi-cycle path 的作用
- [ ] 能在报告中识别 Path Type 和 violation 类型

---

## 18. 推荐学习顺序

```
09 时序路径深入（Setup/Hold 公式）
         ↓
15 SDC 入门（约束如何驱动检查）
         ↓
21 STA 输入文件
         ↓
22 本篇（检查类型）  ← 你在这里
         ↓
20 Signoff 入门
```

---

## 19. 延伸阅读

| 资源 | 说明 |
|------|------|
| [09 - 触发器、Timing Check 与时序路径](./09-flip-flop-timing-check-and-path.md) | Setup/Hold、路径分类 |
| 03 - RTL 综合与时序基础 | STA、CDC 入门 |
| [15 - SDC 入门](./15-sdc-入门.md) | 约束驱动哪些检查 |
| 20 - Signoff 入门 | Signoff 中的 STA |
| [notes/01-lib-library-guide §4.3](./notes/01-lib-library-guide.md) | setup/hold/recovery/removal 在 .lib 里 |
| [07 - 面试基础题](./07-interview-questions.md) | 时序相关面试题 |
| [63 - Time Borrowing 入门](./63-time-borrowing-入门.md) | Latch 路径的时间借用 |
| [64 - Data To Data Check 入门](./64-data-to-data-check-入门.md) | 两 data pin 间 setup/hold |

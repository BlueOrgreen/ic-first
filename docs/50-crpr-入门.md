# 50 - CRPR 概念解析入门（Clock Reconvergence Pessimism Removal）

> 专题入门 · 约 50–60 分钟 · **零基础可读** · 配合 [49 - OCV](./49-ocv-入门.md)、[39 - Setup/Hold](./39-setup-hold-入门.md)、[09 - 时序路径 §CPPR](./09-flip-flop-timing-check-and-path.md#25-common-path-与-cppr) 阅读

[← OCV 设计原理](./49-ocv-入门.md) | [返回索引](./README.md) | 下一篇：Verilog 入门 →

> 本文整理自吾爱IC社区「CRPR 概念解析」专题（2022-03-30），**从零讲解** OCV、Setup/Hold 检查、Common Path 重复悲观与 CRPR 补偿，含完整算例。

---

## 学习目标

- 理解 **Global Variation** 与 **Local Variation** 的区别
- 知道 Process / Voltage / Temperature 如何导致 cell 变快变慢
- 看懂 **Setup** 和 **Hold** 检查在 STA 里到底在比什么
- 理解 **timing derate** 如何让分析变悲观
- 理解 **Common Clock Path** 上为何会产生「重复悲观」
- 掌握 **CRPR（CPPR）** 的含义与计算方法
- 能独立完成图 1（Setup）和图 2（Hold）的算例

---

## 0. 读本文之前，你需要知道什么？

| 前置概念 | 在哪学 |
|----------|--------|
| 触发器、Launch/Capture | [14 - Launch/Capture Path](./14-launch-capture-path-入门.md) |
| Setup / Hold 定义 | [39 - Setup 与 Hold 入门](./39-setup-hold-入门.md) |
| PVT、Corner | [48 - PVT 概念入门](./48-pvt-入门.md) |
| OCV、Derate 概述 | [49 - OCV 设计原理](./49-ocv-入门.md) |

**本文目标：** 把原文「图 + 公式」拆成能一步步跟上的讲解。

---

## 1. OCV 再回顾：两种 Variation

**OCV（On-Chip Variation）** = 芯片上晶体管 **比预期更快或更慢** 的现象。

OCV 按影响范围分两类：

| 类型 | 英文 | 范围 | 人话 |
|------|------|------|------|
| **Global Variation** | 全局变化 | **不同芯片之间** | 批量流片，每颗 die 整体偏快或偏慢 |
| **Local Variation** | 局部变化 | **同一颗 die 内部** | 同类型单元在不同位置快慢不同 |

| 相同点 | 不同点 |
|--------|--------|
| 都受 **PVT** 影响 | Global = 片与片之间；Local = 片内位置之间 |

> 传统 **timing derate** 主要建模 **Local OCV**；**PVT corner**（SS/FF 等）主要覆盖 **Global Variation**。两者配合使用。

---

## 2. PVT 如何导致快慢不一致？

### 2.1 Process（工艺）

芯片上所有晶体管 **不可能完全一样**。掩模、蚀刻等工艺偏差会导致：

- 沟道长度 L 变化
- 氧化层厚度变化
- 掺杂浓度变化
- 金属厚度变化

**关键公式（模电）：**

```
ID = (1/2) × μn × Cox × (W/L) × (VGS – VTh)²
```

| 符号 | 含义 | 变化对速度的影响 |
|------|------|-----------------|
| **μn** | 电子迁移率 | 越大电流越大 → 越快 |
| **Cox** | 栅氧化层电容 | 与氧化层厚度相关 |
| **W/L** | 宽长比 | L 偏大 → 电流小 → **变慢** |
| **VTh** | 阈值电压 | VTh 偏大 → 难开启 → **变慢** |

工艺偏差 → W/L、VTh 等变化 → **同一逻辑门在不同位置 delay 不同**。

### 2.2 Voltage（电压）→ IR Drop

标准单元摆在芯片 **不同位置**，VDD 从 Pad 经电源网络到达各 cell 时电压不同 —— 即 **IR Drop**（见 [46 - IR Drop 入门](./46-ir-drop-入门.md)）。

```
Pad VDD = 1.0V  →  芯片中心某 cell 实际 VDD = 0.92V  →  该 cell 变慢
```

### 2.3 Temperature（温度）

- 高 cell 密度、高翻转率区域 → 功耗大 → **局部热点** → 结温高
- 温度升高通常使迁移率下降 → **变慢**（经典工艺；先进节点可能有温度反转）

---

## 3. 基础概念：Setup / Hold 检查在比什么？

### 3.1 一条 Reg2Reg 路径的组成

```
                    ┌── Launch Clock Path ──→ UFF0/CK
                    │
CLKM ── Common ─────┤
      Clock Path    └── Capture Clock Path ──→ UFF1/CK
                    
UFF0/Q ──── Data Path（组合逻辑）────→ UFF1/D
```

| 路径段 | 含义 |
|--------|------|
| **Launch Clock Path** | 时钟从源到 **发射 FF（UFF0）** CLK 引脚 |
| **Capture Clock Path** | 时钟从源到 **捕获 FF（UFF1）** CLK 引脚 |
| **Common Clock Path** | 两条时钟路径 **重叠的前缀段** |
| **Data Path** | UFF0 的 Q → 组合逻辑 → UFF1 的 D |

### 3.2 Setup 检查（建立时间）

**问题：** 数据能不能在 **捕获沿之前** 赶到并稳定？

```
数据到达 UFF1/D 的时刻  ≤  捕获时钟沿时刻 − Tsetup
```

**Setup 要往「最难满足」的方向想：**

| 路径段 | Setup 用 | 原因 |
|--------|----------|------|
| Launch Clock | **最慢（Late / Maximum）** | 发射沿晚到 → 数据晚出发 |
| Data Path | **最慢（Max）** | 数据晚到达 |
| Capture Clock | **最快（Early / Minimum）** | 捕获沿早到 → 留给数据的时间更少 |
| Tsetup | **更大（悲观）** | 需要更长的建立时间 |

### 3.3 Hold 检查（保持时间）

**问题：** 新数据会不会 **太早** 到达，在捕获沿之后、保持时间结束前就变了？

```
新数据到达 UFF1/D 的时刻  ≥  捕获时钟沿时刻 + Thold
```

**Hold 要往「最难满足」的方向想（与 Setup 相反）：**

| 路径段 | Hold 用 | 原因 |
|--------|----------|------|
| Launch Clock | **最快（Early / Minimum）** | 发射沿早到 → 数据早出发 |
| Data Path | **最快（Min）** | 数据早到达 |
| Capture Clock | **最慢（Late / Maximum）** | 捕获沿晚到 → 旧数据需保持更久 |
| Thold | **更大（悲观）** | 需要更长的保持时间 |

---

## 4. Timing Derate：如何让 STA 变悲观？

**Derate** = 在标称 delay 上乘一个系数，模拟 OCV。

```tcl
set_timing_derate -early 0.9    ;# early = 变快 10%（delay × 0.9）
set_timing_derate -late  1.2    ;# late  = 变慢 20%（delay × 1.2）
set_timing_derate -late  1.1 -cell_check   ;# setup/hold 检查值也加大 margin
```

| 命令 | 效果 |
|------|------|
| `-early 0.9` | delay × 0.9，用于需要「更快」的悲观方向 |
| `-late 1.2` | delay × 1.2，用于需要「更慢」的悲观方向 |
| `-cell_check` | 对 FF 的 Tsetup/Thold 也加 margin |

**直觉：** 不考虑 OCV → STA 结果 **过于乐观** → 可能流片失败。加 derate → 更保守 → 频率可能降低，但更安全。

---

## 5. 图 1：Setup 检查算例（含 OCV 与 CRPR）

![考虑 OCV 的 Setup 检查：UFF0→UFF1，Common Clock Path 1.2ns](./assets/crpr-setup-ocv-diagram.png)

### 5.1 图中标注的标称 delay（无 OCV）

| 路径段 | 标称 delay | 图中标注 |
|--------|-----------|----------|
| Common Clock Path | 1.2ns | 两个 clock buffer，Launch/Capture 共享 |
| Launch 独有段 | 0.8ns | Common point → UFF0/CK |
| **Launch Clock Path 合计** | **2.0ns** | 1.2 + 0.8 |
| **Max Data Path** | **5.2ns** | UFF0/Q → 逻辑 → UFF1/D |
| Capture 独有段 | 0.86ns | Common point → UFF1/CK |
| **Capture Clock Path 合计** | **2.06ns** | 1.2 + 0.86 |
| **Tsetup（UFF1）** | **0.35ns** | FF 建立时间要求 |

### 5.2 不考虑 OCV：最高工作频率多少？

Setup 约束（一个时钟周期 T）：

```
T + Capture时钟到达 − Tsetup  ≥  Launch时钟到达 + Data路径延迟
```

同一周期内 Launch 沿在 0 时刻附近，Capture 沿在 T 时刻：

```
T + 2.06 − 0.35  ≥  2.0 + 5.2
T + 1.71  ≥  7.2
T  ≥  5.49ns
```

**最高频率** = 1 / 5.49ns ≈ **182 MHz**

> 即：时钟周期至少要 5.49ns，数据才来得及在捕获沿之前稳定。

### 5.3 考虑 OCV derate

假设命令：

```tcl
set_timing_derate -early 0.9
set_timing_derate -late  1.2
set_timing_derate -late  1.1 -cell_check
```

| 路径段 | 计算 | 悲观 delay |
|--------|------|-----------|
| Launch Clock Path | 2.0 × **1.2** (late) | **2.4ns** |
| Max Data Path | 5.2 × **1.2** (late) | **6.24ns** |
| Capture Clock Path | 2.06 × **0.9** (early) | **1.854ns** |
| Tsetup | 0.35 × **1.1** (cell_check) | **0.385ns** |

**不含 CRPR 的最小周期 Tmin：**

```
Tmin + 1.854 − 0.385  ≥  2.4 + 6.24
Tmin + 1.469  ≥  8.64
Tmin  ≥  7.171ns
```

对比无 OCV 的 5.49ns → **周期变大、频率降低**（Performance 降低），因为分析更悲观了。

### 5.4 问题：Common Path 被「算了两次」

UFF0 和 UFF1 的时钟树上有 **1.2ns 的 Common Path**（图中两个 clock buffer）。

做 Setup 时：
- Launch 侧：Common Path × **late 1.2** = 1.2 × 1.2 = **1.44ns**
- Capture 侧：Common Path × **early 0.9** = 1.2 × 0.9 = **1.08ns**

**矛盾：** 这 1.2ns 是 **同一段物理走线**！在真实芯片上，它只能处于一种快慢状态，不可能同时对 Launch 又慢（×1.2）又对 Capture 又快（×0.9）。

这就是 **Common Path Pessimism（公共路径悲观）** —— 同一段路被加了 **相反的 derate**，过于悲观。

### 5.5 CRPR 补偿

**CRPR（Clock Reconvergence Pessimism Removal）**  
= **CPPR（Clock Path Pessimism Removal）** —— **同一概念**，Synopsys 常写 CRPR，文档里也常见 CPPR。

**CRPR 值** = Common Point 上 Latest 到达时间 − Earliest 到达时间：

```
Latest Arrival at Common Point  = 1.2 × 1.2 = 1.44ns
Earliest Arrival at Common Point = 1.2 × 0.9 = 1.08ns

CRPR = 1.44 − 1.08 = 0.36ns
```

**补偿后：**

```
Tmin（CRPR 后）= 7.171 − 0.36 = 6.811ns
```

| 场景 | 最小周期 Tmin | 约合频率 |
|------|--------------|----------|
| 无 OCV | 5.49ns | 182 MHz |
| 有 OCV、无 CRPR | 7.171ns | 139 MHz |
| 有 OCV、有 CRPR | 6.811ns | 147 MHz |

**CRPR 把不可能的重复悲观减掉 0.36ns，slack 变好，但不会回到无 OCV 那么乐观。**

---

## 6. 图 2：Hold 检查算例（含 OCV 与 CRPR）

![考虑 OCV 的 Hold 检查：UFF0→UFF1，Common Path 0.25ns](./assets/crpr-hold-ocv-diagram.png)

### 6.1 图中标注的标称 delay

| 路径段 | 标称 delay |
|--------|-----------|
| Common Clock Path | 0.25ns |
| Launch 独有段 | 0.6ns |
| **Launch Clock Path 合计** | **0.85ns** |
| **Min Data Path** | **1.7ns** |
| Capture 独有段 | 0.75ns |
| **Capture Clock Path 合计** | **1.00ns** |
| **Thold（UFF1）** | **1.25ns** |

### 6.2 不考虑 OCV：有 Hold 违例吗？

Hold 约束（同一捕获沿）：

```
Launch时钟 + Min数据路径  ≥  Capture时钟 + Thold

0.85 + 1.7  ≥  1.00 + 1.25
2.55  ≥  2.25   ✅ 满足，无 hold 违例
```

### 6.3 考虑 OCV derate

```tcl
set_timing_derate -early 0.9
set_timing_derate -late  1.2
set_timing_derate -early 0.95 -cell_check
```

| 路径段 | 计算 | 悲观 delay |
|--------|------|-----------|
| Launch Clock Path | 0.85 × **0.9** (early) | **0.765ns** |
| Min Data Path | 1.7 × **0.9** (early) | **1.53ns** |
| Capture Clock Path | 1.00 × **1.2** (late) | **1.2ns** |
| Thold | 1.25 × **0.95** (cell_check) | **1.1875ns** |

### 6.4 Common Path 悲观与 CRPR

Common Path = **0.25ns**

```
Common clock path pessimism = 0.25 × (1.2 − 0.9) = 0.075ns
```

即 CRPR 补偿 **0.075ns**（同一公式：late 侧 − early 侧在 Common Point 的差）。

### 6.5 Hold Slack 计算

```
Hold Slack = Launch + Data − Capture − Thold + CRPR
           = 0.765 + 1.53 − 1.2 − 1.1875 + 0.075
           = −0.0175ns
```

**结论：** 无 OCV 时 hold 满足；加了悲观 derate 后 **出现 hold violation**（slack 为负）。即使加了 CRPR，本例仍略违例 —— 说明 derate 设得偏悲观，或需要修电路。

---

## 7. Setup vs Hold：Derate 方向对照表

| 路径段 | **Setup 检查** | **Hold 检查** |
|--------|---------------|--------------|
| Launch Clock | Late（×1.2 变慢） | Early（×0.9 变快） |
| Data Path | Max / Late | Min / Early |
| Capture Clock | Early（×0.9 变快） | Late（×1.2 变慢） |
| Tsetup / Thold | 加大（cell_check） | 加大（cell_check） |

**记忆口诀：**

```
Setup：让数据「更晚到」、时钟捕获「更早」→ 最难满足
Hold ：让数据「更早到」、时钟捕获「更晚」→ 最难满足
```

---

## 8. 实际 Signoff 的 Derate 策略（原文补充）

原文指出：教程算例中的 derate **偏悲观**，实际 Signoff 通常更精细：

| 检查 | 实际做法 | 原因 |
|------|----------|------|
| **Setup** | 在 **worst corner（SS 等）** 下，cell delay 已最慢，**launch 上常不再额外 derate**；主要对 **capture** 加 derate | 慢角已覆盖大部分悲观 |
| **Hold** | 在 **fast corner（FF 等）** 下，主要对 **launch** 加 derate | 快角已覆盖大部分悲观 |
| **细分** | 可分别对 **clock path** 和 **data path** 设不同 derate | 更精确 |

详见 [49 - OCV 设计原理](./49-ocv-入门.md)、[48 - PVT](./48-pvt-入门.md)。

---

## 9. CRPR / CPPR 总结

### 9.1 为什么需要 CRPR？

```
OCV derate 在 Common Clock Path 上：
  Launch 侧用一套 derate（如 late 1.2）
  Capture 侧用另一套 derate（如 early 0.9）
       ↓
同一段物理路径不可能同时「又慢又快」
       ↓
产生虚假悲观 → 用 CRPR 减掉
```

### 9.2 计算公式（通用形式）

```
CRPR = Delay_common × (late_derate − early_derate)
     = Latest_Arrival_at_Common_Point − Earliest_Arrival_at_Common_Point
```

### 9.3 名称对照

| 名称 | 厂商/文档 | 含义 |
|------|----------|------|
| **CRPR** | Synopsys PrimeTime | Clock Reconvergence Pessimism Removal |
| **CPPR** | 通用 / Cadence | Clock Path Pessimism Removal |

**是同一类技术** —— 移除时钟公共路径上的重复悲观。

### 9.4 何时开启？

Signoff STA 时，**按 Foundry 文档要求** 开启 CRPR/CPPR。开启后 slack 通常 **变好**（更接近真实），但不会完全等同于无 OCV 的乐观结果。

---

## 10. 完整知识链（一图串起来）

```mermaid
flowchart TB
    PVT["PVT 变化<br/>Process / Voltage / Temperature"]
    GV["Global Variation<br/>片与片之间"]
    LV["Local Variation<br/>片内位置之间"]
    OCV["OCV 建模"]
    DR["Timing Derate<br/>early 0.9 / late 1.2"]
    STA["Setup / Hold STA"]
    CP["Common Clock Path<br/>重复悲观"]
    CRPR["CRPR 补偿"]

    PVT --> GV
    PVT --> LV
    LV --> OCV
    OCV --> DR
    DR --> STA
    STA --> CP
    CP --> CRPR
```

---

## 11. 面试速答

**Q：Global Variation 和 Local Variation 区别？**

> Global 是不同芯片之间的性能差异（PVT corner 覆盖）；Local 是同一 die 内不同位置单元的差异（OCV derate 覆盖）。

**Q：为什么 Setup 要对 Launch 用 late、Capture 用 early？**

> 让数据更晚出发、捕获沿更早到，是最难满足 setup 的组合，分析更保守。

**Q：CRPR 解决什么问题？**

> OCV 分析时，Common Clock Path 被 launch 和 capture 分别施加相反 derate，同一段物理路径不可能同时又快又慢。CRPR 减掉这部分重复悲观。

**Q：CRPR 和 CPPR 一样吗？**

> 是，都是 Clock Path Pessimism Removal，厂商命名不同。

**Q：图 1 中 CRPR 为什么是 0.36ns？**

> Common Path 1.2ns：late 侧 1.2×1.2=1.44，early 侧 1.2×0.9=1.08，差值 0.36ns。

---

## 12. 自检清单

- [ ] 能区分 Global vs Local Variation
- [ ] 能说出 Process / IR Drop / 温度如何影响 delay
- [ ] 能解释 Setup 和 Hold 检查各在比什么
- [ ] 知道 `-early 0.9` 和 `-late 1.2` 的含义
- [ ] 能看懂 Launch / Capture / Common / Data 四段路径
- [ ] 能独立算出图 1 的 Tmin = 7.171ns 和 CRPR = 0.36ns
- [ ] 能独立算出图 2 的 hold slack = −0.0175ns
- [ ] 知道 CRPR = CPPR
- [ ] 知道实际 Signoff derate 通常比教程算例更精细

---

## 13. 延伸阅读

| 文档 | 说明 |
|------|------|
| [49 - OCV 设计原理入门](./49-ocv-入门.md) | OCV/AOCV/POCV 全貌 |
| [39 - Setup 与 Hold 入门](./39-setup-hold-入门.md) | Setup/Hold 公式与直觉 |
| [14 - Launch/Capture Path](./14-launch-capture-path-入门.md) | 时钟路径分类 |
| [09 - 时序路径 §CPPR](./09-flip-flop-timing-check-and-path.md#25-common-path-与-cppr) | Common Path 深入 |
| [48 - PVT 概念入门](./48-pvt-入门.md) | PVT corner |
| [46 - IR Drop 入门](./46-ir-drop-入门.md) | Voltage 维度 |
| [15 - SDC 入门](./15-sdc-入门.md) | `set_timing_derate` |
| 20 - Signoff 入门 | Signoff 中的 OCV/CPPR |

---

## 参考来源

- 吾爱IC社区 · IC后端训练营（第 29 期）· CRPR 概念解析专题（2022-03-30）

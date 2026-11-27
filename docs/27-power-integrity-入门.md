# 27 - Power Integrity 入门（电源完整性）

> 专题入门 · 约 45–60 分钟 · 配合 [16 - Floorplan 入门](./16-floorplan-入门.md) 与 20 - Signoff 入门 阅读

[← GDS 入门](./26-gds-入门.md) | [返回索引](./README.md) | [下一篇：IR Drop 入门 →](./46-ir-drop-入门.md)

---

## 学习目标

- 理解 Power Integrity（PI，电源完整性）的四大主题
- 掌握 PG Network、功耗、IR Drop、EM 的基本概念
- 理解标准单元如何接入 Power / Ground 轨道
- 知道 PI 分析与 Floorplan、CTS、Signoff 的关系
- 能回答「IR Drop 是什么、有什么影响」等面试题

---

## 1. 原图（Power Integrity 课件）

![Power Integrity 课件：PG network、功耗、IR Drop、EM 与标准单元供电示意图](./assets/power-integrity-slide.png)

> 图源：Coachip 培训课件。右侧示意图：标准单元（std）通过上下两条轨道分别接入 **power（VDD）** 和 **ground（VSS）**。

---

## 2. 图片内容解读

课件列出 Power Integrity 的 **四个核心主题**：

| # | 英文 | 中文 | 一句话 |
|---|------|------|--------|
| 1 | **PG network connectivity** | 电源地网络连通性 | 每个 cell 都正确接到 VDD/VSS |
| 2 | **Power consumption** | 功耗 | 芯片消耗多少电（静态 + 动态） |
| 3 | **IR drop analysis** | 压降分析 | 电流流过电阻导致电压下降 |
| 4 | **EM analysis** | 电迁移分析 | 电流密度过大导致金属线长期损坏 |

右侧示意图强调：**标准单元不是「悬空」的**，必须可靠接入电源网络。

```mermaid
flowchart TB
    subgraph rails["Power / Ground Rails"]
        VDD["power 轨道（VDD）"]
        VSS["ground 轨道（VSS）"]
    end

    STD["标准单元 std<br/>（逻辑门 / FF）"]

    VDD -->|"VDD pin"| STD
    STD -->|"VSS pin"| VSS

    PAD["IO Pad / 封装电源"] --> RING["Power Ring"]
    RING --> STRIPE["Power Stripe / Mesh"]
    STRIPE --> VDD & VSS
```

---

## 3. Power Integrity 是什么？

**Power Integrity（电源完整性）** = 确保芯片上**每个晶体管/单元**在工作时都能获得**足够稳定**的供电电压。

| 维度 | 问题 |
|------|------|
| **连通性** | 电能不能送到每个 cell？ |
| **电压质量** | 送到之后电压够不够？（IR Drop） |
| **可靠性** | 金属线能不能扛住长期大电流？（EM） |
| **功耗预算** | 总共耗多少电？散热/电池能不能承受？ |

**类比：** 城市电网——不仅要「每家都通电线」（connectivity），还要「电压稳定」（IR Drop）、「电缆不过载」（EM）、「总用电量可控」（power consumption）。

---

## 4. PG Network Connectivity（电源地网络连通性）

### 4.1 PG 是什么？

| 缩写 | 含义 |
|------|------|
| **P** | Power，电源（通常 VDD） |
| **G** | Ground，地（通常 VSS） |

**PG Network** = 从封装/IO Pad 到每个标准单元的完整供电路径。

### 4.2 从 Pad 到 Cell 的供电层次

```
IO Pad（VDD/VSS pin）
    ↓
Power Ring（环绕 core 的电源环）
    ↓
Power Stripe / Mesh（粗电源条 / 网格）
    ↓
Standard Cell Row Rail（每行单元顶/底的 M1 轨道）
    ↓
每个 std cell 的 VDD / VSS pin
```

详见 [16 - Floorplan §6 Power Mesh](./16-floorplan-入门.md#6-power-mesh--power-plan电源规划)。

### 4.3 标准单元如何接入（对应原图）

原图右侧的 **std** 方块代表一个标准单元：

```
  ═══════════════════════════════  power（VDD rail）
       ┌──────────┐
       │   std    │  ← 标准单元
       └──────────┘
  ═══════════════════════════════  ground（VSS rail）
```

| 要素 | 说明 |
|------|------|
| **上方 power 轨** | 该行所有 cell 共享的 VDD 轨道（通常在 M1） |
| **下方 ground 轨** | 该行所有 cell 共享的 VSS 轨道 |
| **cell 引脚** | 单元版图上的 VDD/VSS pin 必须物理连到轨道 |
| **上层金属** | Stripe/Mesh 通过 via 连接到 row rail，引入大电流 |

### 4.4 连通性检查什么？

| 检查项 | 失败后果 |
|--------|----------|
| Cell 的 VDD/VSS pin 未连接 | 单元不工作、功能错误 |
| Power mesh 断裂 | 局部供电中断 |
| Via 不足 | 上下层电源不通，局部 IR Drop 大 |
| 电源短路（P-G short） | 功能失效、DRC/ERC 报错 |

实现阶段在 **Powerplan** 建网；Signoff 阶段用 **RedHawk / Voltus** 等验证连通性和电压质量。

---

## 5. Power Consumption（功耗）

### 5.1 为什么要分析功耗？

功耗直接影响：
- **散热 / 结温**（过热 → 可靠性下降、速度变慢）
- **电池寿命**（移动设备）
- **IR Drop 和 EM**（电流越大，压降和电迁移风险越大）
- **封装和电源 Pad 数量**（要供多少电流）

### 5.2 功耗两大组成

| 类型 | 公式直觉 | 何时发生 | 谁贡献大 |
|------|----------|----------|----------|
| **动态功耗** | ∝ C × V² × f × α | 信号翻转时 | **时钟树**、总线、高速逻辑 |
| **静态功耗（漏电）** | ∝ V × I_leak | 始终存在 | 先进工艺、宽温度范围 |

```
P_dynamic ≈ α × C_load × VDD² × f

α   = 翻转活动因子（0~1，时钟区域 α≈1）
C   = 负载电容
VDD = 供电电压
f   = 翻转频率
```

### 5.3 和后端的关系

| 后端因素 | 对功耗的影响 |
|----------|--------------|
| **CTS / 时钟树** | 时钟网络通常是最大动态功耗来源 |
| **Clock Gating** | 关掉空闲模块时钟 → 降动态功耗 |
| **单元选型（VT swap）** | HVT 漏电低、LVT 速度快但漏电高 |
| **Placement 密度** | 高密度 → 局部电流集中 → IR Drop 风险 |

功耗分析工具：**RedHawk、Voltus、PTPX** 等。低功耗设计还涉及 UPF/CPF 电源意图（见 [08 - 资源与求职](./08-resources-and-career.md)）。

---

## 6. IR Drop Analysis（压降分析）

> **专题深入**：[46 - IR Drop 入门](./46-ir-drop-入门.md)（供电路径、Static/Dynamic、修法、面试速答）

### 6.1 什么是 IR Drop？

电流 `I` 流过电源网络电阻 `R` 时，产生电压降：

```
V_drop = I × R

实际到达 cell 的电压 = VDD_nominal - IR_drop
```

**类比：** 远距离输电，电线越细、越长、电流越大，末端灯泡越暗。

### 6.2 示意图

```
Pad (1.0V) ──→ Ring ──→ Mesh ──→ Row Rail ──→ std cell
              │                    │
              └── R 累积 ──────────┘
                        ↓
              cell 实际可能只有 0.92V
```

原图中红色标注沿 power/ground 轨道方向，强调：**电流沿轨道流动时，电阻导致电压逐渐下降**。

### 6.3 什么导致 IR Drop 大？

| 因素 | 原因 |
|------|------|
| **电流 I 大** | 时钟树同时翻转、总线高活动、macro 抽电流猛 |
| **电阻 R 大** | mesh 稀疏、stripe 太细、离 pad 太远、via 少 |
| **局部热点** | 某区域 cell 密度过高 |

你在 [16 - Floorplan §6.6](./16-floorplan-入门.md#66-ir-drop-直觉) 里已有直觉公式，这里补充**影响链**：

```
高翻转区域 → 大电流 I
     +
稀疏电源网 → 大电阻 R
     ↓
IR Drop 大 → 单元实际 VDD 低
     ↓
.lib 延迟变大（cell 变慢）→ Setup 违例
     ↓
严重时 → 逻辑功能失效
```

### 6.4 两类 IR Drop

| 类型 | 含义 | 何时严重 |
|------|------|----------|
| **Static IR Drop** | 平均/直流电流导致的压降 | 高功耗区域、电源网弱 |
| **Dynamic IR Drop** | 瞬时大电流切换导致的压降 | 时钟沿同时翻转（di/dt 大） |

CTS 完成后时钟树大规模同时翻转，**Dynamic IR Drop** 往往在 post-CTS / post-Route 才暴露。详见 [24 - CTS 入门](./24-cts-入门.md)。

### 6.5 怎么修？

| 阶段 | 手段 |
|------|------|
| **Floorplan** | 加粗 Power Ring/Stripe/Mesh、电源 pad 均匀分布 |
| **Placement** | 降低局部密度、spread cells |
| **CTS** | 控制时钟缓冲器数量、clock gating |
| **Signoff** | 加 DECAP（去耦电容）、加 strap、ECO 电源 |

---

## 7. EM Analysis（电迁移分析）

### 7.1 什么是 EM？

**EM（Electromigration，电迁移）** = 大电流长期流过金属线时，金属原子被「冲刷」位移，最终导致：

- **开路**（线断了）
- **短路**（与相邻线接触）

这是**可靠性**问题，不是一次性功能 bug，但 Signoff 必须通过。

### 7.2 核心概念

```
电流密度 J = I / A

A = 金属线横截面积（线宽 × 厚度）
```

| 因素 | EM 风险 |
|------|---------|
| 线太窄 | 电流密度 J 过大 |
| 电流太大 | 时钟/电源 stripe 承载大电流 |
| 温度过高 | 加速电迁移 |

### 7.3 IR Drop vs EM

| | IR Drop | EM |
|---|---------|-----|
| **关注点** | 电压够不够（性能） | 线会不会坏（可靠性） |
| **时间尺度** | 即时/当前工作点 | 长期（数年寿命） |
| **公式** | V = I × R | 电流密度 J vs 工艺 EM 极限 |
| **修法** | 加宽电源网、减 I | **加宽金属线**、加 via、换层 |

两者常一起出现在 Power Signoff 报告中。

### 7.4 高发区域

| 区域 | 原因 |
|------|------|
| **电源 Stripe / Ring** | 承载全芯片大电流 |
| **时钟主干** | 高翻转 + 大驱动 buffer |
| **IO Pad 附近** | 电流入口集中 |
| **Macro 供电通道** | 大 IP 抽电流猛 |

---

## 8. 四大主题的关系

```mermaid
flowchart TB
    PG["1. PG Network Connectivity<br/>电能不能送到"]
    PWR["2. Power Consumption<br/>总共耗多少电"]
    IR["3. IR Drop Analysis<br/>送到后电压够不够"]
    EM["4. EM Analysis<br/>金属线扛不扛得住"]

    PG -->|"网络连通才有分析基础"| IR
    PG -->|"线宽影响电阻和电流密度"| EM
    PWR -->|"电流 I 越大"| IR
    PWR -->|"电流 I 越大"| EM
```

| 主题 | 回答的问题 | 主要阶段 |
|------|------------|----------|
| PG Connectivity | 每个 cell 是否接入 VDD/VSS？ | Powerplan / PV |
| Power Consumption | 芯片耗多少电？ | 综合估算 / Signoff |
| IR Drop | 单元实际电压是否足够？ | Floorplan 预估 / Signoff |
| EM | 金属线长期是否安全？ | Signoff |

---

## 9. 在流程中的位置

```mermaid
flowchart LR
    FP["Floorplan<br/>Power Ring/Mesh"] --> PL[Placement]
    PL --> CTS[CTS]
    CTS --> RT[Route]
    RT --> PI["PI Signoff<br/>IR Drop + EM"]
    PI --> GDS[GDS Tape-out]

    FP -.->|"建 PG 网络"| PG["PG Connectivity"]
    PI -.-> IR["IR Drop"]
    PI -.-> EM["EM"]
```

| 阶段 | PI 相关工作 |
|------|-------------|
| **Floorplan / Powerplan** | 建 PG 网络（Ring、Stripe、Mesh） |
| **Placement** | 密度影响局部电流分布 |
| **CTS** | 时钟树是大功耗 + IR Drop 热点 |
| **Signoff** | RedHawk/Voltus 做 IR Drop + EM 签核 |

详见 04 - 后端流程 §4.3 与 20 - Signoff §4.3。

---

## 10. 工具与输入

| 工具 | 厂商 | 用途 |
|------|------|------|
| **RedHawk** | Ansys | IR Drop、EM、功耗 |
| **Voltus** | Cadence | IR Drop、EM、功耗 |
| **PTPX** | Synopsys | 功耗分析（PrimeTime PX） |

| 输入文件 | 用途 |
|----------|------|
| **DEF** | 单元位置、电源网络几何 |
| **LEF** | 单元 pin、金属层规则 |
| **网表 .v** | 活动因子、功耗估算 |
| **SAIF / VCD** | 翻转率（动态功耗精度） |
| **GDS** | 最终金属几何（Signoff 级） |
| **.lib** | 不同电压下的 cell delay |

---

## 11. 面试速答

**Q：什么是 Power Integrity？**

> 确保芯片每个单元都能获得稳定足够的供电电压，包括 PG 网络连通性、功耗、IR Drop 和 EM 等方面。

**Q：什么是 IR Drop？有什么影响？**

> 电流流过电源网络电阻产生的电压下降。压降过大使单元实际 VDD 低于标称值，cell 变慢导致 setup 违例，严重时功能失效。详见 [07 - 面试题 Q23](./07-interview-questions.md)。

**Q：IR Drop 和 EM 有什么区别？**

> IR Drop 关注当下电压够不够（性能）；EM 关注电流密度是否超过工艺极限、金属线长期会不会损坏（可靠性）。

**Q：为什么 Floorplan 阶段就要考虑 PI？**

> PG 网络（Ring/Stripe/Mesh）在 Powerplan 阶段建立，后期很难大改。电源太弱会导致全局 IR Drop 和 EM 问题，靠局部 ECO 很难救。

**Q：时钟树和 PI 有什么关系？**

> 时钟树是最大动态功耗来源之一，CTS 后大量 buffer 同时翻转会产生瞬时大电流，是 Dynamic IR Drop 和 EM 的高发区。

---

## 12. 自检清单

- [ ] 能说出 Power Integrity 的四个主题
- [ ] 能解释标准单元如何接入 VDD/VSS 轨道（对应原图）
- [ ] 能写出 IR Drop = I × R 并说明影响
- [ ] 能区分 IR Drop（性能）与 EM（可靠性）
- [ ] 能区分动态功耗与静态功耗
- [ ] 知道 PI 分析与 Floorplan、CTS、Signoff 的关系
- [ ] 知道 RedHawk / Voltus 是 PI 签核工具

---

## 13. 延伸阅读

| 资源 | 说明 |
|------|------|
| [46 - IR Drop 入门](./46-ir-drop-入门.md) | 压降专题深入 |
| [28 - VDD 与 VSS 入门](./28-vdd-vss-入门.md) | VDD/VSS 定义、Row Rail、供电路径 |
| [16 - Floorplan §6 Power Mesh](./16-floorplan-入门.md#6-power-mesh--power-plan电源规划) | PG 网络规划、IR Drop 直觉 |
| [17 - IO Position 入门](./17-io-position-入门.md) | 电源 Pad 分布与 IR Drop |
| 20 - Signoff 入门 §4.3 | PI 在 Signoff 中的位置 |
| [24 - CTS 入门](./24-cts-入门.md) | 时钟树功耗与 Dynamic IR Drop |
| 04 - 后端流程 §4.3 | 全流程中的 PI |
| [07 - 面试题 Q23](./07-interview-questions.md) | IR Drop 面试题 |
| [21 - StarRC 入门](./21-starrc-入门.md) | 电阻 R 与寄生提取 |

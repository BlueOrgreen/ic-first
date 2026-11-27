# 46 - IR Drop 入门（电源压降）

> 专题入门 · 约 30–40 分钟 · **转行后端建议阅读** · 配合 [27 - Power Integrity](./27-power-integrity-入门.md)、[16 - Floorplan](./16-floorplan-入门.md)、[28 - VDD/VSS](./28-vdd-vss-入门.md) 阅读

[← Power Integrity](./27-power-integrity-入门.md) | [返回索引](./README.md) | [下一篇：VDD 与 VSS →](./28-vdd-vss-入门.md)

---

## 学习目标

- 理解 **IR Drop** 的物理含义：`V = I × R`
- 知道电流从 **Pad → Ring → Mesh → Row Rail → Cell** 的供电路径
- 分清 **Static IR Drop** 与 **Dynamic IR Drop**
- 理解 IR Drop 如何影响 **时序（setup 违例）** 和 **功能**
- 知道 Floorplan / CTS / Signoff 各阶段如何缓解 IR Drop
- 能区分 **IR Drop** 与 **EM（电迁移）**

---

## 1. IR Drop 是什么？

**IR Drop（电源压降）** = 电流 `I` 流过电源网络电阻 `R` 时产生的电压下降：

```
V_drop = I × R

单元实际 VDD = VDD_nominal - IR_drop
```

| 符号 | 含义 |
|------|------|
| **I** | 芯片工作时流过电源网络的电流 |
| **R** | 从 IO Pad 到目标 cell 之间，VDD/VSS 金属线、via 的等效电阻 |
| **VDD_nominal** | 标称供电电压（如 1.0V） |

**类比：** 远距离输电——电线越细、越长、负载越大，末端电压越低，灯泡越暗。

> **I** 来自 **R**（Resistance，电阻），**R** 来自 **R**esistance 的缩写；合称 **IR Drop**，也叫 **Voltage Drop（压降）**。

---

## 2. 压降发生在哪条路上？

### 2.1 从 Pad 到 Cell 的供电层次

```
IO Pad（VDD/VSS pin）
    ↓
Power Ring（环绕 core 的电源环）
    ↓
Power Stripe / Mesh（粗电源条 / 网格，通常 M4/M5+）
    ↓
Standard Cell Row Rail（每行单元顶/底的 M1 轨道）
    ↓
每个 std cell 的 VDD / VSS pin
```

详见 [16 - Floorplan §6 Power Mesh](./16-floorplan-入门.md#6-power-mesh--power-plan电源规划)、[28 - VDD/VSS §4](./28-vdd-vss-入门.md)。

### 2.2 标准单元如何接电

```
  ═══════════════════════════════  VDD rail（power 轨）
       ┌──────────┐
       │   std    │  ← 标准单元
       └──────────┘
  ═══════════════════════════════  VSS rail（ground 轨）
```

| 要素 | 说明 |
|------|------|
| **上方 VDD 轨** | 该行所有 cell 共享，通常在 M1 |
| **下方 VSS 轨** | 电流回路的「地」 |
| **Stripe/Mesh** | 通过 via 连到 row rail，向各 row **灌入大电流** |
| **电阻累积** | Pad 越远、mesh 越稀、via 越少 → **R 越大** |

### 2.3 压降示意图

```
Pad (1.0V) ──→ Ring ──→ Mesh ──→ Row Rail ──→ std cell
              │                    │
              └── R 沿路径累积 ────┘
                        ↓
              cell 实际可能只有 0.92V（掉了 80mV）
```

电流从 Pad 灌入，经 ring、粗金属 stripe/mesh 分到每一行 cell。路径上每一段金属和 via 都有电阻，**末端电压必然 ≤ Pad 电压**。

---

## 3. 为什么后端必须关心？

### 3.1 影响链

```
高翻转区域 → 大电流 I
     +
稀疏电源网 → 大电阻 R
     ↓
IR Drop 大 → 单元实际 VDD 偏低
     ↓
.lib 延迟变大（cell 变慢）→ Setup 违例
     ↓
严重时 → 逻辑功能失效
```

### 3.2 和 .lib / STA 的关系

`.lib` 库文件中的 **cell delay、功耗** 都基于**标称 VDD**（如 1.0V）标注。

| 实际 VDD | 后果 |
|----------|------|
| 比标称低 50–100mV | MOS 驱动变弱，cell 变慢 |
| STA 仍按 1.0V 算 | 可能 **低估 delay**，硅片比报告慢 |
| 压降极大 | 逻辑阈值漂移，功能错误 |

详见 [11 - Cell Delay](./11-cell-delay-and-input-transition.md)、[43 - PMOS 与 CMOS §8](./43-pmos-cmos-入门.md)。

### 3.3 电流从哪来？

一个标准单元翻转时，电流形成回路：

```
VDD → cell 内部晶体管 → 输出负载电容充电/放电 → VSS → 回到电源
```

| 高电流来源 | 原因 |
|------------|------|
| **时钟树 CTS** | 大量 buffer 在 clk 沿**同时翻转**，α≈1 |
| **总线 / 高速逻辑** | 高翻转率、大扇出 |
| **Macro / IP** | 局部抽电流猛 |
| **高密度 Placement** | 小区域内 cell 太多，瞬时 I 集中 |

---

## 4. Static vs Dynamic IR Drop

| 类型 | 含义 | 何时严重 | 分析阶段 |
|------|------|----------|----------|
| **Static IR Drop** | 平均/直流电流导致的稳态压降 | 高功耗区域、电源网偏弱 | Floorplan 预估、Signoff |
| **Dynamic IR Drop** | 瞬时大电流切换导致的压降（di/dt 大） | **时钟沿**大量 cell 同时翻转 | **post-CTS / post-Route** 才明显 |

```
Static：  平均功耗 → 持续大 I → 稳态 V_drop
Dynamic： clk 上升沿 → 百万 FF 同时充放电 → 瞬时 I 尖峰 → VDD 瞬间下陷
```

**关键直觉：** CTS 完成后时钟树大规模同时翻转，**Dynamic IR Drop** 往往在 Placement 阶段看不出来，要到 **post-CTS / post-Route** 的 PI 签核才暴露。详见 [24 - CTS 入门](./24-cts-入门.md)。

### 4.1 Decap 与 Dynamic IR Drop

**Decap Cell（去耦电容）** 在 VDD/VSS 间提供本地电荷储备：

```
clk 沿到来 → 本地 Decap 先「借」电荷给 cell → 缓冲 VDD 瞬间跌落
```

改善 **Dynamic IR Drop**，常在 Placement 后或 Signoff ECO 阶段插入。

---

## 5. 什么会让 IR Drop 变大？

| 因素 | 原因 | 典型场景 |
|------|------|----------|
| **电流 I 大** | 同时翻转的 cell 多 | 时钟树、宽总线、macro 旁 |
| **电阻 R 大** | mesh 稀疏、stripe 太细、via 少 | 芯片中心离 pad 远 |
| **局部热点** | placement 密度过高 | 某 region util 90%+ |
| **电源 Pad 不均** | 一侧供电弱 | 边缘某角电压最低 |
| **功耗预算高** | 动态+静态功耗大 | 高性能、低漏电工艺 |

### 5.1 Floorplan 侧直觉公式

```
IR Drop = I × R

I = 该区域同时翻转的单元电流（时钟树、总线最猛）
R = 从 pad 到该点的电源网络电阻（线细、路远 → R 大）
```

### 5.2 常见现象与修法

| 现象 | 可能原因 | 修法 |
|------|----------|------|
| 芯片中心电压低 | mesh 稀疏、strap 不够 | 加 stripe 密度、加一层 mesh |
| macro 旁时序差 | 大 macro 抽电流猛 | macro 旁加局部 strap |
| 总线附近违例 | 高翻转 + 供电弱 | 该区域加粗 VDD、降密度 |
| post-CTS 突然变差 | Dynamic IR Drop | Decap、clock gating、减 buffer |

详见 [16 - Floorplan §6.6](./16-floorplan-入门.md#66-ir-drop-直觉)。

---

## 6. 各阶段如何缓解？

| 阶段 | 手段 | 说明 |
|------|------|------|
| **Floorplan / Powerplan** | 加粗 Ring/Stripe/Mesh；VDD/VSS Pad **均匀分布** | PG 网络此时建立，后期难大改 |
| **Placement** | 降低局部密度、spread cells | 避免电流热点 |
| **CTS** | clock gating、控制 buffer 数量 | 降时钟网络动态功耗 |
| **Route 后 / Signoff** | RedHawk/Voltus 分析；加 strap、Decap、电源 ECO | 针对违例区域修补 |

### 6.1 电源网 vs 布线资源的权衡

| 加粗电源 | 好处 | 代价 |
|----------|------|------|
| 更多 strap / 更密 mesh | IR Drop 小、供电稳 | 占用 M4/M5 等层 → **信号布线拥塞** |

电源规划和信号布线是**抢金属层**的关系，Floorplan 就要预估。Stripe 间距越密 IR Drop 越好，但 route 越难。

### 6.2 电源 Pad 分布

VDD/VSS pad 应沿芯片边缘**均匀穿插**，避免某一侧供电弱导致局部 IR Drop 大。详见 [17 - IO Position 入门](./17-io-position-入门.md)。

---

## 7. IR Drop vs EM（电迁移）

两者常在 Power Signoff 报告中一起出现，但关注点不同：

| | **IR Drop** | **EM（Electromigration）** |
|---|-------------|----------------------------|
| **关注点** | 电压够不够（**性能**） | 金属线长期会不会坏（**可靠性**） |
| **时间尺度** | 当前工作点 / 瞬时 | 芯片寿命（数年） |
| **核心公式** | `V = I × R` | 电流密度 `J = I / A` vs 工艺极限 |
| **失败表现** | cell 变慢、setup 违例、功能错 | 金属**开路/短路** |
| **修法** | 加宽电源网、减 I、Decap | **加宽金属线**、加 via、换层 |

详见 [27 - Power Integrity §7](./27-power-integrity-入门.md#7-em-analysis电迁移分析)。

---

## 8. 在流程中的位置

```mermaid
flowchart LR
    FP["Floorplan<br/>Power Ring/Mesh"] --> PL[Placement]
    PL --> CTS[CTS]
    CTS --> RT[Route]
    RT --> PI["PI Signoff<br/>IR Drop + EM"]
    PI --> GDS[GDS Tape-out]

    FP -.->|"建 PG 网络<br/>预估 Static IR"| IR["IR Drop"]
    CTS -.->|"时钟树 → Dynamic IR"| IR
    PI -.->|"RedHawk / Voltus"| IR
```

| 阶段 | IR Drop 相关工作 |
|------|----------------|
| **Floorplan** | 建 PG 网络，stripe pitch 预估 Static IR Drop |
| **Placement** | 密度影响局部电流分布 |
| **CTS** | 时钟树 = 大功耗 + Dynamic IR Drop 热点 |
| **Signoff** | RedHawk / Voltus 做 IR Drop 签核，不过不能 tape-out |

详见 04 - 后端流程 §4.3、20 - Signoff §4.3。

---

## 9. 工具与输入

| 工具 | 厂商 | 用途 |
|------|------|------|
| **RedHawk** | Ansys | IR Drop、EM、功耗 |
| **Voltus** | Cadence | IR Drop、EM、功耗 |
| **PTPX** | Synopsys | 功耗分析（辅助估算 I） |

| 输入文件 | 用途 |
|----------|------|
| **DEF** | 单元位置、电源网络几何 |
| **LEF** | 单元 pin、金属层规则 |
| **网表 .v** | 活动因子、功耗估算 |
| **SAIF / VCD** | 翻转率（动态功耗与 Dynamic IR 精度） |
| **GDS** | 最终金属几何（Signoff 级） |
| **.lib** | 不同电压下的 cell delay（电压感知 STA） |

电阻 **R** 来自版图金属/via 的寄生参数，与 [21 - StarRC](./21-starrc-入门.md) 提取的 SPEF 思路相通；PI 工具内部会做电源网电阻网络求解。

---

## 10. 与 Well Tap / Latch-up 的边界

| 现象 | 是否 IR Drop？ |
|------|---------------|
| VDD row rail 到 cell 的压降 | ✅ **是** |
| NWELL/substrate 偏置因 tap 太远而漂移 | 相关但归类在 **Well 偏置 / Latch-up** |
| Decap 稳 VDD | 改善 Dynamic IR Drop |

Well Tap 间距过大时，阱电位可能被「类似 IR」的机制拉偏，但后端文档里通常单独讲 Latch-up。见 [44 - MOS 终端 §4–§5](./44-mos-gate-sd-nwell-入门.md)。

---

## 11. 面试速答

**Q：什么是 IR Drop？**

> 电流 I 流过电源网络电阻 R 产生的电压下降，V_drop = I × R。导致单元实际 VDD 低于标称值。

**Q：IR Drop 有什么影响？**

> 压降过大使 cell 变慢，引起 setup 违例；严重时逻辑功能失效。因为 .lib 按标称 VDD 标 delay，实际电压低则 MOS 驱动变弱。

**Q：Static 和 Dynamic IR Drop 区别？**

> Static 是平均电流的稳态压降；Dynamic 是时钟沿等瞬时大电流造成的电压下陷。后者常在 post-CTS 才明显。

**Q：为什么 Floorplan 就要考虑 IR Drop？**

> PG 网络（Ring/Stripe/Mesh）在 Powerplan 阶段建立，后期很难大改。电源太弱会导致全局 IR Drop，靠局部 ECO 很难救。

**Q：时钟树和 IR Drop 什么关系？**

> 时钟树是最大动态功耗来源之一，CTS 后大量 buffer 在 clk 沿同时翻转，产生瞬时大电流，是 Dynamic IR Drop 的高发区。

**Q：IR Drop 和 EM 区别？**

> IR Drop 看当下电压够不够（性能）；EM 看电流密度是否超工艺极限、金属线长期会不会损坏（可靠性）。

**Q：怎么修 IR Drop？**

> Floorplan 加粗 mesh、均匀分布电源 pad；Placement 降密度；CTS 做 clock gating；Signoff 用 RedHawk/Voltus 分析，加 strap、Decap、电源 ECO。

---

## 12. 自检清单

- [ ] 能写出 `V_drop = I × R` 并解释 I、R 各指什么
- [ ] 能画出 Pad → Ring → Mesh → Row Rail → Cell 供电路径
- [ ] 能说明 IR Drop 如何导致 setup 违例
- [ ] 能区分 Static 与 Dynamic IR Drop
- [ ] 知道 CTS 后 Dynamic IR Drop 才明显的原因
- [ ] 知道 Decap 改善 Dynamic IR Drop 的直觉
- [ ] 能区分 IR Drop 与 EM
- [ ] 知道 RedHawk / Voltus 是 PI 签核工具
- [ ] 知道 Floorplan 阶段 power mesh 与布线资源的权衡

---

## 13. 延伸阅读

| 文档 | 说明 |
|------|------|
| [27 - Power Integrity 入门](./27-power-integrity-入门.md) | PG 网络、功耗、EM 全景（本篇是 §6 深入） |
| [28 - VDD 与 VSS 入门](./28-vdd-vss-入门.md) | VDD/VSS 定义、Row Rail、电流回路 |
| [16 - Floorplan §6](./16-floorplan-入门.md#6-power-mesh--power-plan电源规划) | Power Mesh 规划、stripe 密度权衡 |
| [17 - IO Position 入门](./17-io-position-入门.md) | 电源 Pad 分布 |
| [24 - CTS 入门](./24-cts-入门.md) | 时钟树功耗与 Dynamic IR Drop |
| 20 - Signoff §4.3 | PI 在 Signoff 中的位置 |
| [07 - 面试题 Q23](./07-interview-questions.md) | IR Drop 面试题 |
| [47 - RC 模型入门](./47-rc-model-入门.md) | 线电阻 R 公式、W/T 与 IR Drop |
| [21 - StarRC 入门](./21-starrc-入门.md) | 寄生电阻与提取 |

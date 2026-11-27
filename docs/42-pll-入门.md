# 42 - PLL 入门（锁相环）

> 专题入门 · 约 30–40 分钟 · 配合 [24 - CTS 入门](./24-cts-入门.md)、[16 - Floorplan 入门](./16-floorplan-入门.md)、[15 - SDC 入门](./15-sdc-入门.md) 阅读

[← CTS 入门](./24-cts-入门.md) | [返回索引](./README.md) | [下一篇：时钟分频电路读图 →](./58-clock-divider-circuit-入门.md)

---

## 学习目标

- 理解 **PLL（Phase-Locked Loop，锁相环）** 是什么、解决什么问题
- 知道 PLL 的基本组成与各模块作用
- 明白 PLL 在 SoC 里的典型用法（倍频、多时钟输出）
- 理解 **数字后端** 为什么要关心 PLL（Macro、时钟树、SDC、电源）
- 能回答校招/转行面试中的 PLL 基础题

---

## 1. 一句话定义

**PLL（锁相环）** 是一种 **模拟/混合信号电路**，能把输入的 **参考时钟（Reference Clock）** 锁定并变换成 **频率不同、相位关系可控的输出时钟**。

```
晶振 25MHz ──→ [ PLL ] ──→ 800MHz CPU 时钟
                  ├──→ 400MHz 总线时钟
                  └──→ 200MHz 外设时钟
```

**人话：** 芯片内部往往只需要一颗 cheap 的外部晶振；PLL 负责「变出」CPU、DDR、USB 等模块需要的各种频率。

---

## 2. 为什么需要 PLL

| 需求 | 没有 PLL | 有 PLL |
|------|----------|--------|
| **CPU 要 1GHz+** | 外部接超高频晶振（贵、难、SI 差） | 外部 25/50MHz 晶振 + PLL 倍频 |
| **多模块不同频率** | 多个晶振或复杂分频 | 一个 PLL 出多路时钟 |
| **频率动态调整** | 固定频率 | DVFS：调 PLL 降频省电 |
| **时钟对齐** | 难 | 锁相，输出与参考保持固定相位关系 |

---

## 3. PLL 基本结构

经典 **Charge-Pump PLL** 由五块组成：

```
                    ┌──────────────────────────────────────┐
  Reference ───────→│  Phase Frequency                     │
  Clock (Fref)      │  Detector (PFD)  ←── 反馈             
                    └──────────┬───────────────────────────┘
                               │ Up / Down
                               ▼
                    ┌──────────────────┐
                    │  Charge Pump     │
                    │  + Loop Filter   │
                    └──────────┬───────┘
                               │ 控制电压 Vctrl
                               ▼
                    ┌──────────────────┐
                    │  VCO             │──→ 输出时钟 Fout
                    │ (压控振荡器)      │
                    └──────────┬───────┘
                               │
                               ▼
                    ┌──────────────────┐
                    │  Divider (N)     │──→ 反馈到 PFD
                    └──────────────────┘
```

### 3.1 各模块作用

| 模块 | 英文 | 作用 |
|------|------|------|
| **鉴相器** | PFD（Phase Frequency Detector） | 比较参考时钟与反馈时钟的 **相位/频率差**，输出 Up/Down 信号 |
| **电荷泵 + 环路滤波器** | Charge Pump + Loop Filter | 把相位差变成 **平滑的控制电压 Vctrl** |
| **压控振荡器** | VCO（Voltage Controlled Oscillator） | 根据 Vctrl 产生 **输出时钟**，频率随电压变 |
| **分频器** | Divider | 把 VCO 输出 **除以 N** 后反馈给 PFD |

### 3.2 锁定原理（直觉）

1. 刚上电时，Fref 与反馈频率不一致 → PFD 有误差 → Vctrl 调整
2. VCO 频率被拉高或拉低
3. 当 **Fout / N = Fref** 时，相位差稳定 → **锁定（Lock）**
4. 输出频率：

```
Fout = N × Fref
```

例：Fref = 25MHz，N = 32 → Fout = **800MHz**。

---

## 4. PLL 还能做什么

| 功能 | 说明 |
|------|------|
| **倍频** | 最常见：Fout = N × Fref |
| **分频** | 输出端再分频得到更低频率 |
| **多路输出** | 一个 PLL IP 出 CLK0/CLK1/CLK2… |
| **Spread Spectrum（扩频）** | 轻微调制时钟，降低 EMI（电磁干扰） |
| **Deskew / 相位调整** | 补偿时钟树延迟，对齐各域 |

SoC 里常见 **Clock Generation Unit（CGU）** 或 **CRU（Clock Reset Unit）** 集成 PLL + 分频 + mux。

---

## 5. 在数字 IC 设计中的位置

```mermaid
flowchart LR
    XTAL["外部晶振\n25MHz"] --> PLL["PLL Macro\n(IP)"]
    PLL --> CPU["CPU 800MHz"]
    PLL --> BUS["AXI 400MHz"]
    PLL --> PER["外设 100MHz"]
    CPU --> CTS["CTS 时钟树"]
    BUS --> CTS
    PER --> CTS
    CTS --> FF["各模块 FF.CLK"]
```

| 层级 | 谁负责 | 内容 |
|------|--------|------|
| **模拟/混合信号** | 模拟 IP 团队 | PLL 电路设计、硅验证 |
| **前端 RTL** | 系统/SoC 工程师 | 配置寄存器、选频率、时钟 mux |
| **SDC** | 前端/后端 | `create_clock`、`create_generated_clock` |
| **Floorplan** | 后端 | PLL 作为 **Macro** 摆放 |
| **CTS** | 后端 | 从 PLL 输出 / clock root 建时钟树 |

---

## 6. 数字后端为什么要懂 PLL

### 6.1 PLL 是 Macro，不是标准单元

| 特点 | 对后端的影响 |
|------|--------------|
| **面积大** | Floorplan 需预先占位 |
| **Hard IP** | 有固定 LEF，不能拆成 std cell |
| **引脚在边界** | pin 要朝向需要时钟的 digital 区域 |
| **模拟敏感** | 远离数字大开关、电源噪声 |

详见 [16 - Floorplan 入门 §5 Macro](./16-floorplan-入门.md#5-macro-position宏单元放置)、[32 - Data Setup 入门](./32-data-setup-入门.md)。

### 6.2 时钟树的 Root 常来自 PLL

CTS 的 **clock root** 往往是 PLL 输出或 clock mux 之后的一个点：

```
PLL OUT ──→ Clock Mux ──→ CLK_ROOT ──→ CTS ──→ 各 FF
```

Launch / Capture Path 的时钟源可能是 **PLL** 而不只是 IO pad。详见 [14 - Launch/Capture Path 入门](./14-launch-capture-path-入门.md)。

### 6.3 参考时钟从 IO 进芯片

外部晶振通常从 **专用 IO pad** 进入，再送到 PLL：

```
Pad (clk_ref) ──→ PLL ──→ 内部时钟网络
```

IO 规划时模拟/时钟 pad 常放 **corner**，远离高速数字 IO。详见 [17 - IO Position 入门](./17-io-position-入门.md)。

### 6.4 独立电源域

PLL 是模拟电路，常使用 **独立 VDD/VSS**（Analog Power），与数字 core 分开，减少开关噪声：

> 数字大电流翻转 → 电源噪声 → PLL/VCO 抖动变大 → 时钟质量变差 → 时序裕量下降

详见 [28 - VDD 与 VSS 入门](./28-vdd-vss-入门.md)。

### 6.5 SDC 里的 PLL 时钟

参考时钟与 PLL 生成时钟要在 SDC 里声明关系：

```tcl
# 外部参考时钟
create_clock -name clk_ref -period 40 [get_ports clk_ref]

# PLL 输出（generated clock）
create_generated_clock -name clk_cpu \
  -source [get_pins pll/clk_ref] \
  -multiply_by 32 \
  [get_pins pll/clk_out]
```

详见 [15 - SDC 入门](./15-sdc-入门.md)。

---

## 7. 与 jitter、skew 的关系

| 概念 | 与 PLL 的关系 |
|------|---------------|
| **Jitter（抖动）** | PLL 锁定不完美、电源噪声、VCO 本身都会引入 jitter；恶化 setup/hold 裕量 |
| **Skew（偏斜）** | PLL 只负责「生成」时钟；**CTS** 负责把时钟 **均匀送到各 FF** |
| **Clock Uncertainty** | SDC 里 `set_clock_uncertainty` 常包含 jitter + skew 预算 |

FPGA 设计里常推荐用 **PLL/MMCM 输出时钟**，而不是 RTL 里随意 `always` 分频——因为 PLL 时钟质量、skew 可控。ASIC 同理：系统时钟应来自 **专用时钟架构（PLL + CTS）**，而非组合逻辑造时钟。

---

## 8. PLL vs 简单分频器

| | **PLL** | **RTL 分频（counter）** |
|--|---------|-------------------------|
| 类型 | 模拟/混合信号 IP | 数字逻辑 |
| 倍频 | ✅ 可 Fout > Fref | ❌ 只能整数分频 |
| 抖动 | 经设计可较低 | 分频本身简单，但时钟树质量取决于 CTS |
| 锁定时间 | 上电后需 **lock time** | 几乎即时 |
| 后端 | Macro + 模拟电源 | 普通 std cell，走 CTS |
| 用途 | SoC 主时钟 | 低速使能、简单分频 |

**CDC 警告：** 不要用组合逻辑或 latch 随意「造时钟」；异步时钟域需同步器。见 03 - 时序基础 §6 CDC。

---

## 9. 常见名词

| 名词 | 含义 |
|------|------|
| **Fref** | 参考时钟频率 |
| **Fout** | PLL 输出频率 |
| **N** | 反馈分频比 |
| **Lock / Lock Time** | 锁定 / 从上电到锁定所需时间 |
| **Lock Lost** | 失锁（电源波动、频率跳变过大） |
| **Jitter** | 时钟边沿相对理想时刻的抖动 |
| **Spread Spectrum** | 扩频时钟，降低 EMI |
| **CGU / CRU** | 芯片内时钟产生/复位单元 |

---

## 10. 面试速答

**Q：PLL 是什么？干什么用？**

> 锁相环，把低频参考时钟通过鉴相、环路滤波、VCO、分频反馈，锁定并产生更高或可调频率的输出时钟。SoC 里常用一颗晶振 + PLL 供 CPU/DDR 等多时钟域。

**Q：PLL 输出频率怎么算？**

> 理想锁定：Fout = N × Fref，N 为反馈分频比。

**Q：后端和 PLL 什么关系？**

> PLL 是 Macro，Floorplan 要摆放；输出是 CTS 的 clock root；需独立模拟电源；SDC 要用 `create_generated_clock` 描述与参考时钟关系。

**Q：PLL 和 CTS 分工？**

> PLL **生成**系统时钟；CTS **分发**时钟到各 FF，控制 skew 和 latency。

**Q：为什么模拟 IP 要单独供电？**

> 减少数字开关噪声对 VCO/PLL 的干扰，降低 jitter，保证时钟质量。

---

## 11. 自检清单

- [ ] 能解释 PLL 五个基本模块（PFD、CP、LF、VCO、Divider）
- [ ] 能写出 Fout = N × Fref
- [ ] 知道 PLL 在 SoC 里是 Macro / Hard IP
- [ ] 知道 PLL 输出 → CTS root → 各 FF 的大致链路
- [ ] 知道 SDC 里要 `create_generated_clock`
- [ ] 能区分 PLL 与 RTL 分频造时钟

---

## 12. 延伸阅读

| 文档 | 说明 |
|------|------|
| [24 - CTS 入门](./24-cts-入门.md) | 从 clock root 建时钟树 |
| [14 - Launch/Capture Path 入门](./14-launch-capture-path-入门.md) | 时钟源、T_clk_launch |
| [16 - Floorplan 入门](./16-floorplan-入门.md) | Macro 摆放 |
| [17 - IO Position 入门](./17-io-position-入门.md) | 参考时钟 pad |
| [15 - SDC 入门](./15-sdc-入门.md) | generated clock 约束 |
| [58 - 时钟分频电路读图入门](./58-clock-divider-circuit-入门.md) | RTL 计数分频门级图、DFF/CMP/MUX |
| [28 - VDD 与 VSS 入门](./28-vdd-vss-入门.md) | 模拟/数字分电源 |
| [32 - Data Setup 入门](./32-data-setup-入门.md) | Macro LEF 加载 |
| 03 - RTL 综合与时序基础 | CDC、时钟域 |

---

## 参考来源

- 数字 IC 系统时钟架构通用知识 · 配合吾爱IC / Coachip 后端课程体系

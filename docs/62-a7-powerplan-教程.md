# 62 - Cortex-A7 Power Plan 手算教程

> 专题教程 · 约 60–90 分钟 · **零基础可读** · 配合 [16 - Floorplan](./16-floorplan-入门.md)、[27 - Power Integrity](./27-power-integrity-入门.md)、[46 - IR Drop](./46-ir-drop-入门.md)、[53 - Metal Stack](./53-metal-stack-入门.md) 阅读

[← 特殊时序检查·多时钟](./61-特殊时序检查-多时钟-入门.md) | [返回索引](./README.md)

---

## 学习目标

- 理解 Floorplan 阶段 **Power Plan（电源规划）** 在做什么、为什么要在摆 cell 之前做
- 掌握从 **功耗 → 电流 → 每边电流 → EM 线宽 → IR Drop 线宽 → 取大 → 定条数/间距** 的完整手算流程
- 能在 A7 Block 上独立完成一次 **M8 纵向 / M9 横向** Power Stripe 的宽度与数量估算
- 知道 **R_oe（方块电阻）** 如何从 ITF 查表，以及 **÷2** 假设的含义

---

## 0. 先建立直觉：Power Plan 在解决什么问题？

芯片里的每个标准单元都需要稳定的 **VDD** 和 **VSS**。电流从 IO Pad 进来，经过 **Ring → Stripe → Row Rail → Cell**，路径上每一段金属都有电阻。

| 问题 | 后果 | Power Plan 要做什么 |
|------|------|---------------------|
| **IR Drop（压降）** | 单元实际电压变低 → 变慢、时序违例 | 把电源金属 **加宽、加密** |
| **EM（电迁移）** | 电流密度过大 → 金属长期损坏 | 保证每条 stripe **足够宽** |
| **供电不均** | 芯片中心电压最低 | 合理规划 stripe **数量与间距** |

**类比：** 给一整栋大楼（Block）铺水管。你要先估算总用水量（电流），再决定主干管多粗（stripe 宽度）、放几根（数量）、间隔多远（pitch）。

A7 Block 的 Metal Stack 为 **1P10M5x2y2z**，其中 **M8、M9** 承担 block 内 power 分发（见 [53 - Metal Stack §6.2](./53-metal-stack-入门.md)）：

| 层 | 别名 | 本教程用途 |
|----|------|------------|
| **M8** | My 层（2y tier） | **纵向** Power Stripe |
| **M9** | Mz 层（2z tier） | **横向** Power Stripe |

---

## 1. 已知条件（本教程算例）

以下为本教程使用的 **Cortex-A7 Block** 示例参数：

| 参数 | 符号 | 数值 | 说明 |
|------|------|------|------|
| 模块功耗 | P | **120 mW** | 该 block 工作时的平均功耗 |
| 供电电压 | V | **0.81 V** | 标称 VDD |
| Block 宽度 | W_block | **1004.8 μm** | 东西方向尺寸 |
| Block 高度 | H_block | **702.9 μm** | 南北方向尺寸 |
| 纵向 stripe 层 | — | **M8（My）** | 竖直方向走线，沿高度延伸 |
| 横向 stripe 层 | — | **M9（Mz）** | 水平方向走线，沿宽度延伸 |
| 供电假设 | — | **Top 有 Power Ring** | 电流由相对的两边分担 → 计算时 **÷2** |
| 可接受 IR Drop | — | **2%** | ΔV = 2% × V |
| IR 余量 | — | **50%** | 手算结果 × 1.5 |
| ITF Corner | — | **cworst** | 查 R_oe 用最差工艺角 |

---

## 2. 计算模块总电流

### 2.1 公式

```
I = P / V
```

### 2.2 代入

```
I = 120 mW / 0.81 V
  = 0.12 W / 0.81 V
  ≈ 0.148 A
  ≈ 148.1 mA
```

**直觉：** 功耗 120 mW、电压 0.81 V，相当于这个 block 在「平均工作点」下大约需要 **148 mA** 的供电电流。

---

## 3. 计算每一边分担的电流（为什么要 ÷2？）

### 3.1 背景

Power Stripe 不是从某一个点单独灌入全部电流，而是通常由 **Power Ring** 从 block 边缘引入。若 **Top 有 Power Ring** 给 block 供电，则：

- **纵向 stripe（M8）**：电流从 **左、右** 两边进入 → 每边承担 **I/2**
- **横向 stripe（M9）**：电流从 **上、下** 两边进入 → 每边承担 **I/2**

```
                    Top Power Ring
    ┌─────────────────────────────────┐
    │ ← I/2              I/2 →        │  横向 stripe 方向：上/下分担
    │  ║    ║    ║    ║    ║    ║   │  纵向 stripe（M8，竖线）
    │  ═══════════════════════════   │  横向 stripe（M9，横线）
    │                                 │
    └─────────────────────────────────┘
              Bottom（或 Ring）
```

### 3.2 公式

```
I_side = I / 2        （Power Ring 从相对两边供电时）
I_side = I            （Power Stripe 直连、无 ring 分担时，不除以 2）
```

### 3.3 本算例

```
I_side = 148.1 mA / 2 ≈ 74.1 mA
```

> **注意：** 纵向 stripe 手算 EM / IR 时用 **I_side = 74.1 mA**；横向 stripe 同理。若你的设计是 stripe 从 pad 直连、无 ring 分担，则跳过 ÷2，直接用 **148.1 mA**。

---

## 4. 基于 EM 查表：电流 ↔ 金属宽度

### 4.1 去哪里查？

在培训资料（钉钉文档）**第一份资料第 537 页** 有 **电流与宽度的对应表格**：

- **M8 = My 层** → 查 **纵向 stripe** 的 EM 线宽
- **M9 = Mz 层** → 查 **横向 stripe** 的 EM 线宽

表格含义：在给定 **电流 I_side** 下，该层金属 stripe 必须至少多宽，才能通过 **EM Signoff**（电流密度不超工艺极限）。

### 4.2 查表步骤

1. 确定方向与层：纵向 → M8 表；横向 → M9 表
2. 用 **I_side = 74.1 mA** 在表中查找（或插值）
3. 读出满足 EM 的 **最小 stripe 总宽度 W_total_EM**

### 4.3 表格结构示意（请用培训资料原表替换）

培训资料原表为准，此处仅说明结构：

| 层 | 电流 I (mA) | EM 要求的最小总宽度 W_EM (μm) |
|----|-------------|-------------------------------|
| M8 (My) | 74.1 | **W_EM_M8** ← 从第 537 页查 |
| M9 (Mz) | 74.1 | **W_EM_M9** ← 从第 537 页查 |

**EM 的核心逻辑：**

```
电流密度 J = I / A = I / (W × T)

线越窄（W 小）→ J 越大 → EM 风险越高
```

所以 EM 约束给出的是：**「这么多电流，金属至少要这么宽」**。

---

## 5. 基于 EM 的总 Power Stripe 金属宽度

查表得到 EM 要求的总宽度后，记为：

```
W_total_EM_M8   ← 纵向方向（M8）所有 stripe 的金属宽度之和
W_total_EM_M9   ← 横向方向（M9）所有 stripe 的金属宽度之和
```

**说明：** 这是 **一个方向上的总宽度**，不是单条 stripe 的宽度。单条宽度在 **§8** 中再定，条数在 **§9** 中再算。

---

## 6. 查 R_oe（方块电阻）—— 为 IR Drop 计算做准备

### 6.1 什么是 R_oe？

**R_oe（Sheet Resistance，方块电阻）** = 一段 **正方形** 金属（长 = 宽）的电阻。

```
        ┌──── W ────┐
        │           │  长 L = W（一个「方块」）
        │           │
        └───────────┘

R = R_oe × (L / W)

当 L = W 时，R = R_oe × 1 = R_oe
```

电流沿 stripe **长度方向** 流动时，路径上有 **N = L/W** 个方块，总电阻 **R = N × R_oe**。

### 6.2 如何从 ITF 查 R_oe？

使用 **cworst** corner 的 ITF 文件：

1. 找 **1 倍宽度的方块电阻**（单位宽度查表）
2. 查表两个维度：
   - **width = 1**（单位宽度）
   - **thickness = T**（该层金属厚度，取 ITF 定义中最接近的值）
3. 在二维查找表中读出 **R_oe**

### 6.3 本算例查表结果

| 层 | width | thickness | R_oe (Ω/□) |
|----|-------|-----------|------------|
| **M8 (My)** | 1 | ITF 中 M8 厚度 | **0.0218** |
| **M9 (Mz)** | 1 | ITF 中 M9 厚度 | **0.0191** |

> M9 的 R_oe 更小 → 同样长宽下电阻更低 → 对 IR Drop 更友好（但 EM 仍可能要求更宽）。

---

## 7. 基于 IR Drop 的总 Power Stripe 宽度

### 7.1 思路链

```
可接受压降 ΔV  →  允许的最大电阻 R_target  →  等效方块数 N  →  所需总宽度 W_total_IR
```

### 7.2 公式推导

**① 可接受电压降**

```
ΔV = 2% × V = 0.02 × 0.81 = 0.0162 V
```

**② 允许的最大电阻**

```
R_target = ΔV / I_side
         = 0.0162 V / 0.0741 A
         ≈ 0.219 Ω
```

**③ 等效方块数**

电流沿 stripe 长度 L 方向流动，stripe 总宽度为 W_total 时，每条 stripe 宽度 w，共 n 条，则 W_total = n × w。

手算常用简化：**把该方向所有 stripe 等效成一条宽度为 W_total 的导体**，长度 L 为电流最远路径：

```
R = R_oe × (L / W_total)

令 R ≤ R_target：

N_squares = R_target / R_oe
W_total_IR = L / N_squares
```

**④ 加 50% 余量**

```
W_total_IR_final = W_total_IR × 1.5
```

### 7.3 纵向 stripe（M8）手算

电流路径长度 L = **H_block = 702.9 μm**（竖直 stripe，电流沿高度方向流动）

```
N_squares = R_target / R_oe_M8
          = 0.219 / 0.0218
          ≈ 10.0

W_total_IR_M8 = 702.9 / 10.0 ≈ 70.3 μm

加 50% 余量：
W_total_IR_M8 = 70.3 × 1.5 ≈ 105.5 μm
```

### 7.4 横向 stripe（M9）手算

电流路径长度 L = **W_block = 1004.8 μm**（水平 stripe，电流沿宽度方向流动）

```
N_squares = R_target / R_oe_M9
          = 0.219 / 0.0191
          ≈ 11.5

W_total_IR_M9 = 1004.8 / 11.5 ≈ 87.4 μm

加 50% 余量：
W_total_IR_M9 = 87.4 × 1.5 ≈ 131.1 μm
```

### 7.5 EM 与 IR 取大

现在你有 **两个** 总宽度约束：

| 方向 | 层 | 基于 EM | 基于 IR Drop | **取较大值** |
|------|-----|---------|--------------|--------------|
| 纵向 | M8 | W_EM_M8（查表） | **≈ 105.5 μm** | max(两者) |
| 横向 | M9 | W_EM_M9（查表） | **≈ 131.1 μm** | max(两者) |

```
W_total = max(W_total_EM, W_total_IR)
```

**原则：** 哪个算出来大就用哪个，保证 **EM 和 IR Drop 同时满足**。若 EM 查表值更大，则以 EM 为准；反之以 IR 为准。

---

## 8. 规定每一条 Power Stripe 的宽度

总宽度 W_total 要拆成 **多条** stripe，每条宽度 W_each 需满足工艺规则。

### 8.1 经验公式

```
W_each = max(MINWIDTH, MINGWIDTH, k × PITCH)
```

| 参数 | 来源 | 含义 |
|------|------|------|
| **MINWIDTH** | Tech LEF 中 M8/M9 的 `MINWIDTH` | 该层允许的最小线宽 |
| **MINGWIDTH** | Tech LEF 中 M8/M9 的 `MINENCLOSEDAREA` 等 | 最小图形宽度约束 |
| **PITCH** | Tech LEF 中 M8/M9 的 `PITCH` | 路由 pitch（同一层 track 间距） |
| **k** | 项目经验系数 | 常见取 1~2，保证 stripe 足够宽 |

**操作步骤：**

1. 打开 **Tech LEF**，找到 M8、M9 层的 `LAYER` 定义
2. 读出 `MINWIDTH`、`PITCH`
3. 代入上式，分别得到 **W_each_M8**、**W_each_M9**

### 8.2 示例（需替换为实际 LEF 值）

假设 Tech LEF 中（**请用你项目的真实值替换**）：

| 层 | MINWIDTH | PITCH |
|----|----------|-------|
| M8 | 0.8 μm | 1.6 μm |
| M9 | 1.6 μm | 3.2 μm |

则：

```
W_each_M8 = max(0.8, 1.6) = 1.6 μm   （示例）
W_each_M9 = max(1.6, 3.2) = 3.2 μm   （示例）
```

> 实际项目中，W_each 往往由 EM/IR 反推（见下一节），经验公式给出的是 **下限**。

---

## 9. 计算 Power Stripe 的数量（向上取整）

### 9.1 公式

```
N_stripe = ⌈ W_total / W_each ⌉
```

`⌈ ⌉` 表示 **向上取整**（ceil）：stripe 条数必须是整数，且宁可多不可少。

### 9.2 本算例（沿用 §7 IR 结果，EM 查表后替换 W_total）

**纵向 M8：**

```
N_M8 = ⌈ 105.5 / W_each_M8 ⌉
```

若 W_each_M8 = 1.6 μm（示例）：

```
N_M8 = ⌈ 105.5 / 1.6 ⌉ = ⌈ 65.9 ⌉ = 66 条
```

**横向 M9：**

```
N_M9 = ⌈ 131.1 / W_each_M9 ⌉
```

若 W_each_M9 = 3.2 μm（示例）：

```
N_M9 = ⌈ 131.1 / 3.2 ⌉ = ⌈ 41.0 ⌉ = 41 条
```

### 9.3 实际宽度微调

条数取整后，可反算实际单条宽度：

```
W_each_actual = W_total / N_stripe
```

需确认 **W_each_actual ≥ MINWIDTH** 且仍满足 EM。

---

## 10. 计算 Power Stripe 之间的间距

### 10.1 纵向 stripe（沿高度，在宽度方向均匀分布）

N 条 stripe 总占宽 **N × W_each**，剩余空间均匀分给 **(N+1)** 个间隙（含左右边距）：

```
Spacing_M8 = (W_block - N_M8 × W_each_M8) / (N_M8 + 1)
```

**示例：**

```
Spacing_M8 = (1004.8 - 66 × 1.6) / (66 + 1)
           = (1004.8 - 105.6) / 67
           ≈ 13.4 μm
```

### 10.2 横向 stripe（沿宽度，在高度方向均匀分布）

```
Spacing_M9 = (H_block - N_M9 × W_each_M9) / (N_M9 + 1)
```

**示例：**

```
Spacing_M9 = (702.9 - 41 × 3.2) / (41 + 1)
           = (702.9 - 131.2) / 42
           ≈ 13.6 μm
```

### 10.3 示意图

```
W_block = 1004.8 μm
┌─── s ───║─── s ───║─── s ───║─── s ───┐
│         ║         ║         ║         │  ← 纵向 M8 stripe（竖线）
│         ║         ║         ║         │     s = Spacing_M8
│         ║         ║         ║         │
└───────────────────────────────────────┘
H_block = 702.9 μm

═══ s ═══ ═══ s ═══ ═══ s ═══           ← 横向 M9 stripe（横线）
                                          s = Spacing_M9
```

**Pitch（节距）** 有时也记为：

```
Pitch = W_each + Spacing
```

---

## 11. 完整手算流程一览

```mermaid
flowchart TD
    A["① 已知 P, V, Block 尺寸, M8/M9"] --> B["② I = P/V"]
    B --> C["③ I_side = I/2（Ring 分担）"]
    C --> D["④ EM 查表 → W_total_EM"]
    C --> E["⑥ 查 ITF → R_oe"]
    E --> F["⑦ IR: R_target=ΔV/I_side<br/>W_total_IR = L/(R_target/R_oe)×1.5"]
    D --> G["⑧ W_total = max(EM, IR)"]
    F --> G
    G --> H["⑨ W_each = max(MINWIDTH, k×PITCH)"]
    H --> I["⑩ N = ⌈W_total/W_each⌉"]
    I --> J["⑪ Spacing = (Block_dim - N×W_each)/(N+1)"]
```

---

## 12. 手算结果汇总表（本算例）

| 步骤 | M8 纵向 | M9 横向 |
|------|---------|---------|
| 总电流 I | 148.1 mA | 148.1 mA |
| 每边电流 I_side | 74.1 mA | 74.1 mA |
| R_oe | 0.0218 Ω/□ | 0.0191 Ω/□ |
| 电流路径长度 L | 702.9 μm (H) | 1004.8 μm (W) |
| W_total_IR（含 50% 余量） | **≈ 105.5 μm** | **≈ 131.1 μm** |
| W_total_EM | **第 537 页查表** | **第 537 页查表** |
| **W_total 最终** | max(EM, 105.5) | max(EM, 131.1) |
| W_each | Tech LEF 定 | Tech LEF 定 |
| N_stripe | ⌈W_total/W_each⌉ | ⌈W_total/W_each⌉ |
| Spacing | (1004.8-N×W)/ (N+1) | (702.9-N×W)/ (N+1) |

---

## 13. 与 EDA 工具的关系

手算用于 **Floorplan 阶段快速估算**，避免 power 网络过弱或过强。正式 Signoff 仍用 **RedHawk / Voltus** 等工具做 IR Drop + EM 验证。

| 阶段 | 做什么 |
|------|--------|
| **Floorplan / Powerplan** | 手算 + 工具建 Ring / Stripe / Mesh |
| **Placement / CTS 后** | 电流分布变化，需 re-run PI |
| **Signoff** | Static / Dynamic IR Drop、EM 必须过 |

详见 [27 - Power Integrity §9](./27-power-integrity-入门.md#9-在流程中的位置)。

---

## 14. 常见问题

### Q1：为什么纵向用 M8、横向用 M9？

A7 Block 规划中 **M8、M9** 为高层 power 金属，电阻小、适合承载大电流。纵向 / 横向分层可形成 **Power Mesh 网格**，降低等效电阻。见 [53 - Metal Stack §6.2](./53-metal-stack-入门.md)。

### Q2：什么时候不除以 2？

当 stripe **直接从 Pad 或上层 mesh 单点直连**，没有 ring 从相对两边分担电流时，用 **全电流 I**，不 ÷2。

### Q3：EM 和 IR 哪个更重要？

**两个都必须满足。** 手算时分别算出总宽度，**取较大值**。IR 偏「当下电压够不够」；EM 偏「长期会不会断线」。

### Q4：50% 余量可以改吗？

可以，由项目规范决定。手算阶段留余量是为了抵消：工具误差、动态电流峰值、via 电阻等未建模因素。

### Q5：算出来的 stripe 太密怎么办？

- 加宽 W_each → 条数 N 减少，但单条 EM 需复核  
- 加高层 mesh（如 M10）  
- 增加 power pad / ring 宽度  
- 降低局部 placement 密度  

---

## 15. 自测清单

- [ ] 能解释 I = P/V 及本算例 **148 mA** 的含义  
- [ ] 能说明 **÷2** 对应「top ring、两边分担」的假设  
- [ ] 知道 EM 表格在培训资料 **第 537 页**，M8=My、M9=Mz  
- [ ] 会从 ITF 用 **width=1 + thickness** 查 **R_oe**  
- [ ] 能独立完成 **R_target → N_squares → W_total_IR** 推导  
- [ ] 理解 **max(EM, IR)** 取大原则  
- [ ] 会从 Tech LEF 读 **MINWIDTH / PITCH** 定 W_each  
- [ ] 会用 **⌈W_total/W_each⌉** 算条数，并算 **Spacing**  

---

## 相关文档

| 主题 | 文档 |
|------|------|
| Floorplan / Power Mesh 概念 | [16 - Floorplan §6](./16-floorplan-入门.md#6-power-mesh--power-plan电源规划) |
| IR Drop 深入 | [46 - IR Drop 入门](./46-ir-drop-入门.md) |
| EM 概念 | [27 - Power Integrity §7](./27-power-integrity-入门.md#7-em-analysis电迁移分析) |
| A7 Metal 分层 | [53 - Metal Stack §6.2](./53-metal-stack-入门.md) |
| 方块电阻 / RC | [47 - RC 模型 §3](./47-rc-model-入门.md#3-线电阻-r) |
| VDD/VSS / Row Rail | [28 - VDD/VSS 入门](./28-vdd-vss-入门.md) |
| Cortex-A7 架构 | [23 - Cortex-A7 MPCore 架构入门](./23-cortex-a7-mpcore-架构入门.md) |

---

## 附录：公式速查卡

```
①  I          = P / V
②  I_side     = I / 2                    （Ring 两边分担；直连则 = I）
③  W_total_EM = EM 表查（第 537 页）
④  ΔV         = 2% × V
⑤  R_target   = ΔV / I_side
⑥  N          = R_target / R_oe
⑦  W_total_IR = (L / N) × 1.5            （50% 余量）
⑧  W_total    = max(W_total_EM, W_total_IR)
⑨  W_each     = max(MINWIDTH, k × PITCH) （Tech LEF）
⑩  N_stripe  = ⌈ W_total / W_each ⌉
⑪  Spacing    = (Block_dim - N × W_each) / (N + 1)
```

**符号：**

| 符号 | 含义 |
|------|------|
| L | 电流路径长度（纵向取 H_block，横向取 W_block） |
| R_oe | 方块电阻（ITF cworst 查表） |
| Block_dim |  stripe 分布方向上的 block 尺寸 |

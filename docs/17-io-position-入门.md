# 17 - IO Position 与 IO 类型入门

> 专题入门 · 约 30–45 分钟 · 配合 [16 - Floorplan 入门](./16-floorplan-入门.md) 阅读

[← Floorplan 入门](./16-floorplan-入门.md) | [返回索引](./README.md) | [下一篇：SDC 入门 →](./15-sdc-入门.md)

---

## 学习目标

- 理解 IO Position 是什么、在 Floorplan 里处于什么位置
- 能区分 Port、Pad、IO Ring、Pin Assignment 等术语
- 知道芯片上有哪些常见 IO 类型
- 理解 IO Position 对封装、内部走线、IO 时序的影响
- 能口述 IO 布局的常见原则与模式

---

## 1. 一句话定义

| 概念 | 一句话 |
|------|--------|
| **IO** | 芯片与封装/外界通信的引脚（信号 + 电源） |
| **IO Position** | 每个 pad 摆在 die **边缘**的什么位置 |
| **IO Ring** | die 最外圈专门放 pad cell 的一圈区域 |

**类比（来自 Floorplan）：**

- **Core** = 城市内部（标准单元）
- **IO Position** = 城市**出入口**在哪
- **Pin Assignment** = 给每个逻辑 port 分配具体哪个出入口

---

## 2. IO 在芯片上的位置

典型俯视图：

```
┌────────────────────────────────────────┐
│  IO IO IO IO IO IO IO IO IO IO IO IO   │  ← IO Ring（最外圈 pad）
│  IO  ┌──────────┐    ┌──────────┐  IO  │
│  IO  │  SRAM    │    │  SRAM    │  IO  │  ← Macro
│  IO  └──────────┘    └──────────┘  IO  │
│  IO  ┌────────────────────────────┐ IO │
│  IO  │      Standard Cells        │ IO │  ← Core
│  IO  └────────────────────────────┘ IO │
│  IO IO IO IO IO IO IO IO IO IO IO IO   │
└────────────────────────────────────────┘
         ↑
    每个 IO = 一个 pad cell，占 die 边缘一个物理位置
```

信号从 core 到外界的路径：

```
Core 逻辑 ──→ 内部走线 ──→ Pad Cell ──→ 封装（bond / bump）──→ 板子
                              ↑
                         IO Position 定在这里
```

---

## 3. IO Position 是什么

### 3.1 定义

**IO Position = 芯片与封装/外界通信的 pin，摆在 die 边缘的具体坐标位置。**

Floorplan 阶段就要定下来，Placement 之前或与之并行完成 **Pin Assignment**。

### 3.2 Pin Assignment 流程

```
RTL 网表 port（逻辑名）
        ↓
封装 bump / bond 位置约束
        ↓
物理 pad 坐标（IO Position）
        ↓
写进 DEF → 供 Route 和 IO timing 分析
```

### 3.3 在 Floorplan 中的顺序

IO Position 不是孤立决策，与 Die Size、Macro、Power 联动（详见 [16 §2.1](./16-floorplan-入门.md#21-四要素规划顺序与联动)）：

```
1. 估算 Die Size
2. 摆 Macro
3. 分配 IO Position  ← 本篇重点
4. 建 Power Mesh
5. 反查 Die Size（pad 太多 → 周长可能要加大）
```

---

## 4. 为什么 IO Position 重要

| 影响 | 说明 |
|------|------|
| **IO 时序** | 信号从 core 到 pad 要走一段距离，影响 **Input-to-Reg**、**Reg-to-Output** 路径 |
| **封装匹配** | 必须和 **Wire Bond** 或 **Flip Chip bump** 位置对应，摆错封装连不上 |
| **信号完整性** | DDR、PCIe 等高速口要成组、对称、等长友好 |
| **内部走线** | IO 离相关模块远 → 内部线长增加 → 拥塞、时序变差 |
| **SDC 约束** | pad 位置定了，才能合理写 `set_input_delay` / `set_output_delay` |
| **Die Size** | pad 越多，IO Ring 占边缘越多，die 周长往往要更长 |

**与 Macro 的联动：** SRAM 读口应靠近接 **DDR/总线** 的那一侧 IO，减少内部绕线。

---

## 5. IO Position 怎么规划

### 5.1 常见原则

| 原则 | 说明 |
|------|------|
| **按功能分组** | 时钟、复位、数据总线、模拟 IO 分开 |
| **靠近相关模块** | DDR 控制器旁放 DDR IO |
| **电源均匀分布** | VDD/VSS pad 沿边缘穿插，降低 IR Drop |
| **避免热点** | 高翻转 IO 不要挤在同一段边缘 |
| **Corner 放模拟** | PLL、ADC 等放角落，远离数字翻转 |

### 5.2 常见布局模式

**按边分组：**

```
        北：clk / rst
           ↓
西：JTAG ←─┼─→ 东：DDR 数据总线
           ↑
        南：GPIO
```

| 模式 | 适用场景 |
|------|----------|
| **按边分组** | 北：时钟/复位；东：DDR；南：GPIO；西：JTAG |
| **Corner 放模拟** | PLL、ADC 等模拟 IO 放角落 |
| **Byte Lane 对齐** | DDR 等宽总线按 byte 连续排列，方便等长布线 |
| **电源穿插** | 每 N 个信号 pad 插一对 VDD/VSS，避免边缘供电弱 |

---

## 6. 有哪些 IO？（分类大全）

「IO」在后端里常指不同层次的东西，需要分开理解。

### 6.1 按 RTL / 网表：Port（逻辑端口）

Verilog 顶层的 `input` / `output` / `inout`，综合后变成网表的 **port**：

```verilog
module chip_top (
  input         clk,
  input         rst_n,
  input  [31:0] gpio_in,
  output [31:0] gpio_out,
  inout  [15:0] ddr_dq    // 双向
);
```

这是**逻辑名**，还没有物理坐标。

### 6.2 按物理实现：Pad Cell

| 类型 | 作用 | 例子 |
|------|------|------|
| **信号 Pad** | 数字/模拟信号进出 die | `gpio_*`、`uart_tx`、`ddr_dq` |
| **电源 Pad** | 从封装引入 VDD/VSS | `VDD`, `VSS`, `VDDA`, `VSSA` |
| **专用 Pad** | 含 ESD、不同驱动强度等 | 库中多种 pad 类型可选 |

Pad 排在 **IO Ring**，是 die 最外圈的标准单元。

### 6.3 按功能用途（最常见问法）

| 类别 | 典型信号 | 特点 |
|------|----------|------|
| **时钟** | `clk`, `clk_ref` | 时序基准；常单独一组 |
| **复位** | `rst_n`, `por_n` | 异步；SDC 常设 false path |
| **GPIO** | `gpio[31:0]` | 通用 IO，低速灵活 |
| **存储器接口** | DDR 的 `dq`, `dqs`, `addr`, `cmd` | 高速、成组、对 IO 位置极敏感 |
| **高速串行** | PCIe、USB、MIPI、SerDes | 专用 IP + 严格 SI 规则 |
| **总线** | AXI/APB 若引出到 pad | 多 bit 并行，按宽度成组 |
| **JTAG / 调试** | `tck`, `tdi`, `tdo`, `tms` | 测试用，常固定在某一边 |
| **模拟 / 混合信号** | PLL 参考时钟、ADC/DAC | 放 corner，远离数字翻转 |
| **电源地** | `VDD`, `VSS`, 多电压域 | IO Ring 里数量最多的 pad |
| **Strap / 模式选择** | 上电采样引脚 | 决定启动模式 |

### 6.4 按时序路径类型（与 STA 的关系）

| 路径 | 方向 | 例子 |
|------|------|------|
| **Input-to-Reg** | pad → 内部 FF | 外部数据进芯片 |
| **Reg-to-Output** | FF → pad | 芯片输出给板子 |
| **Input-to-Output** | pad → 组合 → pad | 纯组合透传，少见 |

IO Position 影响 core ↔ pad 的走线长度，进而影响这些路径的 slack。详见 [13 - Data Path 入门](./13-data-path-入门.md)、[15 - SDC 入门](./15-sdc-入门.md)。

### 6.5 按封装方式

| 封装 | IO 物理形态 | 布局注意 |
|------|-------------|----------|
| **Wire Bond（打线）** | pad 在 die 边缘，金线连封装 | pad 顺序要和 bond finger 对应 |
| **Flip Chip（倒装）** | bump 在 die 表面 | bump 阵列约束 IO 区域，规划更复杂 |

---

## 7. 术语对照（别混）

| 术语 | 含义 |
|------|------|
| **Port** | RTL/网表里的逻辑引脚名 |
| **Pad / IO Cell** | 物理库里的 pad 标准单元 |
| **IO Ring** | die 最外圈放 pad 的区域 |
| **IO Position** | 每个 pad 在边缘的物理坐标 |
| **Pin Assignment** | port → pad 位置的映射 |
| **Bump** | Flip Chip 上 die 与封装的连接点 |

关系链：

```
Port（逻辑） → Pin Assignment → Pad 位置（IO Position） → 封装连线
```

---

## 8. 和后端各阶段的关系

| 阶段 | 与 IO 的关系 |
|------|--------------|
| **Floorplan** | 定 IO Position、IO Ring、Pin Assignment |
| **Placement** | core 内摆 cell；IO pad 位置一般已固定 |
| **Routing** | 连接 core ↔ pad 的 signal net |
| **STA + SDC** | `set_input_delay` / `set_output_delay` 约束 IO 时序 |
| **Signoff** | 检查 IO 路径是否满足 setup/hold |

```
Floorplan（定 IO 在哪）
    ↓
Placement（core 内摆 cell）
    ↓
Route（core ↔ pad 走线）
    ↓
STA（IO 路径时序 signoff）
```

---

## 9. 与 SDC 的关系

IO 位置定下来后，内部到 pad 的走线长度才大致可知：

```tcl
# 输入：外部数据在时钟沿后 2ns 到达 input pad
set_input_delay 2 -clock clk [all_inputs]

# 输出：外部在时钟沿后 2ns 采样 output pad
set_output_delay 2 -clock clk [all_outputs]
```

**直觉：** `set_input_delay` / `set_output_delay` 描述的是 **pad 之外** 板级时序；pad 到 core 内部的 delay 由 P&R 和 STA 量出来。

详见 [15 - SDC 入门 §5–6](./15-sdc-入门.md)。

---

## 10. 常见错误与后果

| 定错情况 | 后果 |
|----------|------|
| IO 离相关模块太远 | 内部线长爆、拥塞、IO 时序难收敛 |
| 高速总线未成组排列 | 等长布线困难、SI 变差 |
| pad 顺序与封装不匹配 | 封装无法连线，需重做 Pin Assignment |
| 电源 pad 分布不均 | 边缘 IR Drop 大、局部供电弱 |
| 模拟 IO 贴数字翻转区 | 噪声干扰、性能下降 |

---

## 11. 一句话总结

| 概念 | 一句话 |
|------|--------|
| **IO Position** | die 边缘每个 pad 的物理位置；Floorplan 核心任务之一 |
| **有哪些 IO** | 信号 pad + 电源 pad + 模拟/专用 pad |
| **为什么重要** | 影响封装、内部线长、IO 时序、SDC 是否合理 |
| **怎么摆** | 按功能分组、贴相关模块、电源穿插、高速口成组对齐 |

---

## 12. 自检清单

- [ ] 能解释 IO Position 和 IO Ring 是什么
- [ ] 能区分 Port、Pad、Pin Assignment、IO Position
- [ ] 能列举至少 5 类常见功能 IO（时钟、GPIO、DDR、JTAG、电源等）
- [ ] 能说明 IO Position 对 Input-to-Reg / Reg-to-Output 时序的影响
- [ ] 知道 Wire Bond 与 Flip Chip 对 IO 布局的不同约束
- [ ] 能口述 IO 布局的常见原则（分组、贴模块、电源穿插）
- [ ] 知道 IO Position 与 SDC 中 input/output delay 的关系

---

## 13. 推荐学习顺序

```
04 后端流程（Floorplan 在流程中的位置）
         ↓
12 P&R 入门（四步鸟瞰）
         ↓
16 Floorplan 入门（Die / Macro / Power 全貌）
         ↓
17 本篇（IO Position 专题）  ← 你在这里
         ↓
15 SDC 入门（IO delay 约束）
         ↓
13 Data Path 入门（Input-to-Reg / Reg-to-Output）
```

---

## 14. 延伸阅读

| 资源 | 说明 |
|------|------|
| [16 - Floorplan 入门 §4](./16-floorplan-入门.md#4-io-positionio-引脚位置) | IO Position 在 Floorplan 全文中的位置 |
| [12 - P&R 入门](./12-pnr-入门.md) | Floorplan → Placement → CTS → Route |
| [15 - SDC 入门](./15-sdc-入门.md) | `set_input_delay` / `set_output_delay` |
| [13 - Data Path 入门](./13-data-path-入门.md) | Input-to-Reg、Reg-to-Output 路径 |
| 04 - 后端流程与签核 | 全流程与 Signoff |
| [07 - 面试基础题](./07-interview-questions.md) | Floorplan / IO 相关面试题 |

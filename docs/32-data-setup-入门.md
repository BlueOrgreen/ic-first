# 32 - Data Setup 入门（物理设计数据准备）

> 专题入门 · 约 30–45 分钟 · 配合 [31 - 后端关键文件](./31-backend-file-formats-入门.md) 与 [12 - P&R 入门](./12-pnr-入门.md) 阅读

[← IC 后端术语速查](./51-backend-glossary-入门.md) | [返回索引](./README.md) | [下一篇：DRC Rule Deck 入门 →](./33-drc-rule-deck-入门.md)

---

## 学习目标

- 理解物理设计（P&R）启动前需要哪些输入数据（Data Setup）
- 掌握五大输入：Netlist、Physical lib、Timing lib、Technology file、SDC
- 理解逻辑网表到物理单元（IO / Std cell / Macro）的映射关系
- 知道 Technology file 与 QRC/StarRC 提取的关系
- 能口述「进 ICC2/Innovus 前要准备哪些文件」

---

## 1. 原图（Data Setup 课件）

![Data Setup 课件：物理设计五大输入与逻辑到物理映射](./assets/data-setup-slide.png)

> 图源：Coachip 培训课件。核心：**物理设计开始前，要把逻辑描述和工艺物理数据全部准备好**。

---

## 2. 图片内容解读

### 2.1 标题与目标

课件标题 **Data Setup**，描述的是 **物理设计（后端 P&R）的数据准备阶段**——在打开 ICC2/Innovus 跑 Floorplan 之前，必须备齐所有输入。

### 2.2 五大输入（左侧列表）

| # | 英文 | 中文 | 典型文件 | 一句话 |
|---|------|------|----------|--------|
| 1 | **Netlist** | 网表 | `.v` | 电路怎么连（逻辑） |
| 2 | **Physical library** | 物理库 | **LEF** | 单元长什么样（尺寸、引脚） |
| 3 | **Timing library** | 时序库 | **.lib / .db** | 单元有多快、多耗电 |
| 4 | **Technology file** | 工艺文件 | **tf / itf / qrc tech** | 金属层规则、RC 参数 |
| 5 | **SDC (constraints)** | 时序约束 | `.sdc` | 时钟多快、IO 时序要求 |

### 2.3 右侧：逻辑 → 物理映射

```mermaid
flowchart LR
    subgraph logical["逻辑视图（网表）"]
        AND["AND 门"]
        OR["OR 门"]
        INV["INV"]
        DFF["DFF"]
    end

    subgraph physical["物理单元"]
        IO["I/O Pad<br/>黄色"]
        STD["Std Cell<br/>绿色标准单元"]
        MACRO["Macro<br/>PLL / RAM / IP"]
    end

    subgraph layout["版图细节"]
        METAL["金属层 M1/M2…<br/>Via 过孔"]
    end

    logical -->|"Implementation<br/>P&R"| physical
    STD --> METAL
```

| 物理类别 | 图中颜色 | 是什么 | 来源 |
|----------|----------|--------|------|
| **I/O** | 黄色方块 | 芯片与封装/外界的接口 Pad | IO LEF + 网表端口 |
| **Std cell** | 绿色矩形（宽窄不一） | AND、OR、DFF 等标准逻辑单元 | 综合网表 + 标准单元 LEF |
| **Macro** | 棕色大块 | PLL、SRAM、模拟/数字 IP | Macro LEF + 网表实例 |

图中箭头从绿色 Std cell 指向顶部**放大版图**，说明：每个小矩形标准单元，展开后是复杂的金属层 + Via 结构。

---

## 3. Data Setup 是什么？

**Data Setup** = 物理设计开始前的**数据装载与校验**，确保 P&R 工具有足够信息把**逻辑网表**变成**可制造的版图**。

```
综合完成
    ↓
Data Setup（备齐 5 类输入 + 检查一致性）
    ↓
Design Import → Floorplan → Place → CTS → Route
```

**类比：** 装修前先把「设计图纸（网表）」「建材规格（LEF）」「材料性能表（.lib）」「施工规范（Tech file）」「工期要求（SDC）」全部备齐。

---

## 4. 五大输入详解

### 4.1 Netlist（网表）

| 项目 | 说明 |
|------|------|
| **是什么** | 综合后的门级网表，描述实例和连接 |
| **格式** | Verilog `.v`（最常见） |
| **内容** | `NAND2_X1 U1 (...)`、`DFF_X1 reg_a (...)` 等 |
| **特点** | 有逻辑、无坐标 |

图中左下角 schematic（AND、OR、INV、DFF）就是网表的图形化表示。

详见 [31 - 后端关键文件 §3](./31-backend-file-formats-入门.md#3-netlist网表)。

---

### 4.2 Physical library（物理库 → LEF）

| 项目 | 说明 |
|------|------|
| **是什么** | 标准单元和 Macro 的物理抽象 |
| **格式** | **LEF**（Library Exchange Format） |
| **内容** | 单元宽高、pin 位置、金属 obstruction、row 高度 |
| **谁提供** | 工艺厂 / IP 厂商 |

图中绿色 Std cell、棕色 Macro、黄色 I/O 的**外形尺寸**都来自 LEF。

```
没有 LEF → P&R 不知道单元多大、引脚在哪 → 无法摆放
```

通常分：
- **Technology LEF（tech LEF）**：row、site、via 定义
- **Cell LEF（std cell LEF）**：标准单元
- **Macro LEF**：SRAM、PLL 等大块 IP

详见 [31 - 后端关键文件 §4](./31-backend-file-formats-入门.md#4-lef-与-def)、[16 - Floorplan](./16-floorplan-入门.md)。

---

### 4.3 Timing library（时序库 → .lib / .db）

| 项目 | 说明 |
|------|------|
| **是什么** | 单元在不同条件下的 delay、power、slew 模型 |
| **格式** | **.lib**（Liberty 文本）、**.db**（二进制） |
| **内容** | cell_rise/fall、setup/hold、leakage、area |
| **谁提供** | 工艺厂（按 corner 提供多套） |

P&R 优化时序时需要读 .lib 估算 cell delay；STA 也依赖同一套库。

| 库变体 | 说明 |
|--------|------|
| **HVT / RVT / LVT** | 不同阈值电压，速度 vs 漏电权衡 |
| **X1 / X2 / X4** | 不同驱动强度 |

详见 [notes/Liberty 库](./notes/01-lib-library-guide.md)、[18 - Cell Delay](./18-cell-delay-slew-load-入门.md)。

---

### 4.4 Technology file（工艺文件）

| 项目 | 说明 |
|------|------|
| **是什么** | 制造工艺的几何和电气参数定义 |
| **常见格式** | **TF**（Technology File）、**ITF**（Interconnect Tech File）、**QRC tech** |
| **内容** | 金属层厚度/宽度/间距、Via 规则、RC 单位长度参数 |
| **谁提供** | Foundry |

#### 工艺文件管什么？

| 内容 | 用途 |
|------|------|
| **Layer 定义** | M1/M2/M3… 各层属性 |
| **Design rules** | 最小线宽、间距（DRC 规则来源） |
| **RC 参数** | 每微米电阻/电容 → **QRC/StarRC 提取** |
| **Via 规则** | 层间连接规则 |

图中顶部放大版图（红蓝金属线、小方块 Via）的制造规则，都来自 Technology file。

```
Technology file  →  DRC 规则 + RC 提取参数
                        ↓
              StarRC / QRC  →  SPEF  →  PrimeTime STA
```

详见 [21 - StarRC 入门](./21-starrc-入门.md)、[33 - DRC Rule Deck 入门](./33-drc-rule-deck-入门.md)、[25 - Physical Verification](./25-physical-verification-入门.md)。

---

### 4.5 SDC（Synopsys Design Constraints）

| 项目 | 说明 |
|------|------|
| **是什么** | 时序约束文件 |
| **格式** | `.sdc`（Tcl 语法） |
| **内容** | 时钟周期、IO delay、false path、多周期路径等 |
| **谁编写** | 前端/后端工程师 |

```tcl
create_clock -name clk -period 10 [get_ports clk]
set_input_delay  2 -clock clk [all_inputs]
set_output_delay 2 -clock clk [all_outputs]
```

没有 SDC → P&R 不知道目标频率 → 无法做 timing-driven placement/route。

详见 [15 - SDC 入门](./15-sdc-入门.md)。

---

## 5. 逻辑到物理：三类物理单元

图中右侧把芯片上的物理实体分为三类，这是 Floorplan 的核心对象：

### 5.1 I/O（Pad）

| 项目 | 说明 |
|------|------|
| **作用** | 芯片与封装/PCB 的电气接口 |
| **包含** | 信号 Pad、电源 Pad（VDD/VSS） |
| **规划** | IO Ring、pin assignment |

详见 [17 - IO Position 入门](./17-io-position-入门.md)、[28 - VDD 与 VSS](./28-vdd-vss-入门.md)。

### 5.2 Std Cell（标准单元）

| 项目 | 说明 |
|------|------|
| **作用** | 实现网表中的逻辑门和 FF |
| **特点** | 固定高度、可变宽度，摆在 Row 里 |
| **例子** | INV、NAND2、DFF、BUF、ICG |
| **来源** | 综合映射 + 标准单元 LEF |

网表里的 `AND`、`OR`、`DFF` 最终都变成绿色方块 Std cell。

详见 [12 - P&R §2.1](./12-pnr-入门.md#21-标准单元standard-cell)。

### 5.3 Macro（宏单元）

| 项目 | 说明 |
|------|------|
| **作用** | 预设计好的大块 IP |
| **例子** | **PLL**（时钟）、**RAM/SRAM**（存储）、其他 **IP** |
| **特点** | 面积大、形状固定、Floorplan 需先摆放 |
| **来源** | Macro LEF + 网表中的 macro 实例 |

Macro 在 Floorplan 阶段就要定位置，Std cell 填在 macro 之间的空隙。

详见 [16 - Floorplan §4 Macro](./16-floorplan-入门.md#4-macro-placement宏块摆放)、[23 - Cortex-A7](./23-cortex-a7-mpcore-架构入门.md)（L2 SRAM 等 macro 案例）。

---

## 6. 从逻辑版图到物理版图

图中顶部放大图展示了**单个标准单元内部**：

```
┌─────────────────────────┐
│  M2 横线（蓝色）         │
│  M1 竖线（红色）         │
│  ■ Via（层间连接）       │
│  有源区 / 栅极 / 电源轨  │
└─────────────────────────┘
```

| 元素 | 含义 |
|------|------|
| **金属层（红/蓝线）** | 不同层的连线（M1 局部、M2+ 较长距离） |
| **Via（小方块）** | 连接上下金属层 |
| **LEF 抽象** | P&R 只看到外框 + pin 位置，不看内部细节 |
| **GDS** | 最终制造用的完整几何，包含所有内部结构 |

**关键直觉：** P&R 用 LEF 抽象摆单元；制造用 GDS 全细节。

详见 [26 - GDS 入门](./26-gds-入门.md)。

---

## 7. Data Setup 检查清单

进 P&R 前，后端工程师通常要确认：

| 检查项 | 内容 |
|--------|------|
| **网表完整** | 综合后 netlist 无 unresolved reference |
| **LEF 匹配** | 网表中每个 cell 在 LEF 里都有对应 footprint |
| **Lib 匹配** | .lib 中的 cell 与网表/LEF 一致（含 HVT/RVT/LVT） |
| **SDC 完整** | 所有时钟已 `create_clock`，IO delay 已约束 |
| **Tech file 正确** | 与 foundry 工艺节点匹配 |
| **Macro LEF** | 所有 SRAM/PLL/IP 的 LEF 已加载 |
| **Corner 一致** | .lib corner 与后续 STA signoff 策略一致 |

```
常见错误：
  网表用 LVT NAND2，LEF 只有 RVT  →  import 失败
  SDC 漏定义时钟                →  该域不查时序
  Macro LEF 缺失                →  floorplan 无法摆 SRAM
```

---

## 8. 五大输入与后续产出

```mermaid
flowchart TB
    subgraph inputs["Data Setup 输入"]
        NET["Netlist .v"]
        LEF["Physical lib LEF"]
        LIB["Timing lib .lib"]
        TECH["Technology file"]
        SDC["SDC .sdc"]
    end

    subgraph pnr["P&R"]
        IMP["Design Import"]
        FP["Floorplan"]
        PL["Place"]
        CTS["CTS"]
        RT["Route"]
    end

    subgraph outputs["产出"]
        DEF["DEF"]
        GDS["GDS"]
        SPEF["SPEF（经 StarRC）"]
    end

    inputs --> IMP --> FP --> PL --> CTS --> RT
    RT --> DEF & GDS
    DEF --> SPEF
```

| 输入 | 产出 | 后续用途 |
|------|------|----------|
| 五大输入 | **DEF** | PV、PI、提取 |
| 五大输入 | **GDS** | 流片、Calibre |
| DEF + Tech | **SPEF** | PrimeTime STA |

---

## 9. 与已有专题的映射

| 图片概念 | 对应笔记 |
|----------|----------|
| Netlist | [31 §3](./31-backend-file-formats-入门.md#3-netlist网表) |
| Physical lib (LEF) | [31 §4](./31-backend-file-formats-入门.md#4-lef-与-def) |
| Timing lib (.lib) | [notes/Liberty 库](./notes/01-lib-library-guide.md) |
| Technology file | [21-StarRC](./21-starrc-入门.md)、[25-PV](./25-physical-verification-入门.md) |
| SDC | [15-SDC](./15-sdc-入门.md) |
| Std cell | [12-P&R](./12-pnr-入门.md) |
| Macro | [16-Floorplan](./16-floorplan-入门.md) |
| I/O | [17-IO Position](./17-io-position-入门.md) |
| HVT/RVT/LVT | [notes/Liberty §3.3](./notes/01-lib-library-guide.md) |

---

## 10. 面试速答

**Q：进 P&R 前要准备哪些文件？**

> 网表、LEF（物理库）、.lib（时序库）、Technology file（工艺文件）、SDC（时序约束），合称 Data Setup 五大输入。

**Q：Physical library 和 Timing library 区别？**

> Physical library（LEF）管单元尺寸和引脚位置，给 P&R 摆放用；Timing library（.lib）管 delay 和功耗，给时序优化和 STA 用。

**Q：Technology file 是干什么的？**

> 定义制造工艺：金属层参数、设计规则、RC 单位参数。DRC 规则和 StarRC/QRC 提取都依赖它。

**Q：网表里的 DFF 在物理上是什么？**

> 映射成一个标准单元（Std cell）实例，来自综合工具选用库中的 DFF_X1 等，按 LEF 尺寸摆在 row 上。

**Q：Macro 和 Std cell 有什么区别？**

> Std cell 小而多，自动 placement；Macro（SRAM/PLL/IP）大而固定，Floorplan 阶段手工或脚本预先摆放。

---

## 11. 自检清单

- [ ] 能列出 Data Setup 五大输入及对应文件格式
- [ ] 能区分 Physical lib（LEF）与 Timing lib（.lib）
- [ ] 能解释 Technology file 与 RC 提取的关系
- [ ] 能说出 I/O、Std cell、Macro 三类物理单元
- [ ] 能描述逻辑网表到物理单元的映射过程
- [ ] 知道 Data Setup 在 P&R 流程中的位置（Design Import 之前）

---

## 12. 延伸阅读

| 资源 | 说明 |
|------|------|
| [31 - 后端关键文件与工具入门](./31-backend-file-formats-入门.md) | 文件格式全景 |
| [36 - 标准单元库入门](./36-standard-cell-library-入门.md) | 组合/时序单元、LEF 与 .lib 来源 |
| [12 - P&R 入门 §3](./12-pnr-入门.md#3-pr-的三个原材料) | 网表、LEF、SDC 三原材料 |
| 04 - 后端流程 §1.2 | Design Import 阶段 |
| [16 - Floorplan 入门](./16-floorplan-入门.md) | Macro/IO 规划 |
| [38 - Port、Terminal、Pin 入门](./38-port-terminal-pin-入门.md) | 逻辑 port 与物理 terminal、cell pin |
| [30 - RTL2GDS 流程与工具](./30-rtl2gds-flow-and-tools-入门.md) | 全流程工具链 |

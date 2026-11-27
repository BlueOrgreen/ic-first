# 51 - IC 后端基本概念与专业术语速查

> 术语速查 · 约 60–90 分钟 · 配合 [31 - 后端关键文件](./31-backend-file-formats-入门.md)、04 - 后端流程 阅读

[← 后端关键文件与工具入门](./31-backend-file-formats-入门.md) | [返回索引](./README.md) | [下一篇：Data Setup 入门 →](./32-data-setup-入门.md)

---

## 学习目标

- 建立 IC 数字后端常用术语的全景地图
- 能快速查阅 Netlist、SDC、LEF/DEF、Floorplan、时序分析等核心概念
- 理解 Physical Cell、Congestion、PVT/OCV/CRPR 等面试高频词
- 知道各术语与专题文档的对应关系，便于深挖

---

## 目录

1. [设计文件与交换格式](#1-设计文件与交换格式)
2. [物理设计基础：Site、Row、Track](#2-物理设计基础site-row-track)
3. [芯片区域与 IO](#3-芯片区域与-io)
4. [电源网络](#4-电源网络)
5. [单元类型与 Physical Cell](#5-单元类型与-physical-cell)
6. [Floorplan 与物理约束](#6-floorplan-与物理约束)
7. [绕线与 Congestion](#7-绕线与-congestion)
8. [DEF 文件字段速查](#8-def-文件字段速查)
9. [版图层次与视图](#9-版图层次与视图)
10. [延迟与时序分析基础](#10-延迟与时序分析基础)
11. [PVT、OCV 与 Signoff 指标](#11-pvtocv-与-signoff-指标)
12. [Timing Path 与时钟概念](#12-timing-path-与时钟概念)
13. [Setup / Hold 详解](#13-setup--hold-详解)
14. [CDC 与低功耗](#14-cdc-与低功耗)
15. [DFT、可靠性与其他术语](#15-dft可靠性与其他术语)

---

## 1. 设计文件与交换格式

| 术语 | 全称 / 说明 |
|------|-------------|
| **Netlist** | 逻辑电路网表。体现设计的逻辑连接关系，以 Verilog 语法呈现。详见 [31 - 后端关键文件 §3](./31-backend-file-formats-入门.md#3-netlist网表) |
| **SDC** | Synopsys Design Constraints Format。基于 Tcl 的约束格式，用于指定 Timing、Power、Area，**最关键的是时序约束**。应用于综合、P&R、STA，也用于 CDC check。现已成为业界标准，各 EDA 工具普遍兼容。详见 [15 - SDC 入门](./15-sdc-入门.md) |
| **Lib** | Liberty Interchange Format。描述工艺库中 cell 的时序和功耗信息 |
| **LEF** | Library Exchange Format。描述 std cell 的物理信息：形状、尺寸、pin 位置及金属层、不可布线区域 OBS 等。告诉工具 cell 长什么样、pin 在哪、内部走线禁区 |
| **DEF** | Design Exchange Format（Cadence 开发）。描述电路物理设计信息，含连接关系、布局布线后 cell 与互连线的具体物理信息。**一句话：DEF 体现设计全貌** |
| **SDF** | Standard Delay Format。标准延时文件，用于反标回前端仿真工具做后仿 |
| **SPEF** | Standard Parasitic Exchange Format。标准寄生交换格式，EDA 工具间传递互连线寄生参数的标准媒介 |
| **GDS** | Graphic Data System（GDSII）。设计的版图文件，业界标准格式。详见 [26 - GDS 入门](./26-gds-入门.md) |
| **OASIS** | Open Artwork System Interchange Standard。GDS 的下一代替代格式，文件更小、传输更便捷 |
| **RSF** | Run-Set-File。物理规则描述文件，用于 GDS 版图检查。常用 Calibre 的 SVRF / TVF 语法 |
| **ITF** | Interconnect Technology Format。RC 寄生模型文件，用来计算互连线 RC |
| **CPF** | Common Power Format。低功耗设计文件，描述 power domain、voltage domain 及低功耗场景 |
| **UPF** | Unified Power Format。低功耗约束文件，功能与 CPF 类似 |

### DEF 常用写出命令

| 场景 | 命令 |
|------|------|
| Floorplan（macro、IO、可选 powerplan） | `defOut -floorplan -allLayers floorplan.def` |
| 带绕线的完整信息 | `defOut -floorplan -allLayers -routing design.def` |
| 选中对象（如某条 net 重走线） | `defOut -selected -routing special_net.def` |

DEF 包含：模块形状与面积、ROW/Track/GCELL 定义、Macro 与 std cell 位置、pin/net 逻辑连接、Layer/cut 物理连接、SPECIAL NET 电源网络、Blockage 等。

---

## 2. 物理设计基础：Site、Row、Track

### Tech File / Tech LEF

精简版物理设计规则，指导工具按 design rule 完成布线。规则来自 foundry 代工厂，如 metal 间距、最小线宽等。

| 工具 | 格式 |
|------|------|
| ICC / ICC2 | Tech File（.tf） |
| Encounter / Innovus | Tech LEF |

二者描述信息本质相同；Tech LEF 额外含天线效应规则、cell spacing rule 等。

### Site

最基本的布局单元，通常对应最小 standard cell 的尺寸，定义在 LEF 中：

```text
SITE tsm3site
  SYMMETRY y ;
  CLASS core ;
  SIZE 0.660 BY 5.040 ;
END tsm3site
```

- `SIZE`：横向长度 × 高度
- 后续 standard cell 引用该 site；**cell 横向宽度必须是 site 宽度的整数倍**

示例：`INVXL` 宽 1.32 = 基本 site 0.66 的 2 倍。

### Row

由 N 个 site 横向排列组成的一「排」，是 std cell 摆放的基础轨道。详见 [37 - Row 与 Site 入门](./37-row-site-入门.md)。

### Routing Track

金属走线通道。工艺库指定每层 metal 的 track 及优先走线方向（如 M2 优先水平）。给定设计面积下，每层绕线资源（track 数）是固定的。

### Tluplus & QRC

Foundry 分别提供给 Synopsys、Cadence PR 工具，用于估算设计中 R 和 C，从而计算互连线 delay。二者内容本质等效，均为二进制文件。

| 要点 | 说明 |
|------|------|
| 内容 | 每层 metal 单位长度的 R 和 C |
| 层次匹配 | layer 名须与 tech LEF、ITF 一致 |
| 精度 | QRC 比 captable 更准确；无 QRC 可用 captable 替代 |
| MMMC | 须加载对应 Tluplus/QRC，否则无法估算互连 delay |

---

## 3. 芯片区域与 IO

| 术语 | 说明 |
|------|------|
| **Die Area（Die Box）** | Die = Chip。芯片的大小或芯片区域 |
| **Core Area（Core Box）** | 标准单元摆放区域（core 逻辑区） |
| **Pad** | 加在 IO Cell 上的 PAD 头；封装通过 PAD 连线，将 IO Pin 拉到封装和 PCB，可在外部观测信号 |
| **IO Pin / Port** | 芯片级叫 IO Pin（即 PAD pin）；模块级叫 IO port。详见 [38 - Port/Terminal/Pin](./38-port-terminal-pin-入门.md) |
| **IO Cell** | 摆放在芯片四周的 cell，含 core 电压逻辑与 IO 电压逻辑（pre-driver + post-driver）。pre-driver 与芯片 core 逻辑交互 |

---

## 4. 电源网络

| 术语 | 说明 |
|------|------|
| **Power Ring** | 电源环。从 Power IO Cell 向 core 区域（std cell、memory、IP）供电的过渡环 |
| **Power Stripe** | 电源条带。由一段段 Metal 按一定间距组成 |
| **Power Mesh** | Core 区域电源网络。垂直与水平 Power Stripe 交叉打孔，形成横纵交错网格 |
| **Power Rail / Follow Pin** | 电源轨道。std cell 摆到 row 上后，PG pin 与 Power Rail 贴合；通过 **sroute** 实现 |
| **IR Drop** | 电压降（I×R）。电源网络中的压降。详见 [46 - IR Drop 入门](./46-ir-drop-入门.md) |

---

## 5. 单元类型与 Physical Cell

| 术语 | 说明 |
|------|------|
| **Macro / Block** | 由逻辑与物理组成的封装单元，可复用。含 Memory、第三方 IP、自研子模块。Innovus 中 Macro 与 Block 同义 |
| **Std Cell** | Standard Cell 标准单元。foundry library 中的基本功能 cell（BUF、INVERTER 等）。功能简单、面积小、设计周期短 |
| **Physical Cell（Physical Only Cell）** | 无逻辑功能的 cell |

### Physical Cell 子类

| 类型 | 作用 |
|------|------|
| **ENDCAP Cell** | Boundary cell。放 macro 两端、row 两端、std cell core 上下边界。28 nm 及以下需保证栅/氧化层一致性，相当于 dummy 管子，保证两端环境一致 |
| **Tap Cell** | 防止 latch-up。提供阱连接和衬底连接。早期 std cell 自带 tap 导致面积大；现代 std cell 不带 tap，需单独插 tapcell |
| **DECAP Cell** | 去耦电容。VDD 与 GND 之间的电容 C。逻辑汲取大电流时提供额外电荷；不汲取电流时被充至最大。带 metal 层，**建议 routing 全部结束后再加**，之后再加不带 metal 的普通 filler |
| **Filler Cell** | 填充 row 空隙的 cell（用户内容中 implied） |

---

## 6. Floorplan 与物理约束

| 术语 | 说明 |
|------|------|
| **Floorplan** | 后端版图布局规划：定义芯片尺寸、Macro 摆放、IO Port 摆放。详见 [16 - Floorplan 入门](./16-floorplan-入门.md) |
| **Powerplan** | 电源网络规划。确保所有 cell/device 获电且供电充足 |
| **CMP** | Concurrent Macro and std Placement。Innovus mixed placer，可同时自动摆放 macro 和 std cell |

### Placement Blockage

引导 placement 的物理约束，分三种：

| 类型 | 行为 |
|------|------|
| **Hard** | 所在位置不能摆任何 std cell |
| **Soft** | 只能摆 buffer 和 inverter |
| **Partial** | 可摆任意 cell，但工具按设定比例控制 density，缓解绕线 congestion |

### Halo vs Blockage

**Halo** 与 hard placement blockage 功效一致；给 memory 加 Halo 时，memory 移动 Halo 随之移动。Blockage 无此特性。

### Routing Blockage

引导 routing 的物理约束，控制工具绕线路径。

---

## 7. 绕线与 Congestion

| 术语 | 说明 |
|------|------|
| **Gcell（GRC）** | Global Routing Cell。工具将设计拆成多个 Gcell，基于每格绕线资源与需求估算是否绕通，用于 Congestion 估算 |
| **GR（Global Route）** | 全局绕线。分 Early GR（placement/CTS 等阶段的虚拟绕线）和正式 GR |
| **Congestion** | 拥塞。表征设计是否可绕通。较大 congestion 意味着绕线大概率绕不通 |
| **Overflow** | `Overflow = Demand − Capacity`。分垂直/水平方向。**一般 Overflow 在 1.5% 内大概率可绕通** |
| **HotSpot** | Congestion 热点，用面积表示分数。分数越高表示该位置 congestion 点越聚集。工具报最差 5 个 hotspot；**若 5 点 hotspot 值均 < 150**，认为无非常聚集的 congestion，此时 overflow > 2% 仍有机会绕通 |

绕线分 **Global Route**（以 gcell 为参考网格，产生 congestion map）和 **Detail Route**（详细绕线）。

---

## 8. DEF 文件字段速查

### ROW

```text
ROW rowName siteName origX origY siteOrient [DO numX BY numY STEP stepX stepY]
```

| 字段 | 含义 |
|------|------|
| `rowName` | Row 名字 |
| `siteName` | 对应 LEF site |
| `origX origY` | 第一个 site 位置 |
| `DO numX BY numY` | 重复创建 site，其中一个必须为 1（numY=1 则 row 为水平方向） |
| `STEP stepX stepY` | x/y 方向 spacing |

每种 row 在 tech LEF 中已定义好。Floorplan 阶段须 create 不同 row，工具才能将对应 cell 类型摆到正确 row 上（如 2× 高度 MTCMOS 须摆到 `bcore` row，否则 placement 报错）。

### TRACK

```text
TRACKS X|Y start DO numTracks STEP space LAYER layerName
```

| 字段 | 含义 |
|------|------|
| `X\|Y` | 第一个 track 方向（X=纵向，Y=横向） |
| `numTracks` | track 数目 |
| `STEP` | 相邻 track 距离 |
| `LAYER` | 指定金属层 |

### GCELLGRID

```text
GCELLGRID X|Y start DO numColumns+1 | numRows+1 STEP space
```

指定 Gcell 网格方向、格点数与间距。

### 其他 DEF 对象

| 对象 | 说明 |
|------|------|
| **VIA** | 通孔，连接相邻两层 metal（如 VIA56 涉及 M5、VIA5、M6） |
| **NDR Rule** | Non-Default Routing Rule。非默认绕线规则，常用于 clock（如 w2s2 = 2× 线宽 2× 间距） |
| **COMPONENT** | Cell 实例及位置 |
| **PINS** | IO pin 定义 |
| **Blockage** | 摆放/绕线阻挡 |
| **SPECIAL NET** | 电源网络等特殊 net |
| **Net** | 普通信号 net 及走线 |

---

## 9. 版图层次与视图

| 术语 | 说明 |
|------|------|
| **Base Layer（FEOL）** | 前道层，类似「地基」。含 OD（有源区）、POLY、CO、NPLUS/PLUS 等。任何有逻辑功能的地基即 Base layer |
| **Metal Layer（BEOL）** | 后道层。Metal 层及层间通孔 |
| **LEF / FRAM View** | 标准单元的物理抽象视图（形状、pin、OBS） |
| **GDS View** | 设计全貌，含组成逻辑单元的一切 device。每个管子都有 Base layer 和 Metal layer |
| **OD** | Oxide 氧化层，或指有源区。属于 Base Layer，需 tape-out 流片 |
| **RDL** | Redistribution layer。Top metal 之上的铝垫层，用于 flip chip bump / wire bonding。详见 [53 - Metal Stack 入门](./53-metal-stack-入门.md) |

---

## 10. 延迟与时序分析基础

### Transition（Slew）

信号转换时间：电压从 10% VDD 到 90% VDD（或 20%→80%，取决于 lib 定义）。

```text
slew_lower_threshold_pct_fall : 10.0;
slew_upper_threshold_pct_fall : 90.0;
slew_lower_threshold_pct_rise : 10.0;
slew_upper_threshold_pct_rise : 90.0;
```

Transition 过长 → 单元内部慢 → delay 大。阈值 **10%→90% Vdd** 由 `.lib` 头部 `slew_*_threshold_pct_*` 定义，详见 [48 - PVT §7.2.1](./48-pvt-入门.md#721-课件图library-smic13_tt-头部逐行解读)。

```tcl
set_max_transition 0.1 -clock_path [all_clocks]
```

### Cell Delay

逻辑单元传播延时：输入到达 50% 到输出到达 50% 的时间差。

| 影响因素 | 关系 |
|----------|------|
| **Input transition** | transition 越小（fast slew）→ cell delay 越小 |
| **Output load** | 负载越大 → 充电时间越长 → cell delay 越大 |

有时为 balance delay，可通过加 dummy net 增大 load。

### Net Delay

互连线延时。走线越长 delay 越大。PR 工具布线后 database 需 StarRC 提取 RC，以 SPEF 输出；PrimeTime 读 SPEF 计算 delay。详见 [47 - RC 模型入门](./47-rc-model-入门.md)。

### Delay Cell

延迟单元，常用于 data path 修 hold。相比 buffer 可增加更多 delay，但驱动弱，不宜推大 load；delay 随 PVT/OCV 波动大，process variation 偏差大，可能导致 signoff 与实测不一致。

---

## 11. PVT、OCV 与 Signoff 指标

### PVT（Process, Voltage, Temperature）

| Corner | 含义 |
|--------|------|
| **TT** | Typical NFET & Typical PFET（中心） |
| **SS** | Slow NFET & Slow PFET（左下，最慢） |
| **FF** | Fast NFET & Fast PFET（右上，最快） |
| **FS / SF** | Fast-Slow / Slow-Fast 组合 |

5-corner model：TT、FF、SS、FS、SF，覆盖约 ±3σ（99.73%）。

### 常用 STA 分析条件

| 缩写 | 含义 |
|------|------|
| **WCS** | Worst Case Slow：slow process, high temp, lowest voltage |
| **TYP** | Typical process, nominal temp, nominal voltage |
| **BCF** | Best Case Fast：fast process, lowest temp, high voltage |
| **WCL** | Worst Case @ Cold：slow process, lowest temp, lowest voltage |

### OCV / CRPR

| 术语 | 说明 |
|------|------|
| **OCV** | On-Chip Variation。通过 timing derate 预留 margin。详见 [49 - OCV 入门](./49-ocv-入门.md) |
| **CRPR / CPPR** | Clock Reconvergence Pessimism Removal / Common Path Pessimism Removal。剔除 common clock path 上因 derate 产生的悲观。S 家叫 CRPR，C 家叫 CPPR，概念相同。详见 [50 - CRPR 入门](./50-crpr-入门.md) |

**Common clock path**：launch clock path 与 capture clock path 从同一时钟源出发，在 **common point** 分道扬镳前的共享段。

Setup 分析中，launch path 设 late derate（>1），capture path 设 early derate（<1），导致同一段 common path 被算两次不同 delay；CRPR/CPPR 剔除该差值。

### Signoff 指标

| 术语 | 说明 |
|------|------|
| **WNS** | Worst Negative Slack。最差 slack，表征芯片最差性能 |
| **TNS** | Total Negative Slack。所有负 slack 之和，表征整体性能范围 |
| **MMMC** | Multi-Mode Multi-Corner。多工作模式多工艺角组合 timing check |

---

## 12. Timing Path 与时钟概念

### 四种基本 Timing Path

无论设计多复杂，STA 只拆成四种 path：

| Path | 起点 → 终点 | 名称 |
|------|-------------|------|
| **PATH1** | Input port → 寄存器 D | in2reg |
| **PATH2** | 寄存器 CLK → 寄存器 D | reg2reg（内部路径） |
| **PATH3** | 寄存器 CLK → Output port | reg2out |
| **PATH4** | Input port → Output port | in2out（feedthrough） |

详见 [41 - STA Timing Paths 入门](./41-sta-timing-paths-入门.md)。

### StartPoint / EndPoint

| | 有效点 |
|---|--------|
| **StartPoint** | 寄存器/macro 的时钟 pin；输入 port |
| **EndPoint** | 寄存器/macro 的数据输入端；输出 port |

### Clock Path vs Data Path

| 术语 | 范围 |
|------|------|
| **Clock Path** | 从时钟定义端口到寄存器（macro/IP）时钟端的路径，即时钟树 |
| **Data Path** | 除 clock path 外的一切，含组合逻辑 |

### Launch / Capture

| 术语 | 说明 |
|------|------|
| **Launch Flop** | 发送数据的寄存器（相对某条 path） |
| **Capture Flop** | 接收/采样数据的寄存器 |
| **Launch Clock Path** | 时钟源 → Launch Flop 的 CK |
| **Capture Clock Path** | 时钟源 → Capture Flop 的 CK |

对 in2reg path，该 reg 是 capture flop；对 reg→reg path，同一 reg 是 launch flop。

### 时钟相关

| 术语 | 说明 |
|------|------|
| **Clock Skew** | 时钟到达不同寄存器的时间偏差。CTS 目标之一是最小化 skew。分 positive / negative skew。详见 [52 - Clock Skew 入门](./52-clock-skew-入门.md) |
| **Clock Jitter** | 相对理想时钟，实际时钟时而超前时而滞后。setup 中 clock uncertainty 需考虑 jitter |
| **Clock Uncertainty** | 时钟沿实际到达与理想到达的偏差 |
| **Source Latency** | 外部时钟源到当前设计时钟定义点的延迟 |
| **Network Latency** | 时钟定义点（create_clock）到触发器时钟 pin 的延迟，即整体时钟树长度 |
| **Clock Insertion Delay** | 时钟树长度（Clock Tree Latency） |
| **DCD** | Duty Cycle Distortion。时钟不对称，脉冲宽度变化，吞噬时序裕量 |

**Uncertainty 设置示例：**

```tcl
set_clock_uncertainty -setup 0.2 [get_clocks clk_name1]
set_clock_uncertainty -hold  0.05 [get_clocks clk_name1]
```

| 阶段 | Uncertainty 组成 |
|------|------------------|
| Pre-CTS | clock skew + jitter + margin |
| Post-CTS | jitter + margin |

Setup 中 uncertainty 有效缩短可用时钟周期；Hold 中作为额外 margin。

### 其他时序优化

| 术语 | 说明 |
|------|------|
| **CCD** | Concurrent Clock and Data。时序优化中用 useful skew 向前/后级借 timing |
| **DAG** | Directed Acyclic Graph。Innovus 做 CTS 时使用的图结构 |
| **HCTS** | 传统 H-tree 结构时钟树 |
| **MPCTS** | Multi-Point Clock Tree Synthesis |
| **ICG** | Integrated Clock Gating。集成时钟门控 |

---

## 13. Setup / Hold 详解

以 Launch Flop（UFF0）→ Capture Flop（UFF1）为例：

- **Launch path**：`CLKM → BUF(launch) → UFF0/CK → UFF0/Q → Comb_logic → UFF1/D`
- **Capture path**：`CLKM → BUF(capture) → UFF1/CK`

### Setup Time

时钟有效沿**之前**，数据 D 须稳定的最短时间。

```
Ta = T_launch + T_ck2q + T_dp          （Arrival time）
Tr = T_capture + T_clk - T_setup       （Required time）
Margin = Tr - Ta >= 0
```

等价：`T_launch + T_ck2q + T_dp + T_margin + T_setup = T_capture + T_clk`

- Setup 检查发生在**不同时钟边沿**，与**时钟频率**有关

### Hold Time

时钟有效沿**之后**，数据 D 须保持的最短时间。

```
Ta = T_launch + T_ck2q + T_dp
Tr = T_capture + T_hold
Margin = Ta - Tr >= 0
```

等价：`T_launch + T_ck2q + T_dp = T_capture + T_hold + T_margin`

- Hold 检查发生在**同一时钟边沿**，与**时钟频率无关**

详见 [39 - Setup/Hold 入门](./39-setup-hold-入门.md)。

---

## 14. CDC 与低功耗

### CDC（Cross-Domain Check）

跨时钟域检查。Synopsys Spyglass CDC®、Cadence Conformal Constraint Designer®、Mentor Questa® 等各有工具；**Spyglass CDC 市场占有率最高**，常作 Sign-off 标准。

Spyglass CDC 基于预定义 **rule** 检查设计，违反项通过 schematic、spreadsheet、text report 呈现，含规则说明、违规原因与修改建议。

| Goal 阶段 | 检查内容 |
|-----------|----------|
| Setup rule check | 每个 flop 时钟是否定义、reset 是否定义等 |
| CDC check | 跨时钟域信号是否经 synchronizer 等 |

### 低功耗相关

| 术语 | 说明 |
|------|------|
| **MSMV** | Multi-Supply Multi-Voltage（多电源多电压） |
| **PSO** | Power Shut Off（电源关断） |
| **SRPG** | State Retention Power Gating（状态保持电源门控） |
| **LPP** | Low Power Placement。将高翻转率 non-clock net 的 cell 移近以缩短连线 |
| **GLPO** | Gate Level Power Optimization。门级优化降功耗 |
| **Downsize** | 对高翻转率 net 的扇出 cell 缩小尺寸 |
| **Pin swapping** | 将高翻转率 net 连到低电容 pin |

---

## 15. DFT、可靠性与其他术语

### Scan Chain

DFT（Design for Test）中的扫描链。普通寄存器替换为 scan cell（多 SI、SE、SO 端口），首尾相连成串，实现外部控制和观测。

| 端口 | 作用 |
|------|------|
| **SI / SO** | scan_in / scan_out，链的输入/输出 |
| **SE** | scan enable。SE=0 普通模式；SE=1 scan 模式（移位寄存器） |

PR 阶段关注 **Scan Chain Reorder**（扫描链重组）。

### 天线效应（Antenna Effect）

MOS 生产过程中，暴露的 metal/poly 像天线收集电荷，电位升高；若只接 MOS 栅，高电压可能击穿薄栅氧化层。

**天线比率** = 导体（metal）面积 / 所连栅氧化层面积。

**消除方法：**

| 方法 | 说明 |
|------|------|
| 跳线法 | 向上/向下跳层，减小当前层导体面积。向上跳线最常用 |
| 保护二极管 | 反偏二极管泄放电荷。须按实际 violation 位置插入，不宜全局加 |
| 插 buffer | 截断长线 |
| Size up cell | 增大管子栅面积 |

### Latch-up（栓锁效应）

CMOS 中 VDD 与 GND 间因寄生 PNP/NPN 形成 SCR 低阻抗通路，产生大电流，可能永久损坏芯片。Tap cell 是主要防范措施之一。

### DRC

| 类型 | 示例 |
|------|------|
| **Physical DRC** | metal 间距不够等物理规则 |
| **Timing DRC** | max transition、max fanout、max capacitance 等 |

### 工艺效应

| 术语 | 说明 |
|------|------|
| **WPE** | Well Proximity Effect。阱边缘离子浓度梯度导致 VTH、gamma、迁移率变化。靠近 N Well 边缘的 PMOS Vt 偏高、电流变小、速度变慢（可达 10%+ 或几十 mV） |
| **PSE** | Poly Space Effect。Poly 间距影响 MOS 电流；1st/2nd poly 间距均有影响。需在 row 两端加 endcap，signoff 时插 poly dummy |
| **OSE** | OD Space Effect。有源区 OD 间距效应。foundry 有 OD 间距设计规则；Calibre DRC 无 violation 即 foundry 已在 k 库预留 margin |

### 其他

| 术语 | 说明 |
|------|------|
| **HFNS** | High Fanout Net Synthesis。综合/place 阶段向大扇出 net 插 buffer |
| **POC** | Power On Control。控制 IO 上电 |
| **SSO** | Simultaneous Switching Outputs。多 IO 同时切换产生 Ldi/dt 压降（SSN/地弹）。对策：增加 PG IO、double/triple bonding、slew rate control IO、避免 corner 放 PG IO 等 |
| **NDR** | Non-Default Routing Rule。非默认绕线规则 |

---

## 相关文档索引

| 主题 | 文档 |
|------|------|
| 文件格式 | [31 - 后端关键文件](./31-backend-file-formats-入门.md) |
| SDC | [15 - SDC 入门](./15-sdc-入门.md) |
| Row / Site | [37 - Row 与 Site 入门](./37-row-site-入门.md) |
| Floorplan | [16 - Floorplan 入门](./16-floorplan-入门.md) |
| Setup / Hold | [39 - Setup/Hold 入门](./39-setup-hold-入门.md) |
| Timing Path | [41 - STA Timing Paths](./41-sta-timing-paths-入门.md) |
| PVT | [48 - PVT 入门](./48-pvt-入门.md) |
| OCV | [49 - OCV 入门](./49-ocv-入门.md) |
| CRPR | [50 - CRPR 入门](./50-crpr-入门.md) |
| IR Drop | [46 - IR Drop 入门](./46-ir-drop-入门.md) |
| 物理验证 | [25 - Physical Verification 入门](./25-physical-verification-入门.md) |
| 面试题 | [07 - 面试基础题](./07-interview-questions.md) |

---

## 自测

1. Netlist、LEF、DEF、SDC 各自描述什么信息？
2. Site 与 Row 的关系是什么？std cell 宽度有什么约束？
3. Hard / Soft / Partial placement blockage 有何区别？Halo 与 blockage 的差异？
4. Overflow 如何计算？1.5% 和 HotSpot 150 分别代表什么经验阈值？
5. 四种 Timing Path 的起点和终点分别是什么？
6. Setup 与 Hold 检查分别发生在同一还是不同时钟边沿？哪个与频率有关？
7. CRPR/CPPR 要剔除的是什么悲观？common point 在哪？
8. ENDCAP、Tap、DECAP 三种 Physical Cell 各解决什么问题？

<details>
<summary>参考答案（先自测再展开）</summary>

1. Netlist=逻辑连接；LEF=cell 物理抽象；DEF=布局布线结果；SDC=时序/功耗/面积约束。
2. Row 由多个 Site 横向组成；cell 宽度必须是 site 宽度的整数倍。
3. Hard=禁摆；Soft=仅 buffer/inv；Partial=按比例控 density。Halo 随 macro 移动，blockage 不跟随。
4. Overflow = Demand − Capacity；1.5% 内大概率可绕通；5 个最差 hotspot 均 <150 表示无严重聚集 congestion。
5. in2reg（port→reg D）、reg2reg（reg→reg D）、reg2out（reg→port）、in2out（port→port）。
6. Setup=不同边沿、与频率有关；Hold=同一边沿、与频率无关。
7. 因 launch/capture 分别 derate 导致 common clock path 被重复悲观计算的部分；common point 是两路时钟分叉点。
8. ENDCAP=边界环境一致；Tap=防 latch-up；DECAP=降低 dynamic IR drop 的去耦电容。

</details>

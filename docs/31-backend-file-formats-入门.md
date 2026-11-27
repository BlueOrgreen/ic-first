# 31 - 后端关键文件与工具入门（LEF/DEF/SDC/lib/STA/QRC/Netlist）

> 专题入门 · 约 45–60 分钟 · 配合 04 - 后端流程 §3 与 [21 - STA 输入文件](./21-sta-input-files-入门.md) 阅读

[← RTL2GDS 流程与工具](./30-rtl2gds-flow-and-tools-入门.md) | [返回索引](./README.md) | [下一篇：IC 后端术语速查 →](./51-backend-glossary-入门.md)

---

## 学习目标

- 掌握 Netlist、LEF、DEF、SDC、.lib/.db、SPEF 各自管什么
- 理解 STA 与 QRC/StarRC 的分工
- 能区分 LEF 与 DEF、.lib 与 SPEF、Pre-route 与 Post-route STA
- 能画出 Signoff 阶段的完整文件组合
- 能回答面试中「STA 需要哪些文件」「LEF 和 DEF 区别」等高频题

---

## 1. 一句话总表

| 名字 | 类型 | 一句话 |
|------|------|--------|
| **Netlist** | 文件 | 谁连谁（逻辑连接） |
| **LEF** | 文件 | 单元长什么样（物理抽象） |
| **DEF** | 文件 | 单元放在哪、线怎么走（物理结果） |
| **SDC** | 文件 | 时序约束（多快、查什么） |
| **.lib / .db** | 文件 | 单元有多快、功耗多少（时序模型） |
| **STA** | 工具/分析 | 静态时序分析（算 slack） |
| **QRC / StarRC** | 工具 | 寄生提取（算连线 R/C）→ SPEF |

**口诀：** 网表 = 逻辑；LEF = 积木尺寸；DEF = 拼好的图纸；SDC = 性能合同；.lib = 门有多快；QRC = 线有多慢；STA = 能不能按时跑完。

---

## 2. 全景数据流

```mermaid
flowchart TB
    RTL["RTL .v"]
    SDC["SDC 约束"]
    LIB[".lib / .db"]
    LEF["LEF 物理库"]

    SYN["综合 DC"]
    NET["Netlist 网表 .v"]
    PNR["P&R ICC2/Innovus"]

    DEF["DEF 布局布线结果"]
    EXT["QRC / StarRC 提取"]
    SPEF["SPEF 寄生"]
    PT["PrimeTime STA"]

    RTL & SDC & LIB --> SYN --> NET
    NET & SDC & LIB & LEF --> PNR --> DEF
    DEF --> EXT --> SPEF
    NET & SDC & LIB & SPEF --> PT
```

---

## 3. Netlist（网表）

### 3.1 是什么？

综合后的**门级网表**：RTL 被映射成标准单元（NAND、DFF、BUF…），描述**逻辑连接关系**，一般**没有物理坐标**。

```verilog
// 网表片段（概念）
NAND2_X1 U123 (.A(n45), .B(n67), .Y(n89));
DFF_X1   reg_a (.D(n89), .CK(clk), .Q(n12), .QN());
```

### 3.2 谁产生 / 谁消费？

| 阶段 | 说明 |
|------|------|
| **产生** | 综合（DC）输出；P&R 后可能更新（插 buffer、ICG） |
| **消费** | P&R、STA、LEC、LVS |

### 3.3 和后端的关系

- P&R 读网表知道要摆哪些 cell、哪些 net 要连
- STA 读网表枚举 timing path（Launch FF → … → Capture FF）
- LEC 比较 RTL 与 netlist 功能是否等价

详见 [29 - Logic Equivalence](./29-logic-equivalence-入门.md)、[13 - Data Path](./13-data-path-入门.md)。

---

## 4. LEF 与 DEF

这是**两个不同文件**，经常成对出现，切勿混淆。

### 4.1 LEF（Library Exchange Format）

**标准单元和 Macro 的物理说明书**——单元多大、引脚在哪，**不含具体设计实例**。

| LEF 内容 | 说明 |
|----------|------|
| **Cell 宽高** | 如高度 2.16μm，宽度随功能变化 |
| **Pin 位置** | VDD/VSS/信号 pin 在版图哪一层、哪个坐标 |
| **Metal layer 规则** | 哪些层可布线 |
| **Row 定义** | 标准单元怎么摆成行 |

**类比：** 乐高积木的**标准尺寸规格**，不是你已经拼好的模型。

```
LEF 回答：「NAND2 这个积木长宽多少？引脚在哪？」
```

### 4.2 DEF（Design Exchange Format）

**某个具体设计的物理实现**——每个 cell 的坐标、每条 net 的走线、IO 位置等。

| DEF 内容 | 说明 |
|----------|------|
| **DIEAREA / CORE** | 芯片面积 |
| **COMPONENTS** | 每个 cell 实例的坐标 |
| **NETS** | 每条信号线的连接和走线 |
| **SPECIAL NETS** | 电源地、时钟等特殊网络 |
| **ROWS** | 标准单元行 |

**类比：** 你已经用积木**拼好的成品图纸**（每个零件放哪）。

```
DEF 回答：「U123 这个 NAND2 放在 (1200, 3400)，n89 这根线从 A 连到 B」
```

### 4.3 LEF vs DEF 对照

| | **LEF** | **DEF** |
|---|---------|---------|
| **层次** | 库级（模板） | 设计级（实例） |
| **内容** | 单元/macro 抽象 | 本芯片的 placement + route |
| **何时有** | 工艺厂提供，一直不变 | P&R 过程中逐步生成/更新 |
| **谁读** | P&R、提取工具 | P&R、StarRC/QRC、Calibre、RedHawk |
| **STA 直接读？** | ❌ 一般不直接读 | ❌ 不直接读（先提取成 SPEF） |

详见 [12 - P&R §3](./12-pnr-入门.md#3-pr-的三个原材料)、04 - 后端流程 §3。

---

## 5. SDC（Synopsys Design Constraints）

### 5.1 是什么？

**时序约束文件**（Tcl 语法），告诉 STA/P&R「时钟多快、IO 什么时候到、哪些路径不用查」。

```tcl
create_clock -name clk -period 10 [get_ports clk]    # 100MHz
set_input_delay  2 -clock clk [all_inputs]
set_output_delay 2 -clock clk [all_outputs]
set_false_path -from [get_ports rst_n]
```

### 5.2 管什么？

| SDC 命令 | 回答的问题 |
|----------|------------|
| `create_clock` | 时钟周期多少？ |
| `set_input_delay` | 外部信号几点到芯片？ |
| `set_output_delay` | 芯片输出几点要被外部采样？ |
| `set_false_path` | 哪些路径不查时序？ |
| `set_multicycle_path` | 哪些路径故意慢几拍？ |
| `create_generated_clock` | 分频/门控时钟怎么定义？ |

### 5.3 谁产生 / 谁消费？

| | 说明 |
|---|------|
| **产生** | 前端/后端工程师编写，综合前后可能迭代 |
| **消费** | 综合（DC）、P&R（ICC2/Innovus）、STA（PrimeTime） |

**类比：** 公交时刻表——STA 拿它判断「数据能不能在下一班车（时钟沿）前到站」。

详见 [15 - SDC 入门](./15-sdc-入门.md)。

---

## 6. .lib 与 .db

### 6.1 .lib（Liberty 库）

**标准单元的时序和功耗数学模型**，以 **Liberty** 文本格式提供。

| .lib 提供 | 谁用 |
|-----------|------|
| **Cell delay**（随 input transition、output load 变化） | 综合、STA |
| **Setup / Hold** | STA |
| **Pin capacitance** | 算 load |
| **Power / leakage** | 功耗分析 |
| **Area** | 综合面积估算 |

```
library (tt_1p0v_25c) {
    cell (NAND2_X1) {
        area : 1.064;
        pin (Y) { timing () { cell_rise / cell_fall } }
    }
    cell (DFF_X1) {
        pin (D) { timing () { timing_type : setup_rising; } }
    }
}
```

详见 [notes/Liberty 库](./notes/01-lib-library-guide.md)、[18 - Cell Delay](./18-cell-delay-slew-load-入门.md)。

### 6.2 .db 是什么？

**.db = .lib 的二进制编译版**（Synopsys 格式），内容等价，工具读得更快。

| | **.lib** | **.db** |
|---|----------|----------|
| 格式 | 文本（Liberty） | 二进制 |
| 可读性 | 人能打开看 | 工具专用 |
| 用途 | 综合、STA 都能读 | PrimeTime、DC 常用 |
| 关系 | 源文件 | `lib2db` 或工具编译生成 |

### 6.3 Corner（工艺角）

| Corner | 典型条件 | 主要查 |
|--------|----------|--------|
| **SS**（Slow） | 慢工艺、低 VDD、高温 | **Setup** |
| **FF**（Fast） | 快工艺、高 VDD、低温 | **Hold** |
| **TT**（Typical） | 典型 | 参考 |

完整 PVT、BC/WC 等缩写见 [48 - PVT 概念入门](./48-pvt-入门.md)。

---

## 7. STA（Static Timing Analysis）

### 7.1 是什么？

**不跑仿真**，只靠网表拓扑 + 延迟模型 + SDC 约束，**穷举检查所有时序路径**是否满足 setup/hold。

```
STA 输入：网表 + SDC + .lib +（Signoff 时）SPEF
STA 输出：WNS、TNS、slack 报告、违例 path 列表
```

### 7.2 算什么？

```
Arrival Time  = T_clk_launch + CLK→Q + Σ(cell delay) + Σ(wire delay)
Required Time = T_clk_capture - setup（或 + hold）
Slack         = Required - Arrival
```

| Slack | 含义 |
|-------|------|
| **正** | 满足时序 |
| **负** | 违例，需优化 |

### 7.3 .lib 与 SPEF 各管什么 delay

| 来源 | 管的 delay |
|------|------------|
| **`.lib`** | **Cell delay**、FF setup/hold |
| **SPEF** | **Wire delay**、连线带来的 load |

```
Arrival Time = T_clk_launch + CLK→Q + Σ(cell delay) + Σ(wire delay)
                                      ↑ .lib            ↑ SPEF
```

### 7.4 Pre-route vs Post-route STA

| | Pre-route | Post-route Signoff |
|---|-----------|-------------------|
| **Wire delay** | Wire load 估算 | **SPEF 真实 RC** |
| **工具** | DC/ICC2 内置 / PrimeTime | **PrimeTime + SPEF** |
| **能否 signoff** | ❌ 只能指导优化 | ✅ Tape-out 依据 |

### 7.5 STA 一般不直接读什么？

| 文件 | 原因 |
|------|------|
| **LEF** | 物理抽象，STA 不关心单元长宽 |
| **DEF / GDS** | 先经 QRC/StarRC 提取成 SPEF 再给 STA |
| **RTL** | STA 跑门级网表 |

详见 [22 - STA 检查类型](./22-sta-checks-入门.md)、[21 - STA 输入文件](./21-sta-input-files-入门.md)。

---

## 8. QRC / StarRC（寄生提取）

### 8.1 是什么？

从布线后的 **DEF/GDS** 算出每条金属线的 **R（电阻）** 和 **C（电容）**，输出 **SPEF** 给 STA。

| 工具 | 厂商 | 说明 |
|------|------|------|
| **StarRC** | Synopsys | 课件与工业界常用 |
| **Quantus (QRC)** | Cadence | Cadence 提取引擎，口语常说「跑 QRC」 |

```
DEF / GDS + 工艺 tech  →  StarRC / QRC  →  SPEF  →  PrimeTime STA
```

### 8.2 为什么 STA Signoff 必须要它？

```
.lib  →  只提供 cell delay（门内部）
SPEF  →  提供 wire delay（门之间的连线）

没有 SPEF：不知道线多长、多绕 → 时序不准 → 不能 Signoff
```

Fill、ECO、改线后 **必须重跑 QRC/StarRC**，再重跑 PrimeTime。

详见 [21 - StarRC 入门](./21-starrc-入门.md)。

---

## 9. 完整对照表

| 文件/工具 | 提供什么 | 主要消费者 | 阶段 |
|-----------|----------|------------|------|
| **Netlist** | 逻辑连接 | P&R、STA、LEC | 综合后 |
| **LEF** | 单元物理尺寸/pin | P&R | 全流程 |
| **DEF** | 坐标 + 走线 | 提取、PV、PI | P&R 后 |
| **SDC** | 时序约束 | 综合、P&R、STA | 全流程 |
| **.lib/.db** | Cell delay/setup/hold | 综合、STA | 全流程 |
| **QRC/StarRC** | 提取 R/C → SPEF | PrimeTime | Route 后 |
| **SPEF** | Wire 寄生 | PrimeTime STA | Signoff |
| **STA** | 时序是否满足 | 工程师决策 | 各阶段 + Signoff |

---

## 10. Signoff 完整组合

```
网表 .v
  +
SDC .sdc
  +
.lib / .db（正确 corner：SS 查 setup，FF 查 hold）
  +
SPEF .spef（来自 StarRC / QRC）
  ↓
PrimeTime STA  →  Timing Signoff

DEF / GDS  →  Calibre DRC/LVS（PV Signoff）
DEF        →  RedHawk IR/EM（PI Signoff）
RTL vs 网表 →  Formality LEC
```

对应 [30 - RTL2GDS 工具链](./30-rtl2gds-flow-and-tools-入门.md)、20 - Signoff。

---

## 11. .lib vs SDF vs SPEF（别混）

| | `.lib` | SPEF | SDF |
|---|--------|------|-----|
| **性质** | 单元**模板** | 连线**寄生** | 实例**已算好的 delay** |
| **STA 角色** | ✅ 输入 | ✅ Signoff 输入 | ❌ 一般不作 signoff 输入 |
| **主要用途** | 综合、STA 计算 | Post-route STA | 仿真 back-annotation |

---

## 12. 面试速答

**Q：LEF 和 DEF 区别？**

> LEF 是标准单元库的物理抽象（尺寸、引脚），工艺库文件；DEF 是具体设计的布局布线结果（每个实例的坐标和连线）。

**Q：STA 最少需要哪些文件？**

> 网表 + SDC + .lib。Signoff 还要 SPEF。

**Q：.lib 和 .db 什么关系？**

> 都是单元时序库，.lib 是 Liberty 文本源文件，.db 是 Synopsys 二进制编译版，内容等价。

**Q：QRC 是干什么的？**

> Cadence Quantus 的 RC 寄生提取，从 DEF/GDS 算出互连线电阻电容，输出 SPEF 给 PrimeTime 做 post-route STA。Synopsys 对应 StarRC。

**Q：为什么 P&R 里 STA 过了，PrimeTime 还可能不过？**

> P&R 内置 STA 常用简化提取；Signoff 用 StarRC/QRC 的 SPEF + 完整 OCV 策略，更准更保守。

**Q：Netlist 和 RTL 有什么区别？**

> RTL 是行为级描述；Netlist 是综合后的门级网表，已映射到具体标准单元，供 P&R 和 STA 使用。

---

## 13. 自检清单

- [ ] 能说出 Netlist、LEF、DEF、SDC、.lib 各管什么
- [ ] 能区分 LEF（库模板）与 DEF（设计实例）
- [ ] 能说出 STA 最小三件套 + Signoff 必需的 SPEF
- [ ] 能解释 .lib 与 .db 的关系
- [ ] 能说明 QRC/StarRC 与 PrimeTime 的分工
- [ ] 能区分 Pre-route 与 Post-route STA 的输入差异
- [ ] 知道 STA 不直接读 LEF/DEF/GDS

---

## 14. 推荐学习顺序

```
15 SDC  →  约束文件
    ↓
18/11 Cell Delay  →  .lib 管什么
    ↓
12 P&R  →  LEF、DEF、网表
    ↓
31 本篇（文件全景）
    ↓
21 StarRC/QRC  →  SPEF
    ↓
21 STA 输入文件  →  Signoff 组合
    ↓
22 STA 检查类型
```

---

## 15. 延伸阅读

| 资源 | 说明 |
|------|------|
| 04 - 后端流程 §3 | 文件格式总览 |
| [32 - Data Setup 入门](./32-data-setup-入门.md) | 进 P&R 前五大输入（本篇配套） |
| [38 - Port、Terminal、Pin 入门](./38-port-terminal-pin-入门.md) | LEF pin、DEF terminal、网表 port |
| [21 - STA 输入文件入门](./21-sta-input-files-入门.md) | Signoff STA 最小组合 |
| [21 - StarRC 入门](./21-starrc-入门.md) | SPEF 如何产生 |
| [15 - SDC 入门](./15-sdc-入门.md) | SDC 详解 |
| [notes/01-lib-library-guide](./notes/01-lib-library-guide.md) | Liberty 库深入 |
| [30 - RTL2GDS 流程与工具](./30-rtl2gds-flow-and-tools-入门.md) | 工具链全景 |
| [26 - GDS 入门](./26-gds-入门.md) | GDS 与 DEF 区别 |

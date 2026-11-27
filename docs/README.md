# IC 数字后端学习文档索引

> 面向 TS 全栈工程师转行 IC 数字后端的专题学习资料

## 总览

- [IC 数字后端工程师入门学习路线](./ic-digital-backend-learning-roadmap.md) — 全局路线图

## 基础篇

| 文档 | 内容 | 建议周期 |
|------|------|----------|
| [43 - PMOS 与 CMOS 入门](./43-pmos-cmos-入门.md) | NMOS/PMOS、互补 CMOS、标准单元物理直觉 | 约 25 分钟，01 配套 |
| [44 - MOS 终端与 N-Well 入门](./44-mos-gate-sd-nwell-入门.md) | Gate/S/D、NWELL、Well Tap、Latch-up | 约 30 分钟，43 配套 |
| [55 - MOSFET 体效应入门](./55-mos-body-effect-入门.md) | Body Effect、Vt 变化、衬底接 VSS/VDD | 约 20–30 分钟，44 配套 |
| [56 - 沟道长度调制效应入门](./56-mos-channel-length-modulation-入门.md) | CLM、L→L'、夹断、饱和区 I-V | 约 20–30 分钟，55 配套 |
| [45 - 基本逻辑单元入门](./45-basic-logic-cells-入门.md) | INV/NAND/DFF/MUX/AOI、真值表、网表命名 | 约 40 分钟，01/36 配套 |
| [57 - 标准单元三种形式入门](./57-standard-cell-three-forms-入门.md) | 逻辑门/CMOS/棍棒图、NAND2 版图直觉 | 约 30–40 分钟，45 配套 |
| [15 - SDC 入门（时序约束）](./15-sdc-入门.md) | SDC 白话入门，配合 03 §4 阅读 | 约 30 分钟 |
| [60 - STA 与时钟 CLK 小白读懂](./60-sta-clk-入门.md) | STA/CLK 是什么、100 MHz Setup Slack 走读 | 约 25 分钟，STA 预备读 |
| [61 - 特殊时序检查·多时钟入门](./61-特殊时序检查-多时钟-入门.md) | 快→慢 Setup1–4、为何 Setup4 最严格、同步多时钟 vs CDC | 约 35 分钟，60 配套 |
| [63 - Time Borrowing 入门](./63-time-borrowing-入门.md) | Latch 透明期、Opening/Closing Edge、时间借用与 Cycle Stealing | 约 30 分钟，39/45 配套 |
| [64 - Data To Data Check 入门](./64-data-to-data-check-入门.md) | 两 data pin 间 setup/hold、`set_data_check`、Related/Constrained pin | 约 25 分钟，15/39/22 配套 |
| [41 - STA Step 1：Timing Paths 入门](./41-sta-timing-paths-入门.md) | PrimeTime 四种路径 In2Reg/Reg2Reg/Reg2Out/In2Out | 约 25 分钟，STA 首读 |
| [09 - 触发器、Timing Check 与时序路径](./09-flip-flop-timing-check-and-path.md) | 触发器、时序路径、Timing Check 专题深入 | 配合 03 阅读 |
| [13 - Data Path 入门（数据路径）](./13-data-path-入门.md) | Data Path 概念、与 setup/hold 及 P&R 的关系 | 配合 03 阅读 |
| [14 - Launch/Capture Path 入门](./14-launch-capture-path-入门.md) | 时钟路径、skew、T_clk_launch/capture | 配合 13 阅读，09 前先看 |
| [52 - Clock Skew 概念及影响入门](./52-clock-skew-入门.md) | 正负 skew、Setup/Hold 影响、波形与 PT 报告格式 | 约 35–45 分钟，14/39 配套 |
| [11 - Cell Delay 与 Input Transition](./11-cell-delay-and-input-transition.md) | 单元延迟、slew、查表建模、链式传播（深入） | 配合 03 阅读 |
| [18 - Cell Delay、Slew 与 Load 入门](./18-cell-delay-slew-load-入门.md) | input transition + output load 决定 delay（白话） | 约 30 分钟，11 前先看 |
| [39 - Setup 与 Hold 入门](./39-setup-hold-入门.md) | 建立/保持时间、公式推导、Launch/Latch Edge（校招高频） | 约 40 分钟，配合 14 阅读 |
| [40 - 延迟计算模型入门](./40-delay-calculation-models-入门.md) | Cell/Interconnect delay 模型、NLDM/CCS/WLM（面试高频） | 约 35 分钟，配合 11 阅读 |
| [47 - RC 模型入门](./47-rc-model-入门.md) | 绕线 R/Cc/Cs 公式、net delay ≈ 3RC、与 IR Drop/串扰 | 约 35 分钟，40 配套 |
| [48 - PVT 概念入门](./48-pvt-入门.md) | Process/Voltage/Temperature、TT/SS/FF、BC/WC、多角 STA | 约 40 分钟，面试高频 |
| [49 - OCV 设计原理入门](./49-ocv-入门.md) | OCV/AOCV/POCV、derate、CPPR、μ/σ 统计模型 | 约 45 分钟，Signoff 进阶 |
| [50 - CRPR 概念解析入门](./50-crpr-入门.md) | Common Path 悲观、Setup/Hold 算例、CRPR=CPPR | 约 55 分钟，零基础可读 |

## 后端篇

| 文档 | 内容 | 建议周期 |
|------|------|----------|
| [35 - 数字 IC 设计全流程入门](./35-digital-ic-design-flow-入门.md) | 前端/后端分界、流程原图、红线下步骤详解 | **转行首读** |
| [36 - 标准单元库入门](./36-standard-cell-library-入门.md) | 组合/时序单元、建库规则、LEF 与 .lib | 配合 32、notes/lib 阅读 |
| [54 - 标准单元命名规则入门](./54-standard-cell-naming-入门.md) | Prefix/Drive/Vt 命名、Cell 分类表、Scan/Special | 约 40–50 分钟，面试高频 |
| [37 - Row 与 Site 入门](./37-row-site-入门.md) | 摆放网格、tech LEF SITE、snap to row | 配合 16、28 阅读 |
| [38 - Port、Terminal、Pin 入门](./38-port-terminal-pin-入门.md) | 逻辑 port、物理 terminal、cell pin 区分 | 配合 16、32、36 阅读 |
| [12 - P&R 入门（布局布线）](./12-pnr-入门.md) | Floorplan、Placement、CTS、Routing 专题 | 1–2 周，配合 04 |
| [16 - Floorplan 入门（布局规划）](./16-floorplan-入门.md) | Die size、IO、Macro、Power mesh 等 | 配合 04、12 阅读 |
| [17 - IO Position 与 IO 类型入门](./17-io-position-入门.md) | IO 引脚位置、Pad 分类、Pin Assignment | 配合 16 阅读 |
| [19 - DFM 入门（可制造性设计）](./19-dfm-入门.md) | DFM vs DRC、metal fill、via、Signoff | 配合 04 阅读 |
| [25 - Physical Verification 入门（物理验证）](./25-physical-verification-入门.md) | DRC、LVS、ERC、Antenna、PV 与 Signoff/DFM 边界 | 配合 20 阅读 |
| [26 - GDS 入门（版图交付格式）](./26-gds-入门.md) | GDS 是什么、与 DEF/网表区别、Tape-out 交付 | 约 20 分钟，配合 04 阅读 |
| [27 - Power Integrity 入门（电源完整性）](./27-power-integrity-入门.md) | PG 网络、功耗、IR Drop、EM | 配合 16、20 阅读 |
| [46 - IR Drop 入门（电源压降）](./46-ir-drop-入门.md) | I×R、Static/Dynamic、修法、与 STA 关系 | 约 35 分钟，27 配套深入 |
| [28 - VDD 与 VSS 入门](./28-vdd-vss-入门.md) | 电源/地、Row Rail、多电压域 | 配合 16、27 阅读 |
| [53 - Metal Stack 入门](./53-metal-stack-入门.md) | 1P10M5x2y2z 命名、Signal/Power/Clock 分层、RDL | 约 35–45 分钟，面试高频 |
| [29 - Logic Equivalence 入门](./29-logic-equivalence-入门.md) | LEC、RTL vs Netlist、Formal Check | 配合 03、20 阅读 |
| [30 - RTL2GDS 流程与工具链入门](./30-rtl2gds-flow-and-tools-入门.md) | 全流程 + DC/ICC2/Signoff 工具对照 | 配合 04 阅读 |
| [31 - 后端关键文件与工具入门](./31-backend-file-formats-入门.md) | LEF/DEF/SDC/lib/STA/QRC/Netlist | 配合 04、21 阅读 |
| [51 - IC 后端术语速查](./51-backend-glossary-入门.md) | Netlist/SDC/LEF/DEF、Floorplan、时序、Congestion 等全景术语 | 约 60–90 分钟，随时查阅 |
| [32 - Data Setup 入门](./32-data-setup-入门.md) | 物理设计五大输入、逻辑→物理映射 | 配合 12、16、31 阅读 |
| [33 - DRC Rule Deck 入门](./33-drc-rule-deck-入门.md) | DRC rule 文件类型、Calibre deck、Signoff | 配合 25、20 阅读 |
| [34 - Tcl 脚本入门](./34-tcl-入门.md) | `set`/`list`/`puts`、SDC 与 flow 脚本、EDA 自动化 | 配合 15、32 阅读 |
| [59 - Synopsys Tcl 入门](./59-synopsys-tcl-入门.md) | Design Object、`get_*`、`get_attribute`、DC 自动化 Flow | 34 之后、15 之前 |
| [21 - StarRC 入门（寄生提取）](./21-starrc-入门.md) | DEF/GDS → SPEF、与 PrimeTime 分工 | 配合 20 阅读 |
| [21 - STA 输入文件入门](./21-sta-input-files-入门.md) | 网表、SDC、.lib、SPEF 各管什么 | 配合 20、21 StarRC 阅读 |
| [22 - STA 检查类型入门](./22-sta-checks-入门.md) | Setup/Hold、Recovery、Gating 等 Types of STA Checks | 配合 09、20 阅读 |
| [23 - Cortex-A7 MPCore 架构入门](./23-cortex-a7-mpcore-架构入门.md) | 多核架构、L1/L2 Cache、SCU/GIC，与 Floorplan 关联 | 配合 16 阅读 |
| [24 - CTS 入门（时钟树综合）](./24-cts-入门.md) | Root/Sink、skew、latency、CTS 与 Launch/Capture Path | 配合 12、14 阅读 |
| [42 - PLL 入门（锁相环）](./42-pll-入门.md) | 锁相环原理、SoC 时钟、Macro 与 SDC | 配合 24、16 阅读 |
| [58 - 时钟分频电路读图入门](./58-clock-divider-circuit-入门.md) | DFF/CMP/MUX 原理图、分频与 Generated Clock | 约 35–45 分钟，42 配套 |
| [10 - DFT 入门（选修）](./10-dft-入门.md) | Scan、OCC、MBIST 基础概念 | 约 30 分钟，可延后 |

## 计划与求职

| 文档 | 内容 |
|------|------|
| [07 - 面试基础题](./07-interview-questions.md) | 后端常问概念题 + 答题思路 |
| [面试汇总](./面试汇总/README.md) | 面试场景问题拆解 + 概念串讲（含项目经历指标） |
| [命令集合](./命令集合/README.md) | Innovus 等实操 Tcl 命令速查与释义 |
| [踩坑记录](./踩坑记录/README.md) | 实操踩坑闭环：现象 → 根因 → 修复 → 经验 |
| [Innovus](./innovus/README.md) | Innovus GUI 快捷键与实操笔记 |
| [Timing 分析](./timing分析/README.md) | 时序报告解读、Slack / Skew 案例 |
| [gVim](./gvim/README.md) | gVim 操作速记（搜关键字、复制剪贴板等） |
| [08 - 学习资源与求职建议](./08-resources-and-career.md) | 书籍、开源项目、转行路径 |

## 推荐学习顺序

```
01 数字逻辑 → 02 Verilog 项目 → 03 时序基础
    → 35 全流程全景（首读）→ 04 后端流程详解 → 12 P&R 入门 → 05 OpenLane 实操
                                    ↓
              06 周计划（贯穿全程）  07 面试题（第 8 周起复习）  08 资源（随时查阅）
```

# IC 数字后端学习笔记

TS 全栈工程师转行 IC 数字后端的学习资料库。

## 快速开始

1. 阅读 [总览学习路线](docs/ic-digital-backend-learning-roadmap.md)
2. 进入后端前阅读 [35 - 数字 IC 设计全流程](docs/35-digital-ic-design-flow-入门.md)（含流程原图）
3. 按 [文档索引](docs/README.md) 顺序学习专题
4. 跟随 [12 周学习计划](docs/06-weekly-learning-plan.md) 执行
5. 查阅 [专题笔记 notes/](docs/notes/README.md) 深挖单点（如 Liberty 库）

## 文档目录

```
docs/
├── README.md                              # 索引
├── ic-digital-backend-learning-roadmap.md # 总览
├── 01-digital-logic-basics.md             # 数字逻辑
├── 43-pmos-cmos-入门.md                   # PMOS 与 CMOS
├── 44-mos-gate-sd-nwell-入门.md           # Gate/S/D 与 N-Well
├── 55-mos-body-effect-入门.md             # MOSFET 体效应（Body Effect）
├── 56-mos-channel-length-modulation-入门.md # 沟道长度调制效应（CLM）
├── 45-basic-logic-cells-入门.md           # 基本逻辑单元（INV/NAND/DFF…）
├── 57-standard-cell-three-forms-入门.md   # 标准单元三种形式（逻辑/CMOS/棍棒图）
├── 02-verilog-getting-started.md          # Verilog + 项目
├── 03-rtl-synthesis-and-timing.md         # 综合与时序
├── 04-backend-flow-and-signoff.md         # 后端流程
├── 05-openlane-setup-guide.md             # OpenLane 实操
├── 06-weekly-learning-plan.md             # 周计划
├── 07-interview-questions.md              # 面试题
├── 08-resources-and-career.md             # 资源与求职
├── 09-flip-flop-timing-check-and-path.md  # 触发器与时序路径专题
├── 10-dft-入门.md                         # DFT 入门（选修）
├── 11-cell-delay-and-input-transition.md  # Cell Delay 与 Input Transition
├── 12-pnr-入门.md                         # P&R 入门
├── 13-data-path-入门.md                   # Data Path 入门
├── 14-launch-capture-path-入门.md         # Launch/Capture Path 入门
├── 52-clock-skew-入门.md                  # Clock Skew 概念及影响
├── 15-sdc-入门.md                         # SDC 入门
├── 60-sta-clk-入门.md                     # STA 与时钟 CLK 小白读懂
├── 16-floorplan-入门.md                   # Floorplan 入门
├── 17-io-position-入门.md                 # IO Position 与 IO 类型
├── 18-cell-delay-slew-load-入门.md          # Cell Delay、Slew 与 Load
├── 19-dfm-入门.md                         # DFM 可制造性设计
├── 20-signoff-入门.md                     # Signoff 签核
├── 21-starrc-入门.md                      # StarRC 寄生提取
├── 21-sta-input-files-入门.md             # STA 输入文件
├── 22-sta-checks-入门.md                  # STA 检查类型
├── 23-cortex-a7-mpcore-架构入门.md        # Cortex-A7 MPCore 架构
├── 24-cts-入门.md                         # CTS 时钟树综合
├── 25-physical-verification-入门.md       # 物理验证
├── 26-gds-入门.md                         # GDS 版图交付
├── 27-power-integrity-入门.md             # Power Integrity 电源完整性
├── 46-ir-drop-入门.md                     # IR Drop 电源压降
├── 28-vdd-vss-入门.md                     # VDD 与 VSS 电源与地
├── 53-metal-stack-入门.md                 # Metal Stack 金属层叠与绕线规划
├── 29-logic-equivalence-入门.md           # Logic Equivalence 逻辑等价性
├── 30-rtl2gds-flow-and-tools-入门.md      # RTL2GDS 流程与工具链
├── 31-backend-file-formats-入门.md        # LEF/DEF/SDC/lib/STA/QRC/Netlist
├── 32-data-setup-入门.md                  # Data Setup 物理设计数据准备
├── 33-drc-rule-deck-入门.md               # DRC Rule Deck 设计规则检查
├── 34-tcl-入门.md                         # Tcl 脚本入门（set/list/puts）
├── 59-synopsys-tcl-入门.md                # Synopsys Tcl（get_ports、Design Object）
├── 35-digital-ic-design-flow-入门.md      # 数字 IC 全流程（前端/后端）
├── 36-standard-cell-library-入门.md       # 标准单元库（组合/时序）
├── 54-standard-cell-naming-入门.md          # 标准单元命名规则
├── 37-row-site-入门.md                    # Row 与 Site 摆放网格
├── 38-port-terminal-pin-入门.md           # Port、Terminal、Pin
├── 39-setup-hold-入门.md                  # Setup 与 Hold 建立/保持时间
├── 40-delay-calculation-models-入门.md    # 延迟计算模型（Cell/Interconnect）
├── 47-rc-model-入门.md                    # RC 模型（R/Cc/Cs 与 Net Delay）
├── 48-pvt-入门.md                         # PVT 工艺角与多角 STA
├── 49-ocv-入门.md                         # OCV/AOCV/POCV 片内偏差
├── 50-crpr-入门.md                        # CRPR/CPPR 公共路径悲观移除
├── 51-backend-glossary-入门.md            # IC 后端基本概念与专业术语速查
├── 41-sta-timing-paths-入门.md            # STA Step 1：四种 Timing Paths
├── 42-pll-入门.md                         # PLL 锁相环入门
└── 58-clock-divider-circuit-入门.md       # 时钟分频电路原理图读图

notes/
├── README.md                              # 笔记索引
└── 01-lib-library-guide.md                # Liberty 库详解
```


## Prompt

你作为一个资深的 数字IC后端工程师，我在转行IC数字后端工程师


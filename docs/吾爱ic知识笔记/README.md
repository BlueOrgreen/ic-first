# 吾爱 IC 知识笔记

> 来源：吾爱 IC 训练营培训视频 PPT + 学习问答整理

## 与主线文档的关系

```
docs/              → 系统学习路线（按专题推进）
吾爱ic知识笔记/    → 训练营课件笔记 + 日常问答沉淀
面试汇总/          → 面试场景下的问题拆解
```

建议配合 [35 - 数字 IC 设计全流程](../35-digital-ic-design-flow-入门.md) 和 [51 - 后端术语速查](../51-backend-glossary-入门.md) 阅读。

## 入门攻略

| 文档 | 主题 |
|------|------|
| [40 天 Innovus 后端入门攻略](./40-day-innovus-backend-roadmap.md) | 入门 7 指标、Innovus 核心命令、Flow 引导与优化 |

## 笔记目录

| 日期 | 文档 | 主题 |
|------|------|------|
| 2026-10-14 | [Physical Signoff：物理签核](./signoff/physical-signoff.md) | 造得出 vs 跑得快；Calibre DRC/LVS/ERC + IR/EM，与 Timing Signoff 双 clean 出片 |
| 2026-10-12 | [T28nm 面试问答：模块/自做比例/节点规模](./jl/t28nm-interview-project-qa.md) | 28nm 九成自己做、12nm 六四开；A7 top 名 vs 子模块 |
| 2026-09-22 | [IR Drop 与 CDC](./基本概念/ir-drop-and-cdc.md) | 电源压降门变慢 vs 跨时钟亚稳态；一个后端物理问题、一个前端逻辑问题 |
| 2026-09-20 | [Isolation Cell（power gating）](./基本概念/isolation-cell.md) | 关断域输出钳 0/1，防下游 X；像 BUF 多 clamp 使能 |
| 2026-09-18 | [CTS 脚本（CCOpt 建树）](./cts/cts-command.md) | 从命令集合迁入；restore preCTS → `ccopt_design -cts` → skew 报告 |
| 2026-09-18 | [Place 后用 timing 验 Macro](./floorplan_opt/placement-timing-check-macro.md) | mem 相关 path group + net delay；optDesign 救不了 Fixed Macro |
| 2026-09-18 | [从 path 判断 Macro 摆错](./floorplan_opt/path-judge-macro-placement.md) | 名字同岛 / delay 构成 / GUI 飞线；all WNS 对组 |
| 2026-09-18 | [摆放与优化 Floorplan](./floorplan_opt/floorplan-place-and-opt.md) | 骨架 vs place；对症回改 Macro 或 optDesign |
| 2026-09-17 | [DRC：M1.EN.9 via 包边与 cell edge spacing](./drc/m1-en9-cell-edge-spacing.md) | Place 前 `specifyCellEdgeType` / `specifyCellEdgeSpacing` 拉开相邻 cell |
| 2026-09-17 | [T12nm：TCD / ICOVL / Clamp](../T12nm/floorplan/tcd-icovl-cell.md) | DTCD+2.18μm blockage；ICOVL 先插；Clamp ESD <0.1Ω |
| 2026-09-17 | [T12nm：保存 Floorplan](../T12nm/floorplan/save-floorplan.md) | `saveFPlan`/`defOut`；QA：Tap Verify + Base Layer Calibre DRC |
| 2026-07-09 | [培训笔记（一）](./2026_07_09/one-2026-07-09.md) | Block 级实现全流程、Signoff、学习资源 |
| 2026-07-10 | [培训笔记（二）](./2026_07_10/two-2026-07-10.md) | Standard Cell、LEF、Physical Cell、Timing |
| 2026-07-10 | [Transition / Cap / Fanout](./2026_07_10/timing-constraint-transition-cap-fanout.md) | Timing Constraint 三概念与相互制约 |
| 2026-07-12 | [1P10M 含义](./2026_07_12/metal-stack-1p10m.md) | Metal Stack 命名拆解 |
| 2026-07-13 | [FEOL 与 BEOL](./2026_07_13/feol-beol-basic-concepts.md) | 前道 / 后道概念 |
| 2026-07-13 | [NDR 与时钟树综合](./2026_07_13/ndr-in-cts.md) | NDR 定义及在 CTS 中的作用 |
| 2026-07-13 | [ICG 时钟门控](./2026_07_13/icg-clock-gating.md) | ICG 原理、流程与 STA 检查 |
| 2026-07-14 | [PreCTS 与 PostCTS](./2026_07_14/prects-postcts.md) | CTS 前后阶段划分及 uncertainty 差异 |
| 2026-07-14 | [Skew 与 RC](./2026_07_14/skew-and-rc.md) | Skew 定义及与互连 RC 的关系 |
| 2026-07-14 | [SI Analysis：Crosstalk](./2026_07_14/si-analysis-crosstalk.md) | 串扰、Aggressor/Victim、Cc、Delta Delay |
| 2026-07-14 | [ChipFinish 后 DIODMY / OD.S.14](./排查记录/chipfinish-drc-diodmy-ods14.md) | 排查记录：两类 DRC 能否忽略 |
| 2026-07-15 | [Innovus get_clocks ck_gclkt](./排查记录/innovus-get-clocks-ck-gclkt.md) | 排查记录：set_clock_uncertainty 找不到时钟 |
| 2026-08-13 | [Powerplan VDD Open×25](./排查记录/powerplan-vdd-open-missed-globalnetconnect.md) | 漏 globalNetConnect 导致 Connectivity Open |
| 2026-07-15 | [LEF / Tech LEF / .lib](./基本概念/lef-lib-techlef.md) | 三类库文件内容与作用 |
| 2026-07-26 | [Course1 图片汇总](./2026_07_26/course1.md) | 后端流程、脚本案例、设计导入等 |
| 2026-07-26 | [MMMC](./2026_07_26/multi_mode_multi_corner.md) | Multi-Mode Multi-Corner |
| 2026-07-27 | [Module Constraint](./2026_07_27/module-constraints-softguide-fence.md) | Soft Guide / Guide / Region / Fence |
| 2026-07-29 | [时序库 .lib](./2026_07_29/timing-lib-cell-delay.md) | cell delay 查表、lib 内容 |
| 2026-07-29 | [add Tie Cell 作用](./2026_07_29/add-tie-cell.md) | TieHI/TieLO：提供恒定 0/1 |
| 2026-08-01 | [Tie Cell 与 addTieHiLo](./2026_08_01/tiecell-and-addTieHiLo.md) | 概念 + Innovus Tcl 添加 / 确认 |
| 2026-08-04 | [Net 长与 Transition / Buffer](./2026_08_04/net-long-transition-buffer.md) | 线长→tran 大→插 buffer |
| 2026-08-04 | [Clock Path 与 Data Path](./2026_08_04/clock-path-and-data-path.md) | 时钟路径 / 数据路径与 setup·hold |
| 2026-08-04 | [PT 后改 clock uncertainty](./2026_08_04/pt-modify-clock-uncertainty.md) | 签核不过能否靠改 uncertainty |
| 2026-08-04 | [WNS/TNS path group 报告分析](./2026_08_04/wns-tns-pathgroup-report-analysis.md) | reg2reg/mem*/reg2cg 与 DRV |
| 2026-08-08 | [Course：FPR/work 目录](./2026_08_08/course.md) | T28 项目 pwd 与 FPR/work 含义 |
| 2026-08-08 | [DRC 与加不上 Power Via](./2026_08_08/drc-cannot-add-power-via.md) | 为何有 DRC 时 power via 插不进去 |
| 2026-08-08 | [Interactive ECO 插 Buffer 解 Fanout](./2026_08_08/interactive-eco-fix-fanout.md) | Add Repeater / Offload 操作步骤 |
| 2026-08-08 | [Global Net Connect 与信号/PG](./2026_08_08/global-net-connect-signal-vs-pg.md) | 何时做、逻辑绑定、信号线 vs PG |
| 2026-08-08 | [Pin Shapes 是什么](./2026_08_08/pin-shapes.md) | 引脚金属几何；LEF 落点才能布线/接电 |
| 2026-08-08 | [`dtmf.ccopt` 引导 CTS](./2026_08_08/dtmf-ccopt-cts.md) | ccopt 配置 vs `ccopt_design` 执行 |
| 2026-08-08 | [Violation Browser 三类 DRC](./2026_08_08/violation-browser-drc-types.md) | NanoRoute / Verify / checkPlace |
| 2026-08-08 | [Violation Browser 优先看 Short](./2026_08_08/violation-browser-priority-short.md) | Metal_Short 优先于其它几何违例 |
| 2026-08-11 | [StarRC 下 `make run_bc` / `run_wc`](./starrc/starrc-make-run-bc.md) | BC/WC 两角 RC 抽取 → SPEF → PT |
| 2026-08-11 | [Innovus vs PT Uncertainty](./starrc/innovus-vs-pt-uncertainty-consistency.md) | 实现更严；uncertainty 大约 10～20 ps |
| 2026-08-18 | [OCV 与 CRPR](./2026_08_18/ocv-and-crpr.md) | 片上偏差、derate 对 Timing 的影响与 CRPR 去悲观 |
| 2026-09-15 | [CTS：clock inv 长树 / vs buffer / 为何 LVT](./cts/clock-inverter-lvt-cts.md) | inv 极性与 double switching；LVT「快」= cell delay↓，非 net RC |
| 2026-09-18 | [CTS 脚本实录（CCOpt · 截图识别）](./cts/cts-ccopt-script.md) | restore preCTS → NDR trunk → `ccopt_design -cts` → save CTS.enc |
| 2026-08-24 | [后端做 CTS 时会做哪些事情](./cts/cts-task.md) | CTS 各阶段 + §7 课程实验（Buf/Inv、Macro sink、Latency/Hold） |
| 2026-08-24 | [CTS 概念串讲：Clock Domain / Skew Group / Useful Skew](./cts/basic.md) | 核心概念、Skew 正负与 Setup·Hold、Useful Skew 本质 |
| 2026-08-27 | [verifyConnectivity 的 regular 与 special](./2026_08_20/verify-connectivity-regular-vs-special.md) | 信号网络 vs PG 网络两类连接性检查 |
| 2026-08-27 | [hold 报告的 Beginpoint / Endpoint](./2026_08_20/beginpoint-endpoint-in-timing-report.md) | 路径两头引脚定义与报告字段归属 |
| 2026-08-28 | [Routing DRC 按数量分级处理](./routing/routing-drc-count-strategy.md) | ≤100 手工修 / 几百上报 / 成千上万回 floorplan·placement |
| 2026-08-28 | [hold buf 插多了会影响 routing 吗](./routing/hold-buf-impact-on-routing.md) | 吃布线资源 → congestion/DRC → 反噬时序；四种应对手段 |
| 2026-09-12 | [PostRoute Opt 脚本（route-opt）](./routing/route-opt-task.md) | SI-aware；先 setup 再 hold；`postRoute_final` |
| 2026-08-29 | [插 filler 和插 dummy 分别解决什么](./chipFinish/filler-cell-vs-dummy-metal.md) | filler 保 N-Well/rail 连续；dummy 保 metal density 满足 foundry |
| 2026-08-29 | [ChipFinish 实操命令实录（截图识别）](./chipFinish/chipfinish-commands.md) | restore → 插 decap/filler → 验证 → 导 netlist/DEF/GDS 完整脚本 |
| 2026-08-30 | [Powerplan 实操命令实录（截图识别）](./operation/0830/powerplan-commands.md) | globalNetConnect → M7/M8/M9 stripe → sroute；后验证 + 导 GDS 预检 Calibre DRC；M8/M9 未打 via 排查 |
| 2026-08-30 | [Pin 摆放实操命令实录（截图识别）](./operation/0830/pin-placement-commands.md) | editPin 全 pin 摆 M6 右边界；回显判读 Successfully spread [1498] pins |
| 2026-09-04 | [Placement 后 timeDesign -preCTS（截图识别）](./placement/placement-timedesign-prects-0904.md) | cortexa7core：WNS −0.010；overflow 0.01%；hotSpot 0.00 |
| 2026-09-08 | [`place_opt_design` 做了哪些事情](./placement/place-opt-design.md) | 粗摆+细化+timing/拥塞/DRV/面积功耗优化；ideal clock |
| 2026-09-10 | [Place 阶段要注意什么](./placement/place-stage-checklist.md) | setup/DRV + congestion/density；留余量；不主看 DRC/hold |
| 2026-09-10 | [PlaceMode：Scan / congEffort / Density / Gap](./placement/place-mode-detail.md) | 四旋钮详解；与 checklist 互链 |
| 2026-09-11 | [Case：Memory Hold Buf 多（Thold 大）](./hold_opt/case-memory-thold-large-shorten-clock.md) | skew 不大；Clock ECO+ecoRoute / 回 CTS 做短树 |
| 2026-09-11 | [修复 Hold Violation 的方法](./hold_opt/fix-hold-violation.md) | data/clock/约束；ECO 做短 capture；setup→DRV→hold |
| 2026-09-08 | [修复 Setup Violation 的方法](./setup_opt/fix-setup-violation.md) | data/clock/DRV/约束；各阶段工具与口诀 |
| 2026-09-08 | [加 Buffer 怎么加快 Data Path](./setup_opt/buffer-speedup-data.md) | 切长线换 RC/tran；与 setup 总览互链 |
| 2026-09-08 | [Useful Skew：故意调 Skew 利 Setup](./setup_opt/useful-skew-setup.md) | 正 skew；加长 capture / 缩短 launch |
| 2026-09-08 | [Clock Buffer 与 insertion_delay](./setup_opt/clock-buffer-insertion-delay.md) | 插哪枝才正 skew；正数做短/负数做长 |
| 2026-09-09 | [PostCTS：setup 优化脚本（截图）](./postCTS-opt/postcts-opt-setup-script.md) | restore CTS→propagated/derate→`optDesign -postCTS -setup` |
| 2026-09-09 | [hold 模式 + report_timing -to buf](./postCTS-opt/setanalysismode-hold-report-timing.md) | `setAnalysisMode -checkType hold`；定点报经该 buf 的 hold |
| 2026-09-05 | [阈值电压与 LVT / RVT（Multi-Vt）](./2026_09_05/threshold-voltage-lvt-rvt.md) | \(V_t\) 含义；LVT/RVT/SVT/HVT；关键路径低 Vt、其余高 Vt |
| 2026-09-06 | [Special Route 与 Signal Route](./2026_09_05/special-route-vs-signal-route.md) | `sroute` 布 PG；signal route 布逻辑信号 |
| 2026-09-06 | [Floorplan：Base Layer DRC 与 checkPlace](./drc/floorplan-base-layer-drc-checkplace.md) | 前道几何早查；`checkPlace` 查摆放合法性 |
| 2026-09-06 | [Routing：Detour / Congestion / 插 Buffer](./2026_09_05/routing-detour-congestion-buffer.md) | 三者闭环；修时序可能转成物理债 |
| 2026-09-14 | [PT 任务：输入 / MMMC / rpt 检查](./pt/pt-task.md) | cell+net delay+SDC；delay corner→analysis view；反标→check_timing→setup/hold/DRV/noise/XT |
| 2026-09-06 | [PT：constraint→timing→选 net→NDR 排查](./pt/pt-command.md) | max.rpt 找 `A[6]`；detail 看大 delay；fanout=1 疑 net cap；M2/M3→NDR |
| 2026-09-06 | [PT：缩短 Launch Clock 修 Setup（方案 2）](./pt/setup-shorten-launch-clock.md) | 先查 FF `/D` margin；`full_clock` 看树；跳过 inv/buf 做短 launch |
| 2026-09-13 | [PT：Memory Hold 大 · DMSA 插 Buf 后 Clock ECO 做短](./pt/memory-hold-dmsa-clock-eco-shorten.md) | 绕线恶化→回 CTS / ECO；disconnect CTS_20→接前级 inv |
| 2026-09-13 | [PT：芯片 DMSA 是修什么的](./pt/dmsa-what-it-fixes.md) | 多角修 leakage/setup/DRV/hold；不修几何 DRC |
| 2026-09-13 | [PT：Setup 负 slack · full_clock 与做长 Capture](./pt/setup-full-clock-lengthen-capture.md) | `rpt2`+gvim；A launch/B capture；做长 B 先查下一级 |
| 2026-09-15 | [DMSA：何时做 / 怎么做 / 闭环到 chipFinish](./DMSA/dmsa-when-how-loop-chipfinish.md) | 多角 ECO 四步；pteco 落地；Route→RC→PT→DMSA 循环至过再 chipFinish |
| 2026-09-14 | [DMSA：`pteco.tcl` PT→Innovus 落地](./DMSA/pteco-tcl-refineplace-ecoroute.md) | 转 ECO→refinePlace→ecoRoute→存盘→RC→PT；迭代至收敛再 chipFinish |
| 2026-09-13 | [DMSA：`run_dmsa.tcl` 四步命令实录](./DMSA/run-dmsa-tcl-four-steps.md) | leakage→setup→max_tran→hold；截图转录（picture-tcl） |
| 2026-09-06 | [DMSA 与 ECO：`run_dmsa.tcl` 四步](./eco/dmsa-eco-flow.md) | 多角分析；leakage→setup→tran→hold；`fix_eco_*` + `write_changes` |
| 2026-09-06 | [ecoRoute 是什么、做了什么](./eco/ecoroute.md) | 增量布线；改完网表/摆放后局部重布金属；衔接 DMSA 落地 |
| 2026-09-06 | [Calibre：`merge.tcl` / layout filemerge](./calibre/merge-tcl-filemerge.md) | 设计 GDS + std/SRAM 库 GDS → merged，供 DRC/LVS |


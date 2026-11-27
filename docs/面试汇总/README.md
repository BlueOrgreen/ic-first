# 面试汇总

> 面试向深挖 · 问题 + 解答 · 补充 [07 - 面试基础题](../07-interview-questions.md)

## 与主线文档的关系

```
docs/          → 系统学习路线（按周推进）
面试汇总/      → 面试场景下的「问题拆解 + 概念串讲」
07 面试基础题  → 短问答速记
```

建议先读 [35 - 数字 IC 设计全流程](../35-digital-ic-design-flow-入门.md)，再按需查阅本目录。

## 汇总列表

| 文档 | 主题 |
|------|------|
| [01 - 后端项目经历指标](./01-后端项目经历指标.md) | 有项目经验时要能讲清的工艺、规模、Floorplan、CTS、WNS/TNS、Signoff、ECO 等 |
| [02 - Instance / Cell / Leaf Name](./02-instance-cell-leaf-name.md) | 实例名、单元类型名、叶子名与 PT 属性对照 |
| [03 - PnR 物理概念：Die 到 Stripe](./03-pnr-physical-concepts-die-to-stripe.md) | Rail/Stripe/Tap/Halo/Congestion 等 PnR 物理概念（含原文） |
| [04 - Row / Site / Cell 与 Flip+Abutt](./04-row-site-cell-flip-abutt.md) | Site 与 Cell 关系、N/FS 朝向、flip+abutt 共用 VDD/VSS 电源轨（含图解） |
| [05 - SDC 周期放宽 vs PT 检查](./05-sdc-period-pt-area.md) | 实现用 1.1、签核仍按 1：PT 难易与面积变化（资深面试官视角） |
| [06 - Timing 分析与问题 Path](./06-timing-analysis-problematic-paths.md) | 怎么分析 timing；哪些 path 算真问题（资深后端视角） |
| [07 - Timing Report：Latency 与 CTS](./07-timing-report-latency-cts.md) | Launch/Capture latency 为何不同；propagated 能否判断已做 CTS |
| [08 - Lib 与 LEF](./08-libs-and-lef.md) | lib（时序/功耗）与 lef（物理抽象）区别 |
| [09 - 有效 Setup/Hold（XOR+INV+DFF）](./09-effective-setup-hold-xor-inv.md) | 笔试题：有效 \(T_{setup}/T_{hold}\)，选 C |
| [10 - Congestion：何时看 / Route 后为何不主看](./10-congestion-when-to-check.md) | 预警 vs 结果指标；Placement/GR 必看 |
| [11 - Decap 与 Filler](./11-decap-vs-filler.md) | 填充优先级 Decap>Filler；两者区别 |
| [12 - 不同阶段 clock uncertainty](./12-clock-uncertainty-by-stage.md) | PreCTS/PostCTS/签核怎么设、依据（skew 预算→实测→规范值） |
| [13 - postCTS 的 path 怎么 qualify + all_fanin/fanout](./13-postcts-path-qualify.md) | 五道门判真问题；用 all_fanin/ all_fanout 追扇入扇出找根因 |
| [14 - 温度反转效应](./14-temperature-inversion.md) | 低压角"越冷越慢"：μ 与 Vth 两个反向温度系数谁主导；冷热双温签核 |
| [15 - Place/CTS/Route Timing 一致性](./15-place-cts-route-timing-consistency.md) | 信息台阶（ideal→propagated、估计→提取 RC）+ 递减 margin + 阶段对表 |
| [16 - Target Insertion Delay ≠ Max Transition](./16-cts-insertion-delay-vs-transition.md) | latency 管"什么时候到"（路径延迟），transition 管"边沿长什么样"（斜率/DRV） |
| [17 - Placement 留余量给 CTS/Route](./17-placement-margin-for-cts-route.md) | 正 target slack + uncertainty 台阶 + 资源余量，抵消后两步"现实税" |
| [18 - CTS 的 tree 怎么调](./18-cts-tree-tuning.md) | 报告找症状 → target/buffer/exception/useful skew 旋钮 → 对表复查 |
| [19 - Place 阶段预留 Margin 怎么做](./19-place-margin-how-to.md) | uncertainty 台阶 + derate/OCV/SI 悲观口径 + setupTargetSlack + 物理余量（对照 04_placeopt 脚本） |
| [20 - Slew 是什么、哪些阶段涉及](./20-slew-meaning-and-stages.md) | 边沿陡峭程度；库表征/综合/CTS/布线后/Signoff/SI/功耗/ECO 全流程角色 |
| [21 - 高层走线的好处和缺点](./21-high-layer-routing-pros-cons.md) | 厚宽低阻适合长线/电源/时钟；via 成本高、轨道少、勿与 PG 抢层 |
| [22 - 低功耗设计与 Power Domain](./22-low-power-design-power-domain.md) | ICG/Multi-Vt/PSO/MSMV；AO/可关断/retention；UPF↔PDN |
| [23 - 输入文件 / LEF / GDS](./23-input-lef-gds.md) | 设计输入 vs 物理抽象 vs 完整版图；P&R 用 LEF、流片用 GDS |
| [24 - CTS 前约束 / Shielding / 串扰](./24-cts-pre-constraints-shielding-crosstalk.md) | PreCTS 约束；单边双边 shield；VSS；阶段；buf 解串扰 |
| [25 - Setup / Hold 查哪些 Corner](./25-setup-hold-corners.md) | 慢角 setup、快角 hold；cmax/cmin、SS/FF、RC |
| [26 - 项目中遇到哪些 DRC 问题](./26-project-drc-issues.md) | 分阶段 DRC；假5万条、channel、PG via；数量级策略 |
| [项目典型案例（提纲）](./interview-case.md) | PG Open、模块分布、PR/PT 一致、PPA、DMSA ECO、Calibre 等 8 条 |
| [海光面试笔试题](./海光面试笔试题.md) | Metal Fill 目的等笔试/面试题整理 |

---

[← 返回文档索引](../README.md)

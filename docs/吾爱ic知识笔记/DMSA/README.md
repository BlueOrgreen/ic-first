# DMSA

> PrimeTime DMSA（Distributed Multi-Scenario Analysis）相关笔记：多角 ECO 脚本实录与 Innovus 落地闭环

| 文档 | 主题 |
|------|------|
| [DMSA：何时做 / 怎么做 / 闭环到 chipFinish](./dmsa-when-how-loop-chipfinish.md) | 有用→四步→pteco→RC→PT 循环；确认 Route 后可开 DMSA |
| [`run_dmsa.tcl` 四步命令实录](./run-dmsa-tcl-four-steps.md) | leakage → setup → max_transition → hold（截图转录） |
| [`pteco.tcl`：PT→Innovus + refinePlace/ecoRoute](./pteco-tcl-refineplace-ecoroute.md) | 转换 ECO → refinePlace → ecoRoute → 存盘；与 DMSA 迭代至 timing 收敛再 chipFinish |

相关解析：[DMSA 与 ECO 四步](../eco/dmsa-eco-flow.md) · [DMSA 修什么](../pt/dmsa-what-it-fixes.md) · [ecoRoute](../eco/ecoroute.md)

[← 吾爱ic知识笔记](../README.md)

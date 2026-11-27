# 命令集合

> Innovus / Encounter / PT 等实操命令速查 · 一条命令一篇 · 拆解含义

## 与其它文档的关系

```
吾爱ic知识笔记/  → 概念问答与现象截图
命令集合/        → 单条 Tcl / EDA 命令释义
面试汇总/        → 面试场景问答
```

## 命令列表

| 文档 | 命令摘要 |
|------|----------|
| [选中 Block 并写出 DEF](./select-block-defout-selected.md) | `select_obj [dbGet … subClass block -p2]` → `defOut -selected xxxx.def` |
| [dbGet selected.boxes](./dbget-selected-boxes.md) | `dbGet selected.boxes` 查询当前选中对象的包围盒坐标 |
| [verifyConnectivity special VDD](./verify-connectivity-special-vdd.md) | `verifyConnectivity -type special … -net VDD` 检查电源网连通性 |
| [verify_PG_short](./verify-pg-short.md) | `verify_PG_short -no_routing_blkg` 检查电源地是否短路 |
| [Powerplan 检查命令合集](./powerplan-commnad.md) | globalNetConnect；PG 检查/删除；Innovus 加载 Calibre |
| [verify_drc](./verify-drc.md) | `verify_drc` 设计规则检查（short 之后常接着做） |
| [Tcl：`[]` 与 `$` 展开](./tcl-brackets-and-dollar-expand.md) | `[]` 命令替换；展开/不展开 `$变量` 的含义 |
| [dump_instance 脚本](./dump-instance-proc.md) | 自定义 proc：选中 inst 导出为 `placeInstance … -fixed` |
| [估 Core 面积（dbGet）](./estimate-core-area-dbget.md) | 累加 all/macro/std 面积，按 util 0.65/0.82 估 Floorplan |
| [timeDesign -preCTS](./timedesign-prects.md) | PreCTS 理想时钟时序/DRV/slack 报告，`-outDir ../report` |
| [setPlaceMode](./setplacemode.md) | scan ignore/reorder、`congEffort high`、uniform_density |
| [report_clock_timing -type latency](./report-clock-timing-latency.md) | `report_clock_timing -to <x> -type latency` 报告到某叶端的时钟插入延迟 |
| [report_ccopt_clock_tree_structure](./report-ccopt-clock-tree-structure.md) | `report_ccopt_clock_tree_structure … -file clock_tree.rpt` CTS 后导出时钟树结构查长枝/点对点树 |
| [Clock Debug：最远 Sink / Worst ID Path](./innovus-clock-debug-farthest-worst-id.md) | `findingFarthestSink`（曼哈顿最远）；`highlighting_worst_ID_paths`（高亮最差 ID） |
| [Placement 前脚本（OCV/derate/path）](./placement-command.md) | 04_placeopt：path group、place_opt、Tie、preCTS 存档 |
| [CTS 脚本（CCOpt 建树）](../吾爱ic知识笔记/cts/cts-command.md) | restore preCTS → inv/ICG、NDR trunk、`ccopt_design -cts` → skew 报告 → 存 `CTS.enc` |
| [PostCTS 脚本（setup/hold 优化）](./postcts-command.md) | restoreDesign CTS 存档 → propagated clock/derate → `optDesign -postCTS -setup` → `-fixHold` 策略 → 存档 |
| [直角多边形 Block 边界脚本](./rectilinear-block-boundary.md) | `proc_create_rectilinear_block_boundary`：L 形 die——dbShape 缩边求缺口 + `addObjFPlanCutBox` 挖角 |
| [Floorplan 脚本（create_floorplan）](./floorplan.md) | restore→dontUse→floorPlan/halo→EndCap→**WellTap**→verify→save |

---

[← 返回文档索引](../README.md)

# 吾爱 IC 课程笔记 · Course 1（图片汇总）

> 日期：2026-07-26  
> 来源：课程截图 / 手写笔记整理

本目录收录后端入门流程相关图片：学习 Tips、设计导入（globals / Netlist / SDC）、Netlist → Floorplan → Powerplan → Placement → CTS → Routing（含 Track）、脚本案例、典型专题、Tapcell、项目案例、开发板、EDA 工具与典型问题。

---

## 〇、学习目标

![学习目标](./images/26-learning-objectives.png)

熟悉数字 IC 后端全流程与主流 EDA；能独立做模块级后端；掌握 FinFET（Double Pattern）、低功耗 UPF；目标具备约 2–3 年实现经验口径。

### 学习 Tips

![学习 Tips：尽快走通全流程](./images/27-learning-tips.png)

尽快走通理论+实操全流程；搞清每步「是什么 / 怎么做 / 子步骤 / 评价指标 / 如何优化」；复盘第一遍问题后改约束做第二、三遍；加强脚本练习。

### 全流程思维导图（设计导入 → Floorplan）

![设计导入与 Floorplan 思维导图](./images/28-flow-mindmap-import-floorplan.png)

设计导入：lib/lef、globals & MMMC（Netlist / SDC / QRC / Corner / View）、`init_design`。Floorplan：面积估算、Partition & Pin、Data flow、Memory、Physical Only Cell（EndCap / Tap / Decap / Clamp 等）。

---

## 一、后端流程（手写笔记）

### 1. Netlist（设计导入）

![Netlist 与手绘原理图对照](./images/01-netlist-design-import.png)

综合后门级网表（counter 示例）与手绘逻辑连接对照。

### 2. Floorplan

![Floorplan 面积估算与 Row](./images/02-floorplan-area-estimate.png)

定模块大小/形状、IO 位置；按 cell 面积与 density（如 0.65）估算 die；示意 6μm×8μm、8 条 Row。

### 3. Powerplan

![Power Mesh 到 M1 Rail](./images/03-powerplan-mesh-to-rail.png)

目标：建供电网络、保证 mesh 够壮（等效电阻小）。高层 VDD/VSS（如 M9）经 via 落到 M1 power rail；cell 摆上 row 后 PG pin 与 rail 重合。

### 4. Placement

![Placement：粗摆 → Refine → 时序与拥塞优化](./images/04-placement-coarse-refine-opt.png)

目标：所有 cell 摆进 core，时序与拥塞达标。阶段：Coarse → RefinePlace（逻辑 net 延时由 Early Global Route 估算）→ Timing & Congestion 优化（可插 buffer）。

### 5. CTS（时钟树综合）

![CTS：Clustering → Balance → Clock Net Routing](./images/05-cts-clustering-balance-route.png)

从 clk 起点长树到各 sink；目标路径延时尽量相等且尽量短。阶段：Clustering → Balance（插 clock balance inverter）→ Clock Net Routing。

### 6. Routing

![Routing：Global → Detail → Search & Repair](./images/06-routing-global-detail.png)

逻辑 net → 物理 metal shape；保证时序与 Routing DRC。阶段：Global Route → Detail Route → Search & Repair。

#### Routing Track：Pitch / Width / Space

![Pitch=0.1um，W=Space=0.05um](./images/32-routing-track-pitch.png)

Pitch = 中心到中心（此处 0.1μm）；Width 与 Space 各约 0.05μm；Pref / Non-Pref Routing Track。

---

## 二、项目 / 版图案例

### 7. Calibre DESIGNrev 查看 GDS

![ananke_core merge GDS](./images/07-calibre-designrev-ananke.png)

### 8. T28nm Cortex-A7 Core Floorplan

![T28 Cortex-A7 / 训练营建议 L 型](./images/08-t28-cortexa7-floorplan.png)

含 metal stack、instance 规模、多时钟域等；训练营建议使用 **L 型**模块形状。

### 9. Power Switch / PSO / VDD_LOCAL

![版图标注 power switch 与 VDD_c—VDD_LOCAL](./images/09-power-switch-pso-vdd-local.png)

### 10. Metal Stack 截面

![1P10M / 1P9M 截面](./images/10-metal-stack-cross-section.png)

### 11. SoC：CPU / GPU 子系统对照

![物理 Floorplan 与逻辑分区](./images/11-soc-cpu-gpu-floorplan.png)

---

## 三、开发板与规格（RV1126）

### 12. 开发板接口信息

![Toybrick RV1126 开发板接口](./images/12-rv1126-devboard-io.png)

### 13. 规格参数

![RV1126 规格参数表](./images/13-rv1126-specs.png)

四核 Cortex-A7、VPU/NPU（约 2.0 TOPS）、RGA 等。

---

## 四、EDA 与典型问题

### 14. EDA 工具

![Innovus / StarRC / PT / Calibre / Redhawk / Formal](./images/14-eda-tools-list.png)

### 15. 典型问题（后端实现 / 先进工艺）

![典型问题 1–10](./images/15-typical-questions-backend.png)

### 16. 典型问题（项目经历向）

![项目来源、难点、流程、Tcl、Signoff 标准](./images/16-typical-questions-project.png)

---

## 五、脚本案例（新增）

### 17. Same Layer Cut Spacing 违例

![Cut Spacing：Actual 0.0975 / Required 0.11](./images/17-script-cut-spacing-drc.png)

信号 Regular Wire 与 VSS Special Wire 同层 cut 间距不足示例。

### 18. `fix_comp_cell`：替换 FILL / TAP / breaker 类 cell

![Tcl：fix_comp_cell 过程](./images/18-script-fix-comp-cell.png)

选中 `HSBSVT20_FILL_TAPCHABRK_11`，按邻域条件删改并 `addInst` 替换为 `HVCABRK_2/3` 等。

### 19. 替换后版图定位（DECOMP / HVCABRK）

![Attribute + 全局定位](./images/19-script-decomp-hvca-brk.png)

`source` 脚本后，在交叉处查看 `HSBSVT20_FILL_HVCABRK_1` 等 FIXED 实例。

### 20. Memory 信号 pin 上建 S1 RouteBlk

![dbGet SS08* memory + createRouteBlk -layer S1](./images/20-script-mem-s1-routeblk.png)

遍历 memory block，禁止错误朝向；对 signal pin shape 在 **S1** 层建 routing blockage。

### 21. DRC 引导练习（GRSxBAR）

![Check GRSxBAR.S.MDBAR.1 ×55](./images/21-script-drc-grsxbar-guide.png)

可作为练习 / 面试素材；钉钉上还有更多实例。

---

## 六、典型专题与案例

### 22. 典型专题清单

![Floorplan → Signoff 专题列表](./images/23-typical-topics-checklist.png)

含 Floorplan 摆放依据、Powerplan、Placement 评判、CTS QA、PPA、Route DRC、Timing/Physical Signoff、报告解读、Timing 一致性等。

### 23. Clock Tree ECO 案例

![Memory → ICG enable 与时钟 ECO](./images/22-clock-tree-eco-case.png)

Memory 到 ICG（Enable）的数据/控制路径相对时钟路径的 ECO 示意。

### 24. Latch-up / 寄生 SCR 版图示意

![Well/扩散区上交叉耦合路径草图](./images/24-latchup-scr-layout-sketch.png)

版图区域上画出寄生 BJT 交叉耦合形成 SCR 的直观示意。详见 [Tapcell 与 Latch-up](../2026_07_19/tapcell-latchup.md)。

### 25. Congestion 优化案例

![多网汇聚导致拥塞](./images/25-congestion-opt-case.png)

多路 net（A/B/C）汇入同一逻辑口造成局部拥塞的示意。

---

## 七、设计导入详解

### 26. Innovus Input Files

![Input Files for Implementation](./images/29-design-import-input-files.png)

Netlist、SDC、LIB、Tech LEF / Cell LEF、Cap Table 或 QRC、MMMC；另有 IO、Floorplan、CTS Spec、Power Intent（CPF/UPF）等。本课以 LEF/DEF + Innovus DB 为主（非 OA）。

### 27. Design Import GUI ↔ `dtmf.globals`

![GUI 与 globals 变量对应](./images/30-design-import-globals.png)

加载 globals 后自动填入：`init_verilog`、`init_top_cell`、`init_lef_file`、`init_io_file`、`init_pwr_net` / `init_gnd_net`、`init_mmmc_file` 等。

### 28. Netlist 与 SDC

![Netlist 原理图对照 + SDC 要点](./images/31-netlist-and-sdc.png)

网表实例 ↔ 门级原理图；SDC 约束 Timing（兼 Power/Area）：`create_clock` / 虚时钟、`set_input/output_delay`、`set_driving_cell`、`set_multicycle_path`、`set_max_fanout/transition` 等。详见 [SDC 定义与组成](../2026_07_21/sdc-definition-and-composition.md)。

### 29. Tapcell 与 CMOS Inverter 截面

![Tapcell / Well tap 与反相器](./images/33-tapcell-cmos-inverter.png)

N-well→VDD、Psub/P-well→VSS 的 well tap；与 CMOS inverter 源漏栅对应关系。详见 [Tapcell 与 Latch-up](../2026_07_19/tapcell-latchup.md)。

---

## 延伸阅读

- [SDC 定义与组成](../2026_07_21/sdc-definition-and-composition.md)
- [LEF / LIB / TechLEF](../基本概念/lef-lib-techlef.md)

- [Floorplan 要做哪些事情](../floorplan/floorplan-tasks.md)
- [Powerplan 物理供电路径](../powerplan/physical-power-path.md)
- [VDD 与 VDD_LOCAL](../powerplan/vdd-and-vdd-local.md)
- [Placement 看 Timing / Physical](../placement/placement-timing-physical-checks.md)
- [Early Global Router](../2026_07_18/early-global-router.md)
- [Tapcell 与 Latch-up / SCR](../2026_07_19/tapcell-latchup.md)
- [命令集合 · dbGet / select / verify](../../命令集合/README.md)
- [40 天 Innovus 后端路线](../40-day-innovus-backend-roadmap.md)

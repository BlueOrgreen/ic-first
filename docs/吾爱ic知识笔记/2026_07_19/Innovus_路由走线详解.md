# Innovus Route（路由走线）详解

## 一、Route 走线是基于哪些文件

### 1. 核心输入文件

| 文件类型 | 说明 | 作用 |
|---------|------|------|
| **Technology LEF (.lef)** | 工艺层定义文件 | 定义金属层、过孔、设计规则（最小宽度、间距等） |
| **Cell LEF (.lef)** | 单元库文件 | 定义标准单元的引脚位置、形状、金属占用信息 |
| **DEF (.def)** | 设计交换格式文件 | 包含已放置（Placed）的网表、引脚位置、电源网络 |
| **Netlist (.v/.vg)** | Verilog 网表 | 电路连接关系 |
| **SDC (.sdc)** | 时序约束文件 | 时钟定义、输入输出延迟等约束 |
| **MMMC View** | 多模多角视图 | 包含时序库(.lib/.db)、RC寄生参数等 |

### 2. 关键文件详解

#### Technology LEF
```
# 示例结构
LAYER metal1
  TYPE ROUTING
  DIRECTION HORIZONTAL
  PITCH 0.05
  WIDTH 0.024
  ...
END metal1

VIAS VIA1
  LAYERS metal1 metal2
  SIZE 0.06 BY 0.06
END VIA1
```

#### DEF（路由的主要输入）
```
# DEF 包含的关键信息
COMPONENTS          ; 放置后的单元位置和方向
PINS                ; IO 引脚位置
NETS                ; 网络连接关系
VIAS                ; 已有 VIA（如果有）
SPECIALNETS         ; 电源/地网络
```

---

## 二、Route 流程详解

### 整体流程图

```
┌─────────────────────────────────────────────────────────┐
│                    Route 流程总览                        │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  ┌──────────────┐                                       │
│  │ 1. Route 预备 │  读取 DEF/LEF/Netlib，检查设计状态   │
│  └──────┬───────┘                                       │
│         ▼                                               │
│  ┌──────────────┐                                       │
│  │ 2. 设置路由   │  设置路由规则、层约束、DRC规则        │
│  │    约束       │                                       │
│  └──────┬───────┘                                       │
│         ▼                                               │
│  ┌──────────────┐                                       │
│  │ 3. Global     │  全局路由：确定网络的大致走线通道      │
│  │    Route      │  (不实际布线，只规划路径)             │
│  └──────┬───────┘                                       │
│         ▼                                              
│  ┌──────────────┐                                       │
│  │ 4. Track      │  Track Assign: 将网络分配到具体轨道   │
│  │    Assign     │  (确定每条线在金属层的哪一行)         │
│  └──────┬───────┘                                       │
│         ▼                                               │
│  ┌──────────────┐                                       │
│  │ 5. Detail     │  详细路由：实际画出每条金属线和VIA    │
│  │    Route      │  (满足所有 DRC 设计规则)              │
│  └──────┬───────┘                                       │
│         ▼                                               │
│  ┌──────────────┐                                       │
│  │ 6. Post-Route │  后路由优化：修复 DRC、优化时序       │
│  │    优化        │  (插入 Buffer、调整线宽)              │
│  └──────┬───────┘                                       │
│         ▼                                               │
│  ┌──────────────┐                                       │
│  │ 7. 输出       │  导出 GDS/DEF/_SPEF/网表             │
│  └──────────────┘                                       │
│                                                         │
└─────────────────────────────────────────────────────────┘
```

---

## 三、Innovus 操作步骤详解

### 1. Route 准备阶段（TCL 脚本）

```tcl
# ============================================================
# Step 1: 读入设计（如果之前没有加载）
# ============================================================
set init_verilog          "design.v"
set init_top_cell         "top_module"
set init_lef_file         {tech.lef cell.lef}
set init_mmmc_file        "mmmc.tcl"
set init_power_net        {VDD VSS}
set init_ground_net       {VSS}
init_design

# ============================================================
# Step 2: 检查设计状态（确认已完成 Placement）
# ============================================================
report_design_state
# 确认状态显示 "Placed" 或 "CTS" 状态
```

### 2. 设置路由约束

```tcl
# ============================================================
# Step 3: 设置路由层约束
# ============================================================

# 设置信号布线可用的金属层范围
set_route_mode -earlyGlobalMinRoute true
set_route_mode -routeWithTimingDriven true
set_route_mode -routeWithECO true

# 设置信号线可用层（通常 M1-M6 或 M1-M8）
set_route_zrt_global_route_excluded_layer {M1}  ;# 排除 M1 用于信号
set_route_zrt_detail_route_excluded_layer {}

# ============================================================
# Step 4: 设置路由规则（Design Rules）
# ============================================================

# 设置线宽、间距等约束
set_route_zrt_detail_option -postRouteSpreadWire true
set_route_zrt_detail_option -postRouteFixAntenna true
set_route_zrt_detail_option -postRouteMinimizeFloatingWire true

# ============================================================
# Step 5: 设置 Antenna 修复
# ============================================================
set_reroute_net -reroute_after_layer_change true

# ============================================================
# Step 6: 设置 Via 控制
# ============================================================
set_route_zrt_detail_option -viaOptEffort high
set_route_zrt_global_route_opt_effort high
```

### 3. 执行全局路由（Global Route）

```tcl
# ============================================================
# Step 7: 全局路由
# ============================================================

# 方式一：使用 ZRT 引擎（推荐）
route_zrt_global

# 方式二：查看全局路由状态
report_route_zrt_global_stat

# 方式三：全局路由优化
route_zrt_global -effort high
```

#### GUI 操作（全局路由）：
1. 菜单栏 → **Route** → **Global Route**
2. 或在 Command Window 输入：`route_zrt_global`
3. 等待完成（观察 log 输出）
4. 查看全局路由拥塞图：
   - 菜单 → **Display** → **Congestion Map**

### 4. Track Assign

```tcl
# ============================================================
# Step 8: Track 分配
# ============================================================

# ZRT 引擎会自动处理，无需单独命令
# 如果需要手动触发：
route_zrt_track_assign
```

#### GUI 操作：
1. 菜单 → **Route** → **Track Assign**（通常 Global Route 后自动执行）
2. 或 Command Window：`route_zrt_track_assign`

### 5. 详细路由（Detail Route）

```tcl
# ============================================================
# Step 9: 详细路由
# ============================================================

# 基本详细路由
route_zrt_detail

# 带时序驱动的详细路由（推荐）
route_zrt_detail -timingEffort high

# 高努力级别路由
route_zrt_detail -effort high -timingEffort high
```

#### GUI 操作（详细路由）：
1. 菜单 → **Route** → **Detail Route**
2. 或在 Command Window 输入：
   ```tcl
   route_zrt_detail -effort high
   ```
3. 观察进度条和 log 输出

### 6. 后路由优化（Post-Route）

```tcl
# ============================================================
# Step 10: DRC 修复
# ============================================================
set_route_zrt_detail_option -postRouteFixAntenna true
route_zrt_detail -fix_drc

# ============================================================
# Step 11: 后路由时序优化
# ============================================================
setAnalysisMode -analysisType onChipVariation
setOptMode -fixDRC true
setOptMode -fixFanoutLoad true
optDesign -postRoute -hold
optDesign -postRoute -setup

# ============================================================
# Step 12: 最终 DRC 检查
# ============================================================
report_drc
report_route_zrt_detail_stat
```

#### GUI 操作（Post-Route）：
1. 菜单 → **Optimization** → **Post Route Opt**
2. 选择 **Hold Optimization** → 运行
3. 选择 **Setup Optimization** → 运行
4. 菜单 → **Verify** → **DRC** → 运行 DRC 检查

### 7. 查看路由结果

```tcl
# ============================================================
# Step 13: 生成报告
# ============================================================

# 查看路由统计
report_route_zrt_detail_stat
report_route_utilization
report_timing -summary
report_drc

# ============================================================
# Step 14: 导出结果
# ============================================================

# 导出 DEF（包含路由信息）
write_def -version 5.8 -output routed_design.def

# 导出 SPEF（寄生参数）
extractRC
write_parasitics -spef_file routed_design.spef

# 导出网表
write_verilog -o routed_design.v

# 导出 GDS
streamOut design.gds -mapFile gds2.map
```

---

## 四、Innovus GUI 操作全流程

### 步骤 1：打开设计
```
File → Open Design → 选择 DEF + Netlist
```

### 步骤 2：进入 Route 模式
```
主菜单栏 → Route
```

### 步骤 3：设置路由参数
```
Route → Route Settings → 打开设置面板

┌─────────────────────────────────────────┐
│         Route Settings                  │
├─────────────────────────────────────────┤
│ ☑ Timing Driven                         │
│ ☑ Antenna Fix                           │
│ ☑ Post Route Optimization               │
│                                         │
│ Effort Level: [High]                    │
│                                         │
│ Excluded Layers:                        │
│   [ ] M1   [ ] M2   [ ] M3             │
│   [ ] M4   [ ] M5   [ ] M6             │
└─────────────────────────────────────────┘
```

### 步骤 4：执行路由
```
Route → Global Route     (先执行)
Route → Detail Route     (再执行)
```

### 步骤 5：查看结果
```
# 查看拥塞热力图
Display → Congestion Map

# 查看 DRC 违规
Verify → DRC → Run DRC

# 查看时序
Timing → Report Timing
```

### 步骤 6：导出
```
File → Save → DEF (with routing)
File → Export → SPEF
File → Export → Verilog
```

---

## 五、常见问题与技巧

### 1. 拥塞（Congestion）问题
```
# 查看拥塞
report_route_zrt_global_stat -congestion

# 解决方法：
# 1. 优化布局（Placement）
# 2. 添加布线阻挡层（Routing Blockage）
# 3. 调整模块位置
# 4. 降低模块利用率
```

### 2. DRC 违规修复
```tcl
# 检查 DRC
report_drc -limit 100

# 自动修复
route_zrt_detail -fix_drc

# 手动 ECO 修复
ecoAddRoute -net net_name -metal M3 -point {x1 y1} -point {x2 y2}
```

### 3. VIA 问题
```tcl
# VIA 冲突修复
route_zrt_detail -viaOptEffort high

# 查看 VIA 统计
report_route_zrt_detail_stat -via
```

### 4. 关键命令速查
| 命令 | 说明 |
|------|------|
| `route_zrt_global` | 全局路由 |
| `route_zrt_detail` | 详细路由 |
| `report_route_zrt_detail_stat` | 路由统计 |
| `report_drc` | DRC 报告 |
| `optDesign -postRoute` | 后路由优化 |
| `extractRC` | 提取寄生参数 |
| `write_parasitics` | 导出 SPEF |

---

## 六、Route 阶段常见 Log 输出解读

```
--------------------------------------------------------------
# 全局路由 Log 示例
--------------------------------------------------------------
[INFO] Starting Global Route...
[INFO] Layer H (M2) capacity: 0.85
[INFO] Layer V (M3) capacity: 0.82
[INFO] Global routing completed.
[INFO] Congestion: X=12 Y=8  (非零表示有拥塞)

--------------------------------------------------------------
# 详细路由 Log 示例  
--------------------------------------------------------------
[INFO] Starting Detail Route...
[INFO] Routing 50000 nets...
[INFO] DRC violations: 0
[INFO] Detail route completed successfully.
```

---

## 七、总结

| 阶段 | 命令 | 作用 |
|------|------|------|
| **Global Route** | `route_zrt_global` | 规划网络路径，不实际布线 |
| **Track Assign** | (自动) | 分配金属轨道 |
| **Detail Route** | `route_zrt_detail` | 实际画线，满足 DRC |
| **Post-Route** | `optDesign -postRoute` | 修复 DRC/时序 |

**核心文件**：Technology LEF + Cell LEF + DEF + Netlist + SDC + MMMC

**路由本质**：根据电路连接关系（Netlist）和已放置的单元位置（DEF），在满足工艺设计规则（LEF）的前提下，自动完成金属线和 VIA 的连接。

# Floorplan - init_design 输入与输出

---

## Q1：Floorplan 的 init_design 输入是什么？

### 核心输入文件

| 文件类型 | 说明 | 必需 |
|----------|------|------|
| **Netlist (.v)** | 综合后的门级网表 | ✅ |
| **Technology LEF (.lef)** | 工艺层定义、设计规则 | ✅ |
| **Cell LEF (.lef)** | 标准单元物理信息（尺寸、引脚位置） | ✅ |
| **Floorplan DEF (.def)** | 已有的 floorplan（可选，import 用） | 可选 |
| **MMMC View** | 时序库 (.lib/.db)、RC 参数 | ✅ |
| **SDC (.sdc)** | 时序约束 | ✅ |

### Innovus init_design 输入方式

**方式一：从零开始创建 Floorplan**
```tcl
set init_verilog          "design.v"
set init_top_cell         "top_module"
set init_lef_file         {tech.lef stdcell.lef macro.lef}
set init_mmmc_file        "mmmc.tcl"
set init_power_net        {VDD}
set init_ground_net       {VSS}
init_design
```

**方式二：Import 已有 Floorplan**
```tcl
# 已有 floorplan DEF
set init_verilog          "design.v"
set init_top_cell         "top_module"
set init_lef_file         {tech.lef stdcell.lef macro.lef}
set init_mmmc_file        "mmmc.tcl"
set init_power_net        {VDD}
set init_ground_net       {VSS}
set init_cpf_file         "power.cpf"      ;# 电源域定义（可选）
set init_import_mode      {-treatUndefinedCellAsBbox 0}
init_design -import

# 或直接读取 DEF
defIn floorplan.def
```

### 输入文件关系图

```
┌─────────────────────────────────────────────────────────┐
│                    init_design 输入                       │
├─────────────────────────────────────────────────────────┤
│                                                         │
│   ┌──────────┐      ┌──────────┐                        │
│   │  .v 网表  │      │  .lef    │                        │
│   │ (逻辑连接)│      │ (物理规则)│                        │
│   └────┬─────┘      └────┬─────┘                        │
│        │                 │                              │
│        ▼                 ▼                              │
│   ┌──────────────────────────┐                          │
│   │       init_design        │                          │
│   └──────────────────────────┘                          │
│        │                 │                              │
│        ▼                 ▼                              │
│   ┌──────────┐      ┌──────────┐                        │
│   │  .def    │      │  .sdc    │                        │
│   │(floorplan)│     │ (时序约束)│                        │
│   └──────────┘      └──────────┘                        │
│                                                         │
└─────────────────────────────────────────────────────────┘
```

### 各文件作用详解

| 文件 | 在 init_design 中的作用 |
|------|------------------------|
| **Netlist** | 定义电路逻辑连接关系，工具知道有哪些 cell 和 net |
| **Tech LEF** | 定义金属层、VIA、设计规则（最小间距/宽度） |
| **Cell LEF** | 定义标准单元尺寸、引脚位置、metal blockage |
| **MMMC** | 提供时序分析所需的 .lib 库文件 |
| **SDC** | 定义时钟、输入输出延迟等约束 |
| **Floorplan DEF** | 预定义的 floorplan（可选，import 时使用） |

### 注意事项

1. **LEF 顺序**：Tech LEF 必须在 Cell LEF 之前
2. **电源网络**：如果已有 power strap，可通过 DEF import
3. **Macro LEF**：如果设计中有 SRAM/PLL，需要包含其 LEF

---

## Q2：Floorplan 的 init_design 输出是什么？

### 主要输出内容

| 输出项 | 说明 |
|--------|------|
| **Die Area** | 芯片边界定义 (`DIEAREA`) |
| **Core Area** | 标准单元可摆放区域 |
| **Rows** | 标准单元行定义 (`ROW`) |
| **Tracks** | 金属层走线轨道 |
| **Macro Placement** | SRAM、PLL 等大块 IP 的位置 |
| **IO Pin Location** | 引脚物理坐标 (`PINS`) |
| **Power Network** | 电源环、电源条 (`SPECIALNETS`) |
| **Placement Blockages** | 禁摆区域 |
| **Routing Blockages** | 禁布线区域 |

### DEF 文件结构示例

```
DESIGN design_name
DIEAREA (0 0) (2000 2000)

ROW ROW_0 core_90nm 0 0 N DO 1000 BY 1 ...

PINS
  - + NET clk + DIRECTION INPUT + PLACED (0 500) N
  - + NET data_in + DIRECTION INPUT + PLACED (0 800) N
  ...
END PINS

SPECIALNETS
  - VDD ( )
    + USE POWER
    + ROUTED M1 ( 100 500 ) ( 1900 500 )
    ...
END SPECIALNETS
```

### Innovus 中的操作流程

```tcl
# 初始化设计
init_design

# 查看 floorplan 信息
report_design
report_design_state

# 导出 DEF
write_def -version 5.8 -output floorplan.def
```

### 核心理解

`init_design` 的输出是一个"空壳"的物理框架，只有边界、电源、IO，**没有标准单元**（标准单元在 Placement 阶段才放入）。

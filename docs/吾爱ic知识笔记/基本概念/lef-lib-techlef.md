# LEF、Tech LEF、.lib、DEF 这些文件是什么

> 日期：2026-07-15  
> 来源：学习问答整理  
> 补充：2026-09-04 增加 DEF（Design Exchange Format）说明

---

## 问题

LEF、lib、Tech LEF 这些文件是什么？各自内容和作用是什么？  
补充：标准单元 lib 和 Macro lib 有什么区别？  
再补充：DEF 是什么文件？描述了什么？和 LEF 有什么区别？

---

## 解答

前三类是进后端（综合 / P&R / STA）要用的**库 / 模型文件**；**DEF** 则是某次 P&R 之后（或过程中）写出的**本设计物理结果**，管的事不同：

| 文件 | 管什么 | 给谁用 |
|------|--------|--------|
| **Tech LEF** | 整片芯片的**工艺规则**（层、线宽、via、site、track） | P&R |
| **Cell LEF**（常说的 LEF） | 每个单元的**物理外形**（多大、pin 在哪、哪里不能走线） | P&R |
| **.lib（Liberty）** | 每个单元的**时序 / 功耗 / 逻辑功能** | 综合、STA |
| **DEF** | **本设计**里单元放哪、IO 在哪、线怎么走（物理实现快照） | P&R 交接、StarRC/QRC、部分 PV |

口诀：**Tech LEF = 工艺场地规则；Cell LEF = 积木外观；.lib = 积木跑多快、耗多少电；DEF = 这颗设计已经摆好/布好的图纸。**

---

## 1. Tech LEF（Technology LEF）

**定义：** 描述**工艺与布线环境**的 LEF，不描述某个 NAND/INV 的外形细节，而是告诉工具「这片硅该怎么摆、怎么绕线」。

专业术语: 描述芯片工艺的信息文件，包含层定义、设计规则、布线约束等，其文件内容有 Layer、via、site、routing track、间距等设计规则

**典型内容：**

| 内容 | 作用 |
|------|------|
| **LAYER**（M1/M2…、via） | 金属层属性：ROUTING / CUT、最小线宽等 |
| **VIA / VIARULE** | 层间通孔怎么打 |
| **SITE** | 标准单元最小摆放格子（宽×高）→ 决定 **Row** 高度 |
| **Routing Track 相关规则** | 优先方向、pitch、offset → 决定布线轨道 |
| 部分 **设计规则** | 间距等（具体以 foundry 交付为准） |

`SITE` 示例：

```text
SITE coresite
  SYMMETRY Y ;
  CLASS core ;
  SIZE 0.660 BY 5.040 ;
END coresite
```

**作用：** Floorplan 分 row、Placement 卡格子、Routing 走 track——**整颗芯片共用同一份 Tech LEF**。

### 专业术语补充

| 关键字 | 含义 |
|--------|------|
| **LAYER** | Routing layer（M1-Mn）、Cut layer（VIA）、非布线层（标记为 OBS） |
| **SITE** | 标准单元行的基本 placement 网格（width × height），决定 **row pitch** |
| **VIARULE / VIA** | 层间通孔定义，包含金属包围区（enclosure）和最小间距 |
| **DIRECTION** | 各层优先布线方向（HORIZONTAL/VERTICAL） |
| **PITCH / OFFSET** | Routing track 中心距与偏移，决定布线网格 |

**作用：** 为 P&R 工具（ICC2/Innovus）提供 **floorplan 规划依据**——定义 die area 内的 routing grid、via rule、site row 等全局约束。

---

## 2. Cell LEF / Macro LEF（常直接叫 LEF）

**定义：** 标准单元（以及 Macro）的**物理抽象视图（Abstract View）**。不是完整晶体管版图（那是 GDS），只保留 Place & Route 需要的信息。

> 面试描述：描述标准单元的文件，其内容包括标准单元的物理信息、出pin位置、obs

**典型内容（每个 MACRO）：**

| 属性 | 含义 |
|------|------|
| **SIZE** | 单元宽×高（bounding box） |
| **SITE** | 挂在哪个 site（必须能整除进 row） |
| **SYMMETRY** | 能否翻转/旋转 |
| **PIN** | 引脚方向、在哪层金属、矩形坐标 |
| **OBS** | 内部阻挡区，路由器不能穿 |
| **Power rails** | VDD/VSS 位置等 |

逻辑对应关系：

```
Layout View（GDS，完整版图）  →  制造 / DRC·LVS
Abstract View（LEF）         →  P&R 使用
```

**作用：** 告诉 Innovus/ICC2——这个 `NAND2_X1` **占多大、pin 扎在哪、哪里不能走线**。没有它，工具无法摆单元、也无法合法接线上金属。

实际工程里常写成：

```tcl
set_db init_lef_file [list tech.lef stdcell.lef ram.lef ...]
#                      ↑ Tech LEF   ↑ Cell/Macro LEF
```

### 专业术语补充

| 关键字 | 含义 |
|--------|------|
| **MACRO** | 单元声明（如 NAND2_X1） |
| **CLASS** | 单元类型（CORE/BLOCK/ENDCAP） |
| **ORIGIN** | 单元原点坐标 |
| **SIZE** | 单元 bounding box（width × height） |
| **PIN** | 信号引脚，含方向（INPUT/OUTPUT）、几何形状（RECT）、金属层 |
| **OBS** | 内部阻挡区（Obstruction），router 不能在此区域走线 |
| **SYMMETRY** | 支持的变换（X/Y/R90） |

**关键点：**
- Cell LEF ≠ GDS（完整版图），是**抽象视图**
- 只包含 **pin 几何** + **OBS 阻挡**，不含内部晶体管布线
- P&R 工具只需 LEF 就能完成 placement 和 routing

---

## 3. .lib（Liberty 库）

**定义：** 标准单元的**时序 / 功耗 / 功能模型**（文本 Liberty 格式；Synopsys 还有编译后的 `.db`）。**不含**版图几何坐标。

**典型内容：**

| 内容 | 用途 |
|------|------|
| **function** | 逻辑功能（综合做映射） |
| **cell delay 查表** | 按 input slew × output load 查 rise/fall delay |
| **setup / hold 等** | 时序检查约束 |
| **pin capacitance** | 负载电容（影响上一级 delay） |
| **功耗**（动态/漏电） | 功耗分析、Multi-Vt 选择 |
| **area** | 面积估计 |

粗结构：

```text
library (...) {
  cell ( NAND2_X1 ) {
    area : ... ;
    pin ( A ) { direction : input ; capacitance : ... ; }
    pin ( Y ) {
      direction : output ;
      function : "(A B)" ;
      timing () { /* delay 查表 */ }
    }
  }
}
```

**作用：**

- **综合**：把 RTL 映射成具体 cell 名
- **STA**：算 cell delay、检查 setup/hold

它回答的是「**门有多快**」，不是「门长什么样」。

注意：通常每个 **PVT corner**（如 ss/tt/ff）有一套 `.lib`，不是全设计只一份。

---

## 4. DEF（Design Exchange Format）

**定义：** DEF 是 **Design Exchange Format**——描述**某一个具体设计**（某一版 floorplan / place / route 结果）的物理交换文件。  
它回答的是：「**这颗芯片上，每个 instance 放在哪、每条 net 怎么连/怎么走**」，不是库单元的通用规格。

> 面试一句话：LEF 是积木说明书（库级）；DEF 是已经拼好的成品图纸（设计级）。

**典型内容：**

| 内容 | 描述什么 |
|------|----------|
| **DIEAREA** | Die / 芯片外形范围 |
| **ROWS** | 标准单元行（由 Tech LEF 的 SITE 展开到本设计） |
| **COMPONENTS** | 每个 cell / macro **实例**的名字、类型、坐标、方向（放置结果） |
| **PINS / PORTS** | IO port 在 die 边上的物理位置 |
| **NETS** | 信号网：连哪些 pin，以及（布线后）走线几何 |
| **SPECIALNETS** | 电源/地等特殊网（常对应 powerplan 的 stripe / follow-pin 等） |
| **BLOCKAGES / GROUPS 等** | 阻挡、分组等 floorplan 约束（视写出阶段而定） |

粗结构示意：

```text
DESIGN cortexa7core ;
DIEAREA ( 0 0 ) ( 1000000 1000000 ) ;
ROWS ...
COMPONENTS 12345 ;
  - u_xxx/inv_a INV_X1 + PLACED ( 1200 3400 ) N ;
  ...
END COMPONENTS
NETS ...
  - n89 ( u_a/Y ) ( u_b/A ) + ROUTED ...
END NETS
END DESIGN
```

**谁产生 / 谁消费：**

| | 说明 |
|--|------|
| **产生** | Innovus / ICC2 等 P&R 工具（floorplan 后、place 后、route 后都可写出不同完整度的 DEF） |
| **消费** | 下游 P&R、**StarRC / QRC**（抽 SPEF）、部分物理验证、模块交接、ECO 对照 |

**作用：** 把「网表里的逻辑实例」落到「带坐标的物理世界」。没有 DEF（或工具内存里的等价布局布线数据库），就不知道 `U123` 实际摆在哪、线走了哪一层。

### LEF vs DEF（必分清）

| | **LEF**（Tech + Cell/Macro） | **DEF** |
|--|------------------------------|---------|
| **层次** | **库级**（模板 / 规格） | **设计级**（本芯片实例） |
| **内容** | 工艺规则 + 单元外形 / pin / OBS | 本设计的 placement +（可选）routing |
| **变不变** | 工艺/库定了就相对固定 | 随 floorplan / place / route / ECO **不断更新** |
| **类比** | 积木尺寸说明书 | 已经拼好的那一版模型图纸 |
| **STA 直接读？** | 一般不 | 一般不（先经提取 → **SPEF**，再进 STA） |

```
LEF 回答：「NAND2_X1 这种积木多大、pin 在哪？」
DEF 回答：「实例 u_xxx/nand_0 放在 (x,y)，net n89 从 A 走到 B」
```

相关对照也可看：[31 - 后端关键文件 · LEF 与 DEF](../../31-backend-file-formats-入门.md)、[26 - GDS 入门](../../26-gds-入门.md)。

---

## 5. 标准单元 Lib 与 Macro Lib

口语里的「lib」常混指整套库交付；这里按后端常用口径，把 **标准单元库** 和 **Macro 库** 分开讲——各自由 **.lib（电气/时序）+ LEF（物理）**（Macro 还常带 GDS/行为模型等）组成。

### 5.1 各自是什么

| | **标准单元 Lib（Std Cell Library）** | **Macro Lib（Hard IP / Memory 等）** |
|--|--------------------------------------|--------------------------------------|
| **是什么** | INV、NAND、DFF、BUF、AOI… 一整套可自动摆进 **row** 的单元库 | SRAM、ROM、PLL、第三方 Hard IP 等 **大块固定版图** 模块 |
| **数量** | 种类多、实例极多 | 种类少、实例少但面积大 |
| **谁生成** | Foundry / 标准单元厂商（如 TSMC cell lib） | Memory compiler、IP 厂商或自研硬核 |
| **P&R 角色** | Placement 自动往 core 里填 | Floorplan **先手工/脚本摆好并常 fixed** |

一句话：

> **Std cell lib = 盖楼用的砖；Macro lib = 预先做好的电梯井/设备间。**

### 5.2 文件分别有什么

两边通常都要成对给工具，但内容重点不同：

| 交付物 | 标准单元库 | Macro 库 |
|--------|------------|----------|
| **.lib / .db** | 每个 std cell 的 function、delay、setup/hold、功耗 | Macro 端口时序、setup/hold、（常有）memory 读写时序、功耗 |
| **Cell / Macro LEF** | 等高、对齐 **SITE**，pin 多在下层金属 | **固定 SIZE**，pin 常在边缘/高层；内部大片 **OBS** |
| **其它** | 常附带 filler、tap、endcap、decap 等 physical cell | 常附 **GDS**、datasheet、有时 behavioral / .v、UPF 等 |

```
标准单元库包（示意）
  stdcells_ss.lib / tt.lib / ff.lib
  stdcells.lef
  （filler / tap / endcap …）

Macro 库包（示意，以 SRAM 为例）
  sram_sp_..._ss.lib
  sram_sp_....lef
  sram_sp_....gds
  datasheet / timing arc 说明
```

读入 Innovus 时常见：

```tcl
# Tech + 标准单元 LEF + Macro LEF
set_db init_lef_file [list tech.lef stdcell.lef sram.lef pll.lef]
# .lib 在综合 / STA / 时序驱动 P&R 中按 corner 指定
```

### 5.3 关键差异（为什么要分开）

| 维度 | 标准单元 | Macro |
|------|----------|-------|
| **外形** | 高度 = 1×/多× row；宽度 = site 整数倍 | 任意大矩形，**不进**普通 std cell row 网格逻辑 |
| **摆放** | `placeDesign` 自动摆 | Floorplan 定点 + 常 `place_status fixed` |
| **内部** | LEF 只给 pin + OBS，内部由库保证 | 内部版图已定，P&R **不重布内部** |
| **时序模型** | 组合/时序单元 NLDM/CCS 等查表 | 端口级、常含复杂 memory/IO arc |
| **供电** | 跟 row 的 VDD/VSS rail + sroute | 专用 PG pin，接 stripe/ring，可能独立电源 |
| **Halo** | 一般不需要按块留 | 周围常加 **halo / blockage** 留出走线 |

相关：[Innovus 摆 Macro](../floorplan/innovus-macro-ip-memory-placement.md)、[Macro 定义](../2026_07_16/macro-definition.md)

### 5.4 .lib 视角：同是 Liberty，模型不同

| | **Std cell .lib** | **Macro .lib** |
|--|-------------------|----------------|
| **cell 条目** | `NAND2_X1`、`DFFQX1`… 成百上千 | `SRAM_...`、`PLL_...` 少量 |
| **function** | 布尔式清晰，综合可映射 | 多为硬核：综合 **不当普通门拆**，实例来自 IP/编译器 |
| **timing** | 输入→输出 arc、FF 的 setup/hold | 时钟、地址/数据、控制口的复杂约束 |
| **用法** | 综合映射 + 全芯片 STA 主体 | STA 把 Macro 当黑盒，查端口时序 |

没有对应 Macro 的 **.lib**：STA 不知道端口 delay/setup → 接口时序无法签核。  
没有 Macro 的 **LEF**：Floorplan 无法摆、Router 不知道 pin/OBS。

### 5.5 流程上怎么用

```
综合：主要用 标准单元 .lib（映射 RTL→std cell）
        Macro 实例由 memory compiler / IP 进网表，不被综合「拆开」
        ↓
Floorplan：摆 Macro（macro LEF）+ 定 row（tech LEF site）
        ↓
Placement：自动摆 std cell（stdcell LEF + .lib 做 timing-driven）
        ↓
STA：std cell .lib + macro .lib + SPEF
```

| 阶段 | 更依赖谁 |
|------|----------|
| **综合** | 标准单元 `.lib` |
| **Floorplan** | Macro LEF（+ Tech LEF） |
| **Placement** | 标准单元 LEF + `.lib` |
| **Signoff STA** | 两类 `.lib` 都要齐 |

### 5.6 面试一句话

> **标准单元 lib** 提供大量可进 row 的逻辑/时序单元（`.lib` 管快慢，LEF 管外形）；**Macro lib** 提供 SRAM/PLL 等硬核黑盒（端口 `.lib` + 大块 LEF/GDS）。前者自动 Placement 填充，后者 Floorplan 先摆定。

---

## 6. 四者怎么配合（流程视角）

```
RTL
 │  + .lib（功能 + 时序；综合主要用标准单元 lib）
 ▼
综合 → Gate-level Netlist（含 std cell + macro 实例）
 │
 │  + Tech LEF（site / layer / track）
 │  + 标准单元 LEF + Macro LEF
 │  + .lib（时序驱动优化；含 std + macro）
 ▼
P&R（Floorplan 摆 Macro → Place std cell → CTS → Route）
 │
 │  写出 / 更新 → DEF（本设计坐标 + 走线）
 │
 │  DEF → StarRC/QRC → SPEF（线 delay）
 │  + .lib（cell/macro delay）
 ▼
Signoff STA
```

| Delay 从哪来 | 文件 |
|--------------|------|
| **Cell / Macro delay** | `.lib`（标准单元 lib + macro lib） |
| **Net / 互连 RC delay** | 抽参后的 SPEF（从 **DEF/GDS** 几何提取，不是 LEF/lib 直接给） |
| 工具怎么知道线可走哪 | **Tech LEF + Cell/Macro LEF** |
| 工具怎么知道本设计摆在哪 | **DEF**（或 P&R 内存数据库） |

---

## 7. 和 GDS 别混

| 文件 | 抽象程度 | 主要用途 |
|------|----------|----------|
| **.lib** | 电气/时序模型 | 综合、STA |
| **LEF**（Tech + Cell/Macro） | 物理抽象（库） | Place & Route 输入 |
| **DEF** | 本设计布局布线结果 | P&R 交换、提取、交接 |
| **GDS** | 完整版图几何 | 制造、DRC/LVS；Macro 常随 IP 交付 |

同一颗 `INV_X1`：`.lib` 说它多慢，LEF 说这种单元多宽、pin 在哪，**DEF 说实例 `u_xxx/inv0` 摆在哪、连哪根线**，GDS 才是真实画出来的管子和金属。  
Macro 同理：端口时序看 macro `.lib`，外形/pin 看 macro LEF，本设计里放哪看 DEF，内部真版图在 GDS。

---

## 8. 一句话总结

**Tech LEF** 描述工艺层、site、布线规则；**Cell/Macro LEF** 描述每个单元或硬核的外形与 pin；**.lib** 描述时序与功耗；**DEF** 描述本设计里单元坐标与走线结果。  
**标准单元 lib** 支撑自动 Placement；**Macro lib** 支撑 Floorplan 摆大块 IP。P&R 读 LEF、写 DEF；综合和 STA 靠 `.lib`（互连再靠 SPEF）。

---

## 相关文档

- [培训笔记（二）— LEF](../2026_07_10/two-2026-07-10.md)
- [31 - 后端关键文件](../../31-backend-file-formats-入门.md)
- [26 - GDS 入门](../../26-gds-入门.md)
- [36 - 标准单元库入门](../../36-standard-cell-library-入门.md)
- [Macro 的定义](../2026_07_16/macro-definition.md)
- [Innovus 摆 Macro / IP / Memory](../floorplan/innovus-macro-ip-memory-placement.md)
- [notes/Liberty 库详解](../../notes/01-lib-library-guide.md)

---

## 9. 专业术语详解（Deep Dive）

### 9.1 Tech LEF —— 工艺抽象层

**LEF (Library Exchange Format)** 是 Synopsys 开发的物理设计交换格式，用于在 EDA 工具之间传递物理设计信息。

**Tech LEF (Technology LEF)** 是整个物理设计流程的**工艺基石**，定义了 foundry 提供的**制造工艺约束**在 P&R 工具中的抽象表达。

| 术语 | 专业定义 |
|------|----------|
| **Technology File** | Foundry 提供的工艺信息文件，包含层定义、设计规则、布线约束等，是 Tech LEF 的核心组成部分 |
| **Routing Layer** | 可布线金属层（M1~Mn），定义了金属宽度（width）、最小间距（spacing）、优先方向（direction）等属性 |
| **Cut Layer / VIA Layer** | 层间互连层（V0/V1/V2...），定义通孔（Via）的物理尺寸和 enclosure 规则 |
| **Non-Routing Layer** | 不可用于布线的层，如 WELL、POLY 等，通常在 LEF 中标记为 OBS（Obstruction） |
| **SITE** | 标准单元的**最小摆放网格**（placement grid），定义了 row 的高度（track pitch 的整数倍）和单元宽度的基本单位 |
| **ROW** | 由 SITE 定义的标准单元行，放置时单元必须对齐到 site 网格，且不能跨越行边界 |
| **Track** | 布线轨道，定义了金属层的中心线位置，由 pitch（间距）和 offset（偏移）决定 |
| **Pitch** | 相邻 track 之间的中心距，决定了布线密度和单元 pin 的对齐方式 |
| **Enclosure** | Via 周围金属的最小覆盖区域，确保通孔与金属层可靠连接 |
| **Minimum Width** | 金属层最小线宽，受 foundry DRC 规则约束 |
| **Minimum Spacing** | 同层金属最小间距，防止电迁移和串扰 |

**Tech LEF 在 P&R 流程中的作用：**

```
Floorplan 阶段：
  - SITE → 定义 Row 高度，决定标准单元如何排列
  - TRACK → 定义布线网格，路由器只能在 track 上走线

Placement 阶段：
  - 单元必须对齐到 SITE 网格
  - 遵守 LAYER 的 width/spacing 约束

Routing 阶段：
  - 在 TRACK 上布线，遵守 DIRECTION 约束
  - 打 VIA 时遵守 VIARULE 和 ENCLOSURE 约束
```

### 9.2 Cell LEF —— 物理抽象视图

**Cell LEF / Macro LEF** 是标准单元和宏模块的**物理抽象表示**，属于**非完整版图视图（Abstract View）**。

**核心概念：**

| 术语 | 专业定义 |
|------|----------|
| **MACRO** | LEF 中对单元/模块的声明，包含物理属性、引脚、阻挡区等信息 |
| **Abstract View** | 相对于完整版图（Full Layout / GDS）的简化视图，只保留 P&R 所需的物理信息 |
| **Bounding Box** | 单元的外接矩形，由 SIZE 定义，是 placement 算法的基本输入 |
| **Origin** | 单元坐标原点，通常定义在单元左下角或中心，影响 placement 的对齐方式 |
| **PIN** | 单元的信号/电源引脚，包含几何形状（RECT）、所在金属层、方向（INPUT/OUTPUT/INOUT） |
| **Obstruction (OBS)** | 单元内部的**布线阻挡区域**，路由器在此区域内禁止走线，通常覆盖单元内部的电源/地线和内部连线 |
| **Class** | 单元类型分类：CORE（标准单元）、BLOCK（宏模块）、ENDCAP（端盖单元）、PAD（I/O pad） |
| **Symmetry** | 单元支持的几何变换：X（水平镜像）、Y（垂直镜像）、R90（90°旋转） |

**Cell LEF 的结构：**

```
MACRO NAND2_X1
  CLASS CORE ;                    // 单元类型
  ORIGIN 0.000 0.000 ;           // 原点坐标
  SIZE 0.660 BY 1.440 ;          // Bounding Box
  SYMMETRY Y ;                   // 支持 Y 轴镜像
  SITE coresite ;                // 挂载的 SITE
  
  PIN A
    DIRECTION INPUT ;
    LAYER metal1 ;
      RECT 0.100 0.500 0.200 0.600 ;
  END A
  
  PIN Y
    DIRECTION OUTPUT ;
    LAYER metal1 ;
      RECT 0.400 0.500 0.500 0.600 ;
  END Y
  
  OBS
    LAYER metal1 ;
      RECT 0.000 0.000 0.660 0.300 ;
  END
END NAND2_X1
```

**Cell LEF vs GDS 的对应关系：**

```
完整版图 (GDS/OASIS)        →  Foundry 制造用，含所有 mask 层
    │
    ├── 物理验证 (DRC/LVS)
    │
抽象视图 (Cell LEF)         →  P&R 工具使用，只含 pin 几何 + OBS
    │
    └── 提供给 ICC2/Innovus 进行 placement 和 routing
```

### 9.3 两者在 P&R 工具中的使用

```tcl
# Synopsys ICC2 / Innovus 示例
read_lef technology.lef      ;# Tech LEF：工艺规则
read_lef stdcell.lef         ;# Cell LEF：标准单元抽象
read_lef macro.lef           ;# Cell LEF：宏模块抽象

# 或合并为一行
set_db init_lef_file {tech.lef stdcell.lef macro.lef}
```

**工具如何利用 LEF 信息：**

| 工具操作 | 使用的 LEF 信息 |
|----------|-----------------|
| **Floorplan** | SITE → Row 高度；TRACK → 布线网格 |
| **Placement** | Cell LEF 的 SIZE + SITE → 对齐网格；SYMMETRY → 允许的变换 |
| **Routing** | Tech LEF 的 LAYER（方向、width、spacing）；Cell LEF 的 OBS（阻挡区） |
| **Timing Driven P&R** | Cell LEF 的 PIN 位置 → 计算 interconnect delay |

### 9.4 LEF 数据格式规范

| 属性 | 语法示例 | 说明 |
|------|----------|------|
| **UNITS** | `DATABASE MICRONS 1000 ;` | 定义数据库单位，1 unit = 1nm |
| **LAYER** | `LAYER metal1 TYPE ROUTING ;` | 声明层类型 |
| **DIRECTION** | `DIRECTION HORIZONTAL ;` | 布线优先方向 |
| **PITCH** | `PITCH 0.060 ;` | Track 间距 |
| **SITE** | `SITE coresite SIZE 0.660 BY 5.040 ;` | 摆放网格 |
| **MACRO** | `MACRONAND2_X1` | 单元声明开始 |
| **PIN** | `PIN A DIRECTION INPUT ;` | 引脚定义 |
| **OBS** | `OBS LAYER metal1 ; RECT ...` | 阻挡区定义 |

### 9.5 DEF —— 设计级物理交换

**DEF (Design Exchange Format)** 与 LEF 同属 Cadence/Synopsys 体系里常见的物理交换格式族，但语义是**设计实例**，不是库模板。

| 术语 | 专业定义 |
|------|----------|
| **DESIGN** | DEF 顶层声明：本文件描述哪一个设计 |
| **DIEAREA** | Die 外轮廓多边形 / 矩形 |
| **ROW** | 本设计中展开的标准单元行（对齐 Tech LEF SITE） |
| **COMPONENT** | 网表里一个 instance 的放置：cell 类型 + 坐标 + 方向 + 状态（PLACED/FIXED/UNPLACED） |
| **PIN** | Chip-level IO 的物理位置与层 |
| **NET / SPECIALNET** | 信号连线与电源/特殊网；布线后可带 metal/via 几何 |
| **UNITS** | 与 LEF 类似的数据库单位，保证坐标可解释 |

**与 LEF 的配合：** P&R 用 LEF 知道「能摆什么、能怎么绕」；写出的 DEF 记录「已经摆了什么、绕成了什么样」。下游提取工具读 DEF（或 GDS）得到真实互连几何，再生成 SPEF。

---

## 10. 一句话总结（专业版）

**Tech LEF** 是 foundry 工艺约束的 LEF 抽象，定义了 routing layer 的物理属性（width/spacing/direction）、via 规则（VIARULE/enclosure）、placement 网格（SITE）和布线轨道（TRACK/pitch）；**Cell LEF** 是标准单元和宏模块的 abstract view，包含 bounding box（SIZE）、pin 几何（PIN/RECT）和布线阻挡区（OBS）。**DEF** 是本设计的物理实现交换文件，记录 DIEAREA、ROW、COMPONENT 坐标、PIN 以及 NET/SPECIALNET（含布线后几何）。**标准单元 lib** 与 **Macro lib** 都通常包含对应的 `.lib` + LEF：前者服务自动 Placement 的逻辑单元，后者服务 Floorplan 的 SRAM/PLL 等硬核。完整版图（GDS）用于制造和物理验证（DRC/LVS）；互连 RC 多由 DEF/GDS 经 StarRC/QRC 抽成 SPEF 再进 STA。

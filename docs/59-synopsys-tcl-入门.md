# 59 - Synopsys Tcl 入门

> 专题入门 · 约 60–90 分钟 · 面向 DC / PrimeTime / Formality 等 Synopsys 工具  
> 通用 Tcl 语法请先读 [34 - Tcl 脚本入门](./34-tcl-入门.md)；SDC 约束见 [15 - SDC 入门](./15-sdc-入门.md)

[← Tcl 脚本入门](./34-tcl-入门.md) | [返回索引](./README.md) | [下一篇：数字 IC 全流程 →](./35-digital-ic-design-flow-入门.md)

---

## 学习目标

- 理解 Synopsys 工具里的 **Design Object（设计对象）** 与 Tcl `get_*` 命令的关系
- 掌握查询命令：**`get_ports`**、**`get_cells`**、**`get_nets`**
- 会用 **`get_object_name`** 把对象集合转回可读字符串名
- 会用 **`get_attribute`** 读取 Cell / Pin 等对象的 **属性（attribute）**
- 会用 **`get_* -f`** 按属性 **过滤** 筛选对象集合
- 会判断 port / cell 是否存在、会用通配符 `*` 列出对象
- 能区分 **Port / Pin / Net / Cell / Reference（ref_name vs instance name）**
- 理解 **DC 自动化 Flow** 的目录结构、`top.tcl` 与子脚本分工、`filelist.tcl` 递归找文件
- 理解 **`find_clk.tcl`** 如何用 `regexp` 从 RTL 匹配时钟 port，写入 `work/clk_list`
- 理解 **`script.tcl` 完全自动生成**，非人工手写约束

---

## 1. Synopsys Tcl 与通用 Tcl 的区别

| | **通用 Tcl（34 篇）** | **Synopsys Tcl（本篇）** |
|--|----------------------|--------------------------|
| 运行环境 | `tclsh`、任意 Tcl 解释器 | DC、PrimeTime、Formality 等工具 Shell |
| 典型命令 | `set`、`foreach`、`proc`、`regexp` | `get_ports`、`get_cells`、`create_clock`、`report_timing` |
| 操作对象 | 字符串、列表、变量 | **Design Object**（port、cell、pin、net…） |

课件学习路线：**Tcl 语言入门** → **Synopsys Tcl 语言入门** → STA / SDC。  
本篇对应第二步；语法基础见 [34 - Tcl 入门](./34-tcl-入门.md)。

---

## 2. Design Object 速览

Synopsys 工具读入 Verilog / netlist 后，在内存里建立 **设计对象数据库**。Tcl 脚本通过 `get_*` 查询这些对象。

![Design Object 原理图：RISC_CORE 中 Design / Port / Cell / Pin / Net / Clock](./assets/tcl-design-object-slide.png)

> 详细讲解见 [34 - Tcl 入门 §7.11](./34-tcl-入门.md#711-tcl-的应用design-object课件)。

### 七类对象一句话

| Design Object | 是什么 | Tcl 查询示例 |
|---------------|--------|--------------|
| **Design** | 整个模块（如 `RISC_CORE`） | `current_design` |
| **Port** | 模块 **对外** 的输入/输出（`A`、`CLK`、`OUT1`） | `get_ports CLK` |
| **Cell** | 模块 **内部** 的实例（`U1`、`U4`） | `get_cells U4` |
| **Reference** | Cell 的类型（`INV`、`REGFILE`） | 按 ref 过滤 |
| **Pin** | Cell **上** 的引脚（`U4/CLK`、`U4/D1`） | `get_pins U4/CLK` |
| **Net** | 连线（`BUS0`、`INV1`） | `get_nets BUS0` |
| **Clock** | 被 SDC 声明的时钟 | `get_clocks`、`create_clock` |

### RISC_CORE 信号流（帮助定位 Port）

```
  A,B,C,D ──► [ U1 ENCODER ] ── BUS0/BUS1 ──► [ U2/U3 INV ] ──► [ U4 REGFILE ] ──► OUT1[1:0]
  CLK ───────────────────────────────────────────────────────────────► U4/CLK
```

- **`get_ports`** 查的是外框上的 `A`、`B`、`C`、`D`、`CLK`、`OUT1[1:0]`
- **`get_pins U4/CLK`** 查的是 REGFILE 实例内部的 CLK 引脚
- **`get_object_name`** 把 `get_*` 返回的对象集合 **转回字符串名**（见 [§6](#6-对象与名字互转get_object_name)）

---

## 3. 综合软件常见指令：`get_ports`

课件标题：**综合软件当中 Tcl 的常见指令**。

### 3.1 语法与功能

| 项目 | 说明 |
|------|------|
| **语法格式** | `get_ports portsName` |
| **指令功能** | 返回 design 中 **对应的 port object（端口对象集合）** |

`portsName` 可以是：

| 写法 | 含义 |
|------|------|
| 精确名 | `get_ports CLK` |
| 多个名 | `get_ports {A B C D}` |
| 通配符 `*` | `get_ports *`（列出所有 port） |
| 模式匹配 | `get_ports OUT*`（依工具支持而定） |

返回值是 **对象集合**，用花括号 `{}` 包起来，本质是 Tcl 列表：

```tcl
get_ports CLK        ;# → {CLK}
get_ports {A B}      ;# → {A B} 或类似
get_ports *          ;# → {A B C D CLK OUT[0] OUT[1]} ...
```

---

### 3.2 例-1：查单个 port 是否存在

![get_ports 例-1：查 CLK port](./assets/tcl-get-ports-slide.png)

**题目：** 如何查看 design 当中有没有一个 port 叫做 `CLK`？

```tcl
Shell> get_ports CLK
{CLK}
```

| 结果 | 含义 |
|------|------|
| `{CLK}` | 找到了，返回 port 对象集合 |
| `{}` 或 `No object Found!` | 没有这个名字的 port |

**脚本里判断是否存在：**

```tcl
if {[llength [get_ports CLK]] > 0} {
    puts "Port CLK exists"
} else {
    puts stderr "ERROR: Port CLK not found"
}
```

---

### 3.3 例-2：查不存在的 port

![get_ports 例-2、例-3：SPI 不存在、通配符列出所有 port](./assets/synopsys-tcl-get-ports-examples-slide.png)

**题目：** 如何查看 design 当中有没有一个 port 叫做 `SPI`？

```tcl
Shell> get_ports SPI
No object Found!
```

| 要点 | 说明 |
|------|------|
| 返回信息 | `No object Found!` 表示 **当前 design 没有名为 SPI 的 port** |
| 常见原因 | 名字拼错、大小写不一致、port 在子模块而非顶层 |
| 排查 | 用 `get_ports *` 列出全部 port，核对实际命名 |

> Synopsys 工具对「未找到」有时返回空集合 `{}`，有时打印 `No object Found!`——语义相同：**零个匹配对象**。

---

### 3.4 例-3：用通配符 `*` 查看所有 port

**题目：** 如何查看 design 当中 **所有的 port**？

```tcl
Shell> get_ports *
{A B C D CLK OUT[0] OUT[1]}
```

| 要点 | 说明 |
|------|------|
| `*` | 通配符，匹配 **任意名字** |
| 返回值 | 当前顶层 design 的 **全部 primary port** 列表 |
| 与原理图对照 | `A B C D` = 输入；`CLK` = 时钟；`OUT[0] OUT[1]` = 2-bit 输出 `OUT1[1:0]` 在 netlist 里的展开名 |

**原理图 vs 命令输出命名：**

| 原理图标注 | `get_ports *` 输出 | 说明 |
|------------|-------------------|------|
| `OUT1[1:0]` | `OUT[0]`、`OUT[1]` | 工具可能把 bus 拆成 bit port |
| `CLK` | `CLK` | 一致 |

入门时写完 SDC 前，建议先跑一遍：

```tcl
puts [get_ports *]
;# 确认名字与 RTL 一致，再写 create_clock / set_input_delay
```

---

### 3.5 三道例题对照

| 例题 | 命令 | 结果 | 学到什么 |
|------|------|------|----------|
| 例-1 | `get_ports CLK` | `{CLK}` | 按精确名查询 |
| 例-2 | `get_ports SPI` | `No object Found!` | 不存在时的反馈 |
| 例-3 | `get_ports *` | `{A B C D CLK OUT[0] OUT[1]}` | 通配符列出全部 |

---

### 3.6 在后端 / SDC 里的典型用法

`get_ports` 本身只 **查询**；几乎总是作为 **约束命令的参数**：

```tcl
# 时钟（CLK 必须是顶层 Port）
create_clock -name clk -period 10 [get_ports CLK]

# 批量输入 / 输出 delay
set_input_delay  2 -clock clk [get_ports {A B C D}]
set_output_delay 2 -clock clk [get_ports {OUT[0] OUT[1]}]

# 异步复位
set_false_path -from [get_ports rst_n]
```

**核心模式：**

```tcl
动作命令  选项  [get_ports  名字或模式]
         ↑              ↑
    create_clock    返回 port 对象集合，交给约束命令
```

---

### 3.7 Port vs Pin：别用错命令

| 你想找… | 正确命令 | 错误示例 |
|---------|----------|----------|
| 顶层时钟口 `CLK` | `get_ports CLK` | ~~`get_pins CLK`~~ |
| `U4` 上的时钟引脚 | `get_pins U4/CLK` | ~~`get_ports U4/CLK`~~ |
| 内部连线 `BUS0` | `get_nets BUS0` | ~~`get_ports BUS0`~~ |

---

### 3.8 `get_ports` 速查

| 场景 | 命令 |
|------|------|
| 查单个 port | `get_ports CLK` |
| 查多个 port | `get_ports {A B C D}` |
| 列出所有 port | `get_ports *` |
| 判断是否存在 | `llength [get_ports CLK]` |
| 配合 SDC | `create_clock ... [get_ports CLK]` |
| 查 cell 内部引脚 | `get_pins U4/CLK`（不是 get_ports） |

---

## 4. 综合软件常见指令：`get_cells`

![Synopsys Tcl get_cells：语法、ref_name 与 instance name、RISC_CORE 原理图](./assets/synopsys-tcl-get-cells-slide.png)

课件在讲完 `get_ports` 之后，引入第二个核心查询命令：**`get_cells`** —— 用来在当前 Design 里 **查找 Cell（单元实例）对象**。

### 4.1 语法与功能

| 项目 | 说明 |
|------|------|
| **语法格式** | `get_cells cellsName` |
| **指令功能** | 返回 design 中对应 cell 的 **instance name object（实例名对象集合）** |

> 注意：返回的是 **实例名（Instance Name）**，不是 Reference 类型名。查 `U1` 可以；直接查 `INV` 通常要用 filter 或通配符（见下文）。

`cellsName` 可以是：

| 写法 | 含义 |
|------|------|
| 精确实例名 | `get_cells U4` |
| 多个实例 | `get_cells {U1 U2 U3}` |
| 通配符 `*` | `get_cells *`（列出所有 cell） |
| 层次通配 | `get_cells u_fifo/*`（某层次下全部 cell） |

---

### 4.2 课件核心概念：Reference Name vs Instance Name

课件左侧专门复习了两个名字体系——这是理解 `get_cells` 的 **关键**：

| 概念 | 英文 | 是什么 | RISC_CORE 例子 |
|------|------|--------|----------------|
| **Reference Name** | `ref_name` | 单元 **类型/模板**（库里或 RTL 模块名） | `ENCODER`、`INV`、`REGFILE` |
| **Instance Name** | instance name | 设计中 **某一个具体实例** 的唯一名字 | `U1`、`U2`、`U3`、`U4` |

**类比：**

| 编程概念 | 数字设计 |
|----------|----------|
| 类（class） | Reference：`INV` |
| 对象（object） | Instance / Cell：`U2`、`U3` |

```verilog
INV U2 (...);    ;# Reference = INV,  Instance = U2
INV U3 (...);    ;# Reference = INV,  Instance = U3  ← 同类型，不同实例
REGFILE U4 (...); ;# Reference = REGFILE, Instance = U4
```

**`get_cells` 查的是 Instance Name：**

```tcl
get_cells U4          ;# ✅ 查实例 U4
get_cells INV         ;# ❌ 通常不是查 ref_name（除非真有实例叫 INV）
```

综合后 Reference 还会变成库 cell 名，如 `INVD1`、`DFFQX1` 等；Instance 名 `U4` 一般保留。

命名体系深挖（`full_name` / `base_name` / leaf cell）见 [面试汇总 · Instance / Cell / Leaf Name](./面试汇总/02-instance-cell-leaf-name.md)。

---

### 4.3 结合 RISC_CORE 原理图理解

课件右侧原理图标注了各类对象。对 **`get_cells`** 而言，关注的是 **Design 内部的实例框**：

| Instance | Reference（类型） | 在原理图上的角色 |
|----------|-------------------|------------------|
| `U1` | `ENCODER` | 编码器，输入 A/B/C/D |
| `U2` | `INV` | 反相器，接 BUS0 |
| `U3` | `INV` | 反相器，接 BUS1 |
| `U4` | `REGFILE` | 寄存器堆，输出 OUT1 |

```
  Port: A,B,C,D ──► [ U1 ENCODER ] ── Net: BUS0 ──► [ U2 INV ] ──► ...
                         │                │
                         └── Net: BUS1 ──► [ U3 INV ] ──► [ U4 REGFILE ] ──► Port: OUT1
  Port: CLK ───────────────────────────────────────────────► Pin: U4/CLK
```

**`get_cells` vs 其他命令：**

| 你想找… | 正确命令 | 例子 |
|---------|----------|------|
| 实例 `U4` | `get_cells U4` | `{U4}` |
| `U4` 上的 CLK 引脚 | `get_pins U4/CLK` | 不是 get_cells |
| 连线 `BUS0` | `get_nets BUS0` | 不是 get_cells |
| 顶层时钟口 | `get_ports CLK` | 不是 get_cells |
| 类型为 INV 的所有实例 | `get_cells U2 U3` 或 filter | 见 §4.5 |

---

### 4.4 实例讲解（课件）

![get_cells 三道例题：U4、通配符 *、模式匹配 *3](./assets/synopsys-tcl-get-cells-examples-slide.png)

课件左侧给出三道 `get_cells` 例题，右侧 RISC_CORE 原理图帮助对照 **Cell 实例** 在 design 中的位置。

#### 例-1：查单个 cell 是否存在

**题目：** design 当中有没有一个 cell 叫做 `U4`？

```tcl
Shell> get_cells U4
{U4}
```

| 要点 | 说明 |
|------|------|
| `U4` | **Instance Name**（REGFILE 那一个实例） |
| `{U4}` | 找到，返回含一个 cell 的对象集合 |
| 原理图 | 对应右侧 `U4 (REGFILE)` 框 |

#### 例-2：用 `*` 列出所有 cell

**题目：** 如何查看 design 当中 **所有的 cell**？

```tcl
Shell> get_cells *
{U1 U2 U3 U4}
```

| 要点 | 说明 |
|------|------|
| `*` | 通配符，匹配 **任意实例名** |
| 返回值 | 当前 design 下全部 4 个 cell 实例 |
| 与原理图对照 | `U1`=ENCODER，`U2`/`U3`=INV，`U4`=REGFILE |

入门时建议先跑：

```tcl
puts [get_cells *]
;# 确认实例名与 netlist 一致，再写 set_dont_touch / report_timing
```

#### 例-3：模式匹配 `*3`

**题目：** 如何查找名字 **以 `3` 结尾** 的 cell？

```tcl
Shell> get_cells *3
{U3}
```

| 模式 | 含义 | 本例匹配 |
|------|------|----------|
| `*` | 任意字符（0 个或多个） | — |
| `*3` | 以 `3` 结尾的名字 | 只有 `U3` |
| `U*` | 以 `U` 开头 | 会匹配 `U1 U2 U3 U4` |
| `U?` | `U` + 恰好一个字符 | 依工具支持而定 |

> `*3` 是 **按实例名模式** 匹配，不是按 Reference 类型（如 INV）。要按类型筛选用 filter（见 §4.5）。

#### 三道例题对照

| 例题 | 命令 | 结果 | 学到什么 |
|------|------|------|----------|
| 例-1 | `get_cells U4` | `{U4}` | 按精确实例名查询 |
| 例-2 | `get_cells *` | `{U1 U2 U3 U4}` | 通配符列出全部 cell |
| 例-3 | `get_cells *3` | `{U3}` | 模式匹配（名字以 3 结尾） |

#### 查不存在的实例

```tcl
Shell> get_cells SPI
No object Found!
```

| 结果 | 含义 |
|------|------|
| `No object Found!` / `{}` | 没有名为 SPI 的 cell 实例 |

**脚本里判断是否存在：**

```tcl
if {[llength [get_cells U4]] > 0} {
    puts "Cell U4 exists"
} else {
    puts stderr "ERROR: Cell U4 not found"
}
```

---

### 4.5 按 Reference 类型筛选（进阶）

若要知道「所有 INV 类型的实例」，不能简单 `get_cells INV`，应使用工具提供的 **filter** 或先 `get_cells *` 再过滤（语法因 DC/PT 版本略有差异）：

```tcl
# Design Compiler 常见写法（概念示例）
get_cells * -filter "ref_name == INV"
;# 或
get_cells -hierarchical -filter "ref_name =~ INV*"
```

| 查询目标 | 用 Instance 名 | 用 Reference 名 |
|----------|------------------|-----------------|
| 锁定 `U4` | `get_cells U4` | — |
| 所有反相器 | `get_cells {U2 U3}` | `filter ref_name == INV` |
| 整个子模块下 | `get_cells cpu_core/*` | 层次 + filter |

入门阶段：**先会用实例名 `get_cells U4`**；按 ref 过滤用 `get_cells * -f "ref_name == INV"`（见 [§8](#8-按属性过滤get_-f)）。

---

### 4.6 在后端脚本里的典型用法

`get_cells` 常用于 **约束、保护、报告** 某一块逻辑：

```tcl
# 综合：禁止优化模拟/SRAM 模块
set_dont_touch [get_cells u_analog/*]
set_dont_touch [get_cells u_sram/*]

# 只 report 某个 block 的时序
report_timing -through [get_cells u_fifo/*]

# ECO：对某一组 cell 换驱动
foreach cell_obj [get_cells {U2 U3}] {
    set cell [get_object_name $cell_obj]
    puts "Checking cell: $cell"
    # size_cell $cell_obj ...
}
```

**与 `set TOP` 的关系：**

```tcl
set TOP spi_top
;# TOP 是 Design（顶层模块名），不是 Cell
;# get_cells 查的是 Design 内部的实例，如 u_spi_ctrl、U4 等
```

---

### 4.7 Cell vs Reference vs Port vs Pin 对照

| 问题 | 答案 |
|------|------|
| `spi_top` 是什么？ | **Design** 名（`set TOP spi_top`） |
| `clk`、`rst_n` 是什么？ | 顶层 **Port**（用 `get_ports`） |
| `U4` 是什么？ | **Cell** 实例名（用 `get_cells U4`） |
| `REGFILE` 是什么？ | **Reference** 类型名 |
| `U4/CLK` 是什么？ | **Pin**（用 `get_pins U4/CLK`） |
| `BUS0` 是什么？ | **Net**（用 `get_nets BUS0`） |

---

### 4.8 `get_cells` 速查

| 场景 | 命令 |
|------|------|
| 查单个实例 | `get_cells U4` |
| 查多个实例 | `get_cells {U1 U2 U3 U4}` |
| 列出所有 cell | `get_cells *` |
| 模式匹配（以 3 结尾） | `get_cells *3` |
| 层次下全部 cell | `get_cells u_fifo/*` |
| 判断是否存在 | `llength [get_cells U4]` |
| 禁止优化 | `set_dont_touch [get_cells u_analog/*]` |
| 查端口（不是 cell） | `get_ports CLK` |
| 查引脚（不是 cell） | `get_pins U4/CLK` |

---

## 5. 综合软件常见指令：`get_nets`

![Synopsys Tcl get_nets：语法、INV* 模式匹配与 RISC_CORE 原理图](./assets/synopsys-tcl-get-nets-slide.png)

第三个核心查询命令：**`get_nets`** —— 用来在当前 Design 里 **查找 Net（线网/信号）对象**。

### 5.1 语法与功能

| 项目 | 说明 |
|------|------|
| **语法格式** | `get_nets netsName` |
| **指令功能** | 返回 design 中 **对应的 net object（线网对象集合）** |

**Net 是什么？** 连接 Port、Pin、Cell 的 **导线/信号名**。原理图上 `BUS0`、`BUS1`、`INV0`、`INV1` 都是 Net。

`netsName` 可以是：

| 写法 | 含义 |
|------|------|
| 精确名 | `get_nets BUS0` |
| 多个名 | `get_nets {BUS0 BUS1}` |
| 前缀匹配 | `get_nets INV*`（以 INV 开头） |
| 通配符 | `get_nets *`（列出所有 net，大设计慎用） |

---

### 5.2 结合 RISC_CORE 原理图理解

```
  Port A,B,C,D ──► [ U1 ] ── Net: BUS0 ──► [ U2 ] ── Net: INV0 ──► [ U4 ] ──► Port OUT1
                      └── Net: BUS1 ──► [ U3 ] ── Net: INV1 ──►──┘
  Port CLK ───────────────────────────────────────► Pin U4/CLK
```

| Net 名 | 连接关系 |
|--------|----------|
| `BUS0` | `U1/Q0` → `U2` 输入 |
| `BUS1` | `U1/Q1` → `U3` 输入 |
| `INV0` | `U2` 输出 → `U4/D0` |
| `INV1` | `U3` 输出 → `U4/D1` |

**`get_nets` vs 其他命令：**

| 你想找… | 正确命令 | 错误示例 |
|---------|----------|----------|
| 信号线 `INV0` | `get_nets INV0` | ~~`get_cells INV0`~~ |
| 实例 `U3` | `get_cells U3` | ~~`get_nets U3`~~ |
| `U3` 的输出 pin | `get_pins U3/Z` | ~~`get_nets U3/Z`~~ |
| 顶层时钟口 | `get_ports CLK` | ~~`get_nets CLK`~~（CLK 可能是 port 也是 net，依层次而定） |

---

### 5.3 例-1：查以 `INV` 开头的 net

**题目：** 查看 design 当中有没有 **以 `INV` 开头** 的 net？

```tcl
Shell> get_nets INV*
{INV0 INV1}
```

| 要点 | 说明 |
|------|------|
| `INV*` | 模式匹配：名字以 `INV` 开头 |
| `{INV0 INV1}` | 找到 2 条 net，对应原理图上 `U2`、`U3` 输出后的连线 |
| 与 `get_cells` 区别 | `get_cells INV` 查的是 **名叫 INV 的实例**；`get_nets INV*` 查的是 **名叫 INV0、INV1 的信号线** |

**模式对照：**

| 模式 | 含义 | 本设计可能匹配 |
|------|------|----------------|
| `INV*` | 以 `INV` 开头 | `INV0`、`INV1` |
| `*0` | 以 `0` 结尾 | `INV0`、`BUS0` 等 |
| `BUS*` | 以 `BUS` 开头 | `BUS0`、`BUS1` |
| `*` | 全部 net | 所有信号（大设计慎用） |

**脚本里判断是否存在：**

```tcl
if {[llength [get_nets INV*]] > 0} {
    puts "Found nets: [get_nets INV*]"
} else {
    puts stderr "No net matching INV*"
}
```

---

### 5.4 更多示例

```tcl
Shell> get_nets BUS0
{BUS0}

Shell> get_nets {BUS0 BUS1}
{BUS0 BUS1}

Shell> get_nets NOT_EXIST
No object Found!
```

| 结果 | 含义 |
|------|------|
| `{BUS0}` | 找到该 net |
| `No object Found!` / `{}` | 没有匹配的 net |

---

### 5.5 在后端脚本里的典型用法

```tcl
# 限制时钟树 net 的最大 fanout
set_max_fanout 32 [get_nets clk_tree*]

# 禁止改动某组关键信号
set_dont_touch_network [get_nets {reset_n scan_en}]

# 报告某条 net 的延迟（概念示例）
report_net -verbose [get_nets INV0]

# 配合 get_pins 做 path 相关操作
report_timing -through [get_nets INV*]
```

**核心模式：**

```tcl
动作命令  选项  [get_nets  名字或模式]
         ↑              ↑
  set_max_fanout    返回 net 对象集合
```

---

### 5.6 `get_nets` 速查

| 场景 | 命令 |
|------|------|
| 查单个 net | `get_nets BUS0` |
| 查多个 net | `get_nets {BUS0 BUS1}` |
| 前缀匹配 | `get_nets INV*` |
| 判断是否存在 | `llength [get_nets INV*]` |
| 限制 fanout | `set_max_fanout N [get_nets clk*]` |
| 查实例（不是 net） | `get_cells U3` |
| 查引脚（不是 net） | `get_pins U3/Z` |

---

## 6. 对象与名字互转：`get_object_name`

学完 `get_ports` / `get_cells` / `get_nets` 后，还要理解一对 **互补操作**：

```
名字（字符串）  ──get_*──►  对象集合（object collection）
名字（字符串）  ◄─get_object_name─  对象集合
```

| 命令 | 方向 | 输入 | 输出 |
|------|------|------|------|
| `get_ports CLK` | 名 → 对象 | 字符串 `CLK` | port **对象集合** |
| `get_object_name $objs` | 对象 → 名 | 对象集合 | 字符串 / 名字列表 |

### 6.1 语法与功能

| 项目 | 说明 |
|------|------|
| **语法格式** | `get_object_name object_collection` |
| **指令功能** | 返回对象集合中每个 design object 的 **名字（字符串）** |

### 6.2 为什么需要它？

`get_*` 返回的是工具内部的 **对象句柄/集合**，不是普通 Tcl 字符串。很多场景需要 **可读的名字**：

| 场景 | 需要名字做什么 |
|------|----------------|
| 打 log | `puts "Found port: CLK"` |
| 写文件 | 导出 port/cell 列表到 report |
| 字符串比较 | 与 RTL 里的名字比对 |
| `foreach` 按名处理 | 逐个打印、拼路径 |
| 传给只接受字符串的命令 | 部分脚本接口要名字而非对象 |

**示例：单个对象**

```tcl
Shell> set port_obj [get_ports CLK]
Shell> get_object_name $port_obj
CLK
```

**示例：多个对象**

```tcl
Shell> set cell_objs [get_cells *]
Shell> get_object_name $cell_objs
{U1 U2 U3 U4}
```

| 步骤 | 说明 |
|------|------|
| `[get_ports CLK]` | 得到 port 对象集合 |
| `get_object_name ...` | 提取集合里对象的名字 → `CLK` |
| `[get_cells *]` | 得到 4 个 cell 对象 |
| `get_object_name ...` | → `{U1 U2 U3 U4}` |

### 6.3 与 `get_*` 对照练习（RISC_CORE）

```tcl
# Port
get_object_name [get_ports CLK]           ;# → CLK
get_object_name [get_ports *]             ;# → {A B C D CLK OUT[0] OUT[1]}（依设计而定）

# Cell
get_object_name [get_cells U4]            ;# → U4
get_object_name [get_cells *]             ;# → {U1 U2 U3 U4}

# Net
get_object_name [get_nets INV*]           ;# → {INV0 INV1}
get_object_name [get_nets BUS0]           ;# → BUS0
```

### 6.4 典型脚本写法

#### 打印所有 port 名字

```tcl
foreach port_obj [get_ports *] {
    set name [get_object_name $port_obj]
    puts "Port: $name"
}
```

> 部分工具版本里，`foreach` 可直接遍历对象集合；需要 **字符串名** 时仍用 `get_object_name`。

#### 检查 port 是否存在并打印

```tcl
set objs [get_ports CLK]
if {[llength $objs] > 0} {
    puts "Found port: [get_object_name $objs]"
} else {
    puts stderr "Port CLK not found"
}
```

#### 把 cell 名写入 log 文件

```tcl
set fp [open "cell_list.rpt" w]
foreach cell_obj [get_cells *] {
    puts $fp [get_object_name $cell_obj]
}
close $fp
;# 文件内容：U1 / U2 / U3 / U4
```

#### 与 `regexp`、`expr` 配合

对象集合不能直接做字符串操作，先转名：

```tcl
foreach net_obj [get_nets INV*] {
    set net_name [get_object_name $net_obj]
    if {[regexp {INV[01]} $net_name]} {
        puts "Matched net: $net_name"
    }
}
```

### 6.5 常见误区

| 误区 | 正确理解 |
|------|----------|
| `get_ports CLK` 返回的就是字符串 | 返回的是 **对象集合**；显示像 `{CLK}`，但语义是对象 |
| 直接 `puts [get_cells *]` 够用了 | 调试可以；正式脚本里要名字时用 `get_object_name` |
| `get_object_name` 能查对象 | **不能**；它只从已有对象集合 **提取名字**，不能替代 `get_*` |
| 空集合 | `get_object_name {}` 通常返回空，不报错 |

### 6.6 命令链小结

```tcl
# 完整链路：名字 → 对象 → 名字
set name1 CLK
set objs  [get_ports $name1]
set name2 [get_object_name $objs]
;# name2 == CLK

# 约束命令：只要对象，不要名字
create_clock -name clk -period 10 [get_ports CLK]
;# 这里用 get_*，不用 get_object_name

# 打 log：要名字
puts "Creating clock on port [get_object_name [get_ports CLK]]"
;# → Creating clock on port CLK
```

### 6.7 `get_object_name` 速查

| 场景 | 写法 |
|------|------|
| 单个 port 名 | `get_object_name [get_ports CLK]` |
| 全部 cell 名列表 | `get_object_name [get_cells *]` |
| 匹配 net 名列表 | `get_object_name [get_nets INV*]` |
| foreach 打印名 | `set n [get_object_name $obj]` |
| 判断后打印 | `puts [get_object_name [get_ports CLK]]` |

---

## 7. 对象的属性：`get_attribute`

![Synopsys Tcl 对象与属性：Cell ref_name、Pin owner_net](./assets/synopsys-tcl-object-attributes-slide.png)

课件标题仍是 **综合软件当中 Tcl 的常见指令**。前面用 `get_*` 拿到的是 **对象（object）**；每个对象还带有许多 **属性（attribute）**，用 **`get_attribute`** 读取。

### 7.1 对象 vs 属性

| 概念 | 是什么 | 类比 |
|------|--------|------|
| **Object（对象）** | 设计里的 port、cell、pin、net 等实体 | 数据库里的一 **行记录** |
| **Attribute（属性）** | 对象上的 **字段/元数据** | 记录里的 **某一列** |

```
get_cells U3        →  得到 Cell 对象（实例 U3）
get_attribute ... ref_name  →  读该对象的 ref_name 属性 → INV
```

**语法格式：**

```tcl
get_attribute object_collection attribute_name
```

| 参数 | 含义 |
|------|------|
| `object_collection` | 由 `get_cells`、`get_pins` 等返回的对象集合 |
| `attribute_name` | 要查询的属性名（字符串） |

---

### 7.2 Cell 对象：`ref_name` 属性

| 项目 | 说明 |
|------|------|
| **对象类型** | Cell object |
| **属性名** | `ref_name` |
| **含义** | 该实例 **映射到的 reference cell（库单元/模块类型）名** |

即 [§4.2](#42-课件核心概念reference-name-vs-instance-name) 里的 **Reference Name**：实例 `U3` 的类型是 `INV`。

**课件例题：**

```tcl
Shell> get_attribute [get_cells -h U3] ref_name
{INV}
```

| 部分 | 说明 |
|------|------|
| `get_cells -h U3` | 查找 cell 实例 **U3**（`-h` 表示 hierarchical，在层次结构中查找） |
| `ref_name` | 查询其 reference 类型 |
| `{INV}` | U3 是 **反相器（INV）** 类型 |

**原理图对照：** 课件圈出 `U2`、`U3`，二者都是 `INV` 类型，但实例名不同：

| Instance | `ref_name` |
|----------|------------|
| `U2` | `INV` |
| `U3` | `INV` |
| `U1` | `ENCODER` |
| `U4` | `REGFILE` |

**脚本用法：**

```tcl
# 判断 U3 是不是反相器
if {[get_attribute [get_cells U3] ref_name] eq "INV"} {
    puts "U3 is an inverter"
}

# 批量打印 cell 实例名 + 类型
foreach cell_obj [get_cells *] {
    set inst [get_object_name $cell_obj]
    set ref  [get_attribute $cell_obj ref_name]
    puts "$inst -> ref_name=$ref"
}
;# 可能输出：
;# U1 -> ref_name=ENCODER
;# U2 -> ref_name=INV
;# U3 -> ref_name=INV
;# U4 -> ref_name=REGFILE
```

综合后 `ref_name` 可能变为库 cell 名，如 `INVD1`、`DFFQX1`（见 [54 - 标准单元命名](./54-standard-cell-naming-入门.md)）。

---

### 7.3 Pin 对象：`owner_net` 属性

| 项目 | 说明 |
|------|------|
| **对象类型** | Pin object |
| **属性名** | `owner_net` |
| **含义** | 连接到该 pin 的 **net（线网）名** |

**课件例题：**

```tcl
Shell> get_attribute [get_pins U2/A] owner_net
{BUS0}
```

| 部分 | 说明 |
|------|------|
| `get_pins U2/A` | 查找 cell **U2** 上的 pin **A** |
| `owner_net` | 查询该 pin 所连的 net |
| `{BUS0}` | U2 的 A 端接在 net **BUS0** 上 |

**原理图对照：**

```
U1/Q0 ── Net: BUS0 ──► U2/A
              ↑
    get_attribute [get_pins U2/A] owner_net → BUS0
```

| Pin | 典型 `owner_net` |
|-----|------------------|
| `U2/A` | `BUS0`（来自 U1/Q0） |
| `U3/A` | `BUS1` |
| `U4/D1` | `INV1`（来自 U3 输出） |
| `U4/CLK` | `CLK` |

**脚本用法：**

```tcl
# 查某个 pin 连到哪条 net
set net [get_attribute [get_pins U2/A] owner_net]
puts "U2/A connects to net: $net"
;# → U2/A connects to net: BUS0

# 遍历 cell 所有 pin 及其 net
foreach pin_obj [get_pins U4/*] {
    set pin_name [get_object_name $pin_obj]
    set net_name [get_attribute $pin_obj owner_net]
    puts "$pin_name -> $net_name"
}
```

---

### 7.4 实例讲解：Port / Net 属性（课件）

![Port direction、Net full_name、get_object_name 与常见错误](./assets/synopsys-tcl-object-attributes-examples-slide.png)

课件继续补充 **Port** 和 **Net** 对象的属性，并强调 `get_attribute` 的 **正确写法**。

#### Port 对象：`direction` 属性

| 项目 | 说明 |
|------|------|
| **对象类型** | Port object |
| **属性名** | `direction` |
| **含义** | Port 的 **方向**（输入 / 输出 / 双向） |

**例题 1：输入 port**

```tcl
Shell> get_attribute [get_ports A] direction
{in}
```

原理图上 **Port A** 在 RISC_CORE 左侧输入，方向为 **in**。

**例题 2：输出 port**

```tcl
Shell> get_attribute [get_ports OUT[1]] direction
{out}
```

`OUT[1]` 是总线 `OUT1[1:0]` 的 **第 1 bit** 输出 port，方向为 **out**。

| Port | 典型 `direction` |
|------|------------------|
| `A`、`B`、`C`、`D` | `in` |
| `CLK` | `in` |
| `OUT[0]`、`OUT[1]` | `out` |

**脚本用法：**

```tcl
foreach port_obj [get_ports *] {
    set name [get_object_name $port_obj]
    set dir  [get_attribute $port_obj direction]
    puts "$name : $dir"
}
```

---

#### Net 对象：`full_name` 属性

| 项目 | 说明 |
|------|------|
| **对象类型** | Net object |
| **属性名** | `full_name` |
| **含义** | Net 的 **完整名称**（层次设计中可能含路径前缀） |

**例题：**

```tcl
Shell> get_attribute [get_nets INV0] full_name
{INV0}
```

原理图上 **Net INV0** 是 U2 输出到 U4 的连线（课件用红圈标注）。

在 flat 顶层 design 里，`full_name` 常与短名相同；有层次时可能是 `cpu_core/INV0` 这类全路径。

---

#### `get_attribute` vs `get_object_name`：取 net 名

对 **只要名字** 的场景，两种写法在本例等价：

```tcl
Shell> get_attribute [get_nets INV0] full_name
{INV0}

Shell> get_object_name [get_nets INV0]
{INV0}
```

| 命令 | 适用场景 |
|------|----------|
| `get_object_name [get_nets INV0]` | **通用**：任何对象都可用，直接取名字 |
| `get_attribute [get_nets INV0] full_name` | 明确读 net 的 **full_name 属性**；层次设计下可能与短名不同 |

入门建议：**取对象名优先用 `get_object_name`**；需要 direction、ref_name、owner_net 等 **专用属性** 时用 `get_attribute`。

---

#### 常见错误：不能把字符串直接传给 `get_attribute`

```tcl
Shell> get_attribute INV0 full_name
Error: No attribute found
```

| | 正确 ✓ | 错误 ✗ |
|--|--------|--------|
| 写法 | `get_attribute [get_nets INV0] full_name` | `get_attribute INV0 full_name` |
| 第一个参数 | **对象集合**（`get_nets` 返回） | 普通字符串 `INV0` |
| 结果 | `{INV0}` | `Error: No attribute found` |

**规则：** `get_attribute` 的第一个参数 **必须是 object collection**，不能是裸字符串名字。先用 `get_ports` / `get_cells` / `get_nets` / `get_pins` 拿到对象，再读属性。

```tcl
# ✓ 正确模板
get_attribute [get_<类型> <名字>] <属性名>

# ✗ 错误
get_attribute <名字字符串> <属性名>
```

---

#### 本课件属性对照总表

| 对象类型 | 属性 | 例题命令 | 结果 |
|----------|------|----------|------|
| Cell | `ref_name` | `get_attribute [get_cells -h U3] ref_name` | `{INV}` |
| Pin | `owner_net` | `get_attribute [get_pins U2/A] owner_net` | `{BUS0}` |
| Port | `direction` | `get_attribute [get_ports A] direction` | `{in}` |
| Port | `direction` | `get_attribute [get_ports OUT[1]] direction` | `{out}` |
| Net | `full_name` | `get_attribute [get_nets INV0] full_name` | `{INV0}` |
| Net | （名字） | `get_object_name [get_nets INV0]` | `{INV0}` |

---

### 7.5 命令链：对象 → 属性 → 名字

```
get_pins U2/A  →  pin 对象
       ↓
get_attribute ... owner_net  →  {BUS0}（net 名）
       ↓
get_nets BUS0  →  net 对象（若需继续操作）
```

| 步骤 | 命令 | 得到什么 |
|------|------|----------|
| 1 | `get_cells U3` | Cell 对象 |
| 2 | `get_attribute ... ref_name` | Reference 类型 `INV` |
| 3 | `get_pins U2/A` | Pin 对象 |
| 4 | `get_attribute ... owner_net` | 所连 Net 名 `BUS0` |
| 5 | `get_object_name $obj` | 任意对象的字符串名 |

---

### 7.6 与 `get_*` / `get_object_name` 的关系

| 命令 | 作用 |
|------|------|
| `get_cells` / `get_pins` / … | 按名字 **找到对象** |
| `get_object_name` | 从对象 **取名字** |
| `get_attribute` | 从对象 **取某个属性值** |

三者常组合使用：

```tcl
set ref [get_attribute [get_cells U3] ref_name]
set net [get_attribute [get_pins U2/A] owner_net]
set pin [get_object_name [get_pins U2/A]]
;# ref=INV, net=BUS0, pin=U2/A
```

---

### 7.7 常见对象属性（扩展）

入门先掌握课件两个；工业界还常遇到：

| 对象 | 属性 | 含义 |
|------|------|------|
| Port | `direction` | `in` / `out` / `inout` |
| Cell | `ref_name` | Reference / 库单元类型 |
| Cell | `full_name` | 层次全名 |
| Pin | `owner_net` | 所连 net 名 |
| Pin | `direction` | in / out / inout |
| Net | `full_name` | 层次全名 |

> 完整属性列表因工具（DC / PT）和版本而异，用 `report_attribute -application` 或工具手册查询。

---

### 7.8 `get_attribute` 速查

| 场景 | 命令 |
|------|------|
| Cell 的 reference 类型 | `get_attribute [get_cells U3] ref_name` |
| 层次查找 cell | `get_attribute [get_cells -h U3] ref_name` |
| Pin 所连 net | `get_attribute [get_pins U2/A] owner_net` |
| Port 方向 | `get_attribute [get_ports A] direction` |
| Net 全名 | `get_attribute [get_nets INV0] full_name` |
| 取对象名（通用） | `get_object_name [get_nets INV0]` |
| 配合 foreach | `get_attribute $port_obj direction` |
| **禁止** | ~~`get_attribute INV0 full_name`~~ → 必须先 `get_nets` |

---

## 8. 按属性过滤：`get_* -f`

![get_* -f 选项：按 direction、ref_name 过滤 port/pin/cell](./assets/synopsys-tcl-get-filter-slide.png)

课件：**理解了属性，就能做更多的事情啦。**

前面用 `get_attribute` **逐个读** 属性；`-f` 选项可以在 `get_*` 时 **按属性条件过滤**，一次得到想要的 object 集合。

### 8.1 语法

```tcl
get_ports  * -f "attribute==value"
get_pins   * -f "attribute == value"
get_cells  * -f "attribute == value"
```

| 项目 | 说明 |
|------|------|
| **选项** | `-f`（filter 的缩写；部分文档也写 **`-filter`**，语义相同） |
| **作用** | 在名字匹配（如 `*`）的基础上，再按 **属性条件** 筛选 |
| **过滤表达式** | 字符串，如 `"direction==in"`、`"ref_name == INV"` |
| **返回值** | 满足 **名字模式且属性条件** 的对象集合 |

**与 §7 的关系：**

```
get_attribute  →  已知对象，读它的某个属性值
get_* -f       →  不知道有哪些对象，按属性条件批量找出对象
```

---

### 8.2 例-1：所有 direction 为 input 的 port

**题目：** 想得到所有方向是 **input** 的 port。

```tcl
Shell> get_ports * -f "direction==in"
{A B C D CLK}
```

| 部分 | 说明 |
|------|------|
| `get_ports *` | 候选：全部 port |
| `-f "direction==in"` | 过滤：只保留 **direction == in** 的 |
| `{A B C D CLK}` | 5 个输入 port（含时钟 CLK） |

原理图对照：左侧 `A`、`B`、`C`、`D` 与底部 `CLK` 均为 input port；`OUT1[1:0]` 为 output，不在结果中。

**SDC 直觉：** 批量约束所有 input port 时很有用：

```tcl
set_input_delay 2 -clock clk [get_ports * -f "direction==in"]
```

---

### 8.3 例-2：所有 direction 为 output 的 pin

**题目：** 想得到所有方向是 **output** 的 pin。

```tcl
Shell> get_pins * -f "direction ==out"
{U1/Q0 U1/Q1 U2/Z U3/Z REGFILE/Q[0] REGFILE/Q[1] ...}
```

| 部分 | 说明 |
|------|------|
| `get_pins *` | 候选：全部 pin |
| `-f "direction ==out"` | 过滤：只保留 **输出 pin**（`==` 两侧空格通常可省略） |
| 结果 | U1 的 Q0/Q1、U2/U3 的 Z、REGFILE 的 Q 等 |

原理图对照：

| Cell | 输出 pin（direction=out） |
|------|---------------------------|
| `U1` ENCODER | `Q0`、`Q1` |
| `U2`、`U3` INV | `Z` |
| `U4` REGFILE | `Q[0]`、`Q[1]` |

> 课件结果中实例名可能显示为 `REGFILE/Q[0]` 或 `U4/Q[0]`，依工具层次命名而定。

---

### 8.4 例-3：所有 ref_name 为 INV 的 cell

**题目：** 想得到所有 **ref_name 是 INV** 的 cell。

```tcl
Shell> get_cells * -f "ref_name == INV"
{U2 U3}
```

| 部分 | 说明 |
|------|------|
| `get_cells *` | 候选：全部 cell 实例 |
| `-f "ref_name == INV"` | 过滤：reference 类型为 **INV** |
| `{U2 U3}` | 两个反相器实例（原理图 U2、U3 被圈出） |

与 §7.2 对照：

```tcl
get_attribute [get_cells U3] ref_name    ;# → INV（单个查询）
get_cells * -f "ref_name == INV"         ;# → {U2 U3}（批量筛选）
```

**脚本用法：**

```tcl
# 对所有 INV 做 dont_touch
set_dont_touch [get_cells * -f "ref_name == INV"]

# 打印所有 input port 名
foreach p [get_ports * -f "direction==in"] {
    puts [get_object_name $p]
}
```

---

### 8.5 三道例题对照

| 例题 | 命令 | 结果 | 过滤条件 |
|------|------|------|----------|
| 例-1 | `get_ports * -f "direction==in"` | `{A B C D CLK}` | input port |
| 例-2 | `get_pins * -f "direction ==out"` | `{U1/Q0 U1/Q1 U2/Z U3/Z ...}` | output pin |
| 例-3 | `get_cells * -f "ref_name == INV"` | `{U2 U3}` | INV 类型 cell |

---

### 8.6 过滤表达式要点

| 写法 | 说明 |
|------|------|
| `"direction==in"` | 等于（`==` 两侧可无空格） |
| `"direction == out"` | 等于（有空格也可） |
| `"ref_name == INV"` | 字符串比较 |
| 组合条件 | 依工具支持，如 `"direction==in && is_clock_pin==false"`（查手册） |

| 对比 | `get_*` 名字模式 | `get_* -f` |
|------|------------------|------------|
| 按 **名字** 筛 | `get_cells U*`、`get_nets INV*` | — |
| 按 **属性** 筛 | — | `get_cells * -f "ref_name==INV"` |
| 两者结合 | `get_ports CLK` | `get_ports * -f "direction==in"` |

---

### 8.7 `get_* -f` 速查

| 场景 | 命令 |
|------|------|
| 全部 input port | `get_ports * -f "direction==in"` |
| 全部 output pin | `get_pins * -f "direction==out"` |
| 全部 INV cell | `get_cells * -f "ref_name == INV"` |
| 配合 SDC | `set_input_delay ... [get_ports * -f "direction==in"]` |
| 读单个属性 | `get_attribute [get_cells U3] ref_name`（§7） |

---

### 8.8 练习：得到电路中所有的 inverter（课件）

![练习：得到所有 inverter — get_buffers -inverter 与 get_inverters](./assets/synopsys-tcl-get-inverters-exercise-slide.png)

**题目：** 假定我们想得到电路中 **所有的 inverter（反相器）**，应该输入什么样的脚本？

原理图 **RISC_CORE** 里，反相器是 **U2（INV）** 和 **U3（INV）**：

```
U1/Q0 ── BUS0 ──► [ U2 INV ] ── INV0 ──► U4/D0
U1/Q1 ── BUS1 ──► [ U3 INV ] ── INV1 ──► U4/D1
```

期望结果：选中 **U2、U3** 两个 inverter 实例。

---

#### 解答 (1)：Synopsys 专用指令 `get_buffers -inverter`

```tcl
get_buffers -inverter
;# 或依工具版本：
;# get_buffers -inverter *
```

| 要点 | 说明 |
|------|------|
| **命令** | `get_buffers` — Synopsys 提供的 **专用查询**，按 buffer/inverter 类型筛选 |
| **选项** | `-inverter` — 只返回 **反相器** cell |
| **优点** | 不依赖实例名 `U2/U3`，也不依赖 RTL 里 ref 是否叫 `INV`；综合后库 cell 名为 `INVD1` 等也能识别 |
| **适用** | DC / PT 等 Synopsys 工具内 |

> 课件强调这是 **Synopsys Tcl 内置能力**，比手写名字匹配更可靠。

---

#### 解答 (2)：用已学知识组合（等价思路）

**方法 A — §8.4 属性过滤（RTL 阶段 ref_name 为 INV）：**

```tcl
get_cells * -f "ref_name == INV"
;# → {U2 U3}
```

**方法 B — 按名字模式（本例题碰巧实例名可猜）：**

```tcl
get_cells {U2 U3}
```

**方法 C — 自定义 proc 封装（课件「人工扩展 TCL」）：**

```tcl
proc get_inverters {} {
    # 优先用 Synopsys 内置（若存在）
    if {[llength [info commands get_buffers]] > 0} {
        return [get_buffers -inverter]
    }
    # 回退：按 ref_name 过滤
    return [get_cells * -f "ref_name == INV"]
}

get_inverters
;# → {U2 U3}
```

课件写的 **`get_inverters`** 不是标准 Tcl 命令，而是 **用 `proc` 自己封装** 的便捷命令（见 [34 - Tcl §7.9 proc](./34-tcl-入门.md#79-过程函数proc)）。

---

#### 三种写法对照

| 写法 | 命令 | 本设计结果 | 特点 |
|------|------|------------|------|
| 专用指令 | `get_buffers -inverter` | `{U2 U3}` | Synopsys 内置，综合后仍好用 |
| 属性过滤 | `get_cells * -f "ref_name == INV"` | `{U2 U3}` | 通用 `get_* -f`，依赖 ref_name |
| 自定义 proc | `get_inverters` | `{U2 U3}` | 封装复用，flow 脚本常见 |

---

#### 综合后要注意

RTL 阶段 ref 常叫 `INV`；综合映射到标准单元库后，`ref_name` 可能变为 `INVD1`、`INVX1` 等（见 [54 - 标准单元命名](./54-standard-cell-naming-入门.md)）：

```tcl
# RTL 网表
get_cells * -f "ref_name == INV"           ;# → {U2 U3}

# 综合后可能需：
get_cells * -f "ref_name =~ INVD*"        ;# 正则匹配（依工具）
get_buffers -inverter                      ;# 仍可用（推荐）
```

---

#### 练手：选中 inverter 后做什么？

```tcl
# 禁止优化所有反相器
set_dont_touch [get_buffers -inverter]

# 打印 inverter 实例名
foreach inv [get_buffers -inverter] {
    puts [get_object_name $inv]
}
;# → U2
;# → U3

# 与 §7 结合：看 inverter 输出 pin 连到哪条 net
foreach inv [get_buffers -inverter] {
    set z_pin [get_pins [get_object_name $inv]/Z]
    set net   [get_attribute $z_pin owner_net]
    puts "[get_object_name $inv]/Z -> $net"
}
;# → U2/Z -> INV0
;# → U3/Z -> INV1
```

---

## 9. 其他 Synopsys `get_*` 命令（预告）

已讲 `get_ports`、`get_cells`、`get_nets`、`get_object_name`、`get_attribute`、`get_* -f`；其余常见命令：

| 命令 | 查什么 | 示例 |
|------|--------|------|
| `get_pins` | 实例引脚 | `get_pins U4/CLK` |
| `get_clocks` | 已定义时钟 | `get_clocks` |
| `get_buffers` | buffer/inverter 专用查询 | `get_buffers -inverter`（§8.8） |

```tcl
report_timing -from [get_pins reg_a/CK] -to [get_pins reg_b/D]
```

---

## 10. 自检清单

- [ ] 能说出 Port 与 Pin 的区别
- [ ] 能说出 **Cell（实例名）** 与 **Reference（类型名 / ref_name）** 的区别
- [ ] 能说出 **Net（线网）** 与 Cell / Pin 的区别
- [ ] 理解 **`get_*`（名→对象）** 与 **`get_object_name`（对象→名）** 的互补关系
- [ ] 会用 `get_attribute [get_cells U3] ref_name` 得到 `{INV}`
- [ ] 会用 `get_attribute [get_pins U2/A] owner_net` 得到 `{BUS0}`
- [ ] 会用 `get_attribute [get_ports A] direction` 得到 `{in}`、`{out}`
- [ ] 会用 `get_attribute [get_nets INV0] full_name` 与 `get_object_name [get_nets INV0]`
- [ ] 知道 **不能** 写 `get_attribute INV0 full_name`，必须先 `[get_nets INV0]`
- [ ] 会用 `get_ports * -f "direction==in"` 筛选 input port
- [ ] 会用 `get_cells * -f "ref_name == INV"` 得到 `{U2 U3}`
- [ ] 理解 `get_attribute`（读属性）与 `get_* -f`（按属性筛对象）的区别
- [ ] 会 `get_ports CLK`、`get_cells U4`、`get_nets INV*` 并读懂返回值
- [ ] 会用 `get_object_name [get_ports CLK]` 得到字符串 `CLK`
- [ ] 知道 `No object Found!` / `{}` 表示对象不存在
- [ ] 会用 `get_ports *`、`get_cells *`、模式匹配 `get_cells *3`、`get_nets INV*` 查询对象
- [ ] 知道取所有 inverter 可用 `get_buffers -inverter` 或 `get_cells * -f "ref_name == INV"`
- [ ] 能写 `create_clock ... [get_ports CLK]`、`set_dont_touch [get_cells ...]`、`set_max_fanout ... [get_nets ...]` 的基本形式
- [ ] 能说出 DC 自动化 Flow 中 `run.csh` → `top.tcl` → `script.tcl` → `reports/` 的关系
- [ ] 能说出 `v_list` 存 `.v` 路径、`clk_list` 存匹配到的时钟 port 名
- [ ] 理解 `script.tcl` 由子脚本 **自动生成**，并非人工手写

---

## 11. 使用 Tcl 设计 DC 自动化 Flow

前面章节学的是 **在 DC Shell 里查对象、读属性**；本节把 Tcl 用到 **整次综合流程的自动化** —— 课件标题：**使用 Tcl 语言设计 DC 的自动化 Flow**。

### 11.1 自动化平台是什么？

![DC 自动化 Flow 总览：run.csh → 自动化平台 → 综合结果与报告](./assets/synopsys-dc-flow-overview-slide.png)

**课件原话：**

> 自动化电路综合平台只需用户将 **待综合的设计和库文件** 放入一个文件夹，**修改与待综合设计有关的环境变量参数**，在命令窗口 **唤醒 DC 的指令**，即自动化地完成综合过程，并得到 **综合后的网表文件** 和 **所需的报告**。

**三步总流程：**

```
人工输入                自动化 FLOW 平台              输出
Shell> ./run.csh   →   （Tcl 脚本链自动执行）   →   综合结果 + 各种报告
                              ↑
                    此后全自动，人不干预
```

| 阶段 | 用户做什么 | 平台做什么 |
|------|------------|------------|
| **准备** | 放设计/库文件、改环境变量 | — |
| **启动** | 执行 `./run.csh` | 创建目录、依次 source Tcl |
| **等待** | 不干预 | DC 读约束、综合、写 report |
| **交付** | 取 `reports/` 下网表与报告 | — |

---

### 11.2 运行流程（5 步）

![DC 自动化运行流程：run.csh、reports/work、top.tcl 子脚本链](./assets/synopsys-dc-flow-run-process-slide.png)

| 步骤 | 内容 |
|------|------|
| **①** | 运行 **`run.csh`** 脚本，启动 DC |
| **②** | 创建两个文件夹：**`reports`**（存报告）和 **`work`**（存运行过程文档与脚本） |
| **③** | 启动顶层脚本 **`top.tcl`** |
| **④** | `top.tcl` **按顺序** 启动各子脚本，最终 **生成** `work/script.tcl` |
| **⑤** | DC **读取** `script.tcl` 中的约束，完成综合，把所有 report 写入 **`reports/`** |

**脚本运行流程图（课件）：**

```
开始
  ↓
run.csh ──生成──► reports/          work/
                      │                │
                      │           top.tcl 依次运行：
                      │             1. parameter.tcl
                      │             2. set_library.tcl
                      │             3. read_design.tcl
                      │             4. create_clock.tcl
                      │             5. set_rst.tcl
                      │             6. set_cons.tcl
                      │             7. set_io.tcl
                      │             8. script.tcl  ──生成──► work/script.tcl
                      │                │
                      ◄────────────────┘
                 面积报告 / 网表 / 约束报告
  ↓
结束
```

> 课件中子脚本顺序在不同页略有差异（`set_io` 与 `set_cons` 先后）；核心是 **parameter → library → design → clock → rst → constraints → io → 最终 script.tcl**。

---

### 11.3 `top.tcl` 与子脚本分工

![top.tcl 脚本运行机制：各子脚本生成的约束类型](./assets/synopsys-dc-flow-top-tcl-modules-slide.png)

`top.tcl` 是 **调度器**：不手写全部 DC 命令，而是 **依次 source 子脚本**，每个子脚本负责 **生成一类约束** 并写入最终的 `script.tcl`。

| 子脚本 | 作用（课件） |
|--------|--------------|
| **`parameter.tcl`** | 环境变量、设计名、路径等全局参数 |
| **`set_library.tcl`** | 生成设定 **库文件** 和 **search_path** 的约束 |
| **`read_design.tcl`** | 生成 **读入设计文件**（Verilog 等）的约束 |
| **`create_clock.tcl`** | 生成 **时钟源** 相关约束（`create_clock` 等）；常调用 **`find_clk.tcl`** 自动匹配 clk port |
| **`set_rst.tcl`** | 生成 **复位端口** 约束 |
| **`set_io.tcl`** | 生成 **输入/输出端口** 约束（`set_input_delay` 等） |
| **`set_cons.tcl`** | 生成 **保存门级网表、各种 report 文件** 的约束 |
| **`script.tcl`** | **汇总** 上述子脚本输出，供 DC 一次性读取执行 |

**数据流：**

```
各子 .tcl  ──生成约束片段──►  script.tcl  ──DC 读取──►  综合 + reports/
     ↑                           │
  top.tcl 按序 source              └── 落在 work/ 目录
```

课件标注：**DC → 约束文件 `.tcl`** —— 自动化 Flow 的本质是 **用 Tcl 批量生成 DC 可执行的约束与命令脚本**。

---

### 11.4 注意事项（课件）

![DC 自动化 Flow 注意：约束自动生成、写入 script.tcl](./assets/synopsys-dc-flow-notes-slide.png)

1. **以上所有约束都自动生成，无需人为干预。**
2. **库文件、代码、时钟、复位、输入输出等均根据代码自动进行匹配，并生成相应的约束。**
3. **最终所有的约束都被写入 `script.tcl` 中，供 DC 读取，完成最终的逻辑综合过程。**

| 要点 | 含义 |
|------|------|
| 自动化 | 用户只改参数/放文件，不逐条敲 `create_clock` |
| 匹配 | Tcl 脚本解析设计（port、clock、filelist）自动对齐约束 |
| 交付物 | `work/script.tcl` = 本次综合的「命令合同」；`reports/` = 网表 + 报告 |

---

### 11.5 推荐目录结构

```
project/
├── run.csh              # 入口：建目录、启动 DC、source top.tcl
├── top.tcl              # 顶层：按序 source 子脚本
├── parameter.tcl
├── set_library.tcl
├── read_design.tcl
├── create_clock.tcl
├── find_clk.tcl         # 匹配 clk port → work/clk_list（§11.8）
├── set_rst.tcl
├── set_io.tcl
├── set_cons.tcl
├── filelist.tcl         # 递归找 .v 文件（§11.7）
├── rtl/                 # 用户放入待综合 Verilog
├── lib/                 # .lib / .db
├── work/                # 运行生成：script.tcl、v_list、clk_list 等
│   ├── script.tcl
│   ├── v_list           # .v 路径列表（filelist.tcl 生成）
│   └── clk_list         # 时钟 port 名（find_clk.tcl 生成）
└── reports/             # 综合输出
    ├── *.v              # 网表
    ├── area.rpt         # 面积报告
    └── timing.rpt       # 时序/约束报告
```

**最小 `run.csh` 概念示例：**

```shell
#!/bin/csh
mkdir -p reports work
dc_shell -f top.tcl | tee work/dc.log
```

**最小 `top.tcl` 概念示例：**

```tcl
source parameter.tcl
source set_library.tcl
source read_design.tcl
source create_clock.tcl
source set_rst.tcl
source set_cons.tcl
source set_io.tcl
source work/script.tcl
```

---

### 11.6 重要子模块：代码读入约束生成

![代码读入约束生成：extension → filelist.tcl → v_list → script.tcl](./assets/synopsys-dc-flow-read-design-slide.png)

`read_design.tcl` 依赖 **filelist 生成** 模块，工作流程：

| 步骤 | 操作 |
|------|------|
| **①** | 设计文件通常用 **Verilog**，扩展名为 **`v`**，先将变量 **`extension`** 设为 `v` |
| **②** | 调用 **`filelist.tcl`**：把所有 `.v` 文件的 **路径** 输出到文档 **`v_list`** |
| **③** | 打开 **`v_list`**，根据内容把 **读入设计文件的指令**（如 `read_verilog`）写入 **`script.tcl`** |

**脚本运行流程：**

```
开始 → 设置 extension=v → 运行 filelist.tcl → 打开 v_list → 输出读入指令到 script.tcl → 结束
```

**`v_list` 示例：**

```text
./rtl/chip_top.v
./rtl/u_spi_ctrl.v
./rtl/u_fifo.v
```

**生成的 `script.tcl` 片段示例：**

```tcl
read_verilog ./rtl/chip_top.v
read_verilog ./rtl/u_spi_ctrl.v
read_verilog ./rtl/u_fifo.v
current_design chip_top
link
```

与 [§3 get_ports](#3-综合软件常见指令get_ports)、[15 - SDC](./15-sdc-入门.md) 衔接：读入设计后，`create_clock.tcl` 才会对真实 port 写 `create_clock [get_ports CLK]`。

---

### 11.7 重要子模块：`filelist.tcl` 与 `FindFile`

![filelist.tcl：FindFile 递归 proc 与脚本运行流程图](./assets/synopsys-dc-flow-filelist-slide.png)

课件给出核心 **`proc FindFile`** —— 递归遍历目录，找出指定扩展名的文件并写入 list 文档。

```tcl
proc FindFile { myDir result } {
  if {[catch {cd $myDir} err]} {
    puts $result $err
    return
  }
  foreach myfile [glob -nocomplain *] {
    cd $myDir
    if {[string equal $myfile ""]} {
      return
    }
    set fullfile [file join $myDir $myfile]
    if {[file isdirectory $myfile]} {
      FindFile $fullfile $result
    } elseif {[string equal [file extension $fullfile] [format ".%s" $::extension]]} {
      puts $result $fullfile
    }
  }
}
```

| 代码 | 含义 |
|------|------|
| `proc FindFile { myDir result }` | 定义过程：从 `myDir` 搜索，结果写入 channel `result` |
| `cd $myDir` | 切换到当前目录 |
| `glob -nocomplain *` | 列出当前目录所有条目 |
| `file isdirectory` | 若是子目录 → **递归** 调用 `FindFile` |
| `file extension` + `$::extension` | 若扩展名匹配（如 `.v`）→ `puts $result $fullfile` |

**流程图逻辑：**

```
开始 → 切换到工作路径 → 列出下级文件
  → 列表为空？是 → 结束
  → 否 → 是目录？是 → 递归 FindFile
       → 否 → 扩展名一致？是 → 输出路径到 list 文档
                → 否 → 继续下一个文件
```

**调用示例：**

```tcl
set ::extension v
set fp [open "work/v_list" w]
FindFile ./rtl $fp
close $fp
;# 再由 read_design.tcl 读 v_list 生成 read_verilog 命令
```

用到的 Tcl 知识：[34 篇 `proc`](./34-tcl-入门.md#79-过程函数proc)、[§7.13 文件 `open`/`puts`/`close`](./34-tcl-入门.md#713-文本处理open--gets--close课件)、`foreach`、`catch`。

---

### 11.8 重要子模块：匹配时钟端口 `find_clk.tcl`

![find_clk.tcl：搜索时钟端口、输出到 work/clk_list](./assets/synopsys-dc-flow-find-clk-slide.png)

**模块名：** **`find_clk.tcl`** —— 为 `create_clock.tcl` 提供 **自动识别时钟 port** 的能力。

#### 功能

搜索 RTL 代码中的 **所有时钟端口**，将结果输出到 **`work/clk_list`** 文档。

#### 工作流程

| 步骤 | 操作 |
|------|------|
| **①** | 打开 **`v_list`** 文档，找到 **顶层设计的路径**，打开该 Verilog 文件 |
| **②** | 用 **正则表达式** 匹配其中的 **`clk` 端口** |
| **③** | 将匹配到的时钟 **port 名** 输出到 **`work/clk_list`** |

**脚本运行流程：**

```
开始 → 打开 v_list → 找到顶层设计路径 → 打开顶层设计
     → 正则匹配 clk 端口 → 输出到 clk_list → 结束
```

#### 回忆：`v_list` 里存什么？

> 课件提问：**v_list 文档中存放的是什么？**

答：见 [§11.6](#116-重要子模块代码读入约束生成) —— **`v_list` 存放所有 `.v` 设计文件的路径列表**（由 `filelist.tcl` / `FindFile` 生成）。`find_clk.tcl` 从中取出 **顶层设计** 那一行，打开该文件扫描 port 声明。

```
v_list 内容示例：
  ./rtl/chip_top.v      ← 顶层设计，find_clk 打开此文件
  ./rtl/u_spi_ctrl.v
  ./rtl/u_fifo.v
```

**`clk_list` 输出示例：**

```text
clk
sck
spi_clk
```

后续 `create_clock.tcl` 读取 `clk_list`，为每个 port 生成：

```tcl
create_clock -name clk -period 10 [get_ports clk]
create_clock -name sck -period 20 [get_ports sck]
```

---

### 11.9 `find_clk.tcl` 核心代码（正则 + 逐行读文件）

![find_clk 核心代码：for+gets 逐行读 Verilog，regexp 匹配 input clk 端口](./assets/synopsys-dc-flow-find-clk-code-slide.png)

课件给出扫描 Verilog 源文件的核心循环（与 [34 篇 §7.13 `gets`](./34-tcl-入门.md#713-文本处理open--gets--close课件)、[§7.12 `regexp`](./34-tcl-入门.md#712-正则匹配regexp课件) 衔接）：

```tcl
for {} {[eof $designfile]==0} {set fdesign [gets $designfile]} {

  if {[regexp {input.*} $fdesign a]} {
    ;# 匹配声明 input 端口的那一行
    if {[regexp {[^ ,( ]*clk[^ ,;]*} $a rport]} {
      ;# 在该行中匹配名字含 clk 的端口
      puts $fport $rport
      ;# 将端口名写入 clk_list
    }
  }
}
```

| 部分 | 含义 |
|------|------|
| `for {} {[eof $designfile]==0} {set fdesign [gets $designfile]}` | 逐行读顶层设计文件直到 EOF |
| `regexp {input.*} $fdesign a` | 找 **input 声明行**（Verilog port 列表） |
| `regexp {[^ ,( ]*clk[^ ,;]*} $a rport` | 在该行找 **名字含 `clk`** 的 port（如 `clk`、`sck`、`spi_clk`） |
| `puts $fport $rport` | 写入 `clk_list` 文件 |

**正则 `{[^ ,( ]*clk[^ ,;]*}` 直觉：**

| 片段 | 匹配 |
|------|------|
| `[^ ,( ]*` | port 名开头（非空格、逗号、括号） |
| `clk` | 必须含子串 `clk` |
| `[^ ,;]*` | 后续字符直到逗号/分号 |

**与 DC 内查询的对比：**

| 阶段 | 方法 |
|------|------|
| **综合前**（RTL 文本） | `find_clk.tcl` + `regexp` 扫 Verilog |
| **读入设计后**（DC 内） | `get_ports * -f "direction==in"` + 命名规则，或 `get_ports CLK` |

---

### 11.10 `script.tcl` 完全自动生成（课件总结）

![script.tcl 由平台自动生成、top.tcl 调用子模块后执行](./assets/synopsys-dc-flow-script-tcl-auto-slide.png)

课件总结 **其他子脚本的工作机制** 与 `filelist.tcl` / `find_clk.tcl` **相同**：

| 要点 | 说明 |
|------|------|
| **约束汇总** | 最终所有约束都写入 **`script.tcl`** |
| **非人工** | `script.tcl` 由 **自动化综合平台完全生成**，**并非人工手写** |
| **执行方式** | 自动化平台运行 → **`top.tcl` 调用各子模块脚本** 生成 `script.tcl` → **再执行** `script.tcl` 完成综合 |

**完整闭环（课件流程图）：**

```
run.csh
  ├── 生成 reports/ 、 work/
  └── top.tcl 依次：
        parameter.tcl → set_library.tcl → read_design.tcl ──┐
        create_clock.tcl → set_rst.tcl → set_cons.tcl ─────┼──► 生成 work/script.tcl
        set_io.tcl ────────────────────────────────────────┘
        运行 script.tcl  ──►  reports/（面积报告、网表、约束报告）
结束
```

| 文件 | 谁生成 | 谁执行 |
|------|--------|--------|
| `v_list` | `filelist.tcl` | `read_design.tcl` / `find_clk.tcl` 读取 |
| `clk_list` | `find_clk.tcl` | `create_clock.tcl` 读取 |
| `script.tcl` | 各子脚本 **追加写入** | `top.tcl` 最后 **source** 或 DC 读取 |
| `reports/*` | DC 综合 | 用户 signoff |

> **核心思想：** 工程师写 **生成器脚本**（子模块 Tcl）；**不手写** 最终 `script.tcl` 里的成百上千条约束。

---

### 11.11 自动化 Flow 与前面章节的关系

| 本篇前面学的 | 在 DC Flow 里用在哪 |
|--------------|---------------------|
| `set TOP spi_top` | `parameter.tcl` 里定义顶层设计名 |
| `get_ports * -f "direction==in"` | `set_io.tcl` 批量写 input delay |
| `create_clock [get_ports CLK]` | `create_clock.tcl` 生成进 `script.tcl` |
| `get_cells * -f "ref_name == INV"` | 综合后 report / ECO 脚本 |
| `proc` / `source` / `open` | `top.tcl`、`filelist.tcl` 结构 |
| `regexp` + `gets` 逐行读文件 | `find_clk.tcl` 匹配 clk port |
| `get_ports CLK` | 读入设计后 `create_clock.tcl` 写入 `script.tcl` |

---

### 11.12 DC 自动化 Flow 速查

| 项目 | 说明 |
|------|------|
| 入口 | `./run.csh` |
| 顶层调度 | `top.tcl` |
| 工作目录 | `work/`（中间脚本、`script.tcl`、`v_list`） |
| 输出目录 | `reports/`（网表、面积、时序报告） |
| 最终约束汇总 | `work/script.tcl` |
| 找 RTL 文件 | `filelist.tcl` + `FindFile` → `v_list` |
| 找时钟 port | `find_clk.tcl` + `regexp` → `clk_list` |
| 设计扩展名变量 | `extension` = `v` |
| script.tcl | **自动生成**，非人工手写 |

---

## 12. 延伸阅读

| 文档 | 内容 |
|------|------|
| [34 - Tcl 脚本入门](./34-tcl-入门.md) | 通用 Tcl：`set`、`foreach`、`proc`、`regexp`、文件读写 |
| [15 - SDC 入门](./15-sdc-入门.md) | `create_clock`、`set_input_delay` 等约束 |
| [38 - Port、Terminal、Pin 入门](./38-port-terminal-pin-入门.md) | 逻辑 port 与物理 terminal/pin |
| [54 - 标准单元命名规则入门](./54-standard-cell-naming-入门.md) | Reference 命名（INVD1、DFFQX1 等） |
| 03 - 综合与时序 | STA 与综合背景 |
| [35 - 数字 IC 设计全流程](./35-digital-ic-design-flow-入门.md) | 前端/后端全流程 |
| [30 - RTL2GDS 流程与工具链](./30-rtl2gds-flow-and-tools-入门.md) | DC / ICC2 工具对照 |

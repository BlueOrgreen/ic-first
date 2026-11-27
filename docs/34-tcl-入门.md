# 34 - Tcl 脚本入门（IC 数字后端）

> 专题入门 · 约 45–60 分钟 · 配合 [15 - SDC 入门](./15-sdc-入门.md)、[32 - Data Setup 入门](./32-data-setup-入门.md) 阅读

[← DRC Rule Deck 入门](./33-drc-rule-deck-入门.md) | [返回索引](./README.md) | [下一篇：Synopsys Tcl 入门 →](./59-synopsys-tcl-入门.md)

---

## 学习目标

- 理解 Tcl 在 IC 后端中的角色（SDC、P&R flow、STA 脚本）
- 掌握三个最基础命令：`set`、`list`、`puts`
- **能区分大括号 `{}`、双引号 `""`、中括号 `[]` 的解析规则**
- **掌握 `foreach` / `for` / `while` 循环体写法及 `break` / `continue`**
- 能读懂常见 EDA 脚本结构（`source`、`get_*`、Design Object、`foreach` / `for` / `while`、`regexp`、`open`/`gets`/`close`）
- 知道 SDC 与 flow 脚本的区别
- 能在 Mac 上用 `tclsh` 练手

---

## 1. Tcl 是什么？为什么后端离不开它？

**Tcl（Tool Command Language，工具命令语言）** 是 EDA 工具嵌入的脚本语言。Innovus、ICC2、Design Compiler、PrimeTime 的命令行 **原生就是 Tcl**。

![STA 课程大纲与 Tcl 在 EDA 工具中的主导地位对照表](./assets/tcl-eda-tools-dominance.png)

> 图源：数字后端培训 · STA 静态时序分析课件。学习路线通常分三块：**Tcl 入门** → **STA 基础** → **SDC 与练习**。

### 1.1 STA 相关学习路线（课件大纲）

| 序号 | 内容 |
|------|------|
| **1** | **Tcl 语言入门**、Synopsys Tcl 语言入门 |
| **2** | **静态时序分析基础**：工艺库、STA 环境、时序检查方法、多时钟等特殊时序分析 |
| **3** | **SDC 与习题** |

对应本库文档：[34 - Tcl 入门](./34-tcl-入门.md)（本篇）→ [59 - Synopsys Tcl 入门](./59-synopsys-tcl-入门.md)（`get_ports`、Design Object）→ 03 - 综合与时序 §5 STA → [15 - SDC 入门](./15-sdc-入门.md)。

### 1.2 Tcl 在 EDA 工具中的主导地位

课件原话：**Tcl 在集成电路 EDA tool 控制上基本处于霸主地位**——从综合到 Signoff，主流工具的控制/脚本语言几乎都是 Tcl。

| 功能 | 工具 | 语言 |
|------|------|------|
| **数字综合** | DC / Genus | Tcl |
| **DFT** | Tessent / Dftmax | Tcl |
| **布局布线** | Innovus / ICC2 | Tcl |
| **静态时序分析** | PrimeTime / Tempus | Tcl |
| **功耗分析** | Redhawk / Voltus | Tcl |
| **版图工具** | Calibre DRV | Tcl |
| **物理验证** | Calibre / PVS | SVRF / Tcl |
| **形式验证** | LEC / Formality | Tcl |

**转行后端含义：** 会读会写 Tcl，等于能驱动 **DC、Innovus、PrimeTime** 等整条工具链；SDC 本身也是 Tcl 命令集合。

| 场景 | 文件/形式 | 示例 |
|------|-----------|------|
| **时序约束** | `.sdc` | `create_clock`、`set_input_delay` |
| **P&R 全流程** | `run_place_route.tcl` | `init_design`、`place_design`、`route_design` |
| **STA** | `sta.tcl` | `read_verilog`、`report_timing` |
| **开源流程** | `flow.tcl` | OpenLane `./flow.tcl -design spm` |

```mermaid
flowchart LR
    subgraph tcl["Tcl 相关"]
        SDC[".sdc 约束"]
        FLOW["run_*.tcl 流程"]
    end
  subgraph tools["EDA 工具"]
        DC["Design Compiler"]
        PT["PrimeTime"]
        INN["Innovus / ICC2"]
        OL["OpenLane"]
    end
    SDC --> DC & PT & INN
    FLOW --> DC & PT & INN
    OL --> OL
```

**和 TS 背景的类比：**

| Tcl / EDA | 软件工程 |
|-----------|----------|
| `source a.tcl` | `import` / `require` |
| `set VAR value` | 环境变量 / config |
| `[get_ports clk]` | `querySelector` |
| `run_all.tcl` | Makefile / CI pipeline |
| `.sdc` | API 契约 / `tsconfig.json` |

---

## 2. 三种关键符号：`{}`、`""`、`[]`

Tcl 命令统一格式：`命令名 参数1 参数2 ...`（一切参数本质都是字符串）。

读 Tcl 脚本时，**90% 的困惑来自下面三个符号**。先记一张总表，再逐一看。

### 2.1 总览对照表

| 符号 | 名称 | 作用 | 何时解析 | 类比（JS/Shell） |
|------|------|------|----------|------------------|
| `{}` | 大括号 / 花括号 | 字面值、列表、代码块 | **不解析** `$` 和 `[]` | 单引号 `'...'`、模板 raw |
| `""` | 双引号 | 可拼接字符串 | **立即解析** `$变量` 和 `[命令]` | 双引号 `"..."`、`` `${x}` `` |
| `[]` | 中括号 / 方括号 | 命令替换 | **立即执行** 内部命令，结果代入 | `$(cmd)`、`` `${fn()}` `` |

```tcl
set x 10

puts {x is $x}              ;# 大括号：原样 → x is $x
puts "x is $x"              ;# 双引号：展开 → x is 10
set y [expr {$x + 5}]       ;# 中括号：执行 → y = 15
```

---

### 2.2 大括号 `{}` — 原样保留，延迟解析

#### 核心规则

大括号里的内容 **整体当作一个字面值**，Tcl **不会** 在里面做变量替换或命令替换。

```tcl
set period 10
set clk    clk

puts {period is $period}                    ;# period is $period
puts {create_clock -period 10 [get_ports clk]}  ;# 方括号也不执行
```

#### 常见用途

**1. 表示列表（最常用）**

```tcl
set layers {M1 M2 M3 M4}
set ports  {clk rst_n data_in data_out}
set lef    {tech.lef stdcell.lef}
```

三个元素 `M1`、`M2`、`M3` 被组成一个列表。元素之间用空格分隔；若元素本身含空格，需用嵌套大括号：

```tcl
set path {/home/user/my design/top.lef}     ;# 一个元素，含空格
set paths {{/path/a b/file.lef} {tech.lef}} ;# 两个元素
```

**2. 代码块（`if` / `foreach` / `proc` 的主体）**

```tcl
foreach port {clk rst_n din} {
    puts "port: $port"    ;# 进入块之后才解析 $port
}
```

注意：进入 `{}` 代码块后，块 **内部** 会正常解析 `$` 和 `[]`——大括号只保护 **最外层** 不被提前解析。

**3. SDC / 约束里保护 `get_*` 不被错误展开**

写进文件、稍后由工具读取时，有时需要字面量形式：

```tcl
# 生成一行 SDC 文本（不立刻执行 get_ports）
puts {create_clock -name clk -period 10 [get_ports clk]}
```

**4. 路径、正则、含特殊字符的字符串**

```tcl
set RUN_DIR  {./output/run_001}
set PATTERN  {u_fifo/*}
set SDC_LINE {set_false_path -from [get_ports rst_n]}
```

正则匹配详见 [§7.12 `regexp`](#712-正则匹配regexp课件)。

#### 大括号要点

| 要点 | 说明 |
|------|------|
| 不能嵌套换行随意断 | `{a b` 换行 `c}` 可以，但 `{` `}` 必须配对 |
| 不能 `\"` 转义 | 大括号内没有转义序列，`\"` 就是反斜杠+引号 |
| 列表 vs 字符串 | Tcl 不严格区分；`{a b c}` 既是列表字面量，也是字符串 |
| 末尾空格 | `{a b }` 会保留 `b` 后的空格，写路径时要注意 |

---

### 2.3 双引号 `""` — 立即展开变量与命令

#### 核心规则

双引号内会 **立即** 做两件事：

1. **`$变量`** → 替换成变量值
2. **`[命令]`** → 先执行命令，再代入结果

```tcl
set TOP    spi_top
set period 10

puts "Design: $TOP"
puts "period = $period ns"
puts "path: ./runs/${TOP}_v1"              ;# ${} 明确变量边界
set msg "clock period is [expr {$period * 2}] ns"
puts $msg                                   ;# clock period is 20 ns
```

#### `${变量名}` 何时必须用

当变量名后面紧跟字母/数字时，用 `{}` 划清边界：

```tcl
set TOP top
set TOP_v2 top_revision_2

puts $TOP_v2        ;# 错误： Tcl 找变量 TOP_v2
puts ${TOP}_v2      ;# 正确： top_v2
```

#### 双引号内的转义

| 写法 | 含义 |
|------|------|
| `\"` | 字面量双引号 |
| `\$` | 字面量 `$`，不展开变量 |
| `\[` `\]` | 字面量 `[` `]`，不执行命令 |
| `\\` | 字面量反斜杠 |
| `\n` | 换行符 |

```tcl
puts "literal dollar: \$period"
puts "literal bracket: \[get_ports clk\]"
```

#### 在后端脚本里的典型用法

```tcl
set TOP       chip_top
set NETLIST   ./syn/${TOP}.v
set RUN_DIR   ./runs/${TOP}_[clock format [clock seconds] -format "%Y%m%d"]
set LEF_FILES [list ./lef/tech.lef ./lef/stdcell.lef]

puts ">>> Loading $TOP from $NETLIST"
puts ">>> LEF count: [llength $LEF_FILES]"
```

第二行 `puts` 里：`$NETLIST` 展开，`[llength $LEF_FILES]` 先执行再拼进字符串。

---

### 2.4 中括号 `[]` — 命令替换

#### 核心规则

`[...]` 表示：**先执行里面的 Tcl 命令，把返回值作为当前位置的一个参数**。

类似 shell：

```bash
echo "today is $(date +%Y)"
```

Tcl：

```tcl
puts "today is [clock format [clock seconds] -format "%Y-%m-%d"]"
```

#### 单层与嵌套

```tcl
# 单层
set period [expr {1000.0 / 100}]           ;# → 10.0
set ports  [get_ports clk]                 ;# EDA 工具内
set n      [llength {M1 M2 M3}]            ;# → 3

# 嵌套：从内到外执行
set msg [format "WNS=%.3f corner=%s" -0.125 {ss_125c}]
```

下面这行的执行顺序：

```tcl
set RUN_DIR "./runs/[clock format [clock seconds] -format "%Y%m%d"]/top"
```

1. `[clock seconds]` → 当前时间戳
2. `[clock format ...]` → 格式化成 `20250616`
3. 拼成 `./runs/20250616/top`

#### EDA 脚本里无处不在

```tcl
create_clock -period 10 [get_ports clk]
set_input_delay 2 -clock clk [all_inputs]
set_dont_touch [get_cells u_sram/*]
report_timing -from [get_pins reg_a/CK] -to [get_pins reg_b/D]

set_db init_lef_file [list $LEF_TECH $LEF_STD]
set period [expr {1000.0 / $FREQ_MHZ}]
```

**模式：** 工具命令 + 选项 + **`[get_xxx 对象]`**

#### 中括号常见坑

| 坑 | 错误 | 正确 |
|----|------|------|
| 在 `{}` 里期望执行 | `set x {[expr 1+1]}` → 字面量 `[expr 1+1]` | `set x [expr {1+1}]` |
| 多余嵌套 | `create_clock [list -period 10]` | `create_clock -period 10 [get_ports clk]` |
| 在纯 tclsh 里跑 EDA 命令 | `[get_ports clk]` 报 `invalid command` | 只在 Innovus/PT 等工具里执行 |
| 换行断裂 | `[get_cells` 换行 `u_*]` 有时可读性差 | 一行写完，或用 `\` 续行 |

#### 用 `\[` 输出字面量中括号

生成 SDC 文件时常用——让 `puts` 写出 `[get_ports clk]` 而不是执行它：

```tcl
puts "create_clock -name clk -period 10 \[get_ports clk\]"
;# 输出：create_clock -name clk -period 10 [get_ports clk]
```

---

### 2.5 三者组合：EDA 实战对照

同一个意图，三种写法对比：

```tcl
set period 10
set port   clk
```

| 意图 | 写法 | 结果 |
|------|------|------|
| 立刻创建时钟（在 Innovus 里） | `create_clock -period $period [get_ports $port]` | 执行 EDA 命令 |
| 拼 log 字符串 | `puts "period=$period port=$port"` | `period=10 port=clk` |
| 写出 SDC 一行到文件 | `puts "create_clock -period $period \[get_ports $port\]"` | 文本含 `[get_ports clk]` |
| 原样保存模板 | `set line {create_clock -period 10 [get_ports clk]}` | 变量里是字面量 |

**读 `init_design` 前配置脚本：**

```tcl
set TOP       "chip_top"
set LEF_TECH  "./lef/tech.lef"
set LEF_STD   "./lef/stdcell.lef"
set NETLIST   "./syn/${TOP}.v"
set SDC       "./constraints/${TOP}.sdc"

# 双引号：路径拼接
# list + 中括号：构造列表参数
# 大括号：proc / foreach 代码块
proc read_design_files {} {
    global TOP LEF_TECH LEF_STD NETLIST SDC
    set lefs [list $LEF_TECH $LEF_STD]
    puts "TOP      = $TOP"
    puts "LEF files= $lefs"
    puts "Netlist  = $NETLIST"
    # read_lef $lefs
    # read_verilog $NETLIST
    # read_sdc $SDC
}
read_design_files
```

---

### 2.6 决策树：用哪个？

```
需要把内容交给 Tcl 解析吗？
│
├─ 否 → 用 {大括号}
│       例：列表 {M1 M2 M3}、代码块、含 [get_*] 的模板
│
└─ 是 → 需要变量或命令结果吗？
        │
        ├─ 只要变量拼接 → 用 "双引号"
        │   例：puts "Loading $TOP ..."
        │
        └─ 只要命令返回值、或作为独立参数 → 用 [中括号]
            例：set n [llength $lst]
                create_clock ... [get_ports clk]
```

**快速口诀：**

- **`{}`** = 先别动，原样留着
- **`""`** = 现在展开 `$` 和 `[]`
- **`[]`** = 现在执行命令，换返回值

---

### 2.7 练手：三种符号对比（`tclsh` 可运行）

```tcl
set x     10
set name  clk

puts "======== {} 大括号 ========"
puts {x is $x}                              ;# x is $x
puts {create_clock [get_ports clk]}         ;# 不执行 get_ports

puts "======== \"\" 双引号 ========"
puts "x is $x"                              ;# x is 10
puts "name=${name} period=${x}ns"           ;# name=clk period=10ns
puts "double: [expr {$x * 2}]"              ;# 双引号内 [] 会执行

puts "======== [] 中括号 ========"
set period [expr {1000.0 / 100}]            ;# period = 10.0
set layers [list M1 M2 M3]
puts "period=$period count=[llength $layers]"

puts "======== 生成 SDC 文本 ========"
puts "create_clock -name $name -period $period \[get_ports $name\]"
;# 输出：create_clock -name clk -period 10.0 [get_ports clk]
```

---

### 2.8 注释

```tcl
# 单行注释（推荐）
;# 也是单行注释（Tcl 传统写法）
```

---

## 3. `set` — 定义变量与赋值

`set` 是 Tcl **使用频率最高** 的命令，有两个用法：

### 3.1 赋值：`set 变量名 值`

```tcl
set design_name top
set period      10
set freq_mhz    100
set lef_files   {tech.lef stdcell.lef}
```

| 要点 | 说明 |
|------|------|
| 值类型 | Tcl 没有强类型，全是字符串；需要数字时工具内部再转 |
| 变量名 | 字母、数字、下划线；**不要用内置命令名作变量**（如 `list`、`set`） |
| 取值 | 用 `$变量名` |

```tcl
set period 10
puts $period          ;# 输出 10
puts "period = $period ns"
```

### 3.2 读取：`set 变量名`（只有一个参数）

```tcl
set x 100
set y $x              ;# 把 x 的值赋给 y
set current [set x]   ;# 等价于 set current $x
```

### 3.3 在后端脚本里的典型用法

**路径配置（flow 脚本开头最常见）：**

```tcl
set TOP        top
set NETLIST    ./syn/netlist.v
set SDC_FILE   ./constraints/top.sdc
set LEF_TECH   ./lef/tech.lef
set LEF_STD    ./lef/stdcell.lef
set OUT_DIR    ./output
```

**从 Tcl 计算 SDC 参数：**

```tcl
set freq_mhz 100
set period [expr {1000.0 / $freq_mhz}]   ;# 100MHz → 10ns
puts "create_clock -name clk -period $period \[get_ports clk\]"
```

**EDA 工具里设置属性（Innovus 风格示例）：**

```tcl
set_db init_top_cell  $TOP
set_db init_verilog   $NETLIST
set_db init_lef_file  [list $LEF_TECH $LEF_STD]
```

### 3.4 `set` 常见坑

| 坑 | 错误示例 | 正确写法 |
|----|----------|----------|
| 变量名和命令冲突 | `set list {a b}` | `set port_list {a b}` |
| 路径含空格未加引号 | `set f /path with space/file.lef` | `set f {/path with space/file.lef}` |
| 忘记 `$` | `puts period` | `puts $period` |
| 在 `{}` 里期望展开 | `puts {$period}` | `puts "$period"` 或 `puts $period` |

---

## 4. `list` — 构造与操作列表

列表是 Tcl 的 **核心数据结构**。后端脚本里大量用 list 表示：多个 LEF 文件、多个 corner、多个 port、多个 layer……

> **注意：** `list` 既是 **命令名**，也可以被误用为变量名。下文用 `list` 指命令，用「列表」指数据结构。

### 4.0 列表基础（课件）

![Tcl 列表入门：定义、set 创建、$ 取值与 ivt_list 示例](./assets/tcl-list-basics-slide.png)

#### 定义

**列表（List）** = **标量的有序集合**。

| 概念 | 说明 |
|------|------|
| **标量** | Tcl 里单个字符串值（一个元素） |
| **有序** | 元素有先后次序，可用下标 `0、1、2…` 访问 |
| **集合** | 多个元素组成一个整体，赋给一个变量 |

#### 创建列表

```tcl
set 列表名 {元素1 元素2 元素3 ...}
```

元素之间用 **空格** 分隔，整体用 **大括号 `{}`** 包起来（见 [§2.2 大括号](#22-大括号--原样保留延迟解析)）。

#### 取值（引用整个列表）

```tcl
$列表名
```

用 **`$`** 前缀取出变量里保存的列表内容。

#### 课件示例（终端交互）

```tcl
% set ivt_list {ivtx2 ivtx3 ivtx8}
ivtx2 ivtx3 ivtx8

% puts $ivt_list
ivtx2 ivtx3 ivtx8
```

| 命令 | 含义 |
|------|------|
| `set ivt_list {ivtx2 ivtx3 ivtx8}` | 定义名为 `ivt_list` 的列表，含 3 个反相器驱动强度 cell 名 |
| 返回值 `ivtx2 ivtx3 ivtx8` | `set` 会把赋入的值 **回显** 到终端 |
| `puts $ivt_list` | 用 `$` 展开变量，打印整串列表 |

**后端直觉：** `ivtx2`、`ivtx3`、`ivtx8` 可理解为同一功能、不同 drive 的标准单元名列表——后续可用 `foreach` 逐个 upsize/downsize 做 ECO。

#### 三个要点速记

```
定义  → 列表 = 有序的元素集合
创建  → set name {a b c}
取值  → $name
取单个 → lindex $name 0     （见 §4.2）
```

### 4.0.1 列表操作命令（课件）

![Tcl 列表操作命令：concat、lindex、llength、lappend、lsort](./assets/tcl-list-commands-slide.png)

Tcl 里有一系列 **十分方便的列表操作命令**，课件先给出五个最常用的：

| 命令 | 功能 |
|------|------|
| **`concat`** | 合并两个（或多个）列表 |
| **`lindex`** | 选取列表中的某个元素 |
| **`llength`** | 列表长度 |
| **`lappend`** | 在列表末端追加元素 |
| **`lsort`** | 列表排序 |

#### 快速示例

```tcl
set a {M1 M2}
set b {M3 M4}
set merged [concat $a $b]        ;# M1 M2 M3 M4

set layers {M4 M1 M3 M2}
set first  [lindex $layers 0]    ;# M4
set n      [llength $layers]     ;# 4

set layers [lappend layers M5]   ;# M4 M1 M3 M2 M5
set sorted [lsort $layers]       ;# M1 M2 M3 M4 M5（字典序）
```

| 命令 | 详见 |
|------|------|
| `concat` / `lappend` | [§4.4 拼接与追加](#44-拼接与追加) |
| `lindex` | [§4.2 访问元素](#42-访问元素lindex) |
| `llength` | [§4.3 列表长度](#43-列表长度llength) |
| `lsort` | [§4.5 列表排序](#45-lsort--列表排序课件) |
| `foreach` | [§7.3 遍历列表](#73-foreach--遍历列表后端最常用) |
| 全部命令 | [§4.8 速查表](#48-list-相关命令速查) |

---

### 4.1 创建列表

**方式一：`list` 命令（推荐，自动处理空格和特殊字符）**

```tcl
set layers [list M1 M2 M3 M4 M5]
set files  [list tech.lef stdcell.lef macro.lef]
set mixed  [list clk 10 rst_n]
```

**方式二：花括号字面量**

```tcl
set layers {M1 M2 M3 M4 M5}
set ports  {clk rst_n data_in data_out}
```

**方式三：`split` 从字符串拆成列表**

```tcl
set path "tech.lef:stdcell.lef:macro.lef"
set files [split $path ":"]
```

### 4.2 访问元素：`lindex`

![Tcl lindex 命令：语法、从 0 计数与 bufx 列表示例](./assets/tcl-lindex-slide.png)

| 项目 | 说明 |
|------|------|
| **语法格式** | `lindex 列表 n` |
| **功能** | 返回列表中 **第 n 个元素**（**从 0 开始计数**） |

**要点：** 第一个参数传入列表内容，因此变量前需加 **`$`**：

```tcl
% set list1 {bufx1 bufx2 bufx4}
bufx1 bufx2 bufx4

% lindex $list1 1
bufx2
```

| 步骤 | 含义 |
|------|------|
| `set list1 {bufx1 bufx2 bufx4}` | 定义 buffer cell 名列表（3 个元素） |
| `lindex $list1 1` | 取下标 **1** 的元素 → 第 2 个 → `bufx2` |

**下标对照：**

| 元素 | `bufx1` | `bufx2` | `bufx4` |
|------|---------|---------|---------|
| 下标 | 0 | 1 | 2 |

#### 更多示例

```tcl
set layers {M1 M2 M3 M4 M5}
set first  [lindex $layers 0]    ;# M1
set third  [lindex $layers 2]    ;# M3
set last   [lindex $layers end]  ;# M5（end 是特殊下标，表示最后一个）
```

### 4.3 列表长度：`llength`

```tcl
set ports {clk rst_n din dout}
set n [llength $ports]           ;# 4
```

### 4.4 拼接与追加

#### `concat` — 合并列表（课件）

![Tcl concat 命令：语法、功能与 bufx/ivtx 列表示例](./assets/tcl-concat-slide.png)

| 项目 | 说明 |
|------|------|
| **语法格式** | `concat 列表1 列表2` |
| **功能** | 将列表 1 和列表 2 **合并** 为一个新列表 |

**要点：** 传入的是 **变量里保存的列表内容**，因此要用 **`$`** 做变量替换：

```tcl
% set list1 {bufx1 bufx2 bufx4}
bufx1 bufx2 bufx4

% set list2 {ivtx1 ivtx2 ivtx4}
ivtx1 ivtx2 ivtx4

% concat $list1 $list2
bufx1 bufx2 bufx4 ivtx1 ivtx2 ivtx4
```

| 步骤 | 含义 |
|------|------|
| `set list1 {bufx1 bufx2 bufx4}` | 定义 buffer 驱动强度 cell 名列表 |
| `set list2 {ivtx1 ivtx2 ivtx4}` | 定义 inverter 驱动强度 cell 名列表 |
| `concat $list1 $list2` | 用 `$` 展开两个变量，**按顺序拼接** 全部元素 |

**后端直觉：** 把两类候选 cell 列表合并后，可交给 `foreach` 逐个尝试 upsize/downsize 做 ECO。

```tcl
set a {M1 M2}
set b {M3 M4}
set all [concat $a $b]           ;# M1 M2 M3 M4
```

> `concat` 可接受 **多于两个** 列表：`concat $a $b $c`。

#### `lappend` — 在列表末端追加元素

```tcl
set layers {M1 M2}
set layers [lappend layers M3]   ;# M1 M2 M3
```

| 对比 | `concat` | `lappend` |
|------|----------|-----------|
| 作用 | 合并多个列表，返回 **新列表** | 往 **已有变量** 末尾追加 1 个或多个元素 |
| 是否修改原变量 | 否（需 `set` 接返回值） | 是（返回值写回变量） |
| 典型场景 | 合并 LEF 文件列表、合并 corner 列表 | 循环中动态追加 port / layer |

### 4.5 `lsort` — 列表排序（课件）

![Tcl lsort 命令：ASCII 排序、-real 数值排序、-unique 去重](./assets/tcl-lsort-slide.png)

| 项目 | 说明 |
|------|------|
| **语法格式** | `lsort ?选项? 列表` |
| **功能** | 对列表元素 **排序**，返回新列表（不修改原变量） |

#### 1. 按 ASCII 码排序（默认）

不加选项时，按 **字典序 / ASCII 码** 排序：

```tcl
% set list1 {c d a f b}
c d a f b

% lsort $list1
a b c d f
```

#### 2. 按数字大小排序：`-real`

列表含 **负数、浮点数** 时，需加 **`-real`**，否则 Tcl 会按字符串比较：

```tcl
% set list2 {-2 3.1 5 0}
-2 3.1 5 0

% lsort -real $list2
-2 0 3.1 5
```

#### 3. 唯一化：`-unique`

**`-unique`** 先排序，再 **去掉重复元素**：

```tcl
% set list3 {a c c b a d}
a c c b a d

% lsort -unique $list3
a b c d
```

| 选项 | 作用 | 典型场景 |
|------|------|----------|
| （默认） | ASCII / 字典序 | layer 名、port 名排序 |
| `-real` | 数值大小 | delay、坐标、权重列表 |
| `-unique` | 排序 + 去重 | 合并后的 corner / cell 候选列表 |

> 选项可组合，如 `lsort -real -unique $lst`。

### 4.6 遍历列表：`foreach` 预览

`foreach` 用于 **逐个取出列表元素** 执行循环体。完整语法与示例见 [§7.3](#73-foreach--遍历列表后端最常用)。

**单变量（最常用）：**

```tcl
foreach 变量名 列表 {
  脚本语句
}
```

```tcl
set ports {clk rst_n data_in data_out}

foreach port $ports {
    puts "Processing port: $port"
}
```

批量生成 SDC、逐个读 LEF 等实战示例见 **§7.3**、**§7.7**。

### 4.7 在后端脚本里的典型用法

**多个 LEF 文件传给工具：**

```tcl
set lef_files [list \
    ./lef/tech.lef \
    ./lef/stdcell.lef \
    ./lef/sram.lef \
]
set_db init_lef_file $lef_files
```

**MMMC 多 corner 列表：**

```tcl
set corners {ss_0p72v_125c ff_0p88v_m40c tt_0p8v_25c}

foreach corner $corners {
    puts "Loading corner: $corner"
    # read_lib $corner ...
}
```

### 4.8 `list` 相关命令速查

| 命令 | 作用 | 示例 |
|------|------|------|
| `list` | 构造列表 | `[list a b c]` |
| `lindex` | 取第 n 个元素 | `[lindex $lst 0]` |
| `llength` | 列表长度 | `[llength $lst]` |
| `lappend` | 追加元素 | `[lappend lst new]` |
| `concat` | 拼接多个列表 | `[concat $a $b]` |
| `lsort` | 列表排序 | `[lsort $lst]` / `[lsort -real $lst]` / `[lsort -unique $lst]` |
| `lrange` | 取子列表 | `[lrange $lst 1 3]` |
| `lsearch` | 查找元素下标 | `[lsearch $lst M3]` |
| `split` | 字符串 → 列表 | `[split $str :]` |
| `join` | 列表 → 字符串 | `[join $lst ,]` |

---

## 5. `puts` — 输出与调试

Tcl 里 **没有 `put` 命令**，正确写法是 **`puts`**（put string）。

### 5.1 基本用法

```tcl
puts "Hello Tcl"
puts {Hello Tcl}        ;# 同上，无变量时等价
puts $design_name
puts "period = $period ns"
```

默认输出到 **stdout**，末尾 **自动换行**。

### 5.2 不换行：`-nonewline`

```tcl
puts -nonewline "Loading "
puts "netlist..."
;# 输出：Loading netlist...
```

### 5.3 输出到文件

文件读写三命令 `open` / `gets` / `close` 详见 [§7.13 文本处理](#713-文本处理open--gets--close课件)。

```tcl
set fp [open "run.log" w]
puts $fp "=== Start floorplan ==="
puts $fp "TOP = $TOP"
close $fp
```

### 5.4 输出到 stderr（打 warning）

```tcl
puts stderr "WARNING: clock period < 5ns, check constraints"
```

### 5.5 在 EDA flow 里的用途

| 用途 | 示例 |
|------|------|
| **进度提示** | `puts ">>> Running placement..."` |
| **调试变量** | `puts "LEF files: $lef_files"` |
| **生成报告头** | `puts "Design: $TOP  Date: [clock format [clock seconds]]"` |
| **生成 SDC 草稿** | 配合 `foreach` 批量 `puts` 约束命令 |
| **写 log 文件** | `puts $log_fp "WNS = $wns"` |

**flow 脚本里的典型模式：**

```tcl
proc log_step {msg} {
    puts "========================================"
    puts ">>> $msg"
    puts "========================================"
}

log_step "Design Import"
# init_design ...

log_step "Floorplan"
# floorPlan ...
```

### 5.6 `puts` vs EDA 的 `report_*`

| 命令 | 谁用 | 输出什么 |
|------|------|----------|
| `puts` | Tcl 内置 | 任意字符串，调试用 |
| `report_timing` | PrimeTime / Innovus | 结构化时序报告 |
| `report_constraint` | 综合 / STA | 约束违例汇总 |
| `report_power` | 各工具 | 功耗报告 |

**原则：** 脚本逻辑用 `puts` 打 log；设计数据用工具的 `report_*` 命令。

---

## 6. 三个命令组合练手

在 Mac 上安装并进入交互环境：

```bash
brew install tcl-tk
tclsh
```

把下面整段粘贴进 `tclsh`：

```tcl
# ---------- set：配置 ----------
set TOP       spi_top
set FREQ_MHZ  50
set period    [expr {1000.0 / $FREQ_MHZ}]

# ---------- list：端口与时钟 ----------
set inputs  [list mosi sck cs_n]
set outputs [list miso]
set clocks  [list sck]

puts "=== Design: $TOP @ ${FREQ_MHZ}MHz (${period}ns) ==="
puts ""

# ---------- puts + foreach：生成 SDC 草稿 ----------
puts "# --- Auto-generated SDC for $TOP ---"

foreach c $clocks {
    puts "create_clock -name $c -period $period \[get_ports $c\]"
}

set in_ports  [join $inputs " "]
set out_ports [join $outputs " "]
puts "set_input_delay  2 -clock sck \[get_ports {$in_ports}\]"
puts "set_output_delay 2 -clock sck \[get_ports {$out_ports}\]"
puts "set_false_path -from \[get_ports cs_n\]"
```

预期输出类似：

```
=== Design: spi_top @ 50MHz (20.0ns) ===

# --- Auto-generated SDC for spi_top ---
create_clock -name sck -period 20.0 [get_ports sck]
set_input_delay  2 -clock sck [get_ports {mosi sck cs_n}]
set_output_delay 2 -clock sck [get_ports {miso}]
set_false_path -from [get_ports cs_n]
```

---

## 7. 条件、循环与其他结构

### 7.1 条件：`if`（课件）

![Tcl if 控制流：语法格式、判断条件与脚本语句](./assets/tcl-if-slide.png)

#### 语法格式

```tcl
if {判断条件} {
  脚本语句
} elseif {判断条件} {
  脚本语句
} else {
  脚本语句
}
```

| 部分 | 含义 |
|------|------|
| **`{判断条件}`** | 逻辑表达式，放在大括号里（延迟解析） |
| **`{脚本语句}`** | 条件为真时执行的 Tcl 命令块 |

#### 课件示例

```tcl
% if {$a > $b} {
    puts $a
  } else {
    puts $b
  }
3
```

| 标注 | 对应代码 |
|------|----------|
| **判断语句** | `{ $a > $b }` — 比较两个变量 |
| **脚本语句** | `puts $a` 或 `puts $b` — 打印较大者 |

#### 注意：开括号 `{` 必须写在同一行

课件强调：**脚本块的开括号 `{` 一定要写在 `if` / `elseif` / `else` 的同一行**。

如果不这样，Tcl 解释器会认为 `if` 命令在 **换行符处已结束**，下一行会被当成 **新的独立命令**，从而报错。

```tcl
# ✗ 错误：{ 换到下一行
if {$a > $b}
{
    puts $a
}

# ✓ 正确：{ 与 if 同行
if {$a > $b} {
    puts $a
}
```

> 这条规则同样适用于 `foreach`、`for`、`while`、`proc` 等带代码块的命令（见 [§7.2](#72-循环体总则大括号代码块)）。

#### 更多示例

条件表达式必须放在 **大括号 `{}`** 里（延迟解析，避免和命令参数冲突）：

```tcl
if {$period < 5} {
    puts stderr "WARNING: high frequency design"
} elseif {$period > 20} {
    puts "Low frequency, timing should be easy"
} else {
    puts "Normal frequency range"
}
```

| 要点 | 说明 |
|------|------|
| 条件写法 | `if {$x > 10}`，不是 `if ($x > 10)` |
| 比较 | 用 `eq`/`ne` 比字符串，`<`/`>` 比数值（常配合 `expr`） |
| 逻辑 | `&&` `||` `!` 写在 `expr` 里：`if {[expr {$a > 1 && $b < 5}]}` |

---

### 7.2 循环体总则：大括号代码块

Tcl 的 `foreach`、`for`、`while` 语法统一为：

```tcl
循环命令 参数... {
    ;# ← 循环体：一对大括号包起来的多条命令
    ;# 每次迭代都会执行一遍块内全部命令
}
```

#### 循环体三条规则

| 规则 | 说明 |
|------|------|
| **必须用 `{}`** | 循环体是一个代码块，和 `if`、`proc` 一样 |
| **块内正常解析** | 进入循环体后，`$变量` 和 `[命令]` **会展开** |
| **缩进仅为可读性** | Tcl 不识别缩进，靠 `{}` 定边界 |

```tcl
set ports {clk rst_n}

foreach port $ports {
    # 每次迭代：port 依次是 clk、rst_n
    puts "port = $port"              ;# $port 在块内展开
    set delay [expr {$port eq "clk" ? 1 : 2}]
    puts "  delay = $delay"
}
```

**和 §2 大括号的关系：**

- 循环命令行上的 `{clk rst_n}` → **列表参数**，不展开
- 后面跟的 `{ puts ... }` → **循环体**，内部会展开 `$port`

#### 循环命令速查

| 命令 | 语法骨架 | 适用场景 | 详见 |
|------|----------|----------|------|
| `foreach` | `foreach var list { ... }` | 遍历列表（port、LEF、corner） | [§7.3](#73-foreach--遍历列表后端最常用) |
| `for` | `for {init} {cond} {step} { ... }` | 已知次数、需要下标 | [§7.4](#74-for--带下标的计数循环) |
| `while` | `while {cond} { ... }` | 条件满足才继续 | [§7.5](#75-while--条件为真就继续) |
| `break` | 在循环体内 | 提前跳出当前循环 | [§7.6](#76-break-与-continue--控制循环体流程) |
| `continue` | 在循环体内 | 跳过本轮，进入下一轮 | [§7.6](#76-break-与-continue--控制循环体流程) |

---

### 7.3 `foreach` — 遍历列表（后端最常用）

`foreach` 是后端脚本里 **出现频率最高** 的循环命令：读多个 LEF、遍历 corner、批量生成 SDC、逐个尝试 ECO cell……

#### 语法格式

**形式一：单变量** — 每次取列表 **一个** 元素

```tcl
foreach 变量名 列表 {
  脚本语句
}
```

**形式二：多变量** — 每次取列表 **一组** 元素（列表长度须为变量个数的整数倍）

```tcl
foreach {变量1 变量2 ...} 列表 {
  脚本语句
}
```

| 部分 | 含义 |
|------|------|
| **`变量名`** | 循环变量，每轮迭代自动赋值为列表下一个（或下一组）元素 |
| **`列表`** | 待遍历的列表，通常是 `$变量` 或 `{a b c}` 字面量 |
| **`{脚本语句}`** | 循环体，每轮执行一次 |

#### 基本示例（单变量）

与 [§4.0](#40-列表基础课件) 的 `ivt_list` 衔接：

```tcl
% set ivt_list {ivtx2 ivtx3 ivtx8}
ivtx2 ivtx3 ivtx8

% foreach cell $ivt_list {
    puts "try ECO cell: $cell"
  }
try ECO cell: ivtx2
try ECO cell: ivtx3
try ECO cell: ivtx8
```

| 轮次 | `$cell` 取值 | 循环体动作 |
|------|-------------|-----------|
| 第 1 轮 | `ivtx2` | `puts "try ECO cell: ivtx2"` |
| 第 2 轮 | `ivtx3` | `puts "try ECO cell: ivtx3"` |
| 第 3 轮 | `ivtx8` | `puts "try ECO cell: ivtx8"` |

**通用写法：**

```tcl
foreach item $list {
    ;# 循环体：每次 item 取列表下一个元素
    puts $item
}
```

#### 注意：开括号 `{` 必须写在同一行

与 [§7.1 `if`](#71-条件if课件) 相同：**循环体的 `{` 必须与 `foreach` 写在同一行**，否则 Tcl 会在换行处认为命令已结束。

```tcl
# ✗ 错误
foreach port $ports
{
    puts $port
}

# ✓ 正确
foreach port $ports {
    puts $port
}
```

#### EDA 示例：逐个读 LEF

```tcl
set lef_files [list ./lef/tech.lef ./lef/stdcell.lef ./lef/sram.lef]

foreach lef $lef_files {
    puts ">>> Reading LEF: $lef"
    # read_lef $lef
}
```

#### 多变量形式：成对遍历

列表按 **固定个数一组** 切分，赋给多个变量：

```tcl
# 语法：foreach {var1 var2 ...} list { 循环体 }
foreach {clk_name period} {clk 10 clk_div 20} {
    puts "create_clock -name $clk_name -period $period \[get_ports $clk_name\]"
}
```

输出：

```text
create_clock -name clk -period 10 [get_ports clk]
create_clock -name clk_div -period 20 [get_ports clk_div]
```

**分组规则：**

```tcl
foreach {a b} {x 1 y 2 z 3} { ... }
;# 第 1 轮: a=x, b=1
;# 第 2 轮: a=y, b=2
;# 第 3 轮: a=z, b=3
```

| 变量个数 | 列表 `{x 1 y 2}` | 迭代轮数 |
|----------|------------------|----------|
| 1 | 4 个元素 | 4 轮 |
| 2 | 4 个元素 | 2 轮 |
| 3 | 4 个元素 | **报错**（不能整除） |

**EDA：多 corner 名 + 库文件成对加载**

```tcl
foreach {corner lib} {
    ss_0p72v_125c  ./lib/ss.lib
    ff_0p88v_m40c  ./lib/ff.lib
    tt_0p8v_25c    ./lib/tt.lib
} {
    puts "Loading corner=$corner lib=$lib"
    # read_lib -corner $corner $lib
}
```

#### 嵌套 `foreach`

外层遍历 block，内层遍历 stage：

```tcl
set blocks  {cpu core mem}
set stages  {place cts route}

foreach block $blocks {
    puts "=== Block: $block ==="
    foreach stage $stages {
        puts "  running $stage on $block"
        # run_stage $block $stage
    }
}
```

输出：

```text
=== Block: cpu ===
  running place on cpu
  running cts on cpu
  running route on cpu
=== Block: core ===
  ...
```

#### `foreach` 注意点

| 注意 | 说明 |
|------|------|
| 空列表 | 循环体 **一次都不执行** |
| 循环变量作用域 | `foreach port $ports` 里的 `port` 仅在循环块内有效 |
| 不要用 `list` 作变量名 | `foreach item $list` 若 `$list` 覆盖了 `list` 命令会出错 |
| 多变量列表长度 | 列表元素个数必须是变量个数的 **整数倍**，否则报错 |
| 不要修改正在遍历的列表 | 遍历过程中改列表行为未定义，应先 `set` 到新变量 |

#### 速查

| 场景 | 写法 |
|------|------|
| 遍历 port / layer | `foreach p $ports { ... }` |
| 成对：时钟 + 周期 | `foreach {clk T} {clk 10 clk_div 20} { ... }` |
| 成对：corner + lib | `foreach {corner lib} {ss ./ss.lib ff ./ff.lib} { ... }` |
| 嵌套：block × stage | 外层 `foreach block ...`，内层 `foreach stage ...` |

---

### 7.4 `for` — 带下标的计数循环

`for` 适合 **已知循环次数** 或需要 **下标变量** 的场景：按层号遍历 metal layer、固定次数重试、倒计数等。

#### 语法格式

```tcl
for {初始化} {条件表达式} {步进} {
  脚本语句
}
```

| 部分 | 含义 | 执行时机 |
|------|------|----------|
| **`{初始化}`** | 设置循环变量，如 `{set i 0}` | **只执行一次**（进入循环前） |
| **`{条件表达式}`** | 布尔条件，如 `{$i < 5}` | **每轮迭代前**判断；为假则退出 |
| **`{步进}`** | 更新循环变量，如 `{incr i}` | **每轮迭代末尾**执行 |
| **`{脚本语句}`** | 循环体 | 条件为真时执行 |

**执行顺序：**

```
初始化 → [ 判断条件 → 循环体 → 步进 ] → 判断条件 → … → 条件为假，退出
         └────────── 重复 ──────────┘
```

#### 基本示例

```tcl
% for {set i 0} {$i < 3} {incr i} {
    puts "i = $i"
  }
i = 0
i = 1
i = 2
```

| 轮次 | 条件 `$i < 3` | 循环体 | 步进后 `$i` |
|------|---------------|--------|-------------|
| 开始前 | — | — | `0`（初始化） |
| 第 1 轮 | 真 | `puts "i = 0"` | `1` |
| 第 2 轮 | 真 | `puts "i = 1"` | `2` |
| 第 3 轮 | 真 | `puts "i = 2"` | `3` |
| 第 4 轮 | **假**（3 < 3 不成立） | 不执行 | 退出 |

#### 注意：四段 `{...}` 的写法

1. **初始化、条件、步进** 三段各自独立用 `{}` 包起来  
2. **循环体的 `{` 必须与 `for` 写在同一行**（同 [§7.1](#71-条件if课件)、[§7.3](#73-foreach--遍历列表后端最常用)）

```tcl
# ✗ 错误：循环体 { 换行
for {set i 0} {$i < 5} {incr i}
{
    puts $i
}

# ✓ 正确
for {set i 0} {$i < 5} {incr i} {
    puts $i
}
```

#### 倒计数示例

```tcl
for {set n 3} {$n > 0} {incr n -1} {
    puts "countdown: $n"
}
;# 输出 countdown: 3 / 2 / 1
```

#### EDA 示例：按金属层编号处理

```tcl
set num_layers 6

for {set i 1} {$i <= $num_layers} {incr i} {
    set layer "M$i"
    puts "Checking routing on $layer"
    # check_layer $layer
}
```

#### `incr` 用法（步进常用）

```tcl
incr i        ;# i = i + 1
incr i 2      ;# i = i + 2
incr n -1     ;# n = n - 1（倒计时常用）
```

#### `for` 注意点

| 注意 | 说明 |
|------|------|
| 三段不能省略 `{}` | 即使初始化只有一条命令，也要写 `{set i 0}` |
| 条件为假时 | 循环体 **一次都不执行**（如初始化后 `$i < 0` 已不成立） |
| 避免死循环 | 步进必须 eventually 使条件变为假 |
| 循环变量 `$i` | 仅在 `for` 块内有效（与 `foreach` 类似） |

#### 速查

| 场景 | 写法 |
|------|------|
| 0 到 N-1 | `for {set i 0} {$i < $N} {incr i} { ... }` |
| 1 到 N | `for {set i 1} {$i <= $N} {incr i} { ... }` |
| 倒计数 | `for {set n $N} {$n > 0} {incr n -1} { ... }` |
| 固定次数重试 | `for {set r 0} {$r < 3} {incr r} { ... }` |

---

### 7.5 `while` — 条件为真就继续

`while` 适合 **事先不知道循环次数**、只根据 **条件是否满足** 决定是否继续的场景：重试直到成功、轮询时序收敛等。

#### 语法格式

```tcl
while {条件表达式} {
  脚本语句
}
```

| 部分 | 含义 |
|------|------|
| **`{条件表达式}`** | 布尔条件；为 **真** 则执行循环体，为 **假** 则退出 |
| **`{脚本语句}`** | 循环体；每轮条件为真时执行一次 |

**执行顺序：**

```
[ 判断条件 → 循环体 ] → 判断条件 → … → 条件为假，退出
└──── 重复 ────┘
```

> 与 `for` 的区别：`while` **没有** 独立的「初始化」和「步进」段，变量更新写在循环体里。

#### 基本示例

```tcl
% set retry 0
0

% while {$retry < 3} {
    puts "Attempt [expr {$retry + 1}] ..."
    incr retry
  }
Attempt 1 ...
Attempt 2 ...
Attempt 3 ...
```

| 轮次 | 条件 `$retry < 3` | 循环体 | 步进后 `$retry` |
|------|-------------------|--------|-----------------|
| 第 1 轮 | 真（0 < 3） | `puts "Attempt 1 ..."` | `1` |
| 第 2 轮 | 真（1 < 3） | `puts "Attempt 2 ..."` | `2` |
| 第 3 轮 | 真（2 < 3） | `puts "Attempt 3 ..."` | `3` |
| 第 4 轮 | **假**（3 < 3） | 不执行 | 退出 |

#### 注意：开括号 `{` 必须写在同一行

```tcl
# ✗ 错误
while {$retry < 3}
{
    incr retry
}

# ✓ 正确
while {$retry < 3} {
    incr retry
}
```

#### 条件为假时：循环体一次都不执行

```tcl
set retry 5
while {$retry < 3} {
    puts "never printed"
}
;# 循环体完全不执行
```

#### EDA 示例：重试直到成功

```tcl
set retry 0
set max_retry 3
set ok 0

while {$retry < $max_retry && !$ok} {
    puts "Attempt [expr {$retry + 1}] ..."
    # set ok [run_place]
    incr retry
}
```

#### EDA 示例：轮询直到时序收敛（概念）

```tcl
set wns -0.5
set iter 0
set max_iter 10

while {$wns < 0 && $iter < $max_iter} {
    puts "Iter $iter: WNS=$wns, running opt..."
    # set wns [run_opt_design]
    set wns [expr {$wns + 0.1}]    ;# 模拟收敛
    incr iter
}

if {$wns >= 0} {
    puts "Timing met at iter $iter"
} else {
    puts stderr "Failed to converge after $max_iter iters"
}
```

#### `while` 注意点

| 注意 | 说明 |
|------|------|
| 先判断再执行 | 条件 **一开始为假** 则循环体 **零次** 执行 |
| 避免死循环 | 循环体内必须有 **改变条件** 的语句（如 `incr`、更新 `$wns`） |
| 复合条件 | 用 `&&` / `\|\|`：`while {$a > 0 && $b < 10} { ... }` |
| 提前退出 | 可用 `break` 跳出（见 [§7.6](#76-break-与-continue--控制循环体流程)） |

#### 三种循环对比

| 命令 | 语法骨架 | 适用场景 | 次数是否预先确定 |
|------|----------|----------|------------------|
| `foreach` | `foreach var list { ... }` | 遍历列表（LEF、port、corner） | 由列表长度决定 |
| `for` | `for {init} {cond} {step} { ... }` | 固定次数、需要下标 | 通常确定 |
| `while` | `while {cond} { ... }` | 条件驱动（重试、收敛轮询） | 通常不确定 |

#### 速查

| 场景 | 写法 |
|------|------|
| 固定次数重试 | `while {$retry < 3} { ...; incr retry }` |
| 直到成功 | `while {!$ok} { ... }` |
| 带上限的轮询 | `while {$wns < 0 && $iter < $max} { ...; incr iter }` |
| 读文件到 EOF | `while {[gets $fp line] >= 0} { ... }`（见 [§7.13](#713-文本处理open--gets--close课件)） |

---

### 7.6 `break` 与 `continue` — 控制循环体流程

都在 **循环体内部** 使用，只影响 **当前这一层** 循环：

| 命令 | 作用 | 类比 |
|------|------|------|
| `break` | 立刻 **跳出整个循环** | `break` in C/JS |
| `continue` | **跳过本轮** 剩余语句，进入下一轮 | `continue` in C/JS |

```tcl
foreach port {clk rst_n din dout} {
    if {$port eq "din"} {
        continue    ;# 跳过 din，不执行下面 puts
    }
    if {$port eq "dout"} {
        break       ;# 遇到 dout 直接结束 foreach
    }
    puts "constrain port: $port"
}
;# 输出 constrain port: clk / rst_n
```

**EDA：跳过不需要约束的 port**

```tcl
set skip_ports {scan_en test_mode}

foreach port [list clk rst_n scan_en data_in] {
    if {$port in $skip_ports} {
        continue
    }
    puts "set_input_delay 2 -clock clk \[get_ports $port\]"
}
```

> `in` 运算符（Tcl 8.5+）检查元素是否在列表中。

---

### 7.7 循环体在后端脚本中的典型模式

#### 模式 1：批量 `source` 子脚本

```tcl
set stages [list \
    01_import.tcl \
    02_floorplan.tcl \
    03_place.tcl \
    04_cts.tcl \
    05_route.tcl \
]

foreach script $stages {
    puts "========================================"
    puts ">>> Sourcing $script"
    puts "========================================"
    source [file join $SCRIPT_DIR $script]
}
```

#### 模式 2：多 design / 多 block 批跑

```tcl
set designs {cpu_top mem_ctrl io_wrap}

foreach top $designs {
    set RUN_DIR "./runs/$top"
    file mkdir $RUN_DIR
    puts "Start P&R for $top -> $RUN_DIR"
    # run_pnr -top $top -out $RUN_DIR
}
```

#### 模式 3：`foreach` 生成 SDC

```tcl
set clocks {clk clk_div}

foreach c $clocks {
    set period [expr {$c eq "clk" ? 10 : 20}]
    puts "create_clock -name $c -period $period \[get_ports $c\]"
}
```

#### 模式 4：`for` 遍历时序报告中的 path group

```tcl
set groups {reg2reg in2reg reg2out}

for {set i 0} {$i < [llength $groups]} {incr i} {
    set grp [lindex $groups $i]
    puts "report_timing -group $grp > rpt_${i}_${grp}.rpt"
}
```

---

### 7.8 循环练手（`tclsh` 可运行）

```tcl
puts "=== foreach 单变量 ==="
foreach lef {tech.lef stdcell.lef} {
    puts "read_lef $lef"
}

puts "\n=== foreach 多变量 ==="
foreach {clk period} {clk 10 clk_div 20} {
    puts "create_clock -name $clk -period $period"
}

puts "\n=== for 计数 ==="
for {set i 0} {$i < 3} {incr i} {
    puts "M[expr {$i + 1}]"
}

puts "\n=== while + break ==="
set n 0
while {1} {
    if {$n >= 2} { break }
    puts "iter $n"
    incr n
}
```

---

### 7.9 过程（函数）：`proc`

`proc` 用于把 **一组 Tcl 命令封装成可复用的过程**（类似其他语言里的函数）。后端 flow 里常见：封装读 LEF、打 log、检查 WNS、批量跑 stage 等。

#### 语法格式

```tcl
proc 过程名 {参数1 参数2 ...} {
  脚本语句
}
```

| 部分 | 含义 |
|------|------|
| **`过程名`** | 自定义命令名，调用时像普通 Tcl 命令一样写 |
| **`{参数1 参数2 ...}`** | 形参列表，放在大括号里；无参时写 `{}` |
| **`{脚本语句}`** | 过程体，调用时执行 |

**调用方式：**

```tcl
过程名 实参1 实参2 ...
;# 或把返回值接给变量：
set result [过程名 实参1 实参2]
```

#### 基本示例（无参数）

```tcl
% proc hello {} {
    puts "Hello from proc"
  }

% hello
Hello from proc
```

#### 基本示例（带参数）

```tcl
% proc greet {name} {
    puts "Hello, $name"
  }

% greet "backend"
Hello, backend
```

#### 带返回值的示例

Tcl 里 **`return`** 显式返回；若不写 `return`，过程体 **最后一条命令的返回值** 即为结果：

```tcl
% proc add {a b} {
    return [expr {$a + $b}]
  }

% add 3 5
8

% set sum [add 10 20]
% puts $sum
30
```

#### 注意：过程体的 `{` 必须写在同一行

与 `if`、`foreach`、`for`、`while` 相同：

```tcl
# ✗ 错误
proc load_lef {lef_list}
{
    foreach lef $lef_list { puts $lef }
}

# ✓ 正确
proc load_lef {lef_list} {
    foreach lef $lef_list {
        puts "Reading LEF: $lef"
    }
}
```

#### 全局变量与局部变量（课件）

![Tcl 全局变量与局部变量：global 声明与 sample 示例](./assets/tcl-global-local-vars-slide.png)

| 类型 | 定义位置 | 可见范围 | 生命周期 |
|------|----------|----------|----------|
| **全局变量** | 所有 `proc` **之外** | 脚本全局可见 | 直到被 `unset` 或 shell 退出 |
| **局部变量** | `proc` **之内** | 仅该过程体内 | 过程执行完毕 **自动删除** |

在过程内访问全局变量，必须用 **`global`** 命令声明：

```tcl
global 变量名
;# 或一次声明多个：
global A B C
```

##### 正确示例：使用 `global`

```tcl
% set a 1
1

% proc sample {x} {
    global a
    set a [expr {$a + 1}]
    return [expr {$a + $x}]
}

% sample 3
5
```

| 步骤 | 说明 |
|------|------|
| `set a 1` | 在过程外定义 **全局变量** `a` |
| `global a` | 告诉 Tcl：过程内的 `a` 指向 **全局** 的那个 `a` |
| `set a [expr {$a + 1}]` | 全局 `a` 从 `1` 变为 `2` |
| `return [expr {$a + $x}]` | `2 + 3` → 返回 `5` |

##### 错误示例：缺少 `global`

```tcl
% set a 1
1

% proc sample {x} {
    set a [expr {$a + 1}]
    return [expr {$a + $x}]
}

% sample 3
can't read "a": no such variable
```

| 原因 | 说明 |
|------|------|
| 无 `global a` | Tcl 在过程内找 **局部变量** `a` |
| 执行 `$a + 1` 时 | 局部 `a` 尚未定义 → 报错 `can't read "a": no such variable` |
| 常见误解 | 以为过程外已有 `set a 1`，过程内就能直接用 `$a` —— **不行** |

> **规则：** 过程内 `set var ...` 默认创建 **局部变量**；要读写过程外的变量，必须先 `global var`。

##### EDA 示例：读全局配置

```tcl
set TOP chip_top

proc read_design_files {} {
    global TOP
    puts "Loading design: $TOP"
    # read_verilog ./syn/${TOP}.v
}

read_design_files
;# → Loading design: chip_top
```

| 写法 | 含义 |
|------|------|
| 过程内 `set x 1` | 新建 **局部** 变量，外部不可见 |
| 过程内 `global TOP` | 引用 **全局** 变量 `TOP` |
| 过程内 `global A B C` | 一次声明多个全局变量 |

#### EDA 示例：批量读 LEF

```tcl
proc load_lef {lef_list} {
    foreach lef $lef_list {
        puts ">>> Reading LEF: $lef"
        # read_lef $lef
    }
}

set lefs [list ./lef/tech.lef ./lef/stdcell.lef]
load_lef $lefs
```

#### EDA 示例：流程 log 分隔

```tcl
proc log_step {msg} {
    puts "========================================"
    puts ">>> $msg"
    puts "========================================"
}

log_step "Design Import"
# init_design ...

log_step "Floorplan"
# floorPlan ...
```

#### EDA 示例：封装时序检查

```tcl
proc check_wns {wns threshold} {
    if {$wns >= $threshold} {
        puts "PASS: WNS=$wns >= $threshold"
        return 1
    } else {
        puts stderr "FAIL: WNS=$wns < $threshold"
        return 0
    }
}

set ok [check_wns -0.05 0]
if {!$ok} {
    puts "Need more optimization"
}
```

#### 可选参数（进阶）

Tcl 标准 `proc` **没有** C/Java 风格的默认参数。可变参数用关键字 **`args`**（必须是形参列表的 **最后一个**）：

```tcl
proc report_layers {layer args} {
    puts "Primary layer: $layer"
    if {[llength $args] > 0} {
        puts "Extra layers: $args"
    }
}

report_layers M3
report_layers M3 M4 M5
```

> 入门阶段优先用 **固定参数个数**；需要「0 个或多个额外参数」时再使用 `args`。

#### `proc` 注意点

| 注意 | 说明 |
|------|------|
| 过程名即新命令 | 定义后可直接 `load_lef $lefs`，无需 `call` 关键字 |
| 参数按 **空格** 分隔 | 实参个数须与形参匹配（除非用 `args`） |
| 局部变量 | 过程内 `set` 的变量默认只在过程体内有效 |
| 访问全局变量 | 必须 `global varname`，否则 `set varname` 会新建局部变量 |
| 返回值 | 用 `return value`；或让最后一条命令自然返回 |
| 过程体也是 `{}` 块 | 块内 `$变量`、`[命令]` 正常展开 |

#### 速查

| 场景 | 写法 |
|------|------|
| 无参过程 | `proc name {} { ... }` |
| 单参过程 | `proc name {arg} { ... }` |
| 多参过程 | `proc name {a b c} { ... }` |
| 有返回值 | `return $value` 或 `set x [proc_name ...]` |
| 读全局配置 | 过程内 `global TOP RUN_DIR` |
| 封装 flow 步骤 | `proc log_step {msg} { puts ">>> $msg" }` |
| 封装 EDA 操作 | `proc load_lef {lef_list} { foreach lef $lef_list { ... } }` |

#### 与 `source` 的关系

`proc` 定义 **过程**；`source` **引入整个脚本文件**（见 [§7.10](#710-引入脚本source)）。工业界常把通用 `proc` 放在 `00_setup.tcl`，主 flow 再 `source` 进来复用。

---

### 7.10 引入脚本：`source`

```tcl
source scripts/00_setup.tcl
source scripts/01_import.tcl
source scripts/02_floorplan.tcl
```

工业界 flow 通常拆成多个文件，主脚本 `run_all.tcl` 用 `source` 串起来（常配合 §7.7 的 `foreach` 批量 `source`）。

---

### 7.11 Tcl 的应用：Design Object（课件）

![Tcl 的应用 Design Object：原理图与 Verilog 中的七类设计对象](./assets/tcl-design-object-slide.png)

> 课件原话：**通过对 Design Object 的分析，我们来了解和学习 DC 获取电路并进行解析的方法。**

在 DC、Innovus、PrimeTime 等 EDA 工具里，Tcl 脚本并不是直接操作「Verilog 文本」，而是操作工具内部已经 **读入并解析好的设计数据库** 里的 **Design Object（设计对象）**。

你可以这样理解：

```
Verilog / Netlist  →  工具读入解析  →  Design Object 数据库  →  Tcl get_* 命令查询/操作
```

下面用课件中的 **原理图（Schematic View）** 与 **Verilog 代码** 对照，把七类对象讲清楚。

---

#### 先建立整体图景

课件左侧是 **原理图**，右侧是 **Verilog**。中间红色双向箭头表示：**它们是同一个设计的两种视图**。

```
┌─────────────────────────────────────────────────────────┐
│  Design（设计）= 整个模块，如 RISC_CORE / module TOP     │
│  ┌───────────────────────────────────────────────────┐  │
│  │  Port（端口）= 模块对外的输入/输出：A, B, CLK, OUT1  │  │
│  │                                                   │  │
│  │   U1(ENCODER) ──Net(bus0)── U2(INV) ──Net(INV0)──│  │
│  │        │                         │               │  │
│  │     Pin(.A)                   Pin(.Z)             │  │
│  │        │                         │               │  │
│  │   Net(BUS1) ────────────── U4(REGFILE)            │  │
│  │                              Pin(.CLK) ← Clock    │  │
│  └───────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────┘
```

**为什么要学这个？** 因为后端 Tcl 里几乎所有约束和命令都围绕这些对象：

```tcl
create_clock -name clk -period 10 [get_ports CLK]          ;# Port
set_input_delay 2 -clock clk [get_ports A]                 ;# Port
set_dont_touch [get_cells u_analog/*]                      ;# Cell
report_timing -from [get_pins reg_a/CK] -to [get_pins reg_b/D]  ;# Pin
set_max_fanout 32 [get_nets clk_tree*]                     ;# Net
```

---

#### 七类 Design Object 详解

##### 1. Design（设计）

| 项目 | 说明 |
|------|------|
| **是什么** | 一个 **完整的设计模块/单元**，是其他对象的「容器」 |
| **原理图** | 整个功能块，课件标注为 `RISC_CORE` |
| **Verilog** | `module TOP (...)` 或 `module RISC_CORE (...)` 这一层 |
| **Tcl 查询** | `current_design`、`get_designs` |

**直觉：** Design = 「这一颗芯片/这一级模块」本身。你打开 DC 读入 netlist 后，`current_design` 就是当前正在处理的顶层或子模块。

```verilog
module TOP (          // ← 这是一个 Design
    input  A, B, C, D,
    input  CLK,
    output [1:0] OUT1
);
    // ...
endmodule
```

---

##### 2. Cell（单元 / 实例）

| 项目 | 说明 |
|------|------|
| **是什么** | 设计里 **某一个具体实例** —— 「这一颗门/这一颗寄存器/这一颗 IP」 |
| **原理图** | 框图里的 `U1`、`U2`、`U3`、`U4` |
| **Verilog** | 实例化语句里的 **实例名** |
| **Tcl 查询** | `get_cells U3`、`get_cells u_fifo/*` |

**直觉：** Cell 强调 **「这一个」**，有唯一名字。

```verilog
INV U3 (.A(BUS1), .Z(INV1));     // Cell = U3（第 3 个反相器实例）
REGFILE U4 (...);                 // Cell = U4（寄存器堆实例）
```

| 概念 | 例子 | 类比 |
|------|------|------|
| Cell（实例） | `U3` | 「3 号房间」 |
| 同一类型可有多个 Cell | `U2`、`U3` 都是 INV | 「2 号房间、3 号房间」 |

---

##### 3. Reference（参考 / 单元类型）

| 项目 | 说明 |
|------|------|
| **是什么** | Cell 所 **参照的模板/类型** —— 来自 RTL 模块或标准单元库 |
| **原理图** | 框图标题里的类型名，如 `ENCODER`、`INV`、`REGFILE` |
| **Verilog** | 实例化语句里 **实例名前面** 的类型名 |
| **Tcl 查询** | `get_cells -filter "ref_name == INV*"`（工具相关） |

**Cell vs Reference —— 最容易混淆的一对：**

| | **Cell（实例）** | **Reference（类型）** |
|--|------------------|----------------------|
| 问的是 | **哪一个？** | **什么类型？** |
| 例子 | `U3` | `INV` |
| Verilog | `INV **U3** (...)` | `**INV** U3 (...)` |
| 类比 | 3 号房间 | 房间户型（两室一厅） |

```verilog
INV U2 (.A(...), .Z(...));   // Reference=INV,  Cell=U2
INV U3 (.A(...), .Z(...));   // Reference=INV,  Cell=U3  ← 同类型，不同实例
REGFILE U4 (...);             // Reference=REGFILE, Cell=U4
```

综合后 Reference 还会变成库里的标准单元名，如 `INVD1`、`DFFQX1` 等。

---

##### 4. Port（端口）

| 项目 | 说明 |
|------|------|
| **是什么** | Design **对外的** 输入/输出接口 —— 模块边界上的 pin |
| **原理图** | 外框上的 `A`、`B`、`C`、`D`、`OUT1[1:0]` |
| **Verilog** | `module` 端口列表里的信号 |
| **Tcl 查询** | `get_ports clk`、`get_ports {A B C D}` |

**直觉：** Port = 模块的 **「门」**，只在 **当前 Design 边界** 上。

```verilog
module TOP (
    input  A, B, C, D,     // ← 4 个 input Port
    input  CLK,            // ← Clock 也是 Port（特殊类型的 Port）
    output [1:0] OUT1      // ← 1 个 2-bit output Port
);
```

SDC 里最常见：

```tcl
create_clock -name clk -period 10 [get_ports CLK]
set_input_delay  2 -clock clk [get_ports A]
set_output_delay 2 -clock clk [get_ports OUT1]
```

---

##### 5. Pin（引脚）

| 项目 | 说明 |
|------|------|
| **是什么** | **某个 Cell 内部** 的连接点 —— 不是模块边界，而是实例上的端口 |
| **原理图** | Cell 框上的输入/输出，如 `U4(REGFILE)` 上的 `D1`、`.CLK` |
| **Verilog** | 实例化端口连接：`.CLK(CLK)` 里的 `.CLK` |
| **Tcl 查询** | `get_pins U4/CLK`、`get_pins reg_a/Q` |

**Port vs Pin —— 第二对易混淆概念：**

| | **Port** | **Pin** |
|--|----------|---------|
| 属于 | **Design 边界** | **某个 Cell 实例** |
| 命名 | `CLK`、`A` | `U4/CLK`、`reg_a/Q` |
| 类比 | 大楼大门 | 房间里某扇窗 |

```verilog
REGFILE U4 (
    .D1(din),
    .CLK(CLK)      // U4 上的 .CLK 是一个 Pin；连到的 CLK 信号是一个 Net
);
;# Pin 全名通常写作：U4/CLK
```

STA 里 report path 常用 Pin：

```tcl
report_timing -from [get_pins reg_a/CK] -to [get_pins reg_b/D]
```

---

##### 6. Net（线网 / 信号）

| 项目 | 说明 |
|------|------|
| **是什么** | 连接 Port、Pin、Cell 的 **导线/信号** |
| **原理图** | `BUS0`、`BUS1`、`INV0`、`INV1` 等连线 |
| **Verilog** | `wire` 声明或实例间传递的信号名 |
| **Tcl 查询** | `get_nets bus1`、`get_nets clk_tree*` |

**直觉：** Net = 「把两个点连起来的那根线」。

```verilog
wire INV1, INV0, bus1, bus0;   // 显式声明的 Net

INV U3 (.A(BUS1), .Z(INV1));    // BUS1、INV1 都是 Net
;# BUS1 连接 U3 的输入 Pin 和上游逻辑
;# INV1 连接 U3 的输出 Pin 和下游逻辑
```

---

##### 7. Clock（时钟）

| 项目 | 说明 |
|------|------|
| **是什么** | 一种 **特殊的 Port/Net**，被工具识别为时钟源，用于时序分析 |
| **原理图** | 标注为 `CLK` 的时钟输入 |
| **Verilog** | `input CLK;` |
| **Tcl / SDC** | `create_clock ... [get_ports CLK]`、`get_clocks` |

**直觉：** Clock 本质是 Port/Net，但经过 SDC `create_clock` 后，工具会赋予 **时序语义**（周期、波形、skew 等）。

```tcl
create_clock -name clk -period 10 [get_ports CLK]
;# 告诉 STA：CLK 这个 Port 是时钟，周期 10ns
```

---

#### 七类对象对照总表

| Design Object | 中文 | 原理图 | Verilog | Tcl 查询示例 |
|---------------|------|--------|---------|--------------|
| **Design** | 设计/模块 | 整个 `RISC_CORE` 块 | `module TOP` | `current_design` |
| **Cell** | 单元实例 | `U1`、`U2`、`U3`、`U4` | 实例名 `U3` | `get_cells U3` |
| **Reference** | 单元类型 | `INV`、`REGFILE` | `INV U3 (...)` 中的 `INV` | 按 ref 过滤 cell |
| **Port** | 模块端口 | 外框 `A`、`B`、`OUT1` | `input A; output OUT1` | `get_ports CLK` |
| **Pin** | 实例引脚 | Cell 上的 `D1`、`.CLK` | `.CLK(CLK)` | `get_pins U4/CLK` |
| **Net** | 线网 | `BUS0`、`INV1` | `wire bus1;` | `get_nets bus1` |
| **Clock** | 时钟 | `CLK` 输入 | `input CLK;` | `get_clocks`、`create_clock` |

---

#### 用一张 Verilog 片段串起来

```verilog
module TOP (                    // ← Design
    input  A, B,                 // ← Port
    input  CLK,                  // ← Port（也是 Clock 源）
    output Z
);
    wire bus1, inv1;             // ← Net

    INV U3 (                     // Reference=INV, Cell=U3
        .A(bus1),                // Pin: U3/A  ←→ Net: bus1
        .Z(inv1)                 // Pin: U3/Z  ←→ Net: inv1
    );

    REGFILE U4 (
        .CLK(CLK)                 // Pin: U4/CLK ←→ Net: CLK ←→ Port: CLK
    );
endmodule
```

**读法：** 从外到内 —— Design 包含 Port 和 Cell；Cell 有 Pin；Pin 通过 Net 相连；Clock 是特殊的 Port/Net。

---

#### 与 Tcl `get_*` 命令的对应关系

工具读入 netlist 后，Tcl 通过 **`get_*`** 命令按对象类型查询：

```tcl
get_ports clk              ;# 查 Port
get_cells  u_fifo/*         ;# 查 Cell（支持通配符 *）
get_nets   clk_tree*        ;# 查 Net
get_pins   u_cpu/reg_a/Q    ;# 查 Pin（格式：cell/pin）
get_clocks                  ;# 查已定义的 Clock
```

**典型用法模式：**

```tcl
动作命令  选项  [get_xxx  筛选条件]
         ↑              ↑
    set_dont_touch   get_cells u_analog/*
    report_timing    get_pins reg_a/CK
    create_clock     get_ports CLK
```

`[get_xxx ...]` 返回 **对象集合**，交给 `set_input_delay`、`report_timing`、`set_dont_touch` 等命令使用——这就是后端 Tcl 脚本的 **核心工作模式**。

---

#### 综合软件常见指令：`get_ports`（课件）

![综合软件 Tcl 常见指令 get_ports：语法、功能与 RISC_CORE 原理图](./assets/tcl-get-ports-slide.png)

课件标题：**综合软件当中 Tcl 的常见指令**。第一个要掌握的查询命令是 **`get_ports`** —— 用来在当前 Design 里 **查找 Port 对象**。

##### 语法与功能

| 项目 | 说明 |
|------|------|
| **语法格式** | `get_ports portsName` |
| **指令功能** | 返回 design 中 **对应的 port object（端口对象集合）** |

> `portsName` 支持精确名、多个名字、通配符 `*` 等（与工具版本有关）；入门先掌握 **按名字查单个 port**。

##### 例题：design 里有没有叫 CLK 的 port？

```tcl
Shell> get_ports CLK
{CLK}
```

| 结果 | 含义 |
|------|------|
| `{CLK}` | 找到了名为 `CLK` 的 Port，返回 **对象集合**（花括号表示 Tcl 列表/集合） |
| `{}`（空） | 当前 design **没有** 这个 port |

**验证 port 是否存在的写法：**

```tcl
if {[llength [get_ports CLK]] > 0} {
    puts "Port CLK exists"
} else {
    puts stderr "ERROR: Port CLK not found"
}
```

##### 结合 RISC_CORE 原理图理解

课件下方复用了 `RISC_CORE` 原理图（与 [§7.11 Design Object](#711-tcl-的应用design-object课件) 同一设计），标注了各类对象。对 **`get_ports`** 而言，关注的是 **Design 边界上的 Port**：

| Port 名 | 方向 | 在原理图上的位置 |
|---------|------|------------------|
| `A`、`B`、`C`、`D` | input | 左侧输入 |
| `CLK` | input（Clock） | 时钟输入，带方波符号 |
| `OUT1[1:0]` | output | 右侧 2-bit 输出 |

```
        A ──┐
        B ──┤
        C ──┼──► [ U1 ENCODER ] ── BUS0/BUS1 ──► [ U2/U3 INV ] ──► [ U4 REGFILE ] ──► OUT1[1:0]
        D ──┘                                                              ▲
        CLK ───────────────────────────────────────────────────────────────┘
        ↑
   get_ports CLK 查的就是这个边界 port
```

**注意区分：**

| 对象 | 例子 | `get_ports` 能查到吗？ |
|------|------|------------------------|
| **Port** | `CLK`、`A`、`OUT1` | ✅ `get_ports CLK` |
| **Pin** | `U4/CLK`、`U4/D1` | ❌ 用 `get_pins U4/CLK` |
| **Net** | `BUS0`、`INV1` | ❌ 用 `get_nets BUS0` |

##### 在后端脚本里的典型用法

`get_ports` 本身只 **查询**；常作为 **SDC 约束命令的参数**：

```tcl
# 定义时钟（CLK 必须是顶层 Port）
create_clock -name clk -period 10 [get_ports CLK]

# 输入/输出 delay 约束
set_input_delay  2 -clock clk [get_ports {A B C D}]
set_output_delay 2 -clock clk [get_ports OUT1]

# 异步复位 false path
set_false_path -from [get_ports rst_n]
```

**模式回顾：**

```tcl
create_clock -name clk -period 10 [get_ports CLK]
                                 ↑──────────────↑
                              命令替换      返回 port 对象集合
```

##### 速查

| 场景 | 命令 |
|------|------|
| 查单个 port | `get_ports CLK` |
| 查多个 port | `get_ports {A B C D}` |
| 判断 port 是否存在 | `llength [get_ports CLK]` |
| 列出所有 port | `get_ports *` |
| 配合 SDC | `create_clock ... [get_ports CLK]` |
| 查 pin（不是 port） | `get_pins U4/CLK` |

> 例-2（`get_ports SPI` → 未找到）、例-3（`get_ports *` 列出全部 port）详见 [59 - Synopsys Tcl 入门](./59-synopsys-tcl-入门.md#33-例-2查不存在的-port)。

---

#### 后端学习建议

1. **先认对象，再记命令** —— 看到 `get_pins` 先想「我要找的是哪个 Cell 上的哪个 Pin」
2. **Port 在边界，Pin 在内部** —— SDC 约束 port；STA path 报告 pin
3. **Cell 是实例，Reference 是类型** —— ECO 换 cell 时换的是 Reference，实例名 Cell 可能不变
4. **Net 是连线** —— 时钟树、布线拥塞都操作 Net
5. **Clock 需要 SDC 声明** —— 光有 `CLK` port 不够，还要 `create_clock`

延伸阅读：[15 - SDC 入门](./15-sdc-入门.md)（Port/Clock 约束）、03 - 综合与时序（STA 对象）。

---

### 7.12 正则匹配：`regexp`（课件）

![Tcl regexp 命令：语法格式与各参数含义](./assets/tcl-regexp-slide.png)

#### 语法格式

```tcl
regexp ?switches? exp string ?matchVar? ?subMatchVar subMatchVar ...?
```

**功能：** 在字符串中使用 **正则表达式** 进行匹配。

| 参数 | 含义 |
|------|------|
| **`?switches?`** | 可选开关，修饰匹配行为 |
| **`exp`** | **正则表达式** |
| **`string`** | 待匹配的 **目标字符串** |
| **`?matchVar?`** | 可选；保存 **整段匹配** 到的字符串 |
| **`?subMatchVar ...?`** | 可选；依次保存正则中 **第 1、2、… 个子表达式** `(...)` 匹配到的字符串 |

#### 常用 switch

| 开关 | 功能 |
|------|------|
| **`-nocase`** | 不区分大小写：字符串中的 **大写都当成小写** 看待 |

#### 返回值

| 返回值 | 含义 |
|--------|------|
| `1` | 匹配成功 |
| `0` | 匹配失败 |

#### 基本示例

```tcl
# 只判断是否匹配，不保存结果
regexp {bufx[0-9]+} "cell bufx2_u1"     ;# → 1
regexp {ivtx[0-9]+}  "cell bufx2_u1"     ;# → 0

# 保存整段匹配
regexp {bufx[0-9]+} "cell bufx2_u1" whole
puts $whole                              ;# → bufx2

# 保存子表达式（括号分组）
regexp {(bufx)([0-9]+)} "cell bufx2_u1" whole prefix drive
puts "$whole / $prefix / $drive"         ;# → bufx2 / bufx / 2
```

| 变量 | 对应内容 |
|------|----------|
| `whole` | 正则 **整体** 匹配：`bufx2` |
| `prefix`（sub1） | **第 1 个子表达式** `(bufx)`：`bufx` |
| `drive`（sub2） | **第 2 个子表达式** `([0-9]+)`：`2` |

#### `-nocase` 示例

```tcl
regexp -nocase {clk} "CLK_tree_net"   ;# → 1（CLK 视为 clk）
regexp        {clk} "CLK_tree_net"   ;# → 0
```

#### 与 `get_*` 的配合（后端直觉）

后端脚本里常用 `regexp` **过滤 log、解析 report、从 cell 名提取 drive**：

```tcl
set cell_name "u_core/U123/bufx4"

if {[regexp {bufx([0-9]+)} $cell_name - drive]} {
    puts "Found buffer, drive strength = $drive"
    ;# → drive strength = 4
}
```

> 写法说明：`regexp exp string matchVar sub1 sub2 ...` 中，若只想取子匹配而忽略整段匹配，可用 **`-`** 占位 `matchVar`（Tcl 8.4+）。

#### 速查

| 场景 | 写法 |
|------|------|
| 仅判断能否匹配 | `if {[regexp {pattern} $str]} { ... }` |
| 取出匹配串 | `regexp {pattern} $str matched` |
| 取子分组 | `regexp {(a)(b)} $str whole sub1 sub2` |
| 忽略大小写 | `regexp -nocase {pattern} $str` |
| 匹配失败 | 返回 `0`，输出变量 **不会被赋值** |

#### 实例讲解（课件）

![Tcl regexp 实例讲解：匹配 abc456 与首尾为数字的字符串](./assets/tcl-regexp-examples-slide.png)

##### 例题 1：如何匹配字符串 `"abc456"`？

```tcl
% regexp {\w+\d+} "abc456"
1
```

| 部分 | 含义 |
|------|------|
| `\w+` | 一个或多个 **字母/数字/下划线**（此处匹配 `abc`） |
| `\d+` | 一个或多个 **数字**（此处匹配 `456`） |
| 返回值 `1` | 字符串 `"abc456"` **符合** 该模式 |

##### 例题 2：如何匹配「以数字开头并且以数字结尾」的字符串？

```tcl
% regexp {^\d.*\d$} "1 dfsal 1"
1
```

| 部分 | 含义 |
|------|------|
| `^` | 字符串 **开头** |
| `\d` | **一个数字**（开头必须是数字，此处为 `1`） |
| `.*` | 中间 **任意字符** 任意长度（此处为 ` dfsal `） |
| `\d` | **一个数字**（结尾必须是数字，此处为 `1`） |
| `$` | 字符串 **结尾** |
| 返回值 `1` | `"1 dfsal 1"` 以数字开头、以数字结尾 → **匹配成功** |

**对比：不匹配的情况**

```tcl
regexp {^\d.*\d$} "abc123"    ;# → 0（不是数字开头）
regexp {^\d.*\d$} "1 dfsal"  ;# → 0（不是数字结尾）
```

---

### 7.13 文本处理：`open` / `gets` / `close`（课件）

![Tcl 文本处理：open、gets、close 语法与功能](./assets/tcl-text-processing-slide.png)

后端脚本常需 **读 report、写 log、逐行解析 timing 结果**。Tcl 用三个基础命令完成文件读写。

#### `open` — 打开文件

| 项目 | 说明 |
|------|------|
| **语法格式** | `open 文件 打开方式` |
| **功能** | 打开文件，返回 **文件标识符 fileId**（供 `gets` / `puts` / `close` 使用） |

**打开方式：**

| 模式 | 含义 |
|------|------|
| **`r`** | **读模式**（read）— 文件必须已存在 |
| **`w`** | **写模式**（write）— 创建或 **覆盖** 已有文件 |
| **`a`** | **追加模式**（append）— 在文件末尾追加（课件未列，工业界常用） |

```tcl
set fp [open "run.log" r]    ;# 读
set fp [open "run.log" w]    ;# 写（覆盖）
set fp [open "run.log" a]    ;# 追加
```

#### `gets` — 读一行

| 项目 | 说明 |
|------|------|
| **语法格式** | `gets fileId 变量名` |
| **功能** | 读取 `fileId` 标识文件的 **下一行**，赋给变量，并返回该行的 **字符数**；到 **文件尾** 返回 **`-1`** |

```tcl
set fp [open "timing.rpt" r]
set n [gets $fp line]
;# n >= 0：成功读到一行，内容在 $line
;# n == -1：已到文件尾
close $fp
```

#### `close` — 关闭文件

| 项目 | 说明 |
|------|------|
| **语法格式** | `close fileId` |
| **功能** | **关闭** 文件，释放资源 |

> 用完文件后务必 `close`；否则可能丢缓冲数据或占用文件句柄。

#### 完整流程：写 log 文件

与 [§5.3 输出到文件](#53-输出到文件) 衔接：

```tcl
set fp [open "run.log" w]
puts $fp "=== Start floorplan ==="
puts $fp "TOP = $TOP"
close $fp
```

#### 实例讲解：一个完整写入文件过程（课件）

![Tcl 文件写入实例：输入 → 脚本 → 输出](./assets/tcl-file-write-example-slide.png)

课件用 **输入 → 脚本 → 输出** 三步展示完整的文件写入流程。

##### 1. 输入（写入前）

`file.txt` 原有内容：

```text
a
b
c
```

##### 2. 脚本（Tcl 终端操作）

```tcl
% set OUTPUTFILE [open file.txt w]
file36de4f0

% puts $OUTPUTFILE "hello world"

% close $OUTPUTFILE
```

| 步骤 | 命令 | 说明 |
|------|------|------|
| ① 打开 | `set OUTPUTFILE [open file.txt w]` | **`w`** = 写模式；返回 **fileId**（如 `file36de4f0`）存入变量 |
| ② 写入 | `puts $OUTPUTFILE "hello world"` | 向 fileId 写入字符串（注意 `$OUTPUTFILE` 前加 `$`） |
| ③ 关闭 | `close $OUTPUTFILE` | **必须 close**，确保内容刷入磁盘并释放句柄 |

##### 3. 输出（写入后）

`file.txt` 变为：

```text
hello world
```

> **注意：** `w` 模式会 **清空** 文件原有内容。上例中原来的 `a`、`b`、`c` 被完全覆盖。若需保留原内容并在末尾追加，应使用 **`a`** 模式：`open file.txt a`。

**流程小结：**

```
输入 file.txt (a,b,c)  →  open w  →  puts 写入  →  close  →  输出 file.txt (hello world)
```

#### 完整流程：逐行读文件

配合 [§7.5 `while`](#75-while--条件为真就继续) 读到文件尾：

```tcl
set fp [open "timing.rpt" r]

while {[gets $fp line] >= 0} {
    if {[regexp {WNS\s+(-?\d+\.\d+)} $line - wns]} {
        puts "Found WNS = $wns"
    }
}

close $fp
```

| 步骤 | 说明 |
|------|------|
| `open ... r` | 以读模式打开 report |
| `while {[gets $fp line] >= 0}` | 每次读一行；EOF 时 `gets` 返回 `-1`，退出循环 |
| `regexp ... $line` | 在每一行里搜索 WNS 数值 |
| `close $fp` | 关闭文件 |

#### 实例讲解：求 Slack 值之和（课件习题）

![Tcl 习题：读 file.txt 用 regexp 提取 Slack 并求和](./assets/tcl-slack-sum-exercise-slide.png)

**题目：** 现有文本 `file.txt` 内容如下，请写 Tcl 脚本求出 **所有 Slack 值之和**。

`file.txt` 内容：

```text
Slack = -0.051
Slack = -0.234
Slack = -0.311
Slack = -0.056
Slack = -0.434
Slack = -0.316
Slack = -0.151
Slack = -0.524
```

**参考答案：**

```tcl
set sum 0
set INFILE [open file.txt r]
while {[gets $INFILE line] >= 0} {
    if {[regexp {^Slack\s+=\s+(-?\d+\.?\d+)} $line total slack]} {
        set sum [expr {$sum + $slack}]
    }
}
close $INFILE
puts $sum
;# → -2.077
```

| 步骤 | 代码 | 说明 |
|------|------|------|
| ① 初始化 | `set sum 0` | 累加器置零 |
| ② 打开 | `set INFILE [open file.txt r]` | **`r`** 读模式打开文件 |
| ③ 逐行读 | `while {[gets $INFILE line] >= 0}` | 读到 EOF（`gets` 返回 `-1`）为止 |
| ④ 正则提取 | `regexp {^Slack\s+=\s+(-?\d+\.?\d+)} $line total slack` | 匹配 `Slack = 数值` 行，捕获 slack 到变量 |
| ⑤ 累加 | `set sum [expr {$sum + $slack}]` | 把提取到的 slack 加到 sum |
| ⑥ 关闭 | `close $INFILE` | 释放文件句柄 |
| ⑦ 输出 | `puts $sum` | 打印总和 |

**正则 `{^Slack\s+=\s+(-?\d+\.?\d+)}` 拆解：**

| 部分 | 含义 |
|------|------|
| `^Slack` | 行首为 `Slack` |
| `\s+=\s+` | 等号两侧可有空白 |
| `(-?\d+\.?\d+)` | **捕获组**：可选负号 + 整数 + 可选小数部分 |
| `-?` | 可选负号（slack 常为负） |
| `\d+` | 至少一位数字 |
| `\.?` | 可选小数点 |
| `\d+` | 小数部分数字 |

**用到的知识点：**

| 章节 | 用法 |
|------|------|
| [§7.13 `open`/`gets`/`close`](#713-文本处理open--gets--close课件) | 读文件 |
| [§7.5 `while`](#75-while--条件为真就继续) | 逐行循环 |
| [§7.12 `regexp`](#712-正则匹配regexp课件) | 从 report 行提取数值 |
| [§2.4 `expr`](#24-中括号--命令替换) | 浮点累加 |

> 后端直觉：timing report 里大量 `Slack = ...` / `WNS = ...` 行，用同样模式可批量统计、过滤 violation path。

#### 三命令关系

```
open  →  得到 fileId  →  gets / puts 读写  →  close 关闭
```

| 命令 | 方向 | 典型用途 |
|------|------|----------|
| `open` + `puts` + `close` | 写 | flow log、导出 SDC 草稿 |
| `open` + `gets` + `close` | 读 | 解析 timing/DRC report |
| `open` + `while gets` | 读 | 逐行扫描大文件 |

#### 速查

| 场景 | 写法 |
|------|------|
| 打开读 | `set fp [open $path r]` |
| 打开写 | `set fp [open $path w]` |
| 读一行 | `gets $fp line` |
| 读到 EOF | `while {[gets $fp line] >= 0} { ... }` |
| 写一行 | `puts $fp $text` |
| 关闭 | `close $fp` |

---

## 8. 两类 Tcl 文件：SDC vs Flow 脚本

| | **SDC（约束）** | **Flow 脚本（流程）** |
|--|----------------|----------------------|
| 扩展名 | `.sdc` | `.tcl` |
| 内容 | `create_clock`、`set_input_delay` 等 | `init_design`、`place_design` 等 |
| 谁执行 | 综合、STA、P&R 读入 | 在工具 shell 里 `source` 或 `innovus -files` |
| 能否用 `puts` | 可以，但一般不写 | 常用 `puts` 打 log |

**最小 SDC 示例**（详见 [15 - SDC 入门](./15-sdc-入门.md)）：

```tcl
create_clock -name clk -period 10 [get_ports clk]
set_input_delay  2 -clock clk [all_inputs]
set_output_delay 2 -clock clk [all_outputs]
set_false_path -from [get_ports rst_n]
```

**最小 P&R flow 片段**（Innovus 概念版）：

```tcl
set_db init_lef_file  {tech.lef stdcell.lef}
set_db init_verilog   {syn/netlist.v}
set_db init_top_cell  top
init_design
floorPlan -site core -r 0.8 0.8 10 10 10 10
place_design
ccopt_design
route_design
report_timing
write_def out/top.def
```

---

## 9. 工业界脚本目录结构（参考）

```
scripts/
├── 00_setup.tcl      # set 路径、环境变量
├── 01_import.tcl     # 读 netlist / lef / lib / sdc
├── 02_floorplan.tcl
├── 03_place.tcl
├── 04_cts.tcl
├── 05_route.tcl
├── 06_report.tcl
└── run_all.tcl       # source 以上全部
```

`00_setup.tcl` 典型内容：

```tcl
set TOP       "chip_top"
set DATE      [clock format [clock seconds] -format "%Y%m%d"]
set RUN_DIR   "./runs/${TOP}_${DATE}"
set LEF_FILES [list ./lef/tech.lef ./lef/stdcell.lef]

file mkdir $RUN_DIR
puts "Run directory: $RUN_DIR"
```

---

## 10. 常见坑汇总

| 坑 | 说明 |
|----|------|
| 把 `put` 当输出命令 | Tcl 只有 **`puts`**，没有 `put` |
| `set list {...}` | 覆盖了内置 `list` 命令，改用 `port_list` 等名字 |
| `{}` 与 `""` 混用 | 需要变量展开用 `""`；要原样保留用 `{}` |
| 在 `{}` 里写 `[expr ...]` | 大括号不执行命令，应写 `set x [expr {...}]` |
| `$TOP_v2` 变量名粘连 | 用 `${TOP}_v2` 明确边界 |
| `puts` 生成 SDC 忘记转义 `\[` | 否则 `get_ports` 会在当前环境被执行 |
| `foreach` 多变量列表长度不对 | `foreach {a b} {x 1 y}` 会剩元素或报错 | 保证列表长度为变量个数的整数倍 |
| `for` 三段忘记 `{}` | `for set i 0 $i<5` 语法错误 | 三段各写 `{set i 0}` `{$i < 5}` `{incr i}` |
| SDC 和 flow 写在一个文件 | 工业上分开：`.sdc` 只放约束 |
| 命令因工具而异 | Innovus `place_design`，ICC2 `place_opt`，概念相同 |
| Mac 上练 EDA Tcl | 商业工具需 Linux；语法用 `tclsh` 练即可 |

---

## 11. 面试速记

**Q：后端为什么大量用 Tcl？**

> EDA 工具（Innovus、DC、PrimeTime）原生嵌入 Tcl；SDC 约束就是 Tcl 命令；flow 自动化用 Tcl 串起读库、P&R、出报告。和写 Makefile/CI 脚本类似。

**Q：`set`、`list`、`puts` 分别干什么？**

> `set` 定义/读取变量；`list` 构造和操作列表（多个 LEF、多个 port）；`puts` 向 stdout 或文件输出字符串，用于 log 和调试。

**Q：SDC 和 Tcl 脚本什么关系？**

> SDC 文件本质是 Tcl 格式的约束命令集合，不是完整 flow 脚本。综合、STA、P&R 都会读 SDC。

**Q：`{}`、`""`、`[]` 有什么区别？**

> `{}` 原样保留，不展开 `$` 和 `[]`，常用于列表和代码块；`""` 立即展开变量和命令；`[]` 执行命令并把返回值代入。EDA 里 `[get_ports clk]` 是命令替换，生成 SDC 文本时常用 `\[` 转义成字面量。

**Q：Tcl 循环体怎么写？`foreach` 和 `for` 区别？**

> 循环体都是一对 `{}` 包起来的命令块，块内 `$` 和 `[]` 正常展开。`foreach` 遍历列表（读多个 LEF、生成 SDC 最常用）；`for` 适合有下标、固定次数；`while` 适合条件驱动。`break` 跳出循环，`continue` 跳过本轮。

---

## 12. 自检清单

- [ ] 能用 `set` 定义路径、频率、周期等变量
- [ ] 能用 `foreach` / `for` / `while` 写循环体，并理解 `{}` 块内变量展开规则
- [ ] 会用 `foreach {a b} {x 1 y 2}` 成对遍历
- [ ] 知道 `break` / `continue` / `incr` 的用途
- [ ] 知道输出命令是 `puts` 不是 `put`
- [ ] 能说出 `{}` / `""` / `[]` 各自的解析规则
- [ ] 知道 `${VAR}` 用于划清变量名边界
- [ ] 能用 `\[` `\]` 在 `puts` 里输出字面量 `[get_ports ...]`
- [ ] 能读懂 `source`、`get_*`、`[命令替换]` 的含义
- [ ] 能区分 SDC 约束文件和 P&R flow 脚本
- [ ] 在 `tclsh` 里跑通过 §6 的组合练手示例

---

## 13. 延伸阅读

| 资源 | 说明 |
|------|------|
| 03 - 综合与时序 §5 STA | STA 基础与同步电路 |
| [15 - SDC 入门](./15-sdc-入门.md) | SDC 四条核心命令（Tcl 格式） |
| [24 - CTS 入门 §7](./24-cts-入门.md#7-cts-与-clock-routing) | ICC2 `clock_opt` Tcl 示例 |
| [32 - Data Setup 入门](./32-data-setup-入门.md) | 读入 LEF/lib/SDC 的上下文 |
| 05 - OpenLane 搭建 | `flow.tcl` 实操 |
| [Tcl 官方教程](https://www.tcl-lang.org/man/tcl8.6/TclCmd/contents.htm) | 命令手册（查 `set`/`list`/`puts`） |

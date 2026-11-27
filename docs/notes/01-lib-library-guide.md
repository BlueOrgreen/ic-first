# Liberty 库（.lib）详解

> 数字 IC 后端 · 转行学习笔记 · 面试向

[← 返回笔记索引](./README.md) | [主文档索引](../README.md) | [标准单元库入门](../36-standard-cell-library-入门.md) | [Cell Delay 与 Input Transition](../11-cell-delay-and-input-transition.md)

---

## 学习目标

- 搞清楚「lib 库」到底指什么，和后端流程里哪些环节有关
- 理解 `.lib` 文件里存了什么、为什么 STA/综合离不开它
- 能读懂 Liberty 里的关键字段（delay、constraint、power）
- 能对照 **`.lib` 文本** 与 **Datasheet**，理解 timing arc、查表 delay、驱动强度等概念
- 掌握常见面试题的标准答法

---

## 1. 先建立全局概念：lib 库是什么？

在后端语境里，**「lib 库」通常指标准单元库（Standard Cell Library）的时序/功耗模型文件**，文件扩展名是 **`.lib`**，格式叫 **Liberty**（Synopsys 定义，业界事实标准）。

可以把它理解成：

| 类比（软件） | IC 后端 |
|-------------|---------|
| npm 包里的类型定义 + 运行时性能 profile | `.lib` 描述每个标准单元「有多快、多耗电、功能是什么」 |
| 编译器链接的 libc | 综合工具把 RTL「链接」到标准单元库 |
| benchmark 数据集 | STA 工具用 `.lib` 里的 delay table 算路径延迟 |

**一句话：`.lib` 是标准单元的「数字孪生模型」，供综合和时序分析使用，不含版图几何信息。**

---

## 2. 标准单元库 ≠ 只有一个 .lib 文件

新人常把「lib 库」和「`.lib` 文件」混为一谈。实际上，**标准单元库是一整套交付物**，`.lib` 只是其中用于时序/功耗分析的那一部分。

```mermaid
flowchart TB
    subgraph stdcell["标准单元库 Standard Cell Library"]
        LIB[".lib / .lib.gz<br/>时序·功耗·功能模型"]
        LEF[".lef<br/>物理抽象：尺寸、pin 位置"]
        GDS[".gds<br/>单元真实版图"]
        VER[".v / .db<br/>功能网表（可选）"]
        DOC["文档：使用规则、推荐走线等"]
    end

    SYN["综合 Synthesis<br/>Design Compiler / Genus"]
    STA["静态时序 STA<br/>PrimeTime / Tempus"]
    PR["布局布线 P&R<br/>Innovus / ICC2"]

    LIB --> SYN
    LIB --> STA
    LEF --> PR
    GDS --> PR
    LEF --> STA
```

| 文件 | 内容 | 主要使用者 |
|------|------|-----------|
| **`.lib`** | 延迟、转换时间、setup/hold/recovery/removal、功耗 | 综合、STA |
| **`.lef`** | 单元宽×高、pin 的 metal layer 和坐标、 obstruction | P&R、寄生提取 |
| **`.gds`** | 晶体管级版图 | P&R（详细布线）、DRC/LVS |
| **`.db`** | Synopsys 二进制库（由 .lib 编译而来，加载更快） | DC、PT |

**面试速记：**

> `.lib` 管「时间 + 功耗 + 功能逻辑」；`.lef` 管「占多大地方、pin 在哪」；`.gds` 管「长什么样」。三者名字不同，但描述的是同一套标准单元。

---

## 3. 标准单元库里有什么「单元」？

标准单元是预先设计好的、**高度固定、宽度可变**的逻辑积木。综合工具不会凭空造门，只会从库里「挑」合适的单元拼成设计。

> 单元分类与建库规则入门见 [36 - 标准单元库入门](../36-standard-cell-library-入门.md)。

### 3.1 常见单元类型

| 类型 | 例子 | 作用 |
|------|------|------|
| 组合逻辑 | INV, BUF, NAND, NOR, AND, OR, XOR, MUX, AOI, OAI | 实现组合功能 |
| 时序逻辑 | DFF, SDFF, LATCH | 寄存器、锁存 |
| 缓冲/驱动 | BUF_X1, BUF_X4, BUF_X8 | 驱动长线、大负载 |
| 填充/修边 | FILLER, TAP, DECAP | 满足 DRC、电源、去耦 |
| 时钟专用 | CKBUF, ICG（Integrated Clock Gating） | CTS、低功耗 |

### 3.2 同一逻辑多种「口味」

同一个 `NAND2`，库里通常有很多变体：

```
NAND2_X1   ← 驱动能力弱，面积小，延迟大（负载大时）
NAND2_X2
NAND2_X4   ← 驱动能力强，面积大，能带更大负载
```

后缀 **X1 / X2 / X4 / X8** 表示 **drive strength（驱动强度）**。综合和 P&R 会在 **时序、面积、功耗** 之间做权衡，自动选合适 drive。

### 3.3 阈值电压（Vt）库

先进工艺常提供多套库：

| 库类型 | 特点 | 典型用途 |
|--------|------|----------|
| **HVT**（High Vt） | 慢、漏电小 | 非关键路径，省功耗 |
| **SVT**（Standard Vt） | 折中 | 通用 |
| **LVT**（Low Vt） | 快、漏电大 | 关键路径，抢时序 |

**Multi-Vt flow**：综合/P&R 在关键路径用 LVT，其余用 HVT/SVT —— 这是后端面试高频点。

---

## 4. Liberty（.lib）文件里到底存了什么？

### 4.1 文件层级结构（概念）

```
library (my_tech_ff_0p9v_125c) {
    /* 全局属性：工艺、电压、温度、时间单位 */
    technology : "cmos";
    delay_model : "table_lookup";   /* 或 ccs */
    time_unit : "1ns";
    voltage_unit : "1V";
    ...

    lu_table_template (delay_template_7x7) { ... }  /* 查表模板 */

    cell (NAND2_X1) {
        area : 1.064;
        cell_footprint : "nand2";   /* 换脚位时可互换 */

        pin (A) { direction : input; ... }
        pin (B) { direction : input; ... }
        pin (Y) { direction : output;
            function : "(A B)'";
            timing () { ... }       /* 延迟表 */
            internal_power () { ... }
        }
    }

    cell (DFF_X1) {
        ff (IQ, IQN) { ... }        /* 时序弧：CLK→Q */
        pin (D) { timing () { timing_type : setup_rising; ... } }
        pin (D) { timing () { timing_type : hold_rising; ... } }
    }
}
```

你不需要背全文法，但要能指着结构说：**library → cell → pin → timing / power**。

### 4.2 核心：延迟是怎么建模的？

Liberty 不跑 SPICE，而是用 **查表（Look-Up Table, LUT）** 近似单元延迟。

**两个关键自变量：**

1. **input transition time（输入转换时间 / slew）** — pin 从 0→1 或 1→0 有多「陡」
2. **output load capacitance（输出负载电容）** — 后面连了多少电容（其他单元输入 + 互连线）

```
         output load ↑
              │   ┌───┬───┬───┐
              │   │   │   │   │  cell delay (ns)
              │   ├───┼───┼───┤
              │   │   │   │   │
              └───┴───┴───┴───┴──→ input slew
```

**cell_rise / cell_fall**：输入跳变到输出跳变之间的延迟。

**rise_transition / fall_transition**：输出本身的 slew。

STA 算路径时：**上一级的 output transition + 这一级的 load → 查表得 delay → 累加**。

### 4.3 时序约束弧（Constraint Arcs）

对触发器，除了 CLK→Q 的 delay，还有 **setup / hold / recovery / removal**：

| 类型 | 含义 | 面试一句话 |
|------|------|-----------|
| **setup** | 数据在时钟沿**前**必须稳定多久 | 决定最高频率 |
| **hold** | 时钟沿**后**数据还要保持多久 | 短路径、同 clock 域常出问题 |
| **recovery** | 异步复位释放到时钟沿 | 复位相关 |
| **removal** | 异步复位有效与时钟沿的关系 | 复位相关 |

这些也是 **slew + 相关 pin load** 的二维/三维表，和 delay 类似。

### 4.4 功耗模型（简要）

`.lib` 里还有 **internal_power / leakage_power**：

| 功耗类型 | 来源 | 在 .lib 里 |
|----------|------|-----------|
| **Dynamic（动态）** | 开关翻转 | internal_power，与 toggle rate、load 相关 |
| **Leakage（漏电）** | 静态电流 | leakage_power，与 Vt 强相关 |

签核级功耗分析还会结合 **SAIF/VCD**（翻转率）和 **SPEF**（寄生），但单元本身的开关特性来自 `.lib`。

### 4.5 延迟模型：NLDM vs CCS

完整模型对比（含 ECSM、SPDM、Wire Load、Elmore 等）见 [40 - 延迟计算模型入门](../40-delay-calculation-models-入门.md)。

| 模型 | 全称 | 特点 |
|------|------|------|
| **NLDM** | Non-Linear Delay Model | 传统查表，工业界用了几十年，综合/STA 默认 |
| **CCS** | Composite Current Source | 用电流波形建模，对先进节点、低电压更准确 |

**面试答法：** NLDM 用 delay/slew 二维表；CCS 用 pin 上的电流-时间曲线，对 crosstalk、SI 更友好。28nm 以下项目 increasingly 用 CCS 做 signoff。

---

### 4.6 课件图：Synopsys Timing Lib 概览（`.lib` ↔ Datasheet）

![Synopsys Timing Lib 概览：Liberty 文件与 Datasheet 对照（AND2 示例）](../assets/synopsys-timing-lib-overview-slide.png)

课件标题 **「Overview of Synopsys Timing Lib」** 用 **同一个 AND 门**，左右对照两种表达方式：

| 左侧 | 右侧 |
|------|------|
| **Liberty（`.lib`）** — EDA 工具读的 ASCII 文本 | **Datasheet** — 人读的规格书表格 |

**人话：** `.lib` 是标准单元的「机器可读说明书」；Datasheet 是同一份信息的「人类可读版」。综合（DC）和 STA（PrimeTime）只认 `.lib`。

---

#### 4.6.1 左侧：Liberty 文件在描述什么？

以课件单元 **`AND2CLKHD1X`** 为例，层级结构如下：

```
library ( ... ) {
  cell ( AND2CLKHD1X ) {          ← ① 单元名
    area : 7.564 ;                 ← ② 面积
    cell_leakage_power : 0.344886 ;← ③ 漏电
    cell_footprint : "..." ;       ← ④ 可互换 footprint

    pin ( A ) { direction : input ; capacitance : ... ; }
    pin ( B ) { direction : input ; capacitance : ... ; }  ← ⑤ 输入 pin

    pin ( Z ) {                    ← ⑥ 输出 pin
      direction : output ;
      function : "( A B )" ;       ← ⑦ 逻辑功能：Z = A AND B

      timing () {                   ← ⑧ 时序弧（Timing Arc）
        related_pin : "A" ;        ← ⑨ 从输入 A 到输出 Z 的 delay
        timing_sense : positive_unate ;
        cell_rise ( delay_template_6x6 ) {
          index_1 ( "..." ) ;      ← ⑩ 输入 slew 轴
          index_2 ( "..." ) ;      ← ⑪ 输出 load 轴
          values ( "..." ) ;       ← ⑫ delay 查表矩阵
        }
        cell_fall ( ... ) { ... }
      }
      /* pin B 上还有 timing ()，related_pin : "B" */
    }
  }
}
```

##### ① 单元名 `cell ( AND2CLKHD1X )`

| 字段 | 含义 |
|------|------|
| `AND2` | 2 输入 AND 门 |
| `CLKHD` | 库/vendor 特定后缀（如 clock/high-drive 系列命名，各厂不同） |
| `1X` | **驱动强度** drive strength（类似 X1） |

综合映射 `assign z = a & b` 时，工具从库里 **挑选** 具体 cell 名（如 `AND2CLKHD1X` 或更大驱动的 `…2X`）。

##### ②③ 面积与漏电

| 字段 | Datasheet 对应 | STA/综合用途 |
|------|----------------|--------------|
| `area` | 单元占用硅面积 | 面积优化、报告 |
| `cell_leakage_power` | 静态漏电 | 低功耗评估、Multi-Vt 策略 |

##### ④ `cell_footprint`

**Footprint（ footprint ）**：逻辑功能相同、**pin 布局可互换** 的单元组。ECO 换 drive（X1→X2）时，若 footprint 相同，布局 often 可原位替换。

##### ⑤ 输入 pin：`direction` + `capacitance`

```text
pin ( A ) {
  direction : input ;
  capacitance : 0.xxx ;   /* 输入 pin 对地电容 */
}
```

- **`direction : input`**：A、B 是输入
- **`capacitance`**：该 pin 的 **输入负载电容** —— 上一级驱动这个 pin 时，要计入 **output load**

对应 Datasheet 右侧 **INPUT LOAD**（课件：A、B 各 1.0 LU，Load Unit 由库定义）。

##### ⑥⑦ 输出 pin：`function`

```text
pin ( Z ) {
  direction : output ;
  function : "( A B )" ;    /* 逻辑：Z = A · B */
}
```

- **`function`**：用 Liberty 布尔表达式描述逻辑，供综合做 **Boolean matching**
- 对应 Datasheet：**FUNCTION = 2-INPUT AND**、符号图、真值表

真值表（课件）：

| A | B | Z |
|---|---|---|
| L | L | L |
| L | H | L |
| H | L | L |
| H | H | **H** |

##### ⑧⑨ 时序弧（Timing Arc）与 `related_pin`

```text
timing () {
  related_pin : "A" ;
  ...
}
```

**Timing Arc（时序弧）** = 从 **某个输入 pin** 到 **当前输出 pin** 的传播延迟路径。

| 概念 | 含义 |
|------|------|
| **Timing Arc** | 如 A→Z、B→Z；STA 沿弧累加 delay |
| **`related_pin : "A"`** | 这条弧的 **起点** 是输入 A（课件红线从 A 指回此处） |
| **多条弧** | AND 门有 A→Z 和 B→Z 两条弧，通常各有一套 `cell_rise/cell_fall` 表 |

**人话：** STA 算路径 delay 时，每经过一个门，就查 **「从哪个输入翻转到输出」** 对应的那张 delay 表。

##### ⑩ `timing_sense : positive_unate`

**Unateness（单调性）** 描述 **输入跳变方向** 与 **输出跳变方向** 的关系：

| 值 | 含义 | 典型单元 |
|----|------|----------|
| **`positive_unate`** | 输入 ↑ → 输出 ↑；输入 ↓ → 输出 ↓ | BUF、AND、OR |
| **`negative_unate`** | 输入 ↑ → 输出 ↓ | INV |
| **`non_unate`** | 输出方向不只由单一输入决定 | XOR 等 |

AND 门：`A` 从 0→1（其它输入已为 1）→ `Z` 从 0→1，故为 **positive_unate**。

##### ⑪⑫ Delay 查表：`cell_rise` + `index_1` / `index_2` / `values`

```text
cell_rise ( delay_template_6x6 ) {
  index_1 ( "0.001, 0.005, ..." );   /* 输入 transition time（slew）*/
  index_2 ( "0.01, 0.02, ..." );     /* 输出 load capacitance */
  values (
    "0.012, 0.015, 0.018, ...",      /* 6×6 矩阵，共 36 个 delay 值 */
    "0.014, 0.017, ...",
    ...
  );
}
```

| 字段 | 物理含义 | Datasheet 对应 |
|------|----------|----------------|
| **`index_1`** | 输入 slew（转换时间）离散采样点 | 测量条件中的 input transition |
| **`index_2`** | 输出 load（负载电容）离散采样点 | OUTPUT DRIVE / 外部负载 |
| **`values`** | 每个 (slew, load) 组合下的 **delay 数值** | TpLH / TpHL 表格化数据 |
| **`delay_template_6x6`** | 6×6 查表模板名 | — |

**NLDM 查 delay 流程：**

```
已知：上一级 output slew = 0.03 ns，本级 output load = 0.05 pF
  → 在 index_1、index_2 上插值
  → 得到 cell_rise delay（如 0.018 ns）
  → 累加到 timing path 的 Arrival Time
```

- **`cell_rise`**：输入相关上升沿导致的输出 **上升** 延迟（TpLH 方向）
- **`cell_fall`**：输出 **下降** 延迟（TpHL 方向）
- 还有 **`rise_transition` / `fall_transition`** 表：查输出 slew，供下一级使用

详见 [11 - Cell Delay](../11-cell-delay-and-input-transition.md)、[18 - Cell Delay 入门](../18-cell-delay-slew-load-入门.md)。

---

#### 4.6.2 右侧：Datasheet 在描述什么？

Datasheet 用表格和符号，把同一颗 cell 的 **身份、逻辑、时序、负载** 写给人看。

##### CELL NAME：驱动强度变体

| 名称 | 课件注释 | 含义 |
|------|----------|------|
| **AN2** | 小驱动 AND | 驱动弱、面积小、带载能力低 |
| **AN2P** | 大驱动 AND（P = Power / 加强版） | 驱动强、面积大、**OUTPUT DRIVE** 更高 |

课件数据：**AN2** 的 OUTPUT DRIVE = 25，**AN2P** = 57 —— 同逻辑、不同 drive，对应 `.lib` 里不同 cell 名（如 `AND2X1` vs `AND2X4`）。

##### FUNCTION / 符号 / 真值表

- **FUNCTION**：`2-INPUT AND` — 文字描述逻辑
- **符号图**：A、B 输入，Z 输出
- **真值表**：Only A=H 且 B=H 时 Z=H

与 `.lib` 的 `function : "( A B )"` **一一对应**。

##### AC Characteristics（交流 / 时序特性）

| Datasheet 符号 | 含义 | `.lib` 对应 |
|----------------|------|-------------|
| **PATH** | A,B → Z 的延迟路径 | `timing ()` + `related_pin` |
| **TpLH** | Low→High 传播延迟 | `cell_rise` 表 |
| **TpHL** | High→Low 传播延迟 | `cell_fall` 表 |
| **Tup / Tdn** | 上拉/下拉 **固有延迟** | 简化模型参数（老 datasheet 常用） |
| **Kup / Kdn** | 上拉/下拉 **等效电阻** | 与 load 线性组合估 delay（`.lib` 用二维表更精确） |

**人话：** 老 datasheet 有时用 `Tp = Tintrinsic + K × Load`；现代 `.lib` 用 **slew × load 二维表** 覆盖非线性，STA 更准确。

##### INPUT LOAD / OUTPUT DRIVE

| 块 | 含义 | `.lib` 对应 |
|----|------|-------------|
| **INPUT LOAD** | 输入 pin 电容（A、B 各 1.0 LU） | `pin (A) { capacitance : ... }` |
| **OUTPUT DRIVE** | 输出驱动能力（AN2=25，AN2P=57） | 不同 drive 单元有不同的 delay 表与 max cap |

---

#### 4.6.3 `.lib` ↔ Datasheet 概念对照总表

| 概念 | Liberty（`.lib`） | Datasheet |
|------|-------------------|-----------|
| 单元名 | `cell ( AND2CLKHD1X )` | CELL NAME: AN2 / AN2P |
| 逻辑功能 | `function : "( A B )"` | FUNCTION + 真值表 |
| 输入/输出 | `pin (A/B/Z) { direction }` | 符号图 A、B、Z |
| 输入电容 | `capacitance` on input pin | INPUT LOAD |
| 驱动能力 | 不同 cell 名 / drive suffix | AN2 vs AN2P，OUTPUT DRIVE |
| 传播延迟 | `cell_rise` / `cell_fall` 查表 | TpLH / TpHL |
| 延迟 vs 负载 | `index_2` + `values` | Kup/Kdn × Load 或表格 |
| 延迟 vs slew | `index_1` + `values` | 测量条件中的 transition |
| 弧的方向性 | `timing_sense` | 极性说明（上升/下降） |
| 漏电 / 面积 | `cell_leakage_power`, `area` | 功耗/面积章节 |

---

#### 4.6.4 STA 如何使用 `.lib` 里的这些信息？

一条数据路径经过 `AND2CLKHD1X` 时，PrimeTime 大致做：

```
1. 读网表：实例 U123 是 AND2CLKHD1X，A←n1，B←n2，Z→n3
2. 从上一级得到：n1 的 output slew、U123/Z 的 output load（pin cap + 连线 SPEF）
3. 查 .lib：timing arc A→Z 的 cell_rise(slew, load) → delay₁
4. 查 rise_transition 表 → 更新 Z 的 output slew
5. delay₁ 累加到 path arrival time
6. 若 path 继续，下一级用 Z 的 slew 作为 input slew
```

```
        slew_in ──┐
                  ├──► cell_rise / cell_fall 查表 ──► cell delay
        load_out ─┘                                      │
                                                         ▼
                                              累加到 Arrival Time
                                                         │
                                              Setup/Hold Slack 判断
```

**与 [48 - PVT](../48-pvt-入门.md) 的关系：** 查表用的 delay 数值来自 **当前 corner 的 `.lib`**（TT/SS/FF）。换 corner = 换库 = 同一张表里的数字整体变快或变慢。

---

#### 4.6.5 本图涉及的基础概念速查

| 术语 | 一句话 |
|------|--------|
| **Liberty / `.lib`** | Synopsys 定义的单元时序库格式，STA/综合的标准输入 |
| **Cell** | 库中的一个标准单元（如 AND2、DFF） |
| **Pin** | 单元的输入/输出端口 |
| **Timing Arc** | 输入 pin → 输出 pin 的延迟路径 |
| **`related_pin`** | 时序弧的起点（哪个输入） |
| **`timing_sense`** | 输入与输出跳变方向关系（positive/negative unate） |
| **NLDM** | 用 slew + load 二维表查 delay |
| **`cell_rise` / `cell_fall`** | 上升/下降方向的 propagation delay 表 |
| **Slew / Transition** | 信号 10%→90% Vdd 的转换时间 |
| **Load** | 输出 pin 所驱动的总电容（下游 pin + 连线） |
| **Drive strength** | 单元驱动大负载的能力（X1/X2、AN2/AN2P） |
| **Input capacitance** | 输入 pin 电容，计入上一级 load |
| **Datasheet** | 单元规格书；`.lib` 是其机器可读、可计算的版本 |

---

#### 4.6.6 与 DFF 的对比（扩展）

课件以 **组合逻辑 AND** 为例。若是 **DFF**，`.lib` 里还会多出：

| 组合逻辑（本图） | 时序逻辑（DFF） |
|------------------|-----------------|
| A→Z 的 `cell_rise/fall` | CLK→Q 的 delay 弧 |
| — | D 相对 CLK 的 **setup/hold** 约束弧 |
| `function : "( A B )"` | `ff (IQ, IQN) { ... }` 寄存器行为描述 |

结构仍是：**library → cell → pin → timing ()**，见 §4.1。

---

## 5. Corner、PVT 与多套 .lib

芯片在不同 **工艺角（Process Corner）× 电压 × 温度** 下，晶体管速度会变。Foundry 会提供多个 corner 的 `.lib`。专题入门见 [48 - PVT 概念入门](../48-pvt-入门.md)。

```
典型命名（各厂略有差异）：
  tt_typical_0p9v_25c      /* Typical-Typical，常温标称 */
  ss_0p81v_125c            /* Slow-Slow，慢角 + 低电压 + 高温 → 最难满足 setup */
  ff_0p99v_m40c            /* Fast-Fast，快角 → 最难满足 hold */
  sf_... / fs_...          /* 混合角 */
```

| 分析类型 | 常用 corner | 原因 |
|----------|-------------|------|
| **Setup 检查** | Slow corner（ss + 高温 + 低 Vdd） | 单元最慢，路径延迟最大 |
| **Hold 检查** | Fast corner（ff + 低温 + 高 Vdd） | 单元最快，hold 最容易违例 |
| **Leakage 评估** | 慢角或典型角 | 漏电与 Vt 相关 |

**OCV / AOCV / POCV / CPPR**：先进工艺会在 `.lib` 标称 delay 上加 **margin** 或 **statistical derating**，模拟同一单元在不同 die 上的 variation。专题见 [49 - OCV 设计原理入门](../49-ocv-入门.md)。Signoff STA 必须和 foundry 要求一致 —— 这是后端进阶面试题。

---

## 6. .lib 在流程里怎么用？

### 6.1 综合（Synthesis）

```
输入：RTL + SDC + .lib（+ 可选 .db）
输出：门级网表 + 初步时序报告
```

综合工具做的事：

1. **映射（mapping）**：`assign y = a & b` → 选 `NAND2_X2` 还是 `NAND2_X4`
2. **优化（optimization）**：在满足 `create_clock` 频率前提下，换单元、换 drive、换 Vt
3. **约束驱动**：setup 违例 → 换快单元 / 插 buffer；面积约束 → 用小 drive

**`.lib` 决定了综合「能选什么、有多快」** —— 没有 lib，综合无法进行。

### 6.2 布局布线（P&R）

P&R **主要用 LEF/GDS**，但在 **ECO、物理感知综合、CTS、post-route opt** 阶段会读 `.lib` 做 **物理感知时序（physical-aware timing）**。

布线完成后，真实 delay 还取决于 **互连线寄生**，这时：

```
Post-route：DEF + SPEF（寄生）+ .lib → STA
```

**Pre-route STA** 用 `.lib` + 估算 wire load；**Post-route STA** 用 `.lib` + **SPEF 里的 RC** —— 后者才是 signoff 依据。

### 6.3 静态时序分析（STA）

```
网表 + SDC + .lib +（可选 SPEF/SDF）→ Setup/Hold 报告
```

PrimeTime 读 `.lib`（或 `.db`）里的 delay table，沿 **timing path** 从 launch flop 的 CLK 到 capture flop 的 D，累加：

```
Required Time - Arrival Time = Slack
```

Slack < 0 → 违例，需要后端修（换单元、改 pipeline、修 clock skew 等）。

### 6.4 .lib 与 .sdf 的区别（易混）

| | `.lib` | `.sdf` |
|---|--------|--------|
| 粒度 | 单元级模板（任意 load/slew 可查） | **实例级** 已标注 delay |
| 谁产生 | Foundry / 库团队 | 综合或 P&R 跑完 STA 后导出 |
| 用途 | 综合、STA 计算 | 仿真 back-annotation、形式验证 |

---

## 7. 和 TS 工程师相关的理解方式

| 你熟悉的 | IC lib |
|----------|--------|
| `package.json` 声明依赖 | `.lib` + `.lef` 是工艺厂给你的「依赖包」 |
| TypeScript 类型 + JSDoc | `pin direction`、`function`、`timing_type` 是单元的「类型系统」 |
| 性能 benchmark 随输入规模变化 | delay 随 slew、load 变化 |
| 多环境配置（dev/staging/prod） | 多 corner `.lib`（tt/ss/ff） |
| Tree-shaking / 最小 bundle | 综合只实例化用到的 cell，但库本身要完整 |

---

## 8. 读 .lib 片段示例（帮助脱敏）

下面是一段**教学用**的简化 Liberty 片段（非真实 foundry 数据）。**真实库头部**（单位、10/90 slew 阈值、50/50 delay 阈值、`nom_process/voltage/temperature`）的逐行解读见 [48 - PVT §7.2.1](../48-pvt-入门.md#721-课件图library-smic13_tt-头部逐行解读)（课件 `smic13_tt` 示例）。

```text title="Liberty (.lib) 示例"
library (demo_ff_0p9v_25c) {
  delay_model : table_lookup;
  nom_process : 1.0;
  nom_voltage : 0.9;
  nom_temperature : 25.0;

  lu_table_template (tpl_7x7) {
    variable_1 : input_net_transition;
    variable_2 : total_output_net_capacitance;
    index_1 ("0.01, 0.02, ...");
    index_2 ("0.001, 0.002, ...");
  }

  cell (INV_X1) {
    area : 0.532;
    pin (A) { direction : input; capacitance : 0.001; }
    pin (Y) {
      direction : output;
      function : "A'";
      timing () {
        related_pin : "A";
        timing_sense : negative_unate;
        cell_rise(tpl_7x7) { values ("0.015, ..."); }
        cell_fall(tpl_7x7) { values ("0.012, ..."); }
      }
    }
  }
}
```

**读法：**

- `negative_unate`：A 上升 → Y 下降（反相器）
- `cell_rise/fall`：查 `tpl_7x7` 那张 7×7 表
- `capacitance : 0.001`：该 pin 的输入电容，用于算上一级 load

---

## 9. 常见问题与坑

| 问题 | 原因 | 处理 |
|------|------|------|
| PT 和 DC 时序不一致 | 用了不同 corner / OCV 设置 / wire load model | 统一 lib、corner、SI 设置 |
| Hold 大量违例 | Fast corner 下路径太短 | 插 delay buffer、修 clock skew |
| 综合 mapped 但 P&R 找不到 cell | `.lib` 和 `.lef` 版本不匹配 | 对齐库 release 号 |
| Latch 意外出现 | RTL 问题，不是 lib 问题 | 修 RTL，综合推断 latch 也会用库里的 latch cell |
| Multi-Vt 用错 | 低 Vt 铺太多 → 漏电超标 | 按 path slack 分级换 Vt |

---

## 10. 面试题精选（含参考答案）

### Q1：.lib 是什么？和 .lef 有什么区别？

**答：** `.lib` 是 Liberty 格式的标准单元**时序、功耗和功能**模型，供综合和 STA 使用。`.lef` 是**物理抽象**，描述单元尺寸、pin 位置和 blockage，供 P&R 使用。两者配套，描述同一套标准单元，分工不同。

---

### Q2：综合为什么必须要 .lib？

**答：** 综合是把 RTL 映射到**具体标准单元**的过程。工具需要知道每个单元的延迟、面积、功耗和功能，才能在 SDC 约束下做 mapping 和 optimization。`.lib` 提供了这些 characterization 数据；没有它，工具无法选型也无法算时序。

---

### Q3：Liberty 里 cell delay 由什么决定？

**答：** 主要由 **input transition time（slew）** 和 **output load capacitance** 决定，通过二维查表（NLDM）或 CCS 电流模型给出。Load 来自下游 pin 电容和互连寄生。

---

### Q4：Setup 和 Hold 分别在哪个 corner 下最难满足？为什么？

**答：** Setup 在 **slow corner**（慢工艺、低电压、高温）最难 —— 单元和连线最慢，数据到达 capture 端容易晚。Hold 在 **fast corner**（快工艺、高电压、低温）最难 —— 数据太快到达，可能在 hold 窗口内被错误采样。

---

### Q5：什么是 drive strength（X1/X2/X4）？

**答：** 同一逻辑功能的不同驱动能力版本。X 越大，能驱动的负载越大、通常 delay 在小负载下差不多但面积和功耗更大。工具和工程师通过换 drive 来修 timing 和 SI。

---

### Q6：NLDM 和 CCS 是什么？

**答：** 都是单元延迟模型。NLDM 用 slew 和 load 查 delay/slew 表，简单高效。CCS 用端口电流波形建模，对先进节点电压跌落、信号完整性更准确，常用于 signoff。

---

### Q7：Pre-route 和 Post-route STA 用的 .lib 一样吗？

**答：** `.lib` 文件本身通常相同，但 **Post-route 会叠加 SPEF 提取的 RC 寄生**，wire delay 更准确。Pre-route 常用 wire load model 估算连线，只能做早期评估，不能作为最终 signoff。

---

### Q8：什么是 Multi-Vt？后端怎么用？

**答：** 工艺提供 HVT/SVT/LVT 等不同阈值电压的库，Trade-off 是速度 vs 漏电。关键路径用 LVT 抢 setup，非关键路径用 HVT 降 leakage。综合和 P&R 的 opt 阶段会自动或按策略 swap cell Vt。

---

### Q9：.lib 里的 leakage 和 SAIF 有什么关系？

**答：** `.lib` 提供单元**漏电和内部开关功耗的系数**；SAIF/VCD 提供**信号翻转率**。两者相乘/加权才能得到动态功耗和总功耗 —— 缺 SAIF 只能看 leakage 或默认 toggle。

---

### Q11：`.lib` 和 Datasheet 是什么关系？

**答：** 描述同一标准单元的两种形式。Datasheet 给人看：逻辑符号、真值表、TpLH/TpHL、输入负载。`.lib` 给 EDA 工具读：用 `function` 描述逻辑，用 `timing ()` + `cell_rise/fall` 二维表描述 delay。STA 只使用 `.lib`。

---

### Q12：`related_pin` 和 `timing_sense` 是什么？

**答：** `related_pin` 指定时序弧的起点（如 A→Z）。`timing_sense` 描述输入跳变与输出跳变方向关系：`positive_unate` 同向（AND/BUF），`negative_unate` 反向（INV）。STA 查 delay 表时要选对弧和方向。

---

## 11. 自测清单

学完本篇，你应该能：

- [ ] 用一句话向非同行解释 `.lib` 是什么
- [ ] 画出 `.lib` / `.lef` / `.gds` / `.def` / `.spef` 在流程中的关系
- [ ] 说明 delay 表的两个 axis（slew、load）
- [ ] 能对照 `.lib` 字段与 Datasheet（TpLH、INPUT LOAD、OUTPUT DRIVE）
- [ ] 能解释 timing arc、`related_pin`、`timing_sense`、`cell_rise`
- [ ] 区分 setup corner 和 hold corner
- [ ] 解释 X1/X2/X4 和 Multi-Vt 的用途
- [ ] 说明综合和 STA 各自如何使用 `.lib`
- [ ] 答出 NLDM vs CCS、.lib vs .sdf 的区别

---

## 12. 延伸学习

| 方向 | 建议 |
|------|------|
| 动手 | 用开源 PDK（如 Sky130）打开真实 `.lib`，grep 一个 `DFF` 看 setup 表 |
| 配合阅读 | 03 - RTL 综合与时序、04 - 后端流程与签核、[21 - STA 输入文件](../21-sta-input-files-入门.md)、[48 - PVT §7.2.1](../48-pvt-入门.md#721-课件图library-smic13_tt-头部逐行解读)、[11 - Cell Delay](../11-cell-delay-and-input-transition.md) |
| 面试刷题 | [07 - 面试基础题](../07-interview-questions.md) Q19 及本文第 10 节 |
| 进阶 | Liberty User Guide（Synopsys）、Foundry IRDS / STA signoff methodology |

---

## 速查卡片

```
.lib     = 时序 + 功耗 + 功能（Liberty）
.lef     = 物理抽象（placement / routing）
Corner   = P × V × T 组合 → 多套 lib
Delay    = f(slew, load) 查表
Setup    → Slow corner
Hold     → Fast corner
Timing Arc = input pin → output pin（related_pin）
cell_rise/fall = TpLH / TpHL 查表
.lib ↔ Datasheet = 机器可读 vs 人类可读（§4.6）
Drive    = X1, X2, X4 … / AN2 vs AN2P
Vt       = HVT / SVT / LVT → 速度 vs 漏电
Signoff  = Post-route STA + SPEF + 正确 corner/OCV
```

---

*笔记版本：v1.0 · 适用于数字 IC 后端转行 Phase 1–2*

# CTS 脚本：CCOpt 建树（两张图）

> 日期：2026-09-05  
> 更新：2026-09-09（增补 `report_clock_timing`；并入 course CTS 实验命令汇总）  
> 来源：截图识别整理（picture-tcl）  
> 阶段：Placement / preCTS 完成之后 → `ccopt_design -cts`  
> 设计：`cortexa7core`  
> 工具：Cadence Innovus / Synopsys PT（latency 报告）

---

## 说明

两张连续截图的命令转录，**只整理命令本身**：

- **图 1**：restore preCTS → 开 CTS cell → `set_ccopt_property` / NDR / `ccopt_design -cts` → skew 报告 → 关 inv dontUse  
- **图 2**：关 gate dontUse → `saveDesign` CTS 存档

---

## 图 1：CCOpt CTS 主体

![CTS CCOpt 脚本 前半](./images/cts-ccopt-script-part1.png)

```tcl
restoreDesign ../save/preCTS.enc.dat cortexa7core

#set cts_buffer_cells  [list CKBD8BWP40P140 CKBD12BWP40P140 CKBD16BWP40P140 ]
set cts_inv_cells          [list CKND8BWP40P140 CKND12BWP40P140 CKND16BWP40P140 ]
set cts_gate_cells         [list CKLNQD8BWP40P140 CKLNQD12BWP40P140 CKLNQD16BWP40P140]

foreach libraryname $cts_inv_cells {
  echo "setDontUse $libraryname false"
  setDontUse $libraryname false
}

foreach libraryname $cts_gate_cells {
  echo "setDontUse $libraryname false"
  setDontUse $libraryname false
}

set_ccopt_property use_inverters true
set_ccopt_property inverter_cells $cts_inv_cells
set_ccopt_property clock_gating_cells $cts_gate_cells

set_ccopt_property target_max_trans 0.12
set_ccopt_property target_skew 0.02
set_ccopt_property max_fanout 24


add_ndr -name cts_w2s2 -width_multiplier {M5:M8 2} -spacing_multiplier {M5:M8 2}
create_route_type -name trunk_rule -non_default_rule cts_w2s2 -top_preferred_layer M8 -bottom_preferred_layer M5
set_ccopt_property route_type trunk_rule -net_type trunk

setNanoRouteMode -routeTopRoutingLayer 9 -routeBottomRoutingLayer 2


create_ccopt_clock_tree_spec -file clock.spec
source clock.spec

ccopt_design -cts

file mkdir ../report/CTS
report_ccopt_skew_groups -summary -file ../report/CTS/skew_group.rpt

foreach libraryname $cts_inv_cells {
  echo "setDontUse $libraryname true"
  setDontUse $libraryname true
}
```

> **转录注记**
> - `#set cts_buffer_cells …` 整行注释保留；本图未启用 buffer 列表。
> - `cts_inv_cells` 的 `[list … ]` 在 `]` 前有空格，照图保留。
> - 图末 `foreach … $cts_inv_cells` 把 inv 的 `setDontUse` 设回 `true`；gate 的恢复在图 2。

---

## 图 2：关 gate dontUse + 存盘

![CTS CCOpt 脚本 后半](./images/cts-ccopt-script-part2.png)

```tcl
}

foreach libraryname $cts_gate_cells {
  echo "setDontUse $libraryname true"
  setDontUse $libraryname true
}

saveDesign ../save/CTS.enc
```

> **转录注记**
> - 图顶首行单独的 `}` 是上一图 `foreach … $cts_inv_cells` 块的结尾在翻页时露出，与图 1 末尾衔接；合并脚本时只保留一份闭合 `}`。

---

## 完整脚本（两图按执行顺序合并）

```tcl
restoreDesign ../save/preCTS.enc.dat cortexa7core

#set cts_buffer_cells  [list CKBD8BWP40P140 CKBD12BWP40P140 CKBD16BWP40P140 ]
set cts_inv_cells          [list CKND8BWP40P140 CKND12BWP40P140 CKND16BWP40P140 ]
set cts_gate_cells         [list CKLNQD8BWP40P140 CKLNQD12BWP40P140 CKLNQD16BWP40P140]

foreach libraryname $cts_inv_cells {
  echo "setDontUse $libraryname false"
  setDontUse $libraryname false
}

foreach libraryname $cts_gate_cells {
  echo "setDontUse $libraryname false"
  setDontUse $libraryname false
}

set_ccopt_property use_inverters true
set_ccopt_property inverter_cells $cts_inv_cells
set_ccopt_property clock_gating_cells $cts_gate_cells

set_ccopt_property target_max_trans 0.12
set_ccopt_property target_skew 0.02
set_ccopt_property max_fanout 24


add_ndr -name cts_w2s2 -width_multiplier {M5:M8 2} -spacing_multiplier {M5:M8 2}
create_route_type -name trunk_rule -non_default_rule cts_w2s2 -top_preferred_layer M8 -bottom_preferred_layer M5
set_ccopt_property route_type trunk_rule -net_type trunk

setNanoRouteMode -routeTopRoutingLayer 9 -routeBottomRoutingLayer 2


create_ccopt_clock_tree_spec -file clock.spec
source clock.spec

ccopt_design -cts

file mkdir ../report/CTS
report_ccopt_skew_groups -summary -file ../report/CTS/skew_group.rpt

foreach libraryname $cts_inv_cells {
  echo "setDontUse $libraryname true"
  setDontUse $libraryname true
}

foreach libraryname $cts_gate_cells {
  echo "setDontUse $libraryname true"
  setDontUse $libraryname true
}

saveDesign ../save/CTS.enc
```

---

## 增补：查库里有哪些时钟 INV —— `dbGet head.libCells.name CKND*`

写 `set cts_inv_cells [list CKND8… CKND12…]` 之前，常先在 Innovus 里查库里实际有哪些 **CKND\*** 时钟反相器：

```tcl
dbGet head.libCells.name CKND*
```

### 解析

| 部分 | 含义 |
|------|------|
| **`dbGet`** | Innovus 数据库查询（也常见小写 `dbget`，同义） |
| **`head`** | 设计顶层对象，挂着当前 session 已读入的库等信息 |
| **`libCells`** | 所有已加载的 **library cell**（单元类型，不是网表里的 instance） |
| **`.name`** | 取这些 lib cell 的名字 |
| **`CKND*`** | 名字过滤：匹配以 `CKND` 开头的单元（`*` 通配） |

**返回什么：** 一串库里真实存在的 cell 名，例如 `CKND8BWP40P140 CKND12BWP40P140 CKND16BWP40P140 …`（以你读入的 lib 为准）。

**和本 CTS 脚本的关系：**

```tcl
# 先查库里有哪些 CKND*
dbGet head.libCells.name CKND*

# 再从中挑驱动强度，填进 CTS 可用列表
set cts_inv_cells [list CKND8BWP40P140 CKND12BWP40P140 CKND16BWP40P140 ]
```

同理可查 buffer / ICG：

```tcl
dbGet head.libCells.name CKBD*    ;# 时钟 buffer（本脚本里 cts_buffer_cells 注释掉的那类）
dbGet head.libCells.name CKLNQD*  ;# 时钟门控（cts_gate_cells）
```

> 若返回为空：多半是 lib 未读入、命名前缀不是 `CKND`（不同 foundry 命名不同），或通配写法需加引号：`dbGet head.libCells.name {CKND*}`。

---

## 增补：`target_max_trans` / `target_skew` 是什么、约束什么

脚本里这两行：

```tcl
set_ccopt_property target_max_trans 0.12
set_ccopt_property target_skew 0.02
```

（本脚本还有 `max_fanout 24`，管单级扇出，与下面两条不同。）

### 1. `set_ccopt_property target_max_trans 0.12`

**作用：** 告诉 CCOpt 建时钟树时，把时钟网上的 **transition（slew，边沿上升/下降时间）** 尽量压到不超过 **0.12 ns（120 ps）**。

| 项 | 说明 |
|----|------|
| **约束对象** | 主要是 **clock path** 上各点的 transition（时钟 buffer/inv/ICG 的输出边沿） |
| **约束量** | **最大允许边沿时间**（越慢 = transition 越大） |
| **性质** | CTS **优化目标（target）**；靠插 buffer、sizing、控 fanout 去逼近 |

**和 SDC 的关系：**

- SDC `set_max_transition`：签核 / DRV 检查的 **硬规则**（超了就是 max_tran 违例）
- `target_max_trans`：建树时要追的目标，通常设得 **不松于**（常略严于）时钟 path 的 SDC max_tran

**为何要设：** 边沿太钝 → 下一级 delay 变差、对 SI 更敏感、max_tran 易爆；时钟树要求边沿干净。

---

### 2. `set_ccopt_property target_skew 0.02`

**作用：** 告诉 CCOpt 建树时，把同一 skew group 内各叶端的 **clock skew** 尽量压到约 **0.02 ns（20 ps）** 以内。

| 项 | 说明 |
|----|------|
| **约束对象** | 同一时钟 / skew group 下，各 **FF/ICG 时钟脚** 之间的到达时间差 |
| **约束量** | **目标最大 skew**（最晚叶 − 最早叶 ≈ 目标上限） |
| **性质** | CTS **优化目标**，不是 SDC 的 period；靠平衡树、调级数/驱动去逼近 |

**和 uncertainty / useful skew：**

- `target_skew`：希望树本身长得 **尽量齐**
- `set_clock_uncertainty`：STA 额外扣的 margin，和「树实际 skew」不是同一旋钮
- 若开 **useful skew**，工具可能故意留一点 skew 修 setup/hold，实际 skew 未必处处压到 20 ps

**设太紧会怎样：** `0.02` 很紧 → 树更深、buffer 更多、面积/功耗/拥塞上升；太松 → skew 大，setup/hold 更难收。按工艺、时钟周期和项目经验定，不是越小越好。

---

### 三条对照（本脚本）

```tcl
set_ccopt_property target_max_trans 0.12  ;# 边沿别钝（slew）
set_ccopt_property target_skew 0.02       ;# 叶端到达别差太多（skew）
set_ccopt_property max_fanout 24           ;# 单级扇出上限
```

| 属性 | 管什么 |
|------|--------|
| `target_max_trans` | 时钟边沿 **transition** |
| `target_skew` | 叶端 **skew** |
| `max_fanout` | 单级 **扇出** |

---

## 增补：`insertion_delay` vs `target_insertion_delay`

两者都和 **insertion delay（时钟插入延迟 / latency：根 → 叶走了多久）** 有关，但 **作用范围和语义不同**，不要当成同一条命令。

先分清「insertion delay」本身（和 transition 别混，见 [面试 · Target Insertion Delay ≠ Max Transition](../../面试汇总/16-cts-insertion-delay-vs-transition.md)）：

```
时钟根 ●───buf───buf───buf───● FF/Macro CLK
      └──────── 累计延迟 ────────┘
              = insertion delay（latency）
```

---

### 1. `set_ccopt_property target_insertion_delay <value>`

**作用：** 给 **整棵时钟树（或某个 clock tree / skew group）** 设一个 **目标 latency**——希望根到叶大致多深、延迟大约多少。

| 项 | 说明 |
|----|------|
| **范围** | **全局 / 按 clock tree**（建树深度目标） |
| **约束什么** | 目标 **insertion delay 量级**（树建多深） |
| **性质** | CTS **优化目标（target）**，与 `target_skew`、`target_max_trans` 并列的旋钮之一 |

```tcl
# 示例：希望树的插入延迟目标约 0.5 ns（数值按项目定）
set_ccopt_property target_insertion_delay 0.5
```

**实务意义：**

- PreCTS 常用 `set_clock_latency` 估一个 latency；CTS 的 `target_insertion_delay` 宜与之 **同量级**，切 propagated 后 timing 才不易整体漂移。
- 设太小 → 树偏浅、难带负载 / skew 难收；设太大 → 级数过多、功耗面积上升。

---

### 2. `set_ccopt_property insertion_delay <value> -pin <pin>`

**作用：** 给 **某一个 sink pin**（常见是 Macro/RAM 的 CLK）挂 **insertion_delay 属性**，引导 CCOpt **平衡到该脚时怎么对齐**，而不是给整棵树定深度目标。

| 项 | 说明 |
|----|------|
| **范围** | **单个 pin**（几乎总带 `-pin`） |
| **约束什么** | 该脚在平衡时的 **latency 补偿 / 对齐方式** |
| **性质** | **按脚属性**；常和 `sink_type stop` 一起用 |

### 实操例（cortexa7core）：正数 = 对该脚做短 tree 100 ps

```tcl
innovus 37> set_ccopt_property insertion_delay 0.1 -pin u_ca7caches_tlb_rams/u_idata_bank0_h/CLK
```

| 部分 | 含义 |
|------|------|
| `insertion_delay 0.1` | **+0.1 ns = +100 ps** |
| `-pin …/u_idata_bank0_h/CLK` | 只作用于该 Memory 的 CLK 脚 |
| **正数效果** | 平衡时相对其它 sink，希望到该脚的树 **做短约 100 ps**（少插一段 / 更早到） |

课件口径（与本例一致）：

| 取值 | 平衡时大致效果 |
|------|----------------|
| **正数**（如 `0.1`） | **做短 tree ~100 ps**（更早到 / 少做一段） |
| **负数**（如 `-0.1`） | **做长 tree ~100 ps**（更晚到 / 多做一段） |

课件里另一例（DTMF RAM）写法相同，只是 pin 路径不同：

```tcl
set_ccopt_property sink_type stop \
  -pin DTMF_INST/RAM_256x16_TEST_INST/RAM_256x16_INST/CLK

set_ccopt_property insertion_delay 0.1 \
  -pin DTMF_INST/RAM_256x16_TEST_INST/RAM_256x16_INST/CLK

get_ccopt_property insertion_delay \
  -pin DTMF_INST/RAM_256x16_TEST_INST/RAM_256x16_INST/CLK
```

用途举例：Macro 内部从 CLK pin 到真正触发点还有一段延迟、或某 sink latency 偏长要对该脚 **做短** 来对齐。

---

### 对照一览

| | **`target_insertion_delay`** | **`insertion_delay`（多带 `-pin`）** |
|--|------------------------------|--------------------------------------|
| **一句话** | 整棵树要建多深（目标 latency） | 某一个脚怎么参与平衡 / 对齐 |
| **典型对象** | clock tree 全局 | Macro CLK、特殊 sink |
| **常一起出现** | `target_skew` / `target_max_trans` | `sink_type stop` |
| **回答的问题** | 「树的平均/目标插入延迟多少？」 | 「这个脚相对别人早到还是晚到多少？」 |

```tcl
# 全局：树的深度目标
set_ccopt_property target_insertion_delay 0.5

# 按脚：某个 Macro CLK 的平衡补偿
set_ccopt_property insertion_delay 0.1 -pin <macro>/CLK
```

> 本 CTS 主脚本（`cts-command.md` 图 1）**没有写**这两条；做 Memory / 特殊 sink 引导或要对齐 preCTS latency 假设时再加。细则见下文「课程实验命令」与 [cts-task §7](./cts-task.md)。

---

## 增补：`ccopt_design` 里做哪些事情

脚本核心一行：

```tcl
ccopt_design -cts
```

`-cts`：本次主要做 **时钟树综合**（建树）；完整 CCOpt 还可能顺带做更多 concurrent opt，以版本/选项为准。

内部大致按下面四步推进（课件口径）：

```
1. Clustering
        ↓
2. Clock Balance
        ↓
3. Clock Routing
        ↓
4. Post Conditioning
```

| 步骤 | 英文 | 做什么 |
|------|------|--------|
| **1. Clustering** | clustering | 按位置 / 负载把 sink（FF、ICG、Macro CLK 等）**分簇**；决定树的拓扑骨架、每簇由哪一级驱动 |
| **2. Clock Balance** | clock balance | 按 `target_skew` / `target_insertion_delay` / `insertion_delay` 等，**插 buffer/inv、调级数与驱动**，把各簇 latency 拉齐（平衡 skew） |
| **3. Clock Routing** | clock routing | 给时钟网 **实际布线**；trunk 等走已设的 NDR / `route_type`（如 M5–M8 的 `cts_w2s2`） |
| **4. Post Conditioning** | post conditioning | 建树+布线后的 **收尾微调**：修 residual skew、transition/DRV、局部 sizing / 插删 buffer 等，让结果更干净 |

和前面配置的对应关系（直觉）：

| 前面设的 | 主要影响哪一步 |
|----------|----------------|
| `inverter_cells` / `clock_gating_cells` / `max_fanout` | Clustering / Balance 用什么 cell、扇出多大 |
| `target_skew` / `target_insertion_delay` / 按脚 `insertion_delay` | **Clock Balance** 往什么目标收 |
| `target_max_trans` | Balance + Post Conditioning 管边沿 |
| `add_ndr` + `route_type` + `-net_type trunk` | **Clock Routing** 主干怎么走 |

一句话：

> **`ccopt_design -cts` ≈ 分簇 → 平衡建树 → 时钟布线 → 事后微调；前面的 `set_ccopt_property` / NDR 是给这四步定目标与规则。**

### 说法评判：「clock net 真实 routing 是在 CTS 阶段做的」

**结论：基本正确**（Innovus CCOpt / `ccopt_design -cts` 课件口径）。

| 判断 | 说明 |
|------|------|
| **对的地方** | PreCTS 时钟还是 **ideal**；真正给 **clock net** 做物理走线，主要落在 CTS 里第 **3 步 Clock Routing**（按 NDR / trunk 规则布），不是等到后面信号 **Route** 阶段才首次布时钟 |
| **要对齐的边界** | 说的是 **时钟网**，不是 data path；后面 NanoRoute 以信号线为主，时钟线多已存在，一般 **protect / 少动** |
| **例外 / 补充** | ECO 改时钟、`ecoRoute`、或个别 flow 选项可能导致时钟线再修；那是增量，不否定「主路由在 CTS」 |

对照：

```
PreCTS：时钟 ideal（无真实 clock 布线）
   ↓
CTS（ccopt_design）：Clock Routing → clock net 真实走线（含 NDR）
   ↓
Route：主要布信号网；clock 通常已布好
```

一句话可背：

> **Clock net 的真实 routing 主要在 CTS 做；信号网的 routing 在 Route 做。**

相关：[CTS 任务](./cts-task.md)、[`dtmf.ccopt` 引导 vs 执行](../2026_08_08/dtmf-ccopt-cts.md)

---

## 增补：时钟 NDR —— `add_ndr` / `create_route_type` / trunk

脚本里这三行是一套的：先定义 **NDR（Non-Default Rule）**，再做成 **route type**，最后挂到 CCOpt 的 **trunk（时钟主干）** 上。

```tcl
add_ndr -name cts_w2s2 -width_multiplier {M5:M8 2} -spacing_multiplier {M5:M8 2}
create_route_type -name trunk_rule -non_default_rule cts_w2s2 -top_preferred_layer M8 -bottom_preferred_layer M5
set_ccopt_property route_type trunk_rule -net_type trunk
```

### 1. `add_ndr -name cts_w2s2 …`

**作用：** 新建一条 **非默认布线规则**，专门给时钟（尤其是主干）用——线更宽、间距更大，抗干扰、电流能力更好。

| 部分 | 含义 |
|------|------|
| `-name cts_w2s2` | 规则名；`w2s2` = **width×2、spacing×2**（相对默认） |
| `-width_multiplier {M5:M8 2}` | 在 **M5～M8** 上线宽按默认的 **2 倍** |
| `-spacing_multiplier {M5:M8 2}` | 在 **M5～M8** 上间距按默认的 **2 倍** |

**为什么是 M5～M8（高层段）：**

- 时钟 **trunk（主干）** 通常走 **偏高层**，长距离、电流大；
- 高层金属一般更厚/可更宽 → **电阻更小**，利于 latency、IR、EM；
- 低层留给 std cell pin escape、密集信号；主干用 M5–M8 + 加宽加间距，是常见 CTS 做法。

> 和「高层走线好处」一致：长主干低阻，见 [面试 · 高层走线](../../面试汇总/21-high-layer-routing-pros-cons.md)。具体层号以工艺 metal stack 与项目规范为准。

### 2. `create_route_type -name trunk_rule …`

**作用：** 把上面的 NDR 包成一个 **布线类型**，并限定优先走哪几层。

| 部分 | 含义 |
|------|------|
| `-name trunk_rule` | 路由类型名 |
| `-non_default_rule cts_w2s2` | 使用刚建的 NDR |
| `-top_preferred_layer M8` | 优先上层到 **M8** |
| `-bottom_preferred_layer M5` | 优先下层到 **M5** → 主干优先落在 **M5～M8** |

### 3. `set_ccopt_property route_type trunk_rule -net_type trunk`

**作用：** 告诉 CCOpt：凡是 **trunk 类时钟网**，布线时用 `trunk_rule`（即 M5–M8 上的 w2s2 NDR）。

| 部分 | 含义 |
|------|------|
| `route_type trunk_rule` | 选用该路由类型 |
| `-net_type trunk` | 只作用于 **trunk（主干）**；leaf 等其它类型可另设规则 |

### 三行合在一起

```
add_ndr cts_w2s2（M5–M8：2×宽、2×间距）
        ↓
create_route_type trunk_rule（优先 M5–M8 + 挂上该 NDR）
        ↓
set_ccopt_property … -net_type trunk（时钟主干按此规则走）
```

一句话：

> **给 clock trunk 设 NDR：在 M5–M8 高层主干上加宽加间距，电阻更小、抗串扰更好；再通过 `route_type` 绑到 CCOpt 的 trunk。**

相关概念：[NDR 与时钟树综合](../2026_07_13/ndr-in-cts.md)

---

## 增补：`report_clock_timing -type latency`（到 sink 的 latency / 路径）

CTS / postCTS / PT 里常盯 **某一个 sink 的时钟脚**，看时钟从源到该点走了多久、路径上有哪些级。`cortexa7core` 实操例：

```tcl
report_clock_timing -to u_cortexa7noram/u_ca7tlb/u_tlb_pagewalk_pagewalk_raw_data_reg_49_/CP -type latency

report_clock_timing -to u_cortexa7noram/u_ca7tlb/u_tlb_pagewalk_pagewalk_raw_data_reg_49_/CP -type latency -verbose
```

报告头里常见：

```
# Design:          cortexa7core
# Command:         report_clock_timing -to …/CP -type latency
Clock: CLKIN
```

### 一句话

> 两条都是分析 **时钟到指定 sink（`…/CP`）的 latency**；加 **`-verbose`** 会把沿途路径（buffer/inv、分段 delay）打得更细，便于看树深、绕路、哪一级偏慢。

### 命令拆解

| 部分 | 含义 |
|------|------|
| `report_clock_timing` | 报告时钟网络时序（latency / skew 等），常见于 **PT / DC**；Innovus 侧也有同类查看手段，口径以当前工具为准 |
| `-to …/CP` | **终点** = 该寄存器的 **时钟脚**（sink）。本例：`u_tlb_pagewalk_…_reg_49_/CP` |
| `-type latency` | 只看 **latency（插入延迟）**：源 → 该 sink 走了多久 |
| `-verbose`（第二条） | **详细模式**：除汇总值外，展开路径上的 cell/net、各级 delay，方便做路径分析 |

### 两条怎么配合用

| 命令 | 适合 |
|------|------|
| **不加 `-verbose`** | 先看该 sink 的 latency 数值、属于哪个 clock（如 `CLKIN`）是否异常 |
| **加 `-verbose`** | latency 偏大/偏怪时，下钻 **路径情况**：级数、哪段 delay 大、是否绕远 |

```
report_clock_timing … -type latency
        ↓ 发现该 sink latency 异常
report_clock_timing … -type latency -verbose
        ↓ 看路径上 buffer/inv 与分段 delay
决定：做短/做长该枝、sizing、insertion_delay、useful skew …
```

### 和 CTS 概念的关系

```
时钟根 / create_clock
        ↓
时钟树（buffer / inv / 互连）
        ↓
sink：…_reg_49_/CP     ← -to 指这里
        └── 累计时间 = latency（insertion delay）
```

- 用来核对 CTS 后某叶端是否符合预期、对比多点算 skew、排查 useful skew / `insertion_delay` 改树前后差异。
- 独立命令页（含 `-type` 其它取值）：[report_clock_timing -type latency](../../命令集合/report-clock-timing-latency.md)
- 改 latency 手段：[insertion_delay](#增补insertion_delay-vs-target_insertion_delay)、[Useful Skew](../setup_opt/useful-skew-setup.md)

---

## 增补：课程实验命令汇总（自 `2026_08_08/course` CTS）

概念与截图解读已并入 [cts-task.md §7](./cts-task.md)；此处只收命令与拆解。

### 1. Buf/Inv 白名单 + 建树

```tcl
source dtmf.ccopt

set_ccopt_property buffer_cells   {CLKBUFX2 CLKBUFX2B CLKBUFX3 CLKBUFX4 ...}
set_ccopt_property inverter_cells {CLKINVX2 CLKINVX3 CLKINVX4 ...}

create_ccopt_clock_tree_spec -file clock.spec
ccopt_design -cts
optDesign -postCTS
```

| 命令 | 作用 |
|------|------|
| `source dtmf.ccopt` | 加载 CCOpt 配置 |
| `buffer_cells` / `inverter_cells` | CTS **只用**这些时钟单元 |
| `create_ccopt_clock_tree_spec -file clock.spec` | 生成建树规格（见下） |
| `ccopt_design -cts` | 执行 CTS |
| `optDesign -postCTS` | Post-CTS 时序 opt |

cortexa7 主脚本里常用 `CKND*` + `dbGet` 开 dontUse，见本文图 1；DTMF lab 用 `CLKBUF*`/`CLKINV*` 白名单，语义相同。

### 2. Macro：`sink_type` / `insertion_delay` / `get`

```tcl
set_ccopt_property sink_type stop \
  -pin DTMF_INST/RAM_256x16_TEST_INST/RAM_256x16_INST/CLK

set_ccopt_property insertion_delay 0.1 \
  -pin DTMF_INST/RAM_256x16_TEST_INST/RAM_256x16_INST/CLK

get_ccopt_property insertion_delay \
  -pin DTMF_INST/RAM_256x16_TEST_INST/RAM_256x16_INST/CLK
```

| 命令 | 作用 |
|------|------|
| `sink_type stop` | RAM CLK = 树终点 |
| `insertion_delay ±x` | **正数做短、负数做长**（课件口径） |
| `get_ccopt_property insertion_delay` | 查询 |

更完整对照见上文 [insertion_delay vs target_insertion_delay](#增补insertion_delay-vs-target_insertion_delay)。

### 3. `create_ccopt_clock_tree_spec`

```tcl
create_ccopt_clock_tree_spec -file clock.spec
```

| 部分 | 含义 |
|------|------|
| `create_ccopt_clock_tree_spec` | 按 SDC + 已设 ccopt 属性生成规格 |
| `-file clock.spec` | 写出文件，可复查再 `ccopt_design` |

截图写成 `##create_…` 时整行是注释，不执行。

### 4. CTS 后结构报告

```tcl
# 做完 CTS 建议必做
report_ccopt_clock_tree_structure \
  -show_sinks \
  -expand_generated_clock_trees independently_and_inline \
  -expand_below_logic \
  -file clock_tree.rpt
```

独立页：[report-ccopt-clock-tree-structure.md](../../命令集合/report-ccopt-clock-tree-structure.md)。rpt 里 `Total FF: 1` = 点对点树，硬 balance 意义不大。

### 5. `target_skew` 查询 / 收紧

```tcl
get_ccopt_property target_skew
set_ccopt_property target_skew 0.05    ;# 例：目标约 50 ps
```

主脚本常用 `0.02`（20 ps），见上文 [target_skew](#增补target_max_trans--target_skew-是什么约束什么)。

### 6. Post-CTS 排查相关（非单条 Tcl）

| 动作 | 说明 |
|------|------|
| log 搜 **`DAG`** | 看 skew group、insertion min/max |
| Timing Analysis → Post-CTS Hold | 出 hold path 报告 |
| `report_clock_timing -to <pin>/CP -type latency [-verbose]` | 到 sink 的 latency / 路径，见上文增补节 |

### 推荐顺序（实验）

```
source *.ccopt / set buffer·inv / sink·insertion_delay
        ↓
create_ccopt_clock_tree_spec -file clock.spec
        ↓
ccopt_design -cts
        ↓
report_ccopt_clock_tree_structure … -file clock_tree.rpt
get/set target_skew；log 搜 DAG；optDesign -postCTS
        ↓
report_clock_timing … -type latency [-verbose]
```

---

## 相关笔记

- [CTS 任务](./cts-task.md)
- [CTS 概念：Skew Group](./basic.md)
- [`dtmf.ccopt` 引导 vs `ccopt_design`](../2026_08_08/dtmf-ccopt-cts.md)
- [NDR 与时钟树综合](../2026_07_13/ndr-in-cts.md)
- [Course 原文](../2026_08_08/course.md)（CTS 已并入 [cts-task §7](./cts-task.md)）
- [CTS 任务（含课程实验）](./cts-task.md)
- [面试 · Target Insertion Delay ≠ Max Transition](../../面试汇总/16-cts-insertion-delay-vs-transition.md)
- [面试 · 高层走线的好处和缺点](../../面试汇总/21-high-layer-routing-pros-cons.md)
- [PostCTS 脚本](../../命令集合/postcts-command.md) —— CTS 存档之后的 setup/hold 优化
- [Floorplan 前 setDontUse](../floorplan/setDontUse-before-floorplan.md) —— 同类 `dbget head.libCells.name` 用法
- [面试 · Slew](../../面试汇总/20-slew-meaning-and-stages.md)
- [Clock Debug：最远 Sink / Worst ID](../../命令集合/innovus-clock-debug-farthest-worst-id.md)
- [report_ccopt_clock_tree_structure](../../命令集合/report-ccopt-clock-tree-structure.md)
- [report_clock_timing_latency](../../命令集合/report-clock-timing-latency.md)

# 数字芯片后端做 CTS（时钟树综合）时会做哪些事情

> 日期：2026-08-24 · 更新：2026-09-09（并入 `2026_08_08/course.md` CTS 实验：Buf/Inv、Macro sink、spec、Latency 图、Post-CTS hold）
> 来源：学习问答整理 + 课程笔记整理

---

## 问题 / 说法

> 数字芯片后端做时钟树综合（CTS，Clock Tree Synthesis）的时候，会做哪些事情？

---

> 自己的话： 从时钟起点出发长一颗 clock inverter的Tree，满足这颗tree的 skew/latency 越小越好

## 解答

**一句话概括：** CTS = 从时钟源（clock root）出发，插入时钟 **buffer / inverter**，把时钟信号逐级送到所有时序单元的 clock pin，形成一棵满足 **skew / latency / transition / load / DRC** 要求的树，同时用这棵树去优化 setup / hold 时序。

### 为什么要做 CTS

- 时钟是芯片里 **频率最高、扇出最大、负载最重、走线最长** 的信号，靠一根线直接连到所有寄存器 clock pin 根本不现实。
- CTS 之前，时钟按 **ideal（理想）** 处理（零延迟、无 skew）；CTS 之后变成 **propagated（真实延迟）**，时序才接近签核口径。
- CTS 的效果直接决定芯片最高工作频率：skew 大 → 周期浪费 → 主频上不去。

### 时钟树的目标（CTS 追求的指标）

| 指标 | 含义 | CTS 里怎么控制 |
|------|------|----------------|
| **Skew（偏斜）** | 同一时钟域不同 sink 之间 clock 到达时间差 | 平衡各分支延迟，越小越好（local skew 是关键） |
| **Latency（延迟）** | 时钟从源到 sink 的总延迟（source + network latency） | 控制树的级数（level / depth），满足约束 |
| **Transition / Slew** | 时钟边沿陡峭程度 | 控制每级扇出和线长，避免边沿过缓 |
| **Load / DRV** | max_fanout / max_cap / max_tran 违规 | 插 buffer、sizing、调整拓扑 |
| **DRC** | 时钟走线物理规则 | 用 NDR（加宽/加间距）布时钟线 |

---

## CTS 阶段具体做的事情

```
Pre-CTS 准备（约束 / 例外 / 单元 / sink 识别）
        ↓
构建时钟树（build clock tree：逐级插 buffer/inverter）
        ↓
Post-CTS 优化（skew / useful skew / DRV / hold）
        ↓
时钟树布线（NDR 优先布线、屏蔽抗串扰）
        ↓
CTS 后验证（STA / 报告 / 覆盖率 / DRC / 功耗 IR drop）
```

---

### 1. Pre-CTS：准备与检查

#### 1.1 时序约束（SDC）完整

```tcl
create_clock -period 10 -name CLK [get_ports clk]      # 定义主时钟
create_generated_clock -name CLK_DIV ...                # 分频/倍频产生的时钟
set_clock_uncertainty -setup 0.180 [get_clocks CLK]     # setup/hold 余量
set_clock_latency / set_clock_transition                # 理想阶段时钟假设
```

- **create_clock / create_generated_clock**：时钟根和派生时钟必须先定义，CTS 才知道树的 root 在哪。
- **set_clock_uncertainty**：预留给 skew + jitter 的 margin。**PreCTS 时钟树还没建，这笔 margin 开得大；CTS 后一般会换成按实测 skew 的较小值。**
- **set_clock_latency / set_clock_transition**：ideal 阶段用来模拟时钟的假设值，CTS 后由真实网络替代。

#### 1.2 时钟树例外（Clock Tree Exceptions）

CTS 不是所有时钟路径都要插 buffer 建树，有些要「停」下来：

```tcl
set_clock_tree_exceptions -dont_touch_pin <pins>     # 某些 pin 不插 buffer
set_clock_tree_exceptions -stop_pin <pins>           # 树到此为止（如宏的 clock pin）
set_clock_tree_exceptions -max_skew -min_skew <net>  # 指定 skew 要求
set_clock_tree_exceptions -max_delay -min_delay <net>
set_clock_tree_exceptions -float_pin <pins>          # 浮空引脚
```

| 例外 | 用途 |
|------|------|
| `-dont_touch_pin` | 已有时钟结构（如 IP 内部）不要再插 buffer |
| `-stop_pin` | sink 识别为终点，不继续往下建树 |
| `-max_skew / -min_skew` | 对特定时钟网络单独收紧 skew |
| `-float_pin` | 允许某些 pin 延迟浮动 |

#### 1.3 NDR / 特殊布线规则

时钟走线负载重、抗干扰要求高，通常给时钟网络单独设 **NDR（Non-Default Rules）**：

```tcl
create_ndr -name CLOCK_NDR -width {double} -spacing {double}
set_clock_tree_options -ndr CLOCK_NDR
```

- **加宽线** → 降低电阻，减少延迟。
- **加大间距** → 减小耦合电容，抗串扰（SI）。
- 相关：[NDR 与时钟树综合](../2026_07_13/ndr-in-cts.md)

#### 1.4 选择时钟树单元（Clock Cells）

CTS 用专门的时钟单元，而不是普通 buffer：

| 单元类型 | 特点 |
|----------|------|
| **CLKBUF**（时钟 buffer） | 高驱动、低延迟、上升/下降对称，专为时钟设计 |
| **CLKINV**（时钟反相器） | 通常配成反相器对使用（树里一正一反抵消 phase） |
| 普通 BUF / INV | 驱动弱、delay 不对称，时钟树里尽量避免 |

> CTS 单元库里一般会提供多级驱动强度（×1 / ×2 / ×4 …），工具按负载逐级选。

#### 1.5 识别 sink（时钟终点）

sink = 时钟真正要送到的点，CTS 只在这些点之间建树：

- 触发器的 **clock pin**（如 `CK` / `CP`）
- 宏单元（memory 等）的 **clock pin**
- **ICG（Integrated Clock Gating）** 的 clock pin —— 门控时钟树的关键节点
- 相关：[ICG 时钟门控](../2026_07_13/icg-clock-gating.md)

#### 1.6 MMMC 下做 CTS

多 mode / 多 corner（MMMC）下，CTS 要在所有关心的 mode / corner 下都满足 skew 与 transition，不能只在某个角好。

---

### 2. 构建时钟树（Build Clock Tree）

这是 CTS 的「核心动作」：工具从 clock root 出发，评估所有 sink 的位置与距离，逐级插入 buffer / inverter，形成**平衡的树状拓扑**。

```
clock root（PLL / 端口）
    │
  BUFFER ─────────────┬─────────────
    │                 │             │
  BUFFER─┬─BUFFER     BUFFER─┬─BUFFER   …
    │    │    │        │    │    │
 FF CK FF CK FF CK   FF CK FF CK FF CK
```

#### 2.1 做什么

| 动作 | 说明 |
|------|------|
| **逐级插 buffer** | 从 root 到 sink 之间按分支插入缓冲，降低每级负载 |
| **平衡分支延迟** | 让各分支延迟尽量相等 → 控制 skew |
| **控制树级数** | level 太少负载大、transition 差；太多延迟长、功耗高 |
| **识别共用路径** | 多时钟共用的主干段尽量复用，减少冗余 |

#### 2.2 处理的时钟拓扑

| 拓扑 | 说明 |
|------|------|
| **单时钟** | 一个时钟域，最简单的平衡树 |
| **多时钟 / 多域** | 不同时钟域各自建树，共享路径尽量复用 |
| **Generated clock** | 分频/倍频时钟，root 在分频器输出 |
| **Gated clock（ICG）** | 门控时钟，ICG 的 clock pin 是树的分支点 |
| **Useful skew** | 允许/主动制造 skew 来修时序（见下） |

#### 2.3 常见算法（了解）

- **H-Tree**：理想化的对称结构，面积大，实际不常用。
- **Balanced skew / DME 类算法**：工具主流做法，在 sink 集合上构造延迟平衡的树。
- **Clock mesh**：高端设计用网格结构，skew 极小而功耗高。

---

### 3. Post-CTS 优化（CTS 后时序修复）

建完树之后，时序会真实化，这时要针对出现的问题做优化：

#### 3.1 Skew 优化

- 目标：把 **local skew**（相邻寄存器间）压到约束内。
- 手段：调整分支 buffer 位置、sizing、补 buffer 拉平延迟。

#### 3.2 Useful Skew（有用偏斜）

不是所有 skew 都是坏事。**Capture clock 晚到** 可以给 setup 留更多时间；**早到** 可以救 hold：

```
setup 紧张：让 capture 时钟相对晚到 → 等于偷时间（time borrowing 的思想）
hold 紧张：让 capture 时钟相对早到 → 数据有更多稳定时间
```

> 工具通过 **`set_clock_tree_exceptions -max_skew / -target_skew`** 或 CCOpt 的 useful skew 模式来做，属于「主动设计 skew 修时序」。

#### 3.3 DRV 修复

CTS 后最容易爆出 DRV 违规：

| 违规 | 修复手段 |
|------|----------|
| max_transition | 插入 buffer 分担负载、sizing |
| max_cap / max_fanout | 加 buffer 分层、重新分配扇出 |
| 线长过长 | 就近摆放 buffer 缩短互连 |

#### 3.4 Hold 修复

CTS 后 clock path 真实化了，**hold 违例经常在这时冒出来**（时钟太晚到 capture）。修复思路：

- **插 delay buffer**（hold buffer）在数据路径上补延迟。
- 用 **useful skew** 让 capture 时钟更早。
- 部分流程在 CTS 阶段就预留 hold 余量，Post-CTS 才做精细修。

> 经验：CTS 后 **hold 是重点** —— 时钟树延迟一旦变真实，hold 余量会被吃掉；setup 问题通常在 CTS 前已收敛，Post-CTS 主要是压 skew 与修 hold / DRV。

##### 3.4.1 实战：做完 CTS 一查 hold 比较大，先找原因

hold 检查的公式：

```
T_launch(clock) + T_data(min) ≥ T_capture(clock) + T_hold
→ T_capture − T_launch（skew）越大、T_data 越小，hold 越危险
```

常见原因排查清单：

| 可能原因 | 机理 | 怎么排查 |
|----------|------|----------|
| ① **data path 太短** | 数据从 launch Q 到 capture D 只有一两级逻辑，旧数据"冲"到 capture 沿之前 | 看违例 path 的 data path delay 是否普遍很短（如 reg2reg 直连 / 打一拍） |
| ② **clock skew 大（Capture >> Launch）** | capture 时钟比 launch 晚很多 → capture 沿"等得久"、新数据先到，hold 冒险 | `report_clock_timing` 对比违例两端 sink 的 latency / arrival，看违例是否集中在慢分支上 |
| ③ 公共路径太短（补充） | launch / capture 时钟几乎不共用树干，CPPR/CRPR 能去除的悲观量有限，OCV derate 全额计入 | `report_timing` 展开 clock path，看 common point 之后两端的差 |
| ④ 树不平衡 / useful skew 没用上（补充） | 各分支 latency 差大，建树时没做 skew 平衡或 useful skew 优化 | `report_ccopt_clock_tree_structure` 看长枝 / 点对点树 |

> ①② 是两大主因：**数据太快 + 时钟不等长**，两者一叠加就是大 hold。（③④ 为补充，图笔记原文到 ② 截止）

##### 3.4.2 实战：200ps 经验线 —— 大 hold 不让工具硬修

核心经验（以 **200ps（0.2ns）** 为界）：

| hold 违例量 | 处理方式 |
|-----------|----------|
| **≤ 200ps** | 交给工具直接修：`optDesign -postCTS -hold` 硬插 hold buffer（配合 `-holdFixingCells` 限定只用小驱动 buf，如 BUFFD1/D2） |
| **> 200ps** | **不让工具硬插 hold buf**，改用：① **重新长树**（重跑 CTS，收紧 skew / 开 useful skew，治本）② **ECO 方式**（定点修：时钟侧做 useful skew ECO，数据路径 sizing / 换慢单元垫延迟） |

为什么 >200ps 不让工具硬修（硬插不合理之处）：

- **治标不治本**：大违例的根源是 skew / 树结构问题，插 buf 只是给数据垫延迟，树不平衡还在那里。
- **代价爆炸**：垫 200ps+ 要插一串 buffer → 面积 / 功耗 / DRV / congestion 全面恶化，还可能把 setup 或 DRV 反向修坏。
- **白修风险**：postCTS 插的 hold buf 到 route 阶段容易被重排 / 拆掉，等于白干。

**对比记忆：setup 大 vs hold 大，为什么待遇不同**

| | setup 比较大 | hold 比较大（>200ps） |
|--|-------------|----------------------|
| 处理 | **直接让工具修**：`optDesign -postCTS -setup` | **不让工具硬插** hold buf，重新长树 / ECO |
| 原因 | setup 修复手段（sizing、搬 cell、加驱动、逻辑重构）都是"正向"优化，工具擅长且收敛快 —— postCTS setup 优化本来就是 `optDesign` 的主业 | hold 硬插 buf 是"垫延迟"的笨办法，大违例下代价爆炸、治标不治本 |

工具侧的对应写法（完整拆解见命令集合 · [PostCTS 脚本](../../命令集合/postcts-command.md)）：

```tcl
setOptMode -holdSlackFixingThreshold -0.20 ...   # 200ps 这条经验线：圈定交给工具硬修的范围
setOptMode -holdFixingCells $hold_fix_list ...   # 只允许用白名单里的小驱动 buffer 修 hold
```

#### 3.5 Latency 与功耗优化

- **Latency**：控制树深，避免时钟太慢。
- **功耗**：时钟网络翻转最频繁、功耗占比大。**降功耗** 手段包括门控（ICG 已经省了）、减少树级数、用低功耗时钟单元。

---

### 4. 时钟树布线（CTS Routing）

树结构定好（逻辑上插好 buffer）后，实际把时钟线布出来：

| 事情 | 说明 |
|------|------|
| **优先布线** | 时钟 net 在信号布线前先布，占最好的走线资源 |
| **走高层金属** | 高金属层电阻低、线距宽，延迟小 |
| **遵守 NDR** | 加宽、加间距的时钟线 |
| **屏蔽（Shielding）** | 对关键/敏感时钟段两侧加地线屏蔽，抗串扰 |
| **减少绕行 / via** | 少跨层，减少延迟与可靠性问题 |

---

### 5. CTS 后验证与检查

#### 5.1 时序分析（STA）

```tcl
timeDesign -postCTS      # Innovus：CTS 后时序分析
report_timing -path_type full_clock_expanded -max_paths 50
```

看 setup / hold 是否满足，重点对比 CTS 前后 slack 变化。

#### 5.2 时钟树报告

```tcl
report_clock_tree -detail -nosubckt        # 树结构、每级 cell、延迟
report_clock_skew [all_clocks]             # skew 汇总
report_clock_timing -type skew -macro      # 各 sink 延迟与 skew
report_clock_gating_check                  # 门控时钟检查
```

| 报告 | 看什么 |
|------|--------|
| `report_clock_tree` | 树级数、每个分支用的 cell、延迟分配 |
| `report_clock_skew` | local / global skew 是否在约束内 |
| `report_clock_timing` | 每个 sink 的 arrival 时间与 skew |
| `report_clock_gating_check` | ICG 门控信号与时钟的建立/保持 |

#### 5.3 覆盖率与完整性检查

- 所有 sink 是否都被时钟驱动（有没有 sink 没进树）。
- 有无 **unbalanced 分支**、孤立时钟段。
- 多时钟域有没有把树的公共路径搞乱。

#### 5.4 物理 / 功耗检查

- 时钟树走线的 **DRC**（尤其是加宽、间距是否符合 NDR）。
- **IR drop / EM**：时钟树电流密度大，检查时钟电源完整性。
- 时钟功耗占比是否可接受。

---

### 6. 与前后流程的衔接

| 流程 | 关系 |
|------|------|
| **前面** | CTS 输入是 placement 结果 + SDC + lib（含时钟单元） |
| **后面** | CTS 结果（真实时钟 + 已插的 buffer）是 **routing** 的输入，routing 时时钟网已被视为已固定（或者做时钟净布线） |
| **签核** | CTS 后的时钟树才是后续 STA signoff 的真实时钟口径 |

---

## CTS 阶段工具命令（Innovus / Cadence CCOpt）

`set_ccopt_property 设置正数 代表设短`

```tcl
# 1) CTS 配置（ccopt 模式）
create_ccopt_clock_tree_spec                          # 生成/更新时钟树 spec
source dtmf.ccopt                                     # 引导配置（set_ccopt_property 等）
set_ccopt_property buffer_cells {CLKBUF_X1 ...}       # 指定可用时钟 buffer
set_ccopt_property inverter_cells {CLKINV_X1 ...}     # 指定可用时钟反相器
set_ccopt_property delay_corner {corner}              # 建树依据的 corner


# 2) 执行 CTS
ccopt_design                                          # 真正建树（核心命令）

# 3) 报告与检查
report_clock_tree -detail
report_clock_skew [all_clocks]
timeDesign -postCTS -pathReports -numPaths 50
```

> 旧版 Innovus 用 `clock_opt_design -only_cts`；Synopsys 流程用 `clock_opt`。**`dtmf.ccopt` 只是引导配置，真正建树靠 `ccopt_design`** —— 相关：[`dtmf.ccopt` 引导 CTS](../2026_08_08/dtmf-ccopt-cts.md)

命令集合全文（含 cortexa7 / 课程实验拆解）：[cts-command.md](./cts-command.md)

---

## 7. 课程实验：CCOpt 引导 → 建树 → 排查（来自 2026_08_08/course）

> 下列内容由 [course.md · CTS](../2026_08_08/course.md) 整理并入；截图仍在 `../2026_08_08/images/`。

### 7.1 指定 Buf / Inv（白名单建树）

Innovus CTS 常用 **CCOpt**。通过 `*.ccopt` / `set_ccopt_property` **限定可用 clock buffer、inverter**。

![dtmf.ccopt 中可见 CLKBUF](../2026_08_08/images/ccopt-buffer-cells.png)

```tcl
source dtmf.ccopt

set_ccopt_property buffer_cells   {CLKBUFX2 CLKBUFX2B CLKBUFX3 CLKBUFX4 ...}
set_ccopt_property inverter_cells {CLKINVX2 CLKINVX3 CLKINVX4 ...}

create_ccopt_clock_tree_spec -file clock.spec   ;# 可选但常见
ccopt_design -cts
optDesign -postCTS
```

| 命令 / 属性 | 作用 |
|-------------|------|
| `source dtmf.ccopt` | 读入 CTS/CCOpt 脚本与属性 |
| `buffer_cells` / `inverter_cells` | **只允许**列表里的时钟单元建树 |
| `ccopt_design -cts` | 真正做 CTS |
| `optDesign -postCTS` | CTS 后时序优化 |

**为何指定：** 专用 CLKBUF/CLKINV、避免乱用逻辑 BUF、控制尺寸档、与 NDR/高层策略配合。

```
编辑 dtmf.ccopt → source → set_ccopt_property（可补）→ ccopt_design
```

### 7.2 Macro CLK：`sink_type stop` + `insertion_delay`

对 Memory 等 Macro 的 CLK 显式声明终点与 latency 引导（例：`DTMF_INST/.../CLK`）：

![sink_type stop](../2026_08_08/images/ccopt-sink-type-stop.png)

![insertion_delay 0.1](../2026_08_08/images/ccopt-insertion-delay-set.png)

```tcl
set_ccopt_property sink_type stop \
  -pin DTMF_INST/RAM_256x16_TEST_INST/RAM_256x16_INST/CLK

set_ccopt_property insertion_delay 0.1 \
  -pin DTMF_INST/RAM_256x16_TEST_INST/RAM_256x16_INST/CLK

get_ccopt_property insertion_delay \
  -pin DTMF_INST/RAM_256x16_TEST_INST/RAM_256x16_INST/CLK
```

| 属性 | 作用 |
|------|------|
| **`sink_type stop`** | 该 pin 为树终点，**不再往 macro 内平衡**；参与 skew |
| **`insertion_delay 0.1`** | 课件口径：**正数 = 相对做短 ~100ps**；**负数 = 做长**（见 [clock-buffer-insertion-delay](../setup_opt/clock-buffer-insertion-delay.md)） |
| **`get_… insertion_delay`** | 查询确认 |

| sink_type | 含义 |
|-----------|------|
| **stop** | 终点，要平衡到此 CLK |
| ignore | 不参与平衡 |
| through | 可穿过继续往下（视工具） |

```
buffer/inverter 白名单  →  用什么单元
sink_type + insertion_delay →  Macro CLK 怎么平衡
        ↓
create_ccopt_clock_tree_spec
        ↓
ccopt_design -cts
```

### 7.3 `create_ccopt_clock_tree_spec`

![create_ccopt_clock_tree_spec](../2026_08_08/images/create-ccopt-clock-tree-spec.png)

```tcl
create_ccopt_clock_tree_spec -file clock.spec
```

截图若写成 `##create_…`：**`##` 是注释，不会执行**；真跑时去掉 `#`。

| 作用 | 说明 |
|------|------|
| 准备步 | `ccopt_design` 前把「怎么建树」写成 spec |
| 内容 | 时钟源、sink、buffer/inv、skew/latency 目标等 |
| 可查可改 | 打开 `clock.spec` 复查后再建树 |

### 7.4 CTS 后：Latency 图 / SDC / 结构报告 / 做短还是做长

#### Latency 视图

![Clock tree latency](../2026_08_08/images/clock-tree-latency-view.png)

| 图元 | 含义 |
|------|------|
| **红点** | sink（FF CK / stop 的 Macro CLK） |
| **左轴** | latency |
| **绿三角** | 各树 root |
| **白树枝** | root→sink 结构 |

本例观察：约 **6** 棵树；多数 sink ≈ **0.5**（较齐）；个别 ≈ **0.65**（偏长，要查）。

#### 对数：树数量 ≈ SDC 时钟数

```bash
gvim dtmf.sdc   # 查 create_clock / create_generated_clock
```

对不上 → 少定义、多生成、或某时钟没进 CTS。

#### 结构报告（做完 CTS 建议必做）

![report_ccopt_clock_tree_structure](../2026_08_08/images/report-ccopt-clock-tree-structure.png)

```tcl
report_ccopt_clock_tree_structure \
  -show_sinks \
  -expand_generated_clock_trees independently_and_inline \
  -expand_below_logic \
  -file clock_tree.rpt
```

打开 rpt：查长枝、**点对点树**（`Total FF: 1`）——几乎无多 sink 可对齐，硬设 balance delay **往往没用**；可见 `sink_type stop (user)`。

#### 做短 vs 做长

| 现象 | 倾向 |
|------|------|
| 枝 latency **偏长** | **做短**（减级数、加强驱动、查多插 buffer） |
| sink **偏短** / hold 差 | **做长**（delay buf、调 `insertion_delay`） |
| Setup 紧 | 改 data 或调 clock（正 skew）——结合 `report_timing` |
| **点对点树** | 优先查约束/是否并进大树，别硬 balance |

```
ccopt_design → Latency 图 → 对 SDC 树数
    → clock_tree.rpt → 结合 setup/hold 决定做短/做长
```

### 7.5 Post-CTS：Skew、Timing Debug、跨时钟 Hold

#### log 搜 DAG

CTS 后在 log 搜 **`DAG`**，看 Skew Group（如 `vclk1/common` insertion min/max、实际 skew vs 目标）。

#### `target_skew`

```tcl
get_ccopt_property target_skew
set_ccopt_property target_skew 0.05   ;# 例：收到约 50 ps
```

#### Timing Debug 直方图

| 轴 | 含义 |
|----|------|
| **横轴** | Slack 分布 |
| **纵轴** | Path Count |

本例约：Failing 6 / Passing 3，WNS ≈ −0.217，TNS ≈ −0.478。

#### IO Pad 主导大 delay

reg2out 上 **Pad `I→PAD` ≈ 1.923 ns** 可远大于中间 BUF——先认清是否 pad 主导，别只怪组合逻辑。

#### Hold 案例：短 data + 跨时钟大 skew

| 项 | 本例 |
|----|------|
| Slack | **−1.968 ns**（Hold） |
| Data arrival | ≈ 0.197（很短） |
| Skew | ≈ **2.026 ns** |
| Launch | `vclk2`，latency ≈ 0 |
| Capture | `vclk1`，latency ≈ 2.02 |

> Hold 失败主因常是 **跨两 clock 的 latency 差极大**，不只是 data 短。补 2ns hold buf 代价大 → 优先理 SDC 跨时钟关系、拉齐两树、skew target。

分析顺序：Slack → Skew/Launch/Capture latency → 是否跨时钟 → data 是否短 → SDC + 两树 CTS。

与 §3.4 hold 经验线互补；跨时钟大 skew 属「>200ps 不该硬插」的典型。

---

## 常见指标速查（面试 / 项目常用）

| 指标 | 定义 | CTS 阶段怎么解读 |
|------|------|------------------|
| **Local Skew** | 相邻/相关寄存器间的 clock 到达差 | 直接影响 setup/hold，CTS 主控指标 |
| **Global Skew** | 整个时钟域最差到达差 | 反映树整体平衡度 |
| **Latency** | source latency + network latency | 时钟树深度的体现 |
| **Clock Level** | 从 root 到 sink 的 buffer 级数 | level 多 → 延迟/功耗大 |
| **Useful Skew** | 主动设计的 skew | 用来修 setup/hold |
| **Clock Gating Check** | ICG 上数据（使能）与时钟的关系 | 防止门控时钟 glitch |

---

## 相关笔记

- [PreCTS 与 PostCTS](../2026_07_14/prects-postcts.md) —— 阶段划分与 uncertainty 差异
- [`dtmf.ccopt` 引导 CTS](../2026_08_08/dtmf-ccopt-cts.md) —— ccopt 配置与 `ccopt_design` 执行
- [课程原文（含 Route 等）](../2026_08_08/course.md) —— CTS 段已整理并入本文 §7
- [NDR 与时钟树综合](../2026_07_13/ndr-in-cts.md) —— 时钟走线特殊规则
- [ICG 时钟门控](../2026_07_13/icg-clock-gating.md) —— 门控时钟与 STA 检查
- [Skew 与 RC](../2026_07_14/skew-and-rc.md) —— skew 定义及与互连 RC 的关系
- [Clock Path 与 Data Path](../2026_08_04/clock-path-and-data-path.md) —— setup / hold 与时钟路径
- [Useful Skew 利 Setup](../setup_opt/useful-skew-setup.md) / [insertion_delay](../setup_opt/clock-buffer-insertion-delay.md)
- [hold 时序排查](../2026_07_19/hold-wns-tns-optdesign.md) —— CTS 后 hold 修复实战
- [PostCTS 脚本（命令集合）](../../命令集合/postcts-command.md) —— §3.4 经验的落地命令：`-holdSlackFixingThreshold -0.20` / `-holdFixingCells`
- [cts-command 命令集合](./cts-command.md)
- [report_ccopt_clock_tree_structure](../../命令集合/report-ccopt-clock-tree-structure.md)
- [踩坑记录 · memory 周围 hold buf 插太多 → clock ECO 做短树](../../踩坑记录/cts-memory-holdbuf-clock-eco.md) —— §3.4.2「ECO 路线」的实操实例

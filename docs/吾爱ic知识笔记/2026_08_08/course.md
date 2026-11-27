# Course 笔记 · 2026-08-08

> 日期：2026-08-08  
> 来源：实操截图整理

---

**多操作**

## 工艺 / 项目

**T28**（TSMC 28nm 相关 flow） 零基础lab课程

---

## 当前工作目录（Innovus FPR）

![pwd：a7_innovus_flow_new/FPR/work](./images/pwd-fpr-work.png)

终端内容：

```bash
[ic062@eda work]# pwd
/home_new/ic062/a7_innovus_flow_new/FPR/work
```

### 路径拆解

| 段 | 含义 |
|----|------|
| `/home_new/ic062/` | 用户 home |
| `a7_innovus_flow_new` | Cortex-A7 + Innovus 项目 / flow 目录 |
| **`FPR`** | Floorplan 相关阶段目录（本 flow 里做 FP / Powerplan 等） |
| **`work`** | Innovus 运行工作目录（log、.cmd、存档、报告常在此） |

### 和流程的关系

在 `FPR/work` 下开 Innovus，通常做：

- Floorplan / Macro 摆放  
- Powerplan（Ring / Stripe / Via / sroute）  
- `verify_drc`、special 连通等检查  

后续 Placement、CTS、Route 可能在同级其它目录或同一 flow 的后续步骤中。

### 常用命令提醒

```bash
pwd          # 确认当前目录
ls           # 看 work 下 log / enc / tcl
```

启动 Innovus 前确认已在 **`.../FPR/work`**（或项目规定的 work 目录），避免相对路径（如 `../input`）找错文件。

# Placement

---

## 导入 Place 文件（Restore Design）

从已保存的 Innovus 数据库 **恢复 / 导入** 某一阶段设计（本例用于加载 place 相关存档）。

![Restore Design：选择 pr.inv](./images/restore-design-pr-inv.png)

### 操作

1. 菜单：**File → Restore Design**
2. **Look in** 指到存档目录，本例：
   ```text
   /home_new/ic062/a7_innovus_flow_new/FPR/saved
   ```
3. 选中对应的 **`.inv`**（不要只选 `.inv.dat` 文件夹）
4. 点 **Open**

### 本目录常见存档

| 文件 | 大致阶段 |
|------|----------|
| `placeOpt.inv`（+ `placeOpt.inv.dat/`） | Placement 优化后 |
| `postCTSoph.inv` | CTS 优化后 |
| **`pr.inv`**（图中选中） | P&R / place 相关阶段存档（本 flow 命名） |

### 图片对应命令（导入 place 存档）

GUI 里选中 `pr.inv` 点 **Open**，等价于在 Console 执行：

```tcl
restoreDesign /home_new/ic062/a7_innovus_flow_new/FPR/saved/pr.inv
```

若当前目录已在 `FPR/work`，也可用相对路径：

```tcl
restoreDesign ../saved/pr.inv
```

同目录其它阶段示例：

```tcl
restoreDesign /home_new/ic062/a7_innovus_flow_new/FPR/saved/placeOpt.inv
restoreDesign /home_new/ic062/a7_innovus_flow_new/FPR/saved/postCTSoph.inv
```

> 说明：截图左侧 `setRailProto`、`set_drive`、`set_load`… 是命令补全列表，**不是**本次导入 place 的操作命令；导入只用 **`restoreDesign …/*.inv`**。

### 注意

- `.inv` 是入口；真正数据在旁边的 **`.inv.dat/`**，两者要成对存在  
- 尽量在原项目目录下 restore，避免相对路径失效  
- 恢复的是 **saveDesign 当时** 的状态；之后改过的脚本/SDC 不会自动带上  

相关：[restoreDesign](../2026_07_19/restore-design.md)

---

# CTS

> **已整理：** 本节 CTS 实验内容已并入 [cts-task.md §7](../cts/cts-task.md)，命令同步见 [cts-command.md · 课程实验命令汇总](../cts/cts-command.md)。下文保留作原始课堂记录。

## CTS：指定用哪些 Buf / Inv（引导工具做时钟树）

Innovus 里 CTS 常用 **CCOpt**（Clock Concurrent Optimization）。通过配置文件 / `set_ccopt_property` **限定可用的 clock buffer、inverter**，引导工具用这些单元建树。

### 相关文件与界面

![dtmf.ccopt 中可见 CLKBUF 单元列表](./images/ccopt-buffer-cells.png)

![gvim 打开 dtmf.ccopt](./images/gvim-dtmf-ccopt.png)

![source dtmf.ccopt 后敲 set_ccopt_property](./images/source-set-ccopt-property.png)

| 项 | 本例 |
|----|------|
| 配置文件 | `dtmf.ccopt`（另有 `dtmf.cts` 等） |
| 窗口/内容 | 可见 `CLKBUFX2`、`CLKBUFX2B`、`CLKBUFX3`、`CLKBUFX4`… |
| 打开编辑 | `gvim dtmf.ccopt`（在 Innovus console 或 shell） |
| 加载配置 | `source dtmf.ccopt` |

### 核心命令

```tcl
# 1) 加载 ccopt 配置（或先编辑再 source）
source dtmf.ccopt

# 2) 指定 CTS 可用的 buffer / inverter（库名按实际改）
set_ccopt_property buffer_cells   {CLKBUFX2 CLKBUFX2B CLKBUFX3 CLKBUFX4 ...}
set_ccopt_property inverter_cells {CLKINVX2 CLKINVX3 CLKINVX4 ...}

# 3) 引导工具做 CTS
create_ccopt_clock_tree_spec    ;# 若流程需要先生成 spec
ccopt_design -cts                   ;# 执行 CTS / CCOpt

# 4) 报Timing

# 5) 做 OptDesign
optDesign -postCTS
```

| 命令 / 属性 | 作用 |
|-------------|------|
| `source dtmf.ccopt` | 读入 CTS/CCOpt 脚本与属性 |
| `set_ccopt_property buffer_cells {…}` | **只允许**列表里的 clock buffer 建树 |
| `set_ccopt_property inverter_cells {…}` | **只允许**列表里的 clock inverter |
| `ccopt_design` | 按上述约束真正做 CTS |

补全时常见：敲 `set_cc` → 出现 `set_ccopt_property`。

### 为什么要指定 Buf / Inv

| 原因 | 说明 |
|------|------|
| 专用时钟单元 | `CLKBUF` / `CLKINV` 驱动、平衡、噪声特性更适合时钟网 |
| 避免乱用逻辑单元 | 不指定时工具可能用普通 BUF，质量差或不符库规范 |
| 控制尺寸档位 | 只放 X2/X3/X4 等，避免过小带不动或过大浪费/拥塞 |
| 与 NDR / 层策略配合 | 和时钟走高层、NDR 一起构成 CTS 策略 |

### 操作顺序（本 lab）

```
编辑 dtmf.ccopt（gvim）
    ↓ 写好 buffer_cells / inverter_cells 等
source dtmf.ccopt
    ↓
set_ccopt_property …（若未写在文件里，可在 console 补）
    ↓
ccopt_design
```

### 一句话

> **用 `set_ccopt_property buffer_cells / inverter_cells`（常写在 `*.ccopt` 里）指定时钟专用 Buf/Inv，再 `source` + `ccopt_design`，引导工具按白名单做 CTS。**

---

## CTS：给 Memory CLK 设 sink / insertion_delay（继续引导）

除了指定 Buf/Inv，还常对 **Macro（如 RAM）的时钟脚** 手工声明：它是不是时钟树终点、希望多少插入延时。本例针对：

```text
DTMF_INST/RAM_256x16_TEST_INST/RAM_256x16_INST/CLK
```

![set_ccopt_property sink_type … -pin …/CLK](./images/ccopt-sink-type-1.png)

![sink_type stop](./images/ccopt-sink-type-stop.png)

![insertion_delay 0.1](./images/ccopt-insertion-delay-set.png)

![get_ccopt_property insertion_delay](./images/ccopt-insertion-delay-get.png)

### 命令与作用

```tcl
# 1) 把该 RAM 的 CLK 声明为时钟树终点（sink）
set_ccopt_property sink_type stop \
  -pin DTMF_INST/RAM_256x16_TEST_INST/RAM_256x16_INST/CLK

# 2) 给该脚设目标 insertion delay（例：0.1 ns）
set_ccopt_property insertion_delay 0.1 \
  -pin DTMF_INST/RAM_256x16_TEST_INST/RAM_256x16_INST/CLK

# 3) 查询是否设上 / CTS 后读回
get_ccopt_property insertion_delay \
  -pin DTMF_INST/RAM_256x16_TEST_INST/RAM_256x16_INST/CLK
```

| 命令 | 在 CTS 里的作用 |
|------|-----------------|
| **`sink_type stop`** | 把该 pin 当作时钟树的 **stop / sink 终点**：建树平衡到此为止，**不再往 macro 内部继续平衡**；保证 RAM CLK 参与 skew 目标 |
| **`insertion_delay 0.1`** | 引导工具：希望时钟到该脚的 **插入延时（latency）约 0.1 ns**（按设计需要调）(正数 大于0 即代表比别人短 100ps， 若设置负数，则为比别人长100ps) |
| **`get_ccopt_property insertion_delay`** | **查询**该 pin 上当前的 insertion_delay 属性 / 结果，用来确认设置或 CTS 后检查 |

### sink_type 直觉

| 取值（常见） | 含义（概念） |
|--------------|--------------|
| **stop** | 此处是终点，要平衡到这个 CLK |
| ignore | 忽略该脚，不参与平衡（特殊场景） |
| through | 时钟可“穿过”继续往下（视工具语义） |

Memory 的 CLK 在 LEF 里是硬核脚，工具有时识别不全，所以用 **`sink_type stop` 显式告诉 CCOpt：这是要平衡的 sink。**

### 和 Buf/Inv 指定的关系

```
buffer_cells / inverter_cells  →  用什么单元建树
sink_type stop + insertion_delay →  对某个 Macro CLK 怎么平衡、目标 latency
        ↓
create_ccopt_clock_tree_spec   →  生成 clock.spec（可选但常见）
        ↓ß
ccopt_design -cts
```

### 一句话

> **`sink_type stop`：声明 RAM CLK 是 CTS 终点；`insertion_delay`：给该脚定 latency 目标；`get_…`：查确认。** 用来精细引导 Macro 时钟，而不只靠自动识别。

---

## CTS：`create_ccopt_clock_tree_spec`（生成时钟树规格文件）

![create_ccopt_clock_tree_spec -file clock.spec](./images/create-ccopt-clock-tree-spec.png)

### 命令

```tcl
create_ccopt_clock_tree_spec -file clock.spec
```

截图里写成 `##create_ccopt_clock_tree_spec ...`：前面的 **`##` 是 Tcl 注释**，整行**不会执行**；真正跑时要去掉 `#`：

```tcl
create_ccopt_clock_tree_spec -file clock.spec
```

### 拆解

| 部分 | 含义 |
|------|------|
| `create_ccopt_clock_tree_spec` | 根据当前设计的 **时钟定义 / SDC / 已设的 ccopt 属性**，自动生成 **CCOpt 时钟树规格（spec）** |
| `-file clock.spec` | 把规格写到文件 **`clock.spec`** |

### 在 CTS 里的作用

| 作用 | 说明 |
|------|------|
| **准备步骤** | 在真正 `ccopt_design` 建树之前，先把“怎么建树”写成规格 |
| **内容大致包括** | 时钟源、sink、可用 buffer/inv、skew/latency 目标等（来自约束 + 你设的 property） |
| **可检查 / 可改** | 生成后可用编辑器打开 `clock.spec` 复查，必要时再改再跑 CTS |
| **给 CCOpt 用** | 后续 `ccopt_design` 按该 spec（或工具内部等价信息）插入并优化时钟树 |

### 流程位置

```
source dtmf.ccopt
set_ccopt_property buffer_cells / inverter_cells …
set_ccopt_property sink_type / insertion_delay …（Macro CLK）
        ↓
create_ccopt_clock_tree_spec -file clock.spec   ← 本命令
        ↓
ccopt_design                                    ← 真正做 CTS
```

### 一句话

> **`create_ccopt_clock_tree_spec -file clock.spec` = 生成时钟树规格文件，告诉 CCOpt 按什么目标建树；是 `ccopt_design` 前的准备步。** 截图带 `##` 时只是注释掉未执行。

---

## CTS 后看时钟树：Latency 图 / SDC / 报告 / 做短还是做长

### 图1：Clock Tree Latency 视图怎么读

![Clock tree latency：绿三角 root，红点 sink](./images/clock-tree-latency-view.png)

| 图元 | 含义 |
|------|------|
| **红色的点** | **sink 点**（主要是寄存器 CK；也可含声明为 stop 的 Macro CLK） |
| **左侧刻度** | **latency（插入延时）** 数值 |
| **绿色三角（上方）** | 各棵时钟树的 **root / 时钟源** |
| **白色树枝** | 从 root 到 sink 的时钟树结构 |

**本图观察：**

- 图中大约有 **6 棵** clock tree（6 个绿三角根）
- 大部分 sink 的 latency 聚在 **约 0.5** 附近 → 相对比较 **balance**
- 有些分支更长，例如落到 **约 0.65** → **不够 balance**，需要查：为什么挂在某棵 clock 下特别长（级数多、绕远、驱动弱、约束/例外等）

> 看图不只看“漂不漂亮”，要：**多数是否齐 → 谁拖长 → 去对 SDC / 结构报告找原因。**

### 图2：核对 clock 数量是否对（看 SDC）

图里若数出 **6 棵树**，就要回 **SDC** 核对是否定义了对应数量的时钟（含 generated clock）。

![打开 dtmf.sdc](./images/dtmf-sdc-vim.png)

```bash
# 在 work 目录用 vim/gvim 打开
gvim dtmf.sdc
# 路径例：/home_new/ic062/a7_innovus_flow_new/FPR/work/dtmf.sdc
```

在 SDC 里查：

```tcl
# 关注类似：
create_clock ...
create_generated_clock ...
```

**树的数量 ≈ 你看到的独立 clock tree 数**，应和 SDC 里（主时钟 + 生成时钟等）对得上；对不上就要查：少定义、多生成、或某时钟没进 CTS。

### 图3：做完 CTS 后要跑的结构报告命令

![report_ccopt_clock_tree_structure … -file clock_tree.rpt](./images/report-ccopt-clock-tree-structure.png)

```tcl
# 输出cts报告到指定文件夹。做完cts后必须做
report_ccopt_clock_tree_structure -show_sinks -expand_generated_clock_trees independently_and_inline -expand_below_logic -file clock_tree.rpt
```


| 选项 | 作用 |
|------|------|
| `report_ccopt_clock_tree_structure` | 导出 CCOpt 建好的 **时钟树结构** |
| `-show_sinks` | 报告里列出 **sink**（对应图里红点） |
| `-expand_generated_clock_trees …` | 展开 **generated clock** 树 |
| `-expand_below_logic` | 时钟经过组合逻辑时也展开 |
| `-file clock_tree.rpt` | 写入 **`clock_tree.rpt`**，便于对照 latency 图查 imbalance |

### 图4：打开 `clock_tree.rpt` 看单棵树（点对点例子）

![clock_tree.rpt：vclk2&lt;4&gt; 仅 1 个 FF/sink](./images/clock-tree-rpt-vclk2.png)

报告片段要点：

| 行 | 含义 |
|----|------|
| `Clock tree vclk2<4>:` | 这棵树的名字 |
| **`Total FF: 1`** | 只有 **1 个** sink |
| `Max Level: 3` | 最多 3 级 |
| L1 `MX2X1` → L2 `CLKBUFX12` → L3 **RAM …/CLK** | 点对点通路 |
| `sink_type stop (user)` | 用户声明的 stop sink（与前面 `set_ccopt_property sink_type stop` 对应） |

**结论：** 这条树是 **点对点**（只有一个终点），几乎没有“多个 sink 之间互相平衡”的对象。  
因此再给它设很复杂的 **balance / 对打 delay** 往往 **没什么用**——没有第二根枝可对齐。

### 怎么知道 CCOpt 该「做短」还是「做长」

结合 **latency 图 + timing（setup/hold）** 判断：

| 现象 | 倾向 | 做法思路 |
|------|------|----------|
| 某枝 latency **明显偏长**（如 0.65 vs 多数 0.5） | 对该路径 **做短** | 减缓冲级数、加强驱动、缩短绕线、查为何多插了 buffer |
| 某 sink latency **偏短**，相对其它 sink 太早到 | 对该路径 **做长**（或给别的做短） | 加 delay buffer、调 insertion_delay 目标，改善 **hold** 或对齐 skew |
| **Setup** 紧在 capture 太早 / launch 太晚 | 常：缩短 data 或调 clock（capture 相对更晚 / launch 相对更早）——具体看 path | 结合 report_timing，不是只盯 latency 数字 |
| **Hold** 紧 | 常要 **加长** data 或让 launch 相对更晚 | 插 delay；clock 侧也可能拉长某段 |
| **点对点树**（Total FF=1） | 设 balance delay **意义不大** | 优先看功能/约束是否该并进大树，而不是硬设 delay |

口诀：

```
多数 sink 对齐 → 看齐不齐（skew）
偏长的枝 → 查为何长 → 倾向做短
偏短且 hold 差 → 倾向做长
先对 SDC 树数量，再对 clock_tree.rpt 结构
```

### 本节流程小结

```
ccopt_design 做完
    ↓
看 Latency 图：红点=sink，左轴=latency；数几棵树、谁不齐
    ↓
对照 dtmf.sdc：create_clock / generated_clock 数量是否≈6
    ↓
report_ccopt_clock_tree_structure … -file clock_tree.rpt
    ↓
打开 rpt：查长枝、点对点树（Total FF:1 则设 delay 往往没用）
    ↓
结合 setup/hold：决定对该 clock path 做短还是做长
```

---

## Post-CTS：Skew 设置、Timing Debug 与 Hold 违例详解

### 图1：在 log 里搜 DAG 看 skew

![CCOpt log：搜 DAG 可见 skew group](./images/ccopt-log-dag-skew.png)

CTS/`ccopt_design` 结束后，在 log 里搜索 **`DAG`**，可找到时钟树统计与 **Skew Group** 汇总，例如：

| Skew group | Insertion Delay (min / max) | Skew 示意 |
|------------|-----------------------------|-----------|
| `vclk1/common` | 约 0.480 ~ 0.541 | **[0.061 vs 0.171]**（实际 skew vs 目标/约束） |
| `vclk2/common` | 约 0.284 ~ 0.391 | **[0.107 vs 0.171]** |

同时还有 cell 数、sink cap、wire length、trunk/leaf transition、用了哪些 `CLKBUF` 等。  
→ **图1 用来快速确认：树建完了没有、skew 大概多大、是否压在目标内。**

### 图2：可以设置 target skew

![get/set_ccopt_property target_skew](./images/set-target-skew.png)

```tcl
get_ccopt_property target_skew
# → default（尚未手工指定时）

set_ccopt_property target_skew 0.05
# 引导 CCOpt 把目标 skew 收到约 0.05 ns（50 ps）
```

| 命令 | 作用 |
|------|------|
| `get_ccopt_property target_skew` | 查当前目标 skew |
| `set_ccopt_property target_skew 0.05` | **设置**更紧的 skew 目标，再跑/再优化 CTS |

### 图3：Post-CTS `optDesign` 后 Timing Debug——直方图轴含义

![Timing Debug：Path Histogram](./images/postcts-timing-debug-histogram.png)

做完 **POST-CTS 的 optDesign** 后打开 Timing Debug（如 `top.mtarpt`）：

| 轴 | 含义 |
|----|------|
| **横轴** | **Slack**（不是“只有 WNS 一个点”，而是各 path 的 slack 分布；最左常见对应最差 WNS） |
| **纵轴** | **Path Count（路径条数）**：落在该 slack 区间的 path 有多少条 |

本例：`all` 共 9 条 path，Failing 6，Passing 3；**WNS ≈ −0.217 ns**，**TNS ≈ −0.478 ns**。红柱=违例，绿柱=通过。

### 图4 / 图5：某条 path 延时大——IO Pad

![原理图：到输出 pad](./images/path-schematic-io-pad.png)

![Data Delay 表：PDO04CDG 延时 1.923](./images/data-delay-table-io-pad.png)

| 观察 | 说明 |
|------|------|
| 图4 | 原理图：FF → buffer → **IO Pad（PDDO04CDG / PDO04CDG）** → `tdigit[7]` |
| 图5 | Delay 表里 **Pad `I→PAD` 延时 ≈ 1.923 ns**，远大于中间 BUF（约 0.3 ns 级） |

**原因：IO pad 固有 cell delay 特别大**，会把 reg2out 一类 path 的 data delay 抬得很高；分析 setup 时要先认清是不是 pad 主导，而不是只怪中间逻辑。

### 图6：报 path（Timing Analysis 对话框）

![Timing Analysis：Post-CTS + Hold](./images/timing-analysis-postcts-hold.png)

典型设置：

| 项 | 本例 |
|----|------|
| Design Stage | **Post-CTS** |
| Analysis Type | **Hold** |
| Number of Paths | 100 |
| Prefix | `DTMF_CHIP_postCTS` |
| Output Dir | `timingReports` |

→ 用来在 Post-CTS 阶段 **出 hold path 报告**，供图3/图7 这类 Debug 使用。

---

### 图7：Hold 不达标详解（短 data path + 大 skew + 两时钟）

![Hold path：slack −1.968，skew 2.026，vclk2→vclk1](./images/hold-path-skew-two-clocks.png)

#### 报告关键数字

| 项 | 数值 | 含义 |
|----|------|------|
| Path type | **Hold**，reg→reg | 保持时间检查 |
| **Slack** | **−1.968 ns** | Hold 严重违例 |
| Arrival（data） | **0.197 ns** | 数据到得很早 |
| Required | 2.165 ns | 要求数据别太早变 |
| **Skew** | **2.026 ns** | Launch/Capture 时钟关系极不平衡 |
| Start | `…/spi_sr_reg_5/Q`，时钟 **`vclk2`**，latency ≈ **−0.006** | Launch 几乎“零延迟”到 CK |
| End | `…/dout_reg_5/D`，时钟 **`vclk1`**，latency ≈ **2.020** | Capture 时钟晚到约 2 ns |
| View | `dtmf_view_hold` | Hold 分析视图 |
| CPPR | 0 | 两时钟几乎无公共路径可消悲观 |

中间条形图：左边 **Data Delay 很短**，右边 **Capture Latency 很长** → 直观看出不是“数据跑太慢”，而是 **捕获边沿太晚相对发射边沿**（对 hold 而言：发射侧太早采样更新，捕获侧还没“稳住”）。

#### Hold 在比什么（结合本 path）

Hold 要求（直觉）：

```
数据路径最短延时 要足够大，
使得 Launch 时钟沿更新 Q 之后，
新数据不会太早冲进 Capture 的 D
（相对 Capture 时钟沿 + hold 要求）
```

本例：

- **Data path 很短**（原理图里经少量 buffer，到达约 0.197）→ 新数据很快到 D  
- **Launch（vclk2）latency ≈ 0** → 发射 FF 几乎立刻被打拍、Q 很快更新  
- **Capture（vclk1）latency ≈ 2.02 ns** → 接收 FF 的时钟沿晚了约 2 ns  

于是：发射侧已经换数据，接收侧时钟还“没到点”，hold 窗口被 **巨大 skew** 撕裂 → **slack 大幅为负**。

> **结论：Hold 不达标，不只是因为 data path 短，更主要是因为跨在两个 clock（vclk2 → vclk1）上，clock tree latency 差极大（长 tree / 不平衡）导致 skew 约 2 ns。**

#### “长 tree”指什么

- 不是 data path 长，而是 **某一侧（这里是 vclk1 capture）的 clock path / 插入延时很长**  
- 与另一侧 vclk2 几乎无 latency 相比，形成 **跨时钟大 skew**  
- Latency 图、DAG skew group、以及本 path 的 Launch/Capture latency 应对得上

#### 和“只加长 data path”的关系

| 只加长 data（插 delay buffer） | 治本方向 |
|--------------------------------|----------|
| 能缓和 hold，但本例要补约 **2 ns** 量级，代价大 | 优先理顺 **两时钟关系**：约束是否该 false_path/async、是否该同步化、CTS 是否把两树 latency 拉齐、skew target、跨时钟路径策略 |

#### 分析步骤小结（图7）

```
1. 看 Slack / Arrival / Required → Hold 严重失败，数据到得极早
2. 看 Skew、Launch/Capture latency → vclk2≈0，vclk1≈2.02，skew≈2.03
3. 看 clock 名 → 跨 vclk2 与 vclk1，不是同树内小 skew
4. 看 data path 原理图 → 路径短，印证“短数据 + 大 skew”
5. 结论：主因是跨时钟长 tree / latency 不平衡，而非单纯组合逻辑太快
6. 下一步：查 SDC 跨时钟约束 + 两树 CTS latency/skew，再决定 ECO 策略
```

### 本节合记

| 图 | 要点 |
|----|------|
| 1 | log 搜 **DAG** → 看 skew 大小 |
| 2 | `set_ccopt_property target_skew` 设 skew 目标 |
| 3 | Timing Debug 直方图：**横轴 Slack，纵轴 Path Count** |
| 4–5 | 某 path 大延时来自 **IO Pad** |
| 6 | Post-CTS **Hold** 出 path 报告 |
| 7 | Hold 失败 = **短 data + 大跨时钟 skew（长 tree）**，不单看 data path |

---


# Route

## Route & Route_opt 是什么

![Route&Route_opt：飞线 → 真实绕线](./images/route-and-route-opt.png)

**Route（绕线）** = 把逻辑连接变成版图上的 **真实金属线 + Via**（不再只是 placement/CTS 阶段的飞线估计）。

课件要点：

| 内容 | 说明 |
|------|------|
| 分配绕线区域 | 在允许的 routing area / 通道里走线（含限制区域） |
| 区域内详细布线 | **层分配（Layer assignment）**、打 **Via** |
| 目标 | 总长/通道高度尽量小；**关键 path 尽量短**；在给定空间 **100% 布通**；**减小 crosstalk（串扰）** |

图示：上图是 **flyline（飞线）** 只表示连通关系；下图是 **真实绕线**（曼哈顿水平/竖直金属）。

---

## 整个 Route 过程（三步）

![Flowchart: Routing Flow — Global → Detail → Search & Repair](./images/routing-flow-global-detail-repair.png)

完整绕线通常分三步，不是一步画完所有金属：

```
Global Route（全局布线）
        ↓
Detail Route（详细布线）
        ↓
Search and Repair（搜索与修复）（修drc）
        ↓
（之后再）Route Opt：setup/hold、DRV…
```

### 1. Global Route（全局布线）

| 要点 | 说明 |
|------|------|
| **Gcell** | 把芯片平面划成粗网格（Global Cell） |
| **分配轨道** | 把每条 net 粗略分配到经过哪些 Gcell / track |
| **Congestion** | 在这一步重点分析拥塞：哪里 track 需求 > 供给 |

图感：还是**稀疏、粗线条**的路径规划，不是最终精细金属。

> 全局布线 = **先规划走哪条走廊**，并看堵不堵。

### 2. Detail Route（详细布线）

| 要点 | 说明 |
|------|------|
| **真正画线** | 生成实际金属形状 |
| **遵守 DRC** | 线宽、间距、via 规则等 |
| **关键 net 优先** | 时序关键网络优先保证质量 |

图感：版图上出现**密密麻麻彩色金属线**（不同层不同颜色）+ via/pin。

> 详细布线 = **按规则把走廊里的线真正铺出来**。

### 3. Search and Repair（搜索与修复）

| 要点 | 说明 |
|------|------|
| **局部修补** | 对有问题的 via、短线做“手术式”修复 |
| **搜索窗扩大** | 在 Gcell 上按 **3×3 → 5×5 → 7×7** 逐步扩大搜索范围找解 |
| **删线重布** | 实在修不好 → **删除再 reroute**（最后手段） |

图感：某个 via/拐角标 “×”，周围局部高亮，表示在修 DRC/冲突。

> Search & Repair = **布完后清违例、清局部冲突**。

### Route 后修 DRC：修什么、怎么修

**Route 后修 DRC** = 布线已画出金属/via 之后，把 **不满足工艺几何规则** 的地方改合法。这里指 **版图 Design Rule Check**，不是 max_tran / max_cap 那种 **DRV**。

#### 修的是什么

| 常见违例 | 意思 |
|----------|------|
| **Spacing** | 线与线 / 线与 via 太近 |
| **Width** | 金属太细 |
| **Via / Enclosure** | via 间距不够，或金属包不住 via |
| **Short / Open** | 不该连的连了 / 该连的没连上（常和 connectivity 一起看） |
| **Min Area / EOL / Notch** | 面积太小、线尾、凹槽等工艺细节 |
| **Antenna**（常一起清） | 长金属天线比超限 |

> 修的是 **金属形状违不违规**，保证能制造、良率可控。

#### 怎么修

```
Detail Route
    ↓
Search & Repair（工具自动局部重布、清冲突）  ← 本阶段「修 DRC」主力
    ↓
verify_drc（或 GUI：Verify → Verify DRC）
    ↓
还有违例 → 再修 → 再 verify，直到干净（或只剩可接受项）
```

| 手段 | 做法 |
|------|------|
| **Search & Repair** | 自动扩窗、局部删线重布、换 via |
| **ecoRoute / 再 route** | 对违例 net 增量重布 |
| **手改 / Interactive** | 拉开间距、换层、改 via、挪一点线 |
| **Antenna** | 跳层、插 BUF、插 diode |
| **改物理约束** | blockage、routing guide、NDR（偏根因） |

```tcl
verify_drc
# 或
verify_drc -report drc.rpt
```

修 DRC 可能改线长/层 → **timing 可能变**；清完后常再跑 post-route timing / `route_opt`。DFM 加宽、插 shield 后也要 **再查 DRC**。

更细：[Innovus Route 后 DRC 检查详解](../2026_07_19/Innovus-Route后DRC检查详解.md)

### 三步对照

| 阶段 | 主要产出 | 关心什么 |
|------|----------|----------|
| Global | 粗路径 + 拥塞图 | 通不通、堵不堵 |
| Detail | 真实金属 + via | DRC、关键 path |
| Search & Repair | 局部合法化 | 残留违例清干净 |

然后才进入前面说的 **Route Opt**（时序/DRV/串扰相关优化）。

---

## Routing 目标 + Global / Detail 对比（含 Via）

![Routing：逻辑 net → 物理金属；Global vs Detail + VIA](./images/routing-global-vs-detail-via.png)

### 阶段目标（课件）

1. **把设计中所有逻辑 net 转成物理金属 net shape**  
2. **确保时序和 Routing DRC 没有问题**  

流程仍是：

```
Global Route → Detail Route → Search & Repair（进一步修 DRC）
```

### 左图 vs 右图

| | **Global Route** | **Detail Route** |
|--|------------------|------------------|
| 线的形态 | 细线/抽象路径（还没真正线宽） | **有宽度的金属 shape**（M4/M3/M2/M1…） |
| 在干什么 | 规划连通、过哪些区域 | 真正画层、打孔 |
| Via | 概念上会过层 | **VIA3、VIA2、VIA1** 等把高层连到低层 |

课件标注：通过 **VIA3 → VIA2 → VIA1** 实现例如 **M4 到 M1** 的物理连接（高层走到 std cell 附近再下钻到 pin 层）。

---

## Transition 出问题的可能原因

绕线后 **max_tran / transition** 变差，常见三类：

| # | 原因 | 为何伤 transition |
|---|------|-------------------|
| **1** | **Fanout 多** | 一个驱动带很多负载，总电容大，边沿变钝 |
| **2** | **Net 长** | 金属 R、C 大，充放电慢（真实绕线后线长更准） |
| **3** | **Cell 驱动小** | 驱动能力不够，带不动长线 + 多扇出 |

对应修法（Route Opt / ECO 常见）：

- Fanout 多 → 拆负载、插 buffer 树  
- Net 长 → 插 buffer 分段、缩短绕线、换层  
- 驱动小 → **sizing** 换更大驱动  

相关：[Net 长与 Transition / Buffer](../2026_08_04/net-long-transition-buffer.md)

---

## 本 lab 注意：真实绕线与金属层

> 真实绕线过程中，信号布线常落实到具体金属层（课件/本实验语境下强调会用到 **M1–M2** 等低层做详细连接；具体可用层以 **Routing Layer Constraint / Tech LEF** 为准）。

绕线时工具会尽量兼顾 **时序**（timing-driven route），但 **布完之后的真实 RC、绕道路径、邻线耦合** 往往和布线前的估计不一样。

---

## NanoRoute 前添加约束：`setAttribute`（Shielding）

![NanoRoute：对关键 net 设 shield 属性](./images/nanoroute-shield-setAttribute.png)

Detail Route（Innovus 里常走 **NanoRoute**）之前，可对关键信号加 **绕线属性约束**，让路由器按你的意图走线，而不是只按默认规则。

### 课件指令

```tcl
setAttribute -net DTMF_INST/TDSP_CORE_INST/read_data \
             -shield_net VSS \
             -shield_side two_sides
```

### 指令拆解

| 参数 | 含义 |
|------|------|
| **`setAttribute`** | 给对象（这里是 **net**）打属性，供后续 NanoRoute 读取 |
| **`-net …/read_data`** | 目标网络：层次名 `DTMF_INST/TDSP_CORE_INST/read_data` |
| **`-shield_net VSS`** | 用 **VSS** 做屏蔽线（地网当盾） |
| **`-shield_side two_sides`** | 信号线 **两侧** 都布屏蔽线（不是只护一边） |

### 添加的是什么约束？

这是 **Shielding（屏蔽 / 护线）约束**，属于 **路由属性（routing attribute）**，不是 SDC 里的时钟/IO 时序约束。

| 类型 | 说明 |
|------|------|
| 约束对象 | 指定 **signal net**（本例 `read_data`） |
| 约束内容 | 绕线时在两侧并行布 **VSS shield wire** |
| 作用阶段 | **NanoRoute / Detail Route** 按属性自动生成屏蔽线 |

### 效果

```
        VSS（shield）
─────────────
  read_data（信号）
─────────────
        VSS（shield）
```

- 两侧 VSS 把 `read_data` 与相邻信号隔开 → **减小 crosstalk / 噪声耦合**
- 常用于 **关键/敏感 net**（高速、长线、易受 SI 影响的数据/控制线）
- 代价：多占 track、增加电源金属用量，过度使用会加重拥塞

### 和流程的关系

```
（可选）对关键 net setAttribute：shield / non-default 等
        ↓
NanoRoute：Global → Detail → Search & Repair
        ↓
按属性落地：两侧 VSS 护线跟着信号一起布
```

### 一句话

> **`setAttribute -net … -shield_net VSS -shield_side two_sides` = 给该 net 加「双侧地屏蔽」路由约束，NanoRoute 布线时自动两侧护 VSS，压串扰。**

---

## 为什么布完还要 Route Opt（`route_opt` / optDesign）

| 布线前 | 布线后 |
|--------|--------|
| 延时多靠估计 / early GR | **真实金属长度、via、层** → RC 变了 |
| 串扰不明显 | 线贴近后出现 **crosstalk（串扰）**，delay/noise 可能变差 |
| setup/hold、DRV 是“预估值” | 需要按 **post-route** 结果重新查、再优化 |

所以需要 **Route 之后的优化（Route Opt / `route_opt_design` / postRoute `optDesign`）**：

- 再收敛 **setup / hold**
- 再查、再修 **DRV**：**max_tran**、**max_cap**（以及 fanout 等）
- 处理因真实绕线引入的拥塞残留、antenna、串扰相关违例（视流程）

```
routeDesign（真实绕线：层分配 + via）
        ↓
时序/DRV 可能相对 pre-route 变差（RC 真了、可能有串扰）
        ↓
route_opt / optDesign（postRoute）
        ↓
看 setup / hold、DRV（max_tran、max_cap）
```

---

## 布线后要看什么

| 检查 | 为何看 |
|------|--------|
| **Setup** | 真实线长变长 → data path 可能变慢 |
| **Hold** | 绕线/优化改了 delay 或 clock 邻线环境 → hold 可能变 |
| **max_tran** | 长线、弱驱动 → transition 变差 |
| **max_cap** | 线电容 + 负载变大 → cap 违例 |
| Crosstalk / SI | 邻线耦合改变 delay（signoff 阶段更严） |

---

## DFM：PostRoute Wire Widening / Spreading（可制造性）

![DFM — Yield Optimization: PostRoute Wire Widening](./images/dfm-postroute-wire-widening.png)

**DFM** = Design For Manufacturing（面向制造的设计）。  
Route 通了、时序大致收敛后，常在 **post-route** 做 **线加宽（wire widening）**、**线推开（spreading）**，提高良率、改善可制造性/抗缺陷能力，并有助于减小串扰风险。

### 做什么

| 手段 | 效果（图示） |
|------|----------------|
| **Wire Widening** | 有空位处把金属线 **加粗**（黄框示意变宽） |
| **Widening + Spreading** | 加粗的同时把线 **推开**，间距变大 |

原则：尽量 **不引入 DRC / antenna 违例、不明显伤 timing**。

### 课件相关命令

```tcl
# 指定加宽规则、打开 post-route widen
set_db route_design_detail_post_route_wire_widen_rule ruleName
set_db route_design_detail_post_route_wire_widen widen

# 只对有足够 slack 的 net 做加宽（默认 0.0 ns）
# pin（或邻近 pin）slack > 该阈值才 widen，避免关键 path 因线变粗电容变大而违例
set_db route_design_detail_min_slack_for_opt_wire <slack>

# 执行线优化（含 widen 等）
route_design -wire_opt

# NanoRoute：打开 post-route 推线（spreading）
setNanoRouteMode -droutePostRouteSpreadWire true
```

| 命令 / 设置 | 作用 |
|-------------|------|
| `…_wire_widen_rule` / `…_wire_widen` | 用何种规则、是否做 post-route **加宽** |
| `min_slack_for_opt_wire` | **时序保护**：slack 不够的 net 不加宽 |
| `route_design -wire_opt` | 跑 wire 优化 |
| `-droutePostRouteSpreadWire true` | 允许布线后 **spread** 线距 |

课件说明：加宽常走 **NONDEFAULT** 一类规则；工具在空闲区域加粗/推开。

### 在流程里的位置

```
Detail Route + Search & Repair
        ↓
Route Opt（setup/hold、DRV）
        ↓
DFM：wire widen / spread（route_design -wire_opt 等）
        ↓
再查 timing / DRC（确认没被加宽搞坏）
```

### 一句话（DFM）

> **DFM post-route = 在空位把线加粗、推开提良率；用 min_slack 卡住关键时序，再用 `route_design -wire_opt` / spread 模式执行。**

---

## 天线效应（Antenna Effect）

绕线过程还要检查 **天线效应**；违例常见于 **长金属线** 连到 gate 的情况。

![Antenna effect：Antenna Ratio 与 oxide breakdown](./images/antenna-effect.png)

### 是什么

课件定义：

> Antenna effect is a phenomenon of charge collection on metal lines which results in high voltage at the gate of the transistor during plasma etching and cause gate oxide breakdown.

人话：制造时等离子体刻蚀，**大面积金属像天线一样聚电荷**；若这段金属已接到 **薄栅氧 Gate**，高压可能把栅氧打穿（oxide breakdown）。

图示要点：

- (a) 长金属连到负载管 gate → **Oxide breakdown**
- (b) **Antenna violation**：`M1 area >> GATE area`

### Antenna Ratio

\[
\text{Antenna Ratio} = \frac{\text{Exposed metal Area}}{\text{gate area}}
\]

金属天线面积相对 gate 面积过大 → 比率超限 → 报天线违例。

工艺越先进：gate 更小、金属层更多 → **更易出现天线效应**。

### 为何容易出在长线上

线越长 → 该层暴露金属面积越大 → Antenna Ratio 越高 → 越容易违例。  
（绕线后真实长线一出来，天线问题往往比 pre-route 更明显。）

### 解决办法（常见四种）

| # | 方法 | 思路 |
|---|------|------|
| **1** | **跳层法** | 长线中途换到别的金属层（via up/down），打断“单层大面积天线”，降低某层 exposed area |
| **2** | **插入 buffer** | 中间插 BUF：先接到扩散区/有源结构再往下传，打断直接连 gate 的长天线 |
| **3** | **插天线二极管** | 加 antenna diode cell，把制造期电荷泄到衬底，保护 gate |
| **4** | **Upsize Driver** | 加大驱动端（有时配合库内二极管/结构，或改善电气；常与其它修法一起用） |

工具侧：Detail Route / Search & Repair / `route_opt` 常带 **antenna fix**（自动跳层、插 diode 等，视流程打开）。

### GUI：Interactive ECO 插 Buffer 修 Antenna（图示操作）

自动修不够或要定点打断长线时，可用 **Interactive ECO → Add Repeater** 手插 buffer（与解 fanout 同一套面板，目的换成修天线）。

![Antenna：Interactive ECO Add Repeater（net=`opa[7]`）](./images/antenna-eco-add-repeater.png)

![Antenna：Set Interactive ECO Mode](./images/antenna-eco-mode-settings.png)

#### 为何插 BUF 能修天线

长金属直接连到 gate → Antenna Ratio 易超。中间插入 **buffer**：

- 把长线 **切断**，不再整段暴露金属直通同一 gate  
- 电荷路径被 cell 的有源结构打断 → **降低对该 gate 的天线比**

#### 操作步骤（按图）

**1. 打开 Interactive ECO，先设 Mode**

点 **Mode**，常见勾选：

| 选项 | 图中 | 说明 |
|------|------|------|
| Honor Don't Touch / Don't Use | ✓ | 不碰受保护对象 / 不用禁库 |
| Honor Fixed Status / Fixed Net Status | ✓ | 尊重 fixed cell/net |
| Inherit Net Attributes | ✓ | 新 net 继承原属性 |
| LEQ Check / Spread Inverter | ✓ | 逻辑等价相关 / inv 拉开 |
| **Prefix Name** | **`ECO`** | 新实例名前缀，便于回溯 |
| Refine Place / Update Timing | 可先不勾 | Apply 后再 legalize / 重算时序 |

**2. 选 Add Repeater，指定违例相关 Net**

| 字段 | 图中示例 |
|------|----------|
| **Net:** | **`opa[7]`**（布局选中后可用 **Get Selected**） |
| **Terminals** | **All Terminals** |
| **New Cell** | 选库里合适的 **BUF**（驱动按负载/位置选） |

**3. 定插入位置（打断长线的关键）**

| 设置 | 图中 |
|------|------|
| **Offload → By Location** | **X: 181.9325, Y: 205.1985**（版图点选或手填） |
| Relative distance wire cut to the sink (%) | 可选 **0.5**（约在到 sink 线长一半处切开） |

天线场景下位置常选在 **靠近受害 gate / 打断最长暴露金属** 的地方，而不只是为了卸 fanout。

**4. Eval → Apply**

| 按钮 | 作用 |
|------|------|
| **Eval / Eval All** | 先评估再改 |
| **Add to WhatIf List** | 暂存对比 |
| **Apply** | 真正插入 BUF、改连接 |

Apply 后建议：`refinePlace`（若未自动）→ 必要时 `ecoRoute` → **再查 antenna**，并看 setup/hold 是否被插 cell 拖坏。

#### 流程一览

```
查出 antenna 违例 net（如 opa[7]）
        ↓
Interactive ECO → Mode（Prefix=ECO，Honor fixed…）
        ↓
Add Repeater：选 BUF + 定点（By Location / 线长比例）
        ↓
Eval → Apply → legalize / ecoRoute
        ↓
复查 Antenna + Timing
```

#### 与「解 Fanout」同一 GUI 的差别

| | **修 Antenna 插 BUF** | **解 Fanout 插 BUF** |
|--|----------------------|----------------------|
| 目标 | 打断长金属 → 降 Antenna Ratio | 降低驱动扇出 / 改善 tran |
| 选 net | 天线违例相关 net（如 `opa[7]`） | 高扇出 net |
| 位置侧重 | 打断最长/暴露最大的那段 | Offload 负载、线长中点等 |

详细 fanout 操作也可对照：[interactive-eco-fix-fanout.md](./interactive-eco-fix-fanout.md)

### 在 Route 流程里

```
Detail Route（真金属出来 → 可能爆天线）
        ↓
查 Antenna / Routing DRC
        ↓
跳层 / 插 BUF / 插二极管 / Upsize …
        ↓
再查 antenna + timing（插 cell 可能影响时序）
```

### 一句话（天线）

> **天线效应 = 制造时长金属聚电荷打坏 gate；长线最易中招。**  
> 修法：**跳层、插 buffer、插天线二极管、Upsize Driver。**

---

## 一句话（Route 总括）

> **Route = 飞线变真金属（层 + via）；布完要看时序/DRV/串扰，可选 DFM 加宽；长线还要查天线，用跳层/BUF/二极管/Upsize 修。**


---

# Chip Finish

![Chip Finish：插 DCAP/Filler + 绕线后数据输出](./images/chip-finish.png)

**Chip Finish** = 布线收尾：把物理版图“填满、补齐”，并 **输出** 后续签核/交付要用的数据。

### 主要做什么

| 项 | 说明 |
|----|------|
| **插 DCAP cell** | 去耦电容单元，改善电源噪声 / IR 相关裕量 |
| **插 Filler cell** | 填满 std cell row 空隙，保证 **VDD/VSS rail、well** 等连续（图中空隙用 filler 填上） |
| **绕线后相关数据输出** | 导出 netlist / DEF / GDS 等（课件黄字强调 **「输出」**） |

### 图示理解

- 行上已有功能 std cell（红块），中间空隙要靠 **Filler** 填满  
- 上下有 **VDD / VSS** rail；不填 filler，rail/well 可能断  

### 流程位置（概念）

```
Route / Route Opt / DFM / Antenna 收敛
        ↓
Chip Finish：addFiller / addDecap …
        ↓
输出交付数据（netlist、DEF、GDS…）
        ↓
（常接）RC Extraction → STA Signoff
```

### 一句话

> **Chip Finish = 插 DCAP + Filler 收尾物理版图，并把绕线后的数据输出出去。**

---

# RC Extraction

![RC Extraction → PT：SPEF 用于 DRC(Ctotal) 与 STA](./images/rc-extraction-pt.png)

**RC Extraction** = 从版图几何抽出互连的 **寄生电阻 R、电容 C**，写成 **SPEF** 等文件，供签核时序工具使用。

### 图在讲什么

```
版图抽寄生 R/C
        ↓
read_parasitics my_chip.spef   →  读入 PT（PrimeTime）
        ↓
    ┌───┴───┐
    ↓       ↓
  DRC*     STA
(C_total)  (Delay calculation)
```

| 分支 | 图中含义 | 实际用途 |
|------|----------|----------|
| **读 SPEF** | `read_parasitics my_chip.spef` | 把真实线网 RC 交给 PT |
| **DRC（图中）** | 用 **\(C_{total}\)**（集总负载） | 查 **max capacitance / max transition** 一类电气规则（口语常叫 DRV；不是 Calibre 版图 DRC） |
| **STA** | **Delay calculation** | 用分布/等效 RC 算路径延时 → **setup / hold** |

图中间：FF → 网上的 **R、C** → 门/buffer → 下一个 FF，表示绕线后的真实互连模型。

### 和前面 Route 的关系

| 阶段 | 延时模型 |
|------|----------|
| Placement / CTS / 初 Route | 估计 RC、早期抽取 |
| **RC Extraction（签核）** | 按最终金属/via 抽 **较准 SPEF** |
| PT | 读 SPEF + .lib → 最终 STA / 电气规则检查 |

Innovus 侧常见：`extractRC` → `rcOut`/`spefOut` 出 SPEF；再进 PT `read_parasitics`。

### 一句话

> **RC Extraction 抽出线网 R/C 成 SPEF；PT 读入后既算 \(C_{total}\) 做电气检查，又做 Delay calculation 做 STA。**

---

# ECO

`Timing ECO / Function ECO`

## Timing ECO

![Timing ECO 闭环：StarRC → PT → P&R → 再抽 RC](./images/timing-eco-flow.png)

**Timing ECO** = 签核时序不过时，用 **小改物理实现**（换 size、插 buffer 等）修 setup/hold/DRV，而不是推倒重来整芯片。

## 整个过程（图1 三块 + 闭环）

```
┌─ StarRC ─┐     ┌─ PrimeTime/SI ─┐     ┌─ P&R ─┐
│ RC 抽取   │ ──► │ 时序分析+出ECO  │ ──► │ 灌入ECO │
└────▲─────┘     └────────────────┘     └───┬───┘
     │                                      │
     └──────── 改完再抽寄生、再跑 PT ◄────────┘
```

### 1. StarRC（RC Extraction）

| 项 | 说明 |
|----|------|
| 输入 | **MW**（Milkyway 库/版图库）、**Netlist** |
| 做什么 | **RC Extraction**，抽出互连寄生 |
| 输出 | Net parasitics（SPEF 等）→ 送给 PT |

### 2. PrimeTime / SI（分析 + 决定怎么改）

| 项 | 说明 |
|----|------|
| 输入 | **Library**、**Verilog netlist**、**Timing Constraint（SDC）**、**Net parasitics**（来自 StarRC） |
| 做什么 | Timing Analysis → 找出违例 → **ECO Determination**（size/插 buffer/改驱动等） |
| 关键命令 | **`write_changes`** |
| 输出 | **Tcl ECO change list**（改动脚本） |

### 3. P&R（把 ECO 落到版图）

| 项 | 说明 |
|----|------|
| 输入 | PT 生成的 **Tcl ECO change list** |
| 步骤 | ① **Source ECO file**（读入 PT 的改动）② **legalize placement**（新插的 cell 合法落位）③ **ecoRoute / route_eco**（只重布受影响的 net） |

### 4. 闭环（橙色虚线）

P&R 改完后 **必须再回 StarRC 重抽寄生 → 再跑 PT**，确认：

- 原来的违例是否修好  
- 有没有引入新违例  

> Timing ECO 是 **抽 RC → PT 出脚本 → P&R 落地 → 再抽 RC** 的迭代，不是改一次就结束。

### 一句话（Timing ECO）

> **StarRC 抽寄生 → PT 分析并用 `write_changes` 出 Tcl ECO → Innovus source + legalize + ecoRoute → 再抽 RC 验证。**

---

# Func ECO（功能 ECO）/ Pre-Mask ECO

![Func ECO：网表改连线 + Pre-Mask 流程命令](./images/func-eco-premask.png)

**Functional ECO** = 因功能/逻辑变更改网表（不是纯时序修），再增量更新版图。  
**Pre-Mask ECO** = 掩膜前还能较灵活改逻辑与连线的一类 ECO。

## 图2 上半：改了什么（如何 ECO 的例子）

对比原始网表与 ECO 网表（`tdsp_core.v` vs `tdsp_core_eco.v`）：

| | 原始 | ECO 后 |
|--|------|--------|
| 实例 | `MX2X1 i_5324` | 同实例 |
| **A pin 所接 net** | `p_data_out[14]` | **`p_data_out[15]`** |

即：MUX 的 **A 脚改接到另一条 net**（功能/连线变更）。原理图：A/B、S0、Y 的 MUX 结构不变，只改 A 的连接。

## 图2 下半：Pre-Mask ECO 流程（三条命令）

```tcl
# 1) 用新网表对已有设计做 ECO
ecoDesign tdsp_core.dat tdsp_core tdsp_core_eco.v

# 2) 增量合法化摆放（新/受影响 cell 落位）
refinePlace

# 3) 增量布线（只修受影响连线）
ecoRoute
```

| 命令 | 作用 |
|------|------|
| **`ecoDesign … dat … eco.v`** | 读入原设计数据库 + **ECO 后网表**，识别逻辑/连线差异并更新设计 |
| **`refinePlace`** | 增量 placement / legalize，保证无重叠、在 row 上 |
| **`ecoRoute`** | **增量绕线**，按新连接补线，尽量少动未改部分 |

### Timing ECO vs Func ECO（对比）

| | **Timing ECO** | **Func ECO（本例 Pre-Mask）** |
|--|----------------|-------------------------------|
| 触发 | STA 违例 | 功能/网表变更 |
| 改动来源 | PT `write_changes` | 新写/综合出的 **eco.v** |
| P&R 侧 | source ECO tcl → legalize → ecoRoute | **`ecoDesign` → refinePlace → ecoRoute** |
| 之后 | 常再抽 RC + 再跑 PT | 同样要验证功能 + 时序/DRC |

### 一句话（Func ECO）

> **改网表（如 MUX A 从 `[14]` 改接到 `[15]`）→ `ecoDesign` 灌入 → `refinePlace` → `ecoRoute` 增量落地。**


`Func ECO 流程`

```tcl
# 读取前端 eco 文件
ecoDesign tdsp_core.dat tdsp_core tdsp_core_eco.v 

refinePlace
ecoRoute
```

---

# Interactive ECO：加 Cell 解 Fanout

GUI 手插 buffer 修高扇出的操作说明见独立笔记：

→ [interactive-eco-fix-fanout.md](./interactive-eco-fix-fanout.md)


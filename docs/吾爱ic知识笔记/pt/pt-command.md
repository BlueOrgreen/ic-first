# PT 命令实录：从 `report_constraint` 到 NDR 排查

> 日期：2026-09-06  
> 来源：实操截图整理（picture-tcl）+ 解析  
> 工具：Synopsys PrimeTime（`pt_shell`）+ Cadence Innovus  
> 阶段：STA 找违例 → 细看 path → 回版图看 net → 考虑 NDR

---

## 问题 / 流程（本笔记在讲什么）

1. 用 `report_constraint -all_violators` 扫出 timing 违例（图 1 / 图 2）  
2. 对可疑终点 `report_timing … -nets -input_pins` 细看为何 slack 为负（图 3）  
3. 按 **slack → start/end → skew → data path** 分析；`detail.rpt` 见 **input pin transition 很大**，fanout=1 → 疑 **net delay / net cap**  
4. 回 Innovus `selectNet` / `win`：看 **线长 + 是否走底层** → 用 **special NDR** 修 net cap（加宽/抬层）

---

## 总流程

```
pt_shell:
  report_constraint -all_violators -nosplit > max.rpt
        ↓ 打开 max.rpt，定位违例终点（图1/图2）
  report_timing -to <endpoint> -nets -input_pins -transition_time > detail.rpt
        ↓ 分析 slack / start·end / skew / 大 delay（图3–5）
Innovus:
  selectNet <net> ; win
        ↓ 线不长但走底层 → 设 NDR 加宽/加间距/抬高层
```

---

## 1. 先扫违例：`report_constraint`

```tcl
pt_shell> report_constraint -all_violators -nosplit > max.rpt
pt_shell> sh gvim max.rpt
```

| 部分 | 含义 |
|------|------|
| `report_constraint` | 按约束类型汇总（setup/hold、max_delay/min_delay、DRV 等） |
| `-all_violators` | **只列出违例**（slack &lt; 0 等） |
| `-nosplit` | 长行不折行，方便 `gvim` / 脚本搜 |
| `> max.rpt` | 写入文件（本例文件名 `max.rpt`） |
| `sh gvim max.rpt` | 在 pt_shell 里调系统 `gvim` 打开报告 |

### 图 1：`max.rpt` 总览（多类违例）

![max.rpt 总览：多组 setup/hold 违例](./images/pt-max-rpt-overview.png)

报告里会按 group 分段，例如：

| 区块（示意） | 例子 | 怎么看 |
|--------------|------|--------|
| 输出口 setup 等 | `biu_*_o`、slack 约 −0.12～−0.27 | 先记有哪些大违例 |
| `max_delay/setup ('reg2reg')` | 某 `…/D`，slack **−0.001** | 浅违例 |
| `min_delay/hold ('in2reg')` | `…/CDN`，slack 约 **−0.46** | hold 很重，另案处理 |

### 图 2：盯上 `reg2mem` → `A[6]`

![reg2mem：u_tlb_bank*/A[6] setup 违例](./images/pt-max-rpt-reg2mem-a6.png)

本例重点（`max_delay/setup ('reg2mem' group)`）：

| Endpoint | Slack |
|----------|-------|
| `u_ca7caches_tlb_rams/u_tlb_bank10/A[6]` | **−0.005 (VIOLATED)** ← 下文细查 |
| `…/u_tlb_bank01/A[6]` | −0.003 |
| `…/u_tlb_bank11/A[6]` | −0.001 |
| `…/u_tlb_bank00/A[6]` | −0.001 |

→ 选最差之一：`…/u_tlb_bank10/A[6]`，继续 `report_timing -to`。

---

## 2. 细查该终点：`report_timing`

```tcl
pt_shell> report_timing -to u_ca7caches_tlb_rams/u_tlb_bank10/A[6] \
    -nets -input_pins -transition_time > detail.rpt
```

（终端直接看、不写文件时也可去掉 `> detail.rpt` / `-transition_time`。）

| 部分 | 含义 |
|------|------|
| `-to …/A[6]` | 只报结束于该 **Macro 地址脚** 的 path |
| **`-nets`** | 路径上打出 **net 名**（后面好 `selectNet`） |
| **`-input_pins`** | 打出各级 **input pin**（net → 进哪只脚） |
| `-transition_time` | 各点 **slew / transition** |
| `> detail.rpt` | 详细报告落盘 |

**一句话：** 不是直接 `-through` 某根 net，而是以终点 pin 拉整条 path；`-nets` 让你在 path 里看见每段 net 的 delay。

### Hold：`-delay_type min` + `-to …/D`

```tcl
pt_shell> report_timing -to xxx/D -delay_type min
```

| 部分 | 含义 |
|------|------|
| `-to xxx/D` | 只报 **到达该 FF/单元的 D pin** 的 path（endpoint = `xxx/D`） |
| **`-delay_type min`** | 报 **min delay** 路径 → 即 **hold** 检查口径 |

**一句话：** `report_timing -to xxx/D -delay_type min` = 报 **到达 `xxx` 的 D 脚** 的 **hold path**。

对照：

| 写法 | 报什么 |
|------|--------|
| `report_timing -to xxx/D`（默认常为 max） | 到该 D 的 **setup** path |
| `report_timing -to xxx/D -delay_type min` | 到该 D 的 **hold** path |
| `report_timing -to xxx/D -delay_type max` | 显式指定 setup / max |

（可再加 `-nets`、`-input_pins`、`-path_type full_clock` 等，与 setup 细查相同。）

### ECO：`insert_buffer`（在指定 pin 后插 buffer）

![pt_shell insert_buffer](./images/pt-insert-buffer.png)

```tcl
pt_shell> insert_buffer u_cortexa7noram/u_ca7dcu/U5907/ZN BUFFD6BWP40P140LVT
```

| 部分 | 含义 |
|------|------|
| `insert_buffer` | PT 交互 / ECO：在网表里 **插入一颗 buffer** |
| `u_cortexa7noram/u_ca7dcu/U5907/ZN` | 挂接位置：该 cell 的 **输出脚 ZN**（在此后插 buf） |
| `BUFFD6BWP40P140LVT` | 插入的库单元（本例 **LVT**、驱动档 D6） |

**一句话：** 在 `U5907/ZN` 后插一颗 `BUFFD6BWP40P140LVT`，常用于修 transition / 分段长线 / 垫 delay（视 setup 或 hold 目标选型）。改完通常再 `report_timing` 复查，并用 `write_changes`（或项目 ECO 流程）回 Innovus。

---

## 3. 读 `detail.rpt`：分析顺序（图 3）

![detail.rpt：到 A[6] 的 setup path，slack −0.005](./images/pt-detail-rpt-path.png)

本例摘要：

| 项 | 值 |
|----|-----|
| **Startpoint** | `u_cortexa7noram/u_ca7tlb/mbist_en_reg/CP`（`CLKIN` rise） |
| **Endpoint** | `u_ca7caches_tlb_rams/u_tlb_bank10/A[6]` |
| Path type | **max / setup** |
| Data arrival | **1.100** |
| Data required | **1.095** |
| **Slack** | **−0.005 (VIOLATED)** |

### 建议按这几方面看

| 顺序 | 看什么 | 本例 |
|------|--------|------|
| **1. Slack** | 负多少、是否 VIOLATED | −0.005，浅但确实违例 |
| **2. Start / End** | 谁 launch、谁 capture | FF `mbist_en_reg` → TLB RAM `A[6]`（reg2mem） |
| **3. Skew / 时钟** | launch vs capture latency、uncertainty、CRPR | launch 网络约 0.364，capture 约 0.341；uncertainty −0.090 等 |
| **4. Data path 大 delay** | Incr 是否异常大（cell 或 net） | 见下图 4 / 图 5 |

违例大时尤其盯 **data path** 里 Incr 很大的几级。

---

## 4. `detail.rpt`：input pin 的 transition 很大

![input pin transition 很大（约 0.205）；fanout=1](./images/pt-detail-rpt-large-input-transition.png)

在 `detail.rpt`（`-nets -input_pins -transition_time`）里常会看到某一级 **input pin 的 transition（slew）偏大**。

本图片段：

| 项 | 内容 |
|----|------|
| Net | `u_cortexa7noram/u_ca7tlb/n2581` |
| **Fanout** | **1** |
| Input pin | `…/U3419/A1`（`AOI32D1BWP40P140LVT`） |
| 高亮 transition | 约 **0.205**（该脚输入边沿很钝） |
| 同级 Incr 等 | 约 `0.153 &`、`0.967 r`（含互连贡献） |
| 下一级 | `…/U3419/ZN`（该 cell 输出） |

### 为什么盯 input transition

> **下一级 cell 的 output transition / delay，跟本级 input transition 和 output load 强相关。**

| 因素 | 影响 |
|------|------|
| **Input transition 大（边沿钝）** | 查表 delay 变大；本级输出 slew 也容易变差 |
| **Output load 大** | 带不动 → 输出 transition 更差、delay 更大 |

所以 path 上某处 **input transition 很大**，往往是「前级驱动弱 / 前段 net RC 大」的信号，要继续往前拆。

也可对照旧图：path 里 Incr 偏大的一级（约 0.153 量级）：

![data path 中 Incr 很大的一级](./images/pt-detail-large-cell-delay.png)

---

## 5. Fanout=1 仍差 → 更像 net delay / net cap

![n2581 net：Incr 约 0.153](./images/pt-detail-net-n2581-delay.png)

![n2581 fanout = 1](./images/pt-detail-net-fanout1.png)

| 观察 | 判断 |
|------|------|
| **Fanout = 1** | 不是「一拖多」扇出爆炸 |
| Input transition / net 段 Incr 仍很大 | 负载个数少，却 RC/delay 重 |
| **更可能原因** | **这条 net 的寄生大**（线电阻、线电容、走底层、绕线形状等）→ **net delay / net cap** 问题 |

**推断：** fanout 小却 transition/delay 大 → 优先怀疑 **net**，而不是再插一堆 buffer 去「拆扇出」。

下一步：把 net 名（本例 `…/n2581`）拿到 **Innovus**，选中看物理形态。

---

## 6. 回 Innovus：`selectNet` 看线长与是否走底层

```tcl
innovus 42> selectNet u_cortexa7noram/u_ca7tlb/n2581
innovus 43> win
```

![selectNet + win](./images/innovus-selectnet-win.png)

确认当前选中：

```tcl
innovus 47> dbGet selected.net.name
```

【回显】`u_cortexa7noram/u_ca7tlb/n2581`

![dbGet selected.net.name](./images/innovus-dbget-selected-net.png)

### 在版图上重点看两件事

| 看什么 | 为何 |
|--------|------|
| **线长** | 是否超长；本例结论常是 **线并不长** |
| **走线层** | 是否大量在 **M2/M3 等底层**（R/C 更大） |

### 版图结论（本例）

| 现象 | 判断 |
|------|------|
| **线并不长** | 不是单纯「超长线」 |
| 走线在 **M2 / M3 等底层** | 底层 RC 大 → **短线仍大 delay / 大 transition** |
| 根因归纳 | **Net cap（及线阻）偏大**，不是 fanout |

---

## 6.1 解决办法：用 Special NDR 修 net cap

目标：降低该 net（或同类关键 data net）的 **有效 R/C**，改善 input transition 与 path delay。

| 手段 | 作用 |
|------|------|
| **Special NDR**（Non-Default Rule） | 对该 net 指定更宽线宽、更大间距，必要时约束到 **更高金属层** |
| 加宽 / 抬层 | 降电阻、降电容（相对底层窄线） |
| 加间距 | 减邻线耦合、改善可布性/SI |

操作顺序（概念）：

```
detail.rpt 看到 input transition 大 + fanout=1
        ↓
记下 net 名 → Innovus selectNet / win
        ↓
确认线长、是否走底层
        ↓
对该 net（或规则匹配的一类 net）设 special NDR
        ↓
ecoRoute / 重布受影响 net → 再抽 RC → 回 PT 复查
```

> NDR 思路与 CTS trunk 类似（加宽加间距降 RC），见 [CTS · 时钟 NDR](../cts/cts-command.md)、[面试 · 高层走线](../../面试汇总/21-high-layer-routing-pros-cons.md)。具体 `set_route_attributes` / `create_ndr` 等以项目脚本为准。

---

## 7. 命令速查（本笔记用到的）

### PrimeTime

```tcl
report_constraint -all_violators -nosplit > max.rpt
sh gvim max.rpt

看到有violation直接先
report_timing -to u_ca7caches_tlb_rams/u_tlb_bank10/A[6] \
    -nets -input_pins -transition_time > detail.rpt

# hold 到某 FF 的 D
# report_timing -to xxx/D -delay_type min

# ECO 插 buffer（示例）
insert_buffer u_cortexa7noram/u_ca7dcu/U5907/ZN BUFFD6BWP40P140LVT
```

### Innovus

```tcl
selectNet u_cortexa7noram/u_ca7tlb/n2581
win
dbGet selected.net.name
# 随后：对该 net / 同类 net 设 NDR（按项目脚本）
```

---

## 8.PT 中 查看功耗、leakage

```tcl
pt_shell
printvar *power*

set power_enable_analysis true
report_power
```

---

## 一句话收口

> **detail.rpt 见 input transition 大 → 输出 slew/delay 跟 input transition + load 有关；fanout=1 仍差则疑 net → selectNet 看线长与是否底层 → special NDR 降 net cap。**

这是偏 **data path / 互连** 的修法（**方案 1**）。若改为 **缩短 launch clock tree**：

→ **[方案 2：缩短 Launch Clock Path 修 Setup](./setup-shorten-launch-clock.md)**（先查该 FF `/D` 的 setup margin，再用 `-path_type full_clock` 跳过 inv/buf）。

---

## 相关笔记

- [方案 2：缩短 Launch Clock Path 修 Setup](./setup-shorten-launch-clock.md)
- [DMSA 与 ECO 四步流程](../eco/dmsa-eco-flow.md)
- [Memory Hold · DMSA 后 Clock ECO 做短树](./memory-hold-dmsa-clock-eco-shorten.md)
- [Setup 负 slack · full_clock 与做长 Capture](./setup-full-clock-lengthen-capture.md)
- [CTS 命令集合](../cts/cts-command.md) —— NDR / `ccopt_design` / clock routing
- [面试 · 高层走线](../../面试汇总/21-high-layer-routing-pros-cons.md)
- [STA 输入文件](../../21-sta-input-files-入门.md)
- [Timing 分析与问题 Path](../../面试汇总/06-timing-analysis-problematic-paths.md)
- [net 长与 Transition / Buffer](../2026_08_04/net-long-transition-buffer.md)

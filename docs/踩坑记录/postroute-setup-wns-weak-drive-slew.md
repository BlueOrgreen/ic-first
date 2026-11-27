# PostRoute Opt 后：reg2reg setup WNS 很大——线不长，弱驱 + 大 transition

> 日期：2026-09-14  
> 更新：2026-09-14（补：查驱动 / size up / 插 BUF；线长或底层走线导致 delay 大的修法）  
> 来源：实操踩坑记录（`timeDesign -postRoute` path 报告 + 版图高亮）  
> 阶段：PostRoute / `optDesign -postRoute -setup` 之后  
> 设计：`cortexa7core`（view：`cortexa7core_view_cmax`）  
> 工具：Cadence Innovus

---

## 问题

做完 Route 再跑 `optDesign -postRoute -setup` 后，`timeDesign` 报 **reg2reg setup Path 1（WNS）slack ≈ −0.302 ns**。  
同批还有**好几条 slack &lt; 100 ps** 的 path——要不要一条一条手修？根因是绕线太长吗？

---

## 现象

![Path 1 汇总：slack −0.302](./images/postroute-setup-wns-path1-summary.jpg)

| 项 | 本例 |
|----|------|
| 命令 | `timeDesign -postRoute -pathReports -slackReports -numPaths 50 -prefix postRoute_opt_setup -outDir ../report/postRoute1` |
| Path Groups | `{reg2reg}` |
| Slack | **−0.302 ns**（Arrival 1.463 / Required 1.161；Phase Shift 1.250 ≈ 800 MHz） |
| Beginpoint（Launch） | `…/u_dpu_de/FPU1_decoder_fsm_jfn_reg_reg_0_/Q` |
| Endpoint（Capture） | `…/u_dpu_ctl/FPU1_u_dpu_special_vmuld_fr1_fw0_rd_hzd_iss_reg/D` |
| Uncertainty | 0.090 ns（预算本身偏紧） |

---

## 一步步排查

### ① 读 Path 1 汇总，抄 begin / end

先确认是 **setup / reg2reg / 哪两个 FF**，后面高亮、定点 ECO 都用这对 pin。

### ② 顺着 Timing Path 表往下翻，盯 Incr / Trans 异常大的级

不要先猜“线太长”。在 data path 里找：

- **Incr Delay 突然很大**的 cell  
- **Transition（slew）输出突然变差**的级  

本例热点：

![U2038：Trans 0.415 / Incr 0.367](./images/postroute-setup-wns-u2038-hotspot.jpg)

| 热点 | 现象 | 量级 |
|------|------|------|
| **`U2038`（`NR2D1BWP40P140`）** | `A1` Trans≈0.116 → `ZN` Trans≈**0.415**；单级 **Incr≈0.367 ns** | **alone 就超过整条 −0.302** |
| 前级 `U1117`（FO≈17）→ `U1122`/`U1124`（D1） | 高扇出进弱 NAND，slew 已变差 | Incr 约 0.12 / 0.06 / 0.08 |
| 后级 `U7688`/`U7691`（OAI/AOI D1） | 吃烂边沿继续放大 delay | Incr 约 0.17 / 0.12 |

整段在 `u_dpu_de` → `u_dpu_ctl`，级数多、多为 **D1** 复杂门；预算里再扣 90 ps uncertainty，有效窗口约 1.16 ns，一处 0.37 ns 级就足以打穿。

> 报告里 **Source Insertion Delay −0.371**、前面一长串 CTS inv，是 launch 时钟树/建模；本例大违例主因仍在 **数据侧弱驱 + transition 链式放大**，不是先怀疑 clock 树。

### ③ 版图高亮这条 path，判断是不是“物理线太长”

```tcl
report_timing \
  -from u_cortexa7noram/u_ca7dpu/u_dpu_de/FPU1_decoder_fsm_jfn_reg_reg_0_/Q \
  -to   u_cortexa7noram/u_ca7dpu/u_dpu_ctl/FPU1_u_dpu_special_vmuld_fr1_fw0_rd_hzd_iss_reg/D \
  -machine_readable > postRoute_wns1

load_timing_debug_report postRoute_wns1
highlight_timing_report -path 1
win
```

也可对热点 cell 直接选中：

```tcl
selectInst u_cortexa7noram/u_ca7dpu/u_dpu_de/U2038
```

本例高亮结果：

![版图高亮：线不长](./images/postroute-setup-wns-highlight-short-wire.jpg)

**线不长、局部有折一下** → 不是“跨 die 绕线 RC”为主因；对应报告里的 **逻辑级数多 + 弱驱爆 delay**。

| 高亮形态 | 含义 | 对策方向 |
|----------|------|----------|
| 横跨大半 die | placement / 超长线 | 挪 cell / 回 floorplan |
| 附近但严重绕圈 | congestion / detour | 疏密度、改 route |
| **局部、红点一串、线不长（本例）** | **逻辑深度 / 驱动 / slew** | **size / 插 buf；必要时回综合** |

---

## 根因（一句话）

> **PostRoute setup WNS 大，但版图线不长 → 主因是 data path 弱驱（如 NR2D1）导致 transition 炸、单级 delay 吃掉大半周期；同批多条 slack &lt; 100 ps 也不该一条条手点，应先批量 opt / DMSA，再对顽固热点定点 ECO。**

---

## 怎么修（不要一条一条手修）

### 原则

| 情况 | 做法 |
|------|------|
| 很多条、slack 都差不多差一点（&lt; 100 ps） | **批量** `optDesign` / 之后 **DMSA `fix_eco_timing -type setup`** |
| 几条共享同一热点（同 cell / 同 net，如都经 `U2038`） | **修热点一次**，常带多条 |
| 只剩 1～3 条、根因清楚 | **定点** size / 插 buffer + `ecoRoute` |
| 逻辑级数本身塞不进周期 | 工具难救 → 回综合 / 架构 |

### 推荐顺序

```
① 批量：optDesign -postRoute -setup（可再 -incr）
        ↓
② timeDesign：看还剩几条、是否仍同一类热点
        ↓
③ 定性：弱驱 / 线长 / 底层走线 → 选对应修法（见下）
        ↓
④ 定点 ECO → refinePlace → ecoRoute → 再 report_timing
        ↓
⑤ Signoff：PT DMSA → pteco → RC → 再 PT → 收敛后 chipFinish
```

**① 批量（主手段）** —— 已跑过一轮 setup 仍差一点时：

```tcl
setOptMode -fixDrc true -fixFanoutLoad true
optDesign -postRoute -setup -incr
timeDesign -postRoute -pathReports -slackReports -numPaths 50 \
  -prefix postRoute_opt_setup2 -outDir ../report/postRoute
```

**⑤ Signoff 批量** —— Innovus 后仍剩一批：DMSA `fix_eco_timing -type setup -method size_cell` → `write_changes` → `pteco.tcl` → RC → 再 PT。

---

## 定点修法 A：弱驱导致 slew 大（本例主因）

### A.1 怎么查看驱动（会不会 D1 太小）

```tcl
# 选中热点 net（U2038/ZN 驱动的 n12505）
deselectAll
selectNet u_cortexa7noram/u_ca7dpu/u_dpu_de/n12505

dbGet selected.drivers          ;# 驱动脚 → 应为 …/U2038/ZN
dbGet selected.loads            ;# 负载脚
dbGet selected.numLoads         ;# fanout

# 驱动 cell 型号（看 D1 / D2 / …）
dbGet [dbGet -p top.insts.name u_cortexa7noram/u_ca7dpu/u_dpu_de/U2038].cell.name
# → NR2D1BWP40P140

report_net -connections u_cortexa7noram/u_ca7dpu/u_dpu_de/n12505
```

| 观察 | 判断 |
|------|------|
| 驱动是 **D1**（如 `NR2D1`） | 驱动力弱 |
| 输入 Trans 还行（~0.1），**输出 Trans 突然很大**（~0.4） | **本级驱不动负载** → slew 钝 → cell delay 爆 |
| Fanout 不大但 Trans 仍差 | 仍可能是弱驱，或净负载/线型差（再结合版图） |

**口诀：** 输入边沿还行、输出边沿炸 → 优先 **size up 本级** 或在 **ZN/net 上插 BUF**。

### A.2 Size up（D1 → D2 / D4）

把 `U2038` 换成同功能、更大 drive 的 NOR（**只换 NR2Dx，不要换成 ND2/BUF**，逻辑会变）。

```tcl
# 确认当前
dbGet [dbGet -p top.insts.name u_cortexa7noram/u_ca7dpu/u_dpu_de/U2038].cell.name

# 查库里同系列（按库名微调）
get_db lib_cells *NR2D*BWP40P140*

# 先 D1 → D2；不够再 D4
ecoChangeCell \
  -inst u_cortexa7noram/u_ca7dpu/u_dpu_de/U2038 \
  -cell NR2D2BWP40P140

refinePlace -preserveRouting true
checkPlace
setNanoRouteMode -routeWithEco true
setNanoRouteMode -drouteEndIteration 20
ecoRoute
```

**GUI：** `selectInst …/U2038` → **Interactive ECO → Change Cell** → 选 `NR2D2BWP40P140`（或 D4）→ Apply → 再 `ecoRoute`。

| 步骤 | 建议 |
|------|------|
| 先试 | **D1 → D2** |
| 仍差 | **D2 → D4** |
| 摆不下 / DRC | 改小一档，或改走下面「插 BUF」 |

### A.3 在 `ZN` / `n12505` 上插 Buffer

不换逻辑门、用更强 BUF 扛负载（与 size up 二选一或配合）。

1. `selectNet …/n12505`（或先选 `U2038/ZN`）
2. **ECO → Interactive ECO → Mode**（Prefix=`ECO`，Honor Don't Use / Fixed 按项目）
3. **Add Repeater**：Net = Get Selected；Terminals = All Terminals  
4. **New Cell**：如 `BUFFD2BWP40P140` / `BUFFD4BWP40P140`（**用 BUF，不要用 INV**，除非确认极性）  
5. Location：靠近 **`U2038/ZN` 不远处**，或相对线长 **0.3～0.5**  
6. Eval → Apply → `refinePlace` → `ecoRoute`

复查：

```tcl
report_timing \
  -through u_cortexa7noram/u_ca7dpu/u_dpu_de/U2038/ZN \
  -max_paths 5

report_timing \
  -from u_cortexa7noram/u_ca7dpu/u_dpu_de/FPU1_decoder_fsm_jfn_reg_reg_0_/Q \
  -to   u_cortexa7noram/u_ca7dpu/u_dpu_ctl/FPU1_u_dpu_special_vmuld_fr1_fw0_rd_hzd_iss_reg/D
```

看 `U2038/ZN` 与下游 **Trans / Incr**、整条 slack 是否下来。

`修完后再报 setup timing 只剩下 -30 ps了` `报告中的hold 在 10ps内，没什么问题`

---

## 定点修法 B：线长 或 底层走线导致 delay 大

高亮 / `selectNet` 后若表现为 **线很长**，或 **线不长但大量走 M2/M3 等底层**（R/C 大），主因是 **net RC / net cap**，不只是 D1。

### B.1 怎么确认

```tcl
# 用 path 报告里的 net 名（本例热点网为 n12505；其它 path 换成对应 net）
selectNet u_cortexa7noram/u_ca7dpu/u_dpu_de/n12505
win
dbGet selected.net.name
```

| 版图现象 | 判断 |
|----------|------|
| **横跨 die / 绕很大一圈** | **线长** → net delay 大；下游 Trans 也会钝 |
| **线不长，但金属多在 M2/M3** | **底层走线** → 短线仍可能大 R/C、大 transition |
| Fanout=1 但 net 段 Incr / 下游 input transition 仍很大 | 更像 **net 寄生**，不是扇出爆炸 |

### B.2 线太长时怎么修

| 手段 | 做法 | 说明 |
|------|------|------|
| **中间插 repeater** | Interactive ECO → Add Repeater，Location 在线中点（相对线长 ~0.5） | 切成长线为多段短线，降 RC、拉陡边沿（见 [加 Buffer 加快 Data](../吾爱ic知识笔记/setup_opt/buffer-speedup-data.md)） |
| **加强驱动** | 对 driver **size up**，或靠近 driver 插强 BUF | 长线更需要驱动力 |
| **缩短物理距离** | 挪 launch/capture 或中间逻辑（place/ECO），严重则回 floorplan | 治本；代价大 |
| **减 detour** | 疏 congestion、`ecoRoute` / 局部重布，避免硬绕宏 | 高亮呈 U/C 形绕宏时考虑 |

```tcl
# 插完 / 改完后同样要：
refinePlace -preserveRouting true
checkPlace
setNanoRouteMode -routeWithEco true
ecoRoute
```

### B.3 底层走线（短线仍差）怎么修

目标：降该 net 的有效 **R/C**——**加宽、加间距、抬到更高金属层**。

| 手段 | 作用 |
|------|------|
| **Special NDR** | 对该 net（或一类关键 net）设非默认线宽/间距，并可约束走高层 |
| **ecoRoute / 重布该 net** | 让新 NDR 真正落到金属上 |
| 再抽 RC → 回 PT/`timeDesign` | 确认 transition / net delay 下降 |

操作顺序：

```
path 报告锁定 net（fanout 小 + transition/net delay 大）
        ↓
Innovus：selectNet + win → 确认线长、是否走底层
        ↓
对该 net 设 special NDR（加宽 / 抬层；具体 create_ndr / set_route_attributes 以项目脚本为准）
        ↓
ecoRoute（或只重布该 net）→ 再抽 RC → 复查 timing
```

> 细节与命令实录见：[PT：constraint→timing→选 net→NDR](../吾爱ic知识笔记/pt/pt-command.md)。NDR 思路同 CTS trunk（加宽加间距降 RC）。

### B.4 弱驱 vs 线长/底层：怎么选修法

| 证据 | 优先修法 |
|------|----------|
| D1 + 输入 Trans 正常、输出 Trans 炸；**线短**（本例） | **Size up** 或 **靠近 ZN 插 BUF** |
| **线很长** / 高亮绕一大圈 | **中点插 repeater** + 必要时 size up；考虑挪 cell |
| 线不长、**走 M2/M3**、fanout 小仍差 | **Special NDR 抬层/加宽** + ecoRoute |
| 多条 path 都差一点 | 先 **批量 optDesign / DMSA**，再对剩余热点定点 |

---

## 经验总结

| 要点 | 内容 |
|------|------|
| 先读报告数字 | 找 **Incr / Trans 异常大的级**，再决定是否高亮 |
| 再查驱动 | `dbGet …cell.name` + drivers/loads；D1 + 输出 slew 炸 → 弱驱 |
| 高亮定性 | **线长 vs 底层 vs 逻辑/驱动**；三种修法不同 |
| 多条差 path | **先批量 opt / DMSA**，再定点修共享热点 |
| 单级就能打穿 WNS | 如本例 `NR2D1` 单级 ~0.37 ns &gt; 整条 −0.302 |

一句话：

> **Setup 大违例先抓爆 delay/slew 的门并查驱动档位；高亮区分弱驱、线长、底层走线——弱驱就 size/插 BUF，线长就中点插 repeater，底层就 NDR 抬层加宽。多条 &lt; 100 ps 先批量 opt，不要一条条手修。**

---

## 相关笔记

- [PostRoute Opt 脚本](../吾爱ic知识笔记/routing/route-opt-task.md) —— `optDesign -postRoute -setup/-hold`
- [Placement：report_timing → load → highlight](../命令集合/placement-command.md) —— 高亮命令出处
- [Interactive ECO 插 Buffer](../innovus/interactive-eco-insert-buffer-gui.md) —— Add Repeater GUI
- [加 Buffer 怎么加快 Data Path](../吾爱ic知识笔记/setup_opt/buffer-speedup-data.md) —— 长线切段为何能变快
- [PT：constraint→timing→选 net→NDR](../吾爱ic知识笔记/pt/pt-command.md) —— 底层走线 / special NDR
- [DMSA `run_dmsa.tcl` 四步](../吾爱ic知识笔记/DMSA/run-dmsa-tcl-four-steps.md) —— Signoff 批量修 setup
- [`pteco.tcl`：PT→Innovus 落地](../吾爱ic知识笔记/DMSA/pteco-tcl-refineplace-ecoroute.md) —— 转 ECO → refinePlace → ecoRoute → 再 RC/PT
- [PT：缩短 Launch Clock 修 Setup](../吾爱ic知识笔记/pt/setup-shorten-launch-clock.md) —— 数据侧修不动时的对偶思路
- [`ecoRoute` 做什么](../吾爱ic知识笔记/eco/ecoroute.md) —— 定点改完后增量布线

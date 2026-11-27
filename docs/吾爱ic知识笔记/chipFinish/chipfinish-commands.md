# ChipFinish 实操命令实录（截图识别）

> 日期：2026-08-29  
> 更新：2026-09-05（增补 `deleteFiller -prefix Filler` 解析）；2026-08-29（增补「导出目的」问答；更正：DEF 用途为 RC 抽取）  
> 来源：实操截图识别整理（picture-tcl）  
> 阶段：Chip Finish

---

## 说明

两张实操截图的命令转录，**只整理命令本身，不做逐条解析**：

- **图 1**：restore 设计 → 插 Decap → 插 Filler → globalNetConnect → 验证 → 存盘 → 导 netlist
- **图 2**：导 DEF → 导 GDS2 → 存盘

---

## 图 1：插 decap / filler + 验证 + 导 netlist

![插 decap/filler 与导 netlist 脚本](./images/chipfinish-fill-decap-filler.jpg)

```tcl
restoreDesign ../save/eco.enc.dat cortexa7core

#===== add decap cell =====
set decap_cell "DCAP32BWP40P140 DCAP16BWP40P140 DCAP8BWP40P140"
setFillerMode -diffCellViol true -doDRC true  -corePrefix DeCap -core {DCAP32BWP40P140 DCAP16BWP40P140 DCAP8BWP40P140}
addFiller

#===== add filler cell =====
set filler_cell "FILL64BWP40P140 FILL32BWP40P140 FILL16BWP40P140 FILL8BWP40P140 FILL4BWP40P140 FILL3BWP40P140 FILL2BWP40P140"

setFillerMode -diffCellViol true -doDRC true  -corePrefix Filler  -core {FILL64BWP40P140 FILL32BWP40P140 FILL16BWP40P140 FILL8BWP40P140 FILL4BWP40P140 FILL3BWP40P140 FILL2BWP40P140}
addFiller

globalNetConnect VDD -type pgpin -pin {VDD} -inst *
globalNetConnect VSS -type pgpin -pin {VSS} -inst *

verifyConnectivity -type all -error 1000 -warning 50
verify_drc
verify_PG_short -no_routing_blk

saveDesign ../save/eco_fill_std.enc

#===== output netlist =====
saveNetlist ../data/cortexa7core.vg
saveNetlist ../data/cortexa7core_lvs.vg \
        -includePhysicalCell {DCAP32BWP40P140 DCAP16BWP40P140 DCAP8BWP40P140} \
        -excludeLeafCell \
        -includePowerGround \
        -flattenBus
```

> **转录注记**
> - 原图中 `-core {… FILL4BWP40P14` 与下一行行首的 `0 FILL3BWP40P140 …}` 是同一行被窗口宽度折断，此处已拼回 `FILL4BWP40P140`。
> - `set decap_cell` / `set filler_cell` 两行定义的变量，后续 `setFillerMode` 里用的是字面列表（未引用 `$decap_cell` / `$filler_cell`）——照图转录，未作"修正"。

### 解析：`deleteFiller -prefix Filler`

图 1 插 filler 时用了 `-corePrefix Filler`；后面若要**清掉这批 filler**（再 ECO、再 place、或重插），对应命令是：

```tcl
deleteFiller -prefix Filler
```

| 部分 | 含义 |
|------|------|
| **`deleteFiller`** | 删除已插入的 **filler / decap 类填充单元**（不是删逻辑 std cell） |
| **`-prefix Filler`** | 只删实例名带此前缀的那一批——与 `setFillerMode -corePrefix Filler` / `addFiller` 写入时的前缀**对齐** |

和本脚本插 cell 前缀的对应关系：

| 插入时 | 删除时 |
|--------|--------|
| `setFillerMode … -corePrefix Filler` + `addFiller` | `deleteFiller -prefix Filler` |
| `setFillerMode … -corePrefix DeCap` + `addFiller` | `deleteFiller -prefix DeCap` |


**插 decap 的作用**

VDD与CSS间的去耦电容但愿，用来防止瞬间大电流和降低IR Drop，但是会有leakage问题

**为什么要删：**

- Filler 占满 row 空隙；ECO 插 buffer、legalize、再 place 前若不删，**站点被占满**，新 cell 难落位。
- ChipFinish 常：**先删旧 filler → 做完 ECO/改版 → 再 `addFiller` 重填**。
- 只删 `Filler` 前缀时，**`DeCap` 那批可保留**（除非也执行 `deleteFiller -prefix DeCap`）。

> 注意：`deleteFiller` / `removeFiller` 在部分脚本里混用，以当前 Innovus 版本 `man deleteFiller` 为准；本笔记按常见 **`deleteFiller -prefix …`** 写法解析。

---

## 图 2：导出 DEF / GDS2 + 存盘

![导出 DEF/GDS 脚本](./images/chipfinish-output-def-gds.png)

```tcl
#===== output def =====
set lefDefOutVersion 5.8
defOut -floorplan -netlist -routing ../data/cortexa7core.def


#===== output gds2 =====
setStreamOutMode -version 600
setStreamOutMode -textSize 0.1
setStreamOutMode -virtualConnection false
setStreamOutMode -uniquifyCellNamesPrefix true
setStreamOutMode -SEvianames true

streamOut ../data/cortexa7core.gds2 \
        -mapFile /data/tech/gdsout_5X2Y2Z_innovus.map \
        -libName DesignLib \
        -units 1000 \
        -mode ALL

saveDesign ../save/chipfinish.enc
```

> **转录注记**
> - `-SEvianames` 拼写照图转录；引用前建议与所用版本 Innovus 手册核对大小写。
> - 图顶部另有一行被截断的残缺文字，不可辨识，未转录。

---

## 增补问答：这些导出分别为了什么

### 1. `saveNetlist` 为什么要导两份网表？

1分 pt 用的 netlist（不到PG），一份lvs用的 netlist（带PG）

两份网表**去向不同**： 

| 网表 | 去向 / 目的 |
|------|------------|
| `cortexa7core.vg` | 纯逻辑门级网表 → 交给 **PT 做 signoff 时序分析**（配 StarRC 抽的 SPEF 一起读），也是后续 ECO / 形式验证的基准源网表 |
| `cortexa7core_lvs.vg` | 专给 **Calibre LVS** 当源网表（source）——版图侧（GDS 抽取）和源网表两侧比对 |

`_lvs.vg` 挂的四个选项逐个拆开，全是为 LVS 服务的：

| 选项 | 为什么 LVS 需要 |
|------|----------------|
| `-includePowerGround` | LVS 要查 PG 连通性，网表里必须带 VDD / VSS |
| `-includePhysicalCell {DCAP…}` | GDS 版图里 **decap 是真实器件**（MOS 电容），源网表不带它就对不上；filler 内部无器件、可忽略，所以只点名 DCAP |
| `-excludeLeafCell` | 其余无逻辑的物理叶子单元默认剔除，再用上一条把 DCAP 加回来 |
| `-flattenBus` | 总线拍平成逐位标量名，避免总线展开歧义造成 LVS 误报 |

### 2. `defOut` 出的 DEF 是为了什么？

> 原话（更正）：**DEF 是为了做 RC 抽取**（StarRC）。先前误记为「做 Calibre DRC」，已更正。

RC 抽取（StarRC）的输入三件套——**门级网表 + DEF + 工艺/抽取规则**：

| 输入 | 提供什么 |
|------|----------|
| `.vg` 网表 | 逻辑连接（哪条 net 连哪些 pin） |
| **DEF** | 物理几何：`-floorplan`（die / row / track）、`-netlist`（单元摆放）、`-routing`（金属层 / 线宽 / 过孔）——寄生 R、C 全从这些几何算出来 |
| 工艺文件 / mapping | 每层金属的 R/C 参数（ITF → nxtgrd 一类） |

数据流闭环：

```
defOut 的 DEF + saveNetlist 的 .vg
        ↓
StarRC：make run_bc / run_wc
        ↓
BC / WC SPEF
        ↓
PT：read_parasitics → report_annotated_parasitics → signoff STA
```

整套导出的分工一句话：

> **`.vg` 管 PT 时序、`_lvs.vg` 管 Calibre LVS、DEF 管 StarRC RC 抽取、GDS 管 Calibre DRC / LVS。**

相关：[StarRC `make run_bc` / `run_wc`（DEF + 网表 → SPEF → PT）](../starrc/starrc-make-run-bc.md)、[ChipFinish 后 Calibre DRC 实例（DIODMY / OD.S.14）](../排查记录/chipfinish-drc-diodmy-ods14.md)

---

## 相关笔记

- [Chip Finish 是什么](./what-is-chipfinish.md) —— 本阶段总览与流程位置
- [插 filler 和插 dummy 分别解决什么](./filler-cell-vs-dummy-metal.md) —— 图 1 中 filler / decap 的「为什么」
- [Decap Cell](../2026_07_19/decap-cell.md) —— `addFiller` 写法与 filler vs Decap 对比
- [verifyConnectivity 的 regular 与 special](../2026_08_20/verify-connectivity-regular-vs-special.md) —— 图 1 验证命令的展开
- [命令集合 · verify_drc](../../命令集合/verify-drc.md)
- [Powerplan：漏 globalNetConnect 报 VDD Open](../排查记录/powerplan-vdd-open-missed-globalnetconnect.md) —— 图 1 里同一组 `globalNetConnect` 的踩坑背景
- [StarRC `make run_bc` / `run_wc`](../starrc/starrc-make-run-bc.md) —— `.vg` 网表 + SPEF 进 PT 的下游流程

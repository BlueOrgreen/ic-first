# Powerplan 实操命令实录（截图识别）：globalNetConnect → Stripe → sroute

> 日期：2026-08-30  
> 更新：2026-08-30（增补图 4：powerplan 后验证 + 导 GDS 预检 Calibre DRC）  
> 来源：实操截图识别整理（picture-tcl）  
> 阶段：Powerplan

---

## 说明

四张实操截图的命令转录，外加逐条解析与执行后的排查记录（均为当日增补）：

- **图 1**：M8 / M9 Stripe
- **图 2**：globalNetConnect + M7 Stripe（M8 注释备用）
- **图 3**：sroute 连 follow pin
- **图 4**：powerplan 后验证（connectivity / PG short / DRC）+ 导 GDS 预检 Calibre DRC + 存盘

---

## 图 1：M8 / M9 Stripe

![M8/M9 stripe 脚本](./images/powerplan-m8-m9-stripe.png)

```tcl
setAddStripeMode -stacked_via_top_layer M8 -stacked_via_bottom_layer M7
addStripe -nets {VSS VDD} \
        -layer M8 \
        -direction horizontal \
        -width 6 \
        -spacing 2 \
        -set_to_set_distance 30 \
        -start_from bottom \
        -start_offset 1 \
        -extend_to design_boundary \
        -uda power_stripe_M8


##addStripe -nets {VSS VDD} \
##      -layer M9 \
##      -direction horizontal \
##      -width 6 \
##      -spacing 2 \
##      -set_to_set_distance 30 \
##      -start_from bottom \
##      -start_offset 1 \
##      -extend_to design_boundary \
##      -uda power_stripe_M9


setAddStripeMode -stacked_via_top_layer M9 -stacked_via_bottom_layer M9
addStripe -nets {VSS VDD} \
        -layer M9 \
        -direction vertical \
        -width 6 \
        -spacing 2 \
        -set_to_set_distance 30 \
        -start_from left \
        -start_offset 1 \
        -extend_to design_boundary \
        -uda power_stripe_M9
```

---

## 图 2：globalNetConnect + M7 Stripe（M8 注释备用）

![globalNetConnect 与 M7 stripe 脚本](./images/powerplan-globalnetconnect-m7-stripe.png)

```tcl
clearGlobalNets

createPGPin VDD
createPGPin VSS

globalNetConnect VDD -type pgpin -pin {VDD} -inst * -override
globalNetConnect VSS -type pgpin -pin {VSS} -inst * -override

##==== Create Stripe =====
#editDelete -type Special -shape STRIPE
setAddStripeMode -stacked_via_top_layer M7 -stacked_via_bottom_layer M1
addStripe -nets {VSS VDD} \
        -layer M7 \
        -direction vertical \
        -width 1 \
        -spacing 2 \
        -set_to_set_distance 10 \
        -start from left \
        -start offset 1 \
 -extend to design boundary \
        -uda power_stripe_M7


##addStripe -nets {VSS VDD} \
##        -layer M8 \
##        -direction vertical \
##        -width 6 \
##        -spacing 2 \
##        -set_to_set_distance 10 \
##        -start from left \
##        -start offset 1 \
## -extend to design boundary \
##        -uda power_stripe_M8
```

> **转录注记（存疑，未修正）**
> - 图 2 中 `-start from left` / `-start offset 1` / `-extend to design boundary` 带空格——对照图 1、图 3 的同类选项（`-start_from` / `-start_offset` / `-extend_to` 连写），此处疑似识别或原脚本的空格差异，照图转录。
> - 图 2 注释掉的备用 M8 是 `vertical`，与图 1 实际启用的 M8 `horizontal` 方向不同。

---

## 图 3：sroute 连 follow pin

![sroute corePin 脚本](./images/powerplan-sroute-corepin.png)

```tcl
sroute -connect { corePin } \
       -layerChangeRange { M1(1) M7(7) } \
       -corePinTarget { none } \
       -allowJogging 1 \
       -crossoverViaLayerRange { M1(1) M7(7) } \
       -nets { VDD VSS } \
       -allowLayerChange 1 \
       -targetViaLayerRange { M1(1) M7(7) } \
       -uda power_rail_M1
```

以上三张图均无提示符与回显，全部为脚本行。

---

## 图 4：Powerplan 后验证 + 导 GDS 预检 Calibre DRC + 存盘

![验证与导出脚本](./images/powerplan-verify-gds.png)

```tcl
verifyConnectivity -type special -noAntenna -noWeakConnect -noUnroutedNet -error 1000 -warning 50

verifyConnectivity -noAntenna -noSoftPGConnect -noUnroutedNet -error 1000000 -net VDD
verifyConnectivity -noAntenna -noSoftPGConnect -noUnroutedNet -error 1000000 -net  VSS


verify_PG_short  -no_routing_blkg

verify_drc

# if you want to check calibre drc after powerplan, please set write_gds_to_check_calibre_drc 1
set write_gds_to_check_calibre_drc 1

if {$write_gds_to_check_calibre_drc == 1} {
  setFillerMode  -core {FILL64WP40P140 FILL32WP40P140 FILL16WP40P140 FILL8WP40P140 FILL4WP40P140 FILL3WP40P140 FILL2WP40P140}
  addFiller -area [lindex [dboget top.fplan.coreBox] 0]

  setStreamOutMode -version 600
  setStreamOutMode -textSize 0.1
  setStreamOutMode -virtualConnection true
  setStreamOutMode -uniquifyCellNamesPrefix true
  setStreamOutMode -SEvianNames true

  streamOut ../data/cortexa7core.gds2 \
      -mapFile /data/tech/gdsout_5X2Y2Z_innovus.map \
      -libName DesignLib \
      -units 1000 \
      -mode ALL
}

saveDesign ../save/powerplan.enc
```

> **转录注记**
> - 本图同样无提示符与回显，全部为脚本行。
> - **FILL cell 名全部缺 `B`**：本图为 `FILL64WP40P140…`，而 08-29 chipfinish 截图同系列为 `FILL64BWP40P140…`（带 B）。要么识别漏了 B，要么脚本本身笔误——若真是笔误，`setFillerMode` 指到不存在的 cell，addFiller 插不进，导出的 GDS 没 filler、Calibre 密度检查会爆。引用前先和库里实际 cell 名核对。
> - 第一条 `-noWeakConnect` 与后两条 `-noSoftPGConnect` 写法不同，照图转录存疑。
> - `dboget` 疑为 `dbGet`（Innovus Tcl 命令大小写敏感），照图转录。
> - `-SEvianNames` 与 chipfinish 截图识别出的 `-SEvianames` 大小写不一致，两张至少有一张与实际拼写有出入（实际选项应为 `-SEviaNames`），以手册为准。
> - `-net  VSS` 原图两个空格，照录。

---

## 增补解析：逐条命令在做什么

### 1. 全局逻辑绑定（图 2 开头）

```tcl
clearGlobalNets
createPGPin VDD
createPGPin VSS
globalNetConnect VDD -type pgpin -pin {VDD} -inst * -override
```

| 命令 / 选项 | 作用 |
|------|------|
| `clearGlobalNets` | 清掉已有的全局 net 绑定，避免重复执行时残留 |
| `createPGPin VDD` / `VSS` | 给 VDD / VSS 建全局 PG 端口（逻辑上的供电出口） |
| `globalNetConnect … -type pgpin` | 把所有实例（`-inst *`）的物理 PG pin 逻辑挂到全局 VDD / VSS net 上 |
| `-override` | 覆盖已有连接关系，重复跑脚本时不冲突 |

> 漏做这一组，后面 `verifyConnectivity` 会大量报 Open——见踩坑[漏 globalNetConnect](../../排查记录/powerplan-vdd-open-missed-globalnetconnect.md)。

### 2. addStripe 打电源条带（图 2 M7 / 图 1 M8·M9）

以图 2 的 M7 为例逐个选项拆：

| 选项 | 含义 |
|------|------|
| `-nets {VSS VDD}` | 给哪些网打条带（VDD / VSS 成对） |
| `-layer M7` | 条带所在金属层 |
| `-direction vertical` | 条带方向（跟随该层 preferred direction） |
| `-width 1` | 条带宽度（μm） |
| `-spacing 2` | 成对条带内 VDD 与 VSS 的间距 |
| `-set_to_set_distance 10` | 相邻两组条带的中心距——一组（set）= VDD + VSS 一对 |
| `-start_from left` / `-start_offset 1` | 起始边与偏移：从左边界偏移 1 开始铺 |
| `-extend_to design_boundary` | 条带一直延伸到设计边界 |
| `-uda power_stripe_M7` | user-defined attribute 打标签，之后可按属性统一选中 / 删除 |

`setAddStripeMode -stacked_via_top_layer X -stacked_via_bottom_layer Y` 决定**打条带时自动在 X–Y 层区间内、向当时已存在的下层 PG 堆 via**：M7 用 M7–M1（往下接 rail），M8 用 M8–M7（交叉处打 via7），M9 写成 M9–M9 就退化不打 via（见下节排查）。

M8 / M9 与 M7 的参数差别是**树状供电**的体现：越往上层金属越厚，条带越粗越疏（M7 细密 width 1 / 间距 10，M8·M9 粗疏 width 6 / 间距 30），下层细密收集，上层粗疏输送。

图 1 / 图 2 里注释掉的 `##addStripe` 块是备选方案（换方向、换间距时切换用），注释不执行；`#editDelete -type Special -shape STRIPE` 则是重打前的清场备用行。

### 3. sroute 连 follow pin（图 3）

| 选项 | 含义 |
|------|------|
| `-connect { corePin }` | 只做 core pin 连接：把 std cell 行的 M1 rail（follow pin）接到 PG 网 |
| `-nets { VDD VSS }` | 只处理电源 / 地两个网 |
| `-layerChangeRange { M1(1) M7(7) }` | 允许换层的范围 M1–M7 |
| `-crossoverViaLayerRange { M1(1) M7(7) }` | 与其它 PG 形状**交叉处**打 via 的层范围 |
| `-targetViaLayerRange { M1(1) M7(7) }` | 连到目标（M7 条带）打 via 的层范围 |
| `-allowJogging 1` | 允许走线局部 jog（错位拐弯）以接通 |
| `-allowLayerChange 1` | 允许换层 |
| `-corePinTarget { none }` | core pin 连接目标策略：`none` = 不定向指定目标形状，由工具按上面各 range 决定落点（枚举语义以手册为准） |
| `-uda power_rail_M1` | 给生成的 rail 打标签 |

整段流程串联：

```
globalNetConnect（逻辑绑定）
   ↓
M7 竖向细条带 → M8 横向粗条带 → M9 竖向粗条带（层层堆 via）
   ↓
sroute：M1 rail ↔ M7 条带连通（via 链 M1…M7）
```

### 4. Powerplan 后验证 + Calibre DRC 预检导出（图 4）

**验证四连的分工**：

| 命令 | 查什么 |
|------|--------|
| `verifyConnectivity -type special …` | PG（special wiring）连通性——有没有 open |
| `verifyConnectivity … -net VDD` / `-net VSS` | 按网分开各跑一遍，好定位：**一个好一个坏 = 物理落位问题**，两个都坏先查 `globalNetConnect` |
| `verify_PG_short -no_routing_blkg` | VDD ↔ VSS 有没有打穿短路 |
| `verify_drc` | 工具内几何 DRC（间距、包围等） |

共通选项的用意：`-noAntenna`（信号布线还没做，天线检查无意义）、`-noSoftPGConnect` / `-noWeakConnect`（跳过软连接类检查）、`-noUnroutedNet`（信号网还没 route，不查未布线网）；`-error 1000 -warning 50` 是报满即停的截断上限（快速看有没有），`-error 1000000` 则是放开数全量。

这套口径就是两个 channel VSS 踩坑（[08-27](../../../踩坑记录/powerplan-channel-vss-via.md) / [08-30](../../../踩坑记录/powerplan-channel-vss-open-cut-m7.md)）复查时用的命令。

**if 开关块：导 GDS 给 Calibre 预检 DRC**

- 模板把这一步做成开关：`set write_gds_to_check_calibre_drc 1` 才执行——powerplan 后想提前用 signoff 口径的 Calibre 查一把 DRC，打开即可；
- **导出前先 `addFiller` 的原因**：foundry 的 metal density 按面积比例算，没 filler 的 GDS 密度不足，Calibre 一查一爆；先填满再导，查到的密度才接近最终形态；
- `addFiller -area [lindex [dboget top.fplan.coreBox] 0]`：只往 core 区插（`lindex … 0` 取 coreBox 的第一个 box；若用原生 `dbGet`，坐标是拍平返回的，这个取法能否拿到完整的 {llx lly urx ury} 需实测）；
- `setStreamOutMode` 五连 + `streamOut`：与 chipfinish 导 GDS 完全同款，参数含义见[姊妹篇](../../chipFinish/chipfinish-commands.md)。

**一个要注意的坑**：if 块里的 filler 是为导 GDS **临时**插的，但 `saveDesign` 在块外——存下来的 `powerplan.enc` 里**带着 filler**。后面还要继续 placement / routing 的话，restore 后先 `removeFiller` 再往下走，不然站点被 filler 占满，后续放 cell / ECO 都没位置。

---

## 增补排查：执行后 M8 / M9 没有打 Via

> 原话：我执行完上面这些命令后 M8 和 M9 没有打 Via。

对照脚本，两个原因都在**脚本写法 / 执行顺序**里：

| # | 问题 | 机理 |
|---|------|------|
| 1 | **M9 的 via 区间退化**：`setAddStripeMode -stacked_via_top_layer M9 -stacked_via_bottom_layer M9` | top == bottom == M9 → 区间里没有任何可用 via 层（via 必须跨两层）→ **M9 ↔ M8 之间不会打 via8**。应写 `-stacked_via_bottom_layer M8` |
| 2 | **M8 的 via 依赖执行顺序**：addStripe 的 stacked via 只在「加新 stripe 时」向「当时已存在的下层 PG 形状」打孔 | 若按截图文件顺序执行（图 1 的 M8/M9 在前、图 2 的 M7 在后），M8 打下来时下面**还没有 M7 stripe** → via7 不会事后补上 |

正确顺序与写法：

```
globalNetConnect（图 2 开头）
   ↓
M7 stripe（range M7–M1）
   ↓
M8 stripe（range M8–M7）   ← M7 已在，via7 在交叉处打出来
   ↓
M9 stripe（range M9–M8）   ← 改掉 M9/M9 的退化写法
   ↓
sroute（图 3，M1 rail ↔ M7 连通）
```

修复两条路：

| 路 | 做法 |
|----|------|
| **补 via（不重打 stripe）** | `editPowerVia -top_layer M8 -bottom_layer M7`、`editPowerVia -top_layer M9 -bottom_layer M8`（具体选项以所用 Innovus 版本为准；补完 `verifyConnectivity` 复查） |
| **删了重打** | `editDelete -type Special -shape STRIPE`（图 2 里注释着的就是备用行）→ 改对 range 与顺序后重跑 M8 / M9 |

**结论：必须补，不补不行。** 后果：

| 后果 | 说明 |
|------|------|
| M9 整层浮空 | 不接 M8 → 纯死金属，毫无供电贡献 |
| 上层网格与下层断开 | M8 不接 M7 → M7/M1 与 M8/M9 不成一体，上层白打 |
| 连通性 / IR 挂掉 | `verifyConnectivity` 报 **Open**；IR drop 缺上层路径，压降恶化 |

现阶段（后续流程未走）建议走「**删了重打**」：顺序 globalNetConnect → M7 → M8 → M9 → sroute 最干净，脚本现成。补完用 `verifyConnectivity` + `verify_PG_short` 复查，GUI 到 M8×M7、M9×M8 交叉处确认 via7 / via8 落上。

若 range / 顺序都改对了仍打不上 via，再查 **DRC 阻塞**：[DRC 与加不上 Power Via](../../2026_08_08/drc-cannot-add-power-via.md)。

## 删除 follow pin和 stripe 重新做powerplan

```tcl
editDelete -shape STRIPE
editDelete -shape FOLLOWPIN
```

---

## 相关笔记

- [Powerplan 任务](../../powerplan/powerplan-task.md) —— 阶段总览
- [踩坑 · 漏 globalNetConnect 报 VDD Open](../../排查记录/powerplan-vdd-open-missed-globalnetconnect.md) —— 图 2 同一组命令的踩坑背景
- [Global Net Connect 与信号/PG](../../2026_08_08/global-net-connect-signal-vs-pg.md)
- [ChipFinish 实操命令实录（截图识别）](../../chipFinish/chipfinish-commands.md) —— picture-tcl 姊妹篇；图 4 的 streamOut 同款导出
- [verifyConnectivity 的 regular 与 special](../../2026_08_20/verify-connectivity-regular-vs-special.md) —— 图 4 验证命令的类型展开
- [踩坑 · channel VSS Open（M7 没下到 M1）](../../../踩坑记录/powerplan-channel-vss-open-cut-m7.md) —— 用图 4 口径复查的实战
- [verify_PG_short](../../../命令集合/verify-pg-short.md)
- [命令集合 · Powerplan](../../../命令集合/powerplan-commnad.md)
- [Powerplan GUI](../../../innovus/powerplan-gui.md)

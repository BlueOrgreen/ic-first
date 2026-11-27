# Powerplan 相关命令合集

> 工具：Cadence Innovus  
> 来源：学习截图命令整理  
> 文件名：`powerplan-commnad.md`（历史拼写保留）

## 0. 全局电源绑定：`clearGlobalNets` / `createPGPin` / `globalNetConnect`

![clearGlobalNets + createPGPin + globalNetConnect](./images/powerplan-clearGlobalNets-createPGPin.png)

```tcl
clearGlobalNets

createPGPin VDD
createPGPin VSS

globalNetConnect VDD -type pgpin -pin {VDD} -inst *
globalNetConnect VSS -type pgpin -pin {VSS} -inst *
```

### 一句话

Powerplan 画金属前，先 **清旧绑定 → 建 PG 口 → 把所有实例的 VDD/VSS pin 逻辑挂到全局电源网**。

### 指令拆解

| 命令 | 作用 |
|------|------|
| **`clearGlobalNets`** | 清掉已有的 **global net 连接关系**，避免旧绑定干扰重做 |
| **`createPGPin VDD`** | 创建名为 **VDD** 的电源 PG pin（顶层/电源口） |
| **`createPGPin VSS`** | 创建名为 **VSS** 的地 PG pin |
| **`globalNetConnect VDD -type pgpin -pin {VDD} -inst *`** | 所有实例上名为 `VDD` 的 **pgpin** → 接到全局 net **VDD** |
| **`globalNetConnect VSS -type pgpin -pin {VSS} -inst *`** | 所有实例上名为 `VSS` 的 **pgpin** → 接到全局 net **VSS** |

| 参数 | 含义 |
|------|------|
| `-type pgpin` | 连的是电源/地脚 |
| `-pin {VDD}` / `{VSS}` | 匹配实例上的 pin 名 |
| `-inst *` | 全部实例 |

### 流程位置

```
clearGlobalNets
        ↓
createPGPin VDD / VSS
        ↓
globalNetConnect …（逻辑绑定）
        ↓
再 addRing / addStripe / sroute …（物理几何）
```

> 这是 **逻辑绑定**，还不画 Stripe；详见 [Global Net Connect 笔记](../吾爱ic知识笔记/2026_08_08/global-net-connect-signal-vs-pg.md)。

---

本文包含：

1. **全局绑定**：`clearGlobalNets` / `createPGPin` / `globalNetConnect`  
2. **检查**：`verifyConnectivity` + `verify_PG_short` + `verify_drc`  
3. **删除 PG 形状**：`editDelete -shape STRIPE` / `FOLLOWPIN`  
4. **在 Innovus（PR）里加载 Calibre**：`source … cal_enc.tcl`

---

## A. 检查：`verifyConnectivity` + `verify_PG_short` + `verify_drc`

### 截图（完整一组）

![Powerplan 检查命令：Connectivity / PG short / DRC](./images/powerplan-verify-full-sequence.png)

```tcl
verifyConnectivity -type special -noAntenna -noWeakConnect -noUnroutedNet -error 1000 -warning 50

verifyConnectivity -noAntenna -noSoftPGConnect -noUnroutedNet -error 1000000 -net VDD

verifyConnectivity -noAntenna -noSoftPGConnect -noUnroutedNet -error 1000000 -net VSS

verify_PG_short -no_routing_blkg

verify_drc
```

### 一句话

这组命令做 **电源地（PG）物理检查 + 几何 DRC**：先查 **通不通**，再查 **有没有短路**，最后查 **线宽/间距等设计规则**。

| 检查 | 怕什么 |
|------|--------|
| `verifyConnectivity` | 供不上电、floating / open |
| `verify_PG_short` | VDD↔VSS 等不该连的粘在一起 |
| `verify_drc` | 线宽、间距、via 包边等几何违例 |

（另有早期截图：`powerplan-verify-connectivity-pg-short.png`，内容与上类似，本图多了末尾 `verify_drc`。）

### 1. Special 网整体连通

```tcl
verifyConnectivity -type special -noAntenna -noWeakConnect -noUnroutedNet \
  -error 1000 -warning 50
```

| 参数 | 含义 |
|------|------|
| `verifyConnectivity` | 查该连的有没有连上（开路 / floating） |
| `-type special` | 只查 **special net**（主要是 **PG：VDD/VSS** 等） |
| `-noAntenna` | 不做天线检查 |
| `-noWeakConnect` | 不算弱连接类问题 |
| `-noUnroutedNet` | 不报未布线 net 类 |
| `-error 1000 -warning 50` | 最多报 1000 个 error、50 个 warning |

→ 先粗看整片 **电源地网通不通**。

### 2. 单独查 VDD

```tcl
verifyConnectivity -noAntenna -noSoftPGConnect -noUnroutedNet \
  -error 1000000 -net VDD
```

| 参数 | 含义 |
|------|------|
| `-net VDD` | **只查 VDD** |
| `-noSoftPGConnect` | 忽略 soft PG 连接类检查 |
| `-error 1000000` | 错误上限很大，尽量把问题列全 |

### 3. 单独查 VSS

```tcl
verifyConnectivity -noAntenna -noSoftPGConnect -noUnroutedNet \
  -error 1000000 -net VSS
```

与上面相同，目标换成 **VSS**。

### 4. PG 有没有短路

```tcl
verify_PG_short -no_routing_blkg
```

| 参数 | 含义 |
|------|------|
| `verify_PG_short` | 查 **电源/地之间有没有 short** |
| `-no_routing_blkg` | 检查时 **不考虑 routing blockage**（少漏查） |

### 5. 几何 DRC

```tcl
verify_drc
```

| 命令 | 作用 |
|------|------|
| **`verify_drc`** | Innovus 内 **Design Rule Check**：线宽、间距、via enclosure 等 |

详解见：[verify_drc.md](./verify-drc.md)。注意：这是实现阶段快速 DRC；签核仍常以 **Calibre** 为准。

### 合在一起

```
verifyConnectivity（special / VDD / VSS）  →  有没有断（open / floating）
verify_PG_short                           →  有没有短（VDD↔VSS 等）
verify_drc                                →  几何规则过不过
```

常见顺序（Powerplan / Route 后）：

```
verifyConnectivity … special / -net VDD / -net VSS
        ↓
verify_PG_short -no_routing_blkg
        ↓
verify_drc
```

---

## B. 删除 PG 形状：`editDelete -shape …`

### 截图

![editDelete STRIPE / FOLLOWPIN](./images/powerplan-editDelete-stripe-followpin.png)

敲 `editDel` 时补全可见：`editDelete`、`editDeleteFillet`、`editDeleteTrimMetal`、`editDeleteViolations` 等。本图实际执行的是：

```tcl
editDelete -shape STRIPE
editDelete -shape FOLLOWPIN
```

### 一句话

**按形状类型批量删掉电源相关金属**，常用于 Powerplan 重做：先清旧 Stripe / Followpin，再重新 `addStripe` / `sroute`。

### 指令拆解

| 命令 | 删什么 |
|------|--------|
| **`editDelete -shape STRIPE`** | 删除类型为 **STRIPE** 的 shape（电源 **Stripe** 条带） |
| **`editDelete -shape FOLLOWPIN`** | 删除类型为 **FOLLOWPIN** 的 shape（沿 row 的 **Follow-pin / Power Rail** 一类，常由 `sroute` 生成） |

| 部分 | 含义 |
|------|------|
| `editDelete` | 编辑删除（版图 shape / 对象） |
| `-shape STRIPE` | 只删 shape 类型 = Stripe 的 |
| `-shape FOLLOWPIN` | 只删 Followpin 相关 shape |

### 和 Powerplan 的关系

```
已有 Stripe / Followpin 不满意或要重做
        ↓
editDelete -shape STRIPE
editDelete -shape FOLLOWPIN
        ↓
重新 addStripe / sroute / 打 via …
        ↓
再 verifyConnectivity / verify_PG_short / verify_drc
```

注意：

- 删完供电几何后，**连通会暂时坏掉**，必须按流程重建  
- 删除范围大，执行前建议 **saveDesign**；确认当前设计就是要改的那版  
- 补全里其它命令（Fillet / TrimMetal / Violations）用途不同，不要和这两条混用  

### 一句话（删除）

> **`editDelete -shape STRIPE` 清电源条带；`editDelete -shape FOLLOWPIN` 清 follow-pin/rail；用于 PG 重做前清场。**

---

## C. 在 PR（Innovus）中打开 / 加载 Calibre

![source cal_enc.tcl](./images/innovus-source-calibre-cal-enc.png)

```tcl
source [file join $::env(CALIBRE_HOME) lib cal_enc.tcl]
```

### 一句话

在 **Innovus（P&R）** 会话里执行该命令，加载 Calibre 与 Encounter/Innovus 的集成脚本，从而在 PR 环境中 **调出 Calibre 菜单/功能**（做 DRC/LVS 等对接），不是 Powerplan 画 PG 的命令。

### 指令拆解

| 部分 | 含义 |
|------|------|
| **`source …`** | 读入并执行 Tcl 脚本 |
| **`[file join …]`** | 按当前 OS 拼路径（避免手写 `/` 出错） |
| **`$::env(CALIBRE_HOME)`** | 环境变量 **CALIBRE_HOME** = Calibre 安装根目录 |
| **`lib`** | 其下的 `lib` 子目录 |
| **`cal_enc.tcl`** | Calibre–Encounter/Innovus 集成脚本（enc = Encounter 旧名） |

拼出来的路径等价于：

```text
$CALIBRE_HOME/lib/cal_enc.tcl
```

### 常见报错

截图上方曾出现类似：

```text
can't read "v(CALIBRE_HOME)": no such variable
```

| 原因 | 处理 |
|------|------|
| 写成了错误变量名（如少了 `env` / 拼错） | 使用 **`$::env(CALIBRE_HOME)`** |
| 环境未设置 `CALIBRE_HOME` | 先在 shell 里 `echo $CALIBRE_HOME`，或 `setenv`/`export` 指向 Calibre 安装路径 |
| 路径下没有 `lib/cal_enc.tcl` | 核对 Calibre 版本与安装是否完整 |

### 使用场景

```
Innovus 已打开设计
        ↓
source [file join $::env(CALIBRE_HOME) lib cal_enc.tcl]
        ↓
GUI 出现 Calibre 相关菜单 / 可从 PR 侧启动 Calibre 检查
```

### 一句话（Calibre）

> **`source [file join $::env(CALIBRE_HOME) lib cal_enc.tcl]` = 在 Innovus 里加载 Calibre 集成，以便从 PR 工具打开/调用 Calibre。**

---

## 相关命令笔记

- [verifyConnectivity special VDD](./verify-connectivity-special-vdd.md)
- [verify_PG_short](./verify-pg-short.md)
- [verify_drc](./verify-drc.md)
- [sroute（Special Route）](../吾爱ic知识笔记/2026_07_21/sroute-special-route.md)
- [Powerplan：Ring / Stripe / Pin / Rail](../吾爱ic知识笔记/2026_07_16/powerplan-ring-stripe-pin-rail.md)
- [Powerplan 查 DRC](../吾爱ic知识笔记/powerplan/powerplan-drc-purpose.md)
- [Net Floating](../吾爱ic知识笔记/powerplan/net-floating.md)

# Tie Cell 是什么，以及如何在 Innovus 用 Tcl 添加

> 日期：2026-08-01  
> 来源：学习问答整理  
> 阶段：Placement

---

## 问题

什么是 Tie Cell？如何通过 Tcl 脚本在 Innovus 中添加？

---

## 解答

**Tie Cell** 是标准单元库里专门输出**恒定电平**的单元；在 Innovus 里一般用 `setTieHiLoMode` + `addTieHiLo` 插入并接到需要固定 0/1 的 pin。

> 面试解答：把一些固定为 高电平或者低电平的 端口(pin)用这个 `Tie Cell` 连接起来 

| 类型 | 作用 | 常见名字 |
|------|------|----------|
| **Tie-high** | 输出恒 **1** | `TIEHI` / `TIEH` / `TIEHBWP…` |
| **Tie-low** | 输出恒 **0** | `TIELO` / `TIEL` / `TIELBWP…` |

---

## 1. 为什么需要 Tie Cell

网表里常有输入要接死 0/1（未用脚、配置脚、DFT 等）。**不能直接把信号 net 接到 VDD/VSS**（antenna / ESD / 工艺规则），所以插 Tie cell：从电源内部取电平，对外当普通信号驱动那些 pin。

> 一句话：**Tie cell = 合法地「造」逻辑 0/1 的 std cell。**

---

## 2. 在流程里什么时候加

通常在 **Placement 阶段**（`place_opt_design` 前或后）：

```
Floorplan / Endcap / WellTap
        ↓
addTieHiLo（插 Tie）
        ↓
place_opt_design
        ↓
timeDesign -preCTS
```

---

## 3. Innovus Tcl：如何添加

常用两步：**设模式 → 执行添加**。

```tcl
# 1) 复位并配置 Tie 模式（单元名按你库实际名字改）
setTieHiLoMode -reset
setTieHiLoMode \
  -cell {TIEHBWP40P140 TIELBWP40P140} \
  -maxFanout 10 \
  -maxDistance 20

# 2) 插入 Tie cell，并接到需要 tie 的 net/pin
addTieHiLo -cell {TIEHBWP40P140 TIELBWP40P140} -prefix TIE
```

| 选项 | 含义 |
|------|------|
| `-cell {TIEH TIEL}` | 用哪两颗库单元当 high/low |
| `-maxFanout` | 一颗 Tie 最多带多少负载（太大要拆多颗） |
| `-maxDistance` | Tie 与被驱动 pin 的最大距离（µm 级，控 IR/天线等） |
| `-prefix TIE` | 插入实例名的前缀 |

### 查库里真实的 Tie 单元名

库名要对上 LEF/lib（例如项目里常见 `*BWP40P140` 后缀）：

```tcl
dbGet [dbGet head.stdCells.name *TIE* -p] .name
# 或
get_db base_cells *TIE*
```

---

## 4. 加完怎么确认

```tcl
# 看插了多少 Tie instance
llength [dbGet top.insts.cell.name *TIE* -p2]

# 看名字
dbGet top.insts.cell.name *TIE* .name
```

---

## 5. 注意点

1. **单元名必须来自当前工艺库**，不要照抄别的项目。
2. `maxFanout` / `maxDistance` 过大可能违例；过小会插很多 Tie、占面积。
3. 若要重做：先 `deleteTieHiLo`（或按项目脚本删），再重新 `addTieHiLo`。

---

## 相关文档

- [add Tie Cell 作用（简版）](../2026_07_29/add-tie-cell.md)
- [Placement 任务](../placement/placement-task.md)
- [54 - 标准单元命名入门](../../54-standard-cell-naming-入门.md)
- [timeDesign -preCTS](../../命令集合/timedesign-prects.md)

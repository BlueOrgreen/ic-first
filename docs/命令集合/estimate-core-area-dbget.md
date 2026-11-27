# 用 dbGet 估 Core 面积（Std / Macro / Utilization）

> 工具：Cadence Innovus  
> 来源：学习截图命令整理  
> 阶段：Floorplan 前面积估算

---

## 截图

![估面积脚本：all cells / macros / std / estimate](./images/estimate-core-area-dbget.png)

---

## 命令（完整脚本）

```tcl
# Calculate the total area of all cells
set all_cells [dbGet top.insts.name * -p]
set all_cells_area 0
foreach cell $all_cells {
    set all_cells_area [expr $all_cells_area + [dbGet ${cell}.area]]
}
echo "The total area of all cells is $all_cells_area um^2."

# Calculate the total area of all macros
set all_macros [dbGet top.insts.cell.subClass block -p2]
set all_macros_area 0
foreach cell $all_macros {
    set all_macros_area [expr $all_macros_area + [dbGet ${cell}.area]]
}
echo "The total area of all macro cells is $all_macros_area um^2."

# Calculate the total area of all std cells
set all_stdcells_area [expr $all_cells_area - $all_macros_area]
echo "The total area of all std cells is $all_stdcells_area um^2."

# Estimate the area of the chip / core
set total_estimate_area [expr $all_stdcells_area / 0.65 + $all_macros_area / 0.82]
echo "The estimated area is $total_estimate_area um^2."
```

---

## 一句话

从 Design DB 累加 **全部 instance / Macro / Std cell** 面积，再按目标利用率（Std 65%、Macro 82%）反推 Floorplan 大概需要多大面积。

---

## 解析

### 1. 统计所有实例总面积

```tcl
set all_cells [dbGet top.insts.name * -p]
set all_cells_area 0
foreach cell $all_cells {
    set all_cells_area [expr $all_cells_area + [dbGet ${cell}.area]]
}
echo "The total area of all cells is $all_cells_area um^2."
```

| 命令 | 含义 |
|------|------|
| `dbGet top.insts.name * -p` | 取出设计里所有 instance；`-p` 返回指针，方便后面取属性 |
| `dbGet ${cell}.area` | 读该 instance 占的面积 |
| `foreach` 累加 | 得到 **所有 cell（含 std cell + macro）总面积** |

---

### 2. 单独统计 Macro 面积

```tcl
set all_macros [dbGet top.insts.cell.subClass block -p2]
set all_macros_area 0
foreach cell $all_macros {
    set all_macros_area [expr $all_macros_area + [dbGet ${cell}.area]]
}
echo "The total area of all macro cells is $all_macros_area um^2."
```

| 命令 | 含义 |
|------|------|
| `...cell.subClass block` | 只挑 **subClass = block** 的实例，即 Macro（RAM/IP 等） |
| `-p2` | 往上两级取到 **instance** 指针（不是 cell master） |
| 累加 `.area` | 得到 **Macro 总面积** |

---

### 3. 反推标准单元面积

```tcl
set all_stdcells_area [expr $all_cells_area - $all_macros_area]
echo "The total area of all std cells is $all_stdcells_area um^2."
```

近似认为：

```
全部实例面积 − Macro 面积 ≈ 标准单元面积
```

（未单独扣 pad/filler 等时，这是粗略估算。）

---

### 4. 按利用率估 Floorplan 所需面积

```tcl
set total_estimate_area [expr $all_stdcells_area / 0.65 + $all_macros_area / 0.82]
echo "The estimated area is $total_estimate_area um^2."
```

| 部分 | 写法 | 含义 |
|------|------|------|
| Std cell 区 | `std_area / 0.65` | 目标利用率约 **65%**，所需区域 ≈ 单元面积 ÷ 0.65 |
| Macro 区 | `macro_area / 0.82` | Macro 区按约 **82%** 利用率估 |
| 总和 | 两者相加 | **估出来的 core/芯片所需总面积** |

直觉：利用率越低，分母越小，估出来的面积越大（要留更多空隙给布线、时序、电源）。

---

## 流程一览

```
全部 instance 面积
    ├─ Macro 面积（subClass = block）
    └─ Std cell 面积 = 全部 − Macro
            ↓
估面积 = Std/0.65 + Macro/0.82
```

用途：Floorplan 定 **core 大小 / utilization** 时快速看「大概要多大」，不是最终签核面积。

---

## 相关文档

- [dbGet selected.boxes](./dbget-selected-boxes.md)
- [选中 Block 并写出 DEF](./select-block-defout-selected.md)
- [吾爱笔记 · Floorplan](../吾爱ic知识笔记/floorplan/floorplan-tasks.md)

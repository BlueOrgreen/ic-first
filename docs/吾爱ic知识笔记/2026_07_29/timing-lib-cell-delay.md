# 时序库 .lib：用来算 Cell Delay 的内容

> 日期：2026-07-29  
> 来源：课程截图 / 学习笔记整理

---

## 问题

时序库（`.lib`）里有什么？图中 `cell_rise` 表和 `A1 → Z` 的 cell delay 怎么对应？

---

## 解答

**`.lib`（Liberty）** 是标准单元的 **时序 / 功耗模型**，STA / 综合用它查表算 **cell delay、output transition** 等，**不含版图几何**（几何在 LEF）。

![.lib 中 pin(Z) 与 cell_rise 查表](./images/timing-lib-cell-delay-table.png)

图例库：`tcbn28hpcplusbwp40p140ssg0p81v125c_ccs.lib`（28nm、某 PVT corner 的 CCS lib）。

---

## 1. 时序库 .lib 里通常有什么

图右侧清单（用来算 cell delay 及相关约束）：

| 内容 | 说明 |
|------|------|
| **max transition 约束值** | 输入/输出 transition 上限（DRV） |
| **PVT** | 本文件对应的 Process / Voltage / Temperature（常在文件名里，如 `ssg0p81v125c`） |
| **cell delay 计算 table** | 如 `cell_rise` / `cell_fall` 二维 LUT |
| **output transition 计算 table** | 如 `rise_transition` / `fall_transition` |
| **leakage power** | 漏电功耗 |
| **cell function** | 逻辑功能（如 `(A1 A2)`） |
| **各信号 direction、related PG pin** | 输入/输出方向，以及关联的 VDD/VSS |

一句话：

> **`.lib` = 用查表算 cell delay / transition 的时序库，并带功能、功耗、DRV、PG 关系。**

---

## 2. 图中 `pin(Z)` 在说什么

输出脚 `Z` 的常见属性：

| 字段 | 图中含义 |
|------|----------|
| `direction : output` | 输出脚 |
| `function : "(A1 A2)"` | 逻辑功能（与 A1、A2 相关） |
| `related_power_pin / related_ground_pin` | 关联 **VDD / VSS**（PG pin） |
| `max_capacitance` / `min_capacitance` | 该脚负载电容范围 |
| `timing` + `related_pin : "A1"` | **A1 → Z** 这条 timing arc |

橙色标注：**A1→Z 对应的 cell delay 计算**，就落在该 `timing` 组里的 delay 表。

---

## 3. Cell Delay 怎么查表（`cell_rise`）

图中红框：`cell_rise (delay_template_7x7)` —— **7×7** 二维表。

| 轴 | 含义 | 图中示例 |
|----|------|----------|
| **`index_1`** | **Input transition**（输入跳变时间） | `0.0025 … 0.671` |
| **`index_2`** | **Output load capacitance**（输出负载） | `0.00022 … 0.05947` |
| **`values`** | 表内每个格子 = 该 (transition, load) 下的 **cell rise delay** | 二维数值矩阵 |

STA 用法（概念）：

1. 已知该 arc 的 **input transition**、**output load**  
2. 在 `index_1` × `index_2` 上 **插值查表**  
3. 得到 **cell delay**（rise 用 `cell_rise`，fall 用 `cell_fall`）  
4. 同时查 **`rise_transition` / `fall_transition`** 得到 **输出 transition**，供下一级当 input transition  

图中还标了 `rise_transition`、`cell_fall` 等同结构表，都是同一套「transition × load」模板。

---

## 4. 和 Placement / STA 的关系

| 阶段 | 怎么用 .lib |
|------|-------------|
| 综合 / Placement / CTS / Route | 工具用 .lib 估 cell delay，做时序优化 |
| Signoff STA（PT 等） | 读同一套（或签核）.lib + SPEF，算路径 slack |

相关：

- [LEF / Tech LEF / .lib](../基本概念/lef-lib-techlef.md)
- [11 - Cell Delay 与 Input Transition](../../11-cell-delay-and-input-transition.md)
- [Liberty 库详解](../../notes/01-lib-library-guide.md)
- [18 - Cell Delay / Slew / Load](../../18-cell-delay-slew-load-入门.md)

---

## 延伸阅读

- [36 - 标准单元库入门](../../36-standard-cell-library-入门.md)
- [48 - PVT 入门](../../48-pvt-入门.md)

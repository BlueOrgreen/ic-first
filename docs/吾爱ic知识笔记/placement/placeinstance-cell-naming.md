# Placement：`placeInstance` 摆放命名解析

> 日期：2026-08-02  
> 来源：学习截图整理  
> 工具：Cadence Innovus

---

## 问题

`placeInstance DTMF_INST/i_10048 600 600` 里各段名字分别是什么意思？和 warning 里的 cell name 有何区别？

---

## 截图

![placeInstance DTMF_INST/i_10048 600 600](./images/placeinstance-naming.png)

```tcl
placeInstance DTMF_INST/i_10048 600 600
```

Warning 片段：

```text
**WARN: (IMPFP-9996): Instance DTMF_INST/i_10048 with cell name CL...
```

---

## 一句话

**`DTMF_INST/i_10048` 是层次化的 instance（实例）名；`CL…` 是它对应的库 cell（母版）名；`600 600` 是摆放坐标。**

---

## 1. 命令拆解

```tcl
placeInstance  DTMF_INST/i_10048  600  600
─────────────  ─────────────────  ───  ───
   命令动词        要摆谁（inst）    X    Y
```

| 部分 | 本例 | 含义 |
|------|------|------|
| `placeInstance` | — | 手动把某个 instance 摆到指定坐标 |
| 第 1 参数 | `DTMF_INST/i_10048` | **Instance 层次名**（网表里的唯一路径） |
| 第 2、3 参数 | `600` `600` | 放置位置 **(X, Y)**，单位通常是 µm |

---

## 2. Instance 命名：`DTMF_INST/i_10048`

层次路径用 **`/`** 分隔（Innovus / Verilog 层次常见写法）：

```
DTMF_INST / i_10048
─────────   ───────
父级层次      本级 instance 名
```

| 段 | 含义 |
|----|------|
| **`DTMF_INST`** | 上层模块/子块的 **instance 名**（例如顶层下挂的 DTMF 核实例） |
| **`/`** | 层次分隔符 |
| **`i_10048`** | 该模块内部的 **某个标准单元实例** 名（综合/工具生成的名字，如 `i_数字`） |

合起来：在设计里唯一定位「DTMF 这块下面的那颗 `i_10048`」。

查询时可：

```tcl
dbGet [dbGet top.insts.name DTMF_INST/i_10048 -p] .cell.name
dbGet [dbGet top.insts.name DTMF_INST/i_10048 -p] .box
```

---

## 3. Instance name vs Cell name（最易混）

Warning 同时出现两者：

| 概念 | 本例 | 是什么 |
|------|------|--------|
| **Instance name** | `DTMF_INST/i_10048` | 网表里**这一颗**的名字（可以有很多颗同类单元） |
| **Cell name** | `CL…`（被截断，多为库单元名，如 CLKBUF / 某逻辑 cell） | **库母版**类型名（LEF/lib 里的 MACRO / cell） |

类比：

```
Cell   = 「INV_X1 这种型号」
Inst   = 「板上第 10048 号那一颗 INV」
```

`placeInstance` 参数写的是 **instance 路径**，不是 cell 类型名。

---

## 4. 坐标 `600 600`

| 项 | 说明 |
|----|------|
| `(600, 600)` | 将该 instance 放到 core/die 坐标系下的该点（一般指 origin / 左下参考点，以工具定义为准） |
| 单位 | 多为 **µm**（与 design unit 设置一致） |

摆完可用 GUI 选中或 `dbGet … .box` 核对是否落在预期位置。

---

## 5. 和自动 Placement 的关系

| 方式 | 谁决定位置 |
|------|------------|
| `place_opt_design` | 工具自动摆 + 优化 |
| `placeInstance <inst> x y` | **人工指定**某一颗的位置（常用于 macro、特殊 cell、调试） |

图中上文有 `place_opt_design`，随后手工 `placeInstance`，属于在自动结果上再调某一颗。

---

## 相关文档

- [Port / Pin / Net / Instance](../2026_07_21/port-pin-net-basics.md)
- [Placement 任务](./placement-task.md)
- [dump_instance 脚本](../../命令集合/dump-instance-proc.md)

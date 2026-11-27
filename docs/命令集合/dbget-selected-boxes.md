# `dbGet selected.boxes`

> 工具：Cadence Innovus / Encounter  
> 来源：学习截图命令整理

---

![GUI 选中对象后查包围盒坐标（Innovus 终端截图）](./images/dbget-selected-boxes.png)

---

## 命令

```tcl
dbGet selected.boxes
```

截图会话示例（真实终端回显）：

```tcl
innovus 02> dbGet selected.boxes
((428.195 353.17 602.165 492.085))
```

（`innovus 02>` = 会话第 2 条命令；返回值为嵌套列表：每个选中对象一个 **bounding box** 坐标，此处选了 1 个对象。OCR 注意：`selected` 与 `boxes` 之间是**点号**——dbGet 用点号逐级取属性，不是下划线。）

---

## 一句话

查询 **当前选中对象（selected）** 的几何包围盒坐标，用来确认 Macro/cell 摆在哪、占多大。

---

## 拆解

| 部分 | 含义 |
|------|------|
| `dbGet` | 从 Design DB 读属性 |
| `selected` | 当前 GUI / `select_obj` 选中的对象集合 |
| `.boxes` | 这些对象的 **bounding box**（包围盒） |

### 返回值长什么样

常见形式是一层或多层花括号包起来的坐标列表，例如：

```tcl
{ {llx lly urx ury} {llx lly urx ury} ... }
```

| 字段 | 含义 |
|------|------|
| `llx lly` | 左下角 (lower-left) |
| `urx ury` | 右上角 (upper-right) |

本次截图返回 `((428.195 353.17 602.165 492.085))`：选中的这个对象框在 **左下 (428.195, 353.17) → 右上 (602.165, 492.085)**，即 **宽 ≈ 173.97 μm × 高 ≈ 138.92 μm**（单位一般为设计单位 μm，以当前 design unit 为准）。

选中多个对象时，返回 **多个 box**（每个对象一个，外层列表变长）。

---

## 典型用法

先选中，再查 box（常和 Macro 摆放一起用）：

```tcl
# 选中所有 Macro
select_obj [dbGet top.insts.cell.subClass block -p2]

# 看它们的包围盒
dbGet selected.boxes
```

或 GUI 点选某一个 Macro / instance 后直接：

```tcl
dbGet selected.boxes
```

**核心用途：把 GUI 里选中区域的坐标"抄"出来写脚本**（眼看图、脚本落地）：

| 抄到坐标后干什么 | 命令示例 |
|------------------|----------|
| 区域加布线 blockage | `createRouteBlk -box 428.195 353.17 602.165 492.085` |
| 区域加摆放 blockage | `createPlaceBlockage -box …` |
| 量 macro / channel 尺寸 | 两次选中相减 |
| 给 macro 配 ring / stripe | 用 bbox 算间距参数 |

相关流程：

- [选中 Block 并写出 DEF](./select-block-defout-selected.md)
- [Floorplan · Innovus 摆 Macro / IP / Memory](../吾爱ic知识笔记/floorplan/innovus-macro-ip-memory-placement.md)

---

## 相关对照

| 写法 | 用途 |
|------|------|
| `dbGet selected.boxes` | 当前选中对象的包围盒 |
| `dbGet selected.name` | 当前选中对象的名字 |
| `dbGet selected.orient` | 朝向（若对象有该属性） |
| `dbGet [dbGet top.insts.name u_sram0 -p].boxes` | 不依赖 selection，直接查某个 instance |

---

## 注意点

- **必须先有选中对象**，否则结果为空或报错（视版本而定）  
- `boxes` 是包围盒，不是 pin 的精确几何；看 pin 要用 pin 相关属性  
- 坐标是否已 snap 到制造网格，以当前摆放为准  

---

## 面试一句话

> `dbGet selected.boxes` = 读出当前选中对象的 **llx/lly/urx/ury 包围盒**，常用于确认 Macro 位置与占地，和 `select_obj` / GUI 点选配套使用。

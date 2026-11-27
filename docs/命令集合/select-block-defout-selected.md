# 选中 Block 并写出 DEF：`select_obj` + `defOut -selected`

> 工具：Cadence Innovus / Encounter  
> 来源：学习截图命令整理

---

## 完整流程（两条命令一起用）

```tcl
select_obj [dbGet top.insts.cell.subClass block -p2]
defOut -selected xxxx.def
```

```
dbGet 筛出 subClass == block 的 instance
        ↓
select_obj 选中 / GUI 高亮
        ↓
（可选）dbGet selected.boxes 确认包围盒
        ↓
defOut -selected 只把选中对象写出为 DEF
```

一句话：**先框出所有 Macro/Block，再只把它们导出成 DEF。**

选中后查坐标见：[dbGet selected.boxes](./dbget-selected-boxes.md)

```tcl
select_obj [dbGet top.insts.cell.subClass block -p2]
dbGet selected.boxes
defOut -selected macros.def
```

---

## 1. `select_obj [dbGet top.insts.cell.subClass block -p2]`

### 一句话

在 GUI / 当前选择集里 **选中设计中所有「subClass 为 block」的 instance**——通常就是 **Macro / IP block**（相对标准单元）。

### 外层：`select_obj`

| 项 | 说明 |
|----|------|
| 作用 | 把传入的对象加入 **当前选中集合**（GUI 高亮） |
| 输入 | 对象指针列表（instance、net、port 等） |
| 用途 | 目视检查、后续只对选中对象做操作（如 `defOut -selected`） |

### 内层：`dbGet …`

| 路径段 | 含义 |
|--------|------|
| `top` | 当前顶层设计 |
| `.insts` | top 下所有 **instance** |
| `.cell` | 每个 instance 对应的 **master cell**（单元类型） |
| `.subClass` | 该 cell 的子类属性 |
| `block` | 过滤条件：`subClass == block` |

### `-p2`：往上退两级取指针

`dbGet` 默认返回路径最末端的值。末端是 `subClass`，匹配结果往往只是字符串 `block`，对 `select_obj` 没用。

| 层级（从末端数） | 对象 |
|------------------|------|
| 0（末端） | `subClass` 的值 → `block` |
| `-p` / 上 1 级 | `cell` 对象 |
| **`-p2` / 上 2 级** | **`insts`（instance 对象）** ← 本命令要的 |

因此 **`-p2` = 返回满足条件的 instance 指针**。

| 写法 | 返回 |
|------|------|
| `dbGet top.insts.name *` | 名字字符串 |
| `dbGet top.insts.name * -p` | instance 指针（`-p` = 上 1 级） |
| `dbGet top.insts.cell.subClass block -p2` | 过滤后的 instance 指针（路径更深，用 `-p2`） |

相关：[dbGet 取全部 instance](../吾爱ic知识笔记/2026_07_19/dbget-all-cells.md)

### 变体

```tcl
# 只查询、不选中：看有哪些 block instance 名
dbGet [dbGet top.insts.cell.subClass block -p2].name

# 先查再存变量
set blocks [dbGet top.insts.cell.subClass block -p2]
select_obj $blocks
```

> `subClass` 具体枚举值以当前工艺库 / LEF 为准；`block` 一般对应 macro/IP。

---

## 2. `defOut -selected xxxx.def`

### 命令与会话示例

```tcl
defOut -selected xxxx.def
```

```text
innovus 42> defOut -selected xxxx.def
Writing DEF file 'xxxx.def' ...
```

### 一句话

把 **当前已选中（selected）** 的对象写出为一个 **DEF** 文件；不导出整颗设计，只导出选中子集。

| 部分 | 含义 |
|------|------|
| `defOut` | **DEF Out**：把物理信息写成 DEF |
| `-selected` | 只写 **当前 selection**，不是整个 top |
| `xxxx.def` | 输出文件名（实务用如 `macros.def`） |

### DEF 是什么

**DEF（Design Exchange Format）**：描述 placement、routing、die/row 等 **物理实现数据** 的交换格式，常与 LEF 配合。

| 典型内容 | 说明 |
|----------|------|
| COMPONENTS | instance 位置、朝向 |
| PINS / NETS | 端口、连线（视写出范围） |
| DIEAREA / ROWS 等 | 视写出选项与选中对象而定 |

### 与整库写出对比

| 写法 | 范围 |
|------|------|
| `defOut design.def` | 通常写出 **整个设计** |
| `defOut -selected xxxx.def` | **仅当前选中对象** |

用途：备份/交换某批 Macro、局部物理数据交给别的工具、避免整 chip DEF 过大。

### 注意点

- 先确认 **selection 正确**（选错则写出无关或残缺内容）  
- `xxxx.def` 只是占位名，用有意义的文件名  
- 写出内容取决于选中了什么  

---

## 3. 面试一句话

> 先用 `dbGet … subClass block -p2` + `select_obj` 框出所有 Macro；再用 `defOut -selected` 只把选中对象导出成 DEF，做局部物理数据交换，而不是整设计 dump。

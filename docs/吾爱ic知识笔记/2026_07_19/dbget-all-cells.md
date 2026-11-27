# dbGet：`set all_cells [dbGet top.insts.name * -p]` 是什么意思

> 日期：2026-07-19  
> 来源：学习问答整理

---

## 问题

```tcl
set all_cells [dbGet top.insts.name * -p]
```

分析这条指令是什么意思。

---

## 解答

这是 Innovus / Encounter 里用 **`dbGet`** 查设计数据库的语句：把 top 里**所有 instance（实例）对象**取出来，存进变量 `all_cells`。

---

## 1. 整句拆解

| 部分 | 含义 |
|------|------|
| `set all_cells ...` | 把右边结果赋给 Tcl 变量 `all_cells` |
| `dbGet` | 从设计数据库（Design DB）读属性 |
| `top` | 当前顶层设计 |
| `.insts` | top 下的所有 **instance**（摆放实例） |
| `.name` | 每个 instance 的名字属性 |
| `*` | 名字匹配通配符：全部都要 |
| `-p` | 返回**拥有该属性的对象指针**（instance 本身），而不是名字字符串 |

---

## 2. `-p` 是关键

| 写法 | 返回什么 |
|------|----------|
| `dbGet top.insts.name *` | 一串 **名字字符串**，如 `u_core/reg_0`、`u_buf1` |
| `dbGet top.insts.name * -p` | 一串 **instance 对象指针**（可继续 `dbGet` / `dbSet`） |

所以这里 `all_cells` 里存的是 **inst 句柄列表**，方便后面再查坐标、cell 类型、place_status 等。

---

## 3. 变量名容易误导

虽然叫 `all_cells`，实际拿的是 **instances（实例）**，不是 library 里的 **cell master（单元类型）**。

| 概念 | 例子 |
|------|------|
| **Cell / Master** | `NAND2X1`、`DFFQX1`（LEF/lib 里的类型） |
| **Instance** | `u_alu/u_and0`（网表里这个 NAND 的具体摆放） |

更贴切的变量名可以是 `all_insts`。

---

## 4. 等价理解与后续用法

```tcl
# 语义：「取出 top 里名字匹配 * 的全部 instance 对象」
set all_cells [dbGet top.insts.name * -p]

# 看数量
llength $all_cells

# 再查某个属性（示意）
dbGet [lindex $all_cells 0].name
dbGet [lindex $all_cells 0].cell.name
```

新版 Innovus 更常用 `get_db`，语义类似，例如：

```tcl
set all_insts [get_db insts]
# 或
get_db [get_db insts] .name
```

更多 `get_db` 用法见仓库根目录的 `get_db常用命令汇总.md`（不在本站点 docs 内）。

---

## 5. 面试一句话

> `set all_cells [dbGet top.insts.name * -p]` = 用通配符 `*` 匹配 top 下所有 instance 名字，并用 `-p` 取回这些 **instance 对象**，存进 `all_cells`。

---

## 延伸阅读

- [34 - TCL 入门](../../34-tcl-入门.md)
- [面试汇总 · Instance / Cell / Leaf Name](../../面试汇总/02-instance-cell-leaf-name.md)
- [命令集合 · 选中 Block 并写出 DEF](../../命令集合/select-block-defout-selected.md)
- [本目录 · timeDesign -preCTS](./timedesign-prects.md)

> `get_db` 命令汇总见仓库根目录 `get_db常用命令汇总.md`。

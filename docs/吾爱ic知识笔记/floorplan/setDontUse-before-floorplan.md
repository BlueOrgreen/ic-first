# Floorplan setting 前为何要 setDontUse？

> 日期：2026-07-27  
> 来源：学习问答整理 · 吾爱 IC 脚本截图

---

## 问题

在 Floorplan setting 之前设置下面的脚本是为什么？脚本在做什么？

![setDontUse 脚本片段](./images/setDontUse-before-floorplan.png)

---

## 解答

### 1. 为什么要放在 Floorplan setting 之前？

`setDontUse` 给库单元打上 **「工具别自动用」** 的标记。Placement / opt / CTS 一旦开始，就可能插入或换用各种 cell。Floorplan 前后常会做早期检查、准备摆 cell——若此时还没禁掉危险/特殊单元，工具可能已经把它们塞进优化候选集。

因此习惯在 **Floorplan 正式设定（定 die/core、摆 macro 等）之前**（更准确：在 **任何会改逻辑 / 自动插 cell 的步骤之前**）先禁库：

| 禁的一类 | 原因 |
|----------|------|
| `DEL*` | Delay cell，专留给 hold ECO，平时不该乱插 |
| `CK*` / `DCCK*` | 时钟专用 cell，归 CTS，placer 乱用会搞乱时钟树 |
| `*D24BWP*` / `*D20BWP*` | 超大驱动，易 EM / 功耗 / 拥塞 |
| `*D0BWP*` | 过小驱动，弱驱动、时序差 |
| `BHD*` / `G*` / `INVD21*` | 库内特定特殊单元，按项目规范禁用 |

一句话：**先锁库，再开 floorplan / place，避免工具提前用上不该用的 cell。**

---

### 2. 脚本解析

```tcl
set dontuse_cell [list \
  DEL* \
  BHD* \
  CK* \
  DCCK* \
  *D24BWP* \
  *D20BWP* \
  *D0BWP* \
  G* \
  INVD21* \
]

foreach lib_cell $dontuse_cell {
  foreach libraryname [dbget head.libCells.name $lib_cell] {
    echo "setDontUse $libraryname true"
    setDontUse $libraryname true
  }
}
```

| 部分 | 含义 |
|------|------|
| `set dontuse_cell [list ...]` | 定义要禁的 **通配符模式** 列表（不是实例名） |
| 外层 `foreach lib_cell` | 逐个模式处理 |
| `dbget head.libCells.name $lib_cell` | 在库里查出所有匹配该模式的 **真实 lib cell 名** |
| 内层 `foreach libraryname` | 对每个具体 cell 名执行设置 |
| `echo ...` | 打印日志，方便确认禁了哪些 |
| `setDontUse $libraryname true` | 将该库单元标为 **dont_use**，后续自动优化默认不选它 |

注意：

- 禁的是 **库 cell 类型**，不是某个 instance。
- `true` = 禁用；需要时（如 hold fix 允许用 delay cell）可再 `setDontUse ... false` 或单独放开。
- 模式过宽（如 `G*`、`CK*`）可能误伤常用单元，要以 **本工艺库命名 + 项目规范** 为准。

---

## 延伸阅读

- [Floorplan 要做哪些事情](./floorplan-tasks.md)
- [Innovus 摆 Macro / IP / Memory](./innovus-macro-ip-memory-placement.md)
- [命令集合 · dbGet selected boxes](../../命令集合/dbget-selected-boxes.md)

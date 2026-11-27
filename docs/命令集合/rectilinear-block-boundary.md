# 直角多边形 Block 边界：proc_create_rectilinear_block_boundary（L 形 floorplan）

> 日期：2026-08-31  
> 来源：实操截图识别整理（picture-tcl）  
> 阶段：Floorplan

---

## 脚本（截图转录）

![rectilinear block boundary 脚本](./images/rectilinear-block-boundary.jpg)

```tcl
proc proc_create_rectilinear_block_boundary {args} {
  set options(-core2die) 1.4
  parse_proc_arguments -args $args options
  set boxes_orig [dbShape -output rect $options(-boundary)]
  set bounding_box_orig [dbShape -output rect [dbShape -output rect $boxes_orig BBOX]]
  set boxes [dbShape -output rect $boxes_orig SIZE -$options(-core2die)]
  set bounding_box [dbShape -output rect [dbShape -output rect $boxes BBOX]]
  set llx [lindex $bounding_box 0 0]
  set lly [lindex $bounding_box 0 1]
  set urx [lindex $bounding_box 0 2]
  set ury [lindex $bounding_box 0 3]

  set W [expr $urx - $llx]
  set H [expr $ury - $lly]
  floorPlan -s "$W $H $options(-core2die) $options(-core2die) $options(-core2die) $options(-core2die)" -noSnapToGrid -coreMargins
  set cut_box_list [dbShape -output rect $bounding_box_orig ANDNOT $boxes_orig]
  foreach cut_box $cut_box_list {
     addObjFPlanCutBox cell $options(-block_name) $cut_box
  }
}

define_proc_arguments proc_create_rectilinear_block_boundary \
  -info "create rectilinear block boundary" \
  -define_args {
     {-boundary "Specify boundary of block." AString string required} \
     {-block_name "Specify the name of block." AString string required} \
     {-core2die "Specify the space between core and die." AFloat float optional} \
  }


### boundary {{780.92 555.3} {543.34 555.3} {543.34 779.4} {0 779.4} {0 0} {780.92 0}}
#
#
set  block_boundary  {{780.92 623.7} {529.76 623.7} {529.76 779.4} {0 779.4} {0 0} {780.92 0}}

proc_create_rectilinear_block_boundary  -boundary $block_boundary -core2die 1  -block_name cortexa7core
```

> **转录注记**
> - 图末是 shell 提示符 `[ic009@eda work]$`——这段是**文件内容**（vim 编辑 / cat 查看），不是在 Innovus 提示符下逐条敲入；最后一行 proc 调用也在文件里，由 Innovus `source` 执行。
> - `### boundary {{780.92 555.3} …}` 注释里是**旧值**（拐点 543.34 / 555.3），实际 `set` 用的是 529.76 / 623.7——调试时改过缺口尺寸，旧注释未删。
> - `set  block_boundary`、`proc_create_rectilinear_block_boundary  -boundary`（双空格）照图转录。
> - `define_proc_arguments` 最后一项 `-core2die … optional} \` 之后仍带续行符再收 `}`，照图转录（大括号内 `\`+换行是字面字符，Innovus 能正常解析）。

---

## 解析：这段脚本在做什么

一句话：**把 cortexa7core 的 die 做成 L 形（直角多边形），core = 该形状向内缩 `core2die`**。

`floorPlan` 本身只会建矩形，所以思路是：先按多边形的**外包矩形**建一个普通 floorplan，再把缺口作为 cut box 挖掉：

```
┌──────────────┬─────────────┐  ↑ y = 779.4
│              │             │
│   die（L形）  │   缺 口      │  缺口 = cut box
│              │ (右上角)     │  x: 529.76 → 780.92
│              ├─────────────┤  y:  623.7 → 779.4
│              │             │
│              │             │
└──────────────┴─────────────┘  ↓ y = 0
(0,0)                        (780.92,0)
```

### 1. proc + define_proc_arguments：Innovus 自定义命令的标准姿势

| 部件 | 作用 |
|------|------|
| `proc xxx {args}` + `parse_proc_arguments -args $args options` | 让 proc 像原生命令一样接收 `-xxx` 形式参数，解析进 `options` 数组 |
| `define_proc_arguments … -define_args {…}` | 注册参数表：每项 `{选项名 "帮助文字" 参数类型 值类型 required/optional}`；敲错参数会得到规范的报错 |
| `set options(-core2die) 1.4` 放在 parse **之前** | 默认值——调用时不传 `-core2die` 就用 1.4；本例传了 `-core2die 1`，覆盖成 1 |

### 2. dbShape：几何运算引擎（本脚本的主劳力）

| 语句 | 运算 | 得到 |
|------|------|------|
| `dbShape -output rect $boundary` | 多边形分解 | 原形状的矩形集合 |
| `dbShape … BBOX` | 取外包框 | 原形状的外包大矩形 |
| `dbShape … SIZE -$core2die` | **负值 = 向内收缩**（正值 = 外扩） | 内缩后的形状（core 候选） |
| `dbShape $bbox_orig ANDNOT $boxes_orig` | 集合差 A−B | **缺口矩形**（cut box） |

dbShape 还支持 AND / OR / XOR / NOT 等布尔运算，`-output` 可取 rect / polygon / area…… [cortexa7core.md](./cortexa7core.md) 里的 `dbShape [dbGet selected.boxes] -output area/polygon` 就是同一命令换 `-output` 的用法。

### 3. floorPlan 一行

| 选项 | 含义 |
|------|------|
| `-s "$W $H 左 下 右 上"` | 按尺寸建 floorplan：W×H + 四边 core→die 边距 |
| `-coreMargins` | W/H 按 **core** 口径解释——die 由 core 四边外扩边距得到 |
| `-noSnapToGrid` | 不吸附制造网格——坐标是从多边形算出来的小数（780.92…），吸附会把边界切不齐 |

一个巧思：W/H 取的是**内缩后**外包框的宽高（778.92 × 777.4），再四边放 1μm 边距——die 外框正好还原成原多边形的外包框（780.92 × 779.4）。缩多少、放多少是同一个数，一进一出刚好闭合。

### 4. addObjFPlanCutBox：挖缺口

`ANDNOT` 算出的缺口矩形（本例一块：`{529.76 623.7 780.92 779.4}`），逐块 `addObjFPlanCutBox cell cortexa7core $cut_box` 登记到 block 的 floorplan 上——die 和 core 随之从矩形变成 L 形。缺口有多块就循环登记多次，任意直角多边形都能这样拼出来。

### 5. 本例数字

| 项 | 值 |
|----|----|
| 外包框 | 780.92 × 779.4 μm |
| 缺口（右上角） | 251.16 × 155.7 μm |
| core2die | 实际 1 μm（覆盖默认 1.4） |
| 对照：矩形 die | 同目录 [cortexa7core.md](./cortexa7core.md) 的 `floorPlan -site core -s 880 709 1 1 1 1` 一行就够——异形才需要这套 proc |

### 什么时候要直角多边形 die

- **顶层拼图**：本 block 在顶层要和别的 block / 区域拼形状，让出一个角；
- die 本身异形（模拟区、IO 区域预占位）；
- 训练营 a7 项目这一步就是 L 形 die 练习：改 `block_boundary` 顶点表 + `core2die`，其余不动。

---

## 相关笔记

- [做 a7 项目关键指令](./cortexa7core.md) —— 矩形版 `floorPlan -site core -s 880 709 …` 是本脚本的对照组
- [dbGet selected.boxes](./dbget-selected-boxes.md) —— dbGet/dbShape 几何查询姊妹用法
- [dump_instance 脚本](./dump-instance-proc.md) —— 另一段自定义 proc 的写法实例
- [Tcl：`[]` 与 `$` 展开](./tcl-brackets-and-dollar-expand.md) —— 本脚本大量使用的 `[...]` 嵌套替换
- [init_design 输入与输出](../吾爱ic知识笔记/floorplan/init-design-输入输出.md) —— 本脚本通常贴在 init 脚本的 floorplan 阶段执行

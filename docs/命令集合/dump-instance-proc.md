# `dump_instance`：把选中 Instance 的位置导出成 `placeInstance` 脚本

> 工具：Cadence Innovus（Tcl + `dbGet`）  
> 来源：学习脚本整理

---

## 完整脚本

```tcl
proc dump_instance {args} {
  parse_proc_arguments -args $args options
  if {[info exists options(-output)]} {
    set ff [open $options(-output) w]
  } else {
    set ff [open dump_instance.tcl w]
  }

  if {[info exists options(-selected)]} {
    foreach inst [dbGet selected] {
      set name    [dbGet ${inst}.name]
      set refname [dbGet ${inst}.cell.name]
      set points  [dbGet ${inst}.pt]
      set orient  [dbGet ${inst}.orient]
      set pStatus fixed
      puts $ff "placeInstance $name $points $orient -$pStatus"
    }
  }
  close $ff
}

define_proc_arguments dump_instance \
  -info "Dump instance locations." \
  -define_args {
    {-selected   "Dumping selected insts." "" boolean {optional mutual_exclusive_group g0}}
    {-output     "Output file name, default is ./insts_dump.tcl" "" string optional}
  }
```

---

## 一句话

自定义命令 **`dump_instance`**：把 **当前选中的 instance** 的名字、坐标、朝向写进一个 Tcl 文件，每行一条 `placeInstance … -fixed`，方便以后 **复现摆放**（常用于 Macro / 手工摆好的单元）。

典型用法：

```tcl
# 先选中对象，例如所有 Macro
select_obj [dbGet top.insts.cell.subClass block -p2]

dump_instance -selected
# 或指定输出文件
dump_instance -selected -output macros_place.tcl
```

---

## 1. 脚本结构

| 部分 | 作用 |
|------|------|
| `proc dump_instance {args} { ... }` | 定义过程；参数进 `args` |
| `parse_proc_arguments … options` | 解析 `-selected` / `-output` 到数组 `options` |
| 中间逻辑 | 打开文件 → 遍历选中 inst → `puts` 写出 `placeInstance` |
| `define_proc_arguments …` | 给该 proc 注册帮助与参数说明（Innovus 风格） |

---

## 2. 逐段拆解

### 2.1 打开输出文件

```tcl
if {[info exists options(-output)]} {
  set ff [open $options(-output) w]
} else {
  set ff [open dump_instance.tcl w]
}
```

| 情况 | 行为 |
|------|------|
| 传了 `-output xxx.tcl` | 写入用户指定文件 |
| 未传 | 默认写 **`dump_instance.tcl`** |

`open … w` = 写模式打开；`ff` 是文件句柄。

> 注：`define_proc_arguments` 里写的默认说明是 `./insts_dump.tcl`，与代码里默认文件名 `dump_instance.tcl` **不一致**；以 **proc 体内实际 `open` 的名字** 为准。

### 2.2 只处理「当前选中」

```tcl
if {[info exists options(-selected)]} {
  foreach inst [dbGet selected] {
    ...
  }
}
```

- 必须带 **`-selected`**，才会遍历 `dbGet selected`  
- 不带 `-selected` 时：仍会创建/打开文件并 `close`，但 **循环不跑，文件可能是空的**

相关：[dbGet selected.boxes](./dbget-selected-boxes.md)、[选中 Block](./select-block-defout-selected.md)

### 2.3 每个 instance 读出的属性

| 变量 | `dbGet` | 含义 |
|------|---------|------|
| `name` | `${inst}.name` | 实例名（如 `u_sram0`） |
| `refname` | `${inst}.cell.name` | 单元类型名（读了但 **未写入文件**） |
| `points` | `${inst}.pt` | 摆放坐标（placement point） |
| `orient` | `${inst}.orient` | 朝向（R0 / R90 / MX…） |
| `pStatus` | 写死 `fixed` | 导出时一律按 **fixed** 锁定 |

### 2.4 写出的一行命令

```tcl
puts $ff "placeInstance $name $points $orient -$pStatus"
```

展开后类似：

```tcl
placeInstance u_sram0 {100.0 200.0} R0 -fixed
```

（`points` 的具体打印格式随 `dbGet .pt` 返回值而定。）

含义：以后 `source` 该文件，可把实例重新摆到同样位置并设为 fixed。  
Floorplan 摆 Macro 见：[Innovus 摆 Macro / IP / Memory](../吾爱ic知识笔记/floorplan/innovus-macro-ip-memory-placement.md)

### 2.5 `define_proc_arguments`

| 参数 | 类型 | 含义 |
|------|------|------|
| `-selected` | boolean（optional） | 导出当前选中 inst |
| `-output` | string（optional） | 输出文件名 |

`-info "Dump instance locations."` = 帮助里的一句话说明。  
`mutual_exclusive_group g0` 表示为互斥组预留（本脚本目前只定义了 `-selected` 这一侧常用开关）。

---

## 3. 执行流程（示意）

```
GUI / select_obj 选中 instance
        ↓
dump_instance -selected [-output file.tcl]
        ↓
对每个 selected：
  读 name / pt / orient
        ↓
写入：placeInstance <name> <pt> <orient> -fixed
        ↓
close 文件 → 得到可 source 的摆放脚本
```

---

## 4. 注意点 / 小瑕疵

| 点 | 说明 |
|----|------|
| **必须先选中** | 且要加 `-selected` |
| **`refname` 未使用** | 可读可扩展成注释，当前不写进文件 |
| **默认文件名** | 代码默认 `dump_instance.tcl`，与 help 文案可能不一致 |
| **一律 `-fixed`** | 不管原来是 placed 还是 soft fixed，导出后都当固定摆放 |
| **只 dump selected** | 没有「dump 全芯片所有 inst」分支（可自行扩展） |

与 `defOut -selected` 对比：DEF 是物理交换格式；本脚本导出的是 **可再执行的 placeInstance Tcl**。见：[select + defOut](./select-block-defout-selected.md)

---

## 5. 相关 Tcl 符号（复习）

脚本里大量 `[dbGet …]`：方括号 = **命令替换**。见：[Tcl：`[]` 与 `$` 展开](./tcl-brackets-and-dollar-expand.md)

---

## 面试 / 复习一句话

> `dump_instance -selected` 遍历当前选中 instance，把 name/坐标/朝向写成 `placeInstance … -fixed` 脚本，用于备份或复现 Macro 等摆放；`-output` 可改文件名。

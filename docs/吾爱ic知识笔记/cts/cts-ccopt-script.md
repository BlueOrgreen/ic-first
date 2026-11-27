# CTS 脚本实录（CCOpt · 两张截图）

> 日期：2026-09-18  
> 来源：截图识别整理（picture-tcl）  
> 阶段：CTS  
> 设计：`cortexa7core`

---

## 说明

两张连续截图的命令转录，**只整理命令本身，不做逐条解析**。

- **图 1**：restore preCTS → 开 CTS cell → `set_ccopt_property` / NDR / `ccopt_design -cts` → skew 报告 → 关 inv dontUse  
- **图 2**：关 gate dontUse → `saveDesign`

---

## 图 1：CCOpt CTS 主体

![CTS CCOpt 脚本 前半](./images/cts-ccopt-script-part1.jpg)

```tcl
restoreDesign ../save/preCTS.enc.dat cortexa7core

#set cts_buffer_cells  [list CKBD8BWP40P140 CKBD12BWP40P140 CKBD16BWP40P140 ]
set cts_inv_cells          [list CKND8BWP40P140 CKND12BWP40P140 CKND16BWP40P140 ]
set cts_gate_cells         [list CKLNQD8BWP40P140 CKLNQD12BWP40P140 CKLNQD16BWP40P140]

foreach libraryname $cts_inv_cells {
  echo "setDontUse $libraryname false"
  setDontUse $libraryname false
}

foreach libraryname $cts_gate_cells {
  echo "setDontUse $libraryname false"
  setDontUse $libraryname false
}

set_ccopt_property use_inverters true
set_ccopt_property inverter_cells $cts_inv_cells
set_ccopt_property clock_gating_cells $cts_gate_cells

set_ccopt_property target_max_trans 0.12
set_ccopt_property target_skew 0.02
set_ccopt_property max_fanout 24

add_ndr -name cts_w2s2 -width_multiplier {M5:M8 2} -spacing_multiplier {M5:M8 2}
create_route_type -name trunk_rule -non_default_rule cts_w2s2 -top_preferred_layer M8 -bottom_preferred_layer M5
set_ccopt_property route_type trunk_rule -net_type trunk

setNanoRouteMode -routeTopRoutingLayer 9 -routeBottomRoutingLayer 2

create_ccopt_clock_tree_spec -file clock.spec
source clock.spec

ccopt_design -cts

file mkdir ../report/CTS
report_ccopt_skew_groups -summary -file ../report/CTS/skew_group.rpt

foreach libraryname $cts_inv_cells {
  echo "setDontUse $libraryname true"
  setDontUse $libraryname true
}
```

> **转录注记**
> - `#set cts_buffer_cells …` 整行注释保留；本图未启用 buffer 列表。
> - `cts_inv_cells` 的 `[list … ]` 在 `]` 前有空格，照图保留。
> - 图末 `foreach … $cts_inv_cells` 把 inv 的 `setDontUse` 设回 `true`；gate 的恢复在图 2。
> - 原图部分行因窗口折断，选项已拼回同一行（`add_ndr` / `create_route_type` / `setNanoRouteMode`）。

---

## 图 2：关 gate dontUse + 存盘

![CTS CCOpt 脚本 后半](./images/cts-ccopt-script-part2.png)

```tcl
}

foreach libraryname $cts_gate_cells {
  echo "setDontUse $libraryname true"
  setDontUse $libraryname true
}

saveDesign ../save/CTS.enc
```

> **转录注记**
> - 图顶首行单独的 `}` 是上一图 `foreach … $cts_inv_cells` 块的结尾在翻页时露出，与图 1 末尾衔接；合并脚本时只保留一份闭合 `}`。

---

## 完整脚本（两图按执行顺序合并）

```tcl
restoreDesign ../save/preCTS.enc.dat cortexa7core

#set cts_buffer_cells  [list CKBD8BWP40P140 CKBD12BWP40P140 CKBD16BWP40P140 ]
set cts_inv_cells          [list CKND8BWP40P140 CKND12BWP40P140 CKND16BWP40P140 ]
set cts_gate_cells         [list CKLNQD8BWP40P140 CKLNQD12BWP40P140 CKLNQD16BWP40P140]

foreach libraryname $cts_inv_cells {
  echo "setDontUse $libraryname false"
  setDontUse $libraryname false
}

foreach libraryname $cts_gate_cells {
  echo "setDontUse $libraryname false"
  setDontUse $libraryname false
}

set_ccopt_property use_inverters true
set_ccopt_property inverter_cells $cts_inv_cells
set_ccopt_property clock_gating_cells $cts_gate_cells

set_ccopt_property target_max_trans 0.12
set_ccopt_property target_skew 0.02
set_ccopt_property max_fanout 24

add_ndr -name cts_w2s2 -width_multiplier {M5:M8 2} -spacing_multiplier {M5:M8 2}
create_route_type -name trunk_rule -non_default_rule cts_w2s2 -top_preferred_layer M8 -bottom_preferred_layer M5
set_ccopt_property route_type trunk_rule -net_type trunk

setNanoRouteMode -routeTopRoutingLayer 9 -routeBottomRoutingLayer 2

create_ccopt_clock_tree_spec -file clock.spec
source clock.spec

ccopt_design -cts

file mkdir ../report/CTS
report_ccopt_skew_groups -summary -file ../report/CTS/skew_group.rpt

foreach libraryname $cts_inv_cells {
  echo "setDontUse $libraryname true"
  setDontUse $libraryname true
}

foreach libraryname $cts_gate_cells {
  echo "setDontUse $libraryname true"
  setDontUse $libraryname true
}

saveDesign ../save/CTS.enc
```

---

## 相关笔记

- [CTS 任务](./cts-task.md)
- [CTS：clock inv 长树 / vs buffer / 为何 LVT](./clock-inverter-lvt-cts.md)
- [CTS 概念串讲](./basic.md)
- [同脚本带解析](./cts-command.md)
- [`dtmf.ccopt` 引导 vs `ccopt_design`](../2026_08_08/dtmf-ccopt-cts.md)

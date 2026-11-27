
## 做 a7 项目 关键指令

### 1.Import design

```tcl
source xxx.gloabls
init design
```


### 2.floorplan

```tcl
floorPlan -site core -s 880 709 1 1 1 1
```

```tcl
defIn ../../input/floorplan_macro.def
```

摆放 macro

```
addHaloToBlock {8 8 8 8} -allBlock
```

设置 Block（macro） 的spacing为 8 一方面是为了让 block的 pin(io port)能出来 一方面是跟 Halo的宽度保持一致

添加  Endcap / Well Tap

```tcl
# endcap cell

set endcap_right   "BOUNDARY_LEFTBWP40P140"
set endcap_left    "BOUNDARY_RIGHTBWP40P140"
set endcap_top     "BOUNDARY_LEFTBWP40P140  FILL2BWP40P140"
set endcap_bottom  "BOUNDARY_LEFTBWP40P140  FILL2BWP40P140"

setEndCapMode -reset

setEndCapMode \
  -leftEdge $endcap_left \
  -rightEdge $endcap_right \
  -topEdge $endcap_top \
  -bottomEdge $endcap_bottom \
  -prefix ENDCAP \
  -boundary_tap true

set_well_tap_mode \
  -rule 30 \
  -bottom_tap_cell TAPCELLBWP40P140 \
  -top_tap_cell TAPCELLBWP40P140

addEndCap

addWellTap -cell TAPCELLBWP40P140 -cellInterval 60 -prefix WELLTAP
```


```tcl
getLogFileName          ;# 拿到当前会话 log 的路径
gvim [getLogFileName]   ;# 直接打开——从会话第一条记到最后一条，一条不丢

dbGet top.fplan.area
dbShape [dbGet selected.boxes] -output area
dbShape [dbGet selected.boxes] -output polygon

gvim init_fp.tcl
```
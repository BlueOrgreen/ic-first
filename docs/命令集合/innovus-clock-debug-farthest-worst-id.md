# Innovus Clock Debug：最远 Sink / 高亮 Worst ID Path

> 日期：2026-09-09  
> 来源：截图识别整理（picture-tcl）+ 解析  
> 工具：Cadence Innovus  
> 阶段：CTS / Post-CTS 时钟树排查  
> 脚本目录：`/data/scripts/innovus_clock_debug_scripts/`

---

## 一句话

> 同目录两套脚本：**物理曼哈顿最远的 sink**（`findingFarthestSink`）vs **高亮 worst insertion-delay 路径**（`highlighting_worst_ID_paths.tcl`）。一个盯几何最长，一个盯 delay/ID 最差。

---

## 原图

![findingFarthestSink：source / -help / 运行例](./images/innovus-finding-farthest-sink.png)

---

## 图 1：命令转录

```tcl
innovus 95> source /data/scripts/innovus_clock_debug_scripts/finding_geometrically_farthest_sink.tcl
```

【回显】`1`

```tcl
innovus 96> findingFarthestSink -help
```

【回显】（help 摘要）

```
Usage: findingFarthestSink [-help] -in_clock_tree <string> -root <string> -skew_group <string>
       find out the max sink by calculating its manhattan distance
  -help:                  Prints out this usage
  -in_clock_tree <string> (required) Specify the clock tree name
  -root <string>          (required) Specify the root name
  -skew_group <string>    (required) Specify the skew group name
```

```tcl
innovus 97> findingFarthestSink -in_clock_tree CLKIN -root CLKIN -skew_group CLKIN/func
```

同目录可见脚本（截图 `ls`）：

```text
calculate_path_net_length_layer_wise.tcl
clock_path_based_stage_delay.tcl
finding_geometrically_farthest_sink.tcl
highlighting_worst_ID_paths.tcl
…
```

---

## 解析：两套能力分别干什么

| 脚本 / 命令 | 盯什么 | 口径 |
|-------------|--------|------|
| **`finding_geometrically_farthest_sink.tcl` → `findingFarthestSink`** | **物理路径最长**的 sink | 按 **曼哈顿距离**（Manhattan）从 root 量到各 sink，找最远 |
| **`highlighting_worst_ID_paths.tcl`** | **高亮 worst path**（ID = Insertion Delay） | 按时钟 **插入延迟最差** 的路径做高亮，便于在版图上看「delay 最长」的枝 |

> **几何最远 ≠ delay 最差。**  
> 直线远但级数少 / 金属好 → Manhattan 大、ID 未必最大；绕得多、buffer 多 → ID 差、几何未必最远。两套脚本互补。

```
物理最长（Manhattan）     →  findingFarthestSink
ID / latency 最差路径高亮 →  highlighting_worst_ID_paths.tcl
```

---

## `findingFarthestSink` 拆解

### 用法

```tcl
source /data/scripts/innovus_clock_debug_scripts/finding_geometrically_farthest_sink.tcl

findingFarthestSink \
  -in_clock_tree <clock_tree> \
  -root <root> \
  -skew_group <skew_group>
```

### 本例

```tcl
findingFarthestSink -in_clock_tree CLKIN -root CLKIN -skew_group CLKIN/func
```

| 选项 | 本例 | 含义 |
|------|------|------|
| `-in_clock_tree` | `CLKIN` | 时钟树名 |
| `-root` | `CLKIN` | 树根（源）名 |
| `-skew_group` | `CLKIN/func` | skew group（常与 mode/功能组相关） |

**help 原话：** *find out the max sink by calculating its manhattan distance*  
→ 在指定 tree / root / skew_group 下，算各 sink 相对 root 的曼哈顿距离，给出 **最远 sink**。

### 何时用

- Latency 图 / `clock_tree.rpt` 里某枝偏长，想确认是否 **几何上就摆得远**
- 和 `report_clock_timing -type latency` 对照：远 sink 的 ID 是否也差

---

## `highlighting_worst_ID_paths.tcl`（高亮 worst ID path）

截图 **未展开** 该脚本的 `-help` / 运行行，但同目录文件名即用途：

```tcl
source /data/scripts/innovus_clock_debug_scripts/highlighting_worst_ID_paths.tcl
# 再按脚本提供的 proc 名 -help / 传 clock·skew_group 等参数（以环境内 help 为准）
```

| 点 | 说明 |
|----|------|
| **ID** | Insertion Delay（插入延迟） |
| **作用** | 在 GUI 里 **高亮** insertion delay 最差的时钟路径 |
| **和 farthest 对比** | farthest = 几何；本脚本 = **时序/延迟** 意义上的 worst path |

实操建议：source 后对该 proc 跑 `-help`，参数往往也需要 clock tree / skew group 一类信息（与 farthest 同类上下文）。

---

## 同目录其它脚本（截图可见，备查）

| 文件 | 从命名推断 |
|------|------------|
| `calculate_path_net_length_layer_wise.tcl` | 按层统计 path 上网长 |
| `clock_path_based_stage_delay.tcl` | 按时钟路径分段 delay |

---

## 推荐排查顺序

```
ccopt_design 后
    ↓
report_ccopt_clock_tree_structure / Latency 图
    ↓
findingFarthestSink …          ← 物理最远 sink
highlighting_worst_ID_paths …  ← 高亮 ID 最差路径
    ↓
report_clock_timing -to <sink>/CP -type latency -verbose
```

---

## 相关笔记

- [CTS 脚本 cts-command](../吾爱ic知识笔记/cts/cts-command.md)
- [report_ccopt_clock_tree_structure](./report-ccopt-clock-tree-structure.md)
- [report_clock_timing -type latency](./report-clock-timing-latency.md)
- [cts-task §7 课程实验](../吾爱ic知识笔记/cts/cts-task.md)
- [Clock Buffer / insertion_delay](../吾爱ic知识笔记/setup_opt/clock-buffer-insertion-delay.md)

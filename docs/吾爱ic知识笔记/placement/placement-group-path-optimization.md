# Placement：单独针对某条路径进行优化（Path Group 分组）

> 日期：2026-08-22  
> 来源：课件脚本截图整理

---

![分组优化脚本（项目脚本截图）](./images/placement-path-group-script.png)

---

## 场景

Placement 之后整体 timing 大体收敛，但**某一块层次**的 path 明显偏慢、拖住 all 的 WNS/TNS（本例：FPU 数据通路 `FPU1_u_dpu_fp_dp`）。这时有两个选择：

| 做法 | 代价 |
|------|------|
| 全局加大 effort（`setOptMode -effort high` + 重跑优化） | 跑得慢；为不重要的 path 挪面积/插 buffer，可能顾此失彼 |
| **把和这块相关的所有 path 单独收成一个命名 path group，给这个组单独设 effort / weight** | 精准下药，只对热点区域加力度 |

截图脚本就是后者——**"单独针对某条路径（某个模块）进行优化"** 的项目脚本写法。

---

## 脚本转录（按截图逐行）

```tcl
set hier_name_prefix  u_cortexa7noram/u_ca7dpu/FPU1_u_dpu_fp_dp
set group_name        GROUP_TO_DPU_FP_DP
set effort            high
set weight            [?]        ;# 截图未识别全；常见取 2~5，越大优先级越高
set if_from_self      [?]        ;# 开关：是否把该模块"内部"的 path 也收进组
set if_set            1
set_multi_cpu_usage -localCpu 32

set cells [get_cells -quiet -hierarchical -filter "full_name =~ ${hier_name_prefix}*"]
if {[sizeof_collection $cells] && $if_set > 0} {
  tproc_group_path $group_name $reg $cells $effort $weight
}
```

**转录说明（OCR 修正）：**

| 图中看到 | 还原 / 说明 |
|----------|-------------|
| `*@full_name =~` | 识别噪声，标准写法 `-filter "full_name =~ ${hier_name_prefix}*"` |
| `sizeof_coll` | `sizeof_collection`（collection 取元素个数） |
| `lCpu 32` | `set_multi_cpu_usage -localCpu 32`（多核并行） |
| `one seed` / `ph {true` / `nt.enc` | 窗口/标题栏残迹，非脚本内容（`nt.enc` 应是打开的 `.enc` 数据库名片段） |
| `$reg` | 变量来自脚本上文（截图未包含其 set 行） |
| `[?]` | 看不清，按惯例含义推断 |

`tproc_group_path` 是**项目自定义 proc**（tproc = 项目 tcl proc 库前缀），内部封装"建 path group + 设 effort/weight"的原生命令。

---

## 逐行拆解

| 行 | 作用 |
|----|------|
| `hier_name_prefix` | 要重点优化的**目标模块完整层次路径前缀**——比手点某几个 from/to 点更省事、更全 |
| `group_name GROUP_TO_DPU_FP_DP` | 分组名。命名习惯：**TO_xxx** = 收"终点落在这块"的 path；也有 FROM_xxx（起点在这块）、SELF（模块内部 path，对应 `if_from_self` 开关）的组合 |
| `effort high` | 这个组**单独**用 high effort 优化，别的组不受影响 |
| `weight` | 组权重：优化预算（迭代次数/力度）按权重分配，权重高的组多分 |
| `if_set 1` | 这段功能的总开关：0 = 跳过不建组（脚本一套参数多处复用时方便关掉） |
| `set_multi_cpu_usage -localCpu 32` | 本机 32 核并行跑优化 |
| `get_cells -quiet -hierarchical -filter "full_name =~ prefix*"` | 抓出该层次下**所有** cell（含子层次）；`-quiet` = 抓不到也不报错 |
| `if {[sizeof_collection $cells] && $if_set > 0}` | **双重防呆**：层次抓到东西、且开关打开，才去建组——层次名改了/模块被综合优化掉时不会静默建出空组 |
| `tproc_group_path ...` | 建组 + 设 effort/weight 的项目封装 |

---

## 原理：为什么"分个组"就能单独优化

1. **STA / 优化都按 path group 组织**：汇总表按组拆行（reg2reg / in2reg / reg2out / mem2reg…，见 [Placement 阶段笔记 §3.1](./placement-task.md)），优化预算也按组分配（默认组 weight = 1，大致均分）。

2. **`group_path` 把满足条件的 path 从默认组里抽出来**，归入命名自定义组——之后这条 path 单独统计、单独优化。

3. **给自定义组加 weight / effort** = 告诉工具"这块优先"：WNS 最差的组本来就会吸走较多精力，加权后更是稳拿大头。

原生命令长什么样（`tproc_group_path` 封装的本质）：

```tcl
# 把"终点落在这些 cell"的 path 收进命名组（-from / -to / -through 圈范围）
group_path -name GROUP_TO_DPU_FP_DP -to <endpoints>

# 组级优化选项（effort / weight 等；选项以自己版本 -help 为准）
set_path_group_options -name GROUP_TO_DPU_FP_DP -effort high
```

> **一句话原理：分组 + 加权 = 把优化预算从"撒胡椒面"改成"精准投放"。**

---

## 用法要点

| 要点 | 说明 |
|------|------|
| **时机** | 建组要在**跑优化之前**（`place_opt_design` / `optDesign` 前），组定义是优化的输入；改组后要重跑优化才生效 |
| **看结果** | 建组后 `timeDesign` / `optDesign` 汇总表会**多一行 `GROUP_TO_DPU_FP_DP`**，WNS/TNS 单列——专门盯这块的收敛，不用在 all 里大海捞针 |
| **层次名要跟 netlist** | `hier_name_prefix` 来自网表层次；综合/RTL 改动导致层次变了要同步改（脚本用 `sizeof_collection` 判空就是防这个） |
| **weight 不是越大越好** | 这边多分预算，别的组就少分——修完看该组 WNS 的同时也要看 **all**，别拆东墙补西墙 |
| **和 OCV/derate 的关系** | 分组只改"优化力度的分配"，分析口径（OCV、derate、uncertainty）不变——见 [Placement 阶段笔记 §设置脚本](./placement-task.md) |

---

## 相关笔记

- [Placement（阶段笔记：指令 + 报告判读）](./placement-task.md) —— path group 汇总表、`optDesign` 流程
- [Placement 后的检查：Setup Timing 判据与 DRV 指标](./placement-drv-max-tran-cap.md) —— `optDesign -incr`、50ps 判据
- [Setup WNS/TNS](../2026_07_19/setup-wns-tns.md) —— WNS/TNS 按组统计的含义

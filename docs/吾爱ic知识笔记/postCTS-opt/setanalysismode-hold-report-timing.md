# `setAnalysisMode -checkType hold` + `report_timing -to <buf>`

> 日期：2026-09-09  
> 来源：实操截图 + 学习问答整理  
> 阶段：PostCTS（hold 排查）  
> 设计：`cortexa7core`  
> 工具：Cadence Innovus

---

## 问题 / 说法

这两条命令合在一起：

```tcl
setAnalysisMode -checkType hold
report_timing -to u_cortexa7noram/u_ca7icu/FE_PHC45172_u_ca7icu_ctl_dataram_strb_prearb_ic1_0
```

作用是：**切换到报 hold timing 的模式**，并且 **报经过这个 buf 的 path 的 hold**。

---

## 一句话

> 先 `setAnalysisMode -checkType hold` 把分析默认切到 **hold**；再 `report_timing -to <该 buf 实例>`，打出 **以该点为终点（经此 buf）相关的 hold 路径**。

---

## 原图

![setAnalysisMode -checkType hold](./images/setanalysismode-checktype-hold.png)

![report_timing -to … buf](./images/report-timing-to-hold-buf.png)

---

## 命令转录

```tcl
innovus 17> setAnalysisMode -checkType hold

innovus 18> report_timing -to u_cortexa7noram/u_ca7icu/FE_PHC45172_u_ca7icu_ctl_dataram_strb_prearb_ic1_0
```

【回显】第二条后常见报告头分隔线：

```
#######################################################
```

---

## 解析

### 1. `setAnalysisMode -checkType hold`

| 部分 | 含义 |
|------|------|
| `setAnalysisMode` | 配置时序 **分析模式**（全局默认怎么报/怎么算） |
| `-checkType hold` | 默认检查类型切到 **hold**（保持时间） |

不设的话，很多流程默认偏 **setup（max）**；PostCTS 盯 hold 时先切一下，后续 `report_timing` / GUI 才按 hold 口径出。

对照：脚本里也常见 `timeDesign -postCTS -hold`；这里是 **交互式** 先改 analysis mode，再定点 `report_timing`。

### 2. `report_timing -to <buf>`

| 部分 | 含义 |
|------|------|
| `report_timing` | 出 timing path 报告 |
| `-to …` | 指定 **终点**（本例为某实例名） |
| 实例名 | `…/FE_PHC45172_u_ca7icu_ctl_dataram_strb_prearb_ic1_0` —— 名称带 `FE_PHC…`，多为 flow/ECO 插入的 **buffer 类实例** |

在已切 **hold** 的前提下：

- 报告的是 **hold** 路径（不是 setup）
- `-to` 钉住该 buf → 看 **经过 / 落到这个 buf 相关** 的 hold path（slack、launch/capture、data delay 等）

> 若工具要求写到具体 pin，可再写成 `…/A` 或 `…/Y`（以网表 pin 名为准）；本例实操直接 `-to` 实例名。

### 3. 为何拆成两步

```
setAnalysisMode -checkType hold     ← 全局：以后默认按 hold 报
        ↓
report_timing -to <可疑 buf>        ← 局部：只看经过这个 buf 的 hold path
```

| 只做其一 | 风险 |
|----------|------|
| 只 `report_timing -to`、未切 hold | 可能仍按 setup/max 报，看错问题 |
| 只切 hold、不指定 `-to` | 出一堆 hold，难定位「是不是这个 buf」 |

### 4. 和 PostCTS 脚本的关系

脚本大流程（见 [postcts-opt-setup-script](./postcts-opt-setup-script.md)）用 `timeDesign -postCTS -hold` 出汇总；  
本两条是 **点名某个 buf** 做交互深挖——常见于 hold 插 buf 后复查、或怀疑某段 buffer 上的 hold path。

---

## 实操提示

```tcl
# 查完 hold 若要改回 setup 默认（按需）
setAnalysisMode -checkType setup
# 或项目惯用的 checkType / analysisType 组合
```

配合：`report_timing -path_type full_clock` / `-net` 等可再展开时钟与 net（需要时再加）。

---

## 面试速答

**Q：这两条在干什么？**  
> `setAnalysisMode -checkType hold` 把报告切到 hold；`report_timing -to <buf>` 打出经过该 buffer 的 hold path，用于 PostCTS 定点排查。

---

## 相关文档

- [PostCTS：setup 优化脚本](./postcts-opt-setup-script.md)
- [PostCTS 脚本全文](../../命令集合/postcts-command.md)
- [cts-task：hold 排查](../cts/cts-task.md)
- [面试：postCTS path 怎么 qualify](../../面试汇总/13-postcts-path-qualify.md)

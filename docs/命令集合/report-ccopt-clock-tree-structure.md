# `report_ccopt_clock_tree_structure`（CTS 后时钟树结构报告）

> 工具：Cadence Innovus（CCOpt / ccopt 流程）  
> 阶段：`ccopt_design` 做完之后（Post-CTS 排查）  
> 类型：时钟树结构（Clock Tree Structure）报告

---

## 命令

```tcl
report_ccopt_clock_tree_structure \
    -show_sinks \
    -expand_below_logic \
    -expand_generated_clock_trees independently_and_inline \
    -file clock_tree.rpt
```

---

## 一句话

**把 CCOpt 建好的时钟树「结构」完整导出**：从每个时钟根开始，逐级列出用了哪些树单元、到达哪些 sink，并把分频/门控等派生时钟的子树也展开，最终写到 `clock_tree.rpt`，用来**查长枝、点对点树、树数量与 Skew Group**。

---

## 拆解

| 选项 | 含义 |
|------|------|
| `report_ccopt_clock_tree_structure` | CCOpt 专有报告：给出时钟树的层次结构（root → 各级 buffer/inverter → 叶子 sink） |
| `-show_sinks` | 报告中并列出每个 **sink**（寄存器 / Latch / 宏的 clock pin），方便确认树叶端是否齐全 |
| `-expand_below_logic` | 展开到**逻辑单元以下**。时钟穿过 ICG 门控、逻辑门后还要继续往下走的树枝，也一起展开显示，而不是停在逻辑单元 |
| `-expand_generated_clock_trees independently_and_inline` | 展开 **generated clock**（由 `create_clock` 派生出来的分频/倍频/门控时钟，如 `CLK_DIV`）的子树。<br>值 `independently_and_inline` 表示**两层都出**：既作为一棵独立子树单独列出，又内联在主时钟树里连同上下文一起显示 |
| `-file clock_tree.rpt` | 报告输出到文件 `clock_tree.rpt`（默认是打印到 screen / log） |

---

## 每个选项在排查里管什么

- **`-show_sinks`** → 对树上的每一个 `FF/CK`，能一眼看见有没有漏掉或挂错位置的 sink。
- **`-expand_below_logic`** → ICG 这种门控单元本是时钟树上的「分叉点」；不展开它，你会以为树到 ICG 就断了。加上这句才能看清门控之后的真实结构。
- **`-expand_generated_clock_trees independently_and_inline`** → 信号里往往同时有主时钟 + 分频时钟；这个参数保证分频那一支既单独成树被看到，也放在主树里看它从哪分支出来，避免漏看「树数量」。
- **`-file clock_tree.rpt`** → 树结构通常很长，落盘方便搜索，也便于和 `dtmf.sdc` / Latency 图对照。

---

## 输出怎么读（clock_tree.rpt）

打开 `clock_tree.rpt` 时重点看这几类问题：

| 现象 | 含义 / 怎么办 |
|------|---------------|
| **长枝** | 某一分支比其它 sink 晚很多 → 查为何长，通常倾向**做短** |
| **偏短且 Hold 差** | 该支 arrival 偏早、hold 紧 → 倾向**做长**（插 buffer 拉长） |
| **点对点树（Total FF: 1）** | 一棵树只带 1 个 FF，设 balance delay **意义不大** → 先回看功能/约束是否该并进大树，而不是硬设 delay |
| **树数量与 SDC 对不上** | `clock_tree.rpt` 里的树应该≈ `create_clock` + `create_generated_clock` 的数量；对不上说明树被合并/丢失了 |

口诀：

```text
多数 sink 对齐 → 看齐不齐（skew）
偏长的枝     → 查为何长 → 倾向做短
偏短且 hold 差 → 倾向做长
先对 SDC 树数量，再对 clock_tree.rpt 结构
```

---

## 流程位置

```
ccopt_design 做完
    ↓
看 Latency 图：红点=sink，左轴=latency；数几棵树、谁不齐
    ↓
对照 dtmf.sdc：create_clock / generated_clock 数量是否≈6
    ↓
report_ccopt_clock_tree_structure … -file clock_tree.rpt   ← 本命令
    ↓
打开 rpt：查长枝、点对点树（Total FF:1 则设 delay 往往没用）
    ↓
结合 setup/hold：决定对该 clock path 做短还是做长
```

---

## 相关文档

- [course.md · CCOpt 与时钟树结构排查](../吾爱ic知识笔记/2026_08_08/course.md) —— 本节流程的上下文与 Latency 图 / `DAG` skew 汇总
- [cts/basic.md](../吾爱ic知识笔记/cts/basic.md) —— CTS 核心概念（Skew Group / Clock Tree / Useful Skew）
- [cts/cts-task.md](../吾爱ic知识笔记/cts/cts-task.md) —— CTS 各阶段动作与常用报告
- [`dtmf.ccopt` 引导 CTS](../吾爱ic知识笔记/2026_08_08/dtmf-ccopt-cts.md) —— `ccopt_design` 建树执行与配置关系

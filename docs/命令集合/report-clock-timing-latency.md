# `report_clock_timing -to <x> -type latency`（时钟延迟报告）

> 工具：Synopsys PrimeTime / Design Compiler  
> 类型：时钟时序（Clock Timing）报告  
> 阶段：综合（synthesis）之后、或 STA / sign-off 阶段查看时钟树

---

## 命令

```tcl
report_clock_timing -to <x> -type latency

# 展开路径细节（推荐排查时加）
report_clock_timing -to <x> -type latency -verbose
```

### 实操例（`cortexa7core`）

```tcl
report_clock_timing -to u_cortexa7noram/u_ca7tlb/u_tlb_pagewalk_pagewalk_raw_data_reg_49_/CP -type latency

report_clock_timing -to u_cortexa7noram/u_ca7tlb/u_tlb_pagewalk_pagewalk_raw_data_reg_49_/CP -type latency -verbose
```

报告头常见：`# Design: cortexa7core`、`Clock: CLKIN`。

---

## 一句话

报告**从时钟源到点 `<x>`（通常是某个寄存器的时钟脚）这条路径上的时钟延迟（latency）**；加 **`-verbose`** 可分析到 sink 的**路径情况**（各级 cell/net delay）。

---

## 拆解

| 选项 | 含义 |
|------|------|
| `report_clock_timing` | Synopsys 工具里报告时钟网络时序信息的命令（不是 Innovus，是 DC/PT 系） |
| `-to <x>` | 指定报告的**终点**。`<x>` 一般是一个寄存器的时钟引脚，如 `reg1/CK` 或 `…/CP`。时钟 timing 从源一路测到这个点，即「测到哪」 |
| `-type latency` | 指定输出哪一类指标，这里是 **latency（时钟延迟）**。其它常见取值见下表 |
| `-verbose` | **详细路径**：在 latency 汇总之外展开沿途级数与分段 delay，便于看树深、绕路、哪一级偏慢 |

### `-type` 的常见取值

| 取值 | 含义 |
|------|------|
| `latency` | 时钟延迟（source latency + network latency），即从源到叶端的插入延迟 |
| `skew` | 时钟偏移：同一时钟树不同叶端到达时间的差值 |
| `uncertainty` | 时钟不确定度（源抖动 + 外部偏差等，保守裕量） |
| `jitter` | 时钟抖动（周期间的时间波动） |
| `transition` | 时钟引脚处的转换（跳变）时间 |

---

## latency 的构成

```
clock latency = source latency（时钟源自身延迟，来自 library/source 定义）
              + network latency（时钟经过时钟树从源传播到 <x> 的网络延迟）
```

- **source latency**：时钟源（source / create_clock 引脚）自带的延迟，通常来自库定义或人为指定的延迟。
- **network latency**：时钟信号从源经时钟树（buffer、互连线）到达叶端 `<x>` 所花的时间，即 CTS 插树带来的插入延迟。

---

## 为什么看 latency

- 确认某个寄存器的时钟插入延迟是否符合约束（`set_clock_latency`）与 **CTS 之后** 的预期。
- 对比同一时钟树不同叶端的 latency，可判断 skew 是否过大。
- 检查时钟树的深度 / buffer 层次是否合理（latency 过大可能是插树过多或路径绕远）。
- `-type latency` 专门只看延迟这个量，便于在 postCTS / sign-off 时逐一核对关键叶端。

---

## 输出解读

报告中每个被报告的 `-to <x>` 端会给出类似：

```
clock latency  =  source latency
               +  network latency
Clock tree delay ...
```

- **latency 数值** 即该叶端的插入延迟，单位通常为 `ns` 或 `ps`。
- 若同时对比多个端点，取它们的差值即可得 **skew**（可换 `-type skew` 直接出）。

---

## 流程位置

```
create_clock 定义时钟
        ↓
set_clock_latency / CTS 建树（clock_opt）
        ↓
report_clock_timing -to <x> -type latency   ← 本命令，核对叶端插入延迟
```

---

## 相关文档

- [CTS 脚本 · report_clock_timing 增补](../吾爱ic知识笔记/cts/cts-command.md)（cortexa7core 两条命令与配合用法）
- [24 · CTS 入门](../24-cts-入门.md)
- [60 · STA 时钟入门](../60-sta-clk-入门.md)
- [52 · Clock Skew 入门](../52-clock-skew-入门.md)

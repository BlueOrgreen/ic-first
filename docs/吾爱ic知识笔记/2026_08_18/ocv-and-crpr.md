# OCV 与 CRPR

> 日期：2026-08-18  
> 来源：学习问答整理

---

## 问题

讲讲 OCV？  
为什么会有 OCV？OCV 在 path 上是如何作用的？对 Timing 有什么影响？  
OCV 和 CRPR（CPPR）有什么区别？

---

## 解答

### 1. 什么是 OCV，为什么会有 OCV

**OCV（On-Chip Variation，片上偏差）**：半导体器件参数受**工艺、温度、电压（PVT）**等多种因素影响，这些因素在芯片的不同位置存在微小差异，从而导致 delay 产生偏差——同一颗芯片上不同区域的晶体管速度有快有慢。

为了在时序分析中覆盖实际生产的不确定性，引入了 OCV：**通过设置全局偏移因子（derate）来模拟局部工艺参数的波动**，使设计更加保守可靠。

### 2. OCV 在 path 上的作用

OCV 在 path 上设置统一的 derate，从而模拟生产过程中产生的偏差。具体而言，derate 指对 **launch、capture、data path、cell 和 net** 上设置一个比理想情况更为**悲观**的倍数，使设计能够覆盖生产过程的偏差。

### 3. OCV 对 Timing 的影响

| # | 影响点 | 说明 |
|---|--------|------|
| 1 | **引入局部波动与悲观度** | OCV 考虑同一芯片上不同区域晶体管因工艺、温度、电压等条件变化产生的局部波动；通过在时序路径上设置统一的 derate，对 delay 添加比理想情况更悲观的倍数，覆盖实际生产中的 variation |
| 2 | **影响 Setup / Hold 的计算逻辑** | 标准 OCV 模式下：**Setup** 分析时 launch path 用最差时序库（或较大 derate，如 1.1）、capture path 用最好时序库（或较小 derate，如 0.9），模拟最悲观情况；**Hold** 分析则相反 |
| 3 | **产生 Clock Skew** | OCV 对不同时钟路径应用不同 derate，原本相同的时钟路径延迟会因此产生偏差。例如两条 clk path 长度均为 1，分别应用 1.05 和 0.95 的 derate，原本为 0 的 skew 就变成 0.1 的 skew |
| 4 | **共同路径过度悲观** | OCV 会对包括**共同路径（common path）**在内的所有路径应用 derate，导致共同路径延迟相减时出现负值或过于保守的结果，Timing 分析过于严格 → 需结合 **CPPR/CRPR** 去除共同路径上的悲观计算量 |

### 4. OCV 和 CRPR 的区别

**CRPR（Clock Reconvergence Pessimism Removal，时钟路径悲观去除）**，也称为 **CPPR（Clock Path Pessimism Removal）**，中文名「共同路径悲观去除」。

| 对比项 | OCV | CRPR / CPPR |
|--------|-----|-------------|
| **定义** | PVT 等外界条件变化导致同一晶圆 / 同一 Die 上不同区域晶体管速度出现快慢偏差的现象 | 去除时钟路径中共同路径上因 OCV derate 计算而产生的过度悲观量 |
| **做什么** | 模拟局部波动：在 launch / capture 路径上设置不同 derate 因子体现不确定性 | 识别时钟信号经过的共同路径部分，移除这部分的悲观估计，只计算不同路径上的 OCV 影响 |
| **对共同路径** | 计算时考虑共同路径的悲观影响 → 结果过于保守 | 修正 OCV 在共同路径上造成的不合理悲观 |

**核心区别一句话**：OCV 引入偏差，CRPR 修正由 OCV 在共同路径上造成的不合理悲观。

---

## 相关笔记

- [Clock Path 与 Data Path](../2026_08_04/clock-path-and-data-path.md)
- [PreCTS 与 PostCTS](../2026_07_14/prects-postcts.md)
- [MMMC](../2026_07_26/multi_mode_multi_corner.md)

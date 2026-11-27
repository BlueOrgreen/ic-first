# 07 - Timing Report：Launch/Capture Latency 与是否已做 CTS

> 面试向 · 读报告实战 · 配合 [14 - Launch/Capture](../14-launch-capture-path-入门.md)、[52 - Clock Skew](../52-clock-skew-入门.md)、[06 - Timing 分析](./06-timing-analysis-problematic-paths.md) 阅读

[← 面试汇总目录](./README.md) | [上一篇：Timing 分析与问题 Path](./06-timing-analysis-problematic-paths.md) | [返回文档索引](../README.md)

---

## 原始问题

针对下图 timing report：

1. **Launch clock latency** 为何是 **0.11**？  
2. **Capture clock latency** 为何是 **0.12**？  
3. 什么原因导致两者不同？  
4. 从 timing report **能否判断是否已经做了 CTS**？

---

## 现象截图

![Timing report：propagated clock network delay 0.11 / 0.12](./images/timing-report-propagated-latency.png)

| 项 | 报告中的值 |
|----|------------|
| Launch：`clock network delay (propagated)` | **0.11** |
| Capture：`clock network delay (propagated)` | **0.12** |
| Launch 沿 / Capture 沿 | 0.00 → 30.00（周期约 30） |
| Data arrival / required / slack | 0.35 / 29.78 / **29.43 MET** |

---

## 面试官出这题在考什么

| 考查点 | 期望能力 |
|--------|----------|
| **会读 clock network delay** | 知道 latency 是时钟源到 FF/CK 的累加延迟 |
| **理解 skew** | Launch/Capture 两值不同 = 两条时钟分支不同 |
| **propagated vs ideal** | 能据此判断是否按真实时钟树在算（常对应 postCTS） |

---

## 参考答案

### Q1 / Q2：为何是 0.11 和 0.12？

报告中的：

```text
clock network delay (propagated)   0.11   ← Launch
clock network delay (propagated)   0.12   ← Capture
```

| 名称 | 含义 |
|------|------|
| **Launch clock latency = 0.11** | 时钟从源到 **UFF0/CK**（发射触发器）的网络延迟 |
| **Capture clock latency = 0.12** | 时钟从源到 **UFF1/CK**（捕获触发器）的网络延迟 |

```
时钟源 CLKM
   ├─→ …时钟树… → UFF0/CK   累计 0.11   ← Launch
   └─→ …时钟树… → UFF1/CK   累计 0.12   ← Capture
```

数值来自 STA 对当前时钟路径上 **buffer + 连线** 的 delay 累加，不是手写常数。

### Q3：为何两者不同？什么原因？

这就是 **clock skew（时钟偏斜）**：

\[
\text{skew} \approx 0.12 - 0.11 = 0.01
\]

| 常见原因 | 说明 |
|----------|------|
| **时钟树路径不同** | 两颗 FF 挂在不同叶子，buffer 级数/型号不同 |
| **连线长度/寄生不同** | clock net 到 UFF0、UFF1 的 RC 不同 |
| **负载不同** | 扇出、电容不同 → 同级 delay 不同 |
| **CTS 平衡有限** | 工具尽量减小 skew，很少做到完全为 0 |

对本例 **setup**（下一拍捕获）：capture 略慢 0.01，对 setup **略有利**。Hold 时 skew 影响方向相反。

### Q4：从 report 能否看出已做 CTS？

**能比较有把握地说：已按真实时钟网络传播，通常表示已做 CTS（或至少已有真实时钟树 delay）。**

关键证据是关键字 **`(propagated)`**：

| 报告写法 | 含义 |
|----------|------|
| **`clock network delay (propagated)`** | 用实际时钟路径 cell/net delay 累加 |
| **`clock network delay (ideal)`** | 仍按理想时钟（设定 latency 或近似 0），多见于 **preCTS** |

本图 Launch / Capture **都是 `(propagated)`**，且 0.11 ≠ 0.12 → 符合 postCTS、真实树下两点 latency 自然不等。

注意：

- **Propagated** 实务上高度对应「已建时钟树 / 已 `set_propagated_clock`」  
- 不能 100% 从这一行反推一定跑过某条 `ccopt_design` 命令，但面试口径：**看到 propagated ≈ 时钟已按真实网络算，相对 ideal 的 preCTS**

---

## 口述 30 秒版

> 0.11 和 0.12 分别是时钟到 launch、capture 触发器 CK 的 propagated network delay。不同是因为两条时钟分支物理路径不一样，也就是 skew。报告里写了 propagated，说明已经按真实时钟树算延迟，一般可以判断 CTS 做过了；如果是 ideal，多半还在 preCTS。

---

## 评分口径

| 等级 | 表现 |
|------|------|
| **优秀** | 点出 propagated；解释 skew 成因；说明对 setup/hold 影响方向不同 |
| **合格** | 说出 latency 是到 CK 的延迟；两值不同是 skew；propagated 表示非 ideal |
| **不合格** | 把 0.11/0.12 说成 data path delay；或断言「有 latency 就一定 CTS」却说不清 ideal/propagated |

---

## 延伸阅读

- [06 - Timing 分析与问题 Path](./06-timing-analysis-problematic-paths.md)
- [14 - Launch/Capture Path 入门](../14-launch-capture-path-入门.md)
- [52 - Clock Skew 入门](../52-clock-skew-入门.md)
- [24 - CTS 入门](../24-cts-入门.md)
- [吾爱 · Setup WNS/TNS](../吾爱ic知识笔记/2026_07_19/setup-wns-tns.md)
- [吾爱 · Placement 阶段看 Timing](../吾爱ic知识笔记/placement/placement-timing-physical-checks.md)

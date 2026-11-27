# NDR 是什么，以及在时钟树综合里的作用

> 日期：2026-07-13  
> 来源：学习问答整理

---

## 问题

什么是 NDR，以及其在时钟树综合里面的作用是什么？

---

## 解答

**NDR**（**Non-Default Routing Rule**，**非默认绕线规则**）是相对于工艺 **默认绕线规则（Default Routing Rule, DRR）** 的一套更严格的金属布线参数。

默认规则通常用最小线宽、最小间距，以尽量提高布线密度；NDR 则会对特定 net 放宽线宽、加大间距，有时还会指定走线层、via 类型等。常见命名如 **w2s2**，表示线宽和间距都是默认值的 **2 倍**。

术语速查中的定义：

> **NDR Rule**：Non-Default Routing Rule。非默认绕线规则，常用于 clock（如 w2s2 = 2× 线宽 2× 间距）

---

## 1. NDR 在 CTS 流程中的位置

CTS 可以分两步理解（见 [24 - CTS 入门 §7](../../24-cts-入门.md#7-cts-与-clock-routing)）：

| 步骤 | 做什么 |
|------|--------|
| **CTS（综合）** | 决定插哪些 buffer、树结构如何，建立逻辑时钟树 |
| **Clock Route（绕线）** | 把时钟树上的 net 用金属线物理连接 |

**NDR 主要作用于 Clock Route 阶段**——即时钟线真正画到版图上的物理规则；CTS 阶段会通过约束和策略告诉工具：时钟 net 要用 NDR。

---

## 2. NDR 在 CTS 里的四大作用

### 2.1 降低串扰（Crosstalk）

时钟线负载大、扇出高，若用默认窄线、小间距，容易被相邻信号线耦合，造成：

- 时钟边沿抖动（jitter）
- 延迟不确定性变大
- skew 难以控制

NDR 用 **更宽的线、更大的间距**，减小耦合电容，让时钟边沿更干净。

### 2.2 降低电阻，改善 delay 和 slew

宽线电阻更低，有利于：

- 降低时钟路径 delay
- 改善 **transition / slew**（满足 `set_max_transition`）
- 减少因 RC 导致的 skew 偏差

CTS 的目标之一就是控制 **skew、latency、slew**；NDR 从物理层支撑这些指标。

### 2.3 减少延迟不确定性（便于时序收敛）

时钟网络对 **OCV / AOCV / POCV** 很敏感。NDR 让时钟路径更稳定、可预测，post-CTS STA 结果更可靠，减少后续 ECO。

### 2.4 配合高层 metal 使用

常见做法是时钟走 **中高层 metal + NDR**：

| 用途 | 推荐层次 | 原因 |
|------|----------|------|
| **Clock** | 中高层 metal（NDR） | 宽线、大间距 → 降低串扰和延迟不确定性 |

例如在 1P10M 工艺里，时钟可走 **M5–M8**（或收窄为 M7–M8），并施加 NDR。

---

## 3. 在工具里怎么体现？

典型 CTS 策略（面试/项目常见）：

| 维度 | 常见做法 |
|------|----------|
| **NDR** | 时钟线用非默认线宽/间距 |
| **目标 skew** | 全局 skew < 50～100ps（视工艺/频率而定） |
| **Clock buffer** | 按驱动能力分层插 CKBUF |

在 Innovus / ICC2 中，通常通过 **NDR rule 定义** + **clock net 绑定 NDR**（或在 CTS spec 里指定）实现。ICC2 示例：

```tcl
# 只做 CTS
clock_opt -to build_clock

# CTS + 时钟绕线（此阶段会应用 NDR）
clock_opt -from build_clock -to route_clock
```

Innovus 对应命令为 `ccopt_design`。

---

## 4. 一句话总结

**NDR 是为时钟网络定制的「加粗、加距」布线规则。** 在 CTS 里，它不负责建树形结构，而是保证时钟线物理实现质量：更少串扰、更稳定 delay/slew、更好 skew 控制，是高质量时钟树的重要一环。

代价是占用更多布线资源和面积，所以一般只对 clock net 使用，普通 signal 仍用默认规则。

---

## 相关文档

- [24 - CTS 入门](../../24-cts-入门.md)
- [51 - IC 后端术语速查 §NDR](../../51-backend-glossary-入门.md)
- [53 - Metal Stack 入门（金属层叠与绕线规划）](../../53-metal-stack-入门.md)
- [面试汇总 - CTS 策略](../../面试汇总/01-后端项目经历指标.md)

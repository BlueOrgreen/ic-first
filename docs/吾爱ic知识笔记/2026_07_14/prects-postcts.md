# PreCTS 和 PostCTS 分别指什么

> 日期：2026-07-14  
> 来源：学习问答整理

---

## 问题

PreCTS 和 PostCTS 分别指什么？

---

## 解答

**PreCTS** 和 **PostCTS**（也写作 Pre-CTS / Post-CTS）是按 **CTS（Clock Tree Synthesis，时钟树综合）** 分界的两个阶段。

| 阶段 | 含义 | 时钟是什么状态 |
|------|------|----------------|
| **PreCTS** | CTS **之前**（通常指 Placement 完成、尚未建时钟树） | 时钟被理想化：工具假定时钟同时到达各触发器，或 skew 用 **uncertainty 预算** 代替 |
| **PostCTS** | CTS **之后**（时钟树已建好，常含时钟绕线 + 后续优化） | 时钟有真实 buffer/网络延迟，**skew / latency 可从报告里直接读到** |

---

## 1. 核心区别

| 维度 | PreCTS | PostCTS |
|------|--------|---------|
| **时钟网络** | 尚未物理实现，理想时钟或预算 skew | 已建时钟树，有真实 buffer 与连线 |
| **skew** | 多为假设 / 预算 | 由 launch / capture clock path 实际体现 |
| **STA 可信度** | 偏乐观，偏估计 | 更接近最终时序表现 |

---

## 2. 与 Clock Uncertainty 的关系

SDC 中 `set_clock_uncertainty` 的组成会随阶段调整：

```
Pre-CTS uncertainty  = clock skew + jitter + margin
Post-CTS uncertainty = jitter + margin          （skew 已由 CTS 实际建出）
```

CTS 完成后，Launch / Capture Path 的 delay 差会 **直接体现在 STA 报告** 的 clock path 段，不再全部压在 uncertainty 里。

---

## 3. 在后端流程中的位置

```
Place → PreCTS 优化/检查 → CTS → PostCTS 优化/STA → Route
```

- **PreCTS**：关注 placement 质量、理想时钟假设下的 setup，并为 CTS 留好 skew 预算
- **PostCTS**：关注真实 skew / latency / slew；Hold 违例常在此阶段增多，需要 `clock_opt` / `optDesign` 等优化

面试里常见说法如「Post-CTS skew 控制在 ±50ps」「Post-CTS max latency 约 1.2ns」，指的都是 **CTS 完成后用真实时钟树量出来的指标**。

---

## 4. 一句话总结

**PreCTS = CTS 之前（理想时钟 / 预算 skew）；PostCTS = CTS 之后（真实时钟树，skew 可实测）。**

---

## 相关文档

- [24 - CTS 入门](../../24-cts-入门.md)
- [52 - Clock Skew 入门](../../52-clock-skew-入门.md)
- [51 - IC 后端术语速查 §Uncertainty](../../51-backend-glossary-入门.md)
- [NDR 与时钟树综合](../2026_07_13/ndr-in-cts.md)

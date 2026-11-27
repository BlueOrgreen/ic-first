# 21 - 高层走线的好处和缺点

> 面试向 · 配合 [53 - Metal Stack](../53-metal-stack-入门.md)、[47 - RC 模型](../47-rc-model-入门.md)、[Power Stripe](../吾爱ic知识笔记/2026_07_16/powerplan-ring-stripe-pin-rail.md)

[← 面试汇总目录](./README.md) | [上一篇：Slew](./20-slew-meaning-and-stages.md) | [返回文档索引](../README.md)

---

## 题目 / 常问题法

1. **高层走线的好处和缺点分别是什么？**
2. **为什么长线 / 电源 / 时钟爱走高层？短线为什么不该乱爬高层？**

一句话答案（可背）：

> **高层金属更厚更宽、电阻小，适合长线 / 电源 / 时钟；但 via 成本高、轨道少且常留给 PG，短线爬高层不划算。**

---

## 考查点

- 知道 **低层细密、高层厚宽** 的 metal stack 分工
- 能从 \(R=\rho L/(W\times T)\) 解释为何高层 **R 更小**
- 能说出 **via 爬层、资源稀缺、和电源抢层** 等代价
- 能对应到：长 net / clock / stripe 用高层；本地信号优先低层

---

## 场景示意

常见形态：pin 在低层（如 G1 / M1–M2）接出一段，再 **via 上到高层（如 IA / Mx 厚金属）** 拉长距离连到对端。

```
[cell A] ──低层──► via↑ ──高层长线──► via↓ ──低层── [cell B]
```

问的就是：**这段「高层长线」值不值得。**

---

## 解答：好处

| 点 | 原因 |
|----|------|
| **电阻更小** | 高层通常更厚、可更宽 → \(R=\rho L/(W\times T)\) 更小 |
| **长线 delay / IR 更好** | 同样长度下 RC、压降更友好，适合长 net、时钟、电源主干 |
| **减轻下层拥塞** | 长线别挤满靠近 std cell pin 的 M1/M2 |
| **电流能力更强** | 厚宽金属更抗 EM，适合大电流（尤其 PG） |

---

## 解答：缺点

| 点 | 原因 |
|----|------|
| **要打一串 via** | pin 多在低层，爬到高层：via R、面积、可靠性都要算进路径 |
| **轨道更少、更「贵」** | 高层 pitch 粗、层数少，常优先留给 **PG / clock** |
| **短线不划算** | 本地连线爬高层，via 开销可能大于线电阻收益 |
| **和电源抢资源** | 信号占满高层 → stripe/mesh 难布，IR 与拥塞一起恶化 |

---

## 怎么用（面试收口）

| 适合高层 | 更适合低层 |
|----------|------------|
| 长距离信号、关键 timing net | 短局部连线、高密度信号 |
| Clock trunk / 部分 clock mesh | Std cell 附近 escape |
| Power ring / stripe / mesh | — |

> **高层适合又长又要低阻的线；短线、密布信号优先下层，高层留给电源 / 时钟 / 关键长 net。**

---

## 相关文档

- [53 - Metal Stack 入门](../53-metal-stack-入门.md)
- [47 - RC 模型入门](../47-rc-model-入门.md)（为何高层适合 power）
- [Powerplan：Ring / Stripe / Rail](../吾爱ic知识笔记/2026_07_16/powerplan-ring-stripe-pin-rail.md)
- [10 - Congestion：何时看](./10-congestion-when-to-check.md)

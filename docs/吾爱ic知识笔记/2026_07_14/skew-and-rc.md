# Skew 是什么，以及它和 RC 的关系

> 日期：2026-07-14  
> 来源：学习问答整理

---

## 问题

Skew 是什么？它和 RC 有什么关系？

---

## 解答

**Skew（时钟偏差）** = 同一时钟沿到达两个触发器时钟脚的时间差：

```
Skew = T_capture − T_launch
```

| 类型 | 条件 | 对 Setup | 对 Hold |
|------|------|----------|---------|
| **Positive Skew** | Capture **晚到**（T_capture > T_launch） | ✅ 有利 | ❌ 不利 |
| **Negative Skew** | Capture **早到**（T_capture < T_launch） | ❌ 不利 | ✅ 有利 |
| **Zero Skew** | 同时到达 | 中性 | 中性 |

理想情况希望各 sink 同时到（zero skew）；现实里每条时钟分支延迟不同，就必然有 skew。

---

## 1. Delay 从哪来：Cell + RC

时钟路径上每一段 delay 大致拆成两块：

| 成分 | 来源 | 典型影响因素 |
|------|------|--------------|
| **Cell delay** | clock buffer / inverter 本身 | 驱动能力、负载、工艺角、电压温度 |
| **Net delay（RC delay）** | 金属连线 | 线长、线宽、线间距、金属层、via |

连线相当于一段 **RC 网络**：电阻 R 阻碍充电，电容 C 要被充满，边沿传播需要时间。线越长、越细、层越低 → **R 和 C 越大 → delay 越大**。

粗略直观：

```
t_delay ≈ f(R × C)
```

**RC 不是 skew 本身，而是造成各分支 delay 不同、从而产生 skew 的主要物理原因之一。**

---

## 2. Skew 和 RC 怎么绑在一起

```
        Clock Root
            │
      ┌─────┴─────┐
   短线 / 少 via    长线 / 多 via / 低层窄线
   R↓ C↓ delay↓    R↑ C↑ delay↑
      │              │
   Launch FF      Capture FF
      T_launch         T_capture
            └─ Skew = 差值 ─┘
```

同一颗时钟树上：

1. **两条分支的 buffer 级数可以一样**，但绕线长度、金属层、via 数不同 → **RC 不同 → net delay 不同 → skew**
2. RC 还会拖慢 **slew（边沿变缓）**；slew 变差又让下一级 buffer 的 cell delay 变大 → **RC 会间接放大路径延迟差**
3. Post-Route / SPEF 抽出的 **寄生 RC** 代入 STA 后，skew 往往比 Pre-CTS 理想时钟、甚至比 CTS 后估算更差——因为真实 RC 才显现

因此：

> **Skew = 各时钟分支（Cell delay + RC delay）之差**  
> CTS 在逻辑上插 buffer 平衡延迟；NDR、高层 metal、加宽加距则是在 **物理上压 RC**，让 delay 更可控、更可预测。

---

## 3. 为什么后端特别盯时钟线上的 RC

| 做法 | 对 RC 的作用 | 对 skew 的意义 |
|------|--------------|----------------|
| 时钟走中高层 metal | R↓、往往 C 也更可控 | 各分支 delay 更容易做平 |
| **NDR**（加粗、加距） | R↓、耦合 C↓ | 减 delay 差与抖动，skew 更稳 |
| 分段插 buffer | 打断超长线，缩小单段 RC | 避免局部 RC 爆炸砸坏整条分支 |
| Clock route 优先 | 缩短绕线、减少绕行 | 直接缩小分支 net delay 差 |

注意区分：

| 路径 | RC 影响的对象 |
|------|----------------|
| **Clock path** | 各分支 RC 差 → **skew / latency / slew** |
| **Data path** | 组合逻辑连线 RC → **T_dp** |

两边是两条不同的物理线：一个影响“敲钟”早晚，一个影响数据到达时间。

---

## 4. 一句话总结

**Skew 是两条时钟路径到达时间之差；RC 是互连延迟的物理根源。** 线长/层/线宽造成各分支 RC 不同 → net delay 不同 → skew。CTS 用 buffer 树去平衡这些 delay，NDR 等规则则从源头把时钟线的 RC（及耦合）压下去，让 skew、latency、slew 更好签核。

---

## 相关文档

- [52 - Clock Skew 入门](../../52-clock-skew-入门.md)
- [24 - CTS 入门](../../24-cts-入门.md)
- [PreCTS 与 PostCTS](./prects-postcts.md)
- [NDR 与时钟树综合](../2026_07_13/ndr-in-cts.md)
- [51 - IC 后端术语速查](../../51-backend-glossary-入门.md)

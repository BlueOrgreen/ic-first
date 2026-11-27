# PT 不过后，可以改 clock uncertainty 吗？

> 日期：2026-08-04  
> 来源：学习问答整理  
> 阶段：STA Signoff / 约束

---

## 问题

在芯片设计中如果做完 PT 后发现不满足，然后再去修改 clock 的 uncertainty 可以吗？

---

## 解答

**可以改，但不能当成「PT 不过就改 uncertainty 糊弄过去」的常规手段。** 要分清：你是在 **调约束/margin 策略**，还是在 **掩盖真实时序问题**。

---

## 1. Uncertainty 是什么

`set_clock_uncertainty` = 给时钟预留的 **裕量（margin）**，用来覆盖：

- 时钟抖动 jitter
- 未建模的 skew / OCV 余量
- 工具/工艺不确定性

STA 里它会 **收紧** setup（或按写法影响 hold），所以 **uncertainty 越大 → 越难满足；改小 → 报告更容易变绿**。

---

## 2. 什么时候可以改

| 情况 | 可不可以 | 说明 |
|------|----------|------|
| 实现阶段本来就用 **较紧** uncertainty，签核用 **规范值** | ✅ 常见 | 实现故意留余量，Signoff 回到 foundry/项目规定值 |
| 项目规定更新、或原先设错（过大/重复计算 OCV） | ✅ | 有依据地改约束 |
| 物理 ECO 已做完，确认是 **约束过严/重复 derate** | ✅ | 和 PD/CAD 对齐后改 |
| PT 不过，**只改小 uncertainty 让报告变绿，版图不动** | ❌ 危险 | 等于降低验收标准，流片风险大 |

---

## 3. 什么时候不该靠它「修」

PT 不过时，优先应：

1. 看是真 path 违例还是约束/异常 path
2. **ECO**：sizing、buffer、改 clock tree、改线
3. 再跑 PT

若唯一手段是把 uncertainty 从例如 0.1ns 改成 0.05ns 就过了——面试/评审里通常会问：**物理上解决了吗？规范允许这个数吗？**

---

## 4. 实现 vs 签核（常见做法）

```
P&R / 实现：uncertainty 偏大（难做一点，多留余量）
        ↓
Signoff PT：按项目/Foundry 正式 uncertainty
```

所以会出现：「实现 PT 紧，签核 PT 用正式值」——这是 **流程设计**，不是事后随便改。

反过来：**签核已经按正式值不过，却把 uncertainty 再改小** → 一般 **不行**，除非书面 waive + 风险评审。

---

## 5. 一句话总结

> **可以改 uncertainty，但必须有规范/流程依据；不能把「改 uncertainty」当成 PT 违例的修复手段。**  
> 真不满足应 ECO/改设计；改约束属于改验收条件，要能讲清楚为什么允许。

---

## 相关文档

- [Clock Path 与 Data Path](./clock-path-and-data-path.md)
- [PreCTS 与 PostCTS](../2026_07_14/prects-postcts.md)
- [SDC 周期放宽 vs PT](../../面试汇总/05-sdc-period-pt-area.md)
- [15 - SDC 入门](../../15-sdc-入门.md)

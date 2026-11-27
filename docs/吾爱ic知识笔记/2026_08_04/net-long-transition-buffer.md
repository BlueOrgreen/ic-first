# Net 长 → Transition 大 → 插 Buffer

> 日期：2026-08-04  
> 来源：学习问答整理  
> 阶段：Placement / Opt / DRV

---

## 问题

> net 长 transition 就会大，需要插入 buffer 来解决。

这句话怎么理解？

---

## 解答

**意思：线太长 → 信号边沿变慢（transition 变大）→ 常靠插 buffer 把边沿「拉陡」。**

---

## 1. 拆开三截

| 说法 | 含义 |
|------|------|
| **net 长** | 两点之间金属连线长，电阻 R、电容 C 都变大 |
| **transition 大** | 信号从 0→1 / 1→0 的**翻转时间（slew）变长**，边沿变钝 |
| **插 buffer** | 中间加驱动单元，分段驱动，把长线拆成多段短线 |

---

## 2. 为什么线长 → transition 大

驱动门要给整段线的 **RC** 充放电：

```
驱动 cell ──很长的 net（R大、C大）──► 下一格 cell
              ↑
         充放电慢 → 边沿钝 → max_transition 易违例
```

transition 太大还会：

- 触发 **max_transition（DRV）** 违例
- 让下一级 **cell delay 变差**（查表时 input slew 大 → delay 大）→ setup 更紧

所以口语说「net 长，tran 就大」。

---

## 3. 为什么插 buffer 能解决

```
原来：  A ════════（很长）════════► B   ← 边沿传到 B 已经很钝

现在：  A ═══► [BUF] ═══► [BUF] ═══► B
              短     短     短
```

Buffer 作用：

1. **分段**：每段 net 变短，RC 变小
2. **重新驱动**：每级把边沿修陡再往下传
3. 结果：沿线 **transition 下降**，DRV/时序都更好修

代价：多占面积、多一点延时，但通常比「一根超长钝线」划算。

---

## 4. 和工具的关系

Placement / `optDesign` / ECO 里修 max_tran，常见手段就是 **sizing + 插 buffer**；本质就是在干这件事。

---

## 5. 一句话总结

> **线长 → RC 大 → 边沿钝（transition 大）；插 buffer = 把长线切开并加强驱动，把 transition 压下去。**

---

## 相关文档

- [Placement 任务](../placement/placement-task.md)（DRV / `optDesign -preCTS -drv`）
- [Transition / Cap / Fanout](../2026_07_10/timing-constraint-transition-cap-fanout.md)
- [Summary：DRV / Density / Overflow](../2026_07_16/summary-report-drv-density-overflow.md)

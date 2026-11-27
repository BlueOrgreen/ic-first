# ICG 是什么

> 日期：2026-07-13  
> 来源：学习问答整理

---

## 问题

给我讲讲 ICG。

---

## 解答

**ICG**（**Integrated Clock Gating**，**集成时钟门控**）是一种专用标准单元，用来在模块不需要工作时**关掉时钟**，从而降低动态功耗。

数字芯片的动态功耗里，时钟网络占比往往很高（可达 30%+）。即使逻辑不翻转，只要时钟还在跳，触发器和时钟树上的 buffer 仍在充放电。ICG 就是在时钟路径上插一个「开关」：使能关 → 下游时钟停跳 → 省电。

---

## 1. 工作原理

典型 ICG 单元有三个关键端口：

| 端口 | 含义 |
|------|------|
| **CK** | 输入时钟（来自上游时钟树） |
| **EN** | 使能（Enable），控制是否放行时钟 |
| **GCK** | 门控后的输出时钟（Gated Clock），送给下游 FF |

```
        EN（使能）
         │
    CK ──┤ ICG ├── GCK ──→ 下游 FF / 子模块
```

- **EN = 1**：GCK 跟随 CK，模块正常工作
- **EN = 0**：GCK 保持静止，下游 FF 不翻转，省电

### 1.1 为什么不用普通 AND 门？

如果用 `GCK = CK & EN`，EN 在 CK 高电平期间变化会产生**毛刺时钟（glitch）**，导致 FF 误触发。

工业级 ICG 内部用 **Latch + AND** 结构（库里的 `CKLNQ`、`CKLHQ` 等 Gated Clock Latch）：

1. 在 CK **低电平**期间，用 latch 采样 EN
2. 在 CK **高电平**期间，用已锁存的 EN 与 CK 做 AND

这样 EN 只在 CK 低电平时更新，避免在 CK 高电平翻转 EN 产生毛刺。

---

## 2. 在设计流程里出现在哪？

| 阶段 | ICG 相关动作 |
|------|-------------|
| **RTL** | 设计师写 `clock_enable`（或用低功耗编码描述模块空闲） |
| **综合** | 工具识别 enable 模式，自动插入 ICG cell |
| **CTS** | ICG 作为时钟树上的特殊单元，和 CKBUF 一起参与时钟树构建 |
| **STA** | 对 ICG 做专门的 **Clock Gating Check** |

综合/P&R 后网表里会出现 `ICG_X1` 这类单元；它是**有时序/使能逻辑**的特殊单元，不是纯物理 filler。

```mermaid
flowchart LR
    RTL["RTL: clock_enable 信号"] --> SYN["综合 DC: 自动插 ICG"]
    SYN --> CTS["CTS: ICG 当时钟单元处理"]
    CTS --> STA["STA: Gating Check"]
```

---

## 3. STA 里的 Clock Gating Check

ICG 有时序要求，STA 会单独检查 EN 与 GCK 的关系（见 [22 - STA 检查 §5](../../22-sta-checks-入门.md#5-clock-gating-checks时钟门控)）：

| 检查 | 说明 | Corner |
|------|------|--------|
| **Gating Setup** | EN 必须在 GCK 某边沿**之前**稳定 | Slow |
| **Gating Hold** | EN 必须**保持足够久**，不能在不该变的时候变 | Fast |

使能时序不对 → 毛刺时钟 → FF 误触发。这是低功耗设计里非常常见的 signoff 项。

SDC 方面，门控时钟通常要用 `create_generated_clock` 描述 GCK 与源时钟 CK 的关系：

```tcl
create_generated_clock -name GCK \
  -source [get_pins ICG/CK] \
  -divide_by 1 \
  [get_pins ICG/GCK]
```

多时钟场景归类（见 [61 - 特殊时序检查 §2](../../61-特殊时序检查-多时钟-入门.md#2-多时钟场景速览)）：

| 场景 | STA 能否精算 | 典型 SDC |
|------|-------------|----------|
| **门控时钟** | ✅ 能（+ gating check） | `create_generated_clock` + ICG 约束 |

---

## 4. 和 CTS 的关系

CTS 策略里，ICG 是低功耗的常见手段（见 [面试汇总 - CTS 策略](../../面试汇总/01-后端项目经历指标.md)）：

| 维度 | 常见做法 |
|------|----------|
| **Clock gating** | 低功耗模块用 ICG |
| **Clock buffer** | 按驱动能力分层插 CKBUF |
| **NDR** | 时钟线用非默认线宽/间距 |

ICG 放在时钟树的分支节点上，可以关掉整棵子树的时钟，比只关数据路径省电得多。CTS 工具会把 ICG 识别为 **Clock Gating Cell**，在建树时正确处理其输入输出。

---

## 5. 一句话总结

**ICG = 带防毛刺逻辑的时钟开关。** 综合根据 RTL 的 enable 信号自动插入，CTS 把它纳入时钟树，STA 用 Gating Setup/Hold 保证使能时序正确。它是数字 IC 低功耗设计里最基础、最常用的手段之一。

---

## 相关文档

- [22 - STA 检查 §5 Clock Gating](../../22-sta-checks-入门.md#5-clock-gating-checks时钟门控)
- [45 - 基本逻辑单元 §7 特殊单元](../../45-basic-logic-cells-入门.md)
- [24 - CTS 入门](../../24-cts-入门.md)
- [51 - 术语速查 §ICG](../../51-backend-glossary-入门.md)
- [54 - 标准单元命名 §Gated Clock Latch](../../54-standard-cell-naming-入门.md)

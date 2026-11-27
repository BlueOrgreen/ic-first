# 12 - 不同阶段的 clock uncertainty 怎么设、依据是什么？

> 面试向 · 约束与时序 margin · 配合 [PreCTS / PostCTS](../吾爱ic知识笔记/2026_07_14/prects-postcts.md)、[Innovus vs PT Uncertainty](../吾爱ic知识笔记/starrc/innovus-vs-pt-uncertainty-consistency.md)、[15 - SDC](../15-sdc-入门.md) 阅读

[← 面试汇总目录](./README.md) | [上一篇：Decap 与 Filler](./11-decap-vs-filler.md) | [返回文档索引](../README.md)

---

## 原始问题

> 不同阶段的 clock uncertainty 怎么设？依据是什么？

---

## 一句话答案

`set_clock_uncertainty` 是给时钟预留的 **guardband（裕量 / margin）**，它有多大**取决于这个阶段 skew 到底实测了没有**：

**Setup uncertainty：**

```
place     = jitter + skew(预估 future skew) + margin   ← 时钟没建，skew 靠预算 → 最大
Post-CTS  = jitter + margin                            ← set_propagated_clock，skew 体现在报告 → 变小
Signoff   = foundry/项目正式值                         ← 比实现略松，最后验收
```

**Hold uncertainty：**

```
place     ≈ margin         ← 不用 jitter：hold 是同沿检查，jitter 共模可抵消
Post-CTS  = margin         ← 只需 timing margin
```

---

## Uncertainty 覆盖什么

```
set_clock_uncertainty  ≈  本阶段未建模的 skew  +  jitter  +  OCV / 工具-模型差异 / SI
```

它把「说不准的余量」提前算死、**收紧**setup（或影响 hold），所以 **越大越难满足、越小报告越容易变绿**。

---

## 按阶段怎么设（含项目示例）

| 阶段 | 时钟状态 | uncertainty 覆盖什么 | 大小 | 项目/常见示例 |
|------|----------|----------------------|------|----------------|
| **Pre-CTS**（Place 后、建树前） | ideal，无真实时钟树 | **skew 预算** + jitter + margin | **最大** | `-setup 0.180`（见 [cts-task](../吾爱ic知识笔记/cts/cts-task.md)） |
| **Post-CTS**（建树后） | 时钟树已建、skew 实测 | **jitter + margin**（skew 已实测、从预算拿掉） | **变小** | Innovus setup `0.10～0.12` / hold `0.06～0.08` |
| **Signoff（PT）** | 真实时钟 + 签核 SPEF | foundry/项目正式值（jitter + OCV） | 比实现**略松** | PT setup `0.09` / hold `0.05` |

实现侧示例：

```tcl
# Pre-CTS：skew 还没建出来，提前给足预算
set_clock_uncertainty -setup 0.180 [get_clocks CLK]

# Post-CTS / Innovus：skew 已实测，只留 jitter + margin
set_clock_uncertainty -setup 0.12
set_clock_uncertainty -hold  0.08

# Signoff PT：回到正式值，比实现松一点
set_clock_uncertainty -setup 0.09
set_clock_uncertainty -hold  0.05
```

> 数值随项目而异，关键不是背数，是讲清「为什么每个阶段不一样」。

---

## 依据是什么（面试要点）

### 1. Uncertainty 要盖的东西先分清楚

jitter、未建模 skew、OCV、SI、工具/工艺模型差异。**哪部分还没被建模，哪部分就该留在 uncertainty 里。**

### 2. 阶段决定 skew 是「预算」还是「实测」

- **Pre-CTS**：时钟树还没建，skew 无从测起 → 只能**当预算塞进 uncertainty**，值大；
- **Post-CTS**：CTS 之后 skew 从真实时钟树路径里**读出来了** → 从 uncertainty **拿掉**，值小。

> 本质是 **skew 从「预算」转移成「实测」**：同一份 margin，PreCTS 写在 uncertainty，PostCTS 体现在 clock path 报告。

### 3. 为什么 Hold 的 uncertainty 通常比 Setup 小（甚至不含 jitter）

- **Setup 是跨沿检查**（这一拍发射、下一拍捕获），jitter / skew 会**累加**，所以都要盖：`jitter + skew(未实测时) + margin`。
- **Hold 是同沿检查**（同一条时钟沿决定 launch 和 capture），时钟抖动在两端是**共模**的、可抵消，所以 **hold 不考虑 jitter**，只用 margin 盖 OCV / 数据路径最小延迟不确定。

这也是为什么：place 阶段 hold 基本不用给 jitter；CTS 后 Post-CTS 的 **hold 只需要 timing margin**。数值上 `-setup` > `-hold`，但**原因不是「setup 更悲观」，而是 hold 天生不需要 jitter**。

### 4. 实现 vs 签核的一致性策略

**实现比签核更严**：Innovus 的 uncertainty 比 PT **大约多 10～20 ps**（如实现 0.12/0.08，PT 0.09/0.05），这样 Innovus 过 → PT 更有余量，避免「Innovus 刚好过、PT 一堆违例」。

### 5. 最终依据是规范，不能随便改小

Signoff 用 foundry / 项目约定的正式值。**改小 uncertainty 让报告变绿但版图不动** = 降低验收标准，一般不行；除非书面临时 waive + 风险评审。（详见 [PT 后改 clock uncertainty](../吾爱ic知识笔记/2026_08_04/pt-modify-clock-uncertainty.md)）

---

## 口述 30 秒版

> Uncertainty 是给时钟留的裕量。Pre-CTS 时时钟树还没建、skew 只能靠预算，所以 uncertainty 最大（含 skew 预算 + jitter + margin）；CTS 以后 skew 从真实树里实测出来了，就从 uncertainty 里拿掉，只留 jitter + margin，所以变小；到签核 PT 再用 foundry 正式值，比实现略松。另外实现通常比 PT 严 10~20 ps，好让 Innovus 过了 PT 更有余量。依据就是：每阶段哪些余量还没被建模，就留在 uncertainty 里；一旦实测了，就还回去。

---

## 评分口径

| 等级 | 表现 |
|------|------|
| **优秀** | 讲出 uncertainty 的组成，并点明「PreCTS 含 skew 预算、PostCTS 已实测扣除」这个转移；说清 setup>hold、实现>签核 10~20ps、最终以规范为准 |
| **合格** | 能说出「PreCTS 大、PostCTS 小、签核按正式值」三个阶段会变，并解释是不确定性余量差异 |
| **不合格** | 只会背「设 0.1/0.05」，或不知道 uncertainty 是用来覆盖什么、为什么阶段不同，或答「随便设个余量」 |

---

## 延伸阅读

- [07 - Timing Report：Latency 与 CTS](./07-timing-report-latency-cts.md) —— propagated latency 判据
- [吾爱 · PreCTS 与 PostCTS](../吾爱ic知识笔记/2026_07_14/prects-postcts.md) —— uncertainty 组成随阶段的公式
- [吾爱 · Innovus vs PT Uncertainty](../吾爱ic知识笔记/starrc/innovus-vs-pt-uncertainty-consistency.md) —— 实现比签核严 10~20 ps 的口径与表格
- [吾爱 · PT 后改 clock uncertainty](../吾爱ic知识笔记/2026_08_04/pt-modify-clock-uncertainty.md) —— 什么时候能改、什么时候是掩盖问题
- [24 - CTS 入门](../24-cts-入门.md) / [52 - Clock Skew 入门](../52-clock-skew-入门.md)
- [15 - SDC 入门](../15-sdc-入门.md)

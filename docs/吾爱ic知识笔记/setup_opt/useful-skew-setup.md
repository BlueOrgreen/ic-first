# Useful Skew：怎么故意调 Skew 利 Setup

> 日期：2026-09-08  
> 来源：学习问答整理  
> 阶段：CTS / postCTS / Clock ECO  
> 关联：[修复 Setup Violation 的方法](./fix-setup-violation.md)（Clock 侧：useful skew）

---

## 问题

针对 setup 修复的 clock 侧：怎么通过 useful skew 优化 setup？怎么故意调整 skew，做出利于 setup 的 skew？

---

## 一句话

> **利于 setup 的 skew = 正 skew**：故意让 Capture 相对 Launch **更晚**（或 Launch 相对 Capture **更早**），用时钟 arrival 给 data 借时间——不是把 data 本身算快。

---

## 1. Setup 和 skew 的关系

同一周期、边沿触发（简化、忽略 setup time / uncertainty）：

```
Arrival  ≈  T_launch + T_data
Required ≈  T_period + T_capture

Setup Slack ≈ Required − Arrival
            ≈ T_period + (T_capture − T_launch) − T_data
                         └──────── skew ────────┘
```

约定：

```
Skew ≈ T_capture − T_launch
```

| Skew | 对 Setup | 直觉 |
|------|----------|------|
| **正 skew**（capture 比 launch **晚到**） | **有利** | 多给数据一点时间才采 |
| **零 skew** | 中性 | 两边同时到 |
| **负 skew**（capture 比 launch **早到**） | **不利 setup** | 采得更早，更紧 |

Hold 正好反过来：正 skew 大了 hold 更危险——所以 useful skew 要 **有限、看两边 path**。

---

## 2. Useful Skew 是什么

普通 CTS 目标常是：尽量零 skew / 压小 skew。

**Useful Skew** 是反过来：

> **不追求处处同时到**，而是按时序 **故意** 调某些 sink 的 clock arrival，用 skew **借时间** 给紧张的 setup（或反过来救 hold）。

对应总览 [Clock 侧](./fix-setup-violation.md#2-clock-侧) 三行，是同一类事的两种做法：

| 手段 | 在调什么 | 效果（对这条 setup path） |
|------|----------|---------------------------|
| **加长 capture clock** | ↑ `T_capture` | skew↑ → setup 变松 |
| **缩短 launch clock** | ↓ `T_launch` | skew↑ → 数据更早发，setup 变松 |
| **Useful skew（总称）** | 有意识做上面之一或组合 | 主动设计的正 skew |

---

## 3. 数字直觉

假设周期 1000ps，data 950ps：

```
原先：Launch=100, Capture=100  → skew=0
Arrival=100+950=1050
Required=1000+100=1100
Slack=50ps
```

故意把 **Capture 推迟到 180ps**（launch 仍 100）：

```
Useful skew = 180−100 = +80ps
Required=1000+180=1180
Slack=1180−1050=130ps   ← setup 多出 80ps
```

或 **缩短 Launch 到 20ps**（capture 仍 100）：

```
skew = 100−20 = +80ps
Arrival=20+950=970
Required=1000+100=1100
Slack=130ps   ← 同样靠正 skew 借时间
```

> 物理上：不是把 data 变快，而是 **改时钟到达时刻**，让「采」更晚或「发」更早。

---

## 4. 工具上怎么“故意调”

```
开 useful skew / 允许非零目标 skew
        ↓
工具看 setup 紧的 path：
  · 推迟 capture 侧 sink 的 clock arrival，或
  · 提前 launch 侧 sink 的 clock arrival
        ↓
手段：多/少插 clock buffer、sizing、改分支 latency、
      insertion_delay / exception、ECO 改树
```

> 插 clock buffer 与正 skew 的关系、`insertion_delay` 正负数含义，见专篇：[Clock Buffer 与 insertion_delay](./clock-buffer-insertion-delay.md)。

课件侧常见：`target_skew` / CCOpt useful skew 模式、clock ECO。

手工 ECO 时（与 PT「缩短 launch」同一思路）：

- 在 **capture** 时钟枝上 **多加** 一点 delay（晚采）
- 或在 **launch** 时钟枝上 **减** delay / 少级数（早发）
- 改之前必须看：该 FF **当另一条 path 的另一端** 时，会不会把别人的 setup/hold 弄炸

---

## 5. 为什么不能无限 useful skew

| 限制 | 原因 |
|------|------|
| **Hold** | 正 skew 给 setup 借时间，hold 余量变少 |
| **别的 path** | 同一个 sink 既是 launch 又是 capture；改一个 latency 牵一片 |
| **时钟 DRV / 面积** | 为调 latency 狂插 clock buf |
| **CRPR/OCV** | 公共路径短时，skew「可用空间」没那么大 |

口诀：**useful = 有用且有限**；先看 setup 紧的那对 launch/capture，再查反向 path。

---

## 6. 和「只修 data」怎么选

| 更偏 useful skew | 更偏改 data（size/buffer） |
|------------------|----------------------------|
| Data 已经很难再快 | 长线 / 钝边沿很明显 |
| 两端 clock latency 还有可调空间 | Clock 已很紧、hold 也紧 |
| postCTS 以后 | preCTS（ideal clock，useful skew 意义有限） |

PreCTS 时钟是 ideal，**useful skew 主要在 CTS / postCTS / clock ECO** 才真正落地。

Data 侧深挖见：[加 Buffer 怎么加快 Data](./buffer-speedup-data.md)。

---

## 面试速答

**Q：useful skew 怎么利 setup？**  
> 故意做正 skew：capture 相对 launch 更晚，或 launch 更早，用时钟 arrival 借时间。手段是调 sink latency（加长 capture / 缩短 launch）。受 hold 和相邻 path 限制，不能无限拉。

设置useful skew 在place阶段设置 clock latency， 在cts阶段设置 insertion_delay; 若要做短某个sink点

---

## 相关文档

- [修复 Setup Violation 的方法](./fix-setup-violation.md)（本篇所属总览）
- [Clock Buffer 与 insertion_delay](./clock-buffer-insertion-delay.md)
- [加 Buffer 怎么加快 Data Path](./buffer-speedup-data.md)
- [缩短 Launch Clock 修 Setup](../pt/setup-shorten-launch-clock.md)
- [CTS 概念：Useful Skew](../cts/basic.md)
- [CTS 任务：Useful Skew](../cts/cts-task.md)

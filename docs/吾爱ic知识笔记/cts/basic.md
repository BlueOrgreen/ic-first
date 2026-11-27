# 数字芯片后端 CTS：Clock Domain、Skew Group 与 Useful Skew

> CTS 核心概念串讲：Clock Domain → Clock Sink → Skew Group → Useful Skew

---

## 1. 核心概念

在数字芯片后端 **CTS（Clock Tree Synthesis）** 阶段，需要重点理解：

- **Clock Domain** —— 谁属于哪个时钟体系
- **Clock Sink** —— 真正接收 Clock 的终端节点
- **Clock Tree** —— 时钟信号如何被逐级送到的树状结构
- **Clock Skew** —— 不同 Sink 的 Clock Arrival 之差
- **Skew Group** —— CTS 中一起做 Skew 优化的一组 Sink
- **Clock Latency** —— 时钟从源到 Sink 的延迟
- **Clock Transition** —— 时钟边沿的陡峭程度
- **Useful Skew** —— 主动设计的 skew，用来修时序
- **CTS / CCOpt** —— 构建时钟树 + 优化 Clock Arrival

**最核心的关系：**

```text
Clock Domain
    ↓
定义“哪些逻辑属于哪个时钟体系”

Clock Sink
    ↓
真正接收 Clock 的寄存器 / Latch

Skew Group
    ↓
CTS 中需要进行 Clock Arrival / Skew 优化的一组 Sink

CTS / CCOpt
    ↓
构建 Clock Tree + 优化 Clock Arrival

Useful Skew
    ↓
有意识地调整 Launch / Capture Clock Arrival
    ↓
优化 Setup / Hold
```

---

## 2. Clock Domain

### 2.1 什么是 Clock Domain？

Clock Domain 可以理解为：

> 一组由同一个 Clock 或具有特定时钟关系的逻辑组成的时序区域。

例如：

```text
CLK_A
  |
  +---------+---------+
  |         |         |
 FF1       FF2       FF3
```

那么：

> **Clock Domain A** = `FF1` / `FF2` / `FF3`

如果还有：

```text
CLK_B
  |
  +---------+---------+
  |         |         |
 FF4       FF5       FF6
```

则：

> **Clock Domain B** = `FF4` / `FF5` / `FF6`

---

## 3. Clock Domain 的作用

STA 需要知道：

> 两个寄存器之间的数据传输，应该按照什么 **Clock Relationship** 进行分析？

例如：

```text
CLK_A
  |
 FF1
  |
  | Data
  ↓
 FF2
  |
CLK_A
```

属于：

> `CLK_A → CLK_A`，也就是同一个 Clock Domain 内部的路径。

STA 可以正常分析：

```text
Launch Clock
     ↓
Launch FF
     ↓
Data Path
     ↓
Capture FF
     ↑
Capture Clock
```

---

## 4. 不同 Clock Domain

例如：

```text
CLK_A                 CLK_B
  |                     |
 FF1                   FF2
  |                     ↑
  +------ Data ---------+
```

这是：

> `CLK_A Domain` → `CLK_B Domain`

这种情况属于：

- **Clock Domain Crossing**
- **CDC**

即：

```text
Clock Domain Crossing
```

---

## 5. 不同 Clock Domain ≠ 一定异步

这是非常重要的概念。

例如：

```text
CLK
 |
 +------> CLK_A
 |
 +------> CLK_B
```

虽然 `CLK_A`、`CLK_B` 是两个不同的 Clock，但它们可能存在明确的时序关系。

例如：

```text
CLK   = 1GHz
CLK_A = CLK
CLK_B = CLK / 2
```

这两个 Clock 可能属于不同的时钟体系，但 STA **可以知道它们之间的关系**。

因此：

```text
不同 Clock Domain
        ≠
异步 Clock
```

---

## 6. Asynchronous Clock Domain

如果两个 Clock 来自完全独立的时钟源：

```text
PLL_A
  |
CLK_A
  |
FF1
  |
  | Data
  ↓
FF2
  |
CLK_B
  |
PLL_B
```

并且 `CLK_A`、`CLK_B` 之间**没有确定的频率和相位关系**，那么它们属于：

> **Asynchronous Clock Domains**

这时候需要考虑 **CDC**。

典型解决方式：

```text
CLK_A
  |
 FF1
  |
 FF2
  |
CLK_B Domain
```

也就是常见的：

> **Synchronizer（同步器）**

---

## 7. Clock Sink

Clock Sink 指：

> **真正接收 Clock 的终端节点。**

例如：

```text
CLK
 |
 BUF
 |
 +-------+-------+-------+
 |       |       |       |
FF1     FF2     FF3     FF4
```

那么：

> `FF1/CK`、`FF2/CK`、`FF3/CK`、`FF4/CK` 就是 **Clock Sink**。

CTS 的最终目标，就是把 Clock 合理地送到这些 Sink。

---

## 8. Clock Tree

CTS 会把原本简单的 Clock：

```text
CLK
 |
 +----------------------------+
 | | | | | | | | | | | | | | |
FF FF FF FF FF FF FF FF FF FF
```

变成：

```text
                 CLK
                  |
                CLKBUF
                  |
           +------+------+
           |             |
         CLKBUF        CLKBUF
           |             |
       +---+---+      +--+--+
       |       |      |     |
     BUF      BUF    BUF   BUF
       |       |      |     |
      FF      FF     FF    FF
```

这个结构就是：

> **Clock Tree**

---

## 9. Clock Skew

Clock Skew 指：

> **不同 Clock Sink 的 Clock Arrival Time 之间的差异。**

例如：

```text
FF1 Clock Arrival = 500ps
FF2 Clock Arrival = 550ps
```

那么：

```text
Skew = 550ps - 500ps
     = 50ps
```

---

## 10. Clock Skew 的正负

对于一条 `Launch FF → Capture FF` 路径：

```text
Launch Clock Arrival  = 500ps
Capture Clock Arrival = 550ps
```

则：

```text
Skew = Capture - Launch
     = +50ps
```

通常称为：

> **Positive Skew**

如果：

```text
Launch = 550ps
Capture = 500ps
```

则：

```text
Skew = -50ps
```

属于：

> **Negative Skew**

---

## 11. Skew 对 Setup / Hold 的影响

这是 CTS 最重要的知识之一。

### Positive Skew：Capture Clock 晚到

通常：

```text
Setup ↑
Hold  ↓
```

也就是说：

```text
Positive Skew
      ↓
Setup 更容易满足
Hold  更难满足
```

### Negative Skew：Capture Clock 早到

通常：

```text
Setup ↓
Hold  ↑
```

也就是说：

```text
Negative Skew
      ↓
Setup 更难满足
Hold  更容易满足
```

---

## 12. Skew Group

Skew Group 可以理解为：

> **CTS 中需要作为一个整体进行 Clock Arrival / Skew 优化的一组 Clock Sink。**

例如：

```text
                 CLK
                  |
                 CTS
                  |
        +---------+---------+
        |                   |
       FF1                 FF2
       FF3                 FF4
       FF5                 FF6
```

可以形成：

> **Skew Group 1** = `FF1` / `FF2` / `FF3` / `FF4` / `FF5` / `FF6`

CTS 会关注：

```text
Clock Arrival(FF1)
Clock Arrival(FF2)
Clock Arrival(FF3)
...
```

并尝试根据目标进行平衡或优化。

---

## 13. Clock Domain 与 Skew Group 的区别

这是非常容易混淆的两个概念。

| 对比 | Clock Domain | Skew Group |
|------|--------------|------------|
| **核心目的** | 定义时钟体系 | CTS 中进行 Skew 优化 |
| **主要场景** | STA / CDC | CTS / CCOpt |
| **对象** | 一组时序逻辑 | 一组 Clock Sink |
| **关注点** | Clock Relationship | Clock Arrival / Skew |
| **是否偏物理** | 相对偏逻辑 | 强物理属性 |
| **主要指标** | Sync / Async | Skew / Latency / Slew |

可以简单记：

```text
Clock Domain
    ↓
谁属于哪个 Clock 世界

Skew Group
    ↓
CTS 要把谁的 Clock Arrival 放在一起优化
```

---

## 14. 一个 Clock Domain 可以存在多个 Skew Group

例如 `CPU_CLK` 对应 **CPU Clock Domain**，但 CTS 中可能存在：

```text
CPU_CLK
 ├── Skew Group 1
 ├── Skew Group 2
 └── Skew Group 3
```

原因可能包括：

- 不同物理区域
- 不同 Sink 类型
- 不同 Clock Path
- 不同 Timing Requirement
- 不同 Clock Structure
- 不同优化目标

因此：

```text
1 Clock Domain
        ↓
多个 Skew Group
```

是完全正常的。

---

## 15. Launch Clock 与 Capture Clock

对于一条时序路径：

```text
Launch FF
    |
    | Data
    ↓
Capture FF
```

存在：

> **Launch Clock / Capture Clock**

例如：

```text
             CLK
              |
          +---+---+
          |       |
        FF1      FF2
          |       ↑
          |       |
          +-------+
            Data
```

其中：

> `FF1` = **Launch FF**
> `FF2` = **Capture FF**

CTS 需要关注 `CLK → FF1`、`CLK → FF2` 的 **Clock Arrival**。

因为：

```text
Launch Clock Arrival
Capture Clock Arrival
```

会直接影响：

```text
Setup
Hold
```

---

## 16. Zero Skew

传统 CTS 的一个基本目标是：

> **Launch Clock Arrival ≈ Capture Clock Arrival**

例如：

```text
FF1 = 500ps
FF2 = 500ps
```

那么：

```text
Skew = 0ps
```

这就是：

> **Zero Skew**

但现代 CTS / CCOpt **并不是简单追求所有路径 `Skew = 0`**。

---

## 17. Useful Skew

Useful Skew 的核心思想：

> 不一定要让 Launch 和 Capture Clock **同时到达**，而是根据 Timing Path 的情况，**有意识地调整 Clock Arrival**，从而改善 Setup / Hold。

例如：

```text
Launch FF
    |
    | Data Path
    ↓
Capture FF
```

原本：

```text
Launch Clock  = 500ps
Capture Clock = 500ps
```

于是：

```text
Skew = 0ps
```

---

## 18. 利用 Positive Skew 改善 Setup

假设：

```text
Clock Period = 1000ps
Data Delay   =  950ps
```

原本：

```text
Launch Clock  = 100ps
Capture Clock = 100ps
```

Data Arrival：

```text
100 + 950 = 1050ps
```

Capture Edge：

```text
100 + 1000 = 1100ps
```

因此：

```text
Setup Slack
= 1100 - 1050
= 50ps
```

---

## 19. 引入 Useful Skew

如果 CCOpt 把 Capture Clock 推迟到：

```text
Capture Clock = 180ps
```

Launch 不变：

```text
Launch Clock = 100ps
```

那么：

```text
Useful Skew
= 180 - 100
= +80ps
```

新的 Capture Edge：

```text
1000 + 180 = 1180ps
```

Data Arrival：

```text
100 + 950 = 1050ps
```

因此：

```text
Setup Slack
= 1180 - 1050
= 130ps
```

原来：

```text
50ps
```

现在：

```text
130ps
```

**Setup 得到了明显改善。**

---

## 20. 为什么 Positive Skew 对 Setup 有利？

因为：

```text
Capture Clock 晚到
        ↓
Capture Edge 晚
        ↓
Data 可以晚一点到
        ↓
Setup 更容易满足
```

所以：

```text
Positive Skew
      ↓
Setup ↑
```

---

## 21. 为什么 Positive Skew 又会伤害 Hold？

因为 Hold 要求：

> **数据不能太早到 Capture FF。**

如果 Capture Clock 晚到，那么 Capture FF 等待数据的时间窗口发生变化。

通常：

```text
Positive Skew
      ↓
Hold 更难满足
```

所以总结：

```text
Positive Skew
 ├── Setup：有利
 └── Hold ：不利

Negative Skew
 ├── Setup：不利
 └── Hold ：有利
```

---

## 22. Useful Skew 的本质

Useful Skew 本质上可以理解为：

> **Timing Budget Redistribution（时序预算重新分配）**

假设设计中存在：

- **Path A**：Setup 很差
- **Path B**：Hold 很充足

CCOpt 可以通过调整 Clock Tree 的 **Capture Clock**，让关键路径获得更多 Timing Margin。

也就是说：

原本：

```text
所有 Clock Arrival
       ↓
尽可能相同
```

Useful Skew：

```text
根据 Timing
       ↓
重新分配 Clock Arrival
       ↓
关键路径获得更多 Timing Margin
```

---

## 23. 为什么不能无限增加 Useful Skew？

因为 **Positive Skew 虽然可以改善 Setup，但会伤害 Hold**。

例如：

```text
Setup = +200ps
Hold  = -150ps
```

如果继续增加 `+100ps Positive Skew`，可能变成：

```text
Setup = +300ps
Hold  = -250ps
```

Setup 很漂亮，但 Hold 已经严重违例。

因此 CCOpt 必须同时考虑：

- Setup
- Hold
- Skew
- Latency
- Transition
- Power

---

## 24. CCOpt 中的 Useful Skew

现代 Innovus 中的 CTS 通常不仅仅是：

> **Clock Tree Synthesis**

而是：

> **CTS + Timing Optimization**

典型流程：

```text
Placement
    ↓
Pre-CTS Timing
    ↓
CTS / CCOpt
    ↓
Clock Tree Construction
    ↓
Clock Buffer Insertion
    ↓
Clock Balancing
    ↓
Useful Skew Optimization
    ↓
Post-CTS Timing
```

CCOpt 会综合考虑：

- Skew
- Latency
- Slew
- Setup
- Hold
- Power

最终目标是：

> **Timing Closure**

而不是简单追求 `Skew = 0`。

---

## 25. CTS 前后对比

### CTS 前

Clock 通常是：

> **Ideal Clock**

```text
CLK
 |
 FF
```

Clock Tree 尚未真正建立。

### CTS 后

变成：

```text
CLK
 |
CLKBUF
 |
CLKBUF
 |
Wire
 |
FF
```

此时 Clock 有真实的：

- Clock Latency
- Clock Arrival
- Clock Skew
- Clock Transition

STA 可以开始更真实地分析：

```text
Setup
Hold
```

---

## 26. Useful Skew 的完整工作逻辑

可以把整个过程理解成：

```text
                    Timing Path
                        │
                        ↓
                 Launch FF
                        │
                    Data Path
                        │
                        ↓
                 Capture FF
                        │
              ┌─────────┴─────────┐
              ↓                   ↓
        Launch Clock         Capture Clock
              │                   │
              └─────────┬─────────┘
                        ↓
                      Skew
                        │
                        ↓
                  Timing Analysis
                        │
                 ┌──────┴──────┐
                 ↓             ↓
               Setup          Hold
                 │             │
                 └──────┬──────┘
                        ↓
                  CCOpt Optimize
                        │
                        ↓
                  Useful Skew
```

---

## 27. CTS 中几个概念的整体关系

```text
                    Clock
                      │
                      ↓
                Clock Domain
                      │
                      ↓
                 Clock Sink
                      │
             ┌────────┴────────┐
             ↓                 ↓
        Skew Group        Skew Group
             │                 │
             └────────┬────────┘
                      ↓
                   CTS/CCOpt
                      │
        ┌─────────────┼─────────────┐
        ↓             ↓             ↓
      Skew          Latency       Slew
        │             │             │
        └─────────────┼─────────────┘
                      ↓
                 Timing Analysis
                      │
                ┌─────┴─────┐
                ↓           ↓
              Setup        Hold
                │           │
                └─────┬─────┘
                      ↓
                 Useful Skew
                      │
                      ↓
               Timing Closure
```

---

## 28. 一句话记忆

| 概念 | 一句话 |
|------|--------|
| **Clock Domain** | 谁属于哪个 Clock 世界。 |
| **Clock Sink** | 谁真正接收 Clock。 |
| **Skew** | 不同 Clock Arrival 之间的时间差。 |
| **Skew Group** | CTS 中需要作为一组进行 Skew / Clock Arrival 优化的 Sink。 |
| **Useful Skew** | 不追求 Skew = 0，而是主动调整 Launch/Capture Clock Arrival，让 Setup/Hold 更容易收敛。 |
| **CCOpt** | 通过 Clock Tree + Timing Optimization + Useful Skew，实现整体 Timing Closure。 |

---

## 29. 最终记忆图

```text
                    Clock Source
                         │
                         ↓
                   Clock Domain
                         │
                         ↓
                    Clock Tree
                         │
            ┌────────────┴────────────┐
            ↓                         ↓
       Skew Group A              Skew Group B
            │                         │
       ┌────┴────┐               ┌────┴────┐
       ↓         ↓               ↓         ↓
     Sink      Sink            Sink      Sink
       │         │               │         │
       └────┬────┘               └────┬────┘
            │                         │
            └──────────┬──────────────┘
                       ↓
                  Clock Arrival
                       │
                       ↓
                     Skew
                       │
              ┌────────┴────────┐
              ↓                 ↓
            Setup              Hold
              │                 │
              └────────┬────────┘
                       ↓
                 Useful Skew
                       │
                       ↓
                 CCOpt Optimize
                       │
                       ↓
                 Timing Closure
```

---

这几个概念串起来之后，你后面看 Innovus 的 `ccopt_design`、clock tree spec、skew group、clock tree report、post-CTS timing report 就会容易很多。

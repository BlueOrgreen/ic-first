# Clock Path 与 Data Path

> 日期：2026-08-04  
> 来源：学习问答整理  
> 阶段：STA / CTS / Placement

---

## 问题

给我讲讲 clock path 和 data path。

---

## 解答

**Clock path** 和 **Data path** 是 STA 里同一条时序检查里的两条路：一条送时钟，一条送数据。

---

## 1. 一张图看清

```
          ┌── Clock Path（时钟路径）────────────────────────┐
CLK ─► …buf… ─┬─► Launch FF 的 CK          Capture FF 的 CK ◄─ …buf…
              │         │                        ▲
              │         ▼ Q                      │ D
              │      [组合逻辑 + 连线] ──────────┘
              │         ▲
              └──── Data Path（数据路径）─────────┘
```

典型 **reg→reg**：

| 路径 | 从哪到哪 | 运什么 |
|------|----------|--------|
| **Clock path** | 时钟源 → 触发器 **CK 脚** | 时钟边沿 |
| **Data path** | Launch FF 的 **Q** → 组合逻辑/连线 → Capture FF 的 **D** | 数据 |

---

## 2. Data Path（数据路径）

**含义：** 数据从「发出的触发器」走到「接收的触发器」所经过的路径。

一般包括：

1. Launch FF 的 **CLK→Q**（\(T_{cq}\)）
2. 中间 **组合逻辑 cell delay**
3. 中间 **net / wire delay**

口语：**数据在芯片上「跑跑道」的那段。**

Setup 紧、WNS 差，经常是 **data path 太长**（门多、线长、tran 差）。

---

## 3. Clock Path（时钟路径）

**含义：** 时钟从源（PLL/pad/虚拟时钟）走到各个 FF **时钟脚** 的路径。

常再拆成：

| 名称 | 含义 |
|------|------|
| **Launch clock path** | 时钟 → **发数** 的那个 FF 的 CK |
| **Capture clock path** | 时钟 → **收数** 的那个 FF 的 CK |

两者延时差就是 **skew** 的主要来源。CTS 建的就是各 FF 的 clock path。

---

## 4. 和 Setup / Hold 的关系（直觉）

**Setup（别太晚到）：**

```
Launch 时钟到 CK + Data path 延时  <  Capture 时钟到 CK + 周期 − setup
```

- Data path **越长** → 越容易 setup 违例
- Capture clock path **相对更长**（skew）→ 多给数据一点时间，setup 更好做

**Hold（别太早冲掉）：**

```
Launch 时钟到 CK + Data path 最短延时  >  Capture 时钟到 CK + hold
```

- Data path **太短** → 容易 hold 违例
- 常靠插 delay buffer、调 clock path

---

## 5. 对比小结

| | **Clock path** | **Data path** |
|--|----------------|---------------|
| 信号 | 时钟 | 数据 |
| 终点 | FF 的 **CK** | Capture FF 的 **D** |
| 谁在管 | 主要是 **CTS** + clock route | **Placement / 逻辑 / 信号布线** |
| 优化方向 | skew、latency、NDR、高层 | sizing、buffer、缩短线长 |
| 报告里 | Launch/Capture latency、skew | cell/net delay 累加 |

---

## 6. 一句话总结

> **Clock path = 时钟怎么到 FF；Data path = 数据怎么从 Q 到下一个 D。**  
> Setup/Hold 就是比较这两条路的时间关系。

---

## 相关文档

- [13 - Data Path 入门](../../13-data-path-入门.md)
- [14 - Launch/Capture Path 入门](../../14-launch-capture-path-入门.md)
- [Net 长与 Transition / Buffer](./net-long-transition-buffer.md)
- [NDR 与时钟树综合](../2026_07_13/ndr-in-cts.md)
- [Beginpoint / Endpoint 释义](../2026_08_20/beginpoint-endpoint-in-timing-report.md) —— 时序报告里两头引脚与报告字段的对应

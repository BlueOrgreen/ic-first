# 13 - Data Path 入门（数据路径）

> 专题入门 · 约 30–45 分钟 · 配合 03 - 时序基础 阅读

[← STA Step 1：Timing Paths](./41-sta-timing-paths-入门.md) | [返回索引](./README.md) | [下一篇：Launch/Capture Path →](./14-launch-capture-path-入门.md)

---

## 学习目标

- 理解 Data Path（数据路径）是什么
- 能区分 Data Path 与 Launch Path / Capture Path
- 知道 Data Path 里包含哪些延迟
- 理解 Data Path 与 setup / hold 的关系
- 能初步阅读 STA 报告中的 Data Path 段
- 知道 P&R 如何影响 Data Path

---

## 1. 先建立画面：三条路拼成一条时序路径

STA 分析一条 Reg-to-Reg 路径时，实际上在拼 **三条路**：

```
Launch Path（时钟）  →  决定 Launch FF 何时发射
Data Path（数据）    →  数据从哪走到哪、走了多久
Capture Path（时钟） →  决定 Capture FF 何时采样
```

**Data Path = 数据信号实际走的那条路**，不经过时钟树。

---

## 2. 一句话定义

**Data Path = 数据从「起点」到「终点」经过的所有逻辑和连线。**

最常见的情况（Reg-to-Reg）：

```
Launch FF 的 Q  ──→  组合逻辑  ──→  连线  ──→  Capture FF 的 D
                        ↑
                   这就是 Data Path
```

**类比：** Launch / Capture Path 是「闹钟什么时候响」；Data Path 是「信从 A 送到 B 用了多久」。

---

## 3. Data Path 里有什么？

```
┌─────────┐                              ┌─────────┐
│ Launch  │                              │ Capture │
│   FF    │                              │   FF    │
│         │                              │         │
│  CLK→Q  │  组合逻辑   组合逻辑   连线   │    D    │
│    ↓    │  (AND)     (MUX)    (wire)  │    ↑    │
│    Q ───┼──→ delay ──→ delay ──→ delay┼──→      │
└─────────┘                              └─────────┘
└──────────────── Data Path ────────────────┘
```

| 组成部分 | 是什么 | 延迟从哪来 |
|----------|--------|------------|
| **CLK→Q** | Launch FF 被时钟触发后，Q 变化的时间 | 标准单元 `.lib` |
| **Cell Delay** | 中间每个门（AND、MUX、INV…）的延迟 | 标准单元 `.lib` |
| **Wire Delay** | 金属连线的延迟 | 综合时估算；**P&R 布线后**从 SPEF 提取 |

### 重要细节

严格说，**CLK→Q 也算在 Data Path 里**（从 Launch FF 内部到 Q 输出）：

```
Data Path delay = CLK→Q + 所有组合逻辑 delay + 所有连线 delay
```

STA 报告里的 **Arrival Time（到达时间）**：

```
Arrival = T_clk_launch + Data Path delay
         ↑                ↑
    时钟何时触发 Launch   数据从 Q 到 D 走了多久
```

---

## 4. 和 Clock Path 的区别（易混点）

| | Clock Path | Data Path |
|---|------------|-----------|
| **走什么信号** | 时钟 CLK | 数据（Q、D、输入输出） |
| **典型组成** | buffer、时钟树 | 组合门、普通连线 |
| **代表概念** | Launch Path、Capture Path | 从 Startpoint 到 Endpoint |
| **后端谁主要影响** | **CTS**（时钟树） | **Placement + Routing**（布局布线） |

```
              Launch Path（时钟树）
时钟源 ──────────────────────────→ Launch FF 的 CLK
                                        │
                                   CLK→Q 触发
                                        │
                                        Q ═══ Data Path ═══→ Capture FF 的 D
                                        │
              Capture Path（时钟树）
时钟源 ──────────────────────────→ Capture FF 的 CLK
                                        ↑
                                   在这里采样 D
```

**后端分工直觉：**

- 时钟太慢 / skew 太大 → 查 **CTS**
- 数据太慢（线太长、逻辑太深）→ 查 **Data Path**（P&R、RTL）

---

## 5. 四种路径类型下的 Data Path

PrimeTime 四种路径命名（In2Reg / Reg2Reg / Reg2Out / In2Out）及电路图见 [41 - STA Step 1：Timing Paths 入门](./41-sta-timing-paths-入门.md)。

Data Path 的 **起点和终点** 会随路径类型变化：

| 路径类型 | Data Path 起点 | Data Path 终点 |
|----------|----------------|----------------|
| **Reg-to-Reg**（最常见） | Launch FF 的 Q | Capture FF 的 D |
| **Input-to-Reg** | 芯片输入 pin | FF 的 D |
| **Reg-to-Output** | FF 的 Q | 芯片输出 pin |
| **Input-to-Output** | 输入 pin | 输出 pin（纯组合） |

后端 **80% 以上** 精力在 **Reg-to-Reg** 的 Data Path 上。

---

## 6. Data Path 和 Setup / Hold

### 6.1 Setup：Data Path 能不能「及时赶到」？

**问题：** 下一个时钟沿到来之前，数据能不能稳定到达 Capture FF 的 D？

```
时间轴 →

T_clk_launch          T_clk_capture（下一拍）
     │                        │
     ├── CLK→Q ── Data Path ─┤
     │                        │
  数据出发              必须在这之前到达 D
                        （还要留 setup 余量）
```

公式（核心）：

```
Arrival  = T_clk_launch + Data Path delay
Required = T_clk_capture + T_period - setup
Slack    = Required - Arrival
```

- **Data Path 太长** → Arrival 变大 → Slack 变小 → **Setup 违例**
- 典型原因：组合逻辑层级太多、线太长、单元太慢

### 6.2 Hold：Data Path 会不会「到得太早」？

**问题：** 同一个时钟沿之后，旧数据有没有被 hold 住、不会被错误采样？

```
Arrival  = T_clk_launch + Data Path delay（最快情况）
Required = T_clk_capture + hold
Slack    = Arrival - Required
```

- **Data Path 太短** → 新数据太快替换旧数据 → **Hold 违例**
- 常见原因：时钟 skew（Capture 时钟比 Launch 早到）、路径上 buffer 太少

### 6.3 同一条 Data Path，Setup 和 Hold 看的不同

| | Setup | Hold |
|---|-------|------|
| **问什么** | 最慢能不能赶上 | 最快会不会太早 |
| **Path Type** | max（最大延迟） | min（最小延迟） |
| **Corner** | Slow（慢工艺、高温） | Fast（快工艺、低温） |
| **Data Path 太长** | ❌ 不利 | ✅ 相对安全 |
| **Data Path 太短** | ✅ 相对安全 | ❌ 不利 |

---

## 7. STA 报告里怎么认 Data Path？

典型 Reg-to-Reg setup 报告：

```
Startpoint: reg_a (flip-flop)     ← Data Path 起点（Launch FF）
Endpoint:   reg_b (flip-flop)     ← Data Path 终点（Capture FF）

Point                                    Incr       Path
─────────────────────────────────────────────────────────
clock clk (rise edge)                    0.00       0.00
clock source latency                     0.30       0.30   ← Launch Path
...
reg_a/CLK                                0.30       0.30   ← T_clk_launch 附近
reg_a/Q (cell)                           0.15       0.45   ← CLK→Q，Data Path 开始
U123/Z (AND2)                            0.80       1.25   ← 组合逻辑
U456/Z (MUX2)                            1.20       2.45
net wire_abc                             0.50       2.95   ← 连线 delay
reg_b/D (cell)                           0.00       2.95   ← Data Path 终点

Launch clock path delay: 0.30
Data path delay: 2.65
Capture clock path delay: 0.35

Slack (MET): 0.15
```

**读报告技巧：**

- **Startpoint → Endpoint 之间** = Data Path
- **Cell Delay** = 门延迟（含 CLK→Q）
- **Net Delay** = 连线延迟（P&R 后很关键）
- Launch / Capture clock path 是 **另外两条时钟路**，不要和数据段混在一起

---

## 8. Data Path 和后端（P&R）的关系

P&R 主要影响 **wire delay**，也就是 Data Path 的一部分。

| 后端阶段 | 对 Data Path 的影响 |
|----------|---------------------|
| **综合** | 决定有多少级组合逻辑、用什么单元 |
| **Placement** | FF 和逻辑门放得近 → 线短 → wire delay 小 |
| **Routing** | 实际金属走线 → 真实 wire delay（SPEF） |
| **CTS** | 不直接改 Data Path，但 skew 会影响 setup/hold 判定 |

### Setup 违例：怎么动 Data Path？

| 手段 | 作用 |
|------|------|
| Upsize cell | 门更快，cell delay 减小 |
| 换 fast VT 单元 | 同上 |
| 优化 placement | 缩短 wire delay |
| 改 RTL 加 pipeline | 拆短组合逻辑段 |
| 降频率 | 给更多时间（不总是可行） |

### Hold 违例：怎么动 Data Path？

| 手段 | 作用 |
|------|------|
| 插 delay buffer | **故意加长** Data Path |
| 调整 CTS skew | 从时钟侧修，而非数据侧 |

---

## 9. 和相邻概念的分界线

| 概念 | 和 Data Path 的关系 |
|------|---------------------|
| **Launch FF / Capture FF** | Data Path 的两端「角色」 |
| **Launch Path / Capture Path** | 时钟路，不是 Data Path |
| **Timing Path** | 整体 = Launch Path + Data Path + Capture Path |
| **Critical Path** | Slack 最小的路径，通常是某条 Data Path 特别长 |
| **False Path** | 声明「这条 Data Path 不用查」 |
| **Multi-cycle Path** | 声明「这条 Data Path 允许多周期才到」 |

---

## 10. 数值例子

假设：时钟周期 10ns，setup = 0.5ns

```
T_clk_launch  = 0.3ns   （时钟到 Launch FF）
CLK→Q         = 0.2ns
组合逻辑      = 8.5ns
连线          = 0.5ns
─────────────────────
Data Path     = 9.2ns

Arrival = 0.3 + 9.2 = 9.5ns
```

若 Required ≈ 9.7ns → Slack = +0.2ns ✅

若组合逻辑变成 9.0ns → Data Path = 9.7ns → Arrival = 10.0ns → Setup 违例 ❌

---

## 11. 一张总图

```
                         ┌── Launch Path ──→ Launch FF CLK
                         │
              时钟源 ────┤
                         │
                         └── Capture Path ─→ Capture FF CLK

Launch FF Q ══════════ Data Path ══════════► Capture FF D
              (CLK→Q + 组合逻辑 + 连线)
```

---

## 12. 一句话总结

| 概念 | 一句话 |
|------|--------|
| **Data Path** | 数据从 Launch 到 Capture 的路（含 CLK→Q、组合逻辑、连线） |
| **Arrival Time** | T_clk_launch + Data Path delay |
| **Setup** | 怕 Data Path **太长**，数据来不及到 |
| **Hold** | 怕 Data Path **太短**，或 skew 导致采样问题 |
| **P&R 影响** | 主要影响 Data Path 里的 **wire delay** |

---

## 13. 自检清单

- [ ] 能解释 Data Path 是什么，包含哪些 delay
- [ ] 能区分 Data Path 与 Launch Path / Capture Path
- [ ] 能说出四种路径类型下 Data Path 的起点和终点
- [ ] 能解释 Setup 违例和 Hold 违例与 Data Path 的关系
- [ ] 能在 STA 报告中认出 Startpoint、Endpoint 和 Net Delay
- [ ] 知道 P&R 主要优化 Data Path 的哪一部分

---

## 14. 推荐学习顺序

```
03 时序基础（setup/hold、STA 报告）
         ↓
15 SDC 入门（时序约束规则）
         ↓
13 本篇（搞懂 Data Path 是什么）  ← 你在这里
         ↓
14 Launch/Capture Path 入门
         ↓
09 时序路径深入（Common Path、CPPR、完整公式）
         ↓
12 P&R 入门（wire delay、CTS 从哪来）
```

---

## 15. 延伸阅读

| 资源 | 说明 |
|------|------|
| [14 - Launch Path 与 Capture Path 入门](./14-launch-capture-path-入门.md) | 时钟路径通俗入门，建议本篇之后阅读 |
| [09 - 触发器、Timing Check 与时序路径](./09-flip-flop-timing-check-and-path.md) | Launch/Capture/Common Path 完整版 |
| [15 - SDC 入门（时序约束）](./15-sdc-入门.md) | SDC 白话入门 |
| 03 - RTL 综合与时序基础 | SDC 命令速览、STA 入门 |
| [11 - Cell Delay 与 Input Transition](./11-cell-delay-and-input-transition.md) | cell delay 如何累加在 Data Path 上 |
| [12 - P&R 入门](./12-pnr-入门.md) | wire delay 与布局布线 |
| [07 - 面试基础题](./07-interview-questions.md) | 时序相关面试题 |

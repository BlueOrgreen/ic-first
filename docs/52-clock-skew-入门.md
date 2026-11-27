# 52 - Clock Skew 概念及影响入门

> 专题入门 · 约 35–45 分钟 · **校招/面试高频** · 配合 [14 - Launch/Capture Path](./14-launch-capture-path-入门.md)、[39 - Setup/Hold](./39-setup-hold-入门.md) 阅读

[← Launch/Capture Path 入门](./14-launch-capture-path-入门.md) | [返回索引](./README.md) | [下一篇：触发器与时序路径深入 →](./09-flip-flop-timing-check-and-path.md)

> 本文整理自吾爱IC社区 Clock Skew 专题，结合电路图与波形图重写。

---

## 学习目标

- 理解 **Clock Skew** 的定义：同一时钟到达 Launch FF 与 Capture FF 的时间差
- 能区分 **Positive Skew** 与 **Negative Skew**
- 掌握 skew 对 **Setup** 和 **Hold** 的相反影响
- 理解 **T_dp**（数据路径延迟）和 **T_setup**（建立时间）在公式中的含义与来源
- 会用 Setup/Hold 万能公式和 **PrimeTime 报告格式** 分析 skew 效应
- 能从波形图直观理解 setup/hold 检查窗口如何随 skew 变化

---

## 1. 一句话定义

**Clock Skew（时钟偏差）** = 同一时钟沿到达 **Capture FF** 与 **Launch FF** 时钟引脚的时间差。

| 叫法 | 公式 | 含义 |
|------|------|------|
| **常用定义** | `Skew = T_capture − T_launch` | Capture 比 Launch **晚到** → 正 skew |
| **本文公式约定** | `Skew = T_launch − T_capture` | 与 PrimeTime 报告左侧写法一致 |

两种定义 **符号相反**，但物理含义相同。下文两种写法都会标注，避免混淆。

---

## 2. 电路示例：Positive Clock Skew

![Launch Path 与 Capture Path 上的 clock buffer 树：Launch 4 级、Capture 5 级 buffer/inverter](./assets/clock-skew-launch-capture-path.png)

假设上图中每个 clock inverter 的 delay 均为 **1 ns**：

| 路径 | Buffer 级数 | 延迟 |
|------|-------------|------|
| **Launch Clock Path** | 4 级 | **4 ns** |
| **Capture Clock Path** | 5 级 | **5 ns** |

Capture 时钟路径更长 → Capture FF 的时钟 **晚到** → 这是 **Positive Clock Skew（正 skew）**。

按常用定义：

```
Skew = T_capture − T_launch = 5 − 4 = +1 ns   （正 skew）
```

按 PT 报告约定：

```
Skew = T_launch − T_capture = 4 − 5 = −1 ns   （负值，代表正 skew 场景）
```

---

## 3. Positive / Negative Skew 速查

| 类型 | 条件（Capture vs Launch） | 对 Setup | 对 Hold |
|------|---------------------------|----------|---------|
| **Positive Skew** | Capture **晚到**（T_capture > T_launch） | ✅ 有利，slack 更大 | ❌ 不利，slack 更小 |
| **Negative Skew** | Capture **早到**（T_capture < T_launch） | ❌ 不利，slack 更小 | ✅ 有利，slack 更大 |
| **Zero Skew** | 同时到达 | 中性 | 中性 |

**记忆口诀：** 正 skew 帮 setup、害 hold；负 skew 害 setup、帮 hold。CTS 的目标之一就是把 skew 控制在可接受范围内。

---

## 4. 公式中的关键项：T_dp 与 T_setup

Setup/Hold 万能公式里，除了时钟路径延迟（T_launch、T_capture）和 skew，还有两个高频项：**T_dp** 和 **T_setup**。先弄清它们，再代入 skew 分析会更清楚。

### 4.1 T_dp —— 数据路径延迟（Data Path Delay）

**T_dp** = 数据从 **Launch FF 的 Q** 出发，经组合逻辑和连线，到达 **Capture FF 的 D** 所花的总时间。

```
Launch FF                    Capture FF
   Q ──→ [组合逻辑] ──→ [连线] ──→ D
         └────── T_dp ──────────┘
```

| 要点 | 说明 |
|------|------|
| **包含什么** | 组合逻辑 cell delay + 互连线 net delay（**不含** CLK→Q，CLK→Q 单独记为 T_ck2q） |
| **完整 Data Path** | `T_ck2q + T_dp` = Launch FF 被触发到数据到达 Capture D 的总延迟 |
| **谁决定大小** | RTL 逻辑深度、综合映射单元、P&R 布局布线（线越长 T_dp 越大） |
| **在公式中的位置** | 出现在 **launch side（到达时间）**，T_dp 越大 → 数据到得越晚 → setup 越难满足 |

以 §2 电路图为例，两个 FLOP 之间的黄色云状块就是 T_dp 对应的组合逻辑段：

```
Launch path:  CLKM → buffer×4 → Launch FF/CK
Data path:    Launch FF/Q → Comb_logic(T_dp) → Capture FF/D
Capture path: CLKM → buffer×5 → Capture FF/CK
```

**STA 报告里怎么认：**

```
Startpoint: reg_a (rising edge-triggered flip-flop)
Endpoint:   reg_b (rising edge-triggered flip-flop)

Point                          Incr    Path
...
reg_a/CK                       0.30    0.30    ← Launch clock path 结束
reg_a/CK (propagation)         0.08    0.38    ← T_ck2q
U123/Y (AND2)                  0.15    0.53    ← T_dp 的一部分（cell delay）
net_abc (wire)                 0.12    0.65    ← T_dp 的一部分（net delay）
reg_b/D                        0.00    0.65    ← Data path 终点（Arrival Time）
reg_b/CK                       0.35    0.35    ← Capture clock path
```

> T_dp 是 **后端 P&R 最常优化的项**——换快单元、减逻辑层级、缩短布线都能减小 T_dp。详见 [13 - Data Path 入门](./13-data-path-入门.md)。

### 4.2 T_setup —— 建立时间（Setup Time）

**T_setup** = Capture FF（接收端触发器）的 **固有特性**：在时钟有效沿（上升沿）**之前**，数据 D 必须保持稳定的最短时间。

```
Capture FF 的 D 端
         │
    ─────┼─────── Capture edge（采样沿）
         │← T_setup →│
    数据须在此区间之前稳定
```

| 要点 | 说明 |
|------|------|
| **是什么** | 触发器内部采样电路的物理要求，**不是**走线延迟 |
| **从哪来** | 工艺库 `.lib` 中 Capture FF 的 timing arc（CK→D 的 setup check） |
| **受什么影响** | 工艺角（SS/FF）、输入 transition、负载等；不同 FF 的 T_setup 不同 |
| **在公式中的位置** | 出现在 **capture side（要求时间）**，T_setup 越大 → 要求数据越早到 → setup 越难满足 |

Setup 万能公式移项后：

```
T_launch + T_ck2q + T_dp  ≤  T_capture + T_clk − T_setup
  └──── Arrival Time ────┘    └──── Required Time ────┘
                                      ↑
                              T_setup 从这里「吃掉」可用时间
```

**波形上的含义**（见 §6 Setup 波形图）：

- **Launch edge** 触发后，数据经 T_ck2q + T_dp 到达 Capture FF 的 D
- **Capture edge**（下一拍上升沿）到来前，数据必须提前 **T_setup** 就稳定
- Capture edge 前 `[T_setup]` 区间是「禁止变化窗口」——数据若在此窗口内还在翻转，采样会出错

### 4.3 四项延迟在 Setup 公式中的分工

以 reg-to-reg 路径为例，Setup 检查本质是 **Arrival Time ≤ Required Time**：

```
Arrival Time   = T_launch + T_ck2q + T_dp
Required Time  = T_capture + T_clk − T_setup

Setup Slack    = Required Time − Arrival Time
               = T_capture + T_clk − T_setup − T_launch − T_ck2q − T_dp
```

| 符号 | 归属 | 路径类型 | 越大对 Setup 的影响 |
|------|------|----------|---------------------|
| **T_launch** | Launch side | Clock Path | 不利（数据更晚发射） |
| **T_ck2q** | Launch side | Data Path | 不利 |
| **T_dp** | Launch side | Data Path | 不利 |
| **T_capture** | Capture side | Clock Path | 有利（采样更晚） |
| **T_clk** | Capture side | 时钟周期 | 有利（周期越长越宽松） |
| **T_setup** | Capture side | FF 特性 | 不利（要求更严） |

**和 skew 的关系：** skew 只影响 T_launch 与 T_capture 的 **相对差值**；T_dp 和 T_setup 与 skew **无关**，但在同一公式里共同决定 setup 能否满足。修 setup 违例时，既要考虑 skew，也要关注 T_dp 是否过长、T_setup 是否因单元选择过大而偏紧。

> T_setup 的完整推导与 Launch/Latch Edge 图示见 [39 - Setup/Hold 入门](./39-setup-hold-入门.md)。

---

## 5. Setup 万能公式与 skew 影响

### 5.1 从基本公式推导

Setup 要求（详见 [39 - Setup/Hold 入门](./39-setup-hold-入门.md)）：

```
T_launch + T_ck2q + T_dp + T_setup ≤ T_capture + T_clk
```

移项得：

```
T_clk ≥ T_launch − T_capture + T_setup + T_ck2q + T_dp
```

令 `Skew = T_launch − T_capture`（PT 约定），则：

```
T_clk ≥ Skew + T_setup + T_ck2q + T_dp
```

| Skew 情况 | Skew 值（PT 约定） | 所需 T_clk | 含义 |
|-----------|-------------------|------------|------|
| **Positive skew**（Capture 晚到） | **负值** | **更小** | 可跑更高频率 |
| **Negative skew**（Capture 早到） | **正值** | **更大** | 频率上限降低 |
| **Zero skew** | 0 | T_setup + T_ck2q + T_dp | 基准情况 |

> 周期与频率互为倒数：所需 T_clk 越小 → 允许的最高频率越高。

### 5.2 PrimeTime 报告格式

PT timing report 常用写法（左边 = launch side，右边 = capture side）：

```
T_launch − T_capture + T_ck2q + T_dp  ≤  T_clk − T_setup
```

**公式左边越小 → setup slack 越大。**

| Skew 场景 | 左边变化 | Setup Slack |
|-----------|----------|-------------|
| **Skew = 0** | `T_ck2q + T_dp` | 基准 |
| **Positive skew** | 多一个 **负值** → 左边 **更小** | **更大** ✅ |
| **Negative skew** | 多一个 **正值** → 左边 **更大** | **更小** ❌ |

---

## 6. Setup 检查波形图

![Setup 检查完整波形：Launch edge、Capture edge、Data 稳定窗口与 Setup 万能公式](./assets/clock-skew-setup-waveform.png)

上图展示了 reg-to-reg 路径的 setup 检查：

- **Launch edge**：Launch FF 时钟上升沿，数据从此刻开始传播
- **Capture edge**：Capture FF **下一个**时钟上升沿，在此采样
- 数据须在 Capture edge 前的 **T_setup** 窗口内稳定

**Setup 万能公式：**

```
[T_launch + T_ck2q + T_dp] ≤ [T_capture + T_clk − T_setup]
```

### 6.1 Positive Skew：Setup 窗口变宽

![Positive clock skew：Setup check 与 Hold check 的 edge 区间](./assets/clock-skew-positive-setup-hold-check.png)

Positive skew 时，Launch clock **先到**，Capture clock **后到**。

Setup 检查用的是 Launch 的 **第 N 沿** 与 Capture 的 **第 N+1 沿**：

```
可用时间 ≈ T_clk + |Skew|     （大于一个时钟周期）
```

Capture 多「等」了 skew 的时间 → 数据有更充裕的时间到达 → **Setup 更容易满足**。

![Positive skew：Setup check 区间大于一个周期 T](./assets/clock-skew-positive-setup-check.png)

### 6.2 Negative Skew：Setup 窗口变窄

![Negative clock skew：Setup check 区间小于一个周期 T](./assets/clock-skew-negative-setup-check.png)

Negative skew 时，Capture clock **比 Launch clock 更早到达**。

Setup 检查的两个 edge 之间间隔：

```
可用时间 ≈ T_clk − |Skew|     （小于一个时钟周期）
```

有效采样窗口被「偷走」了 skew 的时间 → **Setup slack 更小，更难满足**。

---

## 7. Hold 检查波形图与 skew 影响

![Hold 检查波形：Launch edge 与 Capture edge 在同一拍，Hold limit 与 Hold 万能公式](./assets/clock-skew-hold-waveform.png)

Hold 检查与 Setup **不同**：Launch edge 和 Capture edge 在 **同一时钟沿**（同一拍），不与时钟周期 T_clk 直接相关。

**Hold 万能公式：**

```
[T_launch + T_ck2q + T_dp] ≥ [T_capture + T_hold]
```

移项：

```
Hold Slack = (T_launch + T_ck2q + T_dp) − (T_capture + T_hold)
           = (T_launch − T_capture) + T_ck2q + T_dp − T_hold
           = Skew + T_ck2q + T_dp − T_hold        （Skew = T_launch − T_capture）
```

| Skew 场景 | Skew（PT 约定） | Hold Slack |
|-----------|-----------------|------------|
| **Positive skew**（Capture 晚到） | 负值 | **更小** ❌ |
| **Negative skew**（Capture 早到） | 正值 | **更大** ✅ |

**直觉理解：**

- **Positive skew**：Capture 沿 **推迟** → 新数据若到得太早，更容易在 hold 窗口内覆盖旧数据 → hold 更紧
- **Negative skew**：Capture 沿 **提前** → 旧数据有多余时间保持 stable → hold 更宽松

> 原文中「Hold capture edge 比 launch edge 提前了一个 skew，hold slack 更大」描述的是 **Negative skew** 场景（Capture 早到），而非 Positive skew。

---

## 8. 正负 Skew 对 Setup / Hold 的综合影响

```mermaid
flowchart LR
    subgraph pos [Positive Skew — Capture 晚到]
        PS[Setup ✅ 宽松] 
        PH[Hold ❌ 紧张]
    end
    subgraph neg [Negative Skew — Capture 早到]
        NS[Setup ❌ 紧张]
        NH[Hold ✅ 宽松]
    end
```

| | Positive Skew | Negative Skew |
|---|---------------|---------------|
| **Setup 可用窗口** | T_clk + \|skew\|（更宽） | T_clk − \|skew\|（更窄） |
| **Setup Slack** | 增大 | 减小 |
| **Hold Slack** | 减小 | 增大 |
| **后端常见场景** | 修 setup 时可利用 useful skew | 修 hold 时有时故意引入 |

**Useful Skew（CCD）**：时序优化中故意让某些路径的 Capture 晚到或 Launch 早到，「借」skew 改善 setup——见 [24 - CTS 入门](./24-cts-入门.md)。

---

## 9. 与 Clock Uncertainty 的关系

Pre-CTS 阶段，SDC 中的 clock uncertainty 常包含 skew 预算：

```
Pre-CTS uncertainty = clock skew + jitter + margin
Post-CTS uncertainty = jitter + margin          （skew 已由 CTS 实际建出）
```

CTS 完成后，Launch / Capture Path 的 delay 差会 **直接体现在 STA 报告** 的 clock path 段，不再全部压在 uncertainty 里。

---

## 10. STA 报告里怎么读 skew

```
Launch clock path delay:  0.40 ns
Capture clock path delay: 0.50 ns
Clock skew:               0.10 ns    ← 常见报告：T_capture − T_launch

Path Type: max (setup)
Slack (MET):              0.05 ns
```

此处 `Clock skew = 0.10 ns` 表示 Capture **晚到** 0.10 ns（positive skew），对 setup 有利。

Hold 报告里 skew 符号与 setup 报告可能不同（同一对 FF，setup 看 N→N+1 沿，hold 看 N→N 沿），读报告时注意 **Path Type** 是 max 还是 min。

---

## 11. 后端工程意义

| 场景 | 说明 |
|------|------|
| **CTS 目标** | 最小化 skew，使各 FF 时钟尽量对齐 |
| **Setup 违例** | 多为 Data Path 太长；负 skew 会雪上加霜 |
| **Hold 违例** | 常为 Data Path 太短（T_dp 过小）**或** 正 skew 过大 |
| **修 Hold** | 插 data buffer（增大 T_dp）或调整 CTS 减小 skew |
| **修 Setup** | 优化 Data Path（减小 T_dp）、换 T_setup 更小的 FF；必要时利用 useful skew |

---

## 相关文档

| 主题 | 文档 |
|------|------|
| Launch / Capture Path | [14 - Launch/Capture Path 入门](./14-launch-capture-path-入门.md) |
| Setup / Hold 公式 | [39 - Setup/Hold 入门](./39-setup-hold-入门.md) |
| Data Path 与 T_dp | [13 - Data Path 入门](./13-data-path-入门.md) |
| CTS 与 skew 控制 | [24 - CTS 入门](./24-cts-入门.md) |
| CRPR 与 common path | [50 - CRPR 入门](./50-crpr-入门.md) |
| 术语速查 | [51 - IC 后端术语速查](./51-backend-glossary-入门.md) |

---

## 自测

1. Launch Path 4 ns、Capture Path 5 ns，这是 positive 还是 negative skew？对 setup 有利还是不利？
2. PT 报告中 `Skew = T_launch − T_capture`，positive skew 时该值为正还是负？
3. 为什么 positive skew 帮 setup 却害 hold？
4. Setup 检查跨几个时钟沿？Hold 检查呢？
5. Pre-CTS 和 Post-CTS 的 clock uncertainty 组成有何不同？
6. T_dp 包含哪些延迟？T_setup 从哪来、在公式哪一侧？

<details>
<summary>参考答案（先自测再展开）</summary>

1. Positive skew（Capture 晚到）；对 setup **有利**。
2. **负值**（4 − 5 = −1 ns）。注意与常用定义 T_capture − T_launch 符号相反。
3. Positive skew 使 setup 窗口变宽（多 |skew| 时间），但 hold 的 capture 沿推迟，新数据更容易过早到达造成 hold 违例。
4. Setup：Launch 第 N 沿 → Capture 第 N+1 沿（跨周期）；Hold：Launch 第 N 沿 → Capture 第 N 沿（同拍）。
5. Pre-CTS 含 skew + jitter + margin；Post-CTS skew 已由时钟树体现，uncertainty  mainly 剩 jitter + margin。
6. **T_dp** = 组合逻辑 cell delay + 连线 net delay（不含 T_ck2q）；出现在 launch side。**T_setup** = Capture FF 的固有建立时间，来自 `.lib`，出现在 capture side，从 Required Time 中减去。

</details>
